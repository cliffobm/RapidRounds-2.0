import type { RoundChallenge, RoundCategory } from './rapid-rounds-model'
import type { Explanation } from './round-variation-types'
function q(
  id: string,
  roundId: string,
  category: RoundCategory,
  title: string,
  update: string,
  prompt: string,
  answers: [Explanation, Explanation, Explanation, Explanation],
  normal: string,
  change: string,
  takeaway: string
): RoundChallenge {
  return {
    id: `challenge:${id}`,
    roundId,
    category,
    title,
    difficulty: 'challenge',
    bloom: 'analyze',
    skill: 'analyze',
    outcome: takeaway,
    format: 'choice',
    update,
    prompt,
    options: answers.map(([text, explanation], i) => ({
      id: String(i),
      text,
      explanation,
    })),
    correct: '0',
    hint: 'Compare the timing, reliability and direction of each finding. Which explanation accounts for the whole picture without assuming more than the evidence shows?',
    brief: answers[0][1],
    mechanism: `${normal} ${change} ${answers[0][1]}`,
    carryForward: takeaway,
    trace: {
      normal,
      change,
      findings: update,
      decision: answers[0][1],
      reassess: takeaway,
    },
  }
}
export const roundChallenges: RoundChallenge[] = [
  q(
    'breathing-gas-trend',
    'a-change-in-breathing',
    'respiratory',
    'A better-looking rate',
    'A patient with pneumonia initially has RR 32/min, pH 7.40 and PaCO₂ 37 mmHg. Later RR is 18/min but breathing is shallow and the patient is newly drowsy. A current reviewed gas is pH 7.28 and PaCO₂ 58 mmHg. SpO₂ is 95%, now requiring 6 L/min rather than 2 L/min. You are reporting the change to the urgent team.',
    'Which interpretation best integrates the apparently favorable and unfavorable changes?',
    [
      [
        'The lower rate and maintained saturation coexist with worsening ventilation and a greater oxygen-support requirement.',
        'The new drowsiness, shallow pattern and rising carbon dioxide with acidosis challenge a claim of recovery despite the numerical rate and saturation.',
      ],
      [
        'The lower respiratory rate and stable saturation provide the strongest evidence that the respiratory problem has resolved.',
        'Those observations can appear favorable, but they do not explain the shallow breaths, mental-state change, increased support or gas trend.',
      ],
      [
        'The earlier tachypnea makes anxiety-driven hyperventilation the best account of the current gas findings.',
        'Hyperventilation alone does not account for the current carbon-dioxide rise and acidotic trend with reduced responsiveness.',
      ],
      [
        'The oxygen target has been reached, so the gas change is a separate issue that can wait for the next routine review.',
        'The gas, breathing effectiveness and responsiveness belong in the same current respiratory assessment and need urgent communication.',
      ],
    ],
    'Alveolar ventilation clears carbon dioxide; pulse oximetry estimates oxygen saturation rather than ventilation.',
    'A patient can maintain saturation on greater oxygen support while effective ventilation deteriorates.',
    'Reassess respiratory effectiveness, alertness, gas trend and the support required, rather than reading recovery from one numerical trend.'
  ),
  q(
    'breathing-two-problems',
    'a-change-in-breathing',
    'respiratory',
    'An artifact and a real change',
    'A probe initially reads 86% with a poor waveform. After a careful equipment and patient check, two reliable probes read 95% on the prescribed oxygen. However, the patient is newly confused and RR remains 30/min compared with 20/min at handoff. The team is available for review.',
    'What does correction of the probe problem allow you to conclude?',
    [
      [
        'It resolves uncertainty about that oxygen measurement, while the new cognition and respiratory change still need assessment.',
        'Two problems can coexist. Correcting one source of unreliable data does not explain away independent, verified clinical changes.',
      ],
      [
        'It establishes that the apparent deterioration was entirely an equipment problem and routine observations can resume unchanged.',
        'That conclusion overextends the measurement correction to clinical findings that remain new and unresolved.',
      ],
      [
        'It establishes that the confusion must be unrelated to respiratory or systemic illness because oxygenation is maintained.',
        'A target-range saturation does not determine the cause of confusion or exclude another important acute process.',
      ],
      [
        'It makes the first unreliable saturation the best value to use in the handoff until a blood gas becomes available.',
        'The handoff should transparently report the discrepancy and reliable repeats, not preserve a known unreliable value as the current measurement.',
      ],
    ],
    'Clinical assessment uses reliable measurements and independent observations together.',
    'Resolving artifact in one measurement does not establish that every other finding shares the same cause.',
    'Report what was corrected and what remains clinically changed; avoid premature closure after a successful technical fix.'
  ),
  q(
    'target-acute-on-chronic',
    'the-target-is-not-the-whole-story',
    'respiratory',
    'Chronic does not mean unchanged',
    'A patient with prior hypercapnic respiratory failure has a documented stable gas of pH 7.38, PaCO₂ 55 mmHg and bicarbonate 32 mmol/L. They now become drowsy. The reviewed repeat is pH 7.28, PaCO₂ 70 mmHg and bicarbonate 32 mmol/L. SpO₂ remains 90% within the prescribed 88–92% target.',
    'Which comparison most directly challenges the claim that the current gas is merely the usual chronic pattern?',
    [
      [
        'The new pH decline with a further carbon-dioxide rise and new drowsiness indicates an acute adverse change from the compensated baseline.',
        'The baseline already included carbon-dioxide elevation; the new acidosis and clinical change distinguish the current concern from that stable state.',
      ],
      [
        'Any carbon-dioxide value above the reference range independently proves that the earlier baseline was also an acute emergency.',
        'The documented compensated baseline and current acute trend must be distinguished rather than equated from carbon dioxide alone.',
      ],
      [
        'The bicarbonate remains elevated, so the new gas cannot represent an acute deterioration.',
        'The unchanged compensatory bicarbonate does not cancel the new carbon-dioxide rise, pH decline or responsiveness change.',
      ],
      [
        'The saturation is still in the individualized range, which outweighs the new gas and drowsiness findings.',
        'The oxygen target describes oxygenation and cannot establish adequate ventilation or explain away a new acidosis.',
      ],
    ],
    'Chronic carbon-dioxide elevation may be accompanied by metabolic compensation that supports a near-normal pH.',
    'A further carbon-dioxide rise with a new pH decline and altered responsiveness is a different trajectory.',
    'Communicate the baseline-to-current gas and clinical comparison for urgent review while maintaining the individualized respiratory plan.'
  ),
  q(
    'target-timestamp',
    'the-target-is-not-the-whole-story',
    'medication',
    'Which patient did that gas describe?',
    'At 12:00 a reviewed gas is consistent with the patient’s compensated baseline. A sedating medicine is given at 12:40. At 13:00 the patient is newly difficult to wake with shallow breathing; SpO₂ is 90% on prescribed oxygen. A colleague cites the 12:00 gas as evidence that ventilation is currently adequate.',
    'Which response best tests that reassurance?',
    [
      [
        'The gas predates the new exposure and clinical change, so it cannot establish the current ventilation state.',
        'A reliable result can still be temporally mismatched. The new breathing and responsiveness findings require current assessment and the full exposure timeline.',
      ],
      [
        'The earlier gas excludes a medication contribution because it was collected within the same hour.',
        'Temporal proximity does not make a pre-exposure result a measurement of the later physiological state.',
      ],
      [
        'The medicine is definitely the only cause because the symptoms followed it.',
        'The timeline supports a possible contribution but does not establish one sole cause; the immediate assessment must remain broad.',
      ],
      [
        'The unchanged oxygen saturation means a fresh clinical reassessment can wait for the next routine interval.',
        'Maintained oxygenation does not resolve the new ventilatory and responsiveness concern.',
      ],
    ],
    'An investigation describes the physiological state at its collection time.',
    'New exposures and clinical findings can make an earlier reassuring result insufficient for the current decision.',
    'Match the time of each result to the exposure and symptom timeline, and reassess the current patient rather than a previous state.'
  ),
  q(
    'heart-pressure-versus-lung',
    'two-kinds-of-fluid-concern',
    'perfusion',
    'A pressure response with a cost',
    'A patient with heart failure has cool skin, low output and a pressure decline. After a prescribed fluid intervention, pressure improves from 88/54 to 106/66. Orthopnea and crackles worsen, oxygen support increases and output is still low. The team asks for a response assessment before choosing further treatment.',
    'Which handoff best supports the next individualized decision?',
    [
      [
        'Pressure has improved, while respiratory congestion and support needs worsened and low output persists; the response is mixed.',
        'The intervention produced a benefit in one measure and adverse or unresolved findings elsewhere, so a pressure response alone cannot choose the next fluid intervention.',
      ],
      [
        'The pressure rise confirms that additional fluid is the appropriate next step until the urine target is reached.',
        'A favorable pressure response does not cancel worsening respiratory findings or establish that more fluid is tolerated or appropriate.',
      ],
      [
        'The new crackles prove that the pressure improvement has no clinical significance and all parts of the response have worsened.',
        'The pressure benefit is real; the task is to describe a mixed response accurately rather than erase either domain.',
      ],
      [
        'The output is the only unresolved measure that matters once pressure has improved.',
        'The new congestion and greater oxygen requirement materially affect the assessment and cannot be removed from the decision.',
      ],
    ],
    'Effective forward flow and pulmonary congestion are related but distinct parts of the circulation assessment.',
    'A patient can show a pressure response while fluid tolerance or respiratory status worsens.',
    'Report the benefit, adverse response and unresolved domains together before the clinician selects the next prescribed intervention.'
  ),
  q(
    'heart-renal-marker',
    'two-kinds-of-fluid-concern',
    'fluids',
    'Do the markers tell one story?',
    'After prescribed decongestive care, a patient breathes more comfortably, needs less oxygen and has increasing measured urine output. Pressure is maintained and the patient is warm. Creatinine has risen from the previous result. A colleague says the result proves that perfusion is now worse and the fluid plan should automatically be reversed.',
    'Which interpretation stays closest to the evidence?',
    [
      [
        'The respiratory benefit and renal-result change both need an individualized review; the creatinine change alone does not establish its cause.',
        'A mixed response requires review of the whole renal, fluid and clinical context rather than an automatic inference from one marker.',
      ],
      [
        'The respiratory improvement proves that the creatinine result has no relevance to current treatment.',
        'The renal result still matters and needs interpretation; a genuine benefit elsewhere is not a reason to dismiss it.',
      ],
      [
        'The creatinine rise independently confirms the correct replacement-fluid amount.',
        'The result cannot by itself prescribe a fluid amount or establish volume depletion as the sole cause.',
      ],
      [
        'The rising urine output establishes complete renal recovery, so further renal monitoring is unnecessary.',
        'An output response does not establish complete renal-function recovery or remove the prescribed investigation follow-up.',
      ],
    ],
    'Renal function, measured output, circulating perfusion and congestion provide complementary information.',
    'An investigation change can coexist with clinical improvement without independently proving one mechanism.',
    'Bring the actual trends to individualized renal and fluid review rather than treating a single marker as an automatic treatment instruction.'
  ),
  q(
    'postop-compensation',
    'the-dressing-is-only-one-clue',
    'perfusion',
    'Reassuring values, adverse trajectory',
    'A postoperative patient’s pressure falls from 148/84 to 108/66 with new lightheadedness, cooler skin and decreasing output. Pulse is 78/min; a rate-limiting medicine is documented. The outer dressing has only a small stain. No cause has been confirmed.',
    'Which statement best explains why this pattern still deserves prompt review?',
    [
      [
        'The relative pressure decline and new perfusion findings remain concerning even without marked tachycardia or a dramatic external stain.',
        'A familiar numerical range and limited surface evidence do not cancel a meaningful trajectory or the medicine context. The cause still needs assessment.',
      ],
      [
        'Pressure above 100 and pulse below 100 establish adequate perfusion regardless of the baseline and output change.',
        'Those numerical cutoffs do not independently account for the patient’s symptoms, peripheral findings or new organ-related trend.',
      ],
      [
        'The rate-limiting medicine proves that it is the only cause, allowing bleeding to be excluded without assessment.',
        'The exposure is relevant context but does not establish a sole explanation or exclude a postoperative contributor.',
      ],
      [
        'A small dressing stain is a more direct measure of total possible loss than the current physiological trend.',
        'The visible surface cannot independently estimate concealed loss or replace assessment of the current perfusion pattern.',
      ],
    ],
    'Compensatory responses and baseline values vary with the patient and treatment context.',
    'A deterioration can be clinically important before a familiar absolute threshold or expected compensatory sign appears.',
    'Use the patient’s trajectory and multiple perfusion domains to organize review while the cause remains uncertain.'
  ),
  q(
    'postop-output-discriminator',
    'the-dressing-is-only-one-clue',
    'perfusion',
    'Low output after the pressure recovers',
    'The team has reviewed an earlier postoperative pressure decline. Pressure, warmth and alertness have returned toward baseline. The output record remains low and the patient now reports lower abdominal fullness and difficulty voiding. A colleague treats the low record as proof that the same earlier circulatory problem persists.',
    'Which next assessment most directly tests that explanation?',
    [
      [
        'Verify collection and assess for retention under the unit plan while continuing the whole perfusion and renal reassessment.',
        'The new urinary symptoms provide a meaningful competing contributor. They should be investigated without assuming that either perfusion or renal recovery is already proved.',
      ],
      [
        'Repeat only the dressing inspection because it is the most direct way to establish the output cause.',
        'A dressing check cannot resolve collection or urinary-emptying concerns and does not establish the mechanism of low output.',
      ],
      [
        'Treat the low output as a complete fluid prescription before reviewing the new urinary symptoms.',
        'The recorded number alone does not distinguish reduced production from an emptying or collection problem.',
      ],
      [
        'Remove the output concern from the assessment because the pressure and warmth have improved.',
        'The unresolved measurement and new symptoms still need assessment even though other clinical domains improved.',
      ],
    ],
    'Recorded output reflects production, emptying, collection and the recording interval.',
    'A persisting low record can have a different contributor from an earlier circulatory problem.',
    'Test a specific competing explanation with reliable measurements and urinary assessment while retaining the full physiological review.'
  ),
  q(
    'sepsis-lactate-discordance',
    'infection-and-the-circulation',
    'infection',
    'When the laboratory improves first',
    'During assessed infection care, lactate falls from 4.2 to 2.8 mmol/L. At the same time pressure falls further, the patient becomes more confused and measured output declines. The repeat bedside findings are reliable. A colleague describes the lactate change as proof that the whole response is improving.',
    'Which conclusion is best supported?',
    [
      [
        'One investigation improved while the current clinical trajectory worsened; the new bedside decline requires urgent reassessment.',
        'The laboratory benefit is real but cannot override reliable new circulation, cognition and output concerns.',
      ],
      [
        'The lactate trend establishes recovery and makes the bedside changes less important until another sample is obtained.',
        'The current adverse clinical trajectory already supplies important evidence requiring review.',
      ],
      [
        'The worsening observations prove that the lactate result must be invalid.',
        'Discordance does not by itself establish a measurement error; both reliable domains should be reported accurately.',
      ],
      [
        'The result can identify the infection source, allowing further assessment to focus only on that source.',
        'Lactate does not independently identify an organism or source, and the current physiological response still needs assessment.',
      ],
    ],
    'Clinical observations and biomarkers describe different aspects of a response over time.',
    'Improvement in one domain can coexist with a worsening patient, so discordance is information rather than an automatic all-clear.',
    'Escalate the current deterioration and communicate the favorable laboratory trend without letting it replace the bedside assessment.'
  ),
  q(
    'sepsis-more-than-one-cause',
    'infection-and-the-circulation',
    'infection',
    'A confirmed source is not the whole cause',
    'A suspected infection source is now confirmed. The patient also has continuing large gastrointestinal losses, an unreviewed recent medicine exposure, falling pressure and reduced output. The team is deciding how to interpret the current physiological decline.',
    'Which working model best uses the evidence without premature closure?',
    [
      [
        'The confirmed infection can coexist with volume-related or medication contributors that still need individualized assessment.',
        'Confirmation of one diagnosis does not establish that it fully explains every current change or makes other verified contributors irrelevant.',
      ],
      [
        'The confirmed source makes losses and exposure timing irrelevant to the acute review.',
        'Those details may materially affect perfusion, renal function and the safe prescribed plan even when infection is present.',
      ],
      [
        'The measured losses exclude any infection-related contribution to the circulatory change.',
        'A real loss history does not rule out simultaneous infection-related effects.',
      ],
      [
        'Uncertainty about relative contributions prevents a response until one sole cause is proved.',
        'The current physiological decline can require prompt action while several contributors remain under assessment.',
      ],
    ],
    'More than one process can contribute to circulation and organ changes in the same patient.',
    'A confirmed cause can become an anchoring cue if it prevents assessment of other relevant exposures or losses.',
    'Support the urgent response and communicate verified possible contributors without requiring a single-cause story.'
  ),
  q(
    'temperature-baseline-quality',
    'the-temperature-can-mislead',
    'infection',
    'Which baseline is trustworthy?',
    'A copied handoff calls an older patient “usually confused,” but an earlier same-day assessment and the care partner document normal conversation and familiar function. The patient is now newly disoriented, breathing faster and producing less urine. Temperature is 36.8°C. The source of illness is uncertain.',
    'Which interpretation best addresses the conflict in the baseline information?',
    [
      [
        'Verify and report the corroborated acute change rather than accepting the copied label or normal temperature as an explanation.',
        'The quality and timing of baseline evidence change the interpretation. A specific verified acute change matters despite an age-related label or afebrile reading.',
      ],
      [
        'The copied label should take priority because a prior handoff is always more reliable than a care-partner report.',
        'The handoff’s source and timing require reconciliation; copying alone does not make a statement the most reliable baseline.',
      ],
      [
        'The normal temperature settles the conflict by excluding an important infection-related illness.',
        'Temperature cannot resolve the baseline discrepancy or exclude a clinically important acute process on its own.',
      ],
      [
        'The new functional and urine changes are expected from age, so only the respiratory number needs assessment.',
        'Age does not establish that verified new changes are baseline or justify fragmenting a potentially linked deterioration pattern.',
      ],
    ],
    'Baseline evidence must be specific to the person and reliable in its source and time.',
    'An inherited label can obscure an acute change when it is not checked against better contextual evidence.',
    'Reconcile conflicting baseline information and give the responder the verified change and uncertainty rather than a stereotype.'
  ),
  q(
    'temperature-partial-correction',
    'the-temperature-can-mislead',
    'infection',
    'One explanation fixed, two findings remain',
    'An initial impression of confusion resolves when a patient’s usual hearing aid is used; they converse at their verified cognitive baseline. However, repeat RR is 30/min rather than 18/min and pressure is 92/54 rather than 130/72. The physical measurements are reliable and new. Temperature remains normal.',
    'What follows from correcting the communication problem?',
    [
      [
        'The cognitive assessment is clarified, while the independent respiratory and circulation changes still require prompt review.',
        'A successful correction in one domain cannot be extended into proof that all other new findings share the same harmless explanation.',
      ],
      [
        'The whole deterioration concern is resolved because the apparent confusion was not a true cognitive change.',
        'The reliable respiratory and pressure changes remain unaccounted for.',
      ],
      [
        'The normal cognition proves that current perfusion is adequate despite the new pressure trend.',
        'Cognition is one domain; preserved conversation does not independently establish the meaning of the other acute physiological changes.',
      ],
      [
        'The physical changes should be dismissed as measurement errors because one earlier assessment was misleading.',
        'Each measurement’s reliability must be assessed on its own evidence rather than inferred from an unrelated communication issue.',
      ],
    ],
    'Communication access affects cognitive assessment, while physical domains still need independent reliable evaluation.',
    'A corrected assessment problem can coexist with a separate real deterioration.',
    'Report both the corrected cognitive impression and the persisting verified physical changes.'
  ),
  q(
    'renal-measurement-versus-function',
    'less-urine-more-context',
    'fluids',
    'The output record was wrong—what about the kidney?',
    'A kinked collection system explains an initially low urine total, and the record is corrected transparently. The patient still has ongoing vomiting, a lower pressure and a verified creatinine rise compared with baseline. Repeated NSAID exposure during the illness is confirmed.',
    'Which conclusion best separates the corrected measurement from the remaining clinical evidence?',
    [
      [
        'The output discrepancy is resolved, but the independent circulation, renal-result and exposure findings still need individualized review.',
        'Correcting one record does not reverse other verified evidence of a possible acute renal problem or establish one sole cause.',
      ],
      [
        'Corrected output proves that the creatinine rise is also a recording artifact.',
        'The reliable laboratory trend needs its own interpretation; it is not invalidated by a separate collection problem.',
      ],
      [
        'The NSAID history proves that fluid losses and pressure no longer matter to the renal assessment.',
        'The exposure may contribute, but relevant losses and perfusion findings remain part of the same review.',
      ],
      [
        'The earlier low output should remain the reported value because it first triggered the concern.',
        'The record should preserve the discrepancy and correct measurement rather than knowingly carry forward an inaccurate total.',
      ],
    ],
    'Measurement validity and organ function are separate questions that can require different evidence.',
    'A technical correction may resolve a number without resolving the patient’s renal or circulation trajectory.',
    'Keep the corrected record and remaining verified concerns together in the clinical review.'
  ),
  q(
    'renal-fluid-tolerance',
    'less-urine-more-context',
    'fluids',
    'A better pressure, new crackles',
    'After prescribed care for fluid losses, pressure improves to 110/70. Output remains 15 mL/hour compared with an earlier 40 mL/hour, creatinine remains above baseline, and new crackles and a greater oxygen requirement develop. A colleague suggests repeating the same fluid intervention until output normalizes.',
    'Which response best addresses the new information?',
    [
      [
        'The changed respiratory findings and unresolved renal trend require reassessment of fluid needs and tolerance before the next individualized prescription.',
        'A prior loss-related explanation and pressure response do not establish that more fluid remains appropriate or that output alone can choose the intervention.',
      ],
      [
        'The low output is a complete indication for more fluid regardless of the new respiratory findings.',
        'The new possible intolerance or competing respiratory process materially affects the assessment.',
      ],
      [
        'The new crackles independently establish the exact fluid removal required.',
        'They warrant assessment in the whole context, not an independent replacement of one presumed prescription with another.',
      ],
      [
        'The improved pressure proves renal recovery, so the output and creatinine trend can be removed from the review.',
        'Pressure improvement cannot by itself establish recovery of renal function or explain the continuing output and laboratory findings.',
      ],
    ],
    'Fluid assessment includes current losses, effective circulation, renal function and signs of respiratory congestion.',
    'The clinical context can change after an intervention, making automatic repetition inappropriate.',
    'Share the mixed response and support individualized reassessment rather than treating one output target as a fluid prescription.'
  ),
  q(
    'potassium-calcium-response',
    'potassium-in-context',
    'fluids',
    'The ECG improves—has the potassium?',
    'A patient has potassium 6.9 mmol/L and a new conduction change. Under the prescribed emergency plan, IV calcium is given and the ECG improves. The reviewed repeat potassium remains 6.7 mmol/L. Potassium-lowering treatment and monitoring are still prescribed.',
    'What does the ECG response establish?',
    [
      [
        'It supports an electrical response to membrane protection, while the potassium problem still requires its prescribed lowering and follow-up plan.',
        'Calcium’s protective electrical effect is different from removing potassium or shifting it into cells; the continuing severe value remains important.',
      ],
      [
        'It establishes that calcium has removed sufficient potassium to stop the remaining plan.',
        'The improved tracing does not mean that potassium has been eliminated or that the reliable severe result is resolved.',
      ],
      [
        'It proves that the repeat potassium is a sample artifact because the ECG is now improved.',
        'A treatment-related ECG response and a continuing high potassium can coexist without a laboratory error.',
      ],
      [
        'It means only ECG checks are required now, because laboratory and symptom monitoring describe the same thing.',
        'Electrical appearance, potassium concentration and the clinical response are distinct domains with different follow-up needs.',
      ],
    ],
    'Cardiac membrane protection and potassium lowering are different treatment goals.',
    'A favorable electrical response can occur while the circulating potassium remains severely elevated.',
    'Continue the prescribed biochemical, electrical and clinical monitoring and communicate the distinction between treatment benefit and correction of the underlying concentration.'
  ),
  q(
    'potassium-treatment-complication',
    'potassium-in-context',
    'medication',
    'A new symptom after a successful shift',
    'After prescribed insulin-glucose treatment for hyperkalemia, potassium falls to 5.2 mmol/L and the ECG improves. During the ordered monitoring period the patient becomes sweaty and confused; a reliable bedside glucose is 3.2 mmol/L. Pressure is maintained. The unit has an approved hypoglycemia protocol.',
    'Which response best fits the new pattern?',
    [
      [
        'Promptly address the verified low glucose under the approved protocol while continuing the potassium and clinical follow-up plan.',
        'The new symptoms and measured hypoglycemia identify a treatment-related concern that is not erased by an improved potassium or ECG.',
      ],
      [
        'Attribute the symptoms to the original potassium problem and wait for the next routine potassium sample.',
        'The new reliable glucose finding and symptoms already identify a concern requiring prompt protocol-based response.',
      ],
      [
        'Stop the observation plan because the potassium and ECG changes show that treatment was successful.',
        'An intervention can produce benefit and an adverse effect; both need follow-up.',
      ],
      [
        'Treat the normal-looking ECG as evidence that a metabolic explanation for confusion is excluded.',
        'An ECG response does not measure glucose or exclude a separate metabolic contributor.',
      ],
    ],
    'Insulin shifts potassium into cells and can also lower circulating glucose.',
    'A successful potassium response can coexist with a new hypoglycemic complication.',
    'Recognize and respond to a new treatment effect without abandoning the necessary follow-up of the original problem.'
  ),
  q(
    'opioid-normal-rate',
    'comfortable-or-too-sedated',
    'medication',
    'Ventilation is more than frequency',
    'After opioid analgesia a patient has RR 16/min and SpO₂ 98% on supplemental oxygen. Breaths are much shallower and the patient is newly difficult to rouse. A current reviewed gas shows a carbon-dioxide rise and pH decline compared with the pre-exposure gas. The emergency team is available.',
    'Which interpretation best explains the apparent disagreement between the monitor and the patient?',
    [
      [
        'Maintained oxygenation and a familiar respiratory rate can coexist with reduced effective ventilation after the exposure.',
        'The depth, responsiveness and current gas trend support a ventilatory concern that the displayed rate and saturation do not exclude.',
      ],
      [
        'A rate of 16/min establishes adequate minute ventilation regardless of the depth and gas trend.',
        'Effective air movement depends on more than frequency, and the clinical and gas findings contradict that reassurance.',
      ],
      [
        'The saturation rules out an opioid effect, making pain relief the only meaningful response measure.',
        'Supplemental oxygen can maintain saturation during ventilatory impairment; pain relief is not a ventilation assessment.',
      ],
      [
        'The carbon-dioxide trend is unrelated to the exposure assessment because oxygenation is in target.',
        'Oxygenation and carbon-dioxide clearance are different physiological functions and should be integrated rather than separated.',
      ],
    ],
    'Adequate alveolar ventilation depends on effective air movement, not rate alone.',
    'Opioid-related depression of ventilation can be obscured by supplemental oxygen and a numerically familiar rate.',
    'Support urgent assessment of breathing effectiveness, responsiveness and the current gas trend alongside the full exposure history.'
  ),
  q(
    'opioid-pain-and-recurrence',
    'comfortable-or-too-sedated',
    'medication',
    'Two legitimate needs at once',
    'A patient improves after prescribed reversal of opioid-associated ventilatory impairment. They are now alert with effective breathing but pain returns. The original opioid may outlast the initial reversal response, and continued respiratory and sedation monitoring is ordered. The prescriber is available.',
    'Which plan best balances the two current needs?',
    [
      [
        'Obtain an individualized analgesia review using the earlier respiratory event and continue the ordered recurrence monitoring.',
        'Returning pain and continuing exposure risk are simultaneous needs. Neither independently resuming the old schedule nor leaving pain unaddressed follows from the data.',
      ],
      [
        'Resume the previous opioid schedule unchanged because current alertness proves that the exposure risk has ended.',
        'The current improvement does not establish that the opioid or recurrence risk has ended.',
      ],
      [
        'Avoid reassessing pain until all respiratory monitoring has finished.',
        'Pain still needs an individualized assessment and prescribed plan; safety monitoring is not a reason to abandon comfort care.',
      ],
      [
        'Use the pain score alone to decide that respiratory and sedation monitoring can stop.',
        'Pain and ventilatory risk are different response domains, and the prescribed recurrence plan remains relevant.',
      ],
    ],
    'Analgesic benefit and opioid-related ventilatory effects have different assessment and follow-up needs.',
    'Reversal of one effect may not last as long as the original exposure, while pain can return.',
    'Communicate both comfort needs and the earlier physiological event to support safe individualized treatment and continued reassessment.'
  ),
  q(
    'reaction-no-rash-priority',
    'the-new-clue-changes-the-plan',
    'medication',
    'A different emergency inside the first',
    'During assessed infection care, a patient’s pressure is already lower than usual. Within minutes of an antibiotic starting, new wheeze, difficulty speaking and a further abrupt pressure fall develop without a rash. The trigger is stopped and help is called. The nurse is trained and authorized to administer the emergency protocol’s prescribed IM epinephrine (adrenaline); other ordered treatments are available.',
    'Which priority best fits this new exposure-linked pattern?',
    [
      [
        'Follow the immediate anaphylaxis and ABC pathway, including the authorized prescribed IM epinephrine priority, without waiting for a rash.',
        'The new respiratory and circulatory compromise after exposure raises an anaphylaxis concern even without skin findings; antihistamines or tests do not replace the emergency first-line plan.',
      ],
      [
        'Give the ordered antihistamine first and wait for a rash response before using the emergency pathway.',
        'A skin-directed treatment does not address the immediate airway, breathing and circulation threat or replace the protocol’s first-line treatment.',
      ],
      [
        'Treat the additional pressure decline only as the known infection and defer the new respiratory pattern.',
        'The abrupt exposure-linked change requires revisiting the working explanation, even though the original illness remains relevant.',
      ],
      [
        'Wait for allergy investigations because the absence of rash makes emergency treatment dependent on confirmation.',
        'Anaphylaxis can lack skin findings, and emergency care must not await later diagnostic confirmation in this stated compromise.',
      ],
    ],
    'Anaphylaxis can affect airway, breathing and circulation through acute mediator effects, with or without visible skin signs.',
    'A new reaction can occur within an existing illness and may require a different emergency priority.',
    'Recognize a new exposure-linked physiological threat and follow the authorized emergency protocol while the team continues ABC support.'
  ),
  q(
    'reaction-pressure-not-airway',
    'the-new-clue-changes-the-plan',
    'respiratory',
    'The most reassuring number is not the priority',
    'After prescribed emergency treatment for an infusion-related reaction, pressure returns toward baseline and the rash fades. The patient still has a new hoarse voice, noisy upper-airway breathing and difficulty completing speech. SpO₂ is 97% on oxygen and the emergency team is present.',
    'Which response best addresses the unresolved threat?',
    [
      [
        'Bring the persistent airway and speech findings to immediate ABC reassessment under the emergency plan.',
        'The improved pressure, skin and oxygenation do not establish resolution of an ongoing airway concern.',
      ],
      [
        'Return to routine observations because the pressure and saturation now satisfy familiar targets.',
        'Those targets do not resolve the continuing airway findings or replace assessment of the patient’s ability to breathe and speak.',
      ],
      [
        'Focus only on the fading rash because it is the most visible marker of treatment response.',
        'Skin improvement can coexist with unresolved respiratory or airway compromise.',
      ],
      [
        'Wait for the next scheduled investigation to determine whether the voice and breathing change matters.',
        'The current airway-related symptoms already require immediate reassessment rather than delay for a later test.',
      ],
    ],
    'Airway patency, ventilation and circulatory response require complementary assessment.',
    'A treatment can improve pressure and skin while an airway threat persists.',
    'Communicate and reassess the unresolved physiological threat rather than allowing an improved monitor or visible symptom to end the emergency review.'
  ),
]
export const challengesForRound = (roundId: string) =>
  roundChallenges.filter((q) => q.roundId === roundId)
export const getRoundChallenge = (id: string) =>
  roundChallenges.find((q) => q.id === id)
