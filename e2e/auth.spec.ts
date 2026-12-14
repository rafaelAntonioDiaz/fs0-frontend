import { test, expect } from '@playwright/test';
import { DEMO_EMAIL, DEMO_PASSWORD, DEMO_TENANT } from './helpers';

test.describe('Auth (CA-FS-G01 login)', () => {
    test('login válido redirige a /app con JWT', async ({ page }) => {
        await page.goto('/login');
        await page.fill('input[name="email"]', DEMO_EMAIL);
        await page.fill('input[name="password"]', DEMO_PASSWORD);
        await page.fill('input[name="tenantId"]', DEMO_TENANT);
        await page.click('#login-submit');

        await page.waitForURL('**/app');
        const token = await page.evaluate(() => sessionStorage.getItem('fs0.jwt'));
        expect(token).toBeTruthy();
        expect(token!.startsWith('eyJ')).toBe(true);
    });

    test('login inválido muestra error sin redirigir', async ({ page }) => {
        await page.goto('/login');
        await page.fill('input[name="email"]', DEMO_EMAIL);
        await page.fill('input[name="password"]', 'wrong');
        await page.fill('input[name="tenantId"]', DEMO_TENANT);
        await page.click('#login-submit');

        await expect(page.locator('#login-error')).toBeVisible();
        await expect(page.locator('#login-error')).toContainText('Credenciales');
        expect(page.url()).toContain('/login');
    });

    test('/app sin sesión redirige a /login', async ({ page }) => {
        await page.goto('/app');
        await page.waitForURL('**/login');
    });
});