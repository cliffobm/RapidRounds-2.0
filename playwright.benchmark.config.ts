import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  testMatch: 'challenge-benchmark.spec.ts',
  workers: 1,
  timeout: 90_000,
  reporter: 'list',
  outputDir: 'benchmark-test-results',
  use: { baseURL: 'http://localhost:3102', trace: 'retain-on-failure' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: process.env.CI ? 'chrome' : 'msedge',
      },
    },
  ],
  webServer: {
    command: 'npx next dev -p 3102',
    url: 'http://localhost:3102/rapid-rounds',
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK: 'true',
      RR_CHALLENGE_BENCHMARK: 'true',
      NEXT_PUBLIC_SUPABASE_URL: '',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
    },
  },
})
