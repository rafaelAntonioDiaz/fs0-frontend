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

    test('CA-FS-G16: control de tiempo (año + play) funciona sin errores', async ({ page }) => {
        await login(page);
        await openScene(page);
        await page.waitForSelector('.scene-canvas canvas');
        await page.waitForSelector('#year');

        await page.locator('#year').fill('5.0');
        await expect(page.locator('#year-label')).toContainText('5.0');

        // Play/Pause toggle
        await page.click('#toggle-play');
        await expect(page.locator('#toggle-play')).toHaveAttribute('aria-pressed', 'true');
        await page.click('#toggle-play');
        await expect(page.locator('#toggle-play')).toHaveAttribute('aria-pressed', 'false');

        // Otros controles siguen funcionando
        await page.selectOption('#anim-mode', 'subsurface');
        await page.selectOption('#anim-mode', 'surface');
        await page.selectOption('#color-mode', 'total');
        await page.selectOption('#color-mode', 'by-phase');

        await expect(page.locator('.scene-canvas canvas')).toBeVisible();
    });
    test('CA-FS-V08/V09/V15: HUD, optimización IA y narrativa', async ({ page }) => {
        await login(page);
        await openScene(page);
        await page.waitForSelector('.fs0-hud');
        await page.waitForSelector('#optimise');
        await page.waitForSelector('#narrative-host');

        // Esperar a que el año 0 se haya aplicado (HUD actualizado, no en "0" inicial)
        // Esperar a que el HUD se pinte con año 0 (poll robusto)
        await expect.poll(async () => {
            const text = await page.locator('.fs0-hud [data-oil]').innerText();
            return parseInt(text.replace(/[^\d]/g, ''), 10);
        }, { timeout: 10_000 }).toBeGreaterThan(0);
        // HUD tiene 4 KPIs
        const chips = await page.locator('.fs0-hud .hud-chip').count();
        expect(chips).toBe(4);

        // Aceite cambia con el año (declinación)
        await page.locator('#year').fill('0');
        await page.waitForTimeout(300);
        const oilY0Text = await page.locator('.fs0-hud [data-oil]').innerText();
        const oilY0 = parseInt(oilY0Text.replace(/[^\d]/g, ''));

        await page.locator('#year').fill('5');
        await page.waitForTimeout(300);
        const oilY5Text = await page.locator('.fs0-hud [data-oil]').innerText();
        const oilY5 = parseInt(oilY5Text.replace(/[^\d]/g, ''));
        expect(oilY5).toBeLessThan(oilY0);

        // Año 10 sin optimizar: Chibchacum caído → oil más bajo
        await page.locator('#year').fill('10');
        await page.waitForTimeout(300);
        const oilBeforeText = await page.locator('.fs0-hud [data-oil]').innerText();
        const oilBefore = parseInt(oilBeforeText.replace(/[^\d]/g, ''));

        // Narrativa de campo indica falla
        const stateBefore = await page.locator('#narrative-host').getAttribute('data-state');
        expect(['warning', 'failed']).toContain(stateBefore);

        // Aplicar optimización
        await page.click('#optimise');
        await page.waitForTimeout(500);

        // Aceite sube (Chibchacum recupera)
        const oilAfterText = await page.locator('.fs0-hud [data-oil]').innerText();
        const oilAfter = parseInt(oilAfterText.replace(/[^\d]/g, ''));
        expect(oilAfter).toBeGreaterThan(oilBefore);

        // Botón cambia texto
        await expect(page.locator('#optimise')).toContainText('Quitar');
        await expect(page.locator('#optimise')).toHaveAttribute('aria-pressed', 'true');

        // Narrativa cambia a "fixed"
        await expect(page.locator('#narrative-host')).toHaveAttribute('data-state', 'fixed');

        // Chart SVG renderiza (al menos 3 paths: base, wc, opt)
        const pathCount = await page.locator('.chart-svg path').count();
        expect(pathCount).toBeGreaterThanOrEqual(3);
    });
});