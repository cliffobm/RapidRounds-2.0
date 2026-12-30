import { clinicalText } from '../lib/learning/clinical-language'
import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import published from '../lib/learning/__fixtures__/published-medication-fa5f477.json'
import {
  medicationRemediationPack as pack,
  REMEDIATION_KEY,
  REMEDIATION_ARCHIVE_KEY,
  RECHECK_DELAY_MS,
} from '../lib/learning/remediation'

for (const previous of published.sessions) {
  test(`published ${previous.state} medication review is preserved before current questions and remains exportable`, async ({
    page,
  }) => {
    const raw = JSON.stringify(previous.session, null, 2)
    await page.addInitScript(
      ({ key, raw }) => {
        if (localStorage.getItem(key) === null) localStorage.setItem(key, raw)
      },
      { key: REMEDIATION_KEY, raw }
    )
    await page.goto('/practice/review')
    const card = page.getByRole('region', {
      name: 'Medication safety',
      exact: true,
    })
    await expect(card.getByText('Saved version needs updating')).toBeVisible()
    await card
      .getByRole('link', {
        name: 'Keep previous work and update →',
        exact: true,
      })
      .click()
    await expect(page).toHaveURL(/\/review\/medication-safety$/)
    await expect(page.getByRole('radio')).toHaveCount(0)
    expect(
      await page.evaluate((key) => localStorage.getItem(key), REMEDIATION_KEY)
    ).toBe(raw)
    await page
      .getByRole('button', {
        name: 'Keep old copy and start updated review',
        exact: true,
      })
      .click()
    await expect(
      page.getByRole('heading', {
        name: clinicalText(pack.steps[0]!.prompt ?? ''),
        exact: true,
      })
    ).toBeVisible()
    const saved = await page.evaluate(
      ({ key, archiveKey }) => ({
        current: JSON.parse(localStorage.getItem(key)!),
        archive: JSON.parse(localStorage.getItem(archiveKey)!),
      }),
      { key: REMEDIATION_KEY, archiveKey: REMEDIATION_ARCHIVE_KEY }
    )
    expect(saved.current.revision).toBe(pack.revision)
    expect(saved.current.revision).not.toBe(published.publishedRevision)
    expect(saved.current.answers).toEqual([])
    expect(saved.current.dueAt).toBeNull()
    expect(saved.archive).toHaveLength(1)
    expect(saved.archive[0].raw).toBe(raw)
    const first = pack.steps[0]!
    await page
      .getByRole('radio', {
        name: clinicalText(
          first.options.find((option) => option.id === first.correct)!.text ??
            ''
        ),
        exact: true,
      })
      .check()
    await page
      .getByRole('button', { name: 'Submit answer', exact: true })
      .click()
    await page.getByRole('link', { name: '← Progress', exact: true }).click()
    await expect(page).toHaveURL(/\/progress$/)
    await page.goto('/practice/review')
    await expect(
      page
        .getByRole('region', { name: 'Medication safety', exact: true })
        .getByText('1 of 9 decisions completed.', { exact: true })
    ).toBeVisible()
    await page.goto('/settings/data')
    const downloaded = page.waitForEvent('download')
    await page
      .getByRole('button', { name: 'Export progress', exact: true })
      .click()
    const file = await (await downloaded).path()
    expect(file).not.toBeNull()
    const output = JSON.parse(await readFile(file!, 'utf8'))
    expect(output.browserOnlyReview.revision).toBe(pack.revision)
    expect(output.browserOnlyReview.answers).toHaveLength(1)
    expect(output.browserOnlyReviewArchives[0].raw).toBe(raw)
    const review = output.browserOnlyReviews.find(
      (entry: { packId: string }) => entry.packId === 'medication-safety'
    )
    expect(review.session).toEqual(output.browserOnlyReview)
    expect(review.archives[0].raw).toBe(raw)
  })
}

