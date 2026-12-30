import { NextRequest, NextResponse } from 'next/server'
import {
  enrollmentReady,
  isVerifiedTesterIdentity,
} from '@/lib/tester-enrollment'
import {
  invitationCookieName,
  verifyTesterInvitation,
} from '@/lib/tester-invitations'
import {
  enrollTrustedTester,
  TesterEnrollmentError,
} from '@/lib/tester-enrollment-server'
import { createClient } from '@/lib/supabase/server'
import { safeTesterDestination } from '@/lib/tester-access'
import { boundedTesterJsonBody } from '@/lib/tester-request-body'

export const runtime = 'nodejs'

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  })
}

export async function POST(request: NextRequest) {
  if (!enrollmentReady())
    return reply({ error: 'Tester registration is not available yet.' }, 503)
  if (
    request.headers.get('origin') !== request.nextUrl.origin ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return reply(
      { error: 'Open the invitation from this review site and try again.' },
      403
    )
  if (
    !/^application\/json(?:;|$)/i.test(
      request.headers.get('content-type') ?? ''
    )
  )
    return reply({ error: 'Send a valid registration request.' }, 400)
  const token = request.cookies.get(invitationCookieName)?.value
  if (!(await verifyTesterInvitation(token)))
    return reply(
      { error: 'Open a valid class invitation link before joining.' },
      403
    )
  let redirectTo = '/home'
  let expectedOwner = ''
  try {
    const length = request.headers.get('content-length')
    if (length && (!/^\d+$/.test(length) || Number(length) > 4096))
      return reply({ error: 'Send a valid registration request.' }, 400)
    const body = await boundedTesterJsonBody(request)
    if (
      body === null ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).some(
        (field) => field !== 'redirectTo' && field !== 'expectedOwner'
      ) ||
      !('expectedOwner' in body) ||
      typeof body.expectedOwner !== 'string' ||
      !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(
        body.expectedOwner
      ) ||
      ('redirectTo' in body && typeof body.redirectTo !== 'string')
    )
      return reply({ error: 'Send a valid registration request.' }, 400)
    expectedOwner = body.expectedOwner
    redirectTo = safeTesterDestination(
      'redirectTo' in body ? body.redirectTo : '/home'
    )
  } catch {
    return reply({ error: 'Send a valid registration request.' }, 400)
  }
  const now = Date.now()
  try {
    const client = await createClient()
    const { data, error } = await client.auth.getUser()
    if (error || !isVerifiedTesterIdentity(data.user, now))
      return reply(
        { error: 'Sign in with a verified email address before joining.' },
        401
      )
    if (data.user.id !== expectedOwner)
      return reply(
        { error: 'Your account changed. Sign in again before joining.' },
        403
      )
    const result = await enrollTrustedTester(data.user, token, now)
    {
      const refreshRequired = () =>
        reply(
          {
            error: 'Tester access was created. Sign in again to continue.',
            code: 'session-refresh-required',
          },
          503
        )
      try {
        const refreshed = await client.auth.refreshSession()
        if (refreshed.error || !refreshed.data.session) return refreshRequired()
        const current = await client.auth.getUser()
        if (
          current.error ||
          !isVerifiedTesterIdentity(current.data.user, now) ||
          current.data.user.id !== data.user.id
        )
          return refreshRequired()
      } catch {
        return refreshRequired()
      }
    }
    const response = reply({
      status: result.status,
      redirectTo,
      owner: data.user.id,
    })
    response.cookies.set(invitationCookieName, '', {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    })
    return response
  } catch (error) {
    return error instanceof TesterEnrollmentError
      ? reply({ error: error.message }, error.status)
      : reply(
          { error: 'Tester enrollment is unavailable. Try again shortly.' },
          503
        )
  }
}
