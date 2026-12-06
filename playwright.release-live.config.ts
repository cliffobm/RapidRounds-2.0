import { defineConfig, devices } from '@playwright/test'

// Anonymous checks against the authorized review alias, never a production URL.
export default defineConfig({
  testDir: './e2e',
  testMatch: 'review-live.spec.ts',
  workers: 1,
  reporter: 'list',
  outputDir: 'test-results/live-review',
  use: {
    baseURL:
      'https://rapidrounds-cjis-review-git-aee10c-benjamin-cliffords-projects.vercel.app',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: process.env.CI ? 'chrome' : 'msedge',
      },
    },
  ],
})
