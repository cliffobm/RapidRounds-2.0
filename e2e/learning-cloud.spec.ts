import { clinicalText } from '../lib/learning/clinical-language'
import { expect, test, type Browser, type Page, type Route } from '@playwright/test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { remediationPacks } from '../lib/learning/remediation-packs'
import type { RemediationPackId } from '../lib/learning/remediation-types'
import type { RemediationSession } from '../lib/learning/remediation-pathway'
import type { ReviewEnvelope, CloudReviewRecord, ReviewWrite } from '../lib/learning/review-cloud-contract'
import type { AttemptRecord } from '../lib/learning/attempt-history'
import { resolveClinicalCase } from '../lib/learning/case-room'
import type { CaseItem, ClinicalCase } from '../lib/learning/clinical-case-types'
import { learningEvidence } from '../lib/learning/learning-evidence'
import { pillars } from '../lib/learning/pillars'
import { clinicalCaseSessionId, newClinicalCaseSession } from '../lib/learning/clinical-case-session'
import { learningStoragePrefix } from '../lib/learning/sessions'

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
  if (new URL(page.url()).pathname !== '/settings/data') {
    await page.goto(origin + '/settings/data')
    await saved(page)
  }
  const downloaded = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export progress', exact: true }).click()
  const stream = await (await downloaded).createReadStream()
  if (!stream) throw Error('No progress export stream')
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(Buffer.from(chunk))
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

async function chooseCaseResponse(page: Page, item: CaseItem, miss = false) {
  if (item.format === 'plan') {
    const example = item.examples[0]!
    for (const [index, slot] of item.slots.entries()) {
      await page.getByRole('button', { name: `${index + 1} ${slot.label}`, exact: true }).click()
      const selected = example.find((id) => id.startsWith(slot.id + ':'))!
      const option = slot.options.find((option) => selected === `${slot.id}:${option.id}`)!
      await page.getByRole('radio', { name: clinicalText(option.text ?? ''), exact: true }).check()
    }
  } else if (item.format === 'matrix') {
    for (const row of item.rows) {
      const column = item.columns.find((column) => column.id === row.correct)!
      await page.getByRole('group', { name: clinicalText(row.text ?? ''), exact: true })
        .getByRole('radio', { name: clinicalText(column.text ?? ''), exact: true }).check()
    }
  } else if (item.format === 'single') {
    const option = item.options.find((option) => miss ? option.id !== item.correct : option.id === item.correct)!
    await page.getByRole('radio', { name: clinicalText(option.text ?? ''), exact: true }).check()
  } else {
    for (const id of item.correct) {
      const option = item.options.find((option) => option.id === id)!
      await page.getByRole('checkbox', { name: clinicalText(option.text ?? ''), exact: true }).check()
    }
  }
}
async function finishIndependentCase(page: Page, variant: ClinicalCase['variants'][number], start = 0) {
  for (const [index, item] of variant.items.entries()) {
    if (index < start) continue
    await expect(page.getByRole('heading', { name: clinicalText(item.prompt ?? ''), exact: true })).toBeVisible()
    await chooseCaseResponse(page, item)
    await expect(page.getByRole('heading', { name: 'Decision feedback', exact: true })).toHaveCount(0)
    await page.getByRole('button', { name: index === variant.items.length - 1 ? 'Finish case' : 'Confirm decision', exact: true }).click()
  }
}
async function phoneFits(page: Page) {
  const layout = await page.evaluate(() => ({
    viewport: innerWidth,
    width: document.documentElement.scrollWidth,
    offenders: [...document.querySelectorAll('body *')].flatMap((element) => {
      const rect = element.getBoundingClientRect()
      if (!rect.width || rect.right <= innerWidth + 1) return []
      const style = getComputedStyle(element)
      return [{
        element: element.tagName.toLowerCase(),
        className: element.className,
        text: element.textContent?.trim().slice(0, 120),
        left: rect.left, right: rect.right, width: rect.width,
        display: style.display, minWidth: style.minWidth,
        whiteSpace: style.whiteSpace,
      }]
    }).slice(-12),
  }))
  expect(layout.width, JSON.stringify(layout, null, 2)).toBeLessThanOrEqual(layout.viewport)
}

