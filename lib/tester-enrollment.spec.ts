import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  enrollmentReady,
  isAdmittedTester,
  isolatedTesterAuthOrigin,
  testerAuthOrigin,
  testerEnrollmentDurationMs,
  testerExpiryTimestamp,
} from './tester-enrollment'

const now = Date.parse('2026-12-08T15:00:00.000Z')
const user = () => ({
  id: '105d93d5-542a-4194-8a22-bc197a87513e',
  email: 'student@example.edu',
  email_confirmed_at: '2026-12-08T14:00:00.000Z',
  is_anonymous: false,
  app_metadata: {
    rapidrounds_tester: {
      cohort: 'spring-pilot',
      expires_at: new Date(now + testerEnrollmentDurationMs).toISOString(),
    },
  },
})
beforeEach(() => {
  vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'true')
  vi.stubEnv(
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    'sb_publishable_enrollment_fixture'
  )
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '')
  vi.stubEnv('RR_TESTER_USER_IDS', 'legacy-a, legacy-b')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', isolatedTesterAuthOrigin)
  vi.stubEnv('RR_TESTER_COHORT', 'spring-pilot')
  vi.stubEnv(
    'RR_TESTER_INVITE_SECRET',
    'a-private-test-invitation-secret-at-least-32-characters'
  )
  vi.stubEnv(
    'RR_REVIEW_AUTH_ADMIN_KEY',
    'private-test-admin-key-with-at-least-32-characters'
  )
})
afterEach(() => vi.unstubAllEnvs())

