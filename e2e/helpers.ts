import type { Page } from '@playwright/test';

export const DEMO_TENANT = '00000000-0000-0000-0000-000000000001';
export const DEMO_EMAIL = 'admin@fs0.local';
export const DEMO_PASSWORD = 'admin123';

export async function login(page: Page): Promise<void> {
    await page.goto('/login');
    await page.fill('input[name="email"]', DEMO_EMAIL);
    await page.fill('input[name="password"]', DEMO_PASSWORD);
    await page.fill('input[name="tenantId"]', DEMO_TENANT);
    await page.click('#login-submit');
    await page.waitForURL('**/app');
}

export async function openScene(page: Page): Promise<void> {
    await page.waitForSelector('.asset-card');
    await page.click('[data-select]');
    await page.waitForURL(/\/app\/scene/);
    await page.waitForSelector('.side-panel');
}