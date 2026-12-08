import type {
  CaseItem,
  CaseItemBase,
  CaseOption,
  ClinicalCase,
  PlanSlot,
} from '../clinical-case-types'
import { sepsisReassessmentCase } from './sepsis-reassessment'

type Choice = [text: string, rationale: string]
const choices = (values: Choice[]): CaseOption[] =>
  values.map(([text, rationale], i) => ({ id: 'abcde'[i]!, text, rationale }))
const one = (
  base: CaseItemBase,
  correct: string,
  values: Choice[]
): CaseItem => ({
  ...base,
  format: 'single',
  correct,
  options: choices(values),
})
const two = (
  base: CaseItemBase,
  correct: string[],
  values: Choice[]
): CaseItem => ({
  ...base,
  format: 'select-n',
  select: 2,
  correct,
  options: choices(values),
})
const slot = (
  id: string,
  label: string,
  values: Choice[],
  accepted: string[],
  rationale: string
): PlanSlot => ({ id, label, options: choices(values), accepted, rationale })

// Each task constructs ONE additional targeted bundle within a continuing complete
// team plan. Compatibility joins a clinical goal to evidence and a matching trigger.
const bundle = (
  base: CaseItemBase,
  actions: Choice[],
  measures: Choice[],
  contingencies: Choice[]
): CaseItem => {
  const offset = [...base.id].reduce(
    (sum, character) => sum + character.charCodeAt(0),
    0
  )
  const slots = [
    slot(
      'action',
      'Priority to address',
      actions,
      ['a', 'c'],
      'Persistent organ dysfunction and treatment complications both need attention. The selected priority requires direct reassessment while the rest of the team plan continues.'
    ),
    slot(
      'monitor',
      'What to reassess',
      measures,
      ['b', 'd'],
      'Pressure alone cannot show renal recovery, lung tolerance or local tissue safety. Reassess the clinical function threatened by the selected problem.'
    ),
    slot(
      'escalation',
      'When to escalate',
      contingencies,
      ['a', 'd'],
      'The trigger must detect worsening of the problem being followed. Escalating another concurrent problem does not cover a decline in this one.'
    ),
  ].map((entry, index) => {
    const start = (offset + index * 3) % entry.options.length
    return {
      ...entry,
      options: [
        ...entry.options.slice(start),
        ...entry.options.slice(0, start),
      ],
    }
  })
  return {
    ...base,
    format: 'plan',
    slots,
    links: [
      {
        id: 'goal-evidence',
        label: 'The measurement tests the selected clinical goal',
        leftSlot: 'action',
        rightSlot: 'monitor',
        pairs: [
          ['a', 'b'],
          ['c', 'd'],
        ],
        rationale:
          'Different problems require different observations: organ perfusion, respiratory tolerance, drainage and local infusion injury are not measured by the same finding.',
      },
      {
        id: 'evidence-trigger',
        label: 'The contingency responds to the measured concern',
        leftSlot: 'monitor',
        rightSlot: 'escalation',
        pairs: [
          ['b', 'a'],
          ['d', 'd'],
        ],
        rationale:
          'A new abnormality needs a response tied to its risk. Worsening oxygen need, for example, requires respiratory review even if pressure remains in range.',
      },
    ],
    examples: [
      ['action:a', 'monitor:b', 'escalation:a'],
      ['action:c', 'monitor:d', 'escalation:d'],
    ],
  }
}

