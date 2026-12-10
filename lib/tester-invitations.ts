import {
  enrollmentReady,
  recordValue,
  testerEnrollmentCohort,
  testerEnrollmentDurationMs,
  testerExpiryTimestamp,
} from './tester-enrollment'

export const invitationCookieName = 'rr_tester_invitation'
export type TesterInvitation = {
  v: 1
  cohort: string
  issued_at: string
  expires_at: string
}

function encode(bytes: Uint8Array): string {
  let binary = ''
  for (const value of bytes) binary += String.fromCharCode(value)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decode(value: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null
  try {
    const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
    const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
    const bytes = Uint8Array.from(binary, (character) =>
      character.charCodeAt(0)
    )
    return encode(bytes) === value ? bytes : null
  } catch {
    return null
  }
}

async function key() {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(process.env.RR_TESTER_INVITE_SECRET!),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )
}

function validPayload(value: unknown, now: number): value is TesterInvitation {
  const payload = recordValue(value)
  if (
    !payload ||
    Object.keys(payload).length !== 4 ||
    !['v', 'cohort', 'issued_at', 'expires_at'].every((field) =>
      Object.prototype.hasOwnProperty.call(payload, field)
    ) ||
    payload.v !== 1 ||
    payload.cohort !== testerEnrollmentCohort()
  )
    return false
  const issued = testerExpiryTimestamp(payload.issued_at)
  const expires = testerExpiryTimestamp(payload.expires_at)
  return (
    Number.isFinite(now) &&
    issued !== null &&
    expires !== null &&
    issued <= now &&
    expires > now &&
    expires > issued &&
    expires - issued <= testerEnrollmentDurationMs
  )
}

/** Reusable cohort invitation; an expired invitation stops new joins only. */
export async function signTesterInvitation(
  value: { cohort: string; expires_at: string },
  now = Date.now()
): Promise<string> {
  if (
    !enrollmentReady() ||
    !recordValue(value) ||
    Object.keys(value).length !== 2 ||
    !Object.prototype.hasOwnProperty.call(value, 'cohort') ||
    !Object.prototype.hasOwnProperty.call(value, 'expires_at') ||
    !Number.isFinite(now)
  )
    throw new Error('Tester invitations are unavailable')
  const payload: TesterInvitation = {
    v: 1,
    cohort: value.cohort,
    issued_at: new Date(now).toISOString(),
    expires_at: value.expires_at,
  }
  if (!validPayload(payload, now)) throw new Error('Invalid tester invitation')
  const encoded = encode(new TextEncoder().encode(JSON.stringify(payload)))
  const signature = await crypto.subtle.sign(
    'HMAC',
    await key(),
    new TextEncoder().encode(encoded)
  )
  return `${encoded}.${encode(new Uint8Array(signature))}`
}

export async function verifyTesterInvitation(
  token: unknown,
  now = Date.now()
): Promise<TesterInvitation | null> {
  if (
    !enrollmentReady() ||
    typeof token !== 'string' ||
    token.length > 2048 ||
    token.split('.').length !== 2
  )
    return null
  try {
    const [encoded, signaturePart] = token.split('.')
    const bytes = decode(encoded!)
    const signature = decode(signaturePart!)
    if (!bytes || !signature || bytes.length > 1024 || signature.length !== 32)
      return null
    const signatureBuffer = new ArrayBuffer(signature.byteLength)
    new Uint8Array(signatureBuffer).set(signature)
    const verified = await crypto.subtle.verify(
      'HMAC',
      await key(),
      signatureBuffer,
      new TextEncoder().encode(encoded!)
    )
    if (!verified) return null
    const payload: unknown = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    )
    return validPayload(payload, now) ? payload : null
  } catch {
    return null
  }
}
