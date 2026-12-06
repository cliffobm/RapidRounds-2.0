import { describe, expect, it } from 'vitest'
import { educationalQualityInventory } from './educational-quality-inventory'
import { allRapidRoundVariants } from '../lib/learning/rapid-rounds'
import { roundChallenges } from '../lib/learning/round-challenges'

describe('unified review question inventory', () => {
  it('covers every core decision in all 100 authored presentations with the visible baseline and current update', () => {
    const inventory = educationalQualityInventory()
    const core = inventory.filter((item) => item.surface === 'blueprint-round')
    expect(allRapidRoundVariants).toHaveLength(100)
    expect(core).toHaveLength(400)
    for (const round of allRapidRoundVariants)
      for (const step of round.steps) {
        const item = core.find(
          (entry) => entry.id === `${round.id}/${step.id}`
        )!
        expect(item, `${round.id}/${step.id}`).toBeDefined()
        expect(item.context).toContain(step.update)
        for (const baseline of round.summary?.baseline ?? [])
          expect(item.context).toContain(`${baseline.label}: ${baseline.value}`)
        expect(item.prompt).toBe(step.prompt)
        expect(item.correct).toEqual(
          step.format === 'choice'
            ? [step.correct]
            : step.rows.filter((row) => row.urgent).map((row) => row.id)
        )
      }
  })

  it('counts the 20 self-contained shared challenges once instead of multiplying them by 100 presentations', () => {
    const challenges = educationalQualityInventory().filter(
      (item) => item.surface === 'round-challenge'
    )
    expect(roundChallenges).toHaveLength(20)
    expect(challenges).toHaveLength(20)
    for (const challenge of roundChallenges) {
      const [item, ...duplicates] = challenges.filter(
        (entry) => entry.id === challenge.id
      )
      expect(duplicates).toHaveLength(0)
      expect(item!.context).toBe(challenge.update)
      expect(item!.correct).toEqual([challenge.correct])
    }
  })

  it('inventories actual workshop alternatives and omits legacy clue questions hidden by the current renderer', () => {
    const inventory = educationalQualityInventory()
    const workshops = inventory.filter(
      (item) => item.surface === 'blueprint-workshop'
    )
    const expected = allRapidRoundVariants.reduce(
      (sum, round) => sum + (round.workshop?.alternatives.length ?? 0),
      0
    )
    expect(expected).toBe(200)
    expect(workshops).toHaveLength(expected)
    expect(inventory.some((item) => item.surface === 'blueprint-clue')).toBe(
      false
    )
    for (const round of allRapidRoundVariants)
      for (const alternative of round.workshop?.alternatives ?? []) {
        const item = workshops.find(
          (entry) =>
            entry.id ===
            `${round.id}/${round.variantId}/workshop/${alternative.id}`
        )!
        expect(item.context).toContain(round.workshop!.hypothesis)
        expect(item.context).toContain(alternative.update)
        expect(item.correct).toEqual([alternative.effect])
      }
    expect(
      new Set(inventory.map((item) => `${item.surface}:${item.id}`)).size
    ).toBe(inventory.length)
  })
})
