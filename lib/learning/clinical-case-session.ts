import { z } from 'zod'
import { newAttemptId, type AttemptRecord } from './attempt-history'
import {
  availablePoints,
  caseCredit,
  completeCaseAnswer,
  scoreCaseItem,
  validCaseSelection,
  type ClinicalCase,
} from './clinical-case-types'
import { contentRevision } from './sessions'
import { topicForCollection } from './learning-evidence'

export const clinicalCaseSessionId = (story: ClinicalCase) =>
  `ncjmm:${story.id}:${contentRevision([story.revision, story.variants])}`

const base = z.object({
  attemptId: z.string().min(1).max(240),
  variantId: z.enum(['v01', 'v02']),
  mode: z.enum(['guided', 'check']),
  started: z.boolean(),
  index: z.number().int().min(0).max(23),
  answers: z.array(z.array(z.string().max(180)).max(8)).max(24),
  selected: z.array(z.string().max(180)).max(8),
  complete: z.boolean(),
  updatedAt: z.string().datetime(),
})
export type ClinicalCaseSession = z.infer<typeof base>
export function newClinicalCaseSession(
  variantId: 'v01' | 'v02' = 'v01'
): ClinicalCaseSession {
  return {
    attemptId: newAttemptId('clinical-case'),
    variantId,
    mode: 'check',
    started: false,
    index: 0,
    answers: [],
    selected: [],
    complete: false,
    updatedAt: new Date().toISOString(),
  }
}
export function clinicalCaseSessionSchema(story: ClinicalCase) {
  return base.superRefine((session, ctx) => {
    const variant = story.variants.find((v) => v.id === session.variantId)
    const fail = () =>
      ctx.addIssue({
        code: 'custom',
        message: 'Case responses do not match this version.',
      })
    if (!variant || variant.items.length < 1 || variant.items.length > 24) {
      fail()
      return
    }
    if (
      !Number.isInteger(session.index) ||
      session.index < 0 ||
      session.index >= variant.items.length ||
      session.answers.length > variant.items.length
    ) {
      fail()
      return
    }
    if (
      !session.started &&
      (session.index ||
        session.answers.length ||
        session.selected.length ||
        session.complete)
    )
      fail()
    if (
      session.complete &&
      (session.index !== variant.items.length - 1 ||
        session.answers.length !== variant.items.length)
    )
      fail()
    if (
      !session.complete &&
      session.answers.length !== session.index &&
      !(
        session.mode === 'guided' &&
        session.answers.length === session.index + 1
      )
    )
      fail()
    if (
      !session.answers.every((a, i) => completeCaseAnswer(variant.items[i]!, a))
    )
      fail()
    const current = variant.items[session.index]!
    const selectionValid = validCaseSelection(current, session.selected)
    if (!selectionValid) fail()
    const committed = session.answers[session.index]
    if (
      committed &&
      JSON.stringify(committed) !== JSON.stringify(session.selected)
    )
      fail()
  })
}
export function clinicalCaseAttempt(
  story: ClinicalCase,
  session: ClinicalCaseSession,
  completedAt: string
): AttemptRecord {
  const valid = clinicalCaseSessionSchema(story).parse(session)
  if (!valid.complete)
    throw new Error('Finish the case before recording a result.')
  const variant = story.variants.find((v) => v.id === valid.variantId)!
  const scores = variant.items.map((item, i) =>
    scoreCaseItem(item, valid.answers[i]!)
  )
  const credit = caseCredit(story, variant.items, valid.answers)
  return {
    id: valid.attemptId,
    kind: 'evolving-case',
    contentId: story.id,
    revision: story.revision,
    title: story.title,
    level: story.progression === 'blooms' ? 'mixed' : 'challenge',
    mode: valid.mode,
    variant: variant.label,
    variantId: variant.id,
    correct: variant.items.filter(
      (item, i) => scores[i] === availablePoints(item)
    ).length,
    answered: variant.items.length,
    skipped: 0,
    assisted: valid.mode === 'guided' ? variant.items.length : 0,
    credit,
    ...(story.scoringModel ? { scoringModel: story.scoringModel } : {}),
    completedAt,
    source: 'tracked',
    href:
      story.progression === 'blooms'
        ? `/evolving/${story.id}?revision=${encodeURIComponent(story.revision)}`
        : `/evolving/${story.id}`,
    responses: variant.items.map((item, i) => ({
      itemId: item.id,
      selected: valid.answers[i]!,
      assisted: valid.mode === 'guided',
      skipped: false,
    })),
    itemOutcomes: variant.items.map((item, i) => ({
      itemId: item.id,
      revision: story.revision,
      ...topicForCollection(
        variant.practiceCollectionId ?? story.practiceCollectionId,
        variant.topic ?? story.topic
      ),
      skill: item.skill,
      // Bloom's cognitive process is recorded separately. It is not an
      // empirical difficulty calibration and must not create a false trend.
      level: 'unclassified',
      ...(item.bloomLevel ? { bloomLevel: item.bloomLevel } : {}),
      earned:
        story.scoringModel === 'equal-decisions-v1'
          ? scores[i]! / availablePoints(item)
          : scores[i]!,
      possible:
        story.scoringModel === 'equal-decisions-v1' ? 1 : availablePoints(item),
      assisted: valid.mode === 'guided',
      skipped: false,
    })),
    skills: [...new Set(variant.items.map((item) => item.skill))].map(
      (skill) => ({
        skill,
        correct: variant.items.filter(
          (item, i) =>
            item.skill === skill && scores[i] === availablePoints(item)
        ).length,
        answered: variant.items.filter((item) => item.skill === skill).length,
      })
    ),
  }
}
