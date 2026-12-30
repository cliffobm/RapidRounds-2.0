import { createElement } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import ClinicalCaseExperience from '@/components/learning/ClinicalCaseExperience'
import ProgressExperience from '@/components/learning/ProgressExperience'
import { clinicalCases } from './clinical-cases'
import { sepsisReassessmentCase } from './clinical-cases/sepsis-reassessment'
import {
  availablePoints,
  completeCaseAnswer,
  scoreCaseItem,
  type CaseItem,
  type ClinicalCase,
} from './clinical-case-types'
import {
  clinicalCaseAttempt,
  clinicalCaseSessionId,
  clinicalCaseSessionSchema,
  newClinicalCaseSession,
  type ClinicalCaseSession,
} from './clinical-case-session'
import {
  attemptRecordSchema,
  historyKey,
  isLearningHref,
  readAttempts,
  recordAttempt,
} from './attempt-history'
import { learningStoragePrefix, readSession } from './sessions'
import {
  isLearningRecordKey,
  learnerStorage,
  learningStorage,
  setLearnerScope,
} from './storage'
import { pillars } from './pillars'
import { readProgress } from './progress'

const completedAt = '2026-12-06T18:00:00.000Z'
const story = sepsisReassessmentCase
const variant = story.variants[0]!

function perfect(item: CaseItem): string[] {
  if (item.format === 'plan') return [...item.examples[0]!]
  return item.format === 'matrix'
    ? item.rows.map((row) => `${row.id}:${row.correct}`)
    : item.format === 'single'
      ? [item.correct]
      : [...item.correct]
}
function completed(
  caseStory = story,
  variantId: 'v01' | 'v02' = 'v01',
  mode: 'guided' | 'check' = 'check'
): ClinicalCaseSession {
  const path = caseStory.variants.find((v) => v.id === variantId)!
  const answers = path.items.map(perfect)
  return {
    ...newClinicalCaseSession(variantId),
    mode,
    started: true,
    index: 5,
    answers,
    selected: [...answers[5]!],
    complete: true,
  }
}
function envelope(state: unknown, revision = story.revision) {
  return JSON.stringify({ revision, state })
}
function storageKey(caseStory = story) {
  return learningStoragePrefix + clinicalCaseSessionId(caseStory)
}
function choose(item: CaseItem, answer = perfect(item)) {
  if (item.format === 'plan')
    throw new Error('Focused case fixtures must retain their original formats')
  if (item.format === 'matrix') {
    for (const row of item.rows) {
      const column = item.columns.find((c) =>
        answer.includes(`${row.id}:${c.id}`)
      )!
      fireEvent.click(
        within(screen.getByRole('group', { name: row.text })).getByRole(
          'radio',
          { name: column.text }
        )
      )
    }
  } else {
    for (const id of answer)
      fireEvent.click(
        screen.getByRole(item.format === 'single' ? 'radio' : 'checkbox', {
          name: item.options.find((o) => o.id === id)!.text,
        })
      )
  }
}

beforeEach(() => {
  window.localStorage.clear()
  setLearnerScope(null)
})

