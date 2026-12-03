import { expect, test, type Page } from '@playwright/test'
import {
  getRapidRound,
  rapidRounds,
  rapidRoundRevision,
  roundVariantIds,
  type RapidRound,
  type RoundPrompt,
} from '../lib/learning/rapid-rounds'
import { getRoundChallenge } from '../lib/learning/round-challenges'
import type { RapidRoundSession } from '../lib/learning/rapid-round-session'

async function current(page: Page): Promise<RapidRoundSession> {
  return page.evaluate(() =>
    JSON.parse(localStorage.getItem('rr.blueprint.rounds.v1')!).at(-1)
  )
}
async function choose(page: Page, prompt: RoundPrompt) {
  if (prompt.format === 'choice')
    await page
      .getByRole('radio', {
        name: prompt.options.find((o) => o.id === prompt.correct)!.text,
        exact: true,
      })
      .check()
  else
    for (const row of prompt.rows)
      await page
        .getByRole('group', { name: row.text, exact: true })
        .getByRole('radio', {
          name: row.urgent ? 'Prompt follow-up' : 'No acute change',
          exact: true,
        })
        .check()
}
async function complete(page: Page, round: RapidRound) {
  for (const p of round.steps) {
    await choose(page, p)
    await page
      .getByRole('button', { name: 'Save decision', exact: true })
      .click()
  }
  await expect(
    page.getByRole('heading', {
      name: 'Take the next connection with you.',
      exact: true,
    })
  ).toBeVisible()
  await expect(
    page.getByText('4 of 4 answered prompts fully matched the key.', {
      exact: false,
    })
  ).toHaveCount(1)
}

test('automatic patient survives Home, refresh and backgrounding; completion advances the saved shuffle', async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 800 })
  await page.goto('/home')
  await page.getByRole('link', { name: /Meet your next patient/ }).click()
  await page.getByRole('radio', { name: /Independent round/ }).check()
  await page
    .getByRole('button', { name: 'Start independent round', exact: true })
    .click()
  const initial = await current(page),
    round = getRapidRound(initial.roundId, initial.revision, initial.variantId)!
  const first = round.steps[0]!
  if (first.format === 'choice') await choose(page, first)
  else
    await page
      .getByRole('group', { name: first.rows[0]!.text, exact: true })
      .getByRole('radio', { name: 'Prompt follow-up', exact: true })
      .check()
  const draft = (await current(page)).selected
  expect(draft.length).toBeGreaterThan(0)
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await expect(page.getByRole('region', { name: 'Round paused' })).toBeVisible()
  await page.goto('/home')
  await page.getByRole('link', { name: /Continue your round/ }).click()
  await expect(page).toHaveURL(
    new RegExp(`/rapid-rounds\\?resume=${initial.id}$`)
  )
  await expect(page.getByRole('region', { name: 'Round paused' })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Resume round', exact: true }).click()
  const resumed = await current(page)
  expect(resumed.id).toBe(initial.id)
  expect(resumed.variantId).toBe(initial.variantId)
  expect(resumed.selected).toEqual(draft)
  await complete(page, round)
  await page
    .locator('.round-toplinks')
    .getByRole('link', { name: 'Home', exact: true })
    .click()
  const next = page.getByRole('link', { name: /Meet your next patient/ })
  await expect(next).not.toHaveAttribute(
    'href',
    `/rapid-rounds?case=${round.id}`
  )
  const href = await next.getAttribute('href')
  await page.reload()
  await expect(
    page.getByRole('link', { name: /Meet your next patient/ })
  ).toHaveAttribute('href', href!)
  await page.getByRole('link', { name: /Meet your next patient/ }).click()
  await page
    .getByRole('button', { name: 'Start guided round', exact: true })
    .click()
  expect((await current(page)).roundId).not.toBe(initial.roundId)
})

for (const [index, family] of rapidRounds.entries()) {
  const variantId = roundVariantIds[1 + (index % 9)]!,
    story = getRapidRound(family.id, rapidRoundRevision, variantId)!
  test(`new clinical presentation completes on a phone: ${family.id}/${variantId}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 393, height: 800 })
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(`/rapid-rounds?case=${family.id}&variant=${variantId}`)
    await page.getByRole('radio', { name: /Independent round/ }).check()
    await page
      .getByRole('button', { name: 'Start independent round', exact: true })
      .click()
    expect((await current(page)).variantId).toBe(variantId)
    await complete(page, story)
    await page.reload()
    expect((await current(page)).variantId).toBe(variantId)
    await expect(
      page.getByText('4 of 4 answered prompts fully matched the key.', {
        exact: false,
      })
    ).toHaveCount(1)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true)
    expect(errors).toEqual([])
  })
}

test('optional challenge stays reachable on a phone and preserves its first answer separately from core credit', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  const story = getRapidRound(rapidRounds[0]!.id, rapidRoundRevision, 'v04')!
  await page.goto(`/rapid-rounds?case=${story.id}&variant=v04`)
  await page.getByRole('radio', { name: /Independent round/ }).check()
  await page
    .getByRole('button', { name: 'Start independent round', exact: true })
    .click()
  await complete(page, story)
  const original = await current(page)
  await page
    .getByRole('button', { name: 'Try a challenge question', exact: true })
    .click()
  const challenge = getRoundChallenge((await current(page)).challengeId!)!,
    wrong = challenge.options.find((o) => o.id !== challenge.correct)!
  await expect(
    page.getByRole('navigation', { name: 'Mobile navigation' })
  ).toBeHidden()
  await page.getByRole('radio', { name: wrong.text, exact: true }).check()
  await page.reload()
  await expect(
    page.getByRole('radio', { name: wrong.text, exact: true })
  ).toBeChecked()
  const submit = page.getByRole('button', {
    name: 'Explore the challenge',
    exact: true,
  })
  await submit.scrollIntoViewIfNeeded()
  expect(
    await submit.evaluate((el) => {
      const b = el.getBoundingClientRect()
      return el.contains(
        document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
      )
    })
  ).toBe(true)
  await submit.click()
  await page
    .getByRole('button', { name: 'Revisit this challenge', exact: true })
    .click()
  await page
    .getByRole('radio', {
      name: challenge.options.find((o) => o.id === challenge.correct)!.text,
      exact: true,
    })
    .check()
  await submit.click()
  const after = await current(page)
  expect(after.challengeFirst).toBe(wrong.id)
  expect(after.answers).toEqual(original.answers)
  expect(after.completedAt).toBe(original.completedAt)
  await expect(
    page.getByText('4 of 4 answered prompts fully matched the key.', {
      exact: false,
    })
  ).toHaveCount(1)
})
