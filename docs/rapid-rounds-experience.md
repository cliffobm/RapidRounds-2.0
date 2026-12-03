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
| Review accountability | Reviewer membership, exact-revision and presentation review records, clinical checks, feedback responses and links to changed published items. Home shows responses to the signed-in learner's own reports.                            |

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

The original `2026-11-24.1` bank is archived as immutable source. The earlier `2026-12-03.1` bank is also preserved. New sessions
use `2026-12-03.2` and a saved presentation ID (`v01`–`v10`). Resume selects content by the saved revision, never by the
latest answer key. A completed attempt keeps its completion time even if the
learner later writes a clue. The first completion record is insert-only.

Scenario writing adapts principles from the 2025 gamified scenario-writing
trial (doi:10.1186/s12909-025-07079-w). The app does not reproduce the trial's
team intervention, duration or facilitator debrief. The activity provides
authored comparisons rather than automatic evaluation of clinical prose.

## Patient variety, shuffle and optional challenge questions

The bank now contains ten scenario families with ten authored presentations each:
100 patient encounters and 400 core prompts. Presentation 01 retains the prior
revised encounter. Presentations 02–10 change the symptom pattern, timeline,
reliability or actual treatment response, rather than randomly swapping vital
signs or patient names. Each parallel set of ten encounters keeps the same
40-item category, cognitive and response-format blueprint described above.
The 400 prompts are learning opportunities, not 400 independent validated items.

| Scenario family            | Contrasting presentations include                                                                         |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| Pneumonia and breathing    | Rising support needs, fatigue, unreliable oximetry, pain-related splinting, coordinated recovery          |
| Individual oxygen targets  | New sedation, acute gas changes, chronic compensated results, delivery problems, ordinary rest            |
| Heart failure              | Congestion, possible volume depletion after diuresis, measurement error, mixed responses, recovery        |
| Postoperative change       | Compensated changes, pain response, positional symptoms, retention, rate-limiting medication              |
| Infection and circulation  | Perfusion decline, hypothermia, partial symptom relief, concurrent losses, improving trajectory           |
| Infection and baseline     | Corroborated functional change, stable baseline, hearing-related assessment error, reassuring temperature |
| Renal and medicines        | Fluid loss, altered clearance, OTC exposure, retention, congestion, collection problems                   |
| Potassium                  | Hemolysis, severe concentration with a normal ECG, conduction changes, verified repeat, rebound           |
| Analgesia and ventilation  | New sedation, shallow breathing despite a normal rate, recurrence, safe response, exposure timing         |
| Infection and new exposure | No-rash reactions, skin-only findings, pre-existing deterioration, recovery, recurrence, airway concerns  |

`rr.round-rotation.v1` is an account-owned checkpoint with separate shuffled
bags for families and each family's presentations. A pending offer is saved
without consuming a presentation. Only finishing the four-prompt round consumes
it. Automatic selection uses every family in a bag and all ten presentations
in each family's bag before refilling, excludes the last completed family and
avoids a presentation repeat at refill. Missed-concept matching can change order
within the remaining family bag. Optional challenges have their own per-family
bags. No queue uses predictable round-robin order.

Home and Rounds offer the latest unfinished attempt first. Every draft selection,
confirmed answer and prompt transition is saved immediately on the device.
Backgrounding or pagehide also saves and pauses the active encounter. Account
saving follows the existing sync status and conflict handling; simultaneous
offline devices cannot guarantee a single global draw order. Learners can
explicitly choose a family, and reviewers can pin `?case=...&variant=v03`;
those intentional selections may revisit a family. Automatic selection does not.

Twenty self-contained optional challenge questions (two per family) appear after
the core debrief. They ask users to reconcile competing clues, temporal evidence,
verification, incomplete treatment responses and alternatives. They use original
fictional patients and specific rationales for every choice. Challenge difficulty
is an authored intention, not a calibrated estimate. They are optional, untimed,
separate from the core score, and do not alter the 40-item blueprint or CJMM
summary. An opened challenge and its draft/first response stay in the recent
round checkpoint through navigation and reload; revisiting does not replace its
first response or the immutable core completion.

For presentations 02–10, the optional writing comparison explicitly introduces a
separate counterfactual patient context so its hypothesis is not mistaken for a
diagnosis of the current variant. All new presentations and challenges remain
pending named human clinical review. Review records use `family:vNN` plus the
revision; approval of one presentation cannot approve the other nine. The review
workspace displays the selected presentation, keys, explanations, writing context
and both optional challenges. No previous sign-off is inherited.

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
Clinical review status is shown for the exact revision and presentation and remains pending until
a human records a review.

## Verification and release

Run `npm test`, `npm run typecheck`, `npm run build`, `npm run test:cjis`,
`npm run cjis:check`, and both Playwright configurations. Browser coverage
includes phone light/dark layouts, guided/independent modes, all ten original encounters plus new presentations from every family, saved shuffle selection, challenge controls,
writing persistence, archived keys and existing activity routes. Server tests
cover identity boundaries, stale checkpoint conflicts, reviewer restrictions
and immutable responses. Database checks run inside a rolled-back transaction.

The additive migration is `20261203162806_learning_history_and_content_review`.
It is applied only to the existing isolated tester database. Reverting the app
does not require deleting learner records or dropping the new tables. The
UI-only fix is released independently; the broader experience is reviewed in its
own change set before replacing the stable tester experience.
