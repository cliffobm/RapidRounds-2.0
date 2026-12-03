import { describe, expect, it, beforeEach } from 'vitest'
import {
  getRapidRound,
  rapidRounds,
  rapidRoundRevision,
  firstRapidRoundRevision,
  orderRoundOptions,
  rotateRoundOptions,
} from './rapid-rounds'
import {
  createRoundSession,
  submitRoundChoice,
  readRoundSessions,
  rapidRoundAttempt,
  restoreCompletedRoundAttempt,
} from './rapid-round-session'
import { nextRoundTarget } from './rapid-round-path'
import { recordRoundCompletion, ROUND_COMPLETIONS_KEY } from './round-history'
import { learningStorage, setLearnerScope } from './storage'
import { checkpointDecision, checkpointHash } from './sync-checkpoint'
beforeEach(() => {
  setLearnerScope(null)
  localStorage.clear()
})
describe('revised clinical reasoning encounters', () => {
  it('varies authored matrix patterns while keeping the original revision exact', () => {
    const matrices = rapidRounds
      .flatMap((r) => r.steps)
      .filter((p) => p.format === 'matrix')
    expect(
      new Set(matrices.map((m) => m.rows.filter((r) => r.urgent).length)).size
    ).toBeGreaterThan(1)
    const id = 'the-target-is-not-the-whole-story'
    expect(getRapidRound(id, firstRapidRoundRevision)!.steps[3]!.format).toBe(
      'matrix'
    )
    const old = getRapidRound(id, firstRapidRoundRevision)!.steps[3]!,
      current = getRapidRound(id)!.steps[3]!
    if (old.format !== 'matrix' || current.format !== 'matrix')
      throw Error('Matrix expected')
    expect(old.rows.filter((r) => r.urgent)).toHaveLength(3)
    expect(current.rows.filter((r) => r.urgent)).toHaveLength(2)
    const session = createRoundSession(
      id,
      'independent',
      null,
      firstRapidRoundRevision
    )
    expect(readRoundSessions(JSON.stringify([session]))[0]?.revision).toBe(
      firstRapidRoundRevision
    )
  })
  it('shuffles independently and reproducibly beyond cyclic rotations while preserving legacy option order', () => {
    const options = ['a', 'b', 'c', 'd'],
      orders = new Set(
        Array.from({ length: 100 }, (_, i) =>
          orderRoundOptions(options, `question-${i}`).join('')
        )
      )
    expect(orders.size).toBeGreaterThan(12)
    expect(orderRoundOptions(options, 'saved-seed')).toEqual(
      orderRoundOptions(options, 'saved-seed')
    )
    expect(
      orderRoundOptions(options, 'saved-seed', firstRapidRoundRevision)
    ).toEqual(rotateRoundOptions(options, 'saved-seed'))
    expect(options).toEqual(['a', 'b', 'c', 'd'])
  })
  it('provides physiology-to-decision teaching and genuinely different authored counterfactuals for every encounter', () => {
    for (const round of rapidRounds) {
      expect(round.summary?.baseline.length).toBeGreaterThanOrEqual(3)
      expect(round.workshop?.alternatives.map((a) => a.effect).sort()).toEqual([
        'challenges',
        'supports',
      ])
      for (const item of round.steps) {
        expect(item.concept).toBeTruthy()
        for (const value of Object.values(item.trace!))
          expect(value.length).toBeGreaterThan(30)
      }
    }
  })
  it('links a ventilation miss to a contrasting medication patient instead of the next catalog entry', () => {
    const round = getRapidRound('the-target-is-not-the-whole-story')!
    let session = createRoundSession(round.id, 'independent')
    for (const prompt of round.steps)
      session = submitRoundChoice({
        ...session,
        selected:
          prompt.format === 'choice'
            ? [prompt.id === 'target-2' ? '1' : prompt.correct]
            : prompt.rows.map(
                (r) => `${r.id}:${r.urgent ? 'urgent' : 'monitor'}`
              ),
      })
    const attempt = rapidRoundAttempt(session)
    const restored = restoreCompletedRoundAttempt(attempt)!
    expect(restored.id).toBe(session.id)
    expect(restored.answers).toEqual(session.answers)
    expect(restored.revision).toBe(session.revision)
    expect(nextRoundTarget([attempt], round.id).round.id).toBe(
      'comfortable-or-too-sedated'
    )
    expect(nextRoundTarget([attempt], round.id).concept).toBe('ventilation')
    expect(attempt.revision).toBe(rapidRoundRevision)
    expect(
      rapidRoundAttempt({
        ...session,
        workshopText: 'Later writing',
        updatedAt: '2026-12-04T00:00:00.000Z',
      }).completedAt
    ).toBe(attempt.completedAt)
    recordRoundCompletion(session)
    expect(
      JSON.parse(learningStorage.getItem(ROUND_COMPLETIONS_KEY)!)
    ).toContain(round.id)
  })
  it('distinguishes pending device changes, remote-only changes, and genuine checkpoint conflicts', () => {
    const receipt = { version: 2, hash: checkpointHash('{"index":1}') }
    expect(checkpointDecision(null, '{"index":2}', 3)).toBe('account')
    expect(checkpointDecision('{"index":2}', '{"index":1}', 2, receipt)).toBe(
      'device'
    )
    expect(checkpointDecision('{"index":1}', '{"index":2}', 3, receipt)).toBe(
      'account'
    )
    expect(checkpointDecision('{"index":2}', '{"index":3}', 3, receipt)).toBe(
      'conflict'
    )
  })
})
