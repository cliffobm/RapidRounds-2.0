import type { ChoiceDraftV2, QuestionDraftV2 } from '@/lib/cjis/question-v2'

// Bounded editorial revisions from the independent product/content sample.
// These remain drafts: source checks and item-writing rules are not clinical
// approval, empirical difficulty calibration or evidence of learning benefit.
const yes = (
  text: string,
  explanation: string,
  cues: number[]
): ChoiceDraftV2 => ({ text, explanation, cues })
const no = (
  text: string,
  explanation: string,
  plausible: string,
  error: NonNullable<ChoiceDraftV2['error']>,
  cues: number[]
): ChoiceDraftV2 => ({ text, explanation, plausible, error, cues })

const refs = {
  mi: 'https://www.ahajournals.org/doi/full/10.1161/CIR.0000000000001477',
  sepsis:
    'https://www.sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-campaign-international-guidelines-for-management-of-sepsis-and-septic-shock-2026',
  stroke: 'https://www.ahajournals.org/doi/full/10.1161/STR.0000000000000513',
  copd: 'https://www.nice.org.uk/guidance/ng115/chapter/Recommendations#managing-exacerbations-of-copd',
  potassium:
    'https://guidelines.ukkidney.org/hyperkalaemia/11-1-ii-hyperkalaemia-in-hospital/11-1-2-ii-hyperkalaemia-in-hospital-14-1-14-2/',
  fluids:
    'https://www.nice.org.uk/guidance/cg174/chapter/Recommendations#principles-and-protocols-for-intravenous-fluid-therapy',
  obstruction: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9846865/',
  lithium:
    'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1c320bff-b4d5-42f2-b2b5-238564fe9589',
  naloxone:
    'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d2f5bfa0-933e-46d0-8b1a-9f90e6aaba54',
} as const

type Revision = Partial<
  Omit<QuestionDraftV2, 'id' | 'correct' | 'revision'>
