import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import {
  enrollmentReady,
  recordValue,
  testerAuthOrigin,
} from '@/lib/tester-enrollment'
import {
  invitationCookieName,
  verifyTesterInvitation,
} from '@/lib/tester-invitations'
import {
  testerProvisioningRpc,
  TesterEnrollmentError,
} from '@/lib/tester-enrollment-server'
import { boundedTesterJsonBody } from '@/lib/tester-request-body'
import { safeTesterDestination } from '@/lib/tester-access'
import { SUPABASE_CONFIG, supabaseFetch } from '@/lib/env'

export const runtime = 'nodejs'
const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: {
      'Cache-Control': 'private, no-store, max-age=0',
      'Referrer-Policy': 'no-referrer',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  })
const invalid = () =>
  reply({ error: 'Send a valid registration request.' }, 400)

/** Never return a role, entitlement, session, or confirmation bypass. */
export async function POST(request: NextRequest) {
  if (!enrollmentReady())
    return reply({ error: 'Tester registration is not available yet.' }, 503)
  if (
    request.headers.get('origin') !== request.nextUrl.origin ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return reply({ error: 'Open your invitation on this review site.' }, 403)
  const now = Date.now()
  const invitation = await verifyTesterInvitation(
    request.cookies.get(invitationCookieName)?.value,
    now
  )
  if (!invitation)
    return reply(
      { error: 'Open a valid class invitation before registering.' },
      403
    )
  if (
    !/^application\/json(?:;|$)/i.test(
      request.headers.get('content-type') ?? ''
    )
  )
    return invalid()
  let input: {
    email: string
    password: string
    name?: string
    redirectTo?: string
  }
  try {
    const body = recordValue(await boundedTesterJsonBody(request))
    if (
      !body ||
      Object.keys(body).some(
        (key) => !['email', 'password', 'name', 'redirectTo'].includes(key)
      ) ||
      typeof body.email !== 'string' ||
      typeof body.password !== 'string' ||
      (body.name !== undefined && typeof body.name !== 'string') ||
      (body.redirectTo !== undefined && typeof body.redirectTo !== 'string')
    )
      return invalid()
    const email = body.email.trim().toLowerCase()
    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      body.password.length < 12 ||
      body.password.length > 128 ||
      /[\u0000-\u001f\u007f]/.test(body.password) ||
      (typeof body.name === 'string' &&
        (body.name.length > 80 || /[\u0000-\u001f\u007f]/.test(body.name)))
    )
      return invalid()
    input = {
      email,
      password: body.password,
      ...(typeof body.name === 'string' && body.name.trim()
        ? { name: body.name.trim() }
        : {}),
      redirectTo: safeTesterDestination(body.redirectTo),
    }
  } catch {
    return invalid()
  }
  try {
    const ticket = Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
      n.toString(16).padStart(2, '0')
    ).join('')
    const hash = Array.from(
      new Uint8Array(
        await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ticket))
      ),
      (n) => n.toString(16).padStart(2, '0')
    ).join('')
    const created = await testerProvisioningRpc('rr_tester_signup_ticket', {
      signup_email: input.email,
      ticket_hash: hash,
      invited_cohort: invitation.cohort,
      ticket_expires_at: new Date(
        Math.min(now + 5 * 60_000, Date.parse(invitation.expires_at))
      ).toISOString(),
    })
    if (created !== true) throw Error('Ticket unavailable')
    // Signup cannot overwrite an existing session. Only its PKCE verifier cookie
    // is retained; an unexpected auto-confirm session is rejected and discarded.
    const verifierName = 'sb-ztjudfbsvwqnmqqgkknn-auth-token-code-verifier'
    const verifierCookies: {
      name: string
      value: string
      options: CookieOptions
    }[] = []
    const client = createServerClient(
      testerAuthOrigin()!,
      SUPABASE_CONFIG.anonKey,
      {
        global: { fetch: supabaseFetch },
        cookieOptions: {
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          path: '/',
        },
        cookies: {
          getAll: () => [],
          setAll: (values) => {
            for (const cookie of values)
              if (
                cookie.name === verifierName ||
                cookie.name.startsWith(verifierName + '.')
              )
                verifierCookies.push(cookie)
          },
        },
      }
    )
    const destination = `/tester-enroll?${new URLSearchParams({ redirectTo: input.redirectTo! })}`
    const { data, error } = await client.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          ...(input.name ? { display_name: input.name } : {}),
          rr_signup_ticket: ticket,
        },
        emailRedirectTo: `${request.nextUrl.origin}/auth/callback?next=${encodeURIComponent(destination)}`,
      },
    })
    if (error) {
      const code = String(error.code ?? '')
      if (code === 'weak_password')
        return reply(
          { code, error: 'Choose a longer, less common password.' },
          400
        )
      if (
        code === 'over_request_rate_limit' ||
        code === 'over_email_send_rate_limit'
      )
        return reply(
          { code, error: 'Too many attempts. Try again later.' },
          429
        )
      throw Error('Signup unavailable')
    }
    if (data.session) throw Error('Email confirmation is required')
    const response = reply({ status: 'confirmation-required' })
    for (const { name, value, options } of verifierCookies)
      response.cookies.set(name, value, options)
    return response
  } catch (error) {
    return error instanceof TesterEnrollmentError
      ? reply({ error: error.message }, error.status)
      : reply({ error: 'Registration is unavailable. Try again shortly.' }, 503)
  }
}