const first: CaseItem[] = [
  one(
    {
      id: 'bloom-sepsis-v01-remember-perfusion',
      bloomLevel: 'remember',
      skill: 'recognize_cues',
      objective: 'Recall the meaning of tissue perfusion.',
      update:
        '09:00: Rowan remains alert at the current post-treatment baseline. The nurse reviews the purpose of the perfusion observations.',
      observations: [
        'BP is 96/60 mm Hg; SpO2 is 95% on 2 L/min.',
        'No additional fluid is running; the team is reviewing the next steps.',
      ],
      prompt:
        'During rounds, which statement best describes what the perfusion checks assess?',
      keyCues: [
        'Perfusion concerns blood flow to tissues.',
        'Oxygen saturation describes a different part of oxygen delivery.',
      ],
      reasoning:
        'Perfusion is blood flow through tissue circulation. Adequate oxygen delivery also depends on what the blood carries, so neither saturation nor pressure alone describes the entire process.',
      debrief:
        'Keep oxygenation and blood flow distinct when interpreting the response to resuscitation.',
    },
    'c',
    [
      [
        'How much oxygen the nasal cannula supplies',
        'This describes a treatment input. It does not establish whether enough blood is reaching the tissues.',
      ],
      [
        'How much of the hemoglobin is carrying oxygen',
        'That describes oxygen saturation. A satisfactory saturation can coexist with inadequate organ blood flow.',
      ],
      [
        'How well blood is flowing through the tissues',
        'This is the relevant concept. Its adequacy is inferred from several observations rather than one monitor value.',
      ],
      [
        'How much crystalloid has been given during resuscitation',
        'A treatment volume is an exposure, not a measure of the patient’s tissue perfusion or benefit from that exposure.',
      ],
    ]
  ),
  one(
    {
      id: 'bloom-sepsis-v01-remember-map',
      bloomLevel: 'remember',
      skill: 'recognize_cues',
      objective: 'Recall what mean arterial pressure represents.',
      update:
        '09:02: Rowan is unchanged. The nurse checks that MAP is used consistently in the handoff.',
      observations: [
        'The chart includes systolic, diastolic and mean arterial pressure.',
        'Mentation, refill and urine output are also followed.',
      ],
      prompt: 'The team is following MAP. What does that number represent?',
      keyCues: [
        'MAP is a pressure measurement.',
        'It does not directly measure organ flow.',
      ],
      reasoning:
        'MAP describes an average arterial pressure over the cardiac cycle. A pressure target helps guide treatment but does not by itself establish organ recovery.',
      debrief:
        'Know what a measurement represents before asking it to support a clinical conclusion.',
    },
    'a',
    [
      [
        'The average arterial pressure across the cardiac cycle',
        'This is the appropriate definition. Clinical perfusion and organ trends add information beyond the pressure measurement.',
      ],
      [
        'The amount of blood the ventricle ejects with each beat',
        'That describes stroke volume. Confusing volume with pressure can distort interpretation of a resuscitation response.',
      ],
      [
        'The amount of oxygen the tissues remove from the blood',
        'Oxygen extraction is a separate physiologic concept. MAP does not directly quantify extraction.',
      ],
      [
        'The ventricular filling pressure used to judge the next fluid dose',
        'MAP is not a filling-pressure measure or a direct tolerance test. An acceptable MAP cannot establish that more fluid is safe.',
      ],
    ]
  ),
  one(
    {
      id: 'bloom-sepsis-v01-understand-flow',
      bloomLevel: 'understand',
      skill: 'analyze_cues',
      objective: 'Explain why saturation and perfusion can move independently.',
      update:
        '09:05: SpO2 remains 95% on 2 L/min. Rowan is alert while the nurse reviews why perfusion observations are still needed.',
      observations: [
        'Supplemental oxygen maintains saturation.',
        'The patient has recently needed circulatory treatment for infection.',
      ],
      prompt:
        'A colleague says the saturation is reassuring. Why are the perfusion checks still needed?',
      keyCues: [
        'Saturation describes carriage rather than the amount of blood reaching an organ.',
        'Delivery depends on both oxygen content and flow.',
      ],
      reasoning:
        'Well-oxygenated blood can still reach tissues in an inadequate amount. Circulation, organ function and the trajectory must be assessed alongside oxygenation.',
      debrief:
        'Connect the monitor value to the physiologic question it cannot directly answer.',
    },
    'd',
    [
      [
        'The main uncertainty is whether infection has made the saturation unreliable',
        'Measurement quality should be checked, but a reliable saturation still does not measure organ blood flow. The key limitation is the physiologic information it provides.',
      ],
      [
        'The oxygen has corrected delivery enough to make refill a lower priority',
        'Supplemental oxygen may improve blood oxygenation without restoring blood flow. Refill remains useful alongside pressure, cognition and urine trends.',
      ],
      [
        'The saturation argues against delivery problems until lactate rises further',
        'An adequate saturation cannot exclude low flow. Bedside signs of poor perfusion require attention without waiting for a higher lactate.',
      ],
      [
        'The blood may be well oxygenated while too little reaches the organs',
        'This identifies the relevant limitation and explains why mentation, refill, pressure, urine and other trends remain necessary.',
      ],
    ]
  ),
  one(
    {
      id: 'bloom-sepsis-v01-understand-tolerance',
      bloomLevel: 'understand',
      skill: 'analyze_cues',
      objective:
        'Explain the difference between fluid responsiveness and tolerance.',
      update:
        '09:08: No further fluid is running. The team is considering Rowan’s reduced cardiac and renal reserve.',
      observations: [
        'An intervention can improve forward flow while also increasing congestion.',
        'Any further intervention requires reassessment of benefit and respiratory effects.',
      ],
      prompt:
        'The team asks whether more fluid would help and whether it would be tolerated. Which explanation is most accurate?',
      keyCues: [
        'Responsiveness concerns a flow response.',
        'Tolerance concerns risk and observed harm.',
      ],
      reasoning:
        'A possible increase in flow does not establish a safe cumulative fluid strategy. A patient may transiently respond to preload yet develop harmful respiratory effects.',
      debrief:
        'Link a test supporting possible benefit to separate checks for treatment-related harm.',
    },
    'b',
    [
      [
        'A rising urine output shows a flow response, while a falling temperature shows that the fluid is tolerated',
        'Urine output can lag or reflect kidney injury, and temperature does not measure congestion. Direct flow and respiratory reassessment are needed.',
      ],
      [
        'Fluid may increase blood flow, yet still add enough lung water to cause harm',
        'This supports a conditional plan: assess possible benefit, observe tolerance and revise the next intervention from the response.',
      ],
      [
        'With heart failure, a positive flow response is the best evidence that another increment is safe',
        'A positive flow response does not establish a safe pulmonary filling pressure or adequate tolerance. Limited cardiac reserve can permit a short-lived benefit alongside worsening congestion.',
      ],
      [
        'Finishing the prescribed increment gives the clearest comparison before judging respiratory tolerance',
        'Respiratory harm may appear during administration. Waiting for the whole volume can continue an intervention after its safety limits are met.',
      ],
    ]
  ),
  one(
    {
      id: 'bloom-sepsis-v01-apply-review',
      bloomLevel: 'apply',
      skill: 'take_action',
      objective:
        'Apply escalation to simultaneous perfusion and breathing deterioration.',
      update:
        '09:20: Rowan is slower to answer and more breathless. BP is 82/46 (MAP 58), refill 4 seconds and RR 30/min. SpO2 is 91% on 4 L/min with new basal crackles. The local pathway calls for immediate bedside review of this change.',
      observations: [
        'No further fluid increment is running.',
        'Rapid response support is available; antimicrobial treatment continues.',
      ],
      prompt:
        'What should the nurse do now while the team revises Rowan’s care?',
      keyCues: [
        'Circulation and breathing have both worsened.',
        'The next fluid decision needs current review.',
      ],
      reasoning:
        'Slowed answers and low pressure suggest impaired organ blood flow, while new crackles and rising oxygen need suggest respiratory compromise. Urgent bedside support is needed to reassess both before selecting the next treatment.',
      debrief:
        'Communicate both the intended treatment benefit and possible harm that now need reassessment.',
    },
    'a',
    [
      [
        'Call for immediate bedside review and report the circulation and breathing changes together',
        'This addresses both current threats and supports a revised plan. Support and observations continue during review.',
      ],
      [
        'Ask to continue the next fluid increment to restore MAP before reviewing the lungs',
        'Low pressure matters, but new respiratory findings change the balance. The old plan does not authorize automatic fluid after new intolerance.',
      ],
      [
        'Ask to prioritize diuresis for the new crackles before revisiting the low pressure',
        'Congestion needs assessment, but hypotension and altered mentation remain. A lung-only strategy can miss ongoing circulatory risk.',
      ],
      [
        'Repeat lactate first to distinguish worsening shock from the earlier low baseline pressure',
        'Current bedside findings already warrant review. Laboratory reassessment can contribute without becoming a prerequisite for help.',
      ],
    ]
  ),
  two(
    {
      id: 'bloom-sepsis-v01-apply-recheck',
      bloomLevel: 'apply',
      skill: 'take_action',
      objective:
        'Apply a paired benefit-and-harm reassessment while care is revised.',
      update:
        '09:23: The clinician and respiratory therapist arrive. They request repeat observations while reviewing the hemodynamic plan.',
      observations: [
        'Urine output is 6 mL in 20 minutes through a patent catheter.',
        'Lactate is 4.2 mmol/L; oxygen requirement has increased.',
      ],
      prompt:
        'Which TWO reassessments will best help the team judge circulation and fluid tolerance?',
      keyCues: [
        'Pressure alone does not represent organ perfusion.',
        'Respiratory support has increased.',
      ],
      reasoning:
        'Cognition, refill, pressure and verified urine help follow organ blood flow. Breathing effort, lung findings and oxygen need show whether treatment is adding respiratory harm; one domain can improve while the other worsens.',
      debrief:
        'Reassessment includes the desired benefit and the safety limit, not just exposure or completion.',
    },
    ['b', 'd'],
    [
      [
        'Compare the temperature trend with antipyretic timing to judge the immediate circulatory response',
        'Temperature remains relevant but does not directly show whether the current hypotension and cognitive change are resolving.',
      ],
      [
        'Repeat mentation, refill and pressure while confirming the urine trend',
        'These current observations complement one another and help identify a changing organ-perfusion trajectory.',
      ],
      [
        'Use the admission ejection fraction to estimate the current forward-flow response',
        'The historical value informs reserve but does not directly measure today’s circulation or response to intervention.',
      ],
      [
        'Compare breathing effort, lung findings and oxygen need with the earlier assessment',
        'The comparison makes respiratory harm visible. A maintained saturation on more support does not establish recovery.',
      ],
      [
        'Use the time since antimicrobial completion to decide whether circulation should have recovered',
        'Timely treatment matters, but an infusion timestamp does not demonstrate restoration of perfusion or tolerance.',
      ],
    ]
  ),
  {
    id: 'bloom-sepsis-v01-analyze-pattern',
    bloomLevel: 'analyze',
    skill: 'analyze_cues',
    format: 'matrix',
    objective:
      'Separate evidence of impaired perfusion, respiratory intolerance and chronic vulnerability.',
    update:
      '09:26: Rowan remains under bedside support while the team compares the current findings with the initial response.',
    observations: [
      'MAP 58 with slowed answers and refill of 4 seconds.',
      'New crackles and increased oxygen need follow the earlier fluid exposure.',
    ],
    prompt:
      'Determine how each finding contributes to the team’s assessment of Rowan’s change.',
    keyCues: [
      'Current organ signs and respiratory changes describe different concerns.',
      'History modifies risk without proving the current mechanism.',
    ],
    reasoning:
      'Organizing the evidence prevents a forced choice between poor perfusion and congestion. Both may be present, and chronic disease alone cannot establish the current state.',
    debrief:
      'Keep concurrent problems visible instead of making one abnormality explain away another.',
    columns: [
      { id: 'flow', text: 'Supports current impaired perfusion' },
      { id: 'lung', text: 'Supports current respiratory intolerance' },
      { id: 'reserve', text: 'Provides baseline risk information' },
    ],
    rows: [
      {
        id: 'brain',
        text: 'New slowed answers, falling MAP and prolonged refill',
        correct: 'flow',
        rationale:
          'The converging current changes suggest a perfusion threat. They require reassessment without independently proving its mechanism.',
      },
      {
        id: 'oxygen',
        text: 'New crackles with increased oxygen requirement',
        correct: 'lung',
        rationale:
          'The new respiratory pattern raises concern about tolerance. It does not independently explain the cause of the low pressure.',
      },
      {
        id: 'history',
        text: 'LVEF 35% and kidney disease before this illness',
        correct: 'reserve',
        rationale:
          'These conditions reduce reserve and affect treatment risk, but are not measurements of present flow or proof that new changes are chronic.',
      },
    ],
  },
  one(
    {
      id: 'bloom-sepsis-v01-analyze-priority',
      bloomLevel: 'analyze',
      skill: 'prioritize_hypotheses',
      objective:
        'Integrate shock signs with an observed limit to further preload benefit.',
      update:
        '09:30: A clinician-measured passive leg raise produces a 3% stroke-volume increase. The local protocol does not interpret this as a meaningful flow response. Rowan remains breathless with MAP 58.',
      observations: [
        'Low urine output persists.',
        'The team is considering ordered vasoactive support in a monitored setting.',
      ],
      prompt: 'Which explanation best guides the next treatment discussion?',
      keyCues: [
        'The current dynamic result does not support meaningful preload benefit.',
        'Respiratory intolerance and hypoperfusion coexist.',
      ],
      reasoning:
        'The evidence weakens an automatic-more-fluid strategy without establishing that fluid removal alone would restore circulation. A coordinated support plan and mechanism assessment are needed.',
      debrief:
        'A useful synthesis names the current problem and the observed limit to a proposed solution.',
    },
    'c',
    [
      [
        'Persistent oliguria favors an underfilled circulation despite the small measured leg-raise response',
        'Oliguria may reflect several mechanisms, including injury and reduced reserve. The current dynamic result and respiratory harm do not support making underfilling the leading explanation for another increment.',
      ],
      [
        'The new crackles favor isolated cardiac pump failure over an ongoing distributive component',
        'Cardiac dysfunction may contribute and deserves assessment, but crackles do not establish an isolated pump mechanism. Infection-related vasodilation and other contributors remain possible.',
      ],
      [
        'Persistent hypoperfusion needs a revised support plan with little current evidence for further fluid benefit',
        'This integrates dynamic assessment and observed harm while retaining urgency. The authorized team determines vasoactive, cardiac and other management.',
      ],
      [
        'The old ejection fraction should outweigh the present dynamic result when estimating current circulatory benefit',
        'The old result informs reserve, while the present maneuver adds time-specific evidence about preload benefit. The assessment should integrate both rather than give the historical measure overriding weight.',
      ],
    ]
  ),
  one(
    {
      id: 'bloom-sepsis-v01-evaluate-pressure',
      bloomLevel: 'evaluate',
      skill: 'evaluate_outcomes',
      objective:
        'Judge whether achieving a pressure goal establishes organ recovery.',
      update:
        '10:15: Ordered norepinephrine is running with policy-required monitoring. MAP is 68 within its ordered range. Rowan is more alert and refill is 3 seconds, but urine is 9 mL over the last hour.',
      observations: [
        'Lactate falls from 4.2 to 3.4 mmol/L.',
        'Oxygen remains 4 L/min with crackles.',
      ],
      prompt:
        'What should the nurse tell the team about Rowan’s response so far?',
      keyCues: [
        'Several perfusion measures improve incompletely.',
        'Renal and respiratory concerns remain unresolved.',
      ],
      reasoning:
        'Pressure and favorable trends show some benefit. Persistent oliguria and respiratory support needs prevent a conclusion of complete recovery and require continued investigation.',
      debrief:
        'Describe the benefit achieved and the important problem still unresolved.',
    },
    'b',
    [
      [
        'The improved pressure and lactate favor assigning the remaining oliguria to established kidney disease',
        'Chronic disease may contribute, but the acute urine change still needs evaluation. Pressure and lactate improvement do not establish a chronic explanation or exclude ongoing injury.',
      ],
      [
        'The plan shows partial improvement with continued renal and respiratory reassessment needed',
        'This preserves the achieved benefit and the unresolved risks. It does not treat one target as proof of complete organ recovery.',
      ],
      [
        'Persistent oliguria gives a further fluid trial more diagnostic value than continuing the current response assessment',
        'The previous limited flow response and respiratory harm remain relevant. Oliguria needs contextual assessment rather than privileging a repeat fluid challenge over the multidomain evidence.',
      ],
      [
        'The respiratory requirement is best assigned to pneumonia while perfusion trends determine further fluid decisions',
        'Pneumonia remains relevant, but the oxygen increase and new crackles after fluid also require tolerance assessment. Separating those findings from the next fluid decision overlooks observed harm.',
      ],
    ]
  ),
  {
    id: 'bloom-sepsis-v01-evaluate-stop-rule',
    bloomLevel: 'evaluate',
    skill: 'evaluate_outcomes',
    format: 'matrix',
    objective: 'Critique a treatment rule using observed benefit and harm.',
    update:
      '10:20: A proposed note says, “Repeat fluid whenever urine stays low; stop once MAP reaches target.” The clinician asks whether its reasoning fits Rowan’s response.',
    observations: [
      'The dynamic assessment showed little flow response.',
      'Breathing worsened after fluid exposure; MAP now meets its ordered range.',
    ],
    prompt:
      'Which statements about the proposed fluid plan are supported by Rowan’s response?',
    keyCues: [
      'Both benefit and harm have been assessed.',
      'Urine output alone cannot determine the next fluid decision.',
    ],
    reasoning:
      'Low urine output can persist from renal injury despite improved pressure. Rowan’s limited flow response and worsening breathing mean oliguria alone cannot justify another fluid increment; both benefit and respiratory tolerance need reassessment.',
    debrief:
      'A plan should remain conditional when new evidence changes the benefit-to-harm balance.',
    columns: [
      { id: 'yes', text: 'Supported' },
      { id: 'no', text: 'Not supported' },
    ],
    rows: [
      {
        id: 'urine',
        text: 'At the improved MAP, the persistent low urine favors remaining preload deficit over acute renal injury',
        correct: 'no',
        rationale:
          'The current urine finding does not discriminate those mechanisms. Prior limited flow response, respiratory intolerance and renal vulnerability require a fresh assessment rather than favoring preload deficit from this trend.',
      },
      {
        id: 'trial',
        text: 'The limited dynamic response and new oxygen requirement warrant reviewing benefit and respiratory safety before another fluid decision',
        correct: 'yes',
        rationale:
          'Responsiveness and tolerance change over time. A future authorized trial needs a purpose, reassessment and harm limits rather than automatic repetition.',
      },
      {
        id: 'map',
        text: 'The improving mentation and lactate make chronic kidney disease the most useful explanation for the residual oliguria',
        correct: 'no',
        rationale:
          'These favorable trends show benefit but do not establish why urine remains low. The change from baseline, current renal function, drainage and medication context still require assessment.',
      },
    ],
  },
  bundle(
    {
      id: 'bloom-sepsis-v01-create-followup',
      bloomLevel: 'create',
      skill: 'generate_solutions',
      objective:
        'Construct a goal-linked bundle for one unresolved resuscitation concern.',
      update:
        '10:25: All standing sepsis, respiratory and infusion care continues. The clinician asks you to add one focused follow-up bundle for either persistent organ-perfusion concern or respiratory intolerance. Both need a goal, evidence and a contingency.',
      observations: [
        'MAP 68 on ordered support; refill 3 seconds; urine remains low.',
        'SpO2 95% on 4 L/min with crackles; no more fluid is currently ordered.',
      ],
      prompt:
        'Choose a priority, reassessment and escalation plan for one remaining concern.',
      keyCues: [
        'Improved pressure has not established organ recovery.',
        'Respiratory support remains above baseline.',
      ],
      reasoning:
        'Improved MAP does not establish renal recovery or resolve increased lung water. Continuing perfusion and respiratory checks remains necessary; each focused plan needs direct evidence and a trigger for renewed deterioration.',
      debrief:
        'Supported construction checks whether goals, measurements and contingencies form a coherent product; it is not a validated creativity assessment.',
    },
    [
      [
        'Coordinate review of continuing organ-perfusion adequacy despite the improved pressure',
        'Persistent oliguria and incomplete refill recovery justify this focus without assuming that an acceptable MAP guarantees recovery.',
      ],
      [
        'Prioritize a prescribed preload trial for residual oliguria because pressure has improved under support',
        'Improved pressure does not establish renewed fluid responsiveness or tolerance. The prior limited flow response and respiratory harm require a current assessment before another trial.',
      ],
      [
        'Coordinate review of respiratory tolerance while the existing circulatory plan continues',
        'Continuing oxygen requirement and crackles justify this complementary goal without abandoning the concurrent perfusion plan.',
      ],
      [
        'Prioritize lactate normalization before revisiting the increased respiratory support requirement',
        'Lactate contributes to response assessment, but respiratory deterioration can occur while a laboratory trend improves. One domain must not become a prerequisite for reviewing the other.',
      ],
    ],
    [
      [
        'Compare MAP and administered fluid volume to infer whether the remaining oliguria is fluid responsive',
        'Pressure and exposure do not directly establish a new flow response. The current organ findings and observed intolerance require more than this comparison.',
      ],
      [
        'Compare mentation, refill, verified urine, pressure and the scheduled lactate trend',
        'This tests the organ-perfusion goal through several complementary measures rather than pressure alone.',
      ],
      [
        'Use improving MAP and falling lactate as evidence that the respiratory tolerance margin is recovering',
        'These favorable circulatory trends do not show whether oxygen need, work of breathing or lung findings are improving. Tolerance needs direct respiratory evidence.',
      ],
      [
        'Compare oxygen requirement, breathing effort, lung findings and supported saturation',
        'These observations test respiratory tolerance. A maintained saturation on greater support is not equivalent to recovery.',
      ],
    ],
    [
      [
        'Report renewed cognitive slowing, prolonged refill or worsening verified oliguria even when MAP remains in range',
        'This closes the organ-perfusion loop rather than letting a pressure target mask renewed or persistent organ concern.',
      ],
      [
        'Request another fluid increment if urine and lactate lag despite maintaining the MAP goal',
        'Two unresolved measures do not establish a fluid-responsive cause. The limited dynamic response and recent respiratory harm still need to inform the next authorized intervention.',
      ],
      [
        'Use a further MAP fall as the main trigger to reopen the plan while pressure remains within range',
        'Organ perfusion or respiratory tolerance can worsen despite an in-range pressure. A MAP-only trigger would miss important changes in the domain selected for this bundle.',
      ],
      [
        'Seek immediate respiratory and hemodynamic review for rising oxygen need or breathing effort',
        'This closes a respiratory-tolerance loop and retains circulation context; extra oxygen does not itself resolve the cause.',
      ],
    ]
  ),
  bundle(
    {
      id: 'bloom-sepsis-v01-create-access',
      bloomLevel: 'create',
      skill: 'generate_solutions',
      objective:
        'Adapt the plan to a suspected peripheral infusion-site complication.',
      update:
        '10:35: Rowan reports pain at the peripheral norepinephrine site; skin is pale and cool. The nurse stops use under policy, does not flush and calls the team immediately. The clinician establishes verified alternative access and an ordered continuity plan. Add one bundle for either local injury or circulatory transition; the team manages both.',
      observations: [
        'The institutional extravasation pathway is active.',
        'MAP is 63 during transition; access and vasoactive treatment remain clinician directed.',
      ],
      prompt:
        'Choose the immediate priority, reassessment and escalation plan for the new infusion problem.',
      keyCues: [
        'The original access cannot be assumed safe.',
        'Local tissue risk and interruption of pressure support are separate concerns.',
      ],
      reasoning:
        'Norepinephrine outside the vein can cause intense local vasoconstriction and tissue ischemia. Interruption of effective delivery can also reduce pressure support, so the team must assess local injury and systemic perfusion during the access transition.',
      debrief:
        'Revise observations when the risk changes, rather than carrying forward a monitoring set that cannot assess the new complication.',
    },
    [
      [
        'Support the local extravasation assessment without further use or flushing of the suspect site',
        'This addresses tissue risk while the authorized pathway directs catheter handling and any prescribed site treatment.',
      ],
      [
        'Use blood return from the suspect cannula as reassurance to continue through it until new access is ready',
        'Blood return does not reliably exclude local leakage or vasoconstriction-related tissue injury. Pain, pallor and cool skin still require the active pathway and a verified safe route.',
      ],
      [
        'Support the ordered transition to verified access and assess the circulatory response',
        'This addresses continuity without independently changing the dose or assuming that a new line alone restores perfusion.',
      ],
      [
        'Make central-access completion the first review point for the site and circulatory effects of the interruption',
        'Central access may be part of the plan, but the site and current perfusion need review during the transition. A later procedure cannot define the first assessment of an active complication.',
      ],
    ],
    [
      [
        'Compare the pump-recorded dose with the cumulative fluid input to estimate how much drug reached the circulation',
        'Pump delivery and input records describe what left the system, not whether the drug entered the circulation. Local assessment, route verification and the patient response remain necessary.',
      ],
      [
        'Document site pain, color, temperature and the affected area under the pathway',
        'These observations directly assess local injury and provide a reference for detecting progression after stopping the suspect infusion.',
      ],
      [
        'Use restoration of the MAP goal as confirmation that the replacement access is safely intravascular',
        'A pressure response does not establish line placement or continued site safety. The route needs policy-required verification and observation alongside the hemodynamic response.',
      ],
      [
        'Trend pressure, mentation and refill across the ordered transition and verify the new route under policy',
        'This tests circulatory continuity and verifies the access assumption on which the current support depends.',
      ],
    ],
    [
      [
        'Escalate spreading pallor, persistent pain or worsening local findings for immediate pathway review',
        'This closes the local tissue-risk loop so the authorized team can assess progression and treatment promptly.',
      ],
      [
        'Use extension beyond the marked pallor as the threshold for reopening local injury review',
        'Progression in area matters, but persistent pain, coolness or other local change can also require reassessment. An area-only trigger misses clinically important evolution within the marked region.',
      ],
      [
        'Use continued MAP stability to defer renewed site review until the next routine observation round',
        'A stable pressure cannot show that local tissue risk is resolving. New or persistent site findings need their own prompt review even when circulation appears supported.',
      ],
      [
        'Report pressure below the ordered range or renewed perfusion decline promptly during the transition',
        'This closes the continuity loop and avoids assuming that replacement access alone establishes an adequate response.',
      ],
    ]
  ),
]

