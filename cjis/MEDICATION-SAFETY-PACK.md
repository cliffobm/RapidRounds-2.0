# Medication safety and toxicity pack

Original educational drafts, December 6, 2026. Independent clinical review and empirical difficulty calibration remain pending.

## Learning focus

Medication safety requires reconstructing what the patient received, when exposure occurred, what changed in elimination or sensitivity, and whether the response remains safe. These items test competing interpretations and plans rather than using a drug name or an isolated concentration as the answer.

The pack adds 20 Practice questions within the existing Medication decisions collection: ten Challenge and ten Advanced. The collection grows from 15 to 35 items (five Foundation, 15 Challenge, 15 Advanced); the complete Practice library grows from 320 to 340 across the same 20 collections. Topics cover lithium (five), opioids/benzodiazepines (five), insulin/nutrition/renal context (four), anticoagulants (three), and digoxin (three). Each question contains case-specific cues, an independently assigned NCJMM function, per-option explanations, distractor reasoning-error metadata, a debrief, and current references. Advanced items include conflicting evidence, anticipation and uncertainty. These are editorial reasoning labels, not measured levels of ability.

Two unfolding-case families provide four distinct authored patient courses and 24 linked decisions:

- **Lithium accumulation:** an unchanged prescription during fluid loss/renal injury and a separate new-interaction/uncertain-exposure timeline. Evaluate the examination and serial data together; a previous stable result or improving concentration does not resolve every safety concern.
- **Recurrent hypoglycemia:** interrupted nutrition/renal change and a separate transition-related exposure problem. Treat the immediate low through the authorized pathway, reconstruct insulin exposure, adapt monitoring and reconcile the subsequent plan with actual nutrition and basal needs.

Each course uses the six NCJMM functions in order: recognize cues, analyze cues, prioritize hypotheses, generate solutions, take action and evaluate outcomes. Its formats are Select-N, matrix and single response, with explicit 0/1 scoring and 12 possible points. Explanations are available after each confirmed decision in Guided mode and after completion in Independent mode. Courses unfold along coherent authored timelines; they are not treatment-response simulations or automatically deteriorating patients.

The new medication-toxicity Study unit connects exposure/clearance, ventilation, insulin/nutrition and interpretation of concentration/coagulation data. Four retrieval checks and links from the cases support remediation. Existing navigation is retained; new books or medication classes do not create top-level app sections.

## RR material and clinical updating

All source files stayed read-only. Relevant recovered Pharmacology 7e chapters are 1, 3, 8, 12, 26, 28, 42, 45 and 52. Their automated total of 172 answer markers is not a validated count of unique questions. Representative excerpts were read for concepts and weaknesses. The 299-page Pharmacology 9e (2017) bank was text-searched for lithium, digoxin, naloxone, hypoglycemia and warfarin, with ten representative pages saved for targeted review (PDF pages 15, 16, 19, 31, 37, 38, 42, 43, 126 and 128). This does not establish a clinical review of the whole bank. Question Bank Additions paragraphs 14001–14009 were revisited for its incorrect blanket statement about lithium adverse effects.

Concepts were retained while rejecting outdated or overgeneralized source rules. Examples include the old universal U-100 syringe claim, automatic reduction of both highly protein-bound medicines, a broad lithium maintenance range/age exclusion, and the claim that lithium has no effects on vision, gastrointestinal symptoms or consciousness. Bank-cited textbook page numbers are provenance labels, not claims that those textbook pages were independently examined.

New patients, data, prompts, choices, and rationales are original. Raw commercial stems, answer explanations and private extracts are excluded from the repository. Private source-search metadata and samples remain in the parent project's `material-analysis/` directory. Any future direct reuse of publisher wording still requires resolving its publication rights.

## Evidence and review limits

Clinical keys were checked against current primary sources, including the registered references below and item-specific label references. Product formulation, exposure timing and clinical context remain explicit. Medication doses appearing in a fictional MAR are case data, not an app dosing protocol. Actions that require orders or an institutional pathway say so. The pack supplies no independent nurse-prescribed antidote, fluid, insulin-correction or dialysis rule.

- [DailyMed lithium carbonate labeling](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=c4973d87-d014-42f4-ba13-ae628ca1a451).
- [EXTRIP lithium recommendations](https://www.extrip-workgroup.org/lithium).
- [DailyMed naloxone injection labeling](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e6467385-6990-498c-8a0e-f4a40ef33cb7).
- [DailyMed digoxin tablet labeling](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=dba3b3f7-3ff2-4996-8653-b0e54a398bf9).
- [Eliquis prescribing information](https://packageinserts.bms.com/pi/pi_eliquis.pdf).
- [ADA 2026 hospital standards](https://doi.org/10.2337/dc26-s016).

Static validation checks schema, cue links, keys, coverage and obvious language problems. Independent editorial reading checks for ambiguity, implausible alternatives, unequal option scope, answer-position/length patterns and clinical timeline consistency. Neither process substitutes for named qualified clinical approval or learner data on difficulty/discrimination. Clinical approval and software-test success are separate statuses.

## Preservation and release boundaries

The existing 320 questions remain an exact hash-checked prefix of the expanded runtime bank, preserving `practice-1:73e13ea1` without bundling a duplicate 320-question snapshot. If a later change edits a published prefix question, its exact definitions must first be archived. Earlier 300-, 196- and 136-question revisions remain unchanged. Existing case definitions, scoring, saved answers, and session ownership remain intact.

The pack uses the existing account-scoped case player, Progress, feedback and topic selection. It adds no database schema, migration, production service, or new durable storage feature. Durable challenge capture remains disabled. Work targets the development/review flow; `main` and the production database stay unchanged. Release-specific commits, test results and deployment evidence are recorded separately after verification.

## Executed local checks

On December 6, 2026, the complete unit suite passed **607/607**, the eight legacy adapter tests passed, `cjis:check` reported 340 generated questions with zero schema errors or editorial flags, and the production build completed successfully. The broader educational inventory contains 1,535 instances: its 48 new medication instances have zero static clarity/alignment/obvious-choice flags. This is a wording scan, not clinical approval or measured discrimination.

Eight targeted production-build browser checks passed: all seven clinical Study units, both new ten-question Practice sessions, all four new case courses, and Rounds discovery/recovery. They verify saved responses, reload/resume, detailed review, 90% Practice results and 10/12-point case results, remediation links, phone overflow, and light/dark accessibility checks. Hosted CI and the final review deployment are checked separately before publication is reported.
