import { learningStorage as localStorage } from '@/lib/learning/storage'
import { z } from 'zod'
import { historyKey, readAttempts, type AttemptRecord } from './attempt-history'
import { pillars, type PillarId } from './pillars'
import { selectPracticeQuestions } from './practice-selection'
import { matchesAnswer } from './evolving-types'
import { summarizePractice } from './practice-result'
import { topicForCollection } from './learning-evidence'
import {
  PRACTICE_LIBRARY_REVISION,
  LEGACY_PRACTICE_LIBRARY_REVISION,
  PREVIOUS_PRACTICE_LIBRARY_REVISION,
  NOVEMBER_PRACTICE_LIBRARY_REVISION,
  DECEMBER_PRACTICE_LIBRARY_REVISION,
  NCJMM_PRACTICE_LIBRARY_REVISION,
  DECEMBER_21_PRACTICE_LIBRARY_REVISION,
  DECEMBER_24_PRACTICE_LIBRARY_REVISION,
  DECEMBER_26_PRACTICE_LIBRARY_REVISION,
  DECEMBER_28_PRACTICE_LIBRARY_REVISION,
  DECEMBER_29_PRACTICE_LIBRARY_REVISION,
  findPracticeCollection,
  getPracticeQuestion,
  practicePool,
  type PracticeLevel,
} from './practice-library'

export const PRACTICE_SESSIONS_KEY = 'rapidrounds-practice-sessions-v1'
const schema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{6,100}$/),
  revision: z.enum([
    PRACTICE_LIBRARY_REVISION,
    LEGACY_PRACTICE_LIBRARY_REVISION,
    PREVIOUS_PRACTICE_LIBRARY_REVISION,
    NOVEMBER_PRACTICE_LIBRARY_REVISION,
    DECEMBER_PRACTICE_LIBRARY_REVISION,
    NCJMM_PRACTICE_LIBRARY_REVISION,
    DECEMBER_21_PRACTICE_LIBRARY_REVISION,
    DECEMBER_24_PRACTICE_LIBRARY_REVISION,
    DECEMBER_26_PRACTICE_LIBRARY_REVISION,
    DECEMBER_28_PRACTICE_LIBRARY_REVISION,
    DECEMBER_29_PRACTICE_LIBRARY_REVISION,
  ]),
  mode: z.enum(['guided', 'check']),
  surface: z.enum(['practice', 'rapid-rounds']).optional(),
  skill: z
    .string()
    .refine((value) => pillars.some((pillar) => pillar.id === value))
    .transform((value) => value as PillarId)
    .optional(),
  collectionId: z.string().max(100),
  title: z.string().min(1).max(150),
  level: z.enum(['all', 'foundation', 'challenge', 'advanced', 'unclassified']),
  ids: z
    .array(z.string())
    .refine((ids) => ids.length === 5 || ids.length === 10),
  index: z.number().int().min(0).max(9),
  answers: z
    .array(z.object({ selected: z.string().nullable(), assisted: z.boolean() }))
    .max(10),
  selected: z.string(),
  assisted: z.boolean(),
  complete: z.boolean(),
  startedAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})
export type UnifiedPracticeSession = z.infer<typeof schema>

