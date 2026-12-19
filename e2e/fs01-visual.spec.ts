import { test, expect, type Page } from '@playwright/test';
import { login, openScene } from './helpers';

// ============ Helpers ============

async function readOil(page: Page): Promise<number> {
    const txt = await page.locator('.fs0-hud [data-oil]').innerText();
    return parseInt(txt.replace(/[^\d]/g, ''), 10);
}

async function setYear(page: Page, year: number): Promise<void> {
    await page.locator('#year').evaluate((el, y) => {
        const input = el as HTMLInputElement;
        input.value = String(y);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    }, year);
    await page.waitForTimeout(200);
}

async function selectAsset(page: Page, key: string): Promise<void> {
    await page.evaluate((k) => {
        const scene = (window as unknown as { __fs0_scene?: { selectAssetByKey?: (k: string) => void } }).__fs0_scene;
        scene?.selectAssetByKey?.(k);
    }, key);
    await page.waitForSelector('.asset-panel:not([hidden])', { timeout: 5000 });
}

// ============ Tests ============

test.describe('FS-0.1 — gates visuales', () => {
    test.beforeEach(async ({ page }) => {
        await login(page);
        await openScene(page);
        await page.waitForSelector('.scene-canvas canvas', { timeout: 30_000 });
        await page.waitForSelector('#year');
        await page.waitForSelector('.fs0-hud');
        // Esperar a que el HUD tenga el año 0 aplicado (no ceros iniciales)
        await expect.poll(() => readOil(page), { timeout: 10_000 }).toBeGreaterThan(0);
    });

    // ---------- CA-FS-V01: EarthBlock + x-ray toggle ----------
    test('CA-FS-V01: bloque de tierra con x-ray toggle funcional', async ({ page }) => {
        const btn = page.locator('#toggle-xray');
        // Default: xray ON
        await expect(btn).toHaveAttribute('aria-pressed', 'true');
        await btn.click();
        await expect(btn).toHaveAttribute('aria-pressed', 'false');
        await btn.click();
        await expect(btn).toHaveAttribute('aria-pressed', 'true');
    });

    // ---------- CA-FS-V02: slider de año mueve HUD + chart ----------
    test('CA-FS-V02: mover año 0 → 5 reduce el aceite del HUD', async ({ page }) => {
        const oil0 = await readOil(page);
        await setYear(page, 5);
        await expect.poll(() => readOil(page)).toBeLessThan(oil0);
    });

    // ---------- CA-FS-V04: assets correctos por tipo de pozo ----------
    test('CA-FS-V04: Chibchacum es ESP (cable plano) vs Bachué beam pump (poste Sampson)', async ({ page }) => {
        await selectAsset(page, 'chibchacum');
        const espParts = await page.evaluate(() =>
            [...document.querySelectorAll('.asset-panel-part')].map((el) => (el as HTMLElement).dataset.part),
        );
        expect(espParts).toContain('flat_power_cable');
        expect(espParts).toContain('multistage_pump');
        expect(espParts).toContain('submersible_motor');
        // 12 partes del ESP
        expect(espParts.length).toBe(12);

        // Cambiar a Bachué (beam pump)
        await page.evaluate(() => {
            const scene = (window as unknown as { __fs0_scene?: { selectAssetByKey?: (k: string) => void } }).__fs0_scene;
            scene?.selectAssetByKey?.('bachue');
        });
        await page.waitForTimeout(300);

        const bpParts = await page.evaluate(() =>
            [...document.querySelectorAll('.asset-panel-part')].map((el) => (el as HTMLElement).dataset.part),
        );
        expect(bpParts).toContain('samson_post');
        expect(bpParts).toContain('walking_beam');
        expect(bpParts).toContain('horsehead');
        expect(bpParts).not.toContain('flat_power_cable');
        // 11 partes del beam pump
        expect(bpParts.length).toBe(11);
    });

    // ---------- CA-FS-V06: explode + label al hover ----------
    test('CA-FS-V06: Take apart + hover → un solo label visible', async ({ page }) => {
        await selectAsset(page, 'control_room');

        // 1. Esperar a que el flyTo al control_room termine (polling, no timeout fijo)
        await expect.poll(async () => {
            return await page.evaluate(() => {
                const scene = (window as unknown as { __fs0_scene?: { isFlying?: () => boolean } }).__fs0_scene;
                return scene && typeof scene.isFlying === 'function' ? !scene.isFlying() : true;
            });
        }, { timeout: 5000 }).toBe(true);

        // 2. Take apart
        await page.click('[data-explode]');
        await expect(page.locator('[data-explode]')).toHaveAttribute('aria-pressed', 'true');

        // 3. Esperar que el spring del explode termine (~0.7s)
        await page.waitForTimeout(800);

        // 4. Click en la primera parte (pin) — más determinista que hover
        const firstPart = page.locator('.asset-panel-part').first();
        await firstPart.click();

        // 5. El label aparece en el siguiente frame
        await expect(page.locator('.part-label')).toBeVisible({ timeout: 5000 });
        const labelCount = await page.locator('.part-label').count();
        expect(labelCount).toBe(1);

        // 6. Put together
        await page.click('[data-explode]');
        await expect(page.locator('[data-explode]')).toHaveAttribute('aria-pressed', 'false');
    });

    // ---------- CA-FS-V07: ChartSvg refleja base vs optimizado ----------
    test('CA-FS-V07: ChartSvg gana la curva verde al optimizar', async ({ page }) => {
        await setYear(page, 10);
        // Sin optimizar: paths base + wc + cursor (3 paths)
        const pathsBefore = await page.locator('.chart-svg path').count();
        expect(pathsBefore).toBeGreaterThanOrEqual(2);

        // Click "Aplicar optimización IA"
        await page.click('#optimise');
        await page.waitForTimeout(400);

        // Con optimización: se añade path verde + línea vertical verde
        const pathsAfter = await page.locator('.chart-svg path').count();
        expect(pathsAfter).toBeGreaterThan(pathsBefore);
        // El SVG debe contener un path verde (stroke del opt)
        const hasGreen = await page.locator('.chart-svg path').evaluateAll((els) =>
            els.some((el) => (el.getAttribute('stroke') || '').includes('16a085') || (el.getAttribute('stroke') || '').includes('22, 160, 133')),
        );
        expect(hasGreen).toBe(true);
    });

    // ---------- CA-FS-V08: optimización sube oil + cambia narrativa ----------
    test('CA-FS-V08: optimización IA recupera el pozo y cambia narrativa a "fixed"', async ({ page }) => {
        await setYear(page, 10);
        const oilBefore = await readOil(page);

        await page.click('#optimise');
        await expect(page.locator('#optimise')).toHaveAttribute('aria-pressed', 'true');
        await expect(page.locator('#optimise')).toContainText('Quitar');

        await expect.poll(() => readOil(page), { timeout: 5000 }).toBeGreaterThan(oilBefore);
        await expect(page.locator('#narrative-host')).toHaveAttribute('data-state', 'fixed');

        // Desactivar
        await page.click('#optimise');
        await expect(page.locator('#optimise')).toContainText('Aplicar');
    });

    // ---------- CA-FS-V10: 4 camera presets ----------
    test('CA-FS-V10: los 4 presets de cámara son clickeables sin errores', async ({ page }) => {
        const consoleErrors: string[] = [];
        page.on('pageerror', (e) => consoleErrors.push(e.message));

        for (const key of ['field', 'subsurface', 'facilities', 'well']) {
            const btn = page.locator(`[data-camera-preset="${key}"]`);
            await expect(btn).toBeVisible();
            await btn.click();
            await page.waitForTimeout(200);
        }

        // La escena sigue viva tras 4 flyTos
        await expect(page.locator('.scene-canvas canvas')).toBeVisible();
        expect(consoleErrors).toEqual([]);
    });

    // ---------- CA-FS-V16: branding visible ----------
    test('CA-FS-V16: logo en headers de /app, /about, /app/scene', async ({ page }) => {
        // Ya estamos en /app/scene
        await expect(page.locator('.brand-logo').first()).toBeVisible();

        // /app
        await page.goto('/app');
        await expect(page.locator('.brand-logo').first()).toBeVisible();

        // /about
        await page.goto('/about');
        await expect(page.locator('.brand-logo').first()).toBeVisible();
        await expect(page.locator('body')).toContainText('DOF VII');
        await expect(page.locator('body')).toContainText('Geo Petro Litix AI SAS');
        // Atribución a digital-oil-field con link al repo
        await expect(page.locator('a[href*="MatinShahin/digital-oil-field"]')).toBeVisible();
    });

    // ---------- CA-FS-V17: toggle de tema ----------
    test('CA-FS-V17: toggle tema cambia data-theme de <html>', async ({ page }) => {
        // Default: light (sin data-theme o con "light")
        const before = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
        expect(before === null || before === 'light').toBe(true);

        await page.click('#toggle-theme');
        await page.waitForTimeout(200);
        const after = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
        expect(after).toBe('dark');

        // Volver a light
        await page.click('#toggle-theme');
        await page.waitForTimeout(200);
        const back = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
        expect(back).toBe('light');
    });

    // ---------- CA-FS-V15: narrativa contextual del pozo ----------
    test('CA-FS-V15: al seleccionar Chibchacum la narrativa cambia a la del pozo', async ({ page }) => {
        await setYear(page, 7);
        // Narrativa del campo
        await expect(page.locator('#narrative-host')).toBeVisible();

        // Seleccionar pozo con anomalía
        await selectAsset(page, 'chibchacum');
        await page.waitForTimeout(300);

        // La narrativa debe mencionar Chibchacum (del pozo, no del campo)
        const text = await page.locator('#narrative-host').innerText();
        expect(text).toMatch(/Chibchacum/i);
        // A año 7 sin optimizar → warning (vibración creciente)
        const state = await page.locator('#narrative-host').getAttribute('data-state');
        expect(['warning', 'failed']).toContain(state);
    });
});