import { expect, test, type Page } from '@playwright/test'
import {
  PRACTICE_LIBRARY_REVISION,
  practiceLibrary,
} from '../lib/learning/practice-library'
import {
  PRACTICE_SESSIONS_KEY,
  type UnifiedPracticeSession,
} from '../lib/learning/practice-session'
import { practiceCoverage } from '../lib/learning/practice-coverage'

const catalog = practiceCoverage(practiceLibrary, PRACTICE_LIBRARY_REVISION)

async function accessiblePhone(page: Page) {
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
      ).violations.map((entry: any) => ({
        id: entry.id,
        targets: entry.nodes.map((node: any) => node.target),
      }))
    )
  ).toEqual([])
}

for (const width of [320, 390]) {
  test(`recorded results lead to honest coverage and targeted practice at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const questions = practiceLibrary
      .filter((item) => item.collectionId === 'acute_mi')
      .slice(0, 5)
    expect(questions).toHaveLength(5)
    const answers = questions.map((item, i) => ({
      selected:
        i < 2
          ? item.correct[0]!
          : item.options.find((option) => !item.correct.includes(option.id))!
              .id,
      assisted: false,
    }))
    const session: UnifiedPracticeSession = {
      id: `product-coverage-${width}`,
      revision: PRACTICE_LIBRARY_REVISION,
      mode: 'check',
      surface: 'practice',
      collectionId: 'acute_mi',
      title: 'Acute coronary syndromes',
      level: 'all',
      ids: questions.map((item) => item.id),
      index: 4,
      answers,
      selected: answers[4]!.selected,
      assisted: false,
      complete: true,
      startedAt: '2026-12-28T12:00:00.000Z',
      updatedAt: '2026-12-28T12:05:00.000Z',
    }
    // Disposable local checkpoint, with the same source revision used by the
    // actual result/attempt adapter. No account or hosted progress is written.
    await page.addInitScript(
      ({ key, session }) => {
        if (!localStorage.getItem(key))
          localStorage.setItem(key, JSON.stringify([session]))
      },
      { key: PRACTICE_SESSIONS_KEY, session }
    )
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(`/practice?session=${session.id}`)
    await expect(
      page.getByRole('region', { name: 'Practice result', exact: true })
    ).toContainText('2 of 5 questions correct')
    await page.reload()
    await expect(
      page.getByRole('region', { name: 'Practice result', exact: true })
    ).toContainText('40%')
    await page.getByRole('link', { name: 'Progress', exact: true }).click()
    const topic = catalog.topics.find((entry) => entry.topicId === 'acute_mi')!
    await expect(page.locator('.progress-topic-preview')).toHaveCount(1)
    await expect(page.locator('.progress-topic-preview')).toContainText(
      `5 of ${topic.questionIds.length} tried`
    )
    await expect(page.locator('.progress-result-preview')).toHaveCount(1)
    await page.locator('.progress-topic-preview').click()
    const detail = page.locator('#progress-topic-acute_mi')
    await expect(detail).toContainText('Practice recorded')
    await expect(detail).toContainText(
      'Growth comparison unavailable for this topic.'
    )
    await detail
      .getByText('Evidence and decision skills', { exact: true })
      .click()
    await expect(detail).toContainText(
      'Repeating questions alone cannot unlock a growth comparison.'
    )
    await expect(detail).toContainText('40%')
    await accessiblePhone(page)
    await page.screenshot({
      path: `test-results/review-ui/product-coverage-${width}.png`,
      fullPage: true,
      animations: 'disabled',
    })
    await detail
      .getByRole('link', {
        name: 'Practice acute coronary syndromes →',
        exact: true,
      })
      .click()
    await expect(page).toHaveURL(/\/practice\?collection=acute_mi&mode=check$/)
    await expect(
      page.getByText('Acute coronary syndromes', { exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Start 5 questions', exact: true })
    ).toBeEnabled()
    expect(errors).toEqual([])
  })

  test(`active coverage and device-saving boundaries agree across pages at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/content-review')
    const coverage = page.getByRole('region', {
      name: 'Current learning content',
      exact: true,
    })
    await expect(coverage).toContainText(
      `${practiceLibrary.length} practice questions`
    )
    await coverage
      .getByText('Practice collections and edition', { exact: true })
      .click()
    const collectionLinks = coverage.locator('.coverage-list a')
    const collectionIds = [
      ...new Set(practiceLibrary.map((item) => item.collectionId)),
    ]
    await expect(collectionLinks).toHaveCount(collectionIds.length)
    expect(
      (
        await collectionLinks.evaluateAll((links) =>
          links.map((link) =>
            new URL((link as HTMLAnchorElement).href).searchParams.get(
              'collection'
            )
          )
        )
      ).sort()
    ).toEqual(collectionIds.sort())
    const saving = page.getByRole('region', {
      name: 'Where your progress is saved',
      exact: true,
    })
    const explanation = saving.locator('.learning-data-notice > p').first()
    await expect(explanation).toContainText('saved on this device only')
    const originalExplanation = await explanation.innerText()
    await saving.getByText('About your review data', { exact: true }).click()
    await expect(saving).toContainText(
      'Challenge/benchmark capture is disabled'
    )
    await expect(saving).toContainText('self-service account deletion')
    await accessiblePhone(page)
    await saving
      .getByRole('link', { name: 'Open Your data →', exact: true })
      .click()
    await expect(page).toHaveURL(/\/settings\/data$/)
    await expect(page.locator('.learning-data-notice > p').first()).toHaveText(
      originalExplanation
    )
    await expect(
      page.getByRole('button', { name: 'Export progress', exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: /Delete account/i })
    ).toHaveCount(0)
    await accessiblePhone(page)
    await page.screenshot({
      path: `test-results/review-ui/product-data-${width}.png`,
      fullPage: true,
      animations: 'disabled',
    })
  })
}
