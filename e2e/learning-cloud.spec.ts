import { expect, test, type Browser, type Page, type Route } from '@playwright/test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { remediationPacks } from '../lib/learning/remediation-packs'
import type { RemediationPackId } from '../lib/learning/remediation-types'
import type { RemediationSession } from '../lib/learning/remediation-pathway'
import type { ReviewEnvelope, CloudReviewRecord, ReviewWrite } from '../lib/learning/review-cloud-contract'
import type { AttemptRecord } from '../lib/learning/attempt-history'

const origin = 'http://localhost:3123'
const authOrigin = 'https://ztjudfbsvwqnmqqgkknn.supabase.co'
const authCookie = 'sb-ztjudfbsvwqnmqqgkknn-auth-token'
const ownerA = '11111111-1111-4111-8111-111111111111'
const ownerB = '22222222-2222-4222-8222-222222222222'
const activeKey = (packId: RemediationPackId) => 'rapidrounds-remediation-v1' + (packId === 'medication-safety' ? '' : ':' + packId)
const scoped = (owner: string, key: string) => `rr.learner.v2:${owner}:${key}`
const archiveKey = (packId: RemediationPackId) => activeKey(packId).replace('remediation-v1', 'remediation-archive-v1')
const fixtureAttempt: AttemptRecord = {
  id: 'cloud-browser-completed-practice', kind: 'practice', contentId: 'fixture-topic',
  title: 'Device practice result', revision: 'fixture-1', level: 'foundation',
  mode: 'check', variant: '', correct: 4, answered: 5, skipped: 0, assisted: 0,
  completedAt: '2026-12-11T12:10:00.000Z', source: 'tracked', href: '/practice', skills: [],
}
function authSession(owner: string) {
  const user = { id: owner, aud: 'authenticated', role: 'authenticated',
    email: owner === ownerA ? 'device-a@example.test' : 'device-b@example.test',
    email_confirmed_at: '2026-01-01T00:00:00.000Z', phone: '',
    app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: {},
    identities: [], created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z' }
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const token = encode({ alg: 'HS256', typ: 'JWT' }) + '.' +
    encode({ sub: owner, aud: 'authenticated', role: 'authenticated', email: user.email,
      iss: authOrigin + '/auth/v1', iat: 1767225600, exp: 4102444800 }) + '.synthetic-signature'
  return { access_token: token, refresh_token: 'synthetic-refresh-token-' + owner,
    token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user }
}
function currentEnvelope(packId: RemediationPackId, answered = 0): ReviewEnvelope {
  const pack = remediationPacks.find((pack) => pack.id === packId)!
  const start = '2026-12-11T12:00:00.000Z'
  const answers = pack.steps.slice(0, answered).map((item, index) => ({
    itemId: item.id, selected: item.correct,
    answeredAt: new Date(Date.parse(start) + (index + 1) * 60_000).toISOString(),
  }))
  const session: RemediationSession = {
    formatVersion: 1, id: 'review:browser:' + packId, ownerId: ownerA, packId,
    revision: pack.revision, startedAt: start,
    updatedAt: answers.at(-1)?.answeredAt ?? start, answers,
    dueAt: answered >= 8 ? '2026-12-12T12:08:00.000Z' : null,
  }
  return { formatVersion: 1, packId, activeRaw: JSON.stringify(session), archives: [] }
}
class FakeAccount {
  reviews = new Map<string, CloudReviewRecord>()
  attempts = new Map<string, AttemptRecord>()
  checkpoints = new Map<string, { key: string; version: number; value: unknown }>()
  operations = new Set<string>()
  writes: ReviewWrite[] = []
  violations: string[] = []
  loseNextAck = false
  holdNextWrite: Promise<void> | null = null
  key(owner: string, packId: string) { return owner + ':' + packId }
  async learning(route: Route, owner: string, offline: boolean) {
    if (offline) return route.abort('internetdisconnected')
    const request = route.request()
    if (request.method() === 'POST') {
      const body = request.postDataJSON()
      if (body.expectedOwner !== owner) {
        this.violations.push('learning owner mismatch')
        return route.fulfill({ status: 409, json: { error: 'owner mismatch' } })
      }
      for (const attempt of body.attempts ?? [])
        if (!this.attempts.has(this.key(owner, attempt.id))) this.attempts.set(this.key(owner, attempt.id), attempt)
      const saved = [], conflicts = []
      for (const record of body.records ?? []) {
        const key = this.key(owner, record.key), previous = this.checkpoints.get(key)
        if (previous && previous.version !== record.version && JSON.stringify(previous.value) !== JSON.stringify(record.value)) conflicts.push(previous)
        else {
          const next = { key: record.key, value: record.value, version: (previous?.version ?? 0) + 1 }
          this.checkpoints.set(key, next); saved.push({ key: next.key, version: next.version })
        }
      }
      return route.fulfill({ json: { owner, saved, conflicts,
        attempts: (body.attempts ?? []).map((attempt: AttemptRecord) => this.attempts.get(this.key(owner, attempt.id))),
        summary: { attempts: [...this.attempts.keys()].filter((key) => key.startsWith(owner + ':')).length, roundIds: [] } } })
    }
    return route.fulfill({ json: { owner,
      attempts: [...this.attempts].filter(([key]) => key.startsWith(owner + ':')).map(([, value]) => value),
      records: [...this.checkpoints].filter(([key]) => key.startsWith(owner + ':')).map(([, value]) => value),
      hasMore: false, summary: { attempts: [...this.attempts.keys()].filter((key) => key.startsWith(owner + ':')).length, roundIds: [] } } })
  }
  async review(route: Route, owner: string, offline: boolean) {
    if (offline) return route.abort('internetdisconnected')
    if (route.request().method() === 'GET')
      return route.fulfill({ json: { owner, reviews: [...this.reviews].filter(([key]) => key.startsWith(owner + ':')).map(([, value]) => value) } })
    const body = route.request().postDataJSON() as ReviewWrite
    if (body.expectedOwner !== owner) {
      this.violations.push('review owner mismatch')
      return route.fulfill({ status: 409, json: { error: 'owner mismatch' } })
    }
    this.writes.push(body)
    const key = this.key(owner, body.packId), operation = owner + ':' + body.operationId
    const previous = this.reviews.get(key)
    if (this.holdNextWrite) {
      const hold = this.holdNextWrite
      this.holdNextWrite = null
      await hold
    }
    if (this.operations.has(operation))
      return route.fulfill({ json: { owner, saved: true, record: this.reviews.get(key) } })
    if (previous && previous.version !== body.version)
      return route.fulfill({ json: { owner, saved: false, conflict: true, record: previous } })
    const record: CloudReviewRecord = { packId: body.packId, version: (previous?.version ?? 0) + 1, envelope: body.envelope }
    this.reviews.set(key, record); this.operations.add(operation)
    if (this.loseNextAck) { this.loseNextAck = false; return route.abort('failed') }
    return route.fulfill({ json: { owner, saved: true, record } })
  }
}
async function device(browser: Browser, server: FakeAccount, owner = ownerA, seed: Record<string, string> = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' })
  const state = { offline: false }
  const session = authSession(owner)
  await context.addCookies([{ name: authCookie, value: 'base64-' + Buffer.from(JSON.stringify(session)).toString('base64url'), url: origin, sameSite: 'Lax' }])
  await context.addInitScript((seed) => {
    for (const [key, raw] of Object.entries(seed))
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw)
  }, seed)
  // Fulfill/abort every browser request to the Auth service. No hosted network
  // access, real users, service keys or production data are part of this test.
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin === authOrigin) {
      if (url.pathname === '/auth/v1/user' && route.request().method() === 'GET')
        return route.fulfill({ json: session.user })
      if (url.pathname === '/auth/v1/token' && route.request().method() === 'POST')
        return route.fulfill({ json: session })
      if (url.pathname === '/auth/v1/logout' && route.request().method() === 'POST')
        return route.fulfill({ status: 204, body: '' })
      server.violations.push('unexpected Auth operation ' + url.pathname)
      return route.abort('blockedbyclient')
    }
    if (/\.supabase\.(co|in)$/.test(url.hostname) || url.origin !== origin && !['data:', 'blob:'].includes(url.protocol)) {
      server.violations.push('unexpected external request ' + url.origin)
      return route.abort('blockedbyclient')
    }
    if (url.pathname === '/api/learning-progress') return server.learning(route, owner, state.offline)
    if (url.pathname === '/api/review-progress') return server.review(route, owner, state.offline)
    if (url.pathname.startsWith('/api/')) {
      server.violations.push('unexpected application API ' + url.pathname)
      return route.abort('blockedbyclient')
    }
    return route.continue()
  })
  return { context, state, page: await context.newPage() }
}
async function saved(page: Page) {
  await expect(page.locator('.learning-sync:visible').getByText('Progress saved to your account', { exact: true }).first()).toBeVisible()
}
async function downloadExport(page: Page) {
  const downloaded = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export progress', exact: true }).click()
  const stream = await (await downloaded).createReadStream()
  if (!stream) throw Error('No progress export stream')
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(Buffer.from(chunk))
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}
test('separate devices restore activity results and all review packs, including exact delayed-recheck times', async ({ browser }) => {
  const server = new FakeAccount()
  const envelopes = remediationPacks.map((pack) => currentEnvelope(pack.id, 8))
  const seed = Object.fromEntries(envelopes.map((envelope) => [scoped(ownerA, activeKey(envelope.packId)), envelope.activeRaw!]))
  seed[scoped(ownerA, 'rapidrounds-attempt-history-v1')] = JSON.stringify([fixtureAttempt])
  const first = await device(browser, server, ownerA, seed)
  const second = await device(browser, server)
  try {
    await first.page.goto(origin + '/progress')
    await saved(first.page)
    await expect.poll(() => server.reviews.size).toBe(3)
    expect(server.attempts.size).toBe(1)
    await second.page.clock.install({ time: new Date('2026-12-11T13:00:00.000Z') })
    await second.page.goto(origin + '/progress')
    await saved(second.page)
    await expect(second.page.getByRole('heading', { name: fixtureAttempt.title })).toBeVisible()
    for (const envelope of envelopes) {
      const raw = await second.page.evaluate((key) => localStorage.getItem(key), scoped(ownerA, activeKey(envelope.packId)))
      expect(raw).toBe(envelope.activeRaw)
      expect(JSON.parse(raw!).dueAt).toBe('2026-12-12T12:08:00.000Z')
    }
    await second.page.goto(origin + '/review/cardiorespiratory-deterioration')
    await expect(second.page.getByRole('heading', { name: 'Come back for a fresh check' })).toBeVisible()
    await expect(second.page.getByRole('radio')).toHaveCount(0)
    await second.page.clock.fastForward(24 * 60 * 60 * 1000)
    await expect(second.page.getByRole('radio')).toHaveCount(4)
    // Cache clearing is local only; it cannot send a deletion to the account.
    await second.page.evaluate((owner) => {
      for (const key of Object.keys(localStorage))
        if (key.startsWith('rr.learner.v2:' + owner + ':')) localStorage.removeItem(key)
    }, ownerA)
    await second.page.reload()
    await expect(second.page.getByRole('radio')).toHaveCount(4)
    expect(server.reviews.size).toBe(3)
    expect(server.violations).toEqual([])
  } finally { await first.context.close(); await second.context.close() }
})
test('offline divergence requires an explicit account choice and preserves the losing device raw in account archives and export', async ({ browser }) => {
  const server = new FakeAccount(), envelope = currentEnvelope('renal-metabolic')
  server.reviews.set(server.key(ownerA, envelope.packId), { packId: envelope.packId, version: 1, envelope })
  const first = await device(browser, server), second = await device(browser, server)
  try {
    await Promise.all([first.page.goto(origin + '/review/renal-metabolic'), second.page.goto(origin + '/review/renal-metabolic')])
    await saved(first.page); await saved(second.page)
    second.state.offline = true
    await first.page.getByRole('radio').nth(0).check()
    await first.page.getByRole('button', { name: 'Submit answer' }).click()
    await saved(first.page)
    await second.page.getByRole('radio').nth(1).check()
    await second.page.getByRole('button', { name: 'Submit answer' }).click()
    await expect(second.page.getByText('Account sync unavailable · changes kept on this device', { exact: true })).toBeVisible()
    const losingRaw = await second.page.evaluate((key) => localStorage.getItem(key), scoped(ownerA, activeKey(envelope.packId)))
    await second.page.reload()
    await expect(second.page.getByRole('radio')).toHaveCount(4)
    second.state.offline = false
    await second.page.evaluate(() => window.dispatchEvent(new Event('focus')))
    const choice = second.page.getByRole('button', { name: 'Keep device copy and continue account review' })
    await expect(choice).toBeVisible()
    expect(await second.page.evaluate((key) => localStorage.getItem(key), scoped(ownerA, activeKey(envelope.packId)))).toBe(losingRaw)
    await choice.click()
    await saved(second.page)
    const canonical = server.reviews.get(server.key(ownerA, envelope.packId))!
    expect(canonical.envelope.archives.some((entry) => entry.raw === losingRaw)).toBe(true)
    expect(canonical.envelope.activeRaw).not.toBe(losingRaw)
    await second.page.goto(origin + '/progress')
    await saved(second.page)
    const exported = await downloadExport(second.page)
    expect(exported.accountExportComplete).toBe(true)
    expect(exported.accountReviews.find((entry: CloudReviewRecord) => entry.packId === envelope.packId).envelope.archives.some((entry: { raw: string }) => entry.raw === losingRaw)).toBe(true)
    expect(JSON.parse(exported.preservedDeviceReviewCopies[0].raw)[0].envelope.activeRaw).toBe(losingRaw)
    expect(server.violations).toEqual([])
  } finally { await first.context.close(); await second.context.close() }
})
test('lost acknowledgments retry the same operation after reload; logout masks an in-flight previous owner', async ({ browser }) => {
  const server = new FakeAccount()
  const first = await device(browser, server)
  let release = () => {}
  try {
    await first.page.goto(origin + '/review/medication-safety')
    await saved(first.page)
    server.loseNextAck = true
    await first.page.getByRole('button', { name: 'Start review →' }).click()
    await expect(first.page.getByText('Account sync unavailable · changes kept on this device', { exact: true })).toBeVisible()
    const operation = server.writes[0]!.operationId
    await first.page.reload()
    await saved(first.page)
    expect(server.writes[1]!.operationId).toBe(operation)
    server.holdNextWrite = new Promise<void>((resolve) => { release = resolve })
    await first.page.getByRole('radio').nth(0).check()
    await first.page.getByRole('button', { name: 'Submit answer' }).click()
    await expect.poll(() => server.writes.length).toBe(3)
    // Simulate the browser SDK's real cross-tab sign-out notification. This
    // exercises the Auth subscription and AbortController without hosted Auth.
    await first.page.evaluate((channelName) => {
      const channel = new BroadcastChannel(channelName)
      channel.postMessage({ event: 'SIGNED_OUT', session: null })
      setTimeout(() => channel.close(), 100)
    }, authCookie)
    await expect(first.page.getByText('Sign in to open your saved rounds.', { exact: true })).toBeVisible()
    release()
    await expect.poll(() => JSON.parse(server.reviews.get(server.key(ownerA, 'medication-safety'))!.envelope.activeRaw!).answers.length).toBe(1)
    await expect(first.page.getByRole('radio')).toHaveCount(0)
    const other = await device(browser, server, ownerB)
    try {
      await other.page.goto(origin + '/review/medication-safety')
      await expect(other.page.getByRole('button', { name: 'Start review →' })).toBeVisible()
      expect(await other.page.evaluate((key) => localStorage.getItem(key), scoped(ownerB, activeKey('medication-safety')))).toBeNull()
    } finally { await other.context.close() }
    expect(server.violations).toEqual([])
  } finally { release(); await first.context.close() }
})

