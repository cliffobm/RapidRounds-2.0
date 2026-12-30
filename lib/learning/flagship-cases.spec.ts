import { describe, expect, it } from 'vitest'
import { flagshipCaseChallenges, resolveClinicalCase } from './case-room'
import { assessmentSafetyCases } from './clinical-cases/case-room-assessment-safety-pack'
import { cardiopulmonaryCases } from './clinical-cases/case-room-cardiopulmonary-pack'
import {
  clinicalCaseSessionId,
  clinicalCaseSessionSchema,
  newClinicalCaseSession,
} from './clinical-case-session'
import {
  availablePoints,
  caseCredit,
  scoreCaseItem,
  type CaseItem,
} from './clinical-case-types'

const perfect = (item: CaseItem): string[] =>
  item.format === 'plan'
    ? item.examples[0]!
    : item.format === 'matrix'
      ? item.rows.map((row) => `${row.id}:${row.correct}`)
      : item.format === 'single'
        ? [item.correct]
        : item.correct

describe('flagship Case Challenge continuity and decision credit', () => {
  it('adds independent identities without repointing either published case family or its storage key', () => {
    const originals = [
      assessmentSafetyCases.find(
        (story) => story.sourceCaseId === 'kidney-trend'
      )!,
      cardiopulmonaryCases.find(
        (story) => story.sourceCaseId === 'respiratory-change'
      )!,
    ]
    originals.forEach((old, index) => {
      const rebuilt = flagshipCaseChallenges[index]!
      expect(resolveClinicalCase(old.id, old.revision)).toBe(old)
      expect(resolveClinicalCase(rebuilt.id, rebuilt.revision)).toBe(rebuilt)
      expect(clinicalCaseSessionId(rebuilt)).not.toBe(
        clinicalCaseSessionId(old)
      )
      const previousIds = new Set(
        old.variants.flatMap((path) => path.items.map((item) => item.id))
      )
      expect(
        rebuilt.variants
          .flatMap((path) => path.items.map((item) => item.id))
          .filter((id) => previousIds.has(id))
      ).toEqual([])
    })
  })

  for (const story of flagshipCaseChallenges)
    for (const path of story.variants) {
      it(`${story.id}/${path.id}: resumes an embedded challenge and scores decisions independently of response format`, () => {
        const index = path.items.findIndex((item) => item.challenge)
        expect(index).toBeGreaterThanOrEqual(6)
        expect(
          path.items.filter((item) => item.challenge).length
        ).toBeGreaterThanOrEqual(3)
        const selected = perfect(path.items[index]!)
        const session = {
          ...newClinicalCaseSession(path.id),
          started: true,
          index,
          answers: path.items.slice(0, index).map(perfect),
          selected,
        }
        expect(
          clinicalCaseSessionSchema(story).safeParse(
            JSON.parse(JSON.stringify(session))
          ).success
        ).toBe(true)
        const answers = path.items.map(perfect)
        expect(caseCredit(story, path.items, answers)).toEqual({
          earned: 12,
          possible: 12,
        })
        const last = path.items[11]!
        if (last.format !== 'plan')
          throw Error('The final task must construct a handoff')
        const invalid = last.slots.map(
          (part) =>
            `${part.id}:${part.options.find((choice) => !part.accepted.includes(choice.id))!.id}`
        )
        expect(scoreCaseItem(last, invalid)).toBe(0)
        const changed = answers.map((answer) => [...answer])
        const first = last.slots[0]!
        changed[11] = [
          ...answers[11]!.filter((value) => !value.startsWith(first.id + ':')),
          `${first.id}:${first.options.find((choice) => !first.accepted.includes(choice.id))!.id}`,
        ]
        const credit = caseCredit(story, path.items, changed)
        expect(credit.earned).toBeGreaterThan(11)
        expect(credit.earned).toBeLessThan(12)
        expect(scoreCaseItem(last, changed[11]!)).toBe(
          availablePoints(last) - 1
        )
      })
    }
})
