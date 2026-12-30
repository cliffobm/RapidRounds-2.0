import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  compileQualityBank,
  progressExpansionQuestions,
} from '../lib/learning/quality-bank-authoring'
import {
  PRACTICE_LIBRARY_REVISION,
  practiceLibrary,
} from '../lib/learning/practice-library'
import { practiceCoverage } from '../lib/learning/practice-coverage'

const directory = process.argv[2]
if (!directory)
  throw new Error('Provide a destination for the original draft review pack.')
const target = resolve(directory)
mkdirSync(target, { recursive: true })
const ids = new Set(progressExpansionQuestions.map((question) => question.id))
const bank = compileQualityBank()
const items = bank.canonical.filter((question) => ids.has(question.id))
const csv = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`
writeFileSync(
  resolve(target, 'clinical-review.csv'),
  [
    [
      'item_id',
      'item_revision',
      'library_revision',
      'topic',
      'level',
      'ncjmm_skill',
      'proposed_key',
      'review_status',
      'reviewer',
      'clinical_accuracy_1_10',
      'clarity_1_10',
      'alignment_1_10',
      'distractors_1_10',
      'required_changes',
      'resolution',
    ]
      .map(csv)
      .join(','),
    ...items.map((item) =>
      [
        item.id,
        item.revision,
        PRACTICE_LIBRARY_REVISION,
        item.topic,
        item.reasoning_level,
        item.primary_competency,
        item.correct_answer,
        'pending named clinical review',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
      ]
        .map(csv)
        .join(',')
    ),
  ].join('\n') + '\n'
)
writeFileSync(
  resolve(target, 'questions.json'),
  JSON.stringify(items, null, 2) + '\n'
)
const text = [
  '# RapidRounds original progress-bank drafts',
  '',
  `Library edition: ${PRACTICE_LIBRARY_REVISION}. ${items.length} additions.`,
  '',
  'Draft and uncalibrated. Proposed keys are editorial, not qualified clinical approval. Review each exact revision for accuracy, sufficient cues, key/option alignment, plausible alternatives, nursing scope, physiology and source applicability. These are single-best-response clinical-judgment items, not validated NGN case sets.',
  '',
  ...items.flatMap((item, index) => [
    `## ${index + 1}. ${item.topic}`,
    '',
    `ID: ${item.id} · ${item.revision} · ${item.reasoning_level} · ${item.primary_competency}`,
    '',
    item.scenario,
    '',
    `**${item.question}**`,
    '',
    ...Object.entries(item.options).map(
      ([key, value]) => `- **${key}.** ${value}`
    ),
    '',
    `Proposed key: **${item.correct_answer}**`,
    '',
    '**Rationale and alternatives**',
    '',
    ...Object.entries(item.distractor_analysis).map(
      ([key, value]) => `- **${key}:** ${value}`
    ),
    '',
    '**Decision-relevant cues**',
    '',
    ...item.key_cues.map((cue) => `- ${cue}`),
    '',
    '**Debrief**',
    '',
    item.debrief,
    '',
    '**References**',
    '',
    ...item.references.map((url) => `- ${url}`),
    '',
  ]),
].join('\n')
writeFileSync(resolve(target, 'clinical-review-pack.md'), text)
writeFileSync(
  resolve(target, 'inventory.json'),
  JSON.stringify(
    {
      revision: PRACTICE_LIBRARY_REVISION,
      added: items.length,
      total: practiceLibrary.length,
      coverage: practiceCoverage(practiceLibrary, PRACTICE_LIBRARY_REVISION),
      clinicalApproval: 'pending',
      calibrated: false,
    },
    null,
    2
  ) + '\n'
)
console.log(
  JSON.stringify({
    directory: target,
    items: items.length,
    revision: PRACTICE_LIBRARY_REVISION,
  })
)
