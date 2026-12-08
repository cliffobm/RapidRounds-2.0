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

/** Original educational cases informed by bounded RR assessment/trauma concepts.
 * Treatment choices remain team-directed; the stories do not predict response. */
type Course = {
  prefix: string
  id: 'v01' | 'v02'
  label: string
  patient: string
  handoff: string
  updates: string[]
  observations: string[][]
}
const levels: BloomLevel[] = [
  'remember',
  'understand',
  'apply',
  'analyze',
  'evaluate',
  'create',
]
const skills: PillarId[] = [
  'recognize_cues',
  'analyze_cues',
  'recognize_cues',
  'analyze_cues',
  'take_action',
  'generate_solutions',
  'analyze_cues',
  'prioritize_hypotheses',
  'evaluate_outcomes',
  'take_action',
  'generate_solutions',
  'evaluate_outcomes',
]
function base(
  c: Course,
  n: number,
  name: string,
  prompt: string,
  reasoning: string,
  keyCues: string[],
  objective: string
): CaseItemBase {
  return {
    id: `${c.prefix}-${name}`,
    bloomLevel: levels[Math.floor(n / 2)]!,
    skill: skills[n]!,
    update: c.updates[Math.floor(n / 2)]!,
    observations: c.observations[Math.floor(n / 2)]!,
    prompt,
    keyCues,
    reasoning,
    debrief: objective,
    objective,
  }
}
function q(
  c: Course,
  n: number,
  name: string,
  prompt: string,
  rationale: string,
  cues: string[],
  objective: string,
  values: ChoiceText[]
): CaseItem {
  return single(base(c, n, name, prompt, rationale, cues, objective), 0, values)
}
/** The question explicitly asks for one focused goal and its matching check.
 * Routine whole-patient observation continues in every path. */
function construct(
  c: Course,
  n: number,
  name: string,
  prompt: string,
  rationale: string,
  cues: string[],
  goal: string,
  parts: [ChoiceText[], ChoiceText[], ChoiceText[]],
  checks: [string, string, string]
): CaseItem {
  const raw: PlanSlot[] = [
    slot('action', 'Priority and action', parts[0], ['a', 'b'], checks[0]),
    slot('monitor', 'Focused reassessment', parts[1], ['a', 'b'], checks[1]),
    slot('trigger', 'Contingency', parts[2], ['a', 'b'], checks[2]),
  ]
  // The first two choices in each slot are two coherent, goal-specific plans.
  // The prompt names the selected focus; a different checkpoint does not answer it.
  return plan(
    base(c, n, name, prompt, rationale, cues, goal),
    raw,
    [
      {
        id: 'action-check',
        label: 'The reassessment tests the selected goal',
        leftSlot: 'action',
        rightSlot: 'monitor',
        pairs: [
          ['a', 'a'],
          ['b', 'b'],
        ],
        rationale: checks[1],
      },
      {
        id: 'check-contingency',
        label: 'The contingency responds to that reassessment',
        leftSlot: 'monitor',
        rightSlot: 'trigger',
        pairs: [
          ['a', 'a'],
          ['b', 'b'],
        ],
        rationale: checks[2],
      },
    ],
    [
      ['action:a', 'monitor:a', 'trigger:a'],
      ['action:b', 'monitor:b', 'trigger:b'],
    ]
  )
}
const reference = {
  tavr: {
    title: 'ACC: conduction disturbances after TAVR',
    url: 'https://www.acc.org/latest-in-cardiology/ten-points-to-remember/2020/10/20/20/59/2020-acc-expert-consensus-conduction-disturbances',
  },
  als: {
    title: 'AHA 2025: adult advanced life support',
    url: 'https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-advanced-life-support',
  },
  acs: {
    title: 'ACC/AHA 2025: acute coronary syndromes',
    url: 'https://www.jacc.org/doi/10.1016/j.jacc.2024.11.009',
  },
  nitrate: {
    title: 'DailyMed: nitroglycerin prescribing information',
    url: 'https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=84739085-81df-4a43-8456-c9edfbf971e9&version=2',
  },
  copd: {
    title: 'NICE NG115: COPD exacerbation and ventilatory failure',
    url: 'https://www.nice.org.uk/guidance/ng115/chapter/Recommendations',
  },
  asthma: {
    title: 'GINA 2026: asthma strategy report',
    url: 'https://ginasthma.org/wp-content/uploads/2026/05/GINA-2026-Strategy-Report-WMS.pdf',
  },
  fluid: {
    title: 'NICE CG174: intravenous fluids and reassessment',
    url: 'https://www.nice.org.uk/guidance/cg174/chapter/Recommendations',
  },
  trauma: {
    title: 'NICE NG39: major trauma and haemorrhage',
    url: 'https://www.nice.org.uk/guidance/ng39/chapter/Recommendations',
  },
  bleeding: {
    title:
      'National Blood Transfusion Committee: adult transfusion indications',
    url: 'https://nationalbloodtransfusion.co.uk/sites/default/files/documents/2024-10/NBTC-indication-codes-V3-2024.pdf',
  },
}
function story(
  id: string,
  title: string,
  topic: string,
  summary: string,
  practiceCollectionId: string,
  refs: (keyof typeof reference)[],
  courses: { context: Course; items: CaseItem[] }[]
): ClinicalCase {
  return {
    id: `case-room-${id}`,
    sourceCaseId: id,
    revision: '2026-12-08.1-bloom',
    progression: 'blooms',
    scoringModel: 'equal-decisions-v1',
    reviewStatus: 'draft',
    title,
    topic,
    summary,
    practiceCollectionId,
    studyTopicId: 'assessment-safety',
    references: refs.map((r) => reference[r]),
    variants: courses.map(({ context, items }) => ({
      id: context.id,
      label: context.label,
      patient: context.patient,
      handoff: context.handoff,
      items,
    })),
  }
}

const tavrA: Course = {
  prefix: 'bloom-tavr-v01',
  id: 'v01',
  label: 'Bradycardia and pacing',
  patient: 'Alex Lee, 78, recovering after TAVR',
  handoff:
    'TAVR was completed this morning. Alex arrived alert, with HR 72/min and BP 126/70. Continuous ECG monitoring and post-procedure observations are in place. No temporary pacing support is currently running.',
  updates: [
    '10:00: Alex is comfortable during the initial bedside assessment. The ECG shows sinus rhythm. You review the post-TAVR monitoring plan before the next observation.',
    '10:05: Alex remains stable. The procedure report describes the aortic valve position near the cardiac conduction system. You explain why ECG observations continue despite an apparently successful valve result.',
    '10:20: Alex becomes lightheaded. HR is 34/min, BP 80/46 and skin is cool. Several P waves are not followed by QRS complexes. Urgent assistance has been activated.',
    '10:23: The response clinician is at the bedside. Slow ventricular activity and hypotension persist. The groin site is dry, but alternative causes of poor perfusion are still being assessed.',
    '10:30: The team starts transcutaneous pacing. Spikes and wide complexes appear at 70/min, but Alex remains pale and difficult to rouse. A colleague calls the monitor rate a successful response.',
    '10:35: The team has established effective circulation and is arranging definitive assessment. Choose one focused support goal, a check that tests it and a contingency if that goal fails. Routine ECG and whole-patient observations continue in either plan.',
  ],
  observations: [
    [
      'HR 72/min; BP 126/70; alert; both feet warm.',
      'Baseline PR interval 180 ms; QRS duration 94 ms.',
    ],
    [
      'The prosthetic valve is functioning on the procedure report.',
      'No new symptoms or ECG change at this assessment.',
    ],
    [
      'New intermittent AV conduction failure; pulse 34/min.',
      'SpO₂ 97%; no sedating medicine since recovery admission.',
    ],
    [
      'Potassium 4.3 mmol/L; current glucose 112 mg/dL.',
      'The earlier ECG showed 1:1 conduction.',
    ],
    [
      'Displayed paced rate 70/min; pulse and blood pressure require confirmation.',
      'Alex has not regained baseline alertness.',
    ],
    [
      'The team can provide pacing or a prescribed rate-supporting infusion.',
      'Both approaches require continued observation and specialist review.',
    ],
  ],
}
function tavrAItems(c: Course): CaseItem[] {
  return [
    q(
      c,
      0,
      'av-conduction',
      'Which ECG relationship shows that an atrial impulse has reached the ventricles?',
      'A conducted atrial impulse produces a QRS after the P wave. The PR interval describes the delay; the pulse then helps establish whether electrical activity produces circulation.',
      ['Baseline P waves followed by QRS complexes.'],
      'Separate atrial activity, ventricular activity and the resulting pulse.',
      [
        [
          'A P wave followed by a QRS complex',
          'This is the basic evidence of AV conduction in this sinus rhythm.',
        ],
        [
          'Regular P waves without checking their relationship to QRS complexes',
          'Regular atrial activity does not establish that impulses reach the ventricles. The P-to-QRS relationship is the relevant check.',
        ],
        [
          'A pacing spike followed by atrial activity without verifying a QRS',
          'Atrial stimulation and depolarization do not themselves establish conduction to the ventricles.',
        ],
        [
          'A narrow QRS with no preceding P wave',
          'A narrow QRS can arise from a junctional rhythm; it does not demonstrate the stated atrial-to-ventricular relationship.',
        ],
      ]
    ),
    q(
      c,
      1,
      'perfusion-baseline',
      'Which bedside observation most directly complements the ECG when establishing circulatory status?',
      'Electrical activation and effective stroke volume are related but different. A palpable pulse with pressure, skin findings and mentation helps describe actual organ perfusion.',
      ['The monitor currently shows sinus rhythm.'],
      'Pair the rhythm strip with evidence of circulation.',
      [
        [
          'A palpable pulse with blood pressure and alertness',
          'These observations connect electrical activity to circulation and cerebral perfusion.',
        ],
        [
          'The printed QRS width and PR interval alone',
          'These characterize conduction but cannot establish effective output.',
        ],
        [
          'The oxygen saturation and oxygen device alone',
          'Saturation concerns oxygenation, not sufficient blood flow to organs.',
        ],
        [
          'The valve model and procedure duration alone',
          'Procedural details give risk context but not current circulation.',
        ],
      ]
    ),
    q(
      c,
      2,
      'mechanism',
      'Why can a new AV conduction problem occur after TAVR?',
      'The AV node–His conduction pathway lies close to the aortic valve structures. Pressure or injury around the implanted valve can disrupt conduction, so new ECG changes need assessment even after good valve function is documented.',
      ['New valve implant; conduction tissue is nearby.'],
      'Connect the procedure to a plausible complication without assuming every slow rate has that cause.',
      [
        [
          'Local pressure or injury can affect nearby conduction tissue',
          'This explains the anatomical risk and the need for surveillance.',
        ],
        [
          'The procedure primarily suppresses sinus-node impulse generation rather than AV conduction',
          'A sinus-node mechanism concerns impulse formation. The nearby AV/His pathway explains the specific risk of new conduction failure after TAVR.',
        ],
        [
          'The conduction delay reflects a compensatory response to improved valve opening',
          'A new conduction delay needs assessment as a complication; it is not an expected compensatory mechanism of improved forward valve flow.',
        ],
        [
          'A procedure-related access complication is the most direct explanation for a new AV delay',
          'Bleeding can impair perfusion and remains important, but it does not directly explain the anatomical risk of a new AV conduction delay.',
        ],
      ]
    ),
    q(
      c,
      3,
      'rate-output',
      'Why would a marked fall in ventricular rate be important even if oxygen saturation stayed normal?',
      'Cardiac output equals heart rate multiplied by stroke volume. When stroke volume cannot compensate for a very slow rate, brain and other organ blood flow can fall despite normally saturated arterial blood.',
      ['Stable oxygen saturation does not measure blood flow.'],
      'Distinguish oxygen concentration from oxygen delivery.',
      [
        [
          'A lower rate can reduce cardiac output despite adequate arterial oxygenation',
          'This links rate to flow and explains lightheadedness if perfusion falls.',
        ],
        [
          'A normal saturation means stroke volume must have increased enough',
          'Saturation cannot establish compensatory stroke volume.',
        ],
        [
          'The longer filling interval should preserve output despite the marked fall in rate',
          'Longer filling may increase stroke volume, but it may not compensate for a marked fall in rate, especially with limited cardiac reserve.',
        ],
        [
          'The dominant concern is reduced preload from fasting rather than the rate itself',
          'Fasting and volume status may matter, but they do not remove the direct effect of marked bradycardia on cardiac output.',
        ],
      ]
    ),
    q(
      c,
      4,
      'rescue-preparation',
      'While the response clinician assesses Alex, which nursing action best supports immediate stabilization?',
      'The new bradycardia is accompanied by hypotension and cerebral hypoperfusion. Maintain bedside assessment, obtain reliable rhythm information and prepare the local bradycardia pathway while the team evaluates reversible causes.',
      ['HR 34/min; BP 80/46; lightheadedness.'],
      'Prepare treatment in parallel with assessment of the unstable patient.',
      [
        [
          'Stay with Alex, verify the pulse and prepare pacing and prescribed support',
          'This supports immediate assessment and treatment without a second avoidable delay.',
        ],
        [
          'Repeat a full 12-lead ECG before preparing rescue equipment',
          'A diagnostic ECG is useful, but preparation for instability should occur in parallel.',
        ],
        [
          'Prioritize an access-site and blood-loss review before preparing rhythm support',
          'Bleeding assessment is important but should run in parallel with preparation for the documented unstable bradycardia.',
        ],
        [
          'Complete the electrolyte and rate-lowering medication review before preparing pacing',
          'Reversible causes need review, but that information gathering should not postpone preparation for current hemodynamic compromise.',
        ],
      ]
    ),
    q(
      c,
      5,
      'escalation-content',
      'Which brief update gives the response team the most useful immediate evidence?',
      'The important handoff links the new ventricular rhythm to current perfusion and its time of onset. A label without the bedside effect can understate urgency.',
      ['New post-procedure change; ongoing hypotension.'],
      'Communicate the rhythm, the patient and the time together.',
      [
        [
          '“New nonconducted P waves, pulse 34 and BP 80/46 with lightheadedness since 10:20.”',
          'This supplies a reproducible change and its hemodynamic consequence.',
        ],
        [
          '“New heart block after TAVR; the procedure report says the valve is functioning.”',
          'The procedure result does not replace current pulse, pressure and symptoms.',
        ],
        [
          '“Oxygen saturation remains 97%; there is a new monitor abnormality.”',
          'Leading with oxygenation obscures the circulatory compromise.',
        ],
        [
          '“The baseline PR was 180 ms and the QRS was narrow.”',
          'Baseline conduction helps comparison but does not communicate current instability.',
        ],
      ]
    ),
    matrix(
      base(
        c,
        6,
        'evidence-role',
        'Determine how each finding contributes to judging Alex’s current deterioration.',
        'New conduction failure with a slow pulse supports the current perfusion concern. Normal glucose narrows one alternative; the earlier ECG documents what changed rather than excluding a new complication.',
        ['Current and earlier observations answer different questions.'],
        'Identify what a finding supports and what it cannot exclude.'
      ),
      [
        { id: 'supports', text: 'Supports current circulatory deterioration' },
        { id: 'alternative', text: 'Helps exclude an alternative cause' },
        { id: 'context', text: 'Provides baseline context' },
      ],
      [
        {
          id: 'pulse',
          text: 'Pulse 34/min with BP 80/46 and new lightheadedness',
          correct: 'supports',
          rationale:
            'The linked symptoms and low pressure indicate that the slow rate may be limiting organ blood flow.',
        },
        {
          id: 'glucose',
          text: 'Current glucose 112 mg/dL',
          correct: 'alternative',
          rationale:
            'This makes hypoglycemia less likely as the explanation for reduced alertness; it does not exclude all other causes.',
        },
        {
          id: 'ecg',
          text: '10:00 ECG with 1:1 AV conduction',
          correct: 'context',
          rationale:
            'It establishes that the conduction pattern is new. It cannot rule out the change seen now.',
        },
      ]
    ),
    q(
      c,
      7,
      'competing-causes',
      'Which working conclusion best organizes the evidence without closing the assessment too early?',
      'The temporal rhythm change and perfusion deterioration make conduction-related low output a leading concern. Bleeding and other post-procedure causes still need a focused assessment; a dry external site alone does not exclude internal bleeding.',
      ['New conduction failure; concurrent low pulse and pressure; dry groin.'],
      'Prioritize a plausible mechanism while retaining consequential alternatives.',
      [
        [
          'Conduction-related low output is likely, while bleeding and other causes remain under assessment',
          'This prioritizes the strongest current pattern without turning it into an exclusive diagnosis.',
        ],
        [
          'A dry groin and normal saturation establish isolated conduction disease',
          'Neither observation excludes all other post-procedure causes of shock.',
        ],
        [
          'The normal potassium makes the new conduction finding incidental',
          'One reversible cause being less likely does not neutralize the current rhythm and perfusion pattern.',
        ],
        [
          'Lightheadedness is best explained by post-procedure immobility',
          'That explanation does not adequately account for marked bradycardia and hypotension.',
        ],
      ]
    ),
    q(
      c,
      8,
      'capture',
      'Which observation is needed before accepting the paced rate as effective stabilization?',
      'Pacing spikes and apparent paced complexes do not guarantee mechanical capture. Confirm a corresponding pulse and improved perfusion; persistent shock needs immediate reassessment of capture and other causes.',
      ['Displayed rate 70/min; persistent pallor and reduced alertness.'],
      'Judge treatment by circulation as well as its electrical appearance.',
      [
        [
          'A corresponding pulse and blood pressure, with a reassessment of mentation and skin perfusion',
          'A corresponding pulse and improving pressure or mentation show that pacing is producing mechanical output. Spikes and an apparent paced rate alone cannot establish this.',
        ],
        [
          'The persistence of pacing spikes at the selected rate',
          'A stimulus can occur without effective cardiac output.',
        ],
        [
          'A higher displayed rate than before pacing',
          'The numerical change alone does not establish mechanical capture.',
        ],
        [
          'Visible chest muscle movement with every spike',
          'Skeletal muscle contraction can occur even when ventricular capture is inadequate.',
        ],
      ]
    ),
    q(
      c,
      9,
      'persistent-shock',
      'Alex has a pulse at 70/min but BP remains 78/44. Which response best addresses the incomplete improvement?',
      'An adequate rate is one part of circulation. Persistent hypotension despite a confirmed pulse requires the team to reassess cardiac output, volume and procedural complications rather than repeating a rate-only solution.',
      ['Confirmed paced pulse; persistent hypotension.'],
      'Reassess the unresolved physiologic problem after a partial response.',
      [
        [
          'Report persistent shock and help reassess capture, volume and other post-TAVR complications',
          'This recognizes that the rate improved while the perfusion goal remains unmet.',
        ],
        [
          'Document pacing as successful and return to the earlier observation interval',
          'Continued shock means stabilization has not been established.',
        ],
        [
          'Prioritize a faster pacing rate before reviewing other causes of the persistent low output',
          'Further rate changes may be considered, but the unresolved cause cannot be assumed to be the rate alone.',
        ],
        [
          'Attribute the pressure to expected discomfort from the pacing pads',
          'Discomfort does not sufficiently explain this low pressure or remove the need for reassessment.',
        ],
      ]
    ),
    construct(
      c,
      10,
      'support-plan',
      'Build one focused plan: verify effective pacing, or follow the response to a prescribed rate-supporting infusion.',
      'Pacing must produce circulation, and an infusion must achieve its prescribed hemodynamic goal. Match the focused check and failure trigger to the selected intervention; full bedside monitoring continues in both plans.',
      ['Ongoing support is team-directed.'],
      'Connect an intervention to a measurable goal and a response if it fails.',
      [
        [
          [
            'Verify effective pacing during transfer preparation',
            'This focuses the plan on continued mechanical capture.',
          ],
          [
            'Follow the response to the prescribed rate-supporting infusion',
            'This focuses the plan on the ordered circulatory goal.',
          ],
          [
            'Reduce observation because the monitor rate is normal',
            'A treated rhythm can recur or remain poorly perfusing.',
          ],
          [
            'Resume the usual rate-lowering medicine before review',
            'The new conduction disturbance requires medication reassessment.',
          ],
        ],
        [
          [
            'Check corresponding pulse, pressure and alertness at the paced rate',
            'These findings test effective pacing and perfusion.',
          ],
          [
            'Trend pressure and pulse against the prescribed infusion target',
            'These findings test the stated infusion goal.',
          ],
          [
            'Use pacing spikes alone as the circulation check',
            'A pacing stimulus can appear without an effective ventricular contraction. A corresponding pulse and perfusion response are needed to establish useful mechanical capture.',
          ],
          [
            'Check saturation alone as the infusion endpoint',
            'Oxygenation does not establish adequate perfusion.',
          ],
        ],
        [
          [
            'Escalate loss of a corresponding pulse or recurrent poor perfusion during pacing',
            'This is failure of the pacing support goal.',
          ],
          [
            'Escalate failure to reach the ordered pressure/rate goal or new adverse effects',
            'This is failure or harm of the infusion support goal.',
          ],
          [
            'Wait for the next routine round if symptoms recur',
            'Recurrence during active support needs timely reassessment.',
          ],
          [
            'Stop all support once the displayed rate rises',
            'Support changes require the team’s assessment and orders.',
          ],
        ],
      ],
      [
        'Pacing and prescribed rate support aim to restore forward flow when a slow ventricular rate limits cardiac output; the selected treatment still requires assessment of the underlying cause.',
        'Pacing needs a corresponding pulse and perfusion response, whereas an infusion needs comparison with its ordered rate and pressure targets. A check of the other intervention does not establish success of the selected support.',
        'Loss of mechanical capture can abruptly reduce circulation; failure of the prescribed infusion to achieve its target also leaves hypoperfusion unresolved. The contingency must address the support currently being evaluated.',
      ]
    ),
    construct(
      {
        ...c,
        updates: [
          ...c.updates.slice(0, 5),
          '10:45: Transfer is arranged. The receiving unit asks for one focused continuity plan: conduction surveillance, or assessment for occult access-related bleeding. Both assessments remain part of routine care; build the requested focus and its matching escalation.',
        ],
      },
      11,
      'transfer-plan',
      'Construct a focused transfer plan for conduction recurrence or possible occult bleeding.',
      'A stable interval does not erase post-TAVR risks. Define the trend that would trigger reassessment and communicate the corresponding contingency to the receiving team.',
      ['Recent unstable conduction change; femoral access.'],
      'Anticipate a specific complication during a care transition.',
      [
        [
          [
            'Prioritize surveillance for recurrent high-grade AV block',
            'This is a relevant post-TAVR risk after the episode.',
          ],
          [
            'Prioritize assessment for occult access-related blood loss',
            'Persistent or recurrent shock requires this alternative to stay visible.',
          ],
          [
            'Describe the procedure as uncomplicated because the valve functions',
            'Valve function does not exclude conduction or access complications.',
          ],
          [
            'Leave current support details for the receiving team to reconstruct',
            'A transfer needs the actual support and response history.',
          ],
        ],
        [
          [
            'Review ECG changes with pulse, pressure and symptoms',
            'These assess recurrence and its circulatory effect.',
          ],
          [
            'Trend pressure, abdomen/back findings and ordered hemoglobin results',
            'These support assessment for occult bleeding, including a concealed access complication.',
          ],
          [
            'Trend the displayed rate without symptom assessment',
            'A rate trend alone misses the bedside effect.',
          ],
          [
            'Use the clean external groin dressing to place occult access bleeding lower in the assessment',
            'Concealed access bleeding can occur with a clean dressing. Pressure decline and new abdominal or back findings need consideration.',
          ],
        ],
        [
          [
            'Request immediate review for recurrent AV block with symptoms or hypoperfusion',
            'Recurrent AV block can reduce ventricular output and cerebral flow. New symptoms or hypoperfusion therefore require immediate rhythm and clinical reassessment.',
          ],
          [
            'Request urgent assessment for new pain or unexplained pressure decline suggesting bleeding',
            'Concealed blood loss can reduce circulating volume despite a clean external access site. New pain or an unexplained pressure fall warrants urgent assessment without claiming the cause is already confirmed.',
          ],
          [
            'Defer review of recurrence until the next planned ECG',
            'A scheduled test cannot replace assessment of a new acute change.',
          ],
          [
            'Treat a normal earlier hemoglobin as clearance for transfer without reassessment',
            'An earlier concentration does not exclude subsequent bleeding.',
          ],
        ],
      ],
      [
        'Post-TAVR conduction recurrence and occult access-related bleeding can both reduce organ perfusion. A normal valve report or clean external dressing cannot eliminate those different complication pathways.',
        'Conduction surveillance links ECG changes to the pulse and symptoms. Concealed bleeding assessment instead follows pressure, new abdominal or back findings and serial investigations; neither focused assessment substitutes for the other.',
        'A symptomatic recurrent block calls for the rhythm-response pathway. New pain or otherwise unexplained hypotension raises the concealed-bleeding concern and needs urgent cause-specific reassessment.',
      ]
    ),
  ]
}

