import { test, expect } from '@playwright/test';
import { login, openScene } from './helpers';
import { execSync } from 'node:child_process';

const ASSET = '00000000-0000-0000-0000-000000000002';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function waitForTdengineHealthy(timeoutMs = 90_000): Promise<void> {
    const start = Date.now();
    let lastStatus = 'unknown';
    while (Date.now() - start < timeoutMs) {
        try {
            lastStatus = execSync(
                'docker inspect -f "{{.State.Status}}/{{.State.Health.Status}}" fs0-tdengine',
                { stdio: 'pipe' },
            ).toString().trim();
            if (lastStatus === 'running/healthy') return;
        } catch (e) {
            lastStatus = `error: ${(e as Error).message.slice(0, 80)}`;
        }
        await wait(2000);
    }
    let logs = '';
    try {
        logs = execSync('docker logs --tail=20 fs0-tdengine 2>&1', { stdio: 'pipe' })
            .toString().slice(-500);
    } catch {}
    throw new Error(
        `TDengine not healthy after ${timeoutMs}ms. Last status: ${lastStatus}\nLogs:\n${logs}`,
    );
}

test.describe('CA-FS-G03 — caos del replay job (no bypassa TDengine)', () => {
    test.skip(process.env.SKIP_DOCKER_TESTS === '1', 'Docker tests skipped');

    // Después de CADA test (aunque falle), garantizar que TDengine queda UP
    // para no envenenar retries ni la suite completa.
    test.afterEach(async () => {
        try {
            execSync('docker start fs0-tdengine', { stdio: 'pipe' });
        } catch {}
        try {
            await waitForTdengineHealthy(90_000);
        } catch (e) {
            console.error('afterEach: no se pudo restaurar TDengine:', e);
        }
    });

    test('replay falla con TDengine caído y la escena no anima datos nuevos', async ({ page }) => {
        test.setTimeout(300_000);

        await waitForTdengineHealthy(60_000);

        // Semillas únicas por corrida → evita idempotency hit del generador
        const stamp = Date.now();
        const seedUp    = Number(`${stamp}001`.slice(-12));
        const seedDown  = Number(`${stamp}002`.slice(-12));
        const seedAfter = Number(`${stamp}003`.slice(-12));

        // Fechas únicas también (idempotency key usa from+to+seed)
        const baseDay = new Date(2026, 0, 1 + (stamp % 300));  // día único del año
        const isoDay = (offset: number) => {
            const d = new Date(baseDay);
            d.setUTCDate(d.getUTCDate() + offset);
            return d.toISOString().slice(0, 10) + 'T00:00:00Z';
        };

        await login(page);
        await openScene(page);
        await expect(page.locator('.uplot')).toBeVisible({ timeout: 15_000 });
        await expect(page.locator('.stale-banner')).toBeHidden();

        // 1. Replay con TDengine UP → 200 completed
        const genUp = await page.evaluate(async ({ assetId, from, to, seed }) => {
            const token = sessionStorage.getItem('fs0.jwt');
            const resp = await fetch('/api/synthetic/generate', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ assetId, from, to, seed, mode: 'accelerated' }),
            });
            return { status: resp.status, body: await resp.json() };
        }, { assetId: ASSET, from: isoDay(0), to: isoDay(1), seed: seedUp });
        expect(genUp.status).toBe(200);
        expect(genUp.body.status).toBe('completed');

        // 2. Bajar TDengine y esperar exited
        execSync('docker stop -t 2 fs0-tdengine', { stdio: 'pipe' });
        for (let i = 0; i < 20; i++) {
            const status = execSync(
                'docker inspect -f "{{.State.Status}}" fs0-tdengine',
                { stdio: 'pipe' },
            ).toString().trim();
            if (status === 'exited') break;
            await wait(500);
        }

        // 3. Replay con TDengine DOWN → 503 estructurado
        const genDown = await page.evaluate(async ({ assetId, from, to, seed }) => {
            const token = sessionStorage.getItem('fs0.jwt');
            const resp = await fetch('/api/synthetic/generate', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ assetId, from, to, seed, mode: 'accelerated' }),
            });
            return { status: resp.status, body: await resp.text() };
        }, { assetId: ASSET, from: isoDay(2), to: isoDay(3), seed: seedDown });
        expect(genDown.status).toBe(503);
        expect(genDown.body).toContain('DEPENDENCY_UNAVAILABLE');
        expect(genDown.body).toContain('tdengine');

        // 4. Banner aparece y gráfica congelada
        await expect(page.locator('.stale-banner')).toBeVisible({ timeout: 40_000 });
        await expect(page.locator('.stale-banner')).toContainText('Datos desactualizados');
        await expect(page.locator('.uplot')).toBeVisible();

        // 5. Restaurar TDengine
        execSync('docker start fs0-tdengine', { stdio: 'pipe' });
        await waitForTdengineHealthy(90_000);
        await expect(page.locator('.stale-banner')).toBeHidden({ timeout: 90_000 });

        // 6. Replay con TDengine UP otra vez → 200
        const genUpAfter = await page.evaluate(async ({ assetId, from, to, seed }) => {
            const token = sessionStorage.getItem('fs0.jwt');
            const resp = await fetch('/api/synthetic/generate', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ assetId, from, to, seed, mode: 'accelerated' }),
            });
            return { status: resp.status, body: await resp.json() };
        }, { assetId: ASSET, from: isoDay(4), to: isoDay(5), seed: seedAfter });
        expect(genUpAfter.status).toBe(200);
        expect(genUpAfter.body.status).toBe('completed');
    });
});