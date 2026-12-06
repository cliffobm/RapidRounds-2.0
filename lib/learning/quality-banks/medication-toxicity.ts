import type {
  ChoiceDraftV2,
  DistractorErrorV2,
  QuestionDraftV2,
} from '@/lib/cjis/question-v2'

const yes = (
  text: string,
  explanation: string,
  cues: number[]
): ChoiceDraftV2 => ({ text, explanation, cues })
const no = (
  text: string,
  explanation: string,
  plausible: string,
  error: DistractorErrorV2,
  cues: number[]
): ChoiceDraftV2 => ({ text, explanation, plausible, error, cues })
type Draft = Omit<
  QuestionDraftV2,
  'id' | 'collectionId' | 'domain' | 'setting' | 'correct'
> & { key: string }
// Fixed editorial ordering: five keys in each position; no changes on reload.
const positions = [
  2, 0, 3, 1, 0, 2, 1, 3, 3, 1, 2, 0, 1, 3, 0, 2, 2, 0, 3, 1,
] as const
const lithiumReference =
  'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1c320bff-b4d5-42f2-b2b5-238564fe9589'
const benzodiazepineReference =
  'https://www.fda.gov/drugs/drug-safety-and-availability/fda-requiring-boxed-warning-updated-improve-safe-use-benzodiazepine-drug-class'
const flumazenilReference =
  'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3eefb01b-3d6a-a3eb-e063-6394a90a4829'
const digoxinReference =
  'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=42d079a7-def1-4220-b71f-db2651966ffe'

