// Build/test entry point only. The learner app imports generated runtime JSON.
import { compileQuestionV2, auditQuestionV2 } from '@/lib/cjis/question-v2'
import { validateQuestionV2Json } from '@/lib/cjis/question-v2-json'
import { questionV2ToPractice } from '@/lib/cjis/question-v2-runtime'
import { cardiovascularQualityQuestions } from './quality-banks/cardiovascular'
import { medicationQualityQuestions } from './quality-banks/medications'
import { acuteCareQualityQuestions } from './quality-banks/acute-care'
import { renalQualityQuestions } from './quality-banks/renal'
import { caseReasoningQualityQuestions } from './quality-banks/case-reasoning'
import { assessmentQualityQuestions } from './quality-banks/assessment'
import { geneticsQualityQuestions } from './quality-banks/genetics'
import { ncjmmExpansionQuestions } from './quality-banks/ncjmm-expansion'
import { medicationToxicityQuestions } from './quality-banks/medication-toxicity'
import { legacyRevisionQuestions } from './quality-banks/legacy-revisions'
import { applyDecember28ClinicalReview } from './quality-banks/independent-review-dec28'
import { applyDecember30LanguageReview } from './quality-banks/terminology-dec30'
import { applyDecember30BankTerminologyReview } from './quality-banks/terminology-bank-dec30'
import { progressMedicationQuestions } from './quality-banks/progress-medication-dec29'
import { progressRenalQuestions } from './quality-banks/progress-renal-dec29'
import { progressCardiorespiratoryQuestions } from './quality-banks/progress-cardiorespiratory-dec29'
import { progressBankCollections } from './progress-bank-catalog'
import { practiceTopics } from './catalog'
import { evolvingCases } from './evolving-content'
import { materialCollections } from './material-questions'

export const progressExpansionQuestions = [
  ...progressMedicationQuestions,
  ...progressRenalQuestions,
  ...progressCardiorespiratoryQuestions,
]
export const qualityDrafts = [
  ...cardiovascularQualityQuestions,
  ...acuteCareQualityQuestions,
  ...caseReasoningQualityQuestions,
  ...medicationQualityQuestions,
  ...renalQualityQuestions,
  ...assessmentQualityQuestions,
  ...geneticsQualityQuestions,
  ...ncjmmExpansionQuestions,
  ...medicationToxicityQuestions,
  ...legacyRevisionQuestions,
  ...progressExpansionQuestions,
]
  .map(applyDecember28ClinicalReview)
  .map(applyDecember30LanguageReview)
  .map(applyDecember30BankTerminologyReview)
export const qualityCollections = [
  ...practiceTopics.map((q) => ({
    id: q.key,
    title: q.title,
    category: q.category,
  })),
  ...evolvingCases
    .filter((q) =>
      qualityDrafts.some((d) => d.collectionId === `reasoning:${q.id}`)
    )
    .map((q) => ({
      id: `reasoning:${q.id}`,
      title: q.topic,
      category: 'Clinical reasoning',
    })),
  ...materialCollections,
  ...progressBankCollections,
]
export function compileQualityBank() {
  if (
    qualityDrafts.length !== 475 ||
    new Set(qualityDrafts.map((q) => q.id)).size !== 475
  )
    throw new Error(
      'The draft bank requires 475 unique authored items, including 125 progress-bank additions.'
    )
  if (qualityCollections.length !== 21)
    throw new Error('Expected all 21 topic collections.')
  for (const collection of qualityCollections)
    for (const level of ['foundation', 'challenge', 'advanced'])
      if (
        qualityDrafts.filter(
          (q) => q.collectionId === collection.id && q.level === level
        ).length !==
        (collection.id === 'cardiorespiratory-deterioration'
          ? 0
          : collection.id === 'medications-safety' && level !== 'foundation'
            ? 15
            : ['neuro_template', 'sepsis_septic_shock'].includes(
                  collection.id
                ) && level !== 'foundation'
              ? 10
              : 5) +
          legacyRevisionQuestions.filter(
            (q) => q.collectionId === collection.id && q.level === level
          ).length +
          progressExpansionQuestions.filter(
            (q) => q.collectionId === collection.id && q.level === level
          ).length
      )
        throw new Error(`${collection.id}: unexpected coverage for ${level}.`)
  const canonical = qualityDrafts.map(compileQuestionV2)
  for (const q of canonical)
    if (!q.primary_competency)
      throw new Error(
        `${q.id}: assign the clinical judgment skill independently of its reasoning level.`
      )
    else if (!validateQuestionV2Json(q))
      throw new Error(
        `${q.id}: JSON schema rejected output: ${JSON.stringify(validateQuestionV2Json.errors)}`
      )
  const runtime = canonical.map((q, index) => {
    const collection = qualityCollections.find((c) => c.id === q.collection_id)
    if (!collection) throw new Error(`Unknown collection: ${q.collection_id}`)
    return questionV2ToPractice(q, qualityDrafts[index]!.sources, collection)
  })
  const audits = canonical.map(auditQuestionV2)
  const flagged = audits.filter((q) => q.flags.length)
  if (flagged.length)
    throw new Error(
      `Hold flagged items for editorial review before generating the curated bank: ${flagged.map((q) => `${q.id}: ${q.flags.join(' | ')}`).join('; ')}`
    )
  return { canonical, runtime, audits }
}
