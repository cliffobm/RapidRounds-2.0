import { clinicalText } from '../lib/learning/clinical-language'
import { test, expect } from '@playwright/test'
import {
  practiceLibrary,
  getPracticeQuestion,
} from '../lib/learning/practice-library'
import {
  createPracticeSession,
  PRACTICE_SESSIONS_KEY,
  readPracticeSessions,
} from '../lib/learning/practice-session'

for (const level of ['challenge', 'advanced'] as const) {
  test(`medication ${level}: ten new questions hold feedback until a detailed review and retain the first response`, async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(
      `/practice?collection=medications-safety&level=${level}&mode=check&count=10`
    )
    await expect(
      page.getByText('15 questions available at this level.', { exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: '10 questions', exact: true })
    ).toBeEnabled()
    const questions = practiceLibrary.filter(
      (q) =>
        q.collectionId === 'medications-safety' &&
        q.level === level &&
        q.id.startsWith('v2-medtox-')
    )
    expect(questions).toHaveLength(10)
    const session = createPracticeSession({
      collectionId: 'medications-safety',
      level,
      mode: 'check',
      count: 10,
    })!
    session.ids = questions.map((q) => q.id)
    await page.evaluate(
      ({ key, session }) =>
        localStorage.setItem(key, JSON.stringify([session])),
      { key: PRACTICE_SESSIONS_KEY, session }
    )
    await page.goto(`/practice?session=${session.id}`)
    for (const [index, q] of questions.entries()) {
      await expect(
        page.getByRole('region', { name: 'Key cues', exact: true })
      ).toHaveCount(0)
      await expect(
        page.getByRole('region', { name: 'Clinical reasoning', exact: true })
      ).toHaveCount(0)
      const choice = q.options.find((o) =>
        index === 0 ? !q.correct.includes(o.id) : q.correct.includes(o.id)
      )!
      await page
        .getByRole('radio', {
          name: clinicalText(choice.text ?? ''),
          exact: true,
        })
        .check()
      if (index === 1) {
        await page.reload()
        await expect(
          page.getByRole('radio', {
            name: clinicalText(choice.text ?? ''),
            exact: true,
          })
        ).toBeChecked()
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth
        )
      ).toBe(true)
      await page
        .getByRole('button', {
          name: index === 9 ? 'Finish and review' : 'Save and continue',
          exact: true,
        })
        .click()
    }
    await expect(
      page.getByRole('region', { name: 'Practice result', exact: true })
    ).toContainText('90%')
    await expect(
      page.getByRole('region', { name: 'Practice result', exact: true })
    ).toContainText('9 of 10 questions correct')
    const saved = readPracticeSessions(
      await page.evaluate(
        (key) => localStorage.getItem(key),
        PRACTICE_SESSIONS_KEY
      )
    ).find((s) => s.id === session.id)!
    expect(saved.complete).toBe(true)
    expect(saved.answers[0]!.selected).not.toBe(
      getPracticeQuestion(saved.ids[0]!, saved.revision)!.correct[0]
    )
    const review = page.locator('.decision-review').first()
    await review.locator('summary').first().click()
    await expect(
      review.getByRole('region', { name: 'Clinical reasoning', exact: true })
    ).toContainText(clinicalText(questions[0]!.review!.reasoning[0]! ?? ''))
    await expect(
      review.getByRole('region', {
        name: 'Clinical judgment debrief',
        exact: true,
      })
    ).toContainText(clinicalText(questions[0]!.review!.debrief ?? ''))
    if (level === 'advanced')
      await expect(
        review.getByRole('region', {
          name: 'Reassessment and uncertainty',
          exact: true,
        })
      ).toContainText(questions[0]!.review!.uncertainty!)
    await review.getByText('Other options', { exact: true }).click()
    for (const option of questions[0]!.options)
      await expect(
        review.getByText(clinicalText(option.explanation ?? ''), {
          exact: true,
        })
      ).toBeVisible()
  })
}
