# Bounded clinical-quality revision — December 28, 2026

Status: **editorial draft; independent named clinical review pending**. These changes address the additional product-review sample. They do not approve the bank, establish a passing standard, validate intended difficulty or demonstrate improved clinical competence. The current bank remains 350 questions in 20 collections; no questions were added.

## Practice questions

Ten sampled questions advance to item revision `2.0:2026-12-28.1`. Stable IDs, A–D option-ID order, keyed letters, intended levels and collection membership remain unchanged. All other 340 current definitions remain unchanged from the December 26 release. The older December 26 six-item change record remains pinned to its own published edition.

| Stable ID | Key | Editorial change |
|---|---|---|
| `v2-cv-ami-c2` | C | Adds the applicable assay reference limit and numerical same-assay rise. Separates acute injury/ischemic evidence from an unproven infarction mechanism. Replaces dismissive ECG distractor with a plausible serial-testing prioritization error. |
| `v2-cv-sepsis-f3` | C | Distinguishes possible hypoperfusion from established volume deficit, a specific metabolic mechanism and a complete septic-shock classification. Adds concise lactate production/clearance context. |
| `v2-ac-neuro-template-advanced-wake-up-deficit-with-uncertain-onset` | B | All four handoffs now use plausible competing timelines. Keeps last-known-well, discovery and unassessed awakening distinct; supports specialist treatment selection rather than nursing exclusion. Primary skill changes from Generate solutions to Analyze cues because the revised prompt asks the learner to interpret the timing evidence, not define interventions. |
| `v2-ac-pulm-template-challenge-hypercapnia-despite-acceptable-saturation` | B | Replaces generic wait/observe alternatives with recognizable COPD monitoring/treatment priorities. Explains oxygenation versus alveolar ventilation, exhaustion and team-directed support. Primary skill changes from Analyze cues to Take action to match the request. |
| `v2-renal-f-potassium` | C | Distractors now test electrical-risk reassurance, using ECG as the treatment gate and inferring mechanism from the tracing. Explains severe potassium risk despite variable ECG findings. |
| `v2-renal-c-fluid` | B | Replaces two similar more-fluid errors with distinct fluid-response, diuretic-first and obstruction-first priorities. Explains simultaneous perfusion, breathing and excretory assessment. |
| `v2-renal-a-diuresis` | B | Distinguishes recovering filtration from safe volume/electrolyte recovery. Distractors use prior replacement orders, fixed full matching and reliance on thirst. Avoids a universal replacement dose or fraction. |
| `v2-ncjmm-sepsis-advanced-fluid-tolerance` | D | All alternatives propose plausible management priorities. Explains pressure support, dynamic flow information and fluid tolerance without treating one test as a complete hemodynamic diagnosis. |
| `v2-medtox-lithium-new-nsaid` | A | Replaces the weak reduced-absorption distractor with competing sensitivity, direct-adverse-effect and reduced-intake explanations. Connects NSAID renal effects, lithium clearance, symptoms and the changing creatinine. |
| `v2-medtox-naloxone-response-endpoint` | D | Distractors weigh residual alertness, pain and the original severe episode against the current prescribed endpoint. Explains adequate ventilation, recurrence surveillance and unnecessary reversal/withdrawal risks. |

Each incorrect option retains an explicit plausible misconception, intended error category, cue links and an option-specific explanation. The generator finding no structural/editorial flags is not evidence that these distractors discriminate among learners; selection behavior needs a pilot dataset and appropriate review.

## Flagship kidney course

The Balance Shift advances from `2026-12-17.1-flagship` to `2026-12-28.1-flagship`. The bounded revision changes Maya's annotations; Leon's entire course is unchanged. Bloom stage ordering, item IDs, answer IDs, response formats and scoring rules remain unchanged.

- Replace positional skill assignment for Maya with explicit item-ID annotations. The risk-findings item is Analyze cues, the glucose-surveillance plan is Generate solutions, the measurement check is Take action, and the constructed handoff is Generate solutions.
- Replace copied whole-scene cue lists with decision-specific cues, including relevant medicine/treatment information from the update. Cases retain full observations for interpretation; the rationale identifies which observations matter to the particular decision.
- The opening item's distractor previously mentioned an ECG finding not supplied in that scene. It now compares the supplied potassium and bicarbonate values instead. Its key and option position are unchanged.
- Final plan/handoff items assess structured synthesis using supplied components. They do not demonstrate independent generative clinical performance merely because their editorial Bloom label is Create.

The globally shared flagship helper and the breathing case are unchanged. Other case annotations have not been cleared by this bounded revision.

## Historical continuity

The exact previous Practice edition `practice-1:d6e5a00` is reconstructed from immutable December 24 content plus six frozen replacement definitions in `lib/learning/archives/practice-2026-12-26.delta.json`. Its expected hash is pinned, and the resolver and saved-session schema accept the old edition. No current question supplies a mutable fallback for old sessions.