const second: CaseItem[] = [
  one(
    {
      id: 'bloom-sepsis-v02-remember-oliguria',
      bloomLevel: 'remember',
      skill: 'recognize_cues',
      objective: 'Recall the meaning of oliguria without assigning its cause.',
      update:
        '11:00: Dana remains oriented at the post-treatment baseline. The nurse reviews fluid-chart terminology.',
      observations: [
        'The chart includes hourly urine and cumulative fluid balance.',
        'The team has not assigned one mechanism to a later low-output trend.',
      ],
      prompt:
        'During handoff, the team describes oliguria. What does that finding tell us?',
      keyCues: [
        'The term describes reduced urine output.',
        'It does not identify one mechanism.',
      ],
      reasoning:
        'Oliguria is a descriptive low-output finding. Perfusion, renal injury, drainage and measurement factors require assessment before its cause or next treatment can be established.',
      debrief:
        'Keep a finding separate from the diagnosis or intervention it does not yet establish.',
    },
    'd',
    [
      [
        'Creatinine has risen above the patient’s baseline',
        'Creatinine contributes to kidney assessment, but oliguria refers to urine output. One does not supply a complete explanation for the other.',
      ],
      [
        'A catheter problem is preventing urine collection',
        'Obstruction is one possible explanation for low recorded output, not the definition of every low-output state.',
      ],
      [
        'Circulating volume is low enough to require crystalloid',
        'Low output does not establish that mechanism or authorize a fluid intervention. This turns a finding into an unproven diagnosis and treatment.',
      ],
      [
        'Urine output is low, but its cause still needs assessment',
        'This is the descriptive meaning. The current trajectory, circulation, drainage and kidney function still need assessment.',
      ],
    ]
  ),
  one(
    {
      id: 'bloom-sepsis-v02-remember-stroke-volume',
      bloomLevel: 'remember',
      skill: 'recognize_cues',
      objective: 'Recall what stroke volume measures.',
      update:
        '11:03: Dana is unchanged. The clinician is preparing flow-monitoring equipment that may help assess later resuscitation decisions.',
      observations: [
        'The equipment can report stroke volume.',
        'No fluid trial is currently running.',
      ],
      prompt:
        'The clinician is measuring stroke volume. What does that measurement describe?',
      keyCues: [
        'Stroke volume is a per-beat volume.',
        'It differs from pressure, ejection fraction and per-minute flow.',
      ],
      reasoning:
        'Stroke volume is blood ejected by a ventricle in one beat. It can help assess a dynamic flow response, but its definition does not establish tolerance of additional fluid.',
      debrief:
        'Know the measured variable before interpreting a response derived from it.',
    },
    'b',
    [
      [
        'The average arterial pressure during a cardiac cycle',
        'That describes mean arterial pressure, not the amount ejected per beat. Pressure and flow are related but distinct.',
      ],
      [
        'The volume ejected by a ventricle with each beat',
        'This is stroke volume. A change during a maneuver can provide useful flow-response information when measured reliably.',
      ],
      [
        'The proportion of end-diastolic ventricular volume ejected',
        'That describes ejection fraction rather than the absolute volume ejected with each beat.',
      ],
      [
        'The total volume ejected by a ventricle each minute',
        'That describes cardiac output. Stroke volume contributes to output together with heart rate.',
      ],
    ]
  ),
  one(
    {
      id: 'bloom-sepsis-v02-understand-ef',
      bloomLevel: 'understand',
      skill: 'analyze_cues',
      objective:
        'Explain why preserved ejection fraction does not establish unlimited fluid tolerance.',
      update:
        '11:05: Dana’s LVEF is 60% with diastolic dysfunction. No new crackles are present.',
      observations: [
        'Ejection fraction describes one aspect of ventricular function.',
        'Filling properties and congestion risk are not captured by that number alone.',
      ],
      prompt:
        'Why does Dana still need a fluid-tolerance assessment despite the preserved ejection fraction?',
      keyCues: [
        'Diastolic dysfunction affects filling.',
        'An earlier ejection fraction is not a current congestion test.',
      ],
      reasoning:
        'Preserved systolic ejection fraction does not establish normal filling pressure or unlimited reserve. Current respiratory and circulatory observations remain essential during treatment.',
      debrief:
        'Understand the boundary of a familiar cardiac measure before using it as reassurance.',
    },
    'a',
    [
      [
        'The ventricle may eject a normal fraction but still fill at pressures that promote congestion',
        'This explains why intolerance can occur despite a preserved fraction. The current response and respiratory effects still need assessment.',
      ],
      [
        'Impaired filling makes a measured increase in flow less relevant to the next fluid decision',
        'A current flow response remains relevant, but it answers a different question from pulmonary tolerance. Impaired filling can allow a response and a narrow margin before congestion.',
      ],
      [
        'The preserved fraction favors completing the planned volume before repeating the lung examination',
        'The measure does not supply an individualized safe dose or hourly volume. The current benefit and harm need reassessment.',
      ],
      [
        'The preserved fraction makes pneumonia a better initial explanation for new oxygen need during fluid',
        'New oxygen need and breathing changes matter across cardiac phenotypes. A preserved fraction does not erase respiratory risk.',
      ],
    ]
  ),
  one(
    {
      id: 'bloom-sepsis-v02-understand-renal',
      bloomLevel: 'understand',
      skill: 'analyze_cues',
      objective:
        'Explain how chronic kidney disease changes interpretation without explaining away an acute rise.',
      update:
        '11:08: Dana is stable. Baseline creatinine is 1.6 mg/dL; the admission result is 2.2 mg/dL.',
      observations: [
        'The current result differs from baseline.',
        'Urine and perfusion observations remain part of care.',
      ],
      prompt:
        'How should the team interpret the creatinine rise in a patient with known kidney disease?',
      keyCues: [
        'Kidney reserve was already reduced.',
        'The present result still represents a change.',
      ],
      reasoning:
        'Chronic disease affects reserve and interpretation but does not automatically explain a new increase. Perfusion, renal injury, drainage, medicines and timing remain relevant.',
      debrief:
        'Use the baseline to recognize change rather than using a chronic diagnosis to erase it.',
    },
    'c',
    [
      [
        'The known kidney disease makes the increase more likely to reflect the chronic baseline',
        'A chronic diagnosis does not establish the cause of a new rise or make output monitoring irrelevant. The current trajectory still matters.',
      ],
      [
        'The reduced renal reserve makes another fluid increment the most useful next renal assessment',
        'This result does not identify a fluid-responsive mechanism. Additional fluid may harm a patient with limited tolerance.',
      ],
      [
        'The kidneys have less reserve, but the acute change from baseline still needs investigation',
        'This preserves both baseline vulnerability and acute change without choosing one mechanism before current evidence is assessed.',
      ],
      [
        'The creatinine should guide the immediate circulation decision ahead of the bedside changes',
        'Chemistry contributes to organ assessment but may lag and has several determinants. It cannot replace current bedside assessment.',
      ],
    ]
  ),
  one(
    {
      id: 'bloom-sepsis-v02-apply-deterioration',
      bloomLevel: 'apply',
      skill: 'take_action',
      objective:
        'Apply the deterioration pathway to new organ-perfusion concerns.',
      update:
        '11:30: Dana repeats questions. BP has fallen to 84/46 (MAP 59), refill is 4 seconds and urine is 10 mL over the last hour. The pathway calls for immediate review of this change.',
      observations: [
        'Lactate 3.8 mmol/L; HR 116/min.',
        'SpO2 95% on 2 L/min; no new crackles.',
      ],
      prompt: 'What should the nurse do first for Dana’s new change?',
      keyCues: [
        'Cognition and pressure have changed.',
        'Several organ signs converge despite preserved saturation.',
      ],
      reasoning:
        'New confusion, falling pressure and prolonged refill suggest impaired organ blood flow. A normal supported saturation and chronic kidney disease do not explain away this acute pattern; immediate bedside review is needed.',
      debrief:
        'Apply the threshold to the clinical pattern rather than waiting for every measure to become abnormal.',
    },
    'd',
    [
      [
        'Obtain the next renal panel first to separate acute kidney injury from the usual low-output pattern',
        'The current cognition, pressure and refill changes already require review. Chemistry can contribute without delaying the response.',
      ],
      [
        'Prioritize a noncirculatory explanation for confusion because the saturation remains in range',
        'Saturation does not establish sufficient organ blood flow. It cannot exclude a perfusion contribution to the new change.',
      ],
      [
        'Ask for a repeated-fluid sequence to correct presumed low circulating volume from the oliguria',
        'Output alone does not identify fluid responsiveness or tolerance. The next treatment requires current assessment and an authorized plan.',
      ],
      [
        'Call for immediate bedside review and report the new cognition, pressure, refill and urine trends',
        'This applies the pathway to the current evidence and supports a mechanism-based discussion rather than anchoring on one value.',
      ],
    ]
  ),
  two(
    {
      id: 'bloom-sepsis-v02-apply-trial',
      bloomLevel: 'apply',
      skill: 'take_action',
      objective:
        'Apply monitoring and stop criteria to a prescribed fluid trial.',
      update:
        '11:40: A clinician measures a reversible 16% stroke-volume rise during passive leg raise, supporting possible responsiveness under the local protocol. The prescriber orders one 250 mL balanced-crystalloid trial with immediate reassessment and stopping for new crackles, rising oxygen need or absent perfusion benefit.',
      observations: [
        'Lungs are unchanged before the trial; MAP remains 59.',
        'A critical care clinician stays at the bedside.',
      ],
      prompt:
        'Which TWO actions best assess benefit and safety during this prescribed fluid trial?',
      keyCues: [
        'The order authorizes one monitored trial.',
        'Benefit and harm need assessment during and after it.',
      ],
      reasoning:
        'A leg raise can predict a temporary increase in flow with preload. Actual fluid may still add lung water or fail to sustain organ perfusion, so direct response and respiratory tolerance must be checked during the prescribed trial.',
      debrief:
        'Applying an order includes reassessment and stopping conditions as well as administering its volume.',
    },
    ['a', 'c'],
    [
      [
        'Assess breathing effort, lung findings and oxygen requirement during administration',
        'This can identify the ordered harm criteria before full administration. Waiting until the end would not follow the supplied safety conditions.',
      ],
      [
        'Schedule the next identical increment now because the maneuver was positive',
        'Responsiveness is time dependent. The current result does not authorize a series before the actual therapeutic response is assessed.',
      ],
      [
        'Assess flow and organ-perfusion response and communicate whether benefit is sustained',
        'This tests the hypothesis behind the trial and supports revising the plan if benefit is absent or short lived.',
      ],
      [
        'Use the next hour’s urine as the main criterion for whether administration continues',
        'Output can lag and reflect kidney disease. It cannot replace the immediate respiratory and perfusion criteria supplied in the order.',
      ],
      [
        'Continue if higher oxygen maintains the same saturation',
        'Rising oxygen requirement is itself a stop criterion. A supported saturation does not establish restored tolerance.',
      ],
    ]
  ),
  {
    id: 'bloom-sepsis-v02-analyze-dynamic',
    bloomLevel: 'analyze',
    skill: 'analyze_cues',
    format: 'matrix',
    objective:
      'Separate what a dynamic result supports from what it cannot establish.',
    update:
      '11:42: Before administration begins, the team confirms the meaning of the reversible stroke-volume rise and the trial’s limits.',
    observations: [
      'The 16% rise returned to baseline after repositioning.',
      'Diastolic dysfunction and reduced renal reserve remain present.',
    ],
    prompt:
      'Which conclusions can the team draw from Dana’s current leg-raise response?',
    keyCues: [
      'A reversible flow change supports possible current benefit.',
      'It does not establish durable responsiveness or tolerance.',
    ],
    reasoning:
      'The reversible rise in stroke volume supports possible preload benefit now. It does not show how long that benefit will last or how much extra volume the lungs can tolerate, especially with impaired filling and reduced renal reserve.',
    debrief:
      'Analyze both the strength and the boundary of evidence before extending it to another decision.',
    columns: [
      { id: 'yes', text: 'Supported' },
      { id: 'no', text: 'Not supported' },
    ],
    rows: [
      {
        id: 'benefit',
        text: 'The prescribed trial may improve forward flow at this time',
        correct: 'yes',
        rationale:
          'The measured response supports potential preload benefit under the protocol. The hypothesis still needs testing through the authorized trial and patient response.',
      },
      {
        id: 'reserve',
        text: 'The preserved ejection fraction favors completing several increments before reassessing tolerance',
        correct: 'no',
        rationale:
          'Preserved fraction does not establish normal filling pressure or a safe cumulative volume. Responsiveness and tolerance can both change during treatment.',
      },
      {
        id: 'urine',
        text: 'The known kidney disease makes the new low-output trend less important than the flow test',
        correct: 'no',
        rationale:
          'Kidney disease complicates interpretation but does not erase an acute trend alongside hypotension and cognitive change. Output remains part of multidomain assessment.',
      },
    ],
  },
  one(
    {
      id: 'bloom-sepsis-v02-analyze-response',
      bloomLevel: 'analyze',
      skill: 'prioritize_hypotheses',
      objective:
        'Integrate new harm and absent benefit with an earlier positive test.',
      update:
        '11:46: After 150 mL, new crackles appear and RR rises to 32/min. Oxygen must increase from 2 to 5 L/min to maintain SpO2 93%. MAP is 60 with unchanged cognition and refill. The nurse stops the trial under its order and immediately reports the change.',
      observations: [
        'The stop criteria were met before full administration.',
        'The clinician is revising the support plan.',
      ],
      prompt:
        'What best explains why the earlier leg-raise response no longer supports continuing this fluid trial?',
      keyCues: [
        'There is no sustained perfusion improvement.',
        'Respiratory harm appears during treatment.',
      ],
      reasoning:
        'New crackles, greater breathing effort and rising oxygen support indicate respiratory intolerance. The lack of sustained perfusion improvement weakens the expected benefit, so the actual response outweighs the earlier predicted response.',
      debrief:
        'Observed response can revise a plan that was reasonable to test minutes earlier.',
    },
    'b',
    [
      [
        'The preserved ejection fraction makes a measurement artifact the leading explanation for the earlier response',
        'The issue is not that preserved fraction automatically invalidates the test. The actual treatment response and tolerance now change the decision.',
      ],
      [
        'The trial now shows respiratory intolerance without its anticipated sustained perfusion benefit',
        'This integrates the new evidence and explains stopping. The team must reassess the mechanism and support plan rather than finish a volume target.',
      ],
      [
        'Maintaining saturation with more oxygen favors completing the trial before judging its net benefit',
        'The higher support and increased work remain important even with a corrected number. The supplied stop criteria have still been met.',
      ],
      [
        'The positive reversible response favors pneumonia over a fluid contribution to the new crackles',
        'The test does not determine the cause of every subsequent finding. It cannot exclude intolerance when respiratory changes develop during administration.',
      ],
    ]
  ),
  one(
    {
      id: 'bloom-sepsis-v02-evaluate-recovery',
      bloomLevel: 'evaluate',
      skill: 'evaluate_outcomes',
      objective:
        'Appraise a mixed recovery pattern after the support plan changes.',
      update:
        '12:35: Under a revised ordered norepinephrine plan with policy-required monitoring, Dana is oriented. MAP is 67, refill 2 seconds and lactate 2.8 mmol/L. Oxygen is down to 3 L/min; urine is 12 mL over the last hour.',
      observations: [
        'Several perfusion and respiratory measures are improving.',
        'Renal recovery is not established.',
      ],
      prompt:
        'How should the nurse describe Dana’s response during the next team review?',
      keyCues: [
        'Improvement is multidomain but incomplete.',
        'Persistent oliguria requires context rather than automatic fluid repetition.',
      ],
      reasoning:
        'Several trends support benefit. The remaining low output may reflect renal injury or perfusion concerns and requires evaluation without reflexively repeating the intervention that caused harm.',
      debrief:
        'Evaluate a mixed response without forcing an all-success or all-failure label.',
    },
    'c',
    [
      [
        'The pressure target supports reducing perfusion observations while following renal chemistry',
        'Chemistry remains useful, but pressure recovery does not remove the need to follow current mentation, refill and urine trends together.',
      ],
      [
        'The improved clinical signs favor assigning the persistent urine finding to established kidney disease',
        'That explanation is plausible but premature. The output and creatinine changed in the current illness and still require a contextual renal assessment.',
      ],
      [
        'The revised plan shows benefit, with continuing renal and respiratory reassessment needed',
        'This preserves the favorable evidence and unresolved concerns. It does not treat improved pressure as proof of kidney recovery or restored fluid tolerance.',
      ],
      [
        'The earlier positive leg raise supports another bounded fluid trial for the persistent oliguria',
        'The actual trial caused respiratory harm without sustained benefit. An old positive response cannot by itself justify a new fluid intervention now.',
      ],
    ]
  ),
  {
    id: 'bloom-sepsis-v02-evaluate-renal-rule',
    bloomLevel: 'evaluate',
    skill: 'evaluate_outcomes',
    format: 'matrix',
    objective:
      'Judge a proposed oliguria plan against response and measurement limits.',
    update:
      '12:40: A proposed plan treats low urine output as the only remaining decision variable. The clinician asks the nurse to review its assumptions.',
    observations: [
      'The catheter is patent without bladder distension.',
      'There was recent fluid intolerance; creatinine remains above baseline.',
    ],
    prompt:
      'Which statements should guide the next renal and fluid discussion?',
    keyCues: [
      'Low output has several possible mechanisms.',
      'The observed harm history remains relevant.',
    ],
    reasoning:
      'A patent catheter excludes one collection problem, while improved MAP shows a pressure response. Neither distinguishes persistent renal injury from fluid-responsive low flow; the stopped trial and current renal findings remain essential.',
    debrief:
      'Critique the causal claim connecting a finding to a treatment, not merely the finding itself.',
    columns: [
      { id: 'yes', text: 'Justified' },
      { id: 'no', text: 'Not justified' },
    ],
    rows: [
      {
        id: 'patency',
        text: 'Drainage confirmation is useful but does not establish why urine production remains low',
        correct: 'yes',
        rationale:
          'A patency check addresses one reversible explanation. Perfusion, injury, medicines and timing still require assessment if output remains low.',
      },
      {
        id: 'map',
        text: 'The earlier positive leg raise should carry more weight than the stopped trial because the maneuver was reversible',
        correct: 'no',
        rationale:
          'A reversible test supported a trial at that time. The actual treatment response then demonstrated respiratory harm without sustained benefit; the earlier result cannot outweigh that new evidence.',
      },
      {
        id: 'review',
        text: 'Renal trends and the observed fluid response should both inform the next plan',
        correct: 'yes',
        rationale:
          'This is more defensible than treating output as a dosing instruction. It preserves the actual respiratory response and the renal change from baseline.',
      },
    ],
  },
  bundle(
    {
      id: 'bloom-sepsis-v02-create-renal',
      bloomLevel: 'create',
      skill: 'generate_solutions',
      objective:
        'Construct an additional assessment bundle for persistent oliguria.',
      update:
        '12:45: Circulation, respiratory and infection care continues. Add one focused renal bundle: reassess a reversible drainage problem, or coordinate renal-injury and medication-safety evaluation. No automatic fluid repeat is ordered.',
      observations: [
        'MAP and mentation remain improved; low output persists.',
        'Creatinine is above baseline and the previous fluid trial caused intolerance.',
      ],
      prompt:
        'Choose a renal priority, what to reassess and when to call the team again.',
      keyCues: [
        'Low output does not identify one cause.',
        'The next plan must respect observed fluid intolerance.',
      ],
      reasoning:
        'Low output can reflect drainage problems, renal injury or reduced perfusion. Confirming collection integrity and reviewing creatinine, electrolytes and medication clearance address different reversible risks without assuming more fluid will help.',
      debrief:
        'Name what you are checking, how you will check it and which finding changes the next action.',
    },
    [
      [
        'Coordinate renewed drainage assessment for a reversible outflow problem',
        'This can be useful when output remains unexpectedly low. Manipulation or replacement still follows orders and policy.',
      ],
      [
        'Prioritize another small fluid trial once drainage is patent because low production then favors underfilling',
        'Excluding obstruction does not distinguish underfilling from renal injury or other causes. The recent absent benefit and respiratory intolerance remain important counterevidence.',
      ],
      [
        'Coordinate renal-injury and medication-safety review with the treating team',
        'The creatinine change and reduced reserve justify this focus, including timing of investigations and authorized medication review.',
      ],
      [
        'Assign the remaining renal change primarily to chronic disease while prioritizing the next pressure-support adjustment',
        'The acute creatinine and urine changes remain unresolved despite improved pressure. Chronic disease and current vasoactive support do not make renal-safety review secondary by default.',
      ],
    ],
    [
      [
        'Use a low bladder-scan volume to classify the low urine output as reduced renal perfusion',
        'A low bladder volume can weaken retention as an explanation but does not establish why renal production is low. Injury and other renal causes remain possible.',
      ],
      [
        'Check tubing, collection accuracy and bladder findings while comparing verified output',
        'This directly tests drainage and measurement concerns. A normal result narrows those explanations without proving renal recovery.',
      ],
      [
        'Use the improving MAP and lactate trend to defer repeat renal chemistry until the pressure-support plan changes',
        'These improvements do not exclude ongoing renal injury or electrolyte and medication-safety problems. The scheduled renal assessment should not depend solely on pressure-support changes.',
      ],
      [
        'Compare scheduled creatinine and electrolytes, verified urine, current perfusion and the reconciled medication plan',
        'These observations test renal injury and medication safety in context rather than assigning one cause from one result.',
      ],
    ],
    [
      [
        'Report new bladder distension, absent drainage or an unresolved collection problem for authorized review',
        'This closes the drainage-assessment loop and avoids treating an unverified number as reliable urine production.',
      ],
      [
        'Request additional fluid if low output persists after patency is confirmed and MAP remains in range',
        'Patency and an acceptable MAP do not establish fluid-responsive renal hypoperfusion. A fresh benefit-and-harm assessment is needed after the prior adverse response.',
      ],
      [
        'Defer medication-safety review until the next creatinine trend because the current prescriptions are unchanged',
        'An unchanged prescription can become unsafe when clearance changes. The existing rise and low output already justify review rather than requiring another worsening result.',
      ],
      [
        'Escalate worsening renal function, concerning electrolyte findings or a medication-safety concern to the team',
        'This links the renal-safety evidence to an actionable response without independently prescribing an electrolyte, dialysis or drug regimen.',
      ],
    ]
  ),
  bundle(
    {
      id: 'bloom-sepsis-v02-create-measurement',
      bloomLevel: 'create',
      skill: 'generate_solutions',
      objective:
        'Adapt the renal plan when a collection leak makes the current urine total unreliable.',
      update:
        '13:00: A leaking collection connection is discovered and replaced under the local pathway. Some urine was not measured. The bladder is not distended and flow is visible. The previous low total cannot be treated as a verified production rate. Add one revised bundle while standing care continues.',
      observations: [
        'Dana remains oriented with MAP 67 and unchanged breathing support.',
        'A new interval can provide verified urine data; other perfusion observations are available now.',
      ],
      prompt:
        'Choose the revised follow-up plan now that the earlier urine total is unreliable.',
      keyCues: [
        'The unmeasured loss is unknown.',
        'Unreliable output proves neither renal recovery nor deterioration.',
      ],
      reasoning:
        'A leaking connection can make collected urine lower than actual production. A new timed interval is needed to measure output reliably, while consciousness, refill and pressure still show current perfusion before that interval is complete.',
      debrief:
        'Adapt to data quality as well as physiology. Explicit uncertainty is safer than inventing a precise correction.',
    },
    [
      [
        'Restore a trustworthy urine trend and document the unmeasured loss',
        'This addresses the collection problem while preserving uncertainty about actual production during the affected interval.',
      ],
      [
        'Use the affected hour’s recorded total as a conservative production estimate when considering the next fluid request',
        'The total is a lower bound on collected urine, not a reliable renal production rate. Using that uncertain value to drive a treatment request can overstate the perfusion deficit.',
      ],
      [
        'Maintain multidomain perfusion assessment while a verified urine interval is re-established',
        'This keeps current judgment from depending entirely on an unreliable number and uses other available evidence.',
      ],
      [
        'Use continuous visible flow after repair to begin spacing the renal reassessments',
        'Visible flow confirms drainage at that moment but does not establish an adequate timed production rate or recovery from the acute renal change.',
      ],
    ],
    [
      [
        'Extrapolate the brief observed flow after repair into the hourly production rate for the affected interval',
        'A short period of drainage may reflect urine already in the system and need not represent sustained production. It cannot reconstruct an earlier unmeasured interval reliably.',
      ],
      [
        'Begin a timed verified interval and recheck the repaired collecting system for further loss',
        'This tests measurement integrity directly. The previous interval remains labeled as affected by unmeasured urine.',
      ],
      [
        'Compare post-repair output directly with the leaking interval to judge the speed of renal recovery',
        'Those intervals have different measurement reliability. An apparent rise may reflect restored collection rather than a physiologic improvement, so the break in measurement must remain explicit.',
      ],
      [
        'Compare mentation, refill, pressure, breathing and the scheduled laboratory trend while recording urine uncertainty',
        'This supports the current perfusion-focused route without pretending these observations replace a subsequent verified renal measurement.',
      ],
    ],
    [
      [
        'Report persistent low output in a verified new interval or continued leakage for renal and drainage review',
        'This links the integrity goal to evidence that can be trusted and an actionable next step if it remains abnormal.',
      ],
      [
        'Cancel the pending renal review if the repaired system continues to show visible drainage',
        'Visible drainage narrows an outflow concern but does not establish adequate production, electrolyte safety or recovery from the creatinine rise. The renal review remains relevant.',
      ],
      [
        'Use restored drainage as the reason to defer renewed perfusion review until the first full verified hour is complete',
        'Restoring collection does not establish current adequate perfusion. New mentation, refill or pressure changes can require immediate review before the urine interval is complete.',
      ],
      [
        'Escalate renewed cognitive, refill or pressure deterioration before the next verified urine total is available',
        'This closes the multidomain perfusion loop and prevents uncertainty in one cue from delaying action on other important changes.',
      ],
    ]
  ),
]

