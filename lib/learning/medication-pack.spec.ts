import { beforeEach, describe, expect, it } from 'vitest'
import { educationalQualityInventory } from '../../scripts/educational-quality-inventory'
import { scanEducationalItem } from '@/lib/cjis/educational-quality'
import {
  auditQuestionV2,
  compileQuestionV2,
  questionV2Schema,
} from '@/lib/cjis/question-v2'
import { validateQuestionV2Json } from '@/lib/cjis/question-v2-json'
import { questionV2ToPractice } from '@/lib/cjis/question-v2-runtime'
import { medicationToxicityQuestions } from './quality-banks/medication-toxicity'
import { qualityDrafts } from './quality-bank-authoring'
import { december28ClinicalQuestionIds } from './quality-banks/independent-review-dec28'
import {
  december30BankTerminologyIds,
  DECEMBER_30_BANK_TERMINOLOGY_REVISION,
} from './quality-banks/terminology-bank-dec30'
import { contentSources } from './sources'
import { contentRevision } from './sessions'
import publishedPractice from './archives/practice-2026-12-21.json'
import {
  getPracticeQuestion,
  DECEMBER_26_PRACTICE_LIBRARY_REVISION,
  NCJMM_PRACTICE_LIBRARY_REVISION,
  PRACTICE_LIBRARY_REVISION,
  practiceCollections,
  practiceLibrary,
  practicePool,
} from './practice-library'
import {
  createPracticeSession,
  practiceAttemptRecord,
  readPracticeSessions,
  type UnifiedPracticeSession,
} from './practice-session'
import { clinicalCases } from './clinical-cases'
import { availablePoints, type CaseItem } from './clinical-case-types'
import {
  clinicalCaseAttempt,
  newClinicalCaseSession,
} from './clinical-case-session'
import {
  attemptRecordSchema,
  historyKey,
  isLearningHref,
  readAttempts,
  recordAttempt,
} from './attempt-history'
import { materialStudyTopics } from './material-study'
import {
  clinicalStudyAttempt,
  newClinicalStudySession,
  readClinicalStudySession,
} from './clinical-study-session'
import { learningStorage, setLearnerScope } from './storage'
import { pillars } from './pillars'

const packIds = new Set(medicationToxicityQuestions.map((q) => q.id))
it('keeps all 48 new medication instances free of the app-wide clarity, alignment and obvious-choice flags', () => {
  const items = educationalQualityInventory().filter(
    (q) =>
      q.id.startsWith('v2-medtox-') ||
      ['lithium-toxicity/', 'insulin-safety/', 'medication-toxicity/'].some(
        (prefix) => q.id.startsWith(prefix)
      )
  )
  expect(items).toHaveLength(48)
  for (const item of items)
    expect(scanEducationalItem(item), `${item.surface}:${item.id}`).toEqual([])
})
const medicationCaseIds = ['lithium-toxicity', 'insulin-safety']
const now = '2026-12-06T18:00:00.000Z'
const normalized = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

function answersFor(item: CaseItem): string[] {
  if (item.format === 'plan') return [...item.examples[0]!]
  return item.format === 'matrix'
    ? item.rows.map((row) => `${row.id}:${row.correct}`)
    : item.format === 'single'
      ? [item.correct]
      : [...item.correct]
}

function oldMedicationSession(complete: boolean): UnifiedPracticeSession {
  const old = practiceLibrary
    .slice(0, 320)
    .filter(
      (q) => q.collectionId === 'medications-safety' && q.level === 'advanced'
    )
  const session = createPracticeSession({
    collectionId: 'medications-safety',
    level: 'advanced',
    mode: 'check',
    count: 5,
    now,
  })!
  return {
    ...session,
    id: complete ? 'med-old-complete' : 'med-old-paused',
    revision: NCJMM_PRACTICE_LIBRARY_REVISION,
    ids: old.map((q) => q.id),
    index: complete ? 4 : 2,
    complete,
    answers: old
      .slice(0, complete ? 5 : 2)
      .map((q) => ({ selected: q.correct[0]!, assisted: false })),
    selected: old[complete ? 4 : 2]!.options[1]!.id,
    updatedAt: '2026-12-06T18:10:00.000Z',
  }
}

beforeEach(() => {
  window.localStorage.clear()
  setLearnerScope(null)
})

