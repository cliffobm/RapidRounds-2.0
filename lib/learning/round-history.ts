import { learningStorage } from './storage'
import { recordAttempt } from './attempt-history'
import {
  rapidRoundAttempt,
  readRoundSessions,
  type RapidRoundSession,
} from './rapid-round-session'
import { ROUND_COMPLETIONS_KEY, readCompletedRoundIds } from './round-dashboard'
import { recordRotationCompletion } from './round-rotation'
export {
  ROUND_SESSIONS_KEY,
  ROUND_COMPLETIONS_KEY,
  readCompletedRoundIds,
} from './round-dashboard'
export function recordRoundCompletion(session: RapidRoundSession) {
  if (!session.complete) return
  recordRotationCompletion({
    id: session.id,
    roundId: session.roundId,
    variantId: session.variantId,
    completedAt: session.completedAt ?? session.updatedAt,
  })
  if (!recordAttempt(rapidRoundAttempt(session)))
    throw Error('Attempt history could not be saved')
  const ids = readCompletedRoundIds(
    learningStorage.getItem(ROUND_COMPLETIONS_KEY)
  )
  if (!ids.includes(session.roundId))
    learningStorage.setItem(
      ROUND_COMPLETIONS_KEY,
      JSON.stringify([...ids, session.roundId])
    )
}
export function saveRoundCheckpoint(session: RapidRoundSession) {
  const key = 'rr.blueprint.rounds.v1'
  const records = readRoundSessions(learningStorage.getItem(key)).filter(
    (s) => s.id !== session.id
  )
  learningStorage.setItem(key, JSON.stringify([...records, session].slice(-30)))
  if (session.complete) recordRoundCompletion(session)
  window.dispatchEvent(new Event('rr-blueprint-progress'))
}
