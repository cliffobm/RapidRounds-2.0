import { clinicalText } from '../lib/learning/clinical-language'
import { expect, test, type Page } from '@playwright/test'
import {
  createRoundSession,
  submitRoundChoice,
  rapidRoundAttempt,
} from '../lib/learning/rapid-round-session'
import { rapidRounds } from '../lib/learning/rapid-rounds'
import { getCurrentChallengeVersion } from '../lib/learning/challenge-benchmark-catalog'

function completed() {
  const round = rapidRounds[0]!
  let session = createRoundSession(round.id, 'independent')
  for (const step of round.steps)
    session = submitRoundChoice({
      ...session,
      selected:
        step.format === 'choice'
          ? [step.correct]
          : step.rows.map(
              (row) => `${row.id}:${row.urgent ? 'urgent' : 'monitor'}`
            ),
    })
  return session
}
async function seed(page: Page) {
  const session = completed()
  await page.goto('/case-room/encounters')
  await page.evaluate(
    ({ session, attempt }) => {
      localStorage.setItem('rr.blueprint.rounds.v1', JSON.stringify([session]))
      localStorage.setItem(
        'rapidrounds-attempt-history-v1',
        JSON.stringify([attempt])
      )
    },
    { session, attempt: rapidRoundAttempt(session) }
  )
  await page.goto(`/case-room/encounters?resume=${session.id}`)
  await expect(
    page.getByRole('button', { name: 'Try a challenge question', exact: true })
  ).toBeEnabled()
  return session
}
async function journal(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open('rr.challenge-benchmark.v1:device')
      r.onsuccess = () => resolve(r.result)
      r.onerror = () => reject(r.error)
    })
    const values: Record<string, any[]> = {}
    for (const name of [
      'presentations',
      'responses',
      'events',
      'bindings',
      'drafts',
      'operations',
    ])
      values[name] = await new Promise<any[]>((resolve, reject) => {
        const r = db.transaction(name).objectStore(name).getAll()
        r.onsuccess = () => resolve(r.result)
        r.onerror = () => reject(r.error)
      })
    db.close()
    return values
  })
}

