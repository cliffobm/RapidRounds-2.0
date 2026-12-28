import type { ClinicalCase } from '../clinical-case-types'
import { authorFlagship, type Scene } from './flagship-authoring'
import { refineMayaCaseItem } from './kidney-maya-review'

// Original fictional courses. Treatment is prescribed/team-directed; evolving
// observations are supplied case evidence, not a promised treatment response.
const mayaScenes: Scene[] = [
  {
    update:
      '08:10 — Maya is admitted after three days of diarrhea. She has passed very little urine since yesterday. Her usual medicines include lisinopril; she also took naproxen for back pain.',
    observations: [
      'Baseline creatinine 0.9 mg/dL; now 2.1 mg/dL.',
      'Urine 90 mL in six hours; weight 70 kg.',
      'BP 96/60, HR 106; dry mouth; lungs clear.',
      'Potassium 5.6 mmol/L; bicarbonate 19 mmol/L.',
    ],
  },
  {
    update:
      '08:40 — The team has begun a cautious prescribed crystalloid trial and is reviewing medicines. A repeat, nonhemolyzed potassium sample has returned. Maya remains awake and says her legs feel heavy.',
    observations: [
      'Potassium 6.4 mmol/L; admission creatinine 2.1 mg/dL.',
      'BP 104/66; urine 10 mL in the last hour.',
      '12-lead ECG: sinus rhythm, QRS 92 ms, no new peaked T waves.',
      'Lisinopril and naproxen have not been administered in care.',
    ],
  },
  {
    update:
      '09:05 — Potassium is now 6.7 mmol/L. A senior clinician has prescribed the emergency hyperkalemia pathway, including IV insulin with glucose. Maya is in a monitored bed; the nurse is preparing the prescribed treatment.',
    observations: [
      'Potassium 6.7 mmol/L on a confirmed sample.',
      'Glucose 92 mg/dL before insulin; she has no diabetes.',
      'Urine remains 10 mL/hour.',
      'ECG still has no new conduction change; continuous monitoring is available.',
    ],
  },
  {
    update:
      '10:15 — After prescribed treatment, Maya becomes sweaty and has difficulty concentrating. Her breathing has also changed since the admission assessment.',
    observations: [
      'Glucose 54 mg/dL; potassium 5.3 mmol/L.',
      'RR 24; SpO₂ 91% on room air, previously 97%.',
      'New bilateral basal crackles; cumulative balance +1.4 L.',
      'Urine 15 mL in the last hour; BP 122/72.',
      'She received IV insulin with glucose about 70 minutes ago.',
    ],
  },
  {
    update:
      '13:10 — The nurse has treated hypoglycemia under protocol, obtained urgent medical review, and followed the revised fluid/respiratory plan. Maya is again alert, but the new results are discussed on rounds.',
    observations: [
      'Glucose 106 mg/dL after rescue; continued surveillance is prescribed.',
      'Potassium has risen again to 6.3 mmol/L on a nonhemolyzed sample; latest creatinine 2.4 mg/dL.',
      'Urine remains below 20 mL/hour.',
      'RR 26; oxygen requirement is increasing; crackles persist.',
      'A colleague suggests waiting because the first potassium treatment worked.',
    ],
  },
  {
    update:
      '13:25 — The senior team requests urgent nephrology/critical-care input while continuing medical stabilization. No dialysis decision has yet been made. Prepare the plan and handoff for this interval.',
    observations: [
      'Recurrent hyperkalemia after a temporary fall.',
      'Persistent oliguria and worsening respiratory congestion.',
      'Recent insulin-associated hypoglycemia; latest glucose 106 mg/dL.',
      'Monitored care and a repeat potassium/glucose schedule are required.',
      'Medication and fluid plans need explicit review during transfer of care.',
    ],
  },
]
const m = authorFlagship('flagship-kidney-maya', mayaScenes)
const mayaItems = [
  m.q(
    0,
    'baseline',
    'Which comparison most clearly establishes a new kidney problem in Maya?',
    'The creatinine rise from 0.9 to 2.1 mg/dL over this short illness and sustained low urine output establish an acute change. A single blood pressure or isolated electrolyte value cannot determine whether kidney dysfunction is new.',
    'Establish what changed from the patient’s own baseline before choosing an explanation for the change.',
    [
      [
        'The recent creatinine rise together with six hours of very low urine output.',
        'Both filtration and urine output have changed over a defined interval, supporting acute kidney injury.',
      ],
      [
        'The potassium of 5.6 mmol/L together with bicarbonate of 19 mmol/L.',
        'These abnormalities inform electrolyte and acid-base assessment, but without a baseline they do not establish when kidney dysfunction began.',
      ],
      [
        'The current blood pressure together with the history of lisinopril use.',
        'They identify possible contributors to reduced filtration, but a baseline comparison is still needed to establish the acute change.',
      ],
      [
        'The bicarbonate concentration together with the report of diarrhea.',
        'Bicarbonate loss can accompany diarrhea; that pair alone does not establish the magnitude or onset of impaired filtration.',
      ],
    ]
  ),
  m.q(
    1,
    'measurement',
    'Before interpreting the next hourly urine total, which bedside check makes that measurement most useful?',
    'A low total is meaningful only when collection and timing are reliable. Confirming the collection method and bladder status helps distinguish reduced urine production from retained or unmeasured urine without delaying assessment of the acute illness.',
    'Verify the measurement while continuing to respond to the patient; do not dismiss an abnormal trend as an artifact without checking it.',
    [
      [
        'Confirm the collection interval and assess for retained or uncollected urine.',
        'This checks whether the low total reflects low production, impaired emptying or a collection problem.',
      ],
      [
        'Compare the urine color with the admission blood pressure before documenting the total.',
        'Concentrated color is nonspecific and cannot establish that collection is complete or that retention is absent.',
      ],
      [
        'Use the total oral fluid intake as a substitute for a timed urine collection.',
        'Intake and output are related, but intake does not measure urine production or identify retention.',
      ],
      [
        'Use the latest creatinine value to estimate the volume passed during the last hour.',
        'Creatinine changes lag behind physiology and cannot reconstruct a missing or inaccurate urine measurement.',
      ],
    ]
  ),
  m.q(
    2,
    'mechanism',
    'How could diarrhea, naproxen and lisinopril combine to reduce Maya’s filtration?',
    'Volume loss lowers renal perfusion. NSAID inhibition of prostaglandins can reduce afferent arteriolar dilation, while ACE inhibition reduces efferent constriction. Together these can lower glomerular filtration pressure when renal blood flow is already compromised.',
    'Connect drug effects to the current physiologic stress rather than assuming a medicine that was previously tolerated remains safe during acute illness.',
    [
      [
        'Volume depletion reduces inflow while the two medicines limit compensatory support of glomerular pressure.',
        'This connects reduced perfusion with the afferent and efferent hemodynamic effects that can reduce filtration.',
      ],
      [
        'Diarrhea increases filtration while both medicines increase potassium movement into cells.',
        'The direction of the filtration change is wrong, and these drugs do not explain potassium risk through an insulin-like intracellular shift.',
      ],
      [
        'The medicines create urinary outflow obstruction that becomes apparent during dehydration.',
        'There is no evidence that these drug effects cause mechanical obstruction; retention needs a separate assessment.',
      ],
      [
        'Reduced intake causes an isolated bicarbonate disorder while kidney filtration remains preserved.',
        'The rising creatinine and oliguria directly contradict preserved filtration, even though diarrhea may also lower bicarbonate.',
      ],
    ]
  ),
  m.select(
    3,
    'risk',
    'Which TWO findings should keep potassium risk high on the team’s agenda despite this ECG?',
    'Potassium is rising in a patient with markedly limited urine output. The ECG can remain unremarkable even during dangerous hyperkalemia; its absence of changes does not measure total potassium burden or establish safe excretion.',
    'Interpret the ECG alongside the biochemical trajectory and excretory capacity rather than using it as a rule-out test.',
    [
      [
        'The confirmed rise from 5.6 to 6.4 mmol/L.',
        'The direction and pace of the biochemical change increase concern that the potassium disturbance is progressing.',
      ],
      [
        'Persistent urine output around 10 mL/hour.',
        'Poor renal excretion makes continued accumulation and later rebound more likely.',
      ],
      [
        'The improvement in systolic blood pressure to 104 mmHg.',
        'This may suggest some circulatory response, but it does not itself increase potassium risk or demonstrate restored excretion.',
      ],
      [
        'The absence of peaked T waves on the current ECG.',
        'This does not exclude dangerous hyperkalemia, but it is not positive evidence that potassium is rising or clearance is impaired.',
      ],
    ],
    [0, 1]
  ),
  m.q(
    4,
    'monitoring',
    'Which action belongs alongside the prescribed potassium treatment now?',
    'Confirmed severe hyperkalemia requires urgent team treatment with cardiac surveillance. Temporizing therapies may change serum potassium before the underlying clearance problem resolves, so an explicit repeat-testing plan is part of the response.',
    'Treat, monitor and reassess as one coordinated process; repeating a test must not become a reason to postpone treatment of confirmed severe hyperkalemia.',
    [
      [
        'Continue cardiac monitoring and confirm who will obtain and review the early repeat potassium.',
        'This pairs immediate rhythm surveillance with a defined check of treatment effectiveness and continuing risk.',
      ],
      [
        'Arrange the routine renal ultrasound before beginning the prescribed emergency pathway.',
        'Ultrasound may help investigate a cause, but placing it first delays management of an already confirmed severe electrolyte disturbance.',
      ],
      [
        'Obtain another standard ECG and use its appearance to decide whether to give the ordered insulin.',
        'A normal ECG cannot make a confirmed potassium of 6.7 mmol/L safe; treatment should follow the urgent clinical plan.',
      ],
      [
        'Prioritize dietary potassium counseling while the team waits for the next creatinine.',
        'Prevention matters later, but neither counseling nor another creatinine addresses the immediate electrophysiologic risk.',
      ],
    ]
  ),
  m.q(
    5,
    'hypoglycemia',
    'Which additional surveillance is most important when Maya receives IV insulin with glucose?',
    'Insulin lowers extracellular potassium by shifting it into cells, but it also lowers blood glucose. Giving glucose reduces rather than eliminates hypoglycemia risk. Renal dysfunction and a relatively low pretreatment glucose make repeated checks and a rescue plan important.',
    'Anticipate a treatment-related complication instead of measuring only whether the original laboratory value improves.',
    [
      [
        'A timed glucose series with an explicit response for a low result or new neuroglycopenic symptoms.',
        'This detects the predictable adverse effect of insulin even when the patient has no diabetes and glucose was coadministered.',
      ],
      [
        'A repeat HbA1c to determine whether subsequent glucose checks are necessary.',
        'HbA1c estimates previous glycemic exposure and does not detect the acute effect of IV insulin.',
      ],
      [
        'A single glucose check after the first normal potassium result, then usual observations.',
        'Potassium improvement does not mark the end of insulin action; a later fall in glucose can still occur.',
      ],
      [
        'Increased urine dipstick frequency to detect glucose before symptoms develop.',
        'Urinary glucose is not a reliable or timely measure of insulin-associated hypoglycemia, particularly with oliguria.',
      ],
    ]
  ),
  m.classify(
    6,
    'separate-problems',
    'How does each new finding contribute to Maya’s immediate reassessment?',
    'Two problems can evolve at once: hypoglycemia after insulin and respiratory congestion during persistent oliguria. Assigning every new symptom to kidney failure or to one treatment effect would miss clinically important evidence.',
    'Separate simultaneous problems by the evidence supporting each, then integrate their competing treatment needs.',
    [
      { id: 'glucose', text: 'Supports a glucose-related complication' },
      { id: 'congestion', text: 'Supports new respiratory fluid intolerance' },
      {
        id: 'residual',
        text: 'Shows the excretory problem remains unresolved',
      },
    ],
    [
      {
        id: 'low-glucose',
        text: 'Sweating and difficulty concentrating with glucose 54 mg/dL.',
        correct: 'glucose',
        rationale:
          'The measured low glucose supplies a reversible explanation for the new autonomic and cognitive symptoms after insulin.',
      },
      {
        id: 'lungs',
        text: 'New crackles, falling room-air saturation and a positive fluid balance.',
        correct: 'congestion',
        rationale:
          'Together these support impaired pulmonary gas exchange and fluid intolerance rather than an isolated glucose effect.',
      },
      {
        id: 'urine',
        text: 'Only 15 mL of urine in the last hour despite a higher blood pressure.',
        correct: 'residual',
        rationale:
          'A better pressure does not establish renal recovery when measured excretion remains markedly reduced.',
      },
    ]
  ),
  m.q(
    7,
    'next-assessment',
    'After initiating the hypoglycemia protocol, which interpretation best guides the parallel respiratory response?',
    'New hypoxemia and crackles during positive fluid balance and oliguria raise concern for pulmonary congestion. They require urgent assessment and review of the fluid plan; continuing the admission dehydration assumption without reassessment risks worsening gas exchange.',
    'Revise the working fluid assessment when new lung and oxygenation findings conflict with the original presentation.',
    [
      [
        'Maya may now be unable to tolerate further fluid; reassess breathing and escalate the new findings promptly.',
        'This integrates the new pulmonary signs with poor excretion and changes the priority from the admission volume assumption.',
      ],
      [
        'Residual intravascular depletion is driving the tachypnea, so another fluid-response assessment should lead the review.',
        'Earlier gastrointestinal losses make depletion plausible, but new crackles, hypoxemia and positive balance weigh against making another fluid trial the leading response without urgent lung/perfusion reassessment.',
      ],
      [
        'A new aspiration event during the glucose-related confusion is the leading explanation for the respiratory change.',
        'Aspiration belongs in the differential, but there is no witnessed event or focal pattern, and persistent oliguria with positive balance and bilateral findings more strongly supports fluid intolerance.',
      ],
      [
        'An evolving respiratory infection should lead the review because infection can explain new hypoxemia and tachypnea.',
        'Infection can coexist, but the abrupt change during fluid administration, bilateral crackles and poor excretion make fluid tolerance the more immediately supported concern.',
      ],
    ]
  ),
  m.q(
    8,
    'rebound',
    'How should the team interpret potassium rising again after the initial fall?',
    'Insulin redistributes potassium into cells; it does not remove it from the body. Rebound can occur while renal elimination remains poor. The renewed rise and respiratory congestion demand urgent review of ongoing management and possible renal replacement needs.',
    'Evaluate whether treatment changed the underlying problem or temporarily changed one measured consequence.',
    [
      [
        'The earlier treatment had a temporary effect; impaired elimination and renewed instability still need urgent review.',
        'This explains the serial results without assuming that one initial improvement established durable control.',
      ],
      [
        'The response suggests inadequate insulin exposure, so a larger repeat dose should be the primary solution.',
        'A lower potassium followed by recurrence is compatible with a waning shift. The prior symptomatic hypoglycemia and poor elimination make a dose-only explanation incomplete and potentially hazardous.',
      ],
      [
        'The recurrent value is most consistent with sample-related potassium release rather than continuing physiologic risk.',
        'The current specimen is nonhemolyzed and the patient remains oliguric. Sample artifact should be considered when indicated, but does not best explain this linked trajectory.',
      ],
      [
        'The improved glucose suggests overall treatment recovery, with the residual potassium explained by a slower creatinine response.',
        'Glucose rescue corrects one adverse effect; creatinine and potassium have different kinetics, and the current potassium recurrence plus oliguria remains an active problem.',
      ],
    ]
  ),
  m.q(
    9,
    'escalation',
    'Which response best challenges the suggestion to wait for the next routine blood draw?',
    'Recurrent potassium elevation, persistently minimal urine and worsening respiratory congestion represent unresolved threats. A nephrology/critical-care discussion should consider the response to medical therapy and the whole clinical picture; an initially normal ECG or transient response cannot justify delay.',
    'Escalate a pattern of unresolved organ dysfunction with time-linked evidence, while continuing the prescribed stabilization and monitoring.',
    [
      [
        'Request urgent senior/renal review now, citing recurrent hyperkalemia, oliguria and increasing respiratory support.',
        'This communicates the combined trajectory and why waiting on a routine schedule may miss further deterioration.',
      ],
      [
        'Repeat the prescribed potassium-shifting pathway and evaluate its next response before reopening the renal-support discussion.',
        'A repeat temporizing treatment may be part of stabilization, but deferring renal review misses concurrent poor elimination and worsening respiratory congestion.',
      ],
      [
        'Request a further cautious fluid-response trial to clarify the renal mechanism before escalating the respiratory concern.',
        'A carefully assessed trial can help some depleted patients, but new congestion and rising oxygen need make delaying the respiratory/cardiorenal review the wrong priority here.',
      ],
      [
        'Prioritize a diuretic-response trial and use the resulting urine volume to determine the timing of specialist review.',
        'A prescribed diuretic may be considered for congestion, but its uncertain response should not postpone specialist assessment of recurrent potassium and respiratory deterioration.',
      ],
    ]
  ),
  m.build(
    10,
    'bridge-plan',
    'Build the immediate nursing plan while Maya awaits specialist assessment.',
    'A safe bridge plan covers current respiratory and rhythm risk, the limited durability of the potassium response, and glucose surveillance after insulin. Specialist referral does not replace bedside reassessment or clear ownership of pending results.',
    'Construct parallel safeguards for the untreated cause and treatment-related risks, with explicit responsibility for the next reassessment.',
    [
      [
        'Immediate coordination',
        [
          [
            'Continue monitored stabilization and request a named clinician to review the recurring potassium and respiratory change.',
            'A named review owner and monitored care address the current combined electrolyte and respiratory trajectory.',
          ],
          [
            'Use a structured urgent handoff while maintaining the revised respiratory and fluid plan until the receiving team assumes care.',
            'This preserves active stabilization and prevents a referral from creating a gap in treatment responsibility.',
          ],
          [
            'Request a prescribed diuretic-response trial and use the next urine total to decide when renal review is needed.',
            'A diuretic may have a role in congestion, but its uncertain response must not postpone specialist review of recurring potassium and respiratory deterioration.',
          ],
          [
            'Repeat the prescribed potassium-shifting pathway and obtain the response sample before arranging the renal-support discussion.',
            'Further temporizing therapy can be appropriate, but sequencing referral after another response delays consideration of impaired elimination and worsening congestion.',
          ],
        ],
        'Current respiratory and potassium risks need an identified decision owner while nursing surveillance continues.',
      ],
      [
        'Reassessment',
        [
          [
            'Track rhythm, respiratory effort, oxygen need, urine output and the prescribed potassium/glucose series.',
            'These observations assess current deterioration, treatment response, elimination and insulin-related glucose risk.',
          ],
          [
            'Trend the same bedside findings and ensure each timed potassium and glucose result is acknowledged by the team.',
            'Serial observations become useful decisions only when the planned results are collected, reviewed and acted on.',
          ],
          [
            'Use continuous rhythm monitoring and serial potassium, with glucose checked if sweating or confusion recurs.',
            'Rhythm and potassium surveillance are appropriate, but symptom-triggered glucose checks miss the prescribed surveillance after a documented insulin-related event.',
          ],
          [
            'Trend oxygen need, fluid balance and urine output, with the next renal profile used to guide treatment response.',
            'These observations assess congestion and excretion but omit the explicit potassium and glucose timing required for rebound and treatment-related risk.',
          ],
        ],
        'Reassessment must cover immediate safety and adverse treatment effects, not merely the filtration marker.',
      ],
      [
        'Escalation trigger',
        [
          [
            'Escalate new rhythm change, worsening breathing or reduced alertness immediately; continue the ordered repeat testing.',
            'These bedside changes may signal time-critical deterioration before the next scheduled laboratory sample.',
          ],
          [
            'Call the urgent response team for deteriorating airway, breathing, circulation or cognition, and report the potassium/glucose timeline.',
            'The trigger links new clinical instability to both the original disorder and recent treatment exposure.',
          ],
          [
            'Set repeat potassium above 6.5 mmol/L or a new ECG change as the next renal-review trigger.',
            'Those are important triggers, but this plan underweights worsening breathing and recurrent potassium with poor elimination at the present lower value.',
          ],
          [
            'Reassess the renal referral after the next urine-output interval if respiratory support can maintain the target saturation.',
            'Supported saturation does not establish treatment tolerance, and waiting for another oliguria interval can delay assessment of the combined deterioration.',
          ],
        ],
        'The contingency must act on the patient’s deterioration without waiting for an arbitrary laboratory threshold.',
      ],
    ]
  ),
  m.build(
    11,
    'handoff',
    'Assemble the receiving team’s handoff so it distinguishes temporary improvement from unresolved risk.',
    'An effective handoff identifies the unresolved threat, supplies a time-linked response to treatment, and states the next actions and their owners. Reporting only a most recent improved value hides the rebound and delayed complication risk.',
    'Build a concise handoff that explains why the current situation remains high priority despite an earlier response.',
    [
      [
        'Current concern',
        [
          [
            'Acute kidney injury with recurrent hyperkalemia and worsening pulmonary congestion during persistent oliguria.',
            'This frames the current combined threats instead of reducing the handoff to a creatinine number.',
          ],
          [
            'Potassium control has not persisted, urine output remains very low, and respiratory support is increasing.',
            'This is an accurate functional summary of the unresolved electrolyte, excretory and breathing problems.',
          ],
          [
            'Acute kidney injury following gastrointestinal losses with an initial potassium response and new respiratory findings.',
            'This includes relevant events but underemphasizes the confirmed potassium recurrence and increasing respiratory support that make the present handoff urgent.',
          ],
          [
            'Respiratory congestion during renal treatment with a corrected glucose complication and a specialist referral pending.',
            'This is partly accurate, but the leading concern also needs to convey that potassium control has not persisted during continuing oliguria.',
          ],
        ],
        'The leading concern should reflect the latest trajectory and the unresolved organ threats.',
      ],
      [
        'Evidence to include',
        [
          [
            'Potassium 6.7 to 5.3 to 6.3 mmol/L, ongoing urine below 20 mL/hour, and insulin-associated glucose 54 mg/dL now treated.',
            'The sequence shows temporary redistribution, poor elimination and a documented adverse treatment effect.',
          ],
          [
            'State the times of insulin/glucose, the potassium rebound, the treated hypoglycemia and the increase in oxygen need.',
            'Time-linked exposure and response help the receiving team plan repeat treatment and surveillance safely.',
          ],
          [
            'Give current potassium 6.3 and glucose 106, with earlier treatment results included in the written transfer record.',
            'Current values are needed, but omitting the verbal treatment and rebound sequence can obscure the risk of further shifting therapy and delayed hypoglycemia.',
          ],
          [
            'Lead with oliguria, current creatinine and crackles, and summarize the glucose rescue if the receiving team asks.',
            'The renal and lung findings matter, but the recent symptomatic hypoglycemia directly affects ongoing treatment and should be handed over proactively.',
          ],
        ],
        'A useful handoff transmits treatment timing and important failures as well as the latest numbers.',
      ],
      [
        'Next responsibility',
        [
          [
            'Name the clinician reviewing renal support and the staff responsible for the next potassium, glucose and bedside reassessment.',
            'Clear ownership closes the gap between specialist discussion, timed monitoring and bedside action.',
          ],
          [
            'Confirm the monitored destination, pending tests, current fluid/respiratory orders and immediate deterioration triggers.',
            'These concrete commitments maintain the safety plan during transfer of responsibility.',
          ],
          [
            'Continue the current observations in transit and ask the receiving clinician to assign the next test owner on arrival.',
            'Surveillance should continue, but the next timed potassium/glucose collection and review need an owner before transfer rather than being left unassigned during transit.',
          ],
          [
            'Confirm the next blood-draw time and ask the receiving team to finalize the respiratory escalation plan after arrival.',
            'A test schedule is useful, but rising respiratory support requires a contingency that remains executable during the handover and transfer interval.',
          ],
        ],
        'The next team needs executable tasks and escalation triggers, not an unassigned request to keep watching.',
      ],
    ],
    'handoff'
  ),
]