const tavrB: Course = {
  prefix: 'bloom-tavr-v02',
  id: 'v02',
  label: 'A delayed conduction change',
  patient: 'Morgan Hale, 81, day one after TAVR',
  handoff:
    'Morgan has baseline right bundle branch block. Before TAVR, PR was 190 ms and QRS 136 ms. Recovery initially appeared stable. Discharge is being discussed, but the ECG trend and monitoring plan require review.',
  updates: [
    '08:00: Morgan is alert, with HR 68/min and BP 132/72. You compare the pre-procedure and morning ECGs before discharge decisions are made.',
    '08:10: Morgan feels well. The morning PR is 236 ms and QRS 156 ms. A colleague says a normal pulse means the conduction pathway has recovered.',
    '08:25: While sitting for washing, Morgan reports a brief gray-out. Telemetry records intermittent nonconducted atrial impulses with ventricular pauses. Morgan is returned to a supported position; urgent review is requested.',
    '08:30: The clinician is reviewing the recorded episode. HR is now 66/min and BP 120/66, but Morgan describes two similar brief spells overnight that were not reported at the time.',
    '09:00: No further pause has appeared during the last 30 minutes. The team is comparing a proposed early discharge with continued monitored evaluation.',
    '09:15: The team continues monitored assessment. Build one focused plan for rhythm recurrence or for safe eventual discharge monitoring. The plan must fit the chosen phase; discharge is not authorized by this question.',
  ],
  observations: [
    [
      'Pre-procedure RBBB; baseline PR 190 ms.',
      'Morning ECG available for comparison.',
    ],
    [
      'PR 236 ms; QRS 156 ms; pulse 68/min.',
      'No current chest pain or dyspnea.',
    ],
    [
      'Transient pause associated with presyncope.',
      'No fall; SpO₂ 96%; bedside glucose 108 mg/dL.',
    ],
    [
      'Normal current rate follows an abnormal recorded event.',
      'No rate-lowering medication given this morning.',
    ],
    [
      'A new conduction change and symptomatic episode are documented.',
      'Electrophysiology/heart-team review is pending.',
    ],
    [
      'Continuous monitoring remains available in hospital.',
      'A future ambulatory monitor needs a response service and clear symptom instructions.',
    ],
  ],
}
function tavrBItems(c: Course): CaseItem[] {
  return [
    q(
      c,
      0,
      'pr-meaning',
      'What does the PR interval describe?',
      'The PR interval runs from the start of atrial depolarization to the start of ventricular depolarization. Comparing it with baseline can reveal a new delay even when the rate looks normal.',
      ['A baseline and current ECG are available.'],
      'Recall the interval before interpreting its trend.',
      [
        [
          'Time from the beginning of the P wave to the beginning of the QRS',
          'This describes atrial-to-ventricular activation timing.',
        ],
        [
          'Time from the beginning to the end of the QRS',
          'That is QRS duration, a measure of ventricular depolarization.',
        ],
        [
          'Time between consecutive R waves',
          'That interval describes the ventricular cycle length.',
        ],
        [
          'Time from the beginning of the QRS to the end of the T wave',
          'That is the QT interval, not the PR interval.',
        ],
      ]
    ),
    q(
      c,
      1,
      'baseline-context',
      'Which prior record is most useful for deciding whether the morning conduction pattern is new?',
      'A measured pre-procedure ECG allows a like-for-like comparison. A discharge schedule, symptom report or pulse alone cannot quantify progression in conduction intervals.',
      ['Baseline RBBB is documented.'],
      'Compare current findings with a relevant measured baseline.',
      [
        [
          'The pre-TAVR ECG with recorded PR and QRS durations',
          'This provides the directly comparable conduction baseline.',
        ],
        [
          'A pre-procedure note saying the patient was comfortable',
          'Comfort does not characterize conduction intervals.',
        ],
        [
          'The expected discharge date in the procedure plan',
          'A planned date is not evidence that current conduction is stable.',
        ],
        [
          'A pulse recorded during sleep before admission',
          'Rate alone cannot show the change in PR or QRS duration.',
        ],
      ]
    ),
    q(
      c,
      2,
      'normal-rate',
      'Why is a normal pulse insufficient reassurance about the longer PR and QRS?',
      'A patient may maintain a normal ventricular rate while conduction through an injured pathway is slowing. After TAVR, a progressive change can precede intermittent advanced block.',
      ['PR and QRS have lengthened after the procedure.'],
      'Separate present stability from risk of an intermittent complication.',
      [
        [
          'The rate can remain normal between episodes of conduction failure',
          'This explains why interval changes and symptoms still matter.',
        ],
        [
          'A normal rate confirms that every atrial impulse has conducted normally all night',
          'A single current observation cannot establish an uninterrupted rhythm history.',
        ],
        [
          'The PR lengthening is best treated as a rate-related variation while the pulse is normal',
          'The measured new delay after TAVR requires comparison and review; a normal pulse does not establish a benign rate-related mechanism.',
        ],
        [
          'The baseline RBBB sufficiently accounts for the wider QRS without concern about progression',
          'Baseline RBBB explains a pre-existing width, but the additional post-procedure widening and PR change still require assessment.',
        ],
      ]
    ),
    q(
      c,
      3,
      'risk-explanation',
      'Which explanation best connects the baseline RBBB with the new changes?',
      'Pre-existing disease in one bundle reduces conduction reserve. A new post-procedure delay elsewhere can make intermittent advanced block more concerning, without proving that a permanent pacemaker is required.',
      ['Baseline RBBB; new interval prolongation.'],
      'Use risk context to justify monitoring, not to make an unsupported device decision.',
      [
        [
          'Existing conduction disease makes a new post-procedure delay more consequential',
          'This connects the baseline vulnerability and the new change.',
        ],
        [
          'The baseline RBBB accounts for the new PR and QRS changes without an additional conduction problem',
          'Baseline RBBB is the comparison point, not an explanation for new interval progression after the procedure.',
        ],
        [
          'The new interval change should lead directly to permanent pacing rather than monitored specialist assessment',
          'The new change warrants monitored specialist review. Device selection depends on the actual conduction course and clinical assessment rather than the interval change alone.',
        ],
        [
          'A normal pressure excludes progression beyond first-degree block',
          'Pressure at one moment does not exclude intermittent advanced block.',
        ],
      ]
    ),
    q(
      c,
      4,
      'symptom-response',
      'Which action best fits the gray-out episode with documented pauses?',
      'A pause temporally associated with presyncope suggests transient cerebral hypoperfusion. Prevent a fall, obtain help and preserve the rhythm event while the team prepares for recurrence.',
      ['Presyncope and ventricular pauses occurred together.'],
      'Respond to the transient event even if the next pulse is normal.',
      [
        [
          'Maintain supported positioning and monitoring, preserve the event strip and prepare urgent rhythm support',
          'This addresses immediate safety and the information needed for treatment.',
        ],
        [
          'Continue washing while checking a manual pulse intermittently',
          'The episode may recur; intermittent checks offer inadequate support during this acute change.',
        ],
        [
          'Perform a standing orthostatic test before the rhythm review',
          'Provoking another spell is unnecessary when a concerning rhythm event is already documented.',
        ],
        [
          'Repeat the morning laboratory panel before notifying the team',
          'Laboratory review can occur in parallel but should not postpone escalation.',
        ],
      ]
    ),
    q(
      c,
      5,
      'handoff-event',
      'Which information should lead the handoff when the current rate has returned to 66/min?',
      'The receiving clinician needs the actual episode and its consequence, not only the recovered value. Include the ECG trend, event time, symptoms and support in place.',
      ['Transient recovery follows a documented symptomatic pause.'],
      'Report the worst verified event and the current state together.',
      [
        [
          'The time-linked presyncope and pauses, ECG progression and current recovery',
          'This preserves the clinically important trajectory.',
        ],
        [
          'The current pulse and pressure with a statement that symptoms resolved',
          'That omits the event that prompted urgent assessment.',
        ],
        [
          'The baseline RBBB with the absence of current dyspnea',
          'Those details do not convey the new symptomatic change.',
        ],
        [
          'The overnight symptoms alone because the current tracing has normalized',
          'The newly recorded episode provides stronger objective evidence and should accompany the history.',
        ],
      ]
    ),
    matrix(
      base(
        c,
        6,
        'roles',
        'Determine the role of each finding when judging the brief gray-out.',
        'The recorded pause supports an arrhythmic contribution. A normal glucose weakens hypoglycemia; the older RBBB establishes vulnerability rather than proving the cause of today’s event.',
        ['Recordings and bedside observations are time-linked.'],
        'Separate current evidence, an alternative-cause check and risk context.'
      ),
      [
        { id: 'event', text: 'Supports a current rhythm-related event' },
        { id: 'alternative', text: 'Helps exclude an alternative cause' },
        { id: 'history', text: 'Provides pre-existing risk context' },
      ],
      [
        {
          id: 'pause',
          text: 'Ventricular pause recorded during the gray-out',
          correct: 'event',
          rationale:
            'The timing links the rhythm disturbance to possible transient cerebral hypoperfusion.',
        },
        {
          id: 'sugar',
          text: 'Current bedside glucose 108 mg/dL',
          correct: 'alternative',
          rationale:
            'This weakens hypoglycemia as an explanation but does not rule out all causes of presyncope.',
        },
        {
          id: 'rbbb',
          text: 'RBBB documented before TAVR',
          correct: 'history',
          rationale:
            'This increases concern about reserve in the conduction system; it is not by itself proof of a current pause.',
        },
      ]
    ),
    q(
      c,
      7,
      'intermittency',
      'Which interpretation best accounts for a normal tracing now and the overnight spells?',
      'Intermittent conduction disease may disappear between episodes. The objective pause plus recurrent compatible symptoms should guide monitored assessment rather than reassurance from a short normal window.',
      ['Documented symptomatic pause; two earlier spells.'],
      'Integrate intermittent observations instead of choosing the latest value alone.',
      [
        [
          'Intermittent advanced conduction failure remains a concern despite the recovered rate',
          'The current normal interval does not invalidate the captured episode.',
        ],
        [
          'The overnight symptoms are unrelated because they were not recorded on telemetry',
          'Missing a recording leaves uncertainty; it does not establish an unrelated cause.',
        ],
        [
          'Normal potassium establishes that the pause was a monitor artifact',
          'Artifact requires assessment of the trace and patient; a normal electrolyte does not prove it.',
        ],
        [
          'Recovery without treatment demonstrates a benign vasovagal mechanism',
          'Spontaneous recovery also occurs after intermittent conduction failure.',
        ],
      ]
    ),
    q(
      c,
      8,
      'discharge-critique',
      'Which objection most directly challenges early discharge based on the last 30 minutes?',
      'A short stable interval is not equivalent to stable post-TAVR conduction. The new interval progression and symptomatic pause require the heart team’s monitoring and pacing assessment.',
      ['New conduction progression; symptomatic pause.'],
      'Evaluate a discharge argument against the entire risk trajectory.',
      [
        [
          'The proposal does not account for the documented symptomatic pause and evolving ECG',
          'These are the specific unresolved risks that the plan must address.',
        ],
        [
          'Morgan is older than the average TAVR patient',
          'Age adds context but is less specific than the recorded post-procedure changes.',
        ],
        [
          'The current pulse is below the pre-admission exercise pulse',
          'An exercise comparison does not address the documented conduction event.',
        ],
        [
          'The overnight history is retrospective rather than rhythm-documented',
          'Delayed reporting affects certainty but does not negate the new objective event.',
        ],
      ]
    ),
    q(
      c,
      9,
      'monitor-quality',
      'If the heart team later considers ambulatory monitoring, which feature is most important for this risk?',
      'A monitor must support detection and timely clinical response to clinically important recurrence. Recording data without an understood response pathway can leave the patient exposed despite wearing a device.',
      ['Intermittent high-risk conduction events are possible.'],
      'Evaluate monitoring by what happens when it detects a dangerous event.',
      [
        [
          'A defined alert-response service and clear instructions for recurrent syncope or presyncope',
          'Detection, response and symptom instructions must work together.',
        ],
        [
          'A device that stores an ECG for review at the next annual visit',
          'A long delay in reviewing important events does not address the immediate conduction risk.',
        ],
        [
          'A patient-recorded pulse diary without rhythm recording',
          'An intermittent block can be missed and its mechanism cannot be characterized by a diary alone.',
        ],
        [
          'A step counter linked to the phone so exercise tolerance can be compared',
          'Activity trends do not provide the required rhythm surveillance.',
        ],
      ]
    ),
    construct(
      c,
      10,
      'monitoring-plan',
      'Build a focused plan for in-hospital recurrence or for a future ambulatory-monitor transition after specialist clearance.',
      'An inpatient plan needs an immediate bedside response. An outpatient monitoring plan needs a real alert pathway and instructions; neither is justified by a normal pulse alone.',
      ['Specialist review is pending; current monitoring continues.'],
      'Match the monitoring phase to its practical response capability.',
      [
        [
          [
            'Plan inpatient surveillance for recurrent symptomatic pauses',
            'This is appropriate during ongoing monitored evaluation.',
          ],
          [
            'Plan the later ambulatory-monitor transition after heart-team clearance',
            'This addresses continuity once discharge criteria are actually met.',
          ],
          [
            'Use an unmonitored ward while awaiting the specialist',
            'The captured symptomatic event requires suitable monitoring.',
          ],
          [
            'Plan immediate discharge because the current pressure is normal',
            'Present recovery does not resolve the conduction concern.',
          ],
        ],
        [
          [
            'Review rhythm alerts with pulse, pressure and symptoms at the bedside',
            'An intermittent pause may recur between normal-rate observations. Comparing its timing with the pulse, pressure and symptoms shows whether it is again impairing perfusion.',
          ],
          [
            'Confirm monitor function, alert recipients and patient understanding',
            'An ambulatory device can record a dangerous pause without delivering care unless alert recipients and patient instructions are clear. Readiness includes a functioning clinical response pathway.',
          ],
          [
            'Use a normal spot pulse to clear overnight symptoms',
            'A normal spot pulse can occur between episodes of advanced AV block. It cannot dismiss a documented pause or recurring compatible symptoms.',
          ],
          [
            'Use a functioning battery and a normal spot pulse to judge outpatient monitoring readiness',
            'Battery function is necessary, but event detection, alert responsibility and patient instructions determine whether monitoring can deliver a timely clinical response.',
          ],
        ],
        [
          [
            'Activate immediate bedside help for another symptomatic pause or perfusion decline',
            'A pause that again reduces cerebral or systemic perfusion needs an immediate bedside response. A later scheduled ECG would leave the acute recurrence untreated.',
          ],
          [
            'Use the agreed emergency symptom instructions and urgent alert pathway after discharge',
            'A recurrent pause can cause syncope or other hypoperfusion after discharge. Emergency instructions and the agreed alert service need to deliver timely clinical assessment.',
          ],
          [
            'Ask the patient to wait for the next scheduled clinic if syncope recurs',
            'Recurrent syncope requires urgent assessment.',
          ],
          [
            'Use recurrence of a gray-out as the threshold for reviewing further interval progression',
            'Further conduction progression can be important before symptoms recur and should follow the agreed specialist review plan.',
          ],
        ],
      ],
      [
        'Intermittent AV block can recur after a normal-rate interval. In hospital, an immediate bedside response is available; any later ambulatory plan requires specialist clearance and a functioning detection-and-response system.',
        'The inpatient checkpoint tests whether a pause is recurring with poor perfusion. The outpatient readiness checkpoint tests device operation, alert responsibility and symptom instructions before that different monitoring phase begins.',
        'A symptomatic inpatient pause requires immediate bedside help. After discharge, emergency symptom instructions and the agreed alert service must deliver timely assessment rather than merely store the ECG.',
      ]
    ),
    construct(
      {
        ...c,
        updates: [
          ...c.updates.slice(0, 5),
          '09:30: Morgan remains monitored. The receiving clinician requests a focused handover plan: track ECG progression, or investigate another perfusion cause if symptoms recur without block. Construct the requested focus and its next decision.',
        ],
      },
      11,
      'differential-plan',
      'Build a follow-up plan for ECG progression or a recurrent spell without a rhythm correlate.',
      'Maintaining an arrhythmic concern should not stop assessment of other causes. Define the evidence needed for the concern selected rather than treating the original explanation as permanent.',
      ['Prior symptomatic block; other causes remain possible.'],
      'Adapt the next assessment when new evidence supports or weakens the working explanation.',
      [
        [
          [
            'Track post-TAVR conduction progression with the heart team',
            'The recorded progression remains clinically relevant.',
          ],
          [
            'Investigate other perfusion causes if another spell has no rhythm correlate',
            'A different pattern requires reconsideration rather than automatic attribution.',
          ],
          [
            'Treat all later dizziness as heart block without checking the tracing',
            'That would ignore evidence that could change the explanation.',
          ],
          [
            'Remove the earlier pause from the handoff because the current rhythm is normal',
            'The documented event remains essential history.',
          ],
        ],
        [
          [
            'Compare serial PR/QRS intervals and captured block with symptoms',
            'Serial interval progression and captured block indicate worsening conduction reserve. Symptoms and pulse findings show whether that electrical change is affecting circulation.',
          ],
          [
            'Assess pressure, volume status and other symptoms during the new spell',
            'A normal rhythm during a spell weakens a rate-related explanation without identifying another cause. Pressure, volume status and associated findings help assess other mechanisms of reduced cerebral flow.',
          ],
          [
            'Use the discharge date to judge conduction recovery',
            'The calendar is not physiologic evidence.',
          ],
          [
            'Rely on the absence of chest pain to explain presyncope',
            'Presyncope has several causes without chest pain.',
          ],
        ],
        [
          [
            'Escalate further conduction progression or symptomatic block for specialist reassessment',
            'Further conduction delay or symptomatic block suggests the pathway may be becoming less reliable. Specialist reassessment is needed before relying on another normal-rate interval.',
          ],
          [
            'Request prompt review for unexplained hypotension or new findings despite stable rhythm',
            'Hypotension can impair cerebral flow even without a new rhythm change. A recurrence with stable conduction therefore needs cause-directed assessment rather than automatic attribution to the earlier block.',
          ],
          [
            'Delay all new assessment until the permanent pacing decision is final',
            'A new acute pattern requires a contemporaneous response.',
          ],
          [
            'Assume a second spell has the same mechanism regardless of measurements',
            'Mechanism needs comparison with the new event.',
          ],
        ],
      ],
      [
        'Progressive conduction delay can explain recurrent symptoms, but dizziness without a rhythm correlate may arise from another perfusion problem. Both remain clinical possibilities rather than permanent labels.',
        'Serial PR/QRS and event-symptom correlation assess conduction progression. Pressure, volume and associated findings during a rhythm-stable spell investigate a different mechanism of reduced cerebral flow.',
        'Further block or interval progression requires renewed specialist rhythm review. Recurrent hypotension despite a stable rhythm requires assessment of the non-arrhythmic cause rather than repeating the original explanation.',
      ]
    ),
  ]
}

