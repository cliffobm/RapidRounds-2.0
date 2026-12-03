# Rapid Rounds experience revision

The flagship encounter is one patient and four focused prompts for a newly
licensed RN in adult acute care. The navy/mint visual identity and existing logo
are retained. Practice supplies focused follow-up; Study supplies explanations.
Earlier activity routes and saved content versions remain available.

| Improvement           | Implemented behavior                                                                                                                                                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phone focus           | Full-height progress labels, compact header, global navigation hidden during an active encounter, reachable actions and safe-area spacing. The same focus treatment covers the earlier active practice formats.                        |
| Brief encounters      | Scan-friendly baseline cards, optional full handoff and deep explanations, elapsed clock hidden by default. Countdown is an explicit choice.                                                                                           |
| Item construction     | Independent deterministic Fisher–Yates option ordering and varied authored matrix classifications. Older attempts retain their original ordering and keys.                                                                             |
| One entry point       | Home recommends a Rapid Round. Rounds presents the flagship first, with earlier formats grouped under a secondary disclosure.                                                                                                          |
| Reasoning demands     | Plausible competing interpretations, exposure timelines, verification and partial response. Six optional knowledge warm-ups stay separate from 34 judgment decisions.                                                                  |
| Explanations          | Normal physiology → change → findings → decision → reassessment, plus feedback on the selected alternative. Deep explanations remain optional during a guided encounter.                                                               |
| Scenario writing      | Two contrasting authored updates per encounter, interpretation, a fictional learner-written clue and self-comparison. Writing is ungraded and does not alter first responses.                                                          |
| Durable progress      | Account-owned immutable completed attempts, versioned checkpoints, explicit conflict resolution, lifetime account counts and paginated history/export. Unassigned earlier device history is imported only after the learner claims it. |
| Next practice         | A missed concept selects a contrasting patient and links to a relevant five-question practice set and reasoning lesson. Guided, independent, skipped warm-up and thinking-prompt conditions stay visible.                              |
| Review accountability | Reviewer membership, exact-revision review records, clinical checks, feedback responses and links to changed published items. Home shows responses to the signed-in learner's own reports.                                             |

## Blueprint and content versions

The NR723 assessment-design blueprint remains 40 prompts: respiratory 8,
perfusion 8, infection 6, fluids 6, medication 6, communication 4 and reassessment 2. Cognitive targets remain remember 2, understand 4, apply 18 and analyze 16.
There are 32 single-best-answer prompts and 8 four-row matrices; a matrix is one
point with equal row credit. Six prerequisites have no primary CJMM label.

Completed Rapid Round records include the original selected response IDs as
well as the result. A completed encounter can therefore be reconstructed after
its recent checkpoint expires. Older account attempts are fetched by an
owner-filtered reference. If two devices submit the same completion ID, the
first account record is canonical; a later save cannot replace its responses.

The original `2026-11-24.1` bank is archived as immutable source. New sessions
use `2026-12-03.1`. Resume selects content by the saved revision, never by the
latest answer key. A completed attempt keeps its completion time even if the
learner later writes a clue. The first completion record is insert-only.

Scenario writing adapts principles from the 2025 gamified scenario-writing
trial (doi:10.1186/s12909-025-07079-w). The app does not reproduce the trial's
team intervention, duration or facilitator debrief. The activity provides
authored comparisons rather than automatic evaluation of clinical prose.

## Progress and privacy

The account identity is verified on the server and must be an existing invited
tester with protected membership. Browser preferences and unsent feedback
drafts are excluded from learning synchronization. Each signed-in account has a
separate device cache. Only already UUID-tagged pilot rounds migrate
automatically. Generic earlier device activities require an explicit ownership
confirmation on Progress.

`rr_learning_attempts` is append-only for learners. `rr_learning_records` uses a
version comparison and a database trigger requiring increments of exactly one.
An unchanged account version permits an unsent local checkpoint to continue;
remote-only changes hydrate the device; changes on both sides require a choice.
Completion ID sets merge without replacing existing completions. The browser
caches 200 attempts and 30 round checkpoints; lifetime counts and complete
history use the account tables rather than those recent lists. When offline,
the app shows device mode and retries account saving; local storage limits still
apply. Progress reports show the actual saving state.

The server client is restricted to the isolated tester project's Auth service,
the feedback/membership tables and the new learning/review tables and summary
RPC. Only `/api/item-feedback`, `/api/learning-progress` and
`/api/content-review` are exceptions to the review API block. Inherited payment,
AI, metrics and application database endpoints remain disabled. No service-role
credential is used.

## Clinical review and feedback resolution

Reviewers inspect the complete encounter, answer keys, alternative explanations,
sources and scenario-writing comparisons from Feedback. A review identifies the
reviewer and supplied credentials, captures six checks and appends an exact
revision verdict. A later review can request changes without editing the earlier
record. No automated test supplies clinical sign-off.

“Updated” feedback requires a newer changed item available in the running
published bank. The server derives its revision and encounter link. A reviewer
must still check that the change addresses the report. The current version,
unknown versions and unversioned legacy items cannot be marked updated through
this workflow; an explanation can be provided while a revision is prepared.
Clinical review status is shown for the exact revision and remains pending until
a human records a review.

## Verification and release

Run `npm test`, `npm run typecheck`, `npm run build`, `npm run test:cjis`,
`npm run cjis:check`, and both Playwright configurations. Browser coverage
includes phone light/dark layouts, guided/independent modes, every new encounter,
writing persistence, archived keys and existing activity routes. Server tests
cover identity boundaries, stale checkpoint conflicts, reviewer restrictions
and immutable responses. Database checks run inside a rolled-back transaction.

The additive migration is `20261203162806_learning_history_and_content_review`.
It is applied only to the existing isolated tester database. Reverting the app
does not require deleting learner records or dropping the new tables. The
UI-only fix is released independently; the broader experience is reviewed in its
own change set before replacing the stable tester experience.