// Original formative items. Current labels, not legacy therapeutic ranges, support the keys.
const drafts: Draft[] = [
  {
    key: 'lithium-changing-neurology',
    topic: 'New coordination changes during lithium therapy',
    level: 'challenge',
    primaryCompetency: 'recognize_cues',
    scenario:
      'Harper takes lithium at an unchanged prescribed dose and normally walks independently. After two days of diarrhea, Harper develops a coarse hand tremor and needs support to walk. Speech is newly slurred, although there is no unilateral weakness. The morning lithium dose is due and a serum concentration has been requested.',
    cues: [
      'Chronic lithium exposure at an unchanged dose',
      'Two days of diarrhea',
      'New coarse tremor with gait instability',
      'New slurred speech before the next dose',
    ],
    question:
      'Which finding should lead the immediate medication-safety handoff?',
    options: [
      yes(
        'New ataxia and slurred speech during an illness causing fluid loss',
        'The new neurologic findings, exposure and gastrointestinal losses raise concern for lithium toxicity. A prescribed stable dose does not ensure stable exposure when hydration and kidney handling change. Obtain urgent clinical assessment, prevent falls and clarify the due dose under the medication-safety pathway rather than waiting for the concentration to define whether symptoms matter.',
        [0, 1, 2, 3]
      ),
      no(
        'Diarrhea as an isolated gastrointestinal adverse effect of the current prescription',
        'Diarrhea can be a drug effect or an intercurrent illness, but treating it as isolated misses the newly impaired coordination and speech. The combination, rather than a single gastrointestinal symptom, drives the urgent concern.',
        'Lithium can cause gastrointestinal symptoms without severe toxicity.',
        'premature_closure',
        [1, 2, 3]
      ),
      no(
        'Fine tremor expected during maintenance treatment without a recent dose increase',
        'This is a coarse new tremor accompanied by gait and speech change, not simply a longstanding fine tremor. An unchanged prescription does not exclude accumulation or increased sensitivity during illness.',
        'A fine tremor is a familiar lithium adverse effect.',
        'outdated_data',
        [0, 1, 2, 3]
      ),
      no(
        'General weakness from reduced intake requiring an initial nutritional assessment',
        'Reduced intake may contribute to weakness and dehydration, but it does not safely explain the new coordination and speech pattern in a person taking lithium. Nutritional assessment belongs alongside, rather than ahead of, the urgent medication review.',
        'An acute gastrointestinal illness often reduces intake and physical strength.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Distinguish a new neurologic cluster from expected maintenance effects',
      'Connect fluid loss with altered medication risk despite an unchanged dose',
    ],
    debrief:
      'Medication harm can emerge because the patient changes, even when the prescription does not. Report the new functions affected and the illness timeline rather than relying on the dose history alone.',
    sources: ['lithiumLabel', 'medicationSafety'],
    referenceUrls: [lithiumReference],
  },
  {
    key: 'lithium-new-nsaid',
    topic: 'A new nonprescription exposure with lithium',
    level: 'challenge',
    primaryCompetency: 'analyze_cues',
    scenario:
      'A patient whose lithium regimen has been stable starts regular ibuprofen for a back strain. Four days later nausea and tremor are worse, and creatinine has increased from 0.9 to 1.5 mg/dL. The patient reports taking the same lithium dose and no additional tablets. The nurse reviews which new information could change exposure.',
    cues: [
      'Stable prescribed lithium regimen',
      'Regular ibuprofen started four days earlier',
      'New nausea and worsening tremor',
      'Creatinine rises from 0.9 to 1.5 mg/dL',
    ],
    question: 'Which mechanism best connects the recent changes?',
    options: [
      yes(
        'Reduced renal lithium clearance after the new NSAID exposure',
        'NSAIDs can reduce renal lithium clearance and increase concentrations; a concurrent kidney-function decline strengthens the concern. The symptoms need prompt assessment and medication review, including nonprescription use. The history does not prove ibuprofen is the sole cause, but no extra lithium dose is required for exposure to rise.',
        [0, 1, 2, 3]
      ),
      no(
        'Greater neurologic sensitivity to lithium without a change in drug elimination',
        'A pharmacodynamic change can amplify a drug response without altering its concentration. Here the new NSAID exposure and documented kidney-function decline more directly support impaired lithium clearance; symptom sensitivity alone does not account for that renal trend.',
        'A learner may distinguish increased drug sensitivity from overdose but miss the evidence of altered clearance.',
        'cue_misinterpretation',
        [0, 1, 3]
      ),
      no(
        'Reduced lithium absorption from the gastrointestinal effects of ibuprofen',
        'Reduced absorption would not be the expected explanation for increasing lithium exposure. Gastrointestinal symptoms do not establish reduced absorption, especially with a new renal risk and neurologic change.',
        'Nausea can make a gastrointestinal absorption explanation seem likely.',
        'cue_misinterpretation',
        [1, 2, 3]
      ),
      no(
        'An unrelated gastrointestinal illness without a medication-exposure change',
        'An intercurrent illness remains possible, but the new NSAID and kidney trend make an exposure change important to evaluate. Stable dosing does not establish stable clearance.',
        'The patient has not increased the lithium dose or reported an overdose.',
        'premature_closure',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Link the new interaction and renal trend to lithium elimination',
      'Separate prescribed dose from the resulting exposure',
    ],
    debrief:
      'Ask about actual nonprescription use. A familiar analgesic can change the safety of a narrow-therapeutic-index medicine through kidney effects.',
    sources: ['lithiumLabel', 'aki', 'medicationSafety'],
    referenceUrls: [lithiumReference],
  },
  {
    key: 'lithium-illness-plan',
    topic: 'A practical lithium safety plan for heat and illness',
    level: 'challenge',
    primaryCompetency: 'generate_solutions',
    scenario:
      'An adult taking lithium plans several long outdoor work shifts during hot weather. The person usually drinks little during work and recently started a strict low-salt diet without discussing it with the prescriber. Kidney function and the latest correctly timed lithium concentration are currently stable. The nurse is arranging anticipatory teaching rather than responding to current toxicity.',
    cues: [
      'Maintenance lithium with currently stable monitoring',
      'Planned prolonged work in heat',
      'Habitually low fluid intake during work',
      'New unsupervised marked dietary sodium restriction',
    ],
    question: 'Which plan best addresses the foreseeable exposure risk?',
    options: [
      yes(
        'Agree a hydration, sodium-consistency and illness-contact plan with the clinical team',
        'Fluid and sodium depletion can alter lithium handling. Build a realistic plan for intake during work, avoid abrupt unsupervised dietary sodium changes, and specify whom to contact for prolonged sweating, vomiting, diarrhea or neurologic symptoms. Individual intake and medication instructions require the treating team, particularly if other conditions restrict fluid or sodium.',
        [0, 1, 2, 3]
      ),
      no(
        'Move lithium to bedtime and retain the present workday intake pattern',
        'Changing administration time does not remove the exposure risk from dehydration or a marked sodium change. Timing may be discussed for other reasons, but it does not solve the identified problem.',
        'Taking medicine after work can seem to separate it from the heat exposure.',
        'cue_misinterpretation',
        [0, 1, 2, 3]
      ),
      no(
        'Use the last stable concentration to guide the unchanged plan through the workweek',
        'The earlier concentration describes the earlier conditions. It does not predict exposure after substantial sweating, reduced intake or sodium restriction; the prospective plan must address those changes.',
        'The most recent renal and lithium results are reassuring.',
        'outdated_data',
        [0, 1, 2, 3]
      ),
      no(
        'Plan routine salt supplementation without reviewing the existing diet or other conditions',
        'Blanket supplementation is not an individualized sodium or hydration plan. Consistency and clinical review matter; indiscriminate supplementation could conflict with another condition and does not address monitoring or an illness contingency.',
        'Sodium loss can increase lithium risk, making replacement seem sufficient.',
        'premature_closure',
        [1, 2, 3]
      ),
    ],
    reasoning: [
      'Anticipate altered lithium handling from the planned environment and diet',
      'Build an individualized preventive plan with a clear response to illness',
    ],
    debrief:
      'Prevention should fit the person’s actual day. Replace general advice to be careful with a workable intake, dietary consistency and contact plan.',
    sources: ['lithiumLabel', 'medicationSafety'],
    referenceUrls: [lithiumReference],
  },
  {
    key: 'lithium-level-context',
    topic: 'Neurologic symptoms despite a laboratory-range lithium result',
    level: 'advanced',
    primaryCompetency: 'evaluate_outcomes',
    scenario:
      'After several days of poor intake, a long-term lithium user develops worsening gait instability and confusion. The lithium result is 1.1 mmol/L, drawn twelve hours after the last dose, and the laboratory flags a reference interval extending to 1.2. Creatinine has risen from 1.0 to 2.0 mg/dL and sodium is 133 mmol/L. Glucose is 116 mg/dL and no sedative was added. The due lithium dose is awaiting clinical review.',
    cues: [
      'New confusion and progressive gait instability',
      'Chronic lithium use',
      'Correctly timed concentration 1.1 mmol/L within the displayed interval',
      'Creatinine doubles during poor intake',
      'Sodium 133 mmol/L',
      'No hypoglycemia or new sedative identified',
    ],
    question:
      'Which interpretation should guide the review of the laboratory result?',
    options: [
      yes(
        'Clinically important lithium toxicity remains possible despite the displayed laboratory interval',
        'A serum value must be interpreted with symptoms, chronic exposure and renal and fluid changes; clinically important toxicity can occur near conventionally therapeutic concentrations. The result does not clear the next dose or establish a sole diagnosis. Continue urgent evaluation of the neurologic change and altered clearance with the clinical team, including other causes as indicated.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'A correctly timed concentration within range makes lithium an unlikely contributor',
        'Correct timing improves interpretation but does not make a reference interval an exclusion test. The new neurologic findings and acute kidney dysfunction still require assessment for lithium-related harm.',
        'The sample was obtained at the intended interval and is not flagged high.',
        'cue_misinterpretation',
        [0, 2, 3, 4]
      ),
      no(
        'The concentration establishes a safe dose because the renal decline is recent',
        'An acute clearance change can alter ongoing exposure, and the clinical abnormalities are already present. A recent renal change is a reason for reassessment, not evidence that the next dose remains safe.',
        'A new kidney problem may seem too recent to affect chronic treatment.',
        'outdated_data',
        [0, 1, 2, 3]
      ),
      no(
        'Sodium depletion is the complete explanation and lithium need not affect the differential',
        'Sodium and volume changes can contribute to symptoms and increase lithium risk. They do not establish an isolated metabolic explanation or remove lithium from the assessment.',
        'Low sodium and poor intake offer an alternative explanation for confusion.',
        'premature_closure',
        [0, 2, 3, 4]
      ),
    ],
    reasoning: [
      'Integrate the clinical trajectory with timed serum and renal data',
      'Recognize the limits of a laboratory interval',
      'Preserve urgent evaluation without claiming one confirmed cause',
    ],
    conflict:
      'The displayed lithium interval appears reassuring while neurologic function and renal clearance worsen.',
    anticipation:
      'Reassess consciousness, coordination, renal/electrolyte trends and the authorized medication plan; escalate further neurologic deterioration.',
    uncertainty:
      'The concentration and symptoms do not establish lithium as the sole cause or determine a dialysis indication.',
    debrief:
      'A reference interval is context, not a safety certificate. Interpretation must explain the patient’s new function and how clearance has changed.',
    sources: ['lithiumLabel', 'aki', 'medicationSafety'],
    referenceUrls: [lithiumReference],
  },
  {
    key: 'lithium-dilute-polyuria',
    topic: 'Water loss during long-term lithium therapy',
    level: 'advanced',
    primaryCompetency: 'prioritize_hypotheses',
    scenario:
      'A patient taking lithium for several years is hospitalized with poor access to drinking water because of weakness. Urine output reaches 4.8 L over twenty-four hours and the urine remains very dilute. Sodium rises from 143 to 151 mmol/L while glucose remains 108 mg/dL. The patient is increasingly thirsty and inattentive, with creatinine rising from 1.1 to 1.6 mg/dL. No diuretic or intravenous glucose infusion is being given.',
    cues: [
      'Long-term lithium exposure',
      'High-volume persistently dilute urine',
      'Sodium rises to 151 mmol/L',
      'Normal glucose without glucose infusion',
      'Limited access to water with thirst and inattention',
      'Rising creatinine without a diuretic exposure',
    ],
    question:
      'Which mechanism deserves priority in the urgent fluid-balance assessment?',
    options: [
      yes(
        'Impaired renal urine concentration with water loss associated with chronic lithium exposure',
        'Lithium can impair renal concentrating ability. High-volume dilute urine despite rising sodium supports loss of water in excess of solute, particularly when access to replacement water is limited. This needs urgent clinical assessment and an individualized fluid and lithium plan; the data favor a concentrating defect but do not alone prove its precise cause or treatment response.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Glucose-driven osmotic diuresis causing the observed high output and rising sodium',
        'Glucose-mediated osmotic loss is less supported with a glucose of 108 mg/dL and no glucose infusion. A urine-solute assessment may add information, but the lithium history and dilute output point toward a concentrating defect.',
        'High urine volume and dehydration often prompt concern about diabetes mellitus.',
        'cue_misinterpretation',
        [0, 1, 2, 3]
      ),
      no(
        'Inappropriate antidiuresis causing the sodium rise during the current hospitalization',
        'Inappropriate water retention would tend toward concentrated urine and dilutional low sodium, not the described high-volume dilute output and hypernatremia. The direction of water handling is central to distinguishing these mechanisms.',
        'Lithium is associated with sodium and hormonal disturbances.',
        'cue_misinterpretation',
        [1, 2, 4]
      ),
      no(
        'Primary excess water intake causing the dilute urine independently of renal drug effects',
        'Excess water intake can produce dilute urine, but restricted access and rising sodium conflict with that explanation. Thirst is a response to the water deficit here rather than evidence that intake caused it.',
        'Thirst and dilute urine can also occur in excessive water drinking.',
        'premature_closure',
        [0, 1, 2, 4]
      ),
    ],
    reasoning: [
      'Distinguish free-water loss from osmotic diuresis and water retention',
      'Integrate lithium exposure with paired urine and serum findings',
      'Anticipate worsening dehydration when water access is limited',
    ],
    conflict:
      'High urine output might appear reassuring for kidney function while sodium, cognition and creatinine worsen.',
    anticipation:
      'Track neurologic status, measured intake/output and serial sodium/renal response under the authorized correction plan.',
    uncertainty:
      'Urine concentration and this exposure history do not alone establish nephrogenic rather than central diabetes insipidus or a specific treatment.',
    debrief:
      'High output is not synonymous with adequate renal function or hydration. Compare what the kidney excretes with serum concentration and the ability to replace losses.',
    sources: ['lithiumLabel', 'aki', 'medicationSafety'],
    referenceUrls: [lithiumReference],
  },
  {
    key: 'opioid-pca-proxy',
    topic: 'A family member activating patient-controlled analgesia',
    level: 'challenge',
    primaryCompetency: 'take_action',
    scenario:
      'A postoperative adult has patient-controlled opioid analgesia without an authorized agent-controlled plan. The nurse sees a relative press the button while the patient sleeps. The patient wakes to voice but is sleepier than at the previous assessment, with shallow breaths at 10/min. The pump has no alarm and its prescribed lockout is functioning.',
    cues: [
      'PCA prescribed for patient activation without an agent-controlled plan',
      'Relative gives requests while the patient sleeps',
      'New increasing sedation and shallow breathing',
      'Pump lockout functions without an alarm',
    ],
    question: 'Which action best addresses the demonstrated safety failure?',
    options: [
      yes(
        'Stop proxy activation and assess the patient under the opioid-safety pathway',
        'A functioning lockout does not make unauthorized proxy dosing safe. The patient’s ability to request a dose is part of the intended system; another person can defeat that clinical safeguard. Stop the proxy behavior, assess breathing and arousability immediately, and follow the authorized opioid-response and pain-review plan rather than relying on the absence of a device alarm.',
        [0, 1, 2, 3]
      ),
      no(
        'Verify the programmed lockout before changing the current family-assisted delivery approach',
        'Programming verification matters, but a functioning lockout does not address unauthorized activation or current sedation. The demonstrated behavioral and patient-response problem needs action now.',
        'Device limits may be assumed to prevent excessive opioid exposure.',
        'cue_misinterpretation',
        [0, 1, 2, 3]
      ),
      no(
        'Ask the relative to time requests to movements rather than to sleeping periods',
        'Changing the timing still leaves an unauthorized person activating patient-controlled dosing. If the patient cannot use PCA safely, the team needs a different authorized analgesia plan.',
        'Pain with movement is a legitimate postoperative treatment goal.',
        'premature_closure',
        [0, 1, 2]
      ),
      no(
        'Request a longer lockout interval while retaining the family’s help with activation',
        'A dose-interval adjustment requires clinical review and does not correct proxy activation. Current patient assessment and an appropriate delivery plan are needed, rather than compensating for unauthorized use through a parameter change.',
        'Reducing dose frequency appears to address the observed sleepiness.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Identify proxy use as a clinical safeguard failure despite correct device operation',
      'Prioritize patient assessment and correction of the exposure process',
    ],
    debrief:
      'A device can function correctly while the medication process is unsafe. Evaluate who controls delivery and the patient’s response, not just alarms and settings.',
    sources: ['opioidSafety', 'medicationSafety'],
    referenceUrls: [
      'https://pubmed.ncbi.nlm.nih.gov/38653642/',
      'https://www.ismp.org/sites/default/files/attachments/2018-01/EntireAssessmentWorkbook.pdf',
    ],
  },
  {
    key: 'opioid-benzodiazepine-exposure',
    topic: 'An incomplete sedative exposure history',
    level: 'challenge',
    primaryCompetency: 'analyze_cues',
    scenario:
      'An adult is scheduled to receive an opioid for a painful bedside procedure. The admission record lists no sedatives, but the patient now reports taking a usual home clonazepam dose two hours earlier. The patient is alert with respirations of 16/min and has no current hypoxemia. The procedure team is reviewing medication exposure before administration.',
    cues: [
      'Opioid planned for a procedure',
      'Recent clonazepam exposure missing from the record',
      'Currently alert with normal observed respiratory rate',
      'Team is assessing risk before administration',
    ],
    question:
      'What does the newly reported dose change about the risk assessment?',
    options: [
      yes(
        'It adds overlapping CNS-depressant exposure despite presently normal respiratory observations',
        'Benzodiazepines can potentiate opioid-associated sedation and respiratory depression. Current alertness before the opioid does not establish safety after the combined exposure. Reconcile the actual dose and timing with the team so the authorized procedural plan, monitoring and recovery arrangements reflect what the patient has already taken.',
        [0, 1, 2, 3]
      ),
      no(
        'It mainly predicts a weaker analgesic response requiring a larger initial opioid dose',
        'Clonazepam does not provide a basis for assuming opioid analgesic resistance. Its clinically relevant interaction is added sedation and respiratory risk, so a larger initial opioid dose cannot be inferred from this history.',
        'Regular sedative use can be confused with generalized tolerance to all drug effects.',
        'cue_misinterpretation',
        [0, 1, 2]
      ),
      no(
        'It adds little current risk because the patient tolerates the home medicine regularly',
        'Tolerance to a home regimen does not remove risk from adding another CNS depressant. The team must assess the combined exposure and procedural context, rather than treating usual home use as protection.',
        'The patient has taken the same clonazepam dose without problems at home.',
        'outdated_data',
        [0, 1, 2]
      ),
      no(
        'It is less relevant once baseline saturation and respiratory rate are within target',
        'Normal baseline respiratory observations do not predict the response to an opioid that has not yet been administered. Risk assessment needs the medication timeline as well as the current examination.',
        'Objective baseline observations are reassuring and are often used for procedural readiness.',
        'premature_closure',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Reconcile actual rather than recorded sedative exposure',
      'Anticipate interaction risk before a second depressant is administered',
    ],
    debrief:
      'Normal baseline observations cannot substitute for an accurate exposure history. Assess the planned combination, not just each medicine in isolation.',
    sources: ['opioidSafety', 'medicationSafety'],
    referenceUrls: [benzodiazepineReference],
  },
  {
    key: 'naloxone-response-endpoint',
    topic: 'Ventilation restored while pain and sedation remain',
    level: 'advanced',
    primaryCompetency: 'evaluate_outcomes',
    scenario:
      'A patient receiving long-term opioids develops postoperative respiratory depression. Assisted ventilation and small prescribed intravenous naloxone increments restore respirations from 6 to 14/min with adequate depth. The patient now wakes to voice, follows commands and maintains the team’s ventilation target, but reports pain of 8/10. A further naloxone increment is available if respiratory depression persists. The patient remains mildly sleepy, and the pain clinician is reviewing the next analgesic plan.',
    cues: [
      'Long-term opioid exposure',
      'Initial severe respiratory depression',
      'Respiratory depth and rate improve after prescribed reversal',
      'Arousable with command following and ventilation target met',
      'Significant pain with residual sleepiness',
      'Further reversal is conditional on persisting respiratory depression',
    ],
    question:
      'Which finding should primarily determine whether another reversal increment is needed now?',
    options: [
      yes(
        'The adequacy and persistence of ventilation under the prescribed reversal endpoint',
        'Postoperative reversal aims for adequate ventilation and appropriate alertness, not obligatory elimination of every analgesic or sedating effect. Reassess whether that endpoint is sustained and monitor for recurrence. Unnecessary additional reversal may worsen pain or precipitate withdrawal in an opioid-exposed patient; residual sleepiness alone does not define the need for another dose when ventilation and protective responsiveness are adequate.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'The remaining sleepiness compared with the patient’s fully awake preoperative baseline',
        'Alertness remains important, but the order makes repeat reversal contingent on respiratory depression. Arousability and protective response must be interpreted with ventilation rather than requiring a fully awake preoperative state as the sole endpoint.',
        'Persistent drowsiness can signal incompletely reversed opioid effect.',
        'cue_misinterpretation',
        [2, 3, 4, 5]
      ),
      no(
        'The intensity of pain as evidence that the opioid is no longer affecting breathing',
        'Pain does not demonstrate adequate ventilation or exclude recurrent depression. The high pain score guides a reassessed analgesic plan, while the reversal decision depends on direct respiratory and responsiveness assessment.',
        'Pain returning after naloxone can suggest that opioid effects have diminished.',
        'premature_closure',
        [0, 2, 3, 4]
      ),
      no(
        'The need to remove the remaining opioid effect before planning further analgesia',
        'Complete reversal is not automatically the safest endpoint. It may intensify pain and withdrawal risk without additional respiratory benefit when the prescribed goals are met. Analgesia and respiratory surveillance should be coordinated rather than made contingent on removing every effect.',
        'Complete drug reversal may appear necessary before selecting a safer pain regimen.',
        'misprioritization',
        [0, 2, 3, 4, 5]
      ),
    ],
    reasoning: [
      'Evaluate the response against the actual prescribed physiologic endpoint',
      'Balance residual effect against harm from unnecessary further reversal',
      'Maintain surveillance rather than treating the initial response as durable recovery',
    ],
    conflict:
      'Ventilation and command following improve while sleepiness and substantial pain remain.',
    anticipation:
      'Continue monitoring and re-escalate recurrent hypoventilation while the team reassesses analgesia and withdrawal risk.',
    uncertainty:
      'Current improvement does not predict how long the opioid or naloxone effects will persist.',
    debrief:
      'Assess whether the treatment achieved its intended function. More complete pharmacologic reversal is not automatically a better outcome.',
    sources: ['naloxoneLabel', 'opioidSafety', 'medicationSafety'],
    referenceUrls: [
      'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d2f5bfa0-933e-46d0-8b1a-9f90e6aaba54',
    ],
  },
  {
    key: 'flumazenil-risk-review',
    topic: 'A benzodiazepine reversal order with dependence risk',
    level: 'advanced',
    primaryCompetency: 'generate_solutions',
    scenario:
      'An adult is somnolent after a suspected mixed medication ingestion and is receiving supported ventilation. A newly obtained history identifies daily high-dose alprazolam use for several years. An open bottle of a tricyclic antidepressant was also found, and the ingestion history is uncertain. A flumazenil order entered before this history was known is awaiting administration. The airway clinician and toxicology service are available, and no seizure has yet occurred.',
    cues: [
      'Supported ventilation for suspected mixed ingestion',
      'Long-standing high-dose alprazolam exposure',
      'Possible tricyclic antidepressant co-ingestion',
      'Uncertain ingestion history',
      'Flumazenil ordered before the new history',
      'No current seizure with specialist support available',
    ],
    question:
      'Which medication-safety plan best addresses the new information?',
    options: [
      yes(
        'Request immediate toxicology and prescriber review of flumazenil before administration',
        'Benzodiazepine dependence and a possible proconvulsant mixed ingestion raise important seizure risks with flumazenil. New history changes the safety of the existing order. Continue airway and ventilation support and obtain urgent specialist/prescriber reassessment before giving the antagonist; the absence of a seizure so far does not remove the risk of precipitating one.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Use a smaller initial flumazenil dose to make the mixed-ingestion uncertainty less important',
        'Reducing the first dose does not eliminate the risk of precipitated withdrawal or seizures in a dependent patient with possible proconvulsant ingestion. The newly identified risk requires review of the strategy, not an independent dose modification.',
        'Titrated small doses can seem a general way to avoid antagonist complications.',
        'cue_misinterpretation',
        [1, 2, 3, 4]
      ),
      no(
        'Give the ordered antagonist while arranging specialist review of any residual sedation',
        'The history affects whether administration itself is appropriate. Waiting to review residual sedation after dosing exposes the patient to an avoidable seizure risk while ventilation is already being supported.',
        'A specific benzodiazepine antagonist appears to target a known exposure.',
        'misprioritization',
        [0, 1, 2, 3, 4]
      ),
      no(
        'Use the absence of seizures to proceed with the original medication-reversal plan',
        'A seizure-free examination before an antagonist does not establish safety after it. Flumazenil can precipitate withdrawal seizures or unmask toxicity from another ingested medicine.',
        'There is no demonstrated neurologic complication at the time of preparation.',
        'premature_closure',
        [1, 2, 3, 5]
      ),
    ],
    reasoning: [
      'Integrate dependence and mixed-ingestion history with antagonist risk',
      'Reopen an order written before decision-relevant information was available',
      'Maintain physiologic support while obtaining an authorized revised plan',
    ],
    conflict:
      'A specific antagonist seems attractive for sedation, but newly identified dependence and possible co-ingestion increase its risk.',
    anticipation:
      'Prepare seizure and airway support and follow specialist-directed investigation and monitoring for the mixed ingestion.',
    uncertainty:
      'The history does not establish exactly which substances or quantities were taken.',
    debrief:
      'An antidote is a treatment with its own indications and risks. Reassess its appropriateness when new exposure information arrives.',
    sources: ['opioidSafety', 'medicationSafety'],
    referenceUrls: [flumazenilReference, benzodiazepineReference],
  },
  {
    key: 'benzodiazepine-interruption',
    topic: 'Agitation after an unplanned benzodiazepine interruption',
    level: 'advanced',
    primaryCompetency: 'prioritize_hypotheses',
    scenario:
      'A patient who has taken alprazolam several times daily for five years has been unable to take it since admission thirty-six hours earlier. The medicine was omitted while the home regimen was being verified. The patient now has tremor, marked anxiety, sweating and new visual perceptual disturbances, with BP 164/94 and pulse 116/min. Breathing is 20/min, glucose is 122 mg/dL and no opioid has been given during the last day. Temperature is 37.0 C and there is no new focal motor deficit.',
    cues: [
      'Long-term frequent alprazolam use',
      'Abrupt thirty-six-hour interruption during reconciliation',
      'New tremor, autonomic activation and perceptual change',
      'No recent opioid exposure or hypoglycemia',
      'No fever or focal deficit',
      'New tachycardia and hypertension',
    ],
    question:
      'Which medication-related concern should lead the urgent assessment?',
    options: [
      yes(
        'Benzodiazepine withdrawal with a risk of progression to seizures',
        'Abrupt interruption after long-term regular use can cause clinically significant withdrawal, including seizures. The exposure timeline and autonomic, neurologic and perceptual findings support urgent assessment and an authorized treatment plan. Do not diagnose anxiety alone or independently restart an unverified dose; reconcile the actual regimen and evaluate competing causes in parallel.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Residual benzodiazepine accumulation causing an extended sedating drug effect',
        'Accumulation more often produces sedation and depressed responsiveness. The abrupt interruption with new autonomic activation, tremor and perceptual changes is more consistent with withdrawal risk than a persistent depressant effect.',
        'Long-term medication exposure can make accumulation seem a general explanation for neurologic symptoms.',
        'cue_misinterpretation',
        [0, 1, 2, 5]
      ),
      no(
        'Situational anxiety with an expected stress response to the hospital environment',
        'Hospital distress can coexist, but it does not safely account for the abrupt withdrawal timeline and new perceptual and autonomic findings. Treating this as anxiety alone could miss a potentially dangerous medication interruption.',
        'The patient is anxious in an unfamiliar setting without a fever or focal deficit.',
        'premature_closure',
        [0, 1, 2, 4, 5]
      ),
      no(
        'Opioid withdrawal causing the new autonomic and perceptual symptom cluster',
        'Some autonomic findings overlap with opioid withdrawal, but the documented recent interruption is alprazolam, with no supporting opioid exposure history in this presentation. Match the syndrome to the actual medication timeline rather than the shared symptoms alone.',
        'Sweating, anxiety and tachycardia occur in several withdrawal syndromes.',
        'cue_misinterpretation',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Link the abrupt medication interruption to the new syndrome',
      'Distinguish withdrawal from residual sedation and situational distress',
      'Anticipate a seizure risk requiring urgent authorized management',
    ],
    conflict:
      'An anxious appearance and normal temperature may suggest uncomplicated distress while the medication timeline indicates a higher-risk withdrawal process.',
    anticipation:
      'Escalate worsening confusion, seizures or instability and maintain the monitoring and safety measures in the revised plan.',
    uncertainty:
      'The findings support a withdrawal concern but do not exclude another cause of delirium or determine the appropriate replacement regimen.',
    debrief:
      'Medication omission can cause harm as well as medication administration. Build the timeline around both exposures and interruptions.',
    sources: ['medicationSafety'],
    referenceUrls: [benzodiazepineReference],
  },
]

drafts.push(
  {
    key: 'insulin-interrupted-feeding',
    topic: 'Interrupted enteral feeding with active insulin',
    level: 'challenge',
    primaryCompetency: 'take_action',
    scenario:
      'Continuous enteral feeding stops unexpectedly because the feeding tube becomes displaced. Regular insulin for nutritional coverage was administered one hour earlier, and the patient cannot swallow safely. Bedside glucose is 92 mg/dL, down from 158 two hours earlier. The unit has an authorized feed-interruption pathway specifying glucose checks and intravenous dextrose when indicated.',
    cues: [
      'Unexpected loss of continuous carbohydrate delivery',
      'Recent nutritional insulin remains active',
      'Falling glucose before the hypoglycemia threshold',
      'Unsafe swallowing with an authorized interruption pathway',
    ],
    question: 'Which action best addresses the immediate treatment mismatch?',
    options: [
      yes(
        'Activate the feed-interruption pathway for monitoring and prescribed alternative carbohydrate support',
        'Stopping enteral feeding does not stop the effect of insulin already administered. The falling glucose and unavailable oral route require the authorized interruption response, which may include intravenous dextrose during active insulin time and prompt clinical review. Tube replacement is important, but should not leave an unaddressed carbohydrate gap.',
        [0, 1, 2, 3]
      ),
      no(
        'Prioritize tube replacement and use restored feeding as the glucose-protection plan',
        'Replacing the tube may take time and requires confirmation before feeding resumes. It cannot be assumed to provide carbohydrate before active insulin lowers glucose further; use the interruption pathway while restoring nutrition safely.',
        'Resuming the original nutrition seems to correct the cause directly.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
      no(
        'Omit the next nutritional dose and retain the usual glucose-check schedule',
        'Omitting future coverage may be appropriate under the revised plan, but it does not address insulin already active or the current falling trend. More immediate monitoring and contingency support are needed.',
        'Stopping additional insulin appears to remove the risk from absent feeding.',
        'cue_misinterpretation',
        [0, 1, 2]
      ),
      no(
        'Wait for confirmed hypoglycemia before changing monitoring or carbohydrate delivery',
        'The case provides an anticipatory pathway for a foreseeable mismatch. Waiting for hypoglycemia misses the opportunity to prevent harm during active insulin exposure, particularly when the patient cannot take oral rescue carbohydrate.',
        'The current glucose has not crossed the usual treatment threshold.',
        'premature_closure',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Connect the ongoing insulin effect to interrupted carbohydrate delivery',
      'Select an authorized preventive response matched to the available route',
    ],
    debrief:
      'The treatment timeline continues when a feed stops. Assess active insulin, the glucose trajectory and the available carbohydrate route before the patient becomes symptomatic.',
    sources: ['insulinSafety', 'medicationSafety'],
    referenceUrls: ['https://doi.org/10.2337/dc26-s016'],
  },
  {
    key: 'insulin-concentration-device',
    topic: 'Concentrated insulin with a mismatched administration device',
    level: 'challenge',
    primaryCompetency: 'take_action',
    scenario:
      'A patient has a verified order for subcutaneous HUMULIN R U-500 from a vial. Pharmacy supplies the labeled U-500 vial, but the medication tray contains a U-100 insulin syringe and a handwritten conversion note from an old home routine. The patient says that this was how doses used to be measured. No insulin has yet been prepared or administered.',
    cues: [
      'Verified HUMULIN R U-500 vial order',
      'U-100 syringe supplied rather than a dedicated U-500 syringe',
      'Old handwritten conversion instructions',
      'No dose yet prepared or given',
    ],
    question: 'Which action best resolves the identified administration risk?',
    options: [
      yes(
        'Obtain the dedicated U-500 syringe and verify the dose in actual units',
        'The U-500 vial is administered with a dedicated U-500 insulin syringe, without dose conversion. A familiar U-100 routine and handwritten scale create concentration-related error risk. Pause preparation, obtain the correct device and reconcile the prescribed actual units with pharmacy and policy; do not improvise a conversion or substitute a different concentration independently.',
        [0, 1, 2, 3]
      ),
      no(
        'Use the U-100 syringe after independently checking the handwritten conversion with another nurse',
        'A second arithmetic check does not make a mismatched device the recommended administration system. The current U-500 instructions call for the dedicated syringe and actual-unit dosing without conversion.',
        'Independent double-checking is an important safeguard for high-alert medication.',
        'cue_misinterpretation',
        [0, 1, 2]
      ),
      no(
        'Use the patient’s familiar measuring method while confirming the next dose with pharmacy',
        'Past familiarity does not validate a legacy device conversion in the current setting. Resolve the concentration and device mismatch before the first preparation rather than carrying an unsafe process forward.',
        'The patient has substantial experience using the home regimen.',
        'outdated_data',
        [0, 1, 2, 3]
      ),
      no(
        'Substitute a U-100 vial so the supplied syringe can display the ordered number directly',
        'Changing concentration and formulation is a prescribing and pharmacy decision, not a device workaround. The safe response is to provide the correct equipment for the verified product or obtain a revised authorized plan.',
        'Matching a U-100 syringe to a U-100 product seems to remove conversion steps.',
        'premature_closure',
        [0, 1, 3]
      ),
    ],
    reasoning: [
      'Identify the concentration and device mismatch before administration',
      'Replace an obsolete conversion process with the product-specific system',
    ],
    debrief:
      'High-alert medication safety depends on the complete product-and-device system. A correct calculation cannot compensate for an inappropriate administration device.',
    sources: ['medicationSafety', 'insulinSafety'],
    referenceUrls: [
      'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b60e8dd0-1d48-4dc9-87fd-e14675255e8c',
      'https://pi.lilly.com/us/humulin-r-u500-pi.pdf',
    ],
  },
  {
    key: 'insulin-steroid-renal-change',
    topic: 'A glucocorticoid-linked insulin plan after conditions change',
    level: 'advanced',
    primaryCompetency: 'evaluate_outcomes',
    scenario:
      'An adult with type 2 diabetes received morning NPH added to cover prednisone-associated afternoon hyperglycemia. Prednisone is reduced from 40 to 10 mg today, but the added NPH order is unchanged. Intake has also fallen and creatinine has increased from 1.0 to 2.1 mg/dL over forty-eight hours. Fasting glucose is 106 mg/dL after an overnight value of 72. The morning insulin dose is due, and yesterday’s afternoon glucose was 248 mg/dL on the higher steroid dose.',
    cues: [
      'NPH was added for a higher prednisone exposure',
      'Prednisone falls from 40 to 10 mg with unchanged insulin',
      'Reduced intake',
      'Acute creatinine rise',
      'Current glucose 106 after a low-normal overnight result',
      'Prior afternoon hyperglycemia occurred under different conditions',
    ],
    question:
      'Which review is most important before implementing the morning insulin plan?',
    options: [
      yes(
        'Reassess the added steroid-linked insulin against the lower steroid, intake and renal trends',
        'The reason for the extra insulin has changed while reduced intake and kidney dysfunction may further lower current needs. Yesterday’s glucose cannot justify carrying the same added dose forward automatically. Obtain an individualized authorized adjustment and monitoring plan before administration; the data do not support calculating a new dose solely by the prednisone ratio or stopping every insulin component.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Retain the added NPH until an afternoon glucose on the lower steroid demonstrates the requirement',
        'Waiting for an afternoon result after giving an unchanged dose may expose the patient to preventable hypoglycemia. Several prospective risk factors have already changed, so they should inform the plan before dosing.',
        'Yesterday’s afternoon glucose was high and the new steroid response has not been observed.',
        'outdated_data',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Reduce every insulin component in direct proportion to the prednisone dose reduction',
        'Different components serve different purposes, and insulin needs do not necessarily fall linearly with the steroid dose. Nutrition, renal clearance and the glucose pattern require individualized review rather than a blanket proportional calculation.',
        'A large steroid reduction suggests a corresponding decline in insulin resistance.',
        'cue_misinterpretation',
        [0, 1, 2, 3]
      ),
      no(
        'Prioritize correction insulin alone while withholding the scheduled regimen until intake normalizes',
        'Correction-only treatment does not automatically replace scheduled needs. The appropriate response is to reassess the particular steroid-linked component and overall regimen, rather than substituting a reactive strategy for all scheduled therapy.',
        'Reduced intake and a lower fasting glucose make fixed doses appear less safe.',
        'premature_closure',
        [0, 1, 2, 3, 4]
      ),
    ],
    reasoning: [
      'Reevaluate the indication for the added insulin after the steroid change',
      'Integrate nutrition, renal function and recent glucose rather than using one historical value',
      'Request a component-specific authorized plan and monitoring',
    ],
    conflict:
      'Yesterday’s afternoon hyperglycemia favors more insulin, while today’s lower steroid, intake and clearance favor reduced exposure.',
    anticipation:
      'Monitor for hypoglycemia and reassess the afternoon pattern after the revised plan rather than assuming the prior dose remains appropriate.',
    uncertainty:
      'The facts do not establish an exact replacement dose or whether all scheduled components need the same adjustment.',
    debrief:
      'A treatment added for a temporary driver should be reviewed when that driver changes. Reassess the indication and individual components before reusing yesterday’s regimen.',
    sources: ['insulinSafety', 'aki', 'medicationSafety'],
    referenceUrls: ['https://doi.org/10.2337/dc26-s016'],
  },
  {
    key: 'insulin-pump-capacity',
    topic: 'Loss of the ability to self-manage an insulin pump',
    level: 'advanced',
    primaryCompetency: 'generate_solutions',
    scenario:
      'A hospitalized adult with type 1 diabetes uses a personal pump delivering rapid-acting insulin for basal and mealtime needs. New delirium prevents reliable operation, and available bedside staff are not trained to manage this pump. Glucose is currently 168 mg/dL with no measured ketones, but oral intake has become unpredictable and kidney function is worsening. The diabetes team is available to prescribe a hospital-managed replacement regimen. The nurse is deciding how to coordinate removal and replacement.',
    cues: [
      'Type 1 diabetes with pump-delivered rapid-acting basal insulin',
      'New inability to self-manage',
      'No available model-trained bedside manager',
      'Currently acceptable glucose without ketones',
      'Variable intake and worsening kidney function',
      'Diabetes team can prescribe and coordinate replacement',
    ],
    question:
      'Which transition plan best protects against both ongoing device risk and an insulin gap?',
    options: [
      yes(
        'Coordinate prescribed alternative insulin coverage with pump discontinuation and individualized monitoring',
        'The current conditions no longer support safe personal pump self-management. Because the pump supplies basal insulin using a rapid-acting product, stopping it without an effective replacement can create an insulin gap and ketoacidosis risk despite the current glucose. Coordinate the route, timing and adjusted doses with the diabetes team and institutional policy, considering intake and renal changes rather than copying the home settings automatically.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Disconnect the pump and use intermittent correction insulin until the patient can manage it',
        'Correction doses do not ensure continuous basal coverage in type 1 diabetes. This removes one risk while creating another; current glucose and absent ketones do not establish that an interruption is safe.',
        'Removing a device the patient cannot manage is an appropriate immediate safety goal.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
      no(
        'Continue the home settings under routine observation while the team confirms the next meal',
        'The ability to monitor glucose does not provide the missing capacity to operate and manage the pump safely. The new delirium and lack of trained support require a coordinated alternative rather than passive continuation.',
        'The pump was effective before admission and the current glucose is acceptable.',
        'outdated_data',
        [0, 1, 2, 3, 4]
      ),
      no(
        'Convert to the full home daily dose without adjustment to preserve the established basal requirement',
        'Basal insulin remains necessary, but the exact hospital regimen must account for renal function, intake, illness and delivery timing. Copying the entire home dose without review can cause excessive exposure and does not by itself ensure a gap-free transition.',
        'The pump history provides an available starting estimate for insulin requirements.',
        'cue_misinterpretation',
        [0, 3, 4, 5]
      ),
    ],
    reasoning: [
      'Reassess self-management eligibility after a cognitive change',
      'Identify the basal-coverage consequence of interrupting rapid-acting pump delivery',
      'Coordinate an authorized individualized replacement without an insulin gap',
    ],
    conflict:
      'Current glucose is reassuring although the patient cannot safely manage the delivery system and still needs continuous basal insulin.',
    anticipation:
      'Monitor glucose, symptoms and ketones as indicated through the transition and reassess for hypoglycemia with reduced intake or clearance.',
    uncertainty:
      'The available information does not determine the appropriate route, exact dose or overlap timing for the replacement regimen.',
    debrief:
      'A safe transition must address both sides: why the old delivery method is no longer suitable and how essential treatment continues during the change.',
    sources: ['insulinSafety', 'aki', 'medicationSafety'],
    referenceUrls: [
      'https://doi.org/10.2337/dc26-s016',
      'https://pmc.ncbi.nlm.nih.gov/articles/PMC9653018/',
    ],
  },
  {
    key: 'anticoagulant-occult-bleeding',
    topic: 'An occult bleeding pattern during anticoagulation',
    level: 'challenge',
    primaryCompetency: 'recognize_cues',
    scenario:
      'An adult receiving apixaban develops new deep flank and groin pain with lightheadedness. Hemoglobin falls from 11.2 to 8.8 g/dL over twelve hours without visible external bleeding. Blood pressure falls from 132/76 to 100/62, while pulse remains 78/min on a beta blocker. The nurse is deciding which pattern needs urgent investigation.',
    cues: [
      'Apixaban exposure',
      'New flank/groin pain and lightheadedness',
      'Hemoglobin falls by 2.4 g/dL within twelve hours',
      'Falling pressure without tachycardia on a beta blocker',
    ],
    question: 'Which concern should lead the urgent handoff?',
    options: [
      yes(
        'Possible occult internal bleeding despite absent visible loss and a normal-range pulse',
        'The pain, hemoglobin decline and circulatory change during anticoagulation raise concern for concealed bleeding, including a possible retroperitoneal source. No external blood and a pulse modified by a beta blocker do not establish safety. Seek urgent clinical assessment and follow the authorized bleeding and medication plan; the observations identify risk rather than confirm a bleeding site.',
        [0, 1, 2, 3]
      ),
      no(
        'Musculoskeletal groin strain with a separate dilutional explanation for the hemoglobin decline',
        'A strain and dilution are possible in selected contexts, but neither is established here. Separating the findings into benign explanations risks missing a coherent bleeding pattern with hemodynamic change.',
        'Pain may arise from movement, and hemoglobin can change with fluid balance.',
        'premature_closure',
        [0, 1, 2, 3]
      ),
      no(
        'Beta-blocker adverse effects as the principal explanation for the pressure and dizziness',
        'A beta blocker can affect pulse and pressure, but it does not adequately explain the new pain and substantial hemoglobin decline. It may blunt a familiar warning sign rather than provide a complete alternative diagnosis.',
        'The pulse has not increased despite a lower pressure.',
        'cue_misinterpretation',
        [1, 2, 3]
      ),
      no(
        'Uncomplicated orthostatic intolerance with incidental anemia during reduced activity in hospital',
        'Orthostatic symptoms warrant assessment, but the acute hemoglobin and pain pattern on anticoagulation makes concealed bleeding a higher-priority concern. A positional label should not close the underlying cause assessment.',
        'Lightheadedness commonly occurs during illness and reduced mobility.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Integrate a concealed-loss pattern across symptoms, hemoglobin and pressure',
      'Recognize why absent external loss and tachycardia do not exclude bleeding',
    ],
    debrief:
      'Bleeding does not need to be visible. Look for linked changes and consider medicines that alter the expected compensatory signs.',
    sources: ['apixabanLabel', 'medicationSafety'],
    referenceUrls: ['https://packageinserts.bms.com/pi/pi_eliquis.pdf'],
  },
  {
    key: 'anticoagulant-neuraxial-change',
    topic: 'New neurologic symptoms after neuraxial care',
    level: 'challenge',
    primaryCompetency: 'take_action',
    scenario:
      'A postoperative adult has recently had an epidural catheter removed and is receiving apixaban under the current orders. New severe midline back pain is followed by bilateral leg weakness. The patient cannot initiate urination and the bladder is distended. These findings were absent at the previous assessment, and the next anticoagulant dose is due.',
    cues: [
      'Recent neuraxial catheter removal with anticoagulant exposure',
      'New severe midline back pain',
      'New bilateral leg weakness',
      'New urinary dysfunction before a due dose',
    ],
    question: 'Which response best addresses the time-sensitive risk?',
    options: [
      yes(
        'Activate urgent neurologic and spinal evaluation and clarify the due anticoagulant dose',
        'New motor and bladder dysfunction with back pain after neuraxial care during anticoagulation raises concern for spinal or epidural hematoma. Urgent evaluation matters because delayed treatment can threaten lasting function. Escalate immediately, communicate medication and catheter timing and clarify administration under the emergency plan rather than treating the bladder or pain in isolation.',
        [0, 1, 2, 3]
      ),
      no(
        'Prioritize bladder drainage and reassess leg strength after the discomfort improves',
        'Retention needs treatment, but it is also a neurologic warning sign in this context. Managing it as the initial isolated explanation could delay assessment of spinal compression.',
        'A distended painful bladder can impair comfort and cooperation with testing.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
      no(
        'Request analgesia and repeat the motor examination after the medication has taken effect',
        'Pain can limit effort, but the combination of bilateral weakness and bladder dysfunction requires urgent neurologic evaluation now. Analgesia may be coordinated with that response rather than used as a diagnostic waiting period.',
        'Severe postoperative pain can make movement and strength testing difficult.',
        'premature_closure',
        [0, 1, 2, 3]
      ),
      no(
        'Request assessment for residual neuraxial block before activating an urgent spinal pathway',
        'Anesthesia assessment can contribute, but the new weakness and bladder dysfunction after a previously normal examination require urgent evaluation for compression during anticoagulation. Arrange the appropriate teams in parallel rather than making a residual-block explanation the first condition for escalation.',
        'Recent neuraxial analgesia provides a plausible explanation that can encourage premature closure on residual block.',
        'cue_misinterpretation',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Connect the procedural and medication timeline to new spinal warning signs',
      'Prioritize urgent evaluation rather than separate symptom trials',
    ],
    debrief:
      'Combine anatomy, timing and function. New leg and bladder findings after neuraxial care can change the urgency far more than pain severity alone.',
    sources: ['apixabanLabel', 'medicationSafety'],
    referenceUrls: ['https://packageinserts.bms.com/pi/pi_eliquis.pdf'],
  },
  {
    key: 'anticoagulant-interaction',
    topic: 'A new inhibitor during apixaban therapy',
    level: 'advanced',
    primaryCompetency: 'analyze_cues',
    scenario:
      'A patient taking apixaban for atrial fibrillation with a previous embolic stroke is prescribed oral itraconazole. Creatinine has risen from 0.9 to 1.8 mg/dL during the current illness. Hemoglobin is stable and no bleeding is visible. The routine INR is 1.0, and the unchanged apixaban order remains active. Pharmacy identifies itraconazole as a combined strong CYP3A4 and P-glycoprotein inhibitor.',
    cues: [
      'Apixaban used for substantial thromboembolic risk',
      'New combined strong CYP3A4/P-glycoprotein inhibitor',
      'Acute kidney-function decline',
      'No visible bleeding with currently stable hemoglobin',
      'Routine INR 1.0',
      'Unchanged anticoagulant order',
    ],
    question:
      'Which interpretation best supports an informed prescribing review?',
    options: [
      yes(
        'Inhibition can increase apixaban exposure even when INR and hemoglobin remain reassuring',
        'Strong combined CYP3A4/P-glycoprotein inhibition can increase apixaban exposure and requires product-specific prescribing review. A normal INR does not reliably quantify its anticoagulant effect, and absent current bleeding does not remove prospective interaction risk. Renal change and the indication also matter: request an authorized interaction and regimen review rather than independently stopping treatment or applying a universal dose reduction.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'A normal INR supports unchanged exposure despite the newly identified clearance interaction',
        'INR is not a reliable monitor of apixaban effect. A normal result cannot negate the known interaction or establish that the unchanged regimen is appropriate during renal change.',
        'INR is a familiar test used to monitor another oral anticoagulant.',
        'cue_misinterpretation',
        [1, 2, 4, 5]
      ),
      no(
        'Stable hemoglobin supports continuing the regimen until a bleeding-related laboratory trend appears',
        'Stable hemoglobin describes the current state rather than validating future exposure after an interaction. Medication review should address foreseeable risk before bleeding develops.',
        'There is no current clinical or laboratory evidence of blood loss.',
        'outdated_data',
        [1, 2, 3, 5]
      ),
      no(
        'The prior stroke makes preserving the current dose more important than reviewing the interaction',
        'Prior stroke increases the importance of effective anticoagulation, but does not make excessive exposure acceptable. The prescribing plan must balance both risks and may involve the interacting drug or anticoagulant strategy.',
        'An interruption or inadequate anticoagulation could expose the patient to another embolic event.',
        'premature_closure',
        [0, 1, 2, 5]
      ),
    ],
    reasoning: [
      'Connect the new inhibitor to apixaban exposure rather than INR response',
      'Balance prospective bleeding risk with the continuing thromboembolic indication',
      'Identify the need for a product-specific authorized review before harm appears',
    ],
    conflict:
      'High thromboembolic risk and reassuring current tests compete with a new interaction and renal decline that can increase exposure risk.',
    anticipation:
      'Clarify the revised regimen before due doses and monitor bleeding, renal trend and the continuity of effective anticoagulation.',
    uncertainty:
      'The information does not determine a specific replacement drug or dose, nor does it prove bleeding has occurred.',
    debrief:
      'A current normal observation cannot clear a future interaction. Review exposure and competing treatment risks before a new regimen is carried forward.',
    sources: ['apixabanLabel', 'aki', 'medicationSafety'],
    referenceUrls: ['https://packageinserts.bms.com/pi/pi_eliquis.pdf'],
  },
  {
    key: 'digoxin-sample-timing',
    topic: 'A digoxin level collected soon after the dose',
    level: 'challenge',
    primaryCompetency: 'analyze_cues',
    scenario:
      'An adult on stable oral digoxin has a concentration reported as 2.3 ng/mL. The blood sample was obtained one hour after the morning dose, whereas the previous 0.8 ng/mL result was drawn before a dose. Renal function, pulse and ECG are unchanged, and no gastrointestinal or visual symptoms are reported. The nurse is asked to interpret whether the results establish new accumulation.',
    cues: [
      'New concentration drawn one hour after an oral dose',
      'Previous concentration was drawn before dosing',
      'Stable renal function and ECG',
      'No new compatible symptoms',
    ],
    question: 'Which interpretation best accounts for the comparison?',
    options: [
      yes(
        'Early distribution-phase sampling limits direct comparison with the previous pre-dose concentration',
        'Digoxin concentrations should be interpreted with sampling time and clinical context. A sample obtained before tissue distribution is complete can misrepresent the clinically comparable concentration; current labeling recommends pre-dose sampling or at least six hours after the last dose. Verify timing and obtain clinician-directed follow-up rather than declaring accumulation or safety from this number alone.',
        [0, 1, 2, 3]
      ),
      no(
        'The higher concentration establishes reduced clearance despite the unchanged kidney-function trend',
        'Accumulation remains a clinical possibility when supported by other evidence, but these differently timed samples do not establish it. The early post-dose distribution phase is an important alternative explanation.',
        'A large increase in a narrow-therapeutic-index drug concentration is concerning.',
        'premature_closure',
        [0, 1, 2]
      ),
      no(
        'The unchanged pulse validates both samples as equivalent measures of therapeutic exposure',
        'An unchanged pulse does not make differently timed samples comparable or exclude toxicity. Clinical response and laboratory timing answer different questions and must both inform the review.',
        'Heart-rate response is an important part of digoxin assessment.',
        'cue_misinterpretation',
        [0, 1, 2, 3]
      ),
      no(
        'Meal-related absorption variability is the leading explanation for the difference between samples',
        'Absorption can vary, but the clear difference in sampling relative to the dose is more immediately informative. No meal or formulation change is provided to support that explanation over the known timing problem.',
        'Oral drug concentrations can vary with absorption conditions.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Compare drug-level sampling conditions before interpreting the numerical trend',
      'Integrate the clinical and renal data without using either as an exclusion test',
    ],
    debrief:
      'A drug level is a timed measurement, not a context-free score. Confirm the relationship to dosing before treating two results as a true exposure trend.',
    sources: ['digoxinLabel', 'medicationSafety'],
    referenceUrls: [digoxinReference],
  },
  {
    key: 'digoxin-electrolyte-susceptibility',
    topic: 'Digoxin risk with electrolyte loss and kidney dysfunction',
    level: 'advanced',
    primaryCompetency: 'prioritize_hypotheses',
    scenario:
      'A patient taking digoxin and a loop diuretic develops nausea, visual disturbance and new ventricular ectopy after several days of poor intake. Potassium is 2.8 mmol/L and magnesium is below the laboratory interval. Creatinine rises from 1.0 to 1.9 mg/dL. The digoxin concentration is 1.1 ng/mL, obtained twelve hours after the last dose and displayed within the laboratory interval. Pulse is 56/min compared with a usual rate around 76.',
    cues: [
      'Digoxin with loop-diuretic exposure and poor intake',
      'New nausea and visual disturbance',
      'New ventricular ectopy with a slower pulse',
      'Potassium 2.8 mmol/L and low magnesium',
      'Acute creatinine rise',
      'Correctly timed digoxin level within the displayed interval',
    ],
    question:
      'Which concern best integrates the findings for urgent assessment?',
    options: [
      yes(
        'Digoxin-related cardiac toxicity risk amplified by electrolyte depletion and impaired clearance',
        'Low potassium and magnesium increase myocardial susceptibility to digoxin, and renal dysfunction can increase ongoing exposure. A laboratory-range concentration therefore does not exclude a clinically important drug contribution to the symptoms and rhythm change. Obtain urgent monitored assessment and an authorized drug/electrolyte plan; do not infer a particular antidote dose from these data.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Isolated potassium depletion with digoxin excluded by the correctly timed concentration',
        'Potassium depletion itself can cause ectopy, but it also increases digoxin susceptibility. Treating the two as mutually exclusive overlooks their interaction and the compatible gastrointestinal, visual and rate changes.',
        'The level is correctly timed and the potassium result offers a direct arrhythmia mechanism.',
        'cue_misinterpretation',
        [1, 2, 3, 4, 5]
      ),
      no(
        'Expected rate control with unrelated gastrointestinal symptoms during the acute illness',
        'A slower rate is not automatically a favorable response when new ectopy and compatible systemic symptoms appear with electrolyte and renal changes. The treatment response needs reassessment rather than a benign rate-control label.',
        'Digoxin is intended to influence cardiac rate and the illness may cause nausea.',
        'premature_closure',
        [0, 1, 2, 3, 4]
      ),
      no(
        'Renal illness alone causing nausea and ectopy without a change in drug-related risk',
        'Kidney dysfunction may contribute directly, but it also changes digoxin handling. Ignoring the medication contribution fails to integrate the electrolyte susceptibility and the new symptom cluster.',
        'Acute kidney dysfunction can cause metabolic and gastrointestinal abnormalities.',
        'premature_closure',
        [0, 1, 2, 3, 4, 5]
      ),
    ],
    reasoning: [
      'Integrate myocardial electrolyte susceptibility with renal drug handling',
      'Evaluate the concentration in clinical context',
      'Prioritize a combined cardiac and medication assessment over a single-cause explanation',
    ],
    conflict:
      'The drug level appears reassuring while symptoms, rhythm and factors increasing sensitivity deteriorate.',
    anticipation:
      'Monitor rhythm and hemodynamics and reassess electrolytes and clinical response under the authorized management plan.',
    uncertainty:
      'The data raise a toxicity concern but do not identify a sole cause of ectopy or determine whether digoxin immune Fab is indicated.',
    debrief:
      'Concentration and susceptibility are separate dimensions of drug risk. A level may be within a laboratory interval while the patient becomes more vulnerable to its effects.',
    sources: ['digoxinLabel', 'aki', 'medicationSafety'],
    referenceUrls: [digoxinReference],
  },
  {
    key: 'digoxin-fab-reassessment',
    topic: 'A rising total digoxin result after immune Fab',
    level: 'advanced',
    primaryCompetency: 'evaluate_outcomes',
    scenario:
      'A patient with severe digoxin toxicity and kidney dysfunction receives prescribed digoxin immune Fab. The rhythm and blood pressure improve, but a later routine total digoxin immunoassay reports a much higher concentration than the pretreatment sample. Potassium falls from 5.9 to 3.3 mmol/L over the first hours. Creatinine remains 2.8 mg/dL and the patient is on continuous cardiac monitoring. The laboratory confirms that the assay does not separately quantify unbound digoxin.',
    cues: [
      'Digoxin immune Fab administered for established toxicity',
      'Improved rhythm and hemodynamics',
      'Higher routine total digoxin after treatment',
      'Assay does not separately report free digoxin',
      'Potassium falls to 3.3 mmol/L',
      'Significant persistent kidney dysfunction',
    ],
    question:
      'Which reassessment plan best addresses the discordant digoxin and potassium results?',
    options: [
      yes(
        'Interpret total digoxin cautiously and prioritize the potassium trend with continued clinical monitoring',
        'Fab-bound digoxin can make routine total concentrations misleading after treatment; a rise does not alone prove treatment failure or justify another antidote dose. Reversal can shift potassium back into cells, making the falling concentration clinically important. Report and manage that trend under the authorized plan, while maintaining prolonged vigilance for recurrent toxicity in kidney dysfunction and using specialist/laboratory advice if free-drug testing is needed.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Use the higher total concentration as the principal evidence that additional Fab is needed',
        'A routine total assay after Fab does not distinguish bound from pharmacologically active unbound drug. Re-dosing must be based on the clinical assessment and appropriate expert interpretation rather than this number alone.',
        'The drug concentration is much higher than before treatment for confirmed toxicity.',
        'cue_misinterpretation',
        [0, 1, 2, 3]
      ),
      no(
        'Treat the lower potassium as expected recovery and reduce the intensity of surveillance',
        'The direction is expected after reversal, but a fall into hypokalemia can create a new arrhythmia risk and needs active review. Persistent kidney dysfunction also supports continued surveillance for recurrent toxicity rather than reduced monitoring.',
        'Potassium movement back into cells accompanies reversal of digoxin effects.',
        'premature_closure',
        [0, 1, 4, 5]
      ),
      no(
        'Use improved rhythm to conclude that both the laboratory rise and electrolyte fall are benign',
        'Improved rhythm supports a treatment response but does not validate all later results as harmless. The assay limitation and potassium change need separate interpretation, and recurrence remains possible with impaired elimination.',
        'The most threatening initial cardiovascular findings have improved.',
        'premature_closure',
        [1, 2, 3, 4, 5]
      ),
    ],
    reasoning: [
      'Distinguish post-antidote total concentration from active unbound drug',
      'Recognize the new potassium-related risk during a favorable clinical response',
      'Anticipate recurrence and prolonged monitoring needs with kidney dysfunction',
    ],
    conflict:
      'Clinical improvement coexists with a higher total assay result and a new low potassium concentration.',
    anticipation:
      'Reassess potassium, rhythm and hemodynamics after the authorized intervention and monitor for recurrent toxicity during impaired clearance.',
    uncertainty:
      'The routine total concentration does not quantify free digoxin or independently determine the need for additional Fab.',
    debrief:
      'Treatment can change both physiology and what a test means. Evaluate the assay, clinical response and emerging treatment-related risk separately.',
    sources: ['digoxinLabel', 'aki', 'medicationSafety'],
    referenceUrls: [
      'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=c05ee6a5-c98b-45f4-83fd-40781639d653',
    ],
  }
)

export const medicationToxicityQuestions: QuestionDraftV2[] = drafts.map(
  ({ key, options, ...draft }, index) => {
    const correct = positions[index]!
    const ordered = options.map(
      (_, i) => options[(i - correct + 4) % 4]!
    ) as QuestionDraftV2['options']
    return {
      ...draft,
      id: `v2-medtox-${key}`,
      collectionId: 'medications-safety',
      domain: 'pharmacology',
      setting: 'Adult inpatient medication assessment',
      options: ordered,
      correct,
    }
  }
)
