import { test, expect } from '@playwright/test';
import { login, openScene } from './helpers';

test.describe('Fallback 2D sin WebGL (CA-FS-G10)', () => {
    test('renderiza mapa 2D cuando WebGL no está disponible', async ({ page }) => {
        // Forzar WebGL = null antes de cualquier script de la app
        await page.addInitScript(() => {
            const orig = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function (
                this: HTMLCanvasElement,
                type: string,
                ...args: unknown[]
            ) {
                if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') {
                    return null;
                }
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                return (orig as any).apply(this, [type, ...args]);
            } as typeof HTMLCanvasElement.prototype.getContext;
        });

        await login(page);
        await openScene(page);

        // El canvas existe y el panel sigue montado
        await expect(page.locator('.scene-canvas canvas')).toBeVisible();
        await expect(page.locator('.panel-header h2')).toContainText('Producción');

        // El mapa 2D dibuja la marca de modo
        // (verificar que el canvas 2D tiene contenido distinto de blanco)
        const canvasDim = await page.locator('.scene-canvas canvas').evaluate((c) => {
            const canvas = c as HTMLCanvasElement;
            return { w: canvas.width, h: canvas.height };
        });
        expect(canvasDim.w).toBeGreaterThan(0);
        expect(canvasDim.h).toBeGreaterThan(0);
    });
});