import { createHmac } from 'node:crypto'
import {
  expect,
  test as base,
  type BrowserContext,
  type Page,
} from '@playwright/test'

const origin = 'http://localhost:3119'
const authOrigin = 'https://ztjudfbsvwqnmqqgkknn.supabase.co'
const invitationSecret =
  'test-only-browser-invitation-secret-not-a-real-credential'
const cohort = 'browser-registration-pilot'
const invitationCookie = 'rr_tester_invitation'
const authCookie = 'sb-ztjudfbsvwqnmqqgkknn-auth-token'
const verifiedOwner = '7ea72f23-942c-4ac4-bb4a-5ac6e1fe0294'

function confirmedSession() {
  const user = {
    id: verifiedOwner,
    aud: 'authenticated',
    role: 'authenticated',
    email: 'student@example.test',
    email_confirmed_at: '2026-01-01T00:00:00.000Z',
    is_anonymous: false,
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: { display_name: 'Student Nurse' },
    identities: [],
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  }
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString('base64url')
  const token =
    encode({ alg: 'HS256', typ: 'JWT' }) +
    '.' +
    encode({
      sub: user.id,
      aud: 'authenticated',
      role: 'authenticated',
      email: user.email,
      iss: authOrigin + '/auth/v1',
      iat: 1767225600,
      exp: 4102444800,
    }) +
    '.synthetic-signature'
  return {
    access_token: token,
    refresh_token: 'synthetic-confirmed-user-refresh',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: 4102444800,
    user,
  }
}

type SignupRequest = {
  email?: string
  password?: string
  name?: string
  redirectTo?: string
  [key: string]: unknown
}
type NetworkGuard = {
  signup: boolean
  signupRequests: SignupRequest[]
  verifiedUser: ReturnType<typeof confirmedSession>['user'] | null
  unexpected: string[]
}

const test = base.extend<{ cloud: NetworkGuard }>({
  cloud: [
    async ({ context }, use) => {
      const state: NetworkGuard = {
        signup: false,
        signupRequests: [],
        verifiedUser: null,
        unexpected: [],
      }
      // Intercept the broker before it reaches the local server: even this
      // feature-on fixture must never send its fake admin key to hosted Auth.
      await context.route(
        (url) =>
          url.origin === origin && url.pathname === '/api/tester-register',
        async (route) => {
          if (state.signup && route.request().method() === 'POST') {
            state.signupRequests.push(
              route.request().postDataJSON() as SignupRequest
            )
            await route.fulfill({
              status: 200,
              json: { status: 'confirmation-required' },
            })
            return
          }
          state.unexpected.push(
            `${route.request().method()} /api/tester-register`
          )
          await route.abort('blockedbyclient')
        }
      )
      await context.route(
        /^https?:\/\/[^/]+\.supabase\.(?:co|in)(?:\/|$)/,
        async (route) => {
          const request = route.request(),
            url = new URL(request.url())
          const allowedIdentity =
            state.verifiedUser &&
            url.origin === authOrigin &&
            url.pathname === '/auth/v1/user'
          const cors = {
            'Access-Control-Allow-Origin': origin,
            'Access-Control-Allow-Methods': 'GET, OPTIONS',
            'Access-Control-Allow-Headers':
              'apikey, authorization, content-type, x-client-info, x-supabase-api-version',
            'Access-Control-Allow-Credentials': 'true',
          }
          if (allowedIdentity && request.method() === 'OPTIONS') {
            await route.fulfill({ status: 204, headers: cors })
            return
          }
          if (allowedIdentity && request.method() === 'GET') {
            await route.fulfill({
              status: 200,
              contentType: 'application/json',
              headers: cors,
              body: JSON.stringify(state.verifiedUser),
            })
            return
          }
          state.unexpected.push(
            `${request.method()} ${url.origin}${url.pathname}`
          )
          await route.abort('blockedbyclient')
        }
      )
      await use(state)
      expect(
        state.unexpected,
        'No unhandled browser Auth or data request may reach Supabase'
      ).toEqual([])
    },
    { auto: true },
  ],
})

async function useConfirmedIdentity(
  context: BrowserContext,
  cloud: NetworkGuard
) {
  const session = confirmedSession()
  cloud.verifiedUser = session.user
  await context.addCookies([
    {
      name: authCookie,
      value:
        'base64-' + Buffer.from(JSON.stringify(session)).toString('base64url'),
      url: origin,
      sameSite: 'Lax',
    },
  ])
}

/** Sign independently of application helpers so the route checks a protocol fixture. */
function invitation({
  expired = false,
  tampered = false,
}: { expired?: boolean; tampered?: boolean } = {}) {
  const now = Date.now()
  const payload = {
    v: 1,
    cohort,
    issued_at: new Date(
      now - (expired ? 2 * 86_400_000 : 60_000)
    ).toISOString(),
    expires_at: new Date(
      now + (expired ? -86_400_000 : 86_400_000)
    ).toISOString(),
  }
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = createHmac('sha256', invitationSecret)
    .update(encoded)
    .digest('base64url')
  return `${encoded}.${tampered ? (signature[0] === 'a' ? 'b' : 'a') + signature.slice(1) : signature}`
}

