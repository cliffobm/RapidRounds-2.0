import { createClient } from '@/lib/supabase/server'
import { DATABASE_CONFIGURED } from '@/lib/env'
import { NextRequest, NextResponse } from 'next/server'
import { safeTesterDestination } from '@/lib/tester-access'
export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const next = url.searchParams.get('next')
  let destination = next ? safeTesterDestination(next) : '/account'
  let enrollmentDestination: string | null = null
  if (
    next &&
    next.length <= 2000 &&
    next.startsWith('/') &&
    !next.startsWith('//') &&
    !/[\\\u0000-\u001f\u007f]/.test(next)
  ) {
    const candidate = new URL(next, url.origin)
    if (
      candidate.origin === url.origin &&
      candidate.pathname === '/tester-enroll'
    ) {
      enrollmentDestination = safeTesterDestination(
        candidate.searchParams.get('redirectTo')
      )
      destination = `/tester-enroll?${new URLSearchParams({ redirectTo: enrollmentDestination })}`
    }
  }
  const privateRedirect = (path: string) => {
    const response = NextResponse.redirect(new URL(path, url.origin))
    response.headers.set('Cache-Control', 'private, no-store')
    response.headers.set('Referrer-Policy', 'no-referrer')
    return response
  }
  const fail = () =>
    privateRedirect(
      enrollmentDestination
        ? `/tester-register?${new URLSearchParams({ status: 'callback-error', mode: 'signin', redirectTo: enrollmentDestination })}`
        : '/auth/sign-in?status=callback-error'
    )
  if (!DATABASE_CONFIGURED || url.searchParams.has('error')) return fail()
  const code = url.searchParams.get('code')
  if (!code) return fail()
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (error || !data.user) return fail()
    return privateRedirect(destination)
  } catch {
    return fail()
  }
}
