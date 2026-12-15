import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: './e2e',
    timeout: 30_000,
    fullyParallel: true,
    retries: 1,
    reporter: [['list'], ['html', { open: 'never' }]],
    use: {
        baseURL: 'http://localhost:5173',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [
        {
            name: 'main',
            use: { ...devices['Desktop Chrome'] },
            testIgnore: [/banner\.spec\.ts/, /chaos-replay\.spec\.ts/],
        },
        {
            name: 'chaos',
            use: { ...devices['Desktop Chrome'] },
            testMatch: [/banner\.spec\.ts/, /chaos-replay\.spec\.ts/],
            fullyParallel: false,
            workers: 1,          // ← clave: serializa los archivos de caos
        },
    ],
    webServer: {
        command: 'pnpm dev',
        url: 'http://localhost:5173',
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
    },
});