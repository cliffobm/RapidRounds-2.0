import type {
  CaseItem,
  CaseItemBase,
  ClinicalCase,
  PlanSlot,
} from '../clinical-case-types'
import type { BloomLevel } from '../blooms-taxonomy'
import type { PillarId } from '../pillars'
import {
  single,
  matrix,
  plan,
  slot,
  type ChoiceText,
} from '../bloom-case-authoring'

// Original fictional learning cases. RR material supplied the clinical concepts;
// current primary references below were checked on 8 December 2026. No publisher
// question wording is reproduced. These drafts still require clinical sign-off.
const goals: Record<BloomLevel, string> = {
  remember: 'Recall the assessment needed to establish a useful baseline.',
  understand: 'Explain how the findings arise and why they matter together.',
  apply: 'Use the new findings to choose a safe nursing response.',
  analyze:
    'Separate current evidence, alternative explanations and background context.',
  evaluate:
    'Judge whether the response and proposed next step fit the evidence.',
  create:
    'Assemble a feasible plan with reassessment and a specific escalation trigger.',
}
function author(prefix: string) {
  const base = (
    n: number,
    bloomLevel: BloomLevel,
    skill: PillarId,
    update: string,
    observations: string[],
    prompt: string,
    reasoning: string,
    debrief: string
  ): CaseItemBase => ({
    id: `${prefix}-${String(n).padStart(2, '0')}`,
    bloomLevel,
    skill,
    update,
    observations,
    prompt,
    keyCues: observations,
    reasoning,
    debrief,
    objective: goals[bloomLevel],
  })
  const q = (
    n: number,
    level: BloomLevel,
    skill: PillarId,
    update: string,
    cues: string[],
    prompt: string,
    reasoning: string,
    debrief: string,
    values: ChoiceText[]
  ): CaseItem =>
    single(
      base(n, level, skill, update, cues, prompt, reasoning, debrief),
      0,
      values
    )
  return { base, q }
}
const roles = [
  { id: 'current', text: 'Supports current deterioration' },
  { id: 'alternative', text: 'Helps assess an alternative cause' },
  { id: 'history', text: 'Provides historical context' },
]
const references = {
  deterioration: {
    title: 'NICE: recognising and responding to deterioration',
    url: 'https://www.nice.org.uk/guidance/cg50/chapter/Recommendations',
  },
  abdomen: {
    title: 'WSES: 2025 appendicitis guideline, published 2026',
    url: 'https://doi.org/10.1001/jamasurg.2025.6218',
  },
  appendicitis: {
    title: 'NIDDK: diagnosis of appendicitis',
    url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/appendicitis/diagnosis',
  },
  coeliac: {
    title: 'NICE: coeliac disease assessment and management',
    url: 'https://www.nice.org.uk/guidance/ng20/chapter/Recommendations',
  },
  nutrition: {
    title: 'NICE: adult nutrition support and refeeding risk',
    url: 'https://www.nice.org.uk/guidance/cg32/chapter/Recommendations',
  },
  opioid: {
    title: 'AHA: opioid-associated emergencies and observation after reversal',
    url: 'https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-and-pediatric-special-circumstances-of-resuscitation',
  },
  monitoring: {
    title: 'APSF: monitoring opioid-induced ventilatory impairment',
    url: 'https://www.apsf.org/article/monitoring-for-opioid-induced-respiratory-depression/',
  },
  naloxone: {
    title: 'FDA: naloxone and recurrent opioid overdose risk',
    url: 'https://www.fda.gov/drugs/drug-safety-and-availability/fda-recommends-health-care-professionals-discuss-naloxone-all-patients-when-prescribing-opioid-pain',
  },
  kidney: {
    title: 'NICE: acute kidney injury',
    url: 'https://www.nice.org.uk/guidance/ng148/chapter/Recommendations',
  },
  fluids: {
    title: 'NICE: IV fluid assessment and reassessment',
    url: 'https://www.nice.org.uk/guidance/cg174/chapter/Recommendations',
  },
  potassium: {
    title: 'UK Kidney Association: hyperkalaemia guideline, July 2026',
    url: 'https://guidelines.ukkidney.org/wp-content/uploads/2026/06/FINAL-VERSION-UKKA-CLINICAL-PRACTICE-GUIDELINE-MANAGEMENT-OF-HYPERKALAEMIA-IN-ADULTS-UPDATED-JULY-2026.pdf',
  },
}

// Each plan has two supported action routes and three independent clinical
// parts. Both routes require the same safety checks, so there is no separate
// relationship score duplicating credit already awarded to those parts.
function safetyPlan(
  base: CaseItemBase,
  action: ChoiceText[],
  monitoring: ChoiceText[],
  escalation: ChoiceText[],
  explanation: [string, string, string]
): CaseItem {
  const slots: PlanSlot[] = [
    slot(
      'action',
      'Choose the immediate plan',
      action,
      ['a', 'b'],
      explanation[0]
    ),
    slot(
      'monitor',
      'Choose the reassessment',
      monitoring,
      ['a'],
      explanation[1]
    ),
    slot(
      'escalate',
      'Choose the escalation trigger',
      escalation,
      ['a'],
      explanation[2]
    ),
  ]
  const remaps: Record<string, Record<string, string>> = {}
  const rotated = slots.map((part, index) => {
    const offset =
      ([...base.id].reduce((n, c) => n + c.charCodeAt(0), 0) + index * 3) %
      part.options.length
    const ordered = [
      ...part.options.slice(offset),
      ...part.options.slice(0, offset),
    ]
    const map = Object.fromEntries(
      ordered.map((choice, i) => [choice.id, 'abcd'[i]!])
    )
    remaps[part.id] = map
    return {
      ...part,
      options: ordered.map((choice) => ({ ...choice, id: map[choice.id]! })),
      accepted: part.accepted.map((value) => map[value]!),
    }
  })
  const examples = [
    ['action:a', 'monitor:a', 'escalate:a'],
    ['action:b', 'monitor:a', 'escalate:a'],
  ].map((example) =>
    example.map((value) => {
      const [part, choice] = value.split(':')
      return `${part}:${remaps[part!]![choice!]}`
    })
  )
  return plan(base, rotated, [], examples)
}

