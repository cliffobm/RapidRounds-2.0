import { expect, test, type Page } from '@playwright/test'
import december24Questions from '../lib/learning/archives/practice-2026-12-24.json'
import { clinicalText } from '../lib/learning/clinical-language'
import {
  DECEMBER_24_PRACTICE_LIBRARY_REVISION,
  getPracticeQuestion,
  PRACTICE_LIBRARY_REVISION,
  practiceLibrary,
  practicePool,
  type UnifiedPracticeQuestion,
} from '../lib/learning/practice-library'
import {
  PRACTICE_SESSIONS_KEY,
  readPracticeSessions,
  type UnifiedPracticeSession,
} from '../lib/learning/practice-session'

const reviewedIds = [
  'v2-legacy-ngn-acs-ischemic-injury',
  'v2-legacy-ngn-heart-sound-murmur-timing',
  'v2-legacy-ngn-ventilation-pressure-clearance',
  'v2-legacy-ngn-sedation-agitation-assessment',
  'v2-legacy-ngn-sepsis-organ-dysfunction',
  'v2-ac-anaphylaxis-mods-trauma-sedation-advanced-recurrent-airway-symptoms-after-apparent-recovery',
] as const
const reviewedIdSet = new Set<string>(reviewedIds)
const archivedQuestions = december24Questions as UnifiedPracticeQuestion[]
const now = '2026-12-24T16:00:00.000Z'

function sessionFor(
  id: string,
  questions: UnifiedPracticeQuestion[],
  overrides: Partial<UnifiedPracticeSession> = {}
): UnifiedPracticeSession {
  expect(questions).toHaveLength(5)
  return {
    id,
    revision: PRACTICE_LIBRARY_REVISION,
    mode: 'guided',
    surface: 'practice',
    collectionId: 'all',
    title: 'All topics',
    level: 'all',
    ids: questions.map((question) => question.id),
    index: 0,
    answers: [],
    selected: '',
    assisted: false,
    complete: false,
    startedAt: now,
    updatedAt: now,
    ...overrides,
  }
}

async function seedSessions(page: Page, sessions: UnifiedPracticeSession[]) {
  // These are local, synthetic checkpoints; no account or hosted data is used.
  await page.addInitScript(
    ({ key, sessions }) => {
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, JSON.stringify(sessions))
    },
    { key: PRACTICE_SESSIONS_KEY, sessions }
  )
}

async function savedSession(page: Page, id: string) {
  const raw = await page.evaluate(
    (key) => localStorage.getItem(key),
    PRACTICE_SESSIONS_KEY
  )
  const session = readPracticeSessions(raw).find((entry) => entry.id === id)
  expect(session).toBeDefined()
  return session!
}

async function expectPhoneFit(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true)
}

