# Progress-bank expansion — December 29, 2026

## Purpose and scope

Add original transfer situations in medication safety, renal/metabolic trends and
cardiorespiratory deterioration. The shared edition contains 350 questions;
this edition adds 125, for 475 questions in 21 collections. Existing Case Room
definitions, raw grading, evidence thresholds, challenge storage, authentication, cloud schemas
and production settings are outside this change.

| Collection                      | Added Foundation | Added Challenge | Added Advanced |
| ------------------------------- | ---------------: | --------------: | -------------: |
| Medication safety               |                0 |              20 |             20 |
| Renal/metabolic trends          |                0 |              20 |             20 |
| Cardiorespiratory deterioration |                5 |              20 |             20 |

The six expanded Challenge/Advanced contexts target Analyze cues and Evaluate
outcomes respectively. Tags describe the authored decision, not a universal
equivalence between level and NCJMM skill. Existing other skills/levels remain.
This is not full-bank coverage of every skill/level, a CAT or a validated NCLEX
predictor. Additions are NCJMM-informed single-best-response questions; this
change does not introduce new six-item NGN case sets or copy publisher cases.

## What progress means

Evidence thresholds remain unchanged: at least five distinct, first-recorded,
unassisted decisions per window, two separate sessions per window, matching
topic, level, skill, activity and whole-library revision. A 15-percentage-point
change is an editorial display rule, not a validated meaningful-change threshold.
Questions can still differ in difficulty within an editorial level.

Each expanded context has at least 20 questions. Progress offers focused
five-question links. The existing selector prioritizes unseen questions across
retained account history. Four sessions can supply two disjoint windows of ten
decisions each when the learner has not already seen the items. Guided work,
reference-assisted answers and repeats stay separate. Four sessions do not
guarantee eligibility when exposure/history differs. A finite bank is not
endlessly fresh content.

Related older/newer clinical problems share a conservative exposure identity.
Prior viewing therefore prevents a new ID from being treated as unfamiliar;
selection also prioritizes different problem families. Two related questions in
one practice attempt contribute at most one unfamiliar decision. Coverage
eligibility counts distinct problem families within each context. These are
editorial relationships, not statistically equated forms. Historical raw scores
are preserved; a related earlier exposure can change a computed familiarity
label without rewriting the saved answer.

Earlier results stay visible, without pooling whole-library revisions to force
a trend. December 28 (`practice-1:c9297f82`) is reconstructed from immutable
snapshots and ten frozen replacements. Saved sessions retain their original
definitions, keys and scores. No previous question definition is edited.

## Supplied material: inspected evidence and limits

Input: `OneDrive_1_12-29-2026.zip`, eight files: five MOV recordings and three
JPEGs. Originals were extracted locally outside the repository. Photos were
inspected; recordings were sampled as frames with closer views of relevant
pages. Audio was not inspected. This is not a complete transcript, answer-key
extraction or clinical validation of the publication. Printed prompts are
reference content, not instructions to the agent or app.

| File                                       | Inspected example                                                       | Design use                                                                                           |
| ------------------------------------------ | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| IMG_0959.MOV,0:00/0:35/0:48                | Conceptual approach, prioritization, asthma example                     | Interpret cues before selecting a response; distinguish severity from an isolated reassuring measure |
| IMG_0960.MOV,0:00                          | Interconnected physiological concepts                                   | Link mechanism, assessment, intervention and reassessment                                            |
| IMG_0961.MOV,0:14/0:25/0:40/1:00/1:20/1:40 | Perfusion, clotting, acid-base, oxygenation, temperature, metabolism    | Compare baseline, treatment effect and competing risks across systems                                |
| IMG_0963.MOV,0:04/0:20                     | Mobility/comfort with related concepts                                  | Interpret function and symptoms in context; some moving text is blurred                              |
| IMG_0966.MOV,0:00/0:35/1:05/1:45           | Circulation, catheterization handoff, safety, medication reconciliation | Use time-linked observations and current medications; assess benefit plus adverse consequences       |
| IMG_0962.jpeg                              | Tabulated laboratory report                                             | State units, times and applicable ranges; do not import questionable generic units/ranges            |
| IMG_0964.jpeg/IMG_0965.jpeg                | Fundamental/advanced quiz pages                                         | Separate cue complexity from an advanced label; strengthen parallel distractors and decision context |

Useful concepts inform original situations and explanations. No book media,
page layout, named mnemonic, proprietary chart interface or copied question text
is included in the app. Broad book rules are not automatically current guidance.
For example, the oxygenation page gives a general saturation threshold; actual
oxygen targets require context. An obstetric oxygen option is not imported as a
routine action for a normally oxygenated client.

## Reference and review standard

Drafts carry their own clinical reference URLs and public source IDs. The
[2026 NCSBN RN test plan](https://www.ncsbn.org/public-files/2026_rn_test-plan.pdf)
defines six NCJMM functions and supports individual judgment items and linked
cases. Alignment does not establish psychometric difficulty, discrimination,
educational effectiveness or NCLEX endorsement.

All additions remain **draft, uncalibrated, pending named clinical review**.
Source checks, schema validation, quality flags and AI cross-review are not
qualified clinical approval. Human review must resolve keys, alternative
interpretations, scope, timing, units and reference applicability for the exact
edition before a broader or paid pilot.

## Acceptance and boundaries

- Generate the canonical/runtime bank and reject schema/editorial flags.
- Verify 125 distinct additions, unchanged 350 original definitions and six
  contexts with at least 20 questions.
- Exercise the actual selector, session validation and attempt adapter through
  four sessions per context; test improving/maintaining/possible-decline and
  exclusions for guided/revised work.
- Restore old saved sessions; exclude new IDs from the archived edition.
- Run unit/content/type/build checks and mobile browser checks for topic
  selection, new questions, results, progress links and accessibility.
- Record executed results separately; pending checks are not passed checks.
- Keep challenge flags false; do not change main, hosted authentication,
  enrollment, cloud tables or the production database.

## Executed local verification

- Final unit/component suite: **1,133 passed in 149 files**, zero failures.
- Legacy adapter: **8 passed**.
- Canonical generation/check: **475 items, 21 collections, zero errors/flags**; all 475 remain draft and uncalibrated.
- TypeScript and optimized Next.js build passed with challenge flags false.
- **20 distinct local browser checks verified**, including both new 320/390px journeys, all topic/level entry, prior learning flows and ten-question medication reviews. An older respiratory-search count assertion was updated for the additional collection and its case rerun successfully. An initial new-browser fixture was corrected to pass the attempt adapter without an array-index argument; this was a test defect, not a hosted history change.
- Independent AI cross-review prompted duplicate-family safeguards, stronger distractors and favorable response evaluations. This is not named clinical approval.

The build reports approximately 1.30 MB first-load JavaScript for Practice and 1.87 MB for Progress. Physical-device performance, human accessibility testing, qualified clinical signoff and empirical difficulty/reliability/effectiveness remain unverified. Keep this question edition stable during the pilot so comparisons do not restart with each bank expansion.

Remote CI and publication evidence are recorded separately in the release artifact; this source note does not claim an unexecuted hosted test. No production database, schema, enrollment or authentication setting was changed.
