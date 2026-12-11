import { z } from 'zod'
import { getRemediationPack } from './remediation-packs'
import type { RemediationPackId, RemediationStep } from './remediation-types'
import * as medication from './remediation'
import {
  currentLearnerScope,
  learnerStorage,
  learningStorage,
  remediationRecordKey,
} from './storage'

export const RECHECK_DELAY_MS = medication.RECHECK_DELAY_MS
export type RemediationArchiveEntry = medication.RemediationArchiveEntry
export type RemediationSession = {
  formatVersion: 1
  id: string
  ownerId: string | null
  packId: RemediationPackId
  revision: string
  startedAt: string
  updatedAt: string
  answers: { itemId: string; selected: string; answeredAt: string }[]
  dueAt: string | null
}

function validSession(
  packId: RemediationPackId,
  value: unknown
): RemediationSession | null {
  if (packId === 'medication-safety') {
    try {
      const raw = JSON.stringify(value)
      return typeof raw === 'string'
        ? (medication.readRemediationSession(raw) as RemediationSession | null)
        : null
    } catch {
      return null
    }
  }
  const pack = getRemediationPack(packId)
  if (!pack || !pack.steps.length || pack.steps.length > 24) return null
  const recheckIndex = pack.steps.findIndex((step) => step.phase === 'recheck')
  if (
    recheckIndex < 1 ||
    recheckIndex !== pack.steps.length - 1 ||
    new Set(pack.steps.map((step) => step.id)).size !== pack.steps.length
  )
    return null
  const parsed = z
    .object({
      formatVersion: z.literal(1),
      id: z.string().min(6).max(150),
      ownerId: z.string().min(1).max(150).nullable(),
      packId: z.literal(packId),
      revision: z.literal(pack.revision),
      startedAt: z.string().datetime(),
      updatedAt: z.string().datetime(),
      answers: z
        .array(
          z
            .object({
              itemId: z.string().max(100),
              selected: z.string().max(20),
              answeredAt: z.string().datetime(),
            })
            .strict()
        )
        .max(pack.steps.length),
      dueAt: z.string().datetime().nullable(),
    })
    .strict()
    .safeParse(value)
  if (!parsed.success) return null
  const session = parsed.data
  let previous = Date.parse(session.startedAt)
  for (let index = 0; index < session.answers.length; index++) {
    const answer = session.answers[index]!
    const step = pack.steps[index]!
    const answered = Date.parse(answer.answeredAt)
    if (
      answer.itemId !== step.id ||
      !step.options.some((option) => option.id === answer.selected) ||
      answered < previous
    )
      return null
    previous = answered
  }
  if (Date.parse(session.updatedAt) !== previous) return null
  const transferAnswer = session.answers[recheckIndex - 1]
  const due = transferAnswer
    ? new Date(
        Date.parse(transferAnswer.answeredAt) + RECHECK_DELAY_MS
      ).toISOString()
    : null
  if (session.dueAt !== due) return null
  const recheck = session.answers[recheckIndex]
  if (recheck && (!due || Date.parse(recheck.answeredAt) < Date.parse(due)))
    return null
  return session
}

export function newRemediationSession(
  packId: RemediationPackId,
  now = new Date().toISOString()
): RemediationSession {
  if (packId === 'medication-safety')
    return medication.newRemediationSession(now) as RemediationSession
  const pack = getRemediationPack(packId)
  const session =
    pack &&
    validSession(packId, {
      formatVersion: 1,
      id: `review:${packId}:${crypto.randomUUID()}`,
      ownerId: currentLearnerScope(),
      packId,
      revision: pack.revision,
      startedAt: now,
      updatedAt: now,
      answers: [],
      dueAt: null,
    })
  if (!session)
    throw new Error('A current review and valid start time are required.')
  return session
}

export function readRemediationSession(
  packId: RemediationPackId,
  raw: string | null
): RemediationSession | null {
  if (packId === 'medication-safety')
    return medication.readRemediationSession(raw) as RemediationSession | null
  try {
    if (!raw || raw.length > 20_000) return null
    return validSession(packId, JSON.parse(raw))
  } catch {
    return null
  }
}

export function loadRemediationSession(
  packId: RemediationPackId
): RemediationSession | null {
  if (packId === 'medication-safety')
    return medication.loadRemediationSession() as RemediationSession | null
  try {
    const session = readRemediationSession(
      packId,
      learningStorage.getItem(remediationRecordKey(packId))
    )
    return session?.ownerId === currentLearnerScope() ? session : null
  } catch {
    return null
  }
}

export function saveRemediationSession(
  packId: RemediationPackId,
  session: RemediationSession
): boolean {
  if (session.packId !== packId) return false
  if (packId === 'medication-safety')
    return medication.saveRemediationSession(session)
  try {
    const valid = validSession(packId, session)
    if (!valid || valid.ownerId !== currentLearnerScope()) return false
    const key = remediationRecordKey(packId)
    const raw = learningStorage.getItem(key)
    const existing = readRemediationSession(packId, raw)
    if (raw !== null && !existing) return false
    if (
      existing &&
      (existing.id !== valid.id ||
        existing.startedAt !== valid.startedAt ||
        existing.ownerId !== valid.ownerId ||
        valid.answers.length < existing.answers.length ||
        valid.answers.length > existing.answers.length + 1 ||
        JSON.stringify(valid.answers.slice(0, existing.answers.length)) !==
          JSON.stringify(existing.answers))
    )
      return false
    learningStorage.setItem(key, JSON.stringify(valid))
    return true
  } catch {
    return false
  }
}

