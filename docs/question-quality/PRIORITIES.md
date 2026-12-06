# Findings that still need resolution

The current Practice bank has 122 revised questions. The broader audit also includes older, directly reachable prototype and fallback routes. Completing an editorial review does not make those items production-ready. Clinical accuracy is unscored throughout; these findings need verification by a qualified clinical educator, followed by a versioned content revision where appropriate.

| Priority | Item references | Finding and next action |
| --- | --- | --- |
| Clinical context | `sample-scenario-fallback:2/q1`, `5/q3`, `7/q2` | Review the oxygen explanation, pediatric fluid-resuscitation instructions, and DKA fluid alternatives against current guidelines and the actual case context. The per-item notes contain primary sources. |
| Unsupported inference | `prototype-topic-test:cardiac/q1`, `cardiac/q3`; `prototype-adaptive:adaptive-hard-2` | The first keys STEMI without supplying ECG findings; the second imposes a serial order on actions that may need to occur together; the third does not adequately distinguish competing vasopressor decisions. Rewrite the contexts and decisions before release. |
| Malformed lead-in | `prototype-flipped-check:cardiac-checkpoint-1/q3`; `prototype-adaptive:adaptive-easy-2` | The true/false assertion is incomplete. The vital-sign question asks for a single priority but keys “All of the above.” Replace the lead-ins and align every alternative. |
| Unestablished cues | `evolving-case:medication-shift/a/1/challenge`, `kidney-trend/b/1/foundation`, `kidney-trend/b/1/challenge` | Keyed responses introduce oxygen support or crackles that are not established in the visible handover and observation trend. Supply the necessary finding or rebuild the question; do not infer it from hidden authoring evidence. |
| Action versus interpretation | `guided-case:sepsis/3`, `tavr/3`; `evolving-case:pancreas-balance/b/2/challenge`, `skin-systemic/b/5/advanced`, `leg-to-lung/a/4/advanced`; `rapid-response:hidden-loss/drain-change` | Some remaining prompts request a concern or interpretation while choices describe actions. Revise these using explicit new case revisions so saved cases keep their original questions. |
| Competing priorities | `evolving-case:leg-to-lung/b/2/challenge`, `pancreas-balance/b/5/foundation` | Ensure the question acknowledges urgent breathing concerns already present before asking about a later bleeding or nutrition decision. |
| Unsupported intent | `evolving-case:nutrition-context/a/1/advanced` | The keyed response calls the weight loss unintentional without clearly establishing intent. Clarify the history before asking the learner to interpret it. |
| Distractor strength | All formats; see each review ledger | Many alternatives remain too easily eliminated, particularly in advanced cases. Replace them with plausible competing actions or explanations tied to the same cues. Preserve the clinical decision and verify each replacement. |
| Requested Marley wording | `practice:v2-cv-sound-c2` | The prompt now asks for the management action and uses the user's exact revision. The requested unsafe exercise and routine follow-up distractors still make elimination easy. Do not use the wording correction as evidence of high discrimination. |

The source contains some simulation-process sentences that the existing `clinicalNarrative` renderer already removes. Those were checked against the rendering code and are not reported as confirmed learner-visible defects.

The full item text, editorial estimates, unresolved findings and source notes are in [audit.generated.json](audit.generated.json). No point-biserial correlation, clinical signoff, or improvement in learner outcomes has been established by this audit.