describe('medication-toxicity authored practice pack', () => {
  it('adds twenty distinct questions with explicit reasoning, plausible-error evidence, and valid current-reference structure', () => {
    expect(medicationToxicityQuestions).toHaveLength(20)
    expect(packIds.size).toBe(20)
    expect(
      medicationToxicityQuestions.filter((q) => q.level === 'challenge')
    ).toHaveLength(10)
    expect(
      medicationToxicityQuestions.filter((q) => q.level === 'advanced')
    ).toHaveLength(10)
    const stems = new Set<string>()
    const optionSets = new Set<string>()
    const correctPositions = [0, 0, 0, 0]
    for (const draft of medicationToxicityQuestions) {
      const canonical = compileQuestionV2(draft)
      expect(questionV2Schema.safeParse(canonical).success, draft.id).toBe(true)
      expect(validateQuestionV2Json(canonical), draft.id).toBe(true)
      expect(auditQuestionV2(canonical)).toMatchObject({
        errors: [],
        flags: [],
        requiresClinicalReview: true,
      })
      expect(canonical).toMatchObject({
        collection_id: 'medications-safety',
        review_status: 'draft',
        clinical_review: null,
        calibration_status: 'uncalibrated',
      })
      expect(canonical.primary_competency).toBeDefined()
      expect(
        canonical.distractor_evidence.map((e) => e.option_id).sort()
      ).toEqual(
        ['A', 'B', 'C', 'D'].filter((id) => id !== canonical.correct_answer)
      )
      for (const error of canonical.distractor_evidence) {
        expect(error.why_plausible.length).toBeGreaterThan(20)
        expect(error.why_not_best.length).toBeGreaterThan(50)
        expect(error.cue_ids.length).toBeGreaterThan(0)
        expect(
          error.cue_ids.every(
            (id) => Number(id.slice(1)) <= canonical.key_cues.length
          )
        ).toBe(true)
      }
      if (draft.level === 'advanced') {
        expect(
          canonical.reasoning_evidence.operations.length
        ).toBeGreaterThanOrEqual(2)
        expect(
          canonical.reasoning_evidence.conflicting_evidence?.length
        ).toBeGreaterThan(30)
        expect(
          canonical.reasoning_evidence.anticipation?.length
        ).toBeGreaterThan(30)
        expect(
          canonical.reasoning_evidence.uncertainty?.length
        ).toBeGreaterThan(30)
      }
      for (const source of draft.sources)
        expect(contentSources[source], `${draft.id}: ${source}`).toBeDefined()
      for (const url of canonical.references)
        expect(new URL(url).protocol).toBe('https:')
      expect(new Set(draft.options.map((o) => normalized(o.text))).size).toBe(4)
      stems.add(normalized(`${draft.scenario} ${draft.question}`))
      optionSets.add(
        JSON.stringify(draft.options.map((o) => normalized(o.text)).sort())
      )
      correctPositions[draft.correct]! += 1
    }
    expect(stems.size).toBe(20)
    expect(optionSets.size).toBe(20)
    expect(correctPositions).toEqual([5, 5, 5, 5])
  })

  it('preserves the original medication pack and ships its explicitly revised current authoring records', () => {
    const collection = practiceCollections.find(
      (c) => c.id === 'medications-safety'
    )!
    const runtime = practiceLibrary.filter((q) => packIds.has(q.id))
    expect(runtime).toHaveLength(20)
    for (const draft of medicationToxicityQuestions) {
      const original = questionV2ToPractice(
        compileQuestionV2(draft),
        draft.sources,
        collection
      )
      expect(
        getPracticeQuestion(draft.id, DECEMBER_26_PRACTICE_LIBRARY_REVISION),
        draft.id
      ).toEqual(original)
      const currentDraft = qualityDrafts.find((q) => q.id === draft.id)!
      const expected = questionV2ToPractice(
        compileQuestionV2(currentDraft),
        currentDraft.sources,
        collection
      )
      expect(getPracticeQuestion(draft.id), draft.id).toEqual(expected)
      if (
        december28ClinicalQuestionIds.includes(draft.id) ||
        december30BankTerminologyIds.includes(draft.id)
      ) {
        expect(expected.revision).toBe(
          december30BankTerminologyIds.includes(draft.id)
            ? `2.0:${DECEMBER_30_BANK_TERMINOLOGY_REVISION}`
            : '2.0:2026-12-28.1'
        )
        expect(expected).not.toEqual(original)
        expect(expected.correct).toEqual(original.correct)
      } else expect(expected).toEqual(original)
      expect(expected.options.every((o) => o.explanation.length > 50)).toBe(
        true
      )
      expect(expected.review?.references.length).toBeGreaterThan(0)
    }
    const previous = practiceLibrary.filter((q) => !packIds.has(q.id))
    for (const question of runtime) {
      expect(
        previous.some(
          (q) =>
            normalized(`${q.context} ${q.prompt}`) ===
            normalized(`${question.context} ${question.prompt}`)
        )
      ).toBe(false)
      expect(
        previous.some(
          (q) =>
            JSON.stringify(q.options.map((o) => normalized(o.text)).sort()) ===
            JSON.stringify(
              question.options.map((o) => normalized(o.text)).sort()
            )
        )
      ).toBe(false)
    }
  })

  it('expands the existing medication collection to 5/35/35 and supports focused ten-question practice at both higher levels', () => {
    expect(practiceLibrary).toHaveLength(475)
    expect(
      practiceCollections.find((c) => c.id === 'medications-safety')?.count
    ).toBe(75)
    expect(
      ['foundation', 'challenge', 'advanced'].map(
        (level) =>
          practicePool('medications-safety').filter((q) => q.level === level)
            .length
      )
    ).toEqual([5, 35, 35])
    for (const level of ['challenge', 'advanced'] as const) {
      const fresh = createPracticeSession({
        collectionId: 'medications-safety',
        level,
        count: 10,
        mode: 'check',
        now,
      })!
      expect(fresh).not.toBeNull()
      expect(fresh.ids).toHaveLength(10)
      expect(
        fresh.ids.every(
          (id) =>
            getPracticeQuestion(id)?.collectionId === 'medications-safety' &&
            getPracticeQuestion(id)?.level === level
        )
      ).toBe(true)
      expect(
        practicePool('medications-safety', level).some((q) => packIds.has(q.id))
      ).toBe(true)
      expect(new Set(fresh.ids).size).toBe(10)
    }
  })
})

