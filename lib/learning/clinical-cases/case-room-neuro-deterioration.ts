import type {
  CaseItem,
  CaseItemBase,
  CaseOption,
  ClinicalCase,
  PlanSlot,
} from '../clinical-case-types'
import { neuroDeteriorationCase } from './neuro-deterioration'

type Choice = [text: string, rationale: string]
const choices = (values: Choice[]): CaseOption[] =>
  values.map(([text, rationale], index) => ({
    id: 'abcde'[index]!,
    text,
    rationale,
  }))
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

/** Extended learning series; original six-decision definitions remain unchanged. */
export const bloomNeuroCase: ClinicalCase = {
  ...neuroDeteriorationCase,
  references: [
    ...neuroDeteriorationCase.references,
    {
      title: 'Bristol Myers Squibb/Pfizer: Eliquis prescribing information',
      url: 'https://packageinserts.bms.com/pi/pi_eliquis.pdf',
    },
  ],
  id: 'case-room-neuro-deterioration',
  revision: '2026-12-07.1-bloom',
  progression: 'blooms',
  sourceCaseId: 'neuro-deterioration',
  title: 'A changing neurologic examination',
  summary:
    'Build from the neurologic baseline to a coordinated rescue and transfer plan.',
  variants: [
    {
      id: 'v01',
      label: 'Head injury with anticoagulant exposure',
      patient: 'Martin Vale, 74, receiving apixaban for atrial fibrillation',
      handoff: neuroDeteriorationCase.variants[0]!.handoff,
      items: [
        one(
          {
            id: 'bloom-neuro-v01-remember-gcs',
            bloomLevel: 'remember',
            skill: 'recognize_cues',
            objective: 'Recall which observations form the Glasgow Coma Scale.',
            update:
              '07:30: Martin is alert and stable during the scheduled observation. The team is establishing a reproducible baseline before the next reassessment.',
            observations: [
              'He opens his eyes spontaneously, is oriented and follows commands.',
              'Pupils are equal and brisk; both arms move symmetrically.',
            ],
            prompt:
              'Which set of observations supplies the three Glasgow Coma Scale components?',
            keyCues: [
              'Eye opening, verbal response and motor response are assessed separately.',
              'Pupil findings remain a separate part of neurologic observations.',
            ],
            reasoning:
              'The GCS describes three response domains. Pupil examination, oxygenation and strength add essential information but are not substitute GCS components.',
            debrief:
              'Record component responses with the total so a later observer can identify exactly what changed.',
          },
          'b',
          [
            [
              'Pupil reaction, verbal response and limb strength',
              'Pupils and side-specific strength belong in the full examination. Substituting them for eye opening and the defined motor response changes the meaning of the GCS.',
            ],
            [
              'Eye opening, verbal response and motor response',
              'These are the three GCS domains. Martin currently opens eyes spontaneously, is oriented and obeys commands, providing a documented response baseline.',
            ],
            [
              'Eye opening, respiratory pattern and orientation',
              'Breathing must be assessed, but respiratory pattern is not a GCS component. Orientation contributes to the verbal response rather than replacing the motor domain.',
            ],
            [
              'Orientation, pupil size and oxygen saturation',
              'These observations matter clinically, but the scale also requires eye opening and a defined motor response. A total built from this set would not be comparable.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-neuro-v01-remember-focal',
            bloomLevel: 'remember',
            skill: 'recognize_cues',
            objective: 'Recall the meaning of a focal neurologic finding.',
            update:
              '07:32: Martin remains oriented with symmetric movement. The nurse reviews the terms used in the observation chart.',
            observations: [
              'His daughter confirms the documented cognition is usual for him.',
              'No new pain, vomiting or examination change is present.',
            ],
            prompt: 'Which example describes a focal neurologic finding?',
            keyCues: [
              'Focal describes a localized deficit.',
              'Global drowsiness is different from a side-specific change.',
            ],
            reasoning:
              'A focal finding affects a particular function or region, such as weakness confined to one side. It helps localize a concern without establishing its cause.',
            debrief:
              'Name the affected side and task; the word weak by itself loses useful clinical information.',
          },
          'd',
          [
            [
              'Sleepiness after a long night',
              'General sleepiness affects alertness globally. Its cause still needs context, but it does not by itself describe a localized neurologic deficit.',
            ],
            [
              'Nausea without a change in the examination',
              'Nausea is relevant after head injury but is not a localized loss of neurologic function. Its timing and associated findings determine its importance.',
            ],
            [
              'A mild headache reported across the forehead',
              'Headache location can inform assessment, but this symptom alone is not the same as a demonstrable focal motor, sensory or language deficit.',
            ],
            [
              'New right-arm drift with preserved left-arm movement',
              'A new asymmetric motor response is focal. It should be documented precisely and interpreted with the remaining examination and clinical history.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-neuro-v01-understand-scan',
            bloomLevel: 'understand',
            skill: 'analyze_cues',
            objective:
              'Explain the time-limited meaning of an earlier head CT.',
            update:
              '07:35: The nurse reviews the 05:00 CT report while Martin remains at his documented baseline.',
            observations: [
              'The report shows no acute hemorrhage at 05:00.',
              'Observation continues because symptoms have not fully resolved.',
            ],
            prompt:
              'What does the earlier CT establish for subsequent nursing assessment?',
            keyCues: [
              'The scan describes an earlier time point.',
              'A later examination may provide new information.',
            ],
            reasoning:
              'An earlier image is useful evidence about that time. It cannot guarantee that subsequent symptoms or deficits are benign, nor does it independently require repeat imaging in an unchanged patient.',
            debrief:
              'Use time stamps when connecting test results to a clinical trajectory.',
          },
          'a',
          [
            [
              'No acute hemorrhage was identified then; later changes still need current assessment',
              'This interpretation preserves the value and the limits of the result. A changed examination would require reassessment rather than being dismissed by the earlier image.',
            ],
            [
              'The remaining observations mainly monitor for medication side effects',
              'Medication effects are one possible contributor, but observation also assesses evolving injury. The earlier result does not narrow all future changes to a medication cause.',
            ],
            [
              'Persistent symptoms indicate a lesion the scan necessarily missed',
              'Symptoms can persist without a missed structural lesion. The report and the clinical course must be assessed without treating either reassurance or suspicion as certainty.',
            ],
            [
              'A repeat scan is required at every subsequent observation',
              'Reassessment is repeated, but imaging is directed by the clinical team and indications. Repeating a scan at every observation is not what the initial report implies.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-neuro-v01-understand-baseline',
            bloomLevel: 'understand',
            skill: 'analyze_cues',
            objective:
              'Explain why a documented baseline changes the meaning of an abnormal value.',
            update:
              '07:40: Martin remains comfortable and oriented. His pulse is 56/min and sodium is 130 mmol/L; both match prior records.',
            observations: [
              'Usual pulse is 52–60/min while taking metoprolol.',
              'Sodium has been 130–132 mmol/L for several months.',
            ],
            prompt:
              'Why should these baseline values remain visible in the next handoff?',
            keyCues: [
              'Both values are abnormal by some reference ranges but unchanged for Martin.',
              'New findings must be compared with his actual baseline.',
            ],
            reasoning:
              'Baseline context helps distinguish an established abnormality from a new trajectory. It neither proves the values are harmless nor makes them the explanation for a future acute focal change.',
            debrief:
              'Keep chronic abnormalities in view while avoiding anchoring on them.',
          },
          'c',
          [
            [
              'They establish that a later consciousness change would be metabolic rather than structural',
              'A chronic sodium result cannot determine the cause of a future change. That conclusion would skip the new examination and other possible contributors.',
            ],
            [
              'They justify reducing neurologic observations while the CT remains reassuring',
              'Baseline values do not replace observation orders. They help interpret changes but do not establish that continued assessment is unnecessary.',
            ],
            [
              'They distinguish chronic findings from a new change without excluding other causes',
              'The comparison makes a future handoff more precise. A new symptom cluster still requires assessment even when chronic abnormalities remain unchanged.',
            ],
            [
              'They identify the two measurements that should determine the urgency of every later change',
              'Urgency depends on the complete current pattern. Restricting attention to two familiar values can conceal changes in consciousness, language or movement.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-neuro-v01-apply-escalate',
            bloomLevel: 'apply',
            skill: 'take_action',
            objective:
              'Apply the head-injury escalation pathway to a newly changed examination.',
            update:
              '08:20: Martin now opens his eyes to speech, gives confused answers and obeys commands: E3 V4 M6. Headache has risen from 2/10 to 8/10 and he has vomited twice. The observation pathway calls for urgent clinical review of deterioration.',
            observations: [
              'GCS was 15 at 07:30 and is now 13.',
              'BP 154/84 mm Hg; RR 18/min; SpO2 96%; bedside glucose 108 mg/dL.',
            ],
            prompt:
              'Which action applies the escalation pathway to Martin’s current findings?',
            keyCues: [
              'There is a new consciousness change with worsening symptoms.',
              'The earlier CT predates this change.',
            ],
            reasoning:
              'New reduced consciousness and worsening symptoms require urgent reassessment. Stay with the patient, assess ABCs and activate bedside clinical review; confirm observations with a second competent observer if immediately available without delaying help.',
            debrief:
              'Use the pathway when new evidence appears, rather than waiting for a more dramatic classic pattern.',
          },
          'c',
          [
            [
              'Repeat the sodium test before contacting the reviewing clinician',
              'Repeat chemistry may be useful in parallel, but an unchanged chronic sodium value is not a reason to make urgent bedside assessment wait.',
            ],
            [
              'Treat the nausea first and judge urgency by the response to the antiemetic',
              'Symptom treatment does not evaluate the new consciousness change. Relief of nausea would not exclude evolving intracranial injury.',
            ],
            [
              'Request urgent bedside review while reassessing ABCs and the component examination',
              'This addresses present deterioration and gives the team specific findings. A second observer may confirm immediately, but unavailable confirmation should not delay clinical review.',
            ],
            [
              'Use the next scheduled observation to determine whether the lower score persists',
              'This ignores the combination of new reduced alertness, severe worsening headache and repeated vomiting. The schedule must not become a reason to postpone reassessment.',
            ],
          ]
        ),
        two(
          {
            id: 'bloom-neuro-v01-apply-handoff',
            bloomLevel: 'apply',
            skill: 'take_action',
            objective:
              'Apply a focused change-from-baseline handoff while urgent support arrives.',
            update:
              '08:24: A second nurse confirms new right-arm drift. The urgent review team is coming; one nurse remains with Martin.',
            observations: [
              'The right arm now drifts while the left follows the same command.',
              'Both pupils remain equal and reactive; glucose is 110 mg/dL.',
            ],
            prompt:
              'Which TWO actions best support the immediate bedside handoff?',
            keyCues: [
              'The motor asymmetry is new.',
              'The current deterioration followed the earlier scan.',
            ],
            reasoning:
              'A useful handoff communicates the time-linked examination and medication exposure. Support and monitoring continue while that information reaches the reviewing team.',
            debrief:
              'A precise handoff describes the change and the relevant exposure rather than presenting a single assumed diagnosis.',
          },
          ['a', 'd'],
          [
            [
              'Report the last normal examination, current component scores and new right-arm drift',
              'These observations make the deterioration reproducible and time linked. They support urgent assessment without requiring the nurse to establish the final diagnosis.',
            ],
            [
              'Lead with the chronic low sodium as the most likely cause of the new weakness',
              'The chronic value is relevant context but does not explain a new lateralized motor deficit well. Leading with that assumption can bias the receiving team.',
            ],
            [
              'Delay the handoff until the complete medication administration history is reconciled',
              'The verified information can be communicated immediately and updated. An incomplete secondary detail should not hold up urgent assessment of a changing examination.',
            ],
            [
              'Communicate the verified apixaban dose time and the time of the available CT',
              'Drug exposure and imaging timing help the team judge the current risk and investigations. A routine INR would not reliably exclude an apixaban effect.',
            ],
            [
              'Use equal pupils to describe the neurologic examination as unchanged',
              'Pupils are only one part of the examination. Equal pupils cannot cancel reduced alertness and newly asymmetric movement.',
            ],
          ]
        ),
        {
          id: 'bloom-neuro-v01-analyze-evidence',
          bloomLevel: 'analyze',
          skill: 'analyze_cues',
          format: 'matrix',
          objective:
            'Separate current focal evidence, a reversible-mimic check and historical reassurance.',
          update:
            '08:27: The reviewing clinician is at the bedside. Martin remains confused, and right-arm drift persists. No sedative has been given.',
          observations: [
            'Current glucose is 110 mg/dL.',
            'The 05:00 scan preceded the new examination; pupils remain equal.',
          ],
          prompt: 'Assign the most useful evidentiary role to each finding.',
          keyCues: [
            'The motor change is new and asymmetric.',
            'The glucose and earlier image answer different questions.',
          ],
          reasoning:
            'Distinguishing the roles of evidence prevents a normal test or older image from being treated as a counterweight to every current abnormal finding.',
          debrief:
            'Ask what a finding supports, what it weakens and which question it cannot answer.',
          columns: [
            { id: 'focal', text: 'Current focal evidence' },
            { id: 'mimic', text: 'Reversible-mimic assessment' },
            { id: 'history', text: 'Historical information' },
          ],
          rows: [
            {
              id: 'arm',
              text: 'Right-arm drift absent at 07:30 and present now',
              correct: 'focal',
              rationale:
                'The new side-specific change is current focal evidence. Its cause remains to be investigated despite normal pupils and an earlier reassuring image.',
            },
            {
              id: 'glucose',
              text: 'Current bedside glucose of 110 mg/dL',
              correct: 'mimic',
              rationale:
                'This does not support hypoglycemia as the explanation. It narrows one alternative but does not identify the cause of the focal deficit.',
            },
            {
              id: 'ct',
              text: 'The no-hemorrhage CT report from 05:00',
              correct: 'history',
              rationale:
                'The report describes the earlier clinical period. It cannot close the assessment of deterioration that appeared several hours later.',
            },
          ],
        },
        one(
          {
            id: 'bloom-neuro-v01-analyze-priority',
            bloomLevel: 'analyze',
            skill: 'prioritize_hypotheses',
            objective:
              'Integrate progressive language and motor changes with trauma and anticoagulant exposure.',
            update:
              '08:30: Martin now uses unrelated words instead of confused sentences: E3 V3 M6, GCS 12. The right arm remains weaker. The team is arranging urgent repeat CT.',
            observations: [
              'No seizure or new medication exposure has been observed.',
              'Chronic sodium remains 130 mmol/L; RR and oxygenation remain adequate.',
            ],
            prompt:
              'Which working explanation best organizes the current pattern?',
            keyCues: [
              'Consciousness and language continue to worsen.',
              'A new focal deficit follows head trauma with anticoagulant exposure.',
            ],
            reasoning:
              'A structural intracranial complication must lead the urgent investigation. Hemorrhage is a major concern, but ischemia and other causes remain possible until the team establishes the diagnosis.',
            debrief:
              'Use a high-risk working explanation while retaining appropriate diagnostic uncertainty.',
          },
          'b',
          [
            [
              'Metabolic encephalopathy from the chronic sodium value',
              'A chronic abnormality can contribute to vulnerability, but it does not explain the acute lateralized deficit and progressive language change as well as an intracranial complication.',
            ],
            [
              'An evolving structural intracranial complication requiring urgent investigation',
              'The linked trajectory of altered consciousness, language impairment and asymmetric movement after trauma is the key pattern. Anticoagulant exposure increases concern without proving hemorrhage.',
            ],
            [
              'Routine postconcussive symptoms amplified by fatigue',
              'Headache and fatigue may persist after concussion. New focal weakness and progressive loss of verbal function should not be assigned to routine recovery.',
            ],
            [
              'An unwitnessed seizure with an expected postictal recovery',
              'A seizure remains possible, but no observed event or improving recovery supports making it the organizing explanation. Progressive deficits still require urgent structural assessment.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-neuro-v01-evaluate-communication',
            bloomLevel: 'evaluate',
            skill: 'evaluate_outcomes',
            objective:
              'Judge whether a proposed transfer handoff reflects the current evidence.',
            update:
              '08:45: CT identifies a left acute subdural hematoma with mass effect. The neurosurgical team accepts Martin for urgent care. The team orders no oral intake and an institutional apixaban-reversal assessment.',
            observations: [
              'Martin remains E3 V3 M6 with right-arm weakness.',
              'INR is 1.1; last apixaban dose and renal information are available.',
            ],
            prompt:
              'Which revision most improves the proposed handoff, “He is stable because his INR and pupils are normal”?',
            keyCues: [
              'Hemorrhage and a changed examination are confirmed.',
              'Routine INR does not reliably exclude apixaban effect.',
            ],
            reasoning:
              'A handoff must distinguish current support needs from reassuring isolated values. Medication reversal assessment depends on exposure, urgency and authorized clinical review rather than routine INR alone.',
            debrief:
              'Critique what a statement leaves out, not merely whether its individual measurements are accurate.',
          },
          'd',
          [
            [
              'Lead with current pressure and INR, and add anticoagulant-exposure details after the repeat renal panel is available',
              'Pressure and renal information are relevant, but verified exposure and current neurologic findings should not wait for another test. Routine INR does not reliably exclude an apixaban effect or establish stability.',
            ],
            [
              'Report the current CT and total GCS, and send the component and focal examination details only in the written record',
              'The lesion and total are useful, but the receiving team also needs a direct description of what changed and the current asymmetry. A total alone can conceal the response domain that worsened.',
            ],
            [
              'Report the lesion and last apixaban dose, and begin transport coordination once the prescribed reversal pathway is completed',
              'The lesion and exposure belong in the handoff, but coordination can proceed in parallel with prescribed treatment and reassessment. Movement still requires the responsible team to establish stabilization and readiness.',
            ],
            [
              'Report the lesion, time-linked component and focal changes, and verified exposure; coordinate readiness, support and prescribed reversal care in parallel',
              'This supplies the current examination and exposure while preserving coordinated time-sensitive care. It supports prompt preparation without assuming that logistical readiness alone authorizes movement.',
            ],
          ]
        ),
        {
          id: 'bloom-neuro-v01-evaluate-transfer',
          bloomLevel: 'evaluate',
          skill: 'evaluate_outcomes',
          format: 'matrix',
          objective:
            'Evaluate partial stabilization against neurologic and transfer-readiness criteria.',
          update:
            '08:55: After team care, nausea is reduced and SpO2 is 97%. Martin remains E3 V3 M6 with right-arm weakness. Transport preparation and prescribed reversal management are proceeding in parallel.',
          observations: [
            'No new decline has occurred during the last ten minutes.',
            'The receiving service has requested current examination and airway-support information.',
          ],
          prompt:
            'Judge whether each conclusion is supported by the present response.',
          keyCues: [
            'Symptom relief is not neurologic recovery.',
            'A changing brain injury requires an explicit monitored-transfer plan.',
          ],
          reasoning:
            'Some measures can improve while the central threat persists. Readiness is judged by the whole current state, stabilization and capability of the transfer team, not a single favorable symptom.',
          debrief:
            'Name both the benefit achieved and the important deficit that remains unresolved.',
          columns: [
            { id: 'yes', text: 'Supported' },
            { id: 'no', text: 'Not supported' },
          ],
          rows: [
            {
              id: 'nausea',
              text: 'Less nausea establishes resolution of the neurologic threat',
              correct: 'no',
              rationale:
                'The lesion and abnormal examination remain. Symptom relief is useful but does not demonstrate reversal of mass effect or restoration of neurologic function.',
            },
            {
              id: 'parallel',
              text: 'Transport coordination can proceed while prescribed reversal care and reassessment continue',
              correct: 'yes',
              rationale:
                'Parallel coordination avoids avoidable sequential delay while the responsible team establishes stabilization and transport readiness. It is not permission to move without appropriate support.',
            },
            {
              id: 'handoff',
              text: 'The receiving team still needs the current GCS components and focal findings',
              correct: 'yes',
              rationale:
                'These observations make subsequent changes recognizable and guide the level of monitoring and rescue capability. Ten minutes without further decline does not remove this need.',
            },
          ],
        },
        {
          id: 'bloom-neuro-v01-create-transfer',
          bloomLevel: 'create',
          skill: 'generate_solutions',
          format: 'plan',
          objective:
            'Construct a focused safety bundle by connecting a clinical goal, evidence and a deterioration response.',
          update:
            '09:00: The receiving neurosurgical unit is ready, and the clinician is reassessing transport readiness. Martin is breathing spontaneously and managing secretions at this assessment. The complete neurologic, respiratory and prescribed reversal plan continues. Add one focused verification bundle before departure: either detecting further intracranial deterioration or confirming airway and ventilation readiness.',
          observations: [
            'Martin remains E3 V3 M6 with right-arm weakness after the confirmed subdural hematoma.',
            'Both clinical goals matter; selecting one additional bundle does not cancel the other standing observations.',
          ],
          prompt:
            'Build one additional safety bundle with a clinical goal, a matching reassessment and a matching failure trigger.',
          keyCues: [
            'The abnormal neurologic examination remains the current comparator.',
            'Reduced consciousness and recent vomiting also make airway and breathing readiness important.',
          ],
          reasoning:
            'Construction requires a goal and evidence that can actually test that goal. A neurologic trend cannot substitute for direct assessment of ventilation, and preserved breathing cannot establish that the focal examination is unchanged. The full prescribed care plan remains active.',
          debrief:
            'Check the relationship between a goal, the evidence collected and the action taken if that goal is not met. More than one focused bundle can be useful without making their components interchangeable.',
          slots: [
            slot(
              'action',
              'Choose the additional clinical goal',
              [
                [
                  'Make further intracranial deterioration detectable during the final readiness review',
                  'This goal addresses the confirmed lesion and persisting abnormal examination. It needs a current component and focal examination, not a surrogate measure of comfort.',
                ],
                [
                  'Use relief of nausea as the principal evidence that the neurologic threat has resolved',
                  'Less nausea is useful symptom improvement, but the lesion and abnormal examination persist. This goal would treat a partial response as resolution of the central threat.',
                ],
                [
                  'Confirm that the current airway and ventilation assessment supports the clinician’s transport-readiness decision',
                  'This is a separate valid goal in a patient with reduced consciousness and recent vomiting. It requires direct assessment and appropriate rescue capability, while the neurologic plan continues.',
                ],
                [
                  'Establish medication safety primarily from a normal routine INR before the transport review',
                  'Routine INR does not reliably establish absence of an apixaban effect. Medication assessment needs the actual exposure and the authorized reversal plan, not this isolated laboratory surrogate.',
                ],
              ],
              ['a', 'c'],
              'Either selected goal can add value, but its own clinical evidence and deterioration trigger must be supplied. The other standing care requirements remain in force.'
            ),
            slot(
              'monitor',
              'Specify the evidence for that goal',
              [
                [
                  'Use stable blood pressure and oxygen saturation as the principal evidence that the focal examination has recovered',
                  'Those observations matter but do not demonstrate recovery of language, consciousness or side-specific movement. They cannot establish the neurologic goal.',
                ],
                [
                  'Compare current GCS components, pupils and right-arm movement with the latest documented examination',
                  'These observations can detect further neurologic change. They address the intracranial-deterioration goal, while direct airway and breathing checks continue separately.',
                ],
                [
                  'Compare the current total GCS only with the original CT report and omit the component and side-specific findings',
                  'A total and an earlier image do not identify which response changed or whether focal weakness progressed. The current examination needs its own reproducible comparison.',
                ],
                [
                  'Assess secretion handling, breathing rate, depth and effort, and the available ventilation monitoring with the clinical team',
                  'These findings address airway and ventilation readiness. Preserved saturation alone would not establish adequate ventilation or the ability to manage secretions.',
                ],
              ],
              ['b', 'd'],
              'Use the evidence that tests the chosen goal. The other evidence remains clinically valuable, but it cannot substitute for the selected bundle’s required assessment.'
            ),
            slot(
              'escalation',
              'Define the failure response for that goal',
              [
                [
                  'Obtain immediate bedside help and airway or ventilation support for new secretion difficulty, shallow breathing or reduced respiratory effort',
                  'These changes directly threaten the airway or ventilation goal and require immediate support and renewed readiness assessment. A favorable saturation does not cancel them.',
                ],
                [
                  'Complete the next scheduled image before reporting a new decline in the component examination',
                  'New clinical deterioration needs prompt review while investigations are arranged. A future image should not become a prerequisite for communicating a changed examination.',
                ],
                [
                  'Wait for a repeat INR before deciding whether a new consciousness change changes readiness',
                  'The examination change itself needs urgent assessment. Routine INR neither explains that change nor reliably excludes an apixaban effect.',
                ],
                [
                  'Stop departure and request immediate clinical reassessment for a further GCS component drop, new pupil change or worsening focal weakness',
                  'These findings directly test failure of the neurologic-stability goal. They require current assessment and a renewed transport decision rather than relying on the previous handoff.',
                ],
              ],
              ['a', 'd'],
              'Choose the trigger that detects failure of the selected clinical goal. Either a respiratory or neurologic deterioration still requires urgent help under the full care plan.'
            ),
          ],
          links: [
            {
              id: 'goal-evidence',
              label: 'The reassessment measures the selected clinical goal',
              leftSlot: 'action',
              rightSlot: 'monitor',
              pairs: [
                ['a', 'b'],
                ['c', 'd'],
              ],
              rationale:
                'The bundle must demonstrate its chosen goal: component and focal findings assess neurologic change, while secretion handling and breathing assess airway and ventilation. A useful measurement from the other domain does not complete this focused verification.',
            },
            {
              id: 'evidence-trigger',
              label: 'The contingency responds to failure of the measured goal',
              leftSlot: 'monitor',
              rightSlot: 'escalation',
              pairs: [
                ['b', 'd'],
                ['d', 'a'],
              ],
              rationale:
                'The selected checkpoint needs a corresponding failure response. These links do not assign exclusive staff roles or prohibit teamwork; they check whether the constructed bundle can act on the clinical problem it is intended to detect.',
            },
          ],
          examples: [
            ['action:a', 'monitor:b', 'escalation:d'],
            ['action:c', 'monitor:d', 'escalation:a'],
          ],
        },
        {
          id: 'bloom-neuro-v01-create-delay',
          bloomLevel: 'create',
          skill: 'generate_solutions',
          format: 'plan',
          objective:
            'Adapt a focused safety bundle to a transport delay without losing physiologic or medication continuity.',
          update:
            '09:10: A transport fault creates an estimated 30-minute delay. Martin’s examination is unchanged and the treating team remains available. Current neurologic and respiratory observations, prescribed apixaban holds and specialist-directed reversal care continue. The clinician has documented individualized blood-pressure and oxygenation goals. Use the waiting interval to add either a medication-continuity check or a physiologic-goal check.',
          observations: [
            'The delay does not authorize a medicine restart or reduced observation frequency.',
            'The active orders and administration record are available beside the current observations.',
          ],
          prompt:
            'Rebuild one additional waiting-period bundle that connects its goal with evidence and an actionable contingency.',
          keyCues: [
            'A longer transition creates a risk of unfinished or conflicting medication instructions.',
            'Blood pressure, oxygenation and ventilation remain relevant to avoiding secondary brain injury.',
          ],
          reasoning:
            'A resource delay can be used to protect continuity without substituting logistics for clinical care. Medication continuity is assessed through verified orders and administrations; physiologic stability is assessed against the clinician’s current goals. Both standing care streams continue.',
          debrief:
            'A coherent additional bundle should test a specific vulnerability created by the delay and name what will happen if the required condition is not met.',
          slots: [
            slot(
              'action',
              'Choose the additional goal during the delay',
              [
                [
                  'Treat the unchanged examination as permission to return to the usual home-medication schedule',
                  'A brief unchanged interval does not reverse the active hold and reversal decisions made for the intracranial bleed. Restart requires an explicit prescribing decision.',
                ],
                [
                  'Protect the active anticoagulant hold and prescribed reversal pathway through the delayed transition',
                  'This goal prevents a copied home list, unclear administration state or unfinished handoff from changing the authorized plan during the longer wait.',
                ],
                [
                  'Use the transport departure time as the main criterion for deciding whether current observations can be reduced',
                  'Observation needs follow the current clinical state and orders. A logistics estimate cannot establish that a reduced assessment schedule is appropriate.',
                ],
                [
                  'Preserve the clinician’s current blood-pressure, oxygenation and ventilation goals while departure is delayed',
                  'This is a valid physiologic goal because secondary hypoxia, abnormal ventilation or inadequate pressure can worsen brain injury. It uses the written individualized plan rather than an independently selected target.',
                ],
              ],
              ['b', 'd'],
              'Either additional goal is reasonable. The selected goal needs its own evidence and failure response while all other prescribed care remains active.'
            ),
            slot(
              'monitor',
              'Select evidence that verifies the chosen goal',
              [
                [
                  'Compare current pressure, oxygenation and breathing observations with the clinician’s written goals and ordered support',
                  'This tests the physiologic-stability goal directly. It should include breathing assessment rather than treating saturation as a complete description of ventilation.',
                ],
                [
                  'Use the absence of a new complaint to infer that all medication and physiologic tasks are complete',
                  'The patient may not recognize an order discrepancy or an early physiologic problem. Completion requires the relevant records and observations rather than silence.',
                ],
                [
                  'Reconcile the last apixaban dose, active hold, prescribed reversal orders and actual administration times before the next handoff',
                  'These records test medication continuity. A normal routine INR or improving nausea does not establish that the authorized pathway has been completed or conveyed.',
                ],
                [
                  'Use the earlier normal INR as evidence that the hold and reversal instructions no longer need review',
                  'Routine INR does not reliably quantify the apixaban effect and does not document what was prescribed or administered. It cannot verify medication continuity.',
                ],
              ],
              ['a', 'c'],
              'Medication records verify medication continuity; current observations verify physiologic goals. The other domain remains important but does not establish the selected condition.'
            ),
            slot(
              'escalation',
              'Specify what breaks the selected safety condition',
              [
                [
                  'Wait for the transport vehicle before acting on an unresolved medication instruction',
                  'An unreviewed or conflicting administration instruction can become an error during the delay. It needs clarification with the prescribing team before a dose is given or a handoff is treated as complete.',
                ],
                [
                  'Clarify any copied restart, uncertain reversal administration or interrupted prescribed pathway with the prescriber and pharmacist before it leads to a dose or transfer',
                  'This contingency responds directly to a medication-continuity failure. It preserves authorized treatment without independently selecting a reversal agent or changing a dose.',
                ],
                [
                  'Attribute a new low pressure to the delay itself and use the original departure decision',
                  'A new physiologic abnormality changes the current safety picture. The previous transport decision must be reconsidered rather than reused without assessment.',
                ],
                [
                  'Obtain immediate bedside review for pressure below the written goal, new hypoxemia or inadequate ventilation and provide support under the prescribed pathway',
                  'These changes show that the physiologic goal may no longer be met. They require current assessment and treatment support, not a wait for transport or a new written summary.',
                ],
              ],
              ['b', 'd'],
              'The contingency should address the specific failure being checked. This additional bundle does not remove the full plan’s duty to respond to any acute deterioration.'
            ),
          ],
          links: [
            {
              id: 'delay-goal-evidence',
              label: 'The checkpoint tests the selected waiting-period goal',
              leftSlot: 'action',
              rightSlot: 'monitor',
              pairs: [
                ['b', 'c'],
                ['d', 'a'],
              ],
              rationale:
                'A verified MAR and current orders establish medication continuity, while pressure, oxygenation and breathing establish physiologic status. Substituting one for the other leaves the selected goal unverified even though the substituted information has value.',
            },
            {
              id: 'delay-evidence-response',
              label:
                'The contingency addresses the failure the checkpoint can reveal',
              leftSlot: 'monitor',
              rightSlot: 'escalation',
              pairs: [
                ['c', 'b'],
                ['a', 'd'],
              ],
              rationale:
                'The plan should name the response to its own checkpoint: resolve a medication discrepancy or immediately reassess a physiologic decline. These are clinical dependencies, not restrictions on which qualified team member can perform the task.',
            },
          ],
          examples: [
            ['action:b', 'monitor:c', 'escalation:b'],
            ['action:d', 'monitor:a', 'escalation:d'],
          ],
        },
      ],
    },
    {
      id: 'v02',
      label: 'Medication effect and focal injury',
      patient:
        'Elena Park, 39, observed after a bicycle crash with a small left frontal contusion and a painful rib fracture',
      handoff:
        'CT at 08:40 showed a small left frontal contusion without mass effect. Cervical spine assessment is cleared. At 12:45 Elena is oriented, opens her eyes spontaneously and follows commands: E4 V5 M6. Pupils are equal and leg movement is symmetric. Respirations are 16/min and SpO2 96% on room air. She takes no anticoagulant. The team is reviewing prescribed analgesia for rib pain; no opioid or sedative has yet been administered during this observation period.',
      items: [
        one(
          {
            id: 'bloom-neuro-v02-remember-ventilation',
            bloomLevel: 'remember',
            skill: 'recognize_cues',
            objective:
              'Recall the distinction between ventilation and oxygenation.',
            update:
              '12:45: Elena is stable while the nurse checks the respiratory observation equipment before prescribed analgesia.',
            observations: [
              'Respirations are regular and unlabored at 16/min.',
              'SpO2 is 96% on room air.',
            ],
            prompt: 'What does ventilation describe?',
            keyCues: [
              'Ventilation concerns movement of air.',
              'Oxygen saturation measures a different aspect of respiratory function.',
            ],
            reasoning:
              'Ventilation is air movement into and out of the lungs. Its adequacy cannot be inferred from oxygen saturation alone, particularly when supplemental oxygen is being given.',
            debrief:
              'Assess rate, depth and effort as well as oxygenation when monitoring sedating medicines.',
          },
          'a',
          [
            [
              'Movement of air into and out of the lungs',
              'This is ventilation. Respiratory rate alone still needs depth, effort and clinical context to judge whether the movement is adequate.',
            ],
            [
              'The percentage of hemoglobin carrying oxygen',
              'That describes oxygen saturation rather than air movement. A satisfactory saturation does not independently establish adequate ventilation.',
            ],
            [
              'The amount of oxygen delivered by a nasal cannula',
              'This describes a treatment input. It does not show how effectively the patient moves air or eliminates carbon dioxide.',
            ],
            [
              'The blood pressure supporting respiratory muscles',
              'Circulation contributes to oxygen delivery, but blood pressure is not the definition of ventilation or a substitute for respiratory assessment.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-neuro-v02-remember-antagonist',
            bloomLevel: 'remember',
            skill: 'recognize_cues',
            objective:
              'Recall the purpose of naloxone in suspected opioid respiratory depression.',
            update:
              '12:47: The team confirms the rescue pathway before analgesia. Elena remains alert with no respiratory compromise.',
            observations: [
              'No opioid has been administered yet.',
              'Naloxone is available through the institutional pathway if clinically indicated.',
            ],
            prompt:
              'Which medication effect is naloxone intended to antagonize?',
            keyCues: [
              'Naloxone acts at opioid receptors.',
              'It is not a treatment for every cause of reduced consciousness.',
            ],
            reasoning:
              'Naloxone antagonizes opioid effects, including respiratory depression. Its purpose is distinct from treating an intracranial lesion, correcting hypoglycemia or providing ongoing pain relief.',
            debrief:
              'Knowing the target of a rescue medicine helps interpret both response and persistent abnormalities.',
          },
          'c',
          [
            [
              'The structural effect of a traumatic brain contusion',
              'Naloxone does not remove contused tissue or reverse mass effect. Structural injury remains under assessment even when opioid effects are also possible.',
            ],
            [
              'The muscle weakness caused by a low glucose concentration',
              'Hypoglycemia requires its own evaluation and treatment pathway. Naloxone is not a replacement for checking a reversible metabolic mimic.',
            ],
            [
              'Opioid-related respiratory and central nervous system depression',
              'This is the target effect. Airway and ventilation support remain essential, and the response does not exclude another simultaneous cause of altered consciousness.',
            ],
            [
              'The pain-related splinting caused by a rib fracture',
              'Naloxone may reverse opioid analgesia and worsen pain. It is used to address opioid toxicity, not to provide the analgesia needed for effective breathing.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-neuro-v02-understand-co2',
            bloomLevel: 'understand',
            skill: 'analyze_cues',
            objective:
              'Explain how low alveolar ventilation can raise carbon dioxide.',
            update:
              '12:50: Elena is unchanged. The nurse reviews why depth of breathing matters during opioid monitoring.',
            observations: [
              'A patient can have breaths that are counted but unusually shallow.',
              'Carbon dioxide elimination depends on effective alveolar ventilation.',
            ],
            prompt:
              'Why can a slower, shallower breathing pattern increase carbon dioxide?',
            keyCues: [
              'Less effective air reaches gas-exchanging units.',
              'Counting breaths alone can miss inadequate depth.',
            ],
            reasoning:
              'Reduced effective alveolar ventilation decreases carbon dioxide elimination. Saturation can remain reassuring for a period, especially with oxygen, so it does not replace assessment of ventilation.',
            debrief:
              'Connect the physiologic mechanism to what you observe rather than treating each monitor number as independent.',
          },
          'd',
          [
            [
              'Supplemental oxygen directly removes carbon dioxide more slowly',
              'Oxygen supplementation is not the primary mechanism of carbon dioxide removal. The relevant problem here is reduced effective ventilation.',
            ],
            [
              'A slower pulse increases carbon dioxide production in the lungs',
              'Carbon dioxide is produced by tissue metabolism and exhaled through ventilation. This explanation does not connect the shallow breaths to reduced elimination.',
            ],
            [
              'Shallow breaths increase oxygen binding enough to retain carbon dioxide',
              'Hemoglobin binding is not the key explanation for this monitoring problem. The central issue is inadequate ventilation of gas-exchanging alveoli.',
            ],
            [
              'Less effective alveolar air movement reduces carbon dioxide elimination',
              'This links breathing depth and rate to the physiologic consequence. It explains why a fuller ventilation assessment matters even when an oxygen saturation is available.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-neuro-v02-understand-two-causes',
            bloomLevel: 'understand',
            skill: 'analyze_cues',
            objective:
              'Explain why an opioid response cannot exclude simultaneous brain injury.',
            update:
              '12:52: Elena remains at baseline. The nurse anticipates how to interpret a future response to an opioid antagonist if one becomes necessary.',
            observations: [
              'A traumatic contusion is already documented.',
              'A medication effect and a structural injury affect different mechanisms.',
            ],
            prompt:
              'If breathing later improves after naloxone, what would that response mean?',
            keyCues: [
              'A treatment response provides evidence about its target mechanism.',
              'Two causes can coexist.',
            ],
            reasoning:
              'Improvement in ventilation would support an opioid contribution. It would not prove that every neurologic finding arose from the opioid or that a known contusion cannot evolve.',
            debrief:
              'Use a response to update one explanation rather than to close the entire assessment.',
          },
          'b',
          [
            [
              'It would establish that further neurologic observations are unnecessary',
              'An opioid response does not eliminate the documented injury or the need for ordered observations. Other contributors must still be assessed.',
            ],
            [
              'It would support an opioid contribution while leaving other neurologic causes under assessment',
              'This matches what the response can show. Persistent or new focal findings would still need urgent investigation despite improved breathing.',
            ],
            [
              'It would show that the contusion had resolved',
              'Naloxone does not treat a contusion. Improvement in a respiratory mechanism cannot establish resolution of a structural lesion.',
            ],
            [
              'It would make any persistent weakness most likely a residual medication effect',
              'A persistent asymmetric deficit is not well explained by a global sedating effect. The response cannot safely assign every remaining finding to the medication.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-neuro-v02-apply-rescue',
            bloomLevel: 'apply',
            skill: 'take_action',
            objective:
              'Apply an urgent respiratory rescue pathway to a changed patient.',
            update:
              '13:20: Twenty minutes after a prescribed IV opioid, Elena is difficult to keep awake. Respirations are shallow at 8/min and SpO2 is 89% on room air. The institutional pathway directs urgent bedside support for respiratory depression.',
            observations: [
              'E3 V4 M6, GCS 13, compared with 15 before the opioid.',
              'BP 132/76 mm Hg; pulse 90/min; bedside glucose 186 mg/dL.',
            ],
            prompt: 'Which action should the nurse initiate now?',
            keyCues: [
              'Current hypoventilation and hypoxemia require immediate support.',
              'The known brain injury remains relevant.',
            ],
            reasoning:
              'Activate urgent help and support airway, breathing and oxygenation through the local pathway, including prescribed antagonist care when indicated. Continue neurologic assessment rather than waiting to settle the cause before supporting ventilation.',
            debrief:
              'A working explanation should not delay treatment of an immediate physiologic threat.',
          },
          'b',
          [
            [
              'Obtain another glucose before asking for respiratory help',
              'A current glucose is already available and does not support hypoglycemia. Repeating it first would delay support for the demonstrated breathing problem.',
            ],
            [
              'Activate urgent bedside help and support airway and ventilation under the rescue pathway',
              'This applies the pathway to the current threat. The team can investigate medication and structural contributors while providing necessary respiratory support.',
            ],
            [
              'Apply oxygen and wait for the saturation to normalize before reassessing breathing depth',
              'Oxygenation support is useful but does not by itself establish adequate ventilation. The shallow slow pattern requires active reassessment and urgent support.',
            ],
            [
              'Complete the neurologic examination before beginning respiratory rescue',
              'Neurologic assessment continues during the response, but a prolonged diagnostic sequence must not postpone support of impaired airway or breathing.',
            ],
          ]
        ),
        two(
          {
            id: 'bloom-neuro-v02-apply-dual-assessment',
            bloomLevel: 'apply',
            skill: 'take_action',
            objective:
              'Apply simultaneous respiratory and focal neurologic reassessment during rescue.',
            update:
              '13:23: The trauma clinician and respiratory therapist are present. Assisted ventilation and oxygen support are underway. End-tidal CO2 before assistance was 54 mm Hg. Elena now lifts the left leg but cannot lift the right thigh from the bed.',
            observations: [
              'The right-leg asymmetry was absent at 12:45.',
              'Pupils remain equal and reactive.',
            ],
            prompt:
              'Which TWO observations should be actively reassessed and communicated during rescue?',
            keyCues: [
              'Ventilation is changing under support.',
              'A newly focal motor finding has appeared.',
            ],
            reasoning:
              'Respiratory and focal examination trends answer different questions. The team needs both to assess response without prematurely accepting one cause for all findings.',
            debrief:
              'Parallel assessment can preserve urgency while distinguishing overlapping mechanisms.',
          },
          ['b', 'e'],
          [
            [
              'Oxygen saturation without a paired breathing-depth assessment as the main marker of rescue success',
              'Oximetry remains part of rescue monitoring, but supplemental oxygen can improve saturation despite inadequate ventilation. It cannot be the main substitute for reassessing breathing depth, rate and consciousness while the new focal deficit is communicated separately.',
            ],
            [
              'Breathing depth, rate, consciousness and the response to assisted ventilation',
              'These observations help judge the immediate respiratory support and possible opioid contribution. Saturation alone would leave important ventilation information missing.',
            ],
            [
              'The original CT report as the final explanation for the current weakness',
              'The earlier scan establishes known injury but does not characterize the new change. Its timing should be communicated without treating it as a current assessment.',
            ],
            [
              'Persistent rib pain as the deciding reason to repeat the opioid now',
              'Pain still matters, but additional opioid exposure requires reassessment after respiratory depression. A pain score alone cannot establish medication safety.',
            ],
            [
              'The new right-leg weakness compared with the prior symmetric examination',
              'This is a new focal finding and should reach the reviewing clinician promptly. A plausible medication effect does not adequately explain away asymmetry.',
            ],
          ]
        ),
        {
          id: 'bloom-neuro-v02-analyze-mechanisms',
          bloomLevel: 'analyze',
          skill: 'analyze_cues',
          format: 'matrix',
          objective:
            'Distinguish opioid-related clues from focal injury and overlapping evidence.',
          update:
            '13:25: Respiratory rescue continues. The clinician compares the timing of the opioid with the side-specific examination.',
          observations: [
            'Shallow breathing began after the opioid.',
            'Right-leg weakness is new; reduced alertness accompanies both concerns.',
          ],
          prompt:
            'Classify how each finding contributes to the competing explanations.',
          keyCues: [
            'Respiratory depression fits an opioid mechanism.',
            'A focal deficit requires a separate structural assessment.',
          ],
          reasoning:
            'Some clues discriminate between mechanisms while others overlap. Recognizing that distinction prevents a familiar adverse effect from absorbing all the new evidence.',
          debrief:
            'Ask which evidence the leading explanation accounts for and which important finding it leaves unexplained.',
          columns: [
            { id: 'opioid', text: 'Supports an opioid contribution' },
            { id: 'focal', text: 'Requires focal neurologic investigation' },
            { id: 'overlap', text: 'Can reflect more than one contributor' },
          ],
          rows: [
            {
              id: 'breathing',
              text: 'New shallow breathing after the IV opioid',
              correct: 'opioid',
              rationale:
                'The exposure timing and ventilation pattern support an opioid contribution. This evidence supports rescue and monitoring without excluding simultaneous injury progression.',
            },
            {
              id: 'leg',
              text: 'New inability to lift the right thigh with preserved left-leg movement',
              correct: 'focal',
              rationale:
                'This asymmetric motor change is not well explained by a global sedating effect. It requires urgent structural assessment even if ventilation improves.',
            },
            {
              id: 'alertness',
              text: 'Reduced alertness compared with 12:45',
              correct: 'overlap',
              rationale:
                'Medication-related hypoventilation and evolving intracranial injury can both alter consciousness. This finding alone cannot decide between them.',
            },
          ],
        },
        one(
          {
            id: 'bloom-neuro-v02-analyze-response',
            bloomLevel: 'analyze',
            skill: 'prioritize_hypotheses',
            objective:
              'Integrate a selective treatment response with an unresolved focal deficit.',
            update:
              '13:30: Following prescribed naloxone and ventilatory support, respirations are 16/min, end-tidal CO2 41 mm Hg and SpO2 97% on 2 L/min. Elena is more alert but still cannot lift the right thigh.',
            observations: [
              'E4 V4 M6, GCS 14; the right-leg asymmetry persists.',
              'The team is arranging urgent repeat imaging and ongoing monitored care.',
            ],
            prompt: 'Which interpretation best integrates this response?',
            keyCues: [
              'Ventilation improves after opioid-directed treatment.',
              'The focal deficit has not resolved.',
            ],
            reasoning:
              'The selective improvement supports an opioid contribution to respiratory depression, while the persistent focal finding requires independent investigation. Neither complete medication closure nor dismissal of the response is justified.',
            debrief:
              'A partial response is information about mechanisms, not a reason to force one diagnosis.',
          },
          'c',
          [
            [
              'Treat the weakness as a transient consequence of earlier hypoxemia and use the improved ventilation to defer structural reassessment',
              'Earlier hypoxemia can affect cognition, but it does not adequately explain new unilateral weakness that persists after ventilation improves. A known contusion and new focal deficit still require urgent structural assessment rather than an assumed global recovery period.',
            ],
            [
              'The improved carbon dioxide means the earlier deterioration was entirely medication related',
              'The respiratory improvement supports that contribution, but persistent unilateral weakness remains unexplained. The available evidence does not support closing the structural assessment.',
            ],
            [
              'An opioid contribution improved, while a separate focal process remains under urgent assessment',
              'This interpretation accounts for both the favorable ventilation response and the persistent asymmetry. Ongoing monitoring also anticipates recurrence of opioid effects.',
            ],
            [
              'The focal deficit makes the respiratory response irrelevant to subsequent monitoring',
              'The response remains important for respiratory care and medication review. Keeping the focal concern active does not make the opioid-related information irrelevant.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-neuro-v02-evaluate-antagonist',
            bloomLevel: 'evaluate',
            skill: 'evaluate_outcomes',
            objective:
              'Evaluate the safety of reducing observation after an antagonist response.',
            update:
              '13:35: Elena is breathing adequately under the current support. A colleague suggests ending respiratory surveillance because the antagonist worked.',
            observations: [
              'An opioid contribution is likely.',
              'The opioid effect can outlast naloxone; focal weakness still requires evaluation.',
            ],
            prompt:
              'Which appraisal best addresses the proposal to stop respiratory surveillance?',
            keyCues: [
              'A favorable initial response may not persist.',
              'The neurologic and respiratory concerns remain distinct.',
            ],
            reasoning:
              'Naloxone can wear off before the opioid effect. Continued surveillance evaluates recurrence, while focal examination and imaging address an additional concern.',
            debrief:
              'Evaluate the duration and completeness of a response before withdrawing the monitoring that detected the original problem.',
          },
          'a',
          [
            [
              'Keep the prescribed surveillance because respiratory depression can recur despite the initial response',
              'This accounts for different drug durations and the recent rescue event. The observation plan should be individualized by the team rather than ended from one favorable measurement.',
            ],
            [
              'Replace respiratory surveillance with pupil checks because the remaining threat is neurologic',
              'Pupil checks do not detect recurrent hypoventilation reliably and do not replace the full neurologic examination. Both monitoring needs remain active.',
            ],
            [
              'Use a normal saturation on oxygen to decide whether further respiratory checks are needed',
              'Supplemental oxygen can preserve saturation despite inadequate ventilation. Rate, depth, effort and consciousness remain necessary parts of reassessment.',
            ],
            [
              'Treat recurrence as unlikely because naloxone has already established the medication diagnosis',
              'The target response supports an opioid contribution but does not establish that it has ended. Recurrence is precisely why the duration of the response matters.',
            ],
          ]
        ),
        {
          id: 'bloom-neuro-v02-evaluate-imaging',
          bloomLevel: 'evaluate',
          skill: 'evaluate_outcomes',
          format: 'matrix',
          objective:
            'Judge whether improving respiratory measures establish full recovery.',
          update:
            '13:45: Repeat CT shows enlargement of the left frontal contusion with surrounding edema. The trauma and neurosurgical teams establish an urgent monitored-care plan. Respirations remain 16/min and the right leg remains weak.',
          observations: [
            'Elena is more awake than at 13:20 but not back to her full baseline.',
            'The current image and examination are concordant with a continuing intracranial concern.',
          ],
          prompt:
            'Evaluate each conclusion against the combined respiratory and neurologic response.',
          keyCues: [
            'Respiratory recovery is partial success.',
            'Current imaging supports ongoing structural concern.',
          ],
          reasoning:
            'One treatment can improve a contributor while another process evolves. Appraisal must keep the achieved benefit, unresolved deficit and recurrence risk visible together.',
          debrief:
            'Outcome evaluation should be specific to the target of each intervention.',
          columns: [
            { id: 'yes', text: 'Supported' },
            { id: 'no', text: 'Not supported' },
          ],
          rows: [
            {
              id: 'vent',
              text: 'The improved ventilation supports a benefit from the respiratory rescue',
              correct: 'yes',
              rationale:
                'The breathing pattern and carbon dioxide improved after the intervention. This is a meaningful target-specific benefit without proving complete recovery.',
            },
            {
              id: 'focal',
              text: 'Persistent weakness and the enlarged contusion require continued specialist-directed assessment',
              correct: 'yes',
              rationale:
                'The current focal deficit and structural findings remain important despite respiratory improvement. The team must determine definitive management and monitoring needs.',
            },
            {
              id: 'closed',
              text: 'The initial antagonist response makes further opioid-related recurrence monitoring redundant',
              correct: 'no',
              rationale:
                'Recurrence can follow an initial response because drug durations differ. Structural deterioration and medication recurrence can coexist and require different observations.',
            },
          ],
        },
        {
          id: 'bloom-neuro-v02-create-dual-plan',
          bloomLevel: 'create',
          skill: 'generate_solutions',
          format: 'plan',
          objective:
            'Construct an additional goal-focused bundle that distinguishes respiratory recurrence from focal neurologic progression.',
          update:
            '13:50: Elena is awaiting the monitored unit. Her full respiratory and neurologic observation orders continue. The clinician requests an additional focused handoff bundle addressing either recurrence of the recent medication-related respiratory problem or progression of the known intracranial injury. Both concerns remain active; the chosen bundle supplements rather than replaces comprehensive care.',
          observations: [
            'Breathing is currently adequate after naloxone and ventilatory support.',
            'Right-leg weakness and the enlarged contusion persist under specialist assessment.',
          ],
          prompt:
            'Build one focused bundle with a clinical goal, evidence that tests it and a corresponding deterioration response.',
          keyCues: [
            'Improved ventilation does not establish resolution of a focal deficit.',
            'A favorable naloxone response may be followed by recurrent respiratory depression.',
          ],
          reasoning:
            'A coherent plan makes the intended clinical outcome explicit. Direct respiratory reassessment can detect recurrence of an opioid contribution; component and focal observations can detect neurologic progression. Neither measurement replaces the other standing observation stream.',
          debrief:
            'Construct a complete goal-to-evidence-to-response connection, then retain the separate pathways needed for the patient’s other active risks.',
          slots: [
            slot(
              'action',
              'Choose the additional clinical goal',
              [
                [
                  'Use adequate current breathing to remove medication-related recurrence from the next handoff',
                  'An initial antagonist response does not establish that the opioid effect has ended. The receiving team still needs the recent event and the active surveillance plan.',
                ],
                [
                  'Make recurrence of the recent respiratory depression detectable while the team reviews subsequent analgesia',
                  'This goal addresses the duration mismatch and recent need for rescue. Pain care remains important, but the next medicine plan needs the team’s review rather than automatic repetition.',
                ],
                [
                  'Explain the persistent unilateral weakness as an expected global sedating effect and focus the plan on comfort',
                  'The new side-specific deficit is not adequately explained by generalized sedation. Its persistence with the enlarged contusion requires continued structural assessment.',
                ],
                [
                  'Make further change in the focal and component neurologic examination detectable during the transition',
                  'This goal addresses the unresolved structural concern. It remains important even when breathing and carbon dioxide have improved after rescue.',
                ],
              ],
              ['b', 'd'],
              'Either focused goal can strengthen the handoff. Its evidence and contingency must correspond to that goal while both full observation streams continue.'
            ),
            slot(
              'monitor',
              'Choose the evidence for the selected goal',
              [
                [
                  'Trend GCS components, pupil findings and right-versus-left leg movement against the current examination',
                  'These observations test neurologic progression. They do not establish adequate ventilation or remove the need for respiratory surveillance.',
                ],
                [
                  'Use oxygen saturation alone to determine whether the recent respiratory event can recur',
                  'Supplemental oxygen can preserve saturation despite inadequate ventilation. Rate, depth, effort, consciousness and available ventilation measures remain necessary.',
                ],
                [
                  'Compare breathing depth, rate, effort, consciousness and available end-tidal carbon dioxide with the post-rescue baseline',
                  'These findings test for respiratory recurrence. They complement rather than replace the component and focal examination required for the contusion.',
                ],
                [
                  'Use the first CT report as the main checkpoint for whether the current leg weakness has changed',
                  'The earlier image predates the enlarged contusion and persistent weakness. A current reproducible examination is needed to detect a further clinical change.',
                ],
              ],
              ['a', 'c'],
              'Match respiratory evidence to the respiratory goal and component/focal evidence to the neurologic goal. An appropriate measurement from the other domain does not complete this focused bundle.'
            ),
            slot(
              'escalation',
              'Choose a failure trigger for the measured goal',
              [
                [
                  'Use improved pain as the condition for ending the recent rescue event’s observation pathway',
                  'Pain relief does not establish sustained ventilation or return of neurologic function. Observation changes require clinical reassessment and the authorized plan.',
                ],
                [
                  'Activate immediate bedside help for recurrent shallow or slow breathing or reduced respiratory effort, supporting airway and ventilation under the rescue pathway',
                  'These findings directly challenge the respiratory goal even if saturation is temporarily maintained. The team determines further prescribed antagonist or other support.',
                ],
                [
                  'Require recurrent respiratory depression and unequal pupils to appear together before seeking a renewed review',
                  'Either a respiratory decline or a new neurologic change can require immediate action. Requiring both creates an unjustified combined threshold that can miss deterioration.',
                ],
                [
                  'Request immediate clinical reassessment for worsening focal weakness, a new pupil change or a GCS component decline even if ventilation remains improved',
                  'These changes directly challenge the neurologic goal. A favorable respiratory response cannot cancel evidence of further structural progression.',
                ],
              ],
              ['b', 'd'],
              'The failure trigger must address what the chosen checkpoint measures. The full care plan still responds urgently to either clinical problem.'
            ),
          ],
          links: [
            {
              id: 'dual-goal-evidence',
              label: 'The checkpoint tests the chosen clinical goal',
              leftSlot: 'action',
              rightSlot: 'monitor',
              pairs: [
                ['b', 'c'],
                ['d', 'a'],
              ],
              rationale:
                'Respiratory recurrence is assessed through ventilation and consciousness; focal progression is assessed through component and side-specific examination. Crossing those checkpoints leaves the selected focused goal unanswered, not the entire care plan invalid.',
            },
            {
              id: 'dual-evidence-response',
              label: 'The contingency responds to the measured mechanism',
              leftSlot: 'monitor',
              rightSlot: 'escalation',
              pairs: [
                ['c', 'b'],
                ['a', 'd'],
              ],
              rationale:
                'A new breathing problem needs respiratory rescue and immediate assessment; a new focal or component decline needs urgent neurologic reassessment despite preserved breathing. Teamwork can be arranged in any safe way that maintains these clinical links.',
            },
          ],
          examples: [
            ['action:b', 'monitor:c', 'escalation:b'],
            ['action:d', 'monitor:a', 'escalation:d'],
          ],
        },
        {
          id: 'bloom-neuro-v02-create-transport',
          bloomLevel: 'create',
          skill: 'generate_solutions',
          format: 'plan',
          objective:
            'Adapt a transport-monitoring plan to a missing capability and verify the conditions of the selected solution.',
          update:
            '14:00: Another urgent imaging sequence is requested before the receiving bed is ready. The transport capnography unit is unavailable. The responsible clinician offers two conditional routes: obtain and verify replacement capnography, or explicitly approve a specified alternative with a qualified continuous respiratory observer and airway-rescue support. Neither route is ready until its own stated capability is confirmed. Current neurologic observations continue in either route.',
          observations: [
            'Elena’s current respiratory and focal examination is unchanged.',
            'A favorable saturation does not establish adequate ventilation, and a missing device does not authorize an independent waiver of the monitoring plan.',
          ],
          prompt:
            'Construct one transport route, the evidence that its required capability is present and its failure contingency.',
          keyCues: [
            'The replacement-device route requires a functioning device, not merely a request for one.',
            'The alternative requires explicit clinical approval and the continuous observation and rescue capability specified in that approval.',
          ],
          reasoning:
            'A resource constraint changes the proof needed before a plan can be used. Confirming a trained observer does not verify that replacement capnography works; naming a device does not establish that the clinician-approved alternative can be delivered. Readiness remains the responsible clinician’s decision.',
          debrief:
            'Build a plan whose stated prerequisites can be checked and whose contingency addresses loss of the capability it depends on.',
          slots: [
            slot(
              'action',
              'Select one conditional monitoring route',
              [
                [
                  'Ask the clinician to authorize a specified continuous direct respiratory-observation alternative with qualified rescue support',
                  'This can be a legitimate route when the responsible clinician explicitly accepts its limits and required capabilities. The nurse is not independently deciding that a required device is unnecessary.',
                ],
                [
                  'Proceed with saturation monitoring while leaving the missing ventilation capability for the receiving unit',
                  'This would move the unresolved readiness question into the journey. Saturation alone does not supply the missing assessment of ventilation under supplemental oxygen.',
                ],
                [
                  'Obtain suitable replacement capnography and request readiness review once the equipment-based conditions are met',
                  'This route depends on actual device function, an informed escort and current clinical assessment. Ordering or locating equipment is not the same as verifying that it works.',
                ],
                [
                  'Use improvement after the earlier naloxone dose to remove the predeparture monitoring question',
                  'An initial response does not eliminate recurrence risk or establish that the current transport arrangement has adequate monitoring and rescue capability.',
                ],
              ],
              ['a', 'c'],
              'Both routes require a responsible clinical decision, but they make different promises about the capability that will be available during movement.'
            ),
            slot(
              'monitor',
              'Verify the selected route’s required capability',
              [
                [
                  'Use the last pre-rescue respiratory rate as the transport baseline',
                  'The earlier rate describes a different clinical period and cannot establish current readiness or whether the promised monitoring capability is available.',
                ],
                [
                  'Verify the replacement device produces a clinically consistent waveform and communicate current breathing and focal findings to the escort',
                  'This verifies the equipment-based route rather than merely assuming that a monitor in the room is functional. The patient’s current examination remains the handoff comparator.',
                ],
                [
                  'Confirm the destination has respiratory monitoring without checking what is available during the journey',
                  'The transport interval is part of the plan. Destination capability does not establish that ventilation can be assessed and supported while moving.',
                ],
                [
                  'Confirm the clinician’s written alternative, the qualified continuous observer’s actual availability and the specified airway-rescue support before departure',
                  'This verifies the approved alternative’s prerequisites. Naming an observer without confirming uninterrupted availability or the authorized rescue support would leave the route unready.',
                ],
              ],
              ['b', 'd'],
              'Check the actual capability promised by the selected route. This is not a rule about which qualified staff member may perform an examination.'
            ),
            slot(
              'escalation',
              'Specify a failure condition for that route',
              [
                [
                  'Pause movement and obtain immediate review if the required device or waveform becomes unreliable, or if clinical breathing or neurologic findings worsen',
                  'This protects the equipment-based route’s stated requirement. Clinical decline still needs immediate support; a display problem should not silently remove a promised capability.',
                ],
                [
                  'Continue to imaging if saturation remains acceptable despite new shallow breathing',
                  'Saturation can remain acceptable with inadequate ventilation under oxygen. New shallow breathing changes the clinical state and requires immediate assessment rather than completion of the journey first.',
                ],
                [
                  'Pause movement and obtain immediate review if the approved continuous observation or rescue support cannot be maintained, or if clinical findings worsen',
                  'This protects the approved alternative’s stated requirement. The plan must be reconsidered when its actual observation or rescue capability becomes unavailable.',
                ],
                [
                  'Complete the next planned image before acting on a new focal deficit or declining alertness',
                  'A changed examination affects immediate support and readiness. The future image is not a reason to defer reporting or responding to the current decline.',
                ],
              ],
              ['a', 'c'],
              'The contingency must cover loss of the selected route’s required capability as well as new clinical deterioration.'
            ),
          ],
          links: [
            {
              id: 'transport-capability',
              label:
                'The checkpoint verifies the capability promised by the selected route',
              leftSlot: 'action',
              rightSlot: 'monitor',
              pairs: [
                ['a', 'd'],
                ['c', 'b'],
              ],
              rationale:
                'The equipment route is incomplete without a verified functioning device; the approved alternative is incomplete without its specified continuous observation and rescue support. Either may involve the same team members, so the criterion concerns capability rather than staff labels.',
            },
            {
              id: 'transport-failure',
              label: 'The contingency covers loss of that verified capability',
              leftSlot: 'monitor',
              rightSlot: 'escalation',
              pairs: [
                ['b', 'a'],
                ['d', 'c'],
              ],
              rationale:
                'A route that depends on a functioning monitor needs a monitor-failure contingency. A route that depends on approved continuous observation needs a contingency if that coverage cannot be sustained. Both still require immediate action for clinical deterioration.',
            },
          ],
          examples: [
            ['action:a', 'monitor:d', 'escalation:c'],
            ['action:c', 'monitor:b', 'escalation:a'],
          ],
        },
      ],
    },
  ],
}
