import { clinicalText } from '../lib/learning/clinical-language'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { getPracticeQuestion } from '../lib/learning/practice-library'
import {
  PRACTICE_SESSIONS_KEY,
  readPracticeSessions,
} from '../lib/learning/practice-session'
import { historyKey } from '../lib/learning/attempt-history'

async function accessible(page: Page) {
  await expect(page.locator('.rr-experience')).toHaveCSS('opacity', '1')
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true)
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  expect(
    await page.evaluate(async () =>
      (
        await (window as any).axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag22aa'] },
        })
      ).violations.map((item: any) => ({
        id: item.id,
        targets: item.nodes.map((node: any) => node.target),
      }))
    )
  ).toEqual([])
}
async function capture(page: Page, name: string) {
  await page.screenshot({
    path: `test-results/review-ui/progress-${name}.png`,
    fullPage: true,
    animations: 'disabled',
  })
}

for (const [width, dark] of [
  [320, false],
  [390, false],
  [390, true],
  [1440, false],
] as const) {
  test(`Progress separates summary, topics, history, review and data at ${width}px ${dark ? 'dark' : 'light'}`, async ({
    page,
  }) => {
    test.setTimeout(60_000)
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto('/rapid-rounds')
    if (dark) {
      await page.getByRole('button', { name: 'App menu', exact: true }).click()
      await page
        .getByRole('button', { name: 'Use dark theme', exact: true })
        .click()
    }
    await page.getByRole('button', { name: 'Start round', exact: true }).click()
    await expect(page).toHaveURL(/\/rapid-rounds\?session=/)
    const sessionId = new URL(page.url()).searchParams.get('session')
    for (let index = 0; index < 5; index++) {
      const raw = await page.evaluate(
        (key) => localStorage.getItem(key),
        PRACTICE_SESSIONS_KEY
      )
      const session = readPracticeSessions(raw).find(
        (entry) => entry.id === sessionId
      )!
      expect(session).toBeDefined()
      const question = getPracticeQuestion(
        session.ids[index]!,
        session.revision
      )!
      const option = question.options.find((entry) =>
        index === 0
          ? !question.correct.includes(entry.id)
          : question.correct.includes(entry.id)
      )!
      await page
        .getByRole('radio', {
          name: clinicalText(option.text ?? ''),
          exact: true,
        })
        .check()
      await page
        .getByRole('button', {
          name: index === 4 ? 'Submit round' : 'Save and continue',
          exact: true,
        })
        .click()
    }
    await expect(
      page.getByRole('heading', { name: 'Your results', exact: true })
    ).toBeVisible()
    const initialHistory = await page.evaluate(
      (key) => localStorage.getItem(key),
      historyKey
    )
    await page.getByRole('link', { name: 'Progress', exact: true }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Progress', exact: true })
    ).toBeVisible()
    await expect(page.locator('.progress-result-preview')).toHaveCount(1)
    await expect(page.locator('.progress-preview-score')).toContainText('80%')
    expect(
      await page.locator('.progress-topic-preview').count()
    ).toBeLessThanOrEqual(3)
    await expect(page.getByRole('combobox')).toHaveCount(0)
    await expect(
      page.getByRole('button', { name: 'Export progress', exact: true })
    ).toHaveCount(0)
    await expect(
      page.getByRole('heading', { name: 'Focused review', exact: true })
    ).toHaveCount(0)
    await accessible(page)
    if (width === 390)
      await capture(page, `overview-${dark ? 'dark' : 'light'}-390`)

    const tabs = page.getByRole('navigation', {
      name: 'Progress sections',
      exact: true,
    })
    await tabs.getByRole('link', { name: 'Topics', exact: true }).click()
    await expect(page).toHaveURL(/\/progress\/topics$/)
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Topics & skills',
        exact: true,
      })
    ).toBeVisible()
    await expect(page.locator('.learning-topic').first()).toBeVisible()
    await expect(
      page.getByText('Not enough evidence', { exact: true }).first()
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Focused review', exact: true })
    ).toHaveCount(0)
    await accessible(page)

    await tabs.getByRole('link', { name: 'History', exact: true }).click()
    await expect(page).toHaveURL(/\/progress\/history$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'History', exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('combobox', { name: 'Activity', exact: true })
    ).toBeVisible()
    await expect(page.locator('.progress-result')).toHaveCount(1)
    await expect(
      page.getByRole('button', { name: 'Export progress', exact: true })
    ).toHaveCount(0)
    await accessible(page)
    if (width === 390)
      await capture(page, `history-${dark ? 'dark' : 'light'}-390`)

    await page.getByRole('link', { name: 'Practice', exact: true }).click()
    await page.getByRole('link', { name: /^Review plan/ }).click()
    await expect(page).toHaveURL(/\/practice\/review$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Review plan', exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Focused review', exact: true })
    ).toBeVisible()
    await accessible(page)

    await page.getByRole('button', { name: 'App menu', exact: true }).click()
    await page.getByRole('link', { name: 'Settings', exact: true }).click()
    await page.getByRole('link', { name: 'Your data', exact: true }).click()
    await expect(page).toHaveURL(/\/settings\/data$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Your data', exact: true })
    ).toBeVisible()
    const download = page.waitForEvent('download')
    await page
      .getByRole('button', { name: 'Export progress', exact: true })
      .click()
    const file = await download
    const path = await file.path()
    expect(path).not.toBeNull()
    const exported = JSON.parse(await readFile(path!, 'utf8'))
    expect(exported.format).toBe('rapidrounds-progress-export-v1')
    expect(
      exported.attempts.some(
        (entry: any) =>
          entry.practiceSessionId === sessionId ||
          entry.href.includes(sessionId!)
      )
    ).toBe(true)
    expect(
      await page.evaluate((key) => localStorage.getItem(key), historyKey)
    ).toBe(initialHistory)
    await accessible(page)
    if (width === 390)
      await capture(page, `data-${dark ? 'dark' : 'light'}-390`)
    expect(errors).toEqual([])
  })
}

test('repeated Overview, Topics and History switches always commit the selected page', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/progress')
  const tabs = page.getByRole('navigation', {
    name: 'Progress sections',
    exact: true,
  })
  for (let cycle = 0; cycle < 5; cycle++) {
    for (const [label, path, title] of [
      ['Topics', '/progress/topics', 'Topics & skills'],
      ['History', '/progress/history', 'History'],
      ['Overview', '/progress', 'Progress'],
    ] as const) {
      await tabs.getByRole('link', { name: label, exact: true }).click()
      await expect(page).toHaveURL(new RegExp(path + '$'))
      await expect(
        page.getByRole('heading', { level: 1, name: title, exact: true })
      ).toBeVisible()
    }
  }
})
