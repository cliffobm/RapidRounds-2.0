# Invitation and learning journey release

Invitation activation is **pending custom SMTP**. The owner enabled the Auth hook, and a real uninvited signup was rejected with HTTP 403 without creating an account. The owner confirmed that custom SMTP is empty or disabled. Real confirmation-email delivery, fresh invited enrollment and hosted return visits remain unverified. Keep invitation enrollment closed until these checks are complete; existing testers retain their cloud learning access.

## Release boundary

| Target | Allowed scope |
| --- | --- |
| Vercel | `rapidrounds-cjis-review`, branch-specific Preview for `codex/invitation-learning-flow` |
| Supabase | `RapidRounds-2.0-Sprint4-Test`, project ref `ztjudfbsvwqnmqqgkknn` only |
| Auth origin | `https://ztjudfbsvwqnmqqgkknn.supabase.co` |
| Production and main | Unchanged by this review release; verify separately before publication |
| Challenge storage | Both challenge flags remain `false`; no challenge capture activation |

This release does not grant feedback, reviewer, administrator or subscription rights. Learning membership is separate from those permissions. Existing manually provisioned members are preserved.

## Learner flow and retained evidence

1. A signed, expiring invitation becomes an HttpOnly cookie; the registration URL no longer contains its token. Registration posts to the same-origin `/api/tester-register` broker. A short-lived, single-use server ticket and Auth Before User Created hook gate account creation. Direct public signup without that ticket is denied.
2. Registration waits for email confirmation and does not grant a session or learning access. After confirmation, the learner joins the review. The server verifies the nonanonymous, confirmed identity and invitation, then atomically sets a tester entitlement lasting at most 30 days and learning membership. The browser checks the verified owner before submission and navigation.
3. The learner completes an independent case before seeing its explanations. Debrief links identify decisions with missed credit and their judgment skills. The three editorially matched case families link to medication safety, renal/metabolic or cardiorespiratory focused review; other cases retain skill-study actions.
4. Focused review contains eight guided decisions, followed by one different-patient recheck. Its due time is exactly 24 hours after the eighth committed response. Reopening the review on the same admitted account restores its original responses and due time. A valid completed review is retained, even when it predates the latest case; it is not silently restarted.
5. The guided eight and delayed recheck have separate outcome displays. The recheck explanation appears only after its committed response. A later independent case can be opened explicitly; an active case checkpoint is resumed rather than erased. Another version may already be familiar.

Completed case attempts keep their original responses, revision, variant and recorded score. Read-only result links use that exact record and original definition; viewing one does not replace the current checkpoint or append a regraded attempt. Existing cloud protocols, account isolation, pending-save queues, conflict preservation and raw archives remain in use. Chronological case/review links are derived from those retained records; they are not proof that review caused improvement.

Guided answers, delayed rechecks and repeated case versions do not become new first-recorded independent evidence. Scores describe these responses, not clinical competence or mastery. No clinical questions or rationales were rewritten for this journey.

The direct historical-result viewer is bounded to exact records available in the browser's recent 200-attempt cache. Older account records and exports remain retained. Loading earlier results in Progress does not populate another route's cache. If a linked exact record or original response is unavailable, the viewer explicitly says so and offers Progress/export; it never substitutes the latest case.

## Operator activation checks

Apply these checks only to the isolated review project above, using private configuration. Record the resulting deployment commit, project identity and hosted evidence without including secrets or invitation links.

1. Verify the existing learning/review migrations and apply the invitation enrollment migration `supabase/migrations/20261214142532_invitation_enrollment.sql` to this isolated project. Apply corrective migration supabase/migrations/20261214142828_invitation_expiry_anchor.sql immediately afterward; it preserves the service-only grants and fixes the first-expiry anchor for same-transaction retries. The initial migration leaves `rr_learning_private.enrollment_state.enabled=false`. Run the SQL/RLS acceptance checks before opening enrollment.
2. Configure Auth's **Before User Created** hook as `rr_learning_private.before_tester_user_created`. Verify its restricted permissions and single-use ticket behavior. Keep email account creation available behind this hook, email confirmation enabled, anonymous signup disabled and Google disabled. Check any existing Auth hooks for side effects.
3. Configure a working custom SMTP sender for actual tester addresses. Verify real confirmation delivery and callback completion, including return in another browser. The built-in test mail configuration is not evidence of cohort delivery. Confirm the review site's URL and allowed `/auth/callback` destination; do not authorize production callbacks for this pilot.
4. Set the following branch-specific Preview settings. Match the database enrollment cohort to the private `RR_TESTER_COHORT` value. Enable the database enrollment gate and application enrollment flag only after the hook/mail checks succeed.

