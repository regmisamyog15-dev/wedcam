import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:8788',
    trace: 'on-first-retry',
    permissions: ['camera']
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['iPhone 14'],
        browserName: 'chromium',
        launchOptions: {
          args: [
            '--use-fake-ui-for-media-stream',
            '--use-fake-device-for-media-stream'
          ]
        }
      }
    },
    {
      name: 'webkit',
      use: {
        ...devices['iPhone 14'],
        browserName: 'webkit'
      }
    }
  ],
  webServer: {
    command: 'npx wrangler pages dev dist --d1 DB=wedding-camera-db --r2 BUCKET=wedding-camera-r2 --port 8788',
    url: 'http://localhost:8788/api/health',
    reuseExistingServer: !process.env.CI,
    timeout: 60000
  }
});
