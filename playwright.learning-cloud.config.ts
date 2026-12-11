import { defineConfig, devices } from '@playwright/test'

// Local client-flow verification only. Auth cookies and every browser API/Auth
// response are synthetic; this suite cannot provision or contact hosted users.
export default defineConfig({
  testDir: './e2e',
  testMatch: 'learning-cloud.spec.ts',
  workers: 1,
  timeout: 90_000,
  reporter: 'list',
  outputDir: 'learning-cloud-test-results',
  use: {
    baseURL: 'http://localhost:3123',
    viewport: { width: 390, height: 844 },
    contextOptions: { reducedMotion: 'reduce' },
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [{
    name: 'chromium',
    use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, channel: process.env.CI ? 'chrome' : 'msedge' },
  }],
  webServer: {
    command: 'npx next dev -p 3123',
    url: 'http://localhost:3123/tester-login',
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      // Server/RLS admission is tested separately. Disabling the local page gate
      // prevents Next server requests from trying to verify the synthetic JWT.
      RR_REQUIRE_TESTER_LOGIN: 'false',
      NEXT_PUBLIC_REVIEW_AUTH_ONLY: 'true',
      RR_REVIEW_LEARNING_SYNC: 'true',
      NEXT_PUBLIC_RR_REVIEW_LEARNING_SYNC: 'true',
      NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK: 'false',
      RR_CHALLENGE_BENCHMARK: 'false',
      RR_TESTER_ENROLLMENT_ENABLED: 'false',
      RR_TESTER_GOOGLE_ENABLED: 'false',
      NEXT_PUBLIC_SUPABASE_URL: 'https://ztjudfbsvwqnmqqgkknn.supabase.co',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_cloud_browser_fixture_not_a_hosted_key',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
      RR_REVIEW_AUTH_ADMIN_KEY: '',
    },
  },
})
