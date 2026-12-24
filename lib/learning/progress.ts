import { feedbackModeLabels } from './feedback-mode-labels'
import { learningStorage as localStorage } from '@/lib/learning/storage'
import { z } from 'zod'
import { historyKey, readAttempts, type AttemptRecord } from './attempt-history'
import { guidedCases } from './cases'
import { evolvingCases } from './evolving-content'
import { evolvingKey, readCaseSession } from './evolving-session'
import { learningStoragePrefix, readSession } from './sessions'
import { practiceTopics } from './catalog'
import {
  readGuidedSession,
  readLegacyPracticeSession,
  readQuickSession,
} from './legacy-sessions'
import {
  evolvingAttempt,
  guidedAttempt,
  legacyPracticeAttempt,
  quickAttempt,
} from './attempt-adapters'
import {
  PRACTICE_SESSIONS_KEY,
  readPracticeSessions,
  practiceAttemptRecord,
  practiceSessionHref,
} from './practice-session'
import { studyUnits } from './study'
import { readStudySession, studySessionKey } from './study-session'
import { caseRevision } from './case-coaching'
import { materialStudyTopics } from './material-study'
import {
  RAPID_RESPONSE_KEY,
  readRapidResponseSessions,
  rapidResponseAttempt,
} from './rapid-response-session'
import { getRapidResponseCase } from './rapid-response-content'
import {
  clinicalStudyKey,
  readClinicalStudySession,
  clinicalStudyAttempt,
} from './clinical-study-session'
import { readRoundSessions, rapidRoundAttempt } from './rapid-round-session'
import { getRapidRound } from './rapid-rounds'
import { ROUND_SESSIONS_KEY } from './round-history'
import {
  allClinicalCaseVersions,
  resolveClinicalCase,
  clinicalCaseHref,
} from './case-room'
import { bloomStage } from './blooms-taxonomy'
import {
  clinicalCaseAttempt,
  clinicalCaseSessionId,
  clinicalCaseSessionSchema,
} from './clinical-case-session'