for (const [width, theme] of [
  [320, 'light'],
  [390, 'dark'],
  [1440, 'light'],
] as const) {
  test(`native challenge freezes original reasoning and fits ${width}px ${theme}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    const session = await seed(page)
    const coreBefore = await page.evaluate(() => ({
      attempts: localStorage.getItem('rapidrounds-attempt-history-v1'),
      completions: localStorage.getItem('rr.round-completions.v1'),
    }))
    await page
      .getByRole('button', { name: 'Try a challenge question', exact: true })
      .click()
    await expect(page.getByRole('radio').first()).toBeVisible()
    const first = await journal(page)
    const presentation = first.presentations![0]!
    const item = getCurrentChallengeVersion(presentation.itemId)!.content
    expect(
      first.events!.filter((event) => event.eventType === 'prompt_available')
    ).toHaveLength(1)
    await page
      .getByRole('radio', {
        name: clinicalText(
          item.options.find((value) => value.id === '1')!.text ?? ''
        ),
        exact: true,
      })
      .check()
    await page
      .getByText('Record my reasoning (optional)', { exact: true })
      .click()
    const reasoning =
      'The apparently reassuring finding must be compared with the conflicting trend.'
    await page
      .getByRole('textbox', {
        name: 'Which findings support your interpretation, including a competing clue?',
        exact: true,
      })
      .fill(reasoning)
    await page
      .getByRole('combobox', {
        name: 'How confident are you that your selected interpretation is correct? (optional)',
        exact: true,
      })
      .selectOption('80')
    await expect(
      page.getByText('Saved on this device—draft not yet submitted', {
        exact: true,
      })
    ).toBeVisible()
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
    await page.reload()
    await expect(
      page.getByRole('radio', {
        name: clinicalText(
          item.options.find((value) => value.id === '1')!.text ?? ''
        ),
        exact: true,
      })
    ).toBeChecked()
    await page
      .getByText('Record my reasoning (optional)', { exact: true })
      .click()
    await expect(
      page.getByRole('textbox', {
        name: 'Which findings support your interpretation, including a competing clue?',
        exact: true,
      })
    ).toHaveValue(reasoning)
    await page
      .getByRole('button', { name: 'Explore the challenge', exact: true })
      .click()
    await expect(
      page.getByRole('button', { name: 'Revisit this challenge', exact: true })
    ).toBeVisible()
    const submitted = await journal(page)
    expect(submitted.responses![0].selectedOptionId).toBe('1')
    expect(submitted.responses![0].confidence.value).toBe(80)
    expect(submitted.responses![0].rationale.cues.value).toBe(reasoning)
    await page
      .getByRole('button', { name: 'Revisit this challenge', exact: true })
      .click()
    await page
      .getByRole('radio', {
        name: clinicalText(
          item.options.find((value) => value.id === item.correct)!.text ?? ''
        ),
        exact: true,
      })
      .check()
    await page
      .getByRole('button', { name: 'Explore the challenge', exact: true })
      .click()
    await expect(
      page.getByRole('button', { name: 'Revisit this challenge', exact: true })
    ).toBeVisible()
    const retried = await journal(page)
    expect(retried.responses).toEqual(submitted.responses)
    expect(
      retried.events!.some(
        (event) =>
          event.eventType === 'practice_response' &&
          event.payload.selectedOptionId === item.correct
      )
    ).toBe(true)
    expect(retried.presentations![0].presentationId).toBe(
      presentation.presentationId
    )
    expect(
      retried.events!.filter((event) => event.eventType === 'prompt_available')
    ).toHaveLength(1)
    expect(
      await page.evaluate(() => ({
        attempts: localStorage.getItem('rapidrounds-attempt-history-v1'),
        completions: localStorage.getItem('rr.round-completions.v1'),
      }))
    ).toEqual(coreBefore)
    expect(rapidRoundAttempt(session).credit).toEqual({
      earned: 4,
      possible: 4,
    })
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true)
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
    const violations = await page.evaluate(async () =>
      (
        await (window as any).axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag22aa'] },
        })
      ).violations.map((entry: any) => ({
        id: entry.id,
        targets: entry.nodes.map((node: any) => node.target),
      }))
    )
    expect(violations).toEqual([])
    await page.screenshot({
      path: `../benchmark-challenge-${width}-${theme}.png`,
      fullPage: true,
      animations: 'disabled',
    })
    expect(errors).toEqual([])
  })
}

test('device binding and response survive 35 checkpoints and 205 cached core completions', async ({
  page,
}) => {
  const session = await seed(page)
  await page
    .getByRole('button', { name: 'Try a challenge question', exact: true })
    .click()
  await expect(page.getByRole('radio').first()).toBeVisible()
  const original = (await journal(page)).presentations![0]!
  const item = getCurrentChallengeVersion(original.itemId)!.content
  await page
    .getByRole('radio', {
      name: clinicalText(item.options[1]!.text ?? ''),
      exact: true,
    })
    .check()
  await page
    .getByRole('button', { name: 'Explore the challenge', exact: true })
    .click()
  await expect(
    page.getByRole('button', { name: 'Revisit this challenge', exact: true })
  ).toBeVisible()
  const frozen = (await journal(page)).responses
  const newer = Array.from({ length: 205 }, completed)
  await page.evaluate(
    ({ newer, attempts }) => {
      localStorage.setItem(
        'rr.blueprint.rounds.v1',
        JSON.stringify(newer.slice(-30))
      )
      localStorage.setItem(
        'rapidrounds-attempt-history-v1',
        JSON.stringify(attempts.slice(-200))
      )
    },
    { newer, attempts: newer.map(rapidRoundAttempt) }
  )
  // The old account/core-history read is outside this offline browser fixture.
  // Reinsert only the immutable core attempt, as the existing owner GET does.
  await page.evaluate(
    (attempt) =>
      localStorage.setItem(
        'rapidrounds-attempt-history-v1',
        JSON.stringify([attempt])
      ),
    rapidRoundAttempt(session)
  )
  await page.goto(`/case-room/encounters?resume=${session.id}`)
  await expect(
    page.getByRole('button', { name: 'Revisit this challenge', exact: true })
  ).toBeVisible()
  const recovered = await journal(page)
  expect(
    recovered.presentations!.find((value) => value.coreSessionId === session.id)
      ?.presentationId
  ).toBe(original.presentationId)
  expect(recovered.responses).toEqual(frozen)
  expect(
    recovered.events!.filter((event) => event.eventType === 'prompt_available')
  ).toHaveLength(1)
})

test('a failed IndexedDB opening never exposes a stem as saved, and unrecorded practice is explicit', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get() {
        return {
          open() {
            throw new DOMException('Fixture blocked', 'SecurityError')
          },
        }
      },
    })
  })
  await seed(page)
  await page
    .getByRole('button', { name: 'Try a challenge question', exact: true })
    .click()
  await expect(
    page
      .getByRole('region', { name: 'Optional challenge question', exact: true })
      .getByRole('alert')
  ).toBeVisible()
  await expect(page.locator('.challenge-choices')).toHaveCount(0)
  await expect(page.getByText('Saved to account', { exact: true })).toHaveCount(
    0
  )
  await page
    .getByRole('button', { name: 'Practice without recording', exact: true })
    .click()
  await expect(
    page.getByText('Unrecorded practice · not saved', { exact: true })
  ).toBeVisible()
  await expect(page.getByRole('radio').first()).toBeVisible()
})
