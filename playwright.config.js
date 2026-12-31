import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  retries: 1,
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    screenshot: 'only-on-failure',
    launchOptions: {
      args: ['--disable-features=HttpsUpgrades']
    }
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 5'] }
    }
  ],
  webServer: process.env.BASE_URL ? undefined : {
    command: 'node server.js',
    port: 3000,
    reuseExistingServer: true
  }
});