const chestA: Course = {
  prefix: 'bloom-chest-v01',
  id: 'v01',
  label: 'An early negative result',
  patient: 'Riley Shah, 61, admitted with intermittent chest pressure',
  handoff:
    'Riley has diabetes and hypertension. New pressure at rest began at 11:20 with nausea and sweating. An ECG at 11:35 was nondiagnostic and the first high-sensitivity troponin was below the assay threshold. The team has started an ACS assessment pathway; no cause is yet confirmed.',
  updates: [
    '11:40: Riley is comfortable between episodes, with BP 126/76 and SpO₂ 97% on room air. The team reviews what the first ECG and troponin can establish.',
    '11:45: The pressure has stopped without a clear treatment effect. A colleague favors reflux because of the previous history. The initial sample was collected 20 minutes after symptom onset.',
    '12:05: Pressure returns with sweating. BP is 108/68 and HR 106/min. The bedside nurse has requested immediate clinical review while repeating assessment.',
    '12:10: The repeat ECG shows new horizontal ST depression in several contiguous leads. Riley’s lungs are clear. There is no pleuritic pain or unequal pulse finding.',
    '12:25: After team-directed care, pressure falls from 7/10 to 2/10. Riley remains lightheaded, with BP 92/58 and cool hands. A repeat troponin is still pending.',
    '12:30: Cardiology is reviewing Riley. Build one focused plan for recurrent ischemia or for circulatory deterioration, while the agreed ACS pathway and whole-patient monitoring continue.',
  ],
  observations: [
    [
      'Resting pressure has eased; examination is presently stable.',
      'Early ECG and troponin do not establish an infarction.',
    ],
    [
      'The sample preceded sufficient time for a reliable serial trend.',
      'Reflux history is real but the current pattern is different.',
    ],
    [
      'A new symptomatic episode is occurring now.',
      'Current ECG and serial assay timing need confirmation.',
    ],
    [
      'Dynamic ST depression accompanies recurrent rest pressure.',
      'The first troponin was nondiagnostic.',
    ],
    [
      'Less pain but persistent poor-perfusion findings.',
      'No result yet establishes the cause of the low pressure.',
    ],
    [
      'New ECG change and repeat assay timing are documented.',
      'The team is considering the next level of monitored care.',
    ],
  ],
}
function chestAItems(c: Course): CaseItem[] {
  return [
    q(
      c,
      0,
      'troponin',
      'At rounds, which statement accurately describes what troponin contributes to this assessment?',
      'Troponin indicates myocardial cell injury. Its timing, change and clinical context determine interpretation; ischemia may be present before an assay rises, and injury can occur for causes other than coronary thrombosis.',
      ['The first sample was early and below threshold.'],
      'Separate myocardial injury from its possible mechanism.',
      [
        [
          '“It detects myocardial injury; we still interpret timing and the clinical picture.”',
          'This distinguishes the measured process from the eventual diagnosis.',
        ],
        [
          '“It measures the severity of coronary narrowing during the episode.”',
          'An assay does not quantify the coronary anatomy.',
        ],
        [
          '“It identifies plaque rupture rather than other forms of myocardial injury.”',
          'The cause of injury needs additional evidence.',
        ],
        [
          '“It measures current coronary flow more directly than the ECG.”',
          'Troponin reflects cell injury, not real-time coronary flow.',
        ],
      ]
    ),
    q(
      c,
      1,
      'ecg-purpose',
      'Which description of the ECG’s role belongs in the team discussion?',
      'An ECG records electrical changes that may support acute ischemia and guide urgent decisions. A nondiagnostic tracing does not exclude an evolving coronary syndrome, particularly between symptoms.',
      ['The initial ECG was obtained between symptom episodes.'],
      'Recall what a test measures before judging a negative result.',
      [
        [
          '“It can show ischemic electrical changes, so we compare tracings when symptoms change.”',
          'Serial comparison can reveal dynamic abnormalities.',
        ],
        [
          '“It estimates the amount of myocardial necrosis before troponin rises.”',
          'Electrical patterns do not directly quantify necrotic mass.',
        ],
        [
          '“It primarily tells us whether the pain is cardiac or gastrointestinal.”',
          'A tracing does not divide all chest pain into those two causes reliably.',
        ],
        [
          '“It determines which coronary artery must be treated without further assessment.”',
          'Localization may be suggested, but the treatment decision requires the full assessment.',
        ],
      ]
    ),
    q(
      c,
      2,
      'early-sample',
      'How should the team interpret the first troponin collected soon after onset?',
      'Detectable injury markers may lag symptoms. An early below-threshold result must be used within an assay-specific serial pathway rather than as independent clearance of a concerning presentation.',
      ['First sample 20 minutes after onset; recurrent-risk symptoms.'],
      'Interpret a negative test within its time window.',
      [
        [
          '“This early result needs the planned serial assessment; it does not settle the cause.”',
          'This preserves the diagnostic value of timing and trend.',
        ],
        [
          '“The absence of injury on this sample makes a repeat ECG more useful than any further assay.”',
          'The tests answer related but different questions; serial assays remain part of the pathway.',
        ],
        [
          '“The first value is sufficient if the pain does not return during the next observation.”',
          'Brief symptom absence is not a substitute for the specified rule-out pathway.',
        ],
        [
          '“Diabetes makes this below-threshold value unreliable in either direction.”',
          'Diabetes changes clinical risk, not the basic need to use assay timing and validated interpretation.',
        ],
      ]
    ),
    q(
      c,
      3,
      'relief',
      'Riley says the pressure has stopped. Which interpretation best fits that change?',
      'Transient changes in coronary supply and demand can produce intermittent symptoms. Relief is important to document, but it does not identify reflux or remove the need to evaluate a high-risk new pattern.',
      ['Rest symptoms with nausea and sweating; temporary relief.'],
      'Use symptom change as evidence without allowing it to become a diagnostic shortcut.',
      [
        [
          '“The episode has improved, but intermittent ischemia remains one explanation.”',
          'This captures improvement without overclaiming its cause.',
        ],
        [
          '“The symptom-free interval favors reflux while we await a measurable injury pattern.”',
          'Ischemic symptoms may stop before biomarkers establish injury.',
        ],
        [
          '“The symptom-free interval makes the earlier ECG representative of the whole event.”',
          'A between-episode tracing can miss dynamic changes.',
        ],
        [
          '“Improvement means the main question is now long-term exercise tolerance.”',
          'The acute episode still needs its planned evaluation first.',
        ],
      ]
    ),
    q(
      c,
      4,
      'recurrence',
      'The pressure returns while you are speaking with the team. Which next step best uses the new information?',
      'An ECG during recurrence may capture ischemia missed earlier. Obtain and escalate current findings promptly while continuing monitored care and the serial biomarker pathway.',
      ['New episode with diaphoresis and a pressure decline.'],
      'Repeat the time-sensitive assessment when the clinical state changes.',
      [
        [
          '“Repeat the ECG now and report the current symptom and pressure trend.”',
          'This captures the new episode and its circulatory effect.',
        ],
        [
          '“Bring the repeat troponin forward and let that determine whether another ECG is needed.”',
          'A biomarker should not gate an ECG during recurrent symptoms.',
        ],
        [
          '“Compare the response to an antacid before requesting another tracing.”',
          'A symptom-treatment trial should not delay reassessment of possible ischemia.',
        ],
        [
          '“Complete a longer risk-factor history before repeating the same assessment.”',
          'Risk history is useful, but the new acute episode creates a more immediate information need.',
        ],
      ]
    ),
    q(
      c,
      5,
      'handoff',
      'Which handoff most clearly supports the next clinical decision?',
      'The team needs onset, recurrence, objective changes and sample timing. Calling the event either reflux or infarction before sufficient evidence encourages premature closure.',
      ['First tests were early; symptoms and pressure have changed.'],
      'Communicate observed trajectory rather than a premature diagnostic label.',
      [
        [
          '“Rest pressure began at 11:20; it recurred at 12:05 with sweating and BP 108/68. The first ECG and troponin were early and nondiagnostic.”',
          'This preserves the information needed to assess an evolving episode.',
        ],
        [
          '“Chest pain is back despite negative cardiac tests; reflux treatment has not yet been tried.”',
          'Calling the early tests negative cardiac clearance overstates what they establish.',
        ],
        [
          '“Probable infarction with persistent symptoms; Riley has diabetes and hypertension.”',
          'The risk factors matter, but the statement omits the measured trajectory and overstates certainty.',
        ],
        [
          '“Pressure was absent at 11:45 and the original ECG was reassuring.”',
          'That description does not convey the new episode that prompted review.',
        ],
      ]
    ),
    q(
      c,
      6,
      'framework',
      'Which clinical explanation best integrates the repeat ECG and symptom pattern?',
      'Recurrent rest pressure with dynamic contiguous ST depression favors acute myocardial ischemia. An infarction diagnosis still requires the appropriate injury and clinical evidence; alternative causes stay under assessment.',
      [
        'New ST depression during recurrent pressure; early assay below threshold.',
      ],
      'Choose the explanation that accounts for the linked time course.',
      [
        [
          '“An evolving coronary ischemic process is the leading concern despite the early assay.”',
          'This accounts for the dynamic ECG and the symptom trajectory.',
        ],
        [
          '“An esophageal pain syndrome with unrelated rate-associated changes fits best.”',
          'That remains possible but explains the new contiguous ischemic pattern less well.',
        ],
        [
          '“A pleural or embolic process is the best fit because the pain recurred.”',
          'Recurrence alone is nonspecific, and the described pattern favors ischemia more strongly.',
        ],
        [
          '“Inflammation of the pericardium best links the pressure and ECG.”',
          'The stated ECG distribution and nonpleuritic symptoms fit this framework less well.',
        ],
      ]
    ),
    q(
      c,
      7,
      'injury-ischemia',
      'A colleague says, “The troponin was normal, so the new ST depression is not actionable.” Which distinction is most useful?',
      'Electrical evidence of ischemia and measured cell injury are not interchangeable. New ischemic changes can require urgent action before a troponin trend defines infarction.',
      ['Dynamic ECG findings; early nondiagnostic biomarker.'],
      'Recognize when two tests answer different clinical questions.',
      [
        [
          '“The ECG may show current ischemia before the assay establishes myocardial injury.”',
          'This explains why the new tracing changes priority now.',
        ],
        [
          '“Any ST depression establishes permanent myocardial injury regardless of troponin.”',
          'ST depression alone does not prove necrosis or its mechanism.',
        ],
        [
          '“The assay overrides the ECG because it is more specific for plaque rupture.”',
          'Troponin is not a specific assay for plaque rupture.',
        ],
        [
          '“The early assay should now be weighted mainly as background risk, with the ECG replacing the serial pathway.”',
          'It remains part of the serial acute assessment; its early timing limits a single result.',
        ],
      ]
    ),
    q(
      c,
      8,
      'pain-perfusion',
      'The pressure is now 2/10, but Riley remains cool and lightheaded with BP 92/58. How should the response be judged?',
      'Pain intensity and organ perfusion are different outcomes. Reduced discomfort may coexist with falling cardiac output or a treatment-related pressure decline; persistent hypoperfusion needs renewed assessment.',
      ['Pain improved; pressure and clinical perfusion remain abnormal.'],
      'Evaluate the outcome that remains unmet after partial improvement.',
      [
        [
          '“Symptom relief is partial; the low pressure and poor perfusion still need urgent reassessment.”',
          'This evaluates both the benefit and the unresolved risk.',
        ],
        [
          '“The pain response is the most specific indication that coronary flow has recovered.”',
          'Pain change alone does not establish restored perfusion.',
        ],
        [
          '“The lower pressure is best accepted as the expected cost of effective treatment.”',
          'An adverse physiologic change must be assessed rather than assumed acceptable.',
        ],
        [
          '“The pending troponin should determine whether the pressure requires action.”',
          'Current poor-perfusion findings require assessment independent of that result.',
        ],
      ]
    ),
    q(
      c,
      9,
      'challenge-plan',
      'The proposed plan is to reduce observation because discomfort is mild. Which challenge is strongest?',
      'A safer plan responds to current physiology, not only the chief symptom. Present the measured pressure change, continued symptoms and skin findings so the team can reassess the cause and level of care.',
      ['BP fell from 126/76 to 92/58; lightheadedness and cool skin persist.'],
      'Challenge a plan using specific evidence and a clear request.',
      [
        [
          '“Pain is better, but perfusion is not back to baseline; can we reassess at the bedside before reducing monitoring?”',
          'This names the discrepancy and requests an appropriate decision.',
        ],
        [
          '“A possible later troponin rise is the main reason to maintain observation, rather than the present perfusion findings.”',
          'The future assay matters, but the current low pressure and poor-perfusion findings provide the more direct reason for bedside reassessment now.',
        ],
        [
          '“The diabetes history should carry more weight than the current pressure and skin findings when choosing observation.”',
          'Diabetes changes baseline risk, but the measured pressure decline and persistent hypoperfusion are more direct evidence for this immediate decision.',
        ],
        [
          '“The initial ECG should be repeated again before discussing the pressure trend.”',
          'The ongoing pressure decline needs immediate communication rather than another information gate.',
        ],
      ]
    ),
    construct(
      c,
      10,
      'acute-plan',
      'Choose one focused goal: detect recurrent ischemia, or follow the current perfusion deficit. Build its assessment and escalation plan.',
      'Recurrent ischemia is followed through symptoms and serial ECG evidence; perfusion is followed through pressure and organ findings. The selected checkpoint and trigger should answer the goal named in your plan.',
      ['Dynamic ECG change; incomplete hemodynamic improvement.'],
      'Create a goal, a matching reassessment and a contingency.',
      [
        [
          [
            'Focus on recurrent ischemic episodes during monitored cardiology assessment',
            'Recurrent symptoms with dynamic ECG changes can indicate ongoing myocardial ischemia. Following that pattern supports timely reassessment before an injury assay necessarily rises.',
          ],
          [
            'Focus on the persistent perfusion deficit during team-directed care',
            'Low pressure with cool skin or lightheadedness suggests inadequate organ flow. The circulation requires reassessment even when myocardial discomfort has partly improved.',
          ],
          [
            'Focus on defining reflux by comparing food-related symptoms first',
            'That assessment is reasonable later but does not address the current acute pattern.',
          ],
          [
            'Focus on planning exercise tolerance testing before current instability is reviewed',
            'An exertional strategy does not fit the current acute state.',
          ],
        ],
        [
          [
            'Compare symptom timing with new or serial ECG changes',
            'A new episode linked to dynamic ECG change provides evidence of recurrent myocardial ischemia. The symptom and tracing should be compared at the same clinical time.',
          ],
          [
            'Trend pressure, mentation, skin and urine output against the circulation goal',
            'Pressure, mentation, skin findings and urine output reflect systemic organ flow. They can remain abnormal even when the chest pressure has eased.',
          ],
          [
            'Use the first troponin as the endpoint for symptom recurrence',
            'An early result does not assess a later episode.',
          ],
          [
            'Use symptom relief to set the timing of the next circulation review',
            'Pain severity does not establish organ perfusion.',
          ],
        ],
        [
          [
            'Report recurrent pressure or new ischemic ECG changes immediately',
            'A new ischemic symptom or ECG change may signal recurrent loss of myocardial blood supply. Reporting it promptly supports the treating team’s next coronary decision.',
          ],
          [
            'Escalate persistent hypotension or worsening organ-perfusion findings',
            'Persistent low pressure or worsening organ findings means the perfusion goal remains unmet. The team needs to reassess output, treatment effects and other causes.',
          ],
          [
            'Use the next scheduled biomarker result as the review point for recurrent symptoms',
            'A new episode or deterioration cannot wait for a scheduled result.',
          ],
          [
            'Reduce monitoring when the patient describes the pain as mild',
            'Mild pain does not establish restored coronary flow or adequate cardiac output. The low pressure and persistent perfusion symptoms still require active reassessment.',
          ],
        ],
      ],
      [
        'Dynamic ischemia and inadequate systemic perfusion can coexist. The focused plan may follow the coronary symptom/ECG pattern or the unresolved organ-flow problem while the full acute pathway continues.',
        'Symptom-linked serial ECG changes test the ischemia trajectory. Pressure, cognition, skin and urine output test systemic perfusion; pain relief alone cannot establish that either problem has resolved.',
        'New ischemic symptoms or ECG changes require prompt coronary reassessment. Worsening pressure or organ findings instead signal a failing circulation goal and need immediate hemodynamic review.',
      ]
    ),
    construct(
      {
        ...c,
        updates: [
          ...c.updates.slice(0, 5),
          '12:40: Riley is being transferred to a higher-acuity area. The receiving nurse asks for a focused continuity plan: preserve the serial diagnostic timeline, or preserve the current circulatory support assessment.',
        ],
      },
      11,
      'continuity-plan',
      'Build a focused transfer plan for the diagnostic timeline or the circulatory response.',
      'A transfer can interrupt both serial assessment and evaluation of response. Name the focus, communicate its exact next checkpoint and define which finding requires earlier review.',
      ['A repeat assay is pending; BP remains below baseline.'],
      'Maintain continuity across a change in care team.',
      [
        [
          [
            'Preserve the serial symptom, ECG and assay timeline',
            'This prevents a gap in the diagnostic pathway.',
          ],
          [
            'Preserve the pressure and organ-perfusion response during transfer',
            'This prevents a gap in circulatory reassessment.',
          ],
          [
            'Lead with the reflux history and leave serial timing for later review',
            'The current diagnostic timeline is more immediately consequential.',
          ],
          [
            'Describe the response as resolved because the pain is mild',
            'The persistent perfusion findings make that summary incomplete.',
          ],
        ],
        [
          [
            'Confirm onset, sample collection times and the next assay due time',
            'The meaning of a serial troponin depends on its timing within the same episode. Preserving onset and sample times prevents a transfer from obscuring an evolving injury pattern.',
          ],
          [
            'Confirm the latest pressure, symptoms and support before and after movement',
            'A supported pressure may deteriorate if treatment or monitoring is interrupted during movement. Comparing current support and perfusion before and after transfer tests that continuity.',
          ],
          [
            'Use the first-to-last pain-score improvement to summarize the transfer response',
            'That omits the intermediate ECG and perfusion trajectory.',
          ],
          [
            'Confirm that the transfer paperwork contains a diagnosis code',
            'A code does not establish a completed assessment or stable physiology.',
          ],
        ],
        [
          [
            'Contact the team if a serial sample is missed or new ECG findings appear',
            'A missed assay or new ECG change can alter the assessment of ongoing ischemia or injury. Prompt review restores the pathway rather than treating arrival as a new diagnostic start.',
          ],
          [
            'Request immediate review for deterioration during transfer or after arrival',
            'A support interruption or new hypotension can quickly reduce organ flow. The transfer team must respond to the current patient rather than wait for the planned arrival review.',
          ],
          [
            'Restart the diagnostic clock on arrival and disregard prior sampling',
            'The earlier timing remains part of the same episode.',
          ],
          [
            'Wait until the transfer report is complete before reporting new instability',
            'New instability must be communicated promptly.',
          ],
        ],
      ],
      [
        'Transfer can interrupt serial diagnosis or supported circulation. The early sample remains part of the same episode, and the current perfusion state may depend on support that must continue during movement.',
        'The diagnostic handoff preserves onset, specimen times and the next assay due. The circulation handoff preserves current pressure, symptoms and actual support; each prevents a different gap in the next decision.',
        'Missed serial testing or new ECG evidence requires correction of the diagnostic pathway. A support interruption or perfusion decline requires an immediate clinical response rather than waiting for routine transfer documentation.',
      ]
    ),
  ]
}