test('saving explanations follow the actual account provider through disconnection and recovery', async ({ browser }) => {
  const server = new FakeAccount()
  const client = await device(browser, server)
  try {
    await client.page.goto(origin + '/content-review')
    const disclosure = client.page.getByRole('region', {
      name: 'Where your progress is saved', exact: true,
    })
    await expect(disclosure.getByRole('status')).toContainText(
      'checkpoints and focused reviews are saved to your account'
    )
    client.state.offline = true
    await client.page.reload()
    await expect(disclosure.getByRole('status')).toContainText(
      'Pending changes are kept on this device'
    )
    await expect(disclosure.getByRole('status')).not.toContainText(
      'are saved to your account'
    )
    client.state.offline = false
    await client.page.goto(origin + '/settings/data')
    await client.page.reload()
    await expect(client.page.locator('.learning-data-notice > p').first()).toContainText(
      'checkpoints and focused reviews are saved to your account'
    )
    await phoneFits(client.page)
    expect(server.violations).toEqual([])
  } finally {
    await client.context.close()
  }
})

test('completed case feedback and review actions fit narrow phone layouts', async ({ browser }) => {
  const server = new FakeAccount()
  const story = resolveClinicalCase('case-room-kidney-trend')!
  const variant = story.variants[0]!
  const answers = variant.items.map((item) => item.format === 'plan'
    ? item.examples[0]!
    : item.format === 'matrix'
      ? item.rows.map((row) => `${row.id}:${row.correct}`)
      : item.format === 'single' ? [item.correct] : item.correct)
  const first = variant.items[0]!
  if (first.format === 'single')
    answers[0] = [first.options.find((option) => option.id !== first.correct)!.id]
  const session = { ...newClinicalCaseSession(), started: true, complete: true,
    index: variant.items.length - 1, answers, selected: answers.at(-1)! }
  const seed = { [scoped(ownerA, learningStoragePrefix + clinicalCaseSessionId(story))]:
    JSON.stringify({ revision: story.revision, state: session }) }
  const client = await device(browser, server, ownerA, seed)
  try {
    await client.page.goto(origin + '/evolving/' + story.id)
    await expect(client.page.getByRole('heading', { name: 'Your next learning step', exact: true })).toBeVisible()
    for (const width of [390, 380, 320]) {
      await client.page.setViewportSize({ width, height: 844 })
      await phoneFits(client.page)
    }
    expect(server.violations).toEqual([])
  } finally { await client.context.close() }
})