The complete previous two-course kidney definition is frozen in `lib/learning/clinical-cases/archive/flagship-kidney-2026-12-17.json`. Its original checkpoint identity is `ncjmm:case-challenge-kidney-trend:b3e8ea4d`. The revision-aware resolver retains it, so old links, selected responses, primary-skill observations and earned credit remain interpretable. Fresh case links use the new revision.

No challenge capture, database schema, hosted release gate, membership, email configuration or production setting is changed by this content revision.

## Reference checks and limits

Current official sources were retrieved or checked through their indexed official text on December 28. Some publisher and NICE page openings were unavailable through the browsing tool; that limit is not represented as full-page manual verification.

- [2026 Fifth Universal Definition of Myocardial Infarction](https://www.ahajournals.org/doi/full/10.1161/CIR.0000000000001477): acute injury/ischemic evidence, serial assay results and the applicable sex-specific reference limit. The item does not infer an infarction mechanism from chronic kidney disease.
- [2026 AHA/ASA acute ischemic stroke guideline](https://www.ahajournals.org/doi/full/10.1161/STR.0000000000000513): urgent specialist selection when onset is unknown; the item supplies no independent nursing thrombolysis decision or treatment-dose instruction.
- [Surviving Sepsis Campaign 2026](https://www.sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-campaign-international-guidelines-for-management-of-sepsis-and-septic-shock-2026): contextual lactate interpretation, reassessment, dynamic response measures and individualized hemodynamic support.
- [NICE NG115 recommendations 1.3.30–34](https://www.nice.org.uk/guidance/ng115/chapter/Recommendations#managing-exacerbations-of-copd): persistent hypercapnic ventilatory failure despite initial therapy, trained NIV delivery and assessment for invasive support.
- [UK Kidney Association hyperkalemia monitoring](https://guidelines.ukkidney.org/hyperkalaemia/11-1-ii-hyperkalaemia-in-hospital/11-1-2-ii-hyperkalaemia-in-hospital-14-1-14-2/): urgent assessment and monitoring of severe potassium elevation; ECG limitations. [Post-treatment surveillance](https://guidelines.ukkidney.org/hyperkalaemia/11-1-ii-hyperkalaemia-in-hospital/11-1-5-ii-hyperkalaemia-in-hospital-17-1-17-2/) informs the existing Maya course.
- [NICE CG174 fluid guidance](https://www.nice.org.uk/guidance/cg174/chapter/Recommendations#principles-and-protocols-for-intravenous-fluid-therapy): reassessment of benefit, overload and individual fluid plans.
- [Obstructive uropathy review](https://pmc.ncbi.nlm.nih.gov/articles/PMC9846865/): post-obstructive solute/water loss and individualized replacement. This is an accessible peer-reviewed clinical review, not a newly issued treatment guideline.
- [DailyMed lithium label, section 7](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1c320bff-b4d5-42f2-b2b5-238564fe9589): NSAID interaction and renal lithium clearance.
- [DailyMed naloxone injection label, postoperative depression](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d2f5bfa0-933e-46d0-8b1a-9f90e6aaba54): titration to adequate ventilation/alertness and continued surveillance for recurrent depression.
- [2026 NCSBN RN test plan, clinical judgment section](https://www.ncsbn.org/public-files/2026_rn_test-plan.pdf): distinguishes cue interpretation, hypothesis prioritization, intervention planning, action and outcome evaluation. Editorial alignment is not NCSBN endorsement or a validated competency measurement.

## Required named review

Use [the revision-specific worksheet](review/clinical-review-dec28.csv). Every row starts **draft / pending**; no reviewer identity or approval is prefilled. An independent RN educator/CNS should check the exact revision for clinical/key correctness, sufficient cues, RN scope/local-policy boundaries, distinct plausible distractors, rationale accuracy, source applicability and skill alignment. Record disagreements and their resolution before approving a bounded pilot set. Student feedback remains usability/learning feedback rather than qualified clinical approval.

## Executed verification

- `npm run cjis:generate`: 350 questions, 20 collections, zero generator errors or editorial flags; 350 require clinical review and zero are calibrated.
- Five focused Vitest files: **33 tests passed**. These include six new December 28 content/history tests, the previous six-item clinical review, all December 24 edition-preservation checks, flagship scoring/checkpoint checks and prior Practice revision regressions.
- The new tests exercise all 350 old definitions through the pinned December 26 hash; paused and completed old Practice results retain original skill tags; both previous kidney courses retain original checkpoint validation and full-credit grades; Leon and all keyed positions remain unchanged.
- The initial sandboxed generator failed because its bundler could not read an ancestor directory. The same local generator succeeded under the approved escalated execution. This is recorded as test-environment behavior, not an app defect.

Full-suite, build and browser results are recorded by the integrating change owner separately. No hosted behavior, qualified clinical signoff, empirical calibration or educational effectiveness result is claimed here.
