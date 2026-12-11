import type { RemediationPack, RemediationStep } from '../remediation-types'
import { contentRevision } from '../sessions'

// Original formative questions. Clinical review and evidence mapping are recorded
// in cjis/CARDIORESPIRATORY-REMEDIATION-SOURCES.md; no drug or fluid doses are taught.
const steps: RemediationStep[] = [
  {
    id: 'cardiorespiratory-review-increasing-support',
    phase: 'diagnostic',
    topicId: 'cardiorespiratory-deterioration',
    skill: 'recognize_cues',
    level: 'foundation',
    context:
      'Rowan, 72, is being treated for pneumonia. At 09:00, SpO₂ was 94% on 2 L/min by nasal cannula, respiratory rate was 20/min, and Rowan spoke in full sentences. At 09:40, the prescribed oxygen has been increased to 4 L/min to maintain 94%. Respiratory rate is now 30/min with accessory-muscle use. Blood pressure remains 124/76 mmHg.',
    prompt:
      'Which interpretation best explains the need to reassess Rowan promptly?',
    options: [
      {
        id: 'A',
        text: 'The maintained saturation favors stable gas exchange, with the faster breathing reflecting the stress of infection.',
        explanation:
          'Infection can increase respiratory demand, but the same saturation now requires more oxygen and greater effort. These changes do not establish stable gas exchange or a satisfactory response.',
      },
      {
        id: 'B',
        text: 'The increased oxygen requirement favors a delivery-device problem, with the stable pressure supporting equipment checks first.',
        explanation:
          'Check the delivery system during assessment, but do not attribute new tachypnea and accessory-muscle use to equipment before assessing Rowan. Stable pressure does not reduce the urgency of a breathing change.',
      },
      {
        id: 'C',
        text: 'The same saturation now requires more oxygen and greater breathing effort, indicating a worsening respiratory trend.',
        explanation:
          'Increasing support together with tachypnea and accessory-muscle use indicates a concerning respiratory trend. Reassess the patient and escalate according to the findings and local pathway.',
      },
      {
        id: 'D',
        text: 'The maintained saturation favors an adequate response to the oxygen increase, with respiratory rate as the later response check.',
        explanation:
          'Oxygen may improve the displayed saturation while the underlying respiratory problem worsens. The increased work of breathing is current evidence requiring reassessment, not just a later endpoint.',
      },
    ],
    correct: 'C',
    takeaway:
      'Compare the support needed as well as the displayed saturation. A stable number achieved with increasing oxygen and breathing effort is not the same as stable respiratory function.',
    sources: ['bts-oxygen', 'rcuk-abcde'],
  },
  {
    id: 'cardiorespiratory-review-pressure-perfusion',
    phase: 'diagnostic',
    topicId: 'cardiorespiratory-deterioration',
    skill: 'analyze_cues',
    level: 'foundation',
    context:
      'Amara, 68, has known left-ventricular dysfunction and worsening breathlessness. After the clinician-directed treatment plan, blood pressure rises from 88/56 to 110/68 mmHg. Amara is now newly disoriented, has cool clammy hands, and has produced 12 mL of urine in each of the last two hours. The catheter is draining without a visible obstruction.',
    prompt: 'How should the nurse describe the response during rounds?',
    options: [
      {
        id: 'A',
        text: 'Pressure has improved, but the combined mental-state, skin and urine changes suggest continuing perfusion concerns.',
        explanation:
          'Increased vascular resistance can preserve measured pressure despite inadequate cardiac output and organ flow. The combined mental-state, skin and urine findings warrant urgent review, although they do not establish the cause.',
      },
      {
        id: 'B',
        text: 'The pressure response favors restored perfusion, with the low urine output representing a delayed kidney response.',
        explanation:
          'Kidney response can lag, but new disorientation and cool clammy skin make routine deferral unsafe. Report the whole pattern rather than attributing everything to a delayed urine response.',
      },
      {
        id: 'C',
        text: 'The low urine output and cool skin favor fluid depletion as the main problem to address next.',
        explanation:
          'Reduced circulating volume is a possibility, but these findings do not identify it as the cause. Cardiac output and congestion also need assessment before selecting more fluid.',
      },
      {
        id: 'D',
        text: 'The improved pressure favors hospital-associated delirium, with the urine trend reviewed as a separate kidney problem.',
        explanation:
          'An acute cognitive change needs a differential assessment. Separating it from simultaneous skin and urine changes prematurely loses a possible common perfusion problem; preserved pressure does not exclude impaired flow.',
      },
    ],
    correct: 'A',
    takeaway:
      'Increased vascular resistance can help maintain pressure even when cardiac output and organ blood flow are inadequate. Judge circulatory recovery using the mental state, skin and urine trend together, not the pressure response in isolation.',
    sources: ['acc-shock-2025', 'nice-cg187'],
  },
  {
    id: 'cardiorespiratory-review-tiring-breathing',
    phase: 'focused',
    topicId: 'cardiorespiratory-deterioration',
    skill: 'analyze_cues',
    level: 'challenge',
    context:
      'At 10:15, Rowan’s respiratory rate falls from 30 to 18/min. Breaths are shallower, Rowan is drowsy, and replies are limited to a few words. SpO₂ is 95% on the same 4 L/min. An arterial gas changes from pH 7.40 and PaCO₂ 39 mmHg earlier to pH 7.28 and PaCO₂ 58 mmHg. No sedating medicine has been administered.',
    prompt:
      'What is the most defensible interpretation of the lower respiratory rate?',
    options: [
      {
        id: 'A',
        text: 'The lower rate suggests recovery, with the carbon dioxide rise reflecting a delay in gas recovery after treatment.',
        explanation:
          'A delayed gas response is not a sufficient explanation for shallower breaths and declining arousal. Rising PaCO₂ with falling pH shows that carbon dioxide clearance is not keeping up with demand.',
      },
      {
        id: 'B',
        text: 'The gas results favor previously unrecognized chronic carbon dioxide retention, with the lower rate reflecting rest.',
        explanation:
          'The earlier PaCO₂ was 39 mmHg and pH was 7.40. The documented acute rise and new acidemia argue against dismissing the change as a stable, compensated chronic baseline.',
      },
      {
        id: 'C',
        text: 'The gas change favors greater carbon dioxide production from infection rather than reduced clearance from shallow breathing.',
        explanation:
          'Infection can increase carbon dioxide production and ventilatory demand. However, shallower breaths, reduced arousal and a falling rate do not support attributing this acute trend mainly to production; effective ventilation is failing to meet demand.',
      },
      {
        id: 'D',
        text: 'The lower rate accompanies less effective ventilation, with the gas and arousal changes arguing against respiratory recovery.',
        explanation:
          'The acute hypercapnic acidemia, shallow breathing and reduced arousal indicate worsening ventilation. Respiratory fatigue is a concern, not a proven sole cause, and urgent assessment is needed despite the improved saturation.',
      },
    ],
    correct: 'D',
    takeaway:
      'Shallower breaths can reduce effective alveolar ventilation, allowing PaCO₂ to rise and pH to fall. Supplemental oxygen may maintain SpO₂ while CO₂ clearance worsens; interpret the rate with depth, arousal and the gas trend.',
    sources: ['ats-respiratory-support', 'rcuk-abcde'],
  },
  {
    id: 'cardiorespiratory-review-congestion-perfusion',
    phase: 'focused',
    topicId: 'cardiorespiratory-deterioration',
    skill: 'prioritize_hypotheses',
    level: 'challenge',
    context:
      'Amara remains breathless when lying flat. Assessment now finds bilateral crackles and increased ankle swelling, alongside cool hands and low urine output. Blood pressure is 108/70 mmHg. The team is considering whether the apparently conflicting findings can share a cardiac explanation.',
    prompt: 'Which working pattern should lead the team’s next assessment?',
    options: [
      {
        id: 'A',
        text: 'Predominantly pulmonary congestion with recovered systemic perfusion, with oliguria reflecting delayed kidney recovery.',
        explanation:
          'Congestion does not establish effective forward blood flow. Cardiac dysfunction can contribute to both findings, although other causes of oliguria still require assessment.',
      },
      {
        id: 'B',
        text: 'Coexisting congestion and inadequate forward flow, requiring assessment of elevated filling pressures and organ perfusion.',
        explanation:
          'Cardiac dysfunction can raise upstream filling pressures while limiting effective forward flow. This pattern connects congestion with impaired perfusion, but the cause and treatment still need clinical assessment.',
      },
      {
        id: 'C',
        text: 'Predominantly fluid depletion with dependent edema, with reduced preload driving the low kidney perfusion.',
        explanation:
          'Fluid depletion can coexist with edema, but there is no new loss history here, and worsening orthopnea, crackles and swelling point toward congestion. Low output does not establish that additional fluid will help.',
      },
      {
        id: 'D',
        text: 'An intrinsic kidney process causing fluid retention, with maintained pressure favoring recovery of cardiac perfusion.',
        explanation:
          'A primary kidney problem remains possible, but the observations do not establish it. Known cardiac dysfunction and the combined congestion/perfusion pattern deserve a connected assessment; pressure alone cannot establish recovered cardiac flow.',
      },
    ],
    correct: 'B',
    takeaway:
      'Elevated filling pressures can drive pulmonary or peripheral congestion while effective forward flow remains inadequate. Assess both processes rather than treating fluid accumulation as evidence of adequate organ perfusion.',
    sources: ['acc-shock-2025'],
  },
  {
    id: 'cardiorespiratory-review-urgent-breathing-response',
    phase: 'priority',
    topicId: 'cardiorespiratory-deterioration',
    skill: 'take_action',
    level: 'challenge',
    context:
      'While the urgent review is being arranged, Rowan becomes harder to rouse. Respirations are shallow at 10/min with poor chest expansion; a pulse is present. A second nurse is at the bedside. SpO₂ remains 94% on oxygen.',
    prompt: 'Which response should the bedside team initiate now?',
    options: [
      {
        id: 'A',
        text: 'Call the reviewing clinician, obtain a repeat gas and use its result to decide the required level of breathing support.',
        explanation:
          'Further testing may guide treatment, but it must not delay a response to clinically inadequate breathing and reduced responsiveness.',
      },
      {
        id: 'B',
        text: 'Activate the emergency response and assess and support airway and breathing within training and protocol.',
        explanation:
          'Reduced arousal and poor ventilation need an immediate bedside response. Call expert help and support breathing as indicated within the team’s skills and emergency protocol; do not wait for desaturation.',
      },
      {
        id: 'C',
        text: 'Reposition Rowan, check oxygen delivery and use the saturation response to determine whether airway assistance is needed.',
        explanation:
          'Positioning and oxygen checks may help during the response. However, saturation on oxygen cannot establish adequate ventilation; poor expansion and reduced arousal already require immediate airway and breathing assessment and support.',
      },
      {
        id: 'D',
        text: 'Arrange urgent monitored transfer and use serial saturation and respiratory-rate readings to detect a need for airway assistance.',
        explanation:
          'Transfer may be needed, but clinically inadequate breathing is already present. Monitoring and transport preparation must occur alongside immediate bedside support, not act as a gate to it.',
      },
    ],
    correct: 'B',
    takeaway:
      'Treat clinically inadequate breathing as an emergency even before SpO₂ falls. Bedside support and emergency activation proceed while the cause and definitive treatment are assessed.',
    sources: ['rcuk-abcde'],
  },
  {
    id: 'cardiorespiratory-review-reconsider-fluid-plan',
    phase: 'priority',
    topicId: 'cardiorespiratory-deterioration',
    skill: 'generate_solutions',
    level: 'advanced',
    context:
      'Amara’s pressure briefly rose after initial clinician-directed treatment but is now 96/60 mmHg. Cool clammy hands and low urine output persist. Crackles have increased and more oxygen is needed. The clinician is at the bedside reviewing a further fluid prescription. A repeated, technically adequate dynamic assessment shows little stroke-volume increase with a reversible preload change. The team must address persistent hypoperfusion while limiting further respiratory harm.',
    prompt:
      'Which proposal should the nurse bring to the team’s next resuscitation decision?',
    options: [
      {
        id: 'A',
        text: 'Request a smaller repeat fluid challenge, using the earlier pressure rise and persistent oliguria to justify further volume.',
        explanation:
          'A small challenge may be appropriate in selected patients, but the present assessment suggests little flow benefit and worsening lung tolerance. An earlier transient pressure rise and low urine output do not outweigh those new findings.',
      },
      {
        id: 'B',
        text: 'Request decongestion as the next treatment, using the increased crackles and oxygen need to prioritize fluid removal over circulatory support.',
        explanation:
          'Congestion may need treatment, but choosing fluid removal as the next dominant strategy does not address the persistent hypoperfusion. The mechanism and support needs require integrated clinical review before that balance is decided.',
      },
      {
        id: 'C',
        text: 'Request a revised hemodynamic plan for persistent hypoperfusion, considering limited flow response to preload alongside worsening respiratory tolerance.',
        explanation:
          'Further preload may add congestion with little stroke-volume gain when the measured flow response is limited. Persistent hypoperfusion still needs urgent treatment: request assessment of its mechanism and circulatory support options, with further fluid individualized by the treating team.',
      },
      {
        id: 'D',
        text: 'Request chest imaging and a repeat blood gas before revising the resuscitation plan, to distinguish edema from other pulmonary causes.',
        explanation:
          'These investigations can help distinguish causes and should proceed as indicated. They need not be completed before the team responds to current hypoperfusion and poor fluid tolerance or revisits the proposed fluid strategy.',
      },
    ],
    correct: 'C',
    takeaway:
      'Separate fluid responsiveness, fluid tolerance and the need to improve perfusion. A reversible preload change with measured flow response can inform the first question; it does not settle the other two. Limited response plus worsening breathing calls for a revised team plan, not automatic fluid or fluid removal.',
    sources: ['nice-cg174', 'acc-shock-2025'],
  },
  {
    id: 'cardiorespiratory-review-transfer-copd',
    phase: 'transfer',
    topicId: 'cardiorespiratory-deterioration',
    skill: 'generate_solutions',
    level: 'challenge',
    context:
      'Nadia, a different patient with a COPD exacerbation and previous hypercapnic respiratory failure, is newly drowsy with shallower breathing. SpO₂ remains within the individual prescribed target on controlled oxygen. Blood glucose is 112 mg/dL. No sedating medicine has been given. An admission arterial gas showed compensated hypercapnia consistent with the previous baseline; no gas has been checked since the new drowsiness.',
    prompt:
      'Which plan best determines whether the compensated baseline has changed to acute ventilatory failure?',
    options: [
      {
        id: 'A',
        text: 'Request urgent bedside review and repeat blood-gas assessment, interpreting current pH and PaCO₂ against Nadia’s baseline.',
        explanation:
          'The earlier compensated gas cannot describe this new change. A current pH and PaCO₂, interpreted with breathing, arousal and baseline, help identify acute deterioration and guide oxygen and ventilatory support; assess alternative causes in parallel.',
      },
      {
        id: 'B',
        text: 'Request review of previous PaCO₂ and serum bicarbonate trends, using chronic compensation to judge the need for a new gas.',
        explanation:
          'Prior results are useful comparators but cannot establish the present pH or ventilation. Chronic hypercapnia does not explain away new drowsiness and shallow breathing or remove the need for a current gas and urgent assessment.',
      },
      {
        id: 'C',
        text: 'Request chest imaging and infection investigations, using pulmonary findings to decide whether the respiratory-support plan needs revision.',
        explanation:
          'These tests may identify a trigger for the exacerbation, but they do not measure current carbon dioxide clearance or acidemia. Cause-finding must not become a prerequisite for assessing the immediate ventilatory problem.',
      },
      {
        id: 'D',
        text: 'Request reassessment after prescribed bronchodilator therapy, using improved wheeze and an in-target saturation to judge gas-sampling needs.',
        explanation:
          'Bronchodilator response may inform treatment, but less wheeze and an in-target saturation cannot establish adequate ventilation. New drowsiness and shallow breathing need assessment now, including a current gas as indicated.',
      },
    ],
    correct: 'A',
    takeaway:
      'An in-target saturation cannot exclude acute ventilatory failure. A change in breathing depth or alertness warrants fresh assessment; an earlier blood gas does not describe the current patient.',
    sources: ['bts-oxygen', 'nice-ng115'],
  },
  {
    id: 'cardiorespiratory-review-transfer-cardiac',
    phase: 'transfer',
    topicId: 'cardiorespiratory-deterioration',
    skill: 'generate_solutions',
    level: 'advanced',
    context:
      'Evan, a new patient with pneumonia, poor intake and severe left-ventricular dysfunction, has had initial clinician-directed treatment for suspected sepsis. Blood pressure has improved, but verified urine output remains low and hands are cool. New basal crackles and an increased oxygen requirement raise concern about fluid tolerance. The senior team is at the bedside, considering whether more fluid would help. A trained clinician and equipment for real-time stroke-volume assessment are available.',
    prompt:
      'Which assessment would best test whether increasing preload is likely to increase Evan’s stroke volume?',
    options: [
      {
        id: 'A',
        text: 'Measure the blood-pressure response during passive leg raising and use the pressure change to estimate the likely flow response.',
        explanation:
          'Pressure depends on vascular resistance as well as flow. When direct stroke-volume assessment is available, a pressure change during the maneuver is a less reliable substitute for the flow response itself.',
      },
      {
        id: 'B',
        text: 'Assess inferior vena cava size and respiratory variation on ultrasound and use the estimated filling pressure to predict fluid responsiveness.',
        explanation:
          'IVC findings can inform a broader assessment but do not reliably replace a measured preload-to-flow response. Respiratory effort and cardiac conditions can affect these measurements, particularly in a spontaneously breathing patient.',
      },
      {
        id: 'C',
        text: 'Trend capillary refill, lactate and urine output and use persistent abnormalities to predict the response to an additional fluid bolus.',
        explanation:
          'These measures help assess the need to improve perfusion and the overall response to care. Persistent abnormalities do not establish that more preload will increase stroke volume or that additional fluid will be tolerated.',
      },
      {
        id: 'D',
        text: 'Request a reversible passive leg raise with measured stroke-volume response, interpreted alongside breathing and congestion.',
        explanation:
          'Passive leg raising temporarily shifts venous blood toward the heart; measuring the stroke-volume change tests the flow response to added preload. A positive response does not mandate fluid: perfusion needs, congestion, tolerability and contraindications still matter, with a trained team guiding the decision.',
      },
    ],
    correct: 'D',
    takeaway:
      'Separate the need to improve perfusion from the likelihood of benefiting from more fluid. A dynamic flow response can inform an individualized decision; neither low urine output nor an improved pressure can make that decision alone.',
    sources: ['ssc-2026-dynamic', 'nice-cg174'],
  },
  {
    id: 'cardiorespiratory-review-delayed-mixed-response',
    phase: 'recheck',
    topicId: 'cardiorespiratory-deterioration',
    skill: 'evaluate_outcomes',
    level: 'advanced',
    context:
      'Hugo, 74, is recovering from pneumonia with a history of heart failure. Following treatment, oxygen has fallen from 4 to 2 L/min while SpO₂ remains 95%, respiratory rate falls from 32 to 20/min, attention returns to baseline and capillary refill improves from four to two seconds. Urine output rises from 15 to 40 mL/hour over three measured hours. Creatinine has nevertheless risen from 1.0 to 1.5 mg/dL over 36 hours. An additional fluid bolus is suggested to reverse the creatinine rise.',
    prompt:
      'Which evaluation best informs the team’s decision about the proposed bolus?',
    options: [
      {
        id: 'A',
        text: 'The kidney change needs review, but improving perfusion and breathing do not establish that another fluid bolus will help.',
        explanation:
          'The creatinine rise is clinically important and needs assessment and monitoring. It does not identify a current fluid deficit or prove fluid responsiveness. Review kidney causes and exposures alongside the improving clinical response before selecting further volume.',
      },
      {
        id: 'B',
        text: 'The creatinine rise favors persistent fluid-responsive hypoperfusion, so a small bolus with respiratory monitoring is the next useful test.',
        explanation:
          'A fluid challenge can answer a focused question in selected patients, but creatinine alone does not establish that need. Reassess present volume status, responsiveness and tolerance, especially with a history of heart failure.',
      },
      {
        id: 'C',
        text: 'The falling oxygen requirement and improved urine output favor kidney recovery, so the creatinine result can be followed at routine discharge review.',
        explanation:
          'Clinical improvement is encouraging but does not negate the acute creatinine rise. The kidney change still requires timely investigation and monitoring rather than being deferred to discharge review.',
      },
      {
        id: 'D',
        text: 'The heart-failure history and creatinine rise favor venous congestion, so a decongestion plan should be requested as the next treatment.',
        explanation:
          'Venous congestion can affect kidney function, but the history and creatinine rise do not establish current congestion. Examine the patient and review the trajectory before choosing either fluid administration or fluid removal.',
      },
    ],
    correct: 'A',
    takeaway:
      'A new kidney abnormality deserves attention even when other signs improve, but an abnormal creatinine is not a fluid prescription. Assess the present volume/perfusion pattern, potential kidney causes and fluid tolerance before choosing the next intervention.',
    sources: ['nice-cg174', 'nice-ng148', 'ukka-aki-fluids'],
  },
]

export const cardiorespiratoryRemediationPack: RemediationPack = {
  id: 'cardiorespiratory-deterioration',
  title: 'Breathing & perfusion',
  subtitle: 'Read the trend, reassess the response',
  description:
    'Connect oxygen support, breathing effort and organ-perfusion changes. Practice a focused escalation when one improving number does not fit the whole patient.',
  practiceCollectionId: 'pulm_template',
  revision: `cardiorespiratory-review-1:${contentRevision(steps)}`,
  reviewStatus: 'educational-draft',
  steps,
}