const chestB: Course = {
  prefix: 'bloom-chest-v02',
  id: 'v02',
  label: 'Pressure with hypotension',
  patient: 'Casey Ruiz, 57, presenting with chest pressure and nausea',
  handoff:
    'Casey arrived 25 minutes after pressure began at rest. The team is assessing possible acute coronary ischemia. Initial BP was 118/70, HR 58/min and SpO₂ 97% on room air. Casey has not yet completed medication reconciliation.',
  updates: [
    '14:00: Casey remains alert during the initial assessment. The team reviews the ECG and medication history while preparing the acute chest-pain pathway.',
    '14:05: The ECG shows ST elevation in inferior leads. Casey reports taking tadalafil the previous evening. No nitrate has been given.',
    '14:08: BP falls to 84/52 with HR 46/min. Neck veins are prominent, lungs are clear and Casey feels faint. The emergency team is already at the bedside.',
    '14:12: Right-sided ECG leads show additional ST elevation. Bedside assessment suggests right-ventricular involvement; other causes of hypotension remain under review.',
    '14:20: After team-directed support, HR is 64/min and BP 100/62. Casey is more alert but remains nauseated. Transfer for definitive coronary care is being arranged.',
    '14:25: Prepare a focused plan for the current right-ventricular perfusion problem or for conduction-related recurrence. Coronary reperfusion decisions remain with the treating team.',
  ],
  observations: [
    [
      'Pressure began at rest; early troponin is pending.',
      'Initial oxygenation is adequate on room air.',
    ],
    [
      'Inferior ST elevation; recent tadalafil exposure.',
      'The first pressure remains near baseline.',
    ],
    [
      'Hypotension, bradycardia, prominent neck veins and clear lungs.',
      'The pain remains 5/10.',
    ],
    [
      'Right-sided ECG changes support RV involvement.',
      'A normal initial hemoglobin does not assess coronary flow.',
    ],
    [
      'Rate and pressure improved but remain below the initial values.',
      'No nitrate has been administered; serial reassessment continues.',
    ],
    [
      'Cardiac and respiratory reassessment will continue during transfer.',
      'The receiving team needs current support, response and medication exposure.',
    ],
  ],
}
function chestBItems(c: Course): CaseItem[] {
  return [
    q(
      c,
      0,
      'oxygen-delivery',
      'Which distinction should guide the team when Casey’s saturation is 97%?',
      'Saturation describes the proportion of hemoglobin carrying oxygen. Coronary obstruction and low cardiac output can impair oxygen delivery despite an adequate saturation, so the circulation still needs assessment.',
      ['Adequate room-air oxygenation; possible coronary ischemia.'],
      'Separate oxygenation from coronary blood supply.',
      [
        [
          '“Oxygenation is adequate, but this does not establish adequate coronary or systemic blood flow.”',
          'This keeps the measured value in its proper role.',
        ],
        [
          '“The saturation is a direct indicator of myocardial oxygen supply.”',
          'Coronary flow and myocardial demand are not measured by a peripheral saturation.',
        ],
        [
          '“This value means the pressure is unlikely to have a cardiac cause.”',
          'Normal oxygenation does not rule out ACS.',
        ],
        [
          '“Supplemental oxygen response will distinguish ischemia from reflux.”',
          'A response to oxygen is not a diagnostic test for the cause of pressure.',
        ],
      ]
    ),
    q(
      c,
      1,
      'med-history',
      'Which medication history identifies a contraindicated combination if a nitrate is ordered?',
      'PDE5 inhibitors amplify the vasodilator effect of nitrates and can cause a dangerous pressure fall. The exact drug and last dose therefore matter before administration.',
      ['Medication reconciliation is incomplete.'],
      'Recall an interaction that changes an immediate safety decision.',
      [
        [
          '“We need the name and last dose of any PDE5 inhibitor, such as tadalafil.”',
          'This can identify an important nitrate contraindication.',
        ],
        [
          '“We need the latest beta-blocker dose to judge the slow rate before reviewing nitrate safety.”',
          'Beta-blocker timing matters to the rate assessment, but it does not identify the direct nitrate/PDE5 interaction requested here.',
        ],
        [
          '“We need the recent diuretic dose to estimate volume status before reviewing nitrate safety.”',
          'Diuretic exposure can affect volume status and nitrate tolerance, but the PDE5 drug and dose identify the specific potentially dangerous interaction.',
        ],
        [
          '“We need the last anticoagulant dose to decide the immediate nitrate interaction risk.”',
          'Anticoagulant exposure matters to the broader ACS plan, but it does not define the nitrate/PDE5 vasodilator interaction.',
        ],
      ]
    ),
    q(
      c,
      2,
      'nitrate-mechanism',
      'Why does the tadalafil history change the nitrate discussion?',
      'Both drugs can augment nitric-oxide–cGMP vasodilation. Combining them can reduce vascular tone and venous return excessively; the team must use an alternative plan and the relevant drug-specific interval.',
      ['Tadalafil taken the previous evening.'],
      'Explain an interaction through its circulatory mechanism.',
      [
        [
          '“The combined vasodilator effect could cause severe hypotension.”',
          'This is the clinically important interaction.',
        ],
        [
          '“The main interaction is a direct slowing of AV conduction that would lower the rate.”',
          'The principal interaction is amplified vasodilation, not direct AV-node suppression. It can cause a severe pressure fall even without a lower rate.',
        ],
        [
          '“The combination mainly raises myocardial oxygen demand through reflex tachycardia.”',
          'Reflex rate changes can accompany vasodilation, but the major immediate interaction is profound hypotension from the combined vascular effect.',
        ],
        [
          '“The main risk is reduced RV contractility rather than a change in vascular tone.”',
          'RV dysfunction may already be present, but the drug interaction primarily amplifies vasodilation and can further reduce venous return and pressure.',
        ],
      ]
    ),
    q(
      c,
      3,
      'rv-physiology',
      'Which explanation best connects possible RV ischemia to a pressure fall with clear lungs?',
      'A failing right ventricle may deliver less blood to the left heart. Systemic pressure can fall while systemic venous pressure rises and the lungs remain relatively clear; additional preload reduction can worsen output.',
      ['Inferior ischemic pattern; RV involvement is possible.'],
      'Connect a chamber-specific problem to the bedside pattern.',
      [
        [
          '“Reduced RV forward flow can lower left-sided filling and systemic output.”',
          'This accounts for low pressure with venous congestion and clear lungs.',
        ],
        [
          '“Clear lungs mean ventricular function is preserved.”',
          'Pulmonary findings do not establish RV function.',
        ],
        [
          '“Prominent neck veins show that left-sided preload must be adequate.”',
          'Venous congestion upstream of the RV does not guarantee adequate LV filling.',
        ],
        [
          '“The pressure fall is best explained by arterial oxygen desaturation.”',
          'The reported oxygenation does not explain the circulatory pattern.',
        ],
      ]
    ),
    q(
      c,
      4,
      'withhold-review',
      'A nitrate order appears while Casey is hypotensive. Which response best supports the team?',
      'Current hypotension and recent tadalafil both materially change nitrate safety. Hold administration under the local safety process, state the specific contraindicating information and request immediate clarification while resuscitation continues.',
      ['BP 84/52; recent tadalafil; possible RV involvement.'],
      'Use verified information to challenge an unsafe immediate medication step.',
      [
        [
          '“Before giving this, I need to clarify the BP of 84/52 and tadalafil taken last night.”',
          'This identifies concrete reasons for an immediate order review.',
        ],
        [
          '“I will give a smaller dose and use symptom relief to judge tolerance.”',
          'A smaller empirical dose does not resolve the interaction and hypotension concern.',
        ],
        [
          '“I will complete the troponin draw before discussing whether the order fits.”',
          'The medication safety problem is already established and should be raised now.',
        ],
        [
          '“I will use the earlier BP because it was taken before Casey became anxious.”',
          'The current low pressure and symptom change need to guide the immediate decision.',
        ],
      ]
    ),
    q(
      c,
      5,
      'handoff-priority',
      'Which concise handoff best preserves the information that changes treatment choices?',
      'Inferior and right-sided ECG findings, new poor perfusion, bradycardia and recent vasodilator exposure are directly actionable. Include their timing without waiting for a diagnostic biomarker label.',
      ['New hypotension and bradycardia during suspected ACS.'],
      'Communicate anatomy, physiology and an immediate medication constraint.',
      [
        [
          '“Inferior ST elevation, BP 84/52 and pulse 46 with faintness; tadalafil was taken last night and no nitrate has been given.”',
          'This identifies the current instability and a medication constraint.',
        ],
        [
          '“Likely inferior infarction with an initially normal saturation and pending troponin.”',
          'This omits current hypotension, bradycardia and the interaction.',
        ],
        [
          '“Pressure is moderate, and the latest symptom is nausea rather than severe chest pain.”',
          'Pain intensity does not convey the circulatory risk.',
        ],
        [
          '“The initial pressure was 118/70, and the medication list is almost complete.”',
          'The baseline alone obscures the new deterioration.',
        ],
      ]
    ),
    q(
      c,
      6,
      'differentiate-shock',
      'Which framework best explains the current combination of findings?',
      'Inferior/right-sided ischemic changes with bradycardia, high venous pressure and clear lungs favor RV-related low output with a possible conduction contribution. The team still checks for additional causes and complications.',
      [
        'Right-sided ECG changes; venous congestion; clear lungs; low pressure.',
      ],
      'Integrate conflicting congestion and low-flow cues.',
      [
        [
          '“RV-related low output, with bradycardia worsening forward flow.”',
          'This links the regional ECG pattern to the circulatory findings.',
        ],
        [
          '“Predominantly isolated LV pulmonary edema causing hypoxemia.”',
          'The clear lungs and normal saturation do not fit that framework as well.',
        ],
        [
          '“Primary volume depletion is the best explanation for both the venous pressure and ECG.”',
          'Volume depletion alone does not explain the elevated neck veins and regional ischemic ECG changes.',
        ],
        [
          '“A vasodilator reaction after a nitrate dose is the main cause.”',
          'No nitrate has been administered, so that proposed causal sequence is unsupported.',
        ],
      ]
    ),
    q(
      c,
      7,
      'fluid-uncertainty',
      'A colleague recommends repeating fluid indefinitely because the lungs are clear. Which reasoning is most defensible?',
      'RV failure can produce congestion and may not improve with additional volume. If the team uses a cautious fluid challenge, its response and tolerance need prompt reassessment; clear lungs alone do not establish unlimited preload reserve.',
      ['Possible RV dysfunction; venous congestion; persistent low output.'],
      'Distinguish a monitored trial from a fixed assumption about volume need.',
      [
        [
          '“Any prescribed challenge needs a defined response and tolerance check; clear lungs do not prove ongoing benefit.”',
          'This recognizes both the possible benefit and the risk of worsening congestion.',
        ],
        [
          '“Clear lungs establish that additional fluid will improve output until blood pressure normalizes.”',
          'The right ventricle may not tolerate repeated loading.',
        ],
        [
          '“Prominent neck veins exclude any possible benefit from a cautious team-directed challenge.”',
          'They raise concern, but the decision requires integrated hemodynamic assessment.',
        ],
        [
          '“The troponin trend should determine the fluid volume rather than bedside findings.”',
          'Troponin does not measure fluid responsiveness or tolerance.',
        ],
      ]
    ),
    q(
      c,
      8,
      'recovery-judgment',
      'After support, Casey is more alert with BP 100/62. Which conclusion is best supported?',
      'The bedside response supports improved perfusion but does not establish reperfusion or eliminate recurrence risk. Continue the planned definitive coronary pathway and reassessment.',
      ['Alertness and pressure improved; ischemic concern persists.'],
      'Credit a physiologic improvement without inferring an unmeasured outcome.',
      [
        [
          '“Perfusion has improved, but the underlying coronary problem and recurrence risk still need definitive care.”',
          'This separates response to support from resolution of the cause.',
        ],
        [
          '“The pressure response makes an acute coronary occlusion unlikely.”',
          'Hemodynamic support can improve pressure despite an unresolved coronary lesion.',
        ],
        [
          '“A normal pulse now means the bradycardia was unrelated to the event.”',
          'An intermittent or treated rhythm can normalize while remaining relevant.',
        ],
        [
          '“Persistent nausea should outweigh the improved pressure and alertness when judging the circulatory response.”',
          'A symptom can persist despite partial improvement; the whole response needs reassessment.',
        ],
      ]
    ),
    q(
      c,
      9,
      'transfer-readiness',
      'Which transfer check most directly tests whether the current support is being maintained?',
      'Transfer readiness depends on current clinical stability and the ability to continue necessary support, not on a single better reading. Verify the actual response, equipment and team capability during movement.',
      ['Recent instability; specialist coronary transfer planned.'],
      'Evaluate whether the care system can sustain the achieved physiologic support.',
      [
        [
          '“Confirm current perfusion, ongoing support, monitoring and the receiving team’s capacity before movement.”',
          'An improved pressure may depend on active support. Verifying the actual physiology and the receiving team’s ability to continue that support helps prevent deterioration during movement.',
        ],
        [
          '“Use the improved pressure as clearance, then document the support after arrival.”',
          'Support and monitoring need to be planned before movement.',
        ],
        [
          '“Delay transfer until nausea is absent even if the specialist team recommends urgent coronary care.”',
          'A symptom-free threshold should not replace the treating team’s risk and benefit decision.',
        ],
        [
          '“Wait for a definitive troponin rise before transferring a patient with the ECG pattern.”',
          'Time-sensitive coronary decisions should not be gated by a delayed biomarker when other evidence directs care.',
        ],
      ]
    ),
    construct(
      c,
      10,
      'focused-support',
      'Build one focused support plan: follow RV-related perfusion, or detect a recurrent slow rhythm with poor output.',
      'The circulation can fail through different linked mechanisms. Select the focused problem, the reassessment that tests it and the contingency that follows a new failure, while maintaining the complete ACS care plan.',
      ['Possible RV dysfunction; earlier symptomatic bradycardia.'],
      'Construct a goal-specific plan in a complex coronary presentation.',
      [
        [
          [
            'Follow RV-related perfusion during prescribed circulatory support',
            'This addresses a chamber-related low-output concern.',
          ],
          [
            'Detect recurrent bradycardia associated with poor perfusion',
            'This addresses a rhythm-related contribution.',
          ],
          [
            'Use nitrate response to settle the cause of hypotension',
            'Current hypotension and recent tadalafil make that strategy inappropriate.',
          ],
          [
            'Use oxygen response as the main test of cardiac output',
            'Oxygenation and blood flow require separate assessment.',
          ],
        ],
        [
          [
            'Trend pressure, alertness, venous congestion and tolerance of ordered support',
            'An ischemic RV may deliver insufficient blood to the left heart while venous pressure rises. Pressure, mentation and congestion show the balance of flow benefit and intolerance during support.',
          ],
          [
            'Compare ECG changes with pulse, pressure and presyncope',
            'Bradycardia can reduce cardiac output when stroke volume cannot compensate. Matching the ECG to pulse, pressure and presyncope establishes the clinical effect of recurrence.',
          ],
          [
            'Use a clear lung exam alone to judge fluid benefit',
            'Fluid tolerance and responsiveness are not determined by that finding alone.',
          ],
          [
            'Use a displayed rate without checking the pulse',
            'Electrical rate alone cannot establish output.',
          ],
        ],
        [
          [
            'Escalate persistent low output or increasing congestion during support',
            'Increasing congestion with persistent low output suggests that the current RV support strategy is not meeting the circulation goal. Further treatment needs a revised hemodynamic assessment.',
          ],
          [
            'Activate the agreed bradycardia response for recurrent symptomatic slowing',
            'A recurrent slow rhythm with hypoperfusion indicates that ventricular rate may again be limiting output. The agreed bradycardia response should be activated promptly.',
          ],
          [
            'Repeat the same intervention until the pressure reaches the admission value',
            'The response and potential harms must guide changes.',
          ],
          [
            'Wait for the receiving team to assess any new deterioration after arrival',
            'A new acute change needs response during transfer preparation too.',
          ],
        ],
      ],
      [
        'RV ischemia can reduce left-sided filling, while bradycardia can further lower cardiac output. Either focused concern is relevant, but its reassessment must test the mechanism named in the plan.',
        'Pressure, cognition, venous congestion and support tolerance assess RV-related flow. ECG, pulse and symptom correlation assess a rate-related perfusion problem; a normal saturation does not settle either question.',
        'Persistent low output or increasing congestion challenges the RV support strategy. Recurrent slow rhythm with hypoperfusion challenges the rhythm strategy and requires the agreed bradycardia response.',
      ]
    ),
    construct(
      {
        ...c,
        updates: [
          ...c.updates.slice(0, 5),
          '14:30: The receiving team requests one focused safety handoff: preserve the nitrate/PDE5 constraint, or preserve the response to circulatory support. Build the matching verification and contingency.',
        ],
      },
      11,
      'handoff-safety',
      'Build a focused safety handoff about medication exposure or hemodynamic support.',
      'A handoff should preserve the information that changes the next treatment decision. The exact drug exposure and the current support response must not be replaced by a generic “stable” label.',
      ['Recent tadalafil; recent hypotension; active transfer plan.'],
      'Anticipate an avoidable discontinuity in the next team’s decisions.',
      [
        [
          [
            'Preserve the verified tadalafil exposure and nitrate safety concern',
            'This prevents a consequential medication-history gap.',
          ],
          [
            'Preserve the current circulatory support and response trajectory',
            'This prevents a hemodynamic continuity gap.',
          ],
          [
            'Use a generic “cardiac medications reviewed” statement',
            'That does not preserve the exposure that changes immediate safety.',
          ],
          [
            'Describe the patient as stable without reporting the support required',
            'Stability during support does not mean support is no longer needed.',
          ],
        ],
        [
          [
            'Verify the drug, last dose and its visibility in the receiving medication review',
            'The drug and actual last dose determine whether recent PDE5 exposure can amplify nitrate vasodilation. A generic medication-review label would lose that consequential information.',
          ],
          [
            'Verify latest pressure, perfusion and the support settings actually running',
            'The current pressure and organ findings describe the response to the support actually running. Device settings or an earlier normal value cannot establish present perfusion alone.',
          ],
          [
            'Use the pre-event medication list without confirming the new history',
            'The newly disclosed exposure needs explicit verification.',
          ],
          [
            'Use the first normal pressure as the transfer baseline',
            'The current supported state is the relevant transfer comparison.',
          ],
        ],
        [
          [
            'Clarify any proposed nitrate with the receiving clinician using the exposure and current pressure',
            'Recent tadalafil and current hypotension can make nitrate-related vasodilation dangerous. Clarifying a proposed dose protects against a preventable further pressure fall.',
          ],
          [
            'Report any support interruption or perfusion decline immediately during transfer',
            'Interrupting effective support can lower cardiac output or pressure during transfer. Any new perfusion decline needs immediate assessment rather than waiting for the next routine check.',
          ],
          [
            'Assume copied orders account for every newly disclosed medicine',
            'The discrepancy must be actively reconciled.',
          ],
          [
            'Defer handoff corrections until the next routine ward round',
            'The information can affect immediate treatment decisions.',
          ],
        ],
      ],
      [
        'Recent tadalafil can amplify nitrate-related vasodilation, while the current circulation may depend on active support. Losing either fact at handoff can change an immediate treatment decision.',
        'Drug name and last dose verify the medication constraint. Latest pressure, perfusion and actual support settings verify hemodynamic continuity; a generic stable label cannot replace either focused check.',
        'A proposed nitrate needs clarification against verified exposure and pressure. A support interruption or new low-flow pattern needs immediate circulatory reassessment during transfer.',
      ]
    ),
  ]
}

