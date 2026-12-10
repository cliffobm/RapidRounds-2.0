import { defineConfig, devices } from '@playwright/test'

// Local, feature-on UI checks only. Every browser Auth request is fulfilled
// or aborted by the test fixture. None of these values is a hosted credential.
export default defineConfig({
  testDir: './e2e',
  testMatch: 'tester-registration.spec.ts',
  workers: 1,
  timeout: 60_000,
  reporter: 'list',
  outputDir: 'registration-test-results',
  use: {
    baseURL: 'http://localhost:3119',
    viewport: { width: 390, height: 844 },
    contextOptions: { reducedMotion: 'reduce' },
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        channel: process.env.CI ? 'chrome' : 'msedge',
      },
    },
  ],
  webServer: {
    command: 'npx next dev -p 3119',
    url: 'http://localhost:3119/tester-register',
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      RR_TESTER_ENROLLMENT_ENABLED: 'true',
      RR_TESTER_COHORT: 'browser-registration-pilot',
      RR_TESTER_INVITE_SECRET:
        'test-only-browser-invitation-secret-not-a-real-credential',
      RR_REVIEW_AUTH_ADMIN_KEY:
        'test-only-browser-admin-key-not-a-real-credential',
      RR_TESTER_GOOGLE_ENABLED: 'false',
      RR_TESTER_USER_IDS: '',
      RR_REQUIRE_TESTER_LOGIN: 'true',
      NEXT_PUBLIC_REVIEW_AUTH_ONLY: 'true',
      NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK: 'false',
      RR_CHALLENGE_BENCHMARK: 'false',
      NEXT_PUBLIC_SUPABASE_URL: 'https://ztjudfbsvwqnmqqgkknn.supabase.co',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        'sb_publishable_browser_fixture_not_a_hosted_key',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
    },
  },
})
