import {
  presentation as p,
  change as c,
  stable as s,
  type ClinicalVariation,
} from './round-variation-types'
export const circulationPresentations: Record<string, ClinicalVariation[]> = {
  'two-kinds-of-fluid-concern': [
    p(
      'Marin · 73',
      'During the heart-failure admission, breathing changes while pressure is maintained.',
      [
        c(
          'New crackles accompany increasing orthopnea.',
          'The new respiratory pattern suggests congestion requiring assessment.'
        ),
        c(
          'RR rises to 28/min.',
          'The rise adds evidence of increased respiratory burden.'
        ),
        s(
          'Pressure remains 132/78.',
          'Maintained pressure does not exclude congestion.'
        ),
        s(
          'Measured output remains at the earlier trend.',
          'No new output decline is described in this row.'
        ),
      ],
      'The breathing changes persist on repeat assessment; the oxygen setup matches the prescription.',
      [
        'Congestion can worsen before a pressure or output decline appears.',
        'The new orthopnea, crackles and respiratory trend need interpretation even though other perfusion observations are maintained.',
      ],
      [
        'Report the new congestion pattern for review of the prescribed treatment and fluid plan.',
        'A maintained pressure does not justify ignoring a new respiratory change or selecting extra fluid independently.',
      ],
      'After team-directed care, breathing is easier, RR falls and the pressure and output remain maintained.',
      [
        'The findings support a response across the assessed respiratory and circulation domains.',
        'Continue the prescribed renal, fluid and respiratory monitoring rather than treating improvement as permission to stop assessment.',
      ]
    ),
    p(
      'Emery · 68',
      'The patient has received prescribed diuresis and reports new dizziness.',
      [
        c(
          'Pressure is now 98/60 with new postural dizziness.',
          'The baseline-to-current pressure and symptom change needs assessment.'
        ),
        c(
          'Recent recorded fluid output exceeds intake substantially.',
          'The balance is relevant to possible reduced effective circulating volume.'
        ),
        s(
          'The earlier orthopnea is improved.',
          'This is a respiratory benefit rather than evidence that every domain has recovered.'
        ),
        s(
          'There are no new crackles or oxygen requirements reported.',
          'No new respiratory congestion is described in this row.'
        ),
      ],
      'The medicine and balance records confirm the timing of the losses and dizziness; the team is available for review.',
      [
        'A treatment benefit and a new perfusion concern may be occurring together.',
        'Less congestion does not exclude reduced effective circulating volume or a medicine-related pressure effect.',
      ],
      [
        'Bring the current pressure, symptoms, balance and medicine timing to individualized review.',
        'Neither an automatic fluid bolus nor an automatic continuation of the same treatment follows from one finding alone.',
      ],
      'The reviewed plan is adjusted. Pressure and dizziness improve while breathing remains comfortable.',
      [
        'The combined response supports the reviewed adjustment.',
        'Continue the agreed reassessment; the improvement should be judged in both respiratory and perfusion domains.',
      ]
    ),
    p(
      'Harper · 77',
      'After initial congestion treatment, one symptom improves but other findings change.',
      [
        s(
          'The patient can lie back more comfortably.',
          'This is an improvement in the respiratory symptom.'
        ),
        c(
          'Pressure falls to 92/56.',
          'The new pressure decline raises concern about effective perfusion.'
        ),
        c(
          'Hands are cool and measured urine output decreases.',
          'Peripheral and organ findings add to the circulation concern.'
        ),
        s(
          'The prescribed oxygen target is still met.',
          'Maintained oxygenation does not resolve the other changes.'
        ),
      ],
      'A repeat pressure is reliable, and the low output record is verified.',
      [
        'Relief of congestion has not established adequate effective organ perfusion.',
        'The reliable pressure decline, cool skin and lower output are a linked unresolved pattern despite easier breathing.',
      ],
      [
        'Seek prompt review of the mixed response before independently changing fluid or diuretic care.',
        'The clinical team needs the response in each domain to individualize the next prescribed intervention.',
      ],
      'The pressure later improves, but cool skin and low output persist.',
      [
        'There is partial improvement with continuing organ-related concerns.',
        'A pressure response alone does not establish recovery of effective perfusion or renal function.',
      ]
    ),
    p(
      'Skyler · 70',
      'The next assessment includes longstanding edema without a new respiratory complaint.',
      [
        s(
          'Ankle edema is unchanged from the documented assessment.',
          'The edema remains relevant background but is not a new change.'
        ),
        s(
          'RR is 20/min and breathing is comfortable at the previous angle.',
          'The respiratory assessment is at baseline.'
        ),
        s(
          'Pressure remains 132/78 with usual peripheral warmth.',
          'No new perfusion decline is described.'
        ),
        s(
          'Measured urine output is maintained.',
          'No new output change is described in this row.'
        ),
      ],
      'The patient and chart confirm that the ankle appearance is longstanding; no new functional decline is found.',
      [
        'The current assessment does not show a new acute deterioration from the documented baseline.',
        'Stable background edema should not be treated as proof of a new emergency or as evidence that all follow-up is unnecessary.',
      ],
      [
        'Continue the prescribed heart-failure and fluid-monitoring plan and reassess any new change.',
        'The stable whole assessment supports planned monitoring rather than selecting an intervention from edema alone.',
      ],
      'The next planned check shows the same comfortable breathing, pressure and output pattern.',
      [
        'The baseline pattern is sustained under the current plan.',
        'Continue to distinguish longstanding findings from a new trajectory while monitoring the prescribed treatment response.',
      ]
    ),
    p(
      'Logan · 66',
      'An unexpectedly low automated pressure is recorded without a corresponding clinical change.',
      [
        c(
          'The first cuff reading is 82/46 while the cuff size and position are uncertain.',
          'A potentially important but unreliable value needs immediate verification with a patient assessment.'
        ),
        s(
          'The patient is alert, warm and denies new dizziness.',
          'No new clinical perfusion symptom is described here.'
        ),
        s(
          'Breathing and oxygen need are unchanged.',
          'No new respiratory change is described.'
        ),
        s(
          'Output remains at the previous measured trend.',
          'There is no new output decline in this row.'
        ),
      ],
      'With appropriate equipment and technique, repeated pressure is 130/76; the bedside assessment remains unchanged.',
      [
        'A measurement discrepancy is supported by the verified repeat and stable clinical assessment.',
        'The first low reading required assessment; the corrected data now change its interpretation rather than proving a persistent pressure collapse.',
      ],
      [
        'Document the discrepancy and reliable reassessment and continue the reviewed observation plan.',
        'Use verified data to guide care rather than repeating an intervention for an unconfirmed numerical problem.',
      ],
      'A later reliable pressure and full assessment remain at baseline.',
      [
        'The subsequent data support continued stability.',
        'A verified correction should be carried forward transparently, with renewed assessment for any new symptom or reliable decline.',
      ]
    ),
    p(
      'Bailey · 74',
      'A low urine total is reported during fluid monitoring.',
      [
        c(
          'The measured drainage total is unexpectedly low.',
          'The record needs verification before a cause is assumed.'
        ),
        c(
          'The catheter drainage tubing is visibly kinked.',
          'A collection or drainage problem can affect the observed total and needs attention under protocol.'
        ),
        s(
          'Pressure and peripheral warmth are unchanged.',
          'No new perfusion decline is described here.'
        ),
        s(
          'Breathing is comfortable without a new oxygen need.',
          'No new congestion pattern is described.'
        ),
      ],
      'After the drainage system is checked and corrected under unit protocol, the collected total is reconciled with the recording period.',
      [
        'The collection problem changes the interpretation of the recorded low output.',
        'Low recorded drainage alone did not establish reduced filtration, volume depletion or a need for extra IV fluid.',
      ],
      [
        'Correct and document the measurement transparently and report the clinical and fluid-balance reassessment.',
        'The reliable record, patient assessment and prescribed plan should guide any further review.',
      ],
      'Output collection is now reliable, with maintained pressure and comfortable breathing.',
      [
        'The drainage correction is supported, while renal and fluid monitoring still continue.',
        'A corrected collection problem does not independently establish every aspect of renal or heart-failure recovery.',
      ]
    ),
    p(
      'Remy · 79',
      'A new oxygen requirement develops during the cardiac admission.',
      [
        c(
          'The patient needs more prescribed oxygen to maintain the earlier saturation.',
          'A rising support requirement can indicate worsening respiratory status.'
        ),
        c(
          'New crackles and orthopnea are present.',
          'These findings support a new congestion assessment.'
        ),
        s(
          'Pressure remains close to handoff.',
          'This is not a new pressure decline in the information given.'
        ),
        s(
          'The measured output trend remains maintained.',
          'Stable output does not exclude the new respiratory concern.'
        ),
      ],
      'The device and readings are reliable; the patient is more breathless at the same position.',
      [
        'A maintained pressure and output do not exclude worsening pulmonary congestion.',
        'The change in respiratory symptoms and support requirement needs its own assessment within the full fluid picture.',
      ],
      [
        'Request bedside review of the new respiratory and oxygen-support pattern.',
        'Report the support required, position tolerance and findings rather than only a target-range saturation number.',
      ],
      'After prescribed treatment the oxygen requirement falls and position tolerance improves; pressure remains maintained.',
      [
        'The current observations support a respiratory response without an observed pressure decline.',
        'Continue monitoring renal function, output, fluid balance and breathing under the individualized plan.',
      ]
    ),
    p(
      'Shawn · 71',
      'The patient reports less breathlessness but has new nonspecific symptoms.',
      [
        s(
          'Breathing is easier after the prescribed intervention.',
          'This describes a benefit in one domain.'
        ),
        c(
          'The patient is newly nauseated and lightheaded with cool skin.',
          'The new symptoms and peripheral change require assessment in context.'
        ),
        c(
          'Pressure is 90/54 compared with the earlier 132/78.',
          'The pressure decline strengthens a circulation concern.'
        ),
        c(
          'Urine output has fallen on a verified record.',
          'The organ-related trend adds information beyond the symptom report.'
        ),
      ],
      'The repeat pressure and output measurements are reliable; no complete cause has been established.',
      [
        'The new perfusion pattern remains concerning despite improved breathing.',
        'The whole pattern deserves review without prematurely choosing a single fluid or medication cause.',
      ],
      [
        'Escalate the verified perfusion changes and treatment timeline for urgent reassessment.',
        'The responder needs the new trajectory and mixed response to individualize the plan.',
      ],
      'After further care, dizziness settles but pressure and output have not returned toward baseline.',
      [
        'A symptom benefit has occurred without full resolution of the assessed circulation concern.',
        'Keep the objective perfusion and renal trends in the reassessment rather than relying on symptom relief alone.',
      ]
    ),
    p(
      'Chris · 69',
      'This is the agreed reassessment after a reviewed heart-failure treatment plan.',
      [
        s(
          'Breathing is comfortable again at the earlier resting angle.',
          'The position tolerance supports a respiratory improvement.'
        ),
        s(
          'RR returns to 20/min without a new oxygen need.',
          'The respiratory trend is returning toward baseline.'
        ),
        s(
          'Pressure and peripheral warmth are maintained.',
          'No new circulation decline is described.'
        ),
        s(
          'Output and the renal-function trend have been reviewed by the team.',
          'The relevant monitoring information is already part of the plan.'
        ),
      ],
      'The team confirms an improved multidimensional response and documents the next review.',
      [
        'The described response supports improvement across the domains assessed.',
        'Concordant respiratory, circulation and monitoring information is more useful than judging recovery from one sign.',
      ],
      [
        'Continue the individualized plan and the documented reassessment schedule.',
        'A supported improvement allows planned follow-up; it does not establish that the underlying condition or recurrence risk has disappeared.',
      ],
      'At the next check the response is sustained without a new adverse finding.',
      [
        'The improvement remains supported by the current assessment.',
        'Continue the prescribed monitoring and identify any later departure from this new comparison point.',
      ]
    ),
  ],
  'the-dressing-is-only-one-clue': [
    p(
      'Charlie · 51',
      'The outer dressing remains only lightly stained after abdominal surgery.',
      [
        c(
          'Pulse rises to 108/min from 86/min.',
          'A new pulse trend can be an early circulatory cue.'
        ),
        c(
          'Pressure is 104/68 with new lightheadedness.',
          'The relative decline and symptom matter even before a more severe numerical threshold is reached.'
        ),
        c(
          'Skin is cooler and measured output is falling.',
          'Peripheral and organ findings strengthen the perfusion concern.'
        ),
        s(
          'The outer dressing stain is small and unchanged.',
          'A stable surface appearance cannot exclude concealed loss.'
        ),
      ],
      'Repeat observations confirm the linked changes; pain is unchanged from the last assessment.',
      [
        'The trend raises concern for reduced effective perfusion, including possible concealed loss.',
        'The combination is more informative than dressing appearance or any single observation.',
      ],
      [
        'Request urgent postoperative review using the pulse, pressure, skin and output comparison.',
        'A precise baseline-to-current handoff makes the concern actionable without claiming a confirmed cause.',
      ],
      'During team assessment, classify the following reassessment updates.',
      [
        'Continuing reassessment must distinguish improved measures from a renewed decline.',
        'Help already being present does not remove the need to communicate a further adverse change.',
      ],
      [
        c(
          'Pressure falls further with increasing difficulty engaging the patient.',
          'This is a worsening circulation and responsiveness trend.'
        ),
        s(
          'The dressing stain is unchanged.',
          'No new external change is described, but concealed loss remains possible.'
        ),
        c(
          'Output continues to decline on a verified record.',
          'The persisting organ-related change needs review.'
        ),
        s(
          'The responding team has acknowledged the current observations.',
          'The handoff gap is closed; subsequent changes still need reporting.'
        ),
      ]
    ),
    p(
      'Morgan · 45',
      'Pain and pulse increase during a postoperative reassessment.',
      [
        c(
          'Pain rises with a pulse of 112/min.',
          'The linked change needs assessment rather than an assumed cause.'
        ),
        s('Pressure remains 124/76.', 'No pressure decline is described.'),
        s(
          'The patient is alert and warm.',
          'No new responsiveness or peripheral perfusion concern is described.'
        ),
        s(
          'Measured urine output is maintained.',
          'The current output does not show the earlier feared decline.'
        ),
      ],
      'After prescribed analgesia, pain settles and pulse returns toward baseline; pressure and output remain maintained.',
      [
        'Pain appears to have contributed to the pulse change in this assessment.',
        'The linked response and stable perfusion findings support that interpretation without proving that no other problem can develop.',
      ],
      [
        'Report the observed pain and physiological response and continue the postoperative observation plan.',
        'A supported response should be documented, while later perfusion changes still require renewed assessment.',
      ],
      'At subsequent prescribed checks, classify each update on its own.',
      [
        'The current favorable pattern can be monitored, with escalation for genuinely new concerns.',
        'Do not convert a reassuring response into permission to stop postoperative observations.',
      ],
      [
        s(
          'Pulse remains near the documented baseline after analgesia.',
          'This is sustained improvement in the measured response.'
        ),
        s(
          'Pressure and output remain maintained.',
          'No new adverse trend is described in this row.'
        ),
        s(
          'The patient remains alert and warm.',
          'The stated perfusion assessment remains reassuring.'
        ),
        c(
          'A later check finds a new pressure decline and dizziness.',
          'That would be a new clinical change requiring assessment rather than automatic attribution to pain.'
        ),
      ]
    ),
    p(
      'Dylan · 58',
      'Lightheadedness occurs when the patient first stands after surgery.',
      [
        c(
          'Pressure falls on standing with lightheadedness.',
          'A symptomatic positional change requires assessment and protection from a fall.'
        ),
        s(
          'The symptoms settle when safely returned to bed.',
          'This is an observed positional response, not proof of the whole cause.'
        ),
        s(
          'Resting pulse and pressure return near handoff values.',
          'There is no sustained resting decline described in this row.'
        ),
        s(
          'The wound and measured output show no new change.',
          'These findings do not currently show a new adverse trend.'
        ),
      ],
      'The team is available to review the fluid and medicine history; no cause has yet been confirmed.',
      [
        'The positional episode needs a specific assessment rather than an automatic diagnosis of bleeding or complete reassurance.',
        'The response to position and the current stable resting findings help narrow the picture, but the episode still needs review.',
      ],
      [
        'Communicate the positional measurements, symptoms and recovery, and use the reviewed mobilization and falls plan.',
        'The handoff should preserve what happened and what remains uncertain rather than labeling the episode from one sign.',
      ],
      'During the reviewed plan, classify each subsequent observation.',
      [
        'A later sustained decline would change the interpretation and urgency.',
        'Use reliable repeat measurements and symptoms in the ongoing postoperative comparison.',
      ],
      [
        s(
          'Resting pressure remains at the earlier trend.',
          'No new resting pressure decline is described.'
        ),
        s(
          'The patient is comfortable and oriented while resting.',
          'The current responsiveness is unchanged.'
        ),
        c(
          'Dizziness recurs with a persistent resting pressure decline.',
          'This is a different and more concerning trajectory than the initial positional episode.'
        ),
        c(
          'Measured output decreases alongside the new pressure change.',
          'The combined new organ and circulation findings need prompt review.'
        ),
      ]
    ),
    p(
      'Adrian · 49',
      'A visible wound change appears before a major pressure decline.',
      [
        c(
          'The dressing becomes newly saturated with fresh blood.',
          'A new active external bleeding sign needs prompt assessment.'
        ),
        c(
          'Pulse is now 104/min.',
          'The new rate adds a physiological cue to the visible change.'
        ),
        s(
          'Pressure remains close to handoff.',
          'A maintained pressure does not exclude significant or developing loss.'
        ),
        s(
          'Output is still maintained.',
          'This is not a new output decline in the information shown.'
        ),
      ],
      'The wound change is confirmed and the local postoperative escalation pathway is available.',
      [
        'The new bleeding sign warrants timely review even while pressure and output are maintained.',
        'Waiting for all compensatory signs to fail would underweight the directly observed new loss.',
      ],
      [
        'Escalate the wound change with the pulse and current perfusion observations.',
        'The responding clinician needs both the visible change and the physiological context, not a claim that normal pressure proves safety.',
      ],
      'As prescribed assessment and care proceed, classify these updates.',
      [
        'Treatment and reassessment should track ongoing loss and the physiological response.',
        'A single stable value cannot establish that bleeding or its consequences have resolved.',
      ],
      [
        c(
          'Fresh blood continues to expand across the dressing.',
          'Ongoing observed loss needs prompt communication.'
        ),
        s(
          'The team has directly reviewed the wound and current plan.',
          'The initial wound review has been completed.'
        ),
        c(
          'Pressure now falls and the patient becomes lightheaded.',
          'The new circulation change adds urgency.'
        ),
        s(
          'The original baseline observations remain available in the chart.',
          'This background record is useful for comparison but is not itself a new acute finding.'
        ),
      ]
    ),
    p(
      'Ashton · 43',
      'The patient is reviewed after a small postoperative stain was noted earlier.',
      [
        s(
          'The small stain has not expanded.',
          'There is no new external wound change described.'
        ),
        s(
          'Pulse remains 86/min with pressure 124/76.',
          'The stated circulation observations remain at baseline.'
        ),
        s(
          'The patient is alert, warm and comfortable.',
          'No new symptom or peripheral perfusion decline is described.'
        ),
        s(
          'Measured output is maintained.',
          'No new organ-related decline is described in this row.'
        ),
      ],
      'Repeat assessment confirms the stable pattern and the prescribed postoperative observations continue.',
      [
        'The current information supports a stable assessment rather than a newly established circulatory deterioration.',
        'The stable whole assessment is relevant; dressing appearance alone would have been insufficient reassurance.',
      ],
      [
        'Continue the ordered postoperative observation plan and report a new trajectory if it appears.',
        'There is no new acute adverse pattern described that alone requires an emergency response.',
      ],
      'At the next prescribed checks, assess each update individually.',
      [
        'Stability needs to remain supported by the full assessment.',
        'A later change should be assessed on its own merits rather than canceled by this earlier reassuring check.',
      ],
      [
        s(
          'The stain and circulation observations remain unchanged.',
          'No new adverse change is described.'
        ),
        s(
          'The patient continues to converse normally.',
          'The stated responsiveness remains at baseline.'
        ),
        s(
          'Measured output remains maintained.',
          'There is no new output decline.'
        ),
        c(
          'A later assessment shows new cool skin and a pressure decline.',
          'This new combination would require prompt follow-up despite the earlier stability.'
        ),
      ]
    ),
    p(
      'Jordan · 61',
      'The output chart changes after surgery, while the broader perfusion assessment remains maintained.',
      [
        c(
          'The patient has not passed urine and reports lower abdominal fullness.',
          'The output concern needs assessment including possible retention.'
        ),
        c(
          'The output record is lower than the earlier trend.',
          'The observed change should be verified and interpreted in context.'
        ),
        s(
          'Pressure remains 124/76 and the patient is warm.',
          'No new pressure or peripheral perfusion decline is described.'
        ),
        s(
          'The dressing and pulse have no new adverse change.',
          'No additional wound or pulse trend is reported.'
        ),
      ],
      'The team’s assessment identifies bladder retention; no new circulatory instability is found.',
      [
        'The low recorded output should not be attributed to reduced perfusion from that number alone.',
        'Retention is a supported contributor in this assessment, while circulation and renal monitoring remain relevant.',
      ],
      [
        'Communicate the verified retention assessment and follow the prescribed postoperative urinary plan.',
        'The handoff should identify the supported contributor rather than selecting an independent fluid intervention.',
      ],
      'After prescribed management, classify each response observation.',
      [
        'The output response should be compared with the continuing full postoperative assessment.',
        'An improved drainage or voiding response does not independently prove every aspect of renal recovery.',
      ],
      [
        s(
          'The patient voids following the prescribed plan and the record is reconciled.',
          'The observed output problem has a documented response.'
        ),
        s(
          'Pressure and peripheral warmth remain maintained.',
          'No new circulation decline is described.'
        ),
        s(
          'The team has acknowledged the output and retention history.',
          'The communication task is completed.'
        ),
        c(
          'New dizziness develops with a reliable pressure decline.',
          'This would add a new perfusion concern requiring assessment beyond retention.'
        ),
      ]
    ),
    p(
      'Cory · 55',
      'An initially improved postoperative assessment deteriorates again.',
      [
        c(
          'Pulse rises again to 120/min.',
          'A renewed rate increase needs assessment with the current trajectory.'
        ),
        c(
          'Pressure falls to 92/58 after an earlier improvement.',
          'The benefit has not been sustained in the circulation measure.'
        ),
        c(
          'The patient becomes lightheaded and output falls.',
          'Symptoms and the organ-related trend add to the perfusion concern.'
        ),
        s(
          'The outer dressing appearance remains unchanged.',
          'A stable surface finding does not explain away the recurrence.'
        ),
      ],
      'Repeat observations confirm the recurrence; the responding clinician is nearby.',
      [
        'The initial response has not been sustained and the postoperative cause needs reassessment.',
        'The new linked pattern is more relevant than relying on an earlier review or an unchanged dressing.',
      ],
      [
        'Re-escalate with the recurrence time, repeat observations and earlier treatment response.',
        'A concise updated timeline helps the clinician reassess the cause and the next prescribed intervention.',
      ],
      'During the renewed review, classify the following observations.',
      [
        'Each new response must be assessed rather than inferred from the intervention.',
        'Continue to communicate unresolved circulation and organ findings while care proceeds.',
      ],
      [
        c(
          'Output remains low despite a partial pressure response.',
          'The organ-related concern is unresolved.'
        ),
        c(
          'The patient becomes harder to engage.',
          'New altered responsiveness adds concern.'
        ),
        s(
          'The team has the time and findings of the recurrence.',
          'The updated handoff is complete.'
        ),
        s(
          'The small external stain remains unchanged.',
          'No new external change is shown; the internal assessment still matters.'
        ),
      ]
    ),
    p(
      'Taylor · 64',
      'The pulse does not look markedly fast during a new postoperative change.',
      [
        c(
          'Pressure falls to 90/56 with new dizziness.',
          'The pressure and symptom change directly concern effective perfusion.'
        ),
        c(
          'Skin is newly cool and measured output is falling.',
          'The peripheral and organ findings strengthen that concern.'
        ),
        s(
          'Pulse is 76/min; a rate-limiting medicine is documented.',
          'The absence of tachycardia does not exclude deterioration in this context.'
        ),
        s(
          'The dressing remains lightly stained.',
          'Surface appearance alone cannot establish the amount or absence of concealed loss.'
        ),
      ],
      'The medicine history and reliable repeat observations are available; the exact cause remains under assessment.',
      [
        'The current perfusion concern is not canceled by the absence of tachycardia.',
        'Clinical assessment must integrate the pressure, symptoms, skin and output with the medicine context.',
      ],
      [
        'Request urgent review and explicitly include the rate-limiting medicine and the other changed domains.',
        'The receiving clinician should not have to infer why a nonfast pulse is not reassuring in this patient.',
      ],
      'After initial care, classify these reassessment findings.',
      [
        'Judge the circulation response in the whole context rather than from pulse alone.',
        'Continue to reassess organ and peripheral findings even if the rate remains similar.',
      ],
      [
        c(
          'Pressure declines further with worsening lightheadedness.',
          'The adverse trajectory continues.'
        ),
        c(
          'Output remains markedly lower than baseline.',
          'The unresolved organ-related trend needs review.'
        ),
        s(
          'The rate-limiting medicine has been communicated to the team.',
          'This contextual handoff detail is already addressed.'
        ),
        s(
          'The pulse remains similar to the last reading.',
          'This row describes no new rate change and does not negate the other concerns.'
        ),
      ]
    ),
    p(
      'Quinn · 48',
      'A low automated pressure is obtained during an otherwise unchanged postoperative check.',
      [
        c(
          'The first low reading was obtained with a poorly positioned cuff.',
          'The value needs prompt verification with clinical assessment.'
        ),
        s(
          'The patient is alert, warm and without new dizziness.',
          'No new perfusion symptom is described.'
        ),
        s(
          'Pulse remains at the earlier trend.',
          'No new adverse pulse change is described.'
        ),
        s(
          'Measured output and the wound assessment are unchanged.',
          'These domains do not currently show an acute change.'
        ),
      ],
      'Appropriate repeat technique gives 124/76, and the full bedside assessment remains unchanged.',
      [
        'The reliable repeat and current assessment support a measurement discrepancy.',
        'The initial reading deserved assessment, but the corrected evidence does not establish a persistent postoperative pressure collapse.',
      ],
      [
        'Document both the discrepancy and verified assessment and continue prescribed postoperative observations.',
        'Do not substitute a presumed treatment response for the actual measurement correction.',
      ],
      'At the next observation period, classify each reported update.',
      [
        'Continue reliable assessment and respond to genuinely new change.',
        'A previous artifact does not justify dismissing a later reliable adverse finding.',
      ],
      [
        s(
          'Reliable pressure and pulse remain at baseline.',
          'No new circulation decline is described.'
        ),
        s(
          'The patient remains alert and warm.',
          'Responsiveness and peripheral assessment are unchanged.'
        ),
        c(
          'A later reliable pressure falls with new lightheadedness.',
          'This is new concordant evidence of a clinical change.'
        ),
        s(
          'The initial measurement discrepancy is documented.',
          'The documentation task is complete in this row.'
        ),
      ]
    ),
  ],
  'infection-and-the-circulation': [
    p(
      'Reagan · 59',
      'A new circulatory change develops during assessment of suspected infection.',
      [
        c(
          'Pressure falls to 94/58 from the earlier 126/74.',
          'The relative decline needs interpretation with the other findings.'
        ),
        c(
          'Pulse rises to 122/min with new lightheadedness.',
          'The linked rate and symptom change supports a circulation concern.'
        ),
        c(
          'Measured output decreases.',
          'The organ-related trend adds information about the patient’s response.'
        ),
        s(
          'The source investigation is still pending.',
          'A pending cause does not make the current physiological change nonurgent.'
        ),
      ],
      'Repeat observations are reliable; infection and other contributors remain under consideration.',
      [
        'Possible impaired effective perfusion needs urgent assessment before source confirmation.',
        'The linked pressure, pulse, symptom and output changes support a time-sensitive concern without proving a single cause.',
      ],
      [
        'Activate the local deterioration pathway and communicate the new trend while preparing prescribed care.',
        'Assessment and ordered care should not wait for every source investigation to finish.',
      ],
      'After team-directed care pressure improves, but output remains low.',
      [
        'The initial response is partial rather than proof of restored organ perfusion.',
        'Keep the persisting output and the full clinical response in the next review.',
      ],
      [
        c(
          'The responding clinician has not yet received the new output trend.',
          'This missing organ-related update affects reassessment.'
        ),
        c(
          'An urgent prescribed investigation remains uncollected without an agreed reason.',
          'This is an unresolved preparation gap under the stated urgent plan.'
        ),
        s(
          'Vascular access has been checked and documented as usable.',
          'This preparation step is complete.'
        ),
        s(
          'The next assessment time and escalation trigger are documented.',
          'An agreed follow-up plan is already in place.'
        ),
      ]
    ),
    p(
      'Kendall · 67',
      'Pressure is maintained while other clinical domains change.',
      [
        c(
          'The patient is newly confused.',
          'A new mental-state change may indicate acute systemic illness or another acute cause.'
        ),
        c(
          'RR rises to 28/min.',
          'The respiratory change adds to the deterioration pattern.'
        ),
        c(
          'Measured output falls below the earlier trend.',
          'The new organ-related observation remains important despite maintained pressure.'
        ),
        s(
          'Pressure remains 126/74.',
          'A normal-looking pressure does not establish that all organs are adequately perfused.'
        ),
      ],
      'The baseline cognition and low output are verified; the team is evaluating the current concern.',
      [
        'Maintained pressure does not exclude an important infection-related or other acute deterioration.',
        'The new cognition, respiratory and output changes need assessment together rather than being dismissed by one favorable measure.',
      ],
      [
        'Escalate the confirmed changes and the maintained-pressure context for prompt bedside assessment.',
        'The responder needs to understand the whole reason for concern rather than only a pressure threshold.',
      ],
      'Cognition improves after prescribed care, but RR and output have not returned toward baseline.',
      [
        'There is an observed cognitive benefit with continuing respiratory and organ-related concerns.',
        'Reassessment should preserve both the favorable response and what remains unresolved.',
      ],
      [
        c(
          'The current respiratory trend has not been shared with the team.',
          'The ongoing deterioration picture is incomplete without that update.'
        ),
        s(
          'The revised monitoring schedule has been acknowledged.',
          'This follow-up step has been agreed.'
        ),
        s(
          'The ordered investigations are underway.',
          'No new investigation-preparation gap is described.'
        ),
        c(
          'Persistent low output is absent from the current handoff.',
          'The continuing organ-related concern needs communication.'
        ),
      ]
    ),
    p(
      'Rory · 53',
      'The temperature responds to prescribed symptom treatment.',
      [
        s(
          'Temperature falls after an antipyretic.',
          'This is a symptom response rather than evidence of complete disease recovery.'
        ),
        c(
          'Pressure remains 88/54.',
          'The persistent low pressure remains part of the acute concern.'
        ),
        c(
          'The patient remains less engaged than at handoff.',
          'The cognitive response is unresolved.'
        ),
        c(
          'Output remains low on a verified record.',
          'The organ-related trend has not improved.'
        ),
      ],
      'The planned urgent review and prescribed treatment are available; source investigations have not yet confirmed a cause.',
      [
        'A lower temperature has not resolved the circulatory and organ-related concerns.',
        'The persistent findings must organize the response rather than the antipyretic effect alone.',
      ],
      [
        'Continue urgent reassessment and the prescribed plan, communicating what did and did not improve.',
        'The relevant distinction is symptom treatment versus the patient’s physiological response.',
      ],
      'Later the pressure rises, but confusion and low output persist.',
      [
        'The response remains mixed and needs further review.',
        'A second isolated improvement still does not establish full recovery across domains.',
      ],
      [
        c(
          'The continuing confusion has not been included in the reassessment request.',
          'A persisting acute mental-state change remains important to the review.'
        ),
        c(
          'A time-critical prescribed treatment remains unprepared.',
          'The urgent ordered plan still has an unresolved gap.'
        ),
        s(
          'The source sample has been collected and sent.',
          'This investigation step is already completed.'
        ),
        s(
          'The patient’s response to the antipyretic is documented.',
          'That documentation does not itself establish recovery, but the task is complete.'
        ),
      ]
    ),
    p(
      'Hayden · 76',
      'The patient has a low rather than high temperature during the infection assessment.',
      [
        c(
          'Temperature is 35.4°C with a new clinical change.',
          'A low temperature is not a reason to exclude significant systemic illness.'
        ),
        c(
          'The patient becomes newly confused.',
          'The acute change needs comparison with baseline.'
        ),
        c(
          'Pressure falls to 90/56.',
          'The circulation change adds to the concern.'
        ),
        s(
          'The earlier handoff was alert and stable.',
          'That information establishes the comparison point rather than current stability.'
        ),
      ],
      'The low temperature and other observations are confirmed; the cause is not yet established.',
      [
        'A serious acute deterioration remains a concern despite the absence of fever.',
        'Temperature alone cannot exclude infection-related illness; the new cognitive and circulation findings require assessment.',
      ],
      [
        'Escalate the verified whole pattern using the local suspected-sepsis and deterioration assessment pathways.',
        'The response should not depend on waiting for a fever or a confirmed organism.',
      ],
      'After prescribed care the patient feels warmer, but pressure and cognition remain changed.',
      [
        'A temperature-related benefit does not establish resolution of the acute concern.',
        'Keep reassessing the persisting circulation and cognitive domains with the treating team.',
      ],
      [
        c(
          'The pressure decline has not been communicated to the responder.',
          'The handoff is missing a current circulation concern.'
        ),
        s(
          'The temperature has been repeated reliably and documented.',
          'The verification task is completed.'
        ),
        c(
          'The new mental-state change is missing from the review request.',
          'The acute baseline-to-current change still needs to be shared.'
        ),
        s(
          'The next bedside reassessment has been agreed.',
          'A defined follow-up plan is already in place.'
        ),
      ]
    ),
    p(
      'Avery · 58',
      'This is the planned review after prescribed treatment for the suspected infection.',
      [
        s(
          'Pressure is returning toward the earlier baseline.',
          'The current circulation trend is improving.'
        ),
        s(
          'The patient is again alert and conversing normally.',
          'The cognitive response is favorable in the information shown.'
        ),
        s(
          'Measured output is increasing toward the earlier trend.',
          'The output response supports improvement in that domain.'
        ),
        s(
          'The team has reviewed an improving lactate trend.',
          'This additional information has been assessed alongside the patient.'
        ),
      ],
      'The team confirms a coordinated response and documents the continued treatment and monitoring schedule.',
      [
        'The combined findings support a response across the assessed domains.',
        'Concordant clinical and investigation trends are more informative than a single pressure reading, while the underlying illness still requires care.',
      ],
      [
        'Continue the reviewed plan and the specified reassessment schedule.',
        'The observed improvement supports planned follow-up rather than stopping treatment or inventing a new emergency from a resolved finding.',
      ],
      'The same pattern is sustained at the next agreed assessment.',
      [
        'The current improvement is supported by repeat assessment.',
        'Continue the prescribed monitoring and escalate a renewed adverse change rather than assuming that recurrence is impossible.',
      ],
      [
        s(
          'The current pressure, cognition and output have been shared with the team.',
          'The clinical response communication is complete.'
        ),
        s(
          'The prescribed treatment schedule has been reconciled.',
          'No new treatment-preparation gap is described.'
        ),
        s(
          'The next observation time and call-sooner triggers are documented.',
          'The follow-up plan is specified.'
        ),
        s(
          'The reviewed investigation trend is included in the handoff.',
          'The available result has already been incorporated into the review.'
        ),
      ]
    ),
    p(
      'Micah · 64',
      'Suspected infection is accompanied by a clear history of ongoing losses.',
      [
        c(
          'Vomiting and diarrhea continue with low intake.',
          'The measured losses are relevant possible contributors to circulating volume.'
        ),
        c(
          'Pressure declines and the patient is lightheaded.',
          'The current circulation and symptom trend needs assessment.'
        ),
        c(
          'Output falls below the earlier record.',
          'The organ-related change adds to the concern.'
        ),
        s(
          'The source of infection remains uncertain.',
          'Uncertainty about source does not exclude either infection or a volume-related contribution.'
        ),
      ],
      'The fluid balance record confirms losses, while the treating team is assessing infection and other causes.',
      [
        'Losses and an infection-related response may contribute together.',
        'The known losses do not establish a single cause or cancel the need to assess the suspected infection and organ response.',
      ],
      [
        'Communicate the losses, balance and current physiological trend for an individualized urgent plan.',
        'The clinician needs the combined picture rather than an automatic choice between dehydration and infection.',
      ],
      'After prescribed care pressure improves, but losses continue and the output trend is still low.',
      [
        'The ongoing losses and organ-related concern remain relevant despite the pressure response.',
        'The next assessment must account for what is still happening, not only the first intervention’s apparent benefit.',
      ],
      [
        c(
          'The ongoing losses have not been included in the updated fluid review.',
          'An active contributor is missing from the current plan.'
        ),
        c(
          'Persistent low output has not been acknowledged in the next handoff.',
          'The unresolved organ-related trend needs follow-up.'
        ),
        s(
          'The current prescribed treatment is prepared and available.',
          'This preparation step is completed.'
        ),
        s(
          'The team has agreed when to repeat observations.',
          'A monitoring schedule is already defined.'
        ),
      ]
    ),
    p(
      'Jamie · 60',
      'Clinical improvement and an investigation result appear discordant.',
      [
        s(
          'Pressure is returning toward baseline and peripheral warmth improves.',
          'These are favorable clinical circulation findings.'
        ),
        s(
          'The patient is more alert and measured output improves.',
          'The clinical response is favorable in these domains.'
        ),
        c(
          'Lactate remains elevated on the repeat result.',
          'The unresolved investigation trend needs review in context.'
        ),
        s(
          'The current clinical findings are documented reliably.',
          'The clinical improvement should not be erased simply because another domain remains unresolved.'
        ),
      ],
      'The treating team is reviewing the persistent lactate result and other possible contributors; no single explanation is yet confirmed.',
      [
        'The response is mixed and the unresolved result needs clinical interpretation.',
        'Lactate is not a stand-alone description of the whole response; neither dismiss it because the patient looks better nor infer that no clinical benefit occurred.',
      ],
      [
        'Promptly report the discordant clinical and investigation trends for reassessment.',
        'The team needs the actual pattern, timings and relevant context to interpret the persisting result and next plan.',
      ],
      'The team sets a repeat investigation and observation plan while continuing to assess the patient.',
      [
        'A defined reassessment plan is appropriate to the unresolved mixed response.',
        'Continue to communicate both clinical changes and investigation trends rather than treating one as a substitute for the other.',
      ],
      [
        c(
          'The repeat result has not reached the treating clinician.',
          'A persisting potentially important result needs direct communication.'
        ),
        s(
          'The team has reviewed the current pressure, cognition and output.',
          'The bedside response is already part of the assessment.'
        ),
        s(
          'A repeat investigation time and responsible clinician are documented.',
          'The follow-up loop is specified.'
        ),
        c(
          'New confusion develops before the planned repeat.',
          'A new clinical change must be reported sooner rather than waiting for the scheduled result.'
        ),
      ]
    ),
    p(
      'River · 55',
      'A surprising pressure value appears during an otherwise stable infection assessment.',
      [
        c(
          'The initial cuff reading is low with uncertain technique.',
          'The potentially important reading needs prompt verification.'
        ),
        s(
          'The patient is alert and denies new symptoms.',
          'No new cognitive or symptom decline is described.'
        ),
        s(
          'Pulse and measured output remain at handoff trends.',
          'No new adverse trend is described in these domains.'
        ),
        s(
          'Breathing remains comfortable without a new oxygen need.',
          'The respiratory assessment is unchanged.'
        ),
      ],
      'Appropriate repeat technique gives the earlier pressure range and the full patient assessment remains stable.',
      [
        'The verified reassessment supports a measurement discrepancy rather than established persistent pressure deterioration.',
        'The low value required assessment, but the corrected evidence changes the interpretation while the infection plan continues.',
      ],
      [
        'Document the discrepancy and reliable findings and continue the reviewed infection and monitoring plan.',
        'A corrected value is not proof that no infection exists, and an unreliable first number should not be treated as an established ongoing event.',
      ],
      'The reliable clinical pattern is sustained at the next assessment.',
      [
        'Current stability is supported while the underlying assessment continues.',
        'Maintain the plan and reassess any new reliable deterioration rather than relying on the original artifact or dismissing later changes.',
      ],
      [
        s(
          'The repeat measurements and technique are documented.',
          'The verification record is complete.'
        ),
        s(
          'The treating team has acknowledged the reliable reassessment.',
          'The communication loop is closed.'
        ),
        s(
          'The prescribed observations and investigation plan are defined.',
          'A follow-up plan is already specified.'
        ),
        c(
          'A later reliable pressure decline occurs with new confusion.',
          'This is new concordant clinical evidence that needs prompt assessment.'
        ),
      ]
    ),
    p(
      'Quincy · 62',
      'The source screen is incomplete when new symptoms develop.',
      [
        c(
          'Pressure falls to 88/52 with a new fast pulse.',
          'The current circulation change requires timely assessment.'
        ),
        c(
          'The patient becomes newly confused.',
          'The mental-state change adds an organ-related concern.'
        ),
        c(
          'Output is much lower than the earlier chart.',
          'The output trend adds to the whole deterioration picture.'
        ),
        s(
          'Culture results are not yet available.',
          'A pending culture does not establish current physiological safety.'
        ),
      ],
      'The findings are confirmed and the urgent team is available; the organism has not been identified.',
      [
        'The current deterioration needs urgent assessment while the cause and source remain under investigation.',
        'Clinical concern can be established from the trajectory before an organism or single cause is confirmed.',
      ],
      [
        'Use the local deterioration process and prepare the already prescribed urgent care while investigations continue.',
        'The response should address the current threat rather than require diagnostic certainty first.',
      ],
      'After initial care pressure improves but the patient remains confused.',
      [
        'A circulation measure has improved while the cognitive concern persists.',
        'The whole response still needs reassessment even when an early intervention has produced a measurable benefit.',
      ],
      [
        c(
          'The acute confusion has not yet been shared in the updated handoff.',
          'The responder needs the persisting mental-state change.'
        ),
        c(
          'An already prescribed urgent treatment remains deferred solely for culture confirmation.',
          'The pending test does not justify leaving the stated urgent prescription unprepared.'
        ),
        s(
          'The source samples have been sent and tracked.',
          'The investigation-preparation step is complete.'
        ),
        s(
          'The patient’s baseline and current values are recorded together.',
          'The comparison information is already available.'
        ),
      ]
    ),
  ],
  'the-temperature-can-mislead': [
    p(
      'Pat · 82',
      'The patient’s temperature remains 36.8°C during a new functional change.',
      [
        c(
          'The patient is newly disoriented compared with the verified alert baseline.',
          'The acute mental-state change matters independently of temperature.'
        ),
        c(
          'RR rises to 26/min.',
          'The new respiratory trend adds evidence of an acute change.'
        ),
        c(
          'Pressure falls to 100/60.',
          'The relative decline strengthens the whole assessment concern.'
        ),
        s(
          'There is no fever on the reliable repeat.',
          'A normal temperature does not exclude important acute illness.'
        ),
      ],
      'The care partner confirms that the current cognition and functional ability are new changes.',
      [
        'The verified baseline-to-current pattern needs prompt assessment despite no fever.',
        'The comparison is with the person’s usual function, not an assumption about age or temperature.',
      ],
      [
        'Give the responder the verified baseline, timing and current observations with an explicit review request.',
        'A specific handoff avoids vague labels such as simply being older or unsettled.',
      ],
      'After prescribed care, classify the next findings individually.',
      [
        'The response must be checked across cognition, breathing and circulation.',
        'A change in one domain does not establish the response in all the others.',
      ],
      [
        c(
          'The patient becomes harder to wake.',
          'The responsiveness trend is worsening.'
        ),
        s(
          'Temperature remains unchanged at 36.8°C.',
          'No new temperature change is described.'
        ),
        c(
          'Pressure falls further on a reliable repeat.',
          'The circulation trend needs prompt follow-up.'
        ),
        s(
          'The verified baseline has been directly shared with the team.',
          'The baseline communication task is complete.'
        ),
      ]
    ),
    p(
      'Sam · 78',
      'The next reliable temperature is below the previous range.',
      [
        c(
          'Temperature is 35.2°C with a new clinical change.',
          'A low temperature should not be treated as a reason to exclude significant illness.'
        ),
        c(
          'The patient is newly confused.',
          'The new cognition needs interpretation against baseline.'
        ),
        c(
          'RR rises with a pressure decline.',
          'The linked physiological changes add to the acute concern.'
        ),
        s(
          'There is no recorded high fever.',
          'Absence of fever does not negate the other changes.'
        ),
      ],
      'Repeat assessment confirms the findings; infection and other acute causes remain under consideration.',
      [
        'The low temperature and multisystem change warrant prompt assessment.',
        'Neither fever nor hypothermia alone establishes or excludes the cause; the trajectory organizes the immediate concern.',
      ],
      [
        'Escalate the full current pattern and the documented baseline rather than waiting for a raised temperature.',
        'The responder needs the reliable acute change and the uncertainty about its cause.',
      ],
      'As team-directed care proceeds, classify each subsequent observation.',
      [
        'Clinical recovery cannot be established from temperature correction alone.',
        'Continue comparing the patient’s cognition, respiratory and circulation response with baseline.',
      ],
      [
        s(
          'Temperature moves toward the earlier range after prescribed care.',
          'This is a response in one domain.'
        ),
        c(
          'New difficulty engaging the patient persists.',
          'The cognitive concern remains unresolved.'
        ),
        c(
          'The respiratory rate continues to rise.',
          'The ongoing respiratory trend needs prompt review.'
        ),
        s(
          'The team has the current pressure and temperature values.',
          'Those communication details have already been supplied.'
        ),
      ]
    ),
    p(
      'Taylor · 80',
      'The patient is assessed for a possible infection without a new functional decline.',
      [
        s(
          'Cognition matches the verified alert baseline.',
          'No new mental-state change is described.'
        ),
        s('RR remains 18/min.', 'There is no new respiratory-rate change.'),
        s(
          'Pressure remains 130/72.',
          'There is no new pressure decline in this row.'
        ),
        s(
          'Temperature remains 36.8°C.',
          'The normal temperature neither establishes nor excludes the infection being assessed.'
        ),
      ],
      'The care partner and repeat bedside assessment agree that function and observations remain unchanged.',
      [
        'The present data support a stable baseline assessment while the possible infection is investigated.',
        'Stability is supported by several unchanged domains, not by treating the normal temperature as proof that infection is absent.',
      ],
      [
        'Continue the ordered assessment and observation plan and communicate a genuinely new change.',
        'The information does not by itself establish an acute deterioration requiring an emergency response.',
      ],
      'At the next planned check, classify each observation separately.',
      [
        'Maintain a person-specific comparison and reassess any later departure from it.',
        'An earlier stable assessment does not make a later new cognitive or physiological change irrelevant.',
      ],
      [
        s(
          'Cognition remains at the verified baseline.',
          'No new change is shown.'
        ),
        s(
          'Pressure and breathing remain unchanged.',
          'There is no new adverse trend in this row.'
        ),
        s(
          'The agreed assessment plan is documented.',
          'A follow-up plan is already in place.'
        ),
        c(
          'A later check finds new disorientation with a reliable pressure decline.',
          'This would be a new concordant change needing prompt review.'
        ),
      ]
    ),
    p(
      'Casey · 85',
      'The first conversation is recorded as possible confusion.',
      [
        c(
          'Responses are initially inconsistent when the patient cannot hear the questions clearly.',
          'The apparent change needs careful verification rather than immediate labeling or dismissal.'
        ),
        s('RR remains 18/min.', 'No new respiratory change is described.'),
        s(
          'Pressure remains 130/72.',
          'There is no new circulation decline in this row.'
        ),
        s(
          'The care partner reports the patient normally uses a hearing aid.',
          'Communication needs are relevant context for a reliable cognitive assessment.'
        ),
      ],
      'With the usual hearing aid and an accessible conversation, the patient is oriented and the care partner confirms baseline cognition; the repeat physical assessment is unchanged.',
      [
        'The reassessment supports a communication-related discrepancy in the initial impression.',
        'A reliable person-specific assessment is needed before declaring an acute mental-state change; this does not mean future confusion can be ignored.',
      ],
      [
        'Document how communication was supported and share the verified baseline assessment.',
        'Preserve the initial concern and its reassessment transparently while continuing the ordered infection evaluation.',
      ],
      'During subsequent observations, classify the following updates.',
      [
        'Use accessible communication and the current physiological assessment together.',
        'A previous assessment problem does not exclude a later genuine acute change.',
      ],
      [
        s(
          'The patient remains oriented when questions are accessible.',
          'The reassessment continues to match baseline.'
        ),
        s(
          'Breathing and pressure remain at the documented trend.',
          'No new physical deterioration is described.'
        ),
        c(
          'Disorientation later persists despite accessible communication.',
          'That would be a new concern requiring assessment rather than automatic attribution to hearing.'
        ),
        s(
          'The hearing and communication needs are included in the handoff.',
          'The contextual communication task is complete.'
        ),
      ]
    ),
    p(
      'Alex · 76',
      'A raised temperature is the main new recorded finding.',
      [
        c(
          'Temperature is now 38.5°C.',
          'A new fever needs assessment in the current infection evaluation.'
        ),
        s(
          'The patient remains alert and oriented at baseline.',
          'No acute cognitive change is described.'
        ),
        s(
          'RR remains 18/min and breathing is comfortable.',
          'No new respiratory decline is described.'
        ),
        s(
          'Pressure and measured output remain maintained.',
          'No new circulation or output decline is described.'
        ),
      ],
      'The team’s infection assessment is underway; the repeat confirms maintained cognition, breathing and circulation.',
      [
        'The fever is relevant but does not alone establish the same organ-related deterioration as a multisystem change.',
        'Assess the current whole presentation rather than either dismissing the fever or treating temperature as the complete severity assessment.',
      ],
      [
        'Communicate the fever with the maintained baseline domains and follow the ordered assessment plan.',
        'The handoff should describe what has changed and what has not, with escalation if the trajectory worsens.',
      ],
      'After prescribed symptom care, classify each observation in the next assessment.',
      [
        'A temperature response and the rest of the patient’s response must be distinguished.',
        'Do not infer cure from symptom treatment, or erase stable clinical domains from the assessment.',
      ],
      [
        s(
          'Temperature falls after the prescribed antipyretic.',
          'This is an observed symptom response.'
        ),
        s(
          'The patient remains oriented with maintained pressure.',
          'These domains remain stable.'
        ),
        c(
          'New confusion develops despite the lower temperature.',
          'A new acute mental-state change still needs prompt review.'
        ),
        c(
          'A reliable repeat shows new tachypnea.',
          'The new breathing trend adds an acute concern.'
        ),
      ]
    ),
    p(
      'Jamie · 81',
      'The first reviewed intervention produces a mixed response.',
      [
        s(
          'The patient is more engaged than during the last assessment.',
          'This is a cognitive benefit, not proof that every domain has recovered.'
        ),
        c(
          'Pressure remains lower than the documented baseline.',
          'The unresolved circulation change remains important.'
        ),
        c(
          'RR remains 28/min.',
          'The respiratory trend has not returned toward baseline.'
        ),
        s(
          'Temperature is normal on repeat.',
          'A normal temperature does not resolve the other concerns.'
        ),
      ],
      'The care partner confirms cognition is improving, while repeated respiratory and pressure measurements remain changed.',
      [
        'The improvement is real but incomplete.',
        'Preserve the favorable cognitive response alongside the persisting respiratory and circulation findings.',
      ],
      [
        'Update the responder with the mixed response and a clear request for reassessment.',
        'The handoff should avoid both an all-clear and a claim that no treatment benefit occurred.',
      ],
      'During continued care, classify each follow-up finding.',
      [
        'The ongoing response must be assessed in each domain.',
        'A single improving sign cannot stand in for the whole reassessment.',
      ],
      [
        c(
          'Pressure declines further on a reliable repeat.',
          'The circulation trajectory is worsening.'
        ),
        s(
          'The care partner confirms cognition is closer to baseline.',
          'This is a supported benefit in that domain.'
        ),
        c(
          'RR increases further.',
          'The respiratory trajectory needs prompt follow-up.'
        ),
        s(
          'The next review time has been directly agreed with the team.',
          'The follow-up scheduling loop is complete.'
        ),
      ]
    ),
    p(
      'Drew · 79',
      'The care partner describes a change that is not explained by the normal temperature.',
      [
        c(
          'The patient cannot perform a familiar task they managed earlier.',
          'A new functional decline is meaningful relative to this patient’s baseline.'
        ),
        c(
          'There is new disorientation.',
          'The acute cognitive change needs assessment.'
        ),
        c(
          'Measured output is lower than the earlier trend.',
          'The new organ-related observation adds context.'
        ),
        s(
          'Temperature remains 36.8°C.',
          'The unchanged temperature does not exclude a serious acute cause.'
        ),
      ],
      'The care partner and chart corroborate the timing and the earlier usual function.',
      [
        'The verified acute cognitive and functional change deserves prompt assessment.',
        'The comparison should be person-specific rather than based on an age stereotype or a normal temperature.',
      ],
      [
        'Share the corroborated baseline, onset and current output trend with an explicit bedside review request.',
        'The concrete comparison is more useful than describing the patient only as older or unsettled.',
      ],
      'After prescribed care, classify each subsequent observation.',
      [
        'Reassessment needs to verify whether usual function and physiology are returning.',
        'Use the observed response, including what persists, rather than a reassuring temperature value alone.',
      ],
      [
        c(
          'The patient becomes more disoriented than during the last check.',
          'The cognition trend is worsening.'
        ),
        c(
          'Output remains low without an acknowledged reassessment plan.',
          'The persisting concern and missing follow-up need attention.'
        ),
        s(
          'The verified onset and baseline have been communicated.',
          'The baseline handoff is complete.'
        ),
        s(
          'Temperature remains unchanged.',
          'No new temperature change is described in this row.'
        ),
      ]
    ),
    p(
      'Robin · 77',
      'A brief period of rapid breathing follows mobilization.',
      [
        c(
          'RR rises immediately after walking and the patient reports being winded.',
          'The symptom and rate change should be reassessed in its activity context.'
        ),
        s(
          'The patient stays oriented and speaks normally after resting.',
          'No persistent cognitive decline is described.'
        ),
        s(
          'Pressure remains at the earlier trend.',
          'There is no new pressure decline in this row.'
        ),
        s(
          'Temperature remains unchanged.',
          'The unchanged temperature is background information rather than a complete assessment.'
        ),
      ],
      'After rest, RR returns to 18/min, breathing is comfortable and the reliable full assessment matches baseline.',
      [
        'The repeat supports resolution of the activity-related change at this assessment.',
        'The interpretation uses the response to rest and the whole reassessment; it does not establish that all possible illness has been excluded.',
      ],
      [
        'Document the episode and the reliable return to baseline and continue the reviewed plan.',
        'Use the actual transient course while remaining alert for persistent or recurrent changes.',
      ],
      'At later prescribed observations, classify each update individually.',
      [
        'A later persistent change would require a new assessment.',
        'Do not let a previously transient episode become a reason to dismiss subsequent deterioration.',
      ],
      [
        s(
          'RR remains 18/min with comfortable breathing at rest.',
          'The stated response is sustained.'
        ),
        s(
          'Cognition and pressure remain at baseline.',
          'No new adverse change is described.'
        ),
        c(
          'Breathlessness and tachypnea later persist despite rest.',
          'This is a different trajectory from the earlier transient episode.'
        ),
        c(
          'New confusion appears with that persistent respiratory change.',
          'The new combined pattern needs prompt review.'
        ),
      ]
    ),
    p(
      'Avery · 84',
      'Another quiet-looking temperature accompanies a new pressure and breathing trend.',
      [
        c(
          'Pressure falls to 92/54.',
          'The new circulation change needs assessment against baseline.'
        ),
        c(
          'RR rises to 30/min.',
          'The respiratory trend adds a second acute domain.'
        ),
        c(
          'The patient is newly less responsive.',
          'The altered responsiveness increases the current concern.'
        ),
        s(
          'Temperature remains 36.8°C.',
          'The absence of fever does not cancel the other changes.'
        ),
      ],
      'Reliable repeats confirm the pattern, while the cause and source remain under assessment.',
      [
        'There is a significant acute deterioration despite the normal temperature.',
        'The linked circulation, breathing and responsiveness changes determine the need for review while causes remain uncertain.',
      ],
      [
        'Use the immediate deterioration process and communicate the precise baseline-to-current comparison.',
        'A specific request should not wait for temperature to become abnormal or an infection source to be confirmed.',
      ],
      'After initial prescribed care, classify each next observation.',
      [
        'The response requires another whole-patient comparison.',
        'An intervention having been delivered does not establish that the physiological concern has resolved.',
      ],
      [
        c(
          'Pressure remains low with new cool skin.',
          'The circulation concern persists.'
        ),
        c(
          'RR remains above the last reviewed rate.',
          'The respiratory trend still needs attention.'
        ),
        s(
          'The team has the verified temperature and baseline function.',
          'Those contextual details are already communicated.'
        ),
        s(
          'The ordered investigations have been collected.',
          'This preparation step is complete in the information shown.'
        ),
      ]
    ),
  ],
}