export const bloomSepsisCase: ClinicalCase = {
  ...sepsisReassessmentCase,
  references: [
    ...sepsisReassessmentCase.references,
    {
      title:
        'FDA: Norepinephrine bitartrate in dextrose or sodium chloride, prescribing information (2026)',
      url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/214313s008lbl.pdf',
    },
  ],
  id: 'case-room-sepsis-reassessment',
  revision: '2026-12-08.1-bloom',
  scoringModel: 'equal-decisions-v1',
  progression: 'blooms',
  sourceCaseId: 'sepsis-reassessment',
  summary: 'Follow perfusion as the response changes.',
  variants: [
    {
      id: 'v01',
      label: 'Pneumonia and limited cardiac reserve',
      patient:
        'Rowan Ellis, 62, treated for pneumonia with reduced ejection fraction and stage 3 kidney disease',
      handoff:
        'Rowan is normally alert with BP near 112/70 and no home oxygen. LVEF is 35%. Cultures have been collected and prescribed IV antimicrobial treatment is underway. After 750 mL balanced crystalloid in reassessed increments, Rowan is alert with BP 96/60, RR 22/min and SpO2 95% on 2 L/min. No more fluid is running; the clinician is reviewing next steps.',
      items: first,
    },
    {
      id: 'v02',
      label: 'Urinary infection and changing fluid response',
      patient:
        'Dana Morgan, 58, treated for urinary-source sepsis with stage 3b kidney disease and diastolic dysfunction',
      handoff:
        'Dana is usually oriented with creatinine 1.6 mg/dL and no home oxygen. A recent echocardiogram showed LVEF 60% with diastolic dysfunction. Cultures are collected and the prescribed renal-adjusted antimicrobial has started. Following 500 mL reassessed balanced crystalloid, Dana is oriented with BP 102/62, RR 22/min and SpO2 95% on 2 L/min. Drainage is patent and the team is evaluating source control.',
      items: second,
    },
  ],
}
