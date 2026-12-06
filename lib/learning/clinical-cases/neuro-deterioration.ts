import type { ClinicalCase } from '../clinical-case-types'

/** Original educational drafts. Independent clinical review is still required. */
export const neuroDeteriorationCase: ClinicalCase = {
  id: 'neuro-deterioration',
  revision: '2026-12-06.1',
  title: 'A changing neurologic examination',
  topic: 'Head injury and neurologic trends',
  summary:
    'Track neurologic decline when prior imaging and a competing explanation offer reassurance.',
  practiceCollectionId: 'neuro_template',
  studyTopicId: 'neurologic-trends',
  reviewStatus: 'draft',
  references: [
    {
      title:
        'ACS: Best Practices Guidelines, The Management of Traumatic Brain Injury (2024)',
      url: 'https://www.facs.org/media/vgfgjpfk/best-practices-guidelines-traumatic-brain-injury.pdf',
    },
    {
      title:
        'NICE NG232: Head injury, assessment and early management, recommendations',
      url: 'https://www.nice.org.uk/guidance/ng232/chapter/recommendations',
    },
    {
      title:
        'DailyMed: Naloxone hydrochloride injection, prescribing information',
      url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e6467385-6990-498c-8a0e-f4a40ef33cb7',
    },
  ],
  variants: [
    {
      id: 'v01',
      label: 'A reassuring scan, then a change',
      patient: 'Martin Vale, 74, receiving apixaban for atrial fibrillation',
      handoff:
        'Martin fell against a bathroom doorframe at 04:10. Head CT at 05:00 showed no acute hemorrhage; cervical spine assessment was cleared by the treating clinician. He remains in emergency observation because headache and nausea have not resolved. At 07:30 he opened his eyes spontaneously, was oriented and obeyed commands: E4 V5 M6, GCS 15. Both pupils were 3 mm and brisk; arm and leg strength was symmetric. His daughter confirms this was his usual cognition. Apixaban was last taken at 21:00 yesterday; no further dose has been given. Sodium has been 130-132 mmol/L for several months. He takes metoprolol; his documented resting pulse is 52-60/min. No opioid or sedative has been administered during this visit.',
      items: [
        {
          id: 'neuro-v01-recognize',
          skill: 'recognize_cues',
          format: 'select-n',
          select: 2,
          update:
            '08:20: The nurse brings the scheduled neurologic observations forward after Martin calls for help.',
          observations: [
            'He opens his eyes to speech, gives confused answers and obeys commands: E3 V4 M6, GCS 13.',
            'Headache has increased from 2/10 to 8/10; he has vomited twice in the last 10 minutes.',
            'BP 154/84 mm Hg, pulse 56/min, respirations 18/min, SpO2 96% on room air.',
            'The 08:00 sodium is 130 mmol/L; bedside glucose is 108 mg/dL.',
          ],
          prompt:
            'Which TWO current changes most strongly require urgent reassessment of the head injury?',
          keyCues: [
            'GCS has fallen from 15 to 13 with a documented normal baseline.',
            'Headache is worsening and vomiting is repeated.',
          ],
          reasoning:
            'A changed examination and worsening symptoms outweigh an earlier reassuring image. Stable chronic abnormalities remain relevant but do not explain away the new trajectory.',
          debrief:
            'Report what changed, when it changed and the component scores. Seek urgent clinical review while continuing airway, breathing and circulation assessment; do not wait for a complete classic pressure-response pattern.',
          options: [
            {
              id: 'c',
              text: 'Headache rising to 8/10 together with two recent episodes of vomiting.',
              rationale:
                'Correct. A worsening symptom cluster after head trauma is more concerning than persistent mild discomfort and warrants urgent reassessment alongside the examination change.',
            },
            {
              id: 'b',
              text: 'Sodium of 130 mmol/L, similar to his outpatient results.',
              rationale:
                'Chronic hyponatremia needs consideration, but an unchanged value is a weaker explanation for this abrupt deterioration. It should not divert attention from new head-injury signs.',
            },
            {
              id: 'e',
              text: 'Systolic BP of 154 mm Hg after an earlier reading of 148 mm Hg.',
              rationale:
                'The small BP difference merits trending, but does not carry the same immediate weight as new altered consciousness and repeated vomiting. BP alone cannot establish intracranial pressure.',
            },
            {
              id: 'a',
              text: 'New eye opening only to speech and confused answers, after GCS 15 at 07:30.',
              rationale:
                "Correct. The component changes document a new reduction in consciousness. This is a change from Martin's observed baseline, not an assumption about age or cognition.",
            },
            {
              id: 'd',
              text: 'A pulse of 56/min in a patient whose usual resting pulse is 52-60/min.',
              rationale:
                'The pulse is within his documented baseline. It contributes to the full assessment, but isolated baseline bradycardia is not the important change here.',
            },
          ],
          correct: ['a', 'c'],
        },
        {
          id: 'neuro-v01-analyze',
          skill: 'analyze_cues',
          format: 'matrix',
          update:
            '08:24: Urgent review has been requested. A second competent nurse immediately confirms the change while the first nurse remains with Martin.',
          observations: [
            'The right arm now drifts downward during the same command that he performs normally with the left arm.',
            'Bedside glucose is 110 mg/dL. Respirations remain 18/min and SpO2 remains 96%.',
            'Both pupils are still 3 mm and brisk. The available CT report is the one from 05:00.',
          ],
          prompt:
            'Assign the most useful role to each finding in the present assessment.',
          keyCues: [
            'New lateralized motor change.',
            'Glucose does not identify a hypoglycemic explanation.',
            'The scan preceded the new examination findings.',
          ],
          reasoning:
            'Current focal findings carry different information from a check for a reversible mimic or a historical test. Neither normal glucose nor earlier imaging closes the assessment of a changing examination.',
          debrief:
            'Use the normal findings to narrow alternatives, not to cancel the abnormal ones. Equal pupils are only one part of a neurologic examination.',
          columns: [
            { id: 'focal', text: 'New focal neurologic evidence' },
            { id: 'alternative', text: 'Check for a reversible alternative' },
            {
              id: 'historical',
              text: 'Historical information that predates the change',
            },
          ],
          rows: [
            {
              id: 'glucose',
              text: 'A current bedside glucose of 110 mg/dL.',
              correct: 'alternative',
              rationale:
                'This check does not support hypoglycemia as the explanation. It does not determine the cause of the focal deficit or remove the need for urgent evaluation.',
            },
            {
              id: 'arm',
              text: 'Right arm drift absent at 07:30 and present now.',
              correct: 'focal',
              rationale:
                'A new asymmetric motor response is a focal change. It increases concern for an intracranial process even though the pupils remain equal.',
            },
            {
              id: 'scan',
              text: 'The 05:00 CT report showing no acute hemorrhage.',
              correct: 'historical',
              rationale:
                'That result describes an earlier time point. New deterioration requires a fresh clinical assessment and consideration of urgent repeat imaging.',
            },
          ],
        },
        {
          id: 'neuro-v01-prioritize',
          skill: 'prioritize_hypotheses',
          format: 'single',
          update:
            '08:30: Martin now uses unrelated words rather than confused sentences. The right arm remains weaker than the left.',
          observations: [
            'Eyes open to speech; verbal response is unrelated words; the left hand obeys commands: E3 V3 M6, GCS 12.',
            'BP 166/88 mm Hg, pulse 58/min, respirations 18/min, SpO2 96%.',
            'There has been no observed seizure, further fall or newly administered sedative.',
          ],
          prompt:
            'Which working concern should organize the immediate handoff and investigation?',
          keyCues: [
            'Progressive component GCS decline.',
            'Persistent unilateral weakness.',
            'Recent trauma with anticoagulant exposure.',
          ],
          reasoning:
            'The combination suggests an evolving structural intracranial problem. Hemorrhage is a leading concern after trauma with anticoagulant exposure, but imaging and the treating team must establish the cause.',
          debrief:
            'State a high-risk working concern without presenting it as a confirmed diagnosis. Ischemia and other intracranial causes remain possible and also need urgent evaluation.',
          options: [
            {
              id: 'a',
              text: 'Hyponatremic encephalopathy driven by his sodium of 130 mmol/L.',
              rationale:
                'Hyponatremia can affect cognition, but the value is unchanged from his usual range and does not account well for a newly lateralized deficit. It is a consideration rather than the best organizing concern.',
            },
            {
              id: 'c',
              text: 'A postictal state with transient right-sided weakness after an unwitnessed seizure.',
              rationale:
                'An unwitnessed seizure is possible, and seizures belong in the differential. No event or recovery pattern supports using that explanation to defer investigation of progressive structural injury.',
            },
            {
              id: 'd',
              text: 'Postconcussive symptoms compounded by fatigue during overnight observation.',
              rationale:
                'Headache and fatigue can follow concussion. Progressive language impairment and a new focal motor deficit should not be attributed to routine concussion recovery.',
            },
            {
              id: 'b',
              text: 'An evolving structural intracranial complication, with traumatic hemorrhage a leading concern.',
              rationale:
                'Correct. Progressive reduced consciousness and focal weakness after trauma require urgent investigation for structural deterioration. Anticoagulant exposure adds concern without proving the diagnosis.',
            },
          ],
          correct: 'b',
        },
        {
          id: 'neuro-v01-generate',
          skill: 'generate_solutions',
          format: 'select-n',
          select: 2,
          update:
            '08:45: Repeat CT identifies a left acute subdural hematoma with mass effect. The emergency and neurosurgical teams are coordinating urgent definitive care.',
          observations: [
            'Martin remains E3 V3 M6, GCS 12, and is breathing spontaneously.',
            'The team orders no oral intake, continued withholding of apixaban, urgent coagulation and renal tests, and reversal management with pharmacy under the institutional protocol.',
            'The initial INR is 1.1. The last apixaban dose time has been confirmed with the daughter and medication record.',
          ],
          prompt:
            'Which TWO elements belong in the immediate nursing plan while the team arranges definitive care?',
          keyCues: [
            'Confirmed hemorrhage with mass effect.',
            'Apixaban exposure despite a normal INR.',
            'A changing examination during preparation for transfer.',
          ],
          reasoning:
            'The plan must support timely definitive care and safe movement while supplying the information needed for prescribed reversal. A routine INR cannot exclude a clinically important apixaban effect.',
          debrief:
            'Medication reconciliation and transfer preparation can occur in parallel. Reversal agent selection and dosing require the authorized clinical team; the learner is not being asked to prescribe them.',
          options: [
            {
              id: 'c',
              text: 'Complete the reversal administration before arranging the receiving team and monitored transfer.',
              rationale:
                'Reversal and transfer coordination are both time-sensitive parts of the current plan. Making the receiving-team handoff and transport preparation wait for treatment completion introduces avoidable sequential delay; coordinate these tasks in parallel while reassessing transport readiness.',
            },
            {
              id: 'e',
              text: 'Arrange trained monitored transport with an updated examination, airway rescue capability and a direct handoff.',
              rationale:
                'Correct. A patient who has been deteriorating needs more than a destination and a porter. Stabilization, qualified support and explicit changes since baseline are part of a safe transfer plan.',
            },
            {
              id: 'a',
              text: 'Request MRI to characterize the lesion before confirming the transfer arrangements.',
              rationale:
                'MRI can answer selected later questions, but an identified hemorrhage with mass effect and deterioration already requires urgent definitive management. An additional imaging prerequisite could create avoidable delay.',
            },
            {
              id: 'b',
              text: 'Wait for an elevated INR before activating the ordered anticoagulant-reversal workflow.',
              rationale:
                'A normal INR does not reliably rule out an apixaban effect. The authorized reversal assessment should use the drug, last dose, renal context and urgency, rather than this waiting rule.',
            },
            {
              id: 'd',
              text: 'Supply the verified apixaban history and renal information to pharmacy and implement the prescribed reversal workflow.',
              rationale:
                "Correct. Accurate exposure information supports the team's time-sensitive reversal decision. Carry out authorized treatment and monitoring without selecting an independent dose.",
            },
          ],
          correct: ['d', 'e'],
        },
        {
          id: 'neuro-v01-take',
          skill: 'take_action',
          format: 'single',
          update:
            '08:52: Before departure, the nurse finds Martin less responsive and hears pooled secretions.',
          observations: [
            'Eyes open only to pressure, he makes sounds, and his best motor response is normal withdrawal from pressure: E2 V2 M4, GCS 8.',
            'Cough is weak; respirations are 10/min and SpO2 is 91% on room air.',
            'The transfer team is at the bedside; the emergency airway clinician is immediately available.',
          ],
          prompt:
            'Which response best addresses the change before transport begins?',
          keyCues: [
            'GCS 8 with a clearly described motor response.',
            'Weak cough and pooled secretions.',
            'New respiratory and oxygenation compromise.',
          ],
          reasoning:
            'The immediate problem now includes airway protection and ventilation. Prompt definitive neurologic care remains essential, but transport must not proceed with an unaddressed airway threat.',
          debrief:
            'Call for advanced airway support while providing airway and oxygenation measures within role and protocol. Stabilization and urgent neurosurgical coordination continue together.',
          options: [
            {
              id: 'd',
              text: 'Apply oxygen and proceed if saturation returns to 94%, using the saturation as the transfer criterion.',
              rationale:
                'Supplemental oxygen may improve the number without restoring airway protection or adequate ventilation. Saturation alone is not a sufficient clearance criterion in this situation.',
            },
            {
              id: 'c',
              text: 'Summon the airway clinician now, support the airway within protocol and pause departure for stabilization.',
              rationale:
                'Correct. Reduced consciousness, weak protective function and oxygenation decline warrant immediate airway expertise. The nurse coordinates rescue while continuing the urgent definitive-care pathway.',
            },
            {
              id: 'a',
              text: 'Begin transfer with oxygen and suction available, asking the receiving team to manage the airway on arrival.',
              rationale:
                'Rapid transfer is important, but known loss of protective function can deteriorate en route. An available airway clinician should address this threat before movement.',
            },
            {
              id: 'b',
              text: 'Obtain another complete neurologic examination before interrupting the transport handoff.',
              rationale:
                'Further documentation is useful, but the already observed airway signs require action. A second examination should not delay support for secretion management and hypoxemia.',
            },
          ],
          correct: 'c',
        },
        {
          id: 'neuro-v01-evaluate',
          skill: 'evaluate_outcomes',
          format: 'matrix',
          update:
            '09:10: The team has secured the airway and is preparing monitored movement to definitive care. Martin is sedated; pupils and limb responses remain part of the serial assessment.',
          observations: [
            "SpO2 is 97%; the latest blood gas meets the team's prescribed ventilation target. BP is 126/74 mm Hg.",
            'At 09:05 pupils were both 3 mm and brisk. At 09:10 the left pupil is 5 mm and sluggish; the right remains 3 mm and brisk.',
            'The nurse cannot test an intelligible verbal response through the endotracheal tube; sedation also limits eye and motor testing.',
          ],
          prompt: 'Classify each conclusion from the reassessment.',
          keyCues: [
            'Oxygenation and measured ventilation have improved.',
            'New pupil asymmetry has appeared.',
            'Airway devices and sedation limit parts of the examination.',
          ],
          reasoning:
            'An achieved respiratory goal does not establish neurologic stabilization. A new focal sign still requires immediate communication, while an untestable response cannot be scored as proof of neurologic recovery or deterioration.',
          debrief:
            'Evaluate each target separately and report the new pupil finding now. Document examination limitations explicitly rather than assigning an invented normal or abnormal verbal score.',
          columns: [
            { id: 'supported', text: 'Supported by current data' },
            {
              id: 'urgent',
              text: 'New finding requiring immediate escalation',
            },
            {
              id: 'unproven',
              text: 'Cannot be concluded from this assessment',
            },
          ],
          rows: [
            {
              id: 'recovery',
              text: 'Martin has recovered his pre-injury cognition because the airway and breathing have been stabilized.',
              correct: 'unproven',
              rationale:
                'Cognitive recovery has not been demonstrated. Intubation and sedation make the present examination incomplete, and respiratory stabilization is a different outcome.',
            },
            {
              id: 'breathing',
              text: 'The immediate oxygenation and prescribed ventilation goals are currently met.',
              correct: 'supported',
              rationale:
                'SpO2 and the measured blood gas support this limited conclusion. These results require continued monitoring and do not establish resolution of the intracranial injury.',
            },
            {
              id: 'pupil',
              text: 'The new left pupil enlargement and slower response represent a worsening focal trend.',
              correct: 'urgent',
              rationale:
                'New asymmetry during a deteriorating head-injury course needs immediate team reassessment. It must not be dismissed because saturation has improved or the patient is sedated.',
            },
          ],
        },
      ],
    },
    {
      id: 'v02',
      label: 'Two processes can coexist',
      patient:
        'Elena Moss, 52, observed after a bicycle crash with a left frontal contusion',
      handoff:
        'Elena was admitted to trauma observation after a bicycle crash at 08:00. CT at 08:40 showed a small left frontal contusion without mass effect. Cervical spine assessment was cleared; a painful rib fracture is being managed without a chest injury requiring ventilatory support. At 12:45 she was oriented, followed commands and had symmetric leg movement: E4 V5 M6, GCS 15. Both pupils were 3 mm and brisk. Respirations were 16/min and SpO2 96% on room air. She takes no anticoagulant. A prescribed IV opioid was administered at 13:00 for rib pain. No benzodiazepine or other sedative was given.',
      items: [
        {
          id: 'neuro-v02-recognize',
          skill: 'recognize_cues',
          format: 'select-n',
          select: 2,
          update:
            "13:20: The nurse returns after Elena's bedside monitor alarms.",
          observations: [
            'She opens her eyes to speech, gives confused answers and follows commands: E3 V4 M6, GCS 13.',
            'Respirations are shallow at 8/min; SpO2 is 89% on room air.',
            'BP 132/76 mm Hg, pulse 90/min, temperature 37.7 C and bedside glucose 186 mg/dL.',
            'The rib pain remains 6/10 when she is awakened; the dressing over an elbow abrasion is dry.',
          ],
          prompt: 'Which TWO findings should lead the immediate reassessment?',
          keyCues: [
            'New hypoventilation with hypoxemia after opioid administration.',
            'A new fall in consciousness in a patient with a known intracranial injury.',
          ],
          reasoning:
            'The nurse must address respiratory compromise while keeping evolving brain injury in view. Medication timing offers an explanation to investigate, not permission to ignore either change.',
          debrief:
            'Activate appropriate urgent bedside support and assess airway, breathing and circulation. Reassess neurologic components during rescue; do not assume there can be only one cause.',
          options: [
            {
              id: 'd',
              text: 'New confused answers and eye opening only to speech, after GCS 15 at 12:45.',
              rationale:
                'Correct. The examination has changed. An opioid contribution is plausible, but a known contusion means structural deterioration must also remain under active assessment.',
            },
            {
              id: 'a',
              text: 'Persistent rib pain of 6/10 despite the prescribed analgesic.',
              rationale:
                'Inadequate analgesia matters and can impair effective breathing, but it does not take priority over the present hypoventilation and altered consciousness. Further analgesia requires reassessment of safety.',
            },
            {
              id: 'b',
              text: 'Shallow respirations at 8/min together with SpO2 of 89%.',
              rationale:
                'Correct. This is an immediate threat to oxygen delivery and ventilation. It needs bedside support even while the neurologic cause is being investigated.',
            },
            {
              id: 'e',
              text: 'A temperature of 37.7 C during early observation.',
              rationale:
                'Temperature is relevant to brain-injury care, but this modest elevation is less urgent than current respiratory compromise and reduced consciousness. Continue trending it during the response.',
            },
            {
              id: 'c',
              text: 'A bedside glucose of 186 mg/dL after the injury.',
              rationale:
                'This value should be trended and managed within the plan, but does not identify a hypoglycemic mimic or explain the abrupt respiratory depression. It is not the first threat shown.',
            },
          ],
          correct: ['b', 'd'],
        },
        {
          id: 'neuro-v02-analyze',
          skill: 'analyze_cues',
          format: 'matrix',
          update:
            '13:23: The trauma clinician and respiratory therapist are at the bedside. Airway support and oxygenation are being provided while the examination continues.',
          observations: [
            'Before assisted ventilation, end-tidal CO2 was 54 mm Hg with a consistent waveform.',
            'When prompted, Elena now lifts the left leg against resistance but cannot lift the right thigh off the bed; this asymmetry was absent at 12:45.',
            'She remains E3 V4 M6, GCS 13. Pupils remain equal and reactive.',
          ],
          prompt:
            'Classify how each finding contributes to the working explanations.',
          keyCues: [
            'Respiratory depression began after an opioid.',
            'New unilateral motor weakness is not explained well by a global sedating effect.',
            'Reduced alertness can have more than one contributor.',
          ],
          reasoning:
            'A global medication effect and evolving focal injury can coexist. The most useful interpretation recognizes which clues separate these mechanisms and which do not.',
          debrief:
            'Do not let a plausible medication effect erase a new focal deficit. Communicate both the respiratory pattern and the side-specific motor findings.',
          columns: [
            {
              id: 'respiratory',
              text: 'Supports a medication-related ventilatory contribution',
            },
            {
              id: 'structural',
              text: 'Raises separate concern for structural neurologic change',
            },
            { id: 'shared', text: 'Could reflect either or both processes' },
          ],
          rows: [
            {
              id: 'weakness',
              text: 'New right thigh weakness compared with the symmetric earlier examination.',
              correct: 'structural',
              rationale:
                'A newly lateralized motor deficit is concerning for a structural process and requires urgent neurologic review. Global sedation alone is an inadequate explanation.',
            },
            {
              id: 'alertness',
              text: 'New drowsiness and confused verbal responses.',
              correct: 'shared',
              rationale:
                'Medication, impaired ventilation and brain injury can each affect consciousness. This finding alone cannot separate them; serial assessment and targeted evaluation are needed.',
            },
            {
              id: 'ventilation',
              text: 'Shallow breathing and CO2 retention soon after the opioid.',
              correct: 'respiratory',
              rationale:
                'The timing and ventilatory pattern support an opioid contribution. They do not prove that the opioid accounts for every abnormality.',
            },
          ],
        },
        {
          id: 'neuro-v02-prioritize',
          skill: 'prioritize_hypotheses',
          format: 'single',
          update:
            '13:32: After assisted ventilation and prescribed naloxone, breathing improves. The trauma clinician repeats the examination.',
          observations: [
            'Respirations are 16/min, SpO2 97% with the prescribed oxygen and end-tidal CO2 40 mm Hg.',
            'Elena remains confused with eye opening to speech: E3 V4 M6, GCS 13.',
            'Right hip flexion remains 2/5 versus 5/5 on the left; she reports no right hip pain. There was no observed seizure.',
          ],
          prompt:
            'Which concern now deserves the highest priority in the continuing investigation?',
          keyCues: [
            'Respiratory response has improved without return to the earlier neurologic baseline.',
            'Focal right leg weakness persists.',
            'The known contusion is in the left frontal region.',
          ],
          reasoning:
            'The respiratory response supports one contributor, but does not explain persistent focal findings. The unresolved concern is evolving intracranial injury, requiring urgent reassessment rather than a conclusion that the problem has resolved.',
          debrief:
            'A response to treatment is evidence about the treated process. It does not automatically validate an explanation for all remaining findings.',
          options: [
            {
              id: 'b',
              text: 'Residual opioid effect as the single explanation for both confusion and unilateral leg weakness.',
              rationale:
                'Residual medication effect can contribute to alertness changes and may recur. It does not adequately account for persistent, newly unilateral weakness and should not close the structural evaluation.',
            },
            {
              id: 'd',
              text: 'A postictal deficit that can be observed for recovery before further imaging is discussed.',
              rationale:
                'An unwitnessed seizure remains a possible alternative. With a known contusion and persistent new focal findings, a presumed postictal explanation is not sufficient to postpone urgent structural reassessment.',
            },
            {
              id: 'a',
              text: 'Evolution of the intracranial injury despite improvement in medication-related respiratory depression.',
              rationale:
                'Correct. Persistent focal weakness and altered consciousness after ventilation improves leave an important structural problem unresolved. The team needs urgent reassessment and appropriate repeat imaging.',
            },
            {
              id: 'c',
              text: 'Pain-limited effort from the rib fracture as the explanation for the weaker right leg.',
              rationale:
                'Pain can affect participation, but the leg deficit is focal, persists on repeat testing and is not associated with hip pain. It should not be attributed to pain without investigating the neurologic change.',
            },
          ],
          correct: 'a',
        },
        {
          id: 'neuro-v02-generate',
          skill: 'generate_solutions',
          format: 'select-n',
          select: 2,
          update:
            '13:50: Repeat CT shows enlargement of the left frontal contusion with surrounding edema. Neurosurgery reviews Elena and orders close monitored care without an immediate procedure.',
          observations: [
            'E3 V4 M6, GCS 13; right hip flexion 2/5. Pupils are equal and brisk.',
            'The prescribed plan includes frequent component neurologic examinations, continuous respiratory monitoring and individualized oxygenation, ventilation and BP targets.',
            'Head-of-bed elevation to 30 degrees is ordered if hemodynamically tolerated. A urinary catheter was placed for prescribed strict intake/output monitoring.',
          ],
          prompt:
            'Which TWO care-plan elements best address the current risks while preserving useful reassessment?',
          keyCues: [
            'A documented evolving lesion needs continued monitoring.',
            'Hypoxia and abnormal ventilation are potentially avoidable additional insults.',
            'Positioning is ordered with a tolerance condition.',
          ],
          reasoning:
            'The immediate plan supports physiologic stability and a reproducible examination. Positioning must respect the orders and perfusion; preventive overventilation, unnecessary prolonged sedation or reliance on a summary score can obscure or worsen the evolving problem.',
          debrief:
            "Use the team's targets and escalation limits. Analgesia, sedation and ventilation changes need deliberate reassessment rather than blanket rules.",
          options: [
            {
              id: 'e',
              text: 'Use the total GCS as the main change trigger instead of repeating the side-specific motor examination.',
              rationale:
                'A total score can conceal a new focal deficit or opposing component changes. Elena already has unilateral weakness, so repeated component and side-specific observations provide information the sum cannot replace.',
            },
            {
              id: 'a',
              text: 'Request a PaCO2 target below the prescribed range to prevent further swelling during observation.',
              rationale:
                'Lowering carbon dioxide can reduce cerebral blood volume but can also reduce cerebral blood flow. A preventive target below the individualized plan is not justified by this stable breathing pattern; specialist rescue strategies for acute intracranial deterioration are a different context.',
            },
            {
              id: 'd',
              text: 'Preserve the prescribed respiratory and BP targets and repeat the same component and side-specific examinations.',
              rationale:
                'Correct. Stable physiology and reproducible assessments help detect change and reduce additional injury. Document what is testable and promptly escalate departures from the plan.',
            },
            {
              id: 'c',
              text: 'Request longer-acting sedation to reduce repeated stimulation during neurologic checks.',
              rationale:
                'Comfort and avoidance of excessive stimulation matter, but longer-acting sedation could prolong examination confounding and respiratory risk after this event. Coordinate an individualized, reassessable comfort plan rather than making sedation the means of reducing the prescribed examinations.',
            },
            {
              id: 'b',
              text: 'Position the head and neck in neutral alignment with the ordered elevation, checking BP tolerance.',
              rationale:
                'Correct. The ordered positioning supports venous drainage while explicitly preserving hemodynamic assessment. It is not a substitute for serial examinations or the rest of the care plan.',
            },
          ],
          correct: ['b', 'd'],
        },
        {
          id: 'neuro-v02-take',
          skill: 'take_action',
          format: 'single',
          update:
            '14:05: Elena becomes restless and reaches toward the urinary catheter. The nurse reassesses before requesting a sedative.',
          observations: [
            'E3 V4 M6, GCS 13, with the same right leg findings and equal brisk pupils as at 13:50.',
            'Respirations are 16/min, SpO2 97%, and BP 134/78 mm Hg.',
            'She reports new suprapubic pain of 8/10. There is no recent urine drainage; the tubing is kinked beneath her thigh. Bladder scan estimates 640 mL.',
          ],
          prompt: 'Which nursing response best uses the current reassessment?',
          keyCues: [
            'A painful, potentially correctable physical trigger is present.',
            'The focused neurologic and respiratory examination has not newly worsened.',
            'Sedation could obscure the next examination.',
          ],
          reasoning:
            'Restlessness still requires neurologic reassessment, but the present data identify obstructed drainage and pain. Address that trigger within policy while maintaining observation and a low threshold to escalate persistent or new neurologic change.',
          debrief:
            'Avoid treating the behavior alone. Correct a visible device problem, assess the response and continue the same neurologic surveillance; do not infer that all future agitation will have this cause.',
          options: [
            {
              id: 'd',
              text: 'Relieve the tubing obstruction within catheter-care policy, reassess pain and behavior, and continue the neurologic checks.',
              rationale:
                'Correct. This addresses a demonstrated reversible trigger and tests the response without abandoning neurologic surveillance. Escalate failure to drain, persistent distress or any new neurologic or respiratory finding.',
            },
            {
              id: 'c',
              text: 'Request an additional analgesic dose before adjusting the drainage tubing and testing the response.',
              rationale:
                'The pain needs attention, but a kinked tube and distended bladder identify a promptly correctable cause. Address the mechanical problem and reassess before adding medication, especially after recent opioid-related respiratory compromise; coordinate further analgesia if needed.',
            },
            {
              id: 'b',
              text: 'Prioritize another CT before addressing drainage because the known contusion could have progressed.',
              rationale:
                'A known evolving lesion justifies continued close surveillance, but the focused examination is unchanged and a painful mechanical obstruction is demonstrated. Correcting that obstruction within policy and reassessing can occur promptly; obtain urgent neurologic review if the distress persists or new findings appear.',
            },
            {
              id: 'a',
              text: 'Request an urgent sedative first so she does not dislodge devices during another assessment.',
              rationale:
                'Protecting devices matters, but sedation before addressing the identified pain source may mask change and worsen respiratory risk. Use the assessment to treat the trigger while keeping Elena safe.',
            },
          ],
          correct: 'd',
        },
        {
          id: 'neuro-v02-evaluate',
          skill: 'evaluate_outcomes',
          format: 'matrix',
          update:
            '14:20: Urine has drained after the obstruction was corrected. The nurse compares the response across comfort, respiration and neurologic function.',
          observations: [
            'About 600 mL drained; suprapubic pain is now 2/10 and reaching toward the catheter has stopped.',
            'She is becoming sleepier again. Respirations are 9/min, end-tidal CO2 is 52 mm Hg and SpO2 remains 96% on supplemental oxygen.',
            'Before the renewed sleepiness she remained confused, with right hip flexion 3/5 rather than the pre-event 5/5. No further opioid has been given.',
          ],
          prompt: 'Classify the implications of the latest findings.',
          keyCues: [
            'Behavior changed after a specific comfort intervention.',
            'Supplemental oxygen can preserve saturation during inadequate ventilation.',
            'Focal function has improved slightly without returning to baseline.',
          ],
          reasoning:
            'The comfort response is convincing for one problem. Recurrent hypoventilation remains urgent despite a reassuring saturation, and incomplete neurologic recovery still needs the established close assessment plan. Opioid effects may outlast naloxone.',
          debrief:
            'Reactivate bedside respiratory support and clinical review for the new breathing trend. Do not let improvement in comfort or a normal oxygen saturation end the investigation of ventilation and neurologic function.',
          columns: [
            { id: 'improved', text: 'Targeted intervention has helped' },
            {
              id: 'urgent',
              text: 'Requires immediate renewed assessment and support',
            },
            { id: 'incomplete', text: 'Recovery remains incomplete' },
          ],
          rows: [
            {
              id: 'comfort',
              text: 'Suprapubic pain and catheter-directed restlessness decrease after drainage resumes.',
              correct: 'improved',
              rationale:
                'The timing and symptom response support benefit from relieving the obstruction. That conclusion concerns comfort and drainage, not the entire neurologic course.',
            },
            {
              id: 'motor',
              text: 'Right hip strength reaches 3/5, with persistent confusion compared with the earlier normal examination.',
              correct: 'incomplete',
              rationale:
                'This is a partial motor improvement, not a return to baseline. Continue the neurologic plan and report trends while managing the new respiratory threat.',
            },
            {
              id: 'breathing',
              text: 'Respirations fall to 9/min and CO2 rises while saturation stays 96% on oxygen.',
              correct: 'urgent',
              rationale:
                'The ventilation trend requires immediate action and clinical reassessment. Supplemental oxygen can conceal falling ventilation on the saturation display, and recurrent opioid depression is possible after an initial naloxone response.',
            },
          ],
        },
      ],
    },
  ],
}
