import { NextRequest, NextResponse } from 'next/server'
import { enrollmentReady } from '@/lib/tester-enrollment'
import {
  invitationCookieName,
  verifyTesterInvitation,
} from '@/lib/tester-invitations'
import { safeTesterDestination } from '@/lib/tester-access'

export const runtime = 'nodejs'

function privateResponse(response: NextResponse) {
  response.headers.set('Cache-Control', 'private, no-store, max-age=0')
  response.headers.set('Referrer-Policy', 'no-referrer')
  response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
  return response
}

export async function GET(request: NextRequest) {
  if (!enrollmentReady())
    return privateResponse(
      NextResponse.json(
        { error: 'Tester registration is not available yet.' },
        { status: 503 }
      )
    )
  const params = request.nextUrl.searchParams
  const now = Date.now()
  const invitation =
    params.getAll('token').length === 1 &&
    params.getAll('redirectTo').length <= 1 &&
    [...params.keys()].every(
      (field) => field === 'token' || field === 'redirectTo'
    )
      ? await verifyTesterInvitation(params.get('token'), now)
      : null
  if (!invitation)
    return privateResponse(
      NextResponse.json(
        {
          error:
            'This invitation is invalid or has expired. Ask your organizer for a current link.',
        },
        { status: 403 }
      )
    )
  const destination = new URL('/tester-register', request.url)
  destination.searchParams.set(
    'redirectTo',
    safeTesterDestination(params.get('redirectTo'))
  )
  const response = privateResponse(NextResponse.redirect(destination))
  response.cookies.set(invitationCookieName, params.get('token')!, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: Math.max(
      1,
      Math.floor((Date.parse(invitation.expires_at) - now) / 1000)
    ),
  })
  return response
}
