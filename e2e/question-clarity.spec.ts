import { clinicalText } from '../lib/learning/clinical-language'
import { test, expect } from '@playwright/test'
import {
  practiceLibrary,
  getPracticeQuestion,
  NOVEMBER_PRACTICE_LIBRARY_REVISION,
  PRACTICE_LIBRARY_REVISION,
} from '../lib/learning/practice-library'
import {
  createPracticeSession,
  PRACTICE_SESSIONS_KEY,
} from '../lib/learning/practice-session'

function marleySession(historical = false) {
  const question = practiceLibrary.find((q) =>
    q.context.startsWith('Marley reports two episodes of near-syncope')
  )!
  const session = createPracticeSession({
    id: historical ? 'marley-historical-review' : 'marley-current-review',
    collectionId: question.collectionId,
    level: 'challenge',
    mode: 'guided',
    count: 5,
  })!
  session.revision = historical
    ? NOVEMBER_PRACTICE_LIBRARY_REVISION
    : PRACTICE_LIBRARY_REVISION
  const otherIds = practiceLibrary
    .filter(
      (item) =>
        item.id !== question.id &&
        item.collectionId === question.collectionId &&
        item.level === 'challenge' &&
        getPracticeQuestion(item.id, session.revision)
    )
    .map((item) => item.id)
  expect(otherIds.length).toBeGreaterThanOrEqual(4)
  // Always five valid items, including for editions predating later additions.
  session.ids = [question.id, ...otherIds.slice(0, 4)]
  return {
    session,
    question: getPracticeQuestion(question.id, session.revision)!,
  }
}

for (const historical of [false, true])
  test(`${historical ? 'historical' : 'revised'} Marley wording and answer survive submission and reload on a phone`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const { session, question } = marleySession(historical)
    await page.addInitScript(
      ({ key, value }) => {
        if (!localStorage.getItem(key))
          localStorage.setItem(key, JSON.stringify([value]))
      },
      { key: PRACTICE_SESSIONS_KEY, value: session }
    )
    await page.goto(`/practice?session=${session.id}`)
    await expect(
      page.getByText(clinicalText(question.prompt ?? ''), { exact: true })
    ).toBeVisible()
    await expect(page.getByRole('radio')).toHaveCount(4)
    const correct = question.options.find((o) =>
      question.correct.includes(o.id)
    )!
    await page
      .getByRole('radio', {
        name: clinicalText(correct.text ?? ''),
        exact: true,
      })
      .check()
    await page
      .getByRole('button', { name: 'Submit answer', exact: true })
      .click()
    await expect(
      page.getByText(clinicalText(correct.explanation ?? ''), { exact: true })
    ).toBeVisible()
    await page.reload()
    await expect(
      page.getByText(clinicalText(question.prompt ?? ''), { exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('radio', {
        name: clinicalText(correct.text ?? ''),
        exact: true,
      })
    ).toBeChecked()
    await expect(
      page.getByText(clinicalText(correct.explanation ?? ''), { exact: true })
    ).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true)
  })
