import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { educationalQualityInventory } from './educational-quality-inventory'
import {
  educationalQualityDimensions,
  educationalItemRevision,
  scanEducationalItem,
} from '../lib/cjis/educational-quality'
import november from '../lib/learning/archives/practice-2026-11-02.json'
import {
  PRACTICE_LIBRARY_REVISION,
  NOVEMBER_PRACTICE_LIBRARY_REVISION,
} from '../lib/learning/practice-library'

type Review = {
  id: string
  surface?: string
  reviewedContentRevision?: string
  source: string
  clarityBefore: number
  alignmentBefore: number
  distractorsBefore: number
  clarityAfter: number
  alignmentAfter: number
  distractorsAfter: number
  clinicalAccuracy: null
  clinicalReview: 'pending_named_clinical_review'
  judgment: 'AI_editorial_estimate_not_validated'
  issues: string[]
  changed: boolean
  notes: string
}
const directory = resolve('docs/question-quality')
mkdirSync(directory, { recursive: true })
const reviews: Review[] = readdirSync(directory)
  .filter((file) => /^review-.*\.json$/.test(file))
  .flatMap((file) => JSON.parse(readFileSync(resolve(directory, file), 'utf8')))
const reviewKey = (surface: string, id: string) => `${surface}:${id}`
const byId = new Map(
  reviews.map((r) => [reviewKey(r.surface ?? 'practice', r.id), r])
)
if (byId.size !== reviews.length)
  throw new Error('Duplicate manual editorial review IDs')
for (const r of reviews) {
  if (
    r.clinicalAccuracy !== null ||
    r.clinicalReview !== 'pending_named_clinical_review' ||
    r.judgment !== 'AI_editorial_estimate_not_validated'
  )
    throw new Error(
      `${r.id}: do not manufacture clinical approval or validated educational scores`
    )
  for (const value of [
    r.clarityBefore,
    r.clarityAfter,
    r.alignmentBefore,
    r.alignmentAfter,
    r.distractorsBefore,
    r.distractorsAfter,
  ])
    if (!Number.isFinite(value) || value < 0 || value > 10)
      throw new Error(`${r.id}: editorial score outside 0–10`)
}
const inventory = educationalQualityInventory()
const inventoryIds = new Set(inventory.map((i) => reviewKey(i.surface, i.id)))
if (
  reviews.some(
    (r) => !inventoryIds.has(reviewKey(r.surface ?? 'practice', r.id))
  )
)
  throw new Error(
    'Editorial review references an unknown current question instance'
  )
if (
  process.argv.includes('--require-complete') &&
  reviews.length !== inventory.length
)
  throw new Error(
    `Expected ${inventory.length} individual semantic reviews; found ${reviews.length}`
  )
const staleReviews = inventory.filter((item) => {
  const review = byId.get(reviewKey(item.surface, item.id))
  return (
    review && review.reviewedContentRevision !== educationalItemRevision(item)
  )
})
const staleKeys = new Set(
  staleReviews.map((item) => reviewKey(item.surface, item.id))
)
const freshReviews = reviews.filter(
  (r) => !staleKeys.has(reviewKey(r.surface ?? 'practice', r.id))
)
const practiceReviews = freshReviews.filter(
  (r) => (r.surface ?? 'practice') === 'practice'
)
if (process.argv.includes('--require-complete') && staleReviews.length)
  throw new Error(
    `${staleReviews.length} editorial reviews do not match the current content snapshot; read and update those reviews before recording their content revisions.`
  )
