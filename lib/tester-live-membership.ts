import type { SupabaseClient } from '@supabase/supabase-js'
import { DATABASE_CONFIGURED, REVIEW_AUTH_ONLY, supabaseFetch } from './env'
import { testerAuthOrigin, testerEnrollmentEnabled } from './tester-enrollment'

export const testerMembershipTimeoutMs = 2_500

/** Only middleware gets this one user-authenticated RLS read exception.
 * Auth and every other request retain the existing review request guard. */
export const middlewareSupabaseFetch: typeof fetch = async (input, init) => {
  const url = new URL(
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.href
        : input.url
  )
  const method = (
    init?.method ??
    (typeof input === 'object' && 'method' in input ? input.method : 'GET')
  ).toUpperCase()
  if (
    DATABASE_CONFIGURED &&
    REVIEW_AUTH_ONLY &&
    testerEnrollmentEnabled() &&
    url.origin === testerAuthOrigin() &&
    !url.username &&
    !url.password &&
    !url.hash &&
    url.pathname === '/rest/v1/rr_learning_members' &&
    method === 'GET'
  )
    return fetch(input, { ...init, redirect: 'error' })
  return supabaseFetch(input, init)
}

/** Use the verified user's client and RLS, never a provisioning credential.
 * The live member policy checks revocation, cohort state and current Auth data. */
export async function hasLiveTesterMembership(
  client: Pick<SupabaseClient, 'from'>,
  owner: string
): Promise<boolean> {
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const timedOut = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      controller.abort()
      resolve(null)
    }, testerMembershipTimeoutMs)
  })
  try {
    const result = await Promise.race([
      client
        .from('rr_learning_members')
        .select('user_id,expires_at')
        .eq('user_id', owner)
        .abortSignal(controller.signal)
        .maybeSingle(),
      timedOut,
    ])
    if (
      !result ||
      result.error ||
      !result.data ||
      result.data.user_id !== owner
    )
      return false
    const expiry = result.data.expires_at
    return (
      expiry === null ||
      (typeof expiry === 'string' &&
        Number.isFinite(Date.parse(expiry)) &&
        Date.parse(expiry) > Date.now())
    )
  } catch {
    return false
  } finally {
    clearTimeout(timer)
  }
}
