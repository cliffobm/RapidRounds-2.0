import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contentRevision } from './sessions'
import { pillars } from './pillars'
import { medicationRemediationPack as pack } from './remediation'

// These checks cover the authoring contract. Clinical accuracy, ambiguity and
// distractor quality are reviewed in cjis/MEDICATION-REMEDIATION-SOURCES.md;
// passing tests cannot establish clinical approval or psychometric performance.
describe('medication remediation content contract', () => {
  it('preserves item identities, review phases and a revision bound to the actual definitions', () => {
    expect(pack.id).toBe('medication-safety')
    expect(pack.reviewStatus).toBe('educational-draft')
    expect(pack.revision).toBe(`med-review-1:${contentRevision(pack.steps)}`)
    expect(pack.steps.map((step) => step.id)).toEqual([
      'med-review-breathing-change',
      'med-review-kidney-change',
      'med-review-oxygen-ventilation',
      'med-review-regimen-reassessment',
      'med-review-rescue-priority',
      'med-review-recurrent-sedation',
      'med-review-transfer-sedatives',
      'med-review-transfer-plan',
      'med-review-delayed-new-patient',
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
  })

  it('has one valid answer key, distinct options and complete display metadata for each item', () => {
    const skillIds = new Set(pillars.map((pillar) => pillar.id))
    expect(new Set(pack.steps.map((step) => step.id)).size).toBe(
      pack.steps.length
    )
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

  it('documents each cited source identifier in the medication review record', () => {
    const record = readFileSync(
      resolve(process.cwd(), 'cjis/MEDICATION-REMEDIATION-SOURCES.md'),
      'utf8'
    )
    for (const step of pack.steps) {
      expect(step.sources.length).toBeGreaterThan(0)
      for (const source of step.sources)
        expect(record).toContain(`\`${source}\``)
    }
  })
})