describe('published medication practice compatibility', () => {
  it('preserves the exact published 320-item prefix, definitions, keys, and old lookup boundary', () => {
    const published = publishedPractice.slice(0, 320)
    expect(`practice-1:${contentRevision(published)}`).toBe(
      'practice-1:73e13ea1'
    )
    expect(NCJMM_PRACTICE_LIBRARY_REVISION).toBe('practice-1:73e13ea1')
    expect(PRACTICE_LIBRARY_REVISION).not.toBe(NCJMM_PRACTICE_LIBRARY_REVISION)
    for (const original of published)
      expect(
        getPracticeQuestion(original.id, NCJMM_PRACTICE_LIBRARY_REVISION)
      ).toEqual(original)
    for (const id of packIds)
      expect(
        getPracticeQuestion(id, NCJMM_PRACTICE_LIBRARY_REVISION)
      ).toBeUndefined()
  })

  it('restores both paused and completed medication attempts against their original revision without inserting new questions', () => {
    const paused = oldMedicationSession(false)
    const complete = oldMedicationSession(true)
    const restored = readPracticeSessions(JSON.stringify([paused, complete]))
    expect(restored).toHaveLength(2)
    expect(restored.find((s) => s.id === paused.id)).toEqual(paused)
    expect(restored.find((s) => s.id === complete.id)).toEqual(complete)
    for (const session of restored) {
      expect(session.revision).toBe(NCJMM_PRACTICE_LIBRARY_REVISION)
      expect(session.ids.every((id) => !packIds.has(id))).toBe(true)
      expect(
        session.ids.every(
          (id) =>
            getPracticeQuestion(id, session.revision)?.level === 'advanced'
        )
      ).toBe(true)
    }
    const result = practiceAttemptRecord(restored.find((s) => s.complete)!)
    expect(result).toMatchObject({
      correct: 5,
      answered: 5,
      revision: NCJMM_PRACTICE_LIBRARY_REVISION,
    })
    expect(attemptRecordSchema.safeParse(result).success).toBe(true)
  })

  it('rejects a new medication item forged into a historical session while retaining a valid historical neighbor', () => {
    const paused = oldMedicationSession(false)
    const newId = medicationToxicityQuestions.find(
      (q) => q.level === 'advanced'
    )!.id
    const forged = {
      ...paused,
      id: 'forged-med-session',
      ids: [newId, ...paused.ids.slice(1)],
    }
    expect(readPracticeSessions(JSON.stringify([forged, paused]))).toEqual([
      paused,
    ])
  })
})