function validSession(value: unknown): UnifiedPracticeSession | null {
  const parsed = schema.safeParse(value)
  if (!parsed.success) return null
  const session = parsed.data
  if (
    session.index >= session.ids.length ||
    new Set(session.ids).size !== session.ids.length ||
    (session.collectionId !== 'all' &&
      !findPracticeCollection(session.collectionId)) ||
    (session.surface === 'rapid-rounds' &&
      (session.mode !== 'check' ||
        session.collectionId !== 'all' ||
        Boolean(session.skill))) ||
    Date.parse(session.updatedAt) < Date.parse(session.startedAt) ||
    (session.complete &&
      (session.index !== session.ids.length - 1 ||
        session.answers.length !== session.ids.length))
  )
    return null
  const expectedAnswers = session.index + Number(session.complete)
  if (
    session.mode === 'check'
      ? session.answers.length !== expectedAnswers
      : session.answers.length !== expectedAnswers &&
        !(!session.complete && session.answers.length === session.index + 1)
  )
    return null
  if (
    !session.ids.every((id) => {
      const question = getPracticeQuestion(id, session.revision)
      return (
        question &&
        (session.collectionId === 'all' ||
          question.collectionId === session.collectionId) &&
        (session.level === 'all' || question.level === session.level) &&
        (!session.skill || question.skill === session.skill)
      )
    })
  )
    return null
  if (
    !session.answers.every(
      (answer, index) =>
        answer.selected === null ||
        getPracticeQuestion(
          session.ids[index]!,
          session.revision
        )!.options.some((option) => option.id === answer.selected)
    )
  )
    return null
  const current = getPracticeQuestion(
    session.ids[session.index]!,
    session.revision
  )!
  if (
    session.selected &&
    !current.options.some((option) => option.id === session.selected)
  )
    return null
  const committed = session.answers[session.index]
  if (
    committed &&
    !session.complete &&
    session.mode === 'guided' &&
    (session.selected !== (committed.selected ?? '') ||
      session.assisted !== committed.assisted)
  )
    return null
  return session
}

function retain(sessions: UnifiedPracticeSession[]) {
  const unique = new Map<string, UnifiedPracticeSession>()
  for (const session of [...sessions].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  ))
    if (!unique.has(session.id)) unique.set(session.id, session)
  const entries = [...unique.values()]
  return [
    ...entries.filter((session) => !session.complete).slice(0, 20),
    ...entries.filter((session) => session.complete).slice(0, 20),
  ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export function readPracticeSessions(
  raw: string | null
): UnifiedPracticeSession[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(value) || value.length > 200) return []
    return retain(
      value.flatMap((candidate) => {
        const session = validSession(candidate)
        return session ? [session] : []
      })
    )
  } catch {
    return []
  }
}

export function savePracticeSession(session: UnifiedPracticeSession): boolean {
  const valid = validSession(session)
  if (!valid) return false
  try {
    const previous = readPracticeSessions(
      localStorage.getItem(PRACTICE_SESSIONS_KEY)
    )
    const sessions = retain([
      valid,
      ...previous.filter((entry) => entry.id !== valid.id),
    ])
    localStorage.setItem(PRACTICE_SESSIONS_KEY, JSON.stringify(sessions))
    window.dispatchEvent(new Event('rapidrounds-progress'))
    return true
  } catch {
    return false
  }
}

export function practiceOptionSeed(sessionId: string, index: number) {
  let seed = index
  for (const character of sessionId)
    seed = Math.imul(seed ^ character.charCodeAt(0), 16777619)
  return seed >>> 0
}

export function practiceSessionHref(session: UnifiedPracticeSession) {
  return `/${session.surface === 'rapid-rounds' ? 'rapid-rounds' : 'practice'}?session=${encodeURIComponent(session.id)}`
}

