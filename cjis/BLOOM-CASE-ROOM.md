# Clinical Case Room: a progressive learning series

The expanded room organizes each patient course into twelve decisions: two at each revised Bloom level, presented as Remember, Understand, Apply, Analyze, Evaluate and Create. Five case families each provide two distinct authored patient courses: neurologic deterioration, sepsis reassessment, lithium accumulation, recurrent hypoglycemia and stroke under uncertainty. This adds 120 linked question presentations, including adapted questions from the existing cases and newly authored tasks. The 340-question Practice library is unchanged.

## Learning design

The series begins with a stable baseline or a prebrief after initial stabilization. Recall and explanation establish relevant knowledge before a new clinical change calls for application and analysis. Learners then judge the response and construct or adapt an ongoing plan. Each stage changes the cognitive task; increased word count is not the definition of a higher level. The sequence is an instructional choice, not a rule that clinical care must wait for lower-level questions or that actual reasoning always follows a fixed order.

Bloom level and NCJMM function remain separate item metadata. Every course covers all six clinical judgment functions, with repeated functions where appropriate. The two frameworks are not mapped one-to-one. Bloom labels do not establish empirical difficulty, clinical competence or learner mastery.

The Remember and Understand checks establish prerequisite knowledge supporting the indicated clinical skill; they do not independently demonstrate performance of that skill in practice. Skill summaries describe this learning activity, not a validated NCJMM ability score.

This is an extended learning format, not an exact NCLEX case replica. The official NCLEX-RN test plan describes six-item case studies. The original six-decision cases remain available under **Focused six-decision cases**, with their original IDs, content, keys, revisions, saved sessions and results preserved. New series use distinct `case-room-*` IDs; an old link is never silently repointed to new question definitions.

## Supported Create tasks

Create uses a structured builder instead of an essay or another single-best-answer question. Learners assemble an action, reassessment and contingency, then adapt the plan to a new clinical or operational constraint. The stroke series also constructs a time-linked transfer handoff, separating verified timing, observations, interpretation and pending decisions. Author-defined criteria score individually appropriate components and their compatibility. Each task permits more than one coherent response. A filled but incompatible response can earn component credit; feedback still prominently says **Plan needs revision** or **Handoff needs revision** and identifies the unmet relationships.

The builder supports constrained plan construction and synthesis. It is not a validated assessment of independent creative reasoning, and its authored rubric does not exhaust every defensible clinical plan. Named clinical review and learner testing are still required. Feedback permits item reports when a valid alternative appears to have been excluded.

The overall debrief prominently flags any constructed response that needs revision, even when useful components produced a high overall percentage. Its link leads to the relevant decision and criterion feedback. Accurate alternative handoff wordings remain acceptable; combination checks identify omitted or conflicting clinical information, not superficial wording differences.

Single responses earn one point, Select-N earns one point per correct selection, matrices score each row, and plans score each component and compatibility criterion. The overall percentage uses earned/available points; stage percentages use each stage's points. Different formats have different point totals. No correctness gate blocks progression. Guided mode explains each confirmed decision; Independent mode holds explanations until the case is complete. Original first responses remain fixed after confirmation.

## Software and release boundaries

The case engine validates lengths and completion against the selected patient course, rather than assuming six items. Partial plan selections and stage boundaries are saved using the existing account-scoped device storage. Progress discovers both the new series and original focused cases. History contains twelve responses for a completed new course and aggregates repeated NCJMM functions into six skill records. The quality inventory explicitly represents plan rubrics and includes their compatibility rules in content fingerprints.

Completed-case Practice and Study remediation use direct page navigation after the session has been saved. This avoids a client transition retaining the old debrief after a successful route response. Their scroll margin keeps focused links clear of fixed navigation. Accessibility scans wait for full page opacity and loaded fonts, so entrance-animation blending is not mistaken for the settled text contrast.

The change introduces no database migration, API write path, new dependency, production deployment, or durable challenge storage feature. Durable challenge capture stays disabled. Work targets the development/review branch; `main`, the production database, and synced source materials stay unchanged. Software verification and clinical approval are separate statuses. Executed checks and publication evidence are recorded with the release.

## Executed local verification

The complete regression suite passed **625/625** tests in 84 files. After compacting the phone navigation, **52/52** affected unit tests passed. The production build and TypeScript validation passed. The browser run passed **24/24** checks covering ten new courses, eight original courses, Guided feedback, discovery, malformed-state recovery and the high-score/revision warning. Tests include 320px light and 390px dark plan interfaces, accessibility scans, all twelve decisions, partial plan reload, stage scores, Study links and twelve-response history.

All eight adapter tests and the generated-bank consistency check passed. The educational inventory contains 1,655 presentations: all 120 additions have zero static wording/alignment flags, and every one of the prior 1,535 content fingerprints is unchanged. The original case hash is `2ec5bc2e`; Practice remains 340 questions. Static checks do not establish clinical accuracy or empirical difficulty. Hosted CI and live publication evidence are recorded separately.

After CI exposed the transition and scan-timing issues, the repaired build passed 52 affected unit tests and 12 targeted browser checks across three consecutive runs. The Study check now explicitly requires a successful document navigation. The full CI suites run again on the repair commit before publication.

## Educational references

- [UC Davis: Bloom's taxonomy of cognitive processes](https://cee.ucdavis.edu/bloom).
- [KU Leuven: formulating learning goals with revised Bloom's taxonomy](https://www.kuleuven.be/english/study/education/leuvenlearninglab/support/course-design-didactics/formulating-learning-objectives-using-the-revised-blooms-taxonomy).
- [NCSBN: Clinical Judgment Measurement Model](https://www.nclex.com/clinical-judgment-measurement-model.page).
- [2026 NCLEX-RN test plan](https://www.nclex.com/files/2026_rn_test-plan.pdf).

Case-specific clinical references are retained in each course. New and adapted content remains an educational draft pending qualified clinical review and empirical calibration.