test('phone learner follows case feedback through saved focused review, delayed recheck and independent case practice', async ({ browser }, testInfo) => {
  test.setTimeout(180_000)
  const server = new FakeAccount()
  const story = resolveClinicalCase('case-room-kidney-trend')!
  const firstVariant = story.variants.find((variant) => variant.id === 'v01')!
  const nextVariant = story.variants.find((variant) => variant.id === 'v02')!
  const pack = remediationPacks.find((pack) => pack.id === 'renal-metabolic')!
  const first = await device(browser, server)
  let second: Awaited<ReturnType<typeof device>> | undefined
  let firstClosed = false
  try {
    await first.page.clock.install({ time: new Date('2026-12-14T12:00:00.000Z') })
    await first.page.goto(origin + '/evolving/' + story.id)
    await expect(first.page.getByRole('radio', { name: 'Review at the end · Score and explanations after the case', exact: true })).toBeChecked()
    await first.page.getByRole('button', { name: 'Start case', exact: true }).click()
    const missed = firstVariant.items[0]!
    expect(missed.format).toBe('single')
    await chooseCaseResponse(first.page, missed, true)
    await first.page.getByRole('button', { name: 'Confirm decision', exact: true }).click()
    await first.page.reload()
    await finishIndependentCase(first.page, firstVariant, 1)
    await expect(first.page.getByRole('heading', { name: 'Your next learning step', exact: true })).toBeVisible()
    await first.page.getByText('More learning options', { exact: true }).click()
    await expect(first.page.getByRole('link', { name: `Decision 1: ${pillars.find((pillar) => pillar.id === missed.skill)!.title}`, exact: true })).toBeVisible()
    await phoneFits(first.page)
    await expect.poll(() => server.attempts.size).toBe(1)
    const original = JSON.parse(JSON.stringify([...server.attempts.values()][0]!)) as AttemptRecord
    expect(original.mode).toBe('check')
    expect(original.correct).toBe(firstVariant.items.length - 1)
    expect(original.responses?.[0]?.selected).not.toEqual(
      missed.format === 'single' ? [missed.correct] : []
    )
    const originalRaw = JSON.stringify(original)
    await first.page.clock.fastForward(1000)
    await first.page.locator(`a[href="/review/${pack.id}"]`).first().click()
    await first.page.getByRole('button', { name: 'Start review →', exact: true }).click()
    for (const [index, step] of pack.steps.slice(0, 8).entries()) {
      const choice = step.options.find((option) => index === 2 ? option.id !== step.correct : option.id === step.correct)!
      await first.page.getByRole('radio', { name: clinicalText(choice.text ?? ''), exact: true }).check()
      await first.page.getByRole('button', { name: 'Submit answer', exact: true }).click()
      await expect(first.page.getByRole('heading', { name: index === 2 ? 'Review this decision' : 'Correct', exact: true })).toBeVisible()
      await first.page.getByRole('button', { name: index === 7 ? 'View next step' : 'Next decision →', exact: true }).click()
      await first.page.clock.fastForward(1000)
    }
    await expect(first.page.getByRole('heading', { name: 'Come back for a fresh check', exact: true })).toBeVisible()
    await expect(first.page.getByRole('radio')).toHaveCount(0)
    await phoneFits(first.page)
    await saved(first.page)
    await expect.poll(() => {
      const raw = server.reviews.get(server.key(ownerA, pack.id))?.envelope.activeRaw
      return raw ? JSON.parse(raw).answers.length : 0
    }).toBe(8)
    const beforeRecheck = JSON.parse(server.reviews.get(server.key(ownerA, pack.id))!.envelope.activeRaw!) as RemediationSession
    const committedEight = JSON.stringify(beforeRecheck.answers)
    expect(Date.parse(beforeRecheck.dueAt!) - Date.parse(beforeRecheck.answers[7]!.answeredAt)).toBe(86_400_000)
    await first.context.close()
    firstClosed = true

    // A new device has no learning storage. Its account restores both the case
    // evidence and the review without inventing a new baseline or resetting work.
    second = await device(browser, server)
    // Freeze Date while real timers keep hydration and account saving active.
    await second.page.clock.setFixedTime(new Date(Date.parse(beforeRecheck.dueAt!) - 1))
    await second.page.goto(origin + '/practice/review')
    await saved(second.page)
    const reviewCard = second.page.getByRole('region', { name: clinicalText(pack.title ?? ''), exact: true })
    await reviewCard.getByRole('link', { name: 'View saved review →', exact: true }).click()
    await expect(second.page.getByRole('heading', { name: 'Come back for a fresh check', exact: true })).toBeVisible()
    await expect(second.page.getByRole('radio')).toHaveCount(0)
    const restored = await second.page.evaluate((key) => localStorage.getItem(key), scoped(ownerA, activeKey(pack.id)))
    expect(JSON.parse(restored!).answers).toEqual(beforeRecheck.answers)
    expect(JSON.parse(restored!).dueAt).toBe(beforeRecheck.dueAt)
    await second.page.clock.setFixedTime(new Date(beforeRecheck.dueAt!))
    await second.page.reload()
    const recheck = pack.steps[8]!
    await expect(second.page.getByRole('heading', { name: clinicalText(recheck.prompt ?? ''), exact: true })).toBeVisible()
    await expect(second.page.getByText(clinicalText(recheck.takeaway), { exact: true })).toHaveCount(0)
    await second.page.getByRole('radio', { name: clinicalText(recheck.options.find((option) => option.id === recheck.correct)!.text ?? ''), exact: true }).check()
    await second.page.getByRole('button', { name: 'Submit answer', exact: true }).click()
    await second.page.getByRole('button', { name: 'View review results', exact: true }).click()
    await expect(second.page.getByText('Guided review', { exact: true })).toBeVisible()
    await expect(second.page.getByText('Delayed recheck', { exact: true })).toBeVisible()
    await expect(second.page.getByText(/does not establish mastery/)).toBeVisible()
    await saved(second.page)
    const afterRecheck = JSON.parse(server.reviews.get(server.key(ownerA, pack.id))!.envelope.activeRaw!) as RemediationSession
    expect(afterRecheck.answers).toHaveLength(9)
    expect(JSON.stringify(afterRecheck.answers.slice(0, 8))).toBe(committedEight)
    expect(afterRecheck.dueAt).toBe(beforeRecheck.dueAt)
    await phoneFits(second.page)
    await second.page.screenshot({ path: testInfo.outputPath('review-results-390.png'), fullPage: true, animations: 'disabled' })

    const apply = second.page.getByRole('link', { name: 'Apply this reasoning in a case →', exact: true })
    await expect(apply).toHaveAttribute('href', `/evolving/${story.id}?afterReview=${pack.id}`)
    await apply.click()
    await expect(second.page.getByText('Apply your focused review', { exact: true })).toBeVisible()
    await second.page.screenshot({ path: testInfo.outputPath('case-after-review-390.png'), fullPage: true, animations: 'disabled' })
    await second.page.getByText('More learning options', { exact: true }).click()
    await second.page.getByRole('button', { name: 'Try the other case version', exact: true }).click()
    await expect(second.page.getByRole('radio', { name: nextVariant.label, exact: true })).toBeChecked()
    await expect(second.page.getByRole('radio', { name: 'Review at the end · Score and explanations after the case', exact: true })).toBeChecked()
    await second.page.clock.setFixedTime(new Date(Date.parse(beforeRecheck.dueAt!) + 1000))
    await second.page.getByRole('button', { name: 'Start case', exact: true }).click()
    await chooseCaseResponse(second.page, nextVariant.items[0]!)
    await second.page.getByRole('button', { name: 'Confirm decision', exact: true }).click()
    // Re-entering from a completed review must resume an active case rather
    // than use the navigation intent as permission to erase its checkpoint.
    await second.page.goto(origin + '/review/' + pack.id)
    await second.page.getByRole('link', { name: 'Apply this reasoning in a case →', exact: true }).click()
    await expect(second.page.getByText('Continue your saved case', { exact: true })).toBeVisible()
    await finishIndependentCase(second.page, nextVariant, 1)
    await expect.poll(() => server.attempts.size).toBe(2)
    const all = [...server.attempts.values()]
    expect(JSON.stringify(server.attempts.get(server.key(ownerA, original.id)))).toBe(originalRaw)
    const later = all.find((attempt) => attempt.id !== original.id)!
    expect(later.mode).toBe('check')
    expect(later.variantId).toBe('v02')
    expect(later.correct).toBe(nextVariant.items.length)
    const baseline = learningEvidence([original])[0]!
    const retained = learningEvidence(all)[0]!
    expect(retained.independentCount).toBe(baseline.independentCount)
    expect(retained.familiarCount).toBeGreaterThan(0)
    await second.page.goto(origin + '/progress')
    await saved(second.page)
    await phoneFits(second.page)
    const checkpointKey = scoped(ownerA, learningStoragePrefix + clinicalCaseSessionId(story))
    const checkpointRaw = await second.page.evaluate((key) => localStorage.getItem(key), checkpointKey)
    await second.page.goto(origin + '/review/' + pack.id)
    await second.page.getByText('Case and review records', { exact: true }).click()
    await second.page.getByRole('link', { name: 'View recorded case feedback →', exact: true }).click()
    await expect(second.page.getByRole('note', { name: 'Recorded case result', exact: true })).toContainText(firstVariant.label)
    await expect(second.page.getByRole('button', { name: 'Try the other case version', exact: true })).toHaveCount(0)
    expect(await second.page.evaluate((key) => localStorage.getItem(key), checkpointKey)).toBe(checkpointRaw)
    expect(JSON.stringify(server.attempts.get(server.key(ownerA, original.id)))).toBe(originalRaw)
    await second.page.getByRole('link', { name: 'Open current case →', exact: true }).click()
    await expect(second.page.getByRole('heading', { name: '100% · Case score', exact: true })).toBeVisible()
    expect(await second.page.evaluate((key) => localStorage.getItem(key), checkpointKey)).toBe(checkpointRaw)
    expect(server.violations).toEqual([])
  } finally {
    if (!firstClosed) await first.context.close()
    await second?.context.close()
  }
})

