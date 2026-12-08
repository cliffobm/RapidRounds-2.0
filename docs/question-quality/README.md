# Question clarity and educational-quality review

Reviewed: 2026-12-06. Current Practice revision: `practice-1:3e2b6b53`. Previous 300-item revision: `practice-1:695c33a6`.

Current bundled keyed clinical-question instances and authored classification activities in the unified review build, including every Rapid Rounds presentation and legacy/prototype routes. Context-dependent cases and workshop alternatives count separately; the 20 self-contained shared optional challenge definitions count once each.

## Coverage

| Surface | Current question instances |
| --- | ---: |
| evolving-case | 744 |
| practice | 340 |
| legacy-quiz | 100 |
| guided-case | 36 |
| rapid-response | 24 |
| blueprint-round | 400 |
| blueprint-workshop | 200 |
| round-challenge | 20 |
| study-check | 12 |
| clinical-study-check | 24 |
| study-transfer | 3 |
| sample-scenario-fallback | 20 |
| prototype-mixed-practice | 3 |
| prototype-adaptive | 6 |
| prototype-topic-test | 8 |
| prototype-flipped-check | 3 |

All 1943 instances received a repeatable structural/linguistic scan, including 400 core questions across 100 Rapid Rounds presentations and 20 shared optional challenge definitions. 815 instances received an individual AI semantic editorial review, including 300 Practice questions. The other 1128 current instances need individual semantic review, including 40 whose previous review no longer matches their content. 10 historical clue reviews are preserved outside current totals. 122 Practice questions changed learner-facing stem, prompt or choices; additional rationale edits are recorded in the per-item ledger.

## Four requested dimensions

| Dimension | Before mean /10 | After mean /10 | Meaning |
| --- | ---: | ---: | --- |
| Clinical accuracy | Unscored | Unscored | Named qualified clinical review pending for every item. |
| Clarity | 8.30 | 8.48 | AI editorial estimate for the 815 individually read question instances. |
| Stem/option alignment | 8.44 | 8.75 | Same scope; alternatives should answer the same lead-in. |
| Distractor quality | 4.85 | 5.02 | Same scope; low scores remain visible. |

These estimates do not validate item difficulty, discrimination or point-biserial correlation. A clean static scan is not an educational pass. 224 Practice questions retain an editorial dimension below 8/10 and need further work. Marley retains the user's requested choices, including easily eliminated distractors.

## Follow-up

- 262 current instances have static review flags. Each finding includes the item ID, surface, exact wording and option IDs in [audit.generated.json](audit.generated.json); flags are triage suggestions and may be false positives.
- Start with the item-specific [remaining priorities](PRIORITIES.md), then resolve the full semantic findings across case, study, legacy and prototype questions. Completed editorial reading is not clinical approval.
- Have a named clinical educator verify accuracy, scope, urgency, contraindications and source currency. No clinical scores or signoffs were manufactured.
- Pilot revised questions and inspect response/distractor performance before making psychometric claims.
- Review remote institution-created scenarios separately; no hosted database was read or modified.

## Versioning and delivery

The previous 300-item definitions are archived byte-for-byte. Saved attempts resolve the old revision and keys. Fresh attempts use the revised bank. The 136- and 196-item archives remain unchanged. Editorial reviews are bound to content snapshots; the audit rejects stale reviews after question text, options, keys or rationales change. This is a source-content report. Deployment and storage activation status are recorded in the unified-review release verification; no hosted database is accessed to create this report.

## References and interpretation

The editorial approach follows the [NBME item-writing guide](https://info.nbme.org/rs/552-QHC-046/images/NBME_Item-Writing-Guide.pdf?version=0): use a clear lead-in and alternatives that compete on one clinical dimension. The 0–10 rubric is an original editorial aid, not an NBME or NCSBN scoring instrument.

Marley's exertional presyncope with a systolic murmur was checked against the [British Heart Valve Society consensus](https://onlinelibrary.wiley.com/doi/full/10.1002/clc.70099) and [NICE NG208 referral algorithm](https://www.nice.org.uk/guidance/ng208/resources/algorithm-for-heart-valve-referral-pdf-10885928221). These support prompt valve/echocardiographic assessment; the item does not assert a confirmed diagnosis.

Additional prototype corrections use [NICE chest-pain assessment guidance](https://www.nice.org.uk/guidance/cg95/chapter/recommendations), [CDC hypoglycemia guidance](https://www.cdc.gov/diabetes/treatment/treatment-low-blood-sugar-hypoglycemia.html), [Resuscitation Council UK ABCDE guidance](https://www.resus.org.uk/library/abcde-approach), and [ISMP Canada insulin safeguards](https://www.ismp-canada.org/insulin/). The sample insulin item no longer invents a dose from an unspecified correction scale; it asks the learner to verify the authorized order.

## Exclusions

- **Supabase scenarios/RR RPC and dynamically generated content**: Remote institution/user-created and newly generated AI content is not a finite bundled bank. No hosted database was accessed; full clinical audit of those records remains pending.
- **Archived Practice 136/196/300, legacy evolving complex and Rapid Response definitions**: Historical attempt definitions remain immutable; only current learner content is in active totals.
- **content/categories/*.jsonl, content/examples, data/scenarios/sepsis.json, cjis/examples, templates and test fixtures**: Offline import/reference/example material is not a separate current question source in the inspected routes.
- **Historical Rapid Rounds v1/v2, replaced clue questions and ungraded free writing**: Current presentation and shared challenge definitions are included. Older revisions and clues replaced by workshops remain historical. Ungraded reflection/writing fields have no authored answer key and are not counted as keyed question instances.