const respA: Course = {
  prefix: 'bloom-resp-v01',
  id: 'v01',
  label: 'Oxygenation and ventilation',
  patient: 'Jamie Noor, 69, admitted with a COPD exacerbation',
  handoff:
    'Jamie is usually alert and manages at home without oxygen. The current admission follows increased sputum and breathlessness. Initial treatment and controlled oxygen are prescribed. The agreed saturation target is 88–92%, with blood-gas reassessment and respiratory review.',
  updates: [
    '16:00: Jamie is alert, speaking in short sentences. SpO₂ is 91% on the prescribed controlled oxygen. The team reviews the difference between oxygenation and ventilation.',
    '16:10: The first arterial gas shows pH 7.34, PaCO₂ 52 mmHg and bicarbonate 28 mmol/L. Jamie remains alert. Bronchodilator treatment is underway and a repeat gas is planned.',
    '16:40: Jamie becomes drowsy and breaths are shallower. SpO₂ is 92% on unchanged oxygen. The nurse requests urgent respiratory assessment rather than waiting for the scheduled round.',
    '16:45: Repeat arterial gas is pH 7.26 with PaCO₂ 68 mmHg and bicarbonate 29 mmol/L. No opioid or sedative was given. Bilateral air entry is reduced without a new unilateral finding.',
    '17:10: The team has started NIV after assessing suitability. SpO₂ remains 91%, but Jamie is more alert and pH has risen to 7.30 as PaCO₂ falls to 60 mmHg.',
    '17:20: NIV continues under the respiratory team. Build a focused plan for ventilation response or NIV tolerance, with a contingency that fits that goal. Whole-patient monitoring and the prescribed oxygen target continue.',
  ],
  observations: [
    [
      'Prescribed oxygen target 88–92%; SpO₂ 91%.',
      'Work of breathing and alertness are being recorded.',
    ],
    [
      'Mild acidemia with elevated PaCO₂; baseline gas is unavailable.',
      'No assertion of chronic compensation has been confirmed.',
    ],
    [
      'New drowsiness and smaller breaths despite target-range SpO₂.',
      'A colleague suggests increasing oxygen to make the saturation normal.',
    ],
    [
      'PaCO₂ is rising while pH falls.',
      'Glucose 124 mg/dL; no new medication sedation.',
    ],
    [
      'Partial improvement in gas exchange and consciousness.',
      'Mask fit and patient tolerance require continued assessment.',
    ],
    [
      'Repeat gases, observation frequency and escalation are agreed with the team.',
      'Further deterioration may require a different airway or ventilatory strategy.',
    ],
  ],
}
function respAItems(c: Course): CaseItem[] {
  return [
    q(
      c,
      0,
      've',
      'At rounds, which statement correctly links tidal volume, respiratory rate and minute ventilation?',
      'Minute ventilation is tidal volume multiplied by breaths per minute. The air reaching gas-exchanging alveoli is less because each breath also moves dead-space gas.',
      ['Jamie’s respiratory depth and rate are both observed.'],
      'Recall the relationship before judging whether rapid breathing is effective.',
      [
        [
          '“Minute ventilation is tidal volume multiplied by respiratory rate.”',
          'This gives total air movement per minute, before accounting for dead space.',
        ],
        [
          '“Minute ventilation is tidal volume divided by respiratory rate.”',
          'Dividing does not calculate volume moved per minute.',
        ],
        [
          '“Minute ventilation is saturation multiplied by respiratory rate.”',
          'Saturation is not a measure of air volume.',
        ],
        [
          '“Minute ventilation is inspiratory pressure minus expiratory pressure.”',
          'That describes a pressure difference, not the volume moved per minute.',
        ],
      ]
    ),
    q(
      c,
      1,
      'co2-measure',
      'Which measure most directly helps the team assess carbon dioxide clearance?',
      'PaCO₂ reflects the balance between CO₂ production and effective alveolar ventilation. Pulse oximetry measures oxygenation, so an acceptable saturation cannot by itself establish adequate CO₂ clearance.',
      ['SpO₂ is within the agreed target.'],
      'Choose the measurement that answers the specific ventilation question.',
      [
        [
          '“Use PaCO₂ with pH and the clinical respiratory assessment.”',
          'This connects CO₂ clearance to its acid–base and bedside effects.',
        ],
        [
          '“Use the saturation trend as the main indicator of carbon dioxide removal.”',
          'Pulse oximetry estimates arterial oxygen saturation, not carbon dioxide clearance. Supplemental oxygen can maintain that value while inadequate alveolar ventilation allows PaCO₂ to rise.',
        ],
        [
          '“Use the respiratory rate without needing breath depth or a gas.”',
          'Fast shallow breaths can provide insufficient alveolar ventilation.',
        ],
        [
          '“Use PaO₂ because oxygen and carbon dioxide change in direct proportion.”',
          'Their relationship is not a fixed one-to-one correspondence.',
        ],
      ]
    ),
    q(
      c,
      2,
      'acidosis',
      'How should the team describe the first gas without assuming an unknown baseline?',
      'The low pH and raised PaCO₂ support a respiratory contribution to acidemia. The bicarbonate may reflect compensation, but one gas without a baseline cannot establish the full chronic history.',
      ['pH 7.34; PaCO₂ 52; bicarbonate 28.'],
      'Describe what the available gas establishes and what remains uncertain.',
      [
        [
          '“There is hypercapnia with mild acidemia; chronic compensation may contribute but the baseline is unknown.”',
          'This states the observed process and the limit on timing.',
        ],
        [
          '“The bicarbonate establishes fully compensated chronic hypercapnia.”',
          'The pH is acidemic and the baseline is unavailable.',
        ],
        [
          '“This is primarily metabolic acidosis because the pH is low.”',
          'The raised PaCO₂ provides a respiratory explanation; a low pH alone does not identify mechanism.',
        ],
        [
          '“This gas establishes that supplemental oxygen caused the hypercapnia.”',
          'Causation cannot be established from a single gas.',
        ],
      ]
    ),
    q(
      c,
      3,
      'shallow',
      'Why could faster but shallower breathing still allow PaCO₂ to rise?',
      'Dead-space ventilation consumes part of every breath. When tidal volume falls toward dead-space volume, less fresh gas reaches alveoli even if the total rate increases.',
      ['Depth and effective alveolar ventilation matter as well as rate.'],
      'Explain why a visible effort may fail to achieve gas exchange.',
      [
        [
          '“A greater share of each small breath may ventilate dead space rather than alveoli.”',
          'This explains reduced effective CO₂ clearance.',
        ],
        [
          '“A faster rate makes dead-space volume disappear.”',
          'Dead space remains and can take up a large proportion of shallow breaths.',
        ],
        [
          '“The faster rate should preserve CO₂ clearance even if the individual breaths become smaller.”',
          'Rate alone cannot establish effective alveolar ventilation.',
        ],
        [
          '“A high saturation means shallow breaths contain enough fresh oxygen to clear CO₂.”',
          'Oxygen content does not determine the effectiveness of CO₂ clearance.',
        ],
      ]
    ),
    q(
      c,
      4,
      'drowsy-action',
      'Jamie becomes drowsy with shallow breathing. Which response best fits the immediate problem?',
      'New drowsiness and reduced ventilation can signal hypercapnic failure even within an oxygen target. Support an urgent ABC assessment and blood-gas review, while oxygen and ventilatory support are adjusted by the team.',
      ['New drowsiness; shallow breathing; SpO₂ 92%.'],
      'Escalate clinical ventilatory deterioration without being reassured by saturation.',
      [
        [
          '“We need an immediate ventilation and airway assessment with a repeat gas; the saturation does not explain the drowsiness.”',
          'This addresses the change that could threaten ventilation and airway safety.',
        ],
        [
          '“We should increase oxygen first and judge alertness once saturation reaches 98%.”',
          'This substitutes an oxygenation target for assessment of ventilation.',
        ],
        [
          '“We should wait for the bronchodilator course to finish before repeating the gas.”',
          'The new clinical deterioration changes the timing of reassessment.',
        ],
        [
          '“We should first determine whether this is Jamie’s usual afternoon sleep pattern.”',
          'Baseline history can be obtained in parallel, but the observed breathing change needs prompt assessment.',
        ],
      ]
    ),
    q(
      c,
      5,
      'team-message',
      'Which update gives the respiratory team the most useful reason to reassess now?',
      'Describe the changed respiratory effort and cognition alongside oxygen delivery and prior gas. The contrast between adequate saturation and worsening ventilation is more useful than a generic “sleepy” label.',
      ['New reduced consciousness on unchanged controlled oxygen.'],
      'Communicate an apparently reassuring number together with the finding it does not measure.',
      [
        [
          '“New drowsiness and shallow breaths on unchanged oxygen; SpO₂ is 92%, but the earlier PaCO₂ was 52.”',
          'This identifies the ventilation concern and the oxygen context.',
        ],
        [
          '“The saturation is at the top of target, so I am concerned the oxygen device is not working.”',
          'The device may be working for oxygenation while ventilation worsens.',
        ],
        [
          '“Jamie remains breathless after treatment, with a history of COPD.”',
          'That omits the acute change in consciousness and breathing depth.',
        ],
        [
          '“The initial gas showed mild acidemia; the current saturation is acceptable.”',
          'That wording undercommunicates the new bedside deterioration.',
        ],
      ]
    ),
    q(
      c,
      6,
      'hypercapnia-framework',
      'Which explanation best integrates the repeat gas and bedside change?',
      'A rising PaCO₂ with falling pH indicates worsening ventilatory failure. The new drowsiness increases concern about reserve and airway safety; the team must assess suitable ventilatory support rather than simply alter oxygen flow.',
      ['PaCO₂ 52→68; pH 7.34→7.26; new drowsiness.'],
      'Integrate physiology and trajectory to identify the dominant current failure.',
      [
        [
          '“Acute worsening of alveolar ventilation is producing respiratory acidemia and reduced alertness.”',
          'This accounts for both the gas trend and the clinical change.',
        ],
        [
          '“An isolated oxygenation deficit best explains the gas despite the target-range saturation.”',
          'The main measured change is CO₂ retention and worsening acidemia.',
        ],
        [
          '“Stable chronic compensation best explains the gas because bicarbonate is elevated.”',
          'A deteriorating pH and PaCO₂ are not a stable compensated pattern.',
        ],
        [
          '“Medication sedation is the leading cause despite the documented medication record.”',
          'Medication effects stay in the differential, but the record and gas trend provide stronger direct evidence of ventilatory failure.',
        ],
      ]
    ),
    q(
      c,
      7,
      'niv-candidate',
      'Which question matters most before treating NIV as the appropriate next support?',
      'NIV requires suitability, cooperation, airway protection and a plan for failure. Drowsiness is a warning requiring expert assessment; choosing NIV must not delay a different airway strategy if the patient cannot be supported safely.',
      ['New drowsiness; acidotic hypercapnia despite initial treatment.'],
      'Weigh suitability and failure risk rather than selecting a device by diagnosis alone.',
      [
        [
          '“Can Jamie protect the airway and cooperate, and what is the escalation plan if NIV fails?”',
          'These are immediate safety and feasibility questions.',
        ],
        [
          '“Does the COPD label alone meet the criteria for NIV regardless of alertness?”',
          'The disease label cannot replace airway and suitability assessment.',
        ],
        [
          '“Can a normal saturation be achieved before considering any ventilatory device?”',
          'A normalized saturation is not a prerequisite or substitute for ventilation support.',
        ],
        [
          '“Should we settle the full infective-versus-noninfective trigger assessment before choosing ventilatory support?”',
          'Identifying the trigger matters, but the current airway, cooperation and failure plan must be assessed promptly while trigger evaluation proceeds in parallel.',
        ],
      ]
    ),
    q(
      c,
      8,
      'response',
      'The saturation is unchanged after NIV, but pH and alertness improve. How should that response be evaluated?',
      'Ventilation can improve without a higher saturation when oxygenation was already in target. The falling PaCO₂, rising pH and improved alertness support a beneficial response, while the remaining acidemia requires follow-up.',
      ['SpO₂ 91%; pH 7.26→7.30; PaCO₂ 68→60; more alert.'],
      'Evaluate the outcome the treatment was intended to change.',
      [
        [
          '“Ventilation is improving, with a partial gas and clinical response that still needs reassessment.”',
          'This interprets the relevant physiology without claiming full resolution.',
        ],
        [
          '“NIV has failed because saturation has not increased.”',
          'Saturation was already within target and is not the main ventilation endpoint.',
        ],
        [
          '“The falling PaCO₂ means the mask can be removed before the next review.”',
          'Support changes require the team’s assessment of sustained response and ongoing need.',
        ],
        [
          '“Improved alertness is sufficient to disregard the remaining acidemia.”',
          'The gas and clinical trajectory should continue to be assessed together.',
        ],
      ]
    ),
    q(
      c,
      9,
      'failure-warning',
      'Which new finding would most strongly challenge the plan to continue the current NIV approach unchanged?',
      'Worsening consciousness or inability to protect the airway can make the current approach unsafe. The team must reassess immediately rather than rely on the earlier partial response.',
      ['NIV response is incomplete; an escalation plan is in place.'],
      'Recognize when later evidence outweighs an earlier response.',
      [
        [
          '“Jamie is harder to rouse and cannot manage secretions.”',
          'This raises immediate airway and support-suitability concerns.',
        ],
        [
          '“SpO₂ remains 90% within the prescribed range.”',
          'That value alone does not demonstrate failure when it is in target.',
        ],
        [
          '“The mask leaves a mild pressure mark while alertness and gases improve.”',
          'Skin and fit need adjustment, but this is less immediately threatening than loss of airway safety.',
        ],
        [
          '“PaCO₂ remains above the laboratory reference range but continues to fall.”',
          'A high value requires follow-up; an improving trajectory does not by itself establish failure.',
        ],
      ]
    ),
    construct(
      c,
      10,
      'niv-plan',
      'Build one focused NIV plan: test ventilation response, or test whether the interface remains usable and tolerated.',
      'A support device must both improve ventilation and be usable safely. Choose a focused goal with its own reassessment and failure trigger; oxygen and airway observations remain part of care throughout.',
      ['Partial gas improvement; ongoing mask support.'],
      'Connect the selected support goal to evidence of benefit or failure.',
      [
        [
          [
            'Focus on the ventilatory response to prescribed NIV',
            'NIV can increase effective alveolar ventilation and reduce retained CO₂. Repeat gases and the bedside effort and alertness trend are needed to assess that response.',
          ],
          [
            'Focus on mask fit and tolerance that permit prescribed support',
            'Leak, poor synchrony or intolerance can reduce the ventilation delivered through the mask. Assessing the interface helps distinguish delivery failure from an inadequate physiologic response despite delivery.',
          ],
          [
            'Focus on achieving a room-air reference saturation before evaluating ventilation',
            'That target does not fit the current controlled-oxygen and ventilatory goals.',
          ],
          [
            'Focus on chronic inhaler technique before reviewing the acute response',
            'Long-term technique matters after the immediate support need is addressed.',
          ],
        ],
        [
          [
            'Compare repeat gas, breathing effort and alertness with the pretreatment state',
            'This directly tests the ventilation response.',
          ],
          [
            'Assess leak, synchrony, skin pressure and ability to tolerate the interface',
            'This directly tests whether the interface supports effective delivery.',
          ],
          [
            'Use the displayed respiratory rate to set the next effectiveness review before another gas',
            'A displayed rate does not establish tidal volume or gas exchange.',
          ],
          [
            'Use comfort alone to judge successful CO₂ clearance',
            'Comfort is relevant but does not establish ventilation.',
          ],
        ],
        [
          [
            'Escalate worsening pH, CO₂ or alertness despite support',
            'This is failure of the ventilation response goal.',
          ],
          [
            'Request prompt adjustment or alternative support if leak or intolerance prevents delivery',
            'This is failure of the interface delivery goal.',
          ],
          [
            'Postpone reassessment until the next routine ward round',
            'The active support requires an agreed timely reassessment.',
          ],
          [
            'Remove monitoring because the mask is visibly operating',
            'Operation of a device does not establish clinical safety or effectiveness.',
          ],
        ],
      ],
      [
        'NIV must improve alveolar ventilation and be deliverable through a tolerated interface. Better oxygen saturation alone does not establish CO₂ clearance, and a leaking or intolerable mask may prevent effective support.',
        'A repeat gas with effort and alertness tests ventilation. Leak, synchrony, skin and tolerance test interface delivery; checking a different device goal cannot establish that the selected problem has improved.',
        'Worsening acidemia, CO₂ or alertness indicates an inadequate ventilatory response. Leak or intolerance that prevents delivery requires prompt interface adjustment or an alternative support plan before respiratory reserve falls further.',
      ]
    ),
    construct(
      {
        ...c,
        updates: [
          ...c.updates.slice(0, 5),
          '17:35: A handover is due. Choose a focused continuity plan: preserve the blood-gas reassessment schedule, or preserve the airway-safety escalation plan.',
        ],
      },
      11,
      'continuity',
      'Build a focused handover plan for serial ventilation assessment or airway safety.',
      'A previous improvement is not a standing guarantee. The receiving nurse needs the next scheduled assessment and the findings that require action sooner, particularly if consciousness worsens.',
      ['Repeat gas and clinical escalation timing are documented.'],
      'Create continuity for the next decision rather than handing over a static label.',
      [
        [
          [
            'Preserve the serial blood-gas and ventilation assessment plan',
            'This protects the scheduled evaluation of the acute response.',
          ],
          [
            'Preserve the airway-safety and worsening-consciousness response plan',
            'This protects a time-critical contingency.',
          ],
          [
            'Lead with the COPD diagnosis without the current trajectory',
            'The diagnosis alone does not convey this episode’s support needs.',
          ],
          [
            'Lead with the latest saturation and omit the oxygen device',
            'Interpretation requires the oxygen and ventilatory context.',
          ],
        ],
        [
          [
            'Confirm the last gas, oxygen/support settings and next gas due time',
            'PaCO₂ and pH trends depend on the oxygen and support present when samples were taken. Accurate timing and settings allow the next clinician to judge response rather than compare unlike conditions.',
          ],
          [
            'Confirm current alertness, secretion management and who will respond to deterioration',
            'Reduced consciousness or secretion burden can make noninvasive support unsafe. Current alertness, airway function and an identified responder keep that risk visible across handover.',
          ],
          [
            'Compare saturation alone before and after the handover',
            'That does not assess the serial CO₂ or airway concern.',
          ],
          [
            'Use the first admission gas as the response baseline without later values',
            'The later trend is essential to the current assessment.',
          ],
        ],
        [
          [
            'Contact the team if reassessment is overdue or gases worsen',
            'A missed or worsening gas trend can conceal inadequate ventilation despite an acceptable saturation. Timely team review keeps the support plan linked to the actual response.',
          ],
          [
            'Summon immediate help for declining consciousness or loss of airway protection',
            'Reduced consciousness or inability to manage secretions can make the airway unsafe. That clinical change requires immediate help rather than waiting for a scheduled blood gas.',
          ],
          [
            'Wait for morning review if a new change develops after the handover',
            'A new acute change needs contemporaneous assessment.',
          ],
          [
            'Assume the device settings themselves define the next escalation',
            'Settings require interpretation with the patient’s clinical response.',
          ],
        ],
      ],
      [
        'CO₂ retention and loss of airway protection can worsen despite a previous partial response. The next nurse needs both a time-linked ventilation plan and an immediate response for a new airway-safety change.',
        'Gas timing and oxygen/support settings allow interpretation of serial ventilation. Alertness, secretions and response capability assess airway safety, which a scheduled laboratory check cannot guarantee.',
        'Overdue or worsening gas reassessment calls for team review of ventilation. Reduced consciousness or inability to protect the airway needs immediate help rather than waiting for the next sample.',
      ]
    ),
  ]
}

