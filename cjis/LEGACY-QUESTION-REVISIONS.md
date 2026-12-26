# Flagged legacy question revisions

Ten new original clinical-judgment items replace the educational tasks behind the explicitly flagged abbreviated questions and five closely related generic prompts. They are distinct successors, not in-place edits to the 68 imported definitions. `legacyReplacementMap` records the original item and its successor in the same topic collection. Earlier source wording, answer keys and saved attempts remain resolvable under their original revisions.

The ten successors comprise nine Challenge and one Advanced single-best-response items. They apply the app's existing versioned CJIS question contract, independently assigned NCJMM skills, explicit decision-relevant cues, clinically plausible distractors, error tags, option-specific explanations and debriefs. The Advanced ventilation item includes competing evidence, a contingency and an explicit limit to certainty. These are NGN/NCJMM-aligned formative stand-alone questions; they are not a claim of official NCLEX endorsement, complete NGN format replication, clinical approval or measured item discrimination.

## Replacement scope

| Original bank and task                                            | Original ID                            | Successor ID suffix               | Reasoning level / NCJMM skill     |
| ----------------------------------------------------------------- | -------------------------------------- | --------------------------------- | --------------------------------- |
| Acute coronary syndromes: “Diagnosis?”                            | `95301f66-af4a-4012-becb-102a8fcef642` | `acs-ischemic-injury`             | Challenge / Prioritize hypotheses |
| Critical care: primary survey                                     | `43fda3ea-d1a3-45ec-95fa-5471fb5c0152` | `trauma-airway-priority`          | Challenge / Take action           |
| Hypertension: “hypertensive urgency”                              | `htn-3`                                | `hypertension-without-injury`     | Challenge / Generate solutions    |
| Heart sounds: “Best answer”                                       | `30ec6c90-3edc-4868-bc2f-00014b2e9ffe` | `heart-sound-murmur-timing`       | Challenge / Analyze cues          |
| Ventilation: plateau pressure with preserved minute volume        | `pulm-demo-1`                          | `ventilation-pressure-clearance`  | Advanced / Generate solutions     |
| Critical care: “Pick the best set” for multiple-organ dysfunction | `7be87882-26a7-4b01-bc8d-4ef7393ca182` | `infection-multiple-organ-trends` | Challenge / Evaluate outcomes     |
| Critical care: agitation during fentanyl/benzodiazepine infusion  | `b7561b97-5f1f-4adc-a311-559b4e4ffd10` | `sedation-agitation-assessment`   | Challenge / Take action           |
| Shock: “Best definition”                                          | `cacbca99-0894-4bdd-847b-1478274806bc` | `shock-preserved-pressure`        | Challenge / Analyze cues          |
| Neurologic assessment: abbreviated aphasia vignette               | `neuro-demo-1`                         | `stroke-improving-deficit`        | Challenge / Take action           |
| Sepsis: “Choose the best phrase”                                  | `6ed0562b-5707-48fe-a441-7ebcb16a063c` | `sepsis-organ-dysfunction`        | Challenge / Analyze cues          |

Every successor ID begins `v2-legacy-ngn-`. All ten were introduced at content revision `2026-12-22.1`. The December 26 independent-review update advances only ACS, heart sounds, ventilation, sedation and sepsis to `2026-12-26.1`; the five other successors retain their published revision. The `v2-` prefix follows the existing canonical schema. Correct positions vary deterministically and remain unchanged by this review.

## Substantive clinical and educational changes

- **Coronary symptoms:** The learner integrates ongoing symptoms, dynamic troponin and new ST depression rather than picking a diagnosis from a one-line definition. A rising troponin establishes acute injury in the stated assay context; ischemic features drive urgent evaluation without claiming that the nurse can determine plaque rupture from these data alone.
- **Primary survey:** The stem explicitly excludes an identified catastrophic external bleed and adds evidence of an obstructed airway. It asks for coordinated airway support with spinal protection, not imaging or a score-based automatic intubation rule. The GCS score of 12 is a risk cue, not an intubation prescription.
- **Severe hypertension:** The new case is explicitly nonpregnant, assessed for acute target-organ injury and suitable for an outpatient plan. It distinguishes timely prescriber-directed oral therapy and access/follow-up from aggressive acute normalization. No fixed 24–48-hour normalization target is taught.
- **Heart sounds:** The nurse uses the carotid relationship to identify S1 and correct a handoff's murmur timing. The apex does not define a murmur as diastolic, and the item does not infer a valve diagnosis from location alone.
- **Ventilation:** The new item defines tidal volume and minute ventilation through the actual settings and explains why preserving their product does not guarantee equal alveolar ventilation. A high valid plateau pressure prompts protocol-directed review with pressure, exhalation and blood-gas reassessment. The nurse proposes and monitors the team plan rather than independently prescribing ventilator settings.
- **Multiple-organ dysfunction:** The learner evaluates worsening oxygen need, mentation, kidney and coagulation findings despite a better temperature and supported pressure. The rationale does not diagnose disseminated intravascular coagulation or one cause from these observations alone.
- **Sedation:** The priority is protection plus airway/breathing, equipment and pain assessment, followed by the authorized individualized plan. Being on an analgesic infusion does not demonstrate analgesia is adequate. Daily awakening and breathing trials require readiness and safety assessment, not agitation as a proxy.
- **Shock:** The learner recognizes converging perfusion changes before pronounced hypotension and avoids treating a preserved pressure as proof of adequate organ flow. The case does not prescribe fluid or blood products without assessment of the cause and response.
- **Stroke:** A noncontrast CT without hemorrhage does **not** exclude early ischemic stroke. Persistent disabling aphasia remains time sensitive despite improving arm strength. Last-known-well and discovery times are separate; eligibility for treatment requires specialist assessment.
- **Sepsis:** New organ dysfunction during infection triggers urgent reassessment even without fever or hypotension. Infection is a context for concern, not an instruction to attribute every cognitive or kidney change to sepsis without considering alternatives.

