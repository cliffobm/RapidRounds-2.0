import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import ClinicalCaseExperience from '@/components/learning/ClinicalCaseExperience'
import { caseRoomCases } from './case-room'
import type { CaseItem } from './clinical-case-types'
import {
  clinicalCaseAttempt,
  clinicalCaseSessionId,
  newClinicalCaseSession,
} from './clinical-case-session'
import { historyKey } from './attempt-history'
import { learningStorage, setLearnerScope } from './storage'
import { learningStoragePrefix } from './sessions'
import { getRemediationPack } from './remediation-packs'
import {
  answerRemediationStep,
  newRemediationSession,
  RECHECK_DELAY_MS,
} from './remediation-pathway'
import {
  caseResultHref,
  caseResultSession,
  reviewCaseRecords,
  reviewCaseHref,
  reviewResponseOutcomes,
} from './case-review-journey'

const story = caseRoomCases.find(
  (candidate) => candidate.id === 'case-room-kidney-trend'
)!
const pack = getRemediationPack('renal-metabolic')
const time = '2026-12-12T12:00:00.000Z'
const key = learningStoragePrefix + clinicalCaseSessionId(story)
function perfect(item: CaseItem) {
  return item.format === 'plan'
    ? [...item.examples[0]!]
    : item.format === 'matrix'
      ? item.rows.map((row) => `${row.id}:${row.correct}`)
      : item.format === 'single'
        ? [item.correct]
        : [...item.correct]
}
function complete(variantId: 'v01' | 'v02' = 'v01') {
  const variant = story.variants.find((item) => item.id === variantId)!
  const answers = variant.items.map(perfect)
  return {
    ...newClinicalCaseSession(variantId),
    started: true,
    complete: true,
    index: answers.length - 1,
    answers,
    selected: answers.at(-1)!,
    updatedAt: time,
  }
}
beforeEach(() => {
  localStorage.clear()
  setLearnerScope(null)
})