const publishedExpanded = JSON.parse(readFileSync(path.join(process.cwd(), 'lib/learning/__fixtures__/published-remediation-db1d48f.json'), 'utf8'))
const publishedMedication = JSON.parse(readFileSync(path.join(process.cwd(), 'lib/learning/__fixtures__/published-medication-fa5f477.json'), 'utf8'))
const oldSessions: { label: string; session: RemediationSession }[] = [
  ...publishedMedication.sessions.map((entry: { state: string; session: RemediationSession }) => ({ label: 'medication-' + entry.state, session: entry.session })),
  ...publishedExpanded.sessions.flatMap((entry: { packId: string; session: RemediationSession; publishedRecheck: { itemId: string; correct: string } }) => [
    { label: entry.packId + '-waiting', session: entry.session },
    { label: entry.packId + '-completed', session: {
      ...entry.session, updatedAt: entry.session.dueAt!,
      answers: [...entry.session.answers, { itemId: entry.publishedRecheck.itemId, selected: entry.publishedRecheck.correct, answeredAt: entry.session.dueAt! }],
    } },
  ]),
]
for (const fixture of oldSessions) test('opaque published review recovery and export: ' + fixture.label, async ({ browser }) => {
  const server = new FakeAccount(), session = { ...fixture.session, ownerId: ownerA }, packId = session.packId
  const raw = JSON.stringify(session), envelope: ReviewEnvelope = { formatVersion: 1, packId, activeRaw: raw, archives: [] }
  server.reviews.set(server.key(ownerA, packId), { packId, version: 2, envelope })
  const first = await device(browser, server)
  try {
    await first.page.goto(origin + '/review/' + packId)
    await expect(first.page.getByRole('button', { name: 'Keep old copy and start updated review' })).toBeVisible()
    await expect(first.page.getByRole('radio')).toHaveCount(0)
    expect(await first.page.evaluate((key) => localStorage.getItem(key), scoped(ownerA, activeKey(packId)))).toBe(raw)
    await first.page.goto(origin + '/progress')
    const before = await downloadExport(first.page)
    const beforeReview = before.focusedReviews.find((review: { packId: string }) => review.packId === packId)
    expect(beforeReview.raw).toBe(raw)
    expect(JSON.parse(beforeReview.raw).dueAt).toBe(session.dueAt)
    await first.page.goto(origin + '/review/' + packId)
    await first.page.getByRole('button', { name: 'Keep old copy and start updated review' }).click()
    await saved(first.page)
    const record = server.reviews.get(server.key(ownerA, packId))!
    expect(server.writes.at(-1)!.action).toBe('recover')
    expect(record.envelope.archives.map((entry) => entry.raw)).toContain(raw)
    const fresh = JSON.parse(record.envelope.activeRaw!)
    expect(fresh.revision).toBe(remediationPacks.find((pack) => pack.id === packId)!.revision)
    expect(fresh.answers).toEqual([])
    expect(fresh.dueAt).toBeNull()
    const second = await device(browser, server)
    try {
      await second.page.goto(origin + '/progress')
      await saved(second.page)
      const after = await downloadExport(second.page)
      const archived = after.focusedReviews.find((review: { packId: string }) => review.packId === packId).archives
      expect(archived.some((entry: { raw: string }) => entry.raw === raw)).toBe(true)
      expect(JSON.parse(archived.find((entry: { raw: string }) => entry.raw === raw).raw).dueAt).toBe(session.dueAt)
    } finally { await second.context.close() }
    expect(server.violations).toEqual([])
  } finally { await first.context.close() }
})
