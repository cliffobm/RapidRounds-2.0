import { learningStorage } from './storage'
import { historyKey, readAttempts } from './attempt-history'
import { roundPath, nextRoundTarget } from './rapid-round-path'
export const ROUND_SESSIONS_KEY = 'rr.blueprint.rounds.v1'
export const ROUND_COMPLETIONS_KEY = 'rr.round-completions.v1'
export function readCompletedRoundIds(raw: string | null): string[] {
  try {
    const values = JSON.parse(raw ?? '[]')
    return Array.isArray(values)
      ? [
          ...new Set(
            values.filter(
              (v: unknown): v is string =>
                typeof v === 'string' && /^[a-z-]{1,150}$/.test(v)
            )
          ),
        ].slice(0, 100)
      : []
  } catch {
    return []
  }
}
export function readRoundDashboard() {
  const attempts = readAttempts(learningStorage.getItem(historyKey))
  const complete = new Set([
    ...readCompletedRoundIds(learningStorage.getItem(ROUND_COMPLETIONS_KEY)),
    ...attempts.filter((a) => a.kind === 'rapid-round').map((a) => a.contentId),
  ])
  const unfinished: {
    id: string
    roundId: string
    index: number
    updatedAt: string
  }[] = []
  let saved: unknown[] = []
  try {
    const values = JSON.parse(
      learningStorage.getItem(ROUND_SESSIONS_KEY) ?? '[]'
    )
    if (Array.isArray(values) && values.length <= 100) saved = values
  } catch {}
  for (const value of saved) {
    const s = value as Record<string, unknown>
    if (
      !s ||
      typeof s !== 'object' ||
      typeof s.id !== 'string' ||
      !/^[0-9a-f-]{36}$/i.test(s.id) ||
      !roundPath.some((r) => r.id === s.roundId) ||
      typeof s.index !== 'number' ||
      !Number.isInteger(s.index) ||
      s.index < 0 ||
      s.index > 3
    )
      continue
    if (s.complete === true) complete.add(s.roundId as string)
    else if (s.complete === false && typeof s.updatedAt === 'string')
      unfinished.push({
        id: s.id,
        roundId: s.roundId as string,
        index: s.index,
        updatedAt: s.updatedAt,
      })
  }
  unfinished.sort(
    (a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0)
  )
  return {
    attempts,
    complete: [...complete],
    unfinished,
    target: nextRoundTarget(attempts),
  }
}
