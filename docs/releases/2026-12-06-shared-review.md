# Shared RapidRounds review release

Canonical entry for both the owner and invited testers:
https://rapidrounds-cjis-review-git-aee10c-benjamin-cliffords-projects.vercel.app/tester-login

This is an invited educational review environment. Reviewer controls depend on protected account membership; a different app build or owner-only URL is not required. Existing credentials and membership are retained.

## Combined sources

- Expanded Rounds experience: `8f9e4fb0a8204b76258a183519a6528b60b32925` (PR #2).
- Disabled challenge-capture foundation: `2dddf318bde0b2fcd315c49b863ecd7b701d213a`.
- Question corrections and audit: `502bf1d2b17265a46467e6b5a936900bcb26c9ef`, integrated as `e119007`.
- Release integration adds complete presentation/workshop audit coverage, fixes valid all-monitor matrix scanning, applies Next.js 15.5.29 and restricts image optimization to the bundled PNG/WebP logos.

The combined app contains 100 authored patient presentations, 400 core Rounds prompts and 20 shared optional challenges, alongside the corrected 300-item Practice library. The prior Practice revision and older case/round definitions remain available for saved attempts. Marley and the other 122 revised Practice questions are included.

## Release boundaries

Publish the tested integration to development branch `feature/cjis-foundation` in Vercel project `rapidrounds-cjis-review`, using its existing Preview configuration. This is not a production promotion. Main must remain at `fc73715d70427b457fc3dd4258a7d54fee8fbb9f`.

Preview settings for that branch:

| Setting | Required value |
| --- | --- |
| `RR_REQUIRE_TESTER_LOGIN` | `true` |
| `NEXT_PUBLIC_REVIEW_AUTH_ONLY` | `true` |
| `NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK` | `false` at build time |
| `RR_CHALLENGE_BENCHMARK` | `false` at runtime |

The new durable challenge provider, journal and API remain disabled. Optional challenge practice remains available through the existing activity. Existing account progress, feedback and reviewer records are separate permitted features in the isolated `RapidRounds-2.0-Sprint4-Test` project.

A read-only catalog check confirmed the five existing review/history tables, enabled RLS and `rr_learning_summary()` in that isolated project. No `public.rr_challenge_*` tables were present. No hosted migrations, SQL writes, Auth-user changes or production database operations were performed for this release.

## Executed local verification

| Check | Result |
| --- | --- |
| Complete unit/integration suite | 561 passed in 80 files |
| Legacy adapter tests | Eight passed |
| Compiler | Passed after build-generated route types were stable |
| Optimized build | Passed on Node 22.19.0 / Next.js 15.5.29, both challenge flags explicitly false |
| Practice source/runtime check | 300 questions, 20 topics, five per level per topic; zero schema errors |
| Learning-flow browser suite | All 98 cases passed across the main run and one unchanged targeted rerun. The main run passed 97; Edge closed before the remaining test created its context. The complete 33-route/viewport dark-theme accessibility test then passed in a fresh browser. |
| Tester-access browser suite | Nine passed, including disabled challenge API checks |
| Expanded question inventory | Report generated: 1,435 current instances, 815 matching editorial reviews, 620 pending semantic reviews including 40 stale reviews |

`questions:audit` intentionally rejects incomplete semantic review. `questions:audit:report` records the actual coverage without claiming approval. All clinical signoffs remain pending. See [the content audit](../question-quality/README.md).

Post-publication checks use `playwright.release-live.config.ts` against the canonical alias: configured mobile login without a Vercel login, anonymous redirects, disabled challenge GET/POST and the permitted logo optimizer. These checks do not submit real credentials or prove a fresh positive account login. Deployment SHA, alias assignment and main preservation are checked separately through provider metadata.

## Security maintenance still pending

The minimal Next.js patch removes the three direct framework advisories identified during this release. The existing dependency tree still reports 23 production-classified findings, including build-tool paths and runtime dependencies; this is not a clean security audit. The Windows-specific cross-spawn critical condition does not apply to Linux Vercel runtime. The reviewed app has request-size/auth boundaries and restricted API/image paths, but remaining Zod, native decoder, chart and transitive-tooling advisories require ongoing maintenance. No forced major dependency upgrades were performed.

## Rollback and later content work

Previous stable review deployment: `dpl_g5F4zRdjQGqmLuNptpEFpkwV4WLd`, source `13611f5b3e918995a6a9443c82e9afb8f0081f83`. If an access or application regression appears, the canonical alias can return to that gated review build without modifying main or the database.

Raw-material analysis and question-bank expansion follow this release. New questions should be original, source-checked and mapped to the current NCLEX test plan and clinical-judgment functions, with clear decisions, plausible alternatives, rationale for every option, explicit review status and new immutable revisions.
