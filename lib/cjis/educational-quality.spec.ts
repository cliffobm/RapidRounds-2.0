import { describe, expect, it } from 'vitest'
import {
  educationalItemRevision,
  scanEducationalItem,
  type EducationalItem,
} from './educational-quality'
import { educationalQualityInventory } from '../../scripts/educational-quality-inventory'
import {
  getPracticeQuestion,
  NOVEMBER_PRACTICE_LIBRARY_REVISION,
  PRACTICE_LIBRARY_REVISION,
  practiceLibrary,
} from '../learning/practice-library'
import { contentRevision } from '../learning/sessions'
import archived from '../learning/archives/practice-2026-11-02.json'
import {
  createPracticeSession,
  readPracticeSessions,
  practiceAttemptRecord,
} from '../learning/practice-session'
import { mixedPracticeData } from '../learning/mixed-practice'
import { sampleScenarios } from '../../data/sampleData'

const marley = () =>
  practiceLibrary.find((q) =>
    q.context.startsWith('Marley reports two episodes of near-syncope')
  )!

describe('educational clarity review and attempt preservation', () => {
  it('accepts independent clinical parts without duplicate relationship points, while rejecting incomplete examples', () => {
    const item = educationalQualityInventory().find(
      (entry) => entry.format === 'plan' && entry.planRubric?.links.length === 0
    )!
    expect(item).toBeDefined()
    expect(scanEducationalItem(item).map((flag) => flag.code)).not.toContain(
      'invalid-plan-rubric'
    )
    const rubric = item.planRubric!
    const incomplete = {
      ...item,
      planRubric: {
        ...rubric,
        examples: rubric.examples.map((example) => example.slice(1)),
      },
    }
    expect(scanEducationalItem(incomplete).map((flag) => flag.code)).toContain(
      'invalid-plan-rubric'
    )
    const invalidSlot = {
      ...item,
      planRubric: {
        ...rubric,
        slots: rubric.slots.map((slot, i) =>
          i === 0 ? { ...slot, accepted: ['unknown-choice'] } : slot
        ),
      },
    }
    expect(scanEducationalItem(invalidSlot).map((flag) => flag.code)).toContain(
      'invalid-plan-rubric'
    )
  })
  it('audits plan criteria and compatibility examples without treating them as a single best-answer key', () => {
    const item = educationalQualityInventory().find(
      (entry) =>
        entry.format === 'plan' && (entry.planRubric?.links.length ?? 0) > 0
    )!
    expect(item).toBeDefined()
    expect(item.planRubric!.links.length).toBeGreaterThan(0)
    expect(scanEducationalItem(item).map((flag) => flag.code)).not.toContain(
      'invalid-plan-rubric'
    )
    const { planRubric, ...withoutRubric } = item
    expect(
      scanEducationalItem(withoutRubric).map((flag) => flag.code)
    ).toContain('invalid-plan-rubric')
    const changed = {
      ...item,
      planRubric: {
        ...planRubric!,
        links: planRubric!.links.map((link, i) =>
          i === 0
            ? { ...link, pairs: [['forged', 'forged']] as [string, string][] }
            : link
        ),
      },
    }
    expect(scanEducationalItem(changed).map((flag) => flag.code)).toContain(
      'invalid-plan-rubric'
    )
    expect(educationalItemRevision(changed)).not.toBe(
      educationalItemRevision(item)
    )
  })
  it('uses the requested action question, choices and rationale for Marley', () => {
    const q = marley()
    expect(q).toBeDefined()
    expect(q.context).toBe(
      'Marley reports two episodes of near-syncope while climbing stairs this week. The nurse hears an ejection systolic murmur radiating to the neck. Exercise tolerance has declined over the past month. Resting observations are currently stable.'
    )
    expect(q.prompt).toBe('Which action is most appropriate?')
    expect(q.options.map((o) => o.text)).toEqual([
      'Schedule routine annual follow-up because resting vital signs are stable.',
      'Recommend an unsupervised exercise session to reproduce the symptoms.',
      'Arrange prompt specialist valve assessment with echocardiography.',
      'Complete orthostatic testing first and defer referral unless symptoms persist.',
    ])
    const correct = q.options.find((o) => q.correct.includes(o.id))!
    expect(correct.text).toBe(
      'Arrange prompt specialist valve assessment with echocardiography.'
    )
    expect(correct.explanation).toBe(
      'Exertional presyncope/syncope accompanied by an ejection systolic murmur radiating to the carotids suggests possible severe aortic stenosis and warrants timely echocardiographic evaluation despite normal resting vital signs.'
    )
  })

  it('keeps every original November definition and a completed saved attempt reviewable', () => {
    expect(`practice-1:${contentRevision(archived)}`).toBe(
      NOVEMBER_PRACTICE_LIBRARY_REVISION
    )
    expect(PRACTICE_LIBRARY_REVISION).not.toBe(
      NOVEMBER_PRACTICE_LIBRARY_REVISION
    )
    for (const q of archived) {
      expect(
        getPracticeQuestion(q.id, NOVEMBER_PRACTICE_LIBRARY_REVISION)
      ).toEqual(q)
      expect(getPracticeQuestion(q.id)!.correct).toEqual(q.correct)
    }
    const oldMarley = getPracticeQuestion(
      marley().id,
      NOVEMBER_PRACTICE_LIBRARY_REVISION
    )!
    expect(oldMarley.prompt).toMatch(
      /Which concern should determine the urgency/
    )
    const session = createPracticeSession({
      id: 'november-preserved-attempt',
      collectionId: oldMarley.collectionId,
      level: 'challenge',
      count: 5,
      mode: 'check',
      now: '2026-11-04T12:00:00.000Z',
    })!
    const originalQuestions = archived
      .filter(
        (q) =>
          q.collectionId === oldMarley.collectionId && q.level === 'challenge'
      )
      .slice(0, 5)
    expect(originalQuestions).toHaveLength(5)
    session.ids = originalQuestions.map((q) => q.id)
    session.selected = originalQuestions[4]!.correct[0]!
    session.revision = NOVEMBER_PRACTICE_LIBRARY_REVISION
    session.complete = true
    session.index = 4
    session.updatedAt = '2026-11-04T12:06:00.000Z'
    session.answers = session.ids.map((id) => ({
      selected: getPracticeQuestion(id, session.revision)!.correct[0]!,
      assisted: false,
    }))
    const restored = readPracticeSessions(JSON.stringify([session]))[0]!
    expect(restored).toEqual(session)
    expect(practiceAttemptRecord(restored)).toMatchObject({
      correct: 5,
      answered: 5,
    })
  })

  it('flags the original mismatch while retaining honest flags for the requested new distractors', () => {
    const q = marley()
    const item: EducationalItem = {
      id: q.id,
      surface: 'practice',
      source: 'test',
      format: 'choice',
      context: q.context,
      prompt:
        'Which concern should determine the urgency of exertional syncope with the ejection murmur?',
      options: q.options,
      correct: q.correct,
      rationale: q.options.map((o) => o.explanation).join('\n'),
    }
    expect(scanEducationalItem(item).map((f) => f.code)).toContain(
      'finding-lead-action-options'
    )
    const updated = scanEducationalItem({ ...item, prompt: q.prompt })
    expect(educationalItemRevision(item)).not.toBe(
      educationalItemRevision({ ...item, prompt: q.prompt })
    )
    expect(updated.map((f) => f.code)).not.toContain(
      'finding-lead-action-options'
    )
    expect(updated.map((f) => f.code)).toContain('obvious-distractor-shortcut')
    expect(
      updated.every((f) => !('score' in f) && !('clinicalAccuracy' in f))
    ).toBe(true)
  })

  it('includes every current case level, legacy route and study format without treating a clean scan as clinical approval', () => {
    const items = educationalQualityInventory()
    expect(items.filter((q) => q.surface === 'practice')).toHaveLength(350)
    expect(new Set(items.map((q) => `${q.surface}:${q.id}`)).size).toBe(
      items.length
    )
    expect(new Set(items.map((q) => q.surface))).toEqual(
      new Set([
        'practice',
        'legacy-quiz',
        'guided-case',
        'evolving-case',
        'rapid-response',
        'blueprint-round',
        'blueprint-workshop',
        'round-challenge',
        'study-check',
        'clinical-study-check',
        'study-transfer',
        'sample-scenario-fallback',
        'prototype-mixed-practice',
        'prototype-adaptive',
        'prototype-topic-test',
        'prototype-flipped-check',
      ])
    )
    expect(
      items.filter(
        (q) => q.surface === 'evolving-case' && q.id.endsWith('/advanced')
      ).length
    ).toBeGreaterThan(0)
  })

  it('accepts an all-monitor matrix while rejecting unknown matrix row keys and an empty single-choice key', () => {
    const allMonitor = educationalQualityInventory().find(
      (item) => item.format === 'matrix' && item.correct.length === 0
    )!
    expect(allMonitor).toBeDefined()
    expect(
      scanEducationalItem(allMonitor).map((flag) => flag.code)
    ).not.toContain('invalid-answer-key')
    expect(
      scanEducationalItem({ ...allMonitor, correct: ['unknown-row'] }).map(
        (flag) => flag.code
      )
    ).toContain('invalid-answer-key')
    expect(
      scanEducationalItem({ ...allMonitor, format: 'choice' }).map(
        (flag) => flag.code
      )
    ).toContain('invalid-answer-key')
  })

  it('removes unsupported dose inference and supplies the context needed by prototype management decisions', () => {
    const insulin = sampleScenarios
      .flatMap((s) => s.content.questions)
      .find((q) => q.id === 'insulin-order-review-2026-12')!
    expect(insulin.question).toContain(
      'no authorized insulin product, dose or correction scale'
    )
    expect(insulin.correct_answer).toContain('Clarify and verify')
    expect(insulin.explanation).not.toContain('(180-150)/10')
    expect(mixedPracticeData.questions[0]!.question).toContain(
      'initial airway, breathing and circulation assessment has been completed'
    )
    expect(mixedPracticeData.questions[2]!.question).toContain(
      'able to swallow safely'
    )
    expect(
      mixedPracticeData.questions[1]!.options.some(
        (o) => o.text === 'Bradycardia'
      )
    ).toBe(false)
  })
})
