import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { pillars } from '../pillars'
import { practiceCollections } from '../practice-library'
import { contentRevision } from '../sessions'
import { cardiorespiratoryRemediationPack as pack } from './cardiorespiratory'

const steps = pack.steps
const keyedText = (suffix: string) => {
  const step = steps.find(
    ({ id }) => id === `cardiorespiratory-review-${suffix}`
  )!
  return step.options.find(({ id }) => id === step.correct)!.text
}

describe('cardiorespiratory formative review content', () => {
  it('provides a valid staged pack with distinct answerable items and a real practice destination', () => {
    expect(pack.id).toBe('cardiorespiratory-deterioration')
    expect(pack.reviewStatus).toBe('educational-draft')
    expect(pack.revision).toBe(
      `cardiorespiratory-review-1:${contentRevision(steps)}`
    )
    expect(
      practiceCollections.some(({ id }) => id === pack.practiceCollectionId)
    ).toBe(true)
    expect(steps.map(({ phase }) => phase)).toEqual([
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
    expect(new Set(steps.map(({ id }) => id)).size).toBe(9)
    expect(
      new Set(steps.map(({ context, prompt }) => `${context}|${prompt}`)).size
    ).toBe(9)
    expect(new Set(steps.map(({ skill }) => skill))).toEqual(
      new Set(pillars.map(({ id }) => id))
    )
    for (const step of steps) {
      expect(step.topicId).toBe(pack.id)
      expect(step.options.map(({ id }) => id)).toEqual(['A', 'B', 'C', 'D'])
      expect(step.options.filter(({ id }) => id === step.correct)).toHaveLength(
        1
      )
      expect(new Set(step.options.map(({ text }) => text)).size).toBe(4)
      expect(
        new Set(step.options.map(({ explanation }) => explanation)).size
      ).toBe(4)
      expect(
        step.options.every(({ explanation }) => explanation.length > 60)
      ).toBe(true)
      expect(step.takeaway.length).toBeGreaterThan(80)
    }
  })

  it('preserves the intended clinical reasoning when keys or wording are edited', () => {
    // These assertions are regression guards, not clinical validation.
    expect(keyedText('increasing-support')).toContain(
      'more oxygen and greater breathing effort'
    )
    expect(keyedText('pressure-perfusion')).toContain(
      'continuing perfusion concerns'
    )
    expect(keyedText('tiring-breathing')).toContain(
      'less effective ventilation'
    )
    expect(keyedText('congestion-perfusion')).toContain(
      'inadequate forward flow'
    )
    expect(keyedText('urgent-breathing-response')).toContain(
      'Activate the emergency response'
    )
    expect(keyedText('reconsider-fluid-plan')).toContain(
      'before starting the bag'
    )
    expect(keyedText('transfer-copd')).toContain('repeat blood-gas assessment')
    expect(keyedText('transfer-cardiac')).toContain(
      'passive leg raise with measured stroke-volume response'
    )
    expect(keyedText('delayed-mixed-response')).toContain(
      'require urgent reassessment'
    )
  })

  it('uses novel transfer and recheck patients rather than replaying the teaching stems or options', () => {
    const teaching = steps.filter(
      ({ phase }) => phase !== 'transfer' && phase !== 'recheck'
    )
    const teachingOptions = new Set(
      teaching.flatMap(({ options }) => options.map(({ text }) => text))
    )
    const independent = steps.filter(
      ({ phase }) => phase === 'transfer' || phase === 'recheck'
    )
    expect(independent).toHaveLength(3)
    for (const step of independent) {
      expect(step.context).not.toMatch(/Rowan|Amara/)
      expect(teaching.some(({ context }) => context === step.context)).toBe(
        false
      )
      expect(step.options.some(({ text }) => teachingOptions.has(text))).toBe(
        false
      )
    }
    expect(independent[0]!.context).toContain('COPD exacerbation')
    expect(independent[1]!.context).toContain(
      'real-time stroke-volume assessment'
    )
    expect(independent[2]!.context).toContain(
      'oxygen has increased from 4 to 6 L/min'
    )
  })

  it('avoids a single keyed position or a consistently longest correct option', () => {
    for (const key of ['A', 'B', 'C', 'D']) {
      const count = steps.filter(({ correct }) => correct === key).length
      expect(count).toBeGreaterThanOrEqual(2)
      expect(count).toBeLessThanOrEqual(3)
    }
    const correctLongest = steps.filter((step) => {
      const words = (text: string) => text.split(/\s+/).length
      const correct = step.options.find(({ id }) => id === step.correct)!
      return (
        words(correct.text) >=
        Math.max(...step.options.map(({ text }) => words(text)))
      )
    }).length
    expect(correctLongest).toBeLessThanOrEqual(4)
  })

  it('maps every source and item to the review record and retains draft/measurement boundaries', () => {
    const record = readFileSync(
      path.join(process.cwd(), 'cjis/CARDIORESPIRATORY-REMEDIATION-SOURCES.md'),
      'utf8'
    )
    for (const step of steps) {
      expect(step.sources.length).toBeGreaterThan(0)
      expect(record).toContain(
        `\`${step.id.replace('cardiorespiratory-review-', '')}\``
      )
      for (const id of step.sources) expect(record).toContain(`\`${id}\``)
    }
    expect(record).toContain('**pending**')
    expect(record).toContain('24 hours')
    expect(record).toContain('not a validated retention interval')
    expect(record).toContain('do not demonstrate mastery')
    expect(record).toContain('https://www.nice.org.uk/guidance/ng253/')
    expect(record).toContain(
      'https://www.jacc.org/guidelines/doi/10.1016/j.jacc.2025.02.018'
    )
  })
})
