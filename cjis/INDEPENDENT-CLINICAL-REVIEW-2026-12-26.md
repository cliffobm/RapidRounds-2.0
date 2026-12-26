# December 26 independent clinical review changes

The supplied `RapidRounds_Dec24_Independent_Clinical_Review.xlsx` was reviewed against its pinned source, `ed90e03c52881603c6dd74900f04a0c1bc61047f`. Its eight worksheets assess 11 question definitions from the December 24 preview. The workbook found no confirmed unsafe answer key and identified two educational skill/task mismatches, several optional explanation refinements, and pending clinical/educator sign-offs.

This update implements the editorial changes in the review bank. Named clinical and educator sign-off remains pending; the workbook's empty approval fields are not treated as approval. Canonical questions remain `draft`, `clinical_review: null` and `uncalibrated`.

## Implemented findings

| Finding                                          | Current item                                                                                                               | Change                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F01                                              | Sepsis: `v2-legacy-ngn-sepsis-organ-dysfunction`                                                                           | Primary skill is Analyze cues: the learner connects already supplied organ findings into a concern. C/index 2, all choices, explanations and cue links are retained. Educator mapping adjudication remains pending.                                                                                              |
| F02                                              | Recurrent anaphylaxis: `v2-ac-anaphylaxis-mods-trauma-sedation-advanced-recurrent-airway-symptoms-after-apparent-recovery` | Primary skill is Take action; the prompt asks which response to initiate immediately. C/index 2 still prioritizes protocol-directed IM epinephrine and airway/circulation support. The stopped antibiotic, absent rash and recurrent hypotension remain explicit. Educator mapping adjudication remains pending. |
| H01                                              | ACS: `v2-legacy-ngn-acs-ischemic-injury`                                                                                   | The stated 14 ng/L threshold is explicitly the assay's 99th-percentile upper reference limit. The urgent ischemic-injury interpretation and B/index-1 key are retained.                                                                                                                                          |
| H02                                              | Ventilation: `v2-legacy-ngn-ventilation-pressure-clearance`                                                                | The debrief adds the usual ARDS plateau-pressure goal below 30 cm H2O, protocol-directed lower tidal volumes, and continuing pressure, expiratory-flow, pH and PaCO2 checks. It preserves clinician/RT direction and C/index 2.                                                                                  |
| H03                                              | Recurrent anaphylaxis                                                                                                      | The antihistamine/corticosteroid explanation distinguishes nonroutine corticosteroid use from clinician-directed selected refractory indications after initial resuscitation. It preserves immediate epinephrine priority.                                                                                       |
| H04a                                             | Heart sounds: `v2-legacy-ngn-heart-sound-murmur-timing`                                                                    | One overlapping diastolic distractor is replaced with a distinct systolic-ejection timing error. The nurse must compare the recorded S1-to-S2 interval with the proposed description. C/index 2 and all cue links remain intact.                                                                                 |
| H04b                                             | Sedation: `v2-legacy-ngn-sedation-agitation-assessment`                                                                    | The stem and prompt remove explicit wording that gives away the assessment-first response. The second nurse, tube-reaching, RASS +3, individualized target and D/index-3 key remain.                                                                                                                             |
| Clinical review / Option audit sedation teaching | Sedation                                                                                                                   | The debrief prefers reliable self-report, otherwise a validated Critical-Care Pain Observation Tool (CPOT) or Behavioral Pain Scale (BPS) assessment under local protocol.                                                                                                                                       |

These changes affect the shared master bank used by Practice and mixed Rapid Rounds. They do not require a different learner layout. The rationale/review controls expose the additional explanation through the existing flow.

## Editions and historical results