export type ResumeActivity = {
  id: string
  title: string
  href: string
  kind: AttemptRecord['kind'] | 'study' | 'application'
  detail: string
  updatedAt: string | null
}
export type ProgressSnapshot = {
  attempts: AttemptRecord[]
  unfinished: ResumeActivity[]
  storageUnavailable: boolean
}
export type ProgressStorage = Pick<Storage, 'getItem' | 'key' | 'length'>
function safeTimestamp(value: number): string | null {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}
export function readProgress(storage?: ProgressStorage): ProgressSnapshot {
  const result: ProgressSnapshot = {
    attempts: [],
    unfinished: [],
    storageUnavailable: false,
  }
  try {
    const saved = storage ?? localStorage
    result.attempts = readAttempts(saved.getItem(historyKey))
    result.attempts = result.attempts.map((attempt) => {
      const story =
        attempt.kind === 'evolving-case'
          ? resolveClinicalCase(attempt.contentId, attempt.revision)
          : undefined
      return story ? { ...attempt, href: clinicalCaseHref(story) } : attempt
    })
    const add = (record: AttemptRecord) => {
      if (!result.attempts.some((item) => item.id === record.id))
        result.attempts.push(record)
    }
    for (const session of readRoundSessions(
      saved.getItem(ROUND_SESSIONS_KEY)
    )) {
      const round = getRapidRound(
        session.roundId,
        session.revision,
        session.variantId
      )!
      if (session.complete) add(rapidRoundAttempt(session))
      else
        result.unfinished.push({
          id: session.id,
          title: round.title,
          href: `/rapid-rounds?resume=${session.id}`,
          kind: 'rapid-round',
          detail: `Rapid Round · Prompt ${session.index + 1} of 4 · Paused`,
          updatedAt: session.updatedAt,
        })
    }
    for (const session of readRapidResponseSessions(
      saved.getItem(RAPID_RESPONSE_KEY)
    )) {
      const story = getRapidResponseCase(session.caseId, session.revision)!
      if (session.complete) add(rapidResponseAttempt(session, 'saved'))
      else
        result.unfinished.push({
          id: session.id,
          title: story.title,
          href: `/rapid-response?session=${encodeURIComponent(session.id)}`,
          kind: 'rapid-response',
          detail: `Rapid Response · Decision ${session.index + 1} of ${story.stages.length} · Paused`,
          updatedAt: session.updatedAt,
        })
    }
    for (const session of readPracticeSessions(
      saved.getItem(PRACTICE_SESSIONS_KEY)
    )) {
      if (session.complete) add(practiceAttemptRecord(session, 'saved'))
      else
        result.unfinished.push({
          id: session.id,
          title: session.title,
          href: practiceSessionHref(session),
          kind: 'practice',
          detail: `${session.surface === 'rapid-rounds' ? 'Rapid Round' : feedbackModeLabels[session.mode]} · Question ${session.index + 1} of ${session.ids.length}`,
          updatedAt: session.updatedAt,
        })
    }
    for (const story of allClinicalCaseVersions) {
      const session = readSession(
        saved.getItem(
          `${learningStoragePrefix}${clinicalCaseSessionId(story)}`
        ),
        story.revision,
        clinicalCaseSessionSchema(story)
      )
      if (session?.complete)
        add(clinicalCaseAttempt(story, session, session.updatedAt))
      else if (session?.started)
        result.unfinished.push({
          id: session.attemptId,
          title: story.title,
          href: clinicalCaseHref(story),
          kind: 'evolving-case',
          detail: `${feedbackModeLabels[session.mode]} · ${story.progression === 'blooms' ? `${bloomStage(story.variants.find((v) => v.id === session.variantId)!.items[session.index]!.bloomLevel!).title} · ` : ''}Decision ${session.index + 1} of ${story.variants.find((v) => v.id === session.variantId)!.items.length}`,
          updatedAt: session.updatedAt,
        })
    }
    for (const story of evolvingCases) {
      const current = readCaseSession(
        saved.getItem(evolvingKey(story.id)),
        story
      )
      if (current?.complete) add(evolvingAttempt(story, current))
      else if (current)
        result.unfinished.push({
          id: `evolving:${story.id}`,
          title: story.title,
          href: `/evolving/${story.id}`,
          kind: 'evolving-case',
          detail: `${current.level} · Decision ${current.index + 1} of 6`,
          updatedAt: safeTimestamp(current.lastSeen),
        })
      try {
        const archive = JSON.parse(
          saved.getItem(`rapidrounds-evolving-archive:${story.id}`) ?? '[]'
        )
        if (Array.isArray(archive) && archive.length <= 20)
          for (const value of archive) {
            const session = readCaseSession(JSON.stringify(value), story)
            if (session?.complete) add(evolvingAttempt(story, session))
          }
      } catch {
        /* Ignore a malformed old archive without hiding valid work. */
      }
    }
    for (const story of guidedCases) {
      const session = readGuidedSession(
        saved.getItem(`${learningStoragePrefix}case:${story.id}`),
        story
      )
      if (session?.complete) add(guidedAttempt(story, session))
      else if (session)
        result.unfinished.push({
          id: `guided:${story.id}`,
          title: story.subtitle,
          href: `/rr/${story.id}`,
          kind: 'guided-case',
          detail: `Guided case · Decision ${session.index + 1} of 6`,
          updatedAt: session.startedAt ?? null,
        })
    }
    for (const topic of practiceTopics) {
      const session = readLegacyPracticeSession(
        saved.getItem(`${learningStoragePrefix}practice:${topic.key}`),
        topic.key
      )
      if (session?.finished) add(legacyPracticeAttempt(topic.key, session))
      else if (session)
        result.unfinished.push({
          id: `legacy:${topic.key}`,
          title: topic.title,
          href: `/quiz?bank=${topic.key}`,
          kind: 'legacy-practice',
          detail: `Saved earlier practice · Question ${session.index + 1}`,
          updatedAt: session.startedAt ?? null,
        })
    }
    for (let index = 0; index < Math.min(saved.length, 500); index++) {
      const key = saved.key(index)
      const match = key?.match(/^rapidrounds-quick-v1:(5|10):(.*)$/)
      if (
        !key ||
        !match ||
        (match[2] && !evolvingCases.some((story) => story.topic === match[2]))
      )
        continue
      const session = readQuickSession(saved.getItem(key))
      if (!session) continue
      if (session.complete) add(quickAttempt(session, key, match[2]))
      else
        result.unfinished.push({
          id: key,
          title: match[2] ? `${match[2]} check` : 'Quick check',
          href: `/quick-check?count=${match[1]}${match[2] ? `&topic=${encodeURIComponent(match[2])}` : ''}`,
          kind: 'quick-check',
          detail: `Saved earlier check · Question ${session.index + 1} of ${session.ids.length}`,
          updatedAt: null,
        })
    }
    for (const unit of studyUnits) {
      const session = readStudySession(
        saved.getItem(studySessionKey(unit.id)),
        unit
      )
      if (session && session.phase !== 'complete')
        result.unfinished.push({
          id: `study:${unit.id}`,
          title: unit.title,
          href: `/study?pillar=${unit.id}`,
          kind: 'study',
          detail:
            session.phase === 'learn'
              ? 'Continue lesson'
              : session.phase === 'before'
                ? 'Starting knowledge check'
                : 'Application knowledge check',
          updatedAt: session.updatedAt,
        })
    }
    for (const topic of materialStudyTopics) {
      const session = readClinicalStudySession(
        saved.getItem(clinicalStudyKey(topic.id)),
        topic
      )
      if (session?.complete) add(clinicalStudyAttempt(topic, session))
      else if (session)
        result.unfinished.push({
          id: session.id,
          title: topic.title,
          href: `/study/topics/${topic.id}`,
          kind: 'study',
          detail: `Clinical study · Section ${session.index + 1} of ${topic.sections.length}`,
          updatedAt: session.updatedAt,
        })
    }
    const application = readSession(
      saved.getItem(`${learningStoragePrefix}transfer:deterioration`),
      caseRevision,
      z
        .object({
          answers: z.array(z.number().int().min(0).max(2)).max(3),
          completedAt: z.string().datetime().nullable(),
          hoursSinceCase: z.number().nonnegative().nullable(),
        })
        .refine((value) =>
          value.answers.length === 3
            ? value.completedAt !== null
            : value.completedAt === null && value.hoursSinceCase === null
        )
    )
    if (
      application &&
      application.answers.length < 3 &&
      application.answers.length > 0
    )
      result.unfinished.push({
        id: 'application:deterioration',
        title: 'Independent application',
        href: '/pathway/transfer',
        kind: 'application',
        detail: `Decision ${application.answers.length + 1} of 3`,
        updatedAt: null,
      })
    result.unfinished.sort(
      (left, right) =>
        (right.updatedAt ? Date.parse(right.updatedAt) : 0) -
        (left.updatedAt ? Date.parse(left.updatedAt) : 0)
    )
  } catch {
    result.storageUnavailable = true
  }
  return result
}