const oldById = new Map(november.map((q) => [q.id, q]))
const items = inventory.map((item) => {
  const review = byId.get(reviewKey(item.surface, item.id))
  const previous =
    item.surface === 'practice' ? oldById.get(item.id) : undefined
  // Compare the learner wording and key, excluding authoring-only metadata.
  const oldText = previous
    ? JSON.stringify([
        previous.context,
        previous.prompt,
        previous.options.map((o) => [o.id, o.text]),
        previous.correct,
      ])
    : undefined
  const newText = JSON.stringify([
    item.context,
    item.prompt,
    item.options.map((o) => [o.id, o.text]),
    item.correct,
  ])
  return {
    ...item,
    staticFlags: scanEducationalItem(item),
    semanticReview: !review
      ? 'pending_semantic_review'
      : staleKeys.has(reviewKey(item.surface, item.id))
        ? 'stale_semantic_review'
        : 'AI_editorial_review_completed',
    clinicalAccuracy: null,
    clinicalReview: 'pending_named_clinical_review',
    editorialScores: review ?? null,
    reviewedContentRevision: review?.reviewedContentRevision ?? null,
    currentContentRevision: educationalItemRevision(item),
    ...(previous ? { learnerWordingChanged: oldText !== newText } : {}),
  }
})
const surfaceCounts = Object.fromEntries(
  [...new Set(items.map((i) => i.surface))].map((surface) => [
    surface,
    items.filter((i) => i.surface === surface).length,
  ])
)
const flagCounts: Record<string, number> = {}
for (const item of items)
  for (const flag of item.staticFlags)
    flagCounts[flag.code] = (flagCounts[flag.code] ?? 0) + 1
const report = {
  reviewedOn: '2026-12-06',
  scope:
    'All bundled learner-facing question instances on feature/cjis-foundation at the branch base, including legacy/prototype routes. Context-dependent case instances are counted separately.',
  currentPracticeRevision: PRACTICE_LIBRARY_REVISION,
  archivedPracticeRevision: NOVEMBER_PRACTICE_LIBRARY_REVISION,
  rubric: educationalQualityDimensions,
  scoreMeaning:
    '0–10 scores are AI editorial estimates based on reading each current question instance, not a validated instrument, psychometric result, clinical signoff or NCLEX endorsement. No numerical clinical accuracy score is assigned.',
  exclusions: [
    {
      source: 'Supabase scenarios/RR RPC and dynamically generated content',
      reason:
        'Remote institution/user-created and newly generated AI content is not a finite bundled bank. No hosted database was accessed; full clinical audit of those records remains pending.',
    },
    {
      source:
        'Archived Practice 136/196/300, legacy evolving complex and Rapid Response definitions',
      reason:
        'Historical attempt definitions remain immutable; only current learner content is in active totals.',
    },
    {
      source:
        'content/categories/*.jsonl, content/examples, data/scenarios/sepsis.json, cjis/examples, templates and test fixtures',
      reason:
        'Offline import/reference/example material is not a separate current question source in the inspected routes.',
    },
    {
      source: 'Draft PR #2 optional challenges',
      reason:
        'Not part of the stable branch used for this change; unpublished challenge-storage work is separate.',
    },
  ],
  totals: {
    items: items.length,
    surfaces: surfaceCounts,
    staticScanned: items.length,
    editorialReviewsRecorded: reviews.length,
    semanticEditorialReviews: freshReviews.length,
    semanticReviewPending: items.length - freshReviews.length,
    staleEditorialReviews: staleReviews.length,
    clinicalReviewsCompleted: 0,
    clinicalReviewPending: items.length,
    practiceLearnerWordingChanged: items.filter((i) => i.learnerWordingChanged)
      .length,
    flaggedItems: items.filter((i) => i.staticFlags.length).length,
    flagCounts,
    practiceEditorialFollowUp: practiceReviews.filter(
      (r) => Math.min(r.clarityAfter, r.alignmentAfter, r.distractorsAfter) < 8
    ).length,
    editorialFollowUp: freshReviews.filter(
      (r) => Math.min(r.clarityAfter, r.alignmentAfter, r.distractorsAfter) < 8
    ).length,
  },
  items,
}
writeFileSync(
  resolve(directory, 'audit.generated.json'),
  `${JSON.stringify(report, null, 2)}\n`
)
const average = (key: keyof Review) =>
  freshReviews.length
    ? (
        freshReviews.reduce((n, r) => n + Number(r[key]), 0) /
        freshReviews.length
      ).toFixed(2)
    : 'pending'