const respB: Course = {
  prefix: 'bloom-resp-v02',
  id: 'v02',
  label: 'A quieter chest',
  patient: 'Taylor Ames, 24, receiving emergency asthma treatment',
  handoff:
    'Taylor has asthma and a recent viral illness. On arrival, Taylor was alert with widespread wheeze, RR 30/min and peak flow 42% of personal best. Acute treatment has begun and the team is reassessing response.',
  updates: [
    '18:00: Taylor is speaking in short phrases with widespread wheeze. The emergency team reviews the baseline observations while treatment is underway.',
    '18:05: Taylor asks whether louder wheezing means the attack is worse. Air entry and work of breathing are being compared with the initial assessment.',
    '18:20: Wheeze is now quieter, but Taylor is exhausted and can say only one or two words. Air entry is markedly reduced. The nurse requests immediate senior reassessment.',
    '18:24: RR falls from 34 to 20/min, with shallow effort and increasing drowsiness. On prescribed oxygen, SpO₂ is 95%. PaCO₂ has risen from 31 to 44 mmHg.',
    '18:35: Senior and critical-care teams are treating Taylor. After further care, speech improves and air entry increases, but fatigue and a low peak flow remain.',
    '18:40: Build one focused plan for airflow response or for fatigue and airway risk. Further treatment and airway decisions remain team-directed.',
  ],
  observations: [
    [
      'Peak flow 42% of personal best; RR 30/min.',
      'Oxygen and acute medicines are prescribed by the team.',
    ],
    [
      'Wheeze intensity changes with both airway narrowing and airflow.',
      'No sign of recovery should be interpreted in isolation.',
    ],
    [
      'Less wheeze with less air movement, not improved speech.',
      'RR 34/min and marked accessory-muscle use.',
    ],
    [
      'Shallower breaths; drowsiness; PaCO₂ no longer low.',
      'No sedative or opioid has been administered.',
    ],
    [
      'Speech and air entry improve after care.',
      'Peak flow remains below the agreed recovery goal.',
    ],
    [
      'Serial speech, effort, air entry and objective response are required.',
      'The team has an explicit escalation plan for renewed exhaustion.',
    ],
  ],
}
function respBItems(c: Course): CaseItem[] {
  return [
    q(
      c,
      0,
      'wheeze',
      'During rounds, which description of wheeze is accurate?',
      'Wheeze is generated by airflow through narrowed airways. If airflow becomes critically low, the sound may fade even while obstruction and respiratory failure worsen.',
      ['Wheeze is assessed with air entry and work of breathing.'],
      'Recall how a sound is produced before using it as a severity marker.',
      [
        [
          '“Wheeze requires moving air through narrowed airways.”',
          'This explains why a quieter chest can have more than one meaning.',
        ],
        [
          '“Wheeze volume directly measures the degree of bronchial narrowing.”',
          'The volume also depends on the amount of airflow.',
        ],
        [
          '“Wheeze is mainly the sound of fluid crossing the alveolar membrane.”',
          'That mechanism does not describe the usual wheeze of airway narrowing.',
        ],
        [
          '“Wheeze indicates the presence of carbon dioxide in the exhaled air.”',
          'The sound does not measure CO₂ concentration.',
        ],
      ]
    ),
    q(
      c,
      1,
      'peak-flow',
      'What does the peak-flow result add to the bedside assessment?',
      'Peak expiratory flow provides an effort-dependent measure of expiratory airflow. Comparison with personal best helps interpret obstruction, but an exhausted patient should not have urgent care delayed by repeated forced attempts.',
      ['Peak flow is 42% of personal best.'],
      'Use an objective airflow measure with awareness of its limits.',
      [
        [
          '“It compares current expiratory airflow with Taylor’s usual best.”',
          'This gives a relevant individualized airflow comparison.',
        ],
        [
          '“It measures alveolar oxygen transfer directly.”',
          'Peak flow does not measure diffusion or oxygenation.',
        ],
        [
          '“It estimates the PaCO₂ without requiring a blood sample.”',
          'Peak flow measures expiratory airflow and depends on effort. It does not measure arterial CO₂, which may rise as respiratory muscle reserve fails.',
        ],
        [
          '“It distinguishes asthma from every alternative cause of dyspnea.”',
          'Reduced peak flow supports airflow limitation but does not identify every cause of dyspnea. The history, examination and indicated investigations remain necessary to assess alternatives.',
        ],
      ]
    ),
    q(
      c,
      2,
      'quieter-meaning',
      'How should the team explain a quieter wheeze?',
      'A quieter wheeze can reflect improved airway caliber or reduced airflow through severe obstruction. Speech, air entry, effort and objective response determine which interpretation fits.',
      ['Wheeze intensity changes with the amount of air moving.'],
      'Interpret a change through the supporting clinical findings.',
      [
        [
          '“We need to know whether air entry and breathing effort are improving with it.”',
          'This distinguishes recovery from critically reduced airflow.',
        ],
        [
          '“A quieter wheeze moves us toward recovery unless saturation falls.”',
          'Ventilatory deterioration can precede a clear saturation decline.',
        ],
        [
          '“The sound is too subjective to contribute to reassessment.”',
          'It is useful when interpreted alongside the rest of the examination.',
        ],
        [
          '“A quieter wheeze mainly indicates that airway secretions have cleared.”',
          'That is one possible contributor but does not establish the overall direction.',
        ],
      ]
    ),
    q(
      c,
      3,
      'co2-pattern',
      'Why can a normal-range PaCO₂ be concerning during a severe asthma attack?',
      'Severe distress often initially produces low PaCO₂ through increased ventilation. A rise toward normal alongside exhaustion can indicate declining alveolar ventilation rather than recovery.',
      ['The meaning of PaCO₂ depends on its trajectory and breathing effort.'],
      'Interpret a reference-range value within the illness context.',
      [
        [
          '“If effort is failing, a rise from low toward normal can signal reduced ventilation.”',
          'The direction and bedside change determine the concern.',
        ],
        [
          '“A normal value confirms that respiratory muscle reserve is intact.”',
          'The same value can occur during deterioration after earlier hyperventilation.',
        ],
        [
          '“A normal value excludes substantial airway obstruction.”',
          'CO₂ is not a direct measure of airway caliber.',
        ],
        [
          '“A normal value primarily means the oxygen prescription is too high.”',
          'The ventilation trend cannot be reduced to oxygen flow alone.',
        ],
      ]
    ),
    q(
      c,
      4,
      'urgent-change',
      'Which description should lead the immediate escalation now?',
      'Reduced air entry, speech limitation and exhaustion indicate a potentially life-threatening deterioration even though the chest is quieter. Describe the combined findings and support immediate senior/critical-care assessment.',
      ['Quieter chest; markedly reduced air entry; one- or two-word speech.'],
      'Escalate the deterioration hidden behind an apparently improved symptom.',
      [
        [
          '“Air entry and speech are worsening despite less wheeze; Taylor is becoming exhausted.”',
          'This describes reduced ventilation reserve rather than improvement.',
        ],
        [
          '“Wheeze is less audible, but we have not yet repeated the full inhaler history.”',
          'That history matters later; it does not convey the immediate clinical threat.',
        ],
        [
          '“The respiratory rate is high, which may mainly reflect anxiety during treatment.”',
          'Anxiety does not explain away the reduced air entry and speech.',
        ],
        [
          '“The oxygen saturation should decide whether this quieter chest needs urgent review.”',
          'The other signs already justify immediate reassessment.',
        ],
      ]
    ),
    q(
      c,
      5,
      'next-support',
      'While senior help is arriving, which plan best fits the acute change?',
      'Continue the prescribed emergency treatment and close ABC assessment while preparing the equipment and team support needed for deterioration. Do not make repeated peak-flow attempts a prerequisite for escalation.',
      ['Exhaustion and severely reduced air movement.'],
      'Coordinate treatment and rescue preparation in parallel.',
      [
        [
          '“Continue prescribed acute care, reassess airway and ventilation, and prepare for the team’s escalation.”',
          'This supports current treatment and the possibility of failure.',
        ],
        [
          '“Repeat several peak-flow efforts before deciding whether the attack is worsening.”',
          'A forced measurement should not delay action in an exhausted patient.',
        ],
        [
          '“Change to routine inhaler teaching because less wheeze suggests the acute phase is ending.”',
          'The clinical pattern does not indicate recovery.',
        ],
        [
          '“Treat the tachypnea as anxiety until a gas confirms respiratory failure.”',
          'The bedside deterioration warrants action before a test completes.',
        ],
      ]
    ),
    q(
      c,
      6,
      'fatigue-framework',
      'Which explanation best integrates the falling rate, shallow effort and rising PaCO₂?',
      'The loss of respiratory effort with worsening consciousness and a rising PaCO₂ supports failing ventilation from fatigue. A rate moving toward a reference range is not recovery when depth and alertness worsen.',
      ['RR 34→20; PaCO₂ 31→44; increasing drowsiness.'],
      'Analyze the direction of change across several related observations.',
      [
        [
          '“Respiratory fatigue is reducing effective alveolar ventilation.”',
          'This explains the shallow effort, CO₂ rise and drowsiness together.',
        ],
        [
          '“Bronchodilation has normalized the respiratory pattern.”',
          'That interpretation conflicts with reduced air entry and worsening alertness.',
        ],
        [
          '“A primary panic episode is resolving as the rate falls.”',
          'It does not adequately explain the linked loss of effort and drowsiness.',
        ],
        [
          '“The main problem is persistent oxygenation failure despite otherwise adequate ventilation.”',
          'The CO₂ and effort trend points to ventilation failure even with supported saturation.',
        ],
      ]
    ),
    q(
      c,
      7,
      'priority',
      'The saturation is 95% on oxygen. Which question has the highest immediate priority?',
      'Supplemental oxygen can maintain saturation while ventilation and airway safety deteriorate. The immediate team question is whether Taylor can sustain breathing and protect the airway, alongside continued treatment of obstruction.',
      ['Drowsiness; shallow effort; oxygen-supported saturation.'],
      'Prioritize the failure that the displayed saturation does not assess.',
      [
        [
          '“Can Taylor sustain ventilation and protect the airway with the current support?”',
          'This addresses the potential impending respiratory collapse.',
        ],
        [
          '“Would a higher saturation target improve peak flow?”',
          'An oxygen target does not directly reverse airflow obstruction or fatigue.',
        ],
        [
          '“Should we complete the bronchodilator-response comparison before deciding whether fatigue threatens the airway?”',
          'Airflow response is important, but new drowsiness and failing effort require immediate airway and ventilation assessment without waiting for that comparison.',
        ],
        [
          '“Should the current PaCO₂ be accepted because it is within the laboratory range?”',
          'The trend and clinical deterioration outweigh isolated reference-range reassurance.',
        ],
      ]
    ),
    q(
      c,
      8,
      'partial-recovery',
      'Speech and air entry improve, but fatigue and low peak flow remain. Which assessment is most defensible?',
      'Improved speech and airflow are useful response signals, but residual obstruction and fatigue still carry risk. The team should judge sustained recovery using multiple observations rather than the disappearance of one symptom.',
      ['Improved speech; persistent fatigue and low peak flow.'],
      'Evaluate recovery as a trajectory with remaining risk.',
      [
        [
          '“There is a partial clinical response, with continuing obstruction and limited reserve.”',
          'This recognizes improvement without treating it as complete recovery.',
        ],
        [
          '“The clearer speech is sufficient evidence that the airway risk has passed.”',
          'Speech is useful but does not establish sustained respiratory reserve.',
        ],
        [
          '“The residual low peak flow should outweigh improved speech and air entry when judging the whole response.”',
          'The improvement in other domains still matters and should inform reassessment.',
        ],
        [
          '“Fatigue after treatment is best regarded as an expected symptom without clinical significance.”',
          'Fatigue in this context can indicate limited ventilatory reserve.',
        ],
      ]
    ),
    q(
      c,
      9,
      'critique',
      'Which challenge best tests a proposal to reduce monitoring after this initial improvement?',
      'A safer transition requires sustained improvement in airflow, effort, speech and alertness, with a clear rescue plan. A single better observation should not erase the preceding exhaustion pattern.',
      ['Recent life-threatening deterioration; response remains incomplete.'],
      'Evaluate a de-escalation plan against the unresolved physiologic risk.',
      [
        [
          '“What sustained airflow and effort response supports less monitoring, given the recent drowsiness?”',
          'This asks for evidence relevant to the unresolved risk.',
        ],
        [
          '“Could we use the highest saturation reached as the main recovery criterion?”',
          'That value may reflect oxygen support rather than resolution of obstruction or fatigue.',
        ],
        [
          '“Can we defer all reassessment until the next bronchodilator dose is due?”',
          'Active recovery after severe deterioration requires an agreed timely reassessment.',
        ],
        [
          '“Should the absence of chest pain be enough to reduce the observation level?”',
          'Chest pain does not measure the main respiratory threat.',
        ],
      ]
    ),
    construct(
      c,
      10,
      'response-plan',
      'Build one focused plan: follow airflow recovery, or watch for renewed fatigue and airway risk.',
      'Airflow recovery and ventilatory reserve are linked but require different focused checks. Choose the goal, the observation that tests it and a corresponding escalation trigger.',
      ['Recent severe obstruction and fatigue; partial improvement.'],
      'Create a focused reassessment plan after a high-risk response.',
      [
        [
          [
            'Focus on airflow recovery during prescribed acute treatment',
            'Bronchial narrowing reduces expiratory airflow and increases breathing work. Serial air entry, speech and safe airflow measures help show whether acute treatment is reducing that obstruction.',
          ],
          [
            'Focus on renewed fatigue or loss of airway safety',
            'Fatigued respiratory muscles may no longer maintain alveolar ventilation. Falling alertness or effort can therefore require urgent airway assessment even if oxygen maintains saturation.',
          ],
          [
            'Focus on long-term trigger avoidance before reassessing current response',
            'Prevention teaching should follow stabilization of the acute episode.',
          ],
          [
            'Focus on wheeze loudness as the principal severity measure',
            'Sound intensity alone can move in either direction as airflow changes.',
          ],
        ],
        [
          [
            'Compare air entry, speech and safe objective airflow measurements',
            'Improved air entry, longer speech and reliable airflow measurements support reduced obstruction. A quieter wheeze without those improvements could instead indicate too little airflow.',
          ],
          [
            'Trend alertness, effort, breathing depth and gases as indicated',
            'Breathing depth, effort and alertness show whether the patient can sustain ventilation; indicated gases add CO₂ and pH evidence. A normal-range rate can conceal failing effort.',
          ],
          [
            'Use a quieter wheeze without checking air movement',
            'A quiet chest can indicate very low airflow.',
          ],
          [
            'Use a normal-range rate without checking depth or consciousness',
            'A rate moving toward the reference range can accompany shallower failing effort. Breathing depth and consciousness distinguish fatigue from a genuinely improving respiratory pattern.',
          ],
        ],
        [
          [
            'Escalate persistent severe obstruction or declining airflow despite treatment',
            'Persistent or worsening obstruction can leave the patient unable to sustain ventilation. Declining airflow despite acute treatment needs prompt review of the treatment and support strategy.',
          ],
          [
            'Summon immediate senior help for drowsiness, failing effort or inability to protect the airway',
            'Drowsiness or failing respiratory effort signals limited ventilatory reserve and possible loss of airway protection. Senior help is needed even if oxygen is maintaining saturation.',
          ],
          [
            'Wait for desaturation before escalating a new change',
            'Oxygen may mask the early saturation consequence of failing ventilation.',
          ],
          [
            'Repeat forced peak flow until a personal-best value is obtained',
            'Repeated effort can be unsafe and does not replace clinical escalation.',
          ],
        ],
      ],
      [
        'Airway narrowing restricts expiratory flow, while fatigue can reduce the effort needed to maintain alveolar ventilation. Those linked problems require distinct focused reassessments after this severe episode.',
        'Air entry, speech and safe objective airflow measurements assess obstruction. Alertness, depth, effort and indicated gases assess reserve; a quiet wheeze or normal-range rate can conceal deterioration.',
        'Declining airflow despite treatment requires urgent reassessment of obstruction. Drowsiness or failing effort threatens ventilation and airway safety, requiring immediate senior support even if oxygen maintains saturation.',
      ]
    ),
    construct(
      {
        ...c,
        updates: [
          ...c.updates.slice(0, 5),
          '18:50: The next nurse asks for a focused continuity plan: preserve evidence of the airflow response, or preserve the warning pattern for renewed fatigue.',
        ],
      },
      11,
      'handover-plan',
      'Build a focused handover plan for airflow trajectory or the fatigue warning pattern.',
      'The receiving team needs the direction of response and the earlier danger signs. A generic “asthma improved” label loses the information needed to recognize a relapse.',
      ['Earlier drowsiness and CO₂ rise; later partial recovery.'],
      'Preserve a useful comparison and an actionable contingency.',
      [
        [
          [
            'Preserve the airflow and speech trajectory across treatment',
            'This supports comparison at the next reassessment.',
          ],
          [
            'Preserve the prior fatigue and consciousness warning pattern',
            'This supports early recognition of renewed failure.',
          ],
          [
            'Lead the recovery handoff with the oxygenation response rather than the airflow trajectory',
            'That omits the main airflow and ventilation trajectory.',
          ],
          [
            'Use the admission peak flow as the main description of current severity',
            'A static earlier value misses the subsequent deterioration and response.',
          ],
        ],
        [
          [
            'Confirm the latest air entry, speech and reliable airflow result against earlier values',
            'Comparing air entry, speech and a reliable airflow result preserves the direction of obstruction. It prevents a quiet wheeze from being mistaken for improvement when air movement is falling.',
          ],
          [
            'Confirm current alertness and the earlier effort/CO₂ changes that prompted escalation',
            'The earlier CO₂ rise with shallow effort and drowsiness was a warning of failing ventilation. Preserving that pattern helps the next nurse recognize a clinically important recurrence.',
          ],
          [
            'Check the inhaler brand without reviewing treatment timing',
            'The handover needs the acute response rather than brand identity alone.',
          ],
          [
            'Check the respiratory rate without the oxygen or clinical context',
            'An isolated rate cannot communicate the prior danger pattern.',
          ],
        ],
        [
          [
            'Request review for renewed speech limitation or falling air entry',
            'Renewed speech limitation or falling air entry can indicate worsening obstruction. Prompt reassessment is needed before a visible saturation decline becomes the trigger.',
          ],
          [
            'Activate immediate reassessment for reduced alertness or failing effort',
            'Declining consciousness or effort can mark renewed ventilatory failure after partial improvement. Immediate reassessment is needed because a supported saturation may remain reassuring until later.',
          ],
          [
            'Defer a new deterioration until the next routine gas measurement',
            'Clinical worsening can require action before scheduled testing.',
          ],
          [
            'Use a single improved symptom to cancel the escalation plan',
            'Partial recovery does not eliminate relapse risk.',
          ],
        ],
      ],
      [
        'A relapse may first appear as falling airflow or as renewed fatigue. The handover must preserve the earlier trajectory so the receiving nurse can recognize a meaningful change rather than rely on a static asthma label.',
        'Current air entry, speech and reliable airflow values provide an obstruction comparison. The earlier CO₂, effort and alertness pattern provides a separate warning baseline for failing ventilation.',
        'New speech limitation or reduced air entry requires earlier airflow review. Declining consciousness or effort requires immediate assessment of ventilatory reserve and airway safety, regardless of a supported saturation.',
      ]
    ),
  ]
}

