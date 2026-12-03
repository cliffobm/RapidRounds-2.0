import { learningStorage } from './storage'
import { recordAttempt } from './attempt-history'
import {
  rapidRoundAttempt,
  type RapidRoundSession,
} from './rapid-round-session'
import { ROUND_COMPLETIONS_KEY, readCompletedRoundIds } from './round-dashboard'
export {
  ROUND_SESSIONS_KEY,
  ROUND_COMPLETIONS_KEY,
  readCompletedRoundIds,
} from './round-dashboard'
export function recordRoundCompletion(session: RapidRoundSession) {
  if (!session.complete) return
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