function abdomenCourse(second: boolean): ClinicalCase['variants'][number] {
  const id = second ? 'v02' : 'v01'
  const { base, q } = author(`bloom-abdomen-${id}`)
  const items: CaseItem[] = second
    ? [
        q(
          1,
          'remember',
          'recognize_cues',
          'Emery is comfortable at rest during the initial review of diffuse abdominal discomfort.',
          [
            'HR 86/min; BP 134/78; temperature 37.2°C',
            'Family says usual walking and conversation are unchanged',
          ],
          'Which baseline is most useful for detecting a later change?',
          'A baseline combines symptoms, function and physiology. Older adults may not begin with a dramatic temperature or a classic pain location.',
          'Record what the person can do as well as what the monitor shows.',
          [
            [
              'Pain location, movement tolerance, alertness and current observations',
              'Together these allow a meaningful comparison if the presentation evolves.',
            ],
            [
              'The current pain score and the last analgesic dose',
              'These are useful but omit function and systemic observations.',
            ],
            [
              'The usual bowel pattern and preferred foods',
              'Relevant history cannot replace a current baseline.',
            ],
            [
              'The earlier clinician’s working diagnosis and discharge estimate',
              'An opinion is not a reproducible clinical assessment.',
            ],
          ]
        ),
        q(
          2,
          'remember',
          'recognize_cues',
          'The earlier record lists a white-cell count within the laboratory range.',
          ['Diffuse discomfort persists', 'No cause has been established'],
          'What does this blood result establish?',
          'An inflammatory marker supports assessment but cannot independently exclude appendicitis or another evolving abdominal process.',
          'Know what an investigation can and cannot answer.',
          [
            [
              'There is no white-cell elevation in that sample',
              'This describes the result without assigning unsupported diagnostic certainty.',
            ],
            [
              'An infectious abdominal cause is unlikely enough to end assessment',
              'Some abdominal infections have a normal early count.',
            ],
            [
              'The abdominal pain is most consistent with constipation',
              'A normal count does not establish that alternative.',
            ],
            [
              'Peritoneal inflammation is absent on the current examination',
              'A blood sample does not provide examination findings.',
            ],
          ]
        ),
        q(
          3,
          'understand',
          'analyze_cues',
          'Emery becomes reluctant to stand and asks to remain still.',
          ['Pain increases when moving', 'No new analgesic has been given'],
          'Why should this functional change prompt a focused reassessment?',
          'Inflammation involving the parietal peritoneum can make movement painful. The finding is concerning in context but does not identify the cause by itself.',
          'A change in movement can add evidence beyond a pain score.',
          [
            [
              'It may reflect increasing irritation within the abdomen',
              'Movement can aggravate inflamed peritoneal surfaces.',
            ],
            [
              'It makes a musculoskeletal cause more likely than an abdominal cause',
              'Movement-related pain can arise from abdominal inflammation.',
            ],
            [
              'It shows that reduced mobility is now the primary problem',
              'Loss of mobility may be a consequence of the acute process.',
            ],
            [
              'It confirms that analgesia has worn off',
              'No timing or medication change establishes this explanation.',
            ],
          ]
        ),
        q(
          4,
          'understand',
          'analyze_cues',
          'Emery’s family reports slower replies and less interest in conversation.',
          [
            'Temperature 37.8°C',
            'HR 102/min, previously 86/min',
            'New difficulty concentrating',
          ],
          'Which explanation best connects these changes?',
          'A systemic inflammatory or perfusion problem may alter cognition before a high fever appears. A modest temperature does not neutralize a new functional decline.',
          'Interpret a subtle sign in relation to the person’s baseline.',
          [
            [
              'A systemic complication remains possible despite the modest temperature',
              'The new cognitive and pulse changes warrant assessment of current physiology.',
            ],
            [
              'The small temperature rise makes dehydration the established explanation',
              'Dehydration remains possible but is not proved by this temperature.',
            ],
            [
              'The mental change is expected because the person is older',
              'An acute change from baseline needs an explanation.',
            ],
            [
              'The pain must have improved because less is being said',
              'Reduced interaction can reflect deterioration rather than comfort.',
            ],
          ]
        ),
        q(
          5,
          'apply',
          'take_action',
          'The nurse identifies new guarding and calls for urgent clinical reassessment.',
          [
            'HR 114/min; BP 100/62',
            'Earlier BP 134/78',
            'Pain is more diffuse and movement is difficult',
          ],
          'What should the nurse do while the response is being arranged?',
          'Falling pressure with worsening abdominal findings raises concern for a serious abdominal complication and impaired perfusion. Current assessment and support continue during escalation.',
          'Do not complete a routine task list before responding to a new threat.',
          [
            [
              'Stay with Emery, reassess ABCDE and communicate the new trend',
              'This supports immediate safety and gives the team decision-relevant evidence.',
            ],
            [
              'Repeat the pain score after the next scheduled oral medication',
              'The new physiological decline requires a response before a routine reassessment.',
            ],
            [
              'Complete a detailed dietary history before updating the team',
              'The history can follow urgent assessment of the new instability.',
            ],
            [
              'Arrange a supervised walk to distinguish weakness from pain',
              'Provoking activity adds risk during current deterioration.',
            ],
          ]
        ),
        q(
          6,
          'apply',
          'prioritize_hypotheses',
          'Another clinician suggests constipation because Emery has not opened the bowels for two days.',
          [
            'New guarding',
            'Pulse rising; pressure falling',
            'No diagnosis confirmed',
          ],
          'Which concern should take priority?',
          'Constipation may coexist, but worsening tenderness and systemic change require assessment for a time-sensitive abdominal process.',
          'Prioritize potential harm while keeping the diagnosis open.',
          [
            [
              'An evolving intra-abdominal complication affecting perfusion',
              'The combination warrants urgent evaluation even before the cause is confirmed.',
            ],
            [
              'Constipation causing the pain without systemic involvement',
              'This does not adequately account for the current circulatory trend.',
            ],
            [
              'Anxiety increasing both the pain and pulse',
              'That interpretation leaves the guarding and falling pressure unexplained.',
            ],
            [
              'Deconditioning from staying in bed during the assessment',
              'The time course and new abdominal findings do not fit this as the main threat.',
            ],
          ]
        ),
        matrix(
          base(
            7,
            'analyze',
            'analyze_cues',
            'The team compares the current assessment with the earlier record.',
            [
              'Guarding is new',
              'Bedside glucose 106 mg/dL',
              'Normal white-cell result was drawn six hours earlier',
            ],
            'Determine how each finding contributes to evaluating the abdominal change.',
            'New guarding is current evidence. Glucose helps assess hypoglycaemia as a cause of altered attention. An earlier blood result provides context, not clearance of a new abdominal change.',
            'Give current findings the appropriate weight without discarding useful history.'
          ),
          roles,
          [
            {
              id: 'guard',
              text: 'Guarding present now but absent earlier',
              correct: 'current',
              rationale: 'A new examination finding supports a current change.',
            },
            {
              id: 'glucose',
              text: 'Current glucose 106 mg/dL during reduced attention',
              correct: 'alternative',
              rationale:
                'This makes hypoglycaemia less likely at the time measured.',
            },
            {
              id: 'blood',
              text: 'White-cell count within range six hours earlier',
              correct: 'history',
              rationale:
                'This cannot exclude inflammation or deterioration developing since the sample.',
            },
          ]
        ),
        q(
          8,
          'analyze',
          'prioritize_hypotheses',
          'Pain is now rated 4/10 instead of 7/10 after prescribed analgesia, but Emery looks more unwell.',
          [
            'HR 120/min; BP 94/58',
            'New diffuse guarding',
            'Analgesia was given 20 minutes earlier',
          ],
          'Which interpretation best accounts for the conflicting findings?',
          'Analgesia changes pain perception; it does not establish resolution of inflammation, perforation or hypoperfusion. Worsening physiology outweighs pain relief as evidence of recovery.',
          'Separate treatment of a symptom from control of its cause.',
          [
            [
              'Pain relief and deterioration can occur at the same time',
              'The systemic trend still requires urgent reassessment.',
            ],
            [
              'The pain response makes a serious abdominal cause less likely',
              'Relief after analgesia is not a reliable exclusion test.',
            ],
            [
              'The pressure decrease is most likely a medication effect',
              'That is possible but cannot safely explain away guarding and worsening physiology.',
            ],
            [
              'The lower pain score should determine the next observation interval',
              'The whole clinical pattern should determine monitoring intensity.',
            ],
          ]
        ),
        q(
          9,
          'evaluate',
          'evaluate_outcomes',
          'After urgent team care, Emery’s pressure is 112/68 and pain is 3/10.',
          [
            'HR remains 110/min',
            'Diffuse tenderness persists',
            'The cause is still being investigated',
          ],
          'Which conclusion is best supported?',
          'Improved pressure is encouraging, but ongoing tachycardia and tenderness show that recovery is incomplete. Serial examination is needed because the process can continue to evolve.',
          'Use several related outcomes before stepping down concern.',
          [
            [
              'Circulation has improved, while abdominal and systemic reassessment must continue',
              'This recognizes a response without treating it as diagnostic resolution.',
            ],
            [
              'The previous normal blood result now confirms low risk',
              'A treatment response does not validate an old result as proof of current safety.',
            ],
            [
              'The remaining tachycardia can be attributed to residual pain',
              'That explanation is plausible but remains unconfirmed.',
            ],
            [
              'The improved pressure supports delaying the planned abdominal review',
              'Persistent findings still require completion of the urgent assessment.',
            ],
          ]
        ),
        q(
          10,
          'evaluate',
          'generate_solutions',
          'The team is considering a less monitored location before the next review.',
          [
            'Pressure improved after care',
            'Pulse remains above baseline',
            'New guarding has not resolved',
          ],
          'Which recommendation best addresses the unresolved risk?',
          'A safer transfer decision considers sustained physiology, serial abdominal findings and the receiving setting’s ability to respond to deterioration.',
          'Match the care setting to the risk that remains.',
          [
            [
              'Keep timely reassessment and escalation available until stability and the abdominal plan are established',
              'The remaining abnormalities affect safe monitoring and disposition.',
            ],
            [
              'Use the lower pain score as the main transfer criterion',
              'Pain relief alone does not establish stability.',
            ],
            [
              'Use the current pressure as sufficient evidence that the acute risk has passed',
              'A single improved measure cannot establish sustained recovery.',
            ],
            [
              'Transfer first and request reassessment if pain rises again',
              'This omits current unresolved examination and systemic findings.',
            ],
          ]
        ),
      ]
    : [
        q(
          1,
          'remember',
          'recognize_cues',
          'Nico is stable during the initial assessment of abdominal pain.',
          [
            'Pain began near the umbilicus',
            'HR 90/min; BP 126/78',
            'No cause established',
          ],
          'Which assessment is essential to establish the current abdominal baseline?',
          'The location and character of pain, tenderness and function provide a comparison as inflammation evolves.',
          'A useful baseline makes a later change visible.',
          [
            [
              'Pain location, tenderness, movement tolerance and observations',
              'These describe the current problem and its physiological effect.',
            ],
            [
              'Pain severity and preferred method of analgesia',
              'These omit key examination and functional information.',
            ],
            [
              'The last bowel movement and usual fibre intake',
              'Relevant history alone cannot establish the current baseline.',
            ],
            [
              'The diagnostic label used in the triage note',
              'The working label cannot substitute for assessment findings.',
            ],
          ]
        ),
        q(
          2,
          'remember',
          'recognize_cues',
          'A surgical assessment is planned and Nico asks why the nurse is checking where the pain is now.',
          [
            'Pain has continued for several hours',
            'The earlier pain location is documented',
          ],
          'Which remembered feature is relevant to possible appendiceal inflammation?',
          'Early visceral pain can be poorly localized; irritation of the parietal peritoneum may later produce localized right-lower-quadrant pain. This pattern supports assessment but is not diagnostic by itself.',
          'Recognize a pattern without treating it as a diagnosis.',
          [
            [
              'Pain may move from a central location toward the right lower abdomen',
              'The change can reflect progression from visceral to parietal irritation.',
            ],
            [
              'Pain should remain in the first location if it has an abdominal cause',
              'Abdominal inflammation can change its pain distribution.',
            ],
            [
              'Pain location is more reliable after the white-cell count is known',
              'The bedside assessment is useful independently of a blood result.',
            ],
            [
              'Pain severity distinguishes appendicitis from other causes',
              'Several urgent and nonurgent conditions can produce severe pain.',
            ],
          ]
        ),
        q(
          3,
          'understand',
          'analyze_cues',
          'Nico reports that coughing and walking make the pain worse.',
          ['Tenderness is now more localized', 'Pulse 100/min'],
          'Why is pain with movement clinically relevant?',
          'Movement can stretch or disturb inflamed peritoneal tissue. In combination with the changing pain location, it adds concern for an evolving abdominal process.',
          'Connect a symptom to a plausible mechanism and then reassess.',
          [
            [
              'It can indicate irritation of the abdominal lining',
              'This explains the relationship between movement and pain.',
            ],
            [
              'It makes a muscular strain the leading explanation',
              'Peritoneal inflammation can also cause movement-related pain.',
            ],
            [
              'It shows that bowel obstruction is the established diagnosis',
              'This feature is not specific enough to establish obstruction.',
            ],
            [
              'It means walking is the best test of treatment response',
              'Provoking pain is not necessary to establish the current change.',
            ],
          ]
        ),
        q(
          4,
          'understand',
          'analyze_cues',
          'The first white-cell count is within the laboratory range.',
          [
            'Pain is becoming more localized',
            'The initial examination was less concerning',
          ],
          'Why is further assessment still appropriate?',
          'Inflammation and examination findings can evolve before blood markers become abnormal. A normal early result cannot settle a changing clinical presentation.',
          'Tests complement a clinical trajectory; they do not replace it.',
          [
            [
              'The changing examination can be significant despite a normal early blood result',
              'Current findings can increase concern after an earlier reassuring sample.',
            ],
            [
              'A normal white-cell count favours a functional cause strongly enough to defer review',
              'That conclusion exceeds the information in the result.',
            ],
            [
              'The pain must represent inflammation that antibiotics have already controlled',
              'No treatment response has been established.',
            ],
            [
              'Repeating the count is more useful than examining the patient now',
              'A current examination is needed while investigations are coordinated.',
            ],
          ]
        ),
        q(
          5,
          'apply',
          'take_action',
          'Nico develops guarding and appears pale. Urgent help is requested.',
          ['HR 116/min; BP 100/64', 'Temperature 38.5°C', 'Earlier BP 126/78'],
          'Which nursing action should accompany the urgent review request?',
          'New guarding with worsening perfusion signs raises concern for a complication. Assessment, monitoring and prescribed supportive care continue while the team evaluates the cause.',
          'Act on deterioration before diagnostic certainty is available.',
          [
            [
              'Remain with Nico and reassess breathing, circulation and the abdominal change',
              'This addresses immediate safety and prepares a focused clinical update.',
            ],
            [
              'Wait for repeat blood tests before changing the observation plan',
              'The current bedside change is sufficient reason to increase attention.',
            ],
            [
              'Give the next routine oral medication before updating observations',
              'Routine medication tasks should not delay assessment of deterioration.',
            ],
            [
              'Encourage movement to determine whether pain remains localized',
              'A provocative activity assessment is inappropriate during new instability.',
            ],
          ]
        ),
        q(
          6,
          'apply',
          'prioritize_hypotheses',
          'The clinician asks what is most concerning while imaging is arranged.',
          [
            'New guarding',
            'Pressure falling with pulse rising',
            'Pain remains unexplained',
          ],
          'Which concern best determines the immediate priority?',
          'An evolving abdominal process may cause inflammation, fluid shifts and impaired perfusion. The priority is the effect of the current deterioration, not certainty about one diagnosis.',
          'State the threat clearly while maintaining a differential.',
          [
            [
              'A time-sensitive abdominal complication with worsening perfusion',
              'This integrates the examination and circulatory trend.',
            ],
            [
              'Uncomplicated constipation causing pain-related tachycardia',
              'That does not adequately account for the whole new pattern.',
            ],
            [
              'Medication-related nausea as the main driver of the change',
              'No medication timing explains the guarding and perfusion trend.',
            ],
            [
              'A self-limited gastrointestinal illness based on the initial blood count',
              'An old result does not outweigh current deterioration.',
            ],
          ]
        ),
        matrix(
          base(
            7,
            'analyze',
            'analyze_cues',
            'The team sorts the evidence while urgent assessment continues.',
            [
              'Guarding is new',
              'Current bladder scan shows little retained urine',
              'The earlier abdominal examination was reassuring',
            ],
            'Determine how each finding contributes to evaluating the abdominal change.',
            'New guarding supports current abdominal deterioration. A bladder scan addresses retention as an alternative contributor. The earlier examination establishes a timeline but cannot clear the patient now.',
            'Analyze the role of each cue rather than treating all information as equally current.'
          ),
          roles,
          [
            {
              id: 'guard',
              text: 'Guarding now, absent on the first assessment',
              correct: 'current',
              rationale:
                'This demonstrates a current change in the abdominal examination.',
            },
            {
              id: 'bladder',
              text: 'Low bladder volume during assessment of lower abdominal discomfort',
              correct: 'alternative',
              rationale:
                'This makes a distended bladder less likely to explain the discomfort.',
            },
            {
              id: 'exam',
              text: 'Reassuring abdominal examination four hours earlier',
              correct: 'history',
              rationale:
                'It helps establish when the change occurred without ruling out a later complication.',
            },
          ]
        ),
        q(
          8,
          'analyze',
          'prioritize_hypotheses',
          'Nico says the pain briefly eased, then became more widespread.',
          [
            'New diffuse guarding',
            'HR 122/min; BP 94/60',
            'No new analgesic was given',
          ],
          'Which interpretation should guide the urgent update?',
          'A brief reduction in pain does not establish recovery. New widespread signs and circulatory deterioration raise concern for a complication, including perforation, without proving it.',
          'Do not anchor on the most reassuring part of a changing sequence.',
          [
            [
              'A complication is possible because the overall pattern has worsened',
              'This communicates the changing risk without claiming a confirmed cause.',
            ],
            [
              'The short period of relief supports spontaneous resolution',
              'The subsequent examination and physiological trend contradict that conclusion.',
            ],
            [
              'The wider pain distribution makes a surgical cause less likely',
              'Diffuse peritoneal irritation may follow an evolving surgical problem.',
            ],
            [
              'The pressure change is best interpreted as pain-related vasovagal symptoms',
              'That explanation remains unconfirmed and does not account for the new guarding.',
            ],
          ]
        ),
        q(
          9,
          'evaluate',
          'evaluate_outcomes',
          'After team care, Nico’s pressure rises to 110/68 and pain is less intense.',
          [
            'Pulse 108/min',
            'Guarding persists',
            'Investigation of the cause continues',
          ],
          'Which statement best evaluates the response?',
          'Better perfusion is encouraging, but persistent guarding and tachycardia indicate that the acute process still requires evaluation. Symptom relief is not source control.',
          'Recognize improvement while identifying what has not resolved.',
          [
            [
              'There is partial improvement, with unresolved abdominal risk',
              'This uses both the improved and persistent findings.',
            ],
            [
              'The response confirms the initial problem was dehydration',
              'A fluid response does not establish the cause of abdominal pain.',
            ],
            [
              'The lower pain score is sufficient to step back to routine review',
              'Persistent guarding and tachycardia require continued clinical attention.',
            ],
            [
              'The original normal blood result now supports stopping the workup',
              'Later improvement does not turn an old result into an exclusion test.',
            ],
          ]
        ),
        q(
          10,
          'evaluate',
          'generate_solutions',
          'A handoff says, “Pain is better, so we can wait for the routine round.”',
          [
            'New guarding remains',
            'Pressure has improved after support',
            'The pulse remains above baseline',
          ],
          'Which critique best improves this plan?',
          'Analgesia and circulatory support may improve measured symptoms before the underlying process is resolved. The handoff must include the residual findings and the need for timely reassessment.',
          'Challenge a conclusion by identifying the evidence it omits.',
          [
            [
              'It omits persistent examination findings that still need timely review',
              'This directly addresses the reasoning gap in the proposed delay.',
            ],
            [
              'It should describe the pain as severe regardless of the current report',
              'Accurate communication includes improvement as well as residual risk.',
            ],
            [
              'It should state that appendiceal perforation is confirmed',
              'A complication remains possible, but the presented findings do not establish a confirmed diagnosis.',
            ],
            [
              'It should replace the pain score with the earlier blood result',
              'Neither measure alone can establish safe disposition.',
            ],
          ]
        ),
      ]
  const name = second ? 'Emery' : 'Nico'
  items.push(
    safetyPlan(
      base(
        11,
        'create',
        'generate_solutions',
        `${name} still has guarding after initial circulatory improvement. A senior abdominal review is available now.`,
        [
          'Pulse remains above baseline',
          'The cause and definitive treatment plan remain unresolved',
        ],
        'Build the plan for the next assessment period.',
        'Ongoing peritoneal signs can persist despite better pressure. A complete plan combines timely expert reassessment, physiological surveillance and a response to renewed instability.',
        'A plan needs an action, evidence of response and a trigger for changing course.'
      ),
      [
        [
          second
            ? 'Coordinate senior reassessment of the new guarding, attention change and loss of usual mobility'
            : 'Coordinate immediate senior reassessment of the spreading pain and guarding, preparing the ordered investigation',
          'This advances evaluation of the unresolved abdominal process.',
        ],
        [
          second
            ? 'Give a bedside update using the family baseline and current abdominal and perfusion findings'
            : 'Give a time-linked bedside update on pain migration, guarding and perfusion, then carry out the urgent investigation plan',
          'This is an alternative route to the same timely team assessment.',
        ],
        [
          'Use analgesic response to decide whether the investigation remains necessary',
          'Pain relief does not establish resolution of the cause.',
        ],
        [
          'Trial oral intake and reassess discomfort before the next review',
          'This delays an unresolved urgent abdominal assessment.',
        ],
      ],
      [
        [
          second
            ? 'Repeat ABCDE, guarding, attention and movement tolerance against Emery’s family-confirmed baseline'
            : 'Repeat ABCDE, the distribution of guarding, capillary perfusion and the pressure/pulse trend',
          'This checks both physiological response and the unresolved local problem.',
        ],
        [
          'Record pain relief and the next bowel movement as the main outcomes',
          'Those outcomes omit current perfusion and peritoneal risk.',
        ],
        [
          'Use the next white-cell count to determine whether bedside reassessment is needed',
          'A laboratory trend cannot replace the current clinical assessment.',
        ],
        [
          'Use temperature and the white-cell trend as the main measures of response',
          'Inflammatory measures contribute, but do not replace reassessment of perfusion and the evolving abdominal examination.',
        ],
      ],
      [
        [
          second
            ? 'Activate the local emergency response for renewed confusion, perfusion decline or progression of guarding'
            : 'Activate the local emergency response for renewed hypoperfusion or spreading abdominal signs despite pain relief',
          'These changes require immediate reassessment, not a routine callback.',
        ],
        [
          'Request review if pain again reaches its original score',
          'Waiting for the same score could miss deterioration with less pain.',
        ],
        [
          'Escalate after the next planned blood result confirms worsening',
          'Clinical deterioration can require action before that result.',
        ],
        [
          'Continue the same plan while the pressure remains above the earlier nadir',
          'The prior nadir is not a safe threshold for all future decisions.',
        ],
      ],
      [
        'Both action routes obtain timely expert review without asserting a diagnosis.',
        'Reassessment must include the abdomen and perfusion, not symptom relief alone.',
        'New instability or examination progression requires immediate escalation.',
      ]
    )
  )
  items.push(
    safetyPlan(
      base(
        12,
        'create',
        'evaluate_outcomes',
        `The next team review finds persistent tenderness. ${name} is awaiting monitored transfer for further assessment.`,
        [
          'Transfer team is present',
          'The receiving team needs the change from baseline and current support',
        ],
        'Adapt the plan for safe transfer.',
        'A care transition can break the chain of reassessment. A time-linked handoff and monitoring through the transfer preserve detection of renewed hypoperfusion or peritoneal deterioration.',
        'Transfer responsibility explicitly, including what should trigger the next response.'
      ),
      [
        [
          second
            ? 'Agree a direct handoff of the atypical presentation, family baseline, new guarding and current support'
            : 'Agree a direct handoff of pain migration, diffuse guarding, circulatory treatment and pending tests',
          'This preserves the trajectory and unresolved decisions.',
        ],
        [
          second
            ? 'Give the receiving clinician the cognitive and mobility trajectory and confirm ownership of the abdominal reassessment'
            : 'Give the receiving clinician the pain and perfusion trajectory and confirm responsibility for the pending urgent review',
          'This is another complete approach to continuity of assessment.',
        ],
        [
          'Use the improved pain score as the main transfer summary',
          'The summary omits persistent guarding and the earlier deterioration.',
        ],
        [
          'Send the earlier normal results before discussing later findings',
          'Historical reassurance should not dominate the current clinical handoff.',
        ],
      ],
      [
        [
          second
            ? 'Maintain perfusion and attention checks during transfer and compare the arrival examination with the family baseline'
            : 'Maintain perfusion and abdominal-change checks through transfer with a documented arrival reassessment',
          'The patient remains under active assessment throughout the transition.',
        ],
        [
          'Restart observations after the receiving team has reviewed the notes',
          'This creates a gap while ongoing risk remains.',
        ],
        [
          'Track pain, nausea and willingness to mobilize as the main transfer-readiness outcomes',
          'Symptoms and function matter, but a temporary pressure response does not remove the need for perfusion assessment during transfer.',
        ],
        [
          'Use the pre-treatment observations until the next scheduled round',
          'Those values do not describe the current response or transfer period.',
        ],
      ],
      [
        [
          second
            ? 'Pause transfer and seek urgent reassessment for renewed confusion, hypotension or increasing guarding'
            : 'Pause transfer and seek urgent reassessment for recurrent hypoperfusion or further abdominal progression',
          'A changing condition requires reassessment before proceeding.',
        ],
        [
          'Complete transfer before reporting any new abnormality',
          'Communication must not wait when the condition changes.',
        ],
        [
          'Call back if the final diagnosis differs from the suspected cause',
          'Deterioration, not only diagnostic disagreement, requires escalation.',
        ],
        [
          'Use increasing pain or a greater rescue-analgesia requirement as the main trigger for an urgent callback',
          'Other signs may reveal deterioration despite analgesia.',
        ],
      ],
      [
        'A direct handoff transfers current facts and responsibility.',
        'The transfer plan must preserve monitoring until reassessment at arrival.',
        'New clinical deterioration takes priority over completing the transfer task.',
      ]
    )
  )
  return {
    id,
    label: second ? 'A less typical presentation' : 'Pain that spreads',
    patient: second ? 'Emery Shaw · 67 years' : 'Nico Reed · 31 years',
    handoff: second
      ? 'Diffuse abdominal discomfort is under investigation. Emery is initially stable; family can describe usual function.'
      : 'Abdominal pain began centrally. Nico is initially stable, with serial assessment and clinical review arranged.',
    items,
  }
}