## Reported anaphylaxis wording and saved editions

At revision `2026-12-22.1`, the advanced recurrent-anaphylaxis item clarified that the suspected IV antibiotic was stopped and not restarted, replacing the ambiguous phrase “infusion trigger.” Revision `2026-12-26.1` aligns its primary skill with Take action, asks which response to initiate immediately and clarifies the corticosteroid distractor rationale. Its C/index-2 key still prioritizes emergency response, IM epinephrine per protocol, and airway/circulatory support despite clear skin and removal of the suspected exposure. The [RCUK 2025 special-circumstances guidance](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/special-circumstances-guidelines) supports the emergency-treatment distinction.

The exact 350-item December 24 review edition is now frozen as `archives/practice-2026-12-24.json` (`practice-1:6398c4de`), preserving its original competency tags, wording, explanations and keys. The updated six-item edition is `practice-1:d6e5a00`; the other 344 definitions remain identical. Saved sessions, grades and competency observations continue to use their recorded edition. No historical skill remapping is performed. See the [independent-review change record](INDEPENDENT-CLINICAL-REVIEW-2026-12-26.md).

The previously published 340-item library is frozen as `archives/practice-2026-12-21.json` (`practice-1:3e2b6b53`). Its 320-item predecessor continues to resolve from that frozen snapshot. Earlier saved work uses its original definitions and answer keys. A narrow display clarification explains the old infusion phrase without adding a drug identity to historical content or regrading it.

Fresh `/quiz?bank=…` links open the current reviewed collection. A valid saved original quiz resumes its original edition with an explicit option to use updated questions; choosing that option preserves the original checkpoint. Malformed saved work remains available for recovery rather than being overwritten. Edition selection respects the signed-in learner's storage scope. Starting from the original `/quiz` entry loads the persisted session at its canonical `/practice` URL. This full-page handoff avoids leaving a new question on an old quiz address if a client-side route transition does not commit; failed saves continue in place.

## Clearer results

Practice, Rapid Rounds and case results lead with one percentage, the original raw score and a compact answer breakdown. Detailed rationales, scoring methodology, thinking progression and references remain available on demand. One primary practice or remediation destination is emphasized; secondary destinations remain expandable. The existing score calculations, partial-credit rules, safety warnings, attempt history and evidence classifications are unchanged. An entirely unanswered attempt shows no percentage rather than inventing a grade.

## Evidence checked for this revision

- [NCSBN 2026 NCLEX-RN Test Plan](https://www.ncsbn.org/files/2026_rn_test-plan.pdf): clinical judgment process, client terminology and application-or-higher cognitive work. The six NCJMM skills are a framework for item design, not a psychometric validity certificate.
- [2025 AHA/ACC acute coronary syndromes guideline](https://www.ahajournals.org/doi/10.1161/CIR.0000000000001309): symptoms, ECG and serial troponin guide diagnosis and time-sensitive assessment.
- [NICE NG39 major trauma](https://www.nice.org.uk/guidance/ng39/chapter/Recommendations) and [NG41 spinal injury](https://www.nice.org.uk/guidance/ng41/chapter/recommendations): a life-threat primary survey includes catastrophic bleeding assessment and airway care with in-line spinal protection.
- [2025 AHA/ACC high blood pressure guideline summary](https://professional.heart.org/en/science-news/2025-high-blood-pressure-guideline/top-things-to-know): severe hypertension without evidence of acute target-organ damage should receive timely outpatient oral management. This is distinct from a hypertensive emergency.
- [University of Iowa, normal cardiac auscultation](https://umedics-series1.iowa.uiowa.edu/normal/auscIntro.html) and [Merck cardiac auscultation](https://www.merckmanuals.com/professional/cardiovascular-disorders/approach-to-the-cardiac-patient/cardiac-auscultation): S1, systolic timing and the apical/carotid relationship.
- [Merck acute hypoxemic respiratory failure/ARDS](https://www.merckmanuals.com/professional/critical-care-medicine/respiratory-failure-and-mechanical-ventilation/acute-hypoxemic-respiratory-failure-ahrf-ards) and the app's ventilation-mechanics reference: lung-protective settings, plateau pressure, exhalation and the difference between total minute ventilation and alveolar ventilation.
- [SCCM ICU Liberation bundle](https://www.sccm.org/clinical-resources/iculiberation-home/abcdef-bundles): pain assessment/management, individualized sedation goals and coordinated awakening/breathing safety assessment.
- [Surviving Sepsis Campaign 2026](https://www.sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-campaign-international-guidelines-for-management-of-sepsis-and-septic-shock-2026): ongoing perfusion/organ reassessment, individualized resuscitation and monitoring the response rather than one vital sign.
- [NICE NG128 stroke](https://www.nice.org.uk/guidance/ng128/chapter/recommendations), [American Stroke Association stroke symptoms](https://www.stroke.org/en/about-stroke/stroke-symptoms) and last-known-well documentation resources in the source registry: persistent focal deficits, urgent assessment and accurate timelines.

## Verification and limits

The content contract checks ten one-to-one source mappings, stable new IDs, required cue counts, scenario structure, the canonical/JSON schemas, distractor evidence, unchanged original definitions and the explicitly corrected airway/ventilation distinctions. Automated editorial checks cannot establish clinical approval, discrimination, real-world competence or improved outcomes. Final execution results and deployment details are recorded in the release PR after the complete app checks run.
