import { describe, expect, it } from 'vitest'
import { auditQuestionV2, compileQuestionV2 } from '@/lib/cjis/question-v2'
import { validateQuestionV2Json } from '@/lib/cjis/question-v2-json'
import { BANKS } from '@/qbank/banks'
import {
  legacyReplacementMap,
  legacyRevisionQuestions,
} from './legacy-revisions'

describe('reviewed successors to flagged legacy questions', () => {
  it('links ten existing imported tasks to distinct, versioned successors in the same topic collections', () => {
    const links = Object.entries(legacyReplacementMap).flatMap(
      ([bank, entries]) =>
        Object.entries(entries).map(([originalId, successorId]) => ({
          bank,
          originalId,
          successorId,
        }))
    )
    expect(links).toHaveLength(10)
    expect(legacyRevisionQuestions).toHaveLength(10)
    expect(new Set(links.map((link) => link.successorId)).size).toBe(10)
    for (const link of links) {
      const imported = BANKS[link.bank as keyof typeof BANKS]
        .items as readonly { id: string }[]
      expect(imported.some((item) => item.id === link.originalId)).toBe(true)
      const successor = legacyRevisionQuestions.find(
        (item) => item.id === link.successorId
      )!
      expect(successor).toBeDefined()
      expect(successor.id).not.toBe(link.originalId)
      expect(successor.id).toMatch(/^v2-legacy-ngn-/)
      expect(successor.collectionId).toBe(link.bank)
      expect(successor.revision).toBe(
        [
          'acs-ischemic-injury',
          'heart-sound-murmur-timing',
          'ventilation-pressure-clearance',
          'sedation-agitation-assessment',
          'sepsis-organ-dysfunction',
        ].some((key) => successor.id === `v2-legacy-ngn-${key}`)
          ? '2026-12-26.1'
          : '2026-12-22.1'
      )
    }
  })

  it('compiles every item with a single defensible key, complete distractor evidence and no editorial flags', () => {
    for (const draft of legacyRevisionQuestions) {
      const compiled = compileQuestionV2(draft)
      expect(validateQuestionV2Json(compiled), draft.id).toBe(true)
      expect(auditQuestionV2(compiled), draft.id).toMatchObject({
        errors: [],
        flags: [],
        requiresClinicalReview: true,
      })
      expect(compiled.primary_competency).toBeTruthy()
      expect(compiled.calibration_status).toBe('uncalibrated')
      expect(compiled.review_status).toBe('draft')
      expect(compiled.clinical_review).toBeNull()
      expect(compiled.distractor_evidence).toHaveLength(3)
      expect(new Set(Object.values(compiled.options)).size).toBe(4)
      expect(compiled.rationale.split(/\s+/).length).toBeGreaterThanOrEqual(40)
      for (const evidence of compiled.distractor_evidence) {
        expect(
          evidence.why_not_best.split(/\s+/).length,
          `${draft.id}/${evidence.option_id}`
        ).toBeGreaterThanOrEqual(25)
        expect(evidence.cue_ids.length).toBeGreaterThan(0)
      }
    }
    expect(
      legacyRevisionQuestions.filter((item) => item.level === 'challenge')
    ).toHaveLength(9)
    expect(
      legacyRevisionQuestions.filter((item) => item.level === 'advanced')
    ).toHaveLength(1)
  })

  it('keeps the original source wording and answer keys available rather than rewriting imported definitions', () => {
    const original = BANKS.anaphylaxis_mods_trauma_sedation.items.find(
      (item) => item.id === '43fda3ea-d1a3-45ec-95fa-5471fb5c0152'
    )!
    expect(original.question).toBe('First in primary survey:')
    expect(original.correct_answer).toBe('B')
    expect(BANKS.pulm_template.items[0]!.question).toBe(
      'Lower plateau pressure while preserving VE?'
    )
    const revisedTrauma = legacyRevisionQuestions.find((item) =>
      item.id.endsWith('trauma-airway-priority')
    )!
    expect(revisedTrauma.cues).toContain(
      'No catastrophic external bleeding identified on the initial check'
    )
    expect(revisedTrauma.options[revisedTrauma.correct].explanation).toContain(
      'does not independently prescribe intubation'
    )
    const revisedVentilation = legacyRevisionQuestions.find((item) =>
      item.id.endsWith('ventilation-pressure-clearance')
    )!
    expect(
      revisedVentilation.options[revisedVentilation.correct].explanation
    ).toContain('does not guarantee the same alveolar ventilation')
    expect(revisedVentilation.anticipation).toContain(
      'pH, PaCO₂ and complete exhalation'
    )
  })
})