function nutritionCourse(second: boolean): ClinicalCase['variants'][number] {
  const id = second ? 'v02' : 'v01'
  const { base, q } = author(`bloom-nutrition-${id}`)
  const items: CaseItem[] = second
    ? [
        q(
          1,
          'remember',
          'recognize_cues',
          'Rowan is admitted for planned nutrition support after prolonged poor intake. The nutrition team is reviewing the prescription before feeding begins.',
          [
            'Unintentional weight loss 16% in three months',
            'Negligible intake for 11 days',
            'Currently alert with stable observations',
          ],
          'Which admission detail most directly changes the safety of starting nutrition?',
          'Prolonged depletion can leave intracellular electrolyte stores low even before blood levels fall. Restarting carbohydrate then increases insulin and shifts phosphate, potassium and magnesium into cells.',
          'Screen for refeeding risk before interpreting an apparently reassuring baseline.',
          [
            [
              'The duration of negligible intake and marked recent weight loss',
              'Together these identify substantial risk during nutrition restoration.',
            ],
            [
              'A usual preference for carbohydrate-rich foods',
              'Food preference alone does not establish depletion or refeeding risk.',
            ],
            [
              'The lack of nausea during today’s admission assessment',
              'Current comfort does not establish adequate recent nutrition.',
            ],
            [
              'An albumin value below the laboratory range',
              'Albumin can reflect inflammation and does not independently define refeeding risk.',
            ],
          ]
        ),
        q(
          2,
          'remember',
          'recognize_cues',
          'The team prepares baseline blood tests for Rowan.',
          [
            'Nutrition support has not started',
            'Potassium is within range on the first sample',
          ],
          'Which additional laboratory value is especially important to establish before feeding?',
          'Phosphate supports ATP production and cellular energy transfer. Its depletion may become apparent when feeding drives phosphate into cells.',
          'A normal potassium does not describe every electrolyte relevant to nutrition restoration.',
          [
            [
              'Phosphate, with magnesium and the rest of the electrolyte assessment',
              'These help establish depletion and a safe monitoring baseline.',
            ],
            [
              'A repeat albumin as the main guide to initial feeding safety',
              'Albumin does not replace phosphate and magnesium assessment.',
            ],
            [
              'An HbA1c as the main predictor of an early feeding complication',
              'Long-term glycaemia does not establish current electrolyte reserves.',
            ],
            [
              'A lipid profile to determine whether feeding can begin',
              'This does not address the immediate metabolic risk in this presentation.',
            ],
          ]
        ),
        q(
          3,
          'understand',
          'analyze_cues',
          'Rowan asks why nutrition is being restored under a staged prescription.',
          ['Marked weight loss', 'Little intake for 11 days'],
          'Which explanation best fits the team’s concern?',
          'After prolonged starvation, insulin-mediated uptake during feeding can rapidly lower circulating phosphate, potassium and magnesium. These shifts can impair cardiac and respiratory function.',
          'Connect the pace of nutrition with the body’s depleted reserves.',
          [
            [
              'Restoring carbohydrate can expose depleted electrolyte stores',
              'The risk is a metabolic response to feeding, not simply intolerance of food volume.',
            ],
            [
              'The bowel must remain unused until albumin normalizes',
              'Albumin normalization is not a prerequisite for nutrition support.',
            ],
            [
              'Calories initially worsen malabsorption until weight is regained',
              'That is not the mechanism driving refeeding precautions.',
            ],
            [
              'Protein in the prescription is likely to cause acute kidney injury',
              'Protein is not the defining mechanism of refeeding syndrome.',
            ],
          ]
        ),
        q(
          4,
          'understand',
          'analyze_cues',
          'A baseline phosphate result is within range. A trainee asks whether this removes the need for close monitoring.',
          ['Recent intake remains negligible', 'Feeding is about to start'],
          'Which response best explains why monitoring is still needed?',
          'Serum concentrations can be maintained despite reduced total body stores. Insulin-driven cellular uptake after feeding can reveal the deficit.',
          'A baseline laboratory snapshot may not predict the response to a new metabolic demand.',
          [
            [
              'The blood value can be normal despite depleted body stores',
              'That is why the trajectory after feeding matters.',
            ],
            [
              'Glucose trends should take priority over phosphate until feeding-related hyperglycaemia develops',
              'Electrolyte depletion can emerge without severe hyperglycaemia. Glucose monitoring does not replace phosphate assessment during nutrition restoration.',
            ],
            [
              'A normal baseline phosphate makes fluid retention the main early feeding risk',
              'Both fluid and electrolyte complications remain possible.',
            ],
            [
              'The result means supplements are unnecessary throughout the first week',
              'Ongoing results and the individualized prescription determine replacement.',
            ],
          ]
        ),
        q(
          5,
          'apply',
          'take_action',
          'Eighteen hours after prescribed feeding starts, Rowan reports new weakness and palpitations. The nurse requests urgent assessment.',
          [
            'Phosphate fell from 0.95 to 0.38 mmol/L',
            'Potassium 3.0 mmol/L; magnesium 0.52 mmol/L',
            'Pulse 118/min',
          ],
          'Which action should the nurse prioritize with the urgent team response?',
          'The temporal link and multiple electrolyte falls raise concern for refeeding-related complications. Weakness and arrhythmia risk require monitored assessment and review of the feeding and replacement plan.',
          'Respond to the new metabolic and clinical change together.',
          [
            [
              'Communicate the electrolyte trend and symptoms for immediate feeding and replacement review',
              'This joins the new physiology to the treatment exposure without independently prescribing a correction.',
            ],
            [
              'Request an antiemetic review as the main way to improve feeding tolerance',
              'The dominant new problem is symptomatic electrolyte depletion rather than nausea.',
            ],
            [
              'Focus the handoff on the weight change to judge calorie adequacy',
              'Weight change is relevant but does not address the immediate rhythm and electrolyte risk.',
            ],
            [
              'Request more calories because the weakness suggests insufficient delivery',
              'Increasing delivery without addressing the new metabolic change could worsen the risk.',
            ],
          ]
        ),
        q(
          6,
          'apply',
          'prioritize_hypotheses',
          'Rowan has ankle swelling and increasing breathlessness while the team reassesses.',
          [
            'New phosphate and potassium falls',
            'Positive fluid balance',
            'Pulse 122/min; RR 26/min',
          ],
          'Which concern should lead the next clinical update?',
          'Feeding-related insulin release promotes electrolyte shifts and sodium retention. These can contribute to arrhythmia, muscle weakness and fluid overload; the respiratory change needs urgent assessment.',
          'A new syndrome can involve both electrolytes and circulation.',
          [
            [
              'A nutrition-related metabolic complication with possible fluid and respiratory effects',
              'This integrates treatment timing, laboratory shifts and the new clinical change.',
            ],
            [
              'Isolated deconditioning as the main cause of weakness and breathlessness',
              'Deconditioning does not explain the abrupt electrolyte and fluid changes.',
            ],
            [
              'Anxiety-related palpitations with incidental laboratory abnormalities',
              'The laboratory changes can themselves contribute to serious complications.',
            ],
            [
              'Expected weight restoration with unrelated muscle soreness',
              'New breathlessness and marked electrolyte falls are not explained by ordinary recovery.',
            ],
          ]
        ),
        matrix(
          base(
            7,
            'analyze',
            'analyze_cues',
            'The team reviews the evidence for Rowan’s new weakness and palpitations.',
            [
              'Electrolytes fell after nutrition began',
              'Current glucose 112 mg/dL',
              'Initial phosphate was within range',
            ],
            'Determine how each finding contributes to the current nutrition assessment.',
            'The post-feeding electrolyte fall is current evidence. A normal current glucose helps exclude hypoglycaemia as a contributor to weakness. The old phosphate is baseline context, not protection against a later fall.',
            'Use the sequence of treatment and response to interpret the laboratory pattern.'
          ),
          roles,
          [
            {
              id: 'phosphate',
              text: 'Phosphate fell substantially after feeding began',
              correct: 'current',
              rationale:
                'The treatment-linked change supports a current metabolic complication.',
            },
            {
              id: 'glucose',
              text: 'Current glucose 112 mg/dL during weakness',
              correct: 'alternative',
              rationale:
                'It helps assess hypoglycaemia as a competing explanation at that moment.',
            },
            {
              id: 'baseline',
              text: 'Phosphate within range before nutrition started',
              correct: 'history',
              rationale:
                'It establishes the starting point but does not exclude depleted reserves.',
            },
          ]
        ),
        q(
          8,
          'analyze',
          'prioritize_hypotheses',
          'A clinician attributes the weakness to the long admission. Rowan now has shallow breaths.',
          [
            'Phosphate 0.38 mmol/L',
            'Rapid onset after feeding',
            'New tachycardia and fluid retention',
          ],
          'Which explanation most needs to be tested against that conclusion?',
          'Marked phosphate depletion can reduce ATP availability and impair muscle function, including respiration. The acute timing and associated shifts make routine deconditioning an incomplete explanation.',
          'Challenge a familiar explanation when the timing and mechanism do not fit.',
          [
            [
              'Electrolyte depletion may be impairing respiratory and cardiac function',
              'This mechanism connects the new symptoms to the treatment-linked changes.',
            ],
            [
              'Low albumin alone is causing the abrupt fall in muscle strength',
              'Albumin does not explain the sudden phosphate and potassium shifts.',
            ],
            [
              'The patient is experiencing ordinary fatigue from increased digestion',
              'That explanation does not account for the objective metabolic changes.',
            ],
            [
              'The prescribed feeding route is causing upper-airway obstruction',
              'There is no presented airway finding to support this mechanism.',
            ],
          ]
        ),
        q(
          9,
          'evaluate',
          'evaluate_outcomes',
          'After the team adjusts nutrition and replaces electrolytes, palpitations ease.',
          [
            'Phosphate has improved but remains low',
            'Weakness and edema persist',
            'Repeat results are planned',
          ],
          'Which conclusion best evaluates the response?',
          'Symptom improvement is encouraging, but ongoing depletion and fluid effects require continued reassessment. A single replacement dose does not establish stable stores during continued feeding.',
          'Evaluate sustained metabolic and clinical stability, not one improved symptom.',
          [
            [
              'There is partial improvement, with continued risk during ongoing nutrition',
              'This accounts for both response and persistent abnormalities.',
            ],
            [
              'Resolved palpitations show the remaining electrolyte changes are no longer clinically important',
              'Symptoms can improve before the metabolic risk resolves.',
            ],
            [
              'The electrolyte response confirms all weakness was caused by deconditioning',
              'The response supports a metabolic contribution rather than that conclusion.',
            ],
            [
              'The lower pulse supports returning immediately to the original feeding target',
              'Further progression needs the nutrition team’s reassessment of the whole trajectory.',
            ],
          ]
        ),
        q(
          10,
          'evaluate',
          'generate_solutions',
          'A handoff proposes stopping repeat blood tests because today’s replacement has finished.',
          [
            'Nutrition continues',
            'Electrolytes remain below baseline',
            'The last symptoms improved only recently',
          ],
          'Which response best improves the plan?',
          'Ongoing feeding continues the metabolic demand. Monitoring must follow the response and prescription, not just the completion of one infusion.',
          'Judge a plan against the continuing mechanism of risk.',
          [
            [
              'Continue the agreed electrolyte, fluid and clinical monitoring while feeding is advanced',
              'This checks whether stability persists as demand changes.',
            ],
            [
              'Use weight alone to determine whether replacement was successful',
              'Weight cannot establish electrolyte or rhythm stability.',
            ],
            [
              'Repeat albumin instead because it summarizes all nutritional recovery',
              'Albumin does not replace specific electrolyte measurements.',
            ],
            [
              'Reserve further tests for recurrent palpitations',
              'Waiting for symptoms can miss a clinically important laboratory decline.',
            ],
          ]
        ),
      ]
    : [
        q(
          1,
          'remember',
          'recognize_cues',
          'Taylor is stable while persistent loose stools and unintended weight loss are investigated.',
          [
            'Gluten was removed from the diet six weeks ago',
            'A coeliac blood test is planned',
          ],
          'Which history detail most directly affects interpretation of the planned test?',
          'Gluten exposure influences coeliac antibody testing. Restriction before testing can reduce sensitivity, so the diagnostic team needs the timing and extent of dietary change.',
          'Establish the testing conditions before interpreting a negative result.',
          [
            [
              'When and how completely gluten was removed',
              'This determines whether diet may have altered the test’s usefulness.',
            ],
            [
              'The pattern of symptoms after dairy-containing meals',
              'This helps assess a possible dietary contributor, but it does not establish the gluten exposure needed to interpret the coeliac test.',
            ],
            [
              'Whether symptoms improve more on workdays or weekends',
              'This is useful symptom context but does not establish gluten exposure.',
            ],
            [
              'A family history of coeliac disease and other autoimmune conditions',
              'This affects pretest probability, but the recent gluten restriction has a more direct effect on the conditions under which the planned test is performed.',
            ],
          ]
        ),
        q(
          2,
          'remember',
          'recognize_cues',
          'Taylor describes several months of weight loss and increasingly restricted meals.',
          [
            'No acute distress',
            'Food choices are limited by cost and fear of symptoms',
          ],
          'Which information is essential to the nutrition assessment?',
          'Weight trajectory and actual intake establish nutritional risk. A stable appearance at one visit does not describe recent losses or restricted intake.',
          'Assess the person’s actual intake and access to food.',
          [
            [
              'Recent weight change, actual intake and barriers to obtaining suitable food',
              'These identify both nutritional consequences and practical causes of restriction.',
            ],
            [
              'Current weight alone compared with the population average',
              'This can miss substantial recent loss at any starting weight.',
            ],
            [
              'A list of all foods labelled as healthy',
              'General food knowledge does not establish what the person can eat or access.',
            ],
            [
              'The person’s confidence in the suspected diagnosis',
              'Belief about a diagnosis does not establish nutritional adequacy.',
            ],
          ]
        ),
        q(
          3,
          'understand',
          'analyze_cues',
          'Taylor’s antibody test is reported negative after the period of gluten restriction.',
          ['Digestive symptoms persist', 'Weight loss continues'],
          'Why should this result be discussed with the diagnostic team?',
          'Reduced gluten exposure can reduce the antibody signal. The result needs interpretation alongside diet and symptoms; it is not a reason to prescribe an unsupervised gluten challenge.',
          'Interpret the test within the conditions under which it was obtained.',
          [
            [
              'Diet restriction may have reduced the test’s ability to detect coeliac disease',
              'This explains uncertainty without establishing the diagnosis.',
            ],
            [
              'The negative result makes an inflammatory bowel disorder the established cause',
              'It does not identify a different diagnosis.',
            ],
            [
              'Symptom improvement after restriction would confirm coeliac disease despite the result',
              'Improvement is not specific enough to confirm that cause.',
            ],
            [
              'The result shows gluten can be reintroduced without specialist discussion',
              'Testing and symptom risks require an individualized diagnostic plan.',
            ],
          ]
        ),
        q(
          4,
          'understand',
          'analyze_cues',
          'Taylor says dizziness is occurring during days with frequent loose stools.',
          ['Oral intake is reduced', 'No bleeding is reported'],
          'Which mechanism best links these findings?',
          'Gastrointestinal losses combined with reduced intake can lower circulating volume and reduce cerebral perfusion on standing. Other causes remain possible and require current assessment.',
          'Connect losses and intake to the symptom before assuming a dietary label explains it.',
          [
            [
              'Reduced circulating volume may be contributing to postural symptoms',
              'This fits the intake and loss pattern without proving a single cause.',
            ],
            [
              'The negative coeliac test makes anxiety the leading physiological explanation',
              'A negative test does not establish anxiety or exclude volume loss.',
            ],
            [
              'A food intolerance directly causes dizziness by lowering oxygen saturation',
              'No oxygenation change is presented to support that pathway.',
            ],
            [
              'Weight loss means the dizziness is most likely hypoglycaemia',
              'Glucose must be checked rather than inferred from weight alone.',
            ],
          ]
        ),
        q(
          5,
          'apply',
          'take_action',
          'Taylor becomes lightheaded on standing during the visit. The nurse requests immediate clinical review.',
          [
            'HR rises from 88 to 112/min standing',
            'Systolic pressure falls with symptoms',
            'Loose stools and low intake continue',
          ],
          'What should the nurse do while review is arranged?',
          'Symptomatic postural change can reflect reduced effective circulating volume. Immediate safety and assessment take priority over completing education.',
          'Respond to current physiology before returning to the long-term diagnosis.',
          [
            [
              'Assist Taylor to a safe position and reassess circulation, losses and current intake',
              'This reduces fall risk and informs immediate support.',
            ],
            [
              'Continue the dietary interview seated and assess the dizziness at the end',
              'The current circulatory change needs assessment before the routine interview continues.',
            ],
            [
              'Use the next coeliac test to decide whether hydration assessment is needed',
              'Current volume-related symptoms need independent assessment.',
            ],
            [
              'Focus on increasing fibre as the immediate response to the loose stools',
              'That does not address present lightheadedness and perfusion risk.',
            ],
          ]
        ),
        q(
          6,
          'apply',
          'prioritize_hypotheses',
          'A colleague says the main priority is choosing the final dietary diagnosis.',
          [
            'Symptomatic postural pressure fall',
            'Ongoing stool losses',
            'No confirmed cause',
          ],
          'Which concern should lead the immediate plan?',
          'The underlying diagnosis matters, but current losses and postural symptoms may create an immediate volume and fall risk. Stabilization and investigation can proceed together.',
          'Separate the urgent consequence from the still uncertain cause.',
          [
            [
              'Current circulatory and fall risk during ongoing gastrointestinal losses',
              'This is the immediate threat supported by current findings.',
            ],
            [
              'The long-term label needed to select the final diet',
              'This remains important after the acute physiological issue is addressed.',
            ],
            [
              'The possibility that all reported symptoms are due to food anxiety',
              'That does not explain away the objective postural change.',
            ],
            [
              'Whether the current weight falls within a population reference range',
              'A population range does not resolve current volume-related symptoms.',
            ],
          ]
        ),
        matrix(
          base(
            7,
            'analyze',
            'analyze_cues',
            'The team reviews why Taylor is lightheaded today.',
            [
              'Postural symptoms are new',
              'Current glucose 108 mg/dL',
              'The antibody test followed gluten restriction',
            ],
            'Determine how each finding contributes to the current clinical judgment.',
            'Symptomatic postural change supports the present physiological problem. Glucose helps exclude hypoglycaemia at that moment. The earlier diet-affected antibody result provides diagnostic context but does not explain the current circulation.',
            'Distinguish current safety evidence from diagnostic background.'
          ),
          roles,
          [
            {
              id: 'posture',
              text: 'Symptoms with a current postural pressure fall',
              correct: 'current',
              rationale:
                'This is current evidence relevant to perfusion and fall risk.',
            },
            {
              id: 'glucose',
              text: 'Glucose 108 mg/dL during the dizziness',
              correct: 'alternative',
              rationale:
                'This makes current hypoglycaemia less likely as the explanation.',
            },
            {
              id: 'test',
              text: 'A negative antibody test after six weeks without gluten',
              correct: 'history',
              rationale:
                'Its interpretation remains important for diagnosis, but it is not a measure of today’s volume state.',
            },
          ]
        ),
        q(
          8,
          'analyze',
          'prioritize_hypotheses',
          'The team considers volume depletion, anaemia and a primary cardiac cause of dizziness.',
          [
            'Symptoms began during increased stool losses',
            'Reduced intake',
            'Current glucose normal',
            'No reported bleeding or palpitations',
          ],
          'Which additional comparison would best test the leading volume-related explanation?',
          'A documented relationship between intake, losses, postural symptoms and perfusion supports or challenges a volume explanation. A blood count and cardiac assessment may still be needed rather than being excluded.',
          'Seek evidence that can revise the leading explanation.',
          [
            [
              'Compare measured losses and intake with postural and perfusion trends',
              'This directly tests the proposed mechanism while retaining alternatives.',
            ],
            [
              'Compare the current haemoglobin with the previous result and assess for occult loss',
              'This helps assess anaemia or bleeding as a competing explanation. It does not directly test the proposed relationship between ongoing stool losses, intake and current postural perfusion.',
            ],
            [
              'Review any blood-pressure-lowering medicine timing against the resting pressure',
              'Medication-related hypotension is a plausible alternative to investigate. The leading loss-related mechanism is tested more directly by the intake, loss and postural perfusion comparison.',
            ],
            [
              'Compare the rhythm during dizziness with the current ECG and resting pulse',
              'This can investigate an arrhythmic cause, but it does not directly test whether gastrointestinal losses and limited intake are producing the postural change.',
            ],
          ]
        ),
        q(
          9,
          'evaluate',
          'evaluate_outcomes',
          'After the team’s hydration plan, Taylor is less dizzy when sitting.',
          [
            'Symptoms have not been reassessed on standing',
            'Stool losses continue',
            'Weight loss remains unexplained',
          ],
          'Which conclusion is supported?',
          'Seated symptom improvement may reflect better circulation or reduced postural demand. It does not establish safe mobility or resolution of ongoing losses.',
          'Reassess the activity that produced symptoms, when clinically safe.',
          [
            [
              'There is early improvement, but safe mobility and ongoing losses still need review',
              'This avoids claiming recovery from a seated assessment alone.',
            ],
            [
              'The hydration response confirms coeliac disease as the underlying diagnosis',
              'A response to hydration is not specific to a gastrointestinal diagnosis.',
            ],
            [
              'Improvement while sitting removes the need to reassess standing symptoms',
              'The original functional safety problem has not yet been tested.',
            ],
            [
              'The persistent weight loss means hydration has been ineffective',
              'Long-term weight change and immediate circulation have different time courses.',
            ],
          ]
        ),
        q(
          10,
          'evaluate',
          'generate_solutions',
          'Taylor can repeat the dietitian’s advice but says the proposed meals are unaffordable during work shifts.',
          [
            'Diagnostic review is pending',
            'Food restriction and weight loss continue',
          ],
          'Which recommendation best improves the follow-up plan?',
          'Knowledge alone does not make a plan usable. Affordable options, specialist diagnostic coordination and a way to report worsening symptoms address the actual barriers.',
          'Evaluate whether the plan can be carried out in daily life.',
          [
            [
              'Agree affordable options and a diagnostic follow-up plan with Taylor and the dietitian',
              'This links clinical goals to the person’s access and uncertainty.',
            ],
            [
              'Repeat the same written advice until Taylor can recite every restriction',
              'Recall has already been demonstrated; the remaining problem is feasibility.',
            ],
            [
              'Add further food exclusions to reduce uncertainty while awaiting review',
              'More restriction can worsen nutritional risk without establishing the cause.',
            ],
            [
              'Judge adherence from whether symptoms disappear before the next appointment',
              'Persistent symptoms can reflect several causes and do not establish adherence.',
            ],
          ]
        ),
      ]
  if (second) {
    items.push(
      safetyPlan(
        base(
          11,
          'create',
          'generate_solutions',
          'Rowan is improving after the nutrition prescription and electrolyte plan are revised.',
          [
            'Feeding continues at the agreed rate',
            'Electrolytes and fluid balance remain under close review',
          ],
          'Build a plan for the next feeding period.',
          'Insulin-driven electrolyte demand can continue as feeding advances. Safe nutrition restoration needs coordinated prescription, laboratory trends and assessment for cardiac, respiratory and fluid complications.',
          'A feeding plan includes how the team will detect and respond to metabolic intolerance.'
        ),
        [
          [
            'Coordinate the agreed staged feeding and electrolyte replacement plan with the nutrition team',
            'This keeps nutrition and metabolic management aligned.',
          ],
          [
            'Confirm the current feeding prescription and replacement orders before the next scheduled change',
            'This is another safe route to implementing the coordinated plan.',
          ],
          [
            'Advance nutrition according to appetite before the next laboratory review',
            'Appetite does not establish metabolic tolerance.',
          ],
          [
            'Use fluid restriction alone as the main response to ongoing weakness',
            'That would omit the established electrolyte problem and nutrition review.',
          ],
        ],
        [
          [
            'Track electrolytes, fluid balance, breathing and rhythm as agreed with the team',
            'These assess the known metabolic and clinical risks together.',
          ],
          [
            'Track body weight as the main indicator of electrolyte recovery',
            'Weight does not establish phosphate or potassium recovery.',
          ],
          [
            'Use meal completion as the main indicator of feeding tolerance',
            'Intake completion does not demonstrate metabolic stability.',
          ],
          [
            'Compare albumin before and after the next feeding period',
            'Albumin does not detect acute electrolyte shifts.',
          ],
        ],
        [
          [
            'Escalate new weakness, arrhythmia, breathlessness or further significant electrolyte decline promptly',
            'These can indicate a renewed or persistent metabolic complication.',
          ],
          [
            'Escalate when target weight has not increased by the next day',
            'Daily weight gain is not the acute safety endpoint.',
          ],
          [
            'Use failure to deliver the prescribed feed as the main trigger for an urgent review',
            'Complications can arise despite successful delivery.',
          ],
          [
            'Wait for both symptoms and laboratory values to worsen together',
            'Either concerning clinical change or a significant result may require action.',
          ],
        ],
        [
          'Both actions maintain the agreed individualized prescription.',
          'Electrolytes and clinical response must be monitored while nutrition continues.',
          'New cardiac, respiratory or metabolic deterioration requires prompt reassessment.',
        ]
      )
    )
    items.push(
      safetyPlan(
        base(
          12,
          'create',
          'evaluate_outcomes',
          'Rowan is being considered for a ward with less frequent observations.',
          [
            'Some electrolyte results remain below target',
            'Nutrition will continue overnight',
            'A named monitoring plan has not yet been confirmed',
          ],
          'Adapt the plan for the proposed change in care setting.',
          'A lower-acuity setting is safe only if it can deliver the required monitoring and respond to new shifts. Completing one replacement infusion does not establish durable stability.',
          'Match the transition plan to the active metabolic risk.'
        ),
        [
          [
            'Confirm the receiving ward can deliver the agreed nutrition, replacement and monitoring plan before transfer',
            'This tests the actual capability needed overnight.',
          ],
          [
            'Arrange a direct nutrition-team and nursing handoff with explicit ownership of pending results',
            'This is a safe alternative way to establish continuity.',
          ],
          [
            'Base transfer mainly on whether Rowan can finish the prescribed feed',
            'Delivery does not establish metabolic stability or monitoring capability.',
          ],
          [
            'Use the absence of current palpitations as the main clearance criterion',
            'Silent electrolyte change can still be important.',
          ],
        ],
        [
          [
            'Confirm timed results, observation frequency and who will review each abnormal result',
            'This makes the required surveillance operational after transfer.',
          ],
          [
            'Leave the next blood draw to the receiving ward’s routine schedule',
            'A routine schedule may not meet the agreed monitoring needs.',
          ],
          [
            'Replace laboratory monitoring with symptom checks overnight',
            'Symptoms cannot reliably detect all significant electrolyte shifts.',
          ],
          [
            'Use the most recent improved value for the remainder of the night',
            'A single value does not establish the ongoing trajectory.',
          ],
        ],
        [
          [
            'Reconsider the setting or activate urgent review if required monitoring is unavailable or deterioration recurs',
            'The setting must be able to manage the actual risk.',
          ],
          [
            'Complete transfer and address any monitoring gap at the morning round',
            'That leaves an unprotected period while feeding continues.',
          ],
          [
            'Use feed interruption or pump failure as the main reason for an urgent callback',
            'A functioning pump does not indicate metabolic safety.',
          ],
          [
            'Wait for a visible weight increase before questioning the setting',
            'Weight is not an appropriate threshold for this safety gap.',
          ],
        ],
        [
          'The transition must preserve the coordinated nutrition and replacement plan.',
          'Specific timing and ownership make monitoring reliable.',
          'A monitoring gap or recurrent deterioration requires a change in the transition plan.',
        ]
      )
    )
  } else {
    items.push(
      safetyPlan(
        base(
          11,
          'create',
          'generate_solutions',
          'Taylor is stable enough to plan the next steps with the team.',
          [
            'Diagnostic uncertainty after dietary restriction',
            'Ongoing losses and recent postural symptoms',
            'Food cost limits intake',
          ],
          'Build a plan that addresses current safety and the unresolved diagnosis.',
          'Hydration, nutrition and diagnostic testing answer different problems. The plan should address all three without imposing an unsupervised diet challenge or further unsupported restriction.',
          'Combine the immediate physiological problem with a feasible follow-up strategy.'
        ),
        [
          [
            'Coordinate hydration follow-up, dietetic support and specialist advice on valid diagnostic testing',
            'This addresses current consequences and diagnostic uncertainty together.',
          ],
          [
            'Agree a joint nursing, dietetic and diagnostic review plan with Taylor’s practical barriers documented',
            'This is another complete route to the same coordinated goals.',
          ],
          [
            'Treat the negative antibody result as the basis for a final unrestricted diet plan',
            'The result was obtained under conditions that may reduce sensitivity.',
          ],
          [
            'Recommend additional food exclusions until symptoms stop',
            'This could worsen nutritional risk without clarifying the cause.',
          ],
        ],
        [
          [
            'Track intake, losses, weight trajectory and recurrence of postural symptoms',
            'These measures evaluate the established nutritional and physiological concerns.',
          ],
          [
            'Track whether Taylor memorizes the full list of restricted foods',
            'Recall does not establish hydration, intake or feasibility.',
          ],
          [
            'Use symptom improvement alone to judge the suspected diagnosis',
            'Symptoms do not establish a specific cause.',
          ],
          [
            'Repeat the same antibody test without recording dietary exposure',
            'The testing conditions remain essential to interpretation.',
          ],
        ],
        [
          [
            'Seek prompt review for recurrent presyncope, inability to maintain intake or worsening losses',
            'These indicate renewed physiological or nutritional risk.',
          ],
          [
            'Wait until the planned specialist appointment for any persistent dizziness',
            'Renewed physiological symptoms may require earlier assessment.',
          ],
          [
            'Bring forward review when repeat antibody testing supports a coeliac diagnosis',
            'The current safety problems are not conditional on that diagnosis.',
          ],
          [
            'Use a new BMI below 18.5 as the main trigger for accelerating the nutritional review',
            'Important deterioration can occur before crossing such a threshold.',
          ],
        ],
        [
          'Both routes coordinate immediate and longer-term care without assuming a diagnosis.',
          'Tracking actual intake, losses and function tests whether the plan works.',
          'Renewed circulatory symptoms or failing intake require timely review.',
        ]
      )
    )
    items.push(
      safetyPlan(
        base(
          12,
          'create',
          'evaluate_outcomes',
          'At follow-up, Taylor reports less dizziness but cannot afford several recommended foods.',
          [
            'Weight is still falling',
            'Dietary exposure for planned testing remains unclear',
            'Work shifts limit appointment access',
          ],
          'Adapt the follow-up plan to these new findings.',
          'Persistent weight loss shows that an apparently understood plan may not meet nutritional needs. Improving feasibility and clarifying diagnostic preparation is more useful than adding restrictions.',
          'Revise the plan using the person’s actual outcomes and barriers.'
        ),
        [
          [
            'Rework affordable meal options and testing preparation with the dietitian and diagnostic team',
            'This addresses the reason the current plan is not succeeding.',
          ],
          [
            'Arrange a joint review that fits Taylor’s work schedule and assigns responsibility for nutrition and testing',
            'This is another feasible route to the needed reassessment.',
          ],
          [
            'Continue the plan unchanged because dizziness has improved',
            'That omits ongoing weight loss and access problems.',
          ],
          [
            'Use a stricter exclusion plan to reduce the number of possible causes',
            'Further restriction can worsen intake without improving diagnostic validity.',
          ],
        ],
        [
          [
            'Agree an accessible review date and compare actual intake, weight and symptoms against explicit goals',
            'This turns the revised plan into measurable, usable follow-up.',
          ],
          [
            'Use Taylor’s confidence in the diet as the main follow-up measure',
            'Confidence does not establish adequate intake or diagnostic preparation.',
          ],
          [
            'Judge success from attendance alone',
            'Attendance does not show that the nutritional plan is working.',
          ],
          [
            'Use a single symptom-free day to judge sustained recovery',
            'One day cannot describe the overall trend.',
          ],
        ],
        [
          [
            'Arrange earlier assessment if weight loss continues, intake fails or circulatory symptoms recur',
            'The safety net responds to actual clinical change.',
          ],
          [
            'Wait for the diagnostic label before responding to continued weight loss',
            'Nutritional consequences need care while investigation continues.',
          ],
          [
            'Review after a further low-lactose diet trial before bringing the appointment forward',
            'The current evidence already warrants reassessment.',
          ],
          [
            'Make positive antibody confirmation the main criterion for bringing forward specialist review',
            'Persistent symptoms and poor intake can require review regardless of that result.',
          ],
        ],
        [
          'Both actions change the practical plan rather than repeat unusable advice.',
          'Follow-up should measure real intake, weight and function.',
          'Persistent loss or recurrent circulatory symptoms warrants earlier clinical assessment.',
        ]
      )
    )
  }
  return {
    id,
    label: second ? 'Nutrition restoration' : 'Diagnosis and food access',
    patient: second ? 'Rowan Diaz · 56 years' : 'Taylor Kim · 39 years',
    handoff: second
      ? 'Rowan has substantial recent weight loss and prolonged negligible intake. A specialist nutrition plan is being prepared before feeding begins.'
      : 'Taylor has persistent digestive symptoms and weight loss. Recent gluten restriction may affect planned testing; cost and work schedules limit food choices.',
    items,
  }
}

