import type {
  CaseItem,
  CaseItemBase,
  CaseOption,
  ClinicalCase,
  PlanCaseItem,
  PlanLink,
  PlanSlot,
} from '../clinical-case-types'

type Choice = [text: string, rationale: string]
const options = (values: Choice[]): CaseOption[] =>
  values.map(([text, rationale], index) => ({
    id: 'abcd'[index]!,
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
  options: options(values),
})
const slot = (
  id: string,
  label: string,
  values: Choice[],
  rationale: string
): PlanSlot => ({
  id,
  label,
  options: options(values),
  accepted: ['a', 'b'],
  rationale,
})
/** Reorder and rekey once per authored item; accepted facts may be organized in several coherent ways. */
function construct(
  base: CaseItemBase,
  artifact: 'care-plan' | 'handoff',
  rawSlots: PlanSlot[],
  rawLinks: PlanLink[],
  rawExamples: string[][]
): PlanCaseItem {
  const seed = [...base.id].reduce(
    (sum, character) => sum + character.charCodeAt(0),
    0
  )
  const maps: Record<string, Record<string, string>> = {}
  const slots = rawSlots.map((part, index) => {
    const offset = (seed + index * 3) % part.options.length
    const ordered = [
      ...part.options.slice(offset),
      ...part.options.slice(0, offset),
    ]
    const ids = Object.fromEntries(
      ordered.map((choice, position) => [
        choice.id,
        String.fromCharCode(97 + position),
      ])
    )
    maps[part.id] = ids
    return {
      ...part,
      options: ordered.map((choice) => ({ ...choice, id: ids[choice.id]! })),
      accepted: part.accepted.map((id) => ids[id]!),
    }
  })
  return {
    ...base,
    artifact,
    format: 'plan',
    slots,
    links: rawLinks.map((link) => ({
      ...link,
      pairs: link.pairs.map(([left, right]): [string, string] => [
        maps[link.leftSlot]![left]!,
        maps[link.rightSlot]![right]!,
      ]),
    })),
    examples: rawExamples.map((example) =>
      example.map((entry) => {
        const [part, id] = entry.split(':')
        return `${part}:${maps[part!]![id!]}`
      })
    ),
  }
}
const pairedExamples = [
  ['action:a', 'monitor:a', 'escalation:a'],
  ['action:b', 'monitor:b', 'escalation:b'],
]
const handoffExamples = [
  ['situation:a', 'assessment:a', 'request:a'],
  ['situation:a', 'assessment:a', 'request:b'],
  ['situation:b', 'assessment:b', 'request:a'],
  ['situation:b', 'assessment:b', 'request:b'],
]
const requestPairs: [string, string][] = [
  ['a', 'a'],
  ['a', 'b'],
  ['b', 'a'],
  ['b', 'b'],
]

export const bloomStrokeCase: ClinicalCase = {
  id: 'case-room-stroke-uncertainty',
  revision: '2026-12-08.1-bloom',
  scoringModel: 'equal-decisions-v1',
  progression: 'blooms',
  title: 'Suspected stroke',
  topic: 'Disabling deficits, uncertain timelines and competing explanations',
  summary: 'Make time-sensitive decisions as symptoms change.',
  practiceCollectionId: 'neuro_template',
  studyTopicId: 'neurologic-trends',
  reviewStatus: 'draft',
  references: [
    {
      title:
        'AHA/ASA: 2026 guideline for early management of acute ischemic stroke',
      url: 'https://www.ahajournals.org/doi/10.1161/STR.0000000000000513',
    },
    {
      title:
        'American Heart Association: Top Things to Know, 2026 acute ischemic stroke guideline',
      url: 'https://professional.heart.org/en/science-news/2026-guideline-for-the-early-management-of-patients-with-acute-ischemic-stroke/top-things-to-know',
    },
  ],
  variants: [
    {
      id: 'v01',
      label: 'Improving symptoms with persistent disability',
      patient:
        'Jordan Ellis, 58, normally independent and attending a morning blood-pressure follow-up.',
      handoff:
        '09:00: Jordan is speaking normally, using both arms and walking independently during a routine visit. There are no current neurologic symptoms. The nurse reviews emergency recognition and the history needed if a sudden change occurs. Jordan’s partner is present and knows the usual baseline. Routine observations and care continue during this initial discussion.',
      items: [
        one(
          {
            id: 'bloom-stroke-v01-remember-lkw',
            bloomLevel: 'remember',
            skill: 'recognize_cues',
            objective: 'Recall what last-known-well time means.',
            update:
              '09:00: Jordan remains at the usual neurologic baseline. The nurse reviews how a future emergency history distinguishes a normal observation from symptom discovery.',
            observations: [
              'The partner can describe normal speech and movement.',
              'No new deficit is present.',
            ],
            prompt:
              'The stroke clinician asks for “last known well.” Which time are we reporting?',
            keyCues: [
              'The term refers to the observed baseline.',
              'Discovery of a problem may happen later.',
            ],
            reasoning:
              'The reference time is the latest time the person was known to be at the usual neurologic baseline. It is distinct from discovery, arrival or the time somebody called for help.',
            debrief:
              'Keep last known well, first observed symptoms and arrival as separate documented times.',
          },
          'c',
          [
            [
              '“The time Jordan arrives at the stroke-capable hospital.”',
              'Arrival is an important process time, but it does not identify when the neurologic baseline was last verified. Using arrival would erase the prehospital timeline.',
            ],
            [
              '“The time the partner first calls for emergency help.”',
              'The decision to seek help can follow symptom onset or discovery. It is not a substitute for the last observation of normal speech, movement and function.',
            ],
            [
              '“The latest time someone reliably observed Jordan at the usual neurologic baseline.”',
              'This is the relevant meaning of last known well. The observer, exact time and what was normal should be documented rather than replaced by an estimate based on arrival.',
            ],
            [
              '“The time the first scan documents an acute abnormality.”',
              'Imaging contributes to diagnosis and treatment selection, but it does not define the last observed normal state. A normal initial scan also cannot supply that missing history.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-stroke-v01-remember-ct',
            bloomLevel: 'remember',
            skill: 'recognize_cues',
            objective:
              'Recall the main early question answered by noncontrast head CT.',
            update:
              '09:02: Jordan remains well. The emergency-preparedness discussion distinguishes the initial head scan from later vascular or tissue imaging.',
            observations: [
              'No acute imaging has been ordered for this symptom-free visit.',
              'The question concerns the purpose of an initial emergency noncontrast scan.',
            ],
            prompt:
              'The team orders an initial noncontrast head CT. Which immediate question is it especially important to answer?',
            keyCues: [
              'The scan is noncontrast.',
              'The purpose is an initial emergency distinction.',
            ],
            reasoning:
              'Early noncontrast CT is important for identifying visible intracranial hemorrhage and other findings that affect urgent decisions. Absence of hemorrhage is not proof that ischemia is absent.',
            debrief:
              'Know the question a test answers before extending its result to a different clinical conclusion.',
          },
          'a',
          [
            [
              '“Is there visible intracranial bleeding?”',
              'Identifying hemorrhage is a central early purpose. A no-hemorrhage report supports the next stroke-team decisions but does not by itself establish eligibility or exclude ischemic injury.',
            ],
            [
              '“Does this scan exclude ischemia as the cause of the deficits?”',
              'Early ischemic changes may be absent or subtle. This wording asks the initial scan to exclude a process that can remain clinically important despite a no-hemorrhage result.',
            ],
            [
              '“Does the image establish that normal neurologic function has returned?”',
              'Functional recovery is established by the current examination and baseline comparison. A scan cannot substitute for language, strength and other bedside observations.',
            ],
            [
              '“Does the image settle whether a seizure caused the symptoms?”',
              'The scan can identify relevant structural findings but does not, by itself, settle whether a seizure caused the current symptoms. Clinical assessment and other investigations may be needed.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-stroke-v01-understand-function',
            bloomLevel: 'understand',
            skill: 'analyze_cues',
            objective:
              'Explain why improvement and absence of disability are different conclusions.',
            update:
              '09:05: Still symptom-free, Jordan asks whether an improving weakness would make a sudden speech problem unimportant.',
            observations: [
              'The discussion concerns a possible future emergency.',
              'Jordan’s work and daily activities require reliable communication and hand use.',
            ],
            prompt:
              'At rounds, someone asks why an improving weakness could still need urgent stroke assessment. Which explanation fits?',
            keyCues: [
              'Direction of change and remaining disability are different facts.',
              'Language and arm function affect meaningful activities.',
            ],
            reasoning:
              'An improving trend does not establish recovery of function. Persistent aphasia or weakness can still be disabling, and treatment decisions require assessment of the remaining deficit and the complete eligibility context.',
            debrief:
              'Describe both what improved and what the person still cannot do; neither description should replace the other.',
          },
          'b',
          [
            [
              '“The improvement favors a transient event, so we can judge urgency from the next examination.”',
              'The later classification depends on the full course and evaluation. Improvement alone does not establish that no deficit remains or that urgent assessment can stop.',
            ],
            [
              '“The deficit can improve yet still prevent essential communication or arm use.”',
              'This distinguishes trend from functional effect. An assessment should identify what remains disabling rather than equate some improvement with recovery.',
            ],
            [
              '“The pressure tells us more about the current disability than the remaining language findings.”',
              'Blood pressure affects management and risk, but it does not replace the examination or the patient’s functional context when deciding what a deficit means.',
            ],
            [
              '“The lower deficit score should now carry more weight than the original timeline.”',
              'The trend and original timing remain important even if a score falls. Discarding that history could obscure both the treatment window and the nature of the residual deficit.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-stroke-v01-understand-pressure',
            bloomLevel: 'understand',
            skill: 'analyze_cues',
            objective:
              'Explain why acute-stroke blood-pressure management depends on the treatment context.',
            update:
              '09:08: Jordan asks why an emergency stroke team might use a different blood-pressure plan from routine outpatient care.',
            observations: [
              'No emergency treatment is being given during this baseline visit.',
              'The nurse distinguishes long-term risk reduction from an acute, clinician-directed decision.',
            ],
            prompt:
              'Why does the team need a stroke-specific pressure plan rather than the usual outpatient target?',
            keyCues: [
              'Acute treatment and long-term prevention have different immediate goals.',
              'Reperfusion eligibility and perfusion risks affect the plan.',
            ],
            reasoning:
              'The acute plan balances eligibility and bleeding considerations with the risks of reducing perfusion. Targets, rate of change and medicines are clinician directed in the actual treatment context, rather than inferred from a general desire for a normal number.',
            debrief:
              'Apply the current stroke-specific order; do not convert an outpatient target into a universal rapid-lowering rule.',
          },
          'd',
          [
            [
              '“The arrival pressure helps us decide whether the main process is ischemic or hemorrhagic.”',
              'Pressure alone cannot classify the event. Imaging, examination and the clinical timeline answer different questions and guide the treatment context.',
            ],
            [
              '“Reaching the usual outpatient goal first gives the emergency assessment a safer starting point.”',
              'That creates an unsupported universal target and a sequential delay. Stroke assessment and the authorized pressure plan need coordinated, time-critical review.',
            ],
            [
              '“The high starting pressure provides enough reserve to use the routine lowering strategy.”',
              'High initial pressure does not make subsequent changes physiologically neutral. The clinical team must choose a context-specific plan and observe its response.',
            ],
            [
              '“The target and pace depend on the treatment being considered and the risks of changing cerebral perfusion.”',
              'This explains why the actual stroke-team order matters. A nursing plan includes reliable measurement, implementation of authorized treatment and reassessment rather than independent target selection.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-stroke-v01-apply-alert',
            bloomLevel: 'apply',
            skill: 'take_action',
            objective:
              'Apply the stroke pathway to a new focal deficit with a witnessed timeline.',
            update:
              '09:55 in the ED: Jordan’s partner last observed normal speech and arm use at 09:10. At 09:35 Jordan developed aphasia and right-arm weakness; emergency services activated the stroke pathway. The arm is moving somewhat better, but Jordan cannot reliably communicate basic needs.',
            observations: [
              'BP 212/118 mm Hg; HR 88/min; RR 18/min; SpO2 98% on room air.',
              'Bedside glucose is 118 mg/dL.',
              'The stroke clinician and urgent imaging pathway have been activated.',
            ],
            prompt:
              'Jordan arrives with improving arm movement but disabling aphasia. Which immediate nursing plan best fits the handoff?',
            keyCues: [
              'A new focal deficit and verified last known well are documented.',
              'Persistent aphasia remains functionally significant.',
              'Glucose does not support hypoglycemia as the explanation.',
            ],
            reasoning:
              'The present disability and time-linked focal findings support urgent stroke-team assessment. Improvement in arm movement does not justify routine observation while language function remains impaired.',
            debrief:
              'Communicate the actual timeline and remaining function while continuing the authorized emergency assessment.',
          },
          'b',
          [
            [
              '“Use the improving motor trend to choose the next observation interval, then update the team if it reverses.”',
              'The favorable trend does not resolve the disabling aphasia. Routine observation would reduce urgency without evidence that the current functional threat has ended.',
            ],
            [
              '“Keep the stroke team engaged now, verify the timeline and reassess the remaining deficits and vital signs.”',
              'This applies the active pathway to current verified findings. It preserves the information needed for time-sensitive decisions without independently selecting a reperfusion treatment.',
            ],
            [
              '“Repeat the glucose before imaging so we have a second check on a reversible cause.”',
              'A current value of 118 mg/dL does not support hypoglycemia. Repeating it may be needed if the condition changes, but should not become an unsupported barrier to the already activated assessment.',
            ],
            [
              '“Clarify the long-term pressure history first so the stroke team receives a more complete explanation.”',
              'Background history is useful, but current focal findings and exact times should reach the team immediately. The rest of the history can be obtained in parallel.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-stroke-v01-apply-parallel-review',
            bloomLevel: 'apply',
            skill: 'generate_solutions',
            objective:
              'Apply an eligibility-focused, parallel assessment plan without assuming what CT or improvement establishes.',
            update:
              '10:00: Noncontrast CT reports no intracranial hemorrhage. BP remains 212/118 mm Hg and aphasia persists. The stroke team requests repeat pressure measurement, a treatment-specific pressure order and verification of relevant medicines while eligibility is assessed.',
            observations: [
              'The right arm improves but is not back to baseline.',
              'A home medication list is available, but actual recent doses are being verified.',
              'No independent nursing order to lower pressure to a normal outpatient target is present.',
            ],
            prompt:
              'The team needs imaging, a current pressure assessment and recent-dose verification. Which workflow best keeps those decisions moving?',
            keyCues: [
              'CT excludes visible hemorrhage, not the clinical ischemic concern.',
              'Pressure and exposure information are part of eligibility review.',
              'Assessment remains time-critical.',
            ],
            reasoning:
              'Coordinate the requested pressure assessment, current examination and medication verification in parallel. Neither a normal-looking CT nor incomplete history alone authorizes cancellation or treatment.',
            debrief:
              'Resolve eligibility questions quickly with the responsible team while preserving the pace of the stroke pathway.',
          },
          'c',
          [
            [
              '“Use the next language reassessment to decide when to begin the pressure and medicine review.”',
              'That converts partial improvement into a reason to delay the information needed now. Persistent disabling symptoms remain time-sensitive during eligibility assessment.',
            ],
            [
              '“Use the no-hemorrhage report as the main clearance step and start preparing the thrombolytic dose.”',
              'A no-hemorrhage result is important, but eligibility also requires clinical and exposure assessment and an authorized treatment decision. The nursing workflow cannot infer that decision from CT alone.',
            ],
            [
              '“Verify pressure and actual recent doses in parallel with the examination and the stroke team’s pressure plan.”',
              'This meets the instructions and keeps the relevant processes concurrent. It addresses a potential treatment barrier without independently choosing a drug, target or eligibility conclusion.',
            ],
            [
              '“Finish reconciling the medication list, then report the repeated pressure and examination together.”',
              'The incomplete exposure history should be stated as a pending question, not used to withhold verified current observations. The team needs both streams as they become available.',
            ],
          ]
        ),
        {
          id: 'bloom-stroke-v01-analyze-evidence',
          bloomLevel: 'analyze',
          skill: 'analyze_cues',
          format: 'matrix',
          objective:
            'Separate timeline evidence, imaging meaning and current disability.',
          update:
            '10:05: Jordan names one object correctly but still cannot explain what happened or use the right hand normally. The team compares the current findings with the verified timeline and CT.',
          observations: [
            'The partner directly observed baseline function at 09:10 and deficits at 09:35.',
            'Noncontrast CT shows no hemorrhage.',
            'The current changes are improving but remain functionally important.',
          ],
          prompt:
            'How does each finding help the team judge Jordan’s acute neurologic change?',
          keyCues: [
            'The timeline has a named witness.',
            'The initial scan answers a specific question.',
            'The examination describes residual disability.',
          ],
          reasoning:
            'The facts contribute different information. Combining them should refine the assessment, not let one favorable fact cancel the urgency conveyed by another.',
          debrief:
            'Keep time, test purpose and current function visible as separate inputs to a single clinical decision.',
          columns: [
            {
              id: 'time',
              text: 'Shows when normal function was last observed',
            },
            {
              id: 'scan',
              text: 'Checks for bleeding; does not rule out ischemia',
            },
            {
              id: 'function',
              text: 'Shows what the patient still cannot do',
            },
          ],
          rows: [
            {
              id: 'witness',
              text: 'Normal at 09:10 and aphasic with arm weakness at 09:35, witnessed by the partner.',
              correct: 'time',
              rationale:
                'These observations anchor distinct last-known-well and symptom times. Neither ED arrival nor the CT time should replace this verified history.',
            },
            {
              id: 'ct',
              text: 'The initial noncontrast CT reports no intracranial hemorrhage.',
              correct: 'scan',
              rationale:
                'This narrows an important early distinction and informs treatment review. It does not establish that an early ischemic process is absent or that the symptoms are benign.',
            },
            {
              id: 'speech',
              text: 'Jordan still cannot communicate basic needs despite naming one object correctly.',
              correct: 'function',
              rationale:
                'Partial language improvement is not equivalent to functional recovery. The remaining disability matters even if some individual examination tasks improve.',
            },
          ],
        },
        one(
          {
            id: 'bloom-stroke-v01-analyze-priority',
            bloomLevel: 'analyze',
            skill: 'prioritize_hypotheses',
            objective:
              'Prioritize a dangerous working concern without treating high pressure or improvement as a complete explanation.',
            update:
              '10:10: Aphasia and right-arm weakness persist. Jordan has no current seizure or severe headache. The team is obtaining vascular imaging and reviewing the blood-pressure plan. The initial CT remains the only completed brain image.',
            observations: [
              'BP is still markedly elevated.',
              'Glucose remains normal.',
              'The verified focal onset and functional deficit remain established.',
            ],
            prompt:
              'Which clinical explanation should lead the team’s urgent assessment now?',
            keyCues: [
              'The deficit was sudden and focal.',
              'A no-hemorrhage CT does not exclude ischemia.',
              'High pressure can coexist with several acute neurologic processes.',
            ],
            reasoning:
              'A time-sensitive ischemic stroke remains a leading concern requiring urgent evaluation. The assessment should retain alternatives without using pressure or partial recovery to prematurely close the stroke pathway.',
            debrief:
              'Use the hypothesis that best explains the dangerous pattern and preserves necessary time-critical action, while naming what is not yet known.',
          },
          'a',
          [
            [
              '“An evolving ischemic process is still causing disability; we need urgent vascular and treatment-eligibility assessment.”',
              'This fits the abrupt focal pattern and residual functional deficit without claiming that ischemia has already been confirmed. It preserves the urgent work needed to establish the appropriate treatment.',
            ],
            [
              '“A pressure-related encephalopathy is the main explanation; the response to pressure reduction should lead the next assessment.”',
              'Marked pressure is important, but it does not establish that explanation or justify deferring the focal-stroke assessment. The specific pressure plan belongs to the clinical team.',
            ],
            [
              '“A resolving transient ischemic event fits best; the next motor examination should determine its significance.”',
              'That narrows the decision to one improving motor feature while ignoring persistent disabling language impairment. The whole current function and timeline remain relevant.',
            ],
            [
              '“An occult hemorrhagic process is the leading concern; repeating noncontrast CT should come before the vascular assessment.”',
              'The team may order additional imaging for a specific reason, but inventing a mandatory repeat-scan sequence would postpone vascular and eligibility assessment without evidence that it is the next required step.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-stroke-v01-evaluate-handoff',
            bloomLevel: 'evaluate',
            skill: 'evaluate_outcomes',
            objective:
              'Critique a management conclusion that overweights improvement and a no-hemorrhage scan.',
            update:
              '10:15: A proposed handoff says, “The scan is normal and the arm is better, so the event is resolving and urgency can be reduced.” Jordan still cannot communicate needs independently. The stroke clinician has not completed the treatment decision.',
            observations: [
              'The actual CT report states no hemorrhage, rather than no stroke.',
              'The partner confirms the remaining language problem is new.',
              'Pressure and recent-dose verification remain under active review.',
            ],
            prompt:
              'Which response best corrects the proposed handoff while preserving what actually improved?',
            keyCues: [
              'The handoff extends CT beyond its stated meaning.',
              'It substitutes a favorable motor trend for the remaining language disability.',
            ],
            reasoning:
              'Evaluate the conclusion against what each source can establish. The weak inference is not that improvement is irrelevant, but that improvement and absence of hemorrhage prove a non-disabling, low-urgency event.',
            debrief:
              'A strong critique identifies which inference fails and replaces it with a clinically actionable, appropriately uncertain conclusion.',
          },
          'd',
          [
            [
              '“Keep the lower urgency but add the exact pressure and glucose so the receiver can reassess the risk.”',
              'Adding accurate measurements does not repair the conclusion that the remaining deficit is non-disabling. The core problem is how the scan and improvement were interpreted.',
            ],
            [
              '“Say no hemorrhage was seen, and use the improving arm to choose the next observation interval.”',
              'That corrects one test description while preserving the same functional omission. The persisting aphasia still requires the time-critical stroke-team decision.',
            ],
            [
              '“Keep it urgent and describe the CT as confirming ischemic stroke, while recording the motor improvement.”',
              'This preserves urgency by making a different unsupported imaging claim. The initial no-hemorrhage report does not by itself prove a completed infarct.',
            ],
            [
              '“No hemorrhage was seen and the arm improved, but the aphasia remains disabling and the eligibility assessment is still urgent.”',
              'This preserves the favorable information without drawing conclusions it cannot support. It directs attention to current disability and the still-pending authorized treatment decision.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-stroke-v01-evaluate-risk-benefit',
            bloomLevel: 'evaluate',
            skill: 'evaluate_outcomes',
            objective:
              'Judge a proposed next decision against residual disability, pressure response and unresolved exposure information.',
            update:
              '10:20: After clinician-directed treatment, repeat BP is 198/110 mm Hg. The right arm can lift against gravity but drifts. Jordan’s language is better than at arrival but still prevents reliable communication. The recent-dose history has not yet been fully verified.',
            observations: [
              'Initial BP was 212/118; the team is following a treatment-specific pressure order.',
              'The witnessed last-known-well and symptom times are unchanged.',
              'The no-hemorrhage CT remains one part of the eligibility review.',
            ],
            prompt:
              'The team is weighing treatment benefit against the remaining uncertainties. Which next plan is most defensible?',
            keyCues: [
              'The remaining deficit is functionally disabling.',
              'Pressure has changed but the specific eligibility review is incomplete.',
              'Unknown exposure should be resolved rather than assumed absent or present.',
            ],
            reasoning:
              'The treatment decision must integrate current disability, timing, imaging, pressure and exposure. A better score or a single repeated pressure cannot substitute for the stroke clinician’s eligibility and risk-benefit judgment.',
            debrief:
              'Communicate what changed and what remains unresolved so benefit and risk can be assessed promptly rather than converted into a blanket treatment or exclusion rule.',
          },
          'b',
          [
            [
              '“Follow the language trajectory first; reassess reperfusion once the improvement has either finished or plateaued.”',
              'Waiting for the natural course can remove time from a potentially useful treatment decision. The residual disability already needs assessment, and improvement alone does not settle the benefit-risk balance.',
            ],
            [
              '“Continue the stroke clinician’s review of disability, pressure and actual drug exposure while the ordered vascular assessment proceeds.”',
              'This keeps benefit and risk in the same time-critical decision. It neither treats all improving deficits as ineligible nor authorizes treatment before the required clinical review.',
            ],
            [
              '“The falling pressure and no-hemorrhage scan provide the main clearance; reconcile the uncertain recent doses afterward.”',
              'The new findings are useful, but they do not replace exposure verification or the authorized eligibility decision. Deferring a relevant uncertainty does not make it irrelevant.',
            ],
            [
              '“The arrival pressure is the deciding risk, so move away from reperfusion despite the current pressure-management plan.”',
              'Arrival pressure is a clinical consideration, not a nursing authority for a permanent blanket exclusion. The responsible team must evaluate the current pressure course and the complete treatment context.',
            ],
          ]
        ),
        construct(
          {
            id: 'bloom-stroke-v01-create-care',
            bloomLevel: 'create',
            skill: 'generate_solutions',
            objective:
              'Construct a coordinated imaging and observation plan that remains feasible while pressure is actively managed.',
            update:
              '10:25: CTA is ordered. The stroke clinician permits immediate monitored movement if the prepared escort can maintain the specified neurologic and pressure observations; otherwise Jordan remains at the bedside while the team completes the short readiness review and prepares the same urgent imaging pathway. Neither route waits for spontaneous symptom resolution or a perfect noncritical history.',
            observations: [
              'Disabling aphasia and arm drift persist.',
              'Pressure treatment and repeat measurement remain clinician directed.',
              'The journey and the bedside interval both require real observation capability.',
            ],
            prompt:
              'Which imaging-readiness plan should we take forward, including observation and the response to a new change?',
            keyCues: [
              'Vascular assessment remains urgent.',
              'Pressure and neurologic observations must continue during the actual pathway.',
              'A resource gap changes the route, not the need for assessment.',
            ],
            reasoning:
              'Plan the action, observation interval and response to change together. A monitoring statement that applies only at the other location can leave the active pressure intervention or neurologic trend unobserved.',
            debrief:
              'Supported plan construction tests whether the selected components form a workable clinical pathway, rather than whether one prewritten whole plan was recognized.',
          },
          'care-plan',
          [
            slot(
              'action',
              'Imaging route',
              [
                [
                  '“Proceed with the ordered CTA using the prepared monitored escort while the pressure plan and stroke assessment continue.”',
                  'This is permitted when the journey can maintain the specified observation and rescue capability. Imaging does not replace the active pressure and clinical assessment.',
                ],
                [
                  '“Keep Jordan here for the brief clinician-directed readiness check while we prepare urgent CTA and maintain the pressure plan.”',
                  'This is the permitted alternative when immediate monitored movement is not yet feasible. It is a brief readiness process, not an open-ended wait for symptoms or routine history completion.',
                ],
                [
                  '“Complete pressure treatment to the usual outpatient target, then arrange the ordered CTA.”',
                  'The case supplies a treatment-specific acute plan, not a universal normal-pressure prerequisite. This proposal adds an unsupported sequential delay to urgent imaging.',
                ],
                [
                  '“The arm is improving; complete recent-dose verification first, then arrange the later imaging slot.”',
                  'Residual disabling aphasia and the witnessed acute timeline remain important. A favorable motor trend and incomplete secondary history do not authorize a routine imaging delay.',
                ],
              ],
              'Both authorized pathways preserve urgency; the chosen plan must also cover its actual observation interval.'
            ),
            slot(
              'monitor',
              'Examination and pressure',
              [
                [
                  '“Document the current deficits and pressure, continue the specified checks during CTA and hand over the latest trend.”',
                  'This covers the movement interval while treatment and clinical uncertainty remain active. A check only after arrival would miss changes during transit.',
                ],
                [
                  '“Continue the ordered bedside neuro and pressure checks, record the treatment response and reassess readiness promptly.”',
                  'This covers the temporary bedside interval and preserves the need to reassess whether the prepared imaging pathway is now feasible.',
                ],
                [
                  '“Use the continuous saturation trend to judge stability during the interval before the next neurologic and pressure check.”',
                  'Normal oxygen saturation does not measure language, arm function or the pressure response. It cannot replace the specified observations during either pathway.',
                ],
                [
                  '“Send the first pressure and examination as the handoff baseline, then update the later changes after the scan.”',
                  'A baseline is useful only when accompanied by the current trend. Omitting later changes conceals rather than clarifies the patient’s present condition.',
                ],
              ],
              'Surveillance must cover the selected period of movement or bedside pressure reassessment.'
            ),
            slot(
              'escalation',
              'Response to a new change',
              [
                [
                  '“Before movement, confirm how the escort will respond to neurologic decline or a pressure-treatment problem during the journey.”',
                  'The moving pathway needs an executable response outside the bedside setting. Naming that capability is part of readiness, not a reason to abandon time-critical imaging.',
                ],
                [
                  '“During readiness review, get immediate stroke-clinician reassessment for worsening function or an unexpected pressure response and update the route.”',
                  'The waiting pathway must act on new findings rather than let a logistical review become an unobserved delay. The responsible clinician adjusts the treatment or movement decision.',
                ],
                [
                  '“Plan the next escalation around the post-scan review of persistent aphasia and any confirmed infarct.”',
                  'Current clinical deterioration and pressure problems can require action before a definitive image. The response cannot depend on confirmation of a later diagnosis.',
                ],
                [
                  '“Use the improving arm score to judge whether a pressure change needs discussion before the next planned handoff.”',
                  'The arm score does not define the significance of the pressure response or the persisting aphasia. The team needs relevant current findings when they occur.',
                ],
              ],
              'The clinical response must be possible during the interval created by the selected action.'
            ),
          ],
          [
            {
              id: 'capability',
              label:
                'Observation capability covers the selected pressure and imaging interval',
              leftSlot: 'action',
              rightSlot: 'monitor',
              pairs: [
                ['a', 'a'],
                ['b', 'b'],
              ],
              rationale:
                'Active pressure management and persistent disabling deficits require their specified checks during the actual interval. A bedside-only checkpoint leaves transit uncovered, while a transit-only plan leaves a patient awaiting readiness unobserved.',
            },
            {
              id: 'response',
              label:
                'The urgent response can be delivered where deterioration occurs',
              leftSlot: 'action',
              rightSlot: 'escalation',
              pairs: [
                ['a', 'a'],
                ['b', 'b'],
              ],
              rationale:
                'A new decline must reach the responsible clinician with an immediate response capability in the current setting. The presence of normal oxygenation or an improving arm does not remove that requirement.',
            },
          ],
          pairedExamples
        ),
        construct(
          {
            id: 'bloom-stroke-v01-create-handoff',
            bloomLevel: 'create',
            skill: 'generate_solutions',
            objective:
              'Construct a truthful, complete stroke handoff with a closed-loop request under unresolved eligibility.',
            update:
              '10:30: A receiving stroke clinician requests a concise handoff. The latest BP is 198/110 after the arrival value of 212/118. Jordan still has disabling aphasia and right-arm drift; glucose was 118 mg/dL and noncontrast CT showed no hemorrhage. CTA and recent-dose verification remain pending. The partner confirms normal function at 09:10 and deficits at 09:35.',
            observations: [
              'The handoff must distinguish verified facts, test meaning and pending decisions.',
              'Either organization below can be coherent if the complete artifact preserves the timeline, disability, pressure, imaging meaning and next responsibility.',
              'No thrombolytic has been independently selected by the nurse.',
            ],
            prompt:
              'What complete handoff and next-step request should we give the receiving stroke clinician?',
            keyCues: [
              'Verified last known well and symptom time are different from arrival.',
              'Improvement has not removed disability.',
              'Pressure, CT meaning and pending questions remain relevant.',
            ],
            reasoning:
              'Create a complete communication artifact rather than choose a single ideal sentence. Truthful components can be combined in several ways, but a complete handoff still needs both the time/function picture and the pressure/imaging/exposure context.',
            debrief:
              'Close the loop by identifying who will review the pending questions, confirming what was heard and retaining responsibility until the handoff is accepted.',
          },
          'handoff',
          [
            slot(
              'situation',
              'Opening summary',
              [
                [
                  '“Jordan was normal at 09:10 and aphasic with right-arm weakness at 09:35; aphasia and drift remain disabling despite improvement.”',
                  'This accurately opens with timeline and function. The completed artifact still needs pressure, imaging meaning and the unresolved exposure/vascular questions.',
                ],
                [
                  '“Jordan still has disabling aphasia and drift. BP fell from 212/118 to 198/110, glucose is 118 and CT showed no hemorrhage; CTA and recent-dose checks are pending.”',
                  'This accurately opens with current clinical and investigation context. It must be complemented by the verified last-known-well and symptom times rather than using arrival as onset.',
                ],
                [
                  '“The episode began on arrival at 09:55; the improved arm suggests the remaining event is non-disabling.”',
                  'Arrival is not the witnessed clinical onset, and the residual language deficit remains disabling. Both errors could materially distort the time-sensitive assessment.',
                ],
                [
                  '“The initial CT confirms an ischemic infarct; the next step is treatment once the pressure reaches normal.”',
                  'The supplied report is no hemorrhage rather than a confirmed infarct, and treatment eligibility is not a nurse-created normal-pressure rule. This summary overstates two conclusions.',
                ],
              ],
              'A valid opening can emphasize timeline or current context, but it must remain truthful and be completed by the complementary information.'
            ),
            slot(
              'assessment',
              'Assessment and context',
              [
                [
                  '“BP was 212/118 and is now 198/110; glucose is 118. CT showed no hemorrhage but does not exclude ischemia. The deficit remains disabling; CTA and actual-dose checks are unresolved.”',
                  'This adds the pressure, test meaning and unresolved clinical questions needed after a timeline-focused opening. It does not treat the no-hemorrhage scan as a complete diagnosis or authorization.',
                ],
                [
                  '“The partner verifies normal function at 09:10 and focal symptoms at 09:35. The remaining aphasia and drift still need urgent eligibility assessment.”',
                  'This adds the exact verified timeline after a current-context opening. It preserves urgency without claiming that the remaining treatment questions have already been answered.',
                ],
                [
                  '“The improvement shifts the treatment-window discussion toward the latest examination rather than the initial timeline.”',
                  'The latest examination describes current function, not the start of the event. A favorable trend does not replace the verified timeline or settle eligibility.',
                ],
                [
                  '“The high arrival pressure favors a hypertensive cause; with no hemorrhage seen, the vascular assessment can follow that explanation.”',
                  'Pressure and CT contribute important information but cannot support that causal closure. A focal ischemic process and treatment-specific pressure questions remain under urgent assessment.',
                ],
              ],
              'The assessment should complete the facts and explain their limits, not repeat one reassuring source as the conclusion.'
            ),
            slot(
              'request',
              'Request and responsibility',
              [
                [
                  '“Please confirm urgent review of disability, the pressure order, CTA and actual recent doses; read back the times and identify who will review each pending result.”',
                  'This is a complete request with a check on the received facts and explicit responsibility for the unresolved work. It does not independently prescribe or assume eligibility.',
                ],
                [
                  '“Please continue the accepted pathway, confirm the receiving clinician and read back the deficits and times, with named responsibility for exposure, CTA and pressure decisions.”',
                  'This provides the same essential closed loop in a different wording. It is compatible with either complete, truthful organization of the preceding clinical information.',
                ],
                [
                  '“Please take over once medication reconciliation is complete; for now, describe the event as resolving because the arm has improved.”',
                  'That delays accepted clinical responsibility while using partial improvement as an unsupported resolution label. The current verified facts and pending questions should be handed over now.',
                ],
                [
                  '“Please proceed with reperfusion once the next pressure falls, and add the remaining history afterward.”',
                  'The request bypasses a clinician’s complete eligibility and risk-benefit decision. A pressure change alone cannot settle the remaining clinical and exposure questions.',
                ],
              ],
              'Either accepted request closes the information loop and keeps treatment selection with the responsible stroke team.'
            ),
          ],
          [
            {
              id: 'coverage',
              label:
                'The assembled handoff contains both timeline/function and pressure/imaging context',
              leftSlot: 'situation',
              rightSlot: 'assessment',
              pairs: [
                ['a', 'a'],
                ['b', 'b'],
              ],
              rationale:
                'A timeline-focused opening needs the pressure and imaging context; a current-context opening needs the exact witnessed times. Repeating either truthful half can still omit information essential to the eligibility decision.',
            },
            {
              id: 'closed-loop',
              label:
                'The request preserves urgency and assigns the unresolved clinical decisions',
              leftSlot: 'assessment',
              rightSlot: 'request',
              pairs: requestPairs,
              rationale:
                'Both accepted requests are compatible with either truthful assessment wording. Different organization is not an error when the complete handoff retains the critical facts and explicitly assigns the next review.',
            },
          ],
          handoffExamples
        ),
      ],
    },
    {
      id: 'v02',
      label: 'Wake-up deficits with a witnessed seizure',
      patient:
        'Amari Cole, 67, normally independent and observed overnight for atrial fibrillation and medication review.',
      handoff:
        '22:30: Amari is alert, converses normally and moves both arms and legs symmetrically on the observation ward. There is no current neurologic deficit. A home list includes apixaban, but actual recent use is not yet verified; the planned medication review has not treated an old list as proof of administration. Routine observation and medication verification continue overnight.',
      items: [
        one(
          {
            id: 'bloom-stroke-v02-remember-administration',
            bloomLevel: 'remember',
            skill: 'recognize_cues',
            objective:
              'Recall the difference between a prescribed medicine and actual exposure.',
            update:
              '22:30: Amari is at baseline while the nurse reviews the unresolved home-medication history.',
            observations: [
              'An apixaban entry appears on a home list.',
              'The time and date of the last actual dose are not verified.',
            ],
            prompt:
              'The team asks whether Amari actually took apixaban recently. Which information answers that question most directly?',
            keyCues: [
              'An order and an administration are different records.',
              'The relevant history includes a dose and time.',
            ],
            reasoning:
              'A prescription or old bottle indicates a medicine to investigate, but actual recent administration is a separate fact. A reliable dose-and-time history is the relevant exposure evidence.',
            debrief:
              'Document both what is prescribed and what is verified as taken; do not silently turn one into the other.',
          },
          'a',
          [
            [
              '“A reliable source confirms the last dose and its actual date and time.”',
              'This directly addresses exposure. The source of verification still matters, but it supplies information that a prescription entry or container alone cannot establish.',
            ],
            [
              '“Apixaban appears on the previously recorded home medication list.”',
              'The entry is a prompt for reconciliation, not proof that a recent dose was taken. Prescriptions can be changed or interrupted without every list being updated.',
            ],
            [
              '“The overnight bag contains an apixaban bottle with Amari’s name.”',
              'The container helps identify the product and history to clarify. It does not by itself establish whether the contents were used recently or when a dose was taken.',
            ],
            [
              '“The routine coagulation result is within the laboratory range.”',
              'A routine result is not an administration record and may not reliably exclude a relevant direct oral anticoagulant effect. It cannot establish an actual last-dose time.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-stroke-v02-remember-focal',
            bloomLevel: 'remember',
            skill: 'recognize_cues',
            objective:
              'Recall the meaning of a lateralized neurologic deficit.',
            update:
              '22:35: Amari remains at baseline. The nurse reviews the terms used to compare the two sides of a later examination.',
            observations: [
              'Current arm and leg movement are symmetric.',
              'Speech is clear and orientation is unchanged.',
            ],
            prompt:
              'Which bedside finding would we describe to the team as a lateralized neurologic deficit?',
            keyCues: [
              'Lateralized refers to a side-specific finding.',
              'Global tiredness is a different type of observation.',
            ],
            reasoning:
              'A side-specific difference in strength or attention provides focal information. It is distinct from a general reduction in alertness, although both can coexist during an acute illness.',
            debrief:
              'Use precise side-specific descriptions so another examiner can reproduce and compare the finding.',
          },
          'c',
          [
            [
              '“Alertness is reduced throughout the interaction.”',
              'This is an important global observation but does not describe a deficit localized to one side. The full examination should look for side-specific differences as well.',
            ],
            [
              '“Amari reports marked fatigue after a poor night’s sleep.”',
              'Fatigue can affect performance, but this description does not identify one side as different. It is not an equivalent substitute for a lateralized motor or attention finding.',
            ],
            [
              '“The left arm is newly weaker than the right.”',
              'This is a side-specific deficit. Its cause requires assessment, but the observation is more precise than a general statement that the patient is weak.',
            ],
            [
              '“There is a new headache without a side-specific examination change.”',
              'Headache contributes to assessment but does not, as described here, establish a lateralized deficit. Symptoms and examination findings should be reported separately.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-stroke-v02-understand-seizure',
            bloomLevel: 'understand',
            skill: 'analyze_cues',
            objective:
              'Explain why a possible postictal deficit does not establish a single cause.',
            update:
              '22:40: During review of emergency recognition, the nurse considers why a future witnessed seizure would not make a new focal deficit self-explanatory. Amari has no current seizure or deficit.',
            observations: [
              'A seizure can be followed by altered function.',
              'An acute brain process can also be associated with a seizure.',
            ],
            prompt:
              'How should the witnessed seizure affect our discussion of a possible acute stroke?',
            keyCues: [
              'Temporal association is not proof of one exclusive cause.',
              'Persistent focal findings need clinical interpretation.',
            ],
            reasoning:
              'Seizure-related effects can resemble an acute focal neurologic event, and a seizure can coexist with a structural or vascular problem. The examination, timing and imaging must establish what remains concerning.',
            debrief:
              'Keep competing explanations active until the evidence supports the next decision; do not make one plausible contributor an exclusion rule.',
          },
          'd',
          [
            [
              '“The seizure makes a postictal deficit the leading explanation until we see the recovery pattern.”',
              'That turns a plausible explanation into a time-based diagnosis without evaluating current focal findings or relevant imaging. Persistent deficits still need urgent assessment in an acute event.',
            ],
            [
              '“The seizure makes the later glucose less useful, so we should set that result aside.”',
              'Glucose remains a useful assessment for a potentially reversible contributor. The seizure history does not make a current measurement irrelevant.',
            ],
            [
              '“The seizure explains the deficit better than a later vessel finding would.”',
              'A vascular finding must be interpreted with the clinical pattern and timing. The seizure does not establish that it is unrelated to the event.',
            ],
            [
              '“A postictal deficit and an acute vascular process may coexist; we need the timeline and examination.”',
              'This preserves a clinically useful differential. It supports urgent evaluation of persistent focal findings without claiming that seizure and ischemia are either proven or mutually exclusive.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-stroke-v02-understand-unknown-time',
            bloomLevel: 'understand',
            skill: 'analyze_cues',
            objective:
              'Explain the role of specialist imaging-based assessment when onset is unknown.',
            update:
              '22:45: Amari remains at baseline. The nurse reviews why a problem first noticed after sleep can have a different timeline from the time it is discovered.',
            observations: [
              'The last observed baseline and discovery may be separated by hours.',
              'Current treatment pathways may use selected advanced imaging and specialist review.',
            ],
            prompt:
              'Amari was found with deficits on waking. How should we describe the uncertain onset to the stroke team?',
            keyCues: [
              'Unknown onset is genuine uncertainty.',
              'Treatment selection can depend on more than the discovery clock time.',
            ],
            reasoning:
              'Unknown onset changes how the stroke team assesses eligibility; it does not authorize inventing a witnessed time or declaring that no acute pathway is relevant. Selected imaging and the complete clinical context may inform the decision.',
            debrief:
              'Preserve uncertainty accurately so the responsible team can use the appropriate assessment pathway.',
          },
          'b',
          [
            [
              '“Use discovery as onset if the initial CT does not show hemorrhage.”',
              'A no-hemorrhage scan cannot reconstruct an unwitnessed symptom onset. Replacing the timeline with discovery would misstate the evidence available for treatment review.',
            ],
            [
              '“Report last known well and discovery separately; the team may use selected imaging to assess treatment options.”',
              'This is the useful consequence of the uncertainty. It preserves the actual timeline and the need for prompt specialist assessment without asserting automatic eligibility.',
            ],
            [
              '“Use the current improving examination as the main reference rather than the earlier last known well.”',
              'Improvement does not restore the missing onset history or eliminate the value of a verified earlier baseline. Both trend and timing remain relevant.',
            ],
            [
              '“Treat vascular imaging as a routine next step because the onset was not witnessed.”',
              'That creates an unjustified reduction in urgency. Persistent disabling findings still need the clinical and imaging assessment appropriate to the actual situation.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-stroke-v02-apply-wake-up',
            bloomLevel: 'apply',
            skill: 'take_action',
            objective:
              'Apply the acute pathway to a new wake-up deficit without waiting for a complete explanation.',
            update:
              '06:45: The nurse finds new left facial weakness, left-arm weakness and inattention to the left side. The stroke pathway is activated immediately. The last verified normal examination was 23:00. At 06:50 a witnessed 45-second left facial/arm seizure occurs; the bedside team provides seizure and airway care. It has stopped and Amari is breathing adequately.',
            observations: [
              'BP 188/100 mm Hg; pulse 110/min and irregular; RR 20/min; SpO2 97%.',
              'Hospital glucose is 104 mg/dL.',
              'Left-sided deficits remain after the observed seizure ends.',
            ],
            prompt:
              'The weakness persists after the seizure. Which immediate nursing plan best supports the stroke team?',
            keyCues: [
              'The deficit was discovered before the witnessed seizure.',
              'A prior normal time is verified but onset during sleep is unknown.',
              'Persistent focal findings remain after immediate seizure care.',
            ],
            reasoning:
              'Continue urgent stroke and clinical assessment while communicating the seizure sequence. The seizure needs its own care but does not establish why the focal findings first appeared.',
            debrief:
              'Treat immediate threats and communicate the exact event sequence without letting one event cancel investigation of another.',
          },
          'c',
          [
            [
              '“Use the next postictal reassessment before updating the stroke team about the remaining weakness.”',
              'There is no established explanation for the preceding focal deficit. Waiting for an assumed recovery could delay a time-critical assessment that is already activated.',
            ],
            [
              '“Use the 06:50 seizure as the onset time for this neurologic episode.”',
              'The focal findings were already present at 06:45, and their onset during sleep is unknown. The seizure time should be recorded accurately without replacing the earlier timeline.',
            ],
            [
              '“Continue urgent assessment and serial examination, with last normal, discovery and seizure reported as separate times.”',
              'This preserves the actual sequence and supports parallel evaluation after immediate seizure/airway care. It does not independently assign a cause or select treatment.',
            ],
            [
              '“The normal glucose shifts the remaining weakness toward a nonvascular explanation.”',
              'Normal glucose does not support hypoglycemia, but excluding one contributor does not establish a nonvascular diagnosis. The lateralized deficit remains clinically important.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-stroke-v02-apply-documentation',
            bloomLevel: 'apply',
            skill: 'generate_solutions',
            objective:
              'Apply a verification workflow to unknown timing and unresolved anticoagulant exposure.',
            update:
              '07:10: Noncontrast CT shows no hemorrhage. Amari is more alert, but left-arm weakness and neglect persist. A relative brings an apixaban bottle but cannot verify whether any recent dose was taken. Pharmacy reconciliation and vascular imaging are underway.',
            observations: [
              'Last normal is verified at 23:00; discovery was 06:45 and the seizure at 06:50.',
              'The current medication uncertainty is about actual exposure, not the identity of the bottle.',
              'No clinician has made a definitive reperfusion decision.',
            ],
            prompt:
              'Which documentation and verification plan gives the team a usable account without delaying current care?',
            keyCues: [
              'Three distinct event times are available.',
              'A bottle does not establish a last administered dose.',
              'Current deficits persist despite greater alertness.',
            ],
            reasoning:
              'Document what is known and explicitly assign the missing history to a parallel verification process. Neither a guessed dose nor a guessed onset can make the eligibility review safer.',
            debrief:
              'A precise uncertainty statement is clinically useful information; it is preferable to an unsupported affirmative or negative history.',
          },
          'a',
          [
            [
              '“Record the verified times and deficits, mark recent apixaban use as unverified and continue checking it alongside urgent imaging.”',
              'This makes the available evidence and the missing facts visible to the responsible team. It does not let medication uncertainty replace the rest of the time-critical assessment.',
            ],
            [
              '“Record no recent anticoagulant use unless we can confirm a dose before the handoff.”',
              'An unconfirmed exposure is not a verified negative history. That entry could remove an important question from the eligibility review before it has been resolved.',
            ],
            [
              '“Use the labeled morning schedule as the likely dose time and ask the receiver to verify it.”',
              'A label indicates a prescribed schedule rather than actual administration. Inventing a recent dose may misdirect treatment review just as much as inventing its absence.',
            ],
            [
              '“Record 06:45 as onset and prioritize the advanced scan before checking the recent doses.”',
              'Discovery is not witnessed onset during sleep. Both the timeline and relevant exposure should be verified in parallel rather than converted into a more convenient but inaccurate history.',
            ],
          ]
        ),
        {
          id: 'bloom-stroke-v02-analyze-uncertainties',
          bloomLevel: 'analyze',
          skill: 'analyze_cues',
          format: 'matrix',
          objective:
            'Distinguish competing causal evidence from information needed for eligibility.',
          update:
            '07:15: The stroke clinician reviews the record while imaging continues. The left-sided examination remains abnormal despite improved alertness. The home dose history is still unresolved.',
          observations: [
            'The seizure was witnessed after focal deficits had already been discovered.',
            'CT shows no hemorrhage.',
            'The last actual apixaban dose is not verified.',
          ],
          prompt:
            'How does each piece of information change the team’s assessment of Amari’s persistent deficit?',
          keyCues: [
            'A seizure may contribute without explaining the preceding deficit.',
            'Initial imaging and drug history answer different questions.',
          ],
          reasoning:
            'Separate what bears on cause, what narrows an imaging distinction and what remains an eligibility question. Treating all uncertainty as one undifferentiated problem can cause unnecessary delay or false reassurance.',
          debrief:
            'Name the question each fact answers, and the question it cannot answer.',
          columns: [
            {
              id: 'cause',
              text: 'May help explain the deficit; compare it with when focal symptoms began',
            },
            {
              id: 'scan',
              text: 'Checks for bleeding; does not rule out ischemia',
            },
            {
              id: 'exposure',
              text: 'Leaves an important recent-dose question unanswered',
            },
          ],
          rows: [
            {
              id: 'seizure',
              text: 'A brief witnessed seizure occurred after the focal deficit was discovered.',
              correct: 'cause',
              rationale:
                'The seizure is clinically relevant, but its sequence does not establish that it caused the earlier discovered weakness. A vascular process and seizure-related effects can coexist.',
            },
            {
              id: 'ct',
              text: 'The noncontrast CT report states no hemorrhage.',
              correct: 'scan',
              rationale:
                'This is useful early imaging information, but it does not close the assessment of persistent focal deficits or establish that a postictal explanation is sufficient.',
            },
            {
              id: 'medicine',
              text: 'An apixaban bottle is present but the last actual dose is not confirmed.',
              correct: 'exposure',
              rationale:
                'The bottle identifies a medicine to investigate. The actual exposure must be clarified for the authorized treatment review rather than presumed absent or prescribed exactly as labeled.',
            },
          ],
        },
        one(
          {
            id: 'bloom-stroke-v02-analyze-occlusion',
            bloomLevel: 'analyze',
            skill: 'prioritize_hypotheses',
            objective:
              'Integrate a vessel finding with persistent focal deficits and a competing seizure explanation.',
            update:
              '07:20: CTA identifies a proximal right middle cerebral artery occlusion. Amari is more alert but still ignores the left side and cannot use the left arm normally. No further seizure has been observed. The stroke team is considering advanced imaging and endovascular-capable care.',
            observations: [
              'The clinical side and vessel finding are concordant.',
              'The wake-up onset remains uncertain.',
              'Recent anticoagulant exposure is still being verified.',
            ],
            prompt:
              'Which clinical explanation best fits the occlusion, persistent deficit and seizure timeline?',
            keyCues: [
              'A relevant large-vessel occlusion is now identified.',
              'The current focal deficit remains disabling.',
              'The seizure and timing questions are still clinically relevant.',
            ],
            reasoning:
              'The vessel finding and persistent lateralized deficit make a time-sensitive vascular problem central to the next assessment. Seizure-related effects may contribute, but they do not explain away the vascular evidence.',
            debrief:
              'Update the working concern when new evidence arrives without pretending that every uncertainty has been resolved.',
          },
          'd',
          [
            [
              '“Postictal dysfunction best explains the weakness; the vessel finding can be assessed after recovery.”',
              'This treats the seizure as the organizing explanation despite concordant current vascular and focal evidence. Waiting for recovery would not address the urgent assessment of the occlusion.',
            ],
            [
              '“A completed overnight ischemic event best fits; uncertain onset makes further selection imaging less urgent.”',
              'Unknown onset changes selection and imaging questions rather than automatically making the event complete or the assessment routine. The responsible stroke team must evaluate the current evidence.',
            ],
            [
              '“An anticoagulant-related hemorrhagic process remains the leading explanation despite the first CT.”',
              'Anticoagulant exposure matters to review, but it does not establish a hemorrhage that the supplied scan did not show. This model also fails to integrate the concordant arterial occlusion.',
            ],
            [
              '“A disabling ischemic event with large-vessel occlusion leads the concern, while we assess seizure effects and eligibility in parallel.”',
              'This accounts for the new imaging and persistent examination without using either the seizure or unknown onset as a blanket exclusion. The specialists determine treatment from the complete context.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-stroke-v02-evaluate-closure',
            bloomLevel: 'evaluate',
            skill: 'evaluate_outcomes',
            objective:
              'Critique a causal conclusion that could delay the response to concordant vascular evidence.',
            update:
              '07:25: A colleague proposes, “The seizure explains the weakness, so complete the EEG and medicine history before discussing the occlusion with the receiving stroke service.” The deficits remain disabling and the receiving service can review the current imaging now.',
            observations: [
              'The focal deficit was discovered before the witnessed seizure.',
              'The right MCA occlusion is concordant with the left-sided neurologic findings.',
              'No additional seizure is occurring at this assessment.',
            ],
            prompt:
              'The proposal is to complete EEG before discussing the occlusion with the stroke service. Which response best addresses that sequence?',
            keyCues: [
              'The seizure is a contributor to evaluate, not proof of an exclusive cause.',
              'Current occlusion information can be communicated immediately.',
              'Pending tests and history do not invalidate known urgent evidence.',
            ],
            reasoning:
              'A reasonable alternative explanation should be tested against the entire sequence. The proposed serial workflow postpones an actionable vascular assessment even though the unresolved work can proceed concurrently.',
            debrief:
              'Critique the inference and the resulting delay directly rather than try to assign a single label to the reasoning error.',
          },
          'b',
          [
            [
              '“Complete EEG first; the witnessed seizure is the stronger explanation for the remaining weakness.”',
              'That imposes a false ranking between complementary evidence sources. The clinical and vascular findings remain urgent and can be communicated while seizure evaluation continues.',
            ],
            [
              '“Discuss the occlusion and disabling deficit with the stroke service now while seizure and dose checks continue.”',
              'This corrects both the exclusive causal claim and the unnecessary sequence. It preserves current seizure safety without delaying review of the time-sensitive vascular concern.',
            ],
            [
              '“Verify the last apixaban dose first so the receiving service has a settled eligibility history.”',
              'Actual exposure matters to treatment selection, but it does not prevent communicating verified current deficits and imaging. The receiving service needs the uncertainty explicitly stated now.',
            ],
            [
              '“Use the improving alertness to guide the next reassessment, then discuss the occlusion once the motor deficit is stable.”',
              'Improved alertness does not establish a non-disabling or completed event. The continuing neglect and arm dysfunction remain important to the urgent specialist decision.',
            ],
          ]
        ),
        one(
          {
            id: 'bloom-stroke-v02-evaluate-handoff',
            bloomLevel: 'evaluate',
            skill: 'evaluate_outcomes',
            objective:
              'Judge competing handoffs for factual precision, clinical urgency and honest uncertainty.',
            update:
              '07:30: BP is 184/98 mm Hg and glucose remains 104 mg/dL. Amari has no active seizure but still has left neglect and arm weakness. The receiving stroke clinician requests a current summary for imaging-based treatment selection.',
            observations: [
              'Verified last normal was 23:00, not 06:45.',
              'No-hemorrhage CT and right MCA occlusion are distinct imaging findings.',
              'The actual recent apixaban dose remains unverified.',
            ],
            prompt:
              'Which handoff gives the receiving stroke clinician the clearest account for the next decision?',
            keyCues: [
              'The timeline must distinguish last normal from discovery.',
              'The seizure sequence and current disability matter.',
              'A prescription history is not verified exposure.',
            ],
            reasoning:
              'Evaluate the quality of a handoff by its fidelity to the actual evidence. A shorter, falsely precise story can be less useful than a concise account that names both the urgent findings and the unresolved questions.',
            debrief:
              'Useful uncertainty is specific: what is unknown, why it matters and who is resolving it.',
          },
          'c',
          [
            [
              '“Wake-up onset at 06:45, improving weakness after seizure, normal CT and apixaban on the list; advise the observation plan while we verify the dose.”',
              'This makes discovery into onset, extends no hemorrhage into normal CT and reduces urgency despite disabling focal and vascular findings. It also overstates the exposure evidence.',
            ],
            [
              '“Last normal 23:00, right MCA occlusion and left weakness; apixaban is listed, so please confirm whether acute treatment is excluded.”',
              'Some important facts are correct, but the request predetermines exclusion from an unverified prescription history and omits the seizure sequence and selected imaging-based review.',
            ],
            [
              '“Last normal 23:00, deficits discovered 06:45, seizure 06:50. Left neglect and arm weakness persist; BP 184/98, glucose 104, no hemorrhage on CT, right MCA occlusion and recent apixaban use unverified.”',
              'This distinguishes the verified sequence, present disability, relevant physiologic and imaging data and the unresolved exposure. It supports an urgent specialist decision without inventing eligibility or exclusion.',
            ],
            [
              '“Persistent left weakness and right MCA occlusion after seizure; the no-hemorrhage scan and normal glucose support proceeding to treatment before clarifying the dose.”',
              'The current evidence supports urgent review, but it does not authorize bypassing the responsible team’s complete selection and safety assessment. A handoff should not independently choose the treatment.',
            ],
          ]
        ),
        construct(
          {
            id: 'bloom-stroke-v02-create-care',
            bloomLevel: 'create',
            skill: 'generate_solutions',
            objective:
              'Construct a feasible imaging or transfer pathway while preserving seizure and stroke surveillance.',
            update:
              '07:35: The stroke clinician offers two system-approved pathways for urgent advanced selection: local perfusion imaging with a prepared monitored team, or direct accepted monitored transfer to the comprehensive stroke center for its immediate assessment. The clinician will finalize the route from actual readiness and transit time. Medication verification proceeds alongside either route.',
            observations: [
              'Persistent neglect and arm dysfunction remain disabling.',
              'The right MCA occlusion is known; onset and recent apixaban exposure are not fully resolved.',
              'No active seizure is occurring, but recurrence and neurologic deterioration need a response plan.',
            ],
            prompt:
              'Which complete plan should we take forward for the approved imaging or transfer route?',
            keyCues: [
              'The selection route is specialist directed and time-sensitive.',
              'An imaging task must not conceal a gap in clinical surveillance.',
              'A seizure recurrence can coexist with the vascular problem.',
            ],
            reasoning:
              'A valid proposal connects the system route to the observations and immediate help actually available throughout that route. It does not require a perfect exposure history before communicating known urgent evidence.',
            debrief:
              'Adapt a time-critical plan to real capability while retaining the actual uncertainty and the need for the authorized selection decision.',
          },
          'care-plan',
          [
            slot(
              'action',
              'Approved assessment route',
              [
                [
                  '“Prepare the approved local perfusion study with monitoring, current deficits communicated and medicine verification continuing.”',
                  'This is an approved route when its actual readiness supports timely selection. It preserves current clinical information and parallel exposure work rather than delaying one for the other.',
                ],
                [
                  '“Prepare the accepted monitored transfer with current images, exact event times and the unresolved dose history sent to the center.”',
                  'The alternative can preserve timely specialist assessment when actual system readiness favors transfer. The nursing proposal does not independently choose a reperfusion procedure.',
                ],
                [
                  '“Complete EEG and the recent-dose review first so either imaging route starts with a clearer explanation.”',
                  'The case does not make those pending tasks prerequisites for preparing and communicating the urgent selection pathway. A serial wait would not address the known disabling vascular concern.',
                ],
                [
                  '“Use a next-day imaging plan because this is a wake-up event without a witnessed onset.”',
                  'Unknown onset requires the appropriate selection assessment rather than a blanket reduction in urgency. Current focal findings and the arterial occlusion remain actionable information.',
                ],
              ],
              'Either system-approved proposal can be coherent when its actual capability and timing are confirmed by the responsible team.'
            ),
            slot(
              'monitor',
              'Observation during the route',
              [
                [
                  '“Document the current side-specific examination and vital signs, with a capable observer and seizure-response access during local imaging.”',
                  'The local study still needs clinical surveillance. Imaging staff and equipment do not substitute for a plan to detect a new deficit, breathing change or recurrent seizure during the procedure.',
                ],
                [
                  '“Assign transport-capable observation, verify seizure-response resources and confirm the examination and imaging handoff at arrival.”',
                  'The accepted transfer must cover the journey and reception, not only the destination’s capabilities. This supports recognition and communication of change while exposure questions remain pending.',
                ],
                [
                  '“Use the improving alertness as the main interval trend until the new scan supplies the next assessment point.”',
                  'Alertness is useful but incomplete. Neglect, side-specific movement, physiologic observations and a recurrence response remain relevant during either active route.',
                ],
                [
                  '“Send the original baseline, with the receiving clinician to reconcile current deficits against the new imaging.”',
                  'The baseline is important alongside the current examination. Imaging does not replace a side-specific current functional account or show every change occurring during transport or the study.',
                ],
              ],
              'The selected route must retain clinically capable observation, including the interval away from the ward.'
            ),
            slot(
              'escalation',
              'Response during the route',
              [
                [
                  '“For new deficits, seizure or breathing change during local imaging, activate the agreed onsite response and notify the stroke clinician.”',
                  'This gives the local pathway a usable response to the patient’s actual competing risks. It avoids treating completion of imaging as a prerequisite for managing a new clinical event.',
                ],
                [
                  '“Before departure, agree the escort response and receiving-clinician contact for seizure or clinical decline; reassess readiness if either occurs.”',
                  'This makes the transfer pathway clinically operational. A destination telephone number alone would not provide immediate help during the journey.',
                ],
                [
                  '“Use the known seizure as the explanation for another weakness episode while reviewing whether new imaging changes that view.”',
                  'A new clinical change requires reassessment, and a no-hemorrhage history cannot establish a postictal cause. This threshold could miss important vascular or other deterioration.',
                ],
                [
                  '“Clarify the medicine history and eligibility implications of a new seizure before requesting another bedside assessment.”',
                  'Immediate seizure and airway care do not depend on completing the exposure history. Eligibility review and response to a new event should occur in parallel through the responsible team.',
                ],
              ],
              'The contingency must be immediately executable where the patient will actually be.'
            ),
          ],
          [
            {
              id: 'capability',
              label:
                'The chosen route retains observation and seizure-response capability',
              leftSlot: 'action',
              rightSlot: 'monitor',
              pairs: [
                ['a', 'a'],
                ['b', 'b'],
              ],
              rationale:
                'A local-study observer and an equipped transport process cover different clinical intervals. The plan must not omit the active study or journey while persistent deficits and seizure recurrence remain concerns.',
            },
            {
              id: 'response',
              label: 'The route has an immediate clinical-response pathway',
              leftSlot: 'action',
              rightSlot: 'escalation',
              pairs: [
                ['a', 'a'],
                ['b', 'b'],
              ],
              rationale:
                'Onsite help during a study cannot be assumed to be available during transit, and a transport response cannot cover a patient still in the scanner. The response must fit actual capability, not a future destination.',
            },
          ],
          pairedExamples
        ),
        construct(
          {
            id: 'bloom-stroke-v02-create-handoff',
            bloomLevel: 'create',
            skill: 'generate_solutions',
            objective:
              'Construct a complete uncertainty-preserving handoff with closed-loop ownership of pending selection information.',
            update:
              '07:40: The receiving stroke clinician is ready for the handoff while route preparation continues. Amari remains more alert than during the seizure but has disabling left neglect and arm weakness. Current BP is 184/98, glucose 104. Last normal was 23:00; deficits were discovered at 06:45 and a seizure occurred at 06:50. CT showed no hemorrhage and CTA a proximal right MCA occlusion. Recent apixaban exposure remains unverified.',
            observations: [
              'The final artifact must include the verified timeline, seizure sequence, current deficits, physiologic and imaging facts, exposure uncertainty and who will complete the pending work.',
              'Several truthful wordings are acceptable; omitting a critical fact is a different issue from choosing a different order of presentation.',
            ],
            prompt:
              'What complete handoff and accepted next-step request should we give the receiving team?',
            keyCues: [
              'Discovery is not a witnessed onset.',
              'The seizure does not remove the concordant vascular concern.',
              'The receiving clinician needs both verified data and explicit unresolved questions.',
            ],
            reasoning:
              'Create a communication artifact that is concise without being falsely certain. Its components must collectively retain all critical facts, while the request closes the loop on the imaging-based selection and medicine verification.',
            debrief:
              'A handoff can be organized in more than one way. Judge completeness, factual fidelity and next responsibility rather than a single prescribed sentence.',
          },
          'handoff',
          [
            slot(
              'situation',
              'Opening summary',
              [
                [
                  '“Amari was last normal at 23:00, left deficits were found at 06:45 and seizure occurred at 06:50. Left neglect and arm weakness remain disabling despite greater alertness.”',
                  'This preserves the exact sequence and current function. It needs the complementary imaging, physiologic and exposure information to form a complete handoff.',
                ],
                [
                  '“Amari has disabling left neglect and weakness, BP 184/98 and glucose 104; CT showed no hemorrhage and CTA a right MCA occlusion. Recent apixaban use is unverified.”',
                  'This accurately opens with current clinical and investigation context. The full handoff still needs the verified last-normal, discovery and seizure times.',
                ],
                [
                  '“The stroke started with the seizure at 06:50; symptoms have improved since, and apixaban is on the home list.”',
                  'The focal deficit was already discovered before that seizure and onset during sleep is unknown. A home prescription also does not establish actual recent exposure.',
                ],
                [
                  '“The deficit is postictal, with an incidental MCA occlusion after a normal CT.”',
                  'This supplies a causal certainty the current evidence does not establish and misstates a no-hemorrhage report as normal CT. Persistent concordant focal and vascular findings remain important.',
                ],
              ],
              'Either factual organization can be completed by the complementary assessment; neither should invent onset or exposure.'
            ),
            slot(
              'assessment',
              'Assessment and context',
              [
                [
                  '“BP is 184/98 and glucose 104. No hemorrhage was seen, but the occlusion and persistent deficit remain urgent; seizure effects may coexist, and the last apixaban dose is unverified.”',
                  'This provides the current physiologic, imaging and exposure context after a timeline-focused opening. It does not declare a single cause or an automatic treatment decision.',
                ],
                [
                  '“Last normal was verified at 23:00, discovery at 06:45 and seizure at 06:50. Onset during sleep is unknown; seizure effects do not settle the persistent one-sided deficit.”',
                  'This supplies the exact sequence after a current-context opening and states why the seizure should not close the vascular assessment. It preserves genuine onset uncertainty.',
                ],
                [
                  '“Use 06:45 as onset because the earlier normal examination is outside the usual early window.”',
                  'An inconvenient interval does not justify changing a verified history. The team needs the actual last-normal and discovery times to use the appropriate selection pathway.',
                ],
                [
                  '“The apixaban bottle and seizure shift the balance away from urgent reperfusion assessment despite the occlusion.”',
                  'The bottle does not establish actual dose timing, and the seizure does not establish an exclusive cause. Those questions belong in the prompt specialist review rather than a blanket nursing exclusion.',
                ],
              ],
              'The assessment must complete the record and clarify uncertainty rather than turn it into a convenient categorical answer.'
            ),
            slot(
              'request',
              'Request and responsibility',
              [
                [
                  '“Please confirm urgent review of the occlusion and disability, read back the event times and identify who will complete imaging selection and actual-dose checks.”',
                  'This requests the appropriate authorized decision while checking receipt of critical facts and assigning the unresolved work. It does not independently select or exclude a therapy.',
                ],
                [
                  '“Continue the accepted pathway; confirm the receiving clinician, read back deficits and times and assign the remaining imaging, pressure and medicine questions.”',
                  'This is an alternative complete closed-loop request. It is compatible with either truthful clinical organization when the rest of the handoff contains the required facts.',
                ],
                [
                  '“Please accept the handoff after our local seizure assessment settles the main explanation for the deficit.”',
                  'This asks for causal certainty before transfer of actionable information and responsibility. The current findings can support an urgent accepted review while those questions remain under assessment.',
                ],
                [
                  '“Proceed with the selected reperfusion treatment from the current images, with the dose history to follow afterward.”',
                  'Urgent review is warranted, but the handoff cannot bypass the responsible team’s selection and safety assessment or independently make an unresolved treatment decision.',
                ],
              ],
              'Either accepted request retains urgency, confirms receipt and assigns the remaining decisions to the responsible clinical team.'
            ),
          ],
          [
            {
              id: 'coverage',
              label:
                'The handoff contains both the exact event sequence and the current imaging/physiologic context',
              leftSlot: 'situation',
              rightSlot: 'assessment',
              pairs: [
                ['a', 'a'],
                ['b', 'b'],
              ],
              rationale:
                'A truthful time summary still needs the current scan, pressure, glucose and exposure context. A truthful current-state summary still needs the exact last-normal, discovery and seizure sequence. Repeating the same half can leave the artifact clinically incomplete.',
            },
            {
              id: 'closed-loop',
              label:
                'The request assigns urgent review without inventing eligibility or exclusion',
              leftSlot: 'assessment',
              rightSlot: 'request',
              pairs: requestPairs,
              rationale:
                'Both accepted requests can follow either complete, truthful organization. Alternative wording is not penalized when it preserves urgency, read-back and explicit responsibility for unresolved selection information.',
            },
          ],
          handoffExamples
        ),
      ],
    },
  ],
}