describe('original NCJMM case content', () => {
  it('has unique case/item identities, distinct variants, all six ordered pillars, and complete answer keys', () => {
    expect(clinicalCases.map((c) => c.id)).toEqual(
      expect.arrayContaining(['neuro-deterioration', 'sepsis-reassessment'])
    )
    expect(new Set(clinicalCases.map((c) => c.id)).size).toBe(
      clinicalCases.length
    )
    const ids = new Set<string>()
    for (const caseStory of clinicalCases) {
      expect(caseStory.reviewStatus).toBe('draft')
      expect(caseStory.revision).toMatch(
        /^\d{4}-\d{2}-\d{2}\.\d+(?:-[a-z0-9]+)?$/
      )
      expect(caseStory.variants.map((v) => v.id)).toEqual(['v01', 'v02'])
      expect(caseStory.references.length).toBeGreaterThan(0)
      expect(
        caseStory.references.every(
          (ref) => new URL(ref.url).protocol === 'https:'
        )
      ).toBe(true)
      expect(caseStory.variants[0]!.items.map((i) => i.prompt)).not.toEqual(
        caseStory.variants[1]!.items.map((i) => i.prompt)
      )
      for (const path of caseStory.variants) {
        expect(path.items.map((i) => i.skill)).toEqual(pillars.map((p) => p.id))
        expect(path.items.map((i) => i.format)).toEqual([
          'select-n',
          'matrix',
          'single',
          'select-n',
          'single',
          'matrix',
        ])
        expect(
          path.items.reduce((sum, item) => sum + availablePoints(item), 0)
        ).toBe(12)
        for (const item of path.items) {
          expect(ids.has(item.id), item.id).toBe(false)
          ids.add(item.id)
          expect(item.observations.length).toBeGreaterThanOrEqual(2)
          expect(item.keyCues.length).toBeGreaterThanOrEqual(2)
          expect(item.reasoning.length).toBeGreaterThan(60)
          expect(item.debrief.length).toBeGreaterThan(40)
          expect(`${item.update} ${item.prompt}`).not.toMatch(
            /scripted teaching update|teaching answers matched|character requirement/i
          )
          if (item.format === 'matrix') {
            expect(item.rows).toHaveLength(3)
            expect(new Set(item.rows.map((r) => r.id)).size).toBe(3)
            expect(new Set(item.columns.map((c) => c.id)).size).toBe(
              item.columns.length
            )
            for (const row of item.rows) {
              expect(item.columns.some((c) => c.id === row.correct)).toBe(true)
              expect(row.rationale.length).toBeGreaterThan(50)
            }
          } else if (item.format === 'plan') {
            throw new Error(
              'Published six-decision cases must remain unchanged'
            )
          } else {
            expect(item.options).toHaveLength(
              item.format === 'select-n' ? 5 : 4
            )
            expect(new Set(item.options.map((o) => o.id)).size).toBe(
              item.options.length
            )
            expect(new Set(item.options.map((o) => o.text)).size).toBe(
              item.options.length
            )
            expect(item.options.every((o) => o.rationale.length > 50)).toBe(
              true
            )
            if (item.format === 'select-n') expect(item.select).toBe(2)
          }
          expect(completeCaseAnswer(item, perfect(item))).toBe(true)
          expect(scoreCaseItem(item, perfect(item))).toBe(availablePoints(item))
        }
      }
    }
  })
})

describe('0/1 response scoring', () => {
  it('awards partial credit for one correct select-two response, without credit for unknown or over-selected answers', () => {
    const item = variant.items[0]!
    if (item.format !== 'select-n') throw new Error('Expected select-N fixture')
    const wrong = item.options
      .filter((o) => !item.correct.includes(o.id))
      .map((o) => o.id)
    expect(scoreCaseItem(item, [item.correct[0]!, wrong[0]!])).toBe(1)
    expect(scoreCaseItem(item, wrong.slice(0, 2))).toBe(0)
    for (const invalid of [
      [],
      [item.correct[0]!],
      [...item.correct, wrong[0]!],
      [item.correct[0]!, item.correct[0]!],
      [item.correct[0]!, 'unknown'],
    ]) {
      expect(completeCaseAnswer(item, invalid)).toBe(false)
      expect(scoreCaseItem(item, invalid)).toBe(0)
    }
  })
  it('scores each matrix row independently and rejects malformed rows or columns as a whole answer', () => {
    const item = variant.items[1]!
    if (item.format !== 'matrix') throw new Error('Expected matrix fixture')
    const answers = perfect(item)
    const row = item.rows[0]!
    const wrong = `${row.id}:${item.columns.find((c) => c.id !== row.correct)!.id}`
    expect(scoreCaseItem(item, [wrong, ...answers.slice(1)])).toBe(2)
    for (const invalid of [
      answers.slice(1),
      [...answers, wrong],
      [answers[0]!, answers[0]!, answers[2]!],
      ['unknown:row', ...answers.slice(1)],
      [`${row.id}:unknown`, ...answers.slice(1)],
    ]) {
      expect(completeCaseAnswer(item, invalid)).toBe(false)
      expect(scoreCaseItem(item, invalid)).toBe(0)
    }
  })
  it('requires one recognized answer for a single-choice item', () => {
    const item = variant.items[2]!
    if (item.format !== 'single') throw new Error('Expected single fixture')
    const wrong = item.options.find((o) => o.id !== item.correct)!.id
    expect(completeCaseAnswer(item, [wrong])).toBe(true)
    expect(scoreCaseItem(item, [wrong])).toBe(0)
    for (const invalid of [
      [],
      ['unknown'],
      [item.correct, wrong],
      [item.correct, item.correct],
    ]) {
      expect(completeCaseAnswer(item, invalid)).toBe(false)
      expect(scoreCaseItem(item, invalid)).toBe(0)
    }
  })
})

