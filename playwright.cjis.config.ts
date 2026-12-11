import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  testMatch: [
    'remediation-expansion.spec.ts',
    'progress-remediation.spec.ts',
    'bloom-case-room.spec.ts',
    'ncjmm-pilot.spec.ts',
    'medication-pack.spec.ts',
    'blueprint-mobile.spec.ts',
    'rapid-round-experience.spec.ts',
    'round-rotation.spec.ts',
    'cjis-practice.spec.ts',
    'settings.spec.ts',
    'readiness.spec.ts',
    'content-expansion.spec.ts',
    'evolving.spec.ts',
    'debrief.spec.ts',
    'progress.spec.ts',
    'case-levels.spec.ts',
    'material-learning.spec.ts',
    'rapid-response.spec.ts',
    'quality-questions.spec.ts',
    'question-clarity.spec.ts',
    'unified-review.spec.ts',
  ],
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://localhost:3100', trace: 'retain-on-failure' },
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
    command: 'npx next start -p 3100',
    url: 'http://localhost:3100/quiz',
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK: 'false',
      RR_CHALLENGE_BENCHMARK: 'false',
      NEXT_PUBLIC_SUPABASE_URL: '',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
    },
  },
})