const fluidA: Course = {
  prefix: 'bloom-fluid-v01',
  id: 'v01',
  label: 'Losses and limited fluid tolerance',
  patient: 'Sam Ellis, 73, admitted after vomiting and diarrhea',
  handoff:
    'Sam has had poor intake and large gastrointestinal losses for two days. Baseline creatinine is 1.0 mg/dL. Sam also has heart failure and takes a diuretic. The team is assessing fluid needs and tolerance together rather than using a fixed replacement plan.',
  updates: [
    '07:00: Sam is alert and resting. BP is 118/72, HR 92/min and urine output has been lower than usual. The team reviews the intake, loss and weight history.',
    '07:10: Sam reports thirst and dizziness when standing earlier. Creatinine is 1.5 mg/dL, and current urine output is 20 mL/hour. Lungs are clear at this assessment.',
    '07:30: BP is now 92/58 with HR 112/min, cool hands and slower responses. The team has been called and is arranging a prescribed cautious fluid challenge with close reassessment.',
    '07:40: After the prescribed challenge, BP rises to 104/64 and Sam is more alert. Urine output remains low. The team considers whether another challenge would help.',
    '08:00: During further team-directed care, Sam becomes more breathless, new basal crackles appear and oxygen requirement rises. BP is 106/66, but the perfusion and respiratory response are not yet back to baseline.',
    '08:10: The clinician is reassessing the balance of low flow and congestion. Build one focused plan for ongoing losses or for fluid intolerance. Further fluid or medication decisions require the treating team’s assessment.',
  ],
  observations: [
    [
      'Two days of vomiting, diarrhea and poor intake.',
      'Heart failure and diuretic exposure affect replacement decisions.',
    ],
    [
      'Creatinine 1.0→1.5 mg/dL; low output; postural symptoms.',
      'No current pulmonary crackles.',
    ],
    [
      'New hypotension with altered responsiveness.',
      'Measured losses and current respiratory baseline are documented.',
    ],
    [
      'Pressure and alertness improve after the trial.',
      'Low urine output is not yet explained by response alone.',
    ],
    [
      'New respiratory signs appear during fluid treatment.',
      'A higher pressure does not establish a favorable overall response.',
    ],
    [
      'Ongoing gastrointestinal losses and possible congestion coexist.',
      'Monitoring must test both the chosen goal and potential harm.',
    ],
  ],
}
function fluidAItems(c: Course): CaseItem[] {
  return [
    q(
      c,
      0,
      'balance',
      'Which fluid-balance detail should the team include as an ongoing loss?',
      'Gastrointestinal output removes water and electrolytes in addition to usual maintenance losses. Replacement needs depend on measured or estimated volume, composition and ongoing clinical reassessment.',
      ['Vomiting and diarrhea continue.'],
      'Distinguish maintenance requirements from abnormal ongoing losses.',
      [
        [
          '“We need the volume and trend of vomit and stool as well as intake.”',
          'These are ongoing abnormal losses that can change replacement needs.',
        ],
        [
          '“We can use oral intake as the complete daily balance.”',
          'That omits IV intake, urine and gastrointestinal losses.',
        ],
        [
          '“The current creatinine can substitute for measuring the losses.”',
          'Creatinine helps assess kidney function, not the volume or composition of ongoing losses.',
        ],
        [
          '“The fluid prescription tells us the actual amount received.”',
          'Prescribed and delivered volumes may differ and must be reconciled.',
        ],
      ]
    ),
    q(
      c,
      1,
      'kidney-baseline',
      'Which comparison best establishes whether the creatinine of 1.5 mg/dL is an acute kidney-function change for Sam?',
      'Kidney injury assessment requires change from an appropriate baseline and the urine trajectory. A value that appears modest can represent a substantial acute change for that person.',
      ['Usual creatinine 1.0 mg/dL.'],
      'Use an individual baseline rather than an isolated reference-range judgment.',
      [
        [
          '“Compare it with Sam’s usual 1.0 mg/dL and the timing of the rise.”',
          'This identifies the acute change in context.',
        ],
        [
          '“Compare it with the upper laboratory reference limit before giving the prior individual value much weight.”',
          'The reference interval does not establish an individual acute change. Sam’s usual value and the timing of the rise supply that comparison.',
        ],
        [
          '“Use the diuretic-related urine change as the main comparison for deciding whether kidney function changed.”',
          'Diuretics can affect output, but the biochemical change still needs comparison with a reliable individual baseline and its timing.',
        ],
        [
          '“Use a prior illness-related peak creatinine as the baseline rather than the usual stable result.”',
          'A previous illness peak may misrepresent usual kidney function and obscure the size of the present acute change.',
        ],
      ]
    ),
    q(
      c,
      2,
      'mechanism',
      'Which explanation best connects the losses, dizziness and low urine output?',
      'Loss of circulating volume can reduce venous return and kidney perfusion. Compensatory vasoconstriction may preserve resting pressure early, so normal initial pressure does not exclude a clinically important deficit.',
      ['Ongoing losses; postural symptoms; low urine output.'],
      'Connect volume loss to organ perfusion without using one sign as proof.',
      [
        [
          '“Reduced circulating volume may be lowering venous return and renal perfusion.”',
          'This links the history and the observed organ response.',
        ],
        [
          '“The kidneys are retaining fluid, so the intravascular compartment must be expanded.”',
          'Low urine output can reflect reduced renal perfusion rather than excess circulating volume.',
        ],
        [
          '“A normal resting pressure makes volume loss an unlikely contributor.”',
          'Early compensatory responses can maintain a resting pressure.',
        ],
        [
          '“The diuretic history establishes intrinsic kidney injury rather than a perfusion problem.”',
          'Medication exposure matters but does not establish the mechanism by itself.',
        ],
      ]
    ),
    q(
      c,
      3,
      'two-questions',
      'How should the heart-failure history change the fluid discussion?',
      'A patient may have a plausible volume deficit and limited tolerance of replacement. Fluid responsiveness asks whether flow may improve; tolerance asks whether treatment causes congestion or respiratory harm.',
      ['Gastrointestinal losses coexist with cardiac impairment.'],
      'Separate potential benefit from the ability to tolerate an intervention.',
      [
        [
          '“We need evidence of both a perfusion benefit and tolerance of the replacement.”',
          'This considers the deficit and the risk of congestion together.',
        ],
        [
          '“Heart failure means volume replacement cannot ever be considered.”',
          'The decision requires current assessment and individualized treatment.',
        ],
        [
          '“Clear lungs establish enough reserve to replace all estimated losses rapidly.”',
          'A clear baseline does not guarantee tolerance of rapid loading.',
        ],
        [
          '“A rise in blood pressure is sufficient proof that further fluid is safe.”',
          'Pressure response does not alone establish respiratory tolerance or sustained benefit.',
        ],
      ]
    ),
    q(
      c,
      4,
      'prepare-trial',
      'Before the prescribed challenge begins, what should the nurse clarify with the team?',
      'A fluid trial is most informative when the expected benefit, dose/rate, reassessment time and stopping signs are explicit. This allows benefit and harm to be compared rather than continuing by habit.',
      ['New hypoperfusion; heart failure; cautious trial planned.'],
      'Define an evaluable intervention before giving it.',
      [
        [
          '“What perfusion goal, reassessment time and congestion signs will guide this trial?”',
          'This makes the trial interpretable and safer.',
        ],
        [
          '“Should urine output alone determine every subsequent fluid dose?”',
          'Output can lag and has several causes; it cannot be the only endpoint.',
        ],
        [
          '“Can we replace the full two-day estimate before assessing response?”',
          'That approach ignores current tolerance and the purpose of a cautious trial.',
        ],
        [
          '“Should return to the admission pressure determine whether the next challenge is needed?”',
          'A pressure target alone misses organ response and treatment harm.',
        ],
      ]
    ),
    q(
      c,
      5,
      'bedside-priority',
      'Which bedside update best conveys why the current change needs action now?',
      'A falling pressure with altered responsiveness and cool extremities indicates impaired perfusion. Include the ongoing losses and heart-failure history so the team can tailor treatment rather than assume a universal fluid need.',
      ['BP 92/58; slower responses; cool hands; ongoing losses.'],
      'Describe current instability together with a treatment constraint.',
      [
        [
          '“New hypotension and slower responses follow ongoing GI losses; heart failure limits how we assess replacement.”',
          'This communicates urgency and the reason for individualized resuscitation.',
        ],
        [
          '“Creatinine is above baseline, so the main priority is the next laboratory panel.”',
          'The current clinical perfusion change requires assessment before a later panel.',
        ],
        [
          '“The patient is dizzy and has a history of diuretic use.”',
          'That description omits the new objective deterioration.',
        ],
        [
          '“The lungs were clear earlier, so fluid tolerance is established.”',
          'An earlier examination cannot establish tolerance of the treatment now being planned.',
        ],
      ]
    ),
    q(
      c,
      6,
      'response-analysis',
      'What does the first challenge establish, and what does it leave uncertain?',
      'Improved pressure and alertness support a perfusion benefit from that intervention. They do not prove that another challenge will help, exclude kidney injury or establish unlimited tolerance.',
      ['Pressure and mentation improve; urine output remains low.'],
      'Separate an observed response from an extrapolation about the next intervention.',
      [
        [
          '“There was a perfusion response, but the benefit and tolerance of another dose remain uncertain.”',
          'This uses the trial as evidence without overextending it.',
        ],
        [
          '“The response confirms that every remaining problem is due to simple volume loss.”',
          'Other mechanisms and evolving kidney injury remain possible.',
        ],
        [
          '“Persistent oliguria means the challenge had no physiologic effect.”',
          'The pressure and cognition changes are real partial response signals.',
        ],
        [
          '“The pressure response favors another dose before reassessing respiratory tolerance.”',
          'Benefit and harm can coexist, particularly with cardiac impairment.',
        ],
      ]
    ),
    q(
      c,
      7,
      'oliguria',
      'Which explanation should guide discussion of the persistent low urine output?',
      'Urine output can remain low after an initial perfusion response, and obstruction or intrinsic kidney injury may contribute. Confirm measurement and reassess the patient rather than treating low output as an automatic fluid instruction.',
      ['Output remains low after pressure improves.'],
      'Reopen the differential when a desired organ response is incomplete.',
      [
        [
          '“We should verify the output and reassess perfusion, obstruction and kidney injury before assuming another fluid need.”',
          'This identifies consequential alternatives without abandoning the volume-loss concern.',
        ],
        [
          '“A low output after treatment establishes obstruction as the leading cause.”',
          'Obstruction is one possibility that requires assessment, not a conclusion from output alone.',
        ],
        [
          '“The improved pressure excludes kidney injury as a contributor.”',
          'Kidney injury can persist despite an improved pressure.',
        ],
        [
          '“Oliguria is a direct measure of fluid responsiveness.”',
          'Urine output alone does not predict whether another fluid dose will improve flow.',
        ],
      ]
    ),
    q(
      c,
      8,
      'new-harm',
      'How should the team judge the new breathlessness, crackles and oxygen requirement?',
      'These findings raise concern for fluid intolerance or another new respiratory complication. The higher pressure does not cancel the new harm signal; urgent reassessment of the current infusion and cause is needed.',
      ['New respiratory change during fluid treatment.'],
      'Evaluate an intervention through both desired and adverse outcomes.',
      [
        [
          '“The pressure improved, but the new respiratory pattern may represent intolerance and changes the next fluid decision.”',
          'This weighs benefit against a possible treatment-related harm.',
        ],
        [
          '“The pressure response remains the main endpoint, so the respiratory change is secondary.”',
          'A new breathing problem can be immediately consequential.',
        ],
        [
          '“Crackles confirm the original volume-loss assessment was incorrect.”',
          'A deficit and later intolerance can coexist; the new finding does not erase earlier evidence.',
        ],
        [
          '“The oxygen requirement establishes pneumonia as the alternative cause.”',
          'It requires investigation but does not establish a specific respiratory diagnosis.',
        ],
      ]
    ),
    q(
      c,
      9,
      'challenge-repeat',
      'A repeat challenge is proposed from the earlier order. Which challenge is most useful?',
      'The patient’s current response differs from the context of the earlier order. State the new respiratory findings and ask the prescriber to reassess the balance of perfusion benefit and congestion risk before proceeding.',
      ['New crackles and oxygen need; earlier trial had partial benefit.'],
      'Use new evidence to revisit a previously reasonable plan.',
      [
        [
          '“Before another dose, can we review the new crackles and oxygen need against the remaining perfusion problem?”',
          'This presents the changed risk and asks for an individualized decision.',
        ],
        [
          '“Can we repeat it because the first dose improved the pressure?”',
          'That extrapolates earlier benefit without addressing current intolerance.',
        ],
        [
          '“Can we give a diuretic now solely because crackles appeared?”',
          'The cause, perfusion and treatment balance need assessment rather than an automatic reversal.',
        ],
        [
          '“Can we wait for creatinine to improve before discussing the respiratory change?”',
          'The new breathing problem requires current review.',
        ],
      ]
    ),
    construct(
      c,
      10,
      'balance-plan',
      'Build one focused plan for ongoing GI losses or for possible fluid intolerance.',
      'Both problems can coexist. A focused replacement plan needs the actual loss trend; a tolerance plan needs the respiratory and congestion response. Match the reassessment and escalation to the selected concern.',
      ['Continuing losses; new respiratory findings during replacement.'],
      'Construct an individualized plan that tests a benefit or harm hypothesis.',
      [
        [
          [
            'Focus on defining ongoing losses for the prescriber’s replacement plan',
            'This improves the estimate of the continuing deficit.',
          ],
          [
            'Focus on possible fluid intolerance during treatment',
            'New crackles and increasing oxygen need during replacement can reflect rising lung water. The treatment balance must be reassessed rather than judged from the earlier pressure benefit.',
          ],
          [
            'Focus on reaching the admission pressure before reconsidering treatment',
            'The pressure alone cannot balance benefit and harm.',
          ],
          [
            'Use the creatinine trend to choose the next replacement increment before reviewing respiratory tolerance',
            'Kidney function and fluid responsiveness are not interchangeable.',
          ],
        ],
        [
          [
            'Reconcile measured stool/vomit, delivered intake and the perfusion trend',
            'Measured GI losses reduce available water and electrolytes, while delivered intake may differ from the prescription. Reconciling both with perfusion supports the next individualized replacement decision.',
          ],
          [
            'Trend breathing effort, oxygen need, lung findings and congestion',
            'Increasing oxygen need, effort or crackles can indicate rising lung water during replacement. These changes test respiratory tolerance rather than proving that the circulation needs more volume.',
          ],
          [
            'Use the prescription volume as the amount definitely delivered',
            'Actual delivery and losses need verification.',
          ],
          [
            'Use low urine output alone to estimate the total remaining deficit',
            'Output has several determinants and cannot establish the deficit by itself.',
          ],
        ],
        [
          [
            'Request review when continuing losses exceed the agreed replacement or perfusion worsens',
            'Losses exceeding the agreed replacement can recreate a circulating deficit and lower organ perfusion. The prescriber needs the current measured losses and clinical response to revise that plan.',
          ],
          [
            'Request prompt review for worsening respiratory signs or increasing oxygen requirement',
            'Worsening breathlessness or oxygen need can signal fluid intolerance or another respiratory complication. Another replacement dose should not be extrapolated from an earlier pressure response without review.',
          ],
          [
            'Repeat the earlier dose until every organ marker normalizes',
            'A prior response does not establish safety or benefit of repetition.',
          ],
          [
            'Use an unchanged saturation on oxygen to dismiss new crackles',
            'Oxygen support can conceal a worsening oxygenation requirement.',
          ],
        ],
      ],
      [
        'GI losses may lower circulating volume while cardiac impairment narrows the margin for replacement. A loss-focused plan and a tolerance-focused plan therefore address two real, potentially coexisting problems.',
        'Measured losses, delivered intake and perfusion help estimate the continuing deficit. Breathing effort, oxygen need and congestion assess replacement tolerance; neither an isolated creatinine nor urine output can answer both questions.',
        'Losses outpacing the agreed replacement or worsening perfusion require a revised loss plan. New respiratory compromise requires prompt review for intolerance or another complication before extrapolating the earlier fluid response.',
      ]
    ),
    construct(
      {
        ...c,
        updates: [
          ...c.updates.slice(0, 5),
          '08:20: A new nurse takes over. Choose a focused continuity plan for kidney recovery or for respiratory tolerance while the prescriber revises the treatment.',
        ],
      },
      11,
      'recovery-plan',
      'Build a focused handover plan for kidney response or respiratory tolerance.',
      'A handover must preserve the unresolved organ problem and the assessment interval. Neither an improved pressure nor a single creatinine value replaces the next clinical reassessment.',
      ['Kidney response incomplete; new respiratory concern.'],
      'Carry forward the unresolved problem with an actionable reassessment.',
      [
        [
          [
            'Follow the kidney response after the current perfusion assessment',
            'This addresses the unresolved low output and creatinine rise.',
          ],
          [
            'Follow respiratory tolerance as the treatment plan changes',
            'This addresses the recent new breathing problem.',
          ],
          [
            'Summarize the episode as dehydration corrected by fluids',
            'The incomplete response and new harm concern make that summary premature.',
          ],
          [
            'Summarize it as isolated heart failure without the loss history',
            'The ongoing losses remain relevant to treatment decisions.',
          ],
        ],
        [
          [
            'Verify output accuracy and trend creatinine, balance and current perfusion',
            'Accurate output, creatinine trend and current perfusion help show whether kidney function is recovering. Checking collection accuracy and obstruction avoids treating every low measurement as a fluid deficit.',
          ],
          [
            'Compare oxygen need, lung findings and breathing effort with the pre-infusion baseline',
            'New oxygen need, crackles and effort indicate a change in gas exchange or lung water. Comparison with the pre-infusion baseline tests whether replacement remains tolerated.',
          ],
          [
            'Check the latest weight without reviewing its timing or balance',
            'A single weight is insufficient to describe either acute organ response.',
          ],
          [
            'Use the first pressure response to represent the current assessment',
            'The subsequent respiratory change altered the clinical picture.',
          ],
        ],
        [
          [
            'Escalate persistent oliguria, rising creatinine or new evidence of obstruction',
            'Persistent low output or rising creatinine can reflect ongoing low flow, obstruction or kidney injury. A changed renal trajectory needs reassessment rather than an automatic repeat fluid dose.',
          ],
          [
            'Escalate worsening breathlessness, oxygen need or signs of congestion',
            'Worsening breathing or congestion may represent treatment intolerance or another respiratory complication. It needs prompt review before repeating a previously beneficial fluid strategy.',
          ],
          [
            'Defer the next review until all losses have stopped',
            'The active organ problems require ongoing assessment.',
          ],
          [
            'Use the previous plan unchanged because it was initially effective',
            'New evidence requires the treatment plan to be revisited.',
          ],
        ],
      ],
      [
        'Kidney dysfunction can persist after pressure improves, and new congestion can reduce treatment tolerance. The handover needs to preserve whichever unresolved organ response the focused plan is addressing.',
        'Accurate urine output, creatinine and perfusion assess renal recovery and competing causes. Oxygen need, effort and lung findings assess respiratory tolerance against the pre-infusion baseline.',
        'Persistent oliguria, rising creatinine or obstruction findings need renal-focused reassessment. Worsening breathlessness or congestion needs respiratory and fluid-tolerance review; a better earlier pressure cannot close either assessment.',
      ]
    ),
  ]
}