describe('medication cases and Study pathway', () => {
  it('provides distinct six-pillar case variants with valid decisions, rationales, and twelve response points each', () => {
    const stories = clinicalCases.filter((c) =>
      medicationCaseIds.includes(c.id)
    )
    expect(stories).toHaveLength(2)
    const ids = new Set<string>()
    for (const story of stories) {
      expect(story).toMatchObject({
        revision: '2026-12-06.1-medication',
        reviewStatus: 'draft',
        practiceCollectionId: 'medications-safety',
        studyTopicId: 'medication-toxicity',
      })
      expect(story.variants.map((v) => v.id)).toEqual(['v01', 'v02'])
      expect(story.variants[0]!.patient).not.toEqual(story.variants[1]!.patient)
      expect(story.variants[0]!.handoff).not.toEqual(story.variants[1]!.handoff)
      expect(story.variants[0]!.items.map((i) => i.prompt)).not.toEqual(
        story.variants[1]!.items.map((i) => i.prompt)
      )
      for (const variant of story.variants) {
        expect(variant.items.map((i) => i.skill)).toEqual(
          pillars.map((p) => p.id)
        )
        expect(variant.items.map((i) => i.format)).toEqual([
          'select-n',
          'matrix',
          'single',
          'select-n',
          'single',
          'matrix',
        ])
        expect(variant.items.reduce((n, i) => n + availablePoints(i), 0)).toBe(
          12
        )
        for (const item of variant.items) {
          expect(ids.has(item.id), item.id).toBe(false)
          ids.add(item.id)
          expect(item.keyCues.length).toBeGreaterThanOrEqual(2)
          expect(item.reasoning.length).toBeGreaterThan(60)
          expect(item.debrief.length).toBeGreaterThan(50)
          if (item.format === 'matrix') {
            expect(item.rows).toHaveLength(3)
            expect(
              item.rows.every(
                (row) =>
                  item.columns.some((c) => c.id === row.correct) &&
                  row.rationale.length > 50
              )
            ).toBe(true)
          } else {
            if (item.format === 'plan')
              throw new Error(
                'Published medication cases must retain their original formats'
              )
            expect(item.options).toHaveLength(item.format === 'single' ? 4 : 5)
            expect(
              item.options.every((option) => option.rationale.length > 50)
            ).toBe(true)
            expect(
              answersFor(item).every((id) =>
                item.options.some((o) => o.id === id)
              )
            ).toBe(true)
            if (item.format === 'select-n') expect(item.select).toBe(2)
          }
        }
      }
    }
    expect(ids.size).toBe(24)
  })

  it('records each actual case variant as a valid, separately identified history result with the right review URL', () => {
    for (const story of clinicalCases.filter((c) =>
      medicationCaseIds.includes(c.id)
    ))
      for (const variant of story.variants) {
        const answers = variant.items.map(answersFor)
        const session = {
          ...newClinicalCaseSession(variant.id),
          started: true,
          index: 5,
          answers,
          selected: answers[5]!,
          complete: true,
          updatedAt: now,
        }
        const result = clinicalCaseAttempt(story, session, now)
        expect(result).toMatchObject({
          contentId: story.id,
          variantId: variant.id,
          revision: story.revision,
          credit: { earned: 12, possible: 12 },
          correct: 6,
          href: `/evolving/${story.id}`,
        })
        expect(result.responses?.map((r) => r.itemId)).toEqual(
          variant.items.map((i) => i.id)
        )
        expect(attemptRecordSchema.safeParse(result).success).toBe(true)
        expect(isLearningHref(result.href)).toBe(true)
        expect(recordAttempt(result)).toBe(true)
      }
    const saved = readAttempts(learningStorage.getItem(historyKey))
    expect(saved).toHaveLength(4)
    expect(new Set(saved.map((a) => a.id)).size).toBe(4)
  })

  it('links both case families and focused practice through a complete, resumable medication Study topic', () => {
    const topic = materialStudyTopics.find(
      (t) => t.id === 'medication-toxicity'
    )!
    expect(topic).toBeDefined()
    expect(topic.practiceCollectionId).toBe('medications-safety')
    expect(topic.evolvingCaseIds).toEqual(
      expect.arrayContaining(medicationCaseIds)
    )
    expect(topic.sections.length).toBeGreaterThanOrEqual(4)
    expect(
      topic.sections.every(
        (section) =>
          section.body.length > 100 &&
          section.example.length > 50 &&
          section.check.options[section.check.correct] &&
          section.check.rationale.length > 50
      )
    ).toBe(true)
    expect(topic.sources.every((source) => contentSources[source])).toBe(true)
    const state = newClinicalStudySession(topic)
    state.answers = topic.sections.map((section) => section.check.correct)
    state.index = topic.sections.length - 1
    state.draft = state.answers[state.index]!
    state.complete = true
    state.updatedAt = state.startedAt
    const restored = readClinicalStudySession(JSON.stringify(state), topic)!
    expect(restored).toEqual(state)
    const result = clinicalStudyAttempt(topic, restored)
    expect(result.href).toBe('/study/topics/medication-toxicity')
    expect(isLearningHref(result.href)).toBe(true)
    expect(attemptRecordSchema.safeParse(result).success).toBe(true)
  })
})
