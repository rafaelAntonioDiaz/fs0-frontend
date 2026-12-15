import { test, expect } from '@playwright/test';
import { login, openScene } from './helpers';

test.describe('Escena + panel (CA-FS-G01 + G15)', () => {
    test('flujo completo: login → activo → escena → panel',
        async ({ page }) => {
            await login(page);
            await expect(page.locator('.asset-card')).toBeVisible();
            await expect(page.locator('.asset-card h2')).toContainText('ACTIVO-PILOTO-01');

            await openScene(page);
            await expect(page.locator('.scene-canvas canvas')).toBeVisible();
            await expect(page.locator('.panel-header h2')).toContainText('Producción');

            // Esperar a que el panel termine de cargar y uPlot renderice
            await expect(page.locator('[data-status]')).not.toContainText('Cargando', { timeout: 20000 });
            await expect(page.locator('.uplot')).toBeVisible({ timeout: 20000});
    });

    test('conmutador de unidades cambia etiquetas',
        async ({ page }) => {
            await login(page);
            await openScene(page);
            await expect(page.locator('[data-status]')).not.toContainText('Cargando', { timeout: 20000 });
            await expect(page.locator('.uplot')).toBeVisible({ timeout: 20000 });

            // Modo campo (default)
            await expect(page.locator('.u-legend')).toContainText('bbl');
            // Cambio a métrico
            await page.click('[data-units="metric"]');
            await expect(page.locator('.u-legend')).toContainText('m³');

            // Volver a campo
            await page.click('[data-units="field"]');
            await expect(page.locator('.u-legend')).toContainText('bbl');
        });

    test('CA-FS-G16: slider de velocidad modifica animación sin errores',
        async ({ page }) => {
            await login(page);
            await openScene(page);
            await page.waitForSelector('.scene-canvas canvas');
            await page.waitForSelector('#speed');

            // Cambiar velocidad
            await page.locator('#speed').fill('3.0');
            await expect(page.locator('#speed-val')).toContainText('3.0');

            // Cambiar modo
            await page.selectOption('#anim-mode', 'subsurface');
            await page.selectOption('#anim-mode', 'surface');

            // Cambiar color
            await page.selectOption('#color-mode', 'total');
            await page.selectOption('#color-mode', 'by-phase');

            // Sin errores: canvas sigue visible
            await expect(page.locator('.scene-canvas canvas')).toBeVisible();
        });
    });