export function practiceAttemptRecord(
  session: UnifiedPracticeSession,
  source: 'tracked' | 'saved' = 'tracked'
): AttemptRecord {
  const outcomes = session.answers.map((answer, index) => ({
    correct:
      answer.selected !== null &&
      matchesAnswer(
        getPracticeQuestion(session.ids[index]!, session.revision)!,
        [answer.selected]
      ),
    skipped: answer.selected === null,
    assisted: answer.assisted,
  }))
  const result = summarizePractice(outcomes)
  const levels = new Set(
    session.ids.map((id) => getPracticeQuestion(id, session.revision)!.level)
  )
  const level = levels.size === 1 ? [...levels][0]! : 'mixed'
  const skills = new Map<
    PillarId,
    { skill: PillarId; correct: number; answered: number }
  >()
  session.answers.forEach((answer, index) => {
    const question = getPracticeQuestion(session.ids[index]!, session.revision)!
    if (!question.skill || answer.selected === null) return
    const skill = skills.get(question.skill) ?? {
      skill: question.skill,
      correct: 0,
      answered: 0,
    }
    skill.answered += 1
    if (outcomes[index]!.correct) skill.correct += 1
    skills.set(question.skill, skill)
  })
  return {
    id: session.id,
    kind: 'practice',
    contentId: session.collectionId,
    title: session.title,
    revision: session.revision,
    level,
    mode: session.mode,
    variant: '',
    correct: result.correct,
    answered: result.answered,
    skipped: result.unanswered,
    assisted: result.assisted,
    completedAt: source === 'tracked' ? session.updatedAt : null,
    source,
    href: practiceSessionHref(session),
    responses: session.answers.map((answer, index) => ({
      itemId: session.ids[index]!,
      selected: answer.selected === null ? [] : [answer.selected],
      assisted: answer.assisted,
      skipped: answer.selected === null,
    })),
    itemOutcomes: session.answers.map((answer, index) => {
      const question = getPracticeQuestion(
        session.ids[index]!,
        session.revision
      )!
      return {
        itemId: question.id,
        // This hash resolves the exact question/answer definitions, including
        // archived libraries. Item wording is not inferred from today's bank.
        revision: session.revision,
        ...topicForCollection(question.collectionId, question.collectionTitle),
        ...(question.skill ? { skill: question.skill } : {}),
        level: question.level,
        earned: Number(outcomes[index]!.correct),
        possible: 1,
        assisted: answer.assisted,
        skipped: answer.selected === null,
      }
    }),
    skills: [...skills.values()],
  }
}

export function createPracticeSession({
  mode,
  collectionId = 'all',
  level,
  surface = 'practice',
  skill,
  previousSessions,
  previousAttempts,
  count,
  id = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
  now = new Date().toISOString(),
}: {
  mode: 'guided' | 'check'
  collectionId?: string
  level?: PracticeLevel | 'all'
  surface?: 'practice' | 'rapid-rounds'
  skill?: PillarId
  previousSessions?: readonly UnifiedPracticeSession[]
  previousAttempts?: readonly AttemptRecord[]
  count: 5 | 10
  id?: string
  now?: string
}): UnifiedPracticeSession | null {
  const selectedLevel =
    level ?? (surface === 'rapid-rounds' ? 'challenge' : 'all')
  if (surface === 'rapid-rounds') {
    mode = 'check'
    collectionId = 'all'
    skill = undefined
  }
  const pool = practicePool(collectionId, selectedLevel, skill)
  if (pool.length < count) return null
  let saved = previousSessions
  let attempts = previousAttempts
  try {
    saved ??= readPracticeSessions(localStorage.getItem(PRACTICE_SESSIONS_KEY))
    attempts ??= readAttempts(localStorage.getItem(historyKey))
  } catch {
    /* Storage failure permits an untracked round, never a reset. */
  }
  const exposure = new Map<string, { ids: string[]; at: string }>()
  for (const attempt of attempts ?? [])
    if (attempt.responses?.length)
      exposure.set(attempt.id, {
        ids: attempt.responses.map((entry) => entry.itemId),
        at: attempt.completedAt ?? '',
      })
  for (const session of saved ?? [])
    exposure.set(session.id, { ids: session.ids, at: session.updatedAt })
  const ids = selectPracticeQuestions(
    pool,
    count,
    practiceOptionSeed(id, count),
    [...exposure.values()]
  )
  return validSession({
    id,
    revision: PRACTICE_LIBRARY_REVISION,
    mode,
    surface,
    ...(skill ? { skill } : {}),
    collectionId,
    title:
      surface === 'rapid-rounds'
        ? 'Rapid Rounds'
        : collectionId === 'all'
          ? 'All topics'
          : (findPracticeCollection(collectionId)?.title ?? ''),
    level: selectedLevel,
    ids,
    index: 0,
    answers: [],
    selected: '',
    assisted: false,
    complete: false,
    startedAt: now,
    updatedAt: now,
  })
}
