# Cloud development and review release

Use `codex/review-cloud-progress` for this change, stacked above the published medication review branch. Do not merge or push to main, promote a production deployment, or connect a runner to the production database.

## Development without local build storage

The source of record is GitHub. GitHub Actions installs from the committed lockfile on Node 22, runs the complete Vitest suite and targeted API/provider checks, typechecks, builds Next.js, and runs browser checks. Vercel builds a non-production Preview from the exact branch commit. A local `.next` directory is not required for this workflow.

The managed Codex cloud-workspace service returned `UpstreamUnavailable` at `thread_start` twice on December 11, 2026. Neither attempt created a workspace. Source editing and validation continued through GitHub objects and cloud runners. Do not describe that fallback as an interactive workspace.

## Review release boundaries

Only the isolated Supabase review project `ztjudfbsvwqnmqqgkknn` may receive the review-learning migration. No hosted credentials are passed into GitHub test jobs. Browser fixtures intercept Auth and progress requests; PGlite tests run locally inside the disposable runner.

Cloud progress requires both review-learning application switches and the database release gate. Keep `NEXT_PUBLIC_REVIEW_AUTH_ONLY=true`, `RR_CHALLENGE_BENCHMARK=false`, `NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK=false` and `RR_TESTER_ENROLLMENT_ENABLED=false`. Branch-specific Preview settings must point to the isolated review Auth origin and use only its publishable key in the browser.

Before moving the shared review alias, verify the PR head, successful CI for that exact head, Preview target, project, deployment source commit and current alias pointer. Verify the pointer again after assignment. Preserve the previous Preview as rollback; do not promote to production.

## Migration provenance

Supabase CLI 3.6.0 generated `supabase/migrations/20261211162753_review_learning_sync.sql` in a credential-free runner: [preflight run](https://github.com/cliffobm/RapidRounds-2.0/actions/runs/48825194843). The migration and `supabase/review-learning-sync.sql` must remain byte-identical. Review the SQL and run the account-isolation tests before applying it to the isolated review database. The migration starts with its release gate disabled.

## Verification limits

Mocked browser tests establish application behavior, not real email delivery, OAuth enrollment or a human cross-device sign-in. Hosted SQL checks must run transactionally with synthetic records and roll back. Record actual executed checks in the PR before publishing. A qualified clinical review remains separate from storage validation.

The MCP assigned hosted version `20261211170015` when applying the exact tested SQL to the isolated review project. The generated file was renamed to `supabase/migrations/20261211170015_review_learning_sync.sql` to match that actual history entry. No migration-ledger record was manually edited. No unrelated pending benchmark migration was applied.
