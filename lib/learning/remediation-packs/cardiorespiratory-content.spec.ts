import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { pillars } from '../pillars'
import { practiceCollections } from '../practice-library'
import { contentRevision } from '../sessions'
import { cardiorespiratoryRemediationPack as pack } from './cardiorespiratory'

const steps = pack.steps

describe('cardiorespiratory formative review content', () => {
  it('provides valid staged items with stable identities, valid keys and a real practice destination', () => {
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
    expect(new Set(steps.map(({ id }) => id)).size).toBe(steps.length)
    expect(
      new Set(steps.map(({ context, prompt }) => `${context}|${prompt}`)).size
    ).toBe(steps.length)
    for (const step of steps) {
      expect(step.topicId).toBe(pack.id)
      expect(pillars.some(({ id }) => id === step.skill)).toBe(true)
      expect(step.options.map(({ id }) => id)).toEqual(['A', 'B', 'C', 'D'])
      expect(step.options.filter(({ id }) => id === step.correct)).toHaveLength(
        1
      )
      expect(new Set(step.options.map(({ text }) => text)).size).toBe(4)
      expect(
        new Set(step.options.map(({ explanation }) => explanation)).size
      ).toBe(4)
      expect(
        step.options.every(
          ({ text, explanation }) => text.trim() && explanation.trim()
        )
      ).toBe(true)
      expect(step.context.trim()).not.toBe('')
      expect(step.prompt.trim()).not.toBe('')
      expect(step.takeaway.trim()).not.toBe('')
    }
  })

  it('uses different items for transfer and recheck rather than replaying an earlier stem or option set', () => {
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
      expect(
        teaching.some(
          ({ context, prompt }) =>
            context === step.context || prompt === step.prompt
        )
      ).toBe(false)
      expect(step.options.some(({ text }) => teachingOptions.has(text))).toBe(
        false
      )
    }
  })

  it('maps every item and source to the record while preserving the draft and measurement boundaries', () => {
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
  })
})