async function openInvitation(page: Page, redirectTo = '/home') {
  const token = invitation()
  await page.goto(
    `/tester-invite?token=${encodeURIComponent(token)}&redirectTo=${encodeURIComponent(redirectTo)}`
  )
  await expect(
    page.getByRole('heading', { name: 'Join RapidRounds', exact: true })
  ).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/tester-register')
  expect(new URL(page.url()).searchParams.has('token')).toBe(false)
  return token
}

async function assertPrivateCookie(context: BrowserContext, token: string) {
  const cookie = (await context.cookies(origin)).find(
    (item) => item.name === invitationCookie
  )
  expect(cookie).toMatchObject({
    value: token,
    httpOnly: true,
    secure: true,
    sameSite: 'Lax',
    path: '/',
  })
}

test('a fresh visitor sees a closed registration page without an invitation', async ({
  page,
  cloud,
}) => {
  await page.goto('/tester-register')
  await expect(page.getByRole('status')).toContainText(
    'Open your invitation link'
  )
  await expect(page.getByLabel('Email', { exact: true })).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Create account', exact: true })
  ).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Continue with Google' })
  ).toHaveCount(0)
  expect(cloud.signupRequests).toEqual([])
})

for (const kind of ['expired', 'tampered'] as const) {
  test(`${kind} invitations cannot expose registration or set a pending cookie`, async ({
    page,
    context,
  }) => {
    const response = await page.goto(
      `/tester-invite?token=${encodeURIComponent(invitation({ [kind]: true }))}`
    )
    expect(response?.status()).toBe(403)
    expect(response?.headers()['cache-control']).toMatch(/no-store/i)
    expect(response?.headers()['referrer-policy']).toBe('no-referrer')
    expect(
      (await context.cookies()).some((item) => item.name === invitationCookie)
    ).toBe(false)
    await page.goto('/tester-register')
    await expect(page.getByRole('status')).toContainText(
      'Open your invitation link'
    )
    await expect(page.getByLabel('Email', { exact: true })).toHaveCount(0)
  })
}

test('a signed private invitation becomes an HttpOnly cookie and leaves a clean phone registration URL', async ({
  page,
  context,
}) => {
  const token = await openInvitation(
    page,
    '/practice?collection=medications-safety'
  )
  await assertPrivateCookie(context, token)
  expect(await page.evaluate(() => document.cookie)).not.toContain(
    invitationCookie
  )
  expect(new URL(page.url()).searchParams.get('redirectTo')).toBe(
    '/practice?collection=medications-safety'
  )
  await expect(page.getByLabel('Email', { exact: true })).toBeEnabled()
  await expect(
    page.getByRole('button', { name: 'Continue with Google' })
  ).toHaveCount(0)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true)
  await page.evaluate(() => document.fonts.ready)
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const violations = await page.evaluate(async () =>
    (
      await (window as any).axe.run(document.querySelector('.rr-auth-review'), {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag22aa'] },
      })
    ).violations.map((v: any) => ({
      id: v.id,
      nodes: v.nodes.map((n: any) => n.target),
    }))
  )
  expect(violations).toEqual([])
  await page.screenshot({
    path: 'registration-test-results/registration-390.png',
    fullPage: true,
  })
})

test('invited email registration uses the same-origin broker and waits for email confirmation', async ({
  page,
  context,
  cloud,
}) => {
  cloud.signup = true
  await openInvitation(page, '/evolving/case-room-kidney-trend')
  await page
    .getByLabel('Name (optional)', { exact: true })
    .fill('Student Nurse')
  await page.getByLabel('Email', { exact: true }).fill('student@example.test')
  await page
    .getByLabel('Password', { exact: true })
    .fill('test-only-student-password')
  await page
    .getByRole('button', { name: 'Create account', exact: true })
    .click()
  await expect(
    page.getByText('Check your email', { exact: true })
  ).toBeVisible()
  expect(cloud.signupRequests).toHaveLength(1)
  expect(cloud.signupRequests[0]).toMatchObject({
    email: 'student@example.test',
    password: 'test-only-student-password',
    name: 'Student Nurse',
    redirectTo: '/evolving/case-room-kidney-trend',
  })
  expect(cloud.signupRequests[0]).not.toHaveProperty('data')
  expect(cloud.signupRequests[0]).not.toHaveProperty('role')
  expect(cloud.signupRequests[0]).not.toHaveProperty('app_metadata')
  expect(new URL(page.url()).pathname).toBe('/tester-register')
  expect(
    (await context.cookies(origin)).some((cookie) => cookie.name === authCookie)
  ).toBe(false)
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('')
  await expect(
    page.getByRole('button', { name: 'Join review', exact: true })
  ).toHaveCount(0)
  // Successful existing-account Auth exchange is unit-covered. This browser
  // check changes the form only, keeping every real Auth endpoint unreachable.
  await page
    .getByRole('button', {
      name: 'Already have an account? Sign in',
      exact: true,
    })
    .click()
  await expect(
    page.getByRole('button', { name: 'Sign in and continue', exact: true })
  ).toBeEnabled()
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute(
    'autocomplete',
    'current-password'
  )
  await expect(page.getByLabel('Name (optional)', { exact: true })).toHaveCount(
    0
  )
})

