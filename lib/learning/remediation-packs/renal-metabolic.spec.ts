import { describe, expect, it } from 'vitest'
import { contentRevision } from '../sessions'
import { pillars } from '../pillars'
import { renalMetabolicRemediationPack as pack } from './renal-metabolic'

const find = (id: string) => pack.steps.find((step) => step.id === id)!
const response = (id: string) => {
  const step = find(id)
  return step.options.find((option) => option.id === step.correct)!
}

describe('renal and metabolic remediation content', () => {
  it('has a revision-bound nine-item progression with a distinct later recheck', () => {
    expect(pack.id).toBe('renal-metabolic')
    expect(pack.practiceCollectionId).toBe('renal-metabolic')
    expect(pack.reviewStatus).toBe('educational-draft')
    expect(pack.revision).toBe(`renal-review-1:${contentRevision(pack.steps)}`)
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
    expect(pack.steps.slice(0, 2).map((step) => step.level)).toEqual([
      'foundation',
      'foundation',
    ])
    expect(
      pack.steps.slice(6, 8).every((step) => step.level === 'advanced')
    ).toBe(true)
    expect(new Set(pack.steps.map((step) => step.id)).size).toBe(9)
    expect(new Set(pack.steps.map((step) => step.prompt)).size).toBe(9)
    expect(new Set(pack.steps.map((step) => step.context)).size).toBe(9)
    expect(pack.steps.at(-1)!.context).toContain('Cameron')
    expect(
      pack.steps.slice(0, -1).every((step) => !step.context.includes('Cameron'))
    ).toBe(true)
  })

  it('keeps answer keys unambiguous and every option explainable with a source-backed rationale', () => {
    const knownSources = new Set([
      'nice-aki-detection',
      'nice-fluid-assessment',
      'nice-fluid-reassessment',
      'nice-aki-escalation',
      'nice-aki-medicines',
      'ukka-laboratory',
      'ukka-ecg-risk',
      'ukka-escalation',
      'ukka-medication-review',
      'ukka-aki-medicines',
    ])
    const skillIds = new Set(pillars.map((pillar) => pillar.id))
    for (const step of pack.steps) {
      expect(step.topicId).toBe(pack.id)
      expect(skillIds.has(step.skill)).toBe(true)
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
      expect(
        step.options.every((option) => option.explanation.length > 40)
      ).toBe(true)
      expect(step.takeaway.length).toBeGreaterThan(50)
      expect(step.sources.length).toBeGreaterThan(0)
      expect(step.sources.every((source) => knownSources.has(source))).toBe(
        true
      )
    }
    expect(new Set(pack.steps.map((step) => step.skill)).size).toBe(6)
    for (const key of ['A', 'B', 'C', 'D']) {
      expect(
        pack.steps.filter((step) => step.correct === key).length
      ).toBeGreaterThanOrEqual(2)
    }
  })

  it('pairs uncertain potassium sampling with current assessment rather than relying on appearance', () => {
    const result = response('renal-review-potassium-sample')
    expect(result.text).toMatch(/ECG assessment.*repeat sample/)
    expect(find('renal-review-potassium-sample').context).toMatch(/hemolysis/)
    const later = response('renal-review-delayed-new-patient')
    expect(later.text).toMatch(/current ECG assessment/)
    expect(find('renal-review-delayed-new-patient').context).toMatch(
      /Yesterday’s ECG/
    )
  })

  it('requires a current team assessment for fluid intolerance and medication changes', () => {
    expect(response('renal-review-transfer-congestion').text).toMatch(
      /pausing.*urgent bedside review/
    )
    expect(response('renal-review-transfer-medicines').text).toMatch(
      /temporary holds or adjustments.*monitoring and restart/
    )
    expect(response('renal-review-potassium-ecg').text).toMatch(
      /urgent bedside help.*protocol-directed/
    )
    expect(
      pack.steps
        .flatMap((step) => step.options)
        .every((option) => !/\d+\s*(mg|mL|units)\b/i.test(option.text))
    ).toBe(true)
  })
})
