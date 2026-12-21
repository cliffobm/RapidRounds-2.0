import { clinicalText } from '../lib/learning/clinical-language'
import { expect, test, type Page } from '@playwright/test'
import { getPracticeQuestion } from '../lib/learning/practice-library'
import {
  PRACTICE_SESSIONS_KEY,
  readPracticeSessions,
} from '../lib/learning/practice-session'
import { rapidRounds } from '../lib/learning/rapid-rounds'

async function current(page: Page) {
  const id = new URL(page.url()).searchParams.get('session')
  const raw = await page.evaluate(
    (key) => localStorage.getItem(key),
    PRACTICE_SESSIONS_KEY
  )
  const session = readPracticeSessions(raw).find((entry) => entry.id === id)
  expect(session).toBeDefined()
  return session!
}
async function fitsPhone(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true)
}
async function accessibility(page: Page) {
  await expect(page.locator('.rr-experience')).toHaveCSS('opacity', '1')
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const violations = await page.evaluate(async () =>
    (
      await (window as any).axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag22aa'] },
      })
    ).violations.map((violation: any) => ({
      id: violation.id,
      nodes: violation.nodes.map((node: any) => node.target),
    }))
  )
  expect(violations).toEqual([])
}

async function captureReview(page: Page, name: string) {
  await expect(page.locator('.rr-experience')).toHaveCSS('opacity', '1')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({
    path: 'test-results/review-ui/' + name,
    fullPage: true,
    animations: 'disabled',
  })
}

for (const [count, level] of [
  [5, 'foundation'],
  [10, 'advanced'],
] as const) {
  test(`phone Home to ${count} mixed questions preserves the round and opens targeted Practice`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const errors: string[] = []
    const challengeRequests: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('request', (request) => {
      if (request.url().includes('/api/challenge-benchmark'))
        challengeRequests.push(request.url())
    })
    await page.goto('/home')
    await captureReview(page, 'home-' + count + '-390.png')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Miss Less.'
    )
    await expect(
      page.getByText('10 presentations per scenario', { exact: false })
    ).toHaveCount(0)
    await page
      .getByRole('link', { name: `Start ${count}`, exact: true })
      .click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Rapid Rounds', exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: `${count} questions`, exact: true })
    ).toHaveAttribute('aria-pressed', 'true')
    await page
      .getByRole('button', {
        name: level === 'foundation' ? 'Foundation' : 'Advanced',
        exact: true,
      })
      .click()
    // Every difficulty must remain readable without horizontally scrolling
    // the chip row, including after selecting the rightmost option.
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 })
      await expect
        .poll(() =>
          page.locator('.rapid-round-setup .filter-row').evaluateAll((rows) =>
            rows.every((row) => {
              const bounds = row.getBoundingClientRect()
              return (
                row.scrollWidth <= row.clientWidth + 1 &&
                [...row.querySelectorAll('button')].every((button) => {
                  const rect = button.getBoundingClientRect()
                  return (
                    rect.left >= bounds.left - 1 &&
                    rect.right <= bounds.right + 1
                  )
                })
              )
            })
          )
        )
        .toBe(true)
    }
    await fitsPhone(page)
    await accessibility(page)
    await captureReview(page, 'rapid-setup-' + count + '-390.png')
    await page.getByRole('button', { name: 'Start round', exact: true }).click()
    await expect(page).toHaveURL(/\/rapid-rounds\?session=/)
    const first = await current(page)
    expect(first.surface).toBe('rapid-rounds')
    expect(first.mode).toBe('check')
    expect(first.ids).toHaveLength(count)
    expect(new Set(first.ids).size).toBe(count)
    expect(
      first.ids.every(
        (id) => getPracticeQuestion(id, first.revision)!.level === level
      )
    ).toBe(true)
    const missed = getPracticeQuestion(first.ids[0]!, first.revision)!
    for (let index = 0; index < count; index++) {
      const session = await current(page)
      expect(session.index).toBe(index)
      expect(session.ids).toEqual(first.ids)
      const question = getPracticeQuestion(
        session.ids[index]!,
        session.revision
      )!
      const option =
        index === 0
          ? question.options.find(
              (entry) => !question.correct.includes(entry.id)
            )!
          : question.options.find((entry) =>
              question.correct.includes(entry.id)
            )!
      await expect(
        page.getByRole('button', { name: /^Reference:/ })
      ).toHaveCount(0)
      await expect(
        page.getByRole('heading', { name: 'Correct answer', exact: true })
      ).toHaveCount(0)
      await page
        .getByRole('radio', {
          name: clinicalText(option.text ?? ''),
          exact: true,
        })
        .check()
      if (index === 1) {
        const previous = await current(page)
        await page.reload()
        await expect(
          page.getByRole('radio', {
            name: clinicalText(option.text ?? ''),
            exact: true,
          })
        ).toBeChecked()
        expect((await current(page)).ids).toEqual(previous.ids)
        expect((await current(page)).revision).toBe(previous.revision)
        expect((await current(page)).answers).toEqual(previous.answers)
      }
      await page
        .getByRole('button', {
          name:
            index === count - 1
              ? /^(Submit (?:round|check)|Finish round)$/
              : 'Save and continue',
        })
        .click()
    }
    await expect(
      page.getByRole('heading', { name: 'Your results', exact: true })
    ).toBeVisible()
    await expect(
      page.getByText(`${count - 1} of ${count} questions correct`, {
        exact: true,
      })
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Your next focus', exact: true })
    ).toBeVisible()
    const links = await page
      .getByRole('link', { name: /^Practice this topic/ })
      .all()
    // Only the deliberately missed question creates a topic recommendation.
    expect(links.length).toBe(1)
    const href = await links[0]!.getAttribute('href')
    const url = new URL(href!, page.url())
    expect(url.searchParams.get('collection')).toBe(missed.collectionId)
    expect(url.searchParams.get('skill')).toBeNull()
    expect(url.searchParams.get('level')).toBe(level)
    expect(url.searchParams.get('mode')).toBe('guided')
    await fitsPhone(page)
    await accessibility(page)
    await captureReview(page, 'rapid-results-' + count + '-390.png')
    await links[0]!.click()
    await expect(
      page.getByRole('heading', {
        name: 'Practice your next decision',
        exact: true,
      })
    ).toBeVisible()
    await expect(
      page.getByText(missed.collectionTitle, { exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('button', {
        name: 'Start 5-question guided practice',
        exact: true,
      })
    ).toBeEnabled()
    await fitsPhone(page)
    expect(errors).toEqual([])
    expect(challengeRequests).toEqual([])
  })
}

