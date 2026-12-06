import { z } from 'zod'
import { newAttemptId, type AttemptRecord } from './attempt-history'
import {
  availablePoints,
  completeCaseAnswer,
  scoreCaseItem,
  type ClinicalCase,
} from './clinical-case-types'
import { contentRevision } from './sessions'

export const clinicalCaseSessionId = (story: ClinicalCase) =>
  `ncjmm:${story.id}:${contentRevision([story.revision, story.variants])}`

const base = z.object({
  attemptId: z.string().min(1).max(240),
  variantId: z.enum(['v01', 'v02']),
  mode: z.enum(['guided', 'check']),
  started: z.boolean(),
  index: z.number().int().min(0).max(5),
  answers: z.array(z.array(z.string().max(180)).max(8)).max(6),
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
    if (!variant || variant.items.length !== 6) {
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
      (session.index !== 5 || session.answers.length !== 6)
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
    const selectionValid =
      new Set(session.selected).size === session.selected.length &&
      (current.format === 'matrix'
        ? session.selected.every((id) =>
            current.rows.some((r) =>
              current.columns.some((c) => id === `${r.id}:${c.id}`)
            )
          ) &&
          current.rows.every(
            (r) =>
              session.selected.filter((id) => id.startsWith(`${r.id}:`))
                .length <= 1
          )
        : session.selected.length <=
            (current.format === 'select-n' ? current.select : 1) &&
          session.selected.every((id) =>
            current.options.some((o) => o.id === id)
          ))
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
  const earned = scores.reduce((a, b) => a + b, 0)
  const possible = variant.items.reduce(
    (sum, item) => sum + availablePoints(item),
    0
  )
  return {
    id: valid.attemptId,
    kind: 'evolving-case',
    contentId: story.id,
    revision: story.revision,
    title: story.title,
    level: 'challenge',
    mode: valid.mode,
    variant: variant.label,
    variantId: variant.id,
    correct: variant.items.filter(
      (item, i) => scores[i] === availablePoints(item)
    ).length,
    answered: 6,
    skipped: 0,
    assisted: valid.mode === 'guided' ? 6 : 0,
    credit: { earned, possible },
    completedAt,
    source: 'tracked',
    href: `/evolving/${story.id}`,
    responses: variant.items.map((item, i) => ({
      itemId: item.id,
      selected: valid.answers[i]!,
      assisted: valid.mode === 'guided',
      skipped: false,
    })),
    skills: variant.items.map((item, i) => ({
      skill: item.skill,
      correct: Number(scores[i] === availablePoints(item)),
      answered: 1,
    })),
  }
}
