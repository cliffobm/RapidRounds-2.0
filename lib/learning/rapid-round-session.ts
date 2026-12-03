import { z } from 'zod'
import type { AttemptRecord } from './attempt-history'
import type { PillarId } from './pillars'
import {
  getRapidRound,
  gradeRoundPrompt,
  rapidRoundRevision,
  roundSelectionReady,
  type RoundPrompt,
  roundVariantIds,
  type RoundVariantId,
} from './rapid-rounds'
import { getRoundChallenge } from './round-challenges'
const answerSchema = z.object({
  selected: z.array(z.string()).max(4),
  assisted: z.boolean(),
  skipped: z.boolean(),
})
const sessionSchema = z.object({
  id: z.string().uuid(),
  roundId: z.string(),
  revision: z.string(),
  variantId: z.enum(roundVariantIds).default('v01'),
  mode: z.enum(['guided', 'independent']),
  index: z.number().int().min(0).max(3),
  selected: z.array(z.string()).max(4),
  assisted: z.boolean(),
  answers: z.array(answerSchema).max(4),
  complete: z.boolean(),
  completedAt: z.string().datetime().nullable().default(null),
  elapsedMs: z.number().int().min(0).max(86400000),
  budgetMs: z.number().int().min(60000).max(3600000).nullable(),
  exceeded: z.boolean(),
  paused: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  clueSelected: z.string().nullable(),
  clueFirst: z.string().nullable(),
  clueChecked: z.boolean(),
  workshopVariant: z.string().nullable().default(null),
  workshopEffect: z.enum(['supports', 'challenges']).nullable().default(null),
  workshopText: z.string().max(1200).default(''),
  workshopRevealed: z.boolean().default(false),
  challengeId: z.string().nullable().default(null),
  challengeSelected: z.string().nullable().default(null),
  challengeFirst: z.string().nullable().default(null),
  challengeChecked: z.boolean().default(false),
})
export type RapidRoundSession = z.infer<typeof sessionSchema>
export function createRoundSession(
  roundId: string,
  mode: RapidRoundSession['mode'] = 'guided',
  budgetMs: number | null = null,
  revision = rapidRoundRevision,
  variantId: RoundVariantId = 'v01'
): RapidRoundSession {
  if (!getRapidRound(roundId, revision, variantId))
    throw new Error('Unknown round')
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    roundId,
    revision,
    variantId,
    mode,
    index: 0,
    selected: [],
    assisted: false,
    answers: [],
    complete: false,
    completedAt: null,
    elapsedMs: 0,
    budgetMs,
    exceeded: false,
    paused: false,
    createdAt: now,
    updatedAt: now,
    clueSelected: null,
    clueFirst: null,
    clueChecked: false,
    workshopVariant: null,
    workshopEffect: null,
    workshopText: '',
    workshopRevealed: false,
    challengeId: null,
    challengeSelected: null,
    challengeFirst: null,
    challengeChecked: false,
  }
}
export function rapidRoundAttempt(s: RapidRoundSession): AttemptRecord {
  const round = getRapidRound(s.roundId, s.revision, s.variantId)!,
    results = summarizeRound(s),
    answered = results.filter((r) => r.credit !== null)
  const ids: Record<string, PillarId> = {
    recognize: 'recognize_cues',
    analyze: 'analyze_cues',
    prioritize: 'prioritize_hypotheses',
    generate: 'generate_solutions',
    act: 'take_action',
    evaluate: 'evaluate_outcomes',
  }
  const skills = new Map<PillarId, { correct: number; answered: number }>()
  for (const r of results) {
    if (!r.item.skill || r.credit === null) continue
    const key = ids[r.item.skill]!,
      value = skills.get(key) ?? { correct: 0, answered: 0 }
    value.answered++
    if (r.credit === 1) value.correct++
    skills.set(key, value)
  }
  return {
    id: `rapid-round:${s.id}`,
    kind: 'rapid-round',
    contentId: s.roundId,
    title: round.title,
    revision: s.revision,
    level: 'unclassified',
    mode: s.mode === 'guided' ? 'guided' : 'check',
    variant: [
      ...(s.revision === rapidRoundRevision
        ? [`Presentation ${s.variantId.slice(1)}`]
        : []),
      s.answers.some((a) => a.skipped) ? 'Warm-up skipped' : '',
      answered.some((r) => r.answer?.assisted) ? 'Thinking prompts used' : '',
    ]
      .filter(Boolean)
      .join(' · '),
    variantId: s.variantId,
    correct: answered.filter((r) => r.credit === 1).length,
    answered: answered.length,
    skipped: results.filter((r) => r.answer?.skipped).length,
    assisted: answered.filter((r) => r.answer?.assisted).length,
    completedAt: s.completedAt ?? s.updatedAt,
    source: 'tracked',
    href: `/rapid-rounds?resume=${s.id}`,
    skills: [...skills].map(([skill, value]) => ({ skill, ...value })),
    credit: {
      earned: answered.reduce((n, r) => n + (r.credit ?? 0), 0),
      possible: answered.length || 1,
    },
    concepts: results
      .filter((r) => r.item.skill && r.credit !== null && r.item.concept)
      .map((r) => ({ id: r.item.concept!, matched: r.credit === 1 })),
    responses: results.map((r) => ({
      itemId: r.item.id,
      selected: r.answer?.selected ?? [],
      assisted: r.answer?.assisted ?? false,
      skipped: r.answer?.skipped ?? false,
    })),
    timing: {
      activeMs: s.elapsedMs,
      budgetMs: s.budgetMs,
      mode: s.budgetMs === null ? 'untimed' : 'challenge',
      exceededBudget: s.exceeded,
    },
  }
}
export function restoreCompletedRoundAttempt(
  attempt: AttemptRecord
): RapidRoundSession | null {
  if (
    attempt.kind !== 'rapid-round' ||
    !attempt.responses ||
    !attempt.completedAt
  )
    return null
  const round = getRapidRound(
      attempt.contentId,
      attempt.revision,
      attempt.variantId ?? 'v01'
    ),
    id = attempt.id.replace(/^rapid-round:/, '')
  if (
    !round ||
    attempt.responses.length !== 4 ||
    attempt.responses.some((r, i) => r.itemId !== round.steps[i]!.id)
  )
    return null
  const session = {
    ...createRoundSession(
      round.id,
      attempt.mode === 'guided' ? 'guided' : 'independent',
      attempt.timing?.budgetMs ?? null,
      attempt.revision,
      attempt.variantId ?? 'v01'
    ),
    id,
    index: 3,
    selected: attempt.responses[3]!.selected,
    assisted: attempt.responses[3]!.assisted,
    answers: attempt.responses.map(({ selected, assisted, skipped }) => ({
      selected,
      assisted,
      skipped,
    })),
    complete: true,
    completedAt: attempt.completedAt,
    createdAt: attempt.completedAt,
    updatedAt: attempt.completedAt,
    elapsedMs: attempt.timing?.activeMs ?? 0,
    exceeded: attempt.timing?.exceededBudget ?? false,
    paused: true,
  }
  return readRoundSessions(JSON.stringify([session]))[0] ?? null
}
export function readRoundSessions(raw: string | null): RapidRoundSession[] {
  try {
    const records: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(records) || records.length > 100) return []
    const seen = new Set<string>()
    return records
      .flatMap((value) => {
        const parsed = sessionSchema.safeParse(value)
        if (!parsed.success) return []
        const s = parsed.data,
          round = getRapidRound(s.roundId, s.revision, s.variantId)
        if (
          !round ||
          seen.has(s.id) ||
          (s.complete && s.answers.length !== 4) ||
          s.answers.length < s.index ||
          s.answers.length > s.index + 1
        )
          return []
        if (
          s.answers.some((a, i) =>
            a.skipped
              ? round.steps[i]!.skill !== null || a.selected.length !== 0
              : !roundSelectionReady(round.steps[i]!, a.selected)
          )
        )
          return []
        if (s.selected.length && !validDraft(round.steps[s.index]!, s.selected))
          return []
        if (
          [s.clueSelected, s.clueFirst].some(
            (id) => id !== null && !round.clue.options.some((o) => o.id === id)
          )
        )
          return []
        if (
          s.workshopVariant !== null &&
          !round.workshop?.alternatives.some((a) => a.id === s.workshopVariant)
        )
          return []
        if (
          s.workshopRevealed &&
          (!s.workshopVariant ||
            !s.workshopEffect ||
            s.workshopText.trim().length < 20)
        )
          return []
        if (s.challengeId !== null) {
          const challenge = getRoundChallenge(s.challengeId)
          if (
            s.revision !== rapidRoundRevision ||
            challenge?.roundId !== s.roundId ||
            [s.challengeSelected, s.challengeFirst].some(
              (id) => id !== null && !challenge.options.some((o) => o.id === id)
            ) ||
            (s.challengeChecked &&
              (s.challengeSelected === null || s.challengeFirst === null))
          )
            return []
        } else if (
          s.challengeSelected !== null ||
          s.challengeFirst !== null ||
          s.challengeChecked
        )
          return []
        seen.add(s.id)
        return [
          {
            ...s,
            completedAt: s.complete ? (s.completedAt ?? s.updatedAt) : null,
            paused: !s.complete,
          },
        ]
      })
      .slice(-30)
  } catch {
    return []
  }
}
function validDraft(item: RoundPrompt, values: string[]) {
  if (item.format === 'choice')
    return values.length === 1 && item.options.some((o) => o.id === values[0])
  return (
    values.every((v) =>
      item.rows.some((r) => v === `${r.id}:urgent` || v === `${r.id}:monitor`)
    ) &&
    item.rows.every(
      (r) => values.filter((v) => v.startsWith(`${r.id}:`)).length <= 1
    )
  )
}
export function submitRoundChoice(
  s: RapidRoundSession,
  skip = false
): RapidRoundSession {
  const round = getRapidRound(s.roundId, s.revision, s.variantId)
  if (!round || s.complete || s.paused || s.answers.length > s.index) return s
  const item = round.steps[s.index]!
  if (skip ? item.skill !== null : !roundSelectionReady(item, s.selected))
    return s
  const answers = [
    ...s.answers,
    {
      selected: skip ? [] : [...s.selected],
      assisted: s.assisted,
      skipped: skip,
    },
  ]
  const updated = { ...s, answers, updatedAt: new Date().toISOString() }
  if (s.mode === 'independent')
    return s.index === 3
      ? {
          ...updated,
          complete: true,
          completedAt: updated.updatedAt,
          paused: true,
        }
      : { ...updated, index: s.index + 1, selected: [], assisted: false }
  return updated
}
export function nextRoundPrompt(s: RapidRoundSession): RapidRoundSession {
  if (s.complete || s.answers.length !== s.index + 1) return s
  return s.index === 3
    ? {
        ...s,
        complete: true,
        completedAt: new Date().toISOString(),
        paused: true,
        updatedAt: new Date().toISOString(),
      }
    : {
        ...s,
        index: s.index + 1,
        selected: [],
        assisted: false,
        updatedAt: new Date().toISOString(),
      }
}
export function summarizeRound(s: RapidRoundSession) {
  const round = getRapidRound(s.roundId, s.revision, s.variantId)!
  return round.steps.map((item, i) => ({
    item,
    answer: s.answers[i],
    credit:
      s.answers[i] && !s.answers[i]!.skipped
        ? gradeRoundPrompt(item, s.answers[i]!.selected)
        : null,
  }))
}
