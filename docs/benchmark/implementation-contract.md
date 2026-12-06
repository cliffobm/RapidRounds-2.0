# Rapid Rounds longitudinal reasoning benchmark

## Design and Codex implementation specification

Prepared for Benjamin Clifford, MSN, RN, CCRN — December 5, 2026.

**Status:** proposed formative assessment design; no repository changes, deployment, database migration, or new clinical approval performed. Repository baseline: PR #2, commit `8f9e4fb0a8204b76258a183519a6528b60b32925`, content revision `2026-12-03.2`. Every new table, endpoint, rubric, field, and test below is a proposal unless labeled current behavior. Numerical examples are fictional.

## 1. Recommended decision

Create an independent, account-owned **Challenge reasoning** portfolio. Persist each challenge presentation and its first submitted answer, explanation, and optional confidence before showing challenge feedback. Keep subsequent practice, delayed responses, ratings, review decisions, and exposure history as separate evidence. Calculate a learner's change only within explicitly matched items and conditions.

The benchmark answers: **What reasoning did this learner express on these challenges, what changed on later observations, and what should we discuss next?** It does not certify clinical competence, predict NCLEX success, rank students, or change course progression. An answer choice is evidence of a selected interpretation; the new rationale prompts make some of the reasoning visible. Neither establishes bedside performance.

Preserve all existing core credit, CJMM summaries, core completion times, lifetime core activity counts, recommendation inputs, timer behavior, and family/presentation rotation. Optional challenges and the optional reasoning add-on remain voluntary and untimed.

## 2. Verified implementation baseline

The following findings come from the linked source at the pinned commit, not from a live database audit or a new execution of repository tests.

| Current implementation | Consequence for this design |
|---|---|
| There are 20 self-contained challenge items, two per scenario family; each pair is shared across the family's ten patient presentations. | There are 20 distinct challenges, not 200. A different patient presentation does not reset challenge exposure. |
| Every challenge has `bloom: 'analyze'`, `skill: 'analyze'`, four stable option IDs, and authored `difficulty: 'challenge'`. | The bank supports a narrow reasoning focus. It does not currently sample six independent CJMM subscales, and its difficulty is uncalibrated. |
| `RoundChallengeActivity` appears after core completion and debrief. | The first challenge response is post-core-instruction evidence; it is not a cold preinstruction baseline. |
| `RapidRoundSession` stores `challengeId`, `challengeSelected`, `challengeFirst`, and `challengeChecked`. `challengeFirst` is retained with `first ?? selected`. | First submission is protected within one core session, but not identified as the learner's first lifetime exposure. |
| `readRoundSessions()` retains 30 recent checkpoints. `rapidRoundAttempt()` omits challenge evidence, and reconstruction defaults challenge fields to empty. | Challenge evidence can disappear when recent checkpoints expire. |
| Local core attempt cache retains 200 attempts, while account core history is insert-only and paginated. | Enlarging local caches is not a durable solution. Challenge history needs its own account records and pagination. |
| Core completion is already insert-only before the learner answers a challenge. | Adding challenge fields to the later core payload is insufficient; the existing core row cannot be overwritten. |
| Challenge bags consume an item when it is opened. | An opened but unanswered item is still exposure; selection state alone cannot supply a dated exposure history. |
| `getRoundChallenge(id)` uses the current array without a revision argument. The session reader accepts challenge-bearing checkpoints only for the current round revision. | Add an immutable challenge catalog and historical lookup; do not use future keys to reconstruct old evidence. |
| `AttemptRecord.timing.mode === 'challenge'` denotes a timed core encounter. | Never use this flag to identify optional advanced challenges. |
| Existing core summary RPC counts all rows in `rr_learning_attempts`. | Adding a challenge kind to that table would risk inflating core activity totals. Use separate tables. |
| Release documentation says new presentations and challenges await named human clinical review. Existing review scope is exact family, presentation, and revision, including challenges shown. | Retain the exact-context gate; one presentation's approval must not approve the other nine. Automated tests cannot supply sign-off. |