describe('case session validation and reload', () => {
  it('uses supported storage keys bound to case content and revision', () => {
    expect(clinicalCaseSessionId(story)).toMatch(
      /^ncjmm:sepsis-reassessment:[a-f0-9]+$/
    )
    expect(isLearningRecordKey(storageKey())).toBe(true)
    const changed = structuredClone(story)
    changed.variants[0]!.items[0]!.prompt += ' Updated.'
    expect(clinicalCaseSessionId(changed)).not.toBe(
      clinicalCaseSessionId(story)
    )
    expect(
      clinicalCaseSessionId({ ...story, revision: '2026-12-06.2' })
    ).not.toBe(clinicalCaseSessionId(story))
    expect(clinicalCaseSessionId({ ...story, id: 'another-case' })).not.toBe(
      clinicalCaseSessionId(story)
    )
  })
  it('pins variant, mode, committed responses, and a partial current matrix through reload', () => {
    const path = story.variants[1]!
    const matrix = path.items[1]!
    const state: ClinicalCaseSession = {
      ...newClinicalCaseSession('v02'),
      started: true,
      index: 1,
      answers: [perfect(path.items[0]!)],
      selected: [perfect(matrix)[0]!],
    }
    learningStorage.setItem(storageKey(), envelope(state))
    expect(
      readSession(
        learningStorage.getItem(storageKey()),
        story.revision,
        clinicalCaseSessionSchema(story)
      )
    ).toEqual(state)
    expect(newClinicalCaseSession().attemptId).not.toBe(
      newClinicalCaseSession().attemptId
    )
  })
  it('accepts guided feedback checkpoints but independent answers must advance immediately', () => {
    const answer = perfect(variant.items[0]!)
    const state: ClinicalCaseSession = {
      ...newClinicalCaseSession(),
      started: true,
      mode: 'guided',
      selected: answer,
      answers: [answer],
    }
    expect(clinicalCaseSessionSchema(story).safeParse(state).success).toBe(true)
    expect(
      clinicalCaseSessionSchema(story).safeParse({ ...state, mode: 'check' })
        .success
    ).toBe(false)
    expect(
      clinicalCaseSessionSchema(story).safeParse({
        ...state,
        mode: 'check',
        index: 1,
        selected: [],
      }).success
    ).toBe(true)
    expect(
      clinicalCaseSessionSchema(story).safeParse({
        ...state,
        selected: [...answer].reverse(),
      }).success
    ).toBe(false)
  })
  it('rejects stale, corrupt, and unsupported saved envelopes', () => {
    const schema = clinicalCaseSessionSchema(story)
    const valid = completed()
    expect(readSession(envelope(valid), story.revision, schema)).toEqual(valid)
    for (const raw of [
      null,
      'broken-json',
      '{}',
      '[]',
      envelope(valid, 'old'),
      envelope({ ...valid, variantId: 'v03' }),
      envelope({ ...valid, mode: 'advanced' }),
    ]) {
      expect(readSession(raw, story.revision, schema)).toBeNull()
    }
  })
  it.each([
    [
      'unstarted answer draft',
      () => ({
        ...newClinicalCaseSession(),
        selected: perfect(variant.items[0]!),
      }),
    ],
    [
      'negative index',
      () => ({ ...newClinicalCaseSession(), started: true, index: -1 }),
    ],
    [
      'out-of-range index',
      () => ({ ...newClinicalCaseSession(), started: true, index: 6 }),
    ],
    [
      'too many committed responses',
      () => ({
        ...completed(),
        answers: [...completed().answers, perfect(variant.items[0]!)],
      }),
    ],
    [
      'false completion',
      () => ({ ...newClinicalCaseSession(), started: true, complete: true }),
    ],
    [
      'missing final response',
      () => ({ ...completed(), answers: completed().answers.slice(0, 5) }),
    ],
    [
      'changed confirmed response',
      () => ({ ...completed(), selected: ['unknown'] }),
    ],
    [
      'future responses',
      () => ({
        ...newClinicalCaseSession(),
        started: true,
        index: 1,
        answers: completed().answers.slice(0, 3),
      }),
    ],
    [
      'unknown committed option',
      () => ({
        ...completed(),
        answers: [['unknown', 'also-unknown'], ...completed().answers.slice(1)],
      }),
    ],
    [
      'duplicate draft option',
      () => ({
        ...newClinicalCaseSession(),
        started: true,
        selected: ['a', 'a'],
      }),
    ],
    [
      'missing update timestamp',
      () => ({ ...newClinicalCaseSession(), updatedAt: undefined }),
    ],
    [
      'invalid update timestamp',
      () => ({ ...newClinicalCaseSession(), updatedAt: 'later' }),
    ],
  ])('rejects %s without throwing during safeParse', (_name, create) => {
    const schema = clinicalCaseSessionSchema(story)
    expect(() => schema.safeParse(create())).not.toThrow()
    expect(schema.safeParse(create()).success).toBe(false)
  })
  it('rejects two matrix choices for one row while accepting an incomplete matrix draft', () => {
    const item = variant.items[1]!
    if (item.format !== 'matrix') throw new Error('Expected matrix fixture')
    const state = {
      ...newClinicalCaseSession(),
      started: true,
      index: 1,
      answers: [perfect(variant.items[0]!)],
      selected: [`${item.rows[0]!.id}:${item.columns[0]!.id}`],
    }
    expect(clinicalCaseSessionSchema(story).safeParse(state).success).toBe(true)
    expect(
      clinicalCaseSessionSchema(story).safeParse({
        ...state,
        selected: item.columns.map((c) => `${item.rows[0]!.id}:${c.id}`),
      }).success
    ).toBe(false)
  })
})

