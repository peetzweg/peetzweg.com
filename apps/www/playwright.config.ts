import { defineConfig, devices } from '@playwright/test';

/**
 * Layout checks against the production build: `pnpm test:layout` builds, serves .output and runs
 * them in light and dark, on a desktop and a phone. Uses the installed Google Chrome, so there's no
 * browser to download. Screenshots of every run land in test-results/ for a look by eye.
 */
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4322',
    channel: 'chrome',
  },
  projects: [
    { name: 'desktop-light', use: { viewport: { width: 1280, height: 900 }, colorScheme: 'light' } },
    { name: 'desktop-dark', use: { viewport: { width: 1280, height: 900 }, colorScheme: 'dark' } },
    { name: 'phone-light', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium', colorScheme: 'light' } },
    { name: 'phone-dark', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium', colorScheme: 'dark' } },
  ],
  webServer: {
    command: 'PORT=4322 node .output/server/index.mjs',
    url: 'http://localhost:4322',
    reuseExistingServer: false,
  },
});