const markdown = `# Question clarity and educational-quality review\n\nReviewed: ${report.reviewedOn}. Current Practice revision: \`${PRACTICE_LIBRARY_REVISION}\`. Previous 300-item revision: \`${NOVEMBER_PRACTICE_LIBRARY_REVISION}\`.\n\n${report.scope}\n\n## Coverage\n\n| Surface | Current question instances |\n| --- | ---: |\n${Object.entries(
  surfaceCounts
)
  .map(([s, n]) => `| ${s} | ${n} |`)
  .join(
    '\n'
  )}\n\nAll ${items.length} instances received a repeatable structural/linguistic scan. ${freshReviews.length} instances received an individual AI semantic editorial review, including ${practiceReviews.length} Practice questions. The other ${items.length - freshReviews.length} instances still need individual semantic review. ${report.totals.practiceLearnerWordingChanged} Practice questions changed learner-facing stem, prompt or choices; additional rationale edits are recorded in the per-item ledger.\n\n## Four requested dimensions\n\n| Dimension | Before mean /10 | After mean /10 | Meaning |\n| --- | ---: | ---: | --- |\n| Clinical accuracy | Unscored | Unscored | Named qualified clinical review pending for every item. |\n| Clarity | ${average('clarityBefore')} | ${average('clarityAfter')} | AI editorial estimate for the ${freshReviews.length} individually read question instances. |\n| Stem/option alignment | ${average('alignmentBefore')} | ${average('alignmentAfter')} | Same scope; alternatives should answer the same lead-in. |\n| Distractor quality | ${average('distractorsBefore')} | ${average('distractorsAfter')} | Same scope; low scores remain visible. |\n\nThese estimates do not validate item difficulty, discrimination or point-biserial correlation. A clean static scan is not an educational pass. ${report.totals.practiceEditorialFollowUp} Practice questions retain an editorial dimension below 8/10 and need further work. Marley retains the user's requested choices, including easily eliminated distractors.\n\n## Follow-up\n\n- ${report.totals.flaggedItems} current instances have static review flags. Each finding includes the item ID, surface, exact wording and option IDs in [audit.generated.json](audit.generated.json); flags are triage suggestions and may be false positives.\n- Start with the item-specific [remaining priorities](PRIORITIES.md), then resolve the full semantic findings across case, study, legacy and prototype questions. Completed editorial reading is not clinical approval.\n- Have a named clinical educator verify accuracy, scope, urgency, contraindications and source currency. No clinical scores or signoffs were manufactured.\n- Pilot revised questions and inspect response/distractor performance before making psychometric claims.\n- Review remote institution-created scenarios separately; no hosted database was read or modified.\n\n## Versioning and delivery\n\nThe previous 300-item definitions are archived byte-for-byte. Saved attempts resolve the old revision and keys. Fresh attempts use the revised bank. The 136- and 196-item archives remain unchanged. Editorial reviews are bound to content snapshots; the audit rejects stale reviews after question text, options, keys or rationales change. This review is local; no deployment, database migration or production write is included.\n\n## References and interpretation\n\nThe editorial approach follows the [NBME item-writing guide](https://info.nbme.org/rs/552-QHC-046/images/NBME_Item-Writing-Guide.pdf?version=0): use a clear lead-in and alternatives that compete on one clinical dimension. The 0–10 rubric is an original editorial aid, not an NBME or NCSBN scoring instrument.\n\nMarley's exertional presyncope with a systolic murmur was checked against the [British Heart Valve Society consensus](https://onlinelibrary.wiley.com/doi/full/10.1002/clc.70099) and [NICE NG208 referral algorithm](https://www.nice.org.uk/guidance/ng208/resources/algorithm-for-heart-valve-referral-pdf-10885928221). These support prompt valve/echocardiographic assessment; the item does not assert a confirmed diagnosis.\n\nAdditional prototype corrections use [NICE chest-pain assessment guidance](https://www.nice.org.uk/guidance/cg95/chapter/recommendations), [CDC hypoglycemia guidance](https://www.cdc.gov/diabetes/treatment/treatment-low-blood-sugar-hypoglycemia.html), [Resuscitation Council UK ABCDE guidance](https://www.resus.org.uk/library/abcde-approach), and [ISMP Canada insulin safeguards](https://www.ismp-canada.org/insulin/). The sample insulin item no longer invents a dose from an unspecified correction scale; it asks the learner to verify the authorized order.\n\n## Exclusions\n\n${report.exclusions.map((x) => `- **${x.source}**: ${x.reason}`).join('\n')}\n`
writeFileSync(resolve(directory, 'README.md'), markdown)
console.log(JSON.stringify(report.totals, null, 2))
