import { test, expect } from '@playwright/test';

test('home page loads', async ({ page }) => {
    await page.goto('/');
    // / redirige a /app → sin sesión, redirige a /login
    // El h1 ahora es "Acceso" (con branding DOF VII en el header de la card)
    await expect(page.locator('h1')).toContainText('Acceso');
    // Confirmar branding presente
    await expect(page.locator('.login-brand')).toBeVisible();
    await expect(page.locator('.brand-logo')).toBeVisible();
});