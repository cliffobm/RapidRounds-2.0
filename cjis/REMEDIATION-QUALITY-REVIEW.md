# Renal and cardiorespiratory question review

December 11, 2026. Scope: all 18 questions introduced in published review commit
`db1d48fd898d99e8cb253ddda810a89fcae22af8`. This is an editorial and evidence
review of original educational questions. Qualified clinical approval is still
pending. No numerical item-quality score or discrimination statistic is inferred
from this review.

## Review criteria

- Does the clinical trajectory support the keyed response, within bedside nursing
  assessment, communication and local protocol roles?
- Does the prompt ask for the same kind of response as all four options?
- Does each distractor represent a credible reasoning error rather than impossible
  physiology, omitted communication or an obviously unauthorized action?
- Are options comparable in specificity, without making the correct answer the
  only qualified or comprehensive choice?
- Do later tasks require integration, evaluation and transfer rather than repeat
  the foundation question with more observations?
- Does each rationale explain the underlying physiology and the decision error,
  while acknowledging uncertainty and the role of parallel assessment?
- Does a source support the actual teaching claim, without implying that fictional
  observations are a treatment-response prediction?

The starting review found weak alternatives that attributed chronic disease to a
rapid creatinine rise, described carbon dioxide retention as reducing the need to
breathe, or explicitly withheld relevant findings from the clinician. Other choices
used permanent drug discontinuation or certainty from a single observation as easy
elimination clues. Those are targets for revision, not evidence that the existing
keyed actions were generally unsafe.

The revised items use competing clinical explanations and plans. Renal rationales
now explain baseline-relative kidney changes, sampling uncertainty, immediate
cardiac risk versus potassium removal, mixed acid–base deterioration and objective
medication restart criteria. Cardiorespiratory rationales connect pressure with
flow, shallow breathing with carbon dioxide clearance, and fluid responsiveness
with the separate questions of tolerance and need. The later cardiorespiratory
check now presents improving bedside trends with a new kidney abnormality rather
than repeating the earlier direction of deterioration.

The COPD transfer is labeled Challenge because the actual task is selecting a
current ventilation assessment. The advanced fluid items ask distinct questions
about integrating dynamic findings or selecting how to measure the flow response.
Two renal items have their option positions rearranged to break a repeating answer
pattern; their best clinical responses are unchanged. Previous published records
retain their original answer positions.

Item-by-item findings, changes and primary evidence are recorded in:

- [Renal/metabolic source and review record](RENAL-METABOLIC-REMEDIATION-SOURCES.md)
- [Cardiorespiratory source and review record](CARDIORESPIRATORY-REMEDIATION-SOURCES.md)

NCJMM skill tags describe the task actually asked; a task is not retagged merely to
fill a coverage quota. Intended reasoning levels are editorial, not calibrated
difficulty. The [NCSBN model description](https://www.nclex.com/clinical-judgment-measurement-model.page)
places measurement in a psychometrically developed assessment context. Using its
skill names does not provide equivalent validation for this pilot bank.

## Existing learner work

Content-derived revisions change when questions or rationales change. A prior
review must not be silently marked against new content, acquire a new score, or
carry an earlier recheck gate into a new question set. The UI requires the learner
to preserve the earlier browser record before starting the updated review.

Synthetic fixtures are derived from the exact previously published source, not
the current question definitions. Unit and browser regression checks cover explicit
preservation of all eight previous responses and the old due time, a fresh current
session, and export of both the archived original and current responses. These
fixtures contain no real tester data. Cloud exclusions, account isolation and the
original medication pathway remain in force.

## Release gates and boundaries

The release PR records actual test runs, CI results, source commit and hosted
Preview deployment. Content tests check definitions and guardrails; semantic
accuracy and distractor plausibility require editorial and qualified review, not
string-length tests. Engineering passes are not clinical approval or proof of
learning effectiveness.

Only the shared review Preview is published. Durable challenge storage remains
off. There are no database writes/migrations, production promotion, enrollment
activation or changes to `main` in this release.
