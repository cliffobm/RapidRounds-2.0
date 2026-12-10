# Private tester registration

This candidate is separate from the published case-room release. Registration is **off by default** and has not been activated on the hosted review. No real tester account, email confirmation or Google login has been exercised by these mocked tests.

## Joining the review

An organizer shares one reusable, signed invitation. The link establishes an HttpOnly invitation cookie and redirects to a token-free registration page. The invited user creates an email account or uses a configured Google provider, verifies identity and selects Join review. The server validates the invitation and current Auth identity before adding a trusted cohort entitlement. Existing accounts can join through the same invitation; existing UUID-listed testers keep their original access.

This grants bundled learning content and account-scoped device progress. It does not grant a paid subscription, administrative or clinical-review permissions, feedback membership or durable learning/challenge storage. Feedback/cloud services still require their separately provisioned membership and policies. No application table is written by this enrollment code.

## Configuration before activation

Use only the isolated `ztjudfbsvwqnmqqgkknn` review Auth project and the Preview environment for `feature/cjis-foundation`. Do not configure this candidate against the legacy or production project. The implementation rejects any other Auth origin.

Required server configuration:

| Variable                       | Purpose                                                                                                    |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `RR_TESTER_ENROLLMENT_ENABLED` | Set to `true` only after preflight; missing/default is closed.                                             |
| `RR_TESTER_COHORT`             | A bounded cohort identifier, such as `review-pilot-2026-12`.                                               |
| `RR_TESTER_INVITE_SECRET`      | A private cryptographically random signing secret of at least 32 characters; use at least 32 random bytes. |
| `RR_REVIEW_AUTH_ADMIN_KEY`     | The isolated project's secret/service-role Auth administration key. Server only.                           |
| `RR_TESTER_GOOGLE_ENABLED`     | Optional UI switch after Google provider configuration; default is off.                                    |

The existing Auth URL and publishable/anon key must also be configured. Never place either new server secret in a `NEXT_PUBLIC_` variable, commit it, paste it into chat, or print it to logs. The privileged key itself has broad project authority; the application restricts its use to GET/PUT of the verified user's isolated Auth endpoint and refuses redirects. This is a code boundary, not a claim that the credential has narrowly scoped privileges. Modern `sb_secret_` keys are sent only in `apikey`; the legacy service-role JWT also uses a Bearer header, following [Supabase's Auth admin key guidance](https://supabase.com/kb/troubleshooting/auth-error-401-unauthorized_missing_api_key-on-admin-endpoints-ac2afd).

Before enabling email registration, confirm sign-ups and email confirmation are enabled and configure a working SMTP sender for tester addresses. Supabase's built-in mail service is intended for testing with authorized team addresses, not a tester cohort. Confirmation and password-recovery emails and their templates should be verified against actual tester addresses before rollout. Existing Auth hooks/triggers must be reviewed for side effects; mocked application tests do not establish what hosted hooks do.

For Google, configure an OAuth web client using only basic identity scopes (`openid`, email and profile). Add the shared review origin to the client, use `https://ztjudfbsvwqnmqqgkknn.supabase.co/auth/v1/callback` as Google's authorized redirect URI, and configure the provider privately in the isolated Supabase dashboard. Configure the app's `/auth/callback` return at the shared review origin in Supabase. Check query-bearing enrollment returns, cancellation and a fresh user's first login before switching on the button. These credentials and provider settings have not been created or changed by this candidate.

Keep `NEXT_PUBLIC_REVIEW_AUTH_ONLY=true`, `RR_CHALLENGE_BENCHMARK=false` and `NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK=false`. No production database or schema activation is part of registration.

## Issuing and revoking invitations

With the same review server configuration loaded into a private operator terminal, run:

```text
npm run tester:invite -- --days 14 --redirectTo /rr
```

The command prints a private invitation URL for the existing shared review host. Do not run it in public CI logs or commit its output. Duration is bounded to 1–30 days. Anyone who obtains the link can use it during its validity window; this is the chosen cohort policy, not a single-use or individual invitation.

Admission lasts 30 days after joining. Invitation expiry stops new joins but does not revoke already-admitted testers. Changing the active cohort or disabling enrollment in a new deployment blocks cohort admissions; explicit legacy UUID admissions remain in force. Removing an individual's trusted Auth entitlement revokes that admission, but a person holding a still-valid invitation can join again. Permanent individual exclusion would need separately stored policy. The implementation reads server-verified Auth identity rather than trusting user-editable metadata or a client role selector.

## Activation verification

Code tests cover tampering, expiry, wrong cohorts, missing configuration, unverified/anonymous identities, editable-metadata escalation, same-origin requests, bounded streams, authoritative identity rechecks, idempotency, session recovery and no profile/role writes. Feature-on browser fixtures intercept Auth, enrollment and successful navigation; they test the UI without creating hosted users or proving real email/Google behavior.

Activation still requires a fresh invited user's invitation → confirmation/Google → enrollment → refresh/reopen → logout test, plus denied access without an invitation and role/account isolation checks. Confirm that existing testers continue working and disabled cloud endpoints stay disabled. Record actual results before calling registration live.

Primary configuration references: [email/password](https://supabase.com/docs/guides/auth/passwords), [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Google provider](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).