function opioidCourse(second: boolean): ClinicalCase['variants'][number] {
  const id = second ? 'v02' : 'v01'
  const { base, q } = author(`bloom-opioid-${id}`)
  const items: CaseItem[] = second
    ? [
        q(
          1,
          'remember',
          'recognize_cues',
          'Owen is alert at admission for vomiting and acute kidney dysfunction. Medication reconciliation is under way before the next analgesic dose.',
          [
            'Uses a prescribed extended-release morphine product',
            'A family member has brought the medication list',
          ],
          'Which medication detail is most important to establish now?',
          'Formulation, dose timing and co-exposures affect the duration and intensity of opioid effects. Kidney dysfunction can prolong the effects of some opioids and metabolites.',
          'Reconcile actual exposure rather than relying on a drug name alone.',
          [
            [
              'The exact formulation, last doses and any other sedating medicines',
              'These determine what exposure may still be active and what interactions matter.',
            ],
            [
              'The pain score recorded before the original opioid was prescribed',
              'That provides historical context but not current exposure.',
            ],
            [
              'The analgesic benefit from the last prescribed dose',
              'Benefit matters to the pain plan, but it does not establish the formulation, timing or sedating co-exposures that determine the current medication-safety assessment.',
            ],
            [
              'The bowel regimen and time of the last bowel movement',
              'Bowel effects are relevant to opioid care, but they do not reconstruct active exposure or the respiratory interactions needed for this admission review.',
            ],
          ]
        ),
        q(
          2,
          'remember',
          'recognize_cues',
          'Owen remains comfortable on prescribed oxygen while the team reviews the medication history.',
          [
            'SpO₂ 97% on oxygen',
            'Breathing and alertness are currently unchanged',
          ],
          'Which baseline assessment best supports later detection of opioid-related harm?',
          'Opioids can reduce respiratory drive and arousal. Oxygen saturation is only one part of the assessment and can remain reassuring while ventilation falls.',
          'Establish how the person is breathing and responding before a change occurs.',
          [
            [
              'Arousal, respiratory rate and depth, with appropriate ventilation monitoring',
              'This directly establishes the functions opioids can depress.',
            ],
            [
              'Pain score and oxygen saturation as the primary safety baseline',
              'These do not fully assess ventilation or sedation.',
            ],
            [
              'Pupil size and the number of previous opioid prescriptions',
              'These cannot establish current breathing adequacy.',
            ],
            [
              'Blood pressure and the usual bedtime routine',
              'They provide context but omit the central respiratory and arousal assessment.',
            ],
          ]
        ),
        q(
          3,
          'understand',
          'analyze_cues',
          'The team asks why Owen’s recent kidney decline changes the medication review.',
          [
            'Creatinine has risen from baseline',
            'A renally cleared active metabolite is relevant to the prescribed opioid',
          ],
          'Which explanation best connects these findings?',
          'Reduced elimination can prolong active drug or metabolite exposure. The relationship depends on the specific agent and formulation, so reconciliation and prescribing review are essential.',
          'Account for clearance as well as the prescribed dose.',
          [
            [
              'Active opioid effects may last longer as elimination falls',
              'A previously tolerated regimen may become unsafe when clearance changes.',
            ],
            [
              'Kidney decline makes the opioid less likely to reach the central nervous system',
              'Reduced clearance can increase or prolong central effects rather than protect against them.',
            ],
            [
              'A stable prescription guarantees the same effect despite changing kidney function',
              'Patient physiology can change exposure without a dose change.',
            ],
            [
              'Opioid tolerance removes the relevance of metabolite accumulation',
              'Tolerance does not eliminate toxicity risk when elimination changes.',
            ],
          ]
        ),
        q(
          4,
          'understand',
          'analyze_cues',
          'Owen becomes sleepier but SpO₂ remains 97% on supplemental oxygen.',
          [
            'Breaths are becoming shallow',
            'The last extended-release dose was several hours ago',
          ],
          'Why can the saturation remain reassuring during falling ventilation?',
          'Supplemental oxygen can maintain arterial oxygen saturation while reduced alveolar ventilation allows carbon dioxide to accumulate. Arousal and ventilation require direct assessment.',
          'Interpret oxygenation and ventilation as related but different functions.',
          [
            [
              'Oxygen can preserve saturation while carbon dioxide clearance declines',
              'This explains why saturation alone may miss opioid-related ventilatory impairment.',
            ],
            [
              'A normal saturation means the shallow breaths are adequate for carbon dioxide removal',
              'Saturation does not measure carbon dioxide clearance.',
            ],
            [
              'Extended-release products cannot affect breathing several hours after a dose',
              'Their intended prolonged effect makes later harm possible.',
            ],
            [
              'The saturation supports sleep deprivation as the main cause of reduced arousal',
              'That explanation does not adequately account for the breathing change.',
            ],
          ]
        ),
        q(
          5,
          'apply',
          'take_action',
          'Owen is difficult to rouse and breathing slowly. The nurse activates urgent help.',
          [
            'RR 7/min with shallow breaths',
            'SpO₂ 96% on oxygen',
            'A pulse is present',
          ],
          'Which action should accompany the urgent response?',
          'Depressed ventilation is an immediate threat despite preserved saturation. Airway and breathing support follow the emergency protocol while an opioid antagonist is prepared or given as authorized.',
          'Support breathing while the team addresses a possible reversible cause.',
          [
            [
              'Support the airway and ventilation under the emergency protocol while coordinating authorized reversal',
              'This addresses the immediate threat without waiting for a diagnostic test.',
            ],
            [
              'Increase oxygen as the main intervention and reassess the saturation',
              'More oxygen does not reliably correct inadequate ventilation.',
            ],
            [
              'Prioritize a blood gas before changing the respiratory support',
              'Testing can support evaluation but must not delay needed breathing support.',
            ],
            [
              'Stimulate Owen repeatedly and use the brief response to defer further support',
              'Transient arousal does not establish sustained ventilation.',
            ],
          ]
        ),
        q(
          6,
          'apply',
          'prioritize_hypotheses',
          'The team considers opioid effect, uraemic encephalopathy and a new neurologic event.',
          [
            'Recent extended-release opioid exposure',
            'New slow, shallow breathing and reduced arousal',
            'No focal deficit established',
          ],
          'Which problem needs immediate treatment while those causes are assessed?',
          'Whatever the cause, inadequate ventilation threatens oxygen delivery and carbon dioxide clearance. The response must address physiology while the differential remains open.',
          'Prioritize the present life threat without prematurely closing the diagnosis.',
          [
            [
              'Ventilatory failure with a potentially reversible medication contribution',
              'This directs immediate support while the team evaluates other causes.',
            ],
            [
              'Uraemic encephalopathy as the leading explanation, with medication review following the renal assessment',
              'Kidney dysfunction is relevant but does not remove the need for immediate breathing support.',
            ],
            [
              'Anxiety-related fatigue because oxygen saturation is preserved',
              'That interpretation does not fit the objective respiratory depression.',
            ],
            [
              'Pain-related exhaustion as the reason to reduce stimulation',
              'That leaves the impaired ventilation untreated.',
            ],
          ]
        ),
        matrix(
          base(
            7,
            'analyze',
            'analyze_cues',
            'Breathing support and authorized opioid reversal are underway. The team sorts the evidence for the acute change.',
            [
              'RR fell from 16 to 7/min',
              'Current glucose 116 mg/dL',
              'Earlier medication tolerance is documented',
            ],
            'Determine how each finding contributes to interpreting the current sedation.',
            'The new ventilation change is current deterioration. Glucose helps exclude hypoglycaemia at this moment. Past tolerance is historical context and does not establish safety after kidney function changes.',
            'Weight present physiology above historical reassurance.'
          ),
          roles,
          [
            {
              id: 'breath',
              text: 'A new fall to 7 shallow breaths per minute',
              correct: 'current',
              rationale:
                'This directly demonstrates inadequate current ventilation.',
            },
            {
              id: 'glucose',
              text: 'Current glucose 116 mg/dL during reduced arousal',
              correct: 'alternative',
              rationale:
                'This helps assess hypoglycaemia as a competing cause.',
            },
            {
              id: 'tolerance',
              text: 'The same dose was tolerated before the kidney decline',
              correct: 'history',
              rationale:
                'Earlier tolerance does not establish the effect of a dose under new clearance conditions.',
            },
          ]
        ),
        q(
          8,
          'analyze',
          'prioritize_hypotheses',
          'After reversal, Owen wakes and breathes more deeply. A colleague says this proves no other assessment is needed.',
          [
            'Ventilation improved soon after reversal',
            'Kidney dysfunction and extended-release exposure remain',
            'Other causes have not been fully assessed',
          ],
          'Which interpretation best fits the evidence?',
          'A response supports an opioid contribution but does not prove that it was the only cause. Ongoing exposure and the shorter action of reversal can permit recurrence.',
          'Use a treatment response to update a hypothesis without ending the differential.',
          [
            [
              'Opioid effect likely contributed, with persistent recurrence risk and other causes still needing assessment',
              'This recognizes the response and its limits.',
            ],
            [
              'The response establishes that kidney dysfunction is no longer clinically relevant',
              'Clearance can still affect the duration of opioid exposure.',
            ],
            [
              'The response makes a recurrent ventilation problem unlikely enough to reduce monitoring',
              'The active exposure may outlast reversal.',
            ],
            [
              'The improved arousal confirms that the full medication regimen can resume',
              'The regimen needs review in the context of the adverse event and changed clearance.',
            ],
          ]
        ),
        q(
          9,
          'evaluate',
          'evaluate_outcomes',
          'Forty minutes later, Owen again becomes difficult to keep awake.',
          [
            'RR falls from 14 to 8/min',
            'SpO₂ remains 97% on oxygen',
            'No further opioid has been given',
          ],
          'Which evaluation is most appropriate?',
          'Recurrence can occur because opioid action outlasts the antagonist, especially with prolonged exposure or reduced clearance. The new breathing change requires a renewed emergency assessment.',
          'Do not require a new dose to recognize recurrent medication harm.',
          [
            [
              'The respiratory improvement was not sustained and urgent reassessment is needed',
              'The trend demonstrates recurrence despite no new administration.',
            ],
            [
              'The absence of another dose makes sleep the more likely explanation',
              'Residual active exposure can persist after dosing has stopped.',
            ],
            [
              'The stable saturation shows that recurrent sedation is currently safe',
              'Saturation on oxygen does not establish ventilation.',
            ],
            [
              'The brief response means a non-opioid cause should replace opioid effect entirely',
              'Both recurrence and another cause can remain relevant.',
            ],
          ]
        ),
        q(
          10,
          'evaluate',
          'generate_solutions',
          'After a second team response, Owen is awake. A transfer to routine observations is suggested.',
          [
            'Repeated respiratory depression',
            'Prolonged exposure and kidney dysfunction',
            'Ongoing medication review',
          ],
          'Which recommendation best addresses the remaining risk?',
          'A recurrent event with potentially prolonged drug action requires a care setting capable of the agreed observation and repeat respiratory support. One normal assessment is insufficient.',
          'Match the monitoring capability to the remaining duration and severity of risk.',
          [
            [
              'Continue a monitored plan until the team establishes a low risk of recurrence',
              'This bases disposition on sustained recovery and exposure, not a brief response.',
            ],
            [
              'Use a normal saturation as the main transfer criterion',
              'That measure does not establish ventilation or low recurrence risk.',
            ],
            [
              'Use the usual observation interval after the last tablet as the main endpoint',
              'Formulation, clearance and recurrent events all affect the safe duration.',
            ],
            [
              'Resume routine analgesia first and judge tolerance before selecting the setting',
              'Medication review and respiratory safety should guide that decision.',
            ],
          ]
        ),
      ]
    : [
        q(
          1,
          'remember',
          'recognize_cues',
          'Mara is alert after surgery. The nurse establishes a baseline before the next prescribed analgesic dose.',
          [
            'Obstructive sleep apnea',
            'A benzodiazepine was given during the procedure',
          ],
          'Which baseline best supports recognition of opioid-related respiratory harm?',
          'Opioids and other sedatives can reduce arousal and respiratory drive. A baseline of alertness and breathing is more informative than pain relief alone.',
          'Assess the functions that sedating medicines can impair.',
          [
            [
              'Arousal, respiratory rate and depth, and oxygen or ventilation monitoring as indicated',
              'This establishes the current respiratory and sedation baseline.',
            ],
            [
              'Pain score and the time of the last bowel movement',
              'These are relevant to opioid care but omit the main acute respiratory baseline.',
            ],
            [
              'Pupil size and the prescribed opioid dose alone',
              'These do not establish current ventilation or the effects of co-sedatives.',
            ],
            [
              'Oxygen saturation and the planned discharge time',
              'Saturation alone cannot describe ventilation and arousal.',
            ],
          ]
        ),
        q(
          2,
          'remember',
          'recognize_cues',
          'The team reviews Mara’s respiratory risk before the next medication is due.',
          ['Known sleep apnea', 'Recent opioid and benzodiazepine exposure'],
          'Which medication-related interaction is relevant to the safety review?',
          'Multiple central nervous system depressants can combine to worsen sedation and respiratory impairment. Sleep apnea adds vulnerability during sleep and reduced arousal.',
          'Consider the combined exposure rather than each medicine in isolation.',
          [
            [
              'The combined respiratory and sedative effects of the opioid and benzodiazepine',
              'Their effects can compound rather than remain independent.',
            ],
            [
              'The possibility that the benzodiazepine will reliably counter opioid sedation',
              'It does not function as a respiratory stimulant or opioid antagonist.',
            ],
            [
              'The likelihood that normal blood pressure prevents a respiratory adverse effect',
              'Respiratory depression can occur before marked pressure change.',
            ],
            [
              'The assumption that a prescribed dose excludes an interaction',
              'A prescribed dose can still cause harm in a vulnerable person.',
            ],
          ]
        ),
        q(
          3,
          'understand',
          'analyze_cues',
          'Mara has received prescribed oxygen. A trainee asks why the nurse also checks sedation and breathing depth.',
          ['SpO₂ 98% on oxygen', 'Opioid exposure is recent'],
          'Which explanation best connects these assessments?',
          'Supplemental oxygen can preserve saturation while shallow breathing reduces carbon dioxide clearance. Sedation may precede obvious hypoxaemia.',
          'A normal oxygen number does not replace assessment of ventilation.',
          [
            [
              'Oxygenation may appear adequate while ventilation and arousal worsen',
              'These assessments address different but related respiratory functions.',
            ],
            [
              'Breathing depth is mainly needed to explain the pain score',
              'Its immediate role is assessing ventilation, not pain measurement.',
            ],
            [
              'Use a falling saturation as the main threshold for intensifying sedation assessment',
              'Reduced arousal can precede a saturation fall, particularly when supplemental oxygen is being given.',
            ],
            [
              'A normal saturation makes ventilation monitoring less useful during oxygen therapy',
              'Oxygen therapy can make a ventilation problem harder to detect from saturation alone.',
            ],
          ]
        ),
        q(
          4,
          'understand',
          'analyze_cues',
          'Mara’s family asks why sleep apnea changes the monitoring plan.',
          [
            'Usual CPAP is not at the bedside',
            'Recent opioid and sedative exposure',
          ],
          'Which explanation is most accurate?',
          'Sleep apnea predisposes to recurrent upper-airway obstruction. Sedatives can reduce arousal and respiratory drive, weakening the normal responses that restore breathing.',
          'Connect background vulnerability with the current treatment exposure.',
          [
            [
              'Reduced arousal can make obstruction and impaired breathing harder to recover from',
              'This links the comorbidity and sedative effects.',
            ],
            [
              'Sleep apnea makes a low respiratory rate an expected harmless baseline',
              'A new rate or depth change still requires assessment.',
            ],
            [
              'CPAP availability removes the need to assess sedation after opioids',
              'A device does not replace clinical assessment or appropriate monitoring.',
            ],
            [
              'Sleep apnea primarily changes the need for antibiotics after surgery',
              'That is not the respiratory mechanism being assessed here.',
            ],
          ]
        ),
        q(
          5,
          'apply',
          'take_action',
          'Mara now opens her eyes only briefly to voice. The nurse requests urgent assistance.',
          [
            'RR 8/min and shallow',
            'SpO₂ 98% on 2 L/min oxygen',
            'Pulse present',
          ],
          'Which nursing response should accompany the call for help?',
          'New reduced arousal with slow shallow breathing indicates inadequate ventilation until assessed otherwise. Immediate airway and breathing support must not wait for a saturation fall.',
          'Treat the breathing problem that is present, not only the number on the oximeter.',
          [
            [
              'Support airway and ventilation under the emergency protocol and coordinate authorized reversal',
              'This addresses immediate physiology while the team evaluates the cause.',
            ],
            [
              'Increase oxygen as the main response while watching the saturation',
              'Oxygen alone may not correct carbon dioxide retention from hypoventilation.',
            ],
            [
              'Restore the usual CPAP and assess the response before adding ventilatory support',
              'CPAP may be relevant but does not replace urgent assessment of ventilatory impairment.',
            ],
            [
              'Prioritize analgesic adjustment before respiratory support',
              'Medication changes are needed, but breathing support is the immediate priority.',
            ],
          ]
        ),
        q(
          6,
          'apply',
          'prioritize_hypotheses',
          'The team considers residual anaesthetic effect, opioid-related impairment and postoperative fatigue.',
          [
            'Arousal worsened after additional opioid',
            'Breathing is shallow and slower than baseline',
            'No focal neurologic change is established',
          ],
          'Which concern should lead the immediate update?',
          'The exposure timing supports a medication contribution, but the immediate threat is impaired ventilation regardless of the final cause.',
          'Prioritize current physiology while keeping the cause open.',
          [
            [
              'Medication-associated ventilatory impairment requiring immediate support and assessment',
              'This joins the timing and physiological change without claiming one proven cause.',
            ],
            [
              'Routine postoperative fatigue as the main reason for reduced interaction',
              'That does not adequately explain the objective ventilation change.',
            ],
            [
              'Pain relief as evidence that the medication effect is within its intended range',
              'Analgesia can coexist with unsafe sedation and respiratory depression.',
            ],
            [
              'Sleep apnea as a complete explanation independent of medication exposure',
              'The new exposure and change from baseline still matter.',
            ],
          ]
        ),
        matrix(
          base(
            7,
            'analyze',
            'analyze_cues',
            'While the team supports breathing, the nurse organizes the evidence for the handoff.',
            [
              'New shallow breathing and difficult arousal',
              'Glucose 110 mg/dL',
              'Sleep apnea is a known diagnosis',
            ],
            'Determine how each finding contributes to evaluating the respiratory change.',
            'The new ventilation and arousal findings demonstrate current deterioration. Glucose helps exclude hypoglycaemia as a contributor. Sleep apnea is relevant background risk, not proof of the current cause.',
            'Keep observed deterioration, checked alternatives and background risk distinct.'
          ),
          roles,
          [
            {
              id: 'sedation',
              text: 'New difficulty sustaining arousal with shallow breaths',
              correct: 'current',
              rationale:
                'This is direct evidence of the present safety problem.',
            },
            {
              id: 'glucose',
              text: 'Current glucose 110 mg/dL during reduced arousal',
              correct: 'alternative',
              rationale:
                'This helps exclude current hypoglycaemia, while other causes remain possible.',
            },
            {
              id: 'apnea',
              text: 'Sleep apnea documented before this admission',
              correct: 'history',
              rationale:
                'This supplies risk context without establishing the cause of the acute change.',
            },
          ]
        ),
        q(
          8,
          'analyze',
          'prioritize_hypotheses',
          'An arterial sample obtained during respiratory support shows raised carbon dioxide. Saturation remains 98% on oxygen; the airway is patent after repositioning.',
          [
            'Slow, shallow breathing persists with a patent airway',
            'Recent opioid and benzodiazepine',
            'Reduced arousal',
            'Before the additional opioid, Mara was alert with good limb strength',
          ],
          'Which explanation best accounts for the current ventilation and arousal changes?',
          'Persistent slow, shallow breathing despite a patent airway, with reduced arousal after sedating medicines, supports depressed respiratory drive. Alveolar ventilation falls and carbon dioxide rises even while supplemental oxygen preserves saturation; other postoperative causes still need assessment.',
          'Explain a reassuring measurement in the context of what it does not measure.',
          [
            [
              'Combined sedating medicines are depressing respiratory drive and effective ventilation',
              'This best connects the exposure timing, reduced arousal and persistent hypoventilation after airway repositioning. It supports a medication contribution without proving it is the only cause.',
            ],
            [
              'Sleep-apnea-related upper-airway obstruction is the main cause of the persistent carbon dioxide rise',
              'Sleep apnea is relevant, but a patent airway with continuing slow, shallow breaths and reduced arousal raises concern for depressed drive as well. Obstruction alone does not explain the current pattern as well.',
            ],
            [
              'Residual neuromuscular weakness from the procedure is the leading explanation',
              'Residual weakness can impair breathing after some procedures, but the documented alertness and strength before the additional opioid, followed by reduced arousal, make the sedating exposure a stronger current explanation.',
            ],
            [
              'A postoperative pulmonary vascular event is the main cause of the respiratory change',
              'A pulmonary vascular complication remains a possible postoperative concern, but it less directly explains slow shallow breathing with reduced arousal after sedative exposure. Urgent support and reassessment continue while causes are evaluated.',
            ],
          ]
        ),
        q(
          9,
          'evaluate',
          'evaluate_outcomes',
          'After authorized reversal and team support, Mara wakes and breathes more deeply.',
          [
            'RR 14/min',
            'SpO₂ 97% on the current support',
            'Recent opioid and sedative exposure remain relevant',
          ],
          'Which finding is most important before concluding that recovery is sustained?',
          'A short improvement may not last because active opioid or other sedative effects can persist. Repeated ventilation and arousal assessments are needed.',
          'Evaluate sustained function rather than a brief response to stimulation or reversal.',
          [
            [
              'Adequate spontaneous ventilation and arousal remain stable on repeated reassessment',
              'This tests whether the respiratory improvement persists.',
            ],
            [
              'The pain score remains lower than before medication',
              'Pain relief does not establish respiratory safety.',
            ],
            [
              'The saturation remains normal while oxygen is increased',
              'More oxygen can obscure continuing ventilation impairment.',
            ],
            [
              'Mara can briefly answer a question when stimulated',
              'Brief arousal does not establish sustained breathing during rest.',
            ],
          ]
        ),
        q(
          10,
          'evaluate',
          'generate_solutions',
          'A colleague suggests returning to routine observations because the antagonist worked.',
          [
            'The event occurred recently',
            'Other sedative exposure is still active',
            'The analgesic plan is under review',
          ],
          'Which recommendation best improves the next care plan?',
          'Response to an antagonist supports an opioid contribution, but other sedatives and residual opioid exposure may still impair breathing. Observation and analgesia must be individualized.',
          'Use the response to revise the plan, not to erase the risk.',
          [
            [
              'Continue appropriate respiratory monitoring and review the combined sedative and analgesic plan',
              'This addresses recurrence risk and ongoing pain needs together.',
            ],
            [
              'Use the next pain score as the main criterion for reducing respiratory monitoring',
              'Pain intensity does not establish the duration of respiratory risk.',
            ],
            [
              'Restart the previous regimen because reversal shows the adverse effect is controllable',
              'An adverse event calls for review of the regimen and patient factors.',
            ],
            [
              'Use CPAP availability as the main criterion for stopping the observation plan',
              'CPAP does not remove the need to assess residual medication effects.',
            ],
          ]
        ),
      ]
  const name = second ? 'Owen' : 'Mara'
  items.push(
    safetyPlan(
      base(
        11,
        'create',
        'generate_solutions',
        `${name} is awake after the team response. Pain still needs treatment, and the medication plan is being reviewed.`,
        [
          second
            ? 'Extended-release exposure and reduced clearance persist'
            : 'Opioid, procedural sedative and sleep-apnea risks overlap',
          'No new sedating dose has been given',
        ],
        'Build a plan that balances respiratory safety and pain management.',
        'A safe plan treats pain while reducing recurrent respiratory impairment. It needs coordinated medication review and direct assessment of ventilation and arousal, not a reassuring saturation alone.',
        'Integrate symptom control with monitoring of the harm the treatment can cause.'
      ),
      [
        [
          second
            ? 'Coordinate review of extended-release morphine exposure and kidney clearance with a recurrence-monitoring plan'
            : 'Coordinate review of opioid and benzodiazepine exposure with the sleep-apnea and respiratory plan',
          'This balances continuing pain needs against the demonstrated adverse effect.',
        ],
        [
          second
            ? 'Request pain, renal and respiratory input before the next dose, using the repeated respiratory events and actual exposure timeline'
            : 'Request a joint pain and respiratory review of the combined sedative effect and overnight breathing risk',
          'This is another route to the needed coordinated plan.',
        ],
        [
          'Resume the prior analgesic schedule when the next pain score rises',
          'Pain recurrence alone does not establish that the prior regimen is safe.',
        ],
        [
          'Use higher oxygen delivery to permit the previous sedative schedule',
          'Oxygen does not reliably prevent or correct impaired ventilation.',
        ],
      ],
      [
        [
          second
            ? 'Trend spontaneous ventilation and arousal after each response, retaining the extended-release and clearance timeline'
            : 'Trend breathing depth and arousal with airway patency, sleep state and the indicated ventilation monitoring',
          'This checks the functions affected by the medication exposure.',
        ],
        [
          'Use pain score and oxygen saturation as the main observation pair',
          'These omit direct assessment of ventilation and sustained arousal.',
        ],
        [
          'Use pupil size and blood pressure as the main markers of recovery',
          'These cannot establish adequate spontaneous ventilation.',
        ],
        [
          'Check whether the patient responds to brief stimulation before each routine round',
          'Brief arousal can miss ongoing impairment during unstimulated rest.',
        ],
      ],
      [
        [
          second
            ? 'Activate urgent help and breathing support if slow breathing or reduced arousal recurs despite no new opioid dose'
            : 'Activate urgent help and breathing support for renewed sedation, shallow breathing or loss of airway patency',
          'The safety trigger responds to the actual recurrent threat.',
        ],
        [
          'Request review if saturation falls below target despite increasing oxygen',
          'Waiting for hypoxaemia may delay response to hypoventilation.',
        ],
        [
          'Link renewed respiratory review to the next scheduled sedating dose',
          'Recurrence can reflect residual exposure without a new dose.',
        ],
        [
          'Wait for a repeat blood gas to confirm recurrence before supporting breathing',
          'A clinical breathing emergency requires immediate support.',
        ],
      ],
      [
        'Both routes obtain a coordinated medication and respiratory plan.',
        'Ventilation and arousal must be assessed to judge respiratory safety.',
        'Recurrent clinical impairment requires immediate response before confirmatory testing.',
      ]
    )
  )
  items.push(
    safetyPlan(
      base(
        12,
        'create',
        'evaluate_outcomes',
        second
          ? 'Owen is being considered for transfer after recurrent respiratory impairment.'
          : 'Mara is being considered for a less monitored bed after the initial respiratory event.',
        [
          second
            ? 'Reduced clearance may prolong exposure'
            : 'Sedative effects may overlap during sleep',
          'The receiving setting’s monitoring capability needs confirmation',
        ],
        'Adapt the plan for the proposed change in care setting.',
        'A transfer plan must preserve appropriate observation and access to respiratory support until recurrence risk is low. The required period depends on exposure, response and patient factors.',
        'Disposition should follow sustained recovery and the receiving setting’s capability.'
      ),
      [
        [
          second
            ? 'Confirm the receiving setting can monitor prolonged opioid exposure and provide the agreed response to another recurrence'
            : 'Confirm the receiving setting can monitor sedation and sleep-related breathing and deliver the agreed rescue plan',
          'This tests the practical safety of the proposed transition.',
        ],
        [
          second
            ? 'Give a direct handoff of the extended-release doses, renal change, repeated reversal responses and monitoring owner'
            : 'Give a direct handoff of the opioid and benzodiazepine timing, sleep-apnea risk, response and monitoring owner',
          'This is a second safe route to continuity of respiratory care.',
        ],
        [
          'Base transfer on the latest saturation without discussing residual exposure',
          'Saturation alone does not establish low risk of recurrence.',
        ],
        [
          'Use the absence of a new opioid dose as the main transfer criterion',
          'Residual active exposure can still cause recurrent impairment.',
        ],
      ],
      [
        [
          second
            ? 'Document the interval since each respiratory recurrence and sustain breathing and arousal checks through arrival'
            : 'Document awake and resting breathing and arousal trends through transfer, reassessing airway patency on arrival',
          'This avoids a surveillance gap during an active risk period.',
        ],
        [
          'Begin the receiving observation schedule after the patient has slept',
          'Sleep can expose respiratory vulnerability before that check occurs.',
        ],
        [
          'Use the response immediately after reversal as the continuing baseline',
          'A transient response does not describe later spontaneous function.',
        ],
        [
          'Replace respiratory assessment with the patient’s report of feeling awake',
          'Subjective improvement does not replace breathing and arousal assessment.',
        ],
      ],
      [
        [
          second
            ? 'Reconsider transfer for another respiratory recurrence or a setting unable to monitor prolonged active exposure'
            : 'Reconsider transfer if sedation or sleep-related impairment returns or the required monitoring is unavailable',
          'The care setting must match the active risk and rescue needs.',
        ],
        [
          'Proceed with transfer and report recurrent sedation at the next routine handoff',
          'A new breathing problem requires response when identified.',
        ],
        [
          'Delay escalation until both saturation and blood pressure change',
          'Ventilatory impairment can be dangerous before either threshold is crossed.',
        ],
        [
          'Use the need for further parenteral analgesia as the main criterion for retaining respiratory monitoring',
          'Respiratory risk is independent of whether pain is currently controlled.',
        ],
      ],
      [
        'A safe transition preserves medication and respiratory information.',
        'Sustained trends and arrival reassessment establish continuity.',
        'A capability gap or recurrent impairment requires the transition plan to change.',
      ]
    )
  )
  return {
    id,
    label: second ? 'Prolonged exposure' : 'Sedation after surgery',
    patient: second ? 'Owen Price · 72 years' : 'Mara Lane · 58 years',
    handoff: second
      ? 'Owen is alert at admission with vomiting and worsening kidney function. A prescribed extended-release opioid and other medicines are being reconciled before further doses.'
      : 'Mara is initially alert after surgery. Opioid analgesia, a procedural benzodiazepine and sleep apnea make respiratory assessment important.',
    items,
  }
}

