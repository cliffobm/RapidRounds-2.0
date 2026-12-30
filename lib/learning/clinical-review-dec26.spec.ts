import { describe, expect, it } from 'vitest'
import published from './archives/practice-2026-12-24.json'
import {
  DECEMBER_26_PRACTICE_LIBRARY_REVISION,
  getPracticeQuestion,
  type UnifiedPracticeQuestion,
} from './practice-library'
import { compileQualityBank, qualityDrafts } from './quality-bank-authoring'

const revisedKeys = {
  'v2-legacy-ngn-acs-ischemic-injury': ['B', 1],
  'v2-legacy-ngn-heart-sound-murmur-timing': ['C', 2],
  'v2-legacy-ngn-ventilation-pressure-clearance': ['C', 2],
  'v2-legacy-ngn-sedation-agitation-assessment': ['D', 3],
  'v2-legacy-ngn-sepsis-organ-dysfunction': ['C', 2],
  'v2-ac-anaphylaxis-mods-trauma-sedation-advanced-recurrent-airway-symptoms-after-apparent-recovery':
    ['C', 2],
} as const
const revisedIds = Object.keys(revisedKeys)
const archived = published as UnifiedPracticeQuestion[]
const bank = compileQualityBank()
const currentItem = (id: string) => bank.runtime.find((item) => item.id === id)!
const archivedItem = (id: string) => archived.find((item) => item.id === id)!