const fluidB: Course = {
  prefix: 'bloom-fluid-v02',
  id: 'v02',
  label: 'A concealed blood-loss trajectory',
  patient: 'Drew Chen, 66, admitted after dark stools and weakness',
  handoff:
    'Drew takes an anticoagulant for atrial fibrillation and a beta blocker. There have been several dark stools since yesterday. Initial BP was 122/74, HR 78/min and hemoglobin 12.1 g/dL. The team is evaluating possible gastrointestinal bleeding and reconciling the last anticoagulant dose.',
  updates: [
    '09:00: Drew is alert at rest. The team reviews the stool history, medication exposure and baseline observations while arranging assessment.',
    '09:10: Drew feels faint when sitting. HR remains 82/min, but BP is 108/66 and hands are cooler. The first hemoglobin is close to the previously documented value.',
    '09:25: Drew passes a large dark stool and becomes pale and slower to answer. BP is 86/52 with HR 88/min. Urgent assistance is activated and team-directed resuscitation begins.',
    '09:35: After initial support, BP briefly rises to 104/64, then falls to 90/56. Urine output is low. The team is arranging definitive bleeding evaluation and reviewing anticoagulant management.',
    '10:00: Drew is receiving the prescribed resuscitation and monitored care. The pressure is 102/64, but a further dark stool occurs and repeat hemoglobin is 9.8 g/dL.',
    '10:10: Build a focused plan for ongoing bleeding/perfusion or for safe delivery of prescribed blood components. Decisions about transfusion, reversal and source control remain with the treating team.',
  ],
  observations: [
    [
      'Dark stool history; anticoagulant and beta-blocker exposure.',
      'Initial normal-range pressure and pulse do not establish absence of blood loss.',
    ],
    [
      'Postural symptoms and a pressure decline before a marked pulse rise.',
      'The first hemoglobin was drawn early in the episode.',
    ],
    [
      'New hypotension, pallor and altered responsiveness.',
      'The anticoagulant name and last dose are being verified.',
    ],
    [
      'The initial pressure response is not sustained.',
      'No result has yet established that bleeding has stopped.',
    ],
    [
      'Further stool and a lower hemoglobin despite partial pressure recovery.',
      'No new respiratory symptoms at this assessment.',
    ],
    [
      'Ongoing loss, current perfusion and treatment tolerance need serial review.',
      'The next team requires the actual product, support and response timeline.',
    ],
  ],
}
function fluidBItems(c: Course): CaseItem[] {
  return [
    q(
      c,
      0,
      'hgb',
      'What does the first hemoglobin measure in this discussion?',
      'Hemoglobin is a concentration, not a direct tally of total blood volume lost. During early acute bleeding, proportional loss of plasma and red cells can leave the first concentration near baseline.',
      ['Hemoglobin 12.1 g/dL early in the episode.'],
      'Recall what a concentration can and cannot establish.',
      [
        [
          '“It measures hemoglobin concentration in the sample, not the total volume already lost.”',
          'This explains why an early result cannot clear suspected bleeding alone.',
        ],
        [
          '“It directly measures the remaining circulating volume.”',
          'Concentration and circulating volume are different quantities.',
        ],
        [
          '“It estimates total red-cell mass without regard to the current plasma volume.”',
          'Hemoglobin is a concentration affected by red-cell and plasma changes. It cannot directly quantify the absolute remaining red-cell mass.',
        ],
        [
          '“It establishes systemic oxygen delivery without needing the current flow assessment.”',
          'Oxygen delivery depends on hemoglobin, oxygenation and cardiac output. A concentration does not establish adequate circulating flow.',
        ],
      ]
    ),
    q(
      c,
      1,
      'rate-context',
      'Which medication detail helps interpret a pulse that has not risen markedly?',
      'A beta blocker can limit the heart-rate response to stress and volume loss. The team must assess pressure, cognition, skin, output and the overall trajectory rather than use tachycardia as a prerequisite for concern.',
      ['Drew takes a beta blocker.'],
      'Recall a factor that can alter an expected compensatory sign.',
      [
        [
          '“The beta blocker may blunt the compensatory rise in heart rate.”',
          'This makes the rest of the perfusion assessment especially important.',
        ],
        [
          '“The anticoagulant normally prevents the heart rate from rising.”',
          'Anticoagulants affect coagulation rather than the typical rate response.',
        ],
        [
          '“The normal hemoglobin determines that the pulse response is adequate.”',
          'That concentration does not establish adequate compensation.',
        ],
        [
          '“Atrial fibrillation guarantees a fast ventricular rate during bleeding.”',
          'The ventricular rate depends on conduction, medications and other factors.',
        ],
      ]
    ),
    q(
      c,
      2,
      'early-hgb',
      'How should the team interpret the nearly unchanged early hemoglobin?',
      'The first concentration may lag the clinical expression of acute loss and later fluid shifts. A compatible bleeding history plus a falling pressure and new perfusion symptoms still need urgent evaluation.',
      ['Early sample; dark stools; new pressure and skin changes.'],
      'Interpret a reassuring test within the time course of the illness.',
      [
        [
          '“It does not exclude clinically important acute loss; we need the serial clinical and laboratory picture.”',
          'This avoids false reassurance from an early concentration.',
        ],
        [
          '“It makes the dark stool most likely an unrelated historical finding.”',
          'The stool history and current perfusion trajectory remain linked concerns.',
        ],
        [
          '“It means a pressure fall is more likely medication-related than blood loss.”',
          'The result alone cannot rank those mechanisms reliably.',
        ],
        [
          '“It confirms adequate oxygen delivery despite the new symptoms.”',
          'Oxygen delivery also depends on circulating flow and the evolving loss.',
        ],
      ]
    ),
    q(
      c,
      3,
      'compensation',
      'Why can the pressure trend and mentation matter more than the absolute pulse here?',
      'A blunted rate response can hide one familiar sign of shock. Reduced pressure, cool skin and slower responses provide evidence of inadequate flow even without dramatic tachycardia.',
      ['Beta blocker exposure; new postural symptoms; falling pressure.'],
      'Use multiple perfusion findings when a usual cue may be masked.',
      [
        [
          '“The beta blocker can mute tachycardia while other signs show declining perfusion.”',
          'This explains the apparent mismatch between rate and illness severity.',
        ],
        [
          '“A pulse below 100/min establishes that compensation is complete.”',
          'An absolute pulse threshold cannot establish organ perfusion.',
        ],
        [
          '“Cool hands mainly indicate anxiety and should be excluded from the trend.”',
          'Skin findings are nonspecific but contribute when they change with pressure and cognition.',
        ],
        [
          '“The initial pressure is a better estimate of current flow than the repeated low values.”',
          'The verified current trend needs to guide reassessment.',
        ],
      ]
    ),
    q(
      c,
      4,
      'acute-response',
      'Which update should lead the urgent handoff now?',
      'The large stool followed by hypotension and altered responsiveness suggests a time-critical blood-loss/perfusion problem. Communicate the current observations and medication exposure while the team organizes support and source evaluation.',
      ['BP 86/52; pallor; slower answers after a large dark stool.'],
      'Communicate a possible cause and the immediate physiologic threat.',
      [
        [
          '“A large dark stool was followed by BP 86/52, pallor and slower responses; Drew takes an anticoagulant.”',
          'This links the acute event, organ effect and treatment-relevant exposure.',
        ],
        [
          '“The hemoglobin was 12.1, and the pulse is still under 100.”',
          'That wording undercommunicates the current deterioration.',
        ],
        [
          '“Possible gastrointestinal symptoms are awaiting confirmation before escalation.”',
          'The current perfusion change warrants escalation without diagnostic confirmation.',
        ],
        [
          '“Drew is weak, and the beta blocker may need a routine review.”',
          'That omits the immediate pressure and cognition changes.',
        ],
      ]
    ),
    q(
      c,
      5,
      'parallel-tasks',
      'Which parallel nursing tasks best support the treating team?',
      'Current support, reliable access and observations, sample preparation and medication verification should be coordinated rather than performed as serial prerequisites. Definitive evaluation and treatment should not wait for complete paperwork.',
      ['Active deterioration; anticoagulant details not fully verified.'],
      'Coordinate useful tasks without allowing one information gap to delay the response.',
      [
        [
          '“Continue bedside resuscitation support while a colleague verifies the anticoagulant and obtains the requested samples.”',
          'This supplies immediate care and treatment-relevant information together.',
        ],
        [
          '“Complete medication reconciliation before supporting the resuscitation plan.”',
          'The reconciliation can occur in parallel with time-critical care.',
        ],
        [
          '“Repeat the hemoglobin first and use it to decide whether bedside support is needed.”',
          'The current clinical deterioration already requires support.',
        ],
        [
          '“Obtain a standing pressure to confirm the volume-loss mechanism before further action.”',
          'Provoking symptoms during current hypotension adds risk and is not needed for escalation.',
        ],
      ]
    ),
    q(
      c,
      6,
      'trajectory',
      'Which explanation best accounts for a brief pressure rise followed by another decline?',
      'A transient response can occur when support briefly improves circulating flow while ongoing loss or another unresolved cause persists. The response is not evidence that bleeding has stopped.',
      ['Pressure improves transiently then falls; output remains low.'],
      'Use the duration of response to question whether the cause is controlled.',
      [
        [
          '“The resuscitation may be temporarily improving flow while the loss remains unresolved.”',
          'This best integrates the transient response with the ongoing clinical concern.',
        ],
        [
          '“The initial improvement establishes that the source has stopped bleeding.”',
          'A pressure response does not establish source control.',
        ],
        [
          '“The later low pressure must be measurement error because there was a response.”',
          'The repeated trend and organ findings require verification and assessment, not dismissal.',
        ],
        [
          '“The transient response moves medication-related hypotension ahead of ongoing loss as the main explanation.”',
          'Several mechanisms can respond transiently to circulatory support.',
        ],
      ]
    ),
    q(
      c,
      7,
      'anticoag-uncertainty',
      'Which statement best handles the uncertain anticoagulant history?',
      'The exact drug, dose time, kidney function and local testing inform the team’s reversal decisions. An unknown exposure should be communicated as uncertainty while it is urgently verified, not converted into an assumption of absent effect.',
      ['Anticoagulant for AF; last dose being verified.'],
      'Manage a consequential uncertainty explicitly during time-sensitive care.',
      [
        [
          '“We need the exact drug and last dose urgently; the exposure remains uncertain while stabilization continues.”',
          'This preserves both the uncertainty and the priority of current care.',
        ],
        [
          '“The INR will settle the effect of any anticoagulant.”',
          'Routine INR does not reliably quantify the activity of every anticoagulant.',
        ],
        [
          '“The normal early hemoglobin makes a clinically important anticoagulant effect unlikely.”',
          'That concentration does not quantify anticoagulant activity.',
        ],
        [
          '“Reversal is determined by the AF diagnosis rather than the specific exposure.”',
          'Reversal decisions depend on the drug and clinical bleeding context.',
        ],
      ]
    ),
    q(
      c,
      8,
      'partial-pressure',
      'BP is now 102/64, but there is another dark stool and hemoglobin is falling. Which evaluation is strongest?',
      'A supported pressure is only one outcome. Continuing stool, a falling concentration and the broader perfusion trajectory require reassessment for ongoing loss and definitive management; the team should not equate a better pressure with control.',
      ['Further stool; hemoglobin 12.1→9.8; supported pressure.'],
      'Evaluate cause control separately from temporary physiologic support.',
      [
        [
          '“Circulation is partly supported, but the evidence does not establish that bleeding is controlled.”',
          'This distinguishes current support from resolution of the source.',
        ],
        [
          '“The improved pressure is sufficient evidence that the lower hemoglobin reflects dilution alone.”',
          'Dilution can contribute, but ongoing bleeding cannot be excluded by pressure improvement.',
        ],
        [
          '“The further stool should outweigh the improved perfusion findings when judging the whole resuscitation response.”',
          'Stool timing and the complete response matter; a single finding does not erase benefit.',
        ],
        [
          '“A pulse below 100/min outweighs the hemoglobin trend when judging response.”',
          'Rate may be blunted and cannot substitute for the full evaluation.',
        ],
      ]
    ),
    q(
      c,
      9,
      'source-plan',
      'Which question best tests whether the current plan addresses the unresolved problem?',
      'Blood and other support can maintain oxygen delivery while bleeding persists. The team also needs a timely source-control strategy and a response plan if perfusion deteriorates again.',
      ['Further loss remains possible despite support.'],
      'Critique a treatment plan for whether it addresses mechanism as well as consequences.',
      [
        [
          '“What is the definitive bleeding-evaluation plan, and what change will trigger faster intervention?”',
          'Resuscitation may improve pressure while blood loss continues. A definitive source-evaluation plan and an earlier-action trigger address the unresolved mechanism rather than its temporary physiologic support alone.',
        ],
        [
          '“Can the next hemoglobin alone determine when monitored care ends?”',
          'A single value cannot establish controlled bleeding and sustained perfusion.',
        ],
        [
          '“Can we treat the pressure response as the endpoint for the whole episode?”',
          'That endpoint omits the source and ongoing loss.',
        ],
        [
          '“Should the anticoagulant history be left for the next routine review?”',
          'The exposure may change urgent management and must be resolved promptly.',
        ],
      ]
    ),
    construct(
      c,
      10,
      'bleed-plan',
      'Build a focused plan for ongoing blood-loss/perfusion assessment or for safe delivery of prescribed blood components.',
      'A bleeding plan tracks the patient and ongoing loss; a component-delivery plan tracks the prescribed product and potential reaction. Both matter, but the focused checkpoint must test the chosen goal.',
      ['Possible ongoing bleeding; prescribed resuscitation in progress.'],
      'Construct a plan that links the immediate goal to its reassessment and contingency.',
      [
        [
          [
            'Focus on ongoing loss and organ perfusion while source evaluation proceeds',
            'Ongoing bleeding removes circulating volume and red cells, reducing flow and oxygen delivery. Loss and organ-perfusion trends show whether the current support is keeping pace.',
          ],
          [
            'Focus on safe delivery and tolerance of prescribed blood components',
            'Blood-component administration requires product verification and observation for acute reactions. A new respiratory or circulatory change during treatment can have a mechanism different from the original bleed.',
          ],
          [
            'Focus on the initial hemoglobin as the principal endpoint for resuscitation',
            'The initial concentration does not represent the current loss or flow.',
          ],
          [
            'Use the heart-rate trend to set the next review interval before reassessing the loss trajectory',
            'Rate may be blunted and cannot stand alone.',
          ],
        ],
        [
          [
            'Trend pressure, mentation, output and further loss with serial results',
            'Further loss can reduce circulating flow despite temporary pressure support. The loss record and serial organ-perfusion findings help determine whether resuscitation is keeping pace.',
          ],
          [
            'Verify product checks and observe vital signs and reaction symptoms under protocol',
            'Correct product verification reduces administration errors, while vital signs and new symptoms help detect an acute reaction. A previously stable bleeding pattern does not exclude a treatment-related complication.',
          ],
          [
            'Use a higher pressure alone to confirm source control',
            'Support can improve pressure while loss continues.',
          ],
          [
            'Use the absence of fever as the complete transfusion safety check',
            'Reactions can present through respiratory, circulatory or other findings.',
          ],
        ],
        [
          [
            'Escalate recurrent hypoperfusion or evidence that ongoing loss exceeds support',
            'Renewed hypotension or other low-flow findings can indicate loss exceeding current support. The team needs an immediate reassessment of resuscitation and the unresolved bleeding source.',
          ],
          [
            'Stop the transfusion and activate the local reaction pathway for a suspected acute reaction',
            'An acute transfusion reaction can threaten breathing or circulation. Stopping the component and activating the local reaction pathway limits further exposure while urgent patient assessment continues.',
          ],
          [
            'Wait for a fixed low hemoglobin before reassessing an unstable patient',
            'Clinical instability cannot be gated by a single threshold.',
          ],
          [
            'Assume new breathlessness is from the original bleed and continue the product unchanged',
            'A new treatment-associated respiratory change requires reaction assessment.',
          ],
        ],
      ],
      [
        'Blood loss can reduce circulating flow and oxygen delivery, while prescribed blood components introduce their own acute reaction risks. The focused plan must state which immediate problem it is evaluating.',
        'Loss, pressure, cognition and output test bleeding-related perfusion. Product verification and reaction observations test component safety; a single pulse threshold or absence of fever cannot establish either outcome.',
        'Recurrent low flow or loss exceeding support requires urgent bleeding reassessment. A suspected acute transfusion reaction requires stopping the component and activating the local reaction pathway while urgent patient care continues.',
      ]
    ),
    construct(
      {
        ...c,
        updates: [
          ...c.updates.slice(0, 5),
          '10:20: Drew is moving to a monitored specialist area. The receiving team requests one focused continuity plan: preserve the anticoagulant uncertainty, or preserve the loss and resuscitation timeline.',
        ],
      },
      11,
      'transfer-plan',
      'Build a focused transfer plan for anticoagulant verification or for the loss-and-response timeline.',
      'A handover must not turn an uncertain exposure into a verified fact or a temporary pressure rise into controlled bleeding. Preserve the specific information the next decision depends on.',
      ['Drug details being verified; ongoing loss and support recorded.'],
      'Create a truthful handover with an explicit next verification step.',
      [
        [
          [
            'Preserve the exact verified and unverified anticoagulant information',
            'This supports the receiving team’s drug-specific management.',
          ],
          [
            'Preserve the bleeding, support and perfusion-response timeline',
            'This supports judging whether current support is keeping pace with loss.',
          ],
          [
            'Use “anticoagulation reviewed” without recording what is known',
            'That obscures an unresolved management question.',
          ],
          [
            'Use “bleeding resolved” because pressure is higher after support',
            'That conclusion is not established by the current evidence.',
          ],
        ],
        [
          [
            'Confirm the drug, last dose, renal context and unresolved verification with the receiver',
            'The anticoagulant, actual last dose and renal context can change the treating team’s drug-specific decisions. Preserving what remains unverified avoids treating a copied list as confirmed exposure.',
          ],
          [
            'Confirm recent losses, products/fluids delivered and the latest perfusion response',
            'The receiving team needs recent losses, products delivered and organ response to judge whether circulating support is keeping pace. A better pressure alone cannot establish bleeding control.',
          ],
          [
            'Copy the admission medication list without reviewing discrepancies',
            'The unresolved history needs active reconciliation.',
          ],
          [
            'Carry forward the initial hemoglobin without the later samples',
            'The initial concentration may precede redistribution and later loss. Leaving out subsequent hemoglobin values hides the trend the receiving team needs to assess ongoing bleeding.',
          ],
        ],
        [
          [
            'Urgently clarify unresolved exposure before a drug-specific treatment decision',
            'Drug-specific treatment can be affected by the actual anticoagulant and dose timing. A consequential uncertainty should be urgently clarified while stabilization continues.',
          ],
          [
            'Request immediate review if recurrent loss or hypoperfusion develops during transfer',
            'Further bleeding or hypoperfusion can recur during transfer despite an earlier response. The active team must assess that new trajectory immediately rather than defer it to arrival.',
          ],
          [
            'Reset the episode timeline at arrival and disregard the earlier response',
            'The earlier information remains part of the same episode.',
          ],
          [
            'Defer handoff correction until after the next routine ward round',
            'The missing information can affect immediate management.',
          ],
        ],
      ],
      [
        'The anticoagulant exposure can change drug-specific management, while the loss-and-support timeline shows whether resuscitation is keeping pace. A temporary pressure response does not settle either decision.',
        'Drug, actual dose time and renal context verify the exposure question. Recent loss, products delivered and organ-perfusion response verify the resuscitation trajectory; copying the admission summary can omit the decisive changes.',
        'An unresolved drug exposure needs urgent clarification before a consequential drug-specific decision. Recurrent bleeding or poor perfusion during transfer requires an immediate clinical response rather than a reset of the episode timeline.',
      ]
    ),
  ]
}

export const cardiopulmonaryCases: ClinicalCase[] = [
  story(
    'tavr',
    'After TAVR',
    'Cardiac recovery',
    'Follow a changing rhythm and its effect on circulation.',
    'heart_sounds',
    ['tavr', 'als'],
    [
      { context: tavrA, items: tavrAItems(tavrA) },
      { context: tavrB, items: tavrBItems(tavrB) },
    ]
  ),
  story(
    'chest-pain',
    'The chest pressure',
    'Acute coronary care',
    'Connect symptom timing, ECG changes and perfusion.',
    'acute_mi',
    ['acs', 'nitrate'],
    [
      { context: chestA, items: chestAItems(chestA) },
      { context: chestB, items: chestBItems(chestB) },
    ]
  ),
  story(
    'respiratory-change',
    'The changing breath',
    'Respiratory assessment',
    'Distinguish airflow, oxygenation and failing ventilation.',
    'pulm_template',
    ['copd', 'asthma'],
    [
      { context: respA, items: respAItems(respA) },
      { context: respB, items: respBItems(respB) },
    ]
  ),
  story(
    'fluid-loss',
    'The fluid balance',
    'Shock & perfusion',
    'Weigh ongoing loss, response and treatment tolerance.',
    'multisystem_core_shock',
    ['fluid', 'bleeding'],
    [
      { context: fluidA, items: fluidAItems(fluidA) },
      { context: fluidB, items: fluidBItems(fluidB) },
    ]
  ),
]