const leonScenes: Scene[] = [
  {
    update:
      '08:00 — Leon, 74, is on the surgical ward the morning after hernia repair. He has received prescribed opioid analgesia. He reports repeated small voids and increasing lower-abdominal pressure.',
    observations: [
      'Creatinine 1.0 mg/dL last week; now 2.2 mg/dL.',
      'Only 80 mL collected over eight hours, despite repeated attempts to void.',
      'BP 138/82, HR 92; lungs clear; no peripheral edema.',
      'Potassium 5.8 mmol/L; sodium 139 mmol/L.',
    ],
  },
  {
    update:
      '08:20 — The nurse completes a focused assessment and immediately reports the results. Leon’s abdomen is tender over a palpable lower midline fullness.',
    observations: [
      'Bladder scan estimates 920 mL after a 20 mL void.',
      'Creatinine 2.3 mg/dL; potassium 6.2 mmol/L on a nonhemolyzed sample.',
      'No new ECG conduction change; the team is reviewing potassium management.',
      'An order for urethral catheterization and monitored reassessment is being prepared.',
    ],
  },
  {
    update:
      '08:45 — Following the order, catheter placement drains 1,100 mL. The collection bag is then emptied so subsequent hourly production can be measured separately. Leon’s pressure discomfort eases.',
    observations: [
      'Initial retained volume: 1,100 mL, not counted as a later hourly production rate.',
      'Catheter draining freely; no tubing kink.',
      'BP 128/78, HR 90; lungs remain clear.',
      'Prescribed insulin/glucose was given at 08:25; subsequent glucose checks remain in range.',
      'Repeat potassium and renal tests are ordered; cardiac monitoring continues.',
    ],
  },
  {
    update:
      '11:00 — After the initial bladder drainage, Leon has produced two large hourly urine volumes. He becomes dizzy when sitting upright. No diuretic has been given.',
    observations: [
      'New urine: 360 mL from 09:00–10:00 and 410 mL from 10:00–11:00.',
      'BP 94/58, HR 112; dry mouth; lungs clear.',
      'Sodium 143 mmol/L; potassium 4.6 mmol/L; creatinine 1.9 mg/dL.',
      'The catheter remains patent; urine collection intervals are verified.',
    ],
  },
  {
    update:
      '18:00 — High output has continued through the afternoon despite review of the earlier dizziness. A colleague describes the falling creatinine as evidence that routine postoperative care can resume.',
    observations: [
      'New urine since 09:00 totals 3.6 L; documented intake is 1.2 L, excluding the original retained drainage.',
      'BP 88/54, HR 116; recurrent dizziness, still alert.',
      'Sodium 147 mmol/L; potassium 3.1 mmol/L; creatinine 1.7 mg/dL.',
      'Lungs remain clear; no diuretic has been given.',
      'The previous fluid order does not match the current losses and needs urgent review.',
    ],
  },
  {
    update:
      '18:10 — The nurse has called urgent senior review. The team is planning individualized fluid and electrolyte replacement with frequent reassessment while investigating the sustained urine losses.',
    observations: [
      'Persistent high urine output after relief of retention.',
      'Hypotension and tachycardia with rising sodium and falling potassium.',
      'Creatinine is improving, but circulation and electrolytes are not stable.',
      'Replacement rates and laboratory intervals must be prescribed and reviewed.',
      'A monitored transfer is being considered if ward support is insufficient.',
    ],
  },
]
const l = authorFlagship('flagship-kidney-leon', leonScenes)
const leonItems = [
  l.q(
    0,
    'emptying',
    'Which additional bedside measurement best distinguishes low production from poor bladder emptying?',
    'Small voids do not establish that the bladder is empty. A measured post-void residual tests an outflow explanation for the low collected total while the creatinine rise and potassium still receive urgent review.',
    'Choose a measurement that can discriminate between competing explanations for the same apparent low output.',
    [
      [
        'A bladder scan immediately after an attempted void.',
        'A substantial post-void residual directly supports impaired emptying rather than assuming all missing urine was never produced.',
      ],
      [
        'A repeat standing weight compared with the preoperative value.',
        'Weight informs total balance, but cannot distinguish retained bladder urine from reduced production at this bedside assessment.',
      ],
      [
        'A urine dipstick for blood and protein from the next small void.',
        'The result may inform other causes of kidney injury but does not measure emptying or the retained volume.',
      ],
      [
        'An additional serum creatinine before assessing the lower abdomen.',
        'Another filtration marker may track severity but cannot answer whether the bladder is retaining urine now.',
      ],
    ]
  ),
  l.q(
    1,
    'baseline-change',
    'Which finding establishes that Leon’s current problem extends beyond uncomfortable urinary frequency?',
    'The creatinine increase and very low collected output indicate an acute renal concern, while rising potassium adds systemic risk. Frequency alone can conceal retention and must not make the nurse overlook the laboratory trajectory.',
    'Connect an apparently local urinary symptom to evidence of a systemic effect.',
    [
      [
        'Creatinine has more than doubled from the recent baseline while the collected urine total is very low.',
        'The short-interval filtration change and low output show a renal consequence beyond symptom discomfort.',
      ],
      [
        'Leon is passing small amounts on repeated attempts rather than reporting complete anuria.',
        'Small voids can occur with substantial retention and do not establish preserved renal function.',
      ],
      [
        'The blood pressure is currently above his preoperative baseline.',
        'A preserved or higher pressure does not exclude obstruction-related kidney injury and does not by itself establish it.',
      ],
      [
        'He received opioid analgesia and slept through part of the previous shift.',
        'This exposure may contribute to retention, but exposure alone does not establish the kidney effect.',
      ],
    ]
  ),
  l.q(
    2,
    'obstruction',
    'How does the scan change the team’s working explanation for the creatinine rise?',
    'A large residual after a small void supports outflow obstruction. Pressure transmitted upstream can reduce filtration; the finding is more explanatory than urine frequency alone. Other contributors can coexist and still need assessment.',
    'Use a discriminating new finding to update the working explanation without claiming that it excludes all additional causes.',
    [
      [
        'Impaired emptying may be raising upstream pressure and reducing filtration.',
        'This connects the large residual with a plausible postrenal mechanism for the acute creatinine rise.',
      ],
      [
        'The kidneys are producing excess urine, so reduced filtration is unlikely.',
        'Stored bladder volume is not a measured production rate; the creatinine rise still indicates impaired filtration.',
      ],
      [
        'The small post-void sample makes the bladder estimate irrelevant to kidney function.',
        'A large residual after a small void is precisely the pattern that makes impaired emptying important.',
      ],
      [
        'The scan establishes chronic intrinsic kidney disease as the main cause.',
        'A bladder residual cannot diagnose chronic intrinsic disease, and the recent normal creatinine supports an acute process.',
      ],
    ]
  ),
  l.q(
    3,
    'potassium',
    'What should the normal-looking ECG change about Leon’s potassium assessment?',
    'A current ECG helps assess electrical effects but cannot exclude serious hyperkalemia. A confirmed 6.2 mmol/L result during acute kidney injury requires urgent clinical review, an appropriate monitoring plan and management based on the full situation.',
    'Avoid treating the absence of an electrical sign as proof that a confirmed electrolyte disturbance is harmless.',
    [
      [
        'It describes the current electrical findings; it does not remove the need for urgent potassium review and surveillance.',
        'The ECG is one part of risk assessment, not a reliable rule-out test for dangerous potassium disturbance.',
      ],
      [
        'It makes the nonhemolyzed potassium result less reliable than the scan result.',
        'The ECG and bladder scan measure different problems; neither invalidates a confirmed biochemical result.',
      ],
      [
        'It shows the high potassium is chronic enough for the myocardium to have adapted.',
        'The ECG cannot establish chronicity or safe myocardial adaptation, especially during a documented acute illness.',
      ],
      [
        'It permits the potassium plan to be deferred until urine output is observed after catheterization.',
        'Relieving obstruction may help the cause, but the biochemical risk still needs an immediate clinical plan.',
      ],
    ]
  ),
  l.q(
    4,
    'measure-after-drainage',
    'Which documentation best allows the next nurse to judge Leon’s renal response?',
    'The first drainage includes urine stored in the bladder before catheterization. Recording it separately from subsequent timed production prevents falsely labeling a decompression volume as sustained renal recovery or as continuing diuresis.',
    'Separate a one-time released volume from a newly measured physiologic rate.',
    [
      [
        'Record the retained drainage separately, reset the timed collection and trend new hourly production.',
        'The next nurse can then distinguish relief of retention from the rate the kidneys are producing urine after decompression.',
      ],
      [
        'Divide the 1,100 mL by the previous eight hours and use that as the next shift’s urine rate.',
        'That calculation cannot establish when the retained urine was produced or predict production after decompression.',
      ],
      [
        'Combine the drainage and later urine into one total labeled urine output after recovery.',
        'A combined total without intervals hides whether the later rate is low, appropriate or excessive.',
      ],
      [
        'Document only the first normal-looking urine sample because the catheter is now patent.',
        'Appearance and patency do not replace the volume and timing needed to assess renal response.',
      ],
    ]
  ),
  l.q(
    5,
    'next-risk',
    'Which risk should be added to the monitoring plan after the obstruction is relieved?',
    'After prolonged obstruction, impaired concentrating and tubular reabsorptive function can produce substantial salt and water losses. Initial drainage and relief of discomfort do not establish stable fluid or electrolyte handling.',
    'Anticipate a new complication that can appear after the original mechanical problem is corrected.',
    [
      [
        'Sustained high urine production with volume depletion and electrolyte loss.',
        'Post-obstructive losses can become clinically important and require close circulation, balance and laboratory reassessment.',
      ],
      [
        'Recurrent retention as the only relevant risk until the catheter is removed.',
        'Retention remains relevant, but a patent catheter does not prevent losses caused by abnormal renal concentrating function.',
      ],
      [
        'Progressive fluid overload because a large initial drainage proves ongoing oliguria.',
        'The retained drainage does not establish the later production rate; current measured output must determine the balance assessment.',
      ],
      [
        'An isolated improvement in comfort without a need to reassess circulating volume.',
        'Comfort reflects decompression, while circulating volume and electrolytes can change independently afterward.',
      ],
    ]
  ),
  l.classify(
    6,
    'interpret-response',
    'Classify what each finding tells the team about Leon’s response after decompression.',
    'Falling creatinine, very high new urine production and worsening circulation can occur together. Improved filtration does not guarantee stable tubular salt/water handling, so renal recovery and current safety must be assessed separately.',
    'Distinguish a favorable organ marker from a new complication and verify that the measurements represent the interval being interpreted.',
    [
      { id: 'filtration', text: 'Suggests improving filtration' },
      { id: 'loss', text: 'Supports clinically important ongoing losses' },
      {
        id: 'measurement',
        text: 'Makes the urine-rate interpretation reliable',
      },
    ],
    [
      {
        id: 'creatinine',
        text: 'Creatinine fell from 2.3 to 1.9 mg/dL.',
        correct: 'filtration',
        rationale:
          'The direction is compatible with improved filtration, but does not establish stable blood pressure or electrolyte handling.',
      },
      {
        id: 'circulation',
        text: 'Two hours above 350 mL/hour with dizziness, tachycardia and a falling blood pressure.',
        correct: 'loss',
        rationale:
          'The production trend and clinical signs together support a consequential fluid-loss problem requiring urgent reassessment.',
      },
      {
        id: 'interval',
        text: 'Hourly collection began after the initial retained volume was drained and the bag emptied.',
        correct: 'measurement',
        rationale:
          'This prevents a stored volume from being mistaken for newly produced urine during the later observation interval.',
      },
    ]
  ),
  l.q(
    7,
    'competing-explanations',
    'Which explanation best fits the new hypotension and sodium rise?',
    'Sustained urine losses after relief of obstruction, with dry lungs, tachycardia and increasing sodium, support a deficit developing during post-obstructive diuresis. The falling creatinine does not contradict that explanation.',
    'Choose the explanation that accounts for the timing, fluid findings and laboratory pattern together.',
    [
      [
        'Ongoing urinary water and solute losses are outpacing replacement after decompression.',
        'This integrates the new production rate, circulation changes and rising sodium over the same interval.',
      ],
      [
        'An osmotic diuresis from the earlier glucose administration is the leading cause of the continuing losses.',
        'Glucose administration can affect urine production if significant hyperglycemia develops, but serial glucose remains in range and the sustained post-decompression pattern is more consistent with impaired concentrating and solute handling.',
      ],
      [
        'A low effective circulating volume from cardiac congestion is causing the hypotension and renal changes.',
        'Congestion can impair perfusion, but current clear lungs, verified urinary losses and rising sodium support a loss-related explanation more strongly.',
      ],
      [
        'Mobilization-related orthostatic hypotension explains the dizziness during otherwise uncomplicated renal recovery.',
        'Position change may reveal a deficit, but sustained high measured output and evolving sodium/potassium changes weigh against treating this as an isolated orthostatic episode.',
      ],
    ]
  ),
  l.q(
    8,
    'challenge-reassurance',
    'Which evidence most directly challenges the proposal to return to routine postoperative observation?',
    'Persistent hypotension and rapid electrolyte changes show that the patient is not physiologically stable even though creatinine is improving. Reassessment must judge the response across circulation, volume and electrolytes rather than choosing the most reassuring marker.',
    'Evaluate a proposed reduction in monitoring against the unresolved risk, not against a single improving value.',
    [
      [
        'Blood pressure continues to fall while sodium rises and potassium falls during sustained high urine output.',
        'This combined trend indicates an active loss-related complication that routine observation may miss.',
      ],
      [
        'Creatinine remains above baseline despite adequate catheter drainage and improving potassium.',
        'This supports continued renal follow-up, but the more immediate reason not to de-escalate is current perfusion and electrolyte instability during large ongoing losses.',
      ],
      [
        'The initial retention was substantial and opioid analgesia remains a possible contributor to the emptying problem.',
        'Those facts explain the earlier phase and future retention risk, but are less direct than the current loss-related deterioration in deciding the present observation level.',
      ],
      [
        'Urine output is higher than before catheterization and the earlier hyperkalemia has corrected.',
        'Those changes can be favorable, but their interpretation changes when sustained losses accompany hypotension and a fall toward hypokalemia.',
      ],
    ]
  ),
  l.q(
    9,
    'replace-deliberately',
    'Which nursing recommendation best addresses Leon’s current trajectory?',
    'The team must urgently reassess circulation and prescribe individualized replacement and electrolyte surveillance. A universal replacement fraction or a blanket fluid restriction cannot substitute for the current hemodynamic and laboratory assessment.',
    'Request a measurable, revisable plan that responds to actual losses without independently selecting a fixed replacement prescription.',
    [
      [
        'Seek urgent review for an individualized fluid/electrolyte plan tied to measured losses and repeated circulation checks.',
        'This addresses worsening perfusion and electrolyte shifts while preserving prescribing and reassessment responsibilities.',
      ],
      [
        'Ask to maintain the existing fluid ceiling while potassium replacement is prescribed, then reassess the next balance total.',
        'Potassium needs review, but maintaining an old fluid ceiling without addressing present hypotension and net losses under-prioritizes the circulation problem.',
      ],
      [
        'Propose matching the most recent urine rate one-for-one and keep that rate until the next laboratory round.',
        'Replacement may be necessary, but a fixed full-match plan can perpetuate losses and does not adapt to circulation, oral intake and changing urine composition.',
      ],
      [
        'Request electrolyte replacement first because the creatinine trajectory suggests filtration will correct the fluid problem.',
        'Electrolyte replacement can be part of care, but improving filtration does not ensure that ongoing losses and current hypoperfusion will correct without fluid reassessment.',
      ],
    ]
  ),
  l.build(
    10,
    'loss-plan',
    'Build Leon’s nursing plan for the next hour of monitored care.',
    'Management must distinguish a patent drainage system from stable renal handling. Measured losses, circulation and electrolyte trends should drive a prescribed, repeatedly reviewed replacement plan; a falling creatinine does not close the episode.',
    'Construct a plan that responds to the new loss state while preserving reliable measurement and clear reassessment ownership.',
    [
      [
        'Priority',
        [
          [
            'Arrange urgent bedside review of the hypotension and losses while continuing prescribed monitoring.',
            'This prioritizes the current perfusion problem without abandoning collection of the data needed for treatment decisions.',
          ],
          [
            'Present the loss and laboratory timeline to the senior clinician and obtain an explicit replacement plan.',
            'The plan links therapy to the evolving physiology instead of carrying forward an outdated postoperative fluid assumption.',
          ],
          [
            'Prioritize prescribed potassium replacement and use the next electrolyte result to determine whether fluid review is needed.',
            'Potassium replacement may be necessary, but current hypotension and a large net fluid loss already warrant an integrated circulation and replacement review.',
          ],
          [
            'Maintain the current fluid ceiling while obtaining urine osmolality to distinguish water from solute losses.',
            'Urine studies may refine the mechanism, but obtaining them should not defer review of a replacement plan that is not meeting current circulatory needs.',
          ],
        ],
        'Current perfusion and electrolyte instability require active review even with improving filtration.',
      ],
      [
        'Reassessment',
        [
          [
            'Measure new hourly urine, fluid intake, blood pressure, pulse and prescribed serial electrolytes.',
            'These paired measurements assess the rate of loss and whether the replacement strategy is restoring stability.',
          ],
          [
            'Maintain a time-linked balance record and repeat clinical and laboratory checks at the newly agreed intervals.',
            'The time-linked record permits the team to revise replacement as losses or tolerance change.',
          ],
          [
            'Use serial urine volumes and sodium/potassium results, with blood pressure repeated at the next scheduled medicine time.',
            'The biochemical and loss measurements are valuable, but present hypotension needs a more immediate paired circulation reassessment.',
          ],
          [
            'Follow blood pressure and creatinine while using the combined drainage total as the fluid-loss trend.',
            'Blood pressure is important, but combining the stored bladder volume with new production distorts the current loss rate and replacement assessment.',
          ],
        ],
        'The monitoring must cover excretion, circulation and electrolytes over the same intervals.',
      ],
      [
        'Contingency',
        [
          [
            'Escalate worsening hypotension, reduced alertness, rhythm change or continued losses beyond the agreed plan.',
            'These triggers identify inadequate stabilization or a developing complication before the next routine review.',
          ],
          [
            'Request urgent reassessment if circulation deteriorates or repeat sodium/potassium changes exceed the prescribed review limits.',
            'The trigger links bedside and laboratory changes to an identified clinician rather than a vague instruction to observe.',
          ],
          [
            'Use a new creatinine rise as the trigger for renewed urgent review while continuing the current loss measurements.',
            'Filtration markers can lag behind acute circulatory and electrolyte changes; this trigger could miss a clinically important deterioration before creatinine rises.',
          ],
          [
            'Request review if the next two hourly outputs exceed the current rate, provided the catheter remains patent.',
            'The present losses are already associated with hypotension and electrolyte shifts; further acceleration is not required to signal failure of the plan.',
          ],
        ],
        'A useful contingency names current clinical and biochemical failures of the plan.',
      ],
    ]
  ),
  l.build(
    11,
    'loss-handoff',
    'Construct the handoff for a monitored transfer without presenting Leon as simply recovering from retention.',
    'The receiving team needs the change from obstruction to high ongoing losses, not just the historical drainage amount. The handoff must carry forward the replacement prescription, monitoring intervals and escalation triggers.',
    'Communicate a changing mechanism so the next team does not continue a plan designed for the previous phase.',
    [
      [
        'Current concern',
        [
          [
            'Ongoing high urine losses with hypotension and electrolyte shifts after relief of urinary retention.',
            'This states the current risk and the event that preceded it without equating high output with uncomplicated recovery.',
          ],
          [
            'Creatinine is improving, but circulation and sodium/potassium trends are worsening during sustained diuresis.',
            'This explicitly resolves the misleading impression created by the favorable creatinine result.',
          ],
          [
            'Recovering obstruction-related kidney injury with a remaining potassium replacement requirement.',
            'Recovery of filtration and potassium needs are relevant, but this formulation underplays the ongoing circulation and water-balance problem.',
          ],
          [
            'Postoperative orthostatic symptoms with a substantial urine response to catheterization.',
            'This captures two findings but fails to communicate the sustained measured losses and evolving biochemical instability requiring urgent reassessment.',
          ],
        ],
        'The lead concern must describe the present phase of illness.',
      ],
      [
        'Evidence',
        [
          [
            'Separate the initial 1,100 mL retained drainage from later 360–410 mL hourly production; report BP and electrolyte trends.',
            'The receiving clinician can distinguish a one-time decompression from ongoing measured losses and their consequences.',
          ],
          [
            'Give the timed post-drainage outputs, net documented losses, BP 88/54 and sodium 139 to 147 with potassium now 3.1.',
            'These linked observations show why continued high-level reassessment is needed despite the creatinine decline.',
          ],
          [
            'Report total urine since catheter placement, latest creatinine and current pressure; send the interval chart with the patient.',
            'These data are useful, but verbally separating retained drainage from new production is essential to convey the actual ongoing loss rate.',
          ],
          [
            'Lead with the corrected hyperkalemia and creatinine improvement, then list the current sodium and potassium.',
            'The numbers are accurate, but that emphasis can obscure the new sustained-loss mechanism and perfusion problem unless their time course is explicitly connected.',
          ],
        ],
        'Accurate intervals and current electrolyte directions prevent harmful carryover assumptions.',
      ],
      [
        'Next responsibility',
        [
          [
            'Confirm who reviews the replacement rate, repeat electrolytes and bedside perfusion during the transfer interval.',
            'Clear responsibility prevents an interruption in a plan that must change with the measured losses and circulation.',
          ],
          [
            'Read back the current orders, next blood-draw time and escalation limits with the receiving nurse and clinician.',
            'Read-back turns the handoff into executable surveillance and treatment responsibilities.',
          ],
          [
            'Assign the next electrolyte draw before transfer and ask the receiving clinician to review fluid replacement on arrival.',
            'Sampling needs an owner, but the unresolved hypotension also needs an explicit replacement and escalation plan for the transfer interval.',
          ],
          [
            'Continue the currently charted fluids in transit and ask the next nurse to compare the cumulative balance at the shift change.',
            'Continuity of an order is not enough when it is not meeting current losses; a time-specific clinical review is needed before carrying it through the handoff.',
          ],
        ],
        'The receiving team needs a live, assigned plan rather than automatic continuation of historical orders.',
      ],
    ],
    'handoff'
  ),
]

