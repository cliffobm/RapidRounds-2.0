# Clinical Case Room

The active Case Room contains 17 case families, two courses per family and 12 decisions per course: 408 decision presentations. Twelve remaining topics add 288 presentations; the earlier five families have revised rounds-discussion language. Practice remains a separate 340-question library.

Each course has two questions at each revised Bloom stage: Remember, Understand, Apply, Analyze, Evaluate and Create. All six NCJMM functions are represented independently of those stage labels. The early questions establish a stable baseline or prebrief; care is not delayed so a learner can complete recall questions during an untreated emergency. These extended learning courses are not replicas of the six-item NCLEX case format, and stage labels are not empirical difficulty or mastery measurements.

## A simpler learning flow

Admission handoff starts collapsed. Decision-relevant current observations remain visible, and the full handoff and earlier observations can be opened. Introductory explanations, progression details and alternative-answer review use disclosure controls. Search by topic or case name narrows the expanded library. The current question and thinking stage stay visible without a wall of introductory text.

Stems and choices use the language of a clinical team discussing the patient. Analyze questions include both competing clinical explanations and cue-role classification. For example, new one-sided weakness supports current deterioration, normal glucose weakens hypoglycemia as an explanation, and an older CT supplies historical context rather than excluding a new process. Rationales connect findings to physiology and the next decision; no normal isolated result is treated as universal reassurance.

## One overall score

New revisions explicitly use `equal-decisions-v1`. Each of the 12 decisions contributes at most one decision credit. A multi-part response earns its proportion of the underlying keyed selections, matrix rows or plan criteria. Overall percentage is total decision credit divided by 12; the raw total is displayed to one decimal. The unrounded total is retained in device history so the result screen and Progress use the same calculation. Six separate Bloom stage scores are no longer presented.

The underlying component rubric remains available for specific formative feedback. Review labels are Correct, Partly correct or Review needed, rather than small point totals. A constructed plan with missing or conflicting components still gets an explicit revision warning even when the overall percentage is high. This practice score does not establish clinical competence, validated difficulty, discrimination or NCLEX performance.

Create questions assemble a plan or handoff from clinical components, without compulsory free writing. Multiple clinically sound responses are accepted. Compatibility checks must reflect the clinical goal, timing or required capability; equivalent accurate components may combine freely. The rubric must not penalize a stylistic difference merely because it differs from an example.

## Published work remains interpretable

The original four six-decision cases remain unchanged (combined content hash `2ec5bc2e`). The five December 7 Bloom definitions are frozen in `lib/learning/clinical-cases/archive/bloom-2026-12-07.json` (hash `52d020ef`). Their exact session keys, questions, answer keys and component scoring remain available. Progress discovers those sessions and links to their explicit revision. Old recorded credit is not recalculated. An earlier-version notice offers a separate updated case; it does not copy old answers into revised questions. Unknown revisions are rejected rather than silently opening different content.

## Sources and clinical review

New cases are original fictional teaching material informed by bounded review of the supplied RR material and current primary references linked in each family. The review found historical source claims that should not be carried forward: normal oxygen saturation does not exclude pulmonary embolism, and pancreatitis does not justify blanket fasting in every patient. Current assessment, benefit and treatment tolerance determine the response. Source review is bounded; it is not a claim that every page of the supplied textbooks or question banks has been validated.

Every new or revised case remains an educational draft pending named qualified clinical review and learner-based calibration. Automated scans assess structure and wording risks, not clinical approval. The generated educational inventory records actual source files and preserves pending-review statuses. Archived definitions are excluded from current active presentation totals.

## Release boundaries and verification

Work targets `feature/cjis-foundation` and the existing shared Preview review site. Durable challenge capture remains disabled. This update introduces no database migration, production deployment or production database write. `main` remains unchanged. Existing account-scoped device progress continues to save locally.

Verification covers authoring integrity, equal decision weighting, archived-session retrieval, all course paths, guided and independent feedback, partial plan reload, grade/history agreement, mobile layout and accessibility, remediation links, tester access boundaries and disabled durable capture. Exact executed results, commit IDs and shared Preview deployment evidence are recorded in the release PR and private release record; unexecuted checks are never reported as passing.

Educational framework references: [Bloom cognitive processes](https://cee.ucdavis.edu/bloom), [NCSBN NCJMM](https://www.nclex.com/clinical-judgment-measurement-model.page), [2026 RN test plan](https://www.nclex.com/files/2026_rn_test-plan.pdf). Case-specific clinical references remain with the authored content.
