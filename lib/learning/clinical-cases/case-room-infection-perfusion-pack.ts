import type { BloomLevel } from '../blooms-taxonomy'
import type {
  CaseItem,
  CaseItemBase,
  ClinicalCase,
  PlanCaseItem,
  PlanLink,
  PlanSlot,
} from '../clinical-case-types'
import type { PillarId } from '../pillars'
import { single, matrix, slot, type ChoiceText } from '../bloom-case-authoring'

// Original cases informed by a bounded review of the private RR material.
// Historical test-bank keys are not treated as current clinical guidance.
const base = (
  id: string,
  level: BloomLevel,
  skill: PillarId,
  update: string,
  observations: string[],
  prompt: string,
  reasoning: string,
  debrief: string
): CaseItemBase => ({
  id,
  bloomLevel: level,
  skill,
  update,
  observations,
  prompt,
  keyCues: observations,
  reasoning,
  debrief,
  objective: debrief,
})
const choice = (b: CaseItemBase, values: ChoiceText[]): CaseItem =>
  single(b, 0, values)
const roles = (
  b: CaseItemBase,
  labels: [string, string, string],
  rows: [string, number, string][]
): CaseItem =>
  matrix(
    b,
    labels.map((text, i) => ({ id: `c${i}`, text })),
    rows.map(([text, correct, rationale], i) => ({
      id: `r${i}`,
      text,
      correct: `c${correct}`,
      rationale,
    }))
  )

/** Re-key the complete rubric along with each option; clinical relationships survive reordering. */
function assembled(
  b: CaseItemBase,
  artifact: 'care-plan' | 'handoff',
  parts: PlanSlot[],
  links: PlanLink[],
  examples: string[][]
): PlanCaseItem {
  const seed = [...b.id].reduce((n, c) => n + c.charCodeAt(0), 0)
  const maps: Record<string, Record<string, string>> = {}
  const slots = parts.map((part, i) => {
    const shift = (seed + i) % part.options.length
    const ordered = part.options.map(
      (_, n) => part.options[(n + shift) % part.options.length]!
    )
    const map = Object.fromEntries(ordered.map((v, n) => [v.id, 'abcd'[n]!]))
    maps[part.id] = map
    return {
      ...part,
      options: ordered.map((v) => ({ ...v, id: map[v.id]! })),
      accepted: part.accepted.map((v) => map[v]!),
    }
  })
  return {
    ...b,
    format: 'plan',
    artifact,
    slots,
    links: links.map((l) => ({
      ...l,
      pairs: l.pairs.map(([a, c]): [string, string] => [
        maps[l.leftSlot]![a]!,
        maps[l.rightSlot]![c]!,
      ]),
    })),
    examples: examples.map((e) =>
      e.map((v) => {
        const [part, id] = v.split(':')
        return `${part}:${maps[part!]![id!]}`
      })
    ),
  }
}
type PlanPart = { label: string; choices: ChoiceText[]; why: string }
function build(
  b: CaseItemBase,
  artifact: 'care-plan' | 'handoff',
  parts: [PlanPart, PlanPart, PlanPart]
): CaseItem {
  const ids =
    artifact === 'handoff'
      ? ['situation', 'assessment', 'request']
      : ['action', 'monitor', 'escalation']
  const slots = parts.map((p, i) =>
    slot(ids[i]!, p.label, p.choices, ['a', 'b'], p.why)
  )
  // Accepted expressions carry the same essential clinical facts and can be
  // combined freely. No separate link credit is awarded for those same facts.
  return assembled(
    b,
    artifact,
    slots,
    [],
    [ids.map((id) => `${id}:a`), ids.map((id) => `${id}:b`)]
  )
}