Primary implementation references: [PR #2][repo-pr], [implementation documentation][repo-docs], [session and attempt reconstruction][repo-session], [challenge UI][repo-ui], [challenge catalog][repo-challenges], [rotation][repo-rotation], [attempt history][repo-history], and [existing database migration][repo-db].

## 3. Assessment framework

### 3.1 Intended use and population

Use with prelicensure learners or newly licensed nurses practicing the app's adult acute-care interpretations, within faculty-supervised formative learning. Record course/stage only when needed and authorized. Faculty use individual evidence excerpts to select a teaching question or further practice. The student sees their own observations and limitations.

Score interpretations require evidence for their intended use, and practice effects and small subscores require explicit consideration. This design adopts a deliberately narrow use while validation evidence is collected ([Testing Standards][standards], Standards 1.0–1.1, 1.7, 1.14–1.15). Everything called a threshold, schedule, rubric, or decision rule below is a **proposed product rule**, not a validated educational standard.

### 3.2 Three distinct longitudinal views

| View | Included evidence | Appropriate interpretation |
|---|---|---|
| First recorded responses | Eligible initial submissions at the first tracked presentation of an exact item lineage, with no earlier prompt exposure and sufficiently complete history. | Starting performance on these first-recorded items after the core debrief, subject to outside exposure and instructional context. |
| Same-item follow-up | A new presentation of the same unchanged item, answered before feedback in that presentation; explicitly matched to an earlier eligible observation. | Change on repeated material, including possible memory, feedback, practice, and other learning effects. |
| New-item application | First tracked responses to different items after earlier related practice; related-family exposure shown. | Descriptive application on different material. Unequated alternate questions do not supply a comparable gain score. |

Maintain a fourth history filter for **unknown or disputed exposure**. Do not force those records into one of the three views. Related-family practice is an independent attribute, not an exclusive exposure category: an item can be first recorded while its family is familiar.

The two items per family are not validated parallel forms. Changing a patient's `variantId`, rearranging answer options, or making a cosmetic item edit does not establish novel transfer. After all 20 items have been shown, this bank has no further unseen-item evidence for that learner. Additional reviewed challenge items would be needed to extend that evidence stream.

Research on retrieval practice has separately assessed retention with repeated questions and transfer with new inferential questions. That distinction motivates separate views here; it does not validate Rapid Rounds as a clinical transfer measure ([Butler, 2010][butler]).

### 3.3 Optional response workflow

1. After the existing core debrief, offer the optional challenge. Declining before a particular prompt is available records a declined opportunity, not an item exposure or wrong answer.
2. On opening, allocate or restore a stable challenge `presentationId`; record prompt availability before rendering the stem. Display the item's exact clinical-review status and saving status.
3. Keep the current choice interaction. Offer an optional **Record my reasoning** section with three brief fields: **Which findings support your interpretation, including a competing clue? Why is the closest alternative weaker? What finding or check would change your interpretation, and how?** Proposed limits: 400 characters per field, 1,200 total. Short accurate reasoning is sufficient; grammar and writing polish are not scored.
4. Optionally ask, **How confident are you that your selected interpretation is correct?** Capture a 0–100 probability in 10-point steps, initially unanswered. Capture prior familiarity (`no`, `yes`, `unsure`, `unreported`) and help used. Do not treat missing declarations as “no.”
5. On submission, freeze choice, all three fields, confidence, aid declarations, content versions, context, and chronology in one local durable transaction, then reveal challenge feedback. An answer without a rationale can still yield choice evidence. No arbitrary character minimum is needed to submit.
6. Keep feedback, corrected choices, and reflection after feedback separate from the initial response. Existing “Revisit this challenge” stays practice within the same presentation. A planned later check-in explicitly creates a new presentation.
7. If local storage fails, attempt an online durable save if available; otherwise offer retry or an explicitly unrecorded practice path. The UI must not say saved, and no verified benchmark evidence is fabricated. Core completion remains available.

The standardized rationale prompts are themselves scaffolding. Record `promptSetVersion = 'rr-reasoning-prompts-1'` and label this as prompted, post-debrief reasoning. Hints, explanations, external help, and clinician/reviewer previews require separate provenance; reviewers' previews do not enter learner metrics.

### 3.4 Proposed analytic rubric: `rr-reasoning-1`

Use three dimensions scored 0, 1, or 2. This six-point rubric is original to this proposal. It is not an NCSBN rubric or a calibrated clinical ability scale. Each item needs approved, item-specific anchors and examples before approved aggregate use.

| Dimension | 0: evidence does not support the reasoning | 1: partial reasoning | 2: integrated reasoning |
|---|---|---|---|
| A. Cue discrimination | Submitted interpretation uses irrelevant or materially wrong evidence, or explicitly says “I do not know.” | Identifies relevant evidence but misses a material conflicting clue, baseline, timing, reliability, or trajectory. | Integrates the critical supporting and conflicting findings, including the contextual qualifier needed for this item. |
| B. Explanation and alternative comparison | Gives an unsupported conclusion or a materially incorrect relationship. | Gives a plausible link, but comparison with the strongest alternative or uncertainty is incomplete. | Explains the relationship between findings and interpretation and why a plausible competing explanation is weaker, without claiming more certainty than the case supports. |
| C. Conditional verification | Gives an irrelevant or inappropriate check, an unsupported plan, or explicitly cannot identify what would change the interpretation. | Names a relevant check or new finding without explaining how it would change the interpretation. | Identifies a discriminating finding/check and explains the resulting change in interpretation or need for further assessment. |

**Missingness is separate from score.** Blank or omitted capture fields, prompts not offered, technical loss, unrated text, disputed ratings, and not-applicable dimensions retain distinct missingness reasons. Faculty consider the full frozen rationale across all three fields: a dimension is unobserved only when its required evidence is absent from the submitted text, not merely because the correspondingly named field is blank. Raw capture status stays field-specific. Explicit “I do not know” is a submitted observation that may receive 0. If any dimension is truly unobserved, unscored, disputed, or not applicable, display available dimension observations and **Reasoning total unavailable**; never drop a difficult missing dimension and turn 2/2 into a 100% six-point result.

Choice accuracy is scored independently. Correct guessing can coexist with weak reasoning; a wrong choice can coexist with some valid cue recognition. A clinician-confirmed material misconception is a separate visible teaching flag, with quoted evidence and rationale. It does not silently override the rubric arithmetic or alter the core score, and a high total does not imply safety clearance.

Faculty score the frozen pre-feedback text. Self-ratings may support reflection but are a separate record type. Version 1 uses human-confirmed ratings only; no AI score or keyword matching becomes an authoritative rating. Double-score an initial sample spanning every item and each rubric level, then a predeclared ongoing sample (proposed 20%); adjudicate discrepancies and report actual agreement by dimension. The sampling percentage is operational, not a validated adequacy threshold.

### 3.5 CJMM mapping and its limit

The official model describes recognize cues, analyze cues, prioritize hypotheses, generate solutions, take action, and evaluate outcomes ([NCSBN 2026 test plan][ncsbn-plan]; [NCJMM explanation][ncjmm]). Use an original textual mapping, not a copied proprietary diagram.

| Proposed evidence | Closest conceptual alignment | Limit |
|---|---|---|
| Cue discrimination | Recognize and analyze cues | Writing identifies an interpretation; it is not observed clinical cue acquisition. |
| Explanation/alternative comparison | Analyze cues and, where elicited, prioritize hypotheses | Current challenge tags remain analyze; do not automatically relabel them as a six-domain instrument. |
| Conditional verification | Analysis and proposed reassessment reasoning | Describing a future check is not observed evaluation of actual outcomes. |
| Actual generation/execution of interventions | Not directly measured by this add-on | Do not show zero, proficiency, or a misleading empty radar score for these functions. |

## 4. Longitudinal administration and comparability

### 4.1 Practical pilot cadence

For a seven-week teaching block, offer approximately two to four challenges per week as voluntary check-ins. Aim first for one item from each of the ten families as opportunities arise; do not promise complete coverage or change core shuffle to force it. The remaining item in each family can later provide new-item application evidence, but it is not an equated alternate test. Learners may decline or choose practice.

For repeated items, propose a 14–28-day interval **since the most recent known exposure to that exact item**, including answer explanations, an unanswered opening, or a retry. This is a configurable teaching schedule, not a validated retention interval. A new exposure resets the interval. Store the actual lag and all known intervening exposures. If the interval cannot be established, show repeat practice with lag unknown.

Compute lag from the current presentation's first prompt-availability time to the latest causally preceding exposure **outside that presentation**. Exclude the current presentation's own prompt, resume, and feedback events from the prior-exposure search. Include historical answer reviews and other presentations. Thus prior feedback on day 0 and a new presentation on day 21 gives 21 days; an intervening historical review on day 20 gives 1 day. Unknown ordering yields unknown lag.

A scheduled check-in may select a due challenge when its family is otherwise encountered, through a separate challenge scheduling service. Preserve core family and presentation bag transitions exactly. Record any manual challenge choice and its reason. Do not silently change the ordinary challenge bag: schedule overrides use a distinct queue and selection source. Resuming a saved challenge uses the saved presentation, not a new draw.

V1 comparisons use the same `post_core_debrief` protocol. Record core guided/independent mode, whether the core rationale was viewed, family, presentation, version, rationale-prompt version, and reported help. Default matched comparisons require the same core mode and help stratum; disclose differing parent presentations and instructional opportunities. A future stand-alone preinstruction protocol must be a separate series unless comparability is supported.

### 4.2 Strict first-recorded eligibility

Require all of the following, with exclusion reason codes returned by the server:

- A valid initial response under a known archived item and key version.
- Verified pre-challenge-feedback sequence within that presentation, and no hint/help under the chosen strict help stratum.
- No earlier known availability of that item lineage to this learner, including open-without-answer or historical answer review.
- No affirmative, uncertain, or missing prior-familiarity declaration in the strict view. Those records remain available in a broader descriptive view.
- Known tracked-history boundary and reconciled causal order, without conflicting offline first events or unresolved response conflicts.
- Exact context and challenge/key review are eligible for the selected reviewed view. Rationale totals additionally require approved anchors and a final complete rating under one rubric version.
- A native observation, or a separately approved data source with equivalent provenance; legacy checkpoint imports alone do not qualify.

“First recorded” means first within the tracked scope. It cannot prove absence of off-app exposure. Always display the history coverage start. For existing accounts, the prospective ledger starts with prior exposure unknown unless an auditable inventory proves otherwise; an empty new ledger or a learner's “no” alone does not prove an unused bank. Do not manufacture a cold baseline for established users. They can begin a prospective **reference observation** series with baseline exposure unknown and compare later repeats under that label.

### 4.3 Matched comparisons

Predeclare observation windows. For each item lineage, choose the earliest eligible initial observation in the baseline window, and the earliest eligible initial response in the follow-up window meeting the lag and protocol rules. Never pick a learner's best or last score to maximize improvement. Freeze paired presentation IDs in each report snapshot.

Declare `baselineExposureClass: 'known_first' | 'reference_unknown'` per series/report. Both classes may form matched follow-up pairs if current pre-feedback sequence, protocol, review, rating, and lag criteria are met. Reference observations with unknown pre-ledger exposure do not need `strictFirstEligible`; they remain visibly labeled and never enter the first-recorded baseline panel. Do not pool the two baseline classes without an explicit stratified report.

Match exact item/content/key versions, rubric and prompt-set versions, required dimensions, core mode, and help stratum. A key correction or meaningful content change breaks the original series. A future human-approved comparability bridge must be explicit and independently auditable; v1 has no automatic bridge. Cosmetic edits retain exposure lineage, even when they create a distinct content version.

If later synchronization reveals an earlier exposure, rebuild the versioned eligibility view and mark reports superseded. Keep the prior report with its data watermark and reason for revision. Distinct offline presentations remain in history; uncertain ordering is not resolved merely by client wall-clock sorting or first server arrival.

### 4.4 Uncalibrated difficulty and selection bias

Count each eligible item once in a specified first-response view. Equal item weighting is a transparent descriptive convention, not an assumption of equal difficulty. Do not award more points for the label “challenge,” calculate IRT/Rasch ability, create percentiles, subtract chance performance, or claim that two differently composed sets are comparable.

Optional participation and selected items can differ over time. Show participation, missingness, item identities, family/category coverage, and instructional context beside results. Avoid overall cohort rankings and unadjusted comparisons of students who selected different items. A correct-rate increase on unmatched sets is descriptive only; it may result from composition, prior teaching, selection, or exposure.

Pilot item analysis should use one eligible first-recorded response per learner/item/version, stratified by instructional context. Report observed proportion correct, count, distractor choices, omitted responses, and rationale examples. A low proportion correct is a prompt for review, not proof of high-quality difficulty. Collect response-process evidence, rater agreement, accessibility feedback, and later independent performance evidence before expanding claims. Any future calibration sample and model must be justified by an assessment specialist rather than a universal sample-size promise.

## 5. Metrics and denominator contract

| Metric | Calculation and display rule |
|---|---|
| Choice accuracy | `correct eligible initial responses / answered eligible initial responses`; display fraction, percent, unique items, window, and exposure view. With denominator 0, return `null` and “No eligible observations.” |
| Rationale evidence | Sum of final, fully scored 0–6 item totals / `(6 × number of complete rated items)`. Display rated/answered coverage. Partial items retain dimension scores but are excluded from the total with reasons. |
| Paired change | For matched item set M, `mean(followup_total_i − baseline_total_i)` in rubric points out of 6; also show each pair, median change, and improved/unchanged/decreased counts. Do not call this a standardized effect or percentage increase in ability. |
| Paired choice change | Compare correctness on the same M; show wrong→right, right→right, right→wrong, and wrong→wrong counts. Choice and rationale analyses may have different pair sets; name both. |
| Coverage | Separate `distinct items made available / 20`, `distinct items answered / 20`, `families answered / 10`, and `eligible reviewed items / available reviewed items`. Keep bank coverage even when review eligibility is zero. |
| Participation | Count offers, declined-before-open opportunities, opened-unanswered presentations, answers, technical failures, pending ratings, and unknown exposure separately. Do not treat absence of a historical event as a decline. |
| Confidence follow-up | Show confidence alongside the choice. Proposed teaching flag: incorrect with confidence ≥80/100. Display count / confidence-observed responses. Missing confidence is excluded; confidence never multiplies score. |
| Feedback uptake | Optional count of corrected post-feedback practice responses, clearly labeled. These never replace or improve initial-response metrics. |
| Small samples | Show raw counts and a “Limited observations” label for fewer than 5 eligible observations or matched pairs; suppress aggregate trend arrows then. Five is a UI rule, not evidence of reliability. Even with 5 or 20, retain small-bank limitations. |

Do not average weekly percentages with unequal denominators. Calculate from the eligible item-level records. Do not pool repeat attempts to estimate item difficulty or treat them as independent learners. Round only for display, using full precision for calculations.

Optional research export may include Brier loss `mean((p − y)^2)` where p is stated probability/100 and y is exact choice correctness. It is a descriptive confidence measure, not a validated clinical score or evidence of calibration from five observations. It is not a default headline metric.

## 6. Worked scoring example

### 6.1 One item, two observations

Use the authored `challenge:breathing-gas-trend` item as a **provisional educational illustration**, not as clinical sign-off. Its case contrasts a lower respiratory rate and maintained saturation with new drowsiness, shallow breathing, increased oxygen support, and an adverse gas trend. The authored keyed interpretation integrates those competing findings; exact clinical appropriateness remains subject to the existing named review workflow ([challenge source][repo-challenges]).

Fictional first response: **“I chose recovery. The rate is lower and the saturation looks acceptable. No other check is necessary.”** The selected option is incorrect under the pinned key. Proposed faculty rating: A=1 (relevant but incomplete cues), B=0 (unsupported conclusion), C=0 (explicitly dismisses further verification despite conflicting findings). Total **1/6**. Confidence: **80/100**. This is a teaching flag, not a safety classification.

Fictional delayed response after 21 days with no intervening exposure: **“Rising carbon dioxide with a lower pH and new shallow breathing/drowsiness supports worsening ventilation. The lower rate does not establish recovery when support needs rise; saturation alone does not measure ventilation. I would reassess the gas trend, alertness, breathing effectiveness, and support.”** Keyed choice correct. Proposed rating A=2, B=2, C=1: relevant checks are named, but there is no explicit finding-to-revised-interpretation condition. Total **5/6**; confidence **80/100**. A faculty scorer would need item-specific approved anchors to use these ratings in an approved report.

The first response remains 1/6 and incorrect. The follow-up is a new repeated-item observation. The +4-point difference is evidence of a more developed explanation on this item, with memory and intervening learning possible; it is not a quantified increase in general clinical reasoning.

### 6.2 Five matched items

For arithmetic only, assume all five exact item/context/key/rubric combinations have been approved; both observations are under the same protocol and help stratum; first exposures are known; and follow-up occurs 21 days after the most recent exposure. These assumptions do not describe live approval of the release.

| Challenge suffix | Initial choice | Initial A/B/C | Initial confidence | Delayed choice | Delayed A/B/C | Delayed confidence |
|---|---|---|---:|---|---|---:|
| breathing-gas-trend | Incorrect | 1/0/0 = 1 | 80 | Correct | 2/2/1 = 5 | 80 |
| heart-pressure-versus-lung | Correct | 2/1/1 = 4 | 70 | Correct | 2/2/1 = 5 | 80 |
| potassium-calcium-response | Incorrect | 1/1/0 = 2 | 90 | Incorrect | 1/1/1 = 3 | 70 |
| renal-measurement-versus-function | Correct | 1/1/1 = 3 | 60 | Correct | 2/2/1 = 5 | 90 |
| reaction-pressure-not-airway | Incorrect | 1/1/0 = 2 | 80 | Correct | 2/2/1 = 5 | 80 |

- Choice accuracy: **2/5 = 40% → 4/5 = 80%**, a **40 percentage-point** difference on five matched repeated items.
- Rationale evidence: **12/30 = 40% → 23/30 = 76.7%**. Mean paired change `(4+1+1+2+3)/5 = 2.2 points out of 6`; median +2 points; five items increased.
- Choice transitions: two wrong→right, two right→right, zero right→wrong, one wrong→wrong.
- Incorrect with confidence ≥80: **3/5 → 0/5**. This supports a teaching conversation; it does not establish well-calibrated confidence.
- Optional Brier arithmetic: **0.468 → 0.124**. Keep this outside the default headline.
- Suppose one other item was opened but unanswered, one additional offer was declined before an item appeared, and fourteen items were never opened. Coverage is **6/20 exposed, 5/20 answered, 5/10 families answered**. Declining an offer does not consume a unique item. The unanswered item adds no zero to either denominator.
- A separate illustrative core score of **3/4 remains 3/4**. No challenge result changes it.

Faculty interpretation: “Your explanations used more of the competing evidence on these five repeated items. Let's explore why the potassium interpretation is still uncertain, then check application on a different reviewed problem.” Do not say “clinical reasoning improved by 91.7%,” “mastered,” or “clinically competent.”

## 7. Dashboard concept

Use a distinct **Challenge reasoning** destination linked from Progress. Keep existing core metrics unchanged and visibly separate. The accompanying HTML is a standalone concept using the fictional example above; it does not connect to the app or a learner account.

### Learner screen

- Header: **Formative observations**, current exact clinical review status, tracked-history start, reporting window, and sync state: `Saved to account`, `Saved on this device—awaiting sync`, `Conflict needs review`, or `Not saved`.
- View controls: first recorded, matched follow-up, new-item application, and unknown history. Never mix them into one line.
- Main results: answer fraction, rationale evidence with rated count, and item/family coverage. A repeated-item panel displays paired item rows and lag rather than an unlabeled rising performance line.
- Selected-item details: original choice and rationale, faculty dimension scores with anchors/version, confidence, subsequent feedback/reflection, follow-up observation, exposures, parent presentation, and a focused teaching question.
- Empty states: **No approved observations yet**, **Prior exposure unknown**, **Reasoning not assessed**, **Faculty rating pending**, **No matched follow-up**, **All 20 items already encountered**, and **Review withdrawn**. None displays a fabricated 0% or competence band.

### Faculty screen

Default to one authorized learner's evidence and a teaching queue: incomplete reasoning, unresolved contradictions, high-confidence incorrect interpretations, and pending ratings. Show excerpts and exact missing dimensions. Optional cohort item analysis uses one eligible response per learner/item and shows participation and uncertainty; suppress identifiable small-group breakdowns under the institution's configured rule. No leaderboard, class percentile, six-domain radar chart, or pass mark is proposed.

A content reviewer role does not automatically grant identifiable learner-result access. The faculty view requires a separate server-enforced learner/cohort assignment and authorized purpose. Preserve the same restrictions in exports.

### Phone and desktop behavior

At 320–390 px, stack metrics and use a readable item list with expandable evidence; keep form controls and buttons reachable above safe areas and the onscreen keyboard. At desktop widths, put the paired list beside the selected-item evidence. Keep feedback hidden until the frozen response is saved locally or acknowledged online. Support keyboard and screen reader operation, visible focus, text labels, light/dark themes, and no meaning conveyed by color alone. Backgrounding does not create a new presentation or a zero score.

## 8. Durable results model

### 8.1 Architectural boundary

Keep `rr_learning_attempts`, its summary RPC, and `AttemptRecord` semantics unchanged. Add separate PostgreSQL/Supabase tables and a narrowly allowed endpoint, reusing the authenticated tester identity boundary. Add a separate owner-partitioned IndexedDB journal and outbox. Browser storage is a pending-save cache, not the account system of record.

The term **initial response** means the first submitted response within one presentation. Exposure classification is a separately derived longitudinal property. Identity, content, timing, pedagogy, clinical review, human rating, and sync status must never be collapsed into a single status flag.

### 8.2 Proposed entities and constraints

| Entity | Essential fields and invariants |
|---|---|
| `rr_challenge_item_versions` | Immutable `item_id`, `content_version`, `key_version`, `content_hash`, `bank_version`, source commit, family/category, reasoning lineage, exact stem/options/explanations/key, prompt-set compatibility, sources. Unique `(item_id, content_version, key_version)`. Archive old content; retire through separate decisions, not destructive replacement. |
| `rr_challenge_presentations` | Composite PK `(owner_id, presentation_id)`; exact item tuple; nullable core session/attempt link; round revision and `variant_id`; core mode/debrief context; selection source; retest link; device ID and monotonic sequence; client time; server receipt; history watermark; coverage boundary; source provenance. Immutable after first acceptance. Submission-time familiarity/help declarations belong in the response or a timestamped event, not a later update to this row. |
| `rr_challenge_debrief_bindings` | Unique `(owner_id, core_session_id, optional_challenge_slot)` maps a reconstructed core debrief to its original challenge presentation. Explicit retests have separate IDs and do not replace this binding. |
| `rr_challenge_initial_responses` | Exactly one canonical row per `(owner_id, presentation_id)`; response UUID, idempotency key/hash, stable option ID, frozen three-field rationale, confidence or null, capture status, client submitted time or null, server receipt, sequence, and feedback/help state. Do not accept client correctness, owner, rating, or eligibility as authority. |
| `rr_challenge_events` | Append-only, unique `(owner_id, event_id)`; optional presentation or offer reference; typed payload; device sequence and causal predecessor; client time and server receipt. Types include offer/decline, prompt_available, resume, hint, feedback_available, practice_response, reflection, abandoned, conflict, and historical_content_view. No keystroke logging. |
| `rr_challenge_choice_scores` | Response ID, exact scoring key version, derived correct/incorrect/unscorable, scorer algorithm version, created time, optional supersedes ID and reason. Server computes against archived key; corrections append a new interpretation. Original choice remains fixed. |
| `rr_challenge_ratings` | Rating ID, response ID, rubric and item-anchor versions; three scores each 0/1/2/null with reason; rater identity; human status; misconception assessment; timestamp; adjudication/supersedes reference. Totals require all dimensions and an applicable final/adjudicated rating. |
| `rr_challenge_review_decisions` | Named reviewer/account, credentials, exact item/content/key/rubric/anchor tuple, six existing clinical checks plus measurement-anchor review, verdict, effective timestamp, supersedes link. Preserve existing family/presentation/revision decisions as a concurrent gate. |
| `rr_challenge_report_snapshots` | Owner or authorized cohort scope, report/algorithm version, filters, baseline exposure class (`known_first` or `reference_unknown`), baseline/follow-up windows, ordered pair IDs, inclusion/exclusion reasons, data watermark, review/rating snapshot IDs, generated timestamp, supersedes/report-revision reason. Derived and reproducible; not the raw evidence source. |

Owner-scoped foreign keys must prevent cross-owner references. Keep the core parent link logically owner-scoped but initially soft so a challenge can sync before its core attempt; reconcile it later and flag invalid parent provenance. A claimed parent belonging to another owner must never be read or attached. Presentation→response and response→rating links use composite owner keys. Never require a core completion rewrite to persist a challenge.

Mandatory constraints and indices: one canonical initial response per owner/presentation; unique owner/operation IDs with canonical payload-hash comparison; one debrief binding per owner/core-session/slot; composite owner foreign keys for events, responses, ratings, retest links and bindings; immutable catalog tuple references and option-ID validation; an owner/server-sequence/ID history index; and an owner/item-lineage exposure index. Bindings and catalog versions are not learner-updatable.

Only authenticated owners may append their own presentation/response/events through validated writes; deny learner UPDATE/DELETE and direct inserts into authoritative score/rating/review tables. Use narrowly scoped database policies and validated transactions/RPCs, with a fixed search path and explicit identity checks if privileged functions are necessary. Do not bypass the existing isolated-project restrictions with service-role credentials. Administrative deletion/retention procedures are separate authorized operations; append-only for learners is not a promise of permanent retention regardless of policy.

Rationale text is educational data. Request no patient identifiers, escape rendered text, and keep it out of routine analytics/logs. Staff result access uses explicit authorized assignments. Export only the authorized scope. Product/institution owners must set retention and deletion policy before live collection; this specification does not invent a legal retention period.

### 8.3 Reference TypeScript contract

```ts
type Captured<T> =
  | { status: 'captured'; value: T }
  | { status: 'not_requested' | 'omitted' | 'technical_loss' | 'legacy_unknown' };

type Rationale = {
  cues: Captured<string>;
  explanation: Captured<string>;
  verification: Captured<string>;
};

type InitialChallengeResponse = {
  schemaVersion: 1;
  responseId: string;          // UUID
  presentationId: string;      // UUID, stable across reload/resume
  itemId: string;              // stable challenge:... identity
  contentVersion: string;
  keyVersion: string;
  promptSetVersion: string;
  selectedOptionId: string;    // identity, never displayed index
  displayedOptionIds: string[];
  rationale: Rationale;
  confidence: Captured<number>; // integer 0..100; UI step 10
  priorFamiliarity: 'no' | 'yes' | 'unsure' | 'unreported';
  help: 'none_reported' | 'hint' | 'external' | 'multiple' | 'unknown';
  feedbackState: 'not_available' | 'available' | 'unknown';
  clientSubmittedAt: string | null;
  deviceId: string;
  deviceSequence: number;
  predecessorEventId: string | null;
  source: 'native_v1' | 'legacy_checkpoint_import';
};

type DerivedEligibility = {
  algorithmVersion: 'rr-benchmark-1';
  asOfServerSequence: string;
  exactItemExposure: 'first_recorded' | 'repeat' | 'unknown' | 'ambiguous';
  relatedFamilyPreviouslySeen: boolean | null;
  chronology: 'reconciled' | 'pending_sync' | 'ambiguous' | 'unknown_legacy';
  clinicalAtResponse: 'reviewed' | 'pending' | 'needs_changes' | 'unknown';
  clinicalCurrent: 'reviewed' | 'pending' | 'needs_changes' | 'unknown';
  rationaleStatus: 'complete_final' | 'partial' | 'unrated' | 'disputed';
  strictFirstEligible: boolean;
  baselineExposureClass: 'known_first' | 'reference_unknown';
  reasonCodes: string[];
};
```

`owner_id`, `server_received_at`, server sequence, canonical hash, correctness, and final eligibility are derived or verified server-side and are not trusted client claims. `feedbackState` and help declarations retain provenance; reconcile them against events, and never claim proctored integrity. The current client ships authored keys, so this remains a formative system even with stronger persistence.

### 8.4 Save and sync state machine

**Opening:** allocate presentation and durable `prompt_available` reservation in one local transaction before content is made available. A crash after reservation but before painting may conservatively count possible exposure; do not reclassify it as unseen. A reserved item can have a `render_confirmed` event for diagnostic detail, but absence of confirmation never proves no exposure. An offer declined before any item was available has no item exposure.

**Submission:** validate known option IDs and bounded fields; write the immutable response plus outbox operation atomically. Disable duplicate submission while pending. After that commit, durably journal a causally later `feedback_available` intent before displaying any challenge answer or explanation. Use the same rule for historical-content/answer review. A crash after intent but before painting conservatively counts possible exposure. If journaling the feedback intent fails, preserve the already frozen response, offer retry or explicitly unrecorded practice, and never imply complete exposure tracking. A failure cannot produce a “saved” indicator for unsaved evidence.

**Synchronization:** `POST /api/challenge-benchmark` accepts at most 100 operations per batch, with a proposed 256 KiB request limit. Each operation carries an ID and dependencies. Validate the complete batch before writing; malformed batches return 400 with no writes. Process dependencies in topological order in one ordinary-write transaction; exact duplicates return canonical acknowledgments. Offline replay sends the same operation IDs.

**Identical replay:** same owner+operation/presentation and same canonical payload returns the existing record. **Conflicting replay:** an immutable-operation conflict rolls back ordinary writes for the batch. Save the authorized conflicting candidate in a separate idempotent audit transaction, then return 409 with the canonical record, conflict reference, and conflicting operation IDs. If the audit fails, return a retryable error without claiming it was saved. The client quarantines conflicts and their dependent operations, then retries unrelated operations with their original IDs. Keep the original response and exclude disputed evidence from strict metrics. Do not use “last write wins.” Client timestamps cannot decide which offline answer was truly first.

**Acknowledgment:** remove pending operations only after a matching acknowledgment. A response lost after server commit is safely retried. Receipts include content/provenance validation, canonical IDs, server watermark, and current analytical status. The UI distinguishes durable account acknowledgment from pending local persistence.

**Account changes:** use owner-partitioned IndexedDB namespaces, cancel old subscriptions, clear in-memory views, and never flush one account's outbox under a different authenticated subject. Explicit guest-history claiming follows the existing ownership pattern and is idempotent; ambiguous guest history stays unknown.

**Cross-device order:** serialize online openings server-side where available. Offline events retain per-device monotonic sequence and the last server watermark. Reconcile only causally supported ordering. Two independent offline possible-first exposures may both be retained but excluded from strict first-recorded metrics as ambiguous. A first server arrival is a canonical receipt, not proof of earliest exposure.

### 8.5 Read API and export

When a completed core attempt is reconstructed after checkpoint eviction, retrieve the owner-scoped debrief binding before enabling any new challenge draw. Add a validated GET by core-session/slot reference. Load the bound presentation's archived item and original evidence. A missing local reference or delayed network response must not silently cause a fresh challenge draw; distinguish loading, failed lookup, and a confirmed never-opened slot. Explicit retests never replace the original debrief binding.

Use owner-filtered keyset pagination ordered by server sequence plus unique ID, with an opaque cursor and an `asOf` watermark. A proposed page size is 100, hard maximum 200. Lifetime aggregates query server evidence, not recently loaded browser pages. Reports return numerator/denominator, included item and pair IDs, exclusions by reason, review/rating versions, and data cutoff.

Export JSON as the lossless audit format and CSV as a flattened human-readable format. Include exact item/context/key/rubric/algorithm versions, missingness, exposure and feedback provenance, timestamps and their quality, original/follow-up links, review-at-response/current review, scores and superseded scores, and sync completeness. Fetch all account pages under one watermark. Escape spreadsheet formula-leading text in CSV. Never silently export only the visible page or imply an offline cache is complete history.

## 9. Clinical review, scoring review, and legacy migration

### 9.1 Two review gates

Preserve the existing clinical review at **family + presentation + revision**, with its six checks and named reviewer. Add item/key and rubric/anchor decisions for the benchmark. A reviewed **choice** metric requires the applicable context and item/key approvals. A reviewed **rationale** metric additionally requires rubric/anchor approval and a complete final rating. Failure of a gate excludes only metrics that depend on it. No item-level approval waives an existing context requirement. Unknown, pending, needs-changes, or withdrawn status is not eligible for the corresponding approved metric.

Save review state at response time and derive current state separately. If approval is later granted to the exact unchanged content, retain the historical pending status. V1 may show a separately labeled **retrospectively reviewed** view after an explicit review decision; never silently mix it into the prospective approved baseline. If a key is corrected or approval withdrawn, retain raw records and prior score interpretations, exclude affected rows from current approved aggregates, and create superseding review/score/report records with reasons.

The pinned release documentation describes content as pending review. No live reviewer database was inspected for this design. The prototype's approved numerical illustration is hypothetical. Existing browser/CI results and any future benchmark tests establish software behavior only.

### 9.2 Legacy import

Import still-available checkpoints through a deterministic key from owner, original core session, and challenge ID. For valid `challengeFirst`, preserve that stable first option ID and its known session/family/presentation/revision. Preserve latest selection separately if useful. If only `challengeId` is present, preserve known presentation evidence with unknown timing. If `challengeFirst` is null, do not infer it from `challengeSelected`.

Set challenge submitted time, exposure sequence, assistance, confidence, rationale, and feedback chronology to unknown unless separately evidenced. The core completion time precedes challenge activity and is not its submission time. Mutable `updatedAt` cannot reconstruct it either. Resolve historical keys only when the exact archived tuple is demonstrable; otherwise correctness is unscorable.

Mark `source = legacy_checkpoint_import`, exposure `unknown`, and strict eligibility false. Preserve useful evidence in history and faculty discussion. Import twice produces one record. Do not change source checkpoints/core attempts; do not invent expired checkpoints, missing first responses, skipped challenges, or global exposure counts. Existing users with incomplete legacy coverage start a prospective reference series with the exposure limitation visible.

## 10. Codex-ready implementation plan

### 10.1 Ready-to-copy task

> Implement a separately feature-flagged Rapid Rounds Challenge reasoning portfolio against PR #2 / commit 8f9e4fb0a8204b76258a183519a6528b60b32925 (first inspect the eventual working branch for drift). Follow this specification's invariant, provenance, review, metrics, and acceptance-test contracts. Do not merge, deploy, apply migrations to a live database, send external messages, or alter clinical keys/content without separate authorization. Build an additive migration and tests for local/isolated verification. Do not add optional challenges to AttemptRecord or rr_learning_attempts. Preserve core scoring, summaries, rotation, completion time, and existing exact-context clinical review. Deliver a reviewable diff with migration plan, rollback behavior, test evidence, and explicit pending clinical/measurement review. Treat all prototype data as fictional fixtures only.

This paragraph is a future implementation instruction, not an action performed in this design task.

### 10.2 Proposed files

| New file or area | Responsibility |
|---|---|
| `lib/learning/challenge-benchmark-model.ts` | Zod contracts, bounded fields, missingness, immutable response shape, explicit version types. |
| `lib/learning/challenge-benchmark-catalog.ts` | Archived challenge content/key lookup, stable item and lineage metadata, reviewed anchor references. |
| `lib/learning/challenge-benchmark-eligibility.ts` | Pure versioned chronology/exposure/review/aid eligibility functions returning reason codes. |
| `lib/learning/challenge-benchmark-metrics.ts` | Denominators, deterministic pair selection, coverage, confidence flag, no-data results. |
| `lib/learning/challenge-benchmark-store.ts` | Owner-scoped IndexedDB transactions, drafts, immutable initial response, journal/outbox. |
| `lib/learning/challenge-benchmark-sync.ts` | Dependencies, bounded batches, replay, receipts, account lifecycle and conflicts. |
| `app/api/challenge-benchmark/route.ts` | Authenticated bounded writes, historical reads, summaries/export under explicit scope. |
| `components/learning/ChallengeReasoningCapture.tsx` | Optional rationale/confidence capture and feedback gate. |
| `components/learning/ChallengeBenchmarkDashboard.tsx` | Separate learner/faculty views, provenance and missing states. |
| New additive migration | Tables, indices, validated writes/RPCs, RLS, permissions and report snapshots. Use a new timestamp chosen at implementation. |
| Focused spec/e2e/database files | Contracts and scenarios in section 11. |

Existing integration points: `BlueprintRapidRounds.tsx` opening/submission/revisit flow; `rapid-round-session.ts` a backward-compatible presentation reference plus archive-aware validation; `round-history.ts` restoration adapter; `LearnerDataProvider.tsx` independent sync/account lifecycle; `ProgressExperience.tsx` navigation; `ContentReview.tsx`, `lib/feedback/content-review.ts`, and review API for explicit review scope; `lib/feedback/server.ts` and `middleware.ts` exact allowlist additions. Verify paths on the actual implementation branch. Keep `rapidRoundAttempt()` core serialization unchanged.

Only add the exact benchmark endpoint, tables, and validated functions to the existing isolated-project allowlists. Keep inherited payment, AI, metrics, and application endpoints disabled. Add negative authorization tests for neighboring paths. No service-role bypass or generic arbitrary-table proxy.

### 10.3 Delivery sequence

1. Freeze contracts, baseline fixtures, and core regression invariants; map all 20 items and review references.
2. Implement immutable archive, migration, RLS, separate endpoint, and database authorization tests.
3. Implement local atomic capture and outbox, then restore/retry/legacy paths; test durability before adding dashboard aggregates.
4. Add optional rationale/confidence fields and the named review/rating workflow behind a disabled feature flag.
5. Add pure eligibility, deterministic matching, lifetime read/export, then learner dashboard and authorized faculty view.
6. Run unit/integration, database, and browser acceptance suites; verify physical-device behavior separately.
7. Obtain exact clinical, anchor/rater, and privacy/educational-use decisions before enabling approved aggregate use. Pilot in the isolated environment only when authorized. No automatic merge or release follows a passing software suite.

Rollback is to disable the new feature flag and routes while retaining raw benchmark records and archived definitions for authorized retrieval. Do not delete learner data or mutate core records during rollback.

## 11. Acceptance tests and release evidence

All tests below are **proposed and not executed against an implementation**. Existing PR-reported checks are historical context, not evidence that these new requirements pass. Use fixtures derived from the pinned bank and the worked example. Review the downloadable checklist for reusable pass/fail/evidence columns.

### Automated acceptance scenarios

| ID | Given / when | Required result |
|---|---|---|
| AUTO-01 | Complete core, snapshot attempt/summary/rotation, then open, answer, retry, rate, and export a challenge. | Core payload, credit, CJMM totals, completedAt, lifetime core count, recommendations, timing, and core bag state are unchanged. |
| AUTO-02 | Answer a challenge after core completion has already synced. | Independent challenge record persists without updating the core row. |
| AUTO-03 | Produce 31+ round checkpoints and 201+ core attempts, clear acknowledged local caches, then sign in and reopen the expired core debrief. | Durable binding retrieves its original challenge, first response, content and rating; no new draw occurs while lookup is pending; lifetime account metrics retain it. |
| AUTO-04 | Open and draft, refresh/background/resume the same core debrief. | Same presentation ID, item, order, draft, and one exposure; no scored response until submit. |
| AUTO-05 | Submit a wrong initial choice, reveal feedback, then correct it through revisit. | Original choice/rationale/confidence immutable; corrected response is practice; initial denominator and score unchanged. |
| AUTO-06 | Decline before opening; separately open another item and abandon. | Decline creates no item exposure or zero; open creates exposure without a scored response. |
| AUTO-07 | Answer the opened-unanswered item in a later presentation or different patient variant. | Repeat exposure; never a fresh first-recorded item. |
| AUTO-08 | Request a delayed check-in and later resume it. | New presentation only for deliberate retest; resumes retain it; lag uses last known item exposure. |
| AUTO-09 | Fail IndexedDB transaction during submit; separately simulate cloud outage after successful local commit. | No false saved indicator or feedback path claiming captured evidence on failure; device-only state on cloud outage; core remains usable. |
| AUTO-10 | Crash after local response commit and before/after feedback event. | Response recovers unchanged; ambiguous feedback availability is labeled conservatively; no duplicate initial response. |
| AUTO-11 | Retry an acknowledged-or-timeout batch using the same IDs and content. | Exactly one logical event/response; canonical acknowledgment returned. |
| AUTO-12 | Two devices submit different initial answers for the same presentation. | First canonical row retained; 409/conflict evidence; disputed strict metrics excluded; neither overwrite nor average. |
| AUTO-13 | Two offline devices open the same previously untracked item with uncertain order. | Both observations retained; neither fabricated as verified first; reason code and pending/ambiguous UI visible. |
| AUTO-14 | Challenge sync arrives before parent core attempt. | Preserve owner-scoped evidence; reconcile parent later; no dependency on core rewrite and no cross-owner attach. |
| AUTO-15 | Switch accounts with a pending outbox or unclaimed guest records. | No view/write leakage, no flush under the new subject, explicit idempotent claiming only. |
| AUTO-16 | A malicious client submits another owner, invalid option, altered item hash, forged correctness, or rating. | Authentication determines owner; invalid content rejected; correctness derived; unauthorized authoritative fields ignored/rejected. |
| AUTO-17 | Attempt cross-owner read/write/export and direct learner score/rating/review inserts or UPDATE/DELETE. | API and database authorization deny every attempt; owners' allowed append/read flows still work. |
| AUTO-18 | Content reviewer without cohort-result permission requests learner rationale. | Denied; content-review privileges alone confer no learner-result access. |
| AUTO-19 | Enable exact benchmark route and resources; call neighboring/inherited blocked endpoints. | New intended route works; unrelated services remain blocked; no broad prefix exception. |
| AUTO-20 | Advance current bank revision or key; reconstruct historical evidence. | Original item/options/key retained; no old checkpoint rejection solely because it is no longer current; no silent regrade. |
| AUTO-21 | Reorder options or change patient variant with the same challenge; make a cosmetic item edit. | Stable option identities score correctly; lineage exposure persists; new content versions do not create false novel-item evidence. |
| AUTO-22 | Score is pending, missing, partial, disputed, or explicit “I do not know.” | Missing/partial/disputed totals remain null; explicit scored observation may be zero; no denominator inflation by dropping dimensions. |
| AUTO-23 | Use five matched fixture rows from section 6. | Accuracy 2/5→4/5; rubric 12/30→23/30; paired mean +2.2/6; median +2; transitions 2/2/0/1; confidence flag 3/5→0/5. |
| AUTO-24 | Add an easier unmatched item, a feedback retry, late best score, or incompatible rubric/key version. | Paired result unchanged; incompatible/missing pairs excluded with reasons; earliest qualifying window observation selected. |
| AUTO-25 | Zero eligible rows, four matched pairs, missing confidence, or unequal weekly denominators. | Null for no data; limited-observation labeling for <5; correct metric-specific denominator; aggregate recomputed from rows. |
| AUTO-26 | Item/context/anchor review is pending, unknown, needs-changes, withdrawn, or approved only for another presentation. | Excluded from approved aggregate; raw evidence/provisional view retained; no inherited sign-off. |
| AUTO-27 | Approve unchanged content after response, correct a key, or adjudicate a new rating. | Historical status and original scores retained; retrospective view explicit; superseding decisions/reports auditable; incompatible series not mixed. |
| AUTO-28 | Import legacy checkpoint twice, including selected-only and missing challenge cases. | One deterministic import of known evidence; timestamps/exposure/rationale remain unknown; selected-only is not first answer; no synthetic skip. |
| AUTO-29 | Export more than one account page and text starting with formula characters. | Every authorized row under watermark exported; JSON lossless; CSV safe; versions, provenance, missingness, exclusions present. |
| AUTO-30 | Keyboard/screen reader and 320px/390px/desktop browser flows, light and dark. | Reachable controls, visible focus, understandable labels/live status, no horizontal page clipping, preserved draft and immutable evidence. |
| AUTO-31 | Change content/feedback history after a report watermark. | Existing report remains reproducible; new report identifies changes and supersedes without silently rewriting evidence. |
| AUTO-32 | Prior feedback day 0, retest prompt day 21; repeat with an external historical answer review on day 20. | Lag is 21 days, then 1 day; current presentation events do not reset their own lag; insufficient/unknown lag does not become delayed follow-up evidence. |
| AUTO-33 | Existing account has no new-ledger history but missing earlier checkpoints. | Prior exposure unknown; no automatic first-recorded baseline; prospective reference series available with limitation. |
| AUTO-34 | Enable/disable the feature and exercise archived rounds, warm-up skips, guided/independent modes, timed core, and recommendations. | Existing core regression suites pass without benchmark-induced behavior changes; disabling feature retains records. |
| AUTO-35 | One batch contains an immutable response conflict plus unrelated valid evidence. | No ordinary partial writes on first request; separate conflict audit persists; client quarantines dependent operations; unrelated evidence later saves exactly once without an endless conflict loop. |
| AUTO-36 | Existing learner starts a reference observation with unknown older exposure and later returns under a known protocol/lag. | Matched reference series is available with `reference_unknown`; it never enters the strict first-recorded panel or an unlabeled pooled series. |
| AUTO-37 | All three reasoning dimensions appear in one submitted field while two fields are blank. | Raw missing capture fields remain missing; faculty can rate all observed dimensions from the full frozen text; writing organization alone does not create missing dimension scores. |

### Manual and human review acceptance

| ID | Owner and task | Evidence required |
|---|---|---|
| MAN-01 | Tester uses a physical iPhone and Android phone, then desktop; background, app switch, force close, reconnect. | Device/OS/browser, saved state before/after, sync labels, recovered item and original answer; hardware lifecycle behavior documented. |
| MAN-02 | Accessibility reviewer checks keyboard, screen reader, text zoom, contrast, focus, onscreen keyboard and safe areas. | Actual assistive-technology observations and any remaining limitations; automated accessibility alone is insufficient. |
| MAN-03 | Faculty/learner usability review of rationale burden and score interpretation. | Participants can distinguish core from challenge, first from repeated responses, pending review, missing evidence, and device versus account saving. |
| CLIN-01 | Named qualified reviewers inspect each exact challenge/context/key version under existing six clinical checks. | Recorded names, credentials, source review, verdict, exact scope; pending/needs-changes preserved until resolved. |
| CLIN-02 | Faculty reviewers approve each item's three-dimension anchors and examples, including disagreement and misconception cases. | Versioned anchor set and explicit limits of what is elicited; no forced score for an inapplicable dimension. |
| MEAS-01 | Faculty calibrate raters on initial samples across the bank, double-rate the planned sample, adjudicate. | Dimension agreement, disagreements, revised anchors/training, final-rating policy; no reliability claim from software tests. |
| MEAS-02 | Assessment lead reviews pilot first-recorded item functioning, optional participation, response processes, language/accessibility and contextual confounding. | Written interpretation of evidence and supported uses; no competence/IRT/cut-score claim without a new validation plan. |
| GOV-01 | Institution/product owner approves result access, learner explanation, retention/deletion and educational use. | Named policy decision and authorized roles; no assumed faculty access to identifiable responses. |

### Commands for a future implementation

At the eventual implementation revision, inspect `package.json` and run the existing required commands documented by the project: `npm test`, `npm run typecheck`, `npm run build`, `npm run test:cjis`, `npm run cjis:check`, and both Playwright configurations, plus new focused benchmark/database tests. Database verification uses an isolated disposable or rolled-back test environment; never apply this design's migration to a live database as part of a documentation task. Report exact commands, commit, environment, counts, failures, and skipped/manual/pending clinical tests. Historical PR counts cannot substitute for new evidence.

## Appendix A. Exact challenge inventory

All IDs below have the prefix `challenge:`. All 20 current items are authored as analyze, choice-format, challenge-demand items. These categories are content descriptors, not calibrated subscales.

| Suffix | Family ID | Category |
|---|---|---|
| breathing-gas-trend | a-change-in-breathing | respiratory |
| breathing-two-problems | a-change-in-breathing | respiratory |
| target-acute-on-chronic | the-target-is-not-the-whole-story | respiratory |
| target-timestamp | the-target-is-not-the-whole-story | medication |
| heart-pressure-versus-lung | two-kinds-of-fluid-concern | perfusion |
| heart-renal-marker | two-kinds-of-fluid-concern | fluids |
| postop-compensation | the-dressing-is-only-one-clue | perfusion |
| postop-output-discriminator | the-dressing-is-only-one-clue | perfusion |
| sepsis-lactate-discordance | infection-and-the-circulation | infection |
| sepsis-more-than-one-cause | infection-and-the-circulation | infection |
| temperature-baseline-quality | the-temperature-can-mislead | infection |
| temperature-partial-correction | the-temperature-can-mislead | infection |
| renal-measurement-versus-function | less-urine-more-context | fluids |
| renal-fluid-tolerance | less-urine-more-context | fluids |
| potassium-calcium-response | potassium-in-context | fluids |
| potassium-treatment-complication | potassium-in-context | medication |
| opioid-normal-rate | comfortable-or-too-sedated | medication |
| opioid-pain-and-recurrence | comfortable-or-too-sedated | medication |
| reaction-no-rash-priority | the-new-clue-changes-the-plan | medication |
| reaction-pressure-not-airway | the-new-clue-changes-the-plan | respiratory |

Category totals: respiratory 4; perfusion 3; infection 4; fluids 4; medication 5; communication 0; reassessment 0. The lack of a reassessment category does not preclude discussing reassessment, but it does preclude claiming existing broad coverage from a category label. Source: [pinned challenge catalog][repo-challenges].

## Appendix B. Source register

Repository inspection is read-only and pinned to the specified commit. Public web retrieval could not open this repository; the connected GitHub reader supplied the source contents. Source links below point to the exact inspected files. No test run or live database result is implied.

- [PR #2][repo-pr]: scope, reported historical verification, draft status, and clinical-review limitations.
- [Implementation documentation][repo-docs]: blueprint, counts, storage limits, isolation, review and release constraints.
- [Session implementation][repo-session]: local challenge fields, completed-attempt omission, restoration and revision validation.
- [Challenge UI][repo-ui]: post-core placement, first-response freezing, feedback and revisit behavior.
- [Challenge catalog][repo-challenges]: exact item IDs, categories, keys, authored content and metadata.
- [Rotation][repo-rotation]: separate challenge bags and open-time consumption.
- [Attempt history][repo-history] and [database migration][repo-db]: capped local cache versus immutable/paginated account records and core count semantics.
- [Clinical review contract][repo-review]: named review checks and exact references; [review UI][repo-review-ui] describes presentation-specific scope.
- [2026 NCLEX-RN Test Plan][ncsbn-plan], clinical judgment section: six cognitive skills; effective April 2026.
- [NCJMM explanation][ncjmm]: original measurement context. Alignment alone does not validate this benchmark.
- [AERA/APA/NCME Testing Standards (2014)][standards], Standards 1.0–1.1, 1.7, 1.14–1.15: intended interpretations, practice effects and small score subsets.
- [Butler (2010), Repeated testing produces superior transfer of learning relative to repeated studying][butler], DOI 10.1037/a0019902: original experiments distinguishing same-question retention and novel inferential transfer; not a clinical validation study.

[repo-pr]: https://github.com/cliffobm/RapidRounds-2.0/pull/2
[repo-docs]: https://github.com/cliffobm/RapidRounds-2.0/blob/8f9e4fb0a8204b76258a183519a6528b60b32925/docs/rapid-rounds-experience.md
[repo-session]: https://github.com/cliffobm/RapidRounds-2.0/blob/8f9e4fb0a8204b76258a183519a6528b60b32925/lib/learning/rapid-round-session.ts
[repo-ui]: https://github.com/cliffobm/RapidRounds-2.0/blob/8f9e4fb0a8204b76258a183519a6528b60b32925/components/learning/BlueprintRapidRounds.tsx
[repo-challenges]: https://github.com/cliffobm/RapidRounds-2.0/blob/8f9e4fb0a8204b76258a183519a6528b60b32925/lib/learning/round-challenges.ts
[repo-rotation]: https://github.com/cliffobm/RapidRounds-2.0/blob/8f9e4fb0a8204b76258a183519a6528b60b32925/lib/learning/round-rotation.ts
[repo-history]: https://github.com/cliffobm/RapidRounds-2.0/blob/8f9e4fb0a8204b76258a183519a6528b60b32925/lib/learning/attempt-history.ts
[repo-db]: https://github.com/cliffobm/RapidRounds-2.0/blob/8f9e4fb0a8204b76258a183519a6528b60b32925/supabase/migrations/20261203162806_learning_history_and_content_review.sql
[repo-review]: https://github.com/cliffobm/RapidRounds-2.0/blob/8f9e4fb0a8204b76258a183519a6528b60b32925/lib/feedback/content-review.ts
[repo-review-ui]: https://github.com/cliffobm/RapidRounds-2.0/blob/8f9e4fb0a8204b76258a183519a6528b60b32925/components/learning/ContentReview.tsx
[ncsbn-plan]: https://www.ncsbn.org/files/2026_rn_test-plan.pdf
[ncjmm]: https://www.nclex.com/clinical-judgment-measurement-model.page
[standards]: https://www.testingstandards.net/uploads/7/6/6/4/76643089/standards_2014edition.pdf
[butler]: https://pubmed.ncbi.nlm.nih.gov/20804289/
