import { webcrypto } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  isolatedTesterAuthOrigin,
  testerEnrollmentDurationMs,
} from './tester-enrollment'
import {
  signTesterInvitation,
  verifyTesterInvitation,
} from './tester-invitations'

const now = Date.parse('2026-12-08T15:00:00.000Z')
const secret = 'a-private-test-invitation-secret-at-least-32-characters'
const payload = () => ({
  cohort: 'spring-pilot',
  expires_at: new Date(now + 60_000).toISOString(),
})
beforeEach(() => {
  vi.stubGlobal('crypto', webcrypto)
  vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'true')
  vi.stubEnv(
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    'sb_publishable_enrollment_fixture'
  )
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', isolatedTesterAuthOrigin)
  vi.stubEnv('RR_TESTER_COHORT', 'spring-pilot')
  vi.stubEnv('RR_TESTER_INVITE_SECRET', secret)
  vi.stubEnv(
    'RR_REVIEW_AUTH_ADMIN_KEY',
    'private-test-admin-key-with-at-least-32-characters'
  )
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function rawToken(value: unknown) {
  const part = Buffer.from(JSON.stringify(value)).toString('base64url')
  const key = await webcrypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signature = await webcrypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(part)
  )
  return `${part}.${Buffer.from(signature).toString('base64url')}`
}

describe('signed cohort invitations', () => {
  it('round-trips a reusable signed token with strict issued/expiry timestamps', async () => {
    const token = await signTesterInvitation(payload(), now)
    expect(token).not.toContain(secret)
    expect(await verifyTesterInvitation(token, now)).toEqual({
      v: 1,
      cohort: 'spring-pilot',
      issued_at: new Date(now).toISOString(),
      expires_at: payload().expires_at,
    })
    expect(await verifyTesterInvitation(token, now + 1000)).not.toBeNull()
    expect(await verifyTesterInvitation(token, now + 60_000)).toBeNull()
  })
  it('rejects tampering, malformed encodings, oversized values and non-string tokens', async () => {
    const token = await signTesterInvitation(payload(), now)
    const [part, signature] = token.split('.')
    const changed = Buffer.from(
      JSON.stringify({
        v: 1,
        ...payload(),
        issued_at: new Date(now).toISOString(),
        cohort: 'other',
      })
    ).toString('base64url')
    for (const value of [
      null,
      {},
      '',
      'a.b.c',
      `${changed}.${signature}`,
      `${part}.${signature!.slice(0, -2)}zz`,
      token + '=',
      'x'.repeat(2049),
      `${part}.@@@`,
    ])
      expect(await verifyTesterInvitation(value, now)).toBeNull()
  })
  it('rejects signed future, excessive-lifetime, unknown-field and wrong-cohort payloads', async () => {
    const valid = { v: 1, ...payload(), issued_at: new Date(now).toISOString() }
    for (const value of [
      { ...valid, issued_at: new Date(now + 1).toISOString() },
      {
        ...valid,
        expires_at: new Date(
          now + testerEnrollmentDurationMs + 1
        ).toISOString(),
      },
      { ...valid, cohort: 'other-cohort' },
      { ...valid, role: 'admin' },
      { ...valid, v: 2 },
      { ...valid, expires_at: '2026-02-31T00:00:00.000Z' },
      { ...valid, expires_at: '2026-12-08T15:00:00.000Z' },
    ])
      expect(
        await verifyTesterInvitation(await rawToken(value), now)
      ).toBeNull()
  })
  it('bounds signing to thirty days and rejects caller-supplied extra claims', async () => {
    const token = await signTesterInvitation(
      {
        ...payload(),
        expires_at: new Date(now + testerEnrollmentDurationMs).toISOString(),
      },
      now
    )
    expect(await verifyTesterInvitation(token, now)).not.toBeNull()
    await expect(
      signTesterInvitation(
        {
          ...payload(),
          expires_at: new Date(
            now + testerEnrollmentDurationMs + 1
          ).toISOString(),
        },
        now
      )
    ).rejects.toThrow('Invalid tester invitation')
    await expect(
      signTesterInvitation({ ...payload(), role: 'admin' } as any, now)
    ).rejects.toThrow()
  })
  it('fails closed when disabled, signing secret is changed, or cohort is rotated', async () => {
    const token = await signTesterInvitation(payload(), now)
    vi.stubEnv('RR_TESTER_COHORT', 'new-cohort')
    expect(await verifyTesterInvitation(token, now)).toBeNull()
    vi.stubEnv('RR_TESTER_COHORT', 'spring-pilot')
    vi.stubEnv(
      'RR_TESTER_INVITE_SECRET',
      'a-completely-different-long-private-secret'
    )
    expect(await verifyTesterInvitation(token, now)).toBeNull()
    vi.stubEnv('RR_TESTER_ENROLLMENT_ENABLED', 'false')
    expect(await verifyTesterInvitation(token, now)).toBeNull()
    await expect(signTesterInvitation(payload(), now)).rejects.toThrow(
      'unavailable'
    )
  })
})