function kidneyCourse(second: boolean): ClinicalCase['variants'][number] {
  const id = second ? 'v02' : 'v01'
  const { base, q } = author(`bloom-kidney-${id}`)
  const items: CaseItem[] = second
    ? [
        q(
          1,
          'remember',
          'recognize_cues',
          'Victor is comfortable at rest during admission assessment for worsening edema and reduced urine output.',
          [
            'Known heart failure',
            'Weight is 3 kg above the recent baseline',
            'Current urine output is being measured',
          ],
          'Which baseline most helps the team interpret the low urine output?',
          'Urine output alone does not define volume state. Congestion can impair kidney function despite excess total body fluid, so respiratory and perfusion findings matter.',
          'Assess the volume context before choosing a response to oliguria.',
          [
            [
              'Current weight, fluid balance, breathing, congestion and perfusion findings',
              'These help distinguish a congested pattern from a predominantly depleted one.',
            ],
            [
              'The last urine volume and a single creatinine value',
              'These identify concern but do not establish the volume state.',
            ],
            [
              'The usual daily fluid target without a current assessment',
              'A routine target may not fit the present physiology.',
            ],
            [
              'The degree of ankle swelling without respiratory assessment',
              'Peripheral edema does not establish the full cardiopulmonary and perfusion picture.',
            ],
          ]
        ),
        q(
          2,
          'remember',
          'recognize_cues',
          'Medication reconciliation finds an old potassium supplement on Victor’s list.',
          [
            'Kidney function has declined',
            'An ACE inhibitor is also listed',
            'Actual use is not yet confirmed',
          ],
          'Which medication information should be established before the next dose is prepared?',
          'Reduced kidney excretion and potassium-increasing medicines can compound risk. An old list is not proof of current use or an instruction to continue the regimen.',
          'Reconcile actual exposure and current orders when physiology changes.',
          [
            [
              'Actual recent potassium and other medicine doses, with current orders and results',
              'This supports a targeted prescribing and safety review.',
            ],
            [
              'The date the supplement was first prescribed as the main safety check',
              'An old indication does not establish current need or exposure.',
            ],
            [
              'Whether the tablet packaging describes it as a supplement',
              'That label does not establish safety in changing kidney function.',
            ],
            [
              'The usual blood pressure response to the ACE inhibitor',
              'This does not establish current potassium exposure or need.',
            ],
          ]
        ),
        q(
          3,
          'understand',
          'analyze_cues',
          'A trainee asks how Victor can have swollen legs and worsening kidney function at the same time.',
          [
            'Weight gain and edema',
            'Low urine output',
            'Heart failure history',
          ],
          'Which explanation best connects these findings?',
          'Venous congestion can raise pressure around the kidney and reduce filtration; reduced effective forward circulation can also contribute. Excess total body fluid does not guarantee adequate renal perfusion.',
          'Total fluid excess and effective kidney perfusion are different questions.',
          [
            [
              'Congestion and reduced effective circulation can impair filtration despite fluid excess',
              'This explains why edema and kidney dysfunction can coexist.',
            ],
            [
              'Edema establishes that kidney perfusion is adequate',
              'Total body fluid volume does not establish effective perfusion.',
            ],
            [
              'A low urine output establishes intravascular depletion despite edema',
              'Oliguria alone cannot determine the volume state.',
            ],
            [
              'The weight gain means the creatinine rise is most likely a laboratory artifact',
              'No evidence establishes an analytical error.',
            ],
          ]
        ),
        q(
          4,
          'understand',
          'analyze_cues',
          'Victor’s potassium result is 6.4 mmol/L. A repeat sample and urgent ECG are being arranged.',
          [
            'Kidney function has declined',
            'No major ECG change has yet been documented',
          ],
          'Why is urgent assessment appropriate even before an ECG abnormality appears?',
          'Potassium alters cardiac membrane excitability. Significant hyperkalaemia may be present with a normal-looking ECG, so the ECG cannot be used as a reliable exclusion test.',
          'Combine the potassium result, clinical context and rhythm assessment.',
          [
            [
              'An apparently normal ECG cannot reliably exclude dangerous hyperkalaemia',
              'The result and acute kidney context still require prompt assessment.',
            ],
            [
              'A normal ECG means the result is more likely to reflect hemolysis than true hyperkalaemia',
              'Sample artifact is possible, but that inference is not established by the ECG.',
            ],
            [
              'The potassium affects muscle strength but not cardiac conduction at this level',
              'Clinically important cardiac effects are possible and cannot be dismissed by that claim.',
            ],
            [
              'The edema protects against potassium-related rhythm change by diluting the circulation',
              'Peripheral edema does not protect cardiac cells from the effects of a high extracellular potassium concentration.',
            ],
          ]
        ),
        q(
          5,
          'apply',
          'take_action',
          'Victor becomes breathless at rest. Urgent help is requested.',
          [
            'RR 28/min; SpO₂ 91% on room air',
            'New widespread crackles',
            'Urine output remains low',
          ],
          'Which nursing response should accompany the urgent review?',
          'New hypoxaemia and crackles in a congested patient raise concern for pulmonary edema and impaired gas exchange. Immediate respiratory assessment and prescribed support take priority.',
          'Respond to current respiratory deterioration while the team reassesses the volume plan.',
          [
            [
              'Reassess ABCDE, position for breathing as tolerated and provide prescribed or protocol-directed oxygen support',
              'This addresses the current respiratory compromise while urgent treatment is coordinated.',
            ],
            [
              'Prioritize an oral fluid trial to test whether kidney output improves',
              'Additional fluid may worsen the congested respiratory picture.',
            ],
            [
              'Focus on measuring ankle circumference before updating the respiratory observations',
              'That measure does not address the immediate gas-exchange problem.',
            ],
            [
              'Repeat the daily weight before deciding whether the new breathlessness is significant',
              'The current respiratory findings already establish a need for urgent assessment.',
            ],
          ]
        ),
        q(
          6,
          'apply',
          'prioritize_hypotheses',
          'A clinician proposes a routine fluid bolus because urine output is low.',
          [
            'Weight gain, crackles and hypoxaemia',
            'No current evidence of predominant fluid loss',
            'Acute kidney dysfunction',
          ],
          'Which concern should the nurse raise before that plan is implemented?',
          'A low output can occur with congestion. Additional fluid without individualized assessment may worsen pulmonary edema and gas exchange.',
          'Test a proposed treatment against the patient’s volume phenotype.',
          [
            [
              'The current congested respiratory picture may worsen with additional fluid',
              'This is the key mismatch between the proposed routine response and current findings.',
            ],
            [
              'The creatinine rise makes further IV fluid inappropriate even if the perfusion assessment changes',
              'Fluid decisions depend on the clinical context, not a blanket exclusion.',
            ],
            [
              'The edema means perfusion assessment is unnecessary before treatment',
              'Congestion and perfusion must both be evaluated.',
            ],
            [
              'A good diuretic response would make an acute kidney injury less important to the immediate plan',
              'Diuresis does not independently establish absence of kidney injury.',
            ],
          ]
        ),
        matrix(
          base(
            7,
            'analyze',
            'analyze_cues',
            'The team reviews the reasons for Victor’s respiratory and kidney change.',
            [
              'New hypoxaemia with crackles',
              'Bladder scan shows little retained urine',
              'Baseline kidney function was better a month earlier',
            ],
            'Determine how each finding contributes to the current kidney assessment.',
            'New respiratory findings support current deterioration. A low bladder volume helps assess retention as a contributor to low output. The prior creatinine establishes a baseline but cannot describe the present volume state.',
            'Assign each cue its clinical role rather than treating all low-output explanations as equivalent.'
          ),
          roles,
          [
            {
              id: 'resp',
              text: 'New crackles and falling oxygen saturation',
              correct: 'current',
              rationale:
                'These are current respiratory findings that increase concern in the congested pattern.',
            },
            {
              id: 'bladder',
              text: 'Low bladder volume despite low measured output',
              correct: 'alternative',
              rationale:
                'This makes simple bladder retention less likely; it does not exclude every form of obstruction.',
            },
            {
              id: 'baseline',
              text: 'Creatinine near the person’s usual level one month earlier',
              correct: 'history',
              rationale:
                'This supports recognition of a change from baseline but not a specific cause.',
            },
          ]
        ),
        q(
          8,
          'analyze',
          'prioritize_hypotheses',
          'The repeat potassium is 6.6 mmol/L without sample hemolysis. Victor remains breathless.',
          [
            'Acute kidney dysfunction',
            'Potassium supplement exposure confirmed',
            'ECG has no striking change yet',
          ],
          'Which explanation best guides the next urgent update?',
          'Reduced potassium excretion plus ongoing potassium exposure can produce true hyperkalaemia. The absence of dramatic ECG change does not remove the immediate risk.',
          'Use repeat testing to reduce uncertainty without waiting for clinical collapse.',
          [
            [
              'True hyperkalaemia is supported and requires urgent management alongside the respiratory problem',
              'The repeat result and exposure context support the concern.',
            ],
            [
              'Sample artifact remains the leading explanation because the ECG is reassuring',
              'The repeat nonhemolysed result weakens that explanation.',
            ],
            [
              'The potassium result can be separated from the medication history because edema is present',
              'Medication exposure remains directly relevant to potassium balance.',
            ],
            [
              'The potassium is most likely an incidental chronic finding unrelated to kidney function',
              'The acute kidney change and confirmed exposure argue against that assumption.',
            ],
          ]
        ),
        q(
          9,
          'evaluate',
          'evaluate_outcomes',
          'After authorized acute treatment that included insulin with glucose, potassium has fallen and rhythm monitoring continues.',
          [
            'Kidney excretion remains impaired',
            'The cause of potassium excess is being addressed',
            'Repeat glucose and potassium checks are scheduled',
          ],
          'Which conclusion best evaluates the response?',
          'Some acute treatments stabilize cardiac membranes or shift potassium into cells without removing it from the body. Ongoing monitoring detects rebound and treatment-related hypoglycaemia where relevant.',
          'Distinguish a temporary physiological effect from elimination of the excess.',
          [
            [
              'The acute response is encouraging, but rebound and treatment effects still need surveillance',
              'This recognizes improvement without assuming durable potassium control.',
            ],
            [
              'The lower serum potassium establishes that the excess potassium has been removed from the body',
              'Insulin shifts potassium into cells; it does not by itself remove potassium from the body. The lower serum value therefore needs follow-up for recurrence as treatment and elimination proceed.',
            ],
            [
              'The lower potassium means current kidney function no longer affects risk',
              'Impaired excretion can still permit recurrence.',
            ],
            [
              'The absence of current symptoms makes further blood checks unnecessary',
              'Laboratory and treatment effects can be important before symptoms recur.',
            ],
          ]
        ),
        q(
          10,
          'evaluate',
          'generate_solutions',
          'Victor is less breathless after the team’s congestion plan, but low urine output and the potassium risk remain.',
          [
            'Oxygen requirement is lower',
            'Creatinine remains above baseline',
            'Medication reconciliation is incomplete',
          ],
          'Which recommendation best addresses the unresolved problems?',
          'Respiratory improvement does not establish recovery of filtration or durable potassium balance. The plan needs ongoing volume assessment, medication reconciliation and explicit result ownership.',
          'Evaluate each unresolved problem on its own trajectory.',
          [
            [
              'Continue renal, electrolyte and volume reassessment while completing the current medication plan',
              'This addresses the remaining mechanisms of risk.',
            ],
            [
              'Use improved breathing as the main evidence that the renal problem has resolved',
              'The respiratory and renal outcomes do not recover in lockstep.',
            ],
            [
              'Restart the old potassium prescription because the latest value has improved',
              'The old prescription needs review against current function and treatment.',
            ],
            [
              'Use diuretic response alone to determine whether specialist review is needed',
              'The whole clinical picture, not one response, determines escalation.',
            ],
          ]
        ),
      ]
    : [
        q(
          1,
          'remember',
          'recognize_cues',
          'Nadia is alert during initial assessment after vomiting and poor intake.',
          [
            'Recent nonprescription NSAID use',
            'Urine output is lower than usual',
            'Current observations are stable',
          ],
          'Which information best establishes whether kidney function has changed?',
          'Acute kidney assessment compares current function and measured output with a credible baseline and time course. A single creatinine cannot describe the whole trajectory.',
          'Establish a baseline and a time interval before judging change.',
          [
            [
              'Baseline and current creatinine with measured urine output over time',
              'These support recognition of an acute functional change.',
            ],
            [
              'The current creatinine and its position within the laboratory reference interval',
              'A meaningful rise can occur within a population reference range.',
            ],
            [
              'The usual number of daytime bathroom visits',
              'This is useful history but less precise than current timed output.',
            ],
            [
              'The urine colour and the person’s usual fluid preference',
              'These cannot independently establish acute kidney function.',
            ],
          ]
        ),
        q(
          2,
          'remember',
          'recognize_cues',
          'The team asks how to interpret Nadia’s measured urine output.',
          ['Weight 70 kg', 'Measured output 20 mL/hour for six hours'],
          'Which statement best describes this result?',
          'An output of 20 mL/hour at 70 kg is about 0.29 mL/kg/hour. Persistent output below 0.5 mL/kg/hour warrants assessment in the clinical context.',
          'Use weight and duration rather than a volume alone.',
          [
            [
              'The output is low for body weight and needs prompt assessment',
              'The rate and duration are concerning even before a creatinine result returns.',
            ],
            [
              'The output is reassuring because urine is still being produced',
              'Continued production does not establish adequate filtration or perfusion.',
            ],
            [
              'The output mainly establishes urinary retention',
              'Low output does not distinguish reduced production from retention without further assessment.',
            ],
            [
              'The next daily weight should determine whether the output trend needs review',
              'Current weight, rate and duration already identify a concern.',
            ],
          ]
        ),
        q(
          3,
          'understand',
          'analyze_cues',
          'Nadia asks why the nurse is reporting the nonprescription NSAID.',
          ['Vomiting and low intake', 'New low output'],
          'Which explanation best connects these findings?',
          'During reduced effective volume, prostaglandin-mediated afferent vasodilation helps maintain renal blood flow. NSAIDs can limit that compensation and contribute to reduced filtration.',
          'A common medicine can become more hazardous when the physiological context changes.',
          [
            [
              'The medicine can reduce a kidney blood-flow compensation during volume loss',
              'This links the exposure to the current risk without proving a single cause.',
            ],
            [
              'The medicine makes creatinine measurements inaccurate without affecting kidney function',
              'That does not describe the principal NSAID risk in this context.',
            ],
            [
              'The vomiting means medicine absorption is too low to matter',
              'Absorbed doses and physiological effects can still be relevant.',
            ],
            [
              'Nonprescription status makes the exposure less relevant than prescribed medicines',
              'The mechanism of harm does not depend on prescription status.',
            ],
          ]
        ),
        q(
          4,
          'understand',
          'analyze_cues',
          'The first creatinine has risen only slightly, but output has been low for several hours.',
          [
            'Ongoing losses',
            'Output remains below the weight-adjusted threshold',
          ],
          'Why should the output trend still influence the response?',
          'Creatinine can lag behind an acute fall in filtration. Low output may provide an earlier warning and also requires assessment for obstruction or measurement problems.',
          'Do not wait for every marker to change before investigating a concerning trend.',
          [
            [
              'Urine output may reveal an acute problem before creatinine fully reflects it',
              'Creatinine can lag behind an acute filtration change, while the output trend already identifies a concern.',
            ],
            [
              'A small creatinine rise establishes that the output measurement is wrong',
              'That conclusion is not supported without checking the measurement.',
            ],
            [
              'The low output is expected whenever intake is reduced and needs no further assessment',
              'The duration, degree and patient context require evaluation.',
            ],
            [
              'The next creatinine should determine whether the output decline needs escalation',
              'Output and clinical condition also matter.',
            ],
          ]
        ),
        q(
          5,
          'apply',
          'take_action',
          'Nadia becomes lightheaded and clammy. The nurse requests urgent review.',
          [
            'HR 116/min; BP 92/58',
            'Vomiting continues',
            'Lungs are currently clear',
          ],
          'Which action best supports the urgent assessment?',
          'Volume loss with impaired perfusion can reduce filtration. Immediate reassessment and protocol-directed support are needed while the team checks other causes and the individualized fluid plan.',
          'Link the renal concern to the patient’s current circulation.',
          [
            [
              'Reassess ABCDE, losses and perfusion while coordinating the prescribed or protocol-directed support',
              'This addresses current deterioration and informs a safe volume plan.',
            ],
            [
              'Prioritize a urine specimen before reassessing the pressure trend',
              'A specimen is useful but does not replace immediate circulatory assessment.',
            ],
            [
              'Request a routine diuretic review as the main response to low output',
              'The present loss and perfusion pattern requires assessment before choosing a diuretic strategy.',
            ],
            [
              'Use the first creatinine to determine whether the low pressure is clinically significant',
              'Current hypotension and symptoms require assessment independently of that result.',
            ],
          ]
        ),
        q(
          6,
          'apply',
          'prioritize_hypotheses',
          'The team considers reduced renal perfusion, urinary retention and intrinsic kidney injury.',
          [
            'Ongoing vomiting',
            'Low pressure and tachycardia',
            'No distended bladder on current assessment',
          ],
          'Which concern should lead the immediate plan while causes are clarified?',
          'The loss and circulatory pattern supports impaired perfusion as an immediate threat. Retention and intrinsic injury remain in the differential rather than being excluded by that priority.',
          'Treat the current threat while continuing cause-specific assessment.',
          [
            [
              'Reduced effective circulation with an acute kidney risk',
              'This is the immediate problem supported by the current trend.',
            ],
            [
              'Urinary retention as the leading explanation for the low pressure',
              'The bladder assessment and loss history do not support that as the main circulatory explanation.',
            ],
            [
              'An isolated laboratory creatinine change without a physiological effect',
              'The new symptomatic hypotension demonstrates a physiological problem.',
            ],
            [
              'Chronic kidney disease as sufficient explanation for the entire change',
              'An acute circulatory decline still needs an explanation and response.',
            ],
          ]
        ),
        matrix(
          base(
            7,
            'analyze',
            'analyze_cues',
            'The team sorts the evidence for Nadia’s low output.',
            [
              'Output remains low during falling pressure',
              'Bladder scan shows little retained urine',
              'Creatinine was near baseline one month earlier',
            ],
            'Determine how each finding contributes to evaluating the kidney change.',
            'Current perfusion and output changes support deterioration. The bladder assessment helps assess retention as a contributor, while the earlier creatinine provides the baseline comparison.',
            'Identify what each cue can establish without overextending it.'
          ),
          roles,
          [
            {
              id: 'output',
              text: 'Low measured output with new symptomatic hypotension',
              correct: 'current',
              rationale:
                'This combination demonstrates a current physiological concern.',
            },
            {
              id: 'bladder',
              text: 'Little retained urine on the current bladder scan',
              correct: 'alternative',
              rationale:
                'This makes simple bladder retention less likely, while other obstruction can still require assessment.',
            },
            {
              id: 'baseline',
              text: 'Creatinine near the usual baseline one month earlier',
              correct: 'history',
              rationale:
                'This establishes prior function without defining the cause of the acute change.',
            },
          ]
        ),
        q(
          8,
          'analyze',
          'prioritize_hypotheses',
          'After the prescribed initial fluid intervention, pressure improves but urine output remains low.',
          [
            'BP rises to 108/66',
            'No new crackles',
            'Output remains 20 mL/hour',
            'Recent NSAID exposure',
          ],
          'Which interpretation best accounts for the mixed response?',
          'Improved pressure does not prove restoration of kidney filtration. Persistent oliguria can reflect ongoing hypoperfusion, established injury or another cause, and requires reassessment rather than automatic repeated fluid.',
          'A response in one system does not establish recovery in another.',
          [
            [
              'Circulation has improved, but persistent oliguria still needs a cause and volume reassessment',
              'This recognizes partial response and avoids assuming more fluid is necessarily correct.',
            ],
            [
              'The pressure response suggests filtration has recovered before output has caught up',
              'The unresolved output trend contradicts that conclusion.',
            ],
            [
              'Persistent oliguria establishes that the initial fluid was ineffective for circulation',
              'The pressure improved even though the renal response remains incomplete.',
            ],
            [
              'The low output makes another identical fluid intervention the best next step without reassessment',
              'The next volume decision requires current perfusion, congestion and cause assessment.',
            ],
          ]
        ),
        q(
          9,
          'evaluate',
          'evaluate_outcomes',
          'At reassessment, Nadia is less dizzy, but creatinine has risen and output remains below baseline.',
          [
            'Losses are being controlled',
            'Pressure is improved',
            'No new respiratory signs',
          ],
          'Which conclusion best evaluates the treatment response?',
          'Symptoms and pressure can improve before filtration recovers. A later creatinine rise may reflect the prior insult or continuing dysfunction and requires trend-based review.',
          'Judge recovery using more than symptomatic improvement.',
          [
            [
              'There is clinical circulatory improvement with unresolved kidney dysfunction',
              'This acknowledges both the response and the remaining problem.',
            ],
            [
              'The improved dizziness shows the creatinine change is clinically unimportant',
              'Kidney dysfunction can persist after symptoms improve.',
            ],
            [
              'The creatinine rise means the fluid intervention necessarily harmed the kidneys',
              'The timing does not establish that causal conclusion.',
            ],
            [
              'The absence of crackles supports continuing the same fluid strategy until output rises',
              'No congestion is reassuring, but it does not predict a particular renal response.',
            ],
          ]
        ),
        q(
          10,
          'evaluate',
          'generate_solutions',
          'The team is considering discharge after pressure improves. Nadia’s old medicines are still listed unchanged.',
          [
            'Creatinine remains above baseline',
            'Recent NSAID exposure',
            'Follow-up results have not been assigned',
          ],
          'Which recommendation best strengthens the plan?',
          'Residual kidney dysfunction can alter medication safety and may worsen again if losses recur. A safe transition needs reconciled medicines, repeat testing and clear ownership.',
          'Improved observations do not replace a complete follow-up plan.',
          [
            [
              'Complete medication review and assign kidney-function follow-up before the transition',
              'This addresses the unresolved exposure and monitoring risks.',
            ],
            [
              'Use the improved pressure as the main evidence that the prior regimen can resume',
              'Pressure alone does not establish medication or renal safety.',
            ],
            [
              'Advise a generic fluid target without reviewing ongoing losses or comorbidity',
              'A fixed target may not fit the individual’s needs or risks.',
            ],
            [
              'Leave repeat testing to whether symptoms return',
              'Kidney dysfunction can persist or worsen without early symptoms.',
            ],
          ]
        ),
      ]
  const name = second ? 'Victor' : 'Nadia'
  items.push(
    safetyPlan(
      base(
        11,
        'create',
        'generate_solutions',
        second
          ? 'Victor has improved breathing, but renal and potassium risks remain under active management.'
          : 'Nadia has improved perfusion, but output and kidney function have not returned to baseline.',
        [
          second
            ? 'Congestion and reduced clearance complicate the plan'
            : 'Recent losses and NSAID exposure remain relevant',
          'The current medication plan needs reconciliation',
        ],
        'Build the next kidney and fluid assessment plan.',
        second
          ? 'Congestion, potassium balance and kidney function must be evaluated together. A routine response to low output can be harmful when it ignores the current respiratory and volume findings.'
          : 'Restoring circulation does not ensure renal recovery. The plan must reassess volume response, avoid ongoing medication harm and detect electrolyte complications.',
        'Choose a plan that fits the person’s current volume and kidney state.'
      ),
      [
        [
          second
            ? 'Coordinate the current congestion, potassium and medication plan with the treating team'
            : 'Coordinate reassessment of perfusion, ongoing losses and the current medication plan',
          'This connects treatment choices to the unresolved physiological risks.',
        ],
        [
          second
            ? 'Confirm renal-team and prescriber recommendations with a focused update on breathing, output and potassium'
            : 'Confirm the individualized fluid and medicine plan with the team using current output and perfusion trends',
          'This is another safe route to coordinated ongoing assessment.',
        ],
        [
          second
            ? 'Use a standard fluid bolus whenever output falls below the prior hour'
            : 'Repeat the initial fluid intervention whenever output remains low',
          'A recurring intervention without reassessment can mismatch the evolving volume state.',
        ],
        [
          second
            ? 'Restart the old potassium regimen when the first repeat value improves'
            : 'Resume the old nonprescription regimen once dizziness resolves',
          'An improved symptom or result does not establish safety of the prior regimen.',
        ],
      ],
      [
        [
          second
            ? 'Trend output, congestion, oxygen need and perfusion alongside repeat potassium, glucose and renal results'
            : 'Trend actual vomiting and intake, output, perfusion and respiratory tolerance alongside renal and electrolyte results',
          'These measures assess renal response and the harms of too little or too much effective volume.',
        ],
        [
          'Use output alone to decide whether the whole plan is working',
          'Output does not establish volume state, electrolyte safety or respiratory response.',
        ],
        [
          'Use the most improved observation as the main outcome',
          'Selecting one reassuring result can hide persistent abnormalities.',
        ],
        [
          'Use symptom resolution and the next daily weight as the main reassessment endpoints',
          'This delays a useful volume trend and omits current renal and electrolyte effects.',
        ],
      ],
      [
        [
          second
            ? 'Escalate recurrent hyperkalaemia, treatment-related glucose change, increasing breathlessness or persistent low output despite the plan'
            : 'Escalate renewed hypoperfusion, failing replacement tolerance, significant electrolyte change or persistent oliguria despite the plan',
          'These can require a change in treatment or specialist support.',
        ],
        [
          'Request review after the next routine blood draw regardless of new symptoms',
          'New clinical deterioration may require action before a scheduled result.',
        ],
        [
          'Use progression to a higher creatinine stage as the main trigger for specialist input',
          'The whole clinical condition and treatment response determine urgency.',
        ],
        [
          'Use anuria as the main threshold for urgent renal escalation',
          'Important renal and systemic complications can develop before anuria.',
        ],
      ],
      [
        'Both actions coordinate a plan matched to current volume and medication risks.',
        'The plan needs renal, electrolyte, respiratory and perfusion reassessment.',
        'Clinical deterioration or an inadequate response requires timely escalation.',
      ]
    )
  )
  items.push(
    safetyPlan(
      base(
        12,
        'create',
        'evaluate_outcomes',
        `${name} is being considered for a transition to less intensive care.`,
        [
          'Kidney function remains above the previous baseline',
          second
            ? 'Potassium treatment and congestion review have recently changed the medication plan'
            : 'Intake and losses are improving but not fully back to normal',
          'A follow-up result and responsible clinician must be confirmed',
        ],
        'Adapt the plan for the next setting.',
        'Kidney dysfunction may persist beyond apparent clinical improvement. Medication reconciliation, accessible follow-up and an individualized safety net reduce gaps in monitoring during transition.',
        'Transfer the unresolved problem and its ownership, not only the improved observations.'
      ),
      [
        [
          second
            ? 'Agree the reconciled potassium and heart-failure medicines, repeat tests and named renal or treating-team follow-up'
            : 'Agree the reviewed NSAID and other medicine plan, repeat kidney tests and a clinician responsible for follow-up',
          'This preserves the active renal and medication plan.',
        ],
        [
          second
            ? 'Use direct handoff and teach-back to confirm the revised congestion and potassium plan and who will review the next results'
            : 'Use direct handoff and teach-back to confirm loss replacement, safe medicine use and who will review kidney recovery',
          'This is another safe way to establish a usable transition plan.',
        ],
        [
          'Send the old medicine list because it is familiar to the patient',
          'Familiarity does not make an outdated regimen safe after renal change.',
        ],
        [
          'Base the transition mainly on whether current symptoms are mild',
          'Mild symptoms do not establish stable kidney or electrolyte function.',
        ],
      ],
      [
        [
          second
            ? 'Specify repeat potassium and renal timing, the result owner and how weight, congestion and breathing will be reassessed'
            : 'Specify renal and electrolyte follow-up, its result owner and how intake, losses and postural symptoms will be reassessed',
          'This makes monitoring operational in the next setting.',
        ],
        [
          'Leave testing to the next routine appointment without a named reviewer',
          'An unspecified schedule can leave persistent dysfunction unreviewed.',
        ],
        [
          'Use the patient’s report of usual urine colour as the main follow-up',
          'Urine colour does not establish renal recovery or electrolyte balance.',
        ],
        [
          'Use the discharge-day pressure as the baseline for all later decisions',
          'Later symptoms and results need their own current assessment.',
        ],
      ],
      [
        [
          second
            ? 'Seek earlier assessment for worsening breathlessness, palpitations, low output or an unresolved potassium or medicine discrepancy'
            : 'Seek earlier assessment for recurrent presyncope, ongoing vomiting, low output or inability to maintain the agreed intake plan',
          'The safety net responds to both clinical change and an unworkable plan.',
        ],
        [
          'Wait for the planned result before reporting new breathlessness',
          'New respiratory change can require urgent assessment.',
        ],
        [
          'Restart a prior medicine whenever the original symptom returns',
          'The current reconciled plan and clinical review should guide medicine changes.',
        ],
        [
          'Revisit medicine safety after the follow-up creatinine has returned to the reference interval',
          'Medication safety also depends on volume status, electrolytes and actual exposure.',
        ],
      ],
      [
        'Both routes transfer a reconciled plan and clear ownership.',
        'Timing, responsibility and clinical reassessment make follow-up usable.',
        'Renewed symptoms or failure of the practical plan requires earlier clinical review.',
      ]
    )
  )
  return {
    id,
    label: second ? 'Congestion and potassium' : 'Losses and kidney perfusion',
    patient: second ? 'Victor Ames · 76 years' : 'Nadia Bell · 67 years',
    handoff: second
      ? 'Victor has heart failure, increasing edema and reduced urine output. Medication reconciliation includes an old potassium supplement; initial assessment is underway.'
      : 'Nadia has vomiting, reduced intake and recent nonprescription NSAID use. She is initially alert with stable observations; kidney function and measured urine output are being assessed.',
    items,
  }
}

