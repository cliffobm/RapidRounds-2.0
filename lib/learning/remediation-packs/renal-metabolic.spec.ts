import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contentRevision } from '../sessions'
import { pillars } from '../pillars'
import { renalMetabolicRemediationPack as pack } from './renal-metabolic'

// Authoring-contract checks, not clinical-quality or psychometric validators.
// The source record contains the actual item-by-item editorial audit.
describe('renal and metabolic remediation content contract', () => {
  it('preserves item identities and the revision-bound nine-item review sequence', () => {
    expect(pack.id).toBe('renal-metabolic')
    expect(pack.practiceCollectionId).toBe('renal-metabolic')
    expect(pack.reviewStatus).toBe('educational-draft')
    expect(pack.revision).toBe(`renal-review-1:${contentRevision(pack.steps)}`)
    expect(pack.steps.map((step) => step.id)).toEqual([
      'renal-review-output-trend',
      'renal-review-baseline-creatinine',
      'renal-review-losses-and-edema',
      'renal-review-potassium-sample',
      'renal-review-potassium-ecg',
      'renal-review-acid-base-reassessment',
      'renal-review-transfer-congestion',
      'renal-review-transfer-medicines',
      'renal-review-delayed-new-patient',
    ])
    expect(pack.steps.map((step) => step.phase)).toEqual([
      'diagnostic',
      'diagnostic',
      'focused',
      'focused',
      'priority',
      'priority',
      'transfer',
      'transfer',
      'recheck',
    ])
    expect(new Set(pack.steps.map((step) => step.id)).size).toBe(
      pack.steps.length
    )
  })

  it('has distinct options, a valid key and complete display metadata for every item', () => {
    const skillIds = new Set(pillars.map((pillar) => pillar.id))
    for (const step of pack.steps) {
      expect(step.topicId).toBe(pack.id)
      expect(skillIds.has(step.skill)).toBe(true)
      expect(['foundation', 'challenge', 'advanced']).toContain(step.level)
      expect(step.options.map((option) => option.id)).toEqual([
        'A',
        'B',
        'C',
        'D',
      ])
      expect(
        new Set(step.options.map((option) => option.text.trim().toLowerCase()))
          .size
      ).toBe(4)
      expect(
        step.options.filter((option) => option.id === step.correct)
      ).toHaveLength(1)
      expect(step.context.trim()).not.toBe('')
      expect(step.prompt.trim()).not.toBe('')
      expect(step.takeaway.trim()).not.toBe('')
      expect(
        step.options.every((option) => option.explanation.trim() !== '')
      ).toBe(true)
    }
  })

  it('documents every cited source identifier in the pack review record', () => {
    const record = readFileSync(
      resolve(process.cwd(), 'cjis/RENAL-METABOLIC-REMEDIATION-SOURCES.md'),
      'utf8'
    )
    for (const step of pack.steps) {
      expect(step.sources.length).toBeGreaterThan(0)
      for (const source of step.sources)
        expect(record).toContain(`\`${source}\``)
    }
  })
})