describe('case attempts and learner history', () => {
  it('records partial-credit points separately from fully correct decisions and marks guided assistance', () => {
    const state = completed(story, 'v01', 'guided')
    const first = variant.items[0]!
    const matrix = variant.items[1]!
    if (first.format !== 'select-n' || matrix.format !== 'matrix')
      throw new Error('Unexpected fixtures')
    state.answers[0] = [
      first.correct[0]!,
      first.options.find((o) => !first.correct.includes(o.id))!.id,
    ]
    state.answers[1]![0] = `${matrix.rows[0]!.id}:${matrix.columns.find((c) => c.id !== matrix.rows[0]!.correct)!.id}`
    const result = clinicalCaseAttempt(story, state, completedAt)
    expect(result.credit).toEqual({ earned: 10, possible: 12 })
    expect(result.correct).toBe(4)
    expect(result.answered).toBe(6)
    expect(result.assisted).toBe(6)
    expect(result.responses?.every((r) => r.assisted && !r.skipped)).toBe(true)
    expect(result.skills.map((s) => s.skill)).toEqual(pillars.map((p) => p.id))
    expect(attemptRecordSchema.safeParse(result).success).toBe(true)
  })
  it('keeps each case and variant identity in a valid review URL without allowing unrelated or external hrefs', () => {
    for (const caseStory of clinicalCases)
      for (const path of caseStory.variants) {
        const result = clinicalCaseAttempt(
          caseStory,
          completed(caseStory, path.id),
          completedAt
        )
        expect(result).toMatchObject({
          contentId: caseStory.id,
          revision: caseStory.revision,
          variantId: path.id,
          mode: 'check',
          assisted: 0,
          href: `/evolving/${caseStory.id}`,
        })
        expect(result.responses?.map((r) => r.itemId)).toEqual(
          path.items.map((i) => i.id)
        )
        expect(attemptRecordSchema.safeParse(result).success).toBe(true)
        expect(isLearningHref(result.href)).toBe(true)
      }
    for (const href of [
      '//example.com',
      'https://example.com',
      '/evolving/not-a-case',
      '/settings',
      '/evolving/sepsis-reassessment/extra',
    ])
      expect(isLearningHref(href)).toBe(false)
    expect(() =>
      clinicalCaseAttempt(story, newClinicalCaseSession(), completedAt)
    ).toThrow()
  })
  it('deduplicates a completed attempt on reload and keeps results and sessions separate between signed-in learners', () => {
    const state = completed()
    const result = clinicalCaseAttempt(story, state, completedAt)
    setLearnerScope('tester-alice')
    expect(recordAttempt(result)).toBe(true)
    expect(
      recordAttempt({ ...result, completedAt: '2026-12-06T19:00:00.000Z' })
    ).toBe(true)
    learningStorage.setItem(storageKey(), envelope(state))
    expect(readAttempts(learningStorage.getItem(historyKey))).toHaveLength(1)
    expect(
      readAttempts(learningStorage.getItem(historyKey))[0]!.completedAt
    ).toBe(completedAt)
    setLearnerScope('tester-bob')
    expect(readAttempts(learningStorage.getItem(historyKey))).toEqual([])
    expect(learningStorage.getItem(storageKey())).toBeNull()
    setLearnerScope(null)
    expect(learningStorage.getItem(historyKey)).toBeNull()
    expect(learnerStorage('tester-alice').getItem(storageKey())).toBe(
      envelope(state)
    )
  })
  it('shows partial-credit case points separately from fully correct decisions in Progress', () => {
    const state = completed()
    const first = variant.items[0]!
    const matrix = variant.items[1]!
    if (first.format !== 'select-n' || matrix.format !== 'matrix')
      throw new Error('Unexpected fixtures')
    state.answers[0] = [
      first.correct[0]!,
      first.options.find((o) => !first.correct.includes(o.id))!.id,
    ]
    state.answers[1]![0] = `${matrix.rows[0]!.id}:${matrix.columns.find((c) => c.id !== matrix.rows[0]!.correct)!.id}`
    expect(recordAttempt(clinicalCaseAttempt(story, state, completedAt))).toBe(
      true
    )
    const view = render(createElement(ProgressExperience, { view: 'history' }))
    const card = screen
      .getByRole('link', { name: story.title })
      .closest('article')!
    expect(within(card).getByText('83%', { exact: true })).toBeInTheDocument()
    fireEvent.click(within(card).getByText('Result details'))
    expect(
      within(card).getByText(
        /Case points: 10 of 12\. 4 of 6 decisions earned full credit\./
      )
    ).toBeInTheDocument()
    expect(
      within(card).getByRole('link', { name: 'Open activity →' })
    ).toHaveAttribute('href', '/evolving/sepsis-reassessment')
    view.unmount()
  })
})