- Before editing, the exact generated 350-item bank was archived as `lib/learning/archives/practice-2026-12-24.json`. Its bytes match the pinned Git source and its library revision is `practice-1:6398c4de`.
- The six changed definitions advance independently to content revision `2026-12-26.1` (runtime prefix `2.0:`). The remaining 344 definitions are unchanged, including their revisions.
- The current library revision is `practice-1:d6e5a00`. Stable IDs, all 350 answer keys and option-ID order remain unchanged.
- The runtime resolver reconstructs the archived edition from the already bundled, immutable December 21 snapshot plus an 11-item frozen delta. The complete December 24 snapshot remains the independent verification fixture; no live current definitions are used to rebuild history. This avoids bundling another full copy of 339 shared definitions.
- The new archive resolver and saved-session revision allowlist preserve old sessions, their original skill-filter eligibility, raw answers, grading and competency evidence. No historical attempt or observation is reassigned to a new skill. No database migration is required.
- Fresh questions use the new tags. Earlier results continue to describe the question edition actually taken.

## Blueprint check

The bank remains 350 questions across 20 collections: 100 Foundation, 129 Challenge and 121 Advanced. Those are intended editorial tiers; this review does not establish measured difficulty or discrimination.

| Primary skill         | December 24 edition | Updated edition |
| --------------------- | ------------------: | --------------: |
| Recognize cues        |                  35 |              34 |
| Analyze cues          |                  74 |              75 |
| Prioritize hypotheses |                  55 |              55 |
| Generate solutions    |                  62 |              62 |
| Take action           |                  61 |              62 |
| Evaluate outcomes     |                  63 |              62 |

The two changes follow the scored task rather than a requested quota. Topic and tier totals remain unchanged.

## Evidence checked

- [NCSBN 2026 NCLEX-RN Test Plan](https://www.ncsbn.org/files/2026_rn_test-plan.pdf), Clinical Judgment section: linking recognized cues differs from implementing the priority response. A primary skill tag remains an educational judgment, not a competence certificate.
- [Fourth Universal Definition of Myocardial Infarction](https://academic.oup.com/eurheartj/article/40/3/237/5079081): the 99th-percentile threshold is assay-specific; serial change plus ischemic evidence informs the interpretation without establishing a plaque-rupture mechanism.
- [ATS/ESICM/SCCM ARDS ventilation guideline](https://www.thoracic.org/statements/resources/cc/ards-guidelines.pdf) and [NHLBI-hosted FACTT protocol](https://biolincc.nhlbi.nih.gov/media/studies/factt/Protocol.pdf): lower tidal volumes, plateau limits and monitored reassessment support protocol-directed care. The historical protocol is an implementation example, not a universal independent nursing order set.
- [RCUK 2025 special-circumstances guidance](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/special-circumstances-guidelines) and [detailed anaphylaxis guideline](https://www.resus.org.uk/sites/default/files/2021-05/Emergency%20Treatment%20of%20Anaphylaxis%20May%202021_0.pdf): emergency treatment remains appropriate without rash; adjunct medication must not delay IM epinephrine. Routine corticosteroids are not first-line treatment.
- [University-hosted cardiac auscultation teaching](https://umedics-series1.iowa.uiowa.edu/normal/auscIntro.html): the carotid relationship locates S1 and systole; a listening location does not establish murmur phase or a valve lesion.
- [SCCM PADIS guidance](https://www.sccm.org/clinical-resources/guidelines/guidelines/guidelines-for-the-prevention-and-management-of-pa): reliable self-report and validated behavioral pain assessment support individualized analgesia/sedation care.

## Items that remain pending

The workbook supplies no learner-response dataset or completed named sign-offs. Consequently, this update does not invent pass rates, item-total statistics, reliability, fairness findings or clinical competence claims, and does not relabel intended difficulty from the reviewer's subjective estimates.

A future calibration review needs stable ID plus item/library revision, the first response before feedback, prior-exposure status, assisted versus unassisted context, denominators and cohort characteristics. Repeat attempts must be analyzed separately. Item-total analysis must exclude the focal item from its comparison score; time alone cannot establish reasoning quality. Any collection or cloud-storage change for that work remains separate from this update.

## Verification and release boundary

Focused regressions cover exact historical resolution, current versus archived skill tags, unchanged keys and answer order, saved-session resume, retained progress, canonical draft/uncalibrated status, and the six revised definitions. Browser coverage exercises the current explanations and historical session flow. Executed full test/CI and preview-release results are recorded in the release PR.

Challenge storage remains disabled. Main, production, hosted authentication settings and the production database are outside this change. The supplied workbook remains unchanged.