const common = {
  revision: '2026-12-08.1-bloom',
  progression: 'blooms' as const,
  scoringModel: 'equal-decisions-v1' as const,
  reviewStatus: 'draft' as const,
}
export const assessmentSafetyCases: ClinicalCase[] = [
  {
    ...common,
    id: 'case-room-abdomen-turn',
    sourceCaseId: 'abdomen-turn',
    title: 'Abdominal Pain',
    topic: 'Abdominal assessment',
    summary: 'A changing examination and an unresolved abdominal cause.',
    practiceCollectionId: 'assessment-safety',
    studyTopicId: 'assessment-safety',
    references: [
      references.abdomen,
      references.appendicitis,
      references.deterioration,
    ],
    variants: [abdomenCourse(false), abdomenCourse(true)],
  },
  {
    ...common,
    id: 'case-room-nutrition-context',
    sourceCaseId: 'nutrition-context',
    title: 'Nutrition & Recovery',
    topic: 'Nutrition and metabolic safety',
    summary:
      'Diagnostic uncertainty, restricted intake and nutrition restoration.',
    practiceCollectionId: 'person-centered-genetics',
    studyTopicId: 'person-centered-genetics',
    references: [
      references.coeliac,
      references.nutrition,
      references.fluids,
      references.deterioration,
    ],
    variants: [nutritionCourse(false), nutritionCourse(true)],
  },
  {
    ...common,
    id: 'case-room-medication-shift',
    sourceCaseId: 'medication-shift',
    title: 'Opioid Safety',
    topic: 'Medication safety',
    summary: 'Sedation, ventilation and the risk of recurrence.',
    practiceCollectionId: 'medications-safety',
    studyTopicId: 'medications-safety',
    references: [
      references.opioid,
      references.monitoring,
      references.naloxone,
      references.kidney,
    ],
    variants: [opioidCourse(false), opioidCourse(true)],
  },
  {
    ...common,
    id: 'case-room-kidney-trend',
    sourceCaseId: 'kidney-trend',
    title: 'Kidney & Fluid Balance',
    topic: 'Kidney and electrolyte safety',
    summary: 'Low output, competing volume needs and potassium risk.',
    practiceCollectionId: 'renal-metabolic',
    studyTopicId: 'renal-metabolic',
    references: [
      references.kidney,
      references.fluids,
      references.potassium,
      references.deterioration,
    ],
    variants: [kidneyCourse(false), kidneyCourse(true)],
  },
]
