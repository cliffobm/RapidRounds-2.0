import type {
  ChoiceDraftV2,
  DistractorErrorV2,
  QuestionDraftV2,
} from '@/lib/cjis/question-v2'
import type { BankKey } from '@/qbank/banks'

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

type RevisionDraft = Omit<
  QuestionDraftV2,
  'id' | 'correct' | 'options' | 'revision'
> & {
  key: string
  revision?: QuestionDraftV2['revision']
  choices: QuestionDraftV2['options']
}

// New original items replace the flagged clinical tasks, not saved definitions.
// The keyed choice is authored first, then placed in a stable varied position.
const drafts: RevisionDraft[] = [
  {
    key: 'acs-ischemic-injury',
    revision: '2026-12-26.1',
    collectionId: 'acute_mi',
    domain: 'cardiovascular',
    setting: 'Emergency department assessment',
    topic: 'Chest discomfort with changing troponin and ECG findings',
    level: 'challenge',
    primaryCompetency: 'prioritize_hypotheses',
    scenario:
      'Ellis reports chest pressure at rest with sweating that began 90 minutes ago. A repeat ECG shows new horizontal ST depression in leads V4–V6, without ST elevation. High-sensitivity troponin rises from 18 to 76 ng/L over the laboratory’s serial-testing interval; the assay’s 99th-percentile upper reference limit is 14 ng/L. Blood pressure is 126/78 mmHg and the pressure is still present.',
    cues: [
      'Persistent chest pressure with sweating',
      'New ST depression without ST elevation',
      'Rising troponin above the stated laboratory reference limit',
      'Maintained blood pressure despite ongoing symptoms',
    ],
    question:
      'Which interpretation should guide the nurse’s urgent report to the acute coronary syndrome team?',
    choices: [
      yes(
        'Acute myocardial injury with evidence of ischemia, requiring urgent assessment through the non-ST-elevation acute coronary syndrome pathway.',
        'A rise in troponin above the assay’s reference limit indicates acute myocardial injury; the continuing symptoms and new ischemic ECG changes make myocardial infarction a concern. Absence of ST elevation does not make the episode low risk. Report the symptom, ECG and troponin trajectory promptly through the acute coronary syndrome pathway. These findings do not, by themselves, establish plaque rupture or exclude another mechanism of ischemic injury.',
        [0, 1, 2, 3]
      ),
      no(
        'Unstable angina with a stress-related troponin change, requiring observation until the chest pressure has fully resolved.',
        'Unstable angina describes ischemia without acute myocardial injury. The documented troponin rise above the stated reference limit, together with new ECG changes, needs urgent reassessment rather than being attributed to stress while symptoms continue.',
        'Rest pain without ST elevation can occur in unstable angina.',
        'cue_misinterpretation',
        [0, 1, 2]
      ),
      no(
        'Chronic myocardial injury with a transient repolarization change, requiring comparison with outpatient results before escalation.',
        'A chronically elevated troponin may occur in several conditions, but the new rise and simultaneous ischemic symptoms and ECG findings are evidence of an acute process. Previous records can help the team without delaying the urgent report.',
        'Some clients have elevated troponin without an acute coronary occlusion.',
        'outdated_data',
        [0, 1, 2]
      ),
      no(
        'Transient ischemia without ongoing myocardial injury, requiring repeat ECG assessment after the discomfort improves with treatment.',
        'The current troponin trend already demonstrates injury. A future improvement in symptoms would not reverse that finding or make it appropriate to defer assessment of continuing ischemia now.',
        'Symptoms and ST depression can improve when myocardial oxygen balance improves.',
        'premature_closure',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Combine the serial biomarker change with the current symptoms and ECG',
      'Distinguish acute ischemic injury from angina without injury and escalate promptly',
    ],
    debrief:
      'Use a pattern of symptoms, ECG findings and serial biomarkers rather than a single label. A maintained pressure and absent ST elevation do not exclude time-sensitive myocardial injury. The nurse communicates the concerning pattern while the clinical team establishes its cause and treatment.',
    sources: ['acs', 'deterioration'],
    referenceUrls: [
      'https://www.ahajournals.org/doi/10.1161/CIR.0000000000001309',
      'https://academic.oup.com/eurheartj/article/40/3/237/5079081',
    ],
  },
  {
    key: 'trauma-airway-priority',
    collectionId: 'anaphylaxis_mods_trauma_sedation',
    domain: 'multisystem',
    setting: 'Trauma receiving area',
    topic: 'An obstructed airway during the trauma primary survey',
    level: 'challenge',
    primaryCompetency: 'take_action',
    scenario:
      'Avery, 21, arrives after a motorcycle collision and has a Glasgow Coma Scale score of 12. The initial rapid check finds no catastrophic external bleeding. Breathing is noisy, blood-stained secretions are visible in the mouth, and Avery cannot speak clearly. A colleague is maintaining manual cervical-spine stabilization while the trauma team assembles.',
    cues: [
      'Reduced consciousness after a high-energy collision',
      'No catastrophic external bleeding identified on the initial check',
      'Noisy breathing, visible secretions and impaired speech',
      'A colleague is already maintaining cervical-spine stabilization',
    ],
    question:
      'Which action should the nurse prioritize while the trauma team continues the primary survey?',
    choices: [
      yes(
        'Call for immediate airway assistance and help clear and support the airway while cervical-spine stabilization is maintained.',
        'Noisy breathing, visible secretions and impaired speech suggest that airway patency is threatened. Airway assessment, suction and other support within scope and the trauma protocol should occur immediately, with expert help and manual in-line stabilization. The initial check has not identified catastrophic external hemorrhage that would take priority. A Glasgow Coma Scale score of 12 raises concern but does not independently prescribe intubation; the airway, ventilation and clinical course determine the required support.',
        [0, 1, 2, 3]
      ),
      no(
        'Move Avery directly to head CT with monitoring and request an airway reassessment on arrival in the scanner.',
        'Head imaging is important after trauma with reduced consciousness, but transport does not address the current threat to airway patency. A potentially obstructed airway needs assessment and support before a move to a less accessible location.',
        'Reduced consciousness after a collision creates an urgent need to evaluate head injury.',
        'misprioritization',
        [0, 2, 3]
      ),
      no(
        'Complete chest auscultation and bedside ultrasound first, using oxygen saturation to decide whether airway assistance is required.',
        'Thoracic assessment should continue with the team, but neither imaging nor saturation is a gate to treating obvious airway obstruction. Oxygen saturation may lag behind a developing airway problem and does not establish airway patency.',
        'Chest injury and impaired oxygenation can also threaten a trauma client.',
        'cue_misinterpretation',
        [1, 2, 3]
      ),
      no(
        'Repeat the consciousness score and pupil examination first, using a further score decline to trigger airway intervention.',
        'Serial neurologic assessment is needed, but the current airway findings already warrant action. Waiting for a lower consciousness score risks worsening obstruction and secondary hypoxic injury.',
        'A change in consciousness is an important marker of deterioration after head injury.',
        'outdated_data',
        [0, 2]
      ),
    ],
    reasoning: [
      'Identify an immediate airway threat after the initial catastrophic-bleeding check',
      'Coordinate airway support and spinal protection before investigations or transport',
    ],
    debrief:
      'A primary survey prioritizes current life threats, not a memorized imaging sequence or a consciousness score in isolation. Recognize evidence of obstruction, obtain help and support the airway within scope while protecting the cervical spine and continuing team assessment.',
    sources: ['traumaAssessment', 'headInjury'],
    referenceUrls: [
      'https://www.nice.org.uk/guidance/ng41/chapter/recommendations',
    ],
  },
  {
    key: 'hypertension-without-injury',
    collectionId: 'cv_hypertensive_crises',
    domain: 'cardiovascular',
    setting: 'Ambulatory same-day assessment clinic',
    topic: 'Severe hypertension without evidence of acute target-organ injury',
    level: 'challenge',
    primaryCompetency: 'generate_solutions',
    scenario:
      'Morgan, 56 and not pregnant, attends a same-day clinic after running out of prescribed antihypertensive medication five days ago. Blood pressure is 196/124 mmHg and remains 190/122 after rest and repeat measurement with an appropriate cuff. Morgan reports no chest discomfort, dyspnea, focal weakness, new headache or visual change, and the neurologic examination is unchanged. The clinician’s assessment, ECG and kidney results show no evidence of acute target-organ injury. Morgan can return for follow-up but needs help obtaining a refill.',
    cues: [
      'Severe pressure elevation persists on an appropriate repeat measurement',
      'An interruption in prescribed antihypertensive treatment',
      'No new symptoms or examination findings suggesting acute organ injury',
      'No evidence of acute injury on the clinician’s ECG and kidney assessment',
      'A refill barrier with follow-up available',
    ],
    question:
      'Which plan best balances the risk of persistent hypertension with the risk of rapid blood-pressure reduction?',
    choices: [
      yes(
        'Arrange timely prescriber review to restart or adjust oral therapy, resolve the refill barrier and confirm follow-up with return precautions.',
        'The markedly elevated reading needs timely treatment and reliable follow-up, but the completed assessment has not identified an acute hypertensive emergency. Coordinate prescriber-directed oral treatment and address why therapy stopped. Rapidly forcing the pressure toward a normal value can reduce organ perfusion, especially when autoregulation has adapted to chronic hypertension. Confirm monitoring and clear instructions for urgent reassessment if chest, breathing, neurologic or visual symptoms develop; today’s assessment does not guarantee that new injury cannot occur later.',
        [0, 1, 2, 3, 4]
      ),
      no(
        'Arrange a short-acting oral rescue dose and repeated pressure checks until the reading approaches the usual long-term outpatient target.',
        'Long-term targets do not establish an immediate normalization goal. A rescue-dose approach focused on a near-normal reading can cause an excessive fall without addressing sustained treatment access and follow-up. Medication decisions should follow the clinician’s assessment and planned oral regimen.',
        'Oral medication and repeat measurements are reasonable parts of managing persistent hypertension.',
        'cue_misinterpretation',
        [0, 1, 2, 3]
      ),
      no(
        'Arrange monitored emergency treatment with a titratable intravenous agent because the repeated pressure remains above the severe-hypertension threshold.',
        'The pressure value alone does not establish acute target-organ injury. In this assessed, nonpregnant client without evidence of emergency, the 2025 AHA/ACC guideline supports timely outpatient oral therapy rather than aggressive parenteral pressure reduction. A new concerning finding would change that decision.',
        'Very high readings are associated with long-term cardiovascular risk and may accompany a true emergency.',
        'misprioritization',
        [0, 2, 3]
      ),
      no(
        'Arrange another home blood-pressure log and defer medication review until several days of readings show whether the elevation is sustained.',
        'A log can guide follow-up, but this clinic has already confirmed severe elevation and identified interrupted treatment. Deferring medication access and clinical review leaves a modifiable problem unaddressed.',
        'Out-of-office readings can help distinguish persistent hypertension from a temporary clinic-related elevation.',
        'premature_closure',
        [0, 1, 4]
      ),
    ],
    reasoning: [
      'Distinguish the pressure value from evidence of acute organ injury',
      'Balance timely sustained treatment against harm from excessive acute lowering',
      'Build a feasible medication-access and reassessment plan',
    ],
    conflict:
      'The pressure is severely elevated, but the current clinical assessment does not show acute target-organ injury.',
    anticipation:
      'Verify medication access and follow-up, and specify new symptoms that require urgent reassessment rather than waiting for the planned visit.',
    uncertainty:
      'Absence of detected injury today does not establish the cause of hypertension or exclude later deterioration.',
    debrief:
      'Urgency comes from the clinical syndrome as well as the number. For severe hypertension without evidence of acute target-organ injury, prioritize a workable prescriber-directed oral treatment plan, access and follow-up. Reassess promptly if new symptoms change the risk picture.',
    sources: ['deterioration', 'medicationSafety'],
    referenceUrls: [
      'https://professional.heart.org/en/science-news/2025-high-blood-pressure-guideline/top-things-to-know',
    ],
  },
  {
    key: 'heart-sound-murmur-timing',
    revision: '2026-12-26.1',
    collectionId: 'heart_sounds',
    domain: 'cardiovascular',
    setting: 'Adult bedside cardiovascular assessment',
    topic: 'Use heart-sound timing to describe a murmur',
    level: 'challenge',
    primaryCompetency: 'analyze_cues',
    scenario:
      'A handoff describes a murmur as diastolic because it is loudest at the cardiac apex. At the bedside, the nurse hears the first sound most clearly at the apex and confirms that it occurs just before a single carotid upstroke. The murmur begins with that sound and continues to the next heart sound. The client reports no new dyspnea or dizziness during the assessment.',
    cues: [
      'The earlier phase label was based on the listening location',
      'The first sound at the apex occurs just before the carotid upstroke',
      'The murmur spans the interval from that first sound to the next sound',
    ],
    question:
      'Which description should the nurse use to correct the murmur’s timing in the handoff?',
    choices: [
      yes(
        'A systolic murmur, beginning at S1 just before the carotid upstroke and continuing to S2.',
        'The sound immediately before the carotid upstroke is S1, associated with atrioventricular valve closure at the beginning of ventricular systole. A murmur spanning S1 to S2 therefore occurs during systole. The apex is a listening location, not a definition of diastole. Document the observed timing and other examination findings without inferring a specific valve lesion from location and timing alone.',
        [0, 1, 2]
      ),
      no(
        'A diastolic murmur, because sounds heard most clearly at the apex arise during ventricular filling through the mitral valve.',
        'Both systolic and diastolic sounds can be heard at the apex. Ventricular filling occurs after S2, whereas this murmur begins with the sound identified as S1 by the carotid relationship.',
        'Some mitral-area murmurs are associated with diastolic filling.',
        'cue_misinterpretation',
        [0, 1, 2]
      ),
      no(
        'A continuous murmur, because it persists across the interval between two heart sounds without an intervening silent segment.',
        'A murmur sustained from S1 to S2 can be systolic throughout that interval. A continuous murmur extends through S2 into diastole; the presented observation does not describe that pattern.',
        'The murmur is heard throughout the observed interval rather than as a brief isolated sound.',
        'premature_closure',
        [1, 2]
      ),
      no(
        'A systolic ejection murmur, beginning after S1 and ending before S2.',
        'A systolic ejection murmur begins after S1 and ends before S2. The described murmur instead begins with S1 and continues to S2, so the ejection timing is not supported. Describe the observed interval without inferring a specific valve lesion.',
        'Both patterns occur during systole, so identifying the phase alone can obscure their different onset and duration.',
        'cue_misinterpretation',
        [1, 2]
      ),
    ],
    reasoning: [
      'Use the carotid upstroke to identify S1 rather than relying on a verbal label',
      'Place the murmur within the cardiac cycle and correct the handoff',
    ],
    debrief:
      'Separate where a sound is heard from when it occurs. Relate S1 to the carotid upstroke, then describe the murmur’s relationship to S1 and S2. Precise observations support further assessment without overstating a diagnosis.',
    sources: ['auscultation'],
    referenceUrls: [
      'https://umedics-series1.iowa.uiowa.edu/normal/auscIntro.html',
      'https://legacy.hopkinsilc.org/modules/6_39/printer39.pdf',
    ],
  },
  {
    key: 'ventilation-pressure-clearance',
    revision: '2026-12-26.1',
    collectionId: 'pulm_template',
    domain: 'respiratory',
    setting: 'Intensive care ventilator review',
    topic: 'Lower lung stretch without assuming carbon dioxide clearance',
    level: 'advanced',
    primaryCompetency: 'generate_solutions',
    scenario:
      'Rowan has acute respiratory distress syndrome and a predicted body weight of 70 kg, with tidal volume set at 420 mL and respiratory rate at 20/min. During a valid inspiratory-hold measurement without active breathing effort, plateau pressure is 34 cm H₂O with PEEP of 10 cm H₂O. The team has checked for obstruction, and expiratory flow returns to baseline before the next breath. An arterial blood gas shows pH 7.30 and PaCO₂ 50 mmHg. The clinician and respiratory therapist are reviewing a change to reduce ventilator-related lung injury.',
    cues: [
      'ARDS with tidal volume of 6 mL/kg predicted body weight',
      'A technically valid plateau pressure of 34 cm H₂O',
      'Rate of 20/min with calculated minute ventilation of 8.4 L/min',
      'Current pH of 7.30 and PaCO₂ of 50 mmHg',
      'Expiratory flow reaches baseline before the next breath',
      'Obstruction and active-effort measurement problems have been assessed',
    ],
    question:
      'Which proposal best addresses the elevated plateau pressure while checking that effective ventilation is maintained?',
    choices: [
      yes(
        'Reduce tidal volume under protocol, adjust rate cautiously, and reassess plateau pressure, expiratory flow, pH and carbon dioxide.',
        'A high plateau pressure during a valid passive measurement raises concern about excessive end-inspiratory pressure and lung stress. The team can reduce tidal volume within its lung-protective protocol and cautiously adjust rate while reassessing mechanics and blood gases. Minute ventilation is tidal volume multiplied by rate; matching that total does not guarantee the same alveolar ventilation because some of each breath ventilates dead space rather than exchanging gas. Follow pH and PaCO₂, and check for incomplete exhalation or auto-PEEP as rate increases. The nurse proposes and monitors the authorized plan rather than independently prescribing ventilator settings.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Keep tidal volume and raise PEEP, using a higher oxygen saturation to confirm that lung stress has improved.',
        'PEEP may be adjusted for a specific recruitment or oxygenation goal, but improved saturation does not demonstrate reduced lung stress or resolve an elevated plateau pressure. The present question requires reassessment of distending pressure and ventilation, not an oxygenation surrogate.',
        'PEEP can improve oxygenation through recruitment of collapsed lung units.',
        'cue_misinterpretation',
        [0, 1, 3, 4]
      ),
      no(
        'Reduce tidal volume and raise rate proportionally, using unchanged calculated minute ventilation to confirm that carbon dioxide clearance is preserved.',
        'The algebra preserves total minute ventilation but not necessarily the amount reaching gas-exchanging alveoli. Smaller breaths can devote a larger proportion to dead space, and a faster rate may impair complete exhalation. Blood gases and expiratory flow must be reassessed rather than assuming equivalent clearance.',
        'Tidal volume multiplied by respiratory rate gives the same total expired volume when one change offsets the other.',
        'premature_closure',
        [1, 2, 3, 4]
      ),
      no(
        'Increase tidal volume and lower rate, using fewer total breaths to reduce the accumulated effect of ventilator-related lung stress.',
        'Reducing breath frequency does not make a larger tidal volume an appropriate response to this elevated plateau pressure. A larger breath may further increase end-inspiratory pressure and stretch; mechanical injury cannot be judged from the breath count alone.',
        'Respiratory rate contributes to the total energy delivered during mechanical ventilation.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Relate the valid plateau pressure to the current lung-protective strategy',
      'Distinguish total minute ventilation from gas-exchanging alveolar ventilation',
      'Specify pressure, exhalation and blood-gas checks after an authorized adjustment',
    ],
    conflict:
      'Tidal volume is already within a lung-protective range, but plateau pressure remains elevated and further volume reduction may worsen carbon dioxide clearance.',
    anticipation:
      'Reassess plateau pressure, pH, PaCO₂ and complete exhalation; revise the plan if acidosis, trapping or other intolerance develops.',
    uncertainty:
      'A matched calculated minute volume does not establish equal alveolar ventilation, and the information does not determine a complete individualized ventilator prescription.',
    debrief:
      'Reducing lung stretch and preserving effective ventilation are related but different goals. Use the team’s protocol and the client’s measured response rather than assuming that a matched tidal-volume–rate product guarantees safety or adequate carbon dioxide removal. The usual plateau-pressure target is below 30 cm H₂O. The clinician and respiratory therapist direct any further tidal-volume reduction under the local protocol, which may permit volumes down to 4 mL/kg predicted body weight, while the nurse continues pH, PaCO₂ and expiratory-flow reassessment.',
    sources: ['ventilationMechanics', 'ventilatoryFailure'],
    referenceUrls: [
      'https://www.merckmanuals.com/professional/critical-care-medicine/respiratory-failure-and-mechanical-ventilation/acute-hypoxemic-respiratory-failure-ahrf-ards',
      'https://www.thoracic.org/statements/resources/cc/ards-guidelines.pdf',
      'https://biolincc.nhlbi.nih.gov/media/studies/factt/Protocol.pdf',
    ],
  },
  {
    key: 'infection-multiple-organ-trends',
    collectionId: 'anaphylaxis_mods_trauma_sedation',
    domain: 'multisystem',
    setting: 'Intensive care rounds',
    topic: 'Worsening organ function despite a lower temperature',
    level: 'challenge',
    primaryCompetency: 'evaluate_outcomes',
    scenario:
      'During treatment for a severe abdominal infection, Jordan’s temperature falls from 39.1 to 37.5°C and mean arterial pressure is now 70 mmHg on the current support. Over the same 12 hours, oxygen requirements increase and Jordan becomes newly confused. Creatinine rises from 0.9 to 1.8 mg/dL while measured urine output falls. Platelets fall from 182 to 78 × 10⁹/L and INR rises from 1.1 to 1.8. During rounds, a colleague suggests reducing surveillance because the fever and pressure have improved.',
    cues: [
      'Severe infection under treatment, with improved temperature and supported pressure',
      'Increasing oxygen requirement',
      'New confusion',
      'Rising creatinine with falling urine output',
      'Falling platelets with a rising INR',
    ],
    question:
      'Which interpretation most strongly supports maintaining intensive reassessment rather than reducing surveillance?',
    choices: [
      yes(
        'Several organ systems show new dysfunction despite improvement in temperature and supported blood pressure.',
        'The respiratory, neurologic, kidney and coagulation changes indicate worsening function across several systems. An improved temperature or a pressure maintained with support does not establish organ recovery. Request urgent integrated reassessment of perfusion, infection/source control, treatment effects and alternative causes. These data raise concern for evolving multiple-organ dysfunction but do not identify its mechanism or establish a specific coagulation diagnosis without further assessment.',
        [0, 1, 2, 3, 4]
      ),
      no(
        'The infection is resolving, with diluted laboratory values reflecting a delayed response to resuscitation.',
        'Fluid-related dilution can affect some measurements, but it does not safely explain the combined oxygen, mental-status and kidney deterioration. Review exposures and fluid balance within the assessment rather than using one proposed explanation to dismiss the entire trend.',
        'Resuscitation and a changing distribution of fluid can alter laboratory measurements.',
        'premature_closure',
        [0, 1, 2, 3, 4]
      ),
      no(
        'An isolated kidney injury is delaying recovery, while the remaining changes can be monitored routinely.',
        'The observations extend beyond kidney function: oxygen needs, mentation, platelets and coagulation are changing concurrently. Treating them as routine background findings misses the need to evaluate a multisystem process and treatment-related complications.',
        'Kidney injury commonly complicates severe infection and can persist after pressure improves.',
        'cue_misinterpretation',
        [1, 2, 3, 4]
      ),
      no(
        'Restored blood pressure establishes adequate organ perfusion, with abnormal results expected to recover later.',
        'Pressure is one component of circulatory assessment and is currently supported. It cannot independently establish effective organ blood flow or oxygen use, particularly while several functional measures are worsening. The current trajectory needs review before surveillance is reduced.',
        'Achieving an acceptable pressure is an important early treatment endpoint.',
        'outdated_data',
        [0, 1, 2, 3, 4]
      ),
    ],
    reasoning: [
      'Compare simultaneous organ-function trajectories with the apparent improvement in headline vital signs',
      'Recognize a multisystem pattern rather than explaining each change in isolation',
      'Maintain appropriate monitoring and request reassessment of the current plan',
    ],
    conflict:
      'Fever and supported pressure improve while oxygen need, mentation, kidney function and coagulation worsen.',
    anticipation:
      'Continue close serial organ-function assessment and escalate further respiratory, circulatory, neurologic or bleeding changes.',
    uncertainty:
      'The pattern does not establish one cause, prove disseminated intravascular coagulation or identify the treatment each organ requires.',
    debrief:
      'Evaluate recovery across organ systems. Treatment can improve one measured endpoint while the broader course deteriorates. An integrated trend report is more useful than a memorized list of laboratory abnormalities or reassurance from fever resolution.',
    sources: ['ssc2026', 'deterioration'],
  },
  {
    key: 'sedation-agitation-assessment',
    revision: '2026-12-26.1',
    collectionId: 'anaphylaxis_mods_trauma_sedation',
    domain: 'pharmacology',
    setting: 'Intensive care bedside assessment',
    topic: 'New agitation during continuous analgesia and sedation',
    level: 'challenge',
    primaryCompetency: 'take_action',
    scenario:
      'Finley is mechanically ventilated while receiving prescribed fentanyl and midazolam infusions. During a turn, Finley grimaces, coughs against the ventilator and reaches toward the endotracheal tube. The Richmond Agitation-Sedation Scale score is +3, compared with the prescribed target of 0 to −1. A second nurse is at the bedside.',
    cues: [
      'Continuous analgesic and sedative exposure',
      'New grimacing, ventilator asynchrony and reaching toward the tube during turning',
      'Agitation above the individualized prescribed target',
      'A colleague is available for immediate protection and assessment',
    ],
    question:
      'Which coordinated bedside response should the nurse initiate now?',
    choices: [
      yes(
        'Protect the airway equipment, assess breathing and pain with the team, then address identified causes within the prescribed sedation plan.',
        'Agitation is a finding that requires an explanation. Immediately protect the tube and assess airway, breathing, equipment and pain with assistance; then address identified causes and titrate authorized therapy toward the individualized target. An infusion being present does not establish adequate analgesia or exclude a physiologic problem. Routine deepening of sedation can mask deterioration and expose the client to avoidable harm.',
        [0, 1, 2, 3]
      ),
      no(
        'Increase the midazolam infusion to a deeper target, then assess the airway and pain once movement no longer interferes with examination.',
        'Immediate rescue treatment may be needed for severe danger under the team’s protocol, but routinely deepening sedation before evaluating airway, ventilation and pain can mask a treatable cause. The existing lighter target should not be silently replaced with a deeper one.',
        'Severe agitation can threaten the endotracheal tube and interfere with care.',
        'misprioritization',
        [1, 2, 3]
      ),
      no(
        'Begin a spontaneous awakening and breathing trial, using the new motor activity as evidence that Finley is ready for ventilator liberation.',
        'Motor activity and agitation do not establish readiness for either trial. Awakening and breathing trials require the team’s readiness and safety assessment; the present airway risk and unassessed causes must be addressed first.',
        'Limiting unnecessary sedation and assessing liberation readiness are important daily ICU goals.',
        'cue_misinterpretation',
        [1, 2, 3]
      ),
      no(
        'Request a switch to another sedative, treating the current infusions as evidence that pain is already covered adequately.',
        'Changing a sedative can be considered after assessment, but the presence of fentanyl does not demonstrate effective pain control. First evaluate the response and competing causes rather than attributing the episode to failure of a drug class.',
        'The sedative regimen may need revision when the prescribed target is not being achieved.',
        'premature_closure',
        [0, 1, 2]
      ),
    ],
    reasoning: [
      'Treat new agitation as a potential airway, ventilation, pain or other physiologic problem',
      'Coordinate immediate protection and assessment before revising an individualized medication plan',
    ],
    debrief:
      'Use analgesia and sedation as part of an assessed plan, not as a substitute for assessment. Protect the client and equipment, investigate the change and work toward the agreed target. Daily awakening and breathing trials remain important when their safety criteria are met. Prefer reliable self-report for pain assessment; if this is unavailable and behavior can be observed, use a validated tool such as the Critical-Care Pain Observation Tool (CPOT) or Behavioral Pain Scale (BPS) under local protocol.',
    sources: ['opioidSafety', 'medicationSafety'],
    referenceUrls: [
      'https://www.sccm.org/clinical-resources/iculiberation-home/abcdef-bundles',
      'https://www.sccm.org/clinical-resources/guidelines/guidelines/guidelines-for-the-prevention-and-management-of-pa',
    ],
  },
  {
    key: 'shock-preserved-pressure',
    collectionId: 'multisystem_core_shock',
    domain: 'multisystem',
    setting: 'Adult acute-care unit',
    topic: 'Perfusion changes before marked hypotension',
    level: 'challenge',
    primaryCompetency: 'analyze_cues',
    scenario:
      'Reese is being observed after gastrointestinal bleeding and had been alert with warm hands earlier. Blood pressure is now 112/70 mmHg, but the pulse rises from 88 to 122/min and the hands become cool and clammy. Urine output falls from 55 to 15 mL/hour over two measured hours. Lactate rises from 1.6 to 3.8 mmol/L, and the team has not yet reassessed the reason for these changes.',
    cues: [
      'Recent gastrointestinal bleeding',
      'Maintained pressure with a rising pulse and cool clammy skin',
      'A measured decline in urine output',
      'Rising lactate during the clinical change',
    ],
    question:
      'Which interpretation should the nurse use to request urgent perfusion reassessment despite the current blood pressure?',
    choices: [
      yes(
        'The combined skin, pulse, urine and lactate trend raises concern for impaired tissue perfusion before pronounced hypotension develops.',
        'Compensatory vasoconstriction and tachycardia can maintain measured pressure while effective tissue blood flow is inadequate. The new cool skin, reduced urine output and lactate trend strengthen the concern in a client with recent bleeding. Escalate and reassess promptly; the findings do not prove ongoing hemorrhage or establish a fluid, blood-product or vasoactive prescription without further assessment.',
        [0, 1, 2, 3]
      ),
      no(
        'The maintained pressure favors sufficient organ flow, with the low urine output reflecting a delayed response to the earlier bleeding.',
        'Kidney response may lag, but reduced output accompanied by new skin changes, tachycardia and rising lactate cannot safely be attributed to the past episode. A pressure reading does not independently establish organ perfusion.',
        'Blood pressure is routinely used as an early resuscitation endpoint.',
        'outdated_data',
        [1, 2, 3]
      ),
      no(
        'The lactate rise favors an adrenergic stress response, with tachycardia and cool hands supporting anxiety as the main explanation.',
        'Adrenergic stimulation can contribute to elevated lactate and tachycardia, but anxiety does not safely account for the entire measured trend, especially reduced urine output after bleeding. Assess alternative explanations without closing the perfusion assessment.',
        'Stress can increase both heart rate and lactate without proving tissue hypoxia.',
        'premature_closure',
        [0, 1, 2, 3]
      ),
      no(
        'The urine decline favors reduced oral intake, with the skin and pulse findings reviewed after fluid balance has been calculated.',
        'Intake and fluid balance matter, but calculating them should occur alongside an urgent assessment of the current pattern. The observations do not yet establish a simple intake deficit or justify postponing evaluation of circulation.',
        'Reduced intake can lower urine output and contribute to tachycardia.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Integrate current organ-perfusion cues with the recent bleeding history',
      'Distinguish a maintained pressure from evidence of adequate tissue blood flow',
    ],
    debrief:
      'Shock assessment concerns tissue perfusion and oxygen use, not a blood-pressure definition in isolation. Recognize a converging trend and request reassessment before waiting for a low pressure to confirm that the client is deteriorating.',
    sources: ['fluids', 'deterioration', 'ssc2026'],
  },
  {
    key: 'stroke-improving-deficit',
    collectionId: 'neuro_template',
    domain: 'neurologic',
    setting: 'Emergency stroke assessment',
    topic: 'Persistent aphasia after partial neurologic improvement',
    level: 'challenge',
    primaryCompetency: 'take_action',
    scenario:
      'A relative observed Quinn speaking and moving normally at 09:10, and aphasia with right-arm weakness was discovered at 09:35. At 09:55, arm strength has improved but Quinn still cannot name familiar objects or communicate usual needs. Bedside glucose is 110 mg/dL. The noncontrast head CT report states that no intracranial hemorrhage is seen, and the stroke specialist has not yet reviewed the complete update.',
    cues: [
      'Last known well at 09:10, distinct from discovery at 09:35',
      'Persistent disabling language difficulty',
      'Partial improvement of arm weakness',
      'Current bedside glucose of 110 mg/dL',
      'CT reports no hemorrhage rather than excluding early ischemia',
    ],
    question:
      'Which action best supports the next time-sensitive stroke treatment decision?',
    choices: [
      yes(
        'Continue the stroke pathway, reporting the last-known-well time, persistent deficits and CT result for urgent specialist treatment review.',
        'A noncontrast CT without hemorrhage does not exclude early ischemic stroke. Persistent aphasia may remain disabling even when arm strength improves, so improvement does not resolve the need for urgent reperfusion assessment. Communicate the observed last-known-well and discovery times accurately, the residual deficit and the imaging result while continuing serial assessment. Eligibility and treatment choice require the stroke team’s full evaluation, including contraindications and any further imaging.',
        [0, 1, 2, 3, 4]
      ),
      no(
        'Request repeat noncontrast imaging before specialist review because the first CT has not demonstrated an acute ischemic lesion.',
        'Early ischemic changes may not be visible on noncontrast CT. The absence of a visible ischemic lesion should not become a requirement that delays specialist assessment of the persistent clinical deficit and treatment window.',
        'Imaging is central to distinguishing hemorrhage and informing acute stroke treatment.',
        'cue_misinterpretation',
        [0, 1, 4]
      ),
      no(
        'Change to a transient-symptom observation pathway, arranging later vascular testing because arm strength has improved since the first assessment.',
        'The language deficit remains present and disabling; the episode has not fully resolved. Even complete transient recovery would still require urgent cerebrovascular evaluation rather than reassurance from a single improving feature.',
        'Transient deficits can improve before the team completes its initial assessment.',
        'premature_closure',
        [1, 2, 4]
      ),
      no(
        'Request antiplatelet therapy and swallowing assessment before updating the specialist because the scan has excluded an intracranial hemorrhage.',
        'Swallowing precautions and appropriate prescribed antithrombotic treatment are important, but they should not delay the urgent specialist update and reperfusion decision. A negative hemorrhage scan does not independently determine the medication plan or remove the treatment window.',
        'Excluding hemorrhage and assessing safe swallowing are important parts of acute stroke care.',
        'misprioritization',
        [0, 1, 2, 4]
      ),
    ],
    reasoning: [
      'Integrate the verified timeline, current focal deficit and limits of early CT',
      'Preserve urgent specialist review despite partial symptom improvement',
    ],
    debrief:
      'Report what the scan excludes and what the clinical examination still shows. A better limb examination does not erase a persisting disabling language deficit. Accurate timing and serial findings support a time-sensitive decision without assuming eligibility for a particular treatment.',
    sources: ['stroke', 'strokeTiming'],
    referenceUrls: [
      'https://www.nice.org.uk/guidance/ng128/chapter/recommendations',
    ],
  },
  {
    key: 'sepsis-organ-dysfunction',
    revision: '2026-12-26.1',
    collectionId: 'sepsis_septic_shock',
    domain: 'sepsis_infectious',
    setting: 'Adult medical unit',
    topic: 'Organ-function changes during treatment for infection',
    level: 'challenge',
    primaryCompetency: 'analyze_cues',
    scenario:
      'Drew is receiving prescribed antibiotics for pneumonia and was fully oriented yesterday. Drew is now newly disoriented and has produced 0.3 mL/kg/hour of urine over six measured hours. Creatinine has risen from 0.9 to 1.6 mg/dL since admission. Temperature is 37.3°C and blood pressure is 112/70 mmHg, so a colleague suggests waiting for fever or hypotension before escalating.',
    cues: [
      'A current infection under treatment',
      'New disorientation compared with the documented baseline',
      'Sustained low measured urine output with rising creatinine',
      'Temperature and pressure do not show the expected dramatic change',
    ],
    question:
      'Which concern should lead the nurse’s request for urgent clinical reassessment?',
    choices: [
      yes(
        'Possible infection-associated organ dysfunction, requiring prompt reassessment despite the absence of fever or marked hypotension.',
        'New neurologic and kidney dysfunction in the setting of infection raises concern for sepsis and requires prompt reassessment. Sepsis is not defined by fever, a positive blood culture or hypotension alone. The clinician must assess infection response, perfusion, medications, obstruction and other causes rather than attributing each abnormality to infection automatically. Existing antibiotics do not establish that the current treatment is adequate or that the source is controlled.',
        [0, 1, 2, 3]
      ),
      no(
        'An expected inflammatory response to treated pneumonia, with escalation guided by the appearance of fever or a lower pressure.',
        'The changes describe organ function rather than an uncomplicated inflammatory response. Waiting for fever or a lower pressure would delay assessment of deterioration that is already present.',
        'Infection often causes inflammatory changes before dramatic cardiovascular instability appears.',
        'outdated_data',
        [0, 1, 2, 3]
      ),
      no(
        'A separate kidney problem with hospital-related confusion, allowing the two findings to be assessed at the next routine review.',
        'Alternative kidney and cognitive causes must be considered, but concurrent new changes during infection need timely integrated assessment. Labelling them separate routine problems prematurely loses a potentially important common process.',
        'Kidney injury and acute confusion both have causes other than infection.',
        'premature_closure',
        [0, 1, 2]
      ),
      no(
        'Inadequate fluid intake as the main explanation, with intake replacement planned before evaluating the response to infection treatment.',
        'Volume depletion is possible, but urine output and creatinine do not independently establish a fluid deficit or a fluid prescription. Reassess hydration, perfusion, kidney causes and the neurologic change alongside the infection plan rather than making intake replacement a prerequisite.',
        'Reduced intake during illness can contribute to kidney dysfunction and cognitive change.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Identify new organ dysfunction in the context of an infection',
      'Escalate the clinical pattern without waiting for an old fever-or-hypotension stereotype',
    ],
    debrief:
      'Recognize sepsis as a concern about infection-associated organ dysfunction, not a requirement for one vital-sign pattern. Escalate new changes promptly and keep competing causes in the assessment. Neither antibiotics already being prescribed nor a near-normal temperature establishes recovery.',
    sources: ['ssc2026', 'sepsis', 'deterioration', 'aki'],
  },
]

const positions = [1, 3, 0, 2, 2, 0, 3, 1, 0, 2] as const
export const legacyRevisionQuestions: QuestionDraftV2[] = drafts.map(
  ({ key, choices, ...draft }, index) => {
    const correct = positions[index]!
    return {
      ...draft,
      id: `v2-legacy-ngn-${key}`,
      revision: draft.revision ?? '2026-12-22.1',
      options: choices.map(
        (_, i) => choices[(i - correct + 4) % 4]!
      ) as QuestionDraftV2['options'],
      correct,
    }
  }
)

/** Links an immutable imported item to its distinct fresh-attempt successor. */
export const legacyReplacementMap: Partial<
  Record<BankKey, Record<string, string>>
> = {
  acute_mi: {
    '95301f66-af4a-4012-becb-102a8fcef642': 'v2-legacy-ngn-acs-ischemic-injury',
  },
  anaphylaxis_mods_trauma_sedation: {
    '43fda3ea-d1a3-45ec-95fa-5471fb5c0152':
      'v2-legacy-ngn-trauma-airway-priority',
    '7be87882-26a7-4b01-bc8d-4ef7393ca182':
      'v2-legacy-ngn-infection-multiple-organ-trends',
    'b7561b97-5f1f-4adc-a311-559b4e4ffd10':
      'v2-legacy-ngn-sedation-agitation-assessment',
  },
  cv_hypertensive_crises: {
    'htn-3': 'v2-legacy-ngn-hypertension-without-injury',
  },
  heart_sounds: {
    '30ec6c90-3edc-4868-bc2f-00014b2e9ffe':
      'v2-legacy-ngn-heart-sound-murmur-timing',
  },
  pulm_template: {
    'pulm-demo-1': 'v2-legacy-ngn-ventilation-pressure-clearance',
  },
  multisystem_core_shock: {
    'cacbca99-0894-4bdd-847b-1478274806bc':
      'v2-legacy-ngn-shock-preserved-pressure',
  },
  neuro_template: { 'neuro-demo-1': 'v2-legacy-ngn-stroke-improving-deficit' },
  sepsis_septic_shock: {
    '6ed0562b-5707-48fe-a441-7ebcb16a063c':
      'v2-legacy-ngn-sepsis-organ-dysfunction',
  },
}