test('Join review uses a same-origin enrollment POST and navigates only after a successful mocked response', async ({
  page,
  context,
  cloud,
}) => {
  await openInvitation(page)
  await useConfirmedIdentity(context, cloud)
  await page.goto('/tester-enroll?redirectTo=%2Fpractice')
  let posted: unknown
  await page.route(
    (url) => url.origin === origin && url.pathname === '/api/tester-enroll',
    async (route) => {
      expect(route.request().method()).toBe('POST')
      posted = route.request().postDataJSON()
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'enrolled',
          redirectTo: '/practice',
          owner: verifiedOwner,
        }),
      })
    }
  )
  // Never let a fixture session/navigation enter server-side Auth validation.
  // This is a UI handoff contract, not a credentialed membership walkthrough.
  await page.route(
    (url) => url.origin === origin && url.pathname === '/practice',
    async (route) => {
      if (!route.request().isNavigationRequest()) {
        await route.abort('blockedbyclient')
        return
      }
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<!doctype html><html><body><h1>Local review destination</h1></body></html>',
      })
    }
  )
  await page.getByRole('button', { name: 'Join review', exact: true }).click()
  await expect(page).toHaveURL(`${origin}/practice`)
  await expect(
    page.getByRole('heading', { name: 'Local review destination' })
  ).toBeVisible()
  expect(posted).toEqual({
    redirectTo: '/practice',
    expectedOwner: verifiedOwner,
  })
  expect(cloud.signupRequests).toEqual([])
})

for (const status of [401, 403]) {
  test(`denied enrollment ${status} keeps the tester on the confirmation page`, async ({
    page,
    context,
    cloud,
  }) => {
    await openInvitation(page)
    await useConfirmedIdentity(context, cloud)
    await page.goto('/tester-enroll')
    await page.route(
      (url) => url.origin === origin && url.pathname === '/api/tester-enroll',
      (route) =>
        route.fulfill({
          status,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'private backend detail' }),
        })
    )
    await page.getByRole('button', { name: 'Join review', exact: true }).click()
    await expect(
      page
        .getByRole('region', { name: 'Join the review', exact: true })
        .getByRole('alert')
    ).toContainText(
      status === 401 ? 'confirmed email' : 'invitation is no longer valid'
    )
    await expect(
      page.getByText('private backend detail', { exact: true })
    ).toHaveCount(0)
    await expect(
      page.getByRole('button', { name: 'Join review', exact: true })
    ).toBeEnabled()
    expect(new URL(page.url()).pathname).toBe('/tester-enroll')
  })
}

test('session refresh recovery offers sign-in without claiming a successful navigation', async ({
  page,
  context,
  cloud,
}) => {
  await openInvitation(page, '/evolving/case-room-kidney-trend')
  await useConfirmedIdentity(context, cloud)
  await page.goto(
    '/tester-enroll?redirectTo=%2Fevolving%2Fcase-room-kidney-trend'
  )
  await page.route(
    (url) => url.origin === origin && url.pathname === '/api/tester-enroll',
    (route) =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 'session-refresh-required',
          error: 'untrusted private detail',
        }),
      })
  )
  await page.getByRole('button', { name: 'Join review', exact: true }).click()
  const form = page.getByRole('region', {
    name: 'Join the review',
    exact: true,
  })
  await expect(form.getByRole('status')).toHaveText(
    'Your tester access is ready. Sign in again to continue.'
  )
  await expect(
    form.getByRole('link', { name: 'Sign in again', exact: false })
  ).toHaveAttribute(
    'href',
    '/tester-login?redirectTo=%2Fevolving%2Fcase-room-kidney-trend'
  )
  await expect(
    form.getByRole('button', { name: 'Join review', exact: true })
  ).toHaveCount(0)
  await expect(
    page.getByText('untrusted private detail', { exact: true })
  ).toHaveCount(0)
  expect(new URL(page.url()).pathname).toBe('/tester-enroll')
})

test('an invitation does not unlock private learning or disabled durable storage before enrollment', async ({
  page,
  context,
}) => {
  await openInvitation(page)
  for (const path of [
    '/home',
    '/practice',
    '/evolving/case-room-kidney-trend',
  ]) {
    const response = await context.request.get(path, { maxRedirects: 0 })
    expect([302, 303, 307, 308]).toContain(response.status())
    const destination = new URL(response.headers().location, origin)
    expect(destination.pathname).toBe('/tester-login')
    expect(destination.searchParams.get('redirectTo')).toBe(path)
  }
  const disabled = await context.request.get('/api/challenge-benchmark', {
    maxRedirects: 0,
  })
  expect(disabled.status()).toBe(503)
})
