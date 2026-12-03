import {
  presentation as p,
  change as c,
  stable as s,
  type ClinicalVariation,
} from './round-variation-types'
export const medicationRenalPresentations: Record<string, ClinicalVariation[]> =
  {
    'less-urine-more-context': [
      p(
        'Nico · 57',
        'Ongoing gastrointestinal losses accompany a new renal-function trend.',
        [
          c(
            'Vomiting continues with low intake.',
            'Ongoing losses are a relevant possible contributor to reduced circulating volume.'
          ),
          c(
            'Pressure is lower with new dizziness.',
            'The clinical circulation change needs assessment.'
          ),
          c(
            'Measured output falls as creatinine rises from baseline.',
            'The linked renal and output trend raises concern about acute impairment.'
          ),
          s(
            'The output collection record has been checked.',
            'The measurement has been verified rather than assumed.'
          ),
        ],
        'The treating team is assessing possible acute kidney injury and reviewing exposures and fluid balance.',
        [
          'Reduced effective perfusion is a possible contributor within a broader acute renal assessment.',
          'The losses and circulation trend fit a possible contribution, but they do not exclude obstruction, medicines or another cause.',
        ],
        [
          'Bring the verified output, creatinine, losses and medicine history to the individualized review.',
          'The next plan should use the combined data rather than assume that low output alone selects a fluid intervention.',
        ],
        'After prescribed care pressure improves, but the measured output remains low.',
        [
          'The circulation measure has improved without establishing renal recovery.',
          'Continue verifying output and reviewing renal, fluid and exposure trends with the team.',
        ],
        [
          c(
            'A medicine requiring renal-dose review has not been reassessed after the function change.',
            'The current renal function may alter safe dosing.'
          ),
          c(
            'Repeated NSAID exposure during the losses has not been communicated.',
            'That unreviewed exposure is relevant to the renal assessment.'
          ),
          s(
            'The pharmacist has acknowledged the complete prescription list.',
            'This communication step is complete.'
          ),
          s(
            'The next renal-function check is documented.',
            'A repeat investigation plan is already in place.'
          ),
        ]
      ),
      p(
        'Milan · 63',
        'A new renal trend develops while the medicine schedule is unchanged.',
        [
          c(
            'Creatinine rises compared with the earlier baseline.',
            'A new trend requires interpretation in clinical context.'
          ),
          c(
            'Measured output declines.',
            'The output change adds renal and fluid information.'
          ),
          c(
            'A renally cleared medicine remains on its previous schedule without a new review.',
            'The changed patient may require reassessment of safe use.'
          ),
          s(
            'Current pressure is maintained.',
            'Maintained pressure does not independently establish unchanged filtration or clearance.'
          ),
        ],
        'The medicine record and renal results are available; a pharmacist and prescriber can review the plan.',
        [
          'Medicine clearance may have changed despite an unchanged prescription.',
          'The earlier safe schedule does not establish that exposure will remain appropriate after a renal-function change.',
        ],
        [
          'Request the specified medicine and renal-function review while continuing the prescribed observation plan.',
          'The nursing task is to identify the changed context and obtain an individualized review, not independently select a new dose.',
        ],
        'The reviewed prescription is adjusted and documented; measured output remains below baseline.',
        [
          'A medicine safety review has been completed while the renal response still needs follow-up.',
          'Correcting a prescription does not by itself demonstrate recovery of renal function.',
        ],
        [
          c(
            'The renally cleared medicine’s current schedule has not yet been reconciled with the new review.',
            'This is an unresolved dosing-plan gap.'
          ),
          s(
            'The team has the medicine administration times.',
            'The timeline has been communicated.'
          ),
          s(
            'All reported nonprescription products are included in the review.',
            'No unrecorded exposure is described in this row.'
          ),
          s(
            'The current renal trend has been acknowledged by the pharmacist.',
            'The relevant information has reached the reviewer.'
          ),
        ]
      ),
      p(
        'Jesse · 54',
        'The patient reports taking a nonprescription pain medicine during vomiting.',
        [
          c(
            'Repeated NSAID use occurred during low intake and ongoing losses.',
            'The exposure may affect renal perfusion in a susceptible fluid context.'
          ),
          c(
            'Creatinine is rising with lower measured output.',
            'The renal trend needs assessment alongside the exposure.'
          ),
          s(
            'The current medication chart does not yet include the nonprescription product.',
            'The discrepancy is relevant background to the incomplete exposure history.'
          ),
          s(
            'There is no new respiratory complaint reported.',
            'This row does not describe a new breathing change.'
          ),
        ],
        'The medicine name and timing are confirmed from the product and patient history.',
        [
          'The unrecorded exposure is a possible contributor that needs review, not a confirmed sole cause.',
          'NSAID exposure during volume depletion can be relevant to renal perfusion, but the renal assessment must remain broader than one explanation.',
        ],
        [
          'Share the exact product and timing with the renal and medication review.',
          'A nonprescription medicine belongs in the same exposure timeline as prescribed treatment.',
        ],
        'After the reviewed plan begins, pressure improves while creatinine has not returned to baseline.',
        [
          'An initial clinical benefit does not establish complete renal recovery.',
          'The renal trend and actual output response still need the agreed follow-up.',
        ],
        [
          c(
            'The confirmed NSAID exposure has not reached the prescriber or pharmacist.',
            'A potentially relevant unreviewed contributor needs communication.'
          ),
          s(
            'The remaining prescribed medicines have been reconciled against current renal function.',
            'This dosing review is complete.'
          ),
          s(
            'The next creatinine assessment is scheduled.',
            'A repeat investigation plan is defined.'
          ),
          s(
            'The patient’s reported doses and times are recorded accurately.',
            'The history recording step is complete.'
          ),
        ]
      ),
      p(
        'Dakota · 68',
        'Low recorded output is accompanied by a different symptom pattern.',
        [
          c(
            'The patient reports lower abdominal fullness and inability to void.',
            'Possible retention needs assessment rather than an automatic perfusion explanation.'
          ),
          c(
            'The output record is lower than the previous trend.',
            'The observation needs verification and contextual interpretation.'
          ),
          s(
            'Pressure and peripheral warmth remain maintained.',
            'No new circulation decline is described here.'
          ),
          s(
            'Recent losses have stopped and intake is being recorded.',
            'There is no described ongoing loss in this row.'
          ),
        ],
        'The team’s assessment supports bladder retention and sets a prescribed urinary management plan.',
        [
          'A postrenal or emptying problem is supported as a contributor to the recorded low output.',
          'The verified retention assessment changes the working explanation; the low number alone did not prove volume depletion.',
        ],
        [
          'Communicate the verified findings and follow the prescribed urinary and renal review plan.',
          'The next step should address the assessed contributor while maintaining the broader renal and medication review.',
        ],
        'After prescribed care the patient voids and the record is reconciled; renal follow-up remains ordered.',
        [
          'The emptying problem has an observed response, while renal recovery still requires assessment.',
          'A return of recorded urine does not independently establish that every renal-function concern has resolved.',
        ],
        [
          c(
            'A recently added medicine has not yet been included in the retention and renal review.',
            'The exposure history remains incomplete for the assessed problem.'
          ),
          s(
            'The current prescriptions have been shared with the pharmacist.',
            'The prescription communication is complete.'
          ),
          s(
            'The prescribed urinary plan has been documented and acknowledged.',
            'The stated management plan is already in place.'
          ),
          c(
            'A new nonprescription product is disclosed after the earlier review.',
            'The new exposure requires inclusion in the updated assessment.'
          ),
        ]
      ),
      p(
        'Phoenix · 60',
        'The patient is being reassessed after prescribed fluid treatment for losses.',
        [
          s(
            'Pressure is better than during the earlier low-volume assessment.',
            'This is an observed benefit in one domain.'
          ),
          c(
            'New crackles and breathlessness develop.',
            'The new respiratory findings change the current fluid assessment.'
          ),
          c(
            'The recorded balance is now substantially positive.',
            'The balance must be interpreted alongside the clinical response.'
          ),
          c(
            'Output remains low despite the pressure improvement.',
            'The unresolved output trend does not independently justify more fluid.'
          ),
        ],
        'The findings are confirmed and the treating clinician can reassess the current prescription.',
        [
          'The present fluid picture has changed and requires individualized reassessment.',
          'An earlier loss-related concern does not establish that repeating the same fluid intervention remains appropriate when congestion signs appear.',
        ],
        [
          'Report the mixed pressure, breathing, balance and output response before independently altering fluid care.',
          'The full reassessment should guide the next prescribed plan rather than an isolated output target.',
        ],
        'Following review, breathing improves, but renal function has not returned to the original baseline.',
        [
          'There is a respiratory response with a persisting renal concern.',
          'Continue the individualized renal, fluid and medication follow-up rather than equating easier breathing with complete recovery.',
        ],
        [
          c(
            'The new renal trend has not yet been considered for a renally cleared medicine.',
            'The changed function may affect safe medication exposure.'
          ),
          c(
            'The new breathing and balance findings have not been shared in the prescription review.',
            'The current physiological context is missing from the treatment assessment.'
          ),
          s(
            'The complete nonprescription history is recorded.',
            'The exposure-history task is complete.'
          ),
          s(
            'The team has documented the next review time.',
            'A defined reassessment point is already in place.'
          ),
        ]
      ),
      p(
        'Kieran · 52',
        'A low output total appears without a corresponding new circulation change.',
        [
          c(
            'The recorded collection total is unexpectedly low.',
            'The measurement should be verified before assigning a cause.'
          ),
          c(
            'The collection system is not draining as expected.',
            'A drainage problem may change the interpretation of the recorded number.'
          ),
          s(
            'Pressure and peripheral warmth are maintained.',
            'No new perfusion decline is described.'
          ),
          s(
            'The current renal result has no new rise compared with the last reviewed value.',
            'The investigation has no further adverse change described in this row.'
          ),
        ],
        'The collection problem is corrected under protocol and the recording-period total is reconciled with the actual urine collected.',
        [
          'The low record was affected by the collection problem.',
          'Reliable output collection is necessary before concluding that filtration has newly declined from the charted number alone.',
        ],
        [
          'Document the correction and continue the reviewed clinical, renal and fluid assessment.',
          'Preserve the actual measurement and context rather than replacing it with a guessed response.',
        ],
        'Subsequent collection is reliable and the current assessment remains at the reviewed trend.',
        [
          'The measurement issue has a documented correction without a new adverse renal trend described.',
          'Continue the existing monitoring plan and report a genuinely new clinical or investigation change.',
        ],
        [
          s(
            'Current prescriptions match the completed renal-dose review.',
            'No new dosing discrepancy is described.'
          ),
          s(
            'The pharmacist has the current renal result.',
            'The relevant investigation has been communicated.'
          ),
          s(
            'The complete recent exposure history has been reviewed.',
            'No unaddressed medicine-history gap is described.'
          ),
          s(
            'The next renal and medicine-review triggers are documented.',
            'Follow-up responsibilities are already specified.'
          ),
        ]
      ),
      p(
        'Blake · 65',
        'The renal-function change has already prompted a documented medicine review.',
        [
          s(
            'The latest creatinine has no further rise from the reviewed value.',
            'No additional adverse investigation trend is described.'
          ),
          s(
            'Measured output is maintained at the reviewed trend.',
            'The current output has no further decline in this row.'
          ),
          s(
            'Current medicine schedules match the pharmacist and prescriber plan.',
            'The prescription is reconciled with the current assessment.'
          ),
          s(
            'There are no newly disclosed exposures.',
            'No new history gap is described.'
          ),
        ],
        'The team confirms the completed review and the next monitoring interval.',
        [
          'The medication-review task is currently complete, while the renal condition remains under observation.',
          'An existing renal concern does not mean that a completed and unchanged prescription review must be treated as a new unaddressed error.',
        ],
        [
          'Continue the reviewed plan and reopen the assessment if renal function or exposures change.',
          'The current information supports planned follow-up rather than an independently chosen dose change.',
        ],
        'At the next check the reviewed clinical and investigation pattern is unchanged.',
        [
          'The plan remains supported by the current reassessment.',
          'Stay alert for a new change without inventing a discrepancy in a prescription that matches the documented review.',
        ],
        [
          s(
            'The renal-dose review and current prescription remain reconciled.',
            'No new dosing gap is described.'
          ),
          s(
            'Administration times are available to the treating team.',
            'The exposure timeline has been communicated.'
          ),
          s(
            'The next test and medicine-review triggers are specified.',
            'Follow-up is defined.'
          ),
          s(
            'No new nonprescription product has been reported.',
            'No new exposure discrepancy is described in this row.'
          ),
        ]
      ),
      p(
        'Winter · 71',
        'There is now almost no measured urine in the recording period.',
        [
          c(
            'Output is absent or extremely low on a verified record.',
            'This is a significant change requiring assessment in context.'
          ),
          c(
            'Creatinine continues to rise.',
            'The renal investigation trend adds concern.'
          ),
          c(
            'The patient reports new nausea and reduced intake.',
            'The clinical change needs integration with renal and fluid status.'
          ),
          s(
            'The cause has not been confirmed.',
            'Uncertainty does not make the observed acute trend safe to defer.'
          ),
        ],
        'The collection system and recording interval are checked; the team is urgently assessing perfusion, obstruction and other contributors.',
        [
          'The verified severe output and renal change need urgent assessment without assuming a single cause.',
          'Anuria or near-anuria is a finding, not an automatic proof of either obstruction or volume depletion.',
        ],
        [
          'Communicate the reliable trend and support the urgent prescribed renal and exposure assessment.',
          'The next plan requires the whole patient, measurement reliability and relevant contributors.',
        ],
        'The team begins prescribed care, but the output has not yet recovered.',
        [
          'Treatment has begun without an observed recovery of the output concern.',
          'Continue the agreed urgent reassessment and communicate new changes rather than inferring response from treatment administration.',
        ],
        [
          c(
            'A renally cleared medicine remains unreviewed after the further decline.',
            'Safe exposure may have changed with the new renal function.'
          ),
          c(
            'A recently added nonprescription medicine has not been communicated.',
            'The review is missing a current exposure.'
          ),
          s(
            'The full measured output trend has reached the team.',
            'The clinical record has been communicated.'
          ),
          s(
            'A repeat investigation and bedside review time are specified.',
            'The follow-up plan is already in place.'
          ),
        ]
      ),
      p(
        'Morgan · 56',
        'Several observations improve after the individualized loss-related treatment plan.',
        [
          s(
            'Dizziness settles and pressure returns toward the earlier range.',
            'The observed circulation and symptom response is favorable.'
          ),
          s(
            'Measured output increases toward the prior trend.',
            'The output response supports improvement in that domain.'
          ),
          s(
            'The patient is breathing comfortably without new crackles.',
            'No new congestion finding is described.'
          ),
          c(
            'Creatinine has not yet returned to the earlier baseline.',
            'The persisting renal trend still needs follow-up rather than a declaration of complete recovery.'
          ),
        ],
        'The team confirms the observed response and continues a renal and medicine monitoring plan.',
        [
          'The fluid-related response is encouraging while renal recovery remains under assessment.',
          'A coordinated clinical benefit can coexist with a persisting investigation abnormality.',
        ],
        [
          'Continue the reviewed plan and share the improving output alongside the unresolved renal result.',
          'The handoff should describe the response accurately rather than either declaring cure or ignoring genuine improvement.',
        ],
        'The next check sustains the favorable clinical trend; renal follow-up is still due.',
        [
          'Current improvement is supported without proving complete renal recovery.',
          'Continue actual measurement, investigation review and the individualized medicine plan.',
        ],
        [
          s(
            'The current prescriptions match the completed renal review.',
            'No new dosing discrepancy is shown.'
          ),
          s(
            'The pharmacist has the latest result and response.',
            'The relevant information has been shared.'
          ),
          s(
            'The next renal check and dose-review trigger are documented.',
            'Follow-up is defined.'
          ),
          c(
            'The patient now discloses a new nonprescription product not covered by the review.',
            'A genuinely new exposure needs inclusion despite the earlier completed task.'
          ),
        ]
      ),
    ],
    'potassium-in-context': [
      p(
        'Remi · 61',
        'An unexpected high potassium result carries a sample-quality flag.',
        [
          c(
            'The initial potassium is 6.8 mmol/L with a hemolysis flag.',
            'A potentially serious result needs prompt assessment and verification.'
          ),
          s(
            'The patient reports no new weakness or symptoms.',
            'Absence of symptoms does not by itself exclude true hyperkalemia.'
          ),
          s(
            'The current ECG has no new change.',
            'A normal ECG alone cannot exclude a severe potassium problem.'
          ),
          s(
            'The patient is alert with maintained pressure.',
            'No new instability is described in this row.'
          ),
        ],
        'The team urgently obtains a reliable repeat: potassium is 4.4 mmol/L, and the laboratory confirms the first sample was hemolyzed.',
        [
          'The confirmed sample problem and reliable repeat support pseudohyperkalemia in this assessment.',
          'The interpretation requires the verified discrepancy and clinical review; normal symptoms or ECG alone would not have justified dismissing the initial result.',
        ],
        [
          'Ensure the team reconciles the initial alert, repeat value and sample quality with the current clinical assessment.',
          'A critical result should be closed through a documented review rather than silently discarded.',
        ],
        'The responding team is completing the handoff after reviewing the discrepancy.',
        [
          'The corrected result needs an acknowledged clinical and documentation loop.',
          'Continue the reviewed monitoring plan and communicate any later genuine clinical or potassium change.',
        ],
        [
          c(
            'The reliable repeat and confirmed sample issue have not reached the treating clinician.',
            'The clinically important discrepancy still needs direct communication.'
          ),
          s(
            'The current ECG and stable bedside assessment have been acknowledged.',
            'Those assessment details have already been shared.'
          ),
          s(
            'The specimen collection times are documented.',
            'The timeline recording is complete.'
          ),
          s(
            'The next monitoring plan is agreed.',
            'Follow-up responsibility is specified.'
          ),
        ]
      ),
      p(
        'Rene · 72',
        'A high potassium result is accompanied by a new slow rhythm and perfusion change.',
        [
          c(
            'Potassium is 6.9 mmol/L on an unflagged sample.',
            'The severe result needs urgent assessment in the patient’s context.'
          ),
          c(
            'A new slow pulse accompanies a widened conduction pattern on ECG.',
            'The electrical change may be clinically important.'
          ),
          c(
            'Pressure falls and the patient becomes lightheaded.',
            'The current instability adds urgency independently of another pending test.'
          ),
          s(
            'A repeat sample has been requested.',
            'Verification is underway but does not cancel the immediate clinical concern.'
          ),
        ],
        'The reliable repeat is pending while the new instability persists.',
        [
          'The current electrical and perfusion changes make this an immediate deterioration concern.',
          'The team should respond to the patient’s instability while potassium verification and treatment proceed.',
        ],
        [
          'Activate immediate help and communicate the potassium, new rhythm and perfusion changes while supporting ABC under protocol.',
          'Waiting for every investigation would underweight the current physiological threat.',
        ],
        'During the immediate response, assess each handoff update.',
        [
          'The response requires complete, current and acknowledged critical information.',
          'Improvement in one measure cannot replace communication of the original and continuing concerns.',
        ],
        [
          c(
            'The new ECG and pressure decline are missing from the urgent handoff.',
            'Current instability needs direct communication.'
          ),
          c(
            'The potassium value and sample time have not been reported.',
            'The result and timing inform the immediate review.'
          ),
          s(
            'The responder has acknowledged the relevant medicine and renal trends.',
            'Those contextual details are already in the review.'
          ),
          s(
            'The treatment and repeat-testing plan has been documented.',
            'A plan is specified; communicate new changes promptly.'
          ),
        ]
      ),
      p(
        'Sidney · 58',
        'The ECG looks unchanged despite a severe laboratory result.',
        [
          c(
            'Potassium is 6.7 mmol/L on a reliable unflagged sample.',
            'A severe result needs urgent assessment even without characteristic ECG changes.'
          ),
          c(
            'The patient reports new generalized weakness.',
            'The clinical symptom is relevant to the electrolyte concern.'
          ),
          s(
            'The ECG has no new change compared with baseline.',
            'This finding does not rule out severe hyperkalemia.'
          ),
          s(
            'Pressure is currently maintained.',
            'Maintained pressure does not establish that the potassium result is harmless.'
          ),
        ],
        'The laboratory confirms sample identity and collection quality; the team is available for review.',
        [
          'A normal-looking ECG does not exclude an important hyperkalemia risk.',
          'The reliable severe value and symptom require interpretation together; absence of one expected sign is not an exclusion test.',
        ],
        [
          'Obtain urgent review under the local hyperkalemia pathway and report the reliable result and clinical findings.',
          'Do not wait for ECG changes to appear before communicating a severe confirmed result.',
        ],
        'After prescribed treatment starts, the team reviews the next handoff.',
        [
          'The result, response and follow-up plan all remain relevant.',
          'Treatment administration or a normal-looking tracing alone cannot establish sustained correction.',
        ],
        [
          c(
            'The severe value has not yet been acknowledged by the responsible clinician.',
            'The result still needs a closed communication loop.'
          ),
          c(
            'New weakness is omitted from the assessment handoff.',
            'The clinical symptom is relevant to the review.'
          ),
          s(
            'The unchanged ECG has been documented and directly discussed.',
            'This domain has already been communicated.'
          ),
          s(
            'Repeat potassium and observation times are specified.',
            'Follow-up is defined under the plan.'
          ),
        ]
      ),
      p(
        'Terry · 65',
        'A moderately elevated result accompanies a new clinical and electrical change.',
        [
          c(
            'Potassium is 6.1 mmol/L and rising from the previous result.',
            'The level and rate of change need clinical interpretation.'
          ),
          c(
            'A new ECG conduction change is documented.',
            'An electrical change is relevant even below the severe numerical category.'
          ),
          c(
            'The patient feels newly lightheaded.',
            'The symptom adds to the current assessment concern.'
          ),
          s(
            'The first value is below 6.5 mmol/L.',
            'A numerical category alone does not cancel clinically important changes.'
          ),
        ],
        'The sample is reliable, and the new ECG differs from the earlier tracing.',
        [
          'The result’s clinical significance depends on the trend and patient, not only whether it crosses 6.5.',
          'A new electrical or stability change can alter urgency at a lower numerical concentration.',
        ],
        [
          'Escalate the linked potassium trend, new conduction finding and symptoms for urgent assessment.',
          'The handoff should not describe the result only as below a severe threshold while omitting the new changes.',
        ],
        'The response team reviews each handoff component.',
        [
          'Communicate the meaningful combination and subsequent response.',
          'The trend and physiological context can change the interpretation of a result that appears less extreme in isolation.',
        ],
        [
          c(
            'The new conduction finding is missing from the review request.',
            'That omission changes the risk picture.'
          ),
          c(
            'The rising trend has not been compared with the current value.',
            'Timing and change are relevant to interpretation.'
          ),
          s(
            'The current sample quality has been confirmed.',
            'The verification step is complete.'
          ),
          s(
            'The team has acknowledged the current symptoms and pressure.',
            'The clinical state has already been communicated.'
          ),
        ]
      ),
      p(
        'Peyton · 69',
        'This is the reassessment after prescribed potassium-lowering care.',
        [
          s(
            'Potassium is lower on the reviewed repeat result.',
            'The investigation shows an initial biochemical response.'
          ),
          s(
            'The ECG and symptoms have improved.',
            'The clinical and electrical response is favorable.'
          ),
          c(
            'The team has ordered continued potassium and glucose checks.',
            'The follow-up plan remains important after the initial intervention.'
          ),
          s(
            'The patient is currently alert with maintained pressure.',
            'No new instability is described in this row.'
          ),
        ],
        'The prescription includes ongoing monitoring because the treatment response and elimination of potassium are different processes.',
        [
          'The response is encouraging but needs the specified follow-up for recurrence and treatment effects.',
          'An initial reduction does not establish sustained potassium control or remove the need for prescribed glucose monitoring.',
        ],
        [
          'Continue the ordered potassium, glucose and clinical monitoring and communicate new symptoms promptly.',
          'The nursing task is to follow the response and potential treatment effects rather than assume that an improved ECG means follow-up can stop.',
        ],
        'At the next handoff, review whether the follow-up tasks are addressed.',
        [
          'A treatment benefit should be accompanied by a complete monitoring handoff.',
          'The current improvement does not replace the agreed surveillance of biochemical and clinical response.',
        ],
        [
          c(
            'The next prescribed glucose check is missing from the handoff.',
            'This is an unresolved treatment-monitoring task.'
          ),
          s(
            'The potassium response and repeat time have been directly acknowledged.',
            'The electrolyte follow-up is communicated.'
          ),
          s(
            'The ECG response and current symptoms are documented.',
            'These clinical response details are available.'
          ),
          s(
            'The responsible clinician has agreed the next review.',
            'Responsibility is specified.'
          ),
        ]
      ),
      p(
        'Sasha · 74',
        'An elevated potassium occurs with a declining renal and output trend.',
        [
          c(
            'Potassium is 6.6 mmol/L on an unflagged sample.',
            'The severe value needs urgent interpretation.'
          ),
          c(
            'Measured urine output and renal function have worsened.',
            'Reduced renal excretion may contribute to the electrolyte concern.'
          ),
          c(
            'A relevant medicine exposure has not yet been reviewed.',
            'The exposure can affect interpretation and the prescribed plan.'
          ),
          s(
            'The patient has known chronic renal disease.',
            'A known risk factor is not proof that a new severe result is a safe baseline.'
          ),
        ],
        'The treating team has the reliable current result but needs the recent renal and medicine timeline.',
        [
          'A known renal risk does not make the current severe potassium result automatically acceptable.',
          'The new value, renal trajectory and exposures need an individualized urgent assessment.',
        ],
        [
          'Provide the current result, output and renal trend plus the actual exposure history to urgent review.',
          'A laboratory number becomes more actionable when the patient’s current contributors are included.',
        ],
        'The team begins prescribed care and assembles the continuing handoff.',
        [
          'The plan should preserve the cause assessment and actual response information.',
          'An expected risk factor does not justify omitting current symptoms or biochemical follow-up.',
        ],
        [
          c(
            'The recent medicine name and timing have not reached the responder.',
            'The relevant exposure history remains incomplete.'
          ),
          c(
            'The worsening renal and output trend is absent from the handoff.',
            'The potential contributor and organ trajectory need communication.'
          ),
          s(
            'The severe value and collection time have been acknowledged.',
            'The result communication loop is closed.'
          ),
          s(
            'A repeat potassium and clinical reassessment plan is documented.',
            'Follow-up is defined.'
          ),
        ]
      ),
      p(
        'Austen · 62',
        'The laboratory raises a specimen-identification concern about an unexpected result.',
        [
          c(
            'The reported potassium is high but specimen identity is uncertain.',
            'A potentially serious result and identity discrepancy need urgent reconciliation.'
          ),
          s(
            'The patient has no new clinical symptom.',
            'Absence of symptoms cannot independently exclude an electrolyte problem.'
          ),
          s(
            'The current ECG and pressure have no new change.',
            'These observations help assess the patient but do not resolve specimen identity.'
          ),
          s(
            'A correctly identified repeat specimen is being obtained.',
            'Verification is underway rather than already assumed.'
          ),
        ],
        'The laboratory confirms an identity error for the first specimen; the properly identified urgent repeat is in range and the bedside assessment remains unchanged.',
        [
          'The verified specimen discrepancy changes which result belongs to this patient.',
          'The conclusion depends on the confirmed identity correction and reliable repeat, not reassurance from a normal ECG alone.',
        ],
        [
          'Ensure the result correction and current assessment are directly reconciled with the responsible team.',
          'The critical alert needs a documented clinical and laboratory closure rather than silent dismissal.',
        ],
        'The final handoff is checked after the team reviews the corrected result.',
        [
          'Reliable identity, result and clinical information should form the ongoing plan.',
          'A corrected specimen problem does not justify ignoring any later genuine deterioration or new abnormal result.',
        ],
        [
          c(
            'The responsible clinician has not received the confirmed specimen correction.',
            'The clinical record still contains an unresolved result discrepancy.'
          ),
          s(
            'The reliable repeat result has been acknowledged.',
            'That result has reached the treating team.'
          ),
          s(
            'The present clinical assessment has been documented.',
            'The bedside information is available.'
          ),
          s(
            'The revised monitoring plan is specified.',
            'Follow-up responsibilities are defined.'
          ),
        ]
      ),
      p(
        'Emerson · 70',
        'The potassium rises again after an initial treatment response.',
        [
          c(
            'The repeat potassium is again 6.8 mmol/L after an earlier fall.',
            'The biochemical benefit has not been sustained.'
          ),
          c(
            'New weakness recurs.',
            'The symptom adds to the renewed clinical concern.'
          ),
          s(
            'The ECG has not yet developed a new change.',
            'The absence of a new electrical sign does not exclude a renewed severe electrolyte concern.'
          ),
          s(
            'The earlier treatment was administered as prescribed.',
            'Treatment having been given does not establish continued correction.'
          ),
        ],
        'The recurrent value is confirmed on a reliable sample and the treating team is available.',
        [
          'The recurrent severe result needs renewed assessment despite the earlier benefit.',
          'A temporary response does not guarantee sustained control or eliminate the need to assess ongoing contributors.',
        ],
        [
          'Re-escalate the reliable rebound, symptoms and treatment timeline under the current pathway.',
          'The responder needs the trajectory and recurrence time rather than only the first successful response.',
        ],
        'During the renewed review, assess each handoff item.',
        [
          'The updated trajectory and follow-up must be communicated explicitly.',
          'An earlier completed handoff is not sufficient for a later recurrence.',
        ],
        [
          c(
            'The rebound value and collection time have not been directly shared.',
            'The renewed biochemical concern needs communication.'
          ),
          c(
            'The recurrent weakness is omitted from the updated review.',
            'The new symptom belongs in the current assessment.'
          ),
          s(
            'The earlier treatment timing is documented and available.',
            'The prior exposure timeline is accessible.'
          ),
          s(
            'The team has specified the next potassium and monitoring checks.',
            'A further reassessment plan is defined.'
          ),
        ]
      ),
      p(
        'Camden · 66',
        'A sample-quality flag initially suggests a possible artifact.',
        [
          c(
            'The first potassium is 6.6 mmol/L with possible hemolysis.',
            'The value still requires prompt patient assessment and verification.'
          ),
          s(
            'The patient initially reports no new symptom.',
            'Absence of symptoms is not a reliable exclusion test.'
          ),
          s(
            'The first ECG has no characteristic new change.',
            'The tracing does not independently rule out severe hyperkalemia.'
          ),
          c(
            'The repeat result has not yet been reviewed.',
            'The potentially important discrepancy is not yet resolved.'
          ),
        ],
        'A correctly collected urgent repeat without a hemolysis flag is also 6.6 mmol/L.',
        [
          'The reliable repeat challenges an artifact-only explanation.',
          'The initial sample flag cannot dismiss a concordant severe result on a reliable repeat, even with a normal-looking ECG.',
        ],
        [
          'Communicate the confirmed repeat and continue urgent pathway assessment and prescribed care.',
          'Verification should update the working explanation rather than become a reason to keep postponing the response.',
        ],
        'The team prepares the current handoff after reviewing the repeat.',
        [
          'The reliable confirmed result and current clinical state determine the ongoing concern.',
          'The response should incorporate the new evidence rather than preserve the earlier assumption of artifact.',
        ],
        [
          c(
            'The reliable repeat has not been acknowledged by the responsible clinician.',
            'The confirmed severe value still needs a closed loop.'
          ),
          s(
            'The first sample-quality flag is documented accurately.',
            'The original discrepancy remains in the record.'
          ),
          s(
            'The current ECG and symptoms have been assessed and shared.',
            'The bedside information is already communicated.'
          ),
          c(
            'The planned repeat monitoring is missing from the continuing handoff.',
            'Follow-up remains an unresolved care-planning gap.'
          ),
        ]
      ),
    ],
    'comfortable-or-too-sedated': [
      p(
        'Lennox · 50',
        'A new response appears after prescribed opioid analgesia.',
        [
          c(
            'The patient is now difficult to wake.',
            'The new responsiveness change needs assessment with breathing.'
          ),
          c(
            'RR falls to 8/min.',
            'Slow breathing with marked sedation raises a ventilation concern.'
          ),
          s(
            'SpO₂ remains 97% on supplemental oxygen.',
            'The maintained saturation does not directly measure ventilation.'
          ),
          s(
            'Pain appears less intense.',
            'A treatment benefit can coexist with an adverse physiological effect.'
          ),
        ],
        'The medicine administration record confirms that the opioid preceded the change.',
        [
          'Possible opioid-associated ventilatory impairment is a priority concern despite pain relief.',
          'The timing, responsiveness and breathing pattern are more informative than either pain relief or saturation alone.',
        ],
        [
          'Call for immediate help, assess and support airway and breathing, and follow the unit opioid emergency protocol.',
          'The current physiological concern requires timely support while the team assesses the contributor and other causes.',
        ],
        'After prescribed emergency care the patient is easier to wake, but continued monitoring is ordered.',
        [
          'The initial response is encouraging without establishing that recurrence risk has ended.',
          'Continue respiratory and sedation reassessment under the plan because the opioid effect may outlast an initial treatment response.',
        ]
      ),
      p(
        'Reilly · 63',
        'The respiratory rate looks familiar, but the breathing pattern and alertness have changed.',
        [
          c(
            'Breaths are newly shallow despite a rate of 16/min.',
            'Rate alone cannot establish effective ventilation.'
          ),
          c(
            'The patient needs repeated stimulation to respond.',
            'The responsiveness change increases concern.'
          ),
          s(
            'SpO₂ is 98% on prescribed oxygen.',
            'Supplemental oxygen can maintain saturation during inadequate ventilation.'
          ),
          s(
            'Pressure is currently maintained.',
            'No new pressure decline is described in this row.'
          ),
        ],
        'The team’s ventilation assessment supports reduced effective ventilation; the recent opioid exposure is documented.',
        [
          'A numerically ordinary rate and maintained saturation do not establish safe ventilation.',
          'The shallow breathing and reduced responsiveness are clinically meaningful even without a low displayed rate.',
        ],
        [
          'Obtain immediate bedside support and report breathing depth, responsiveness and the medicine timeline.',
          'The responder needs the actual ventilatory pattern rather than only a numerical rate and oxygen reading.',
        ],
        'Following team care, breaths deepen and alertness improves; the agreed observation plan remains active.',
        [
          'The observed response supports improvement while continued surveillance remains necessary.',
          'Use breathing effectiveness and responsiveness to follow recovery, alongside the prescribed monitoring and exposure duration.',
        ]
      ),
      p(
        'Justice · 47',
        'An earlier emergency treatment produced a temporary improvement.',
        [
          c(
            'Drowsiness returns after a period of improved alertness.',
            'The recurrence changes the assessment despite the earlier benefit.'
          ),
          c(
            'RR falls again to 9/min.',
            'The new respiratory reduction supports renewed ventilation concern.'
          ),
          s(
            'SpO₂ remains 97% while oxygen continues.',
            'Maintained oxygenation does not exclude recurrent ventilatory impairment.'
          ),
          s(
            'The earlier rescue treatment is documented as given.',
            'Administration does not establish that the original opioid effect has ended.'
          ),
        ],
        'The medicine record confirms that the initial opioid exposure may still be active; the team’s recurrence monitoring plan is available.',
        [
          'The respiratory and sedation concern has recurred despite the initial response.',
          'The duration of the opioid effect and emergency treatment response can differ; a favorable first reassessment is not a permanent all-clear.',
        ],
        [
          'Re-escalate promptly and support airway and breathing under the prescribed recurrence plan.',
          'The current physiology and recurrence time determine the updated response.',
        ],
        'After renewed team-directed care, alertness and breathing improve again.',
        [
          'A further benefit still requires the specified continuing reassessment.',
          'Keep the exposure timeline, recurrence and follow-up plan in the handoff rather than treating the second response as proof that risk is over.',
        ]
      ),
      p(
        'Ainsley · 59',
        'The team asks whether the latest planned analgesic dose caused a new change.',
        [
          c(
            'The patient is newly drowsy with RR 10/min.',
            'The clinical change needs timely airway and breathing assessment.'
          ),
          c(
            'The exposure timeline is not yet reconciled.',
            'Medication timing is necessary before attributing the change to a specific dose.'
          ),
          s(
            'SpO₂ remains in target on oxygen.',
            'That does not resolve the ventilation concern.'
          ),
          s(
            'Earlier analgesic exposures are documented.',
            'Prior exposures may remain relevant even if a later dose was not given.'
          ),
        ],
        'The record confirms that the latest planned dose was not administered and the drowsiness began beforehand.',
        [
          'The latest unadministered dose cannot explain the onset, while earlier exposures and other causes still need assessment.',
          'A corrected timeline narrows one claim without eliminating the current physiological threat or every medication contribution.',
        ],
        [
          'Support the immediate breathing assessment and give the team the corrected full exposure timeline.',
          'Urgent clinical care and accurate causal reasoning can proceed together without waiting for a final label.',
        ],
        'The team identifies the next assessment and monitoring plan after reviewing the full history.',
        [
          'A more accurate timeline improves the working explanation without substituting for reassessment.',
          'Continue following the actual breathing and responsiveness response and communicate new evidence.',
        ]
      ),
      p(
        'Wren · 42',
        'The patient is assessed after prescribed analgesia improves comfort.',
        [
          s(
            'The patient is easily roused and converses normally.',
            'There is no new impaired responsiveness in the information given.'
          ),
          s(
            'Breathing remains at the documented rate and depth.',
            'No new ineffective breathing pattern is described.'
          ),
          s(
            'SpO₂ remains within the prescription.',
            'The oxygen reading is considered alongside a maintained clinical assessment.'
          ),
          s(
            'Pain is improved without a new clinical complaint.',
            'The stated benefit is accompanied by maintained breathing and responsiveness.'
          ),
        ],
        'Repeated bedside assessment confirms the same comfortable breathing and usual alertness.',
        [
          'The combined assessment supports an appropriate initial analgesic response.',
          'The interpretation uses preserved breathing and responsiveness, not pain relief or saturation alone.',
        ],
        [
          'Continue prescribed respiratory, sedation and pain monitoring and reassess a new change.',
          'A supported response calls for the agreed surveillance rather than automatic emergency treatment or stopping observation.',
        ],
        'The favorable response remains sustained at the next scheduled check.',
        [
          'The current reassessment supports continued benefit under the monitoring plan.',
          'A good initial response does not establish that later adverse effects or a new cause are impossible.',
        ]
      ),
      p(
        'Tatum · 55',
        'An unexpected oxygen reading appears after analgesia without a new sedation change.',
        [
          c(
            'The probe shows 85% with a poor signal.',
            'The low reading needs prompt verification with patient assessment.'
          ),
          s(
            'The patient is alert and conversing normally.',
            'No new marked sedation is described.'
          ),
          s(
            'Breathing remains at the documented rate and depth.',
            'The bedside respiratory assessment is unchanged.'
          ),
          s(
            'The prescribed oxygen setup is intact.',
            'No new delivery discrepancy is described.'
          ),
        ],
        'After checking the patient and probe, two reliable measurements are 97%; the full clinical assessment remains unchanged.',
        [
          'The verified repeat and maintained clinical assessment support a measurement discrepancy.',
          'The conclusion rests on the reconciled data, not an assumption that opioids cannot affect breathing or that symptoms alone exclude hypoxemia.',
        ],
        [
          'Document the unreliable reading and verified repeats and continue the prescribed monitoring plan.',
          'A corrected measurement does not remove the need for respiratory and sedation surveillance after an opioid.',
        ],
        'At the next check the reliable readings and clinical findings remain unchanged.',
        [
          'Current stability is supported while the opioid monitoring plan continues.',
          'Respond to a later real breathing or responsiveness change rather than relying indefinitely on this reassuring check.',
        ]
      ),
      p(
        'Arden · 68',
        'More than one sedating exposure is recorded during the shift.',
        [
          c(
            'Marked drowsiness develops after the exposures.',
            'The new responsiveness change needs clinical assessment.'
          ),
          c(
            'RR is 9/min with shallow breaths.',
            'The respiratory pattern raises a ventilation concern.'
          ),
          s(
            'SpO₂ remains 97% on supplemental oxygen.',
            'The reading does not directly assess carbon-dioxide clearance.'
          ),
          c(
            'The second sedating medicine has not yet been included in the handoff.',
            'The complete exposure timeline is relevant to the current review.'
          ),
        ],
        'The administration record confirms the times of both medicines; the exact contribution of each remains under assessment.',
        [
          'The combined exposure history is relevant to the current ventilatory concern.',
          'Do not focus only on the most familiar medicine or require proof of one sole cause before responding to the physiological threat.',
        ],
        [
          'Obtain immediate help and provide both exposures and the breathing and responsiveness trend.',
          'The team needs the full timeline while supporting ventilation and reviewing the prescribed medicine plan.',
        ],
        'After team-directed care, alertness improves but shallow breathing remains.',
        [
          'The response is partial and the ventilation concern still needs reassessment.',
          'A change in responsiveness alone cannot establish full respiratory recovery or safe subsequent exposure.',
        ]
      ),
      p(
        'Briar · 61',
        'The patient appears asleep after analgesia, but the response to voice is different from usual rest.',
        [
          c(
            'Repeated stimulation is needed for a brief response.',
            'This is not the readily reversible pattern of ordinary rest.'
          ),
          c(
            'RR is 12/min with newly shallow breaths.',
            'Depth and responsiveness matter alongside the numerical rate.'
          ),
          s(
            'The oxygen reading remains 97%.',
            'Maintained saturation does not exclude inadequate ventilation.'
          ),
          s(
            'The patient is no longer reporting pain.',
            'Absence of a pain report during marked sedation is not proof of a safe analgesic response.'
          ),
        ],
        'A repeat confirms the impaired arousal and shallow pattern, rather than easy waking and baseline conversation.',
        [
          'The current pattern warrants concern about ventilation rather than reassurance based on apparent sleep.',
          'The quality of arousal and effective breathing distinguish the concern from an assumption of restorative rest.',
        ],
        [
          'Call for immediate clinical support and follow the prescribed airway, breathing and opioid emergency pathway.',
          'The current physiological assessment justifies action without waiting for a low saturation or an even slower numerical rate.',
        ],
        'The patient later wakes more readily and breathes more effectively following team care.',
        [
          'There is an observed response that requires continued recurrence monitoring.',
          'Keep the actual episode, exposures and follow-up needs in the handoff even after improvement.',
        ]
      ),
      p(
        'Shiloh · 46',
        'Pain returns after an earlier opioid-related event has been reviewed.',
        [
          c(
            'Pain increases again and the patient requests further relief.',
            'The renewed symptom needs a safe individualized analgesia review.'
          ),
          s(
            'The patient is currently alert and conversing normally.',
            'No present marked sedation is described.'
          ),
          s(
            'Breathing is effective at the reviewed baseline.',
            'There is no new ventilatory decline in this row.'
          ),
          s(
            'The earlier respiratory event and monitoring plan remain documented.',
            'The prior event remains relevant even though the current assessment is improved.'
          ),
        ],
        'The prescriber is available to review further analgesia using the earlier event and current assessment.',
        [
          'Current pain needs attention within the reviewed exposure and respiratory-risk context.',
          'Neither untreated pain nor automatic return to the old opioid schedule follows from the information given.',
        ],
        [
          'Request individualized analgesia review and continue the ordered respiratory and sedation monitoring.',
          'The handoff should describe the current symptom and the earlier response rather than independently selecting or resuming a dose.',
        ],
        'A revised prescribed plan improves comfort while breathing and responsiveness remain maintained.',
        [
          'The new plan has a supported benefit under continuing monitoring.',
          'Track comfort and physiological safety together; recurrence risk is not determined by the pain score alone.',
        ]
      ),
    ],
    'the-new-clue-changes-the-plan': [
      p(
        'Sloane · 58',
        'During prescribed infection treatment, a new pattern appears soon after an infusion starts.',
        [
          c(
            'New wheeze and breathing difficulty develop.',
            'The acute respiratory change needs immediate assessment.'
          ),
          c(
            'Pressure falls further after the new exposure.',
            'The circulatory change increases concern about a serious reaction.'
          ),
          s(
            'No new rash is visible.',
            'Absence of a skin finding does not exclude anaphylaxis.'
          ),
          s(
            'The earlier illness already included some abnormal observations.',
            'The prior illness does not account automatically for the new exposure-linked pattern.'
          ),
        ],
        'The close exposure timing is verified; the new breathing and pressure pattern was not present immediately before the infusion.',
        [
          'Anaphylaxis must be considered despite no visible rash.',
          'The acute exposure-linked respiratory and circulatory change is clinically significant without requiring skin involvement.',
        ],
        [
          'Stop the suspected trigger, obtain immediate help and follow the emergency anaphylaxis protocol.',
          'The response is organized by the threatened physiological functions, not by waiting for a skin sign or later allergy confirmation.',
        ],
        'After prescribed emergency care pressure improves, but wheeze persists.',
        [
          'The response is incomplete because respiratory involvement remains.',
          'Continue ABC reassessment and the emergency plan rather than using the improved pressure as a complete all-clear.',
        ]
      ),
      p(
        'Sterling · 64',
        'A new skin finding appears during an antibiotic infusion.',
        [
          c(
            'New hives are observed after the infusion begins.',
            'The new possible reaction needs assessment and review.'
          ),
          s(
            'Breathing remains comfortable without wheeze or airway symptoms.',
            'No respiratory compromise is described in this assessment.'
          ),
          s(
            'Pressure and alertness remain at the pre-infusion trend.',
            'No new circulation or responsiveness compromise is described.'
          ),
          s(
            'The patient can speak normally and reports no new throat symptom.',
            'No new airway-related symptom is described in this row.'
          ),
        ],
        'The infusion is stopped and a clinician reviews the patient; no airway, breathing or circulation compromise is found at this assessment.',
        [
          'The current findings support a possible limited skin reaction that still needs observation for progression.',
          'Hives alone do not establish the same current severity as respiratory or circulatory compromise, and they should not be ignored or used to justify automatic re-exposure.',
        ],
        [
          'Continue the reviewed reaction and observation plan and report any new airway, breathing or circulation change immediately.',
          'The response should match the present assessment while allowing rapid escalation if the pattern changes.',
        ],
        'The skin finding settles under the prescribed plan, with no new respiratory or circulation change.',
        [
          'The observed response is favorable in the domains assessed.',
          'Continue the agreed follow-up and documentation rather than assuming that a future exposure is safe or that progression was impossible.',
        ]
      ),
      p(
        'Monroe · 52',
        'A new multisystem pattern develops abruptly during treatment.',
        [
          c(
            'Widespread hives develop soon after the infusion begins.',
            'The new skin finding is relevant to the exposure timeline.'
          ),
          c(
            'Wheeze and difficulty speaking develop.',
            'The acute respiratory change needs emergency assessment.'
          ),
          c(
            'Pressure falls to 82/48 with lightheadedness.',
            'The new circulatory compromise adds urgency.'
          ),
          s(
            'The earlier allergy history did not list this medicine.',
            'A negative history does not exclude a first recognized reaction.'
          ),
        ],
        'The exposure timing and new clinical pattern are confirmed.',
        [
          'An acute exposure-related anaphylactic reaction is a priority working concern.',
          'The new skin, breathing and circulation pattern is not adequately explained by the original infection alone.',
        ],
        [
          'Stop the suspected trigger and follow the immediate emergency ABC and anaphylaxis pathway.',
          'The emergency response should proceed from current compromise without waiting for later diagnostic confirmation.',
        ],
        'After prescribed care the rash fades, but breathing remains difficult.',
        [
          'An improving skin sign does not establish resolution of the respiratory threat.',
          'Prioritize the actual airway, breathing and circulation response over the visibility of the rash.',
        ]
      ),
      p(
        'Landry · 67',
        'A single symptom improves while the initial infection-related concern remains.',
        [
          s(
            'Temperature falls after prescribed symptom care.',
            'This is a symptom response rather than proof of disease resolution.'
          ),
          c(
            'Pressure remains below the earlier baseline.',
            'The circulation concern is unresolved.'
          ),
          c(
            'Breathing remains faster than at handoff.',
            'The respiratory trend still needs assessment.'
          ),
          s(
            'The prescribed antibiotic is ready but not yet started.',
            'Preparation is not the same as a patient response or a new medicine exposure.'
          ),
        ],
        'There is no new exposure-linked skin or respiratory pattern; the team continues to assess the original deterioration.',
        [
          'The temperature response does not remove the initial urgent assessed concern.',
          'The ongoing pressure and breathing changes still guide the plan; a drug reaction cannot be inferred from an infusion that has not started.',
        ],
        [
          'Continue the assessed urgent plan and observations while accurately preserving the exposure timeline.',
          'The nursing response should address the current evidence rather than either abandoning the plan after symptom relief or inventing a new exposure cause.',
        ],
        'After the team’s prescribed care, pressure and breathing improve together without a new reaction pattern.',
        [
          'The current reassessment supports a multidimensional response to the reviewed plan.',
          'Continue the ordered care and monitoring rather than treating improvement as proof that no later change can occur.',
        ]
      ),
      p(
        'Bellamy · 60',
        'The patient improves after the team treats an acute infusion-related event.',
        [
          s(
            'Pressure returns toward the pre-event range.',
            'The current circulation response is favorable.'
          ),
          s(
            'Wheeze settles and speech becomes comfortable.',
            'The respiratory response supports improvement.'
          ),
          s(
            'The patient is more alert and less lightheaded.',
            'The clinical symptoms are improving.'
          ),
          s(
            'The suspected trigger remains stopped and documented.',
            'The relevant exposure action is already completed.'
          ),
        ],
        'The team has reviewed the response and specified continued observation for recurrence.',
        [
          'The response is encouraging without establishing that further observation is unnecessary.',
          'An initial resolution of symptoms does not independently eliminate recurrence risk after a serious reaction.',
        ],
        [
          'Continue the emergency team’s observation and follow-up plan with an accurate exposure and response handoff.',
          'The event, suspected trigger and call-sooner instructions remain relevant after improvement.',
        ],
        'At the next planned observation, the favorable clinical response is sustained.',
        [
          'The continued improvement is supported while the defined monitoring plan remains active.',
          'Use the actual repeated assessment rather than a guarantee that recurrence cannot happen.',
        ]
      ),
      p(
        'Hollis · 56',
        'A new symptom combination returns after an initial response.',
        [
          c(
            'Wheeze recurs after a period of improvement.',
            'The renewed respiratory change requires updated emergency assessment.'
          ),
          c(
            'Lightheadedness returns with a pressure decline.',
            'The recurrent circulation change adds concern.'
          ),
          s(
            'The suspected infusion remains stopped.',
            'No renewed exposure is described; recurrence still needs assessment.'
          ),
          s(
            'The first emergency treatment is documented as administered.',
            'Treatment administration does not establish sustained resolution.'
          ),
        ],
        'The emergency team’s recurrence plan is available and repeat observations confirm the renewed pattern.',
        [
          'The acute concern has recurred despite the initial treatment response and stopped trigger.',
          'A lack of re-exposure does not make a new adverse trajectory nonurgent.',
        ],
        [
          'Re-escalate immediately and follow the prescribed recurrence and ABC support pathway.',
          'The current physiology and recurrence timing determine the response rather than confidence from the first improvement.',
        ],
        'Following further team care, pressure improves before breathing has fully settled.',
        [
          'The renewed response is partial and respiratory reassessment remains important.',
          'Do not use one improving domain to declare a recurring acute event resolved.',
        ]
      ),
      p(
        'Marlowe · 49',
        'The patient has no previously documented allergy to the newly infused medicine.',
        [
          c(
            'New hives and wheeze appear shortly after the infusion begins.',
            'The new exposure-linked skin and respiratory pattern needs assessment.'
          ),
          c(
            'Pressure falls further than before the exposure.',
            'The additional circulatory change increases urgency.'
          ),
          s(
            'The earlier allergy check was negative.',
            'A negative history cannot exclude the current first recognized reaction.'
          ),
          s(
            'The medicine had not produced a known earlier reaction in this record.',
            'Past history does not establish safety of the present physiological response.'
          ),
        ],
        'The new pattern is confirmed against the pre-infusion assessment and administration time.',
        [
          'The current findings require assessment for anaphylaxis even without a known prior allergy.',
          'The present exposure-linked compromise takes priority over assuming that a negative history excludes a reaction.',
        ],
        [
          'Stop the suspected trigger, obtain emergency help and follow the unit anaphylaxis pathway.',
          'History informs the assessment but cannot replace the immediate response to the new airway, breathing or circulation threat.',
        ],
        'After prescribed care the skin signs improve while lightheadedness persists.',
        [
          'The symptom response is incomplete and circulation still needs reassessment.',
          'A fading rash does not establish resolution of the circulatory effects or remove the follow-up plan.',
        ]
      ),
      p(
        'Koa · 62',
        'The exposure history initially appears to explain the current breathing complaint.',
        [
          c(
            'Breathing is more difficult than at the earlier handoff.',
            'The current respiratory change needs timely assessment.'
          ),
          c(
            'Pressure is lower than the documented baseline.',
            'The circulatory change remains important regardless of the final cause.'
          ),
          s(
            'No new skin or airway pattern is reported after the infusion.',
            'No new exposure-linked skin or airway change is described in this row.'
          ),
          s(
            'The original infection-related illness remains under assessment.',
            'The prior illness is still a possible contributor, not a guaranteed sole explanation.'
          ),
        ],
        'The chart confirms that the same breathing and pressure changes started before this infusion and did not change abruptly when it began.',
        [
          'The corrected timeline weakens a claim that this infusion caused the onset.',
          'The original illness and other causes remain under assessment; correcting one causal claim does not make the current deterioration safe to defer.',
        ],
        [
          'Continue urgent physiological assessment and give the team the corrected exposure and symptom timeline.',
          'Respond to the current threat while using evidence accurately rather than forcing all changes into the newest explanation.',
        ],
        'Team-directed care improves pressure, but the respiratory trend remains changed.',
        [
          'The response is mixed and still requires reassessment.',
          'A corrected working explanation and an improved pressure do not independently establish respiratory recovery.',
        ]
      ),
      p(
        'Oakley · 65',
        'A respiratory symptom persists after initial treatment of the new exposure-related event.',
        [
          s(
            'Pressure improves toward the earlier range.',
            'The circulation response is favorable in this row.'
          ),
          c(
            'A new noisy upper-airway symptom persists.',
            'A persisting airway concern needs immediate emergency reassessment.'
          ),
          c(
            'The patient still struggles to complete speech.',
            'The ongoing functional respiratory limitation remains important.'
          ),
          s(
            'The suspected trigger has been stopped.',
            'Removing an exposure does not establish that its physiological effects have resolved.'
          ),
        ],
        'The emergency team is present; the airway and speech findings persist despite the pressure response.',
        [
          'Improved pressure does not resolve a continuing airway or breathing threat.',
          'The most reassuring measure cannot outweigh persistent compromise in another immediately important physiological domain.',
        ],
        [
          'Bring the continuing airway and speech findings to immediate ABC reassessment under the emergency plan.',
          'The next nursing response should match the unresolved physiological threat rather than focus on the improved pressure alone.',
        ],
        'After further prescribed emergency care the airway symptoms ease and speech improves, with continued observation ordered.',
        [
          'The later respiratory improvement is supported while the team’s follow-up remains necessary.',
          'Track the full response and recurrence plan rather than treating either pressure improvement or treatment delivery as a substitute for airway reassessment.',
        ]
      ),
    ],
  }