// These are draft editorial changes, not completed clinical sign-off or
// evidence about empirical item difficulty or distractor performance.
describe('December 26 independent clinical review revisions', () => {
  it('advances exactly the six edited items and preserves all 344 other runtime definitions', () => {
    // Pin this historical review assertion to the edition it published. Later
    // current reviews must not rewrite December 26's six-item change record.
    const december26 = archived.map(
      (item) =>
        getPracticeQuestion(item.id, DECEMBER_26_PRACTICE_LIBRARY_REVISION)!
    )
    expect(december26).toHaveLength(350)
    expect(december26.map((item) => item.id)).toEqual(
      archived.map((item) => item.id)
    )
    expect(
      december26
        .filter((item) => item.revision === '2.0:2026-12-26.1')
        .map((item) => item.id)
        .sort()
    ).toEqual([...revisedIds].sort())
    const unchanged = december26.filter((item) => !revisedIds.includes(item.id))
    expect(unchanged).toHaveLength(344)
    for (const item of unchanged) {
      expect(item, item.id).toEqual(archivedItem(item.id))
    }
  })

  it('retains each reviewed answer position, keyed response, intended level and draft review status', () => {
    for (const [id, [letter, index]] of Object.entries(revisedKeys)) {
      const current = currentItem(id)
      const old = archivedItem(id)
      const draft = qualityDrafts.find((item) => item.id === id)!
      const canonical = bank.canonical.find((item) => item.id === id)!
      expect(draft.correct, id).toBe(index)
      expect(canonical.correct_answer, id).toBe(letter)
      expect(current.correct, id).toEqual(old.correct)
      expect(
        current.options.map((option) => option.id),
        id
      ).toEqual(old.options.map((option) => option.id))
      expect(current.options[index], id).toEqual(old.options[index])
      expect(current.level, id).toBe(old.level)
      expect(current.collectionId, id).toBe(old.collectionId)
      expect(canonical.revision, id).toBe('2026-12-26.1')
      expect(canonical.calibration_status, id).toBe('uncalibrated')
      expect(canonical.review_status, id).toBe('draft')
      expect(canonical.clinical_review, id).toBeNull()
    }
  })

  it('maps the sepsis interpretation to Analyze cues while retaining its complete clinical content and cue links', () => {
    const id = 'v2-legacy-ngn-sepsis-organ-dysfunction'
    expect(currentItem(id)).toEqual({
      ...archivedItem(id),
      revision: '2.0:2026-12-26.1',
      skill: 'analyze_cues',
    })
    const draft = qualityDrafts.find((item) => item.id === id)!
    expect(draft.options.map((option) => option.cues)).toEqual([
      [0, 1, 2],
      [0, 1, 2, 3],
      [0, 1, 2, 3],
      [0, 1, 2, 3],
    ])
  })

  it('asks for immediate anaphylaxis action without changing the case, options or epinephrine priority', () => {
    const id =
      'v2-ac-anaphylaxis-mods-trauma-sedation-advanced-recurrent-airway-symptoms-after-apparent-recovery'
    const current = currentItem(id)
    const old = archivedItem(id)
    expect(current.skill).toBe('take_action')
    expect(current.prompt).toBe(
      'Which response should the nurse initiate immediately?'
    )
    expect(current.context).toBe(old.context)
    expect(current.review?.keyCues).toEqual(old.review?.keyCues)
    expect(current.options.map((option) => option.text)).toEqual(
      old.options.map((option) => option.text)
    )
    const steroid = current.options.find((option) =>
      option.text.includes('antihistamine and corticosteroid')
    )!
    expect(steroid.explanation).toContain(
      'Routine corticosteroids are not recommended for anaphylaxis'
    )
    expect(steroid.explanation).toContain(
      'clinician-directed after initial resuscitation'
    )
    expect(steroid.explanation).toContain(
      'must not postpone first-line epinephrine'
    )
  })

  it('makes the assay threshold and protocol-directed ventilator reassessment explicit', () => {
    const acs = currentItem('v2-legacy-ngn-acs-ischemic-injury')
    expect(acs.context).toContain(
      'the assay’s 99th-percentile upper reference limit is 14 ng/L'
    )
    expect(acs.options).toEqual(
      archivedItem('v2-legacy-ngn-acs-ischemic-injury').options
    )
    const ventilation = currentItem(
      'v2-legacy-ngn-ventilation-pressure-clearance'
    )
    expect(ventilation.options).toEqual(
      archivedItem('v2-legacy-ngn-ventilation-pressure-clearance').options
    )
    expect(ventilation.review?.debrief).toContain(
      'usual plateau-pressure target is below 30 cm H₂O'
    )
    expect(ventilation.review?.debrief).toContain(
      'The clinician and respiratory therapist direct any further tidal-volume reduction under the local protocol'
    )
    expect(ventilation.review?.debrief).toContain(
      '4 mL/kg predicted body weight'
    )
    expect(ventilation.review?.debrief).toContain(
      'pH, PaCO₂ and expiratory-flow reassessment'
    )
  })

  it('replaces one redundant murmur distractor and removes the sedation answer cue while preserving both keys', () => {
    const murmurId = 'v2-legacy-ngn-heart-sound-murmur-timing'
    const murmur = currentItem(murmurId)
    const oldMurmur = archivedItem(murmurId)
    expect(murmur.context).toBe(oldMurmur.context)
    expect(murmur.prompt).toBe(oldMurmur.prompt)
    expect(murmur.review?.keyCues).toEqual(oldMurmur.review?.keyCues)
    expect(
      murmur.options.filter(
        (option, index) => option.text !== oldMurmur.options[index]!.text
      )
    ).toHaveLength(1)
    const ejection = murmur.options.find((option) =>
      option.text.includes('systolic ejection murmur')
    )!
    expect(ejection.explanation).toContain('begins with S1 and continues to S2')
    expect(ejection.explanation).toContain(
      'without inferring a specific valve lesion'
    )
    const sedationId = 'v2-legacy-ngn-sedation-agitation-assessment'
    const sedation = currentItem(sedationId)
    expect(sedation.options).toEqual(archivedItem(sedationId).options)
    expect(sedation.context).toContain('A second nurse is at the bedside.')
    expect(sedation.context).not.toContain('has not yet reassessed')
    expect(sedation.prompt).toBe(
      'Which coordinated bedside response should the nurse initiate now?'
    )
    expect(sedation.review?.keyCues).toContain(
      'A colleague is available for immediate protection and assessment'
    )
    expect(sedation.review?.debrief).toContain('Prefer reliable self-report')
    expect(sedation.review?.debrief).toContain(
      'Critical-Care Pain Observation Tool (CPOT)'
    )
    expect(sedation.review?.debrief).toContain('Behavioral Pain Scale (BPS)')
  })
})
