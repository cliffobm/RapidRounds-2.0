import type { UnifiedPracticeQuestion } from './practice-library'
import { practiceExposureId } from './practice-exposure'

export type PracticeExposure = { ids: readonly string[]; at: string }

/** Account-history-aware selection. History is shared by mixed and focused practice. */
export function selectPracticeQuestions(
  pool: readonly UnifiedPracticeQuestion[],
  count: 5 | 10,
  seed: number,
  previous: readonly PracticeExposure[]
): string[] {
  const seen = new Map<string, number>()
  for (const exposure of previous)
    for (const id of exposure.ids)
      seen.set(
        practiceExposureId(id),
        Math.max(
          seen.get(practiceExposureId(id)) ?? 0,
          Date.parse(exposure.at) || 1
        )
      )
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed
  }
  const remaining = [...pool]
  for (let i = remaining.length - 1; i > 0; i--) {
    const j = random() % (i + 1)
    ;[remaining[i], remaining[j]] = [remaining[j]!, remaining[i]!]
  }
  const topics = new Map<string, number>()
  const skills = new Map<string, number>()
  const contexts = new Map<string, number>()
  const families = new Map<string, number>()
  const selected: string[] = []
  const context = (q: UnifiedPracticeQuestion) =>
    `${q.collectionId}:${q.context.replace(/\s+/g, ' ').trim()}`
  const score = (q: UnifiedPracticeQuestion) => [
    Number(seen.has(practiceExposureId(q.id))),
    families.get(practiceExposureId(q.id)) ?? 0,
    contexts.get(context(q)) ?? 0,
    skills.get(q.skill ?? '') ?? 0,
    topics.get(q.collectionId) ?? 0,
    seen.get(practiceExposureId(q.id)) ?? 0,
  ]
  const before = (a: number[], b: number[]) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! < b[i]!
    return false
  }
  while (selected.length < count && remaining.length) {
    let best = 0
    for (let i = 1; i < remaining.length; i++)
      if (before(score(remaining[i]!), score(remaining[best]!))) best = i
    const q = remaining.splice(best, 1)[0]!
    selected.push(q.id)
    families.set(
      practiceExposureId(q.id),
      (families.get(practiceExposureId(q.id)) ?? 0) + 1
    )
    topics.set(q.collectionId, (topics.get(q.collectionId) ?? 0) + 1)
    skills.set(q.skill ?? '', (skills.get(q.skill ?? '') ?? 0) + 1)
    contexts.set(context(q), (contexts.get(context(q)) ?? 0) + 1)
  }
  // Repeated questions become necessary in a finite bank. Avoid reusing a stored
  // ordered sequence while other permutations of this selected set are available.
  const fingerprints = new Set(
    previous.map((entry) => JSON.stringify(entry.ids))
  )
  if (fingerprints.has(JSON.stringify(selected))) {
    const original = [...selected]
    for (let offset = 1; offset < selected.length; offset++) {
      const rotated = [...original.slice(offset), ...original.slice(0, offset)]
      if (!fingerprints.has(JSON.stringify(rotated))) return rotated
    }
    for (let attempt = 0; attempt < 200; attempt++) {
      for (let i = selected.length - 1; i > 0; i--) {
        const j = random() % (i + 1)
        ;[selected[i], selected[j]] = [selected[j]!, selected[i]!]
      }
      if (!fingerprints.has(JSON.stringify(selected))) break
    }
  }
  return selected
}
