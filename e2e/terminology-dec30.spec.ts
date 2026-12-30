import { expect, test } from '@playwright/test'
import { clinicalText } from '../lib/learning/clinical-language'
import {
  DECEMBER_29_PRACTICE_LIBRARY_REVISION,
  PRACTICE_LIBRARY_REVISION,
  getPracticeQuestion,
  practiceLibrary,
} from '../lib/learning/practice-library'
import {
  PRACTICE_SESSIONS_KEY,
  type UnifiedPracticeSession,
} from '../lib/learning/practice-session'

const pictured = [
  'v2-progress-med-opioid-osa-wake-sleep-response',
  'v2-cv-ami-f1',
  'v2-ncjmm-sepsis-advanced-source-after-pressure',
]
const ids = [
  ...pictured,
  ...practiceLibrary
    .filter((q) => !pictured.includes(q.id))
    .slice(0, 2)
    .map((q) => q.id),
]

for (const historical of [false, true]) {
  test(`${historical ? 'published December29' : 'revised December30'} questions retain wording, feedback and score across resume`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: historical ? 320 : 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const revision = historical
      ? DECEMBER_29_PRACTICE_LIBRARY_REVISION
      : PRACTICE_LIBRARY_REVISION
    const questions = ids.map((id) => getPracticeQuestion(id, revision)!)
    const session: UnifiedPracticeSession = {
      id: `terminology-${historical ? 'prior' : 'current'}`,
      revision,
      mode: 'guided',
      surface: 'practice',
      collectionId: 'all',
      title: 'All topics',
      level: 'all',
      ids,
      index: 0,
      answers: [],
      selected: '',
      assisted: false,
      complete: false,
      startedAt: '2026-12-29T12:00:00.000Z',
      updatedAt: '2026-12-29T12:00:00.000Z',
    }
    await page.addInitScript(
      ({ key, value }) => {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify([value]))
      },
      { key: PRACTICE_SESSIONS_KEY, value: session }
    )
    await page.goto(`/practice?session=${session.id}`)
    for (const [i, question] of questions.entries()) {
      const panel = page.getByRole('region', {
        name: 'Current practice question',
        exact: true,
      })
      await expect(panel).toContainText(clinicalText(question.context))
      const correct = question.options.find((o) =>
        question.correct.includes(o.id)
      )!
      await panel
        .getByRole('radio', { name: clinicalText(correct.text), exact: true })
        .check()
      await panel
        .getByRole('button', { name: 'Submit answer', exact: true })
        .click()
      await expect(panel.locator('.brief-answer')).toContainText(
        clinicalText(correct.explanation)
      )
      await expect
        .poll(() =>
          page.evaluate(
            ({ key, id }) => {
              const saved = (
                JSON.parse(
                  localStorage.getItem(key) ?? '[]'
                ) as UnifiedPracticeSession[]
              ).find((entry) => entry.id === id)
              return {
                answers: saved?.answers.length,
                index: saved?.index,
                selected: saved?.selected,
              }
            },
            { key: PRACTICE_SESSIONS_KEY, id: session.id }
          )
        )
        .toEqual({
          answers: i + 1,
          index: i,
          selected: correct.id,
        })
      if (i === 0) {
        await page.reload()
        await expect(panel).toContainText(clinicalText(question.context))
        await expect(
          panel.getByRole('heading', { name: 'Correct', exact: true })
        ).toBeVisible()
      }
      if (!historical && i === 1) {
        await expect(panel.locator('.brief-answer')).toContainText(
          'ST-segment and T-wave changes'
        )
        await expect(panel.locator('.brief-answer')).toContainText(
          'A normal first ECG does not exclude ACS'
        )
        await panel.locator('.brief-answer').screenshot({
          path: 'test-results/review-ui/dec30-ecg-rationale-390.png',
        })
      }
      await panel
        .getByRole('button', {
          name: i === 4 ? 'View results' : 'Next question',
          exact: true,
        })
        .click()
    }
    const result = page.getByRole('region', {
      name: 'Practice result',
      exact: true,
    })
    await expect(result).toContainText('5 of 5 questions correct')
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1
      )
    ).toBe(true)
  })
}
