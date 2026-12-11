import type { RemediationPack, RemediationStep } from '../remediation-types'
import { contentRevision } from '../sessions'

// Original educational drafts; qualified review is pending. The source record
// documents intended scope and evidence limits. No doses or correction rates.
const steps: RemediationStep[] = [
  {
    id: 'renal-review-output-trend',
    phase: 'diagnostic',
    topicId: 'renal-metabolic',
    skill: 'recognize_cues',
    level: 'foundation',
    context:
      'Nadia weighs 68 kg and was admitted with vomiting and poor intake. Urine output has fallen from about 50 mL/hour yesterday to 20 mL/hour for the past seven hours. The catheter tubing is patent and the bladder scan shows little retained urine. The latest creatinine result is still pending.',
    prompt:
      'Which interpretation should guide the nurse’s update during rounds?',
    options: [
      {
        id: 'A',
        text: 'The sustained fall in output needs assessment now, even before the next creatinine result.',
        explanation:
          'Output can signal an acute kidney or perfusion problem before a new creatinine result is available.',
      },
      {
        id: 'B',
        text: 'The low bladder volume makes the output change less useful until creatinine confirms a kidney problem.',
        explanation:
          'A low bladder volume reduces concern for bladder retention; it does not make sustained low urine production reassuring.',
      },
      {
        id: 'C',
        text: 'The reduced intake explains the output change, so the main task is documenting the next shift’s balance.',
        explanation:
          'Poor intake may contribute to reduced perfusion, but that explanation calls for assessment rather than observation alone.',
      },
      {
        id: 'D',
        text: 'The patent catheter makes urine output a less reliable finding than yesterday’s kidney results.',
        explanation:
          'A functioning drainage system makes the measured output more interpretable; yesterday’s results cannot establish the current state.',
      },
    ],
    correct: 'A',
    takeaway:
      'Reduced kidney perfusion can lower urine production. A sustained drop needs patient, fluid and drainage assessment rather than waiting for one laboratory value.',
    sources: ['nice-aki-detection'],
  },
  {
    id: 'renal-review-baseline-creatinine',
    phase: 'diagnostic',
    topicId: 'renal-metabolic',
    skill: 'analyze_cues',
    level: 'foundation',
    context:
      'Nadia’s creatinine was 0.6 mg/dL before this illness and is now 1.1 mg/dL, measured 36 hours later. The laboratory’s reference interval extends to 1.2 mg/dL. A colleague describes the result as normal. Urine output remains below Nadia’s previous pattern.',
    prompt: 'How should the nurse clarify the result?',
    options: [
      {
        id: 'A',
        text: 'The result is within the laboratory interval, so the output trend should be assessed separately.',
        explanation:
          'The population reference interval does not replace comparison with this patient’s baseline.',
      },
      {
        id: 'B',
        text: 'The change mainly suggests chronic kidney disease because both results fall near the reference interval.',
        explanation:
          'A documented rise over 36 hours supports an acute change; these findings do not establish chronic disease.',
      },
      {
        id: 'C',
        text: 'The rapid rise from Nadia’s baseline is clinically important despite the laboratory reference interval.',
        explanation:
          'The absolute and relative increase over this short interval meet established creatinine criteria for acute kidney injury.',
      },
      {
        id: 'D',
        text: 'The result becomes important only if a second value rises above the laboratory interval.',
        explanation:
          'Waiting for the reference limit to be crossed could delay recognition of an already significant baseline change.',
      },
    ],
    correct: 'C',
    takeaway:
      'Interpret creatinine against baseline and time. A value can remain inside a laboratory interval while showing a meaningful acute loss of kidney function.',
    sources: ['nice-aki-detection'],
  },
  {
    id: 'renal-review-losses-and-edema',
    phase: 'focused',
    topicId: 'renal-metabolic',
    skill: 'prioritize_hypotheses',
    level: 'challenge',
    context:
      'Nadia has heart failure and mild ankle edema that is unchanged from home. There have been frequent watery stools and little oral intake for two days. Weight is down, blood pressure is lower than baseline, and Nadia becomes dizzy on standing. The lungs are clear and there is no new oxygen requirement. Creatinine is rising and urine output remains low.',
    prompt:
      'Which interpretation best supports the team’s next fluid assessment?',
    options: [
      {
        id: 'A',
        text: 'Persistent ankle edema makes congestion the leading explanation for the kidney change.',
        explanation:
          'Edema matters, but unchanged peripheral edema should not outweigh the new losses, weight decline and postural symptoms.',
      },
      {
        id: 'B',
        text: 'Gastrointestinal losses may have reduced circulating volume despite the pre-existing ankle edema.',
        explanation:
          'Losses can reduce blood volume and kidney perfusion while fluid remains in peripheral tissues; integrate the recent history with examination.',
      },
      {
        id: 'C',
        text: 'The creatinine rise makes intrinsic kidney injury more likely than a circulation-related problem.',
        explanation:
          'Creatinine identifies impaired function but cannot, by itself, establish the cause or exclude reduced renal perfusion.',
      },
      {
        id: 'D',
        text: 'Heart failure makes the earlier fluid history less informative than the presence of edema today.',
        explanation:
          'Comorbidity increases the need to integrate history and examination; it does not remove the significance of current losses.',
      },
    ],
    correct: 'B',
    takeaway:
      'Use the whole fluid picture. Losses, weight, perfusion, breathing and examination guide reassessment; edema alone cannot determine the next fluid plan.',
    sources: ['nice-fluid-assessment'],
  },
  {
    id: 'renal-review-potassium-sample',
    phase: 'focused',
    topicId: 'renal-metabolic',
    skill: 'generate_solutions',
    level: 'challenge',
    context:
      'A difficult blood draw reports potassium of 6.7 mmol/L and the laboratory flags hemolysis. Nadia is awake and denies chest pain, but kidney function has worsened. No current ECG has been obtained. The nurse must address both a possible sampling error and the possibility of true potassium elevation.',
    prompt: 'Which next step best handles that uncertainty?',
    options: [
      {
        id: 'A',
        text: 'Obtain a repeat sample first and defer ECG assessment until a reliable result is available.',
        explanation:
          'A repeat is needed, but it should not become a reason to postpone assessment of a potentially dangerous result.',
      },
      {
        id: 'B',
        text: 'Treat the reported number as confirmed and ask the team to choose therapy without another sample.',
        explanation:
          'Clinical risk needs urgent assessment while a properly collected sample clarifies whether the elevation is genuine.',
      },
      {
        id: 'C',
        text: 'Use the absence of chest pain to arrange a repeat with the next scheduled laboratory round.',
        explanation:
          'Symptoms and appearance do not reliably exclude dangerous hyperkalemia, particularly with worsening kidney function.',
      },
      {
        id: 'D',
        text: 'Escalate for prompt bedside and ECG assessment while obtaining an urgent, properly collected repeat sample.',
        explanation:
          'Assessment and confirmation can proceed together, balancing sampling uncertainty against possible cardiac risk.',
      },
    ],
    correct: 'D',
    takeaway:
      'Damaged cells in a sample can release potassium and falsely raise the result. Confirm the sample while assessing the patient and current rhythm.',
    sources: ['ukka-laboratory', 'ukka-ecg-risk'],
  },
  {
    id: 'renal-review-potassium-ecg',
    phase: 'priority',
    topicId: 'renal-metabolic',
    skill: 'take_action',
    level: 'challenge',
    context:
      'The repeat non-hemolyzed potassium is 6.8 mmol/L. Nadia now reports lightheadedness, the pulse is 46/min and a new ECG shows QRS widening. Blood pressure has fallen to 96/58 mmHg. The emergency response team can attend the bedside.',
    prompt: 'Which response should the nurse initiate?',
    options: [
      {
        id: 'A',
        text: 'Activate urgent bedside help, maintain cardiac monitoring and prepare protocol-directed emergency treatment.',
        explanation:
          'Confirmed severe potassium elevation with conduction change and symptoms requires a prompt monitored response.',
      },
      {
        id: 'B',
        text: 'Request a potassium-removal medicine and reassess the ECG after its expected effect.',
        explanation:
          'Potassium removal may be part of treatment, but waiting for it does not address the immediate conduction risk.',
      },
      {
        id: 'C',
        text: 'Prioritize a fluid challenge for the lower pressure and review the potassium after urine output responds.',
        explanation:
          'Fluid assessment remains important, but it must not postpone the emergency response to the current rhythm and potassium findings.',
      },
      {
        id: 'D',
        text: 'Send another confirmatory sample and keep the current plan until the repeat verifies the rise.',
        explanation:
          'There is already a reliable result plus a new conduction abnormality; further sampling should not delay emergency care.',
      },
    ],
    correct: 'A',
    takeaway:
      'Excess extracellular potassium can disturb cardiac conduction. A changing ECG and symptoms require the local emergency pathway while the team addresses potassium control.',
    sources: ['ukka-ecg-risk', 'ukka-escalation'],
  },
  {
    id: 'renal-review-acid-base-reassessment',
    phase: 'priority',
    topicId: 'renal-metabolic',
    skill: 'evaluate_outcomes',
    level: 'challenge',
    context:
      'After initial team treatment, Nadia’s potassium has fallen to 5.7 mmol/L. During reassessment, bicarbonate has fallen from 16 to 10 mmol/L and venous pH from 7.28 to 7.17. Breathing is deeper and faster, Nadia is becoming fatigued, and blood pressure is 90/54 mmHg. Urine output remains low. A colleague points to the improved potassium as evidence that the current plan is working.',
    prompt: 'Which response best evaluates the overall trend?',
    options: [
      {
        id: 'A',
        text: 'The deeper breathing supports recovery because it is compensating for the low bicarbonate.',
        explanation:
          'Compensatory breathing can occur while metabolic acidosis worsens; the falling pH, fatigue and pressure still require escalation.',
      },
      {
        id: 'B',
        text: 'The potassium improvement makes the acid–base findings a secondary issue for the next renal review.',
        explanation:
          'Improvement in one value does not make worsening acidemia and circulation safe to defer.',
      },
      {
        id: 'C',
        text: 'Potassium has improved, but worsening acidemia and perfusion need urgent reassessment with the renal or critical care team.',
        explanation:
          'The combined trajectory suggests ongoing serious deterioration. The team must reassess causes, support and the possible need for advanced renal care.',
      },
      {
        id: 'D',
        text: 'The faster breathing favors anxiety as the explanation, so reassess the blood gas after Nadia settles.',
        explanation:
          'Anxiety does not adequately explain the measured fall in bicarbonate and pH alongside hypotension and low output.',
      },
    ],
    correct: 'C',
    takeaway:
      'Falling bicarbonate and pH show worsening acid–base balance; deep breathing may be compensation. Evaluate circulation, fatigue and urine output alongside the treated potassium.',
    sources: ['nice-aki-escalation', 'nice-fluid-reassessment'],
  },
  {
    id: 'renal-review-transfer-congestion',
    phase: 'transfer',
    topicId: 'renal-metabolic',
    skill: 'analyze_cues',
    level: 'advanced',
    context:
      'Consider a different patient, Ellis, with heart failure and reduced urine output. An earlier PRN order allows a fluid bolus for low output, and another bolus is being prepared. Since the last assessment, Ellis has developed breathlessness at rest, new basal crackles and a higher oxygen requirement. Jugular venous pressure is raised and weight is up. Blood pressure is near baseline, but creatinine has risen.',
    prompt:
      'What should guide the nurse’s response before that bolus is started?',
    options: [
      {
        id: 'A',
        text: 'The creatinine and urine-output changes favor giving the bolus, with breathing reassessed afterward.',
        explanation:
          'Low output and creatinine do not prove fluid responsiveness; the new respiratory and congestion findings need assessment first.',
      },
      {
        id: 'B',
        text: 'The new breathing and congestion findings call for pausing the planned bolus and urgent bedside review of fluid and perfusion status.',
        explanation:
          'Current signs may indicate fluid intolerance. The plan must be reassessed rather than carried forward from an earlier isolated trigger.',
      },
      {
        id: 'C',
        text: 'The unchanged pressure favors checking the urinary tract first while keeping the earlier fluid plan.',
        explanation:
          'A stable pressure does not resolve the new respiratory risk; urinary evaluation must not delay reassessment of the fluid plan.',
      },
      {
        id: 'D',
        text: 'The edema and raised venous pressure justify replacing the bolus with an extra diuretic dose before review.',
        explanation:
          'Congestion needs attention, but the nurse should obtain an individualized team plan rather than independently substitute a medication order.',
      },
    ],
    correct: 'B',
    takeaway:
      'The same low-output cue can lead to a different next step when breathing and congestion change. Reassess the patient before repeating an earlier fluid strategy.',
    sources: ['nice-fluid-assessment', 'nice-fluid-reassessment'],
  },
  {
    id: 'renal-review-transfer-medicines',
    phase: 'transfer',
    topicId: 'renal-metabolic',
    skill: 'generate_solutions',
    level: 'advanced',
    context:
      'A different patient, Rowan, has heart failure and takes lisinopril and spironolactone. Rowan has had diarrhea and poor intake for two days and recently added an over-the-counter NSAID for back pain. Creatinine has risen from baseline and potassium is now 5.8 mmol/L. There are no new ECG changes, but Rowan is dizzy on standing. The team is reviewing today’s medication administration and follow-up.',
    prompt:
      'Which plan should the nurse request from the prescriber and pharmacist?',
    options: [
      {
        id: 'A',
        text: 'Review the newly added NSAID, but preserve the heart-failure regimen without reassessment because it was previously tolerated.',
        explanation:
          'The NSAID is relevant, but acute illness and kidney changes can also alter the safety of established medicines.',
      },
      {
        id: 'B',
        text: 'Concentrate on dietary potassium restriction and repeat testing before reconsidering the prescribed medicines.',
        explanation:
          'Dietary review does not replace assessment of medication and acute-illness contributors to hyperkalemia.',
      },
      {
        id: 'C',
        text: 'Replace the long-term heart-failure regimen with permanent discontinuation instructions before discharge planning.',
        explanation:
          'Acute risk may require temporary changes, but permanent withdrawal without an individualized benefit–risk review can remove useful treatment.',
      },
      {
        id: 'D',
        text: 'Review all relevant medicines against the acute trends, agree any temporary holds or adjustments, and document monitoring and restart criteria.',
        explanation:
          'The plan should balance current kidney, potassium and volume risks with the indications for long-term therapy, within prescribing and local-protocol roles.',
      },
    ],
    correct: 'D',
    takeaway:
      'Previously tolerated medicines still need review during acute illness. Carry forward both the immediate safety plan and how longer-term treatment will be reconsidered.',
    sources: [
      'ukka-medication-review',
      'ukka-aki-medicines',
      'nice-aki-medicines',
    ],
  },
  {
    id: 'renal-review-delayed-new-patient',
    phase: 'recheck',
    topicId: 'renal-metabolic',
    skill: 'prioritize_hypotheses',
    level: 'challenge',
    context:
      'At a later session, consider a new patient, Cameron, recovering from an infection. Urine output has fallen substantially and creatinine has risen from 1.3 to 2.1 mg/dL over 36 hours. A reliable, non-hemolyzed sample shows potassium rising from 5.2 to 6.6 mmol/L. Cameron reports new leg weakness but denies chest pain; blood pressure is near baseline. Yesterday’s ECG was unremarkable, and no current ECG has been obtained.',
    prompt: 'Which plan best fits the current findings?',
    options: [
      {
        id: 'A',
        text: 'Use yesterday’s ECG and the stable pressure to arrange potassium review after the next routine sample.',
        explanation:
          'An earlier ECG and maintained pressure do not establish safety after a new severe potassium rise.',
      },
      {
        id: 'B',
        text: 'Request a fluid trial for the low output and reassess the potassium once renal perfusion improves.',
        explanation:
          'Fluid assessment may be needed, but it cannot defer the immediate evaluation of severe potassium elevation and weakness.',
      },
      {
        id: 'C',
        text: 'Escalate for urgent clinical and current ECG assessment with monitored, protocol-directed management of the potassium risk.',
        explanation:
          'The reliable potassium rise, kidney-function change and new symptoms warrant prompt assessment even without chest pain or an abnormal earlier ECG.',
      },
      {
        id: 'D',
        text: 'Prioritize imaging for urinary obstruction and use those results to determine the urgency of potassium management.',
        explanation:
          'Investigating the cause of low output is useful, but the present potassium risk needs attention while that investigation proceeds.',
      },
    ],
    correct: 'C',
    takeaway:
      'Recheck the reasoning in a different patient: current trajectory and symptoms outrank a reassuring historical result. Assess the urgent risk while investigating its cause.',
    sources: ['ukka-ecg-risk', 'ukka-escalation'],
  },
]

export const renalMetabolicRemediationPack: RemediationPack = {
  id: 'renal-metabolic',
  title: 'Renal and metabolic trends',
  subtitle: 'Urine output, potassium and changing fluid balance',
  description:
    'Connect kidney-function changes with fluid status, electrolyte risk and the next assessment.',
  practiceCollectionId: 'renal-metabolic',
  revision: `renal-review-1:${contentRevision(steps)}`,
  reviewStatus: 'educational-draft',
  steps,
}
