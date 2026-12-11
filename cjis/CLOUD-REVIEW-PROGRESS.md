# Account progress in the shared review

This release adds learning-progress sync for the six existing admitted accounts in the isolated review project. It does not enable registration, Google OAuth, feedback membership, clinical approval, subscriptions, or challenge/benchmark storage.

## What is saved

Completed learning attempts and supported in-progress activity checkpoints use the existing learning-history service. Medication safety, renal/metabolic and cardiorespiratory focused reviews use a separate protocol, including their committed first responses, current content revision, preserved previous-review raw copies and the original 24-hour recheck due time.

The browser keeps an account-scoped working cache and an offline queue. A completion stays queued until the server acknowledges it; it is not discarded when the visible history cache reaches 200 attempts. Reopening the same review address under the same admitted account retrieves account work on another device. Appearance, personal preferences, goals and reminder settings remain device preferences in this release.

Anonymous focused reviews remain on their original browser and are not automatically assigned to a signed-in account. Importing older ordinary activity remains an explicit ownership choice.

## Conflicts and content changes

A device may extend the same review's existing response prefix; it cannot silently rewrite committed answers or replace valid current work with a fresh empty review. Divergent answers require an explicit choice. The device envelope is preserved before continuing the account review, and its losing raw copy is appended to the account archive when within bounds. An archive at capacity blocks that operation instead of silently truncating it.

Previous published revisions remain opaque historical records. Recovery preserves the exact old raw string and starts an empty current review with no inherited score or due time. Current revisions and allowed item/option identifiers are pinned in the private database manifest; a content release must update that manifest and rerun its parity checks.

The Progress export includes account results when available and labels incomplete exports. Device cache clearing leaves account records and pending delivery intact. Account-data deletion is not part of this change.

## Access and release gates

Learning membership is separate from feedback and reviewer membership. Public clients cannot grant membership or directly mutate review rows. The controlled RPC derives and verifies the Auth owner, rejects anonymous sessions, checks membership/expiry and the release gate, preserves response/archive prefixes and serializes concurrent updates. Ordinary API writes carry the expected owner; responses echo the verified owner. Client callbacks recheck account and scope after asynchronous work.

Activation requires both `RR_REVIEW_LEARNING_SYNC=true` and `NEXT_PUBLIC_RR_REVIEW_LEARNING_SYNC=true`, the pinned isolated review Supabase origin, a valid admitted account with learning membership, and `rr_learning_private.release_state.enabled=true`. No service-role key is sent to the browser or to test runners.

Keep `NEXT_PUBLIC_REVIEW_AUTH_ONLY=true`, both challenge/benchmark switches false, enrollment false, and all settings scoped to this feature branch's Vercel Preview. Main, production deployment and production database are outside the release.

## Verification

The full suite, API/provider checks, real PGlite policy/RPC tests, default-off browser regression and feature-on mocked browser flows must pass on the exact source commit before publication. `supabase/review-learning-acceptance.sql` exercises synthetic owner-isolation/replay/conflict/recovery checks within BEGIN/ROLLBACK on the isolated hosted project. It never commits synthetic user history or changes the release gate permanently.

Record actual CI and hosted results in [PR #12](https://github.com/cliffobm/RapidRounds-2.0/pull/12). Mocked Auth browser flows do not prove real cross-device human sign-in or email/OAuth enrollment. See [cloud development](CLOUD-DEVELOPMENT.md) for runner and migration provenance.
