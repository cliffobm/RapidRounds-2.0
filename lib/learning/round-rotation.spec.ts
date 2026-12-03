import { beforeEach, describe, expect, it } from 'vitest'
import {
  dealRound,
  finishRotation,
  newRoundRotation,
  readRoundRotation,
  reserveRoundOffer,
  registerRoundStart,
  recordRotationCompletion,
  drawChallenge,
  ROUND_ROTATION_KEY,
} from './round-rotation'
import { roundPath } from './rapid-round-path'
import { learnerStorage, setLearnerScope, isLearningRecordKey } from './storage'

// A reproducible stream exercises actual shuffled bags, including refills.
const rng = () => {
  let seed = 719
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
}
beforeEach(() => {
  setLearnerScope(null)
  localStorage.clear()
})
describe('saved patient selection', () => {
  it('visits every family per bag and all ten presentations before reusing one, without boundary repeats', () => {
    const random = rng()
    let state = newRoundRotation(random),
      lastFamily = ''
    const versions = new Map<string, string[]>(),
      families: string[] = []
    for (let n = 0; n < 210; n++) {
      const dealt = dealRound(
        state,
        undefined,
        n % 2 ? 'ventilation' : undefined,
        random
      )
      const { roundId, variantId } = dealt.offer
      expect(roundId).not.toBe(lastFamily)
      lastFamily = roundId
      families.push(roundId)
      const seen = versions.get(roundId) ?? []
      if (seen.length) expect(variantId).not.toBe(seen.at(-1))
      seen.push(variantId)
      versions.set(roundId, seen)
      state = finishRotation(dealt.state, {
        id: `completion-${n}`,
        roundId,
        variantId,
        completedAt: new Date(1800000000000 + n * 1000).toISOString(),
      })
      // Reload between every draw, rather than relying on an in-memory queue.
      state = readRoundRotation(JSON.stringify(state), random)
    }
    for (let i = 0; i < families.length; i += 10)
      expect(new Set(families.slice(i, i + 10)).size).toBe(10)
    for (const seen of versions.values())
      for (let i = 0; i + 10 <= seen.length; i += 10)
        expect(new Set(seen.slice(i, i + 10)).size).toBe(10)
  })
  it('keeps a pending offer stable across visits without consuming a presentation', () => {
    const initial = newRoundRotation(rng()),
      first = dealRound(initial)
    const before = JSON.stringify(first.state.variants)
    for (let i = 0; i < 20; i++) {
      const next = dealRound(readRoundRotation(JSON.stringify(first.state)))
      expect(next.offer).toEqual(first.offer)
      expect(JSON.stringify(next.state.variants)).toBe(before)
    }
    expect(initial.offer).toBeNull()
    expect(first.state.families).toEqual(initial.families)
  })
  it('invalidates a stale offer from another page when that scenario family finishes', () => {
    const dealt = dealRound(newRoundRotation(rng()))
    const pending = {
      ...dealt.offer,
      variantId:
        dealt.offer.variantId === 'v01' ? ('v02' as const) : ('v01' as const),
    }
    const done = finishRotation(
      { ...dealt.state, offer: pending },
      {
        ...dealt.offer,
        id: crypto.randomUUID(),
        completedAt: '2026-12-03T20:00:00.000Z',
      }
    )
    expect(done.offer).toBeNull()
    const stale = { ...done, offer: pending }
    expect(dealRound(stale).offer.roundId).not.toBe(dealt.offer.roundId)
    // An explicit family choice remains available after automatic selection.
    expect(dealRound(stale, pending.roundId).offer.roundId).toBe(
      pending.roundId
    )
  })
  it('consumes a completion once and does not rewind the current bag for imported older history', () => {
    const dealt = dealRound(newRoundRotation(rng()))
    const event = {
      ...dealt.offer,
      id: crypto.randomUUID(),
      completedAt: '2026-12-03T20:00:00.000Z',
    }
    const done = finishRotation(dealt.state, event)
    expect(finishRotation(done, event)).toBe(done)
    expect(done.variants[event.roundId]!.remaining).not.toContain(
      event.variantId
    )
    const older = finishRotation(done, {
      ...event,
      id: crypto.randomUUID(),
      roundId: roundPath.find((r) => r.id !== event.roundId)!.id,
      completedAt: '2026-12-02T20:00:00.000Z',
    })
    expect(older.families).toEqual(done.families)
    expect(older.variants).toEqual(done.variants)
    expect(older.lastFamily).toBe(done.lastFamily)
  })
  it('keeps learner queues isolated, synchronized as ordinary learning records, and advances only on completion', () => {
    expect(isLearningRecordKey(ROUND_ROTATION_KEY)).toBe(true)
    setLearnerScope('learner-a')
    const offer = reserveRoundOffer(),
      id = crypto.randomUUID()
    registerRoundStart({ ...offer, id })
    const a = readRoundRotation(
      learnerStorage('learner-a').getItem(ROUND_ROTATION_KEY)
    )
    expect(a.active?.sessionId).toBe(id)
    expect(a.variants[offer.roundId]!.remaining).toContain(offer.variantId)
    setLearnerScope('learner-b')
    reserveRoundOffer()
    expect(
      readRoundRotation(learnerStorage('learner-b').getItem(ROUND_ROTATION_KEY))
        .active
    ).toBeNull()
    expect(
      readRoundRotation(learnerStorage('learner-a').getItem(ROUND_ROTATION_KEY))
    ).toEqual(a)
    setLearnerScope('learner-a')
    recordRotationCompletion({
      ...offer,
      id,
      completedAt: '2026-12-03T20:00:00.000Z',
    })
    expect(reserveRoundOffer().roundId).not.toBe(offer.roundId)
  })
  it('uses separate challenge bags without changing the core offer, and recovers from malformed queues', () => {
    const family = roundPath[0]!.id,
      offer = reserveRoundOffer(),
      seen: string[] = []
    for (let n = 0; n < 20; n++)
      seen.push(drawChallenge(family, ['bonus-a', 'bonus-b']))
    for (let n = 1; n < seen.length; n++) expect(seen[n]).not.toBe(seen[n - 1])
    expect(reserveRoundOffer()).toEqual(offer)
    const bad = newRoundRotation()
    bad.families = [family, family]
    expect(readRoundRotation(JSON.stringify(bad)).families).toHaveLength(10)
    expect(readRoundRotation('invalid').families).toHaveLength(10)
    expect(() => drawChallenge('unknown', ['x'])).toThrow()
  })
})
