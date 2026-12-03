import { beforeEach, describe, expect, it } from 'vitest'
import {
  allRapidRoundVariants,
  rapidRounds,
  rapidRoundBlueprint,
  roundVariantIds,
  rapidRoundRevision,
  previousRapidRoundRevision,
  firstRapidRoundRevision,
  getRapidRound,
  gradeRoundPrompt,
  roundSelectionReady,
  roundReviewReference,
  type RoundPrompt,
} from './rapid-rounds'
import { roundChallenges } from './round-challenges'
import { rapidRoundsV2 } from './rapid-rounds-content.v2'
import {
  createRoundSession,
  nextRoundPrompt,
  submitRoundChoice,
  readRoundSessions,
  rapidRoundAttempt,
  restoreCompletedRoundAttempt,
} from './rapid-round-session'
import { setLearnerScope } from './storage'
import { saveRoundCheckpoint, ROUND_SESSIONS_KEY } from './round-history'
import { historyKey, readAttempts } from './attempt-history'
const correct = (p: RoundPrompt) =>
  p.format === 'choice'
    ? [p.correct]
    : p.rows.map((r) => `${r.id}:${r.urgent ? 'urgent' : 'monitor'}`)
beforeEach(() => {
  setLearnerScope(null)
  localStorage.clear()
})
describe('parallel patient presentations', () => {
  it('provides 100 genuinely different clinical presentations and the same blueprint in each parallel form', () => {
    expect(allRapidRoundVariants).toHaveLength(100)
    expect(
      new Set(allRapidRoundVariants.flatMap((r) => r.steps.map((p) => p.id)))
        .size
    ).toBe(400)
    for (const id of roundVariantIds) {
      const b = rapidRoundBlueprint(id)
      expect(b.total).toBe(40)
      expect(b.bankTotal).toBe(400)
      expect(b.challengeCount).toBe(20)
      expect(b.categories.every((c) => c.actual === c.target)).toBe(true)
      expect(b.cognition.every((c) => c.actual === c.target)).toBe(true)
      expect(b.formats).toEqual({ choice: 32, matrix: 8 })
      expect(b.prerequisites).toBe(6)
      expect(b.skills.reduce((n, s) => n + s.actual, 0)).toBe(34)
    }
    for (const family of rapidRounds) {
      const versions = allRapidRoundVariants.filter((r) => r.id === family.id)
      // Exclude patient names: variation must change actual clinical information.
      const names = versions.map((r) => r.patient.split(' · ')[0]!)
      const normalize = (s: string) =>
        names.reduce((v, name) => v.split(name).join('Patient'), s)
      expect(
        new Set(
          versions.map((r) =>
            normalize(
              r.steps
                .map(
                  (p) =>
                    p.update +
                    (p.format === 'matrix'
                      ? p.rows.map((row) => row.text).join(' ')
                      : '')
                )
                .join(' ')
            )
          )
        ).size
      ).toBe(10)
    }
  })
  it('has valid keys, complete reasoning and all-row grading for every authored item', () => {
    for (const r of allRapidRoundVariants)
      for (const p of r.steps) {
        expect(p.outcome.length).toBeGreaterThan(20)
        expect(p.update.length).toBeGreaterThan(30)
        expect(p.mechanism.length).toBeGreaterThan(70)
        expect(Object.values(p.trace!).every((v) => v.length > 25)).toBe(true)
        expect(roundSelectionReady(p, correct(p))).toBe(true)
        expect(gradeRoundPrompt(p, correct(p))).toBe(1)
        if (p.format === 'choice') {
          expect(p.options).toHaveLength(4)
          expect(new Set(p.options.map((o) => o.id)).size).toBe(4)
          expect(new Set(p.options.map((o) => o.text)).size).toBe(4)
          expect(p.options.every((o) => o.explanation.length > 25)).toBe(true)
          for (const o of p.options.filter((o) => o.id !== p.correct))
            expect(gradeRoundPrompt(p, [o.id])).toBe(0)
        } else {
          expect(p.rows).toHaveLength(4)
          const partial = correct(p)
          partial[0] = `0:${p.rows[0]!.urgent ? 'monitor' : 'urgent'}`
          expect(gradeRoundPrompt(p, partial)).toBe(0.75)
          expect(roundSelectionReady(p, correct(p).slice(1))).toBe(false)
        }
      }
    // Include genuinely stable patterns rather than forcing an urgent row.
    expect(
      allRapidRoundVariants.some((r) =>
        r.steps.some(
          (p) => p.format === 'matrix' && p.rows.every((row) => !row.urgent)
        )
      )
    ).toBe(true)
  })
  it('completes, saves and reconstructs every version without changing the original selected IDs', () => {
    for (const r of allRapidRoundVariants) {
      let s = createRoundSession(
        r.id,
        'independent',
        null,
        rapidRoundRevision,
        r.variantId!
      )
      for (const p of r.steps)
        s = submitRoundChoice({ ...s, selected: correct(p) })
      expect(s.complete).toBe(true)
      const read = readRoundSessions(JSON.stringify([s]))[0]!
      expect(read.variantId).toBe(r.variantId)
      expect(rapidRoundAttempt(s).credit).toEqual({ earned: 4, possible: 4 })
      const restored = restoreCompletedRoundAttempt(rapidRoundAttempt(s))!
      expect(restored.id).toBe(s.id)
      expect(restored.answers).toEqual(s.answers)
      expect(restored.variantId).toBe(r.variantId)
    }
  })
  it('preserves both earlier banks and never substitutes a variant or key for an unavailable version', () => {
    for (const r of rapidRoundsV2)
      expect(getRapidRound(r.id, previousRapidRoundRevision)).toEqual(r)
    const id = rapidRounds[0]!.id
    expect(getRapidRound(id, firstRapidRoundRevision, 'v02')).toBeUndefined()
    expect(getRapidRound(id, previousRapidRoundRevision, 'v02')).toBeUndefined()
    expect(getRapidRound(id, rapidRoundRevision, 'v11')).toBeUndefined()
    expect(getRapidRound(`${id}:v03`)).toEqual(
      getRapidRound(id, rapidRoundRevision, 'v03')
    )
    expect(roundReviewReference(id, rapidRoundRevision, 'v02')).toBe(
      `${id}:v02`
    )
    expect(roundReviewReference(id, previousRapidRoundRevision)).toBe(id)
    const older = createRoundSession(
      id,
      'guided',
      null,
      previousRapidRoundRevision
    )
    const { variantId, ...withoutVersion } = older
    expect(
      readRoundSessions(JSON.stringify([withoutVersion]))[0]!.variantId
    ).toBe('v01')
    expect(
      readRoundSessions(JSON.stringify([{ ...older, variantId: 'v02' }]))
    ).toEqual([])
  })
  it('keeps twenty self-contained challenges outside core blueprint credit and saves a retry without replacing the first choice', () => {
    expect(roundChallenges).toHaveLength(20)
    expect(new Set(roundChallenges.map((c) => c.id)).size).toBe(20)
    for (const r of rapidRounds)
      expect(roundChallenges.filter((c) => c.roundId === r.id)).toHaveLength(2)
    for (const c of roundChallenges) {
      expect(c.difficulty).toBe('challenge')
      expect(c.update.length).toBeGreaterThan(100)
      expect(c.options).toHaveLength(4)
      expect(c.options.every((o) => o.explanation.length > 30)).toBe(true)
      expect(gradeRoundPrompt(c, [c.correct])).toBe(1)
    }
    const r = rapidRounds[0]!,
      challenge = roundChallenges.find((c) => c.roundId === r.id)!
    let s = createRoundSession(r.id, 'independent')
    for (const p of r.steps)
      s = submitRoundChoice({ ...s, selected: correct(p) })
    saveRoundCheckpoint(s)
    const original = readAttempts(localStorage.getItem(historyKey))[0]!
    const first = challenge.options.find((o) => o.id !== challenge.correct)!.id
    s = {
      ...s,
      challengeId: challenge.id,
      challengeSelected: first,
      challengeFirst: first,
      challengeChecked: true,
    }
    saveRoundCheckpoint(s)
    const retry = {
      ...s,
      challengeSelected: challenge.correct,
      challengeChecked: true,
    }
    saveRoundCheckpoint(retry)
    expect(
      readRoundSessions(localStorage.getItem(ROUND_SESSIONS_KEY))[0]!
        .challengeFirst
    ).toBe(first)
    expect(readAttempts(localStorage.getItem(historyKey))[0]).toEqual(original)
    expect(
      readRoundSessions(JSON.stringify([{ ...retry, challengeId: 'forged' }]))
    ).toEqual([])
  })
})