test('separate devices restore activity results and all review packs, including exact delayed-recheck times', async ({ browser }) => {
  const server = new FakeAccount()
  const envelopes = remediationPacks.map((pack) => currentEnvelope(pack.id, 8))
  const seed = Object.fromEntries(envelopes.map((envelope) => [scoped(ownerA, activeKey(envelope.packId)), envelope.activeRaw!]))
  seed[scoped(ownerA, 'rapidrounds-attempt-history-v1')] = JSON.stringify([fixtureAttempt])
  const first = await device(browser, server, ownerA, seed)
  const second = await device(browser, server)
  try {
    await first.page.goto(origin + '/progress/history')
    await saved(first.page)
    await expect.poll(() => server.reviews.size).toBe(3)
    expect(server.attempts.size).toBe(1)
    await second.page.clock.install({ time: new Date('2026-12-11T13:00:00.000Z') })
    await second.page.goto(origin + '/progress/history')
    await saved(second.page)
    await expect(second.page.getByRole('heading', { name: clinicalText(fixtureAttempt.title ?? '') })).toBeVisible()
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


// The introduction is a device presentation preference, never clinical evidence.
// These accounts and API responses are synthetic and cannot contact hosted Auth.
const introSeenKey = (owner: string) => 'rr.brand-intro.seen.v1:' + encodeURIComponent(owner)
test('first authenticated Home animates the clean logo once without changing learning evidence', async ({ browser }) => {
  const server = new FakeAccount()
  const first = await device(browser, server)
  const oldMovieRequests: string[] = []
  first.page.on('request', (request) => {
    if (request.url().includes('/brand/rapidrounds-intro.mp4')) oldMovieRequests.push(request.url())
  })
  try {
    await first.page.emulateMedia({ reducedMotion: 'no-preference' })
    await first.page.addInitScript(() => {
      const timeline = { started: null as number | null, completed: null as number | null }
      ;(window as any).__rrIntroTimeline = timeline
      new MutationObserver(() => {
        if (timeline.started === null && document.querySelector('[data-testid="brand-intro-motion"][data-phase="playing"]')) timeline.started = performance.now()
        if (timeline.started !== null && timeline.completed === null && !document.querySelector('[role="dialog"]')) timeline.completed = performance.now()
      }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-phase'] })
    })
    await first.page.goto(origin + '/home', { waitUntil: 'domcontentloaded' })
    const dialog = first.page.getByRole('dialog', { name: 'RapidRounds introduction', exact: true })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByTestId('brand-intro-motion')).toHaveAttribute('data-phase', 'playing')
    await expect(dialog.getByTestId('brand-intro-logo')).toHaveAttribute('src', '/brand/rapidrounds-intro-clean.png')
    await expect(dialog.locator('video, audio')).toHaveCount(0)
    await expect(first.page.locator('.home-dashboard')).toBeAttached()
    await expect(dialog).toHaveCount(0)
    const timeline = await first.page.evaluate(() => (window as any).__rrIntroTimeline)
    expect(timeline.started).not.toBeNull()
    expect(timeline.completed).not.toBeNull()
    await expect(first.page.getByRole('heading', { level: 1 })).toBeFocused()
    await expect.poll(() => first.page.evaluate((key) => localStorage.getItem(key), introSeenKey(ownerA))).toBe('1')
    await first.page.reload()
    await expect(first.page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(dialog).toHaveCount(0)
    await first.page.goto(origin + '/practice')
    await first.page.goto(origin + '/home')
    await expect(first.page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(dialog).toHaveCount(0)
    expect(oldMovieRequests).toEqual([])
    expect(server.attempts.size).toBe(0)
    expect(server.checkpoints.size).toBe(0)
    expect(server.reviews.size).toBe(0)
    expect(server.writes).toEqual([])
    expect(server.violations).toEqual([])
  } finally { await first.context.close() }
})

test('a different account gets its own clean-logo introduction despite another account device preference', async ({ browser }) => {
  const server = new FakeAccount()
  const other = await device(browser, server, ownerB, { [introSeenKey(ownerA)]: '1' })
  try {
    await other.page.emulateMedia({ reducedMotion: 'no-preference' })
    await other.page.goto(origin + '/home', { waitUntil: 'domcontentloaded' })
    const dialog = other.page.getByRole('dialog', { name: 'RapidRounds introduction', exact: true })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByTestId('brand-intro-motion')).toHaveAttribute('data-phase', 'playing')
    await dialog.getByRole('button', { name: 'Skip introduction', exact: true }).click()
    await expect(dialog).toHaveCount(0)
    expect(await other.page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), [introSeenKey(ownerA), introSeenKey(ownerB)])).toEqual(['1', '1'])
    await other.page.reload()
    await expect(other.page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(dialog).toHaveCount(0)
    expect(server.attempts.size).toBe(0)
    expect(server.checkpoints.size).toBe(0)
    expect(server.writes).toEqual([])
    expect(server.violations).toEqual([])
  } finally { await other.context.close() }
})

for (const preference of ['OS', 'app'] as const) test(`authenticated ${preference} reduced motion bypasses automatic animation and offers a clean still replay`, async ({ browser }) => {
  const server = new FakeAccount()
  const seed: Record<string, string> = {}
  if (preference === 'app') seed['rapidrounds-preferences-v1'] = JSON.stringify({ reduceMotion: true })
  const first = await device(browser, server, ownerA, seed)
  const introRequests: string[] = []
  const oldMovieRequests: string[] = []
  first.page.on('request', (request) => {
    if (request.url().includes('/brand/rapidrounds-intro-clean.png')) introRequests.push(request.url())
    if (request.url().includes('/brand/rapidrounds-intro.mp4')) oldMovieRequests.push(request.url())
  })
  try {
    if (preference === 'app') await first.page.emulateMedia({ reducedMotion: 'no-preference' })
    await first.page.goto(origin + '/home')
    await expect(first.page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(first.page.locator('html')).toHaveAttribute('data-rr-motion', 'true')
    const dialog = first.page.getByRole('dialog', { name: 'RapidRounds introduction', exact: true })
    await expect(dialog).toHaveCount(0)
    await expect(first.page.locator('video, audio')).toHaveCount(0)
    await expect.poll(() => first.page.evaluate((key) => localStorage.getItem(key), introSeenKey(ownerA))).toBe('1')
    expect(introRequests).toEqual([])
    await first.page.getByRole('button', { name: 'App menu', exact: true }).click()
    await first.page.getByRole('link', { name: 'Replay introduction', exact: true }).click()
    await expect(dialog).toBeVisible()
    await expect(dialog.getByTestId('brand-intro-motion')).toHaveAttribute('data-phase', 'still')
    await expect(dialog.getByTestId('brand-intro-logo')).toBeVisible()
    await expect(dialog.getByTestId('brand-intro-ecg')).toBeHidden()
    await expect(dialog.getByTestId('brand-intro-glint')).toBeHidden()
    await expect(dialog.locator('video, audio')).toHaveCount(0)
    await dialog.getByRole('button', { name: 'Continue to Home', exact: true }).click()
    await expect(dialog).toHaveCount(0)
    await expect(first.page).toHaveURL(/\/home$/)
    await expect(first.page.getByRole('heading', { level: 1 })).toBeFocused()
    expect(oldMovieRequests).toEqual([])
    expect(server.attempts.size).toBe(0)
    expect(server.checkpoints.size).toBe(0)
    expect(server.writes).toEqual([])
    expect(server.violations).toEqual([])
  } finally { await first.context.close() }
})
