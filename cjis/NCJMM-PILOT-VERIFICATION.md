# NCJMM content pilot verification

Verified December 6, 2026. Worktree branch: `codex/ncjmm-content-expansion`. Base: `4f2189362768123ec4c633a1be37b23dd7d86143` (`feature/cjis-foundation`). This is a draft content expansion; it has not replaced the shared review deployment.

## Delivered

- 20 original Practice questions: five Challenge and five Advanced each for neurological assessment and sepsis. Current Practice total: 320 questions / 20 collections. Runtime library revision: `practice-1:73e13ea1`.
- Two unfolding-case families, two distinct authored patient courses each, six ordered NCJMM decisions per course: 24 linked items. Case revision: `2026-12-06.1`.
- Single response, Select-N, and matrix response formats with explicit 0/1 scoring: 12 possible points per course. Detailed per-option/row rationales and per-function debrief scores. Existing case scoring is unchanged.
- Two Study units, four sections/checks each: eight new checks; six total clinical Study units.
- Guided and independent feedback, saved choices/variant recovery, Progress continuation, completed-result recovery, account-scoped local persistence, and versioned item feedback using the existing feedback channel.
- Exact published December 300-question archive retained at `practice-1:e5694bd0`. Tests verify unchanged baseline questions and restoration of saved attempts against their original definitions. Earlier archives remain available.
- Source assessment and curriculum direction documented in `NCJMM-CONTENT-PLAN.md`. Raw commercial source extracts remain outside this repository.

## Executed checks

| Check | Result |
| --- | --- |
| `npm test -- --reporter=json` | **597/597 passed**, 81 test files; final run after feedback integration |
| Targeted case, bank, feedback and feedback-API regressions | **57/57 passed** after feedback integration; included in the final full-suite result |
| New case regression file | **35 tests**, included above: content, partial credit, malformed input, revision binding, learner isolation, focus, replay, Progress continuation/recovery |
| `npm run build` | **Passed** on the final app source; includes Next.js TypeScript checking. Lint is skipped by the existing build configuration; no lint pass is claimed. |
| `npm run typecheck` | **Passed** earlier in integration; final build also completed its TypeScript validity stage |
| `npm run cjis:generate` and `npm run cjis:check` | **Passed**: 320 items / 20 topics; zero schema errors or authoring flags; all 320 require clinical review; none calibrated |
| `npm run test:cjis` | **8/8 adapter tests passed** |
| Affected browser regressions (`playwright.ncjmm.config.ts`) | **16 distinct tests passed across the regression run and targeted rerun**; see execution detail below |
| Automated accessibility | New case matrices checked with axe WCAG 2 A/AA and 2.2 AA tags in light and dark themes: **zero violations** in the checked states |
| Phone layout | New cases tested at 320/390 px; no horizontal overflow in tested decision states. Phone screenshots inspected; title and spacing refined. |
| Analytical canvas | Type-checked against the actual `cursor/canvas` SDK: **zero errors**; no rendered-canvas audit is claimed |
| `git diff --check` | Passed before final documentation; final commit preparation repeats whitespace validation |

Browser execution detail: the first focused pilot run passed 6/6. The broader affected run passed 15/16; one old test assumed exactly three sections and four Study units. That harness was corrected for the six units and variable section counts. The final targeted rerun passed 8/8, covering that corrected lesson test, the existing phone Practice flow, and all six new case tests with the final UI and accessibility checks. This is 16 unique passing browser checks, not a claim that the entire existing browser suite was executed locally. The topic-coverage test itself opens a five-question set for every one of 20 topics at each of three levels.

Browsers used Microsoft Edge through Playwright's Chromium project. This is phone viewport emulation, not a physical iPhone/Android or WebKit/Firefox validation. No live tester password was used or requested. Local browser-server configuration clears database credentials and explicitly sets both durable challenge flags to `false`.

Private execution logs and JSON results are under the parent project's `material-analysis/` directory; they are excluded from this app repository.

## Source review and quality limits

All 84 original RR material files remained read-only. All 79 PDFs were opened for metadata/page counts (8,182 pages); 342 selected pages were text-extracted. This does not mean the full textbook was clinically reviewed. The Brunner textbook contributed 12 sampled pages.

Question Bank Additions was completely structurally indexed: 911 probable items, 24 duplicate stems, approximately 887 distinct candidates. Manual editorial sampling covered 48 records / 47 unique stems across all 34 chapter labels. The source sample contains missing-data questions and outdated or incorrect rationales. The pilot uses original authored patients and decisions with current primary references; it is not a bulk import of publisher questions.

Independent AI editorial review covered all 20 new Practice questions and both 12-item case files. It prompted corrections to culture sequencing, pupil/limb laterality, weak distractors, option scope and systematic answer-position/length clues. This is **not qualified clinical sign-off** or empirical evidence of discrimination.

`npm run questions:audit:report` executed successfully and inventories/scans **1,487 current instances**. It records 815 current individual semantic-review snapshots, 672 instances pending or needing refreshed semantic review, and **zero completed named clinical reviews**. Its 262 flagged instances remain review work, not passed clinical questions. A clean static authoring audit cannot prove a key is correct, a distractor is strong, or a difficulty level is calibrated. The all-reviews-complete command is not claimed to pass.

Cases follow coherent authored trajectories. They do not simulate treatment response, branch physiologically according to an incorrect answer, or automatically deteriorate while the learner is away. A return resumes the same attempt; starting another attempt permits the other patient course. Progress retains original response records, but its activity link reopens the current case session rather than an immutable historical debrief viewer after replay.

## Release boundaries and remaining work

- Named independent clinical approval of each exact revision remains pending. The supplied adult-heavy material does not establish comprehensive NCLEX coverage, NCSBN endorsement, measured competence, or pass prediction.
- Direct publication rights for commercial test-bank wording remain unresolved; no new raw bank/textbook extracts were added to the app.
- Existing dependency advisories remain. Read-only `npm audit --omit=dev --json` reported **23 advisories: 1 low, 8 moderate, 13 high, 1 critical** (the critical advisory is transitive `cross-spawn`). This is dependency metadata, not a demonstrated exploit/reachability assessment. Dependency files were unchanged; a separate upgrade/remediation pass is needed before production.
- The client currently includes historical Practice definitions to preserve saved attempts. The final build reports approximately 889 kB first-load JS for Practice and 1.04 MB for Progress. Loading historical content on demand is a worthwhile mobile-performance follow-up.
- No deployment was initiated and no hosted database query, hosted migration, or production database write was performed for this pilot. The regression suite uses a disposable local test database. Existing durable challenge flags/guards and database/API/dependency files were unchanged.
- Protected remote heads before the draft publication: `main` = `fc73715d70427b457fc3dd4258a7d54fee8fbb9f`; `feature/cjis-foundation` = `4f2189362768123ec4c633a1be37b23dd7d86143`. Only the new `codex/` branch is intended for publication.

The next content sequence is medication toxicity/safety, renal and metabolic trends, and cardiorespiratory deterioration, followed by deliberate population/setting expansion. Each pack should include independent questions, an unfolding case, a mechanism lesson, and remediation links, with clinical approval before wider release.
