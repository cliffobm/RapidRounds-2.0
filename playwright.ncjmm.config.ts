import { defineConfig } from '@playwright/test'
import base from './playwright.cjis.config'

export default defineConfig({
  ...base,
  testMatch: [
    'bloom-case-room.spec.ts',
    'medication-pack.spec.ts',
    'ncjmm-pilot.spec.ts',
    'quality-questions.spec.ts',
    'material-learning.spec.ts',
    'question-clarity.spec.ts',
    'unified-review.spec.ts',
  ],
  use: {
    ...base.use,
    baseURL: 'http://localhost:3112',
    screenshot: 'only-on-failure',
  },
  webServer: {
    ...base.webServer,
    command: 'npx next start -p 3112',
    url: 'http://localhost:3112/rr',
    reuseExistingServer: false,
  },
})
