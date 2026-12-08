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
  revision: '2026-12-08.1-bloom',
  scoringModel: 'equal-decisions-v1',
  progression: 'blooms',
  sourceCaseId: 'neuro-deterioration',
  title: 'The changing exam',
  summary: 'A new deficit after a reassuring assessment.',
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
              '07:30: Martin is alert and follows commands. During rounds, the team agrees on a reproducible neurologic baseline for the next shift.',
            observations: [
              'He opens his eyes spontaneously, is oriented and follows commands.',
              'Pupils are equal and brisk; both arms move symmetrically.',
            ],
            prompt:
              'Which observations should we record as the three GCS components?',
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
              'Orientation, pupil size and motor response',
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
              '07:32: Martin remains oriented and moves both sides equally. The team clarifies which change would be a focal neurologic finding.',
            observations: [
              'His daughter confirms the documented cognition is usual for him.',
              'No new pain, vomiting or examination change is present.',
            ],
            prompt: 'Which finding would we describe as a new focal deficit?',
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
              'New drowsiness with symmetric movement',
              'General sleepiness affects alertness globally. Its cause still needs context, but it does not by itself describe a localized neurologic deficit.',
            ],
            [
              'New disorientation without a side-specific change',
              'Disorientation is a concerning change in cognition, but without a side-specific or localized loss of function it does not by itself identify a focal deficit. It still requires assessment.',
            ],
            [
              'A worsening headache without a change in strength',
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
              '07:35: Martin remains at baseline. The team reviews the 05:00 CT report while planning ongoing observations.',
            observations: [
              'The report shows no acute hemorrhage at 05:00.',
              'Observation continues because symptoms have not fully resolved.',
            ],
            prompt:
              'How should we use the earlier CT when interpreting the next assessment?',
            keyCues: [
              'The scan describes an earlier time point.',
              'A later examination may provide new information.',
            ],
            reasoning:
              'Bleeding or edema can develop after an initially reassuring scan. The report describes the brain at 05:00; a later loss of function changes the clinical question and requires reassessment, rather than automatic repeat imaging in an unchanged patient.',
            debrief:
              'Use time stamps when connecting test results to a clinical trajectory.',
          },
          'a',
          [
            [
              'It shows no acute hemorrhage at that time; a later change still needs reassessment',
              'This interpretation preserves the value and the limits of the result. A changed examination would require reassessment rather than being dismissed by the earlier image.',
            ],
            [
              'It shifts the next assessments toward medication effects rather than intracranial changes',
              'Medication effects are one possible contributor, but observation also assesses evolving injury. The earlier result does not narrow all future changes to a medication cause.',
            ],
            [
              'It makes persistent symptoms more suggestive of an injury the scan missed',
              'Symptoms can persist without a missed structural lesion. The report and the clinical course must be assessed without treating either reassurance or suspicion as certainty.',
            ],
            [
              'It supports scheduling another scan with the next neurologic observation',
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
              '07:40: Martin is comfortable and oriented. His pulse of 56/min and sodium of 130 mmol/L match previous records. The team is preparing the next handoff.',
            observations: [
              'Usual pulse is 52–60/min while taking metoprolol.',
              'Sodium has been 130–132 mmol/L for several months.',
            ],
            prompt:
              'What do the chronic pulse and sodium values add to our handoff?',
            keyCues: [
              'Both values are abnormal by some reference ranges but unchanged for Martin.',
              'New findings must be compared with his actual baseline.',
            ],
            reasoning:
              'Chronic mild hyponatremia can affect neurologic reserve, but a stable sodium value does not readily explain an abrupt one-sided deficit. Baseline values help the team judge what is new while still assessing acute structural, metabolic and medication-related causes.',
            debrief:
              'Keep chronic abnormalities in view while avoiding anchoring on them.',
          },
          'c',
          [
            [
              'They make an electrolyte-related explanation more likely if confusion develops',
              'A chronic sodium result cannot determine the cause of a future change. That conclusion would skip the new examination and other possible contributors.',
            ],
            [
              'They support spacing observations while the current examination remains reassuring',
              'Baseline values do not replace observation orders. They help interpret changes but do not establish that continued assessment is unnecessary.',
            ],
            [
              'They help separate established findings from new changes without excluding another cause',
              'The comparison makes a future handoff more precise. A new symptom cluster still requires assessment even when chronic abnormalities remain unchanged.',
            ],
            [
              'They provide the main reference values for deciding how urgently to reassess him',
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
              'His examination has changed. What should we do next under the observation pathway?',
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
              'Repeat the sodium urgently, then use the result to guide the bedside review',
              'Repeat chemistry may be useful in parallel, but an unchanged chronic sodium value is not a reason to make urgent bedside assessment wait.',
            ],
            [
              'Give the prescribed antiemetic and use the immediate response to set the review priority',
              'Symptom treatment does not evaluate the new consciousness change. Relief of nausea would not exclude evolving intracranial injury.',
            ],
            [
              'Request urgent bedside review while reassessing ABCs and each GCS component',
              'This addresses present deterioration and gives the team specific findings. A second observer may confirm immediately, but unavailable confirmation should not delay clinical review.',
            ],
            [
              'Repeat the component examination at the next scheduled check to establish the trend',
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
              'Which TWO points should lead our immediate handoff to the reviewing team?',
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
              'The last normal examination, current GCS components and new right-arm drift',
              'These observations make the deterioration reproducible and time linked. They support urgent assessment without requiring the nurse to establish the final diagnosis.',
            ],
            [
              'The chronic sodium value as the leading explanation for the weakness',
              'The chronic value is relevant context but does not explain a new lateralized motor deficit well. Leading with that assumption can bias the receiving team.',
            ],
            [
              'The complete medication reconciliation before giving the current examination',
              'The verified information can be communicated immediately and updated. An incomplete secondary detail should not hold up urgent assessment of a changing examination.',
            ],
            [
              'The verified apixaban dose time and when the available CT was performed',
              'Drug exposure and imaging timing help the team judge the current risk and investigations. A routine INR would not reliably exclude an apixaban effect.',
            ],
            [
              'The equal pupil findings as the main indicator of neurologic stability',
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
            'Determine whether each finding shows deterioration, weakens an alternative cause or describes an earlier assessment.',
          update:
            '08:27: The reviewing clinician is at the bedside. Martin remains confused, and right-arm drift persists. No sedative has been given.',
          observations: [
            'Current glucose is 110 mg/dL.',
            'The 05:00 scan preceded the new examination; pupils remain equal.',
          ],
          prompt:
            'Determine how each finding contributes to clinical judgment regarding an acute neurologic change.',
          keyCues: [
            'The motor change is new and asymmetric.',
            'The glucose and earlier image answer different questions.',
          ],
          reasoning:
            'New one-sided weakness suggests a change in the pathways controlling movement and requires urgent reassessment. Glucose of 110 mg/dL makes hypoglycemia less likely; inadequate glucose can impair brain function and mimic a neurologic emergency. An earlier CT describes that earlier moment and cannot rule out a new bleed or evolving ischemia.',
          debrief:
            'Ask what a finding supports, what it weakens and which question it cannot answer.',
          columns: [
            { id: 'focal', text: 'Supports current neurologic deterioration' },
            { id: 'mimic', text: 'Helps exclude an alternative cause' },
            { id: 'history', text: 'Provides historical context' },
          ],
          rows: [
            {
              id: 'arm',
              text: 'Right-arm drift absent at 07:30 and present now',
              correct: 'focal',
              rationale:
                'New one-sided drift shows loss of previously intact motor function. Equal pupils and an earlier scan cannot cancel this current deterioration; the cause still needs investigation.',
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
              'Which explanation best accounts for the worsening language, alertness and right-arm weakness?',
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
              'Diffuse metabolic encephalopathy related to the chronic electrolyte imbalance',
              'A chronic abnormality can contribute to vulnerability, but it does not explain the acute lateralized deficit and progressive language change as well as an intracranial complication.',
            ],
            [
              'Progressive neurologic deterioration from an evolving intracranial process',
              'The linked trajectory of altered consciousness, language impairment and asymmetric movement after trauma is the key pattern. Anticoagulant exposure increases concern without proving hemorrhage.',
            ],
            [
              'Expected fluctuation during recovery from a mild traumatic brain injury',
              'Headache and fatigue may persist after concussion. New focal weakness and progressive loss of verbal function should not be assigned to routine recovery.',
            ],
            [
              'Transient neurologic dysfunction following an unwitnessed seizure',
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
              'A colleague says, “His INR and pupils are normal, so he is stable.” Which handoff best corrects that assessment?',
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
              'Lead with pressure and INR; update the anticoagulant history after the renal panel returns',
              'Pressure and renal information are relevant, but verified exposure and current neurologic findings should not wait for another test. Routine INR does not reliably exclude an apixaban effect or establish stability.',
            ],
            [
              'Lead with the CT and total GCS; send the component scores and focal findings in the written record',
              'The lesion and total are useful, but the receiving team also needs a direct description of what changed and the current asymmetry. A total alone can conceal the response domain that worsened.',
            ],
            [
              'Report the lesion and last apixaban dose; arrange transport once the reversal pathway is completed',
              'The lesion and exposure belong in the handoff, but coordination can proceed in parallel with prescribed treatment and reassessment. Movement still requires the responsible team to establish stabilization and readiness.',
            ],
            [
              'Report the lesion, time-linked GCS components, focal changes and apixaban exposure; coordinate transport support and prescribed reversal care together',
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
            'Which conclusions can we support after the nausea and oxygen saturation improve?',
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
            'Before departure, assemble one focused safety check: the goal, the assessment that tests it and the change that would stop transfer.',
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
                  'Track further intracranial deterioration during the final readiness review',
                  'This goal addresses the confirmed lesion and persisting abnormal examination. It needs a current component and focal examination, not a surrogate measure of comfort.',
                ],
                [
                  'Use the improvement in nausea to guide the remaining neurologic observation needs',
                  'Less nausea is useful symptom improvement, but the lesion and abnormal examination persist. This goal would treat a partial response as resolution of the central threat.',
                ],
                [
                  'Confirm that airway protection and ventilation support the transport-readiness decision',
                  'This is a separate valid goal in a patient with reduced consciousness and recent vomiting. It requires direct assessment and appropriate rescue capability, while the neurologic plan continues.',
                ],
                [
                  'Use the current routine INR to guide the final anticoagulant safety check',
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
                  'Use blood pressure and saturation trends to judge whether the focal examination is improving',
                  'Those observations matter but do not demonstrate recovery of language, consciousness or side-specific movement. They cannot establish the neurologic goal.',
                ],
                [
                  'Compare GCS components, pupils and right-arm movement with the latest examination',
                  'These observations can detect further neurologic change. They address the intracranial-deterioration goal, while direct airway and breathing checks continue separately.',
                ],
                [
                  'Compare the total GCS with the earlier CT report when deciding whether the findings have changed',
                  'A total and an earlier image do not identify which response changed or whether focal weakness progressed. The current examination needs its own reproducible comparison.',
                ],
                [
                  'Assess secretion handling, breathing depth, rate, effort and available ventilation monitoring',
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
                  'Get immediate bedside help and airway or ventilation support for new secretion difficulty or reduced breathing effort',
                  'These changes directly threaten the airway or ventilation goal and require immediate support and renewed readiness assessment. A favorable saturation does not cancel them.',
                ],
                [
                  'Arrange the next scan before escalating a further change in the component examination',
                  'New clinical deterioration needs prompt review while investigations are arranged. A future image should not become a prerequisite for communicating a changed examination.',
                ],
                [
                  'Repeat the INR before deciding whether a new consciousness change affects readiness',
                  'The examination change itself needs urgent assessment. Routine INR neither explains that change nor reliably excludes an apixaban effect.',
                ],
                [
                  'Pause departure for immediate reassessment of a further GCS component drop, pupil change or worsening focal weakness',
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
            'Transport is delayed. Assemble one focused plan linking the priority, a check that tests it and the response if that check fails.',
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
                  'Resume the home medication schedule while the examination remains unchanged',
                  'A brief unchanged interval does not reverse the active hold and reversal decisions made for the intracranial bleed. Restart requires an explicit prescribing decision.',
                ],
                [
                  'Maintain the anticoagulant hold and prescribed reversal pathway during the delay',
                  'This goal prevents a copied home list, unclear administration state or unfinished handoff from changing the authorized plan during the longer wait.',
                ],
                [
                  'Use the revised departure time to determine the interval between observations',
                  'Observation needs follow the current clinical state and orders. A logistics estimate cannot establish that a reduced assessment schedule is appropriate.',
                ],
                [
                  'Maintain the prescribed blood-pressure, oxygenation and ventilation goals during the delay',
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
                  'Compare pressure, oxygenation and breathing findings with the written goals and prescribed support',
                  'This tests the physiologic-stability goal directly. It should include breathing assessment rather than treating saturation as a complete description of ventilation.',
                ],
                [
                  'Use the current symptom report to check whether medication and physiologic support tasks are complete',
                  'The patient may not recognize an order discrepancy or an early physiologic problem. Completion requires the relevant records and observations rather than silence.',
                ],
                [
                  'Reconcile the last apixaban dose, active hold, reversal orders and actual administration times',
                  'These records test medication continuity. A normal routine INR or improving nausea does not establish that the authorized pathway has been completed or conveyed.',
                ],
                [
                  'Use the earlier INR to check whether the anticoagulant hold still needs review',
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
                  'Resolve an uncertain medication instruction with the transport team when they arrive',
                  'An unreviewed or conflicting administration instruction can become an error during the delay. It needs clarification with the prescribing team before a dose is given or a handoff is treated as complete.',
                ],
                [
                  'Clarify a copied restart order, uncertain reversal dose or interrupted pathway with the prescriber and pharmacist before a dose or transfer',
                  'This contingency responds directly to a medication-continuity failure. It preserves authorized treatment without independently selecting a reversal agent or changing a dose.',
                ],
                [
                  'Reassess a new low pressure against the original readiness decision while awaiting transport',
                  'A new physiologic abnormality changes the current safety picture. The previous transport decision must be reconsidered rather than reused without assessment.',
                ],
                [
                  'Get immediate bedside review for pressure below the written goal, new hypoxemia or inadequate ventilation; support care under the prescribed pathway',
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
              '12:45: Elena is alert and breathing comfortably. Before analgesia, the team confirms which respiratory observations describe ventilation.',
            observations: [
              'Respirations are regular and unlabored at 16/min.',
              'SpO2 is 96% on room air.',
            ],
            prompt: 'When we discuss ventilation, what are we describing?',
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
              'The proportion of hemoglobin carrying oxygen',
              'That describes oxygen saturation rather than air movement. A satisfactory saturation does not independently establish adequate ventilation.',
            ],
            [
              'Movement of oxygen from the alveoli into blood',
              'This describes a treatment input. It does not show how effectively the patient moves air or eliminates carbon dioxide.',
            ],
            [
              'Blood flow through the pulmonary circulation',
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
              '12:47: Elena remains alert without respiratory compromise. The team confirms the naloxone rescue plan before opioid analgesia.',
            observations: [
              'No opioid has been administered yet.',
              'Naloxone is available through the institutional pathway if clinically indicated.',
            ],
            prompt: 'Which effect are we trying to reverse with naloxone?',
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
              'Reduced alertness from the traumatic contusion',
              'Naloxone does not remove contused tissue or reverse mass effect. Structural injury remains under assessment even when opioid effects are also possible.',
            ],
            [
              'Reduced alertness from a low glucose concentration',
              'Hypoglycemia requires its own evaluation and treatment pathway. Naloxone is not a replacement for checking a reversible metabolic mimic.',
            ],
            [
              'Opioid-related respiratory and central nervous system depression',
              'This is the target effect. Airway and ventilation support remain essential, and the response does not exclude another simultaneous cause of altered consciousness.',
            ],
            [
              'Shallow breathing caused by pain-related splinting',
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
              '12:50: Elena remains at baseline. During the analgesia review, the team discusses why breathing depth matters as well as rate.',
            observations: [
              'A patient can have breaths that are counted but unusually shallow.',
              'Carbon dioxide elimination depends on effective alveolar ventilation.',
            ],
            prompt:
              'Why would slower, shallower breathing allow her carbon dioxide to rise?',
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
              'Oxygen therapy reduces the amount of carbon dioxide carried in each breath',
              'Oxygen supplementation is not the primary mechanism of carbon dioxide removal. The relevant problem here is reduced effective ventilation.',
            ],
            [
              'The slower rate increases metabolic carbon dioxide production',
              'Carbon dioxide is produced by tissue metabolism and exhaled through ventilation. This explanation does not connect the shallow breaths to reduced elimination.',
            ],
            [
              'Shallow breaths increase the amount of carbon dioxide diffusing into the blood',
              'Carbon dioxide is generated in tissues and must be carried to ventilated alveoli for exhalation. The rise here reflects reduced clearance during shallow breathing, rather than a primary increase in diffusion into blood.',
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
              '12:52: Elena is unchanged. The team discusses how a response to naloxone would inform reassessment if respiratory depression occurred.',
            observations: [
              'A traumatic contusion is already documented.',
              'A medication effect and a structural injury affect different mechanisms.',
            ],
            prompt:
              'If her breathing improves with naloxone, what could we conclude?',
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
              'Medication-related sedation would become the main focus of subsequent neurologic observation',
              'An opioid response does not eliminate the documented injury or the need for ordered observations. Other contributors must still be assessed.',
            ],
            [
              'An opioid contribution would be supported, while other neurologic causes remain under assessment',
              'This matches what the response can show. Persistent or new focal findings would still need urgent investigation despite improved breathing.',
            ],
            [
              'Improved breathing would suggest the contusion is no longer affecting her examination',
              'Naloxone does not treat a contusion. Improvement in a respiratory mechanism cannot establish resolution of a structural lesion.',
            ],
            [
              'Persistent weakness would be more consistent with a residual medication effect',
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
            prompt:
              'Elena is difficult to keep awake and breathing shallowly. What should we initiate now?',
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
              'Repeat the bedside glucose, then decide whether respiratory assistance is needed',
              'A current glucose is already available and does not support hypoglycemia. Repeating it first would delay support for the demonstrated breathing problem.',
            ],
            [
              'Activate urgent bedside help and support airway and ventilation under the rescue pathway',
              'This applies the pathway to the current threat. The team can investigate medication and structural contributors while providing necessary respiratory support.',
            ],
            [
              'Apply oxygen and use the saturation response to decide whether ventilation support is needed',
              'Oxygenation support is useful but does not by itself establish adequate ventilation. The shallow slow pattern requires active reassessment and urgent support.',
            ],
            [
              'Complete the component neurologic examination, then start respiratory support',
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
              'Which TWO findings should we reassess and communicate while respiratory rescue continues?',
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
              'Saturation as the main measure of rescue success, with breathing depth reviewed afterward',
              'Oximetry remains part of rescue monitoring, but supplemental oxygen can improve saturation despite inadequate ventilation. It cannot be the main substitute for reassessing breathing depth, rate and consciousness while the new focal deficit is communicated separately.',
            ],
            [
              'Breathing depth, rate, consciousness and response to assisted ventilation',
              'These observations help judge the immediate respiratory support and possible opioid contribution. Saturation alone would leave important ventilation information missing.',
            ],
            [
              'The original CT as the leading explanation for the new weakness',
              'The earlier scan establishes known injury but does not characterize the new change. Its timing should be communicated without treating it as a current assessment.',
            ],
            [
              'Persistent rib pain as the main reason to repeat opioid analgesia',
              'Pain still matters, but additional opioid exposure requires reassessment after respiratory depression. A pain score alone cannot establish medication safety.',
            ],
            [
              'The new right-leg weakness compared with the earlier symmetric examination',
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
            'How does each finding help us separate an opioid effect from another neurologic problem?',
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
            prompt:
              'Her breathing improves, but the right leg remains weak. Which explanation best fits the combined response?',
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
              'Residual dysfunction from the earlier hypoxemia accounts for the weakness while ventilation recovers',
              'Earlier hypoxemia can affect cognition, but it does not adequately explain new unilateral weakness that persists after ventilation improves. A known contusion and new focal deficit still require urgent structural assessment rather than an assumed global recovery period.',
            ],
            [
              'The deterioration was medication related, with weakness expected to recover after the carbon dioxide normalizes',
              'The respiratory improvement supports that contribution, but persistent unilateral weakness remains unexplained. The available evidence does not support closing the structural assessment.',
            ],
            [
              'An opioid contribution has improved, while a separate focal process remains under urgent assessment',
              'This interpretation accounts for both the favorable ventilation response and the persistent asymmetry. Ongoing monitoring also anticipates recurrence of opioid effects.',
            ],
            [
              'A focal neurologic process accounts for the deterioration, making further medication-related surveillance a lower priority',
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
              'A colleague suggests stopping respiratory surveillance after naloxone. Which response best addresses the remaining risk?',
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
              'Continue the prescribed surveillance because respiratory depression can recur after the initial response',
              'This accounts for different drug durations and the recent rescue event. The observation plan should be individualized by the team rather than ended from one favorable measurement.',
            ],
            [
              'Shift observation toward pupils and limb movement because the remaining findings are neurologic',
              'Pupil checks do not detect recurrent hypoventilation reliably and do not replace the full neurologic examination. Both monitoring needs remain active.',
            ],
            [
              'Use saturation on the current oxygen therapy to guide whether further respiratory checks are needed',
              'Supplemental oxygen can preserve saturation despite inadequate ventilation. Rate, depth, effort and consciousness remain necessary parts of reassessment.',
            ],
            [
              'Reduce respiratory checks because the naloxone response has clarified the medication contribution',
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
            'Which conclusions fit both the respiratory improvement and the repeat CT findings?',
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
            'Build one focused handoff plan: the clinical priority, the observations that test it and the change that triggers immediate review.',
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
                  'Use the current respiratory recovery to reduce the medication-related details in handoff',
                  'An initial antagonist response does not establish that the opioid effect has ended. The receiving team still needs the recent event and the active surveillance plan.',
                ],
                [
                  'Track recurrence of respiratory depression while the team reviews further analgesia',
                  'This goal addresses the duration mismatch and recent need for rescue. Pain care remains important, but the next medicine plan needs the team’s review rather than automatic repetition.',
                ],
                [
                  'Manage the remaining unilateral weakness as part of the recovery from sedation',
                  'The new side-specific deficit is not adequately explained by generalized sedation. Its persistence with the enlarged contusion requires continued structural assessment.',
                ],
                [
                  'Track further changes in the focal findings and GCS components during the transition',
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
                  'Trend GCS components, pupils and right-versus-left leg movement against the current examination',
                  'These observations test neurologic progression. They do not establish adequate ventilation or remove the need for respiratory surveillance.',
                ],
                [
                  'Use saturation trends to assess whether the respiratory event is likely to recur',
                  'Supplemental oxygen can preserve saturation despite inadequate ventilation. Rate, depth, effort, consciousness and available ventilation measures remain necessary.',
                ],
                [
                  'Compare breathing depth, rate, effort, consciousness and available end-tidal CO2 with the post-rescue baseline',
                  'These findings test for respiratory recurrence. They complement rather than replace the component and focal examination required for the contusion.',
                ],
                [
                  'Use the initial CT report as the reference for judging the current leg weakness',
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
                  'Use improved pain control to guide when to step down the rescue observation pathway',
                  'Pain relief does not establish sustained ventilation or return of neurologic function. Observation changes require clinical reassessment and the authorized plan.',
                ],
                [
                  'Get immediate bedside help for recurrent slow or shallow breathing, supporting airway and ventilation under the rescue pathway',
                  'These findings directly challenge the respiratory goal even if saturation is temporarily maintained. The team determines further prescribed antagonist or other support.',
                ],
                [
                  'Seek renewed review if respiratory depression recurs alongside a pupil change',
                  'Either a respiratory decline or a new neurologic change can require immediate action. Requiring both creates an unjustified combined threshold that can miss deterioration.',
                ],
                [
                  'Request immediate reassessment of worsening focal weakness, a pupil change or a GCS component decline despite improved ventilation',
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
            'Assemble a transport proposal that includes the monitoring route, proof that it is ready and the reason to pause movement.',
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
                  'Request a clinician-approved direct respiratory-observation route with qualified rescue support',
                  'This can be a legitimate route when the responsible clinician explicitly accepts its limits and required capabilities. The nurse is not independently deciding that a required device is unnecessary.',
                ],
                [
                  'Proceed with saturation monitoring and arrange the additional ventilation monitoring at the destination',
                  'This would move the unresolved readiness question into the journey. Saturation alone does not supply the missing assessment of ventilation under supplemental oxygen.',
                ],
                [
                  'Obtain replacement capnography and request readiness review once its conditions are met',
                  'This route depends on actual device function, an informed escort and current clinical assessment. Ordering or locating equipment is not the same as verifying that it works.',
                ],
                [
                  'Use the post-naloxone recovery to guide whether additional predeparture monitoring is needed',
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
                  'Use the last pre-rescue respiratory rate as the reference for transport monitoring',
                  'The earlier rate describes a different clinical period and cannot establish current readiness or whether the promised monitoring capability is available.',
                ],
                [
                  'Verify a clinically consistent capnography waveform and brief the escort on current breathing and focal findings',
                  'This verifies the equipment-based route rather than merely assuming that a monitor in the room is functional. The patient’s current examination remains the handoff comparator.',
                ],
                [
                  'Confirm respiratory monitoring at the destination while the escort prepares departure',
                  'The transport interval is part of the plan. Destination capability does not establish that ventilation can be assessed and supported while moving.',
                ],
                [
                  'Verify the written alternative, the available qualified continuous observer and the specified airway-rescue support',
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
                  'Pause movement for immediate review if the required device or waveform fails, or breathing or neurologic findings worsen',
                  'This protects the equipment-based route’s stated requirement. Clinical decline still needs immediate support; a display problem should not silently remove a promised capability.',
                ],
                [
                  'Continue toward imaging if saturation remains acceptable while breathing becomes shallower',
                  'Saturation can remain acceptable with inadequate ventilation under oxygen. New shallow breathing changes the clinical state and requires immediate assessment rather than completion of the journey first.',
                ],
                [
                  'Pause movement for immediate review if approved continuous observation or rescue support cannot be maintained, or clinical findings worsen',
                  'This protects the approved alternative’s stated requirement. The plan must be reconsidered when its actual observation or rescue capability becomes unavailable.',
                ],
                [
                  'Complete the planned imaging sequence before escalating a new focal deficit or declining alertness',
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