export function nextRemediationStep(
  packId: RemediationPackId,
  session: RemediationSession,
  now = new Date().toISOString()
): RemediationStep | null {
  if (session.packId !== packId) return null
  if (packId === 'medication-safety')
    return medication.nextRemediationStep(session, now)
  const valid = validSession(packId, session)
  const time = Date.parse(now)
  if (!valid || !Number.isFinite(time)) return null
  const step = getRemediationPack(packId)!.steps[valid.answers.length]
  return !step ||
    (step.phase === 'recheck' &&
      (!valid.dueAt || time < Date.parse(valid.dueAt)))
    ? null
    : step
}

export function answerRemediationStep(
  packId: RemediationPackId,
  session: RemediationSession,
  optionId: string,
  now = new Date().toISOString()
): RemediationSession | null {
  if (session.packId !== packId) return null
  if (packId === 'medication-safety')
    return medication.answerRemediationStep(
      session,
      optionId,
      now
    ) as RemediationSession | null
  const valid = validSession(packId, session)
  const step = valid ? nextRemediationStep(packId, valid, now) : null
  if (
    !valid ||
    !step ||
    Date.parse(now) < Date.parse(valid.updatedAt) ||
    !step.options.some((option) => option.id === optionId)
  )
    return null
  const answers = [
    ...valid.answers,
    { itemId: step.id, selected: optionId, answeredAt: now },
  ]
  const dueAt =
    answers.length ===
    getRemediationPack(packId)!.steps.findIndex(
      (item) => item.phase === 'recheck'
    )
      ? new Date(Date.parse(now) + RECHECK_DELAY_MS).toISOString()
      : valid.dueAt
  return validSession(packId, { ...valid, answers, updatedAt: now, dueAt })
}

export function remediationSummary(
  packId: RemediationPackId,
  session: RemediationSession,
  now = new Date().toISOString()
) {
  if (session.packId !== packId)
    throw new Error('This review belongs to another pathway.')
  if (packId === 'medication-safety')
    return medication.remediationSummary(session, now)
  const valid = validSession(packId, session)
  if (!valid)
    throw new Error('This review record is not valid for the current pack.')
  const steps = getRemediationPack(packId)!.steps
  const earned = valid.answers.filter(
    (answer, index) => answer.selected === steps[index]!.correct
  ).length
  const possible = valid.answers.length
  const final = valid.answers[steps.length - 1]
  const waiting =
    possible === steps.length - 1 &&
    !!valid.dueAt &&
    Date.parse(now) < Date.parse(valid.dueAt)
  const recheck: 'pending' | 'due' | 'correct' | 'incorrect' = final
    ? final.selected === steps.at(-1)!.correct
      ? 'correct'
      : 'incorrect'
    : possible === steps.length - 1 && !waiting
      ? 'due'
      : 'pending'
  return {
    earned,
    possible,
    answered: possible,
    total: steps.length,
    percentage: possible ? Math.round((earned / possible) * 100) : null,
    dueAt: valid.dueAt,
    waiting,
    complete: possible === steps.length,
    recheck,
  }
}

export function readRemediationArchive(
  _packId: RemediationPackId,
  raw: string | null
): RemediationArchiveEntry[] | null {
  return medication.readRemediationArchive(raw)
}

export function loadRemediationArchive(
  packId: RemediationPackId
): RemediationArchiveEntry[] {
  if (packId === 'medication-safety') return medication.loadRemediationArchive()
  try {
    return (
      readRemediationArchive(
        packId,
        learningStorage.getItem(remediationRecordKey(packId, true))
      ) ?? []
    )
  } catch {
    return []
  }
}

export function remediationStorageNeedsRecovery(
  packId: RemediationPackId
): boolean {
  if (packId === 'medication-safety')
    return medication.remediationStorageNeedsRecovery()
  try {
    const raw = learningStorage.getItem(remediationRecordKey(packId))
    return raw !== null && readRemediationSession(packId, raw) === null
  } catch {
    return false
  }
}

export function recoverRemediationSession(
  packId: RemediationPackId,
  now = new Date().toISOString()
): RemediationSession | null {
  if (packId === 'medication-safety')
    return medication.recoverRemediationSession(
      now
    ) as RemediationSession | null
  try {
    const owner = currentLearnerScope()
    const storage = learnerStorage(owner)
    const key = remediationRecordKey(packId)
    const archiveKey = remediationRecordKey(packId, true)
    const raw = storage.getItem(key)
    if (raw === null || readRemediationSession(packId, raw)) return null
    const archive = readRemediationArchive(packId, storage.getItem(archiveKey))
    if (!archive || archive.length >= 10) return null
    const next = newRemediationSession(packId, now)
    storage.setItem(
      archiveKey,
      JSON.stringify([...archive, { archivedAt: now, raw }])
    )
    if (currentLearnerScope() !== owner || storage.getItem(key) !== raw)
      return null
    storage.removeItem(key)
    if (currentLearnerScope() !== owner || storage.getItem(key) !== null)
      return null
    return saveRemediationSession(packId, next) ? next : null
  } catch {
    return null
  }
}
