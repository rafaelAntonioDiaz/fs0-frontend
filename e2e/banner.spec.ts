import { test, expect } from '@playwright/test';
import { login, openScene } from './helpers';
import { execSync } from 'node:child_process';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function waitForTdengineHealthy(timeoutMs = 60_000): Promise<void> {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        try {
            const status = execSync(
                'docker inspect -f "{{.State.Health.Status}}" fs0-tdengine',
                { stdio: 'pipe' },
            )
                .toString()
                .trim();
            if (status === 'healthy') return;
        } catch {
            // contenedor aún no existe / docker no responde
        }
        await wait(2000);
    }
    throw new Error(`TDengine not healthy after ${timeoutMs}ms`);
}

test.describe('Banner stale con TDengine caído (CA-FS-G09)', () => {
    test.skip(process.env.SKIP_DOCKER_TESTS === '1', 'Docker tests skipped');

    test('banner aparece con TDengine caído y desaparece al recuperarse', async ({ page }) => {
        test.setTimeout(300_000); // 5 min: cubre docker stop/start + circuit + reaperturas

        // 1. Estado inicial: TDengine corriendo → banner oculto
        await login(page);
        await openScene(page);
        await expect(page.locator('.uplot')).toBeVisible({ timeout: 15_000 });
        await expect(page.locator('.stale-banner')).toBeHidden();

        // 2. Bajar TDengine
        execSync('docker stop fs0-tdengine', { stdio: 'pipe' });

        // 3. Esperar a que el circuit abra (3 polls × 5 s + margen) y el banner aparezca
        await expect(page.locator('.stale-banner')).toBeVisible({ timeout: 60_000 });
        await expect(page.locator('.stale-banner')).toContainText('Datos desactualizados');

        // 4. El panel sigue mostrando el último frame (no se rompe)
        await expect(page.locator('.uplot')).toBeVisible();

        // 5. Restaurar TDengine
        execSync('docker start fs0-tdengine', { stdio: 'pipe' });

        // 6. Esperar a que el contenedor esté HEALTHY (no solo "started")
        await waitForTdengineHealthy(90_000);

        // 7. Esperar a que el circuit se cierre y el banner desaparezca
        //    (30 s circuit abierto + 5 s poll + margen)
        await expect(page.locator('.stale-banner')).toBeHidden({ timeout: 90_000 });
    });
});