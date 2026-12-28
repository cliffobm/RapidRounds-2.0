# Progress, clinical content and review-data improvements

Development branch: `codex/progress-content-trust`, based on the shared review's `4a28ca29ea8d73142643ad81861055cb777866ea`. This change set is local and has not been published to the shared review. No hosted settings, database schema, membership, email provider, release gate or production deployment was changed. Challenge/benchmark capture remains disabled.

## Learner-visible changes

- Progress overview shows distinct current-bank question coverage as **N of M tried**, alongside original activity results and a next action.
- Topic pages show **Practice recorded** when the current bank cannot support a growth comparison. Details explain the content limitation and why repeating questions cannot create new independent evidence. Actual eligible historical comparisons and conflicting evidence remain intact.
- Ten sampled questions have clearer cues, distinct plausible errors and fuller physiologic explanations. COPD and wake-up timeline skill labels match their revised tasks. The current question edition is `practice-1:c9297f82`; the bank remains 350 questions in 20 collections. Intended difficulty remains uncalibrated.
- Maya's twelve-decision kidney course uses prompt-specific skill and cue annotations, with one unsupported ECG reference removed. The family's active revision is `2026-12-28.1-flagship`; Leon's course, response formats, keys and scoring are unchanged.
- Content Review now derives counts, editions and references from the active catalogs. It distinguishes authored unfolding cases from answer-driven physiologic simulation and keeps earlier formats/editions separate.
- Content Review and Your data share saving explanations that distinguish device work, confirmed account delivery, pending/offline updates, partial focused-review saving and conflicts. Dynamic status is announced politely on Content Review; Your data retains its existing live saving status without a duplicate announcement.
- Sign-in briefly explains the learning loop. Invited registration offers an expandable data explanation; Account links to Your data. Authentication and invitation admission behavior are unchanged.
- Retention and deletion limitations are disclosed honestly. Requests use the organizer's existing private invitation contact; no self-service deletion or response-time promise was invented.

## History and measurement boundaries

The previous Practice edition `practice-1:d6e5a00` is reconstructed solely from frozen December 24 content and six frozen December 26 replacements. Old sessions remain accepted by the session schema and resolve their original definitions, skills, keys and grades. Previous December 7, 21 and 24 editions remain available.

Both original kidney courses are frozen at `2026-12-17.1-flagship`; the original checkpoint key `ncjmm:case-challenge-kidney-trend:b3e8ea4d` remains valid. Current work uses `ncjmm:case-challenge-kidney-trend:832188c6`. Resuming an earlier version does not copy answers into the update.

Coverage counts participation once per stable question identity, including guided work and earlier wording, while excluding skipped and case decisions. It is not accuracy, improvement or competence. Scores and growth rules were not relaxed: independent/familiar/supported separation, revision matching, five distinct decisions per window, two sessions per window and the pilot display thresholds are unchanged. Bloom labels and response time do not establish calibrated difficulty or clinical competence.

The implementation corrected a detail in the initial product audit: outcomes use the **whole-library revision**, not each item's editorial revision. The baseline therefore had **201 contexts**, rather than the initially reported 211. The largest still contained six distinct questions and none met the ten-question minimum. The new inventory is checked against actual `practiceAttemptRecord` output, rather than an approximate source grouping.

## Clinical review and wider-pilot gates

See [the bounded clinical change record](CLINICAL-QUALITY-REVIEW-2026-12-28.md), [the 22-row reviewer worksheet](review/clinical-review-dec28.csv), and [the human/operational acceptance checklist](PRODUCT-REVIEW-PILOT-ACCEPTANCE.md).

Every worksheet row remains draft/pending. Source checking and passing software tests are not named clinical approval, empirical item discrimination, validated longitudinal measurement or educational-effectiveness evidence. This revision does not clear the rest of the bank or other case annotations.

Five-person real invitation/confirmation/cross-browser acceptance, physical iOS/Android interruption, human accessibility testing and an approved retention/deletion process remain pending. Synthetic Auth/cloud tests cannot establish those outcomes. No real tester account or hosted progress was created or altered during development verification.

## Verification record

Executed locally on the revised source:

- **1,114 unit/component tests passed across 147 files**, using `npm test -- --maxWorkers=2 --minWorkers=1`. Focused slice counts overlap this total and are not added to it.
- **247 browser checks passed**: 212 optimized-production learning/UI checks (`playwright.cjis.config.ts`), nine closed tester-access checks, ten synthetic invitation-registration checks and sixteen intercepted account/cloud checks. All four reports show zero unexpected failures, skipped tests or flaky results. The sixteen account checks include a new live-provider test that moves the shared saving explanation through saved, disconnected and recovered states.
- **Eight legacy adapter tests passed**, via `npm run test:cjis`.
- `npm run cjis:check` passed for **350 questions / 20 collections**, with zero structural/editorial flags. It explicitly reports all 350 requiring clinical review and zero calibrated questions.
- TypeScript and the optimized local Next.js build passed. The build and browser checks used no hosted credentials; challenge capture stayed disabled.
- A separate read-only deep comparison against the unchanged original checkout verified all **350 previous question definitions** and **both previous kidney courses** exactly, independently of their content hashes. Exactly ten current question definitions differ from that baseline.
- Visual inspection at 390 CSS pixels verified the new progress/coverage presentation. An actual disposable checkpoint created during the earlier review resumed at decision two of the original kidney revision, with the earlier-version notice and original questions intact. This was local-browser testing, not a hosted account test.

The initial full unit run found four outdated expectations: a saving-message phrase, a hash over an archive collection that now includes a later edition, and two tests that assumed revised current questions still matched their earlier authoring drafts. These were corrected while retaining the original December 7 hash/checkpoint keys, old question definitions and original session grades. The complete 1,114-test run then passed. No runtime archive or score was changed to satisfy those expectations.

The browser account/registration tests intercept Auth and progress responses and create no hosted accounts. No new remote CI run, hosted login/SMTP test, deployment, physical iOS/Safari/Android test or human clinical/accessibility sign-off is claimed. The separate feature-on benchmark browser suite was not run for this change; no benchmark feature or storage was enabled.

The optimized build reports approximately 1.19 MB first-load JavaScript for Practice and 1.75 MB for Progress, compared with the prior release's reported 1.18 MB and 1.72 MB. Public tester sign-in remains approximately 153 kB; its static data disclosure is kept separate from the large learning provider. These are build estimates, not measured physical-phone load times.
