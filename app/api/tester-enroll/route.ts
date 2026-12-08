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

async function boundedJsonBody(request: NextRequest): Promise<unknown> {
  if (!request.body) throw new Error('Missing registration request')
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let timer: ReturnType<typeof setTimeout> | undefined
  const read = async () => {
    let bytes = 0
    let text = ''
    while (true) {
      const result = await reader.read()
      if (result.done) break
      bytes += result.value.byteLength
      if (bytes > 4096) throw new Error('Registration request is too large')
      text += decoder.decode(result.value, { stream: true })
    }
    text += decoder.decode()
    return JSON.parse(text) as unknown
  }
  const deadline = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      // Cancel without awaiting an untrusted stream's cancellation callback.
      void reader.cancel().catch(() => {})
      reject(new Error('Registration request took too long'))
    }, 3000)
  })
  try {
    return await Promise.race([read(), deadline])
  } catch (error) {
    void reader.cancel().catch(() => {})
    throw error
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    reader.releaseLock()
  }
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
  try {
    const length = request.headers.get('content-length')
    if (length && (!/^\d+$/.test(length) || Number(length) > 4096))
      return reply({ error: 'Send a valid registration request.' }, 400)
    const body = await boundedJsonBody(request)
    if (
      body === null ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).some((field) => field !== 'redirectTo') ||
      ('redirectTo' in body && typeof body.redirectTo !== 'string')
    )
      return reply({ error: 'Send a valid registration request.' }, 400)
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
    const result = await enrollTrustedTester(data.user, token, now)
    if (result.status === 'enrolled') {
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
      } catch {
        return refreshRequired()
      }
    }
    const response = reply({ status: result.status, redirectTo })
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