> & {
  /** Stable A-D key; a changed key requires a separate adjudicated revision. */
  correct: QuestionDraftV2['correct']
}
const revisions: Record<string, Revision> = {
  'v2-cv-ami-c2': {
    correct: 2,
    scenario:
      'Drew has chronic kidney disease and previous mildly elevated troponin results. Today exertional chest pressure persists after stopping activity. Using the same high-sensitivity assay, troponin rises from 32 to 118 ng/L over two hours. The laboratory reports a sex-specific 99th-percentile upper reference limit of 14 ng/L for Drew. A repeat ECG shows new lateral ST depression.',
    cues: [
      'Chronic kidney disease with previously elevated troponin',
      'Persistent exertional chest pressure',
      'Same-assay rise from 32 to 118 ng/L in two hours; applicable upper reference limit 14 ng/L',
      'New lateral ST depression',
    ],
    question:
      'Which interpretation should lead the handoff to the coronary team?',
    options: [
      no(
        'Chronic myocardial injury related to kidney disease, with symptoms assessed separately.',
        'Chronic kidney disease can coexist with a persistently elevated troponin, but it does not explain away this new same-assay rise with concurrent symptoms and ECG change. Treating the findings as separate loses the evidence of an acute ischemic process.',
        'Previous elevated values make a chronic baseline explanation familiar.',
        'outdated_data',
        [0, 1, 2, 3]
      ),
      no(
        'A supply-demand mechanism inferred from the renal impairment and elevated troponin.',
        'Kidney impairment does not establish a current oxygen supply-demand trigger or the mechanism of infarction. The urgent task is to communicate acute injury with ischemic evidence while the team determines the cause.',
        'Troponin elevation in chronic illness may be attributed to a secondary mechanism.',
        'premature_closure',
        [0, 1, 2, 3]
      ),
      yes(
        'Acute myocardial injury with new ischemic evidence requiring urgent coronary assessment.',
        'The substantial rise on serial testing, with values above the applicable 99th-percentile reference limit, supports acute myocardial injury. Persistent ischemic-type discomfort and new ST depression provide accompanying evidence of ischemia. Chronic kidney disease complicates interpretation but does not remove the significance of this concordant change; the coronary team must evaluate the infarction mechanism and treatment.',
        [1, 2, 3]
      ),
      no(
        'An evolving biomarker abnormality needing a further sample before an ischemic interpretation.',
        'Further samples may help characterize the course, but the existing serial rise, assay threshold, symptoms and new ECG changes already justify urgent ischemia assessment. Another result is not a prerequisite for escalating these combined findings.',
        'Serial biomarker testing is important when a baseline is already abnormal.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
    ],
    debrief:
      'Compare the current assay-specific trajectory with the clinical presentation. Acute injury requires a rise or fall with a value above the applicable reference limit; ischemic symptoms and ECG changes determine why that injury is concerning. Neither a single elevated value nor kidney disease identifies the mechanism by itself.',
    referenceUrls: [refs.mi],
  },
  'v2-cv-sepsis-f3': {
    correct: 2,
    scenario:
      'A client is being assessed for suspected pneumonia. Lactate is 3.1 mmol/L, above the laboratory reference range. The cause of the elevation has not yet been established. The nurse is preparing a handoff before the repeat bedside assessment.',
    question: 'Which interpretation of this lactate result is best supported?',
    options: [
      no(
        'A circulating-volume deficit whose magnitude can be estimated from the lactate result.',
        'Lactate is not a measurement of blood volume or a calculation of the required fluid dose. Assess perfusion, losses and response to treatment before selecting an individualized fluid plan.',
        'Lactate is commonly followed while fluid resuscitation is being delivered.',
        'cue_misinterpretation',
        [0, 1]
      ),
      no(
        'Impaired oxygen delivery as the leading mechanism of the raised lactate concentration.',
        'Hypoperfusion is one important explanation, but a raised lactate can also reflect increased adrenergic metabolism or reduced clearance. The result alone does not rank these mechanisms for this client.',
        'Lactate is often associated with anaerobic metabolism and tissue hypoxia.',
        'premature_closure',
        [0, 1]
      ),
      yes(
        'Possible hypoperfusion requiring assessment alongside other causes of raised lactate.',
        'An elevated lactate adds concern during suspected infection and should prompt interpretation with circulation, mentation, urine output and the clinical course. Reduced perfusion, accelerated metabolism and impaired clearance can contribute. The result helps risk assessment but cannot independently establish septic shock, its mechanism or a fluid prescription.',
        [0, 1]
      ),
      no(
        'Infection-related vasodilation sufficient to classify the presentation as septic shock.',
        'Suspected infection and a raised lactate do not establish the complete shock state. Current hemodynamics, treatment requirements and other clinical findings are needed; assigning a shock mechanism now goes beyond the available evidence.',
        'Infection, vasodilation and lactate elevation are often discussed together in septic shock.',
        'cue_misinterpretation',
        [0, 1]
      ),
    ],
    debrief:
      'Use lactate as a reason to look more closely, not as a substitute for the bedside assessment. State the finding and what is still unknown so the team can evaluate perfusion and follow the response in context.',
    referenceUrls: [refs.sepsis],
  },
  'v2-ac-neuro-template-advanced-wake-up-deficit-with-uncertain-onset': {
    correct: 1,
    primaryCompetency: 'analyze_cues',
    scenario:
      'A client wakes at 06:30 with aphasia and right-arm weakness. Their spouse last observed normal conversation and movement at 22:00 before sleep. The client briefly awakened at 03:00 but did not speak or move out of bed, and no one assessed neurologic function then. Current glucose is 110 mg/dL and the deficits remain disabling. Blood pressure is elevated and the stroke team is assembling.',
    question:
      'Which timeline should the nurse report for urgent stroke-team treatment selection?',
    options: [
      no(
        'Onset at 22:00 and discovery at 06:30, using the bedtime observation as the start.',
        '22:00 is the last observed normal function, not a witnessed onset. Calling it the actual onset falsely narrows an interval of uncertainty and may distort treatment selection.',
        'The last normal observation is a reliable documented time and may be mistaken for the event time.',
        'cue_misinterpretation',
        [0, 1, 2]
      ),
      yes(
        'Last known well at 22:00 and discovery at 06:30, with actual onset still uncertain.',
        'The spouse supplies a functional baseline at 22:00; 06:30 is when the deficits were discovered. The unassessed 03:00 awakening establishes neither normal neurologic function nor onset. Report the persistent deficits, glucose and blood pressure alongside both times so the specialist team can assess imaging-based options and treatment criteria without invented certainty.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Last known well at 03:00 and discovery at 06:30, based on the overnight awakening.',
        'Being awake does not document normal language or limb function. Without an assessment at 03:00, moving the baseline forward would make the apparent treatment interval unjustifiably shorter.',
        'A report of waking during the night can sound like evidence of neurologic normality.',
        'outdated_data',
        [0, 1, 2, 3]
      ),
      no(
        'Last known well and onset at 06:30, based on the first report of focal symptoms.',
        'First recognition of symptoms is the discovery time. It does not show that the client was neurologically normal immediately beforehand; the stroke may have begun during sleep.',
        'The time of the first symptom report is concrete and easy to document.',
        'cue_misinterpretation',
        [0, 1, 2, 3]
      ),
    ],
    debrief:
      'A precise handoff preserves uncertainty rather than erasing it. Time-linked normal function, discovery, current deficits and relevant findings help the stroke team select urgent investigations and therapies. Uncertain onset does not authorize a nursing exclusion from treatment.',
    referenceUrls: [refs.stroke],
  },
  'v2-ac-pulm-template-challenge-hypercapnia-despite-acceptable-saturation': {
    correct: 1,
    primaryCompetency: 'take_action',
    scenario:
      'A client with a COPD exacerbation remains within the prescribed oxygen saturation target. After initial bronchodilator and medical treatment, the client becomes more drowsy over an hour. Repeat blood gas shows rising carbon dioxide with a falling pH. Work of breathing remains increased and the nurse is coordinating an urgent reassessment.',
    question: 'Which request best addresses the deteriorating ventilation?',
    options: [
      no(
        'Further bronchodilator treatment, using the next respiratory-rate trend to judge ventilatory recovery.',
        'Bronchodilators may remain part of treatment, but respiratory rate alone does not measure alveolar ventilation or resolve the worsening acidosis. Drowsiness and the gas trajectory need an urgent ventilation and airway review now.',
        'Airflow obstruction is central to a COPD exacerbation, so another bronchodilator may appear to address its cause.',
        'misprioritization',
        [1, 2, 3]
      ),
      yes(
        'Urgent airway and ventilation review, with repeat gas assessment and readiness for assisted ventilation.',
        'Rising PaCO₂ with a falling pH indicates inadequate carbon dioxide clearance; increasing drowsiness raises concern about exhaustion and airway protection. Oxygen saturation measures oxygenation and may remain in target while alveolar ventilation fails. Escalate promptly for team-directed support and repeat gas assessment; suitability for NIV or intubation requires clinical review, trained staff and the care plan.',
        [0, 1, 2, 3]
      ),
      no(
        'Continuation of the prescribed oxygen plan, using serial oximetry to judge the response to treatment.',
        'The oxygen target should be maintained, but oximetry cannot measure carbon dioxide retention or respiratory acidosis. Continuing observation on that measure alone overlooks the worsening consciousness and blood gas.',
        'An individualized oxygen target provides a clear familiar monitoring endpoint.',
        'cue_misinterpretation',
        [0, 1, 2, 3]
      ),
      no(
        'A lower oxygen target, followed by gas reassessment to decide whether ventilation support is required.',
        'Controlled oxygen matters in COPD, but this client is already within the prescribed target. Lowering oxygen below that target may add hypoxemia and does not correct failing ventilation; it should not precede the urgent support review.',
        'Oxygen-associated hypercapnia is a recognized concern during COPD care.',
        'premature_closure',
        [0, 1, 2]
      ),
    ],
    debrief:
      'Follow oxygenation and ventilation separately. A satisfactory saturation does not explain a worsening pH, rising PaCO₂ or declining alertness. Escalation should communicate the trajectory and support need rather than merely request a different oxygen setting.',
    referenceUrls: [refs.copd],
  },
  'v2-renal-f-potassium': {
    correct: 2,
    question:
      'Which interpretation of the result and ECG should lead the escalation call?',
    options: [
      no(
        'The ECG supports a lower immediate rhythm risk while repeat chemistry establishes the trend.',
        'The ECG cannot reliably downgrade the risk of a confirmed potassium of 6.8 mmol/L. Repeat testing can follow response and clarify changes, but an initially unremarkable tracing does not establish a safe interval for routine observation.',
        'ECG abnormalities are familiar indicators of potassium effects on cardiac conduction.',
        'cue_misinterpretation',
        [0, 1, 2]
      ),
      no(
        'The kidney dysfunction raises concern, with a repeat ECG needed to set the treatment urgency.',
        'Reduced renal excretion increases concern, but a repeat ECG is not the gate for action. Confirmed severe hyperkalemia warrants the urgent pathway and monitoring even before an electrical complication appears.',
        'Serial ECG assessment seems a practical way to detect when a biochemical disturbance becomes dangerous.',
        'misprioritization',
        [0, 1, 2]
      ),
      yes(
        'Confirmed severe hyperkalemia requires urgent review despite the initial ECG appearance.',
        'The potassium concentration is severely elevated on a nonhemolyzed specimen, and acute kidney dysfunction may limit excretion. Hyperkalemia can alter myocardial membrane excitability without a predictable progression of ECG changes. Activate the urgent assessment and prescribed treatment pathway with cardiac monitoring; absence of characteristic changes does not establish protection from arrhythmia.',
        [0, 1, 2]
      ),
      no(
        'The ECG favors a potassium shift between compartments over reduced renal potassium elimination.',
        'ECG appearance does not identify the mechanism producing the concentration. A shift and impaired elimination can coexist; the unremarkable tracing cannot distinguish them or cancel the severe measured abnormality.',
        'A biochemical abnormality without its expected electrical pattern may suggest a temporary distribution effect.',
        'premature_closure',
        [0, 1, 2]
      ),
    ],
    debrief:
      'Report the confirmed biochemical severity, kidney context and current ECG together. Use the tracing for surveillance and treatment decisions within the pathway, while recognizing that a reassuring appearance cannot rule out dangerous hyperkalemia.',
    referenceUrls: [refs.potassium],
  },
  'v2-renal-c-fluid': {
    correct: 1,
    question:
      'Which plan best uses the response before the optional next fluid bolus?',
    options: [
      no(
        'Repeat the cautious bolus and use the next urine-output interval to assess circulating-volume recovery.',
        'Urine output is important, but persistent oliguria does not establish ongoing fluid responsiveness. With little pressure benefit and new respiratory findings, another bolus may worsen congestion before providing useful information.',
        'Oliguria after an initial bolus may be interpreted as persisting volume depletion.',
        'cue_misinterpretation',
        [0, 1, 2, 3]
      ),
      yes(
        'Reassess perfusion and respiratory fluid tolerance with the team before giving further fluid.',
        'There has been little observable circulatory benefit while new crackles and rising oxygen need suggest declining fluid tolerance. Heart failure can increase vulnerability to pulmonary congestion, and impaired kidney excretion can prolong a positive balance. Reassess the cause of oliguria, current perfusion and respiratory status together; the team should individualize further treatment rather than repeat the optional bolus automatically.',
        [0, 1, 2, 3]
      ),
      no(
        'Prioritize review for a diuretic dose, using the new crackles as evidence that fluid removal is the next step.',
        'Congestion needs prompt review, but crackles alone do not define the full hemodynamic state or prove that immediate fluid removal is appropriate. The poor pressure response and ongoing oliguria require a combined perfusion and respiratory assessment first.',
        'Heart failure, crackles and increasing oxygen support suggest fluid accumulation.',
        'premature_closure',
        [0, 1, 2, 3]
      ),
      no(
        'Prioritize an obstruction assessment and retain the optional bolus while the kidney cause is clarified.',
        'Obstruction is a relevant cause of oliguria and may need assessment, but it does not explain away the new respiratory intolerance. Keeping the bolus plan unchanged while investigating a cause misses the adverse treatment trajectory.',
        'Persistent oliguria after fluid can indicate a postrenal problem rather than inadequate volume.',
        'misprioritization',
        [0, 1, 2]
      ),
    ],
    debrief:
      'Judge a fluid trial by both benefit and tolerance. A low urine total is not a standing instruction for more fluid, and congestion is not a complete hemodynamic diagnosis. The next plan should account for circulation, breathing and excretion together.',
    referenceUrls: [refs.fluids],
  },
  'v2-renal-a-diuresis': {
    correct: 1,
    options: [
      no(
        'Continue the existing replacement plan and use the next creatinine trend to decide whether losses need correction.',
        'Falling creatinine supports improving filtration after relief, but it cannot establish adequate circulating volume or electrolyte stability. The current thirst, falling pressure and potassium trajectory already call for review of the plan rather than waiting for another filtration marker.',
        'Creatinine is a familiar objective recovery marker after obstruction is relieved.',
        'outdated_data',
        [0, 1, 2, 3, 4, 5]
      ),
      yes(
        'Escalate the ongoing losses and individualize fluid, electrolyte and monitoring plans with the team.',
        'Post-obstructive diuresis can combine excretion of retained solute and water with temporarily impaired tubular concentrating function. Creatinine may improve while large urinary losses cause hypovolemia and electrolyte depletion. The falling weight, pressure and potassium justify prompt reassessment of volume status, timed output and serial chemistry, with replacement tailored to the current deficits and continuing losses rather than a universal fraction.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Match each urine loss milliliter-for-milliliter until the output returns to the preobstruction rate.',
        'Full matching appears to prevent a negative balance, but a fixed rule may perpetuate diuresis or overreplace a client who is still eliminating excess retained fluid. The appropriate replacement depends on current volume status, electrolytes and the trajectory, with repeat reassessment.',
        'Replacing the measured output exactly appears to maintain a stable circulation.',
        'cue_misinterpretation',
        [0, 1, 3, 4, 5]
      ),
      no(
        'Emphasize oral replacement for thirst and adjust potassium after clarifying whether the urine loss persists.',
        'Oral intake may contribute if safe and sufficient, but thirst does not quantify the deficit or replacement needs. The concurrent falling pressure and serial potassium loss need present clinical and laboratory review, rather than postponing electrolyte planning until a later output interval.',
        'Thirst provides a physiologic drive to replace water during an apparently recovering kidney problem.',
        'misprioritization',
        [1, 2, 3, 4, 5]
      ),
    ],
    debrief:
      'Separate recovery of filtration from recovery of fluid and electrolyte control. After obstruction relief, brisk output can be beneficial and hazardous at the same time. Base replacement and surveillance on the evolving balance and clinical response.',
    referenceUrls: [refs.obstruction, refs.fluids],
  },
  'v2-ncjmm-sepsis-advanced-fluid-tolerance': {
    correct: 3,
    options: [
      no(
        'Use another small crystalloid trial as the main next step, then judge the need for pressure support.',
        'A small fluid trial can be appropriate when responsiveness is uncertain, but this correctly performed leg raise produces minimal measured flow change and respiratory tolerance is worsening. Making another bolus the prerequisite for pressure support overlooks both findings.',
        'Persistent hypotension and septic capillary leak can suggest that the initial fluid volume was insufficient.',
        'cue_misinterpretation',
        [0, 1, 2, 4, 5]
      ),
      no(
        'Lead with treatment of pulmonary congestion, then reassess whether the low pressure still needs support.',
        'Congestion matters, but MAP 57 with prolonged refill and oliguria indicates ongoing impaired perfusion. A congestion-first sequence can worsen circulation or delay needed pressure support; respiratory and hemodynamic risks need coordinated treatment.',
        'New bilateral crackles and sharply higher oxygen need make respiratory fluid intolerance prominent.',
        'misprioritization',
        [0, 1, 2, 3, 5]
      ),
      no(
        'Clarify filling pressures with invasive monitoring before selecting the next circulatory intervention.',
        'Additional monitoring may refine management in complex heart and kidney disease, but it is not a prerequisite for responding to the current shock and respiratory deterioration. The team already has clinical and dynamic evidence requiring immediate individualized support.',
        'Coexisting cardiac dysfunction and kidney disease make a precise volume diagnosis difficult.',
        'premature_closure',
        [0, 1, 2, 3, 4, 5]
      ),
      yes(
        'Coordinate vasopressor and cardiopulmonary reassessment now, with further fluid guided by response and tolerance.',
        'Sepsis-related vasodilation can leave perfusion pressure inadequate after initial fluids. The minimal stroke-volume change does not support assuming that more preload will increase flow, while new crackles and higher oxygen need suggest diminishing tolerance. Coordinate authorized pressure support and respiratory assessment promptly, reassessing flow, organ perfusion and congestion together. Neither one dynamic result nor chronic diagnoses establish the complete mechanism.',
        [0, 1, 2, 3, 4, 5]
      ),
    ],
    debrief:
      'Persistent shock needs a response, but more fluid is not the default response to every low pressure. Ask whether additional preload is likely to increase flow and whether the lungs can tolerate it, while arranging prompt team-directed support and reassessment.',
    referenceUrls: [refs.sepsis, refs.fluids],
  },
  'v2-medtox-lithium-new-nsaid': {
    correct: 0,
    scenario:
      'A client whose lithium regimen has been stable starts regular ibuprofen for a back strain. Four days later nausea and a coarse tremor are worse, and creatinine has increased from 0.9 to 1.5 mg/dL. The client reports taking the same lithium dose and no additional tablets. The nurse reviews how the new medicine and kidney trend could change lithium exposure.',
    options: [
      yes(
        'Reduced renal lithium clearance associated with the new NSAID exposure.',
        'Lithium is eliminated primarily by the kidneys. NSAID effects on renal prostaglandins can reduce renal blood flow and lithium clearance, allowing exposure to rise at an unchanged prescribed dose. The creatinine increase and new symptoms strengthen concern and warrant prompt medication and clinical review, including nonprescription products; they do not establish ibuprofen as the sole cause or replace a correctly interpreted concentration.',
        [0, 1, 2, 3]
      ),
      no(
        'Greater neurologic sensitivity to lithium with its elimination remaining unchanged.',
        'A change in sensitivity can alter symptoms at a similar exposure, but it does not account for the new renal trend and recognized NSAID interaction. Those findings more directly support impaired elimination, which requires review rather than assuming stable clearance.',
        'Drug effects can intensify without an overdose or a change in prescription.',
        'cue_misinterpretation',
        [0, 1, 2, 3]
      ),
      no(
        'An additive tremor from ibuprofen with the lithium concentration remaining stable.',
        'Attributing the tremor to an independent adverse effect does not integrate the kidney-function decline or the interaction that can change lithium exposure. A stable concentration has not been demonstrated by an unchanged dose history.',
        'Symptoms began after a new medicine, making a direct adverse effect of that product seem plausible.',
        'premature_closure',
        [0, 1, 2, 3]
      ),
      no(
        'Kidney dysfunction secondary to reduced intake, without a clinically important drug interaction.',
        'Reduced intake may contribute and should be assessed, but it has not been established here and would not exclude the NSAID-lithium interaction. Multiple contributors can coexist; dismissing the new exposure risks missing a preventable increase in lithium burden.',
        'Nausea can reduce intake and cause a separate decline in renal perfusion.',
        'premature_closure',
        [0, 1, 2, 3]
      ),
    ],
    debrief:
      'Distinguish dose from exposure. When kidney function changes, a previously tolerated lithium regimen may become unsafe without extra tablets. Include prescription and nonprescription use, symptoms, hydration and laboratory timing in the safety handoff.',
    referenceUrls: [refs.lithium],
  },
  'v2-medtox-naloxone-response-endpoint': {
    correct: 3,
    options: [
      no(
        'Residual sleepiness compared with the fully awake preoperative neurologic baseline.',
        'Alertness and airway protection remain essential, but this client wakes to voice and follows commands with adequate ventilation. Requiring the fully awake baseline as the reversal endpoint could prompt unnecessary dosing; interpret responsiveness with the ordered respiratory targets and ongoing trajectory.',
        'Residual sedation after an episode of respiratory depression can reasonably raise concern about recurrence.',
        'misprioritization',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'The eight-out-of-ten pain score as evidence that clinically important opioid effects have ended.',
        'Pain is evidence that the analgesic plan needs attention, not proof that respiratory depression cannot recur. Naloxone and the original opioid may have different durations; respiratory depth, rate and responsiveness still require direct reassessment.',
        'Substantial pain after reversal may be taken to indicate that the opioid has been sufficiently antagonized.',
        'cue_misinterpretation',
        [0, 2, 3, 4, 5]
      ),
      no(
        'The original six-per-minute respiratory rate as the reason to complete the available reversal sequence.',
        'The original depression established the need for initial support and reversal, but incremental treatment must now be judged by the current response. Completing further doses because the first episode was severe overlooks the attained endpoint and can worsen pain or precipitate withdrawal.',
        'A severe initial event may encourage completing an available rescue sequence despite an intervening response.',
        'outdated_data',
        [0, 1, 2, 3, 4, 5]
      ),
      yes(
        'Sustained adequate ventilation and protective responsiveness under the prescribed reversal endpoint.',
        'The ordered increment is conditional on persisting respiratory depression. Adequate depth and rate, command following and protective responsiveness indicate that the immediate endpoint is met, although continued monitoring is essential. Further reversal without a respiratory indication may remove analgesia or precipitate withdrawal in a long-term opioid user. Reassess frequently and re-escalate recurrent hypoventilation while the team plans safe analgesia.',
        [0, 1, 2, 3, 4, 5]
      ),
    ],
    debrief:
      'Titrate a rescue intervention to its prescribed function and reassess that function over time. An initial response is not a guarantee of durable recovery; persistent mild sleepiness, pain, ventilation and airway protection must be interpreted together.',
    referenceUrls: [refs.naloxone],
  },
}

export const DECEMBER_28_CLINICAL_REVISION = '2026-12-28.1'
export const december28ClinicalQuestionIds = Object.keys(revisions)
export function applyDecember28ClinicalReview(
  draft: QuestionDraftV2
): QuestionDraftV2 {
  const patch = revisions[draft.id]
  if (!patch) return draft
  if (patch.correct !== draft.correct)
    throw new Error(
      `${draft.id}: the bounded review must preserve its keyed position`
    )
  const { correct: _unchangedKey, ...changes } = patch
  return { ...draft, ...changes, revision: DECEMBER_28_CLINICAL_REVISION }
}