export const flagshipKidneyTrend: ClinicalCase = {
  id: 'case-challenge-kidney-trend',
  revision: '2026-12-28.1-flagship',
  title: 'The Balance Shift',
  topic: 'Renal and metabolic deterioration',
  summary:
    'Follow changing kidney function, treatment effects and fluid tolerance.',
  progression: 'blooms',
  scoringModel: 'equal-decisions-v1',
  reviewStatus: 'draft',
  practiceCollectionId: 'renal-metabolic',
  studyTopicId: 'renal-metabolic',
  references: [
    {
      title:
        'NICE NG148: acute kidney injury assessment, obstruction and renal replacement decisions',
      url: 'https://www.nice.org.uk/guidance/ng148/chapter/Recommendations',
    },
    {
      title:
        'UK Kidney Association: acute hyperkalemia guideline, updated July 2026',
      url: 'https://www.ukkidney.org/wp-content/uploads/drupal-archive/documents/FINAL%20VERSION%20-%20UKKA%20CLINICAL%20PRACTICE%20GUIDELINE%20-%20MANAGEMENT%20OF%20HYPERKALAEMIA%20IN%20ADULTS%20-%20UPDATED%20JULY%202026_0.pdf',
    },
    {
      title:
        'UK Kidney Association: ECG and cardiac monitoring in hyperkalemia',
      url: 'https://guidelines.ukkidney.org/hyperkalaemia/11-1-ii-hyperkalaemia-in-hospital/11-1-2-ii-hyperkalaemia-in-hospital-14-1-14-2/',
    },
    {
      title:
        'UK Kidney Association: potassium rebound and glucose surveillance after treatment',
      url: 'https://guidelines.ukkidney.org/hyperkalaemia/11-1-ii-hyperkalaemia-in-hospital/11-1-5-ii-hyperkalaemia-in-hospital-17-1-17-2/',
    },
    {
      title: 'NIDDK: treatment of urinary retention',
      url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/urinary-retention/treatment',
    },
    {
      title:
        'Obstructive uropathy: recovery, solute losses and individualized replacement review',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9846865/',
    },
  ],
  variants: [
    {
      id: 'v01',
      label: 'Course A',
      patient: 'Maya, 61',
      handoff:
        'Maya normally manages independently and has no recorded chronic kidney disease. Three days of diarrhea and poor intake preceded this admission. Her last available creatinine was normal. She is being admitted to an acute medical unit; the nurse has the current observations and is asking the team to review renal function and medicines.',
      items: mayaItems.map(refineMayaCaseItem),
    },
    {
      id: 'v02',
      label: 'Course B',
      patient: 'Leon, 74',
      handoff:
        'Leon is recovering from uncomplicated hernia repair. He has a history of a slow urinary stream but no previously recorded kidney impairment. Postoperative analgesia has included prescribed opioid doses. He has been attempting small voids overnight; the nurse is reviewing the urine record and his current discomfort.',
      items: leonItems,
    },
  ],
}
