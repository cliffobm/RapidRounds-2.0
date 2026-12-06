# Local verification record

Recorded December 6, 2026 for `codex/durable-challenge-capture`, based on
`8f9e4fb0a8204b76258a183519a6528b60b32925`. The delivery commit is reported by
`git log -1`; no remote CI or deployment is implied by these local results.

| Executed check | Result |
| --- | --- |
| `npm test -- --reporter=json --outputFile=../benchmark-unit-results.json` | 551 passed, zero failed or pending, 77 files. |
| Actual migration/RLS/RPC tests inside that suite | 14 passed in disposable PGlite PostgreSQL with fictional Auth/membership fixtures. |
| `npm run typecheck` | Passed. |
| `npm run build` with both benchmark flags false | Passed; local Next.js 15.5.28 build, no deployment. |
| `npm run test:cjis` | 8 passed. |
| `npm run cjis:check` | 300 items, 20 topics, zero errors/flags; 300 still require clinical review, zero calibrated. |
| `npx playwright test --config playwright.benchmark.config.ts` | 5 passed: 320px light, 390px dark, 1440px light, cache eviction recovery, failed IndexedDB opening/unrecorded path. |
| Existing `playwright.cjis.config.ts` | 95 passed (6.4 minutes), zero failed. Default-disabled build. |
| Existing `playwright.tester.config.ts` | 9 passed (8.2 seconds), zero failed. Default-disabled protected tester server. |
| Core-source comparison to the pinned base | Unchanged clinical source, core scoring/model, attempt/history/summary, recommendations and rotation files. |
| Contract file hashes | Match the supplied originals; originals not modified. |

Runtime: Windows, Node 22.19.0, Playwright's Microsoft Edge channel. New test-only
dependencies are pinned: PGlite 0.6.1 and fake-indexeddb 6.2.4. Browser servers
have blank Supabase credentials. The SQL runtime does not connect to a
hosted database.

The first feature browser attempts exposed test selector problems with implicit
labels after restore and Next's route-announcer alert. Role-based/scoped
selectors corrected those tests. The final five-test run completed successfully
after the storage retry, exposure labels and lifecycle fixes. Earlier failed or
interrupted runs are not counted as passing evidence.

The enabled-feature tests check actual IndexedDB and automated accessibility;
they do not establish physical-phone lifecycle behavior or a human accessibility
review. The cache-eviction test simulates the existing core-history read by
reinserting only the immutable original core attempt; it does not claim hosted
login or a faculty rating. Separate SQL tests recover the original challenge
binding under paginated account history beyond both former cache sizes.

No named clinical approval, item-specific anchor approval, human scoring,
reliability calibration, general reasoning-improvement evidence, privacy policy
approval, hosted Supabase/PostgREST rehearsal, physical iPhone/Android test, merge,
push, live migration, or deployment was performed.

The full supplied checklist is tracked in [acceptance-results.csv](acceptance-results.csv),
including partial/deferred requirements. Passing local storage tests does not
complete the full benchmark specification.
