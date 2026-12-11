# Renal and cardiorespiratory focused review

December 11, 2026 development review. This extends the flow described in
[PROGRESS-REMEDIATION.md](PROGRESS-REMEDIATION.md); its interpretation limits still
apply. The release PR records the tested source commit and actual verification
results. Passing software tests is not qualified clinical approval.

The subsequent [medication question review](MEDICATION-REMEDIATION-QUALITY-REVIEW.md)
updates the medication content revision through explicit preservation of previous
answers. Its legacy browser keys and public APIs remain intact. Statements below
about retaining the original medication content describe the expansion release.

## What learners see

Progress now offers three focused reviews without adding another navigation mode:

| Review                          | Scope                                                               | Route                                     |
| ------------------------------- | ------------------------------------------------------------------- | ----------------------------------------- |
| Medication safety               | Existing opioids, sedation and breathing pathway                    | `/review/medication-safety`               |
| Renal and metabolic trends      | Changing kidney function, potassium, fluid and acid–base assessment | `/review/renal-metabolic`                 |
| Cardiorespiratory deterioration | Breathing, ventilation, perfusion and treatment-response trends     | `/review/cardiorespiratory-deterioration` |

Each new pack contains nine original questions: two diagnostic, two focused, two
priority, two transfer and one different-patient recheck after 24 hours. The first
eight progress from recognition through integrating trends and evaluating a new
situation. The recheck delay is based on the browser clock, not secure exam timing
or a validated retention threshold. Results show correct/answered counts and the
later response separately; they do not certify mastery.

An active or due review is visible first. Other topics sit in a compact disclosure.
New learners can see all three choices. A finished review identifies one missed
NCJMM skill to revisit, then links to a relevant Study skill, independent Practice
check and unfolding Case Room scenario. Inline reference cards support unfamiliar
terms without deducting points. Detailed option-by-option explanations are available
on demand and remain accessible after completing the pathway.

Recommendations require distinct relevant independent misses in at least two
sessions during the last 30 days. Guided work, familiar questions, contradictory
duplicate records and unrelated errors do not establish this trigger. The item
map is deliberately narrower than the collection: for example, DKA errors do not
automatically recommend this renal pathway, and lithium errors do not recommend
the opioid pathway. Practice and Case Room debriefs offer optional review only
when the completed content matches the material actually taught.

## Persistence and release boundaries

Each account and pack has independent browser records and a recovery archive.
The original medication content, revision, keys and public APIs are preserved.
Incompatible records must be archived successfully before replacement; no silent
reset is introduced. Explicit export includes all three active records and archives,
including unreadable raw data. Account changes cancel an in-flight export.

All review records remain excluded from cloud schemas, upload listing/events,
remote hydration and unassigned-device import. Durable challenge storage stays
disabled. Existing separately provisioned activity-history synchronization is a
different feature. This release adds no database migration, enrollment activation,
feedback membership, production promotion or change to `main`.

Source mappings and clinical boundaries:

- [Renal/metabolic review](RENAL-METABOLIC-REMEDIATION-SOURCES.md)
- [Cardiorespiratory review](CARDIORESPIRATORY-REMEDIATION-SOURCES.md)

Both remain educational drafts pending qualified nurse-educator and relevant
clinical-specialist approval. Bloom/NCJMM tags describe intended reasoning tasks;
they are not psychometrically calibrated difficulty or measured discrimination.

## Verification and next phase

The automated checks cover per-pack state and revision recovery, stale writes,
account isolation, browser-only exclusions and exports, recommendation specificity,
legacy medication continuity, full phone navigation/resume and the delayed recheck.
The release PR supplies executed commands and counts rather than inferring a pass
from the presence of tests.

The next content gate is qualified clinical review of the two source maps and
distractor reasoning. The next learning-design gate is a small tester pilot of
review completion, the later recheck and use of the linked independent check.
Broader topic trends need additional distinct assessment items; repeating these
nine questions must not be presented as growing independent competency evidence.