describe('case review records', () => {
  it('requires the original revision, variant and every stored response for read-only feedback', () => {
    const attempt = clinicalCaseAttempt(story, complete(), time)
    expect(caseResultSession(story, attempt)?.answers).toEqual(
      complete().answers
    )
    expect(
      caseResultSession(story, { ...attempt, revision: 'another-version' })
    ).toBeNull()
    expect(
      caseResultSession(story, { ...attempt, variantId: undefined })
    ).toBeNull()
    expect(
      caseResultSession(story, {
        ...attempt,
        responses: attempt.responses!.slice(1),
      })
    ).toBeNull()
    const url = new URL(caseResultHref(attempt), 'https://rapidrounds.local')
    expect(url.searchParams.get('revision')).toBe(story.revision)
    expect(url.searchParams.get('attempt')).toBe(attempt.id)
  })
  it('opens an exact past result without creating or replacing a current checkpoint or history', () => {
    const attempt = clinicalCaseAttempt(story, complete(), time)
    const raw = JSON.stringify([attempt])
    learningStorage.setItem(historyKey, raw)
    const view = render(
      <ClinicalCaseExperience story={story} attemptId={attempt.id} />
    )
    expect(
      screen.getByRole('note', { name: 'Recorded case result' })
    ).toBeInTheDocument()
    expect(learningStorage.getItem(key)).toBeNull()
    expect(learningStorage.getItem(historyKey)).toBe(raw)
    expect(
      screen.queryByRole('button', { name: 'Try the other case version' })
    ).not.toBeInTheDocument()
    view.unmount()
    const current = { ...newClinicalCaseSession('v02'), started: true }
    const currentRaw = JSON.stringify({
      revision: story.revision,
      state: current,
    })
    learningStorage.setItem(key, currentRaw)
    render(<ClinicalCaseExperience story={story} attemptId={attempt.id} />)
    expect(learningStorage.getItem(key)).toBe(currentRaw)
    expect(learningStorage.getItem(historyKey)).toBe(raw)
  })
  it('does not silently substitute the current case for a missing recorded result', () => {
    render(<ClinicalCaseExperience story={story} attemptId="missing-result" />)
    expect(
      screen.getByRole('heading', { name: 'Recorded case result unavailable' })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Start case' })
    ).not.toBeInTheDocument()
    expect(learningStorage.getItem(key)).toBeNull()
  })
  it('preserves an active case after review and starts another version only on an explicit action', () => {
    const current = {
      ...newClinicalCaseSession('v02'),
      started: true,
      mode: 'guided' as const,
    }
    learningStorage.setItem(
      key,
      JSON.stringify({ revision: story.revision, state: current })
    )
    const view = render(
      <ClinicalCaseExperience story={story} afterReview="renal-metabolic" />
    )
    expect(screen.getByText('Continue your saved case')).toBeInTheDocument()
    expect(JSON.parse(learningStorage.getItem(key)!).state).toEqual(current)
    view.unmount()
    const finished = { ...complete(), mode: 'guided' as const }
    learningStorage.setItem(
      key,
      JSON.stringify({ revision: story.revision, state: finished })
    )
    render(
      <ClinicalCaseExperience story={story} afterReview="renal-metabolic" />
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Try the other case version' })
    )
    expect(
      screen.getByRole('radio', {
        name: 'Review at the end · Score and explanations after the case',
      })
    ).toBeChecked()
    expect(JSON.parse(learningStorage.getItem(key)!).state.variantId).toBe(
      'v02'
    )
    expect(JSON.parse(learningStorage.getItem(historyKey)!)[0].id).toBe(
      finished.attemptId
    )
  })
  it('keeps the first eight guided responses separate from the one delayed response', () => {
    let session = newRemediationSession(pack.id, time)
    for (const step of pack.steps.slice(0, 8))
      session = answerRemediationStep(pack.id, session, step.correct, time)!
    expect(reviewResponseOutcomes(pack, session)).toEqual({
      guidedAnswered: 8,
      guidedCorrect: 8,
      guidedTotal: 8,
      recheck: null,
    })
    const late = new Date(Date.parse(time) + RECHECK_DELAY_MS).toISOString()
    const wrong = pack.steps[8]!.options.find(
      (option) => option.id !== pack.steps[8]!.correct
    )!
    session = answerRemediationStep(pack.id, session, wrong.id, late)!
    expect(reviewResponseOutcomes(pack, session)).toEqual({
      guidedAnswered: 8,
      guidedCorrect: 8,
      guidedTotal: 8,
      recheck: 'incorrect',
    })
  })
  it('links only exact supported case families and excludes conflicting identities from chronology', () => {
    const before = clinicalCaseAttempt(
      story,
      complete(),
      '2026-12-12T11:00:00.000Z'
    )
    let review = newRemediationSession(pack.id, time)
    for (const step of pack.steps.slice(0, 8))
      review = answerRemediationStep(pack.id, review, step.correct, time)!
    const after = clinicalCaseAttempt(
      story,
      complete('v02'),
      '2026-12-12T13:00:00.000Z'
    )
    expect(reviewCaseRecords(pack.id, [after, before], review)).toEqual({
      before,
      after,
    })
    expect(
      reviewCaseRecords('medication-safety', [before, after], review)
    ).toEqual({ before: undefined, after: undefined })
    expect(
      reviewCaseRecords(pack.id, [before, { ...before, correct: 0 }], review)
        .before
    ).toBeUndefined()
    expect(
      reviewCaseRecords(
        pack.id,
        [{ ...before, contentId: 'kidney-trend' }],
        review
      ).before
    ).toBeUndefined()
  })

  it.each([
    [
      'renal-metabolic',
      'case-room-kidney-trend',
      'case-challenge-kidney-trend',
    ],
    [
      'cardiorespiratory-deterioration',
      'case-room-respiratory-change',
      'case-challenge-breathing-change',
    ],
  ] as const)(
    'retains old and flagship %s case records around the same review without resetting its recheck',
    (packId, oldId, flagshipId) => {
      const earlierCase = caseRoomCases.find(
        (candidate) => candidate.id === oldId
      )!
      const flagship = caseRoomCases.find(
        (candidate) => candidate.id === flagshipId
      )!
      expect(earlierCase).toBeDefined()
      expect(flagship).toBeDefined()
      const selectedPack = getRemediationPack(packId)
      const recorded = (
        target: typeof story,
        id: string,
        completedAt: string
      ) => {
        const items = target.variants[0]!.items
        const answers = items.map(perfect)
        return clinicalCaseAttempt(
          target,
          {
            ...newClinicalCaseSession('v01'),
            attemptId: id,
            started: true,
            complete: true,
            index: items.length - 1,
            answers,
            selected: answers.at(-1)!,
            updatedAt: completedAt,
          },
          completedAt
        )
      }
      let review = newRemediationSession(packId, time)
      for (const step of selectedPack.steps.slice(0, 8))
        review = answerRemediationStep(packId, review, step.correct, time)!
      const originalReview = JSON.stringify(review)
      const oldBefore = recorded(
        earlierCase,
        'old-before-review',
        '2026-12-12T11:00:00.000Z'
      )
      const newAfter = recorded(
        flagship,
        'flagship-after-review',
        '2026-12-12T13:00:00.000Z'
      )
      const originalHistory = JSON.stringify([newAfter, oldBefore])
      expect(reviewCaseRecords(packId, [newAfter, oldBefore], review)).toEqual({
        before: oldBefore,
        after: newAfter,
      })
      const newBefore = recorded(
        flagship,
        'flagship-before-review',
        '2026-12-12T11:00:00.000Z'
      )
      const oldAfter = recorded(
        earlierCase,
        'old-after-review',
        '2026-12-12T13:00:00.000Z'
      )
      expect(reviewCaseRecords(packId, [oldAfter, newBefore], review)).toEqual({
        before: newBefore,
        after: oldAfter,
      })
      expect(caseResultSession(flagship, newAfter)?.answers).toEqual(
        flagship.variants[0]!.items.map(perfect)
      )
      expect(reviewCaseHref(packId)).toBe(
        `/evolving/${oldId}?afterReview=${packId}`
      )
      expect(JSON.stringify(review)).toBe(originalReview)
      expect(JSON.stringify([newAfter, oldBefore])).toBe(originalHistory)
    }
  )
})
