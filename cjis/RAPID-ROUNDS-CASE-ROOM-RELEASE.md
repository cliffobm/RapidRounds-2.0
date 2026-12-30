# Rapid Rounds and Case Room review release

Home now leads to independent mixed five- or ten-question Rapid Rounds. Practice provides topic- or judgment-skill-focused learning, while patient encounters and unfolding cases are gathered in Case Room. Two new flagship challenges deepen renal/metabolic and cardiorespiratory decision-making without overwriting any published case.

## Routes and retained learning

- `/rapid-rounds` selects a mixed set at Foundation, Challenge or Advanced. Answers and explanations are separated until the result. Timing is optional elsewhere; these rounds do not impose a countdown.
- Existing `/rapid-rounds?case=...`, `resume`, `revision` and `variant` links redirect to `/case-room/encounters` with their original identifiers intact. Existing case URLs remain valid.
- `/case-room` promotes the two flagship Case Challenges and provides the searchable case catalog. Optional history and explanatory copy are collapsed. Required current observations remain visible.
- Results provide separate topic and judgment-skill Practice links. A sparse intersection is never silently broadened or mislabeled. A short set suggests something to revisit rather than establishing a competence deficit.
- The mixed and focused surfaces use the same canonical question identities and ordinary `practice` history protocol. New sessions add optional surface/skill fields. Older field-free sessions and immutable question revisions remain readable.
- Selection favors unseen questions in the available account history, balances skills and topics, and avoids previously stored ordered sets where another permutation is found. A finite bank permits intentional repeated questions. Login and reload restore the pinned question order, selected draft and committed responses; they do not start a new round.
- New flagship IDs preserve all earlier definitions and scores. Each flagship has two distinct twelve-decision courses, six Bloom stages, all six NCJMM skills, embedded challenge decisions and structured plan/handoff tasks. Every decision retains equal credit, including partial credit within structured tasks.

## Review boundaries

Implementation branch: `codex/rapid-rounds-case-challenges`, based on the published `2bfa152945102cee581a43508bce9f1018a4c939`.

Publish only to the existing `rapidrounds-cjis-review` Preview and shared review alias. After CI passes, the existing development review branch may advance to the exact tested commit so its established invitation/login/cloud settings are preserved. Main and production must not advance.

Both challenge-benchmark flags remain false. Case Challenges use ordinary owner-scoped learning progress and do not enable the separate benchmark/challenge capture service. No database migration or auth-provider change is needed for these UI and content changes.

The feature branch has a separate restricted Preview configuration with signup closed; the shared review retains its existing invitation-only signup. Do not copy or expose private server credentials to publish this feature.

## Verification

Local focused mixed-round, targeted-feedback, Home and compatibility checks: 37 passed. Existing practice, navigation, progress, retired-session and auth-destination regressions: 63 passed. These are bounded local runs, not the final full-suite result.

A serialized no-emit TypeScript check passed after allowing the compiler a 1 GB heap. An earlier 512 MB-capped run exhausted that artificial limit. Full regression, build, browser, account isolation and accessibility outcomes must still be recorded from the actual CI run and hosted smoke before declaring release complete.

Clinical references are included in each flagship. Independent AI editorial review covers the four patient courses, distractor logic, time-linked physiology and plan rubrics; it is not qualified clinical approval. Both cases retain draft status and require clinical sign-off before production use.

Record the exact final commit, CI run, Preview deployment and hosted checks in the release report/PR. Never store invitation bearer URLs, credentials, personal tester information or browser authentication state here.
