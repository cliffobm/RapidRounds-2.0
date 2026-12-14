# Private tester registration

Registration remains closed until the hosted hook and confirmation-email checks in [the release instructions](INVITATION-LEARNING-RELEASE.md) are complete. Local mocked tests do not establish email delivery or successful fresh-user enrollment.

## Joining and learning

The organizer privately shares a signed, expiring cohort invitation. Anyone with that link may register during its validity period. It establishes an HttpOnly cookie and redirects to a token-free registration page. A same-origin server endpoint verifies the invitation and issues a five-minute, email-bound, single-use signup ticket. The Auth Before User Created hook rejects account creation without that ticket. Google registration is off.

The learner creates an email/password account, confirms the email, signs in, and selects Join review. The server verifies the current identity and invitation, then atomically adds a trusted tester entitlement and cloud learning membership. Existing accounts can join through the same link. The six existing manual memberships retain their original access.

Cloud progress includes ordinary learning attempts, checkpoints and focused-review responses for that account. Case feedback links missed decisions to relevant remediation; eight guided decisions lead to a separate different-patient recheck after 24 hours. Guided review, recheck and independent case results remain distinct. Their scores describe recorded responses, not validated clinical competence.

Enrollment grants no feedback, clinical-review, administrator, billing or subscription permissions. Challenge/benchmark storage stays disabled. Main and the production database are outside this release.

## Configuration

Use only Supabase project `ztjudfbsvwqnmqqgkknn` and branch-specific Preview configuration for `codex/invitation-learning-flow` in `rapidrounds-cjis-review`. The implementation rejects other Auth origins. The release instructions contain the full configuration and migration sequence.

Keep the private `RR_REVIEW_AUTH_ADMIN_KEY` and `RR_TESTER_INVITE_SECRET` server-only. The project key has broad authority; the application limits its use to the two isolated provisioning RPCs, not general database access. A publishable key plus the verified user's session performs ordinary reads under RLS. Never commit credentials, include them in public variables, or print them to logs.

Activation requires the restricted `rr_learning_private.before_tester_user_created` hook, email confirmation, a working custom SMTP sender, correct review-site callback URLs, matching application/database cohort, and both enrollment gates. Do not disable confirmation to work around delivery problems. Keep Google and anonymous signup disabled.

Keep `NEXT_PUBLIC_REVIEW_AUTH_ONLY=true`, both learning-sync flags enabled, and `RR_CHALLENGE_BENCHMARK=false` plus `NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK=false`.

## Invitations and revocation

In a private operator terminal with the review configuration, run:

```text
npm run tester:invite -- --days 14 --redirectTo /rr
```

This prints a bearer link for the existing shared review host. Share it privately; never include its output in CI, public reports or repository files. Invitations last 1–30 days and are reusable within the cohort. Admission lasts up to 30 days after joining; invitation expiry alone stops new joins.

The database checks current cohort state, account entitlement, membership expiry and `revoked_at`. Private page admission also checks live invited membership. Cohort rotation or disabling the database gate blocks invited access without waiting for JWT expiry. Setting `revoked_at` prevents rejoining with a still-valid link. Removing only the Auth entitlement denies current access but a valid invitation can grant it again. Explicit legacy/manual admissions are preserved.

## Confirmation and verification

The email confirmation uses PKCE, which expects the original registration browser. If confirmation opens on another device or the verifier was replaced by another signup, return to the invitation and sign in with the confirmed email/password. A callback failure never grants access.

Before declaring signup active, verify a fresh invited account through confirmation, enrollment, refresh/reopen and logout, then verify a second device restores only that account's work. Test uninvited signup denial, expired invitations, revocation, owner switches and cloud isolation. The rollback SQL acceptance checks exercise the hosted database without sending email or retaining synthetic users; they do not replace real email acceptance.

Sources: [Supabase password signup](https://supabase.com/docs/guides/auth/passwords), [SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow).