for (const width of [320, 390])
  test(`all six independent clinical review updates have readable expanded rationales at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 950 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const reviewed = reviewedIds.map((id) => getPracticeQuestion(id)!)
    for (const question of reviewed) {
      expect(question.revision).toBe('2.0:2026-12-26.1')
      expect(question.review).toBeDefined()
    }
    const fillers = practiceLibrary
      .filter((question) => !reviewedIdSet.has(question.id))
      .slice(0, 4)
    const batches = [reviewed.slice(0, 5), [reviewed[5]!, ...fillers]]
    const sessions = batches.map((questions, index) =>
      sessionFor(`clinical-review-${width}-${index}`, questions, {
        mode: 'check',
        complete: true,
        index: 4,
        selected: questions[4]!.correct[0]!,
        answers: questions.map((question) => ({
          selected: question.correct[0]!,
          assisted: false,
        })),
      })
    )
    await seedSessions(page, sessions)
    for (const [batchIndex, questions] of batches.entries()) {
      await page.goto(`/practice?session=${sessions[batchIndex]!.id}`)
      await expect(
        page.getByRole('region', { name: 'Practice result', exact: true })
      ).toContainText('5 of 5 questions correct')
      for (const question of questions.filter((item) =>
        reviewedIdSet.has(item.id)
      )) {
        const review = page.locator('.decision-review').filter({
          hasText: clinicalText(question.prompt),
        })
        await review.locator('summary').first().click()
        await expect(
          review.getByText(clinicalText(question.prompt), { exact: true })
        ).toBeVisible()
        await expect(
          review.getByRole('region', { name: 'Key cues', exact: true })
        ).toBeVisible()
        await expect(
          review.getByRole('region', {
            name: 'Clinical reasoning',
            exact: true,
          })
        ).toContainText(clinicalText(question.review!.reasoning[0]!))
        await expect(
          review.getByRole('region', {
            name: 'Clinical judgment debrief',
            exact: true,
          })
        ).toContainText(clinicalText(question.review!.debrief))
        await review.getByText('Other options', { exact: true }).click()
        for (const option of question.options) {
          await expect(
            review.getByText(clinicalText(option.text), { exact: true }).first()
          ).toBeVisible()
          await expect(review).toContainText(
            clinicalText(option.explanation ?? '')
          )
        }
        if (question.id === reviewedIds[0])
          await expect(review).toContainText(
            '99th-percentile upper reference limit is 14 ng/L'
          )
        if (question.id === reviewedIds[1]) {
          await expect(review).toContainText(
            'A systolic ejection murmur, beginning after S1 and ending before S2.'
          )
          await expect(review).toContainText(
            'so the ejection timing is not supported'
          )
        }
        if (question.id === reviewedIds[2]) {
          await expect(review).toContainText('below 30 cm')
          await expect(review).toContainText(
            'down to 4 mL/kg predicted body weight'
          )
          await expect(review).toContainText(
            'pH, PaCO₂ and expiratory-flow reassessment'
          )
        }
        if (question.id === reviewedIds[3]) {
          await expect(review).toContainText(
            'Critical-Care Pain Observation Tool (CPOT)'
          )
          await expect(review).toContainText('Behavioral Pain Scale (BPS)')
        }
        if (question.id === reviewedIds[4])
          await expect(review).toContainText(
            'Sepsis is not defined by fever, a positive blood culture or hypotension alone.'
          )
        if (question.id === reviewedIds[5]) {
          await expect(review).toContainText(
            'Which response should the nurse initiate immediately?'
          )
          await expect(review).toContainText(
            'Routine corticosteroids are not recommended for anaphylaxis'
          )
        }
        const box = await review.boundingBox()
        expect(box).not.toBeNull()
        expect(box!.x).toBeGreaterThanOrEqual(0)
        expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1)
        await expectPhoneFit(page)
        if (
          width === 390 &&
          (question.id === reviewedIds[3] || question.id === reviewedIds[5])
        ) {
          await review.screenshot({
            path: `test-results/independent-clinical-review/card-${question.id === reviewedIds[3] ? 'sedation' : 'anaphylaxis'}-390.png`,
            animations: 'disabled',
          })
          const focusedRationale =
            question.id === reviewedIds[3]
              ? review.getByRole('region', {
                  name: 'Clinical judgment debrief',
                  exact: true,
                })
              : review.locator('.other-options')
          await focusedRationale.screenshot({
            path: `test-results/independent-clinical-review/focus-${question.id === reviewedIds[3] ? 'sedation-debrief' : 'anaphylaxis-options'}-390.png`,
            animations: 'disabled',
          })
        }
      }
      await page.screenshot({
        path: `test-results/independent-clinical-review/expanded-${width}-${batchIndex}.png`,
        fullPage: true,
        animations: 'disabled',
      })
    }
  })

for (const item of [
  {
    id: reviewedIds[4],
    oldSkill: 'recognize_cues',
    newSkill: 'analyze_cues',
    width: 320,
  },
  {
    id: reviewedIds[5],
    oldSkill: 'evaluate_outcomes',
    newSkill: 'take_action',
    width: 390,
  },
] as const)
  test(`a saved December 24 ${item.oldSkill} session preserves its original question, mapping and answers`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: item.width, height: 950 })
    const original = archivedQuestions.find(
      (question) => question.id === item.id
    )!
    expect(original.skill).toBe(item.oldSkill)
    expect(getPracticeQuestion(item.id)!.skill).toBe(item.newSkill)
    expect(DECEMBER_24_PRACTICE_LIBRARY_REVISION).toBe('practice-1:6398c4de')
    const fillers = archivedQuestions
      .filter(
        (question) =>
          question.id !== item.id && question.skill === item.oldSkill
      )
      .slice(0, 4)
    const questions = [fillers[0]!, original, ...fillers.slice(1)]
    const committed = {
      selected: questions[0]!.correct[0]!,
      assisted: true,
    }
    const session = sessionFor(`dec24-${item.oldSkill}-resume`, questions, {
      revision: DECEMBER_24_PRACTICE_LIBRARY_REVISION,
      skill: item.oldSkill,
      index: 1,
      answers: [committed],
    })
    await seedSessions(page, [session])
    await page.goto(`/practice?session=${session.id}`)
    await expect(
      page.getByText('Question 2 of 5', { exact: true })
    ).toBeVisible()
    await expect(
      page.getByText(clinicalText(original.context), { exact: true })
    ).toBeVisible()
    await expect(
      page.getByText(clinicalText(original.prompt), { exact: true })
    ).toBeVisible()
    expect((await savedSession(page, session.id)).answers).toEqual([committed])
    const correct = original.options.find((option) =>
      original.correct.includes(option.id)
    )!
    await page
      .getByRole('radio', { name: clinicalText(correct.text), exact: true })
      .check()
    await page
      .getByRole('button', { name: 'Submit answer', exact: true })
      .click()
    await expect(
      page.getByRole('heading', { name: 'Correct', exact: true })
    ).toBeVisible()
    await page
      .getByText('Question sources & review status', { exact: true })
      .click()
    await expect(
      page.getByText(`Revision ${original.revision}`, { exact: false })
    ).toBeVisible()
    const saved = await savedSession(page, session.id)
    expect(saved.revision).toBe(DECEMBER_24_PRACTICE_LIBRARY_REVISION)
    expect(saved.skill).toBe(item.oldSkill)
    expect(saved.answers).toEqual([
      committed,
      { selected: correct.id, assisted: false },
    ])
    await page.reload()
    await expect(
      page.getByText(clinicalText(original.prompt), { exact: true })
    ).toBeVisible()
    const checked = page.getByRole('radio', {
      name: clinicalText(correct.text),
      exact: true,
    })
    await expect(checked).toBeChecked()
    await expect(checked).toBeDisabled()
    expect(await savedSession(page, session.id)).toEqual(saved)
    await expectPhoneFit(page)
  })

for (const focus of [
  { skill: 'analyze_cues', level: 'challenge', id: reviewedIds[4] },
  { skill: 'take_action', level: 'advanced', id: reviewedIds[5] },
] as const)
  test(`fresh ${focus.level} practice uses the current ${focus.skill} filter and question edition`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 950 })
    const pool = practicePool('all', focus.level, focus.skill)
    expect(pool.some((question) => question.id === focus.id)).toBe(true)
    await page.goto(
      `/practice?collection=all&level=${focus.level}&skill=${focus.skill}&mode=guided&count=5`
    )
    await expect(
      page.getByText(`${pool.length} questions available at this level.`, {
        exact: true,
      })
    ).toBeVisible()
    await page
      .getByRole('button', { name: 'Start 5 questions', exact: true })
      .click()
    await expect(page).toHaveURL(/\/practice\?session=/)
    const id = new URL(page.url()).searchParams.get('session')!
    const started = await savedSession(page, id)
    expect(started.revision).toBe(PRACTICE_LIBRARY_REVISION)
    expect(started.revision).not.toBe(DECEMBER_24_PRACTICE_LIBRARY_REVISION)
    expect(started.skill).toBe(focus.skill)
    expect(started.level).toBe(focus.level)
    expect(started.ids).toHaveLength(5)
    for (const questionId of started.ids) {
      const question = getPracticeQuestion(questionId, started.revision)!
      expect(question.skill).toBe(focus.skill)
      expect(question.level).toBe(focus.level)
    }
    const question = getPracticeQuestion(started.ids[0]!, started.revision)!
    const correct = question.options.find((option) =>
      question.correct.includes(option.id)
    )!
    await page
      .getByRole('radio', { name: clinicalText(correct.text), exact: true })
      .check()
    await page
      .getByRole('button', { name: 'Submit answer', exact: true })
      .click()
    await expect(
      page.getByRole('heading', { name: 'Correct', exact: true })
    ).toBeVisible()
    const answered = await savedSession(page, id)
    await page.reload()
    await expect(
      page.getByRole('radio', { name: clinicalText(correct.text), exact: true })
    ).toBeChecked()
    expect((await savedSession(page, id)).answers).toEqual(answered.answers)
    await expectPhoneFit(page)
  })
