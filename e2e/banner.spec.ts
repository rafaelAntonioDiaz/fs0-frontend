import { test, expect } from '@playwright/test';
import { login, openScene } from './helpers';
import { execSync } from 'node:child_process';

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

test.describe('Banner stale con TDengine caído (CA-FS-G09)', () => {
    test.skip(process.env.SKIP_DOCKER_TESTS === '1', 'Docker tests skipped');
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

    test('banner aparece con TDengine caído y desaparece al recuperarse', async ({ page }) => {
        test.setTimeout(300_000);

        // ← La espera va DENTRO del test, no en top-level
        await waitForTdengineHealthy(60_000);

        await login(page);
        await openScene(page);
        await expect(page.locator('.uplot')).toBeVisible({ timeout: 15_000 });
        await expect(page.locator('.stale-banner')).toBeHidden();

        execSync('docker stop -t 2 fs0-tdengine', { stdio: 'pipe' });
        for (let i = 0; i < 20; i++) {
            const status = execSync(
                'docker inspect -f "{{.State.Status}}" fs0-tdengine',
                { stdio: 'pipe' },
            ).toString().trim();
            if (status === 'exited') break;
            await wait(500);
        }

        await expect(page.locator('.stale-banner')).toBeVisible({ timeout: 60_000 });
        await expect(page.locator('.stale-banner')).toContainText('Datos desactualizados');
        await expect(page.locator('.uplot')).toBeVisible();

        execSync('docker start fs0-tdengine', { stdio: 'pipe' });
        try {
            await waitForTdengineHealthy(90_000);
        } catch (e) {
            // Fallback: recrear el contenedor desde el compose
            execSync('docker rm -f fs0-tdengine || true', { stdio: 'pipe' });
            execSync('cd ~/fs0/infra && docker compose -f docker-compose.infra.yml up -d tdengine', { stdio: 'pipe' });
            await waitForTdengineHealthy(120_000);
        }
        await expect(page.locator('.stale-banner')).toBeHidden({ timeout: 90_000 });
    });
});