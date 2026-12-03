import { z } from 'zod'
import { roundPath } from './rapid-round-path'
import { roundVariantIds, type RoundVariantId } from './rapid-rounds-model'
import { historyKey, readAttempts } from './attempt-history'
import { learningStorage } from './storage'

export const ROUND_ROTATION_KEY = 'rr.round-rotation.v1'
const sessionsKey = 'rr.blueprint.rounds.v1'
const family = z.string().refine((id) => roundPath.some((r) => r.id === id))
const variant = z.enum(roundVariantIds)
const offerSchema = z.object({
  id: z.string().uuid(),
  roundId: family,
  variantId: variant,
})
const schema = z.object({
  schema: z.literal(1),
  families: z.array(family).max(10),
  variants: z.record(
    z.object({ remaining: z.array(variant).max(10), last: variant.nullable() })
  ),
  challengeDeck: z
    .record(
      z.object({
        remaining: z.array(z.string().max(180)).max(20),
        last: z.string().nullable(),
      })
    )
    .default({}),
  offer: offerSchema.nullable(),
  active: z
    .object({
      sessionId: z.string().uuid(),
      roundId: family,
      variantId: variant,
    })
    .nullable(),
  seen: z.array(z.string()).max(1000),
  lastFamily: family.nullable(),
  lastCompletedAt: z.string().nullable(),
})
export type RoundRotation = z.infer<typeof schema>
export type RoundOffer = z.infer<typeof offerSchema>
export type CompletedEncounter = {
  id: string
  roundId: string
  variantId: RoundVariantId
  completedAt: string
}
type Random = () => number
function random() {
  const value = new Uint32Array(1)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(value)
    return value[0]! / 4294967296
  }
  return Math.random()
}
export function shuffled<T>(values: readonly T[], rng: Random = random) {
  const copy = [...values]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.max(0, Math.min(0.999999999, rng())) * (i + 1))
    ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}