describe('case resume and result recovery in Progress', () => {
  it('lists a started case with its selected version, current decision, original timestamp, and correct activity URL', () => {
    const path = story.variants[1]!
    const state: ClinicalCaseSession = {
      ...newClinicalCaseSession('v02'),
      started: true,
      mode: 'guided',
      index: 1,
      answers: [perfect(path.items[0]!)],
      selected: [perfect(path.items[1]!)[0]!],
      updatedAt: completedAt,
    }
    learningStorage.setItem(storageKey(), envelope(state))
    const progress = readProgress()
    expect(progress.storageUnavailable).toBe(false)
    expect(progress.attempts).toEqual([])
    expect(
      progress.unfinished.find((activity) => activity.id === state.attemptId)
    ).toEqual({
      id: state.attemptId,
      title: story.title,
      href: '/evolving/sepsis-reassessment',
      kind: 'evolving-case',
      detail: 'Explain each answer · Decision 2 of 6',
      updatedAt: completedAt,
    })
    expect(
      readSession(
        learningStorage.getItem(storageKey()),
        story.revision,
        clinicalCaseSessionSchema(story)
      )
    ).toEqual(state)
  })
  it('excludes a case that was configured but never started', () => {
    const state = {
      ...newClinicalCaseSession('v02'),
      mode: 'guided' as const,
      updatedAt: completedAt,
    }
    learningStorage.setItem(storageKey(), envelope(state))
    const progress = readProgress()
    expect(
      progress.unfinished.some((activity) => activity.id === state.attemptId)
    ).toBe(false)
    expect(
      progress.attempts.some((attempt) => attempt.id === state.attemptId)
    ).toBe(false)
    expect(progress.storageUnavailable).toBe(false)
  })
  it('recovers a completed result without history using the saved completion time, then avoids duplicate history results', () => {
    const state = { ...completed(story, 'v02'), updatedAt: completedAt }
    learningStorage.setItem(storageKey(), envelope(state))
    expect(learningStorage.getItem(historyKey)).toBeNull()
    const progress = readProgress()
    expect(
      progress.unfinished.some((activity) => activity.id === state.attemptId)
    ).toBe(false)
    expect(progress.attempts).toHaveLength(1)
    expect(progress.attempts[0]).toMatchObject({
      id: state.attemptId,
      contentId: story.id,
      variantId: 'v02',
      completedAt,
      source: 'tracked',
      href: '/evolving/sepsis-reassessment',
      credit: { earned: 12, possible: 12 },
    })
    expect(attemptRecordSchema.safeParse(progress.attempts[0]).success).toBe(
      true
    )
    expect(readProgress().attempts[0]!.completedAt).toBe(completedAt)
    expect(recordAttempt(progress.attempts[0]!)).toBe(true)
    expect(
      readProgress().attempts.filter(
        (attempt) => attempt.id === state.attemptId
      )
    ).toHaveLength(1)
  })
  it.each(['invalid-json', 'stale-revision', 'bad-index', 'bad-timestamp'])(
    'ignores a %s case record while retaining another valid paused case and its earlier result',
    (kind) => {
      const other = clinicalCases.find(
        (caseStory) => caseStory.id !== story.id
      )!
      const otherState = {
        ...newClinicalCaseSession(),
        started: true,
        updatedAt: completedAt,
      }
      const raw =
        kind === 'invalid-json'
          ? 'not-json'
          : kind === 'stale-revision'
            ? envelope(otherState, 'older-revision')
            : envelope(
                {
                  ...otherState,
                  ...(kind === 'bad-index'
                    ? { index: 6 }
                    : { updatedAt: 'yesterday' }),
                },
                other.revision
              )
      learningStorage.setItem(storageKey(other), raw)
      const paused = {
        ...newClinicalCaseSession(),
        started: true,
        selected: [perfect(variant.items[0]!)[0]!],
        updatedAt: completedAt,
      }
      learningStorage.setItem(storageKey(), envelope(paused))
      const earlier = clinicalCaseAttempt(story, completed(), completedAt)
      expect(recordAttempt(earlier)).toBe(true)
      const progress = readProgress()
      expect(progress.storageUnavailable).toBe(false)
      expect(progress.unfinished.map((activity) => activity.id)).toEqual([
        paused.attemptId,
      ])
      expect(progress.attempts.map((attempt) => attempt.id)).toEqual([
        earlier.id,
      ])
    }
  )
})

