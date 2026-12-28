# Product-review improvements: wider-pilot acceptance

Prepared December 28, 2026. This checklist records remaining human/operational gates separately from software verification. It does not enable enrollment, cloud saving, benchmark capture or any hosted setting. Main and production are outside this work.

## Implemented boundaries

- Content Review derives current question and Case Room counts, revisions and sources from the active catalogs. Historical formats/editions are not added to those counts.
- Content Review and Your data share a live saving explanation. Device-only, loading, saving, offline, conflict and saved states remain distinct; ordinary progress saving does not imply focused-review delivery.
- Sign-in describes the short learning loop; invited registration includes an expandable data explanation before account creation. Auth, invitation and email-confirmation behavior are unchanged.
- Optional Settings profile/preferences stay on the device. Sign-in email and optional registration name belong to the account. Supported learning records may sync when enabled and admitted; pending delivery still depends on the device.
- Ordinary learning membership is separate from feedback/reviewer membership and challenge/benchmark capture. Challenge storage remains disabled for this review release.
- There is no self-service account deletion workflow. The UI directs users to the private organizer contact that supplied their invitation, asks them not to share credentials/client details, and distinguishes export/sign-out/browser clearing from account deletion.

## Retention and deletion: owner decision still required

The app currently publishes no fixed retention period. This change makes that limitation visible; it does not invent a retention promise or silently delete records. Before a wider pilot, the organizer must define and communicate:

1. Purpose and permitted administrator access for identity, ordinary learning, focused-review/recovery copies and any separately provisioned feedback.
2. Retention period and handling of exports, operational backups and pending device queues.
3. A verified private contact route, identity-verification method and realistic response time for access/deletion requests.
4. The procedure for deleting/revoking identity and learning membership, handling related records/backups and confirming the result to the requester. Confirm whether the user should export first and how pending devices should be handled.

No deletion request, membership revocation, hosted data query or retention setting was performed as part of these copy changes. Do not count disclosure of an unresolved policy as completion of governance.

## Human acceptance — pending, not passed

Use isolated tester accounts and fictional work. Obtain consent before observing learning records. Do not include names, emails, passwords or invitation tokens in a shared evidence file; use participant codes.

| Gate | Acceptance | Status |
|---|---|---|
| First encounter | Five of five invited testers can explain the benefit and independently reach a first five-question round without Vercel sign-in. | Pending human execution |
| Confirmation/admission | Each creates a private password, receives and confirms email, then joins through the invitation; invalid/expired invitation remains denied. | Pending current hosted execution |
| Account resume | Each commits a round/case checkpoint and opens the same review address/account in a separate browser; the original work resumes. | Pending current hosted execution |
| Isolation/logout | After sign-out, learning routes require sign-in; another account cannot see the first account's work. Never alter a real learner's history to test this. | Pending current hosted execution |
| Interruption/network | Physical iOS and Android tests cover backgrounding, browser termination, reconnect, queued delivery and divergence. Status and recovery choices match actual work; no silent loss/replacement. | Pending physical-device execution |
| Accessibility | Keyboard and screen-reader navigation, text scaling, contrast and reduced motion have no blocking defects on the primary workflow. | Pending human/physical-device execution |
| Clinical approval | Named educator/independent clinician resolves each bounded-pilot item's key, scope, cue, rationale and NCJMM disagreement against an exact revision. | Pending named review |
| Data lifecycle | Organizer confirms retention, access and deletion procedure; sample request is processed and confirmation accurately describes its scope. | Pending operational decision and authorized test |

Automated or mocked Auth/cloud checks can verify application rules; they do not establish email delivery, human usability, a secure data-lifecycle process or clinical approval. Record actual commands/results in the release evidence; leave unexecuted gates pending.