| Setting | Required configuration |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Exact isolated Auth origin above |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Isolated project's browser key only |
| `RR_REVIEW_AUTH_ADMIN_KEY` | Isolated project's private server-only provisioning credential |
| `RR_TESTER_INVITE_SECRET` | Private cryptographically random signing secret; never a public variable |
| `RR_TESTER_COHORT` | Current bounded pilot cohort, matching database enrollment state |
| `RR_TESTER_ENROLLMENT_ENABLED` | `false` until hosted activation checks pass; then `true` for this Preview only |
| `RR_TESTER_GOOGLE_ENABLED` | `false` |
| `RR_REQUIRE_TESTER_LOGIN` | `true` |
| `NEXT_PUBLIC_REVIEW_AUTH_ONLY` | `true` |
| `RR_REVIEW_LEARNING_SYNC` | `true` with existing review release gate enabled |
| `NEXT_PUBLIC_RR_REVIEW_LEARNING_SYNC` | `true` at build time |
| `RR_CHALLENGE_BENCHMARK` | `false` |
| `NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK` | `false` at build time |

5. Generate invitations privately with `npm run tester:invite -- --days 14 --redirectTo /evolving/case-room-kidney-trend`. The command prints a bearer invitation; distribute it privately, not in PRs, artifacts or CI logs. No credential or live invitation is included here.
6. Verify a fresh invited learner can confirm email, join, complete a case, follow its review, return on another device, and take the recheck only after its due time. Verify an existing account, expired/tampered invitation, revoked/expired membership, account switch and uninvited signup denial. Confirm feedback/reviewer access remains unchanged and challenge GET/POST remains disabled.
7. Confirm the shared review alias points to the tested Preview commit. Verify main, the production deployment and production database remain unchanged. Record hosted SMTP/confirmation and enrollment results before declaring activation complete.

To close the pilot, disable both the application invitation enrollment flag and the database enrollment gate. Cohort rotation, expiry and revocation must remain effective for existing sessions. Preserve retained learning records and raw exports; do not reset completed reviews to hide an access or sync failure.

## Executed isolated hosted checks

- Applied initial migration `20261214142532_invitation_enrollment` and corrective migration `20261214142828_invitation_expiry_anchor` to the isolated project. The initial history retains its original expiry expression; the correction installs the stable transaction-time anchor. Enrollment remains disabled.
- Rollback-only synthetic SQL/RLS acceptance passed **43 of 43 checks**, with no failed checks or retained fixtures. The six manual memberships were preserved, and challenge storage remained absent and disabled.
- The hosted operator cannot assume `supabase_auth_admin`; acceptance recorded `hook_role_assumed=false`. Rollback hook behavior was exercised as the operator after explicit schema, function and table privilege assertions. Separately, an actual Auth-service signup with an invalid ticket returned HTTP 403 and the expected invitation denial; no synthetic account was created. Positive email delivery and fresh invited enrollment remain pending SMTP configuration.
- The isolated Auth site URL and callback allowlist now use the canonical shared review origin. Google is disabled and public Auth settings confirm that email autoconfirm is false. The application enrollment flag and database enrollment gate remain disabled.

## Executed local checks

- Focused learning unit/component regressions: 62 passed; no-emit TypeScript check passed.
- Registration UI contract tests: 17 passed, including distinct closed-registration and expired-invitation notices, same-origin signup, confirmation-required handling, setup errors, duplicates and existing-account sign-in. Four registration page tests passed.
- Live invited-user admission: 17 middleware tests, three membership boundary tests (including real-SDK integration) and two unchanged global request-guard tests passed. Private requests require current same-owner RLS membership, including revocation and cohort state; explicit manual IDs keep their existing admission path. The only middleware data exception is an isolated-origin membership GET with the user's JWT; other origins, tables and membership methods remain blocked.
- Full 390px mocked phone journey: passed through an actual case, eight review responses, fresh-device restore, the exact 24-hour boundary, separate recheck, explicit independent next version, resume and read-only original result. Original attempt and active checkpoint preservation were asserted; screenshots were inspected without horizontal overflow.
- Invitation/registration/enrollment browser suite: 10 passed. Same-origin signup and synthetic owner verification were mocked; direct browser Supabase signup was blocked. No real Auth users, mail delivery or hosted membership were created by these tests.

Full CI, hosted migration/hook/mail activation, deployment identity and hosted positive learner acceptance must be recorded separately. These local results do not establish clinical approval or production readiness.