describe('case-player feedback and accessible controls', () => {
  it('saves an incomplete selection and resumes it with no answer explanation in independent mode', () => {
    let view = render(createElement(ClinicalCaseExperience, { story }))
    fireEvent.click(screen.getByRole('button', { name: 'Start case' }))
    const first = variant.items[0]!
    if (first.format !== 'select-n') throw new Error('Expected fixture')
    fireEvent.click(
      screen.getByRole('checkbox', { name: first.options[0]!.text })
    )
    expect(
      screen.getByRole('button', { name: 'Confirm decision' })
    ).toBeDisabled()
    expect(document.activeElement).toBe(
      screen.getByRole('heading', { name: story.title })
    )
    view.unmount()
    view = render(createElement(ClinicalCaseExperience, { story }))
    expect(
      screen.getByRole('checkbox', { name: first.options[0]!.text })
    ).toBeChecked()
    expect(
      screen.queryByRole('heading', { name: 'Why it matters' })
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    view.unmount()
  })
  it('locks a guided response, displays its explanation, and restores that checkpoint after reload', () => {
    let view = render(createElement(ClinicalCaseExperience, { story }))
    fireEvent.click(
      screen.getByRole('radio', {
        name: 'Explain each answer · Feedback after each decision',
      })
    )
    fireEvent.click(screen.getByRole('button', { name: 'Start case' }))
    choose(variant.items[0]!)
    const confirm = screen.getByRole('button', { name: 'Confirm decision' })
    confirm.focus()
    fireEvent.click(confirm)
    expect(
      screen.getByRole('heading', { name: 'Why it matters' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Decision feedback' })
    ).toHaveFocus()
    for (const input of screen.getAllByRole('checkbox'))
      expect(input).toBeDisabled()
    view.unmount()
    view = render(createElement(ClinicalCaseExperience, { story }))
    expect(
      screen.getByRole('heading', { name: 'Why it matters' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Decision feedback' })
    ).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Continue case' }))
    for (const row of variant.items[1]!.format === 'matrix'
      ? variant.items[1]!.rows
      : []) {
      expect(
        within(screen.getByRole('group', { name: row.text })).getAllByRole(
          'radio'
        )
      ).toHaveLength(2)
    }
    expect(
      screen.queryByRole('heading', { name: 'Why it matters' })
    ).not.toBeInTheDocument()
    view.unmount()
  })
  it('keeps independent explanations hidden until completion, reports points, records once, and starts a new attempt for the other version', () => {
    const view = render(createElement(ClinicalCaseExperience, { story }))
    fireEvent.click(screen.getByRole('button', { name: 'Start case' }))
    for (const [index, item] of variant.items.entries()) {
      expect(
        screen.queryByRole('heading', { name: 'Why it matters' })
      ).not.toBeInTheDocument()
      choose(item)
      fireEvent.click(
        screen.getByRole('button', {
          name: index === 5 ? 'Finish case' : 'Confirm decision',
        })
      )
    }
    expect(
      screen.getByRole('heading', { name: '100% · Case score' })
    ).toBeInTheDocument()
    expect(screen.getByText('12 of 12 points')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Practice this topic →' })
    ).toHaveAttribute(
      'href',
      '/practice?collection=sepsis_septic_shock&level=challenge'
    )
    expect(
      screen.getByText('Review at the end', { exact: true })
    ).toBeInTheDocument()
    fireEvent.click(screen.getByText('More learning options', { exact: true }))
    expect(
      screen.getByRole('link', { name: 'Study the reasoning' })
    ).toHaveAttribute('href', '/study/topics/sepsis-reassessment')
    const original = readAttempts(learningStorage.getItem(historyKey))[0]!
    expect(original.credit).toEqual({ earned: 12, possible: 12 })
    fireEvent.click(
      screen.getByRole('button', { name: 'Try the other case version' })
    )
    expect(
      screen.getByRole('radio', { name: story.variants[1]!.label })
    ).toBeChecked()
    expect(readAttempts(learningStorage.getItem(historyKey))).toHaveLength(1)
    expect(
      JSON.parse(learningStorage.getItem(storageKey())!).state.attemptId
    ).not.toBe(original.id)
    view.unmount()
  })
})
