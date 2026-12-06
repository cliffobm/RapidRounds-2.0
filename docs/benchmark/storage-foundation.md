# Durable challenge capture: storage milestone

Prepared December 6, 2026. Local branch: `codex/durable-challenge-capture`.
Base: PR #2 at `8f9e4fb0a8204b76258a183519a6528b60b32925`.

This change implements the storage foundation and the minimum capture/recovery
interface. It does not implement the complete longitudinal portfolio, faculty
rating workflow, scheduling service, or benchmark dashboard. It has not been
merged, pushed, deployed, or applied to a hosted database. Both application flags
and the new database release gate default to disabled.

## Contract and scope

The supplied [implementation contract](implementation-contract.md) and
[acceptance contract](acceptance-contract.csv) are copied without altering the
original Downloads files. SHA-256 of the supplied files:

- Specification: `8a394feb4819f58735dc262d66dc74f71a0ff630c6cfda0baf899e3acde4db7c`.
- Checklist: `e22290872bf4de170ef10875c9b00c0b3ca13448531c47a8c9af590a1679300f`.

The twenty challenge items, their authored keys, clinical explanations, sources,
and item lineage are archived from the pinned commit. A different patient
presentation does not create a new challenge item. No clinical text or key has
been edited. The archive uses SHA-256 content hashes and explicit content,
bank, key, prompt-set, and source-commit versions.

The current core `AttemptRecord`, completion serialization, core history and
summary RPC, clinical source, recommendation functions, and family/presentation
rotation are unchanged. The session reader now uses an archived challenge lookup
rather than requiring a challenge-bearing checkpoint to match the latest bank.
The ordinary challenge draw still uses the existing separate challenge bag.

## Capture and recovery

- A separate owner-partitioned IndexedDB database holds presentations, immutable
  original responses, events, drafts, debrief bindings, receipts, conflicts, and
  an outbox. These records are independent of the thirty core checkpoints and
  two hundred cached core attempts.
- Opening reserves the presentation, original displayed option identities,
  debrief binding, prompt-availability event and outbox in one transaction before
  the stem appears. A reservation may conservatively represent possible exposure
  if the browser closes before painting.
- Submission freezes the selected identity, three optional rationale fields,
  optional confidence, familiarity/help declarations, context and provenance in
  one transaction. A second durable feedback intent precedes any explanation.
  Retrying a corrected answer appends practice events and never replaces the
  original response or changes core credit.
- Drafts save on the device; they are not represented as account-saved rationale
  before submission. If IndexedDB fails, authenticated capture attempts the
  bounded account endpoint. Otherwise feedback remains gated, with retry or
  explicitly unrecorded practice available. Failed/blocked database connections
  can be retried on the same store instance.
- Reopening an older completed debrief first resolves its owner/core-session/slot
  binding. A pending or failed account lookup cannot trigger a fresh draw. The
  archived item, first response, scores, conflicts and reserved rating records
  are returned separately from the core attempt.
- Legacy imports are deterministic and preserve only demonstrated facts. A known
  `challengeFirst` remains the original stable option ID. Selected-only
  checkpoints never become first answers. Original challenge times, help,
  feedback order and rationale remain unknown. `legacy-prompts-unknown` avoids
  suggesting that the new reasoning prompts were administered historically.
  Guest history is never silently attached to an account; a dedicated guest
  claim workflow is deferred.

Existing/incomplete history defaults to **Reference response—earlier exposure
unknown**. Known causally preceding item exposure is labeled repeat; independent
offline presentations with unresolved ordering are ambiguous. Neither an empty
ledger, an option shuffle, a patient variant, client wall-clock order nor first
server arrival proves a first-ever exposure. No observation becomes an approved
strict first-recorded benchmark result in this release.

## Account API and migration

The new endpoint is exactly `/api/challenge-benchmark`. It uses the existing
verified tester identity, protected membership, isolated-project restriction,
same-origin writes, private/no-store responses, and an expected-owner request
header. The header is a race-prevention precondition; it never authorizes a
different owner. Only four exact new RPC paths are allowed. Neighboring paths,
arbitrary tables, payments, AI and metrics remain blocked. No service-role
credential is used.

`20261205154002_challenge_benchmark_capture.sql` was generated with the local
Supabase CLI 3.5.0. It is additive and has **not** been applied to a hosted
project. It adds archived definitions, append-only owner records, owner-scoped
foreign keys, debrief bindings, a central operation journal, provisional
server-derived choice scores and separate conflict audits. Rating/review/report
tables reserve boundaries only; there is no learner or content-reviewer write
permission for authoritative ratings, approvals or reports.