export function newRoundRotation(rng: Random = random): RoundRotation {
  return {
    schema: 1,
    families: shuffled(
      roundPath.map((r) => r.id),
      rng
    ),
    variants: Object.fromEntries(
      roundPath.map((r) => [
        r.id,
        { remaining: shuffled(roundVariantIds, rng), last: null },
      ])
    ),
    challengeDeck: {},
    offer: null,
    active: null,
    seen: [],
    lastFamily: null,
    lastCompletedAt: null,
  }
}
export function readRoundRotation(
  raw: string | null,
  rng: Random = random
): RoundRotation {
  try {
    const parsed = schema.safeParse(JSON.parse(raw ?? 'null'))
    if (
      parsed.success &&
      new Set(parsed.data.families).size === parsed.data.families.length &&
      roundPath.every((r) => {
        const deck = parsed.data.variants[r.id]
        return deck && new Set(deck.remaining).size === deck.remaining.length
      })
    )
      return parsed.data
  } catch {}
  return newRoundRotation(rng)
}
export function finishRotation(
  state: RoundRotation,
  event: CompletedEncounter
): RoundRotation {
  if (
    state.seen.includes(event.id) ||
    !roundPath.some((r) => r.id === event.roundId) ||
    !roundVariantIds.includes(event.variantId)
  )
    return state
  const next = structuredClone(state)
  next.seen = [...next.seen, event.id].slice(-1000)
  // Imported older history must not rewind the current selection or a new bag.
  if (
    next.lastCompletedAt &&
    Date.parse(event.completedAt) < Date.parse(next.lastCompletedAt)
  )
    return next
  next.families = next.families.filter((id) => id !== event.roundId)
  const deck = next.variants[event.roundId]!
  deck.remaining = deck.remaining.filter((id) => id !== event.variantId)
  deck.last = event.variantId
  next.lastFamily = event.roundId
  next.lastCompletedAt = event.completedAt
  if (next.active?.sessionId === event.id) next.active = null
  // Another open page may have reserved a different presentation while this
  // patient was finishing. It must not leave the same family queued next.
  if (next.offer?.roundId === event.roundId) next.offer = null
  return next
}
export function dealRound(
  state: RoundRotation,
  preferred?: string,
  concept?: string | null,
  rng: Random = random
): { state: RoundRotation; offer: RoundOffer } {
  if (
    state.offer &&
    (!preferred || state.offer.roundId === preferred) &&
    (preferred || state.offer.roundId !== state.lastFamily)
  )
    return { state, offer: state.offer }
  const next = structuredClone(state)
  if (!next.families.some((id) => id !== next.lastFamily))
    next.families = shuffled(
      roundPath.map((r) => r.id),
      rng
    )
  const available = next.families.filter((id) => id !== next.lastFamily)
  const focused = concept
    ? available.filter((id) =>
        (
          roundPath.find((r) => r.id === id)!.concepts as readonly string[]
        ).includes(concept)
      )
    : []
  const roundId =
    preferred && roundPath.some((r) => r.id === preferred)
      ? preferred
      : (focused[0] ?? available[0]!)
  const deck = next.variants[roundId]!
  if (!deck.remaining.length) deck.remaining = shuffled(roundVariantIds, rng)
  if (deck.remaining[0] === deck.last && deck.remaining.length > 1) {
    const index = deck.remaining.findIndex((v) => v !== deck.last)
    ;[deck.remaining[0], deck.remaining[index]] = [
      deck.remaining[index]!,
      deck.remaining[0]!,
    ]
  }
  next.offer = {
    id: crypto.randomUUID(),
    roundId,
    variantId: deck.remaining[0]!,
  }
  return { state: next, offer: next.offer }
}
function completions(): CompletedEncounter[] {
  const values = new Map<string, CompletedEncounter>()
  for (const a of readAttempts(learningStorage.getItem(historyKey))) {
    if (
      a.kind !== 'rapid-round' ||
      !a.completedAt ||
      !roundPath.some((r) => r.id === a.contentId)
    )
      continue
    values.set(a.id.replace(/^rapid-round:/, ''), {
      id: a.id.replace(/^rapid-round:/, ''),
      roundId: a.contentId,
      variantId: a.variantId ?? 'v01',
      completedAt: a.completedAt,
    })
  }
  try {
    const records = JSON.parse(learningStorage.getItem(sessionsKey) ?? '[]')
    if (Array.isArray(records) && records.length <= 100)
      for (const s of records)
        if (
          s?.complete === true &&
          Array.isArray(s.answers) &&
          s.answers.length === 4 &&
          typeof s.id === 'string' &&
          roundPath.some((r) => r.id === s.roundId) &&
          roundVariantIds.includes(s.variantId ?? 'v01') &&
          Number.isFinite(Date.parse(s.completedAt ?? s.updatedAt))
        )
          values.set(s.id, {
            id: s.id,
            roundId: s.roundId,
            variantId: s.variantId ?? 'v01',
            completedAt: s.completedAt ?? s.updatedAt,
          })
  } catch {}
  return [...values.values()].sort(
    (a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt)
  )
}
function save(state: RoundRotation) {
  const raw = JSON.stringify(state)
  if (learningStorage.getItem(ROUND_ROTATION_KEY) !== raw)
    learningStorage.setItem(ROUND_ROTATION_KEY, raw)
}
export function reserveRoundOffer(preferred?: string, concept?: string | null) {
  let state = readRoundRotation(learningStorage.getItem(ROUND_ROTATION_KEY))
  for (const event of completions()) state = finishRotation(state, event)
  const result = dealRound(state, preferred, concept)
  save(result.state)
  return result.offer
}
export function registerRoundStart(session: {
  id: string
  roundId: string
  variantId: RoundVariantId
}) {
  const state = readRoundRotation(learningStorage.getItem(ROUND_ROTATION_KEY))
  state.active = {
    sessionId: session.id,
    roundId: session.roundId,
    variantId: session.variantId,
  }
  // A manually chosen presentation is explicit; automatic draws still use the bag.
  state.offer = null
  save(state)
}
export function recordRotationCompletion(event: CompletedEncounter) {
  const state = readRoundRotation(learningStorage.getItem(ROUND_ROTATION_KEY))
  const next = finishRotation(state, event)
  if (next !== state) save(next)
}
export function drawChallenge(roundId: string, ids: string[]) {
  if (!ids.length || !roundPath.some((r) => r.id === roundId))
    throw Error('Unknown challenge bank')
  const state = readRoundRotation(learningStorage.getItem(ROUND_ROTATION_KEY)),
    deck = state.challengeDeck[roundId] ?? { remaining: [], last: null }
  deck.remaining = deck.remaining.filter((id) => ids.includes(id))
  if (!deck.remaining.length) deck.remaining = shuffled(ids)
  if (deck.remaining[0] === deck.last && deck.remaining.length > 1)
    [deck.remaining[0], deck.remaining[1]] = [
      deck.remaining[1]!,
      deck.remaining[0]!,
    ]
  const id = deck.remaining.shift()!
  deck.last = id
  state.challengeDeck[roundId] = deck
  save(state)
  return id
}
