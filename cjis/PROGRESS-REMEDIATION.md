# Recorded practice patterns and focused review

This development release adds question-level evidence to new Practice and Case
Room completions. Older results remain readable and are not silently upgraded
into question-level evidence.

## Learner flow

Progress shows recorded topic practice, raw earned/possible credit, decision-skill
breakdowns and the supporting sample. Guided/supported work and familiar questions
are displayed separately from first-recorded independent checks. Activity history
uses consistent percentage and earned/possible wording. Random Practice sets are
compared as identical repeats only when their question identities match.

“New” means earliest observed in the available history, never proven first-ever
exposure. The browser retains the latest 200 attempt records; older account history
can expand the view only for accounts already provisioned for that separate feature.
Same-time exposures with ambiguous order do not become independent evidence.

## Interpretation limits

Patterns are descriptive pilot flags, not validated competency measures, predicted
NCLEX performance or evidence of safe independent clinical practice. Comparisons
require the same recorded level, decision skill, activity/mode and content revision,
with at least five distinct independent decisions across two sessions in each
window. A 15 percentage-point change is an editorial display threshold; smaller
changes are labelled maintaining. The UI shows the context, dates and sample.
Contradictory eligible contexts produce no single topic trend. Different questions
can still differ in difficulty. Most small topic pools will need additional
distinct assessment items before a trend can be supported.

Bloom stages remain recorded separately. They do not establish calibrated item
difficulty. Case Room items without an explicit difficulty remain unclassified
for difficulty-matched comparisons. Reference support does not deduct points;
accessibility settings never reduce a score.

## First focused review

`/review/medication-safety` is specifically about **opioids, sedation and breathing**,
including changing kidney function, combined sedatives, reassessment and recurrence
after reversal. It is not remediation for every medication topic. A reviewed,
explicit mapping of six Practice item IDs and the medication-shift Case Room
family determines the target. Other medication errors do not trigger this pack.

Automatic recommendation requires missed credit on distinct relevant independent
decisions in at least two sessions within the last 30 days. Older exposure is
still considered when identifying familiar questions. The pathway is also
available manually from Progress and medication debriefs.

Nine original questions provide diagnostic checks, focused reasoning, prioritization,
application to different patients, and a ninth different-item recheck after 24 hours.
The delay is based on the browser clock and is formative, not secure exam timing.
Previously answered explanations remain available. Results show raw correct/answered
counts and a separate recheck result; they do not confer mastery or get added to
independent practice evidence. Qualified clinical approval is **pending**; source
mapping is in [MEDICATION-REMEDIATION-SOURCES.md](MEDICATION-REMEDIATION-SOURCES.md).

## Privacy and persistence

The active review and recovery archive use the existing account-scoped browser
store. They are excluded from cloud checkpoint schemas, upload listing/change
events, remote hydration and unassigned-device import. Existing account clearing
includes them; explicit progress export includes the active raw record and archives.
Account switches remount/mask the review and stale tabs cannot overwrite committed
answers. Unrelated cross-tab storage updates cannot clear an answer selection.

An incompatible saved review can be explicitly preserved as an exact browser-only
archive before starting the current revision. Valid work cannot be reset through
this action. Up to ten snapshots are retained; full/unreadable archives block
replacement rather than silently discarding records.

No database migrations, hosted setting changes, new feedback memberships or durable
challenge-storage activation are required. Existing separately provisioned general
learning-history synchronization is not the durable challenge feature. Added item
evidence follows the existing activity-history contract for those accounts only;
newly invited accounts without membership continue using their browser records.

## Verification scope

Tests cover malformed/legacy records, exact capture and partial credit, guided and
familiar separation, ambiguous exposure order, contextual patterns, recommendation
scope/age, account switching, browser-only sync exclusions, delayed recheck,
revision recovery, payload size and phone accessibility/resume. See the accompanying
PR validation for commands actually executed and their results. No hosted signup
or production database is exercised by these tests.