describe('trusted tester admission', () => {
  it('defaults off for new admission and preserves explicitly invited existing users', () => {
    vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', '')
    expect(enrollmentReady()).toBe(false)
    expect(isAdmittedTester(user(), now)).toBe(false)
    expect(isAdmittedTester({ id: 'legacy-a' }, now)).toBe(true)
    expect(isAdmittedTester({ id: 'legacy-b', is_anonymous: true }, now)).toBe(
      false
    )
  })
  it('accepts only a verified nonanonymous identity with current trusted cohort metadata', () => {
    expect(enrollmentReady()).toBe(true)
    expect(isAdmittedTester(user(), now)).toBe(true)
    for (const value of [
      null,
      {},
      [],
      { ...user(), id: 123 },
      { ...user(), is_anonymous: true },
      { ...user(), email: '' },
      { ...user(), email_confirmed_at: null },
      { ...user(), email_confirmed_at: 'not-a-date' },
      { ...user(), email_confirmed_at: '2026-12-09T14:00:00Z' },
    ])
      expect(isAdmittedTester(value, now)).toBe(false)
  })
  it('does not grant access from editable metadata, client role or a paid-status claim', () => {
    const editable = user().app_metadata
    for (const value of [
      { ...user(), app_metadata: {}, user_metadata: editable },
      { ...user(), app_metadata: { role: 'admin', subscription: 'premium' } },
      { ...user(), app_metadata: { rapidrounds_tester: 'spring-pilot' } },
    ])
      expect(isAdmittedTester(value, now)).toBe(false)
  })
  it('rejects expired, excessively future and normalized invalid expiry dates', () => {
    for (const expires_at of [
      new Date(now).toISOString(),
      new Date(now - 1).toISOString(),
      new Date(now + testerEnrollmentDurationMs + 1).toISOString(),
      '2027-02-31T12:00:00.000Z',
      '2026-12-09',
      123,
      null,
    ])
      expect(
        isAdmittedTester(
          {
            ...user(),
            app_metadata: {
              rapidrounds_tester: { cohort: 'spring-pilot', expires_at },
            },
          },
          now
        )
      ).toBe(false)
    expect(testerExpiryTimestamp('2026-12-09T15:00:00Z')).toBe(
      Date.parse('2026-12-09T15:00:00Z')
    )
  })
  it('revokes cohort admissions after rotation or master disable, without changing the explicit UUID path', () => {
    vi.stubEnv('RR_TESTER_COHORT', 'replacement-pilot')
    expect(isAdmittedTester(user(), now)).toBe(false)
    expect(isAdmittedTester({ id: 'legacy-a' }, now)).toBe(true)
    vi.stubEnv('RR_TESTER_COHORT', 'spring-pilot')
    vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'false')
    expect(isAdmittedTester(user(), now)).toBe(false)
  })
  it('keeps existing trusted admission usable without the join-time admin key or invitation secret', () => {
    vi.stubEnv('RR_REVIEW_AUTH_ADMIN_KEY', '')
    vi.stubEnv('RR_TESTER_INVITE_SECRET', '')
    expect(enrollmentReady()).toBe(false)
    expect(isAdmittedTester(user(), now)).toBe(true)
  })
  it('requires a configured trimmed Auth client key for new joins without coupling existing admission to it', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', '')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '')
    expect(enrollmentReady()).toBe(false)
    expect(isAdmittedTester(user(), now)).toBe(true)
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', '   ')
    expect(enrollmentReady()).toBe(false)
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', '')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'legacy-anon-fixture')
    expect(enrollmentReady()).toBe(true)
    vi.stubEnv(
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
      ' sb_publishable_bad-whitespace '
    )
    expect(enrollmentReady()).toBe(false)
  })
  it('restricts new enrollment to the exact isolated HTTPS Auth origin', () => {
    for (const value of [
      'https://production.supabase.co',
      'http://ztjudfbsvwqnmqqgkknn.supabase.co',
      isolatedTesterAuthOrigin + ':8443',
      isolatedTesterAuthOrigin + '/rest/v1',
      isolatedTesterAuthOrigin + '?key=x',
      isolatedTesterAuthOrigin + '#x',
      'https://attacker@ztjudfbsvwqnmqqgkknn.supabase.co',
      'https://ztjudfbsvwqnmqqgkknn.supabase.co.evil.example',
    ]) {
      vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', value)
      expect(testerAuthOrigin()).toBeNull()
      expect(enrollmentReady()).toBe(false)
      expect(isAdmittedTester(user(), now)).toBe(false)
    }
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', isolatedTesterAuthOrigin + '/')
    expect(testerAuthOrigin()).toBe(isolatedTesterAuthOrigin)
  })
  it('requires a valid cohort, a sufficiently long invitation secret and a valid server credential for new joins', () => {
    vi.stubEnv('RR_TESTER_INVITE_SECRET', 'short')
    expect(enrollmentReady()).toBe(false)
    vi.stubEnv('RR_TESTER_INVITE_SECRET', ' '.repeat(40))
    expect(enrollmentReady()).toBe(false)
    vi.stubEnv('RR_TESTER_INVITE_SECRET', 'x'.repeat(40))
    vi.stubEnv('RR_REVIEW_AUTH_ADMIN_KEY', 'short-key')
    expect(enrollmentReady()).toBe(false)
    vi.stubEnv(
      'RR_REVIEW_AUTH_ADMIN_KEY',
      'a-valid-admin-key-with-at-least-32-characters'
    )
    vi.stubEnv(
      'RR_TESTER_INVITE_SECRET',
      'a-secret-with-an internal-space-and-enough-length'
    )
    expect(enrollmentReady()).toBe(false)
    vi.stubEnv(
      'RR_TESTER_INVITE_SECRET',
      'a-secret-with-a\u0000-control-and-enough-length'
    )
    expect(enrollmentReady()).toBe(false)
    vi.stubEnv('RR_TESTER_INVITE_SECRET', 'x'.repeat(40))
    vi.stubEnv('RR_REVIEW_AUTH_ADMIN_KEY', 'key\nheader')
    expect(enrollmentReady()).toBe(false)
    vi.stubEnv(
      'RR_REVIEW_AUTH_ADMIN_KEY',
      'a-valid-admin-key-with-at-least-32-characters'
    )
    vi.stubEnv('RR_TESTER_COHORT', 'pilot with spaces')
    expect(enrollmentReady()).toBe(false)
  })
})
