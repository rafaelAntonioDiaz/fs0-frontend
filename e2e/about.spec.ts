import { test, expect } from '@playwright/test';
import { login } from './helpers';

test.describe('CA-FS-G11 — atribución MIT en "Acerca de"', () => {
    test('/about es accesible sin sesión y muestra atribución MIT', async ({ page }) => {
        await page.goto('/about');

        await expect(page.locator('h1')).toContainText('Acerca de DOF VII');
        await expect(page.locator('body')).toContainText('digital-oil-field');
        await expect(page.locator('body')).toContainText('MIT License');
        await expect(page.locator('body')).toContainText('Geo Petro Litix AI SAS');
        await expect(page.locator('body')).toContainText('AGPL-3.0');
        await expect(page.locator('body')).toContainText('TDengine');
        await expect(page.locator('a[href*="MatinShahin/digital-oil-field"]')).toBeVisible();
    });

    test('link "Acerca de" en /app navega a /about', async ({ page }) => {
        await login(page);
        await page.click('a[href="/about"]');
        await page.waitForURL('**/about');
        await expect(page.locator('h1')).toContainText('Acerca de DOF VII');
    });
});