Validated write RPCs derive ownership from Auth and require nonanonymous
protected membership and the disabled-by-default database release gate. The
privileged implementation functions use a fixed empty search path; every public
wrapper uses invoker security and narrowly granted execution. Exposed tables have
RLS, deny learner INSERT/UPDATE/DELETE, and restrict reads to the owner or, for
nonpersonal definitions, protected membership. A content reviewer has no implied
access to another learner's response.

Each batch is limited to one hundred operations and 256 KiB of UTF-8 data. The
whole ordinary batch commits or rolls back. Identical replay returns matching
canonical hashes and receipts. A conflicting immutable record rolls ordinary
writes back, records the authorized candidate in a separate idempotent audit
transaction, and returns 409. The client quarantines that operation and its
dependents and retries unrelated operations with their original identities.
It does not use last-write-wins or treat arrival order as exposure chronology.

Core-parent links are soft and owner-filtered, so a challenge can arrive first.
Recovery reports awaiting-core, matching-context or mismatching-context status;
it never attaches another account's parent or rewrites core completion.

History uses owner-filtered keyset pages with one watermark across operations,
choice scores and conflict audits. JSON export preserves the audit rows and exact
archived definitions. CSV flattens original evidence and includes the lossless
row, watermark, missingness, versions and sync-completeness metadata; formula
prefixes are escaped. Account export fails visibly if any page or archive is
unavailable. Device-only export is explicitly incomplete account history.

## Verification and limits

See [acceptance results](acceptance-results.csv) for the distinction between
executed checks, partial coverage, deferred workflow and human review.

The test database is PGlite 0.6.1, an in-process PostgreSQL runtime with fictional
Auth/membership fixtures. The actual migration, RLS policies, validated RPCs,
rollback/conflict behavior, archived keys and keyset pagination are executed.
This is not a hosted Supabase/PostgREST qualification or a live-schema audit.
IndexedDB transaction tests use fake-indexeddb 6.2.4; browser tests also execute
actual Edge IndexedDB at 320, 390 and 1440 pixels.

The eviction browser rehearsal creates 205 newer core completions and thirty
retained checkpoints, then reinserts only the original immutable core attempt to
simulate the existing core-history GET. Independent SQL tests recover the
original binding after more than two hundred account journal rows. This covers
the storage layers, but does not claim a two-device hosted login rehearsal or a
faculty rating that has not been implemented.

Physical iPhone/Android force-close behavior, real screen readers/onscreen
keyboards, two physical devices, hosted transport, retention/deletion policy,
qualified clinical review, item-specific rubric anchors and rater calibration
remain unverified or pending. No software test supplies clinical sign-off.

One preserved edge case: the existing optional-challenge bag is consumed on the
open action. A failed reservation retains the chosen item for retry in that
page, but force-closing before any durable save may skip that unseen bag entry.
The core family/presentation shuffle and recommendation inputs are unaffected.

## Local verification commands

```sh
npm ci --ignore-scripts
npm test -- --reporter=json --outputFile=../benchmark-unit-results.json
npm run typecheck
npm run test:cjis
npm run cjis:check
npx playwright test --config playwright.benchmark.config.ts
npm run build
npx playwright test --config playwright.cjis.config.ts
npx playwright test --config playwright.tester.config.ts
```

Run the benchmark browser configuration before building the default-off
production bundle; it uses a local development server with both feature flags
on and Supabase credentials blank. Run the configurations sequentially because
Next.js shares its build directory. Local build success does not deploy anything.

## Release and rollback plan

Do not enable collection from this change. Review the additive SQL and diff;
agree on learner access, educational use, retention and deletion; approve exact
pilot item/context/key combinations and scoring anchors; then obtain separate
authorization for a disposable hosted rehearsal and any migration/deployment.
Only a later authorized rollout should set both
`NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK=true` and `RR_CHALLENGE_BENCHMARK=true` and
enable the database release row. None has been set on an external service here.

Rollback disables the flags/route and database release gate while retaining
raw records and archives for authorized retrieval. Do not drop the tables,
delete evidence, change clinical keys, or rewrite core attempts during rollback.
The future rating/anchor, scheduled follow-up, matched-comparison and dashboard
milestones require their own acceptance evidence before a voluntary pilot.

The [clinical review inventory](clinical-review-inventory.csv) lists all twenty
unchanged challenges and five organizational pilot candidates, one per current
content category. Reviewer identities, clinical decisions, 0/1/2 item anchors and
second-rater agreements are blank pending actual human review. Selecting those
candidates does not approve a clinical context or validate a sampling plan.
