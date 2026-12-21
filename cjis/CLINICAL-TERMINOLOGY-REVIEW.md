# Clinical terminology review

This release improves learner-facing language without changing question definitions, answer keys, difficulty, clinical thresholds or saved-session hashes. It is an editorial terminology review, not a claim of qualified clinical approval or complete NCLEX validation.

## Terminology standard

The [NCSBN 2026 NCLEX-RN Test Plan](https://www.ncsbn.org/public-files/2026_rn_test-plan.pdf) uses **client** for individuals, families and groups, and identifies practice within the legal scope of practice. RapidRounds adopts **client** consistently in its learner-facing questions, rationales and case copy. This does not mean that “patient” has recently become prohibited in professional clinical language.

The same test plan distinguishes a medication **prescription** from an **order** for another intervention. Those terms are not interchangeable global replacements. Neither “physician” nor “provider” is automatically wrong: preserve a specified clinician's role when the case requires it, and use “health care provider” when the role is intentionally general.

The [AHA 2025 Adult Basic Life Support guidance](https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-basic-life-support) distinguishes respiratory and cardiac arrest and calls for timely emergency-system activation. Consequently, this release does **not** turn every emergency-system activation into a rapid response call. The correct team depends on the setting and the client's condition.

## Reported item

`cardiorespiratory-review-urgent-breathing-response`, option B, concerns an inpatient with a pulse, worsening responsiveness and shallow respirations. Its learner-facing wording is:

> Activate the rapid response team and assess and support the client’s airway and breathing within your scope of practice.

The other answer choices, clinical data and correct key remain unchanged. Emergency help and immediate assessment/support occur together; an acceptable oxygen saturation on supplemental oxygen does not justify waiting to address inadequate ventilation.

## Master-bank audit

The audit inspected all **340 current master-bank items** across **20 collections**, together with the **68 imported questions** reachable through the ten legacy banks. Counts below are occurrences in learner-copy fields in the current generated master bank; identifiers, references, answer keys and source metadata are excluded. Counts indicate editorial review candidates, not clinical errors.

| Wording                 | Items | Strings | Disposition                                                                                                                                       |
| ----------------------- | ----: | ------: | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| patient / patients      |   290 |     567 | Display client / clients, preserving possessives and capitalization.                                                                              |
| handover / handovers    |    25 |      33 | Display handoff / handoffs consistently.                                                                                                          |
| arousal / arousability  |    10 |      19 | Clarify selected awkward phrases as alertness, waking or response to stimulation. Retain terms where a broader substitution would change meaning. |
| abbreviated gas wording |     3 |       4 | Clarify known blood-gas phrases; retain expired-gas and alveolar-gas terminology.                                                                 |

No occurrences of the screened stigmatizing expressions “drug abuser,” “noncompliant,” “senile” or “mentally retarded” were found in the current master-bank learner copy. This is a limited terminology screen, not proof that every item is free of bias.

Specific master-bank improvements include:

- `v2-ac-pulm-template-challenge-hypercapnia-despite-acceptable-saturation`: “repeat gas assessment” becomes “repeat blood gas measurement”; its opaque rationale about findings being “concordant” now states that the blood-gas results and change in alertness indicate worsening ventilation, which pulse oximetry does not measure.
- `v2-ac-pulm-template-challenge-equal-minute-volume-with-different-breathing-patterns`: the distractor's “gas trend” explicitly refers to the blood gas.
- `v2-ac-pulm-template-advanced-a-normalizing-carbon-dioxide-in-exhausted-asthma`: the rationale identifies the blood-gas trend and reduced alertness rather than contrasting “consciousness” with “normalization.”
- Opioid and neurologic items: “initial arousal response” and “brief arousal response” become “initial return of alertness” and “brief return of alertness”; selected “reduced arousal” phrases become “reduced alertness.” The neutral wording preserves whether the source describes medication reversal, stimulation or another cause. A transient return of alertness does not establish sustained respiratory recovery. The medication lesson's “New poor arousal with slow, shallow breathing” becomes “New difficulty waking with slow, shallow breathing.”
- Neurologic cue-classification columns explicitly describe whether a finding supports current deterioration, helps exclude an alternative cause or provides historical context. The underlying cue classification and correct column IDs are unchanged.
- A second hospital-based neurologic deterioration option names the rapid response team and scope of practice while retaining GCS trend reporting. The monitored NIV case expands “repeat-gas timing” to “repeat blood gas timing.”
- Sepsis-case phrases such as “multidomain evidence” and “closes the multidomain perfusion loop” now identify combined clinical findings and the mental-status, skin and urine-output assessments involved. This is wording clarification, not an added assessment or a different scoring rule.

## Exceptions and limits

- Preserve the established terms **patient-controlled analgesia (PCA)** and **patient–ventilator** interaction/synchrony; “client-controlled analgesia” would introduce unfamiliar terminology.
- Preserve official citation titles, URLs, reference identities, content IDs, storage keys and revision hashes. The display helper leaves embedded HTTP/HTTPS URLs intact, and callers must not apply it to reference titles or metadata.
- Do not globally turn “observations” into “vital signs.” Some observations include neurologic examination, urine output and other findings outside the vital signs.
- Do not globally replace “gas” with “blood gas.” Expired carbon dioxide, alveolar gas and inspired gas describe different measurements or concepts.
- Do not equate **arousability**, **alertness**, **orientation** and **responsiveness** in all contexts. Only the documented narrow phrase replacements are used.
- Regional terms such as “handover,” “ward” and “medicines” are not inherently outdated. Handoff is adopted for interface consistency, rather than as a claim that other English usage is clinically incorrect.
- Legacy questions include abbreviated prompts such as “Diagnosis?”, “First in primary survey:” and “Lower plateau pressure while preserving VE?”. Their original definitions remain available for saved answers; this presentation revision does not silently replace their clinical task or regrade them. Deeper legacy-item rewrites require new content revisions and the existing archive-preservation workflow.

## Implementation and checks

`lib/learning/clinical-language.ts` exports the pure, idempotent `clinicalText(string)` display helper. Components apply it only while rendering learner-facing text. The raw source data remains unchanged, so historical answers continue to resolve against their original content and scoring. Generic cardiac-arrest or community emergency activation is not rewritten as rapid response activation.

Nine focused helper tests were executed and passed. They cover the reported item, source immutability, unchanged answer key and item ID, case/possessives, PCA and patient–ventilator terms, embedded URLs, emergency-team distinctions, blood-gas specificity, clinical units, clinical cue-classification language, reviewed case phrases and repeated application. Integration tests and final release evidence are recorded separately by the release owner.