const feverYoung: CaseItem[] = [
  choice(
    base(
      'bloom-fever-v01-r1',
      'remember',
      'recognize_cues',
      '08:00: Avery, 27, is alert during a supervised prebrief. No acute symptoms are present. The nurse reviews how to assess a later report of headache.',
      [
        'Usual migraine history',
        'Current conversation and movement are normal',
      ],
      'Which observation describes level of consciousness?',
      'Alertness and the ability to attend and respond describe consciousness. Pain intensity is important but does not measure cerebral function.',
      'Distinguish the neurologic baseline from the symptom report.'
    ),
    [
      [
        'Whether Avery stays awake, follows commands and answers appropriately.',
        'These observations establish arousal and response before a possible change.',
      ],
      [
        'Whether the headache is on one side or both sides.',
        'Pain location characterizes the headache rather than consciousness.',
      ],
      [
        'Whether the neck is comfortable during movement.',
        'Neck symptoms may inform the cause but do not establish alertness.',
      ],
      [
        'Whether an earlier migraine improved with analgesia.',
        'A previous response does not describe current cerebral function.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v01-r2',
      'remember',
      'recognize_cues',
      '08:10: The prebrief continues while Avery remains well. The nurse reviews what a bedside glucose test can establish during an acute neurologic assessment.',
      [
        'Capillary glucose is measured at the time of symptoms',
        'No emergency is present in this prebrief',
      ],
      'What immediately treatable problem can a low bedside glucose identify?',
      'Insufficient circulating glucose can reduce the brain’s available energy and produce confusion or focal-appearing symptoms. A current measurement helps identify this reversible contributor.',
      'Recall a reversible cause without treating the test as a complete neurologic assessment.'
    ),
    [
      [
        'Hypoglycemia contributing to impaired brain function.',
        'A low current glucose can identify an urgent, treatable metabolic cause.',
      ],
      [
        'A sodium disturbance contributing to reduced responsiveness.',
        'Electrolyte assessment may identify this competing metabolic cause, but bedside glucose does not measure sodium.',
      ],
      [
        'Accumulation of a sedating medicine during the illness.',
        'Medication reconciliation and clinical assessment address this cause; a glucose measurement does not establish drug exposure.',
      ],
      [
        'A postictal reduction in responsiveness after an unwitnessed seizure.',
        'Glucose may identify a seizure contributor, but it does not establish that the current change is a postictal state.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v01-u1',
      'understand',
      'analyze_cues',
      '09:00: Avery develops a new diffuse headache, fever and neck discomfort. The triage nurse has begun urgent assessment and requested clinical review.',
      [
        'Temperature 38.8°C',
        'Headache differs from usual migraine',
        'New light sensitivity',
      ],
      'Why does the combination require more concern than the migraine history alone?',
      'Inflammation of the meninges can produce fever, headache and sensitivity to movement or light. The new combination suggests a time-sensitive secondary cause; the history of migraine does not account for infection findings.',
      'Connect the new symptom pattern to a possible mechanism rather than accepting a familiar diagnosis.'
    ),
    [
      [
        'Fever with a changed headache pattern raises concern for an inflammatory or infectious process.',
        'This integrates the new findings without claiming that meningitis is already confirmed.',
      ],
      [
        'Light sensitivity is more specific for migraine than infection in this setting.',
        'Light sensitivity can occur in both; the fever and changed pattern remain unexplained.',
      ],
      [
        'The prior migraine response makes recurrence the most useful working explanation.',
        'Earlier treatment response is weaker evidence than the current different illness pattern.',
      ],
      [
        'Neck discomfort identifies dehydration as the main cause of the headache.',
        'Dehydration may coexist, but it does not adequately explain this complete pattern.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v01-u2',
      'understand',
      'analyze_cues',
      '09:05: Avery has no visible rash and can still answer questions. Urgent medical assessment continues.',
      ['Fever and neck discomfort persist', 'No rash is seen'],
      'What does the absence of a rash mean for the current concern?',
      'A rash may be absent in meningitis and early meningococcal disease. Infection can affect the meninges before a characteristic skin finding appears, so the current syndrome still needs prompt assessment.',
      'Recognize that an absent supporting sign does not exclude a dangerous diagnosis.'
    ),
    [
      [
        'It does not exclude meningitis or remove the need for urgent assessment.',
        'The neurologic and infectious findings retain their significance without a rash.',
      ],
      [
        'It favors postponing infection-focused assessment until the next observations.',
        'Waiting for a rash can delay assessment of an already concerning illness.',
      ],
      [
        'It makes an uncomplicated viral headache the most secure explanation.',
        'An absent rash does not establish an alternative cause.',
      ],
      [
        'It means a meningeal infection is unlikely unless blood pressure falls.',
        'Meningitis does not require shock or a rash to be clinically important.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v01-a1',
      'apply',
      'take_action',
      '09:15: While the clinician is on the way, Avery becomes difficult to keep awake. The bedside nurse is present and repeats the assessment.',
      [
        'GCS falls from 15 to 12',
        'RR 26/min',
        'BP 104/66',
        'Glucose 112 mg/dL',
      ],
      'Which action is most appropriate now?',
      'Falling arousal signals worsening cerebral function and can threaten airway protection. Emergency reassessment and assistance take priority while current observations are communicated; normal glucose does not explain away the decline.',
      'Respond to a worsening patient while diagnostic assessment continues.'
    ),
    [
      [
        'Activate the urgent deterioration response, reassess airway and breathing, and report the GCS trend.',
        'This addresses immediate safety and supplies time-linked evidence to the responding team.',
      ],
      [
        'Repeat the pain score after prescribed analgesia before changing the response.',
        'Pain reassessment matters, but it should not delay escalation of falling consciousness.',
      ],
      [
        'Arrange routine transport for the planned lumbar puncture as the next priority.',
        'A declining patient needs stabilization and review of procedural safety first.',
      ],
      [
        'Obtain a more detailed migraine medication history before contacting the team again.',
        'Medication history can be gathered alongside care, but the new GCS decline requires action now.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v01-a2',
      'apply',
      'prioritize_hypotheses',
      '09:20: The team suspects bacterial meningitis. Blood cultures have been collected. Lumbar puncture is delayed because Avery needs airway reassessment. Prescribed IV antibiotics are ready.',
      [
        'Cultures already obtained',
        'LP cannot safely begin now',
        'Time-sensitive antimicrobial prescription',
      ],
      'Which nursing action best supports the treatment plan?',
      'Antibiotics reduce ongoing bacterial growth and inflammatory injury. Cerebrospinal fluid testing is valuable, but an unsafe or delayed lumbar puncture should not postpone time-sensitive prescribed treatment.',
      'Sequence investigations around stabilization and timely treatment.'
    ),
    [
      [
        'Administer the prescribed antibiotics promptly while the team stabilizes Avery and revises the LP plan.',
        'The diagnostic delay is not a reason to delay the ready antimicrobial treatment.',
      ],
      [
        'Keep the antibiotic ready until an LP specimen has been obtained.',
        'That order of events would create a clinically important treatment delay here.',
      ],
      [
        'Repeat blood cultures before giving the antibiotic because consciousness has changed.',
        'Required cultures are already collected; repeat sampling should not replace the urgent treatment step.',
      ],
      [
        'Request the initial blood culture result before releasing the first antibiotic dose.',
        'Culture results take time and are not needed before empiric prescribed therapy in suspected bacterial meningitis.',
      ],
    ]
  ),
  roles(
    base(
      'bloom-fever-v01-an1',
      'analyze',
      'analyze_cues',
      '09:25: The team compares current findings with information collected earlier. Stabilization and treatment continue.',
      [
        'GCS 12 now, 15 at 09:00',
        'Glucose 112 mg/dL now',
        'Migraine diagnosis from last year',
      ],
      'Determine how each finding contributes to clinical judgment about Avery’s deterioration.',
      'The falling GCS is direct evidence of current decline. Current normal glucose makes hypoglycemia less likely; the migraine history provides context but cannot account for the new febrile deterioration.',
      'Separate evidence of deterioration, an alternative-cause check and background history.'
    ),
    [
      'Supports current neurologic deterioration',
      'Helps exclude an alternative cause',
      'Provides historical context',
    ],
    [
      [
        'GCS fell from 15 to 12 during this assessment.',
        0,
        'A measured decline in arousal is current evidence requiring an urgent response.',
      ],
      [
        'Bedside glucose is 112 mg/dL during the change.',
        1,
        'This helps exclude hypoglycemia specifically, not every metabolic or neurologic cause.',
      ],
      [
        'Avery was diagnosed with migraine last year.',
        2,
        'This is relevant history, but it does not explain the new fever and declining consciousness.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v01-an2',
      'analyze',
      'prioritize_hypotheses',
      '09:30: A colleague suggests that a lower pain score means the immediate risk is falling. Avery now has less headache after analgesia but remains drowsy.',
      ['Pain decreased from 8 to 4/10', 'GCS remains 12', 'Fever persists'],
      'Which comparison best tests that interpretation?',
      'Analgesia changes the symptom experience without necessarily correcting the process impairing brain function. Consciousness, airway safety and serial neurologic findings are stronger measures of neurologic stability than pain relief alone.',
      'Identify which trend actually measures the clinical concern.'
    ),
    [
      [
        'Compare serial consciousness and neurologic findings, rather than inferring recovery from pain relief.',
        'These measures test the deterioration that triggered the emergency response.',
      ],
      [
        'Compare the current pain score with Avery’s usual migraine pain score.',
        'That comparison does not establish whether the current cerebral dysfunction is improving.',
      ],
      [
        'Compare the timing of analgesia with the lower pain score to establish treatment success.',
        'It may establish analgesic effect, but not overall neurologic recovery.',
      ],
      [
        'Compare the fever with the analgesic dose to decide whether sedation is expected.',
        'Medication review is relevant, but neither fever nor dose alone can account for persistent impaired arousal.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v01-e1',
      'evaluate',
      'evaluate_outcomes',
      '09:45: After initial team care, Avery is more awake but still needs repeated prompts. A clinician proposes reducing observation frequency because temperature has fallen.',
      [
        'Temperature 37.9°C after antipyretic',
        'GCS 13, baseline 15',
        'Still slow to follow commands',
      ],
      'Which response best evaluates that plan?',
      'Antipyretics lower temperature by altering temperature regulation; they do not show that meningeal inflammation or cerebral dysfunction has resolved. The incomplete neurologic recovery still requires close reassessment.',
      'Judge a proposed de-escalation against the unresolved clinical risk.'
    ),
    [
      [
        'Continue close neurologic reassessment and seek review of the persistent departure from baseline.',
        'The important unresolved endpoint is brain function, not the isolated temperature.',
      ],
      [
        'Reduce checks now and return to frequent observations if fever recurs.',
        'Waiting for renewed fever could miss worsening neurologic function.',
      ],
      [
        'Use the next pain score to decide whether frequent checks remain necessary.',
        'Pain does not adequately measure arousal or airway protection.',
      ],
      [
        'Continue frequent temperature checks but space the neurologic examination.',
        'That reverses the priority when the unresolved problem is impaired consciousness.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v01-e2',
      'evaluate',
      'evaluate_outcomes',
      '10:00: Avery opens eyes to voice, follows one-step commands and answers slowly. Oxygenation is supported and the team is reviewing investigations.',
      [
        'GCS improved from 12 to 13',
        'Baseline GCS 15',
        'No new focal weakness',
        'First antibiotic dose given',
      ],
      'Which outcome statement is best supported?',
      'A trend toward improved arousal is encouraging, but residual dysfunction means recovery is incomplete. One early observation cannot establish infection control or predict the final response.',
      'Describe partial improvement without closing reassessment prematurely.'
    ),
    [
      [
        'Consciousness has partly improved, but ongoing deviation from baseline requires continued reassessment.',
        'This accurately separates a favorable trend from resolution.',
      ],
      [
        'The infection is responding adequately because GCS rose after antibiotics.',
        'Temporal association after one dose cannot establish that the infection has been controlled.',
      ],
      [
        'No new weakness makes the remaining drowsiness a low-priority symptom.',
        'Diffuse cerebral dysfunction may be serious even without a focal deficit.',
      ],
      [
        'The improved GCS supports moving observation decisions to the next routine ward round.',
        'The persistent deficit still needs the agreed close monitoring and escalation plan.',
      ],
    ]
  ),
  build(
    base(
      'bloom-fever-v01-c1',
      'create',
      'generate_solutions',
      '10:05: Initial emergency care is underway. Construct the next observation-and-response bundle for Avery while diagnostic review continues.',
      [
        'Baseline GCS 15; current 13',
        'Persistent fever-related illness',
        'Airway and neurologic status remain priorities',
      ],
      'Build a plan that detects renewed neurologic decline.',
      'Cerebral inflammation can fluctuate before the underlying illness is controlled. A useful plan connects serial consciousness and airway assessment to a clear escalation trigger, rather than waiting for a diagnostic result.',
      'Construct a linked action, reassessment and escalation plan.'
    ),
    'care-plan',
    [
      {
        label: 'Priority action',
        why: 'Maintain the agreed close neurologic and airway observation while the team treats the suspected infection.',
        choices: [
          [
            'Continue close neurologic and airway observation alongside prescribed treatment.',
            'This protects against a further decline during ongoing care.',
          ],
          [
            'Assign a named nurse to repeat the agreed consciousness and airway checks.',
            'Clear responsibility makes the close reassessment plan workable.',
          ],
          [
            'Concentrate the next observation cycle on fever control and headache comfort.',
            'Comfort care is useful but does not cover the unresolved cerebral and airway risks.',
          ],
          [
            'Wait for the LP result before setting another neurologic observation schedule.',
            'Monitoring cannot wait for diagnostic confirmation.',
          ],
        ],
      },
      {
        label: 'Evidence to reassess',
        why: 'Repeat arousal, command following, focal examination and airway protection against the documented baseline.',
        choices: [
          [
            'Trend GCS components, command following, pupils and airway protection.',
            'These observations directly test neurologic stability and immediate safety.',
          ],
          [
            'Compare serial alertness, limb findings and airway safety with the 08:00 baseline.',
            'This captures both diffuse and focal change using the verified baseline.',
          ],
          [
            'Trend temperature and headache score as the main evidence of cerebral recovery.',
            'Those symptoms can improve without resolution of cerebral dysfunction.',
          ],
          [
            'Use the next normal oxygen saturation as evidence that neurologic function is stable.',
            'Oxygen saturation cannot establish brain function or airway protection.',
          ],
        ],
      },
      {
        label: 'Trigger and response',
        why: 'A further fall in consciousness, new focal change or impaired airway protection requires immediate emergency reassessment.',
        choices: [
          [
            'Call the emergency team for falling consciousness, new focal findings or loss of airway protection.',
            'These changes indicate worsening neurologic or airway safety.',
          ],
          [
            'Escalate immediately for any renewed arousal decline or inability to protect the airway.',
            'A clear trigger avoids waiting for a complete diagnostic label.',
          ],
          [
            'Seek another review if fever rises despite the next antipyretic.',
            'That trigger misses important deterioration without a temperature rise.',
          ],
          [
            'Contact the team if headache remains above 4/10 at the next routine round.',
            'Pain alone is too narrow and the timing is too slow for renewed decline.',
          ],
        ],
      },
    ]
  ),
  build(
    base(
      'bloom-fever-v01-c2',
      'create',
      'take_action',
      '10:15: Avery is transferring to higher-acuity observation. Assemble a concise handoff that preserves the unresolved risk.',
      [
        'Fever and changed headache began at 09:00',
        'GCS 15 → 12 → 13',
        'Glucose 112 mg/dL',
        'Cultures collected; antibiotics started; LP deferred for safety',
      ],
      'Build the transfer handoff.',
      'A useful handoff preserves the time course, current function and treatment status. A lower temperature or partial GCS improvement must not be presented as diagnostic resolution.',
      'Construct a handoff that keeps the receiving team’s next assessment explicit.'
    ),
    'handoff',
    [
      {
        label: 'Situation and timeline',
        why: 'State the acute febrile neurologic change and the verified deterioration timeline.',
        choices: [
          [
            'New febrile headache at 09:00, followed by GCS decline from 15 to 12.',
            'This conveys the acute problem and meaningful trend.',
          ],
          [
            'Previously alert at 08:00; new fever and headache preceded a fall to GCS 12.',
            'This provides the same essential baseline and decline.',
          ],
          [
            'Migraine history with headache now improved after analgesia.',
            'This omits the acute decline and may create misleading reassurance.',
          ],
          [
            'Probable infection with observations improving after treatment.',
            'This lacks the neurologic timeline and overstates the response.',
          ],
        ],
      },
      {
        label: 'Current assessment',
        why: 'Describe partial recovery, current neurologic needs and the limits of the glucose result.',
        choices: [
          [
            'GCS now 13, still below baseline; glucose 112 mg/dL and airway reassessment continues.',
            'The receiving team can see what improved and what remains unresolved.',
          ],
          [
            'Alertness has partly improved to GCS 13, but prompts are still needed; glucose is not low.',
            'This is an accurate description without declaring the cause settled.',
          ],
          [
            'The glucose is normal, so an acute neurologic cause is less likely.',
            'Normal glucose does not exclude infection, ischemia or other cerebral pathology.',
          ],
          [
            'Lower temperature and no new weakness indicate near-baseline neurologic status.',
            'This contradicts persistent impaired consciousness.',
          ],
        ],
      },
      {
        label: 'Treatment and request',
        why: 'Communicate completed treatment, the reason for deferred LP and the need for continuing close assessment.',
        choices: [
          [
            'Cultures collected and antibiotics given; LP deferred for safety. Continue close neurologic and airway review.',
            'This preserves treatment status and the next safety task.',
          ],
          [
            'Antimicrobials have started; please reassess the persistent GCS deficit and agree when LP is safe.',
            'This states the unresolved question for the receiving team.',
          ],
          [
            'Please obtain LP before deciding whether further antibiotics are warranted.',
            'This misrepresents the already urgent empiric treatment plan.',
          ],
          [
            'Continue fever checks and arrange routine reassessment after the culture result.',
            'This omits the active neurologic risk and delays reassessment.',
          ],
        ],
      },
    ]
  ),
]

const feverOlder: CaseItem[] = [
  choice(
    base(
      'bloom-fever-v02-r1',
      'remember',
      'recognize_cues',
      '14:00: Robin, 72, is alert and conversing normally during an admission review. A relative confirms the usual baseline.',
      ['Usual attention is sustained', 'No acute neurologic symptoms yet'],
      'Which observation should be documented as the cognitive baseline?',
      'Attention and interaction are observable components of current cognition. A relative’s description can help distinguish an acute change from a long-standing limitation.',
      'Record a usable baseline before interpreting later change.'
    ),
    [
      [
        'Robin sustains conversation and follows two-step instructions.',
        'This describes current observable cognitive function.',
      ],
      [
        'Robin has no recorded dementia diagnosis.',
        'A diagnosis list does not describe today’s baseline function.',
      ],
      [
        'Robin’s age places them at increased risk for delirium.',
        'Risk is relevant but is not an examination finding.',
      ],
      [
        'Robin has previously received sedating medicine.',
        'Past exposure does not establish current alertness.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v02-r2',
      'remember',
      'recognize_cues',
      '14:05: Robin remains well. The nurse reviews which observation is a new neurologic cue rather than a vital-sign measurement.',
      ['Usual answers are coherent', 'Family can report a change'],
      'Which finding would represent a new neurologic change?',
      'Acute difficulty attending or following commands can reflect altered cerebral function. It may precede a dramatic vital-sign abnormality.',
      'Recognize a neurologic cue separately from a risk factor.'
    ),
    [
      [
        'New inability to follow a familiar one-step command.',
        'This is a direct change in cerebral function.',
      ],
      [
        'A history of neck arthritis.',
        'This is background history that can complicate examination.',
      ],
      [
        'A single temperature of 37.4°C after an antipyretic.',
        'This is a temperature measurement rather than a neurologic finding.',
      ],
      [
        'A heart rate of 92/min during conversation.',
        'This describes circulation, not command following.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v02-u1',
      'understand',
      'analyze_cues',
      '15:00: Robin develops an unfamiliar headache and slowed responses. Urgent assessment has started. A relative reports that Robin took an antipyretic before arrival.',
      [
        'Temperature 37.7°C after medication',
        'New headache and inattention',
        'Neck movement limited by longstanding arthritis',
      ],
      'Why should the modest temperature not settle the level of concern?',
      'Antipyretics can lower measured temperature without removing the inflammatory illness. Older adults may also have less prominent fever, so the acute change in brain function carries independent weight.',
      'Interpret a measurement in its medication and patient context.'
    ),
    [
      [
        'Medication and age can blunt fever while an acute central nervous system illness remains possible.',
        'This explains why the neurologic change still needs urgent assessment.',
      ],
      [
        'A temperature below 38°C favors medication adverse effects over infection.',
        'The value alone cannot separate these causes.',
      ],
      [
        'The temperature makes a neck examination the decisive next test.',
        'Arthritis limits that examination and no single sign resolves the concern.',
      ],
      [
        'A repeat temperature should establish whether the confusion is clinically significant.',
        'Current inattention is significant regardless of the next temperature.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v02-u2',
      'understand',
      'analyze_cues',
      '15:05: A colleague says that Robin’s arthritis explains the neck stiffness, so the headache is probably benign. Review is continuing.',
      [
        'Arthritis predates this illness',
        'Headache and inattention are new',
        'No rash is visible',
      ],
      'What is the main limitation of that explanation?',
      'A chronic musculoskeletal problem can explain limited neck movement but not the newly changed cognition and headache. A complete interpretation must account for the new findings together.',
      'Check whether an explanation covers the whole current pattern.'
    ),
    [
      [
        'It accounts for neck movement but leaves the new headache and inattention unexplained.',
        'This identifies the missing part of the reasoning.',
      ],
      [
        'It underestimates the diagnostic value of neck pain despite the chronic arthritis.',
        'Arthritis reduces the specificity of neck pain. The larger reasoning gap is failure to account for the new headache and inattention together.',
      ],
      [
        'It gives too much weight to the absent rash rather than the measured temperature.',
        'Neither absent rash nor modest temperature settles the acute neurologic concern.',
      ],
      [
        'It should be replaced by a diagnosis of delirium from aging.',
        'Delirium is an acute syndrome requiring a cause; aging is not an adequate explanation.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v02-a1',
      'apply',
      'take_action',
      '15:15: Robin becomes harder to rouse during urgent assessment. The nurse is at the bedside.',
      ['GCS 15 → 11', 'RR 28/min', 'BP 98/60', 'Glucose 109 mg/dL'],
      'Which action takes priority?',
      'Declining consciousness with circulatory change can threaten airway protection and cerebral perfusion. Immediate emergency assistance and ABC reassessment address harm while the team investigates the cause.',
      'Escalate a new decline rather than waiting for a complete diagnostic pattern.'
    ),
    [
      [
        'Call the emergency response and reassess airway, breathing and circulation while reporting the trend.',
        'This directly addresses current instability.',
      ],
      [
        'Ask family to complete the usual medication list before escalating further.',
        'History can be gathered concurrently; it must not delay the emergency response.',
      ],
      [
        'Repeat the temperature after another antipyretic before deciding on escalation.',
        'Consciousness and circulation are already deteriorating.',
      ],
      [
        'Prepare for the planned LP and let the procedural team reassess on arrival.',
        'Stabilization and procedural safety need review before LP.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v02-a2',
      'apply',
      'prioritize_hypotheses',
      '15:20: The team suspects meningitis. Robin develops a new focal seizure that has stopped; the airway is being supported. Antibiotics are prescribed and blood samples collected.',
      [
        'New focal seizure',
        'Persistent depressed consciousness',
        'LP not yet performed',
      ],
      'What should the nurse clarify with the team before the planned lumbar puncture?',
      'A new focal seizure and depressed consciousness can indicate intracranial pathology or raised pressure. These findings require stabilization and senior review of imaging and LP safety; antibiotics should not wait for an unsafe procedure.',
      'Coordinate diagnostic safety without delaying treatment.'
    ),
    [
      [
        'Request senior reassessment of LP safety and required imaging while prescribed antibiotics proceed.',
        'This responds to the new contraindication concerns and preserves timely treatment.',
      ],
      [
        'Proceed with LP because the seizure has ended and specimens are still needed.',
        'Stopping the seizure does not remove the need to reassess safety.',
      ],
      [
        'Defer antibiotics until imaging establishes whether meningitis is present.',
        'Imaging cannot confirm or exclude every meningitis case and should not cause that treatment delay.',
      ],
      [
        'Use a normal bedside glucose to clear Robin for the planned LP.',
        'Glucose does not establish intracranial procedural safety.',
      ],
    ]
  ),
  roles(
    base(
      'bloom-fever-v02-an1',
      'analyze',
      'analyze_cues',
      '15:25: The team reviews the record as emergency care continues.',
      [
        'New focal seizure and GCS 11',
        'Glucose 109 mg/dL now',
        'Arthritic neck limitation documented for years',
      ],
      'Determine how each finding contributes to judgment about Robin’s acute neurologic change.',
      'The new seizure and reduced consciousness are current deterioration. Normal current glucose helps exclude hypoglycemia; chronic neck limitation is context, not a substitute explanation for the new illness.',
      'Distinguish current danger, an alternative-cause check and established history.'
    ),
    [
      'Supports current neurologic deterioration',
      'Helps exclude an alternative cause',
      'Provides historical context',
    ],
    [
      [
        'A focal seizure occurred during the new decline in consciousness.',
        0,
        'This is direct evidence of a current neurologic event.',
      ],
      [
        'Bedside glucose is 109 mg/dL during the decline.',
        1,
        'This helps exclude hypoglycemia specifically, not all seizure causes.',
      ],
      [
        'Limited neck movement was documented at earlier arthritis reviews.',
        2,
        'The chronic finding helps interpret the examination without explaining the new decline.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v02-an2',
      'analyze',
      'prioritize_hypotheses',
      '15:40: Robin’s seizure has ended and a sedating rescue medication was given. Consciousness remains below baseline.',
      [
        'GCS was already falling before rescue medication',
        'Now GCS 10',
        'Airway support and review continue',
      ],
      'Which interpretation best accounts for the timeline?',
      'Sedation can further reduce arousal, but it cannot explain the deterioration that preceded administration. The team must assess drug contribution alongside the ongoing neurologic illness.',
      'Use chronology to avoid attributing every later finding to medication.'
    ),
    [
      [
        'Medication may contribute, but the pre-dose decline means the acute neurologic process remains important.',
        'This integrates both possible contributors without closing the differential.',
      ],
      [
        'The rescue medication now provides the most complete explanation for the entire GCS trend.',
        'The earlier decline contradicts a medication-only explanation.',
      ],
      [
        'The completed seizure means further consciousness checks mainly measure medication clearance.',
        'Neurologic illness can continue after a seizure stops.',
      ],
      [
        'A postictal state should replace infection as the working concern until sedation clears.',
        'A postictal state can coexist with the precipitating infection or other intracranial process.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v02-e1',
      'evaluate',
      'evaluate_outcomes',
      '16:00: A receiving clinician considers routine observation because Robin has no further seizure and temperature is 37.4°C.',
      [
        'GCS 11, baseline 15',
        'No repeat seizure',
        'Temperature lowered after medication',
      ],
      'Which response best challenges that plan?',
      'Seizure cessation and lower temperature are limited endpoints. Persistent impaired arousal still indicates cerebral dysfunction and possible airway risk, so the monitoring plan must follow that unresolved problem.',
      'Evaluate de-escalation against persistent dysfunction.'
    ),
    [
      [
        'Persistent impaired consciousness needs close reassessment despite seizure cessation and lower temperature.',
        'This identifies the unresolved risk rather than dismissing favorable signs.',
      ],
      [
        'The temperature is less useful than the previous arthritis diagnosis for deciding observation frequency.',
        'Neither chronic arthritis nor temperature measures current cerebral recovery.',
      ],
      [
        'One more temperature reading should determine whether routine observation is safe.',
        'That would miss the clinically meaningful GCS deficit.',
      ],
      [
        'The absence of a repeat seizure supports waiting for microbiology before changing observations.',
        'Diagnostic waiting does not address persistent impaired consciousness.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-fever-v02-e2',
      'evaluate',
      'evaluate_outcomes',
      '16:15: Robin follows commands more consistently but remains disoriented. The family says this is not normal. The team continues supported care.',
      [
        'GCS 13',
        'Baseline normal conversation',
        'Family confirms residual confusion',
      ],
      'Which statement most accurately evaluates progress?',
      'Improved responsiveness shows a favorable trend, while disorientation confirms incomplete recovery. Family comparison strengthens the interpretation of baseline without establishing the final cause or prognosis.',
      'Report improvement and remaining deficits in the same conclusion.'
    ),
    [
      [
        'Responsiveness is improving, but persistent disorientation remains an active reassessment target.',
        'This accurately states both the change and the unresolved finding.',
      ],
      [
        'GCS 13 establishes that the infection is responding to the first antibiotic dose.',
        'The observation does not isolate a treatment effect or establish infection control.',
      ],
      [
        'The residual confusion is expected at this age and needs less frequent checks.',
        'Acute deviation from the verified baseline should not be attributed to age.',
      ],
      [
        'No further seizure makes the family’s baseline comparison less useful.',
        'Family observations remain important for recognizing incomplete cognitive recovery.',
      ],
    ]
  ),
  build(
    base(
      'bloom-fever-v02-c1',
      'create',
      'generate_solutions',
      '16:20: Robin has received initial treatment and will remain in higher-acuity care. Plan the next reassessment cycle.',
      [
        'GCS improving but not baseline',
        'Recent focal seizure',
        'Airway support requirements under review',
      ],
      'Build a plan for neurologic recovery and recurrent deterioration.',
      'Inflammation, postictal effects and sedating treatment may all affect arousal. Serial examination and airway assessment detect whether the combined clinical course is improving or becoming unsafe.',
      'Link the unresolved neurologic concern to measurable reassessment and an emergency trigger.'
    ),
    'care-plan',
    [
      {
        label: 'Action',
        why: 'Continue the coordinated neurologic, seizure and airway observation plan.',
        choices: [
          [
            'Continue close neurologic, seizure and airway observation with a named responder.',
            'This gives the ongoing risks an explicit owner.',
          ],
          [
            'Agree the next serial consciousness and airway checks with the receiving nurse.',
            'This operationalizes continued close monitoring.',
          ],
          [
            'Focus the next hour on antipyretic response before another neurologic examination.',
            'Temperature response does not cover the unresolved risks.',
          ],
          [
            'Pause frequent neurologic checks until rescue medication has worn off.',
            'Sedation complicates assessment but does not remove the need to monitor.',
          ],
        ],
      },
      {
        label: 'Reassessment',
        why: 'Use consciousness, command following, seizure activity and airway protection as direct evidence.',
        choices: [
          [
            'Compare arousal, command following, focal findings and airway safety with the recorded baseline.',
            'These observations test the persistent change in consciousness and airway safety.',
          ],
          [
            'Trend GCS components, recurrent seizures and the support needed to maintain airway safety.',
            'These observations detect recovery and deterioration.',
          ],
          [
            'Use fever and rash appearance as the main evidence of neurologic recovery.',
            'Neither adequately measures cerebral function.',
          ],
          [
            'Use a normal glucose and oxygen saturation to establish return to baseline.',
            'Those values do not describe alertness or focal examination.',
          ],
        ],
      },
      {
        label: 'Escalation',
        why: 'Recurrent seizure, declining consciousness or threatened airway protection requires immediate emergency response.',
        choices: [
          [
            'Activate emergency reassessment for a recurrent seizure, falling arousal or unsafe airway.',
            'This targets meaningful renewed deterioration.',
          ],
          [
            'Call the responding team immediately for new focal change or a loss of airway protection.',
            'This defines actionable signs rather than waiting for another diagnostic test.',
          ],
          [
            'Recontact the team if fever returns above 38.5°C.',
            'That trigger misses serious neurologic deterioration without fever.',
          ],
          [
            'Wait for the next blood result before escalating a further GCS decline.',
            'A laboratory result is not required before responding to an unsafe clinical change.',
          ],
        ],
      },
    ]
  ),
  build(
    base(
      'bloom-fever-v02-c2',
      'create',
      'take_action',
      '16:30: Construct the handoff to the higher-acuity team.',
      [
        'Acute headache and inattention preceded seizure',
        'GCS 15 → 11 → 13',
        'Antibiotics started; LP delayed for safety',
      ],
      'Build a handoff that prevents loss of the neurologic timeline.',
      'Chronology separates the illness from later medication and postictal effects. Communicating the unresolved deficit and procedural safety issue prevents a misleading “seizure resolved” handoff.',
      'Preserve chronology, current function and next responsibilities.'
    ),
    'handoff',
    [
      {
        label: 'Situation',
        why: 'Include the pre-seizure acute decline rather than only the later seizure.',
        choices: [
          [
            'New headache and inattention progressed to GCS 11 and a focal seizure.',
            'This preserves the illness before rescue medication.',
          ],
          [
            'Previously conversant, Robin developed acute cognitive decline before the focal seizure.',
            'This conveys the same important chronology.',
          ],
          [
            'Post-medication drowsiness after a now-resolved seizure.',
            'This omits the decline that began before rescue medication and could be wrongly attributed to sedation.',
          ],
          [
            'Older patient with fever and confusion now improving.',
            'This loses the clinically important sequence and severity.',
          ],
        ],
      },
      {
        label: 'Assessment',
        why: 'State the current partial recovery and remaining airway/neurologic needs.',
        choices: [
          [
            'GCS is now 13, still disoriented and below the verified baseline.',
            'This describes both improvement and unresolved dysfunction.',
          ],
          [
            'Command following improved, but family confirms persistent confusion; airway review continues.',
            'This gives current function and safety needs.',
          ],
          [
            'Normal temperature and no further seizure indicate neurologic stabilization.',
            'These findings do not establish recovery of consciousness.',
          ],
          [
            'The remaining confusion is probably due to rescue medication alone.',
            'The pre-dose decline prevents that conclusion.',
          ],
        ],
      },
      {
        label: 'Request',
        why: 'Preserve ongoing treatment and the senior decision about LP safety.',
        choices: [
          [
            'Continue close neurologic and airway checks; review LP safety while prescribed antimicrobials continue.',
            'This links the receiving team to the unresolved risks.',
          ],
          [
            'Please reassess the persistent deficit and confirm the imaging/LP plan without delaying antibiotics.',
            'This conveys the next decision and treatment priority.',
          ],
          [
            'Resume routine observation once the next temperature is normal.',
            'This ignores the unresolved cognitive deficit.',
          ],
          [
            'Arrange LP first, then decide whether infection treatment should continue.',
            'This reverses the time-sensitive treatment and safety priorities.',
          ],
        ],
      },
    ]
  ),
]

const pancreasLoss: CaseItem[] = [
  choice(
    base(
      'bloom-pancreas-v01-r1',
      'remember',
      'recognize_cues',
      '07:00: Sam, 46, is stable after admission for mild acute pancreatitis. The team reviews observations before the next round.',
      ['BP 122/76', 'Urine output 0.8 mL/kg/h', 'No breathlessness'],
      'Which measurement directly describes kidney output over time?',
      'Urine volume divided by weight and elapsed time describes output. It is one perfusion clue; it does not by itself identify the cause of a later reduction.',
      'Recognize an output measure before interpreting a trend.'
    ),
    [
      [
        'Urine output of 0.8 mL/kg/h.',
        'This is a measured rate of kidney output.',
      ],
      [
        'Creatinine close to the previous baseline.',
        'Creatinine estimates filtration changes and can lag behind injury.',
      ],
      [
        'Blood pressure of 122/76 mmHg.',
        'Pressure contributes to perfusion assessment but is not urine output.',
      ],
      [
        'An even intake and output balance.',
        'Net balance includes intake and multiple losses, not kidney output alone.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v01-r2',
      'remember',
      'recognize_cues',
      '07:05: Sam remains stable. During the round, the team reviews the meaning of fluid redistribution in pancreatitis.',
      ['Pancreatic inflammation', 'No current circulatory compromise'],
      'What does movement of fluid into inflamed tissues mean?',
      'Inflammatory capillary leakage shifts fluid out of the circulating compartment. Total body water can be present while effective circulating volume falls.',
      'Recall the difference between fluid location and circulating volume.'
    ),
    [
      [
        'Fluid leaves the vascular compartment and accumulates in surrounding tissues.',
        'This is redistribution driven by inflammatory permeability.',
      ],
      [
        'Kidneys excrete more water in response to increased circulating volume.',
        'That describes renal elimination rather than a compartment shift.',
      ],
      [
        'Vomiting removes water and electrolytes from the body.',
        'This is an external loss that can coexist with redistribution.',
      ],
      [
        'Venous pressure rises because the heart cannot handle the circulating load.',
        'That describes congestion, a different mechanism that can also complicate treatment.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v01-u1',
      'understand',
      'analyze_cues',
      '09:00: Sam has vomited repeatedly. Assessment and prescribed treatment are underway.',
      [
        'HR 108, previously 82',
        'Urine output 0.3 mL/kg/h for 3 hours',
        'Dry mouth and rising BUN',
      ],
      'Which explanation best connects these findings?',
      'Vomiting and inflammatory fluid shifts can reduce effective circulating volume. Sympathetic tachycardia and reduced renal perfusion may follow; the pattern requires assessment rather than assuming that oliguria means intrinsic renal damage.',
      'Connect losses and redistribution to perfusion findings.'
    ),
    [
      [
        'Reduced circulating volume may be limiting kidney perfusion.',
        'This connects the losses, tachycardia and reduced output.',
      ],
      [
        'Intrinsic renal injury is the most likely cause of oliguria rather than the recent losses.',
        'Renal injury can coexist, but the external losses, tachycardia and dry mouth require assessment of reduced effective circulating volume before assigning a primary renal mechanism.',
      ],
      [
        'Analgesia is the most complete explanation for the pulse and renal trend.',
        'Medication can contribute, but ongoing losses and perfusion clues require direct assessment.',
      ],
      [
        'Early congestion is the leading explanation despite clear lungs and no new oxygen need.',
        'Congestion should be considered, but the available pattern currently favors volume loss.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v01-u2',
      'understand',
      'analyze_cues',
      '09:10: Sam asks why oral intake is being reassessed rather than automatically withheld until lipase is normal. Nausea is easing and swallowing is safe.',
      [
        'No current vomiting',
        'Pain controlled enough to try food',
        'Clinical team is reviewing feeding tolerance',
      ],
      'Which explanation is most accurate?',
      'Appropriate oral or enteral nutrition supports the gut and avoids unnecessary fasting. Feeding decisions follow clinical tolerance and severity rather than waiting for an enzyme value to normalize.',
      'Explain why nutrition is individualized during pancreatitis.'
    ),
    [
      [
        'Feeding can resume as tolerated when there is no clinical reason to withhold it.',
        'This reflects the role of symptoms, safety and severity in the nutrition plan.',
      ],
      [
        'A normal lipase is the best marker that feeding will not worsen inflammation.',
        'Lipase normalization is not required to establish tolerance.',
      ],
      [
        'Clear liquids are required throughout admission to suppress all pancreatic stimulation.',
        'That would impose a restriction beyond the clinical need.',
      ],
      [
        'Parenteral nutrition protects the pancreas better than a tolerated gut route.',
        'Oral or enteral routes are preferred when feasible.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v01-a1',
      'apply',
      'take_action',
      '09:30: Sam becomes lightheaded at rest. The nurse calls for urgent review and reassesses circulation.',
      [
        'BP 94/58',
        'HR 118',
        'Capillary refill 4 seconds',
        'Urine output remains low',
      ],
      'What should the nurse prioritize while the clinician reviews fluid orders?',
      'Reduced effective circulating volume can lower organ perfusion. Immediate ABC reassessment, current losses and pulmonary tolerance help the team select and evaluate an individualized resuscitation plan.',
      'Provide the information needed for a safe perfusion response.'
    ),
    [
      [
        'Reassess ABCs, report the perfusion trend and losses, and prepare to give the prescribed fluid with close reassessment.',
        'This supports timely treatment and monitoring of benefit and harm.',
      ],
      [
        'Treat the low output as intrinsic kidney injury and request a diuretic before further volume assessment.',
        'That prematurely assumes a cause despite clear loss-related perfusion findings.',
      ],
      [
        'Prioritize an extra analgesic dose and use the pulse response to judge the circulation.',
        'Pain relief does not adequately evaluate the hypotension and oliguria.',
      ],
      [
        'Seek an antiemetic change first and defer circulatory reassessment until vomiting stops.',
        'The current perfusion compromise requires attention alongside nausea treatment.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v01-a2',
      'apply',
      'prioritize_hypotheses',
      '09:45: An initial prescribed fluid challenge is complete. The team asks what to reassess before deciding on another.',
      [
        'BP 102/64',
        'HR 106',
        'No new crackles',
        'Output trend not yet established',
      ],
      'Which reassessment is most useful?',
      'Fluid can improve preload and perfusion, but excessive fluid may impair breathing. Repeating circulatory and respiratory assessment tests both benefit and tolerance rather than treating one improved number as sufficient.',
      'Check fluid benefit and harm before another intervention.'
    ),
    [
      [
        'Repeat circulation, urine-output trend, breathing effort and lung findings before the next fluid decision.',
        'This assesses response and tolerance together.',
      ],
      [
        'Use the higher systolic pressure as the main basis for completing the original fluid volume.',
        'One pressure change does not determine ongoing need or tolerance.',
      ],
      [
        'Repeat lipase before deciding whether another challenge is appropriate.',
        'Enzyme level does not test immediate fluid responsiveness.',
      ],
      [
        'Use the improving pain score to decide whether kidney perfusion has recovered.',
        'Pain and renal perfusion are different endpoints.',
      ],
    ]
  ),
  roles(
    base(
      'bloom-pancreas-v01-an1',
      'analyze',
      'analyze_cues',
      '10:00: The team distinguishes evidence for the current fluid decision.',
      [
        'Recent measured vomiting',
        'New tachycardia and low output',
        'Clear lungs without new oxygen support',
      ],
      'Determine what each finding contributes to the fluid assessment.',
      'External losses support reduced available volume; the perfusion trend suggests a possible consequence. Lung findings assess tolerance but do not prove that another fluid dose is needed or safe.',
      'Separate the cause, its possible consequence and a treatment-tolerance check.'
    ),
    [
      'Supports fluid loss',
      'Supports impaired perfusion',
      'Helps assess fluid tolerance',
    ],
    [
      [
        '800 mL of measured vomiting since 07:00.',
        0,
        'This documents an external water and electrolyte loss.',
      ],
      [
        'Capillary refill prolonged to 4 seconds with urine output 0.3 mL/kg/h.',
        1,
        'These are current perfusion-related findings, though neither is specific to one cause.',
      ],
      [
        'No new crackles or increase in oxygen requirement after the challenge.',
        2,
        'These findings help assess respiratory tolerance; they do not guarantee tolerance of more fluid.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v01-an2',
      'analyze',
      'prioritize_hypotheses',
      '10:15: Blood pressure improves after treatment, but urine output remains low. The collection tubing has not yet been checked.',
      [
        'BP 110/68',
        'Urine output 15 mL in the last hour',
        'Creatinine result pending',
      ],
      'Which explanation should be checked before treating the output as persistent hypovolemia?',
      'Low measured output may reflect reduced filtration, obstruction or collection error. Checking the system and retention helps prevent additional fluid based on an inaccurate output measure.',
      'Test a competing explanation before repeating treatment.'
    ),
    [
      [
        'A collection obstruction or retention could be contributing to the low measured output.',
        'This is a relevant alternative that can be checked promptly.',
      ],
      [
        'The improved pressure means the low output is most likely an expected recovery delay.',
        'That assumption skips potentially reversible obstruction or evolving kidney injury.',
      ],
      [
        'Persistent low output favors repeating the previous fluid dose before checking the collection system.',
        'It does not establish fluid responsiveness or the cause of oliguria.',
      ],
      [
        'The inflammatory illness makes intrinsic kidney injury the most useful explanation before checking drainage.',
        'Intrinsic injury remains possible, but an unverified collection system can give a misleading output. A prompt check addresses a reversible measurement or drainage problem before interpreting production.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v01-e1',
      'evaluate',
      'evaluate_outcomes',
      '11:00: Sam is more comfortable, but a colleague recommends further fluid solely because the output is below target. The catheter is patent.',
      [
        'BP 112/70',
        'HR 94',
        'Output 0.4 mL/kg/h',
        'New basal crackles and mild breathlessness',
      ],
      'Which response best evaluates the recommendation?',
      'Persistent oliguria can coexist with increasing lung water. More fluid may worsen gas exchange without improving renal function, so a fresh integrated assessment is needed before another challenge.',
      'Judge treatment benefit against a new sign of harm.'
    ),
    [
      [
        'Seek prompt review of both persistent oliguria and new respiratory intolerance before more fluid.',
        'This avoids assuming that low output always requires additional fluid.',
      ],
      [
        'Continue the original fluid plan because output remains the most specific marker of volume need.',
        'Oliguria is not specific for fluid responsiveness and new respiratory findings matter.',
      ],
      [
        'Treat the crackles as pain-related shallow breathing and reassess after analgesia alone.',
        'New crackles during fluid therapy warrant assessment for overload and other respiratory complications.',
      ],
      [
        'Prioritize a repeat lipase and retain the current fluid rate until that result returns.',
        'Lipase does not resolve the immediate perfusion-versus-tolerance decision.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v01-e2',
      'evaluate',
      'evaluate_outcomes',
      '12:00: The team modifies the fluid plan. Sam is breathing more comfortably and has tolerated a small meal.',
      [
        'Output 0.6 mL/kg/h over 2 hours',
        'HR 90',
        'No further vomiting',
        'Oxygen requirement has not increased',
      ],
      'Which conclusion is justified?',
      'Improving output, circulation and oral tolerance suggest a favorable current trajectory. They support continued individualized reassessment rather than proving that inflammation or organ risk has resolved.',
      'Evaluate several relevant outcomes together.'
    ),
    [
      [
        'Perfusion and intake are improving, while continued respiratory and renal monitoring remains necessary.',
        'This integrates favorable trends without declaring complete recovery.',
      ],
      [
        'The output response establishes that all earlier oliguria was due to dehydration.',
        'The observations do not prove a single cause.',
      ],
      [
        'Meal tolerance indicates that pancreatic inflammation has resolved.',
        'Tolerance supports nutrition but does not establish resolution of the disease.',
      ],
      [
        'Stable oxygen need makes respiratory reassessment less important for subsequent fluids.',
        'Tolerance can change with additional treatment and evolving inflammation.',
      ],
    ]
  ),
  build(
    base(
      'bloom-pancreas-v01-c1',
      'create',
      'generate_solutions',
      '12:15: Build the next shift’s fluid and nutrition plan after the mixed response to initial treatment.',
      [
        'Losses decreasing',
        'Output improving',
        'Earlier crackles during fluid therapy',
      ],
      'Build a plan that protects perfusion without overlooking fluid intolerance.',
      'Inflammatory redistribution and external losses can change over hours. A useful plan combines individualized replacement, feeding tolerance and repeated assessment for both low perfusion and pulmonary congestion.',
      'Balance perfusion benefit, respiratory tolerance and nutrition in the next reassessment plan.'
    ),
    'care-plan',
    [
      {
        label: 'Action',
        why: 'Coordinate prescribed fluid with current losses, clinical volume assessment and tolerated nutrition.',
        choices: [
          [
            'Review prescribed fluid against measured losses and encourage the agreed oral intake as tolerated.',
            'This updates replacement and nutrition to the present condition.',
          ],
          [
            'Agree a revised fluid and oral-intake plan using the current loss and tolerance assessment.',
            'This retains individualized replacement and avoids unnecessary fasting.',
          ],
          [
            'Maintain the earlier resuscitation rate until urine output exceeds the target for a full shift.',
            'That could repeat treatment despite earlier intolerance.',
          ],
          [
            'Keep oral intake withheld until lipase normalizes and replace all needs intravenously.',
            'Enzyme normalization is not required for tolerated feeding.',
          ],
        ],
      },
      {
        label: 'Reassessment',
        why: 'Measure circulation, output, intake, losses and respiratory tolerance together.',
        choices: [
          [
            'Trend pulse, pressure, output, net balance, breathing and lung findings.',
            'This evaluates benefit and potential harm.',
          ],
          [
            'Compare perfusion and urine output with oxygen needs, lung findings and ongoing losses.',
            'This supports the next individualized fluid decision.',
          ],
          [
            'Use lipase and the pain score as the main fluid-response measures.',
            'These do not directly test fluid need and tolerance.',
          ],
          [
            'Track oral intake and omit urine measurement once vomiting stops.',
            'Renal recovery remains an important unresolved endpoint.',
          ],
        ],
      },
      {
        label: 'Escalation',
        why: 'Renewed hypoperfusion or increasing respiratory support requires prompt reassessment of the entire plan.',
        choices: [
          [
            'Seek urgent review for worsening perfusion, falling output or new respiratory intolerance.',
            'These findings indicate failure or harm requiring a revised plan.',
          ],
          [
            'Escalate new breathlessness, increasing oxygen need or renewed circulatory decline promptly.',
            'This names both sides of the risk balance.',
          ],
          [
            'Use recurrence of measured vomiting to determine when the fluid plan needs another review.',
            'That misses deterioration from redistribution, congestion or renal injury.',
          ],
          [
            'Complete the prescribed fluid bag before reporting recurrent crackles.',
            'That delays response to a possible treatment complication.',
          ],
        ],
      },
    ]
  ),
  build(
    base(
      'bloom-pancreas-v01-c2',
      'create',
      'take_action',
      '12:30: Assemble the handoff for the afternoon nurse.',
      [
        'Vomiting and hypoperfusion earlier',
        'Some improvement after fluids',
        'Crackles prompted a revised fluid plan',
        'Oral intake now tolerated',
      ],
      'Build the handoff that supports the next fluid decision.',
      'The next nurse needs the response and the limit of the previous intervention. Reporting only the improved pressure or only the earlier low output can lead to an inappropriate repeat treatment.',
      'Communicate the treatment trade-off and next checkpoints.'
    ),
    'handoff',
    [
      {
        label: 'Situation',
        why: 'Describe the earlier loss-related perfusion concern and the intervention.',
        choices: [
          [
            'Pancreatitis with repeated vomiting and reduced perfusion earlier; prescribed fluids were given.',
            'This gives the loss-related perfusion findings that led the team to prescribe fluid.',
          ],
          [
            'Vomiting, tachycardia and low output prompted the team’s individualized fluid treatment.',
            'This preserves the meaningful cue pattern.',
          ],
          [
            'Pancreatitis with pain now controlled and lipase still elevated.',
            'This omits the important fluid-response problem.',
          ],
          [
            'Low urine output requiring completion of the initial resuscitation plan.',
            'That fails to communicate why the plan changed.',
          ],
        ],
      },
      {
        label: 'Assessment',
        why: 'Include current improvement and earlier signs of fluid intolerance.',
        choices: [
          [
            'Output and circulation are improving; earlier crackles led to fluid-plan review.',
            'This prevents one-sided interpretation of the response.',
          ],
          [
            'No further vomiting and oral intake tolerated; respiratory tolerance still needs monitoring after earlier crackles.',
            'This gives the current trajectory and unresolved risk.',
          ],
          [
            'Improved blood pressure confirms adequate total volume replacement.',
            'The pressure alone does not settle ongoing needs.',
          ],
          [
            'Crackles establish that the original perfusion concern was incorrect.',
            'Fluid intolerance can develop despite genuine earlier volume depletion.',
          ],
        ],
      },
      {
        label: 'Request',
        why: 'Specify continued renal, respiratory and loss reassessment before further fluid decisions.',
        choices: [
          [
            'Reassess output, perfusion, losses and breathing before further fluid changes.',
            'This links the next decision to relevant evidence.',
          ],
          [
            'Follow the revised orders and report falling output or new respiratory support needs promptly.',
            'This supplies a clear next responsibility and safety trigger.',
          ],
          [
            'Restart the original fluid rate if the next hourly output is low.',
            'That ignores the mixed response and need for reassessment.',
          ],
          [
            'Continue fasting until repeat enzymes are normal.',
            'This contradicts current tolerated feeding and evidence-based nutrition care.',
          ],
        ],
      },
    ]
  ),
]

const pancreasCongestion: CaseItem[] = [
  choice(
    base(
      'bloom-pancreas-v02-r1',
      'remember',
      'recognize_cues',
      '06:00: Morgan, 75, has stable pancreatitis and compensated heart failure. The nurse reviews baseline findings before the morning round.',
      ['Lungs clear', 'SpO₂ 95% on room air', 'No orthopnea'],
      'Which finding would be new evidence of pulmonary congestion?',
      'Fluid within lung interstitial and alveolar spaces can produce crackles and increased work of breathing. Comparing with the documented respiratory baseline is more useful than relying on the heart-failure diagnosis alone.',
      'Recall a respiratory sign that must be compared with baseline.'
    ),
    [
      [
        'New bilateral basal crackles with new difficulty lying flat.',
        'These findings can reflect increased lung water.',
      ],
      [
        'A prior diagnosis of heart failure with unchanged exercise tolerance.',
        'This identifies risk rather than a new sign of congestion.',
      ],
      [
        'Thirst after a period of reduced oral intake.',
        'This may suggest reduced intake but is not a pulmonary finding.',
      ],
      [
        'Epigastric tenderness that improves with positioning.',
        'This may relate to pancreatitis rather than lung water.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v02-r2',
      'remember',
      'recognize_cues',
      '06:05: Morgan remains stable. The team distinguishes a record of cumulative fluid from a direct circulation measurement.',
      ['IV intake and urine are being recorded', 'Daily weight available'],
      'Which term describes recorded intake minus recorded output?',
      'Net fluid balance is an accounting measure of recorded inputs and outputs. Unmeasured losses and compartment shifts limit its precision as a measure of effective circulating volume.',
      'Recall what net balance measures and what it does not.'
    ),
    [
      [
        'Net fluid balance.',
        'This is the difference between recorded inputs and outputs.',
      ],
      ['Cardiac output.', 'This is the volume pumped by the heart per minute.'],
      [
        'Renal filtration rate.',
        'This estimates filtration rather than recorded fluid balance.',
      ],
      [
        'Mean arterial pressure.',
        'This is a pressure measure, not cumulative fluid accounting.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v02-u1',
      'understand',
      'analyze_cues',
      '08:00: During prescribed replacement for vomiting, Morgan becomes more breathless. The nurse requests prompt review.',
      [
        'Net recorded balance +1.8 L',
        'New crackles',
        'Oxygen now needed to maintain the prescribed target',
        'Jugular venous pressure is higher than at admission',
      ],
      'Which mechanism best connects the new findings?',
      'Reduced cardiac reserve can limit tolerance of added intravascular volume. Increased pulmonary capillary pressure can move fluid into the lung, impairing gas exchange even when the original losses were genuine.',
      'Explain how treatment can expose a competing physiologic risk.'
    ),
    [
      [
        'Limited cardiac reserve may be contributing to rising lung water during replacement.',
        'This fits the new crackles, balance and oxygen need.',
      ],
      [
        'Ongoing gastrointestinal losses are the most likely direct cause of bilateral crackles.',
        'Losses may persist but do not explain this new pulmonary pattern well.',
      ],
      [
        'Improved preload should be causing a temporary rise in oxygen need.',
        'Increasing oxygen need is not a reassuring expected endpoint of fluid replacement.',
      ],
      [
        'Pancreatitis-related permeability injury is a more complete explanation than the recent fluid load.',
        'Inflammatory lung injury can coexist, but the increased venous pressure, positive balance and close timing during replacement make a fluid-related contribution particularly important to assess.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v02-u2',
      'understand',
      'analyze_cues',
      '08:05: Morgan still has a dry mouth. A colleague interprets this as evidence that more fluid must be required despite the new crackles.',
      ['Dry mouth', 'New orthopnea', 'Positive recorded balance'],
      'What is the strongest limitation of that interpretation?',
      'Dry mouth may result from reduced intake, mouth breathing or medication. It does not establish intravascular depletion or override new evidence of poor fluid tolerance.',
      'Check whether one symptom can justify a treatment in a conflicting pattern.'
    ),
    [
      [
        'Dry mouth is nonspecific and cannot determine fluid need in the presence of new congestion signs.',
        'This integrates the conflicting information.',
      ],
      [
        'The positive balance by itself confirms that all tissues are adequately perfused.',
        'Fluid accounting does not establish effective perfusion.',
      ],
      [
        'Heart failure means fluid replacement is contraindicated for the rest of this admission.',
        'Needed replacement can still be individualized; the current response needs review.',
      ],
      [
        'New crackles make renal assessment less relevant than the mouth examination.',
        'Renal and respiratory findings must both guide reassessment.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v02-a1',
      'apply',
      'take_action',
      '08:15: Morgan is sitting upright and increasingly breathless. The emergency team is being called.',
      [
        'RR 32/min',
        'SpO₂ 89% on current oxygen',
        'BP 108/68',
        'Fluid infusion still running',
      ],
      'Which bedside action best supports immediate care?',
      'New hypoxemia and respiratory distress during fluid therapy require ABC reassessment and urgent review of the infusion. Continuing the earlier replacement strategy without review may worsen lung water.',
      'Address immediate respiratory safety while communicating the treatment context.'
    ),
    [
      [
        'Reassess ABCs, support oxygenation per protocol and pause the infusion for urgent review of the new deterioration.',
        'This addresses immediate safety and a possible treatment contributor.',
      ],
      [
        'Continue the previous replacement rate while obtaining the next scheduled urine measurement.',
        'The current respiratory compromise requires an immediate change in assessment and review.',
      ],
      [
        'Prioritize an antiemetic and use the response to decide whether breathlessness is abdominal splinting.',
        'Nausea treatment does not address the current respiratory distress or hypoxemia.',
      ],
      [
        'Give another fluid challenge to distinguish cardiac from inflammatory respiratory disease.',
        'That is not a safe diagnostic maneuver in this deteriorating context.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v02-a2',
      'apply',
      'prioritize_hypotheses',
      '08:25: The responding clinician reviews Morgan. Urine output has also fallen. The team is deciding what additional assessment will guide treatment.',
      [
        'Output 0.3 mL/kg/h',
        'New congestion signs',
        'Creatinine above baseline',
        'No catheter blockage',
      ],
      'What should the nurse emphasize?',
      'Renal dysfunction can result from low forward flow, venous congestion, injury or combinations. Oliguria in this setting does not identify a fluid-responsive state and must be considered alongside the respiratory deterioration.',
      'Avoid treating a renal number without the volume-state context.'
    ),
    [
      [
        'Low output now coexists with congestion and needs an integrated cardiac, renal and respiratory assessment.',
        'This frames the competing mechanisms for the team.',
      ],
      [
        'Low output should take precedence over lung findings when selecting the next fluid dose.',
        'That assumes a fluid-responsive cause despite signs of intolerance.',
      ],
      [
        'The creatinine rise favors established renal injury over a congestion-related contribution.',
        'Creatinine cannot establish the single cause here.',
      ],
      [
        'The oxygen requirement should be used to judge recovery instead of recording urine output.',
        'That discards another important organ-function trend.',
      ],
    ]
  ),
  roles(
    base(
      'bloom-pancreas-v02-an1',
      'analyze',
      'analyze_cues',
      '08:30: The team sorts the information needed for the next treatment decision.',
      [
        'Crackles and rising oxygen support',
        'Earlier vomiting',
        'Heart failure history',
      ],
      'Determine how each finding contributes to Morgan’s current assessment.',
      'Current respiratory findings support poor tolerance of the recent fluid load. Earlier losses explain why replacement began, while chronic cardiac disease identifies vulnerability without proving the current cause.',
      'Separate current treatment tolerance from earlier need and baseline risk.'
    ),
    [
      'Supports current fluid intolerance',
      'Explains an earlier replacement need',
      'Provides a baseline risk factor',
    ],
    [
      [
        'New bilateral crackles and increasing oxygen support during replacement.',
        0,
        'This supports current pulmonary intolerance, requiring review of other possible causes too.',
      ],
      [
        'Repeated vomiting before the IV replacement began.',
        1,
        'This documents a real earlier loss, not evidence that the same rate remains appropriate now.',
      ],
      [
        'Compensated heart failure documented before admission.',
        2,
        'This increases vulnerability but does not substitute for the current examination.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v02-an2',
      'analyze',
      'analyze_cues',
      '08:45: A clinician asks whether every new respiratory sign can be attributed to heart failure. The team has requested chest imaging and blood gas assessment.',
      [
        'Acute pancreatitis',
        'Bilateral crackles',
        'Rising oxygen need',
        'Positive balance',
      ],
      'Which interpretation best preserves the differential?',
      'Pancreatitis can also cause inflammatory lung injury, and pulmonary congestion may coexist with it. The volume response, cardiac findings and investigations help distinguish or combine these mechanisms.',
      'Maintain competing explanations while prioritizing respiratory support.'
    ),
    [
      [
        'Fluid-related congestion is important, but pancreatitis-associated lung injury may coexist and needs assessment.',
        'This fits the available evidence without forcing a single cause.',
      ],
      [
        'The positive balance confirms that inflammatory lung injury is no longer relevant.',
        'Net balance does not rule out inflammatory permeability injury.',
      ],
      [
        'The pancreatitis diagnosis makes cardiac congestion a secondary concern until CT confirms it.',
        'The immediate fluid and cardiac context already deserves action and review.',
      ],
      [
        'The clear lungs at admission favor uncomplicated abdominal splinting now.',
        'An earlier normal examination does not explain away the new crackles and hypoxemia.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v02-e1',
      'evaluate',
      'evaluate_outcomes',
      '10:00: After revised treatment, Morgan needs less oxygen, but oral intake remains poor. A colleague proposes returning to the old maintenance rate to meet calculated needs.',
      [
        'Oxygen support decreased',
        'Current positive balance',
        'Minimal new vomiting',
        'Heart and kidney function still under review',
      ],
      'Which response best evaluates that proposal?',
      'Calculated maintenance needs are a starting estimate, not an instruction to ignore existing excess or organ dysfunction. Oral/enteral options and current balance should be considered with the prescribing team.',
      'Evaluate a standard plan against the patient’s changing tolerance.'
    ),
    [
      [
        'Recalculate needs with the team using current balance, organ function and tolerated oral or enteral intake.',
        'This updates the plan to the present condition.',
      ],
      [
        'Resume the old rate because the lower oxygen need demonstrates adequate reserve for maintenance.',
        'A partial improvement does not establish tolerance of the previous rate.',
      ],
      [
        'Replace the missed oral volume intravenously before reconsidering the balance.',
        'This may recreate excess without assessing present requirements.',
      ],
      [
        'Withhold nutrition until the positive balance resolves to avoid further pancreatic stimulation.',
        'Fluid excess does not justify unnecessary fasting.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-pancreas-v02-e2',
      'evaluate',
      'evaluate_outcomes',
      '12:00: Morgan’s breathing has improved after the plan change. The team agrees to restart tolerated oral intake and continue monitoring.',
      [
        'RR 22, previously 32',
        'Lower oxygen support',
        'Output 0.5 mL/kg/h',
        'Creatinine still elevated',
      ],
      'Which statement is best supported?',
      'Improving respiratory effort and support requirements suggest benefit from the revised plan. Persistent renal abnormality still needs follow-up; one improved organ trend does not establish whole-patient recovery.',
      'Judge recovery across organs rather than using a single endpoint.'
    ),
    [
      [
        'Respiratory tolerance is improving, while renal recovery and the fluid plan still need reassessment.',
        'This captures improvement and unresolved risk.',
      ],
      [
        'The oxygen response makes hydrostatic edema a sufficient explanation without further respiratory reassessment.',
        'Response does not exclude a concurrent inflammatory process.',
      ],
      [
        'Output at 0.5 mL/kg/h confirms that the creatinine rise is no longer important.',
        'The creatinine trend and broader renal assessment remain relevant.',
      ],
      [
        'Reduced respiratory rate makes the previous maintenance calculation appropriate again.',
        'Current needs and tolerance must be reassessed rather than inferred from one sign.',
      ],
    ]
  ),
  build(
    base(
      'bloom-pancreas-v02-c1',
      'create',
      'generate_solutions',
      '12:15: Plan continued care after respiratory deterioration during pancreatitis treatment.',
      [
        'Limited cardiac reserve',
        'Earlier fluid intolerance',
        'Renal recovery incomplete',
        'Oral intake can be tried',
      ],
      'Build a coordinated fluid, respiratory and nutrition plan.',
      'Fluid needs change as losses slow and inflammatory redistribution evolves. Cardiac and renal reserve influence tolerance, while using the gut when feasible avoids unnecessary dependence on IV replacement.',
      'Construct a plan that balances replacement with organ tolerance.'
    ),
    'care-plan',
    [
      {
        label: 'Action',
        why: 'Coordinate individualized prescribed fluid and tolerated nutrition with the multidisciplinary team.',
        choices: [
          [
            'Agree current fluid limits and a tolerated oral or enteral plan with the team.',
            'This accounts for reserve and nutrition together.',
          ],
          [
            'Review IV need against current balance and support the agreed feeding trial.',
            'This reduces avoidable IV load while maintaining nutrition.',
          ],
          [
            'Return to the pre-deterioration replacement rate once saturation is in range.',
            'That would not establish renewed tolerance.',
          ],
          [
            'Continue fasting and use the calculated maintenance rate until creatinine normalizes.',
            'That ignores current balance and a feasible gut route.',
          ],
        ],
      },
      {
        label: 'Reassessment',
        why: 'Trend respiratory support, circulation, renal output and cumulative balance together.',
        choices: [
          [
            'Record oxygen need, work of breathing, output, pressure and cumulative balance.',
            'These measures cover the competing risks.',
          ],
          [
            'Compare lung findings and respiratory effort with renal output, weight and the fluid record.',
            'This supports repeated review of benefit and tolerance.',
          ],
          [
            'Use serum lipase and pain improvement to judge the next fluid requirement.',
            'Pain and lipase do not show whether the lungs or circulation can tolerate more fluid.',
          ],
          [
            'Use net balance alone to decide whether circulation has recovered.',
            'Recorded balance does not establish effective perfusion.',
          ],
        ],
      },
      {
        label: 'Escalation',
        why: 'Renewed respiratory compromise or perfusion decline needs prompt multidisciplinary reassessment.',
        choices: [
          [
            'Escalate new oxygen need, recurrent crackles or falling perfusion promptly.',
            'These may indicate recurrent intolerance or disease progression.',
          ],
          [
            'Call for urgent review if breathing worsens or urine output falls with circulatory change.',
            'This defines clinically meaningful triggers.',
          ],
          [
            'Request review after the next daily weight if breathlessness returns.',
            'Waiting for a scheduled measure delays assessment of acute change.',
          ],
          [
            'Restart fluids for low output before reporting new crackles.',
            'This assumes a fluid-responsive cause despite the earlier complication.',
          ],
        ],
      },
    ]
  ),
  build(
    base(
      'bloom-pancreas-v02-c2',
      'create',
      'take_action',
      '12:30: Assemble the next nurse’s handoff after the revised treatment.',
      [
        'Pancreatitis and heart failure',
        'Respiratory decline during replacement',
        'Breathing improving',
        'Kidney trend still abnormal',
      ],
      'Build the handoff that preserves both the response and the remaining uncertainty.',
      'A causal claim stronger than the evidence can narrow future assessment. State the timing and response, while retaining renal and inflammatory lung risks in the ongoing plan.',
      'Communicate the changing treatment balance accurately.'
    ),
    'handoff',
    [
      {
        label: 'Situation',
        why: 'Describe the respiratory deterioration in the context of replacement and limited cardiac reserve.',
        choices: [
          [
            'New hypoxemia and crackles developed during IV replacement in pancreatitis with heart failure.',
            'This gives the relevant timing and vulnerability.',
          ],
          [
            'Morgan became breathless during fluid treatment; the team revised the plan because of poor tolerance.',
            'This conveys the treatment-response problem without claiming a final cause.',
          ],
          [
            'Pancreatitis with heart failure now back to usual observations.',
            'This overstates recovery and loses the acute event.',
          ],
          [
            'Renal injury caused by dehydration, requiring ongoing replacement.',
            'This assigns a single cause that has not been established.',
          ],
        ],
      },
      {
        label: 'Assessment',
        why: 'State the improving respiratory trend and the unresolved renal findings.',
        choices: [
          [
            'Oxygen support and respiratory rate are improving; creatinine remains elevated.',
            'This preserves the improving respiratory trend and the unresolved renal abnormality.',
          ],
          [
            'Breathing is more comfortable after revised care, but kidney function and current balance still need review.',
            'This describes improved breathing while retaining the unresolved kidney and fluid-balance questions.',
          ],
          [
            'The lower oxygen need confirms that all lung findings were fluid overload.',
            'A favorable treatment response does not exclude concurrent inflammatory lung injury.',
          ],
          [
            'Output reaching the threshold establishes that the kidney concern has resolved.',
            'A single output threshold does not establish recovery.',
          ],
        ],
      },
      {
        label: 'Request',
        why: 'Hand over the revised orders, feeding plan and concrete reassessment triggers.',
        choices: [
          [
            'Follow the revised fluid and feeding plan; reassess breathing, output and perfusion before further changes.',
            'The next fluid decision needs both perfusion benefit and respiratory tolerance reassessed.',
          ],
          [
            'Please review cumulative balance and report renewed respiratory support needs or perfusion decline promptly.',
            'Current balance and renewed respiratory or perfusion change remain important safety checks.',
          ],
          [
            'Resume the original rate when the next oxygen saturation is acceptable.',
            'That ignores the broader tolerance assessment.',
          ],
          [
            'Keep Morgan fasting until repeat pancreatic enzymes return to baseline.',
            'This unnecessarily links feeding to enzyme normalization.',
          ],
        ],
      },
    ]
  ),
]

const skinPain: CaseItem[] = [
  choice(
    base(
      'bloom-skin-v01-r1',
      'remember',
      'recognize_cues',
      '08:00: Lee, 42, has a small forearm abrasion and a stable examination. The nurse documents the baseline before treatment review.',
      ['Pain 2/10', 'Small area of redness', 'Warm hand with normal movement'],
      'Which measurement best records the extent of visible redness for comparison?',
      'A measured, timed description provides a reproducible baseline. A visual impression such as “a little red” is difficult to compare between clinicians.',
      'Record a baseline that supports serial skin assessment.'
    ),
    [
      [
        'Measure the visible area and document the border, site and time.',
        'This permits comparison with later examination.',
      ],
      [
        'Document the current analgesic dose and response.',
        'That measures treatment and symptoms rather than visible extent.',
      ],
      [
        'Record capillary refill and hand temperature.',
        'These are useful circulation findings but not the extent of redness.',
      ],
      [
        'List the antibiotic prescribed for the abrasion.',
        'The prescription does not describe the current lesion.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v01-r2',
      'remember',
      'recognize_cues',
      '08:05: Lee remains stable. The team reviews the distinction between superficial skin findings and deeper tissue involvement.',
      ['Small superficial abrasion', 'No current systemic illness'],
      'What does the term fascia refer to?',
      'Fascia is connective tissue surrounding and separating muscles and other structures. Infection tracking along deep tissue planes can be more extensive than the visible skin change.',
      'Recall the tissue layer involved in a possible deep infection.'
    ),
    [
      [
        'Connective tissue layers surrounding and separating muscles and other structures.',
        'These planes can allow deep infection to spread.',
      ],
      [
        'The outer keratinized layer of the skin.',
        'That describes the stratum corneum rather than fascia.',
      ],
      [
        'The network of superficial veins draining the hand.',
        'Veins return blood to the heart; they are distinct from the connective tissue planes called fascia.',
      ],
      [
        'The fluid-filled cavity within a joint capsule.',
        'That describes the joint space rather than a connective tissue plane.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v01-u1',
      'understand',
      'analyze_cues',
      '11:00: Lee returns with rapidly increasing forearm pain. The nurse has requested urgent clinical review.',
      [
        'Pain 9/10',
        'Visible redness only modestly larger',
        'Tenderness extends beyond the visible edge',
      ],
      'Why is pain beyond the visible skin change important?',
      'Deep tissue inflammation and ischemia can produce severe pain before extensive surface changes appear. A small visible lesion can therefore underestimate the depth or extent of injury.',
      'Connect disproportionate symptoms to tissue beyond the visible lesion.'
    ),
    [
      [
        'The deeper process may extend beyond what is visible on the skin.',
        'This explains the mismatch and supports urgent assessment.',
      ],
      [
        'The pain most likely reflects anxiety because the redness remains limited.',
        'That interpretation does not account for the extension of objective tenderness.',
      ],
      [
        'The small change in redness is stronger evidence than the pain distribution for excluding deep disease.',
        'Surface extent can underestimate a deep process.',
      ],
      [
        'The mismatch mainly indicates inadequate oral analgesic absorption.',
        'Analgesic response cannot adequately explain or assess the deeper tissue risk.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v01-u2',
      'understand',
      'analyze_cues',
      '11:05: A colleague notes that Lee has not developed skin necrosis or crepitus. Review is underway.',
      [
        'Severe increasing pain',
        'Tenderness beyond redness',
        'No crepitus detected',
      ],
      'How should these absent findings affect the concern?',
      'Gas and skin necrosis may be absent early or absent with some organisms. Their absence does not rule out a necrotizing soft-tissue process when the clinical course is concerning.',
      'Interpret absent late signs without allowing premature reassurance.'
    ),
    [
      [
        'They do not exclude a deep infection when pain and progression remain concerning.',
        'Clinical trajectory remains important despite absent late signs.',
      ],
      [
        'They favor uncomplicated cellulitis strongly enough to use routine follow-up.',
        'The severe, evolving pain still requires urgent assessment.',
      ],
      [
        'They make venous congestion the more complete explanation for the tenderness.',
        'No specific evidence here establishes that alternative.',
      ],
      [
        'They mean imaging must establish gas before surgical review is appropriate.',
        'A gas-negative study cannot safely settle a concerning clinical picture.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v01-a1',
      'apply',
      'take_action',
      '11:15: Lee becomes clammy while the forearm pain intensifies. The nurse repeats observations and the clinician is being contacted.',
      ['HR 122', 'BP 92/56', 'RR 27', 'Pain extends toward the elbow'],
      'Which action best supports the immediate response?',
      'Systemic compromise with rapidly progressive local symptoms raises concern for a deep aggressive infection and shock. Emergency assessment and urgent surgical involvement should proceed with stabilization rather than waiting for a dramatic skin appearance.',
      'Escalate the combined local and systemic pattern.'
    ),
    [
      [
        'Activate the emergency response and request urgent surgical assessment while supporting ABC care.',
        'This addresses instability and the possible source requiring intervention.',
      ],
      [
        'Prioritize a stronger analgesic and reassess the area at the next antibiotic dose.',
        'Analgesia should accompany care, but it does not address the current systemic compromise.',
      ],
      [
        'Complete a routine wound swab before requesting a change in specialty review.',
        'Sampling should not delay assessment of a potentially aggressive deep process.',
      ],
      [
        'Use the next skin measurement to decide whether the blood-pressure change is infection-related.',
        'The present systemic and pain findings already require action.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v01-a2',
      'apply',
      'prioritize_hypotheses',
      '11:25: The team starts prescribed broad-spectrum antibiotics and resuscitation. CT is requested, but transport cannot occur for 45 minutes.',
      [
        'Ongoing severe pain',
        'Tenderness beyond the border',
        'Surgical team not yet at bedside',
      ],
      'What should the nurse clarify with the team?',
      'Imaging may assist diagnosis, but treatment of suspected necrotizing infection depends on timely clinical and surgical assessment. Delaying source-control review for imaging risks ongoing tissue destruction.',
      'Coordinate investigation without making it a barrier to urgent specialty review.'
    ),
    [
      [
        'Confirm that urgent surgical review proceeds while imaging is arranged.',
        'This avoids making a delayed test the gatekeeper for source-control assessment.',
      ],
      [
        'Ask whether the first CT result can be reviewed before calling the surgical team.',
        'That sequence could delay needed evaluation despite clinical concern.',
      ],
      [
        'Request a repeat pain assessment after antibiotics before deciding on specialty escalation.',
        'Antibiotics do not provide an immediate test that excludes a source needing surgery.',
      ],
      [
        'Prioritize ultrasound of superficial tissues before discussing deeper involvement.',
        'That does not address the urgent systemic and deep-tissue concern.',
      ],
    ]
  ),
  roles(
    base(
      'bloom-skin-v01-an1',
      'analyze',
      'analyze_cues',
      '11:30: The team reviews which findings change the urgency.',
      [
        'Severe tenderness beyond redness',
        'New hypotension',
        'Earlier small abrasion',
      ],
      'Determine how each finding contributes to the assessment of Lee’s worsening limb infection.',
      'Local pain distribution suggests deeper involvement, while hypotension signals systemic compromise. The original abrasion identifies a possible entry site but does not establish the present depth.',
      'Distinguish local extent, systemic effect and historical context.'
    ),
    [
      'Supports deeper local involvement',
      'Supports systemic deterioration',
      'Provides historical context',
    ],
    [
      [
        'Tenderness now extends beyond the visible redness.',
        0,
        'Pain beyond the surface lesion can reflect a deeper process.',
      ],
      [
        'BP has fallen to 92/56 with clamminess.',
        1,
        'This indicates current circulatory compromise requiring urgent response.',
      ],
      [
        'The original injury was a small abrasion.',
        2,
        'The size of the entry wound does not establish the extent of the current illness.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v01-an2',
      'analyze',
      'analyze_cues',
      '11:40: A colleague proposes that the forearm symptoms are only cellulitis because the hand remains warm with palpable pulses.',
      [
        'Severe progressive pain',
        'Pain with passive finger movement',
        'Palpable radial pulse',
        'Surgical assessment is underway',
      ],
      'Which interpretation best addresses the competing concern?',
      'A pulse shows flow through a larger artery, not normal microvascular perfusion in every tissue compartment. Deep infection or compartment-related injury can remain possible despite palpable distal pulses.',
      'Check whether the reassuring finding measures the threatened tissue function.'
    ),
    [
      [
        'Palpable pulses do not exclude deep infection or a compartment-related process; the pain pattern needs urgent review.',
        'This recognizes the limitation of the pulse finding.',
      ],
      [
        'A warm hand favors uncomplicated cellulitis enough to downgrade the pain with movement.',
        'That gives a nonspecific reassuring sign too much weight.',
      ],
      [
        'Pain with passive movement identifies an arterial embolus despite the pulse.',
        'The finding is not specific for that diagnosis and does not account for the infection pattern.',
      ],
      [
        'The retained pulse makes an antibiotic-response trial the best way to distinguish the causes.',
        'Waiting for response can delay assessment of a time-critical deep process.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v01-e1',
      'evaluate',
      'evaluate_outcomes',
      '12:00: After analgesia and initial stabilization, Lee reports less pain. The team is discussing whether urgent surgical assessment is still needed.',
      [
        'Pain 9 → 5/10',
        'HR 114',
        'BP 100/62 with support',
        'Tenderness still extends beyond redness',
      ],
      'Which response best evaluates the situation?',
      'Analgesia can lower perceived pain without stopping tissue destruction. Persistent systemic abnormalities and the examination still support urgent assessment of the underlying source.',
      'Judge symptom relief against unresolved local and systemic risks.'
    ),
    [
      [
        'Continue urgent source assessment because analgesia does not establish control of the deeper process.',
        'This separates comfort benefit from disease control.',
      ],
      [
        'The lower pain score supports observing through the next antibiotic dose before surgical review.',
        'Pain relief alone is not adequate evidence for that delay.',
      ],
      [
        'The improved pressure establishes that the local infection is adequately controlled.',
        'Circulatory support can improve pressure while the source remains active.',
      ],
      [
        'The remaining pain should mainly guide analgesic adjustment rather than another tissue examination.',
        'Serial local examination remains essential.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v01-e2',
      'evaluate',
      'evaluate_outcomes',
      '13:00: Lee is going to theatre after surgical review. Initial antibiotics have been given. The nurse evaluates the pre-transfer care.',
      [
        'Pressure supported',
        'Pain partially relieved',
        'Source-control procedure planned',
      ],
      'Which statement best describes the current achievement?',
      'Stabilization supports organ perfusion but does not replace control of infected or devitalized tissue. The plan remains time-sensitive even when early symptoms improve.',
      'Evaluate stabilization as a bridge to definitive source management.'
    ),
    [
      [
        'Initial stabilization has improved immediate physiology while source management remains necessary.',
        'This states the benefit and the unfinished treatment goal.',
      ],
      [
        'The partial pain response means the deep tissue diagnosis is less likely.',
        'Symptom relief after analgesia does not establish disease probability.',
      ],
      [
        'Starting broad-spectrum antibiotics completes the main source-control requirement.',
        'Antimicrobials do not remove devitalized tissue when surgical treatment is required.',
      ],
      [
        'The supported pressure makes the transfer timing less important.',
        'Persistent need for source management remains urgent.',
      ],
    ]
  ),
  build(
    base(
      'bloom-skin-v01-c1',
      'create',
      'generate_solutions',
      '13:05: Construct a safe observation-and-transfer plan while the theatre team prepares.',
      [
        'Possible aggressive deep infection',
        'Circulatory support needed',
        'Pain can be masked by analgesia',
      ],
      'Build the next care bundle.',
      'Deep tissue disease can progress despite antibiotics and apparent comfort. Repeated local and systemic checks support safe transfer and detect deterioration while source-control care is arranged.',
      'Link urgent source management with reassessment and escalation.'
    ),
    'care-plan',
    [
      {
        label: 'Action',
        why: 'Continue prescribed stabilization and antimicrobial treatment while preparing the urgent surgical transfer.',
        choices: [
          [
            'Prepare the agreed urgent transfer while continuing prescribed stabilization and antibiotics.',
            'This maintains treatment and advances source management.',
          ],
          [
            'Coordinate a monitored theatre transfer and confirm the responding team’s ongoing treatment orders.',
            'This preserves continuity of urgent care.',
          ],
          [
            'Wait for the next antibiotic response before confirming theatre readiness.',
            'That would substitute an uncertain response for the surgical plan.',
          ],
          [
            'Prioritize a new superficial swab before completing transfer preparation.',
            'A sample should not displace the planned urgent source management.',
          ],
        ],
      },
      {
        label: 'Reassessment',
        why: 'Trend perfusion, consciousness and the local tissue examination, including pain despite treatment.',
        choices: [
          [
            'Trend pressure, pulse, consciousness and local tenderness beyond the skin border.',
            'This follows systemic safety and deeper local disease.',
          ],
          [
            'Repeat ABC observations and limb examination, recording analgesia timing with pain changes.',
            'This avoids interpreting analgesic effect as disease control.',
          ],
          [
            'Use the pain score alone to judge whether tissue damage is progressing.',
            'Analgesia can mask the symptom while the process continues.',
          ],
          [
            'Use the skin border and distal pulses to determine whether deeper tissue perfusion is adequate.',
            'Visible extent and pulses cannot exclude deeper progression.',
          ],
        ],
      },
      {
        label: 'Escalation',
        why: 'New circulatory decline or rapidly progressing limb findings require immediate emergency/surgical reassessment.',
        choices: [
          [
            'Escalate worsening perfusion, new sensory change or rapidly increasing tenderness immediately.',
            'These changes indicate increasing systemic or limb threat.',
          ],
          [
            'Notify the emergency and surgical teams promptly for recurrent instability or new limb dysfunction.',
            'This connects the new findings to the appropriate response.',
          ],
          [
            'Defer another call until skin necrosis appears.',
            'Necrosis can be late and is not required for urgent reassessment.',
          ],
          [
            'Wait for the next scheduled blood count before reporting worsening pain.',
            'A clinical decline does not need laboratory confirmation.',
          ],
        ],
      },
    ]
  ),
  build(
    base(
      'bloom-skin-v01-c2',
      'create',
      'take_action',
      '13:10: Assemble Lee’s theatre handoff.',
      [
        'Small abrasion at baseline',
        'Rapid pain and tenderness progression',
        'New systemic compromise',
        'Antibiotics and support begun',
      ],
      'Build a handoff that conveys the deep-tissue concern.',
      'A useful handoff conveys why a small visible lesion still represents a major concern. The local trajectory, systemic effect and treatment status are more useful than the surface size alone.',
      'Preserve the local-to-systemic progression in transfer communication.'
    ),
    'handoff',
    [
      {
        label: 'Situation',
        why: 'Describe the rapid progression and disproportionate pain.',
        choices: [
          [
            'Forearm abrasion progressed to severe pain and tenderness beyond the visible redness.',
            'This explains the concern for deep involvement.',
          ],
          [
            'Rapidly worsening forearm pain extends beyond the surface lesion despite its limited appearance.',
            'This conveys the same clinically important mismatch.',
          ],
          [
            'Small abrasion with pain reduced after analgesia.',
            'This omits the severe trajectory and deep-tissue concern.',
          ],
          [
            'Superficial cellulitis with pain now better after IV treatment.',
            'This omits the rapid deep tenderness progression and systemic compromise that prompted urgent source-control assessment.',
          ],
        ],
      },
      {
        label: 'Assessment',
        why: 'Include systemic compromise and the limits of reassuring pulse findings.',
        choices: [
          [
            'Hypotension and tachycardia developed; distal pulses remain present but do not exclude deep injury.',
            'This preserves severity and the pulse limitation.',
          ],
          [
            'Circulation is supported after deterioration; local tenderness remains extensive despite pain relief.',
            'This states current support and unresolved local disease.',
          ],
          [
            'Pain relief and a warm hand establish adequate tissue recovery.',
            'Neither excludes progression of deep disease.',
          ],
          [
            'The modest change in visible redness favors a limited superficial infection.',
            'That minimizes the more concerning local and systemic pattern.',
          ],
        ],
      },
      {
        label: 'Request',
        why: 'Preserve the urgent source-control plan and ongoing treatment responsibilities.',
        choices: [
          [
            'Antibiotics and stabilization started; continue monitoring during the urgent surgical transfer.',
            'The receiving team needs both treatment already given and the monitoring required during urgent transfer.',
          ],
          [
            'Proceed with the agreed theatre plan and communicate any renewed instability immediately.',
            'This gives the next responsibility and trigger.',
          ],
          [
            'Reassess the need for surgery after the next antibiotic dose.',
            'That would reopen a settled urgent plan using an inadequate endpoint.',
          ],
          [
            'Obtain imaging evidence of gas before continuing surgical preparation.',
            'Gas is not required for a dangerous deep infection.',
          ],
        ],
      },
    ]
  ),
]

const skinRisk: CaseItem[] = [
  choice(
    base(
      'bloom-skin-v02-r1',
      'remember',
      'recognize_cues',
      '09:00: Quinn, 68, attends a stable leg-wound review. They have diabetes and chronic venous edema. The nurse establishes the baseline.',
      [
        'Usual bilateral ankle edema',
        'Small right-shin wound',
        'Alert and comfortable',
      ],
      'Which finding is a baseline risk factor rather than evidence of current systemic deterioration?',
      'Diabetes and impaired local tissue conditions can increase infection risk. They do not by themselves establish that a systemic complication is occurring now.',
      'Distinguish vulnerability from a current abnormal response.'
    ),
    [
      [
        'Diabetes with longstanding lower-leg edema.',
        'This identifies risk and examination context.',
      ],
      [
        'New confusion compared with the morning conversation.',
        'This would represent a current change in brain function.',
      ],
      [
        'New hypotension with a rapid pulse.',
        'That would be current circulatory deterioration.',
      ],
      [
        'A rapidly increasing respiratory rate.',
        'That would be a current systemic change requiring assessment.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v02-r2',
      'remember',
      'recognize_cues',
      '09:05: Quinn remains stable. The team reviews the purpose of comparing both legs during the skin examination.',
      ['Chronic edema affects both ankles', 'Right-shin wound is localized'],
      'What does an opposite-limb comparison help establish?',
      'Comparing sides can distinguish a new localized difference from symmetrical chronic findings. It supplements rather than replaces the history and full examination.',
      'Recall why comparison helps interpret a local finding.'
    ),
    [
      [
        'Whether warmth, swelling or tenderness differs from the person’s usual pattern.',
        'This makes the local assessment more specific to the new change.',
      ],
      [
        'How much total fluid is retained because of heart or kidney dysfunction.',
        'The comparison helps characterize the limb pattern, but estimating systemic fluid excess needs weight, balance, respiratory and circulatory assessment.',
      ],
      [
        'Whether deeper tissue perfusion is adequate throughout both legs.',
        'Symmetry of visible swelling does not establish microvascular flow or the safety of deeper tissues.',
      ],
      [
        'Whether any new swelling is caused by thrombosis rather than infection.',
        'The examination can raise either concern, but comparison alone cannot establish the cause or exclude thrombosis.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v02-u1',
      'understand',
      'analyze_cues',
      '13:00: Quinn develops right-leg warmth, spreading tenderness and malaise. A clinician is assessing the wound.',
      [
        'Right leg now more tender than the left',
        'Temperature 37.6°C',
        'Diabetes and chronic corticosteroid treatment',
      ],
      'Why is the modest temperature insufficient reassurance?',
      'Medication and host response can affect how prominently fever appears. A localized worsening pattern with systemic symptoms still deserves assessment, especially in a person vulnerable to infection complications.',
      'Interpret fever alongside host factors and the current pattern.'
    ),
    [
      [
        'The local and systemic change remains important even without a high fever.',
        'This integrates current findings and host vulnerability.',
      ],
      [
        'The modest temperature makes venous stasis the most complete explanation.',
        'Stasis may coexist but does not explain the new asymmetric tenderness and malaise.',
      ],
      [
        'The temperature means resistant bacteria are more likely than a deep process.',
        'Temperature does not identify resistance or depth.',
      ],
      [
        'The corticosteroid history makes the pain a medication effect until cultures are positive.',
        'That overlooks the new local inflammatory pattern.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v02-u2',
      'understand',
      'analyze_cues',
      '13:10: The visible redness is subtle on Quinn’s darker skin tone, but the right leg is warmer, more swollen and tender. Assessment is ongoing.',
      [
        'New unilateral warmth',
        'Tenderness spreading',
        'Color change less prominent',
      ],
      'Which interpretation is most useful?',
      'Inflammation may be detected through warmth, swelling, tenderness and change from baseline even when erythema is less visually apparent. Color alone can underestimate local disease.',
      'Use several examination findings rather than one visual feature.'
    ),
    [
      [
        'The warmth, swelling and tenderness may show progression despite limited visible redness.',
        'Warmth, swelling and tenderness add important evidence when visible erythema is less apparent.',
      ],
      [
        'Minimal redness favors chronic edema enough to downgrade the new tenderness.',
        'That places too much weight on a less visible sign.',
      ],
      [
        'Color should be used as the primary comparison because tenderness is subjective.',
        'Tenderness and warmth add important evidence when interpreted with the history.',
      ],
      [
        'A photograph can replace repeat palpation until the next antibiotic dose.',
        'Images do not capture warmth, tenderness or systemic change.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v02-a1',
      'apply',
      'take_action',
      '14:00: Quinn becomes newly confused and the leg pain worsens. The nurse is reassessing and calling for help.',
      ['BP 96/58', 'HR 120', 'RR 28', 'Temperature 37.8°C'],
      'What should the nurse communicate as the reason for emergency escalation?',
      'Acute cerebral and circulatory changes may indicate systemic organ dysfunction. Their significance is not dependent on a high fever or a dramatic change in skin color.',
      'Escalate the organ-function trend as well as the local complaint.'
    ),
    [
      [
        'New confusion and circulatory change accompanying the worsening leg findings.',
        'This conveys the current threat and likely source context.',
      ],
      [
        'Failure of the redness to become clearly visible after the initial antibiotic.',
        'Visibility is not a useful treatment-response endpoint.',
      ],
      [
        'Chronic edema that may require a different compression plan.',
        'That does not convey the new systemic deterioration.',
      ],
      [
        'The need to wait for a wound culture before choosing a specialty team.',
        'Urgent assessment should not wait for organism identification.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v02-a2',
      'apply',
      'prioritize_hypotheses',
      '14:10: The emergency team is treating Quinn. The nurse reports rapidly spreading deep tenderness; the visible skin change is still limited.',
      [
        'New systemic compromise',
        'Deep tenderness beyond the wound',
        'No crepitus',
        'Antibiotic treatment has begun',
      ],
      'Which additional action should be prioritized with the team?',
      'A rapidly progressing painful process with systemic compromise can require urgent source-control assessment. Antibiotics and resuscitation do not remove the need to consider deeper infection.',
      'Add the specialty assessment needed for the evolving source concern.'
    ),
    [
      [
        'Request urgent surgical assessment for possible deeper involvement while stabilization continues.',
        'This addresses the potential source requiring intervention.',
      ],
      [
        'Use a full antibiotic observation period before considering a deeper source.',
        'That may delay needed assessment in a rapidly worsening patient.',
      ],
      [
        'Treat the chronic edema first to determine how much tenderness is infection-related.',
        'That does not address the immediate systemic and deep-tissue risk.',
      ],
      [
        'Seek a repeat superficial swab before contacting the surgical service.',
        'Sampling should not become a barrier to urgent assessment.',
      ],
    ]
  ),
  roles(
    base(
      'bloom-skin-v02-an1',
      'analyze',
      'analyze_cues',
      '14:20: The team distinguishes new disease findings from the longstanding leg appearance.',
      [
        'New confusion',
        'New unilateral deep tenderness',
        'Longstanding bilateral edema',
      ],
      'Determine the role of each finding in Quinn’s current assessment.',
      'New deep tenderness suggests local progression; confusion reflects systemic dysfunction. Chronic edema explains part of the baseline and predisposition but cannot account for the new acute illness.',
      'Separate acute local and systemic changes from baseline context.'
    ),
    [
      'Supports current local progression',
      'Supports systemic deterioration',
      'Provides historical context',
    ],
    [
      [
        'Right-leg tenderness now extends beyond the wound.',
        0,
        'This is a new local finding requiring assessment of deeper involvement.',
      ],
      [
        'Quinn is newly confused during the blood-pressure decline.',
        1,
        'This is a current organ-function change, not a chronic skin feature.',
      ],
      [
        'Both ankles were swollen at routine visits before this illness.',
        2,
        'This helps interpret baseline swelling without explaining the acute deterioration.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v02-an2',
      'analyze',
      'analyze_cues',
      '14:30: A colleague attributes the entire leg appearance to chronic venous disease. The emergency team is evaluating the source.',
      [
        'Usual edema bilateral',
        'New tenderness mainly right-sided',
        'Acute confusion and tachycardia',
        'Wound present on the right',
      ],
      'Which explanation best accounts for the pattern?',
      'Chronic venous changes can coexist with an acute infection. New asymmetry and systemic deterioration require a superimposed process to be assessed rather than assuming the baseline explains everything.',
      'Compare the explanatory power of baseline disease and a new process.'
    ),
    [
      [
        'An acute right-leg process may be superimposed on chronic venous changes and contribute to systemic illness.',
        'This accounts for both the baseline and the new findings.',
      ],
      [
        'A medication-related encephalopathy with a separate venous flare is the most complete explanation.',
        'Medication effects may contribute, but the synchronized new local progression and systemic decline require urgent assessment of an infectious source rather than assuming two unrelated causes.',
      ],
      [
        'The wound culture should determine whether the current systemic changes are clinically significant.',
        'Their significance is already apparent from the bedside change.',
      ],
      [
        'Corticosteroid treatment is the leading explanation for all the acute findings.',
        'The local progression and systemic change cannot safely be assigned to medication alone.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v02-e1',
      'evaluate',
      'evaluate_outcomes',
      '15:00: Quinn’s blood pressure improves after initial support, but the leg tenderness continues to spread. A colleague suggests waiting for the next antibiotic dose before further source review.',
      [
        'BP 108/64 with support',
        'HR 112',
        'Tenderness still progressing',
        'Surgical review requested',
      ],
      'Which response best evaluates the suggestion?',
      'Circulatory support can temporarily improve pressure while the underlying tissue source remains active. Ongoing local progression is a separate reason to preserve urgent source assessment.',
      'Evaluate local and systemic response independently before combining the conclusion.'
    ),
    [
      [
        'The supported pressure is encouraging, but progressive tenderness still requires urgent source assessment.',
        'This recognizes improvement without overlooking ongoing tissue risk.',
      ],
      [
        'Improved pressure is the strongest evidence that the antibiotic is controlling the local process.',
        'Support and antibiotics have different effects, and local progression contradicts that conclusion.',
      ],
      [
        'The next dose should provide a clearer diagnostic test than repeat local examination.',
        'Antibiotic response is not a safe gatekeeper for reassessment here.',
      ],
      [
        'The leg should be judged mainly by skin color now that circulation has improved.',
        'Color alone may underestimate deeper progression and is less apparent in this patient.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-skin-v02-e2',
      'evaluate',
      'evaluate_outcomes',
      '16:00: After further team care, Quinn is answering more appropriately and the tender area has stopped expanding over the last observation period. Definitive source decisions are ongoing.',
      [
        'Improved attention',
        'No further tenderness spread for one hour',
        'Still requiring close observation',
      ],
      'Which conclusion best fits the evidence?',
      'Stabilizing local findings and improving attention are favorable short-term trends. They do not establish the final depth, cause or resolution of the infection, so ongoing review remains necessary.',
      'Describe a favorable trend without converting it into diagnostic certainty.'
    ),
    [
      [
        'The current trajectory is more stable, but the source assessment and close reassessment remain necessary.',
        'This captures the limits of the short observation period.',
      ],
      [
        'The stable border excludes a deeper process and supports routine follow-up.',
        'A brief stable interval cannot exclude deeper disease.',
      ],
      [
        'Improved attention demonstrates that the chosen antibiotic covers the organism.',
        'Attention can improve with supportive care and does not establish susceptibility.',
      ],
      [
        'The modest temperature now confirms that the systemic concern has passed.',
        'Temperature remains only one part of the assessment.',
      ],
    ]
  ),
  build(
    base(
      'bloom-skin-v02-c1',
      'create',
      'generate_solutions',
      '16:10: Construct the next care plan while the team completes source assessment.',
      [
        'Immunocompromising risk factors',
        'Recent systemic compromise',
        'Color change not a reliable sole marker',
      ],
      'Build the observation and response bundle.',
      'Serial warmth, swelling, tenderness and function help follow local disease when color is less informative. Circulation and cognition show whether systemic effects are resolving or returning.',
      'Construct a whole-patient reassessment plan.'
    ),
    'care-plan',
    [
      {
        label: 'Action',
        why: 'Maintain prescribed treatment and urgent source review while documenting a reproducible local examination.',
        choices: [
          [
            'Continue the coordinated treatment and source-review plan with a timed local examination.',
            'This maintains treatment while tracking the actual process.',
          ],
          [
            'Assign the next systemic and limb checks while confirming the surgical team’s review plan.',
            'This ensures the important reassessments have clear ownership.',
          ],
          [
            'Downgrade the source review while waiting to see whether the next dose changes skin color.',
            'That endpoint is unreliable and delays the needed review.',
          ],
          [
            'Focus on restarting compression before completing the acute source assessment.',
            'Chronic management should not displace assessment of the acute illness.',
          ],
        ],
      },
      {
        label: 'Reassessment',
        why: 'Include warmth, tenderness, swelling, limb function, cognition and perfusion rather than color alone.',
        choices: [
          [
            'Trend tenderness, warmth and limb function alongside consciousness and circulation.',
            'This follows local and systemic response.',
          ],
          [
            'Compare both legs and the timed tender area while repeating pressure, pulse and attention checks.',
            'This captures new change against the chronic baseline.',
          ],
          [
            'Use the photographed skin color as the main evidence of recovery.',
            'An image misses warmth, tenderness and organ function.',
          ],
          [
            'Use temperature alone to decide whether the systemic illness is resolving.',
            'The earlier serious decline occurred without a high fever.',
          ],
        ],
      },
      {
        label: 'Escalation',
        why: 'Renewed organ dysfunction or rapid local progression requires immediate reassessment.',
        choices: [
          [
            'Call urgently for renewed confusion, hypotension or rapidly spreading deep tenderness.',
            'These changes signal a renewed systemic or local threat.',
          ],
          [
            'Escalate new limb dysfunction or any return of circulatory or cognitive decline immediately.',
            'This identifies actionable warning signs.',
          ],
          [
            'Request review if fever exceeds 39°C despite the next antipyretic.',
            'That misses deterioration with a blunted temperature response.',
          ],
          [
            'Wait for positive cultures before escalating further local progression.',
            'Microbiology should guide treatment but must not delay response to clinical deterioration.',
          ],
        ],
      },
    ]
  ),
  build(
    base(
      'bloom-skin-v02-c2',
      'create',
      'take_action',
      '16:20: Assemble the handoff for ongoing high-acuity observation.',
      [
        'Chronic bilateral edema',
        'New right-leg progression',
        'Confusion and hypotension earlier',
        'Recent short-term stabilization',
      ],
      'Build an accurate handoff without minimizing subtle skin findings.',
      'Separating baseline from acute change prevents chronic edema from explaining away the new illness. The next team needs the systemic trajectory and the specific local examination, not only a visual description.',
      'Communicate subtle local progression and its systemic significance.'
    ),
    'handoff',
    [
      {
        label: 'Situation',
        why: 'Distinguish chronic edema from the new right-leg process.',
        choices: [
          [
            'Chronic bilateral edema is unchanged; new right-leg warmth and deep tenderness preceded systemic decline.',
            'This separates baseline and acute findings.',
          ],
          [
            'A right-shin wound developed new asymmetric tenderness and swelling despite longstanding bilateral edema.',
            'The new asymmetry and tenderness distinguish this acute process from the usual bilateral edema.',
          ],
          [
            'Venous edema with a small wound and little visible redness.',
            'This minimizes the important new findings.',
          ],
          [
            'Leg discomfort likely related to chronic swelling, with confusion now improving.',
            'That assigns an unestablished explanation and omits the deterioration.',
          ],
        ],
      },
      {
        label: 'Assessment',
        why: 'Include the earlier organ-function changes and the limits of the favorable current trend.',
        choices: [
          [
            'Earlier hypotension and confusion improved with support; the source assessment is still active.',
            'This preserves severity and the remaining task.',
          ],
          [
            'Attention improved and tenderness has not spread for one hour; continued close checks are needed.',
            'This accurately states the short-term trend.',
          ],
          [
            'The stable tender area excludes a deeper infection.',
            'A short interval cannot establish that exclusion.',
          ],
          [
            'The low-grade temperature establishes that systemic infection is unlikely.',
            'Temperature alone cannot dismiss the earlier organ dysfunction.',
          ],
        ],
      },
      {
        label: 'Request',
        why: 'Specify continued local/systemic checks, source review and clear escalation triggers.',
        choices: [
          [
            'Continue the agreed treatment and source review; report renewed local spread or organ dysfunction immediately.',
            'Ongoing treatment, source review and rapid reporting of renewed dysfunction remain explicit responsibilities.',
          ],
          [
            'Please repeat the timed limb and systemic assessment and confirm the surgical review outcome.',
            'This closes the communication loop around the remaining decision.',
          ],
          [
            'Use the next culture result to decide whether more frequent observations are needed.',
            'Current clinical risk determines observation needs.',
          ],
          [
            'Return to routine wound follow-up if the next temperature remains below 38°C.',
            'That endpoint does not establish recovery from the acute illness.',
          ],
        ],
      },
    ]
  ),
]

const embolismAcute: CaseItem[] = [
  choice(
    base(
      'bloom-vte-v01-r1',
      'remember',
      'recognize_cues',
      '07:00: Taylor, 54, is stable after knee surgery. The nurse reviews the VTE prevention plan during the morning round.',
      [
        'Mobility reduced after surgery',
        'No chest symptoms',
        'Prescribed prophylaxis is documented',
      ],
      'Which factor increases the risk of venous stasis?',
      'Less movement reduces the calf-muscle pump that assists venous return. Surgery can add endothelial and coagulation risks, so prevention addresses several mechanisms.',
      'Recall a mechanism behind a documented VTE risk.'
    ),
    [
      [
        'Reduced walking and calf-muscle activity after surgery.',
        'Reduced calf-muscle contraction can slow venous return and contribute to venous stasis.',
      ],
      [
        'An increased respiratory rate during acute pain.',
        'That is not the mechanism of lower-limb venous stasis.',
      ],
      [
        'A normal oxygen saturation on room air.',
        'That is an oxygenation observation, not a venous-flow risk.',
      ],
      [
        'An early morning dose of prescribed analgesia.',
        'The relevant stasis mechanism is reduced mobility, not the dose timing itself.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v01-r2',
      'remember',
      'recognize_cues',
      '07:05: Taylor remains comfortable. The nurse explains what a pulmonary embolus is.',
      ['No current deterioration', 'Postoperative VTE prevention discussion'],
      'Where does a venous clot typically obstruct flow when it becomes a pulmonary embolus?',
      'A venous thrombus can travel through the right heart into a pulmonary artery. Obstructed pulmonary flow can impair gas exchange and increase right-ventricular workload.',
      'Recall the anatomic route underlying a later clinical pattern.'
    ),
    [
      [
        'Within the pulmonary arterial circulation.',
        'That is the usual destination of a venous embolus entering the lungs.',
      ],
      [
        'Within a coronary artery supplying the left ventricle.',
        'That describes a different arterial circulation.',
      ],
      [
        'Within a carotid artery supplying the brain.',
        'That is not the usual route of a venous clot through the right heart.',
      ],
      [
        'Within a pulmonary vein returning oxygenated blood to the heart.',
        'A venous embolus from a limb normally reaches the pulmonary arteries first.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v01-u1',
      'understand',
      'analyze_cues',
      '10:00: Taylor reports new calf swelling and tenderness. The nurse has requested same-day clinical assessment and is reviewing the current observations.',
      ['One calf newly larger', 'No dyspnea', 'SpO₂ 98% on room air'],
      'How should the normal saturation be interpreted?',
      'Pulse oximetry measures arterial oxygen saturation, not the presence of venous or pulmonary clot. A normal value does not exclude DVT or PE and should not erase a concerning symptom pattern.',
      'Explain the limit of a reassuring monitor value.'
    ),
    [
      [
        'It describes current oxygenation but does not exclude venous thromboembolism.',
        'This preserves the reason for clinical assessment.',
      ],
      [
        'It makes a venous clot an unlikely cause of the unilateral swelling.',
        'Pulse oximetry measures oxygen saturation and cannot establish whether a leg vein is thrombosed.',
      ],
      [
        'It confirms that pulmonary embolism has not occurred.',
        'PE can be present without a low saturation.',
      ],
      [
        'It makes the prophylaxis record more useful than the new limb findings.',
        'Prevention reduces risk but does not override new symptoms.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v01-u2',
      'understand',
      'analyze_cues',
      '10:10: While waiting for review, Taylor asks why prophylaxis does not make the swelling unimportant.',
      [
        'Prescribed prophylaxis received',
        'New unilateral symptoms',
        'Assessment arranged',
      ],
      'Which explanation is most accurate?',
      'Prophylactic therapy reduces risk but does not guarantee prevention. New compatible symptoms still require an assessment based on clinical probability and appropriate testing.',
      'Distinguish reduced risk from exclusion of disease.'
    ),
    [
      [
        'Prevention lowers risk, but a new symptom pattern still needs assessment.',
        'This accurately describes the purpose and limitation of prophylaxis.',
      ],
      [
        'A clot during prophylaxis mainly indicates that the recorded dose was missed.',
        'Breakthrough symptoms do not establish the reason or even confirm a clot.',
      ],
      [
        'Receiving prophylaxis shifts the main concern to bleeding as the cause of all swelling.',
        'Bleeding is one alternative but is not established by the prophylaxis record.',
      ],
      [
        'The response to the next prophylactic dose can distinguish clot from inflammation.',
        'Prophylaxis response is not a diagnostic test.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v01-a1',
      'apply',
      'take_action',
      '10:30: Taylor suddenly develops pleuritic chest discomfort and breathlessness. The nurse is at the bedside and calls for urgent help.',
      [
        'HR 118',
        'RR 30',
        'SpO₂ 96% on room air',
        'Recent surgery and new calf symptoms',
      ],
      'What should be prioritized?',
      'A pulmonary vascular event is a time-sensitive possibility in this context. ABC reassessment and urgent clinical review are warranted despite preserved saturation; anxiety may coexist but cannot account for the risk pattern without assessment.',
      'Respond to acute symptoms without waiting for hypoxemia.'
    ),
    [
      [
        'Urgent ABC assessment and escalation of possible PE with the symptom timeline and VTE risk.',
        'This addresses the acute cardiopulmonary change.',
      ],
      [
        'A coached-breathing trial before further escalation because oxygenation is preserved.',
        'That risks assigning the symptoms to anxiety before assessing a potentially dangerous cause.',
      ],
      [
        'Completion of the leg ultrasound before revising the cardiopulmonary plan.',
        'New chest symptoms change the priority and may need a different diagnostic pathway.',
      ],
      [
        'An extra analgesic dose followed by reassessment at the next scheduled observation.',
        'Pain relief alone does not address the new respiratory and circulatory pattern.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v01-a2',
      'apply',
      'prioritize_hypotheses',
      '10:40: During emergency review, Taylor becomes lightheaded and clammy. The team is reassessing the diagnostic and treatment plan.',
      ['BP 86/54', 'HR 132', 'RR 34', 'New presyncope'],
      'Which change should the nurse emphasize immediately?',
      'Pulmonary vascular obstruction can acutely increase right-ventricular afterload and reduce left-sided filling and systemic output. New hypotension and presyncope indicate potential hemodynamic compromise, not just discomfort.',
      'Recognize the development of circulatory threat.'
    ),
    [
      [
        'The new hypotension and presyncope suggest hemodynamic deterioration requiring immediate senior reassessment.',
        'This communicates the change that may alter urgency and treatment.',
      ],
      [
        'The persistent pleuritic pain is the most useful marker of embolus size.',
        'Pain severity does not reliably measure hemodynamic impact.',
      ],
      [
        'The earlier normal saturation supports keeping the original stable-patient pathway.',
        'An earlier oxygen value cannot override new circulatory instability.',
      ],
      [
        'The calf circumference should determine whether the chest findings are severe.',
        'Leg size does not establish cardiopulmonary severity.',
      ],
    ]
  ),
  roles(
    base(
      'bloom-vte-v01-an1',
      'analyze',
      'analyze_cues',
      '10:45: The emergency team reviews the developing pattern. Support and assessment continue.',
      ['Sudden chest symptoms', 'New hypotension', 'Recent surgery'],
      'Determine how each finding contributes to the concern for PE.',
      'The new chest symptoms support a current cardiopulmonary process; hypotension indicates severity. Recent surgery increases prior risk but is not proof of the diagnosis.',
      'Separate evidence of the current event, its severity and background risk.'
    ),
    [
      'Supports the current cardiopulmonary concern',
      'Supports hemodynamic deterioration',
      'Provides a background risk factor',
    ],
    [
      [
        'New pleuritic pain and unexplained breathlessness.',
        0,
        'These findings are compatible with PE but are not diagnostic on their own.',
      ],
      [
        'BP fell to 86/54 with presyncope.',
        1,
        'This signals current circulatory compromise.',
      ],
      [
        'Knee surgery with reduced mobility this week.',
        2,
        'This increases VTE risk and informs clinical probability.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v01-an2',
      'analyze',
      'analyze_cues',
      '10:55: A colleague attributes the tachycardia and breathlessness to postoperative pain. Emergency assessment is underway.',
      [
        'Abrupt pleuritic discomfort',
        'Unilateral calf symptoms',
        'New hypotension',
        'SpO₂ was initially 96%',
      ],
      'Which interpretation best accounts for the combined findings?',
      'Pain can increase pulse and respiratory rate, but it does not adequately account for the VTE pattern and new hemodynamic compromise. PE remains a priority while other causes of shock are assessed.',
      'Compare explanations by how much of the pattern they account for.'
    ),
    [
      [
        'PE remains a priority because the risk pattern and hypotension are not adequately explained by pain alone.',
        'This integrates probability and consequence without declaring a confirmed diagnosis.',
      ],
      [
        'Pain-related hyperventilation is most likely because saturation was initially preserved.',
        'A normal saturation does not exclude PE or explain the new hypotension.',
      ],
      [
        'Postoperative atelectasis best accounts for the calf symptoms and circulatory decline.',
        'That explanation does not cover the whole pattern.',
      ],
      [
        'Medication-related vasodilation should replace PE as the main concern until imaging is available.',
        'Medication effects may coexist, but they do not justify discarding the current vascular concern.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v01-e1',
      'evaluate',
      'evaluate_outcomes',
      '11:15: After initial support, Taylor’s pressure is higher but remains below baseline. A colleague proposes routine ward observation while awaiting testing.',
      [
        'BP 98/60 with support',
        'HR 120',
        'Recent presyncope',
        'Still breathless',
      ],
      'Which response best evaluates that plan?',
      'A supported pressure may temporarily improve while right-heart and systemic perfusion risks remain. Recent instability and unresolved symptoms require a monitored plan appropriate to the current severity.',
      'Evaluate level of care against the full recent trajectory.'
    ),
    [
      [
        'Request a monitored care plan and senior reassessment because the recent instability remains clinically important.',
        'This does not mistake partial supported improvement for a low-risk course.',
      ],
      [
        'Routine observation is reasonable once systolic pressure rises above its lowest reading.',
        'A small improvement does not establish stable perfusion.',
      ],
      [
        'The respiratory rate alone should determine whether further monitoring is needed.',
        'Severity requires circulation, symptoms and organ function as well.',
      ],
      [
        'The planned scan makes another clinical reassessment unnecessary until results return.',
        'Testing does not replace bedside monitoring during possible instability.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v01-e2',
      'evaluate',
      'evaluate_outcomes',
      '12:00: PE has been confirmed and specialist treatment is underway. Taylor is less breathless but still requires monitoring.',
      [
        'Pressure closer to baseline',
        'Lower oxygen support',
        'Anticoagulant treatment started',
        'No active bleeding observed',
      ],
      'Which outcome statement is most accurate?',
      'Improving cardiorespiratory observations indicate a favorable current response. Anticoagulation limits further clot formation; it does not demonstrate immediate disappearance of existing emboli, and bleeding surveillance remains necessary.',
      'Evaluate clinical improvement while retaining treatment and complication monitoring.'
    ),
    [
      [
        'Current physiology is improving, while ongoing perfusion and bleeding surveillance remain necessary.',
        'This states the observed response and remaining risks.',
      ],
      [
        'Starting anticoagulation confirms that the obstructing clot has dissolved.',
        'Anticoagulation is not proof of immediate clot removal.',
      ],
      [
        'Less breathlessness makes the earlier hypotension less relevant to the monitoring plan.',
        'Recent severity remains important in choosing ongoing care.',
      ],
      [
        'No bleeding at this check establishes that treatment has low future bleeding risk.',
        'Bleeding risk requires continued assessment.',
      ],
    ]
  ),
  build(
    base(
      'bloom-vte-v01-c1',
      'create',
      'generate_solutions',
      '12:10: Construct the ongoing plan after confirmed PE with recent hemodynamic compromise.',
      [
        'Improving but recently unstable',
        'Specialist treatment underway',
        'Bleeding surveillance required',
      ],
      'Build a monitored care bundle.',
      'Obstruction can strain the right ventricle and reduce systemic output. Serial circulation and respiratory assessment detects renewed compromise, while treatment adds a separate need to watch for bleeding.',
      'Integrate response assessment and treatment safety.'
    ),
    'care-plan',
    [
      {
        label: 'Action',
        why: 'Continue specialist-directed monitored care and verify the prescribed anticoagulant plan.',
        choices: [
          [
            'Continue the agreed monitored care and confirm the treatment and escalation plan.',
            'This preserves care appropriate to recent instability.',
          ],
          [
            'Coordinate ongoing cardiopulmonary monitoring and verify anticoagulant administration with the team.',
            'This combines treatment continuity and reassessment.',
          ],
          [
            'Return to routine observations once the next saturation is normal.',
            'Saturation alone does not establish circulatory stability.',
          ],
          [
            'Prioritize repeat leg measurement before reviewing current cardiopulmonary status.',
            'The acute risk is now cardiopulmonary compromise.',
          ],
        ],
      },
      {
        label: 'Reassessment',
        why: 'Trend perfusion, breathing and bleeding rather than relying on one improved value.',
        choices: [
          [
            'Trend pressure, pulse, consciousness, urine output, breathing and signs of bleeding.',
            'This tests systemic response and treatment harm.',
          ],
          [
            'Compare circulatory and respiratory support needs with the recent baseline and repeat bleeding checks.',
            'This integrates the relevant improvement and risk measures.',
          ],
          [
            'Use the pain score as the main marker of hemodynamic recovery.',
            'Analgesia may reduce pain without restoring pulmonary flow or systemic organ perfusion.',
          ],
          [
            'Use normal saturation to exclude renewed pulmonary vascular compromise.',
            'Preserved saturation cannot exclude a new circulatory problem.',
          ],
        ],
      },
      {
        label: 'Escalation',
        why: 'New hypotension, syncope, increasing respiratory support or significant bleeding requires immediate review.',
        choices: [
          [
            'Call urgently for renewed hypotension, syncope, worsening breathing or significant bleeding.',
            'These are actionable deterioration and treatment-safety triggers.',
          ],
          [
            'Activate the agreed response for circulatory decline, new severe breathlessness or a major bleeding concern.',
            'This covers both the disease and treatment risks.',
          ],
          [
            'Wait for the next scan before reporting a recurrent pressure drop.',
            'A clinical decline requires response before another image.',
          ],
          [
            'Use increasing calf swelling as the main trigger for urgent reassessment.',
            'Leg findings do not capture the acute cardiopulmonary threat.',
          ],
        ],
      },
    ]
  ),
  build(
    base(
      'bloom-vte-v01-c2',
      'create',
      'take_action',
      '12:20: Assemble the transfer handoff for monitored care.',
      [
        'Postoperative calf symptoms',
        'Acute pleuritic dyspnea then hypotension',
        'PE confirmed',
        'Specialist treatment underway',
      ],
      'Build the handoff that conveys recent severity.',
      'The receiving team needs the progression to circulatory compromise even when current values are better. Treatment status and unresolved monitoring responsibilities prevent false reassurance from an improved saturation.',
      'Communicate the event, response and escalation needs.'
    ),
    'handoff',
    [
      {
        label: 'Situation',
        why: 'Preserve the symptom and deterioration sequence.',
        choices: [
          [
            'Postoperative calf symptoms were followed by sudden dyspnea, pleuritic pain and hypotension; PE is confirmed.',
            'This explains the clinical course and diagnosis.',
          ],
          [
            'Confirmed PE after new leg symptoms and abrupt chest symptoms, with presyncope during the pressure decline.',
            'This communicates both event and severity.',
          ],
          [
            'Postoperative pain with a reassuring initial oxygen saturation.',
            'This minimizes the confirmed vascular event.',
          ],
          [
            'Confirmed PE, now comfortable after analgesia.',
            'This omits the important hemodynamic course.',
          ],
        ],
      },
      {
        label: 'Assessment',
        why: 'Include partial response and recent instability rather than only the latest number.',
        choices: [
          [
            'Pressure and breathing are improving with treatment after a low of 86/54.',
            'This preserves the trajectory and recent severity.',
          ],
          [
            'Less breathless, but recent supported circulation still requires monitored reassessment.',
            'This accurately states improvement and remaining needs.',
          ],
          [
            'Normal saturation confirms that pulmonary flow is now adequate.',
            'Saturation does not establish pulmonary vascular or systemic perfusion recovery.',
          ],
          [
            'Reduced chest pain establishes a low-risk PE course.',
            'Chest pain can improve despite persistent right-heart strain or circulatory risk.',
          ],
        ],
      },
      {
        label: 'Request',
        why: 'Specify ongoing specialist treatment, perfusion monitoring and bleeding surveillance.',
        choices: [
          [
            'Continue the specialist plan, cardiopulmonary reassessment and bleeding checks; escalate renewed instability immediately.',
            'This hands over the necessary next actions.',
          ],
          [
            'Confirm treatment timing and report new hypotension, syncope, respiratory deterioration or bleeding promptly.',
            'This makes the receiving responsibilities explicit.',
          ],
          [
            'Use the next normal saturation to step down to routine observations.',
            'That single value is inadequate for the level-of-care decision.',
          ],
          [
            'Repeat leg ultrasound before changing monitoring if chest symptoms recur.',
            'Acute chest recurrence requires immediate clinical reassessment.',
          ],
        ],
      },
    ]
  ),
]

const embolismBleeding: CaseItem[] = [
  choice(
    base(
      'bloom-vte-v02-r1',
      'remember',
      'recognize_cues',
      '08:00: Devon, 71, is stable on day three of apixaban treatment for a confirmed proximal DVT. The nurse reviews the medicine with the team.',
      [
        'No current chest symptoms',
        'No reported bleeding',
        'Apixaban prescribed for DVT',
      ],
      'What is the intended effect of apixaban?',
      'Factor Xa inhibition reduces thrombin generation and further clot formation. The drug does not directly dissolve existing thrombus, so symptom and safety reassessment remain necessary.',
      'Recall the treatment mechanism without assuming immediate clot removal.'
    ),
    [
      [
        'Reduce further coagulation and clot extension through factor Xa inhibition.',
        'Factor Xa inhibition reduces thrombin generation and limits further clot formation.',
      ],
      [
        'Directly dissolve the existing thrombus within minutes.',
        'That describes a thrombolytic effect rather than apixaban’s action.',
      ],
      [
        'Prevent platelet aggregation through irreversible cyclooxygenase inhibition.',
        'That is the principal mechanism of aspirin.',
      ],
      [
        'Increase venous return by removing extracellular leg fluid.',
        'Apixaban is not a diuretic or mechanical pump.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v02-r2',
      'remember',
      'recognize_cues',
      '08:05: Devon remains well. The team reviews information needed to assess anticoagulant safety.',
      [
        'Current anticoagulant dose documented',
        'Kidney function and blood count available',
      ],
      'Which observation is a direct possible sign of gastrointestinal bleeding?',
      'Melena can result when blood is digested in the gastrointestinal tract. It needs assessment in context, especially during anticoagulation; not every dark stool has the same cause.',
      'Recognize a possible bleeding cue that requires verification.'
    ),
    [
      [
        'New black, tarry stool.',
        'This can represent digested blood and warrants assessment.',
      ],
      [
        'Unchanged ankle edema after the first treatment doses.',
        'Edema can persist and is not a direct GI bleeding sign.',
      ],
      [
        'A normal INR during factor Xa inhibitor treatment.',
        'INR does not establish apixaban effect or exclude bleeding.',
      ],
      [
        'Mild calf tenderness with walking.',
        'This relates to the limb problem rather than gastrointestinal blood loss.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v02-u1',
      'understand',
      'analyze_cues',
      '11:00: Devon reports a black, sticky stool and new fatigue. The nurse has requested prompt review and is checking the observations.',
      [
        'Apixaban dose given at 08:00',
        'No iron or bismuth use reported',
        'Hemoglobin 10.6 → 8.4 g/dL',
        'No substantial IV fluid was given during this interval',
      ],
      'Why is the combination more concerning than stool color alone?',
      'A falling hemoglobin alongside a compatible stool description supports possible blood loss. Reduced hemoglobin lowers oxygen-carrying capacity even when saturation of the remaining hemoglobin is normal.',
      'Connect a symptom to an independent measure of potential blood loss.'
    ),
    [
      [
        'The hemoglobin decline and compatible stool description support possible clinically important blood loss.',
        'The two findings strengthen concern beyond color alone.',
      ],
      [
        'The hemoglobin fall mainly reflects dilution, with the stool change assessed as a separate dietary effect.',
        'There is no substantial fluid exposure to support dilution as the main explanation. The new tarry stool and falling hemoglobin together make blood loss important to assess.',
      ],
      [
        'A pre-existing anemia is the most useful explanation for the low value, with the stool assessed separately.',
        'The measured fall from an earlier value is an acute change that a pre-existing anemia alone does not explain. Separating it from the compatible stool finding risks missing blood loss.',
      ],
      [
        'The INR should determine whether the stool and hemoglobin changes represent anticoagulant-related bleeding.',
        'INR is not a reliable measure of apixaban effect. A normal result would not dismiss the current stool and hemoglobin findings.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v02-u2',
      'understand',
      'analyze_cues',
      '11:10: Devon is mildly breathless, but SpO₂ is 98% on room air. The team is assessing both bleeding and thromboembolic possibilities.',
      [
        'Hemoglobin 8.4 g/dL',
        'New exertional breathlessness',
        'Normal current saturation',
      ],
      'Why can oxygen delivery still be reduced?',
      'Saturation reports the proportion of hemoglobin carrying oxygen, not the total amount of hemoglobin. Anemia can reduce arterial oxygen content despite a normal saturation.',
      'Distinguish oxygen saturation from oxygen-carrying capacity.'
    ),
    [
      [
        'There is less hemoglobin available to carry oxygen even when the remaining hemoglobin is well saturated.',
        'This connects anemia to reduced oxygen content.',
      ],
      [
        'A normal saturation demonstrates that the low hemoglobin is not physiologically important.',
        'Saturation does not measure oxygen content or tissue delivery by itself.',
      ],
      [
        'Preserved saturation means the circulation can compensate for the lower hemoglobin without reducing delivery.',
        'Compensatory blood flow may help, but it cannot be inferred from saturation. Oxygen content falls with hemoglobin concentration, and delivery also depends on cardiac output.',
      ],
      [
        'Breathlessness with normal saturation is better explained by anxiety than anemia.',
        'The hemoglobin decline provides a plausible physiologic contributor that still needs clinical assessment.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v02-a1',
      'apply',
      'take_action',
      '11:20: Devon becomes lightheaded at rest. The nurse is at the bedside and calls for urgent clinical help.',
      [
        'BP 90/56',
        'HR 124',
        'New tarry stool',
        'Confirmed DVT on anticoagulation',
      ],
      'Which communication best supports the immediate response?',
      'Possible active blood loss with circulatory compromise requires emergency assessment. The known DVT and anticoagulant exposure remain important because treatment decisions must balance thrombosis and bleeding risks.',
      'Escalate instability with the treatment context needed for a balanced response.'
    ),
    [
      [
        'Possible active GI bleeding with new hemodynamic compromise; report the DVT, last apixaban dose and hemoglobin trend.',
        'This conveys the acute threat and information needed for urgent decisions.',
      ],
      [
        'Likely anticoagulant intolerance; request a routine change to another oral agent.',
        'A routine substitution does not address the current unstable possible bleed.',
      ],
      [
        'Possible recurrent PE; prioritize that explanation without mentioning the stool change.',
        'That omits strong evidence for a competing cause of instability.',
      ],
      [
        'Anemia with preserved oxygen saturation; ask whether the next routine blood count can be brought forward.',
        'The clinical deterioration requires more than an earlier routine test.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v02-a2',
      'apply',
      'prioritize_hypotheses',
      '11:30: The responding team is stabilizing Devon. A further anticoagulant dose is due later, and the nurse is reviewing the medication plan.',
      [
        'Possible active bleeding',
        'Recent proximal DVT',
        'Renal function worse than baseline',
        'Last dose time known',
      ],
      'What should be clarified now?',
      'Bleeding, recent thrombosis and renal function can all influence the clinician’s anticoagulation and reversal decisions. An explicit plan prevents both inadvertent continued exposure during major bleeding and an unplanned prolonged interruption.',
      'Secure a specific medication plan while both major risks are assessed.'
    ),
    [
      [
        'Obtain an explicit urgent prescribing plan for the next dose and any reversal or alternative treatment, using bleeding severity and thrombosis risk.',
        'This preserves individualized decisions and nursing medication safety.',
      ],
      [
        'Continue every scheduled dose because a proximal DVT makes interruption inappropriate.',
        'Active significant bleeding can change the treatment balance.',
      ],
      [
        'Stop anticoagulation indefinitely and remove it from the medication list.',
        'An unplanned permanent stop ignores ongoing thrombosis risk and requires a clinician-led decision.',
      ],
      [
        'Use the INR result to decide independently whether the next apixaban dose is safe.',
        'INR does not establish apixaban activity or settle the bleeding decision.',
      ],
    ]
  ),
  roles(
    base(
      'bloom-vte-v02-an1',
      'analyze',
      'analyze_cues',
      '11:40: The team compares evidence for the current deterioration and factors affecting treatment.',
      [
        'Tarry stool and hemoglobin fall',
        'Hypotension and tachycardia',
        'Recent confirmed DVT',
      ],
      'Determine how each finding contributes to the current clinical judgment.',
      'The stool and hemoglobin trend support possible active bleeding, while hypotension and tachycardia indicate its potential systemic effect. The recent DVT remains a competing treatment risk, not an explanation for every new finding.',
      'Separate source evidence, current severity and the competing treatment risk.'
    ),
    [
      'Supports possible current blood loss',
      'Supports hemodynamic deterioration',
      'Defines a competing thrombosis risk',
    ],
    [
      [
        'New tarry stool with hemoglobin falling from 10.6 to 8.4 g/dL.',
        0,
        'Together these support a possible gastrointestinal source requiring evaluation.',
      ],
      [
        'BP 90/56 with pulse 124 and lightheadedness.',
        1,
        'These are current circulatory findings requiring immediate response.',
      ],
      [
        'Proximal DVT confirmed three days ago.',
        2,
        'This makes the duration and alternatives for any anticoagulation interruption clinically important.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v02-an2',
      'analyze',
      'analyze_cues',
      '11:50: A colleague says that all breathlessness must now be due to anemia. Devon still reports new chest tightness during the review.',
      [
        'Recent proximal DVT',
        'Possible GI bleeding',
        'New chest symptom',
        'Initial saturation normal',
      ],
      'Which interpretation best preserves the differential?',
      'Anemia and blood loss can impair oxygen delivery, but recent DVT leaves PE as another relevant possibility. A strong competing explanation should refine assessment rather than close it before the new chest symptoms are evaluated.',
      'Avoid replacing one premature conclusion with another.'
    ),
    [
      [
        'Blood loss is a strong explanation for instability, but new chest symptoms and recent DVT still warrant assessment for PE and other causes.',
        'This integrates competing risks without declaring two confirmed diagnoses.',
      ],
      [
        'The hemoglobin fall is sufficient to exclude pulmonary embolism as a contributor.',
        'Anemia can explain some symptoms while a pulmonary embolus remains a separate possible contributor.',
      ],
      [
        'The recent anticoagulant doses make PE irrelevant to the new chest symptoms.',
        'Treatment lowers risk but does not guarantee exclusion.',
      ],
      [
        'Normal initial saturation makes anxiety the best explanation for the chest symptom.',
        'That value cannot rule out either impaired oxygen delivery or PE.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v02-e1',
      'evaluate',
      'evaluate_outcomes',
      '12:30: The team’s emergency bleeding plan is underway. Devon’s pressure improves, and a colleague proposes restarting the original medication schedule without another review.',
      [
        'BP 104/64 after support',
        'No new stool since 11:00',
        'Hemoglobin trend still under review',
        'Recent DVT remains active',
      ],
      'Which response best evaluates that proposal?',
      'A supported pressure and a short interval without another stool do not establish hemostasis. Restart timing and treatment choice require a documented balance of bleeding control and thrombotic risk.',
      'Evaluate medication resumption using unresolved risks rather than a single improved sign.'
    ),
    [
      [
        'Request a documented reassessment of bleeding control and thrombosis risk before the next dose decision.',
        'This updates the medication plan to the current evidence.',
      ],
      [
        'Resume the original schedule because pressure is closer to baseline.',
        'Pressure response alone does not establish that bleeding has stopped.',
      ],
      [
        'Keep anticoagulation stopped until the DVT symptoms resolve.',
        'Symptom resolution is not an adequate basis for the treatment plan or interruption duration.',
      ],
      [
        'Use absence of another stool as the main evidence that the bleeding concern has ended.',
        'Bleeding may continue or recur without an immediate bowel movement.',
      ],
    ]
  ),
  choice(
    base(
      'bloom-vte-v02-e2',
      'evaluate',
      'evaluate_outcomes',
      '14:00: Devon is more alert and no longer lightheaded at rest. The team has documented the current anticoagulation and bleeding-investigation plan.',
      [
        'Pressure stable on the current support plan',
        'Repeat hemoglobin pending',
        'No new chest symptoms during this check',
      ],
      'Which conclusion is best supported?',
      'Improved symptoms and circulation indicate short-term stabilization. They do not prove that bleeding is controlled, restore hemoglobin, or exclude thromboembolic complications, so planned reassessment remains essential.',
      'Report stabilization with its practical limits.'
    ),
    [
      [
        'There is short-term clinical improvement, with bleeding and thrombosis follow-up still required.',
        'This matches the observations without overstating certainty.',
      ],
      [
        'Normal current saturation and improved alertness establish normal tissue oxygen delivery.',
        'Hemoglobin and circulation still influence delivery.',
      ],
      [
        'No new chest symptoms confirms that PE is excluded.',
        'A symptom-free interval is not a diagnostic exclusion.',
      ],
      [
        'The medication plan can now be followed without further bleeding assessment.',
        'The plan requires ongoing safety surveillance and review of new results.',
      ],
    ]
  ),
  build(
    base(
      'bloom-vte-v02-c1',
      'create',
      'generate_solutions',
      '14:10: Build the next shift’s plan after stabilization of possible bleeding during recent DVT treatment.',
      [
        'Recent proximal DVT',
        'Possible GI bleeding',
        'Medication plan documented',
        'Hemoglobin reassessment due',
      ],
      'Build a plan that protects against both bleeding and thrombosis.',
      'Reduced red-cell mass and recurrent blood loss can impair oxygen delivery. Interrupting or changing anticoagulation also affects thrombosis protection, so the plan needs explicit treatment ownership and observation of both risks.',
      'Integrate competing treatment risks in one coordinated plan.'
    ),
    'care-plan',
    [
      {
        label: 'Action',
        why: 'Follow the explicit current medication and investigation plan and confirm the next review responsibility.',
        choices: [
          [
            'Confirm the documented anticoagulation, bleeding-investigation and next-review plan with the team.',
            'This prevents an unplanned dose or interruption.',
          ],
          [
            'Reconcile last dose and current orders, and assign follow-up of the planned hemoglobin and clinical review.',
            'This makes treatment and reassessment responsibilities clear.',
          ],
          [
            'Return to the admission medication schedule when pressure is stable.',
            'That may contradict the current bleeding plan.',
          ],
          [
            'Omit all future anticoagulant doses until calf tenderness resolves.',
            'An unplanned interruption ignores the active DVT and requires clinician-led review.',
          ],
        ],
      },
      {
        label: 'Reassessment',
        why: 'Trend circulation, hemoglobin and bleeding while watching for new cardiopulmonary symptoms.',
        choices: [
          [
            'Trend perfusion, blood count, stool or other bleeding, and new chest or breathing symptoms.',
            'These observations cover recurrent blood loss as well as possible new cardiopulmonary complications.',
          ],
          [
            'Compare serial pressure and symptoms with hemoglobin and bleeding observations; assess any new chest change promptly.',
            'This follows response and possible complications.',
          ],
          [
            'Use INR and oxygen saturation as the main measures of anticoagulant and bleeding safety.',
            'Neither establishes apixaban effect or oxygen content.',
          ],
          [
            'Track calf tenderness alone to decide whether the medication change is working.',
            'That omits bleeding and cardiopulmonary complications.',
          ],
        ],
      },
      {
        label: 'Escalation',
        why: 'Recurrent instability, significant bleeding or new acute cardiopulmonary symptoms requires urgent reassessment.',
        choices: [
          [
            'Escalate recurrent hypotension, syncope, significant bleeding or acute chest/breathing symptoms immediately.',
            'This makes both hazard pathways actionable.',
          ],
          [
            'Call urgently for renewed perfusion decline, a major bleeding change or new unexplained dyspnea.',
            'These changes can indicate recurrent blood loss or a thromboembolic complication requiring urgent review.',
          ],
          [
            'Wait for the repeat hemoglobin result before reporting a new pressure drop.',
            'Clinical deterioration needs action before the test result.',
          ],
          [
            'Use another tarry stool as the threshold for contacting the team again.',
            'Important bleeding or thrombotic deterioration can occur without that sign.',
          ],
        ],
      },
    ]
  ),
  build(
    base(
      'bloom-vte-v02-c2',
      'create',
      'take_action',
      '14:20: Construct Devon’s handoff to the evening nurse.',
      [
        'DVT treated with apixaban',
        'Last dose 08:00',
        'Tarry stool, hemoglobin fall and hypotension',
        'Current individualized plan documented',
      ],
      'Build a handoff that preserves the competing risks and medication decisions.',
      'Dose timing and the new bleeding pattern help the next team interpret ongoing risk. A clear handoff distinguishes observed improvement from confirmed hemostasis and identifies who will review the treatment plan.',
      'Communicate treatment exposure, current response and review responsibilities.'
    ),
    'handoff',
    [
      {
        label: 'Situation',
        why: 'State the active DVT, anticoagulant exposure and acute bleeding concern.',
        choices: [
          [
            'Recent proximal DVT on apixaban; last dose 08:00, followed by tarry stool and a hemoglobin fall.',
            'This provides the competing condition and exposure timing.',
          ],
          [
            'Devon is being treated for a three-day-old proximal DVT and developed possible GI bleeding after the morning dose.',
            'This identifies the treatment context without asserting the drug is the sole cause.',
          ],
          [
            'DVT with fatigue and normal current oxygen saturation.',
            'This omits the important bleeding and circulatory event.',
          ],
          [
            'Medication intolerance now resolved after initial treatment.',
            'This overstates resolution and does not describe the actual findings.',
          ],
        ],
      },
      {
        label: 'Assessment',
        why: 'Preserve the documented blood loss evidence and recent circulatory compromise.',
        choices: [
          [
            'Hemoglobin fell 10.6 to 8.4 g/dL; BP reached 90/56 and is now improved after support.',
            'The receiving nurse can see the extent of the hemoglobin decline, the worst pressure and the response to support.',
          ],
          [
            'Tarry stool and hypotension prompted emergency review; Devon is more alert but bleeding control is not yet established.',
            'This communicates improvement with the unresolved question.',
          ],
          [
            'No second stool means active bleeding has stopped.',
            'A short observation interval cannot establish hemostasis.',
          ],
          [
            'Normal saturation establishes adequate oxygen delivery despite anemia.',
            'Saturation does not measure hemoglobin concentration or systemic delivery.',
          ],
        ],
      },
      {
        label: 'Request',
        why: 'Preserve the current orders and the need for review of both bleeding control and thrombosis protection.',
        choices: [
          [
            'Follow the documented medication plan, obtain scheduled reassessment and escalate bleeding or new cardiopulmonary change promptly.',
            'This provides the next duties and triggers.',
          ],
          [
            'Confirm who will review the repeat hemoglobin and next anticoagulant decision; continue both bleeding and VTE surveillance.',
            'Naming who reviews the result and next dose prevents an unplanned interruption or inappropriate administration.',
          ],
          [
            'Restart the admission schedule if the next pressure remains stable.',
            'That bypasses the individualized prescribing decision.',
          ],
          [
            'Continue withholding anticoagulation until leg swelling has fully resolved.',
            'That assigns an unplanned duration using the wrong endpoint.',
          ],
        ],
      },
    ]
  ),
]

const reference = (title: string, url: string) => ({ title, url })
export const infectionPerfusionCases: ClinicalCase[] = [
  {
    id: 'case-room-fever-neuro',
    sourceCaseId: 'fever-neuro',
    revision: '2026-12-08.1-bloom',
    progression: 'blooms',
    scoringModel: 'equal-decisions-v1',
    reviewStatus: 'draft',
    title: 'Fever and headache',
    topic: 'Infection and neurologic change',
    summary:
      'Recognize a changed headache, follow neurologic decline and coordinate urgent care.',
    practiceCollectionId: 'neuro_template',
    studyTopicId: 'neurologic-trends',
    references: [
      reference(
        'NICE NG240: bacterial meningitis recognition and management',
        'https://www.nice.org.uk/guidance/ng240/chapter/Recommendations'
      ),
    ],
    variants: [
      {
        id: 'v01',
        label: 'A changed headache',
        patient: 'Avery Cole, 27, normally alert with a history of migraine.',
        handoff:
          '08:00: Avery is alert and comfortable during a supervised prebrief. Conversation and limb movement are normal. Migraine is part of the history, but there is no acute headache or fever now. Routine care continues while the initial assessment concepts are reviewed.',
        items: feverYoung,
      },
      {
        id: 'v02',
        label: 'Subtle fever, new confusion',
        patient:
          'Robin Ellis, 72, normally conversant and independent; chronic neck arthritis.',
        handoff:
          '14:00: Robin is alert and speaking normally during admission review. Family confirms the usual cognitive baseline. Neck movement has been limited by arthritis for years. No acute neurologic symptoms are present during this initial review.',
        items: feverOlder,
      },
    ],
  },
  {
    id: 'case-room-pancreas-balance',
    sourceCaseId: 'pancreas-balance',
    revision: '2026-12-08.1-bloom',
    progression: 'blooms',
    scoringModel: 'equal-decisions-v1',
    reviewStatus: 'draft',
    title: 'Pancreatitis',
    topic: 'Fluid balance and organ tolerance',
    summary:
      'Balance changing perfusion, respiratory tolerance and nutrition needs.',
    practiceCollectionId: 'multisystem_core_shock',
    studyTopicId: 'renal-metabolic',
    references: [
      reference(
        'NICE NG104: pancreatitis',
        'https://www.nice.org.uk/guidance/ng104/chapter/Recommendations'
      ),
      reference(
        'NICE CG174: intravenous fluid therapy',
        'https://www.nice.org.uk/guidance/cg174/chapter/Recommendations'
      ),
      reference(
        'American College of Gastroenterology: 2024 acute pancreatitis guideline highlights',
        'https://webfiles.gi.org/links/journals/AJG-Clinical-Guidelines-Highlights-Acute-Pancreatitis-2024-FINAL.pdf'
      ),
    ],
    variants: [
      {
        id: 'v01',
        label: 'Losses and low output',
        patient: 'Sam Rivera, 46, admitted with mild acute pancreatitis.',
        handoff:
          '07:00: Sam is stable after admission. BP is 122/76, urine output is 0.8 mL/kg/h and breathing is comfortable on room air. The nurse reviews baseline observations before the round; no acute perfusion problem is present yet.',
        items: pancreasLoss,
      },
      {
        id: 'v02',
        label: 'Limited fluid tolerance',
        patient:
          'Morgan Vale, 75, admitted with pancreatitis and compensated heart failure.',
        handoff:
          '06:00: Morgan is stable with clear lungs, no orthopnea and SpO₂ 95% on room air. Cardiac and renal reserve will matter when the team reviews fluid needs. The initial questions review baseline concepts before any new deterioration.',
        items: pancreasCongestion,
      },
    ],
  },
  {
    id: 'case-room-skin-systemic',
    sourceCaseId: 'skin-systemic',
    revision: '2026-12-08.1-bloom',
    progression: 'blooms',
    scoringModel: 'equal-decisions-v1',
    reviewStatus: 'draft',
    title: 'Skin infection',
    topic: 'Local findings and systemic deterioration',
    summary:
      'Look beyond the surface as pain, tissue findings and organ function change.',
    practiceCollectionId: 'sepsis_septic_shock',
    studyTopicId: 'assessment-safety',
    references: [
      reference(
        'NICE NG141: cellulitis reassessment',
        'https://www.nice.org.uk/guidance/ng141/chapter/Recommendations'
      ),
      reference(
        'IDSA: skin and soft-tissue infection guideline',
        'https://www.idsociety.org/practice-guideline/skin-and-soft-tissue-infections/'
      ),
      reference(
        'CDC: clinical guidance for type II necrotizing fasciitis',
        'https://www.cdc.gov/group-a-strep/hcp/clinical-guidance/necrotizing-fasciitis.html'
      ),
    ],
    variants: [
      {
        id: 'v01',
        label: 'Pain beyond the redness',
        patient: 'Lee Morgan, 42, with a small forearm abrasion.',
        handoff:
          '08:00: Lee has a small abrasion, localized redness and pain of 2/10. The hand is warm with normal movement. Observations are stable. The nurse establishes a baseline before the later change in symptoms.',
        items: skinPain,
      },
      {
        id: 'v02',
        label: 'Subtle surface changes',
        patient:
          'Quinn Hayes, 68, with diabetes, chronic corticosteroid treatment and longstanding bilateral leg edema.',
        handoff:
          '09:00: Quinn is alert and comfortable at a wound review. A small right-shin wound is present, with the usual bilateral ankle edema. The nurse documents baseline skin and limb findings before the illness evolves.',
        items: skinRisk,
      },
    ],
  },
  {
    id: 'case-room-leg-to-lung',
    sourceCaseId: 'leg-to-lung',
    revision: '2026-12-08.1-bloom',
    progression: 'blooms',
    scoringModel: 'equal-decisions-v1',
    reviewStatus: 'draft',
    title: 'DVT and pulmonary embolism',
    topic: 'Thrombosis, perfusion and bleeding',
    summary:
      'Follow a changing vascular risk and balance treatment against bleeding.',
    practiceCollectionId: 'vascular_disease_core',
    studyTopicId: 'assessment-safety',
    references: [
      reference(
        'AHA/ACC: 2026 acute pulmonary embolism guideline',
        'https://www.jacc.org/doi/10.1016/j.jacc.2025.11.005'
      ),
      reference(
        'NICE NG158: venous thromboembolic disease',
        'https://www.nice.org.uk/guidance/ng158/chapter/Recommendations'
      ),
      reference(
        'Bristol Myers Squibb/Pfizer: Eliquis prescribing information',
        'https://packageinserts.bms.com/pi/pi_eliquis.pdf'
      ),
    ],
    variants: [
      {
        id: 'v01',
        label: 'New breathlessness after surgery',
        patient: 'Taylor Reed, 54, recovering after knee surgery.',
        handoff:
          '07:00: Taylor is stable after surgery, with reduced mobility but no chest symptoms. Prescribed prophylaxis is documented. The nurse reviews prevention and baseline observations before new symptoms develop.',
        items: embolismAcute,
      },
      {
        id: 'v02',
        label: 'Thrombosis and bleeding risk',
        patient:
          'Devon Shaw, 71, on day three of apixaban treatment for a confirmed proximal DVT.',
        handoff:
          '08:00: Devon is comfortable without chest symptoms or reported bleeding. The morning apixaban dose is documented. The nurse reviews treatment and safety before a later change in stool, symptoms and observations.',
        items: embolismBleeding,
      },
    ],
  },
]