test('Case Room promotes the two flagship challenges and retains historical encounter links', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/home')
  await page.getByRole('link', { name: 'Choose a case', exact: true }).click()
  await expect(page).toHaveURL(/\/case-room$/)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Case Room', exact: true })
  ).toBeVisible()
  const featured = page.locator('.case-room-featured-card')
  await expect(featured).toHaveCount(2)
  for (const id of [
    'case-challenge-kidney-trend',
    'case-challenge-breathing-change',
  ])
    await expect(featured.locator(`a[href^="/evolving/${id}?"]`)).toBeVisible()
  await fitsPhone(page)
  await accessibility(page)
  await captureReview(page, 'case-room-390.png')
  await page.getByRole('link', { name: /^Short client encounters/ }).click()
  await expect(page).toHaveURL(/\/case-room\/encounters$/)
  await expect(
    page.getByRole('heading', { name: 'Client encounters', exact: true })
  ).toBeVisible()
  // This old shared URL must still reach the same patient; it must not become a
  // fresh mixed-question round or silently lose the requested presentation.
  const story = rapidRounds[0]!
  await page.goto(`/rapid-rounds?case=${story.id}&variant=v01`)
  await expect(page).toHaveURL(new RegExp('/case-room/encounters\\?'))
  await page
    .getByRole('button', { name: 'Start guided round', exact: true })
    .click()
  await expect(page.locator('.round-handoff summary')).toHaveText(
    'Client history'
  )
  await expect(page.locator('.round-handoff')).not.toHaveAttribute('open', '')
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('rr.blueprint.rounds.v1')!).at(-1)
  )
  expect(saved.roundId).toBe(story.id)
  expect(saved.variantId).toBe('v01')
  await fitsPhone(page)
})