test('phone review saves the first response and is discoverable from the review plan', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/practice/review')
  await expect(
    page.getByRole('heading', { name: 'Review plan', exact: true })
  ).toBeVisible()
  await page
    .getByRole('link', { name: 'Review opioids, sedation and breathing →' })
    .click()
  await page.getByRole('button', { name: 'Start review →' }).click()
  const question = pack.steps[0]!
  await page
    .getByRole('radio', {
      name: clinicalText(
        question.options.find((option) => option.id === question.correct)!
          .text ?? ''
      ),
      exact: true,
    })
    .check()
  await page.getByRole('button', { name: 'Submit answer', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Correct', exact: true })
  ).toBeVisible()
  const feedback = page.getByRole('region', { name: 'Correct', exact: true })
  await feedback
    .getByText('Why each option fits or falls short', { exact: true })
    .click()
  for (const option of question.options) {
    await expect(
      feedback.getByText(clinicalText(option.explanation ?? ''), {
        exact: true,
      })
    ).toBeVisible()
  }
  await page.reload()
  await expect(
    page.getByRole('heading', {
      name: clinicalText(pack.steps[1]!.prompt ?? ''),
      exact: true,
    })
  ).toBeVisible()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true)
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const issues = await page.evaluate(async () => {
    const result = await (window as any).axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag22aa'] },
    })
    return result.violations.map((issue: any) => ({
      id: issue.id,
      targets: issue.nodes.map((node: any) => node.target),
    }))
  })
  expect(issues).toEqual([])
  await page.screenshot({
    path: 'test-results/medication-review-mobile.png',
    fullPage: true,
    animations: 'disabled',
  })
  await page.goto('/practice/review')
  await expect(
    page.getByRole('link', { name: 'Continue review →' })
  ).toBeVisible()
  await expect(page.getByText('1 of 9 decisions completed.')).toBeVisible()
  await expect(
    page.getByRole('combobox', { name: 'Activity', exact: true })
  ).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Export progress', exact: true })
  ).toHaveCount(0)
  await page.goto('/settings/data')
  await expect(
    page.getByRole('button', { name: 'Export progress', exact: true })
  ).toBeVisible()
  await page.screenshot({
    path: 'test-results/recorded-progress-mobile.png',
    fullPage: true,
    animations: 'disabled',
  })
})

test('saved waiting state becomes a different-item recheck and remains separate from competency trends', async ({
  page,
}) => {
  await page.goto('/review/medication-safety')
  await page.getByRole('button', { name: 'Start review →' }).click()
  for (let i = 0; i < 8; i++) {
    const question = pack.steps[i]!
    await page
      .getByRole('radio', {
        name: clinicalText(
          question.options.find((option) => option.id === question.correct)!
            .text ?? ''
        ),
        exact: true,
      })
      .check()
    await page
      .getByRole('button', { name: 'Submit answer', exact: true })
      .click()
    await page
      .getByRole('button', {
        name: i === 7 ? 'View next step' : 'Next decision →',
        exact: true,
      })
      .click()
  }
  await expect(
    page.getByRole('heading', { name: 'Come back for a fresh check' })
  ).toBeVisible()
  await expect(page.getByRole('radio')).toHaveCount(0)
  await page.goto('/practice/review')
  await expect(
    page.getByRole('link', { name: 'View saved review →' })
  ).toBeVisible()
  // Simulate elapsed browser time in this test-owned offline record. The state
  // validator still requires the exact 24h relationship to the transfer answer.
  await page.evaluate(
    ({ key, shift }) => {
      const value = JSON.parse(localStorage.getItem(key)!)
      const earlier = (date: string) =>
        new Date(Date.parse(date) - shift).toISOString()
      value.startedAt = earlier(value.startedAt)
      value.updatedAt = earlier(value.updatedAt)
      value.dueAt = earlier(value.dueAt)
      value.answers = value.answers.map((answer: any) => ({
        ...answer,
        answeredAt: earlier(answer.answeredAt),
      }))
      localStorage.setItem(key, JSON.stringify(value))
    },
    { key: REMEDIATION_KEY, shift: RECHECK_DELAY_MS + 60_000 }
  )
  await page.reload()
  await page.getByRole('link', { name: 'Take the recheck →' }).click()
  await expect(page).toHaveURL(/\/review\/medication-safety$/)
  const question = pack.steps[8]!
  await expect(
    page.getByRole('heading', {
      name: clinicalText(question.prompt ?? ''),
      exact: true,
    })
  ).toBeVisible()
  await page
    .getByRole('radio', {
      name: clinicalText(
        question.options.find((option) => option.id === question.correct)!
          .text ?? ''
      ),
      exact: true,
    })
    .check()
  await page.getByRole('button', { name: 'Submit answer', exact: true }).click()
  await page
    .getByRole('button', { name: 'View review results', exact: true })
    .click()
  await expect(page.getByText(/does not establish mastery/)).toBeVisible()
  await page.goto('/practice/review')
  await expect(
    page.getByText(
      /Guided review: 8 of 8 answers correct. Delayed recheck: correct./
    )
  ).toBeVisible()
  await expect(
    page.getByText('RECOMMENDED REVIEW', { exact: true })
  ).toHaveCount(0)
  await page.goto('/progress/topics')
  await expect(
    page.getByText(/Older summary scores stay in your history/)
  ).toBeVisible()
})
