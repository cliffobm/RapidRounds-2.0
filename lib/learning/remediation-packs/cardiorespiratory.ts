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
        text: 'The unchanged saturation suggests the earlier respiratory treatment remains adequate.',
        explanation:
          'The same saturation now requires more oxygen. It cannot establish a stable response when breathing effort and respiratory rate are increasing.',
      },
      {
        id: 'B',
        text: 'The stable blood pressure makes a perfusion check more useful than another breathing assessment.',
        explanation:
          'Perfusion should also be assessed, but a stable pressure does not explain or reduce the urgency of a worsening breathing pattern.',
      },
      {
        id: 'C',
        text: 'Maintaining the same saturation now requires more oxygen and greater breathing effort.',
        explanation:
          'Increasing support together with tachypnea and accessory-muscle use indicates a concerning respiratory trend. Reassess the patient and escalate according to the findings and local pathway.',
      },
      {
        id: 'D',
        text: 'The oxygen increase should be judged by the next saturation before reassessing the patient.',
        explanation:
          'The new work of breathing already warrants bedside assessment. Waiting only for another saturation reading misses information about respiratory effort and fatigue.',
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
        text: 'Pressure has improved, but the mental-state, skin and urine findings suggest continuing perfusion concerns.',
        explanation:
          'Blood pressure is only one part of circulatory assessment. The combined end-organ and peripheral findings warrant urgent review despite the improved pressure; they do not by themselves establish the cause.',
      },
      {
        id: 'B',
        text: 'Circulation has recovered; the urine output can be reviewed after the next routine laboratory collection.',
        explanation:
          'Kidney response can lag, but new disorientation and cool clammy skin make routine deferral unsafe. Report the whole pattern rather than attributing everything to a delayed urine response.',
      },
      {
        id: 'C',
        text: 'The low urine output indicates dehydration, so the next round should focus on increasing fluid intake.',
        explanation:
          'Low output has several causes. In a patient with cardiac dysfunction, fluid tolerance and congestion must be assessed before assuming that more fluid is the solution.',
      },
      {
        id: 'D',
        text: 'The mental-state change should be investigated separately because the pressure now excludes circulatory compromise.',
        explanation:
          'A neurologic differential remains important, but normal-range pressure cannot exclude impaired organ perfusion. Assess the changes together while considering competing causes.',
      },
    ],
    correct: 'A',
    takeaway:
      'Pressure does not directly measure blood flow through every organ. Judge circulatory recovery using the patient’s mental state, skin, urine trend and other clinical evidence together.',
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
        text: 'It indicates recovery because the rate is within the usual adult range and saturation has increased.',
        explanation:
          'A rate in the usual range is not reassuring when depth, alertness and gas results worsen. Oxygen saturation does not measure carbon dioxide clearance.',
      },
      {
        id: 'B',
        text: 'It is a compensatory improvement because carbon dioxide retention reduces the need to breathe rapidly.',
        explanation:
          'Rising carbon dioxide with falling pH indicates inadequate clearance relative to demand, not a reduced physiologic need for ventilation.',
      },
      {
        id: 'C',
        text: 'It shows that oxygen delivery is the remaining problem, so the respiratory pattern is less informative.',
        explanation:
          'The gas trend and shallow breathing raise a ventilatory concern. Oxygen therapy alone cannot establish adequate air movement or remove retained carbon dioxide.',
      },
      {
        id: 'D',
        text: 'It may reflect tiring with less effective ventilation, rather than improvement in the underlying illness.',
        explanation:
          'Shallower breathing, reduced arousal and new hypercapnic acidemia indicate worsening ventilation. Respiratory fatigue is a concern requiring urgent assessment; a lower rate alone is not evidence of recovery.',
      },
    ],
    correct: 'D',
    takeaway:
      'Ventilation depends on effective breath volume as well as rate. Falling respiratory rate with shallow breaths, drowsiness and rising PaCO₂ can signal deterioration even while oxygen maintains SpO₂.',
    sources: ['ats-respiratory-support', 'rcuk-abcde'],
  },
  {
    id: 'cardiorespiratory-review-congestion-perfusion',
    phase: 'focused',
    topicId: 'cardiorespiratory-deterioration',
    skill: 'analyze_cues',
    level: 'challenge',
    context:
      'Amara remains breathless when lying flat. Assessment now finds bilateral crackles and increased ankle swelling, alongside cool hands and low urine output. Blood pressure is 108/70 mmHg. The team is considering whether the apparently conflicting findings can share a cardiac explanation.',
    prompt:
      'Which explanation best connects congestion with reduced organ perfusion?',
    options: [
      {
        id: 'A',
        text: 'The congestion favors adequate circulating flow, making a separate kidney problem the first explanation to investigate.',
        explanation:
          'Congestion does not establish effective forward blood flow. Cardiac dysfunction can contribute to both findings, although other causes of oliguria still require assessment.',
      },
      {
        id: 'B',
        text: 'Elevated cardiac filling pressures can coexist with inadequate forward flow to the organs.',
        explanation:
          'Cardiac dysfunction can produce congestion while organ perfusion remains inadequate. This working pattern supports urgent reassessment; the bedside findings alone do not prove one diagnosis or treatment.',
      },
      {
        id: 'C',
        text: 'The reduced urine output favors fluid depletion, making further volume replacement the leading strategy to discuss.',
        explanation:
          'Oliguria cannot establish fluid responsiveness. New respiratory and congestion findings are important when deciding whether additional fluid could help or harm.',
      },
      {
        id: 'D',
        text: 'The maintained pressure favors adequate organ flow, making the congestion the main unresolved problem to address.',
        explanation:
          'Compensatory mechanisms can preserve measured pressure despite impaired perfusion. Do not downgrade concern when mental-state, skin and urine findings remain abnormal.',
      },
    ],
    correct: 'B',
    takeaway:
      'A patient can be congested and poorly perfused at the same time. Low output does not predict fluid responsiveness. A trained team may assess stroke-volume change during a reversible preload change, then weigh the response against lung tolerance before deciding about fluid.',
    sources: ['acc-shock-2025', 'ssc-2026-dynamic'],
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
        text: 'Obtain a repeat arterial gas and wait for the result before deciding whether breathing support is necessary.',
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
        text: 'Increase oxygen until saturation reaches 100%, then reassess whether the shallower breathing has improved.',
        explanation:
          'A saturation target is individualized, and increasing oxygen alone does not correct inadequate ventilation. It cannot replace immediate airway and breathing assessment and support.',
      },
      {
        id: 'D',
        text: 'Arrange monitored transport to a higher level of care and leave breathing support to the receiving team.',
        explanation:
          'Higher-level care may be needed, but transfer arrangements do not remove the bedside team’s responsibility to respond to the current airway and breathing threat.',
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
    skill: 'prioritize_hypotheses',
    level: 'advanced',
    context:
      'A further prescribed fluid bag for Amara was planned before the new lung findings. Before starting it, the nurse finds increasing breathlessness, a new oxygen requirement and persistent low urine output. Blood pressure is 110/68 mmHg. The clinician has not yet been told about the respiratory change.',
    prompt:
      'Which response takes priority before carrying out the earlier fluid plan?',
    options: [
      {
        id: 'A',
        text: 'Start the planned bag and judge its effect from the next urine total before notifying the clinician.',
        explanation:
          'The plan predates a material change in respiratory status. Automatically administering more fluid could add harm and delay an individualized reassessment.',
      },
      {
        id: 'B',
        text: 'Request a smaller fluid bag without communicating the new oxygen requirement or lung findings.',
        explanation:
          'A smaller unexamined version of the old plan does not resolve the competing concerns. The clinician needs the new breathing, congestion and perfusion evidence.',
      },
      {
        id: 'C',
        text: 'Seek urgent clinical reassessment of breathing, perfusion and fluid tolerance before starting the bag.',
        explanation:
          'Escalate the changed findings and clarify the prescription before administration, while assessing and supporting the patient under local protocol. The next plan must weigh possible hypoperfusion against respiratory harm.',
      },
      {
        id: 'D',
        text: 'Replace the fluid prescription with a diuretic request based only on the new oxygen requirement.',
        explanation:
          'Congestion is a concern, but a treatment decision needs a wider assessment of the mechanism and current perfusion. One finding does not justify substituting a new treatment plan.',
      },
    ],
    correct: 'C',
    takeaway:
      'Recheck whether an earlier order still fits the current patient. Respiratory deterioration during a perfusion problem calls for urgent individualized review, not an automatic fluid increase or a nurse-selected replacement.',
    sources: ['nice-cg174', 'nice-ng253'],
  },
  {
    id: 'cardiorespiratory-review-transfer-copd',
    phase: 'transfer',
    topicId: 'cardiorespiratory-deterioration',
    skill: 'generate_solutions',
    level: 'advanced',
    context:
      'Nadia, a different patient, is admitted with a COPD exacerbation and previous hypercapnic respiratory failure. SpO₂ is within the documented individual target on controlled oxygen. Nadia is now newly drowsy and breathing more shallowly. An earlier arterial gas was acceptable for Nadia, but no gas has been checked since this change.',
    prompt:
      'Which plan best addresses the change despite the in-target saturation?',
    options: [
      {
        id: 'A',
        text: 'Reassess breathing and arousal, obtain urgent review and repeat blood-gas assessment under the pathway.',
        explanation:
          'A target SpO₂ does not assess carbon dioxide or pH. New drowsiness and shallow breathing require urgent assessment, including blood gases as indicated, to guide oxygen and ventilatory management.',
      },
      {
        id: 'B',
        text: 'Treat the drowsiness as expected chronic carbon dioxide retention and repeat observations at the routine interval.',
        explanation:
          'Previous hypercapnia does not make a new mental-state change expected or harmless. Compare with baseline and assess for acute deterioration and alternative causes.',
      },
      {
        id: 'C',
        text: 'Increase oxygen above the prescribed target and use the higher saturation to judge whether ventilation has recovered.',
        explanation:
          'More oxygen is not a measure or treatment of adequate ventilation. Oxygen and support decisions must reflect the patient’s condition, prescribed target, blood gases and clinical review.',
      },
      {
        id: 'D',
        text: 'Remove oxygen while waiting for review, because previous hypercapnic failure makes oxygen the presumed cause.',
        explanation:
          'Do not presume the cause or abruptly remove needed oxygen. Maintain appropriate oxygenation under the individualized pathway while urgently evaluating the new deterioration.',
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
      'Which assessment plan would best inform the team’s decision about additional fluid?',
    options: [
      {
        id: 'A',
        text: 'Use the recovered blood pressure as the main indication that another fluid challenge is likely to be tolerated.',
        explanation:
          'An improved pressure does not show whether cardiac output will increase with more preload, or whether more fluid will worsen congestion. It cannot establish fluid responsiveness or tolerance.',
      },
      {
        id: 'B',
        text: 'Use a single central venous pressure measurement to decide whether filling is adequate before reviewing the lung findings.',
        explanation:
          'A static filling-pressure measurement alone is a poor predictor of whether stroke volume will increase with fluid. The current breathing and congestion findings must remain part of the decision.',
      },
      {
        id: 'C',
        text: 'Use the low urine output as the principal test of fluid responsiveness while tracking pressure during an additional bolus.',
        explanation:
          'Oliguria identifies a problem but does not predict the response to additional fluid. In a patient with new respiratory concerns, it should not be the sole reason to give another bolus.',
      },
      {
        id: 'D',
        text: 'Request a reversible passive leg raise with measured stroke-volume response, interpreted alongside breathing and congestion.',
        explanation:
          'When appropriate and performed by a trained team, a dynamic, flow-measured response helps assess fluid responsiveness without first giving fluid. A positive response is not an automatic fluid indication: current perfusion, congestion, tolerability and contraindications still matter.',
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
      'Hugo, 74, is admitted with pneumonia and a history of heart failure. After treatment, respiratory rate falls from 32 to 22/min and blood pressure rises from 92/58 to 118/72 mmHg. SpO₂ rises from 92% to 95%, but oxygen has increased from 4 to 6 L/min by nasal cannula. Hugo is newly confused, has cool hands and has passed 15 mL of urine in each of two measured hours. The collection has been verified.',
    prompt: 'Which summary best guides the next nursing response?',
    options: [
      {
        id: 'A',
        text: 'Some observations improved, but greater oxygen support and new perfusion concerns require urgent reassessment.',
        explanation:
          'The apparent gains do not establish recovery: support has increased and new end-organ and peripheral concerns remain. Escalate the mixed response for individualized respiratory and circulatory assessment.',
      },
      {
        id: 'B',
        text: 'The improved pressure and respiratory rate support continuing unchanged while the urine output catches up.',
        explanation:
          'Urine response can lag, but that does not safely account for new confusion, cool hands and an increased oxygen requirement. The full pattern needs timely review.',
      },
      {
        id: 'C',
        text: 'The higher saturation establishes respiratory recovery; the remaining findings should be managed as a kidney problem.',
        explanation:
          'A higher saturation achieved with more oxygen does not establish improved respiratory function. The changes span more than one system and should be assessed together.',
      },
      {
        id: 'D',
        text: 'The low urine output establishes a fluid deficit; restoring urine output should take priority over the oxygen change.',
        explanation:
          'Oliguria does not establish fluid depletion or justify discounting respiratory status. The next fluid and treatment decisions need assessment of both perfusion and fluid tolerance.',
      },
    ],
    correct: 'A',
    takeaway:
      'Evaluate recovery across breathing, required support and organ perfusion. Discordant improvement is a reason to reassess the plan, not to average reassuring and concerning findings into a verdict of stability.',
    sources: ['nice-ng253', 'nice-cg187', 'nice-cg50'],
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
