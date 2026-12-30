# Terminology and mobile access review — December 30, 2026

## Scope

The learner screenshots identify obstructed bottom controls, unclear observations
in a postoperative sleep-apnea question, an uninformative ECG rationale and an
unspecified team in a septic-shock handoff. This release addresses those defects
and related wording findings in the existing 475-question Practice/Rapid Rounds
bank. Sixty-one existing items are revised in their questions or teaching notes.
It adds no questions and changes no answer keys, intended difficulty
levels, competency tags or scoring rules.

All 475 active stems, prompts, answer choices and option explanations received
a contextual terminology review in three disjoint batches (159, 158, 158).
A second complete pass covered their cues, reasoning steps, debriefs,
reflections and all present conflict, anticipation and uncertainty notes.
The review includes a whole-bank lexical screen. It does not establish that
every clinical claim, reference or alternate interpretation received full
independent clinical review. Case Room findings are recorded separately;
its definitions are unchanged. Items remain draft and uncalibrated.

## Changes

- Describe oxygen saturation as a pulse-oximeter reading and explain when the
  client is breathing without supplemental oxygen. Describe observable sleep
  apnea rather than relying on “obstructed breaths.” Explain prescribed CPAP.
- Explain that a 12-lead **ECG**, not an echocardiogram, records cardiac
  electrical activity; describe ischemic ST/T changes, prompt assessment and
  why a normal initial tracing does not exclude acute coronary syndrome.
- Name urology and critical care for the infected urinary-obstruction handoff.
  State the norepinephrine dose trend and explain that source control here
  means urgent drainage of infected, obstructed urine.
- Replace ambiguous treatment/team labels, expand selected acronyms and units,
  and fix a sepsis item's inconsistent abdominal-versus-urinary source label.
  Retain accepted clinical terminology when context already supports it.
- Align teaching notes with the actual scenario: unconfirmed infection is not
  confirmed absence of infection; reduced drug clearance can increase exposure;
  cue summaries must not invent mechanisms or treatment-response findings.
- Preserve the December 29 edition (`practice-1:486ed7fc`) using immutable
  prior content plus 125 frozen additions. Historical sessions retain their
  original wording, rationales, keys and grades; new attempts use the new edition.

## Mobile layout

Active-session CSS previously reduced bottom padding to 32px plus the device
safe area when hiding the app navigation. It now retains shared 112px plus
safe-area clearance, with root focus scroll padding, dynamic viewport sizing,
notch-safe spacing and wrapping feedback actions. The document remains the
scroll container. User zoom is not restricted.

The translucent address/back/tab controls in the screenshots belong to Safari.
The app can provide scroll clearance but cannot reposition native browser
controls. Automated tests use an explicitly simulated 88px obstruction at
320×640, 390×844 and 740×360, plus a reduced 390×390 typing viewport. They check
answer/actions, document-end content, feedback controls, a retained draft after
a simulated permission error and horizontal overflow. These checks do not
emulate physical iOS Safari or its keyboard.

The screenshot's “does not have feedback access” message is a separate reviewer
membership restriction. This release does not grant feedback membership or
change hosted enrollment, authentication or feedback access settings.

## Evidence and release boundaries

Compiler/audit checks establish schema consistency and editorial flags, not
clinical approval, psychometric difficulty or educational effectiveness. Public
references are attached to the revised questions, including
[AHA ECG education](https://www.heart.org/en/health-topics/heart-attack/diagnosing-a-heart-attack/electrocardiogram),
[2025 ACS guidance](https://www.heartfoundation.org.au/for-professionals/acs-guideline?tab=2),
[ASA perioperative sleep-apnea guidance](https://www.asahq.org/~/media/sites/asahq/files/public/resources/standards-guidelines/practice-guidelines-for-the-perioperative-management-of-patients-with-obstructive-sleep-apnea.pdf)
and [EAU infected-obstruction guidance](https://uroweb.org/guidelines/urolithiasis/chapter/guidelines).
The ASA document is an older guideline, not a newly published standard.

Executed results, exact source/deployment identifiers, remaining editorial
candidates and batch coverage are recorded separately in the release artifacts
and pull request. Pending checks must not be described as passed.

Publish only the shared review Preview after successful CI. Challenge storage
stays disabled; existing review learning sync remains enabled. No main merge,
production deployment, database migration or hosted data modification is part
of this release. Physical iPhone Safari acceptance remains required.
