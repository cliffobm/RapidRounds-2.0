import type { ClinicalCase } from '../clinical-case-types'
import { authorFlagship, type Scene } from './flagship-authoring'

const averyScenes: Scene[] = [
  {
    update:
      '14:00 — Avery arrives with increased breathlessness and sputum. The nurse obtains current observations while the team begins assessment for a COPD exacerbation.',
    observations: [
      'SpO₂ 84% on room air; RR 30 with accessory-muscle use.',
      'He answers in short phrases and remains alert.',
      'Known stable gas last month: pH 7.38, PaCO₂ 52 mmHg, bicarbonate 30 mmol/L.',
      'Prescribed oxygen target during this episode: 88–92%.',
    ],
  },
  {
    update:
      '14:20 — Controlled oxygen brings the saturation into the prescribed range. Avery is still working hard to breathe; the first arterial gas is available.',
    observations: [
      'SpO₂ 91% on controlled oxygen; RR 30.',
      'pH 7.29, PaCO₂ 68 mmHg, bicarbonate 32 mmol/L.',
      'BP 138/82; HR 110; he remains alert and handles secretions.',
      'Prescribed bronchodilator and other initial exacerbation treatment have begun.',
    ],
  },
  {
    update:
      '14:45 — Respiratory acidosis persists after the initial medical treatment. The respiratory team assesses Avery for noninvasive ventilation (NIV). He is cooperative and able to protect his airway.',
    observations: [
      'pH 7.27; PaCO₂ 72 mmHg; SpO₂ 90% on controlled oxygen.',
      'RR 30; ongoing accessory-muscle use.',
      'No vomiting or new airway obstruction; secretions are manageable.',
      'Escalation goals and access to airway support are being confirmed.',
    ],
  },
  {
    update:
      '15:30 — After a monitored NIV trial, Avery says breathing feels easier. The mask is comfortable and the team compares his new observations with the earlier gas.',
    observations: [
      'SpO₂ 91%; RR 24; accessory-muscle use has lessened.',
      'pH 7.30; PaCO₂ 66 mmHg.',
      'He is alert, speaking more easily and clearing secretions.',
      'The prescribed oxygen target is still 88–92%.',
      'A colleague proposes stopping NIV because the saturation is satisfactory.',
    ],
  },
  {
    update:
      '16:00 — Avery is breathing less frequently, but the nurse notices that he repeatedly drifts back to sleep. No opioid or sedative has been administered. The NIV mask remains in place with no major leak reported.',
    observations: [
      'RR 14 with shallow breaths; SpO₂ remains 91%.',
      'Arousable to voice, then quickly drowsy again.',
      'pH 7.22; PaCO₂ 86 mmHg; bicarbonate 34 mmol/L.',
      'BP 104/66; HR 114; no new sedative exposure.',
      'The respiratory/critical-care team is being called urgently.',
    ],
  },
  {
    update:
      '16:05 — The urgent team is at the bedside reassessing ventilation and airway safety. A decision about continuing or changing support is in progress. Prepare the bedside plan and handoff.',
    observations: [
      'A brief initial improvement was followed by worsening acidosis and alertness.',
      'Satisfactory pulse oximetry has not established adequate ventilation.',
      'Current mental status, secretion handling and airway protection require repeated assessment.',
      'Oxygen, ventilatory support and airway interventions follow the urgent team plan.',
      'A named monitoring and escalation owner is needed throughout the transition.',
    ],
  },
]
const a = authorFlagship('flagship-breathing-avery', averyScenes)
const averyItems = [
  a.q(
    0,
    'oxygen-first',
    'Which immediate response best fits Avery’s oxygenation findings?',
    'A saturation of 84% represents significant hypoxemia. Known risk of hypercapnia calls for controlled oxygen titrated to the prescribed range, not withholding oxygen. Clinical assessment and blood gases are needed to evaluate ventilation as well.',
    'Address hypoxemia while obtaining the information needed to monitor a patient at risk of carbon dioxide retention.',
    [
      [
        'Start controlled oxygen to the prescribed 88–92% target while continuing urgent respiratory assessment.',
        'This treats the current hypoxemia and respects the individualized target while ventilation is being assessed.',
      ],
      [
        'Obtain the arterial gas before starting oxygen so the baseline PaCO₂ is not affected.',
        'A baseline gas is useful, but it should not delay oxygen for a markedly hypoxemic patient.',
      ],
      [
        'Increase oxygen until saturation exceeds 96%, then reduce it when the respiratory rate settles.',
        'That target ignores the prescribed range and may expose a hypercapnia-prone patient to unnecessary hyperoxia.',
      ],
      [
        'Repeat the saturation after the first bronchodilator before deciding whether oxygen is needed.',
        'Bronchodilation may help airflow, but the current severe hypoxemia requires oxygen and reassessment now.',
      ],
    ]
  ),
  a.q(
    1,
    'baseline-gas',
    'Which prior result is most useful when interpreting Avery’s first new blood gas?',
    'A known stable pH and PaCO₂ provide a patient-specific baseline. Chronically raised PaCO₂ with renal bicarbonate compensation differs from a new rise accompanied by acidemia, even if both values are above the laboratory reference range.',
    'Retrieve the baseline that helps distinguish chronic adaptation from an acute deterioration.',
    [
      [
        'The stable pH of 7.38 with PaCO₂ 52 mmHg and bicarbonate 30 mmol/L.',
        'The paired acid-base measurements show his compensated baseline and permit a meaningful comparison with the acute gas.',
      ],
      [
        'The highest recorded oxygen saturation during a previous admission.',
        'A past peak saturation does not establish his stable acid-base state or the current degree of ventilatory deterioration.',
      ],
      [
        'The number of rescue inhaler doses prescribed in a usual week.',
        'This adds symptom-management context but cannot distinguish chronic compensated hypercapnia from an acute acidotic change.',
      ],
      [
        'The respiratory rate documented before the last discharge.',
        'Rate is useful context, but does not supply the PaCO₂ and pH baseline needed to interpret acute acid-base change.',
      ],
    ]
  ),
  a.q(
    2,
    'gas-meaning',
    'How should the team describe the new gas compared with Avery’s stable result?',
    'PaCO₂ has risen substantially above Avery’s baseline and pH has fallen into acidemia despite an elevated bicarbonate. This fits an acute respiratory acidosis superimposed on chronic carbon dioxide retention, rather than a compensated baseline state.',
    'Interpret the direction and compensation together; a familiar chronic diagnosis does not make a new acidemia expected or safe.',
    [
      [
        'An acute respiratory acidosis on a background of chronic carbon dioxide retention.',
        'The new PaCO₂ rise and pH fall identify an acute ventilatory deterioration beyond his compensated baseline.',
      ],
      [
        'Compensated chronic carbon dioxide retention without evidence of a new acid-base disturbance.',
        'The pH is now acidemic and PaCO₂ is higher; that combination is not his previously compensated state.',
      ],
      [
        'A primary metabolic acidosis with appropriate compensatory carbon dioxide clearance.',
        'PaCO₂ is rising rather than falling, while bicarbonate is elevated rather than reduced, so that explanation does not fit.',
      ],
      [
        'An isolated oxygenation problem with preserved carbon dioxide elimination.',
        'The saturation improved with oxygen, but the measured PaCO₂ and pH demonstrate impaired ventilation.',
      ],
    ]
  ),
  a.select(
    3,
    'ventilation-cues',
    'Which TWO observations show why saturation alone is insufficient to judge Avery’s response?',
    'Pulse oximetry estimates oxygen saturation, not alveolar ventilation. Persistent respiratory effort and an acidotic rise in PaCO₂ show that carbon dioxide clearance remains inadequate despite oxygen moving the saturation into its target range.',
    'Use distinct measures of oxygenation and ventilation rather than expecting one device to assess both.',
    [
      [
        'PaCO₂ is 68 mmHg with pH 7.29, compared with a stable PaCO₂ of 52 and pH 7.38.',
        'The gas directly demonstrates an acute ventilatory and acid-base deterioration.',
      ],
      [
        'Respiratory rate remains 30 with continuing visible work of breathing.',
        'Persistent effort indicates that the respiratory load has not resolved, even though oxygen saturation has improved.',
      ],
      [
        'Blood pressure remains 138/82 without new peripheral circulatory collapse.',
        'A preserved blood pressure is useful but does not establish whether carbon dioxide clearance has improved.',
      ],
      [
        'The oxygen saturation is within the prescribed range on controlled oxygen.',
        'This is useful evidence of oxygenation response; by itself it does not demonstrate ventilatory failure or recovery.',
      ],
    ],
    [0, 1]
  ),
  a.q(
    4,
    'support-assessment',
    'Which action best supports the team’s next treatment decision?',
    'Persistent hypercapnic respiratory acidosis despite initial treatment warrants urgent assessment for ventilatory support. NIV requires a suitable patient, trained monitoring and an escalation plan; applying a mask without these safeguards is not a complete response.',
    'Connect the treatment indication with the bedside conditions and resources needed to use that treatment safely.',
    [
      [
        'Prepare the monitored NIV pathway and confirm airway suitability, repeat-gas timing and the escalation plan with the team.',
        'This addresses continuing respiratory acidosis while linking treatment to monitoring and access to rescue airway support.',
      ],
      [
        'Increase oxygen above the prescribed target and reassess the need for ventilatory support after the next routine round.',
        'More oxygen does not directly correct inadequate ventilation and can delay appropriate assessment of worsening respiratory acidosis.',
      ],
      [
        'Wait for drowsiness to appear before preparing ventilatory support because Avery can still speak.',
        'Ability to speak does not exclude acute ventilatory failure; waiting for reduced consciousness can lose a safer treatment window.',
      ],
      [
        'Move directly to an unmonitored ward trial because the saturation is already within range.',
        'A target saturation does not remove the need for trained monitoring during treatment of persistent hypercapnic acidosis.',
      ],
    ]
  ),
  a.q(
    5,
    'mask-check',
    'Before NIV starts, which finding would most change the immediate safety plan?',
    'A patient’s ability to protect the airway and manage secretions is central to NIV suitability. New vomiting or loss of airway protection requires immediate team reassessment; oxygen saturation cannot resolve that airway risk.',
    'Identify the finding that changes whether the proposed intervention can be delivered safely, not simply whether it may be useful.',
    [
      [
        'New vomiting with reduced ability to clear the mouth or protect the airway.',
        'This raises aspiration and airway-protection concerns that can require a different support strategy and urgent airway expertise.',
      ],
      [
        'A persistent compensated elevation in bicarbonate compared with the laboratory reference interval.',
        'This supplies chronic acid-base context but does not by itself make the current NIV plan unsafe.',
      ],
      [
        'A history of needing inhaler coaching at a previous outpatient visit.',
        'Past coaching needs may affect education, but do not carry the immediate airway risk of vomiting and impaired protection.',
      ],
      [
        'A saturation within 88–92% while controlled oxygen is being given.',
        'That is the prescribed oxygenation target; it does not override the separate assessment of airway suitability.',
      ],
    ]
  ),
  a.classify(
    6,
    'response-domains',
    'Classify the role of each observation in judging the early NIV response.',
    'Avery shows some early improvement, but the gas remains abnormal. Evaluating oxygenation, ventilation and airway tolerance separately prevents a satisfactory saturation from being mistaken for complete resolution.',
    'Analyze distinct domains of respiratory response before deciding whether support can be reduced.',
    [
      { id: 'oxygen', text: 'Shows oxygenation within the prescribed target' },
      {
        id: 'ventilation',
        text: 'Shows partial ventilatory improvement, not resolution',
      },
      {
        id: 'tolerance',
        text: 'Supports current tolerance and airway suitability',
      },
    ],
    [
      {
        id: 'saturation',
        text: 'SpO₂ is 91% on the current support.',
        correct: 'oxygen',
        rationale:
          'This assesses oxygenation against the prescribed target but cannot establish normal carbon dioxide clearance.',
      },
      {
        id: 'gas',
        text: 'pH rose from 7.27 to 7.30 while PaCO₂ fell from 72 to 66 mmHg.',
        correct: 'ventilation',
        rationale:
          'The direction is favorable, but ongoing acidemia and hypercapnia mean that ventilation has not returned to the stable baseline.',
      },
      {
        id: 'secretions',
        text: 'He is alert, cooperative and clearing secretions with the mask in place.',
        correct: 'tolerance',
        rationale:
          'These findings support present tolerance and protection but must be rechecked if alertness or secretion handling changes.',
      },
    ]
  ),
  a.q(
    7,
    'stop-support',
    'Which response best addresses the proposal to stop NIV because the saturation is satisfactory?',
    'The early fall in PaCO₂ and improvement in work of breathing support a response, but residual acidemia requires ongoing team-directed assessment. Oxygen saturation is not a stand-alone criterion for withdrawing ventilatory support.',
    'Challenge a proposed de-escalation using the unresolved physiologic problem and the full time-linked response.',
    [
      [
        'Continue the prescribed support and reassessment plan because ventilation is improving but respiratory acidosis remains.',
        'This acknowledges the favorable trajectory without treating adequate oxygenation as proof that ventilatory support is no longer needed.',
      ],
      [
        'Try a supervised break on controlled oxygen now and use the next gas to determine whether ventilation remains adequate.',
        'Supervised breaks may become appropriate, but persistent early acidemia and only a brief response make continued support and reassessment the better current plan.',
      ],
      [
        'Request a support increase now because PaCO₂ remains above the population reference interval.',
        'The patient-specific baseline and improving pH matter; a population PaCO₂ target alone does not justify escalating a currently improving support trial.',
      ],
      [
        'Plan step-down care using improved speech and respiratory rate, with repeat gases after arrival.',
        'Clinical improvement is meaningful, but unresolved respiratory acidosis early in NIV treatment calls for monitored reassessment before reducing the care level.',
      ],
    ]
  ),
  a.q(
    8,
    'false-improvement',
    'Which interpretation best fits the lower respiratory rate at 16:00?',
    'A lower rate can signal improvement or fatigue. Here the combination of shallow breaths, drowsiness, rising PaCO₂ and falling pH shows worsening ventilation. Stable saturation during oxygen therapy does not make this a safe respiratory response.',
    'Evaluate an apparently reassuring number against concurrent effort, consciousness and gas exchange.',
    [
      [
        'Worsening ventilatory failure with reduced effective breathing despite saturation remaining within target.',
        'The direction of pH, PaCO₂ and alertness indicates deterioration; the lower rate is not reassuring in this combination.',
      ],
      [
        'Reduced respiratory load with residual chronic hypercapnia and delayed recovery of alertness.',
        'Lower effort can accompany recovery, but the marked PaCO₂ rise above baseline and renewed pH fall argue against this favorable interpretation.',
      ],
      [
        'A new metabolic acid load superimposed on improving ventilation during treatment.',
        'An additional metabolic disorder can coexist, but the large PaCO₂ rise and shallow breathing show that ventilation itself is deteriorating.',
      ],
      [
        'Predominantly oxygen-related carbon dioxide accumulation requiring a lower oxygen target before reassessing support.',
        'Excess oxygen can worsen hypercapnia, but the saturation is in the prescribed range without a documented oxygen increase; worsening breathing and alertness require urgent support reassessment, not a lower target as the leading response.',
      ],
    ]
  ),
  a.q(
    9,
    'urgent-review',
    'What should the nurse prioritize while the urgent team assesses Avery?',
    'Reduced alertness and worsening respiratory acidosis during NIV raise concern for failing support and airway risk. The nurse should maintain immediate bedside assessment, call for airway-capable support and prepare for the team’s next decision rather than wait for another saturation change.',
    'Escalate failure of the current support strategy using the clinical and gas trajectory, while protecting continuity of bedside care.',
    [
      [
        'Stay with Avery, reassess airway protection and breathing, and prepare for the airway-capable team’s support decision.',
        'This addresses the rapidly evolving airway and ventilation risks while the senior team determines the next support strategy.',
      ],
      [
        'Request mask and ventilator optimization, with another gas before deciding whether airway expertise is needed.',
        'Device optimization may be appropriate in parallel, but worsening alertness and acidosis make delaying airway-capable review until another gas the key problem.',
      ],
      [
        'Prioritize reducing oxygen concentration within the target and repeat the gas after that adjustment.',
        'Titration remains important, but the existing target saturation and shallow breathing make an oxygen adjustment an incomplete response to current ventilatory and airway risk.',
      ],
      [
        'Arrange an urgent chest radiograph to identify a new pulmonary complication before changing the support plan.',
        'Imaging can help identify a cause, but should occur alongside immediate airway and ventilation reassessment rather than determine when it begins.',
      ],
    ]
  ),
  a.build(
    10,
    'ventilation-plan',
    'Build the bedside plan while the team determines whether Avery needs a change in ventilatory support.',
    'A safe plan keeps oxygenation, ventilation and airway protection visible as separate responsibilities. It includes urgent clinical reassessment and a defined response to deteriorating consciousness instead of relying on the oximeter.',
    'Construct an executable bridge plan for a patient whose support response has changed direction.',
    [
      [
        'Immediate coordination',
        [
          [
            'Maintain bedside assessment and the current team-directed support while obtaining an urgent airway and ventilation decision.',
            'This preserves care continuity while rapidly addressing failure of the current support approach.',
          ],
          [
            'Give a time-linked urgent handoff to respiratory/critical care and prepare the equipment and staff for their airway plan.',
            'Preparation and an evidence-based handoff reduce delay without independently choosing the invasive intervention.',
          ],
          [
            'Request immediate mask and pressure optimization, then use a repeat gas to decide whether to call the airway-capable team.',
            'Mask and pressure assessment may help, but worsening consciousness and acidosis require airway-capable involvement now rather than after a further support trial.',
          ],
          [
            'Prioritize secretion sampling and urgent chest imaging to identify why the original NIV response has reversed.',
            'Investigating the trigger is appropriate, but it does not replace immediate reassessment and continuity of airway and ventilation support.',
          ],
        ],
        'The response must preserve ventilation and airway safety during an urgent expert decision.',
      ],
      [
        'Monitoring',
        [
          [
            'Assess consciousness, airway protection, secretion handling, effort, rhythm and the prescribed repeat gases alongside saturation.',
            'These measures cover the domains that can deteriorate despite a satisfactory oxygen saturation.',
          ],
          [
            'Trend the same bedside findings continuously and ensure repeat-gas collection and review have named owners.',
            'A clear schedule and result owner make the support response actionable rather than leaving abnormal gases unreviewed.',
          ],
          [
            'Trend saturation, mask leak and respiratory rate, and obtain the next gas before repeating the consciousness assessment.',
            'Those measurements assess parts of support performance, but deteriorating consciousness and airway protection need repeated clinical assessment during the sampling interval.',
          ],
          [
            'Prioritize repeat gases and ventilator readings, with secretion handling reassessed during the next scheduled mask break.',
            'Gas and device readings are valuable, but the new drowsiness means airway protection cannot wait for a scheduled break.',
          ],
        ],
        'Monitoring needs direct evidence of ventilation and airway safety, as well as oxygenation.',
      ],
      [
        'Contingency',
        [
          [
            'Escalate immediately if alertness, secretion clearance, respiratory effort or circulation worsens during the review.',
            'These changes can signal loss of NIV suitability or a need for immediate airway intervention.',
          ],
          [
            'Activate the agreed emergency response for worsening airway protection or breathing rather than waiting for a saturation fall.',
            'The trigger addresses the likely mode of deterioration instead of using only an oxygenation threshold.',
          ],
          [
            'Use further pH deterioration on the next gas as the trigger for immediate airway escalation.',
            'A gas threshold can inform the plan, but new inability to protect the airway or worsening breathing requires action even before the next result.',
          ],
          [
            'Escalate if saturation leaves the target despite oxygen adjustment, while continuing the existing gas schedule.',
            'That captures oxygenation failure but misses worsening carbon dioxide clearance, consciousness or airway protection while saturation remains supported.',
          ],
        ],
        'The contingency must respond to clinical deterioration while a definitive support decision is being made.',
      ],
    ]
  ),
  a.build(
    11,
    'respiratory-handoff',
    'Assemble the urgent handoff so the next clinician can distinguish oxygenation from the failing ventilation.',
    'The handoff must make the reversal after initial improvement explicit. Baseline hypercapnia matters, but the acute pH fall, PaCO₂ rise and mental-status change determine the current urgency.',
    'Create a handoff that communicates the trajectory and asks for a concrete airway/ventilation decision.',
    [
      [
        'Leading concern',
        [
          [
            'Worsening acute-on-chronic ventilatory failure with new drowsiness during NIV.',
            'This accurately names the current physiologic and airway concern rather than reporting saturation alone.',
          ],
          [
            'Initial NIV improvement has reversed; carbon dioxide and acidosis are increasing while alertness falls.',
            'The change in direction explains why the current support plan needs urgent reassessment.',
          ],
          [
            'COPD exacerbation with adequate oxygenation and persistent hypercapnia awaiting another treatment response.',
            'This describes part of the problem but underemphasizes the acute reversal, worsening acidemia and new drowsiness that require an urgent support decision.',
          ],
          [
            'Difficulty tolerating noninvasive support after an initially favorable respiratory response.',
            'Tolerance needs assessment, but the key current evidence is worsening ventilation and alertness, not merely discomfort with the mask.',
          ],
        ],
        'The leading concern should identify the failed physiologic function and its immediate consequence.',
      ],
      [
        'Evidence',
        [
          [
            'Report pH 7.27 to 7.30 to 7.22, PaCO₂ 72 to 66 to 86, and the new shallow breathing and drowsiness.',
            'This sequence conveys the initial response, subsequent failure and bedside changes driving the urgency.',
          ],
          [
            'State the stable gas, the current acidotic gas, support timing, target saturation and absence of a sedative exposure.',
            'These facts distinguish chronic baseline adaptation from the current acute deterioration and provide treatment context.',
          ],
          [
            'Give the current gas, saturation and mask-leak estimate, with the earlier response available in the chart.',
            'Current data are important, but the previous improvement and subsequent reversal help the receiving team judge how the support trial has failed.',
          ],
          [
            'State his chronic PaCO₂ baseline and current oxygen target, then describe his reduced alertness.',
            'Those facts add context, but the acute pH/PaCO₂ sequence is needed to distinguish baseline hypercapnia from worsening ventilatory failure.',
          ],
        ],
        'Concise communication still needs the time-linked data that distinguish response from support failure.',
      ],
      [
        'Requested next step',
        [
          [
            'Request immediate assessment of airway protection and the next ventilation strategy, with a named bedside and repeat-gas owner.',
            'This turns the concern into an urgent decision and preserves responsibility for ongoing surveillance.',
          ],
          [
            'Confirm the support and escalation plan now, including who remains with Avery during any transfer or equipment change.',
            'Clear transition responsibilities prevent a gap in airway and ventilation support.',
          ],
          [
            'Request another short NIV optimization trial and a repeat gas before the receiving team determines its airway plan.',
            'Optimization may occur in parallel, but the current consciousness change needs an airway plan now rather than after a further timed trial.',
          ],
          [
            'Confirm repeat-gas collection and transfer the airway assessment responsibility after the next support check.',
            'The next gas needs an owner, but a handoff must also assign immediate responsibility for airway protection during the transition.',
          ],
        ],
        'The request must address the urgent decision and assign the care needed while it is made.',
      ],
    ],
    'handoff'
  ),
]

const samiraScenes: Scene[] = [
  {
    update:
      '09:00 — Samira arrives with worsening breathlessness. She has known heart failure with reduced ejection fraction and has needed extra pillows for three nights. She is sitting upright while the nurse begins assessment.',
    observations: [
      'RR 28; SpO₂ 88% on room air; BP 174/100; HR 112.',
      'Bilateral crackles and ankle edema; weight 2.4 kg above her recent clinic value.',
      'She is alert, speaking in short sentences and reports no new chest pain.',
      'Creatinine 1.4 mg/dL; recent baseline 1.2 mg/dL.',
    ],
  },
  {
    update:
      '09:20 — Breathlessness has increased during urgent team assessment. Initial investigations support pulmonary congestion; treatment is being prescribed.',
    observations: [
      'RR 34; BP 196/110; SpO₂ 90% on 4 L/min oxygen.',
      'pH 7.28; PaCO₂ 48 mmHg; PaO₂ 58 mmHg.',
      'Chest radiograph: bilateral pulmonary edema.',
      'She is alert but tiring; ECG shows sinus tachycardia without ST elevation.',
      'No known chronic hypercapnia; the team has specified an individualized oxygen plan.',
    ],
  },
  {
    update:
      '09:35 — The team prescribes acute heart-failure treatment and considers noninvasive respiratory support in monitored care. The nurse prepares the orders and establishes the response measures.',
    observations: [
      'Severe breathlessness and acidemia persist.',
      'The clinician has ordered IV diuretic therapy and a closely monitored vasodilator plan.',
      'Blood pressure and renal/electrolyte surveillance are included in the orders.',
      'She remains able to protect her airway; a rapid escalation plan is available.',
    ],
  },
  {
    update:
      '10:30 — After team-directed respiratory and medical treatment, Samira can speak more comfortably. The nurse assesses whether the whole response is favorable.',
    observations: [
      'RR 24; SpO₂ 96% on the current support.',
      'BP 132/78, HR 106; she remains alert.',
      'Crackles persist; urine 110 mL in the last hour.',
      'The available creatinine is the admission result of 1.4 mg/dL; repeat renal tests are planned.',
      'Breathlessness has eased, but no plan to reduce monitoring has been agreed.',
    ],
  },
  {
    update:
      '11:30 — Samira’s saturation remains satisfactory, but she feels faint and her hands are cool. The nurse checks the trend before continuing scheduled treatment.',
    observations: [
      'BP 88/56; HR 120; cool peripheries; capillary refill four seconds.',
      'Urine 15 mL in the last hour; repeat renal tests have not yet returned.',
      'RR 24; SpO₂ 96% on support; residual crackles.',
      'No overt bleeding; rhythm remains sinus tachycardia.',
      'The vasodilator and diuretic plan requires immediate clinician reassessment.',
    ],
  },
  {
    update:
      '11:35 — Urgent senior review is underway. The team is weighing treatment-related hemodynamic intolerance, persistent congestion and reduced cardiac output. The mechanism has not yet been established.',
    observations: [
      'Respiratory comfort improved earlier, then hypotension and low urine developed.',
      'Current oxygenation is supported and does not establish adequate organ perfusion.',
      'Residual congestion and a falling blood pressure create competing treatment needs.',
      'Medication, fluid and respiratory-support decisions remain team-directed.',
      'Prepare a monitored care plan and a concise escalation handoff.',
    ],
  },
]
const s = authorFlagship('flagship-breathing-samira', samiraScenes)
const samiraItems = [
  s.q(
    0,
    'congestion-pattern',
    'Which combination most strongly supports pulmonary congestion as a cause of Samira’s breathlessness?',
    'Orthopnea, bilateral crackles, edema and recent weight gain fit elevated filling pressures and fluid accumulation in a patient with known heart failure. No single sign establishes the cause, so acute assessment still considers competing cardiac and pulmonary problems.',
    'Recognize a coherent clinical pattern while preserving the need to assess additional causes of deterioration.',
    [
      [
        'Increasing pillow use, bilateral crackles and weight gain above her recent baseline.',
        'The linked respiratory and fluid findings support congestion more strongly than an isolated vital sign or diagnosis label.',
      ],
      [
        'Sinus tachycardia, anxiety about admission and a previously low ejection fraction.',
        'These findings matter but are less specific to current pulmonary congestion without the accompanying lung and balance pattern.',
      ],
      [
        'A mildly increased creatinine with no current report of chest pain.',
        'Renal change and absence of pain cannot establish the cause of breathlessness or exclude an acute cardiac problem.',
      ],
      [
        'Hypertension, preserved alertness and the ability to remain seated upright.',
        'These observations help assess severity and support needs but are not the most direct combined evidence of congestion.',
      ],
    ]
  ),
  s.q(
    1,
    'assess-support',
    'Which observation is most useful for tracking the immediate respiratory response after oxygen is started?',
    'A saturation must be interpreted with its oxygen delivery and the patient’s work of breathing. The same saturation on a higher oxygen dose can conceal deterioration, and reduced effort can mean improvement or fatigue depending on the accompanying findings.',
    'Record the support required to achieve a measurement so later observations remain clinically comparable.',
    [
      [
        'Document saturation together with oxygen delivery, respiratory effort, rate and alertness.',
        'This records both the measured response and the amount of support and work required to achieve it.',
      ],
      [
        'Document the highest saturation reached without recording the delivery device.',
        'A peak value without its support context can make a later rising oxygen requirement invisible.',
      ],
      [
        'Use the patient’s preferred sitting position as the primary respiratory outcome.',
        'Comfort and position are relevant but do not replace serial assessment of oxygenation, effort and consciousness.',
      ],
      [
        'Use the blood pressure response as a substitute for repeated respiratory assessment.',
        'Hemodynamic and respiratory responses can diverge, so pressure alone cannot assess the breathing response.',
      ],
    ]
  ),
  s.q(
    2,
    'afterload',
    'How could Samira’s marked hypertension worsen this episode of pulmonary congestion?',
    'High systemic pressure increases the resistance against which the left ventricle ejects. In a vulnerable ventricle, increased afterload can elevate left-sided filling pressure and pulmonary capillary hydrostatic pressure, worsening alveolar/interstitial fluid accumulation.',
    'Explain how a circulatory change can worsen gas exchange rather than treating the high blood pressure and breathlessness as unrelated findings.',
    [
      [
        'Greater resistance to ventricular ejection can raise left-sided filling and pulmonary capillary pressures.',
        'This connects afterload with pressure-driven pulmonary fluid accumulation and impaired gas exchange.',
      ],
      [
        'Higher arterial pressure establishes that forward cardiac output and renal perfusion are adequate.',
        'Arterial pressure alone does not establish effective forward flow or exclude high filling pressures and organ congestion.',
      ],
      [
        'Hypertension produces a primary loss of respiratory drive independent of the cardiac findings.',
        'This does not explain the congestion pattern and radiograph as well as the hemodynamic effect on a vulnerable ventricle.',
      ],
      [
        'The pressure rise indicates that the pulmonary fluid must be caused by excess oral intake alone.',
        'Pressure redistribution and ventricular dysfunction can worsen pulmonary congestion; the findings do not establish one intake-related cause.',
      ],
    ]
  ),
  s.q(
    3,
    'support-indication',
    'What makes urgent assessment for noninvasive respiratory support particularly relevant now?',
    'Noninvasive support is not a routine requirement for every episode of heart failure. Severe dyspnea with acidemia and persistent hypoxemia during acute pulmonary edema warrants prompt assessment, including airway suitability and a plan for deterioration.',
    'Match the indication and urgency of support to the current severity instead of applying a device to a diagnosis alone.',
    [
      [
        'Severe ongoing dyspnea with acidemia and impaired oxygenation despite initial oxygen.',
        'This combination supports urgent assessment for respiratory support while medical treatment addresses the congestion.',
      ],
      [
        'The previous low ejection fraction, regardless of current respiratory severity.',
        'A historical ventricular measurement alone does not establish a need for acute noninvasive respiratory support.',
      ],
      [
        'The mildly elevated creatinine without evidence of current renal replacement need.',
        'Renal function affects management but does not directly explain why respiratory support is urgent at this moment.',
      ],
      [
        'The absence of ST elevation, which makes further acute assessment unnecessary.',
        'An ECG without ST elevation does not exclude other acute cardiac problems or resolve severe pulmonary edema.',
      ],
    ]
  ),
  s.q(
    4,
    'response-plan',
    'Which nursing preparation best supports safe delivery of the prescribed treatment?',
    'The respiratory, circulatory and renal effects of acute heart-failure treatment need coordinated reassessment. Medication administration without tracking pressure, oxygen need and urine output can miss either lack of benefit or hemodynamic intolerance.',
    'Plan how benefit and harm will be recognized before treatment-related changes are interpreted.',
    [
      [
        'Establish frequent pressure and respiratory checks, measured urine output and the ordered renal/electrolyte follow-up.',
        'These measures assess congestion response and potential circulatory, renal and electrolyte complications.',
      ],
      [
        'Record the initial weight and defer repeat bedside observations until the diuretic response is complete.',
        'Weight helps establish balance but cannot detect rapid changes in pressure, work of breathing or oxygen need.',
      ],
      [
        'Judge treatment benefit from the first increase in urine output before repeating blood pressure.',
        'Diuresis is one response measure; it does not ensure that circulation tolerates the treatment.',
      ],
      [
        'Use the current blood pressure to set an automatic schedule of further vasodilator doses without reassessment.',
        'The pressure and perfusion response can change quickly, requiring the explicit prescription and current reassessment.',
      ],
    ]
  ),
  s.select(
    5,
    'paired-outcomes',
    'Which TWO trends are most important to evaluate together during Samira’s initial treatment?',
    'Relief of pulmonary congestion is valuable only when interpreted with circulation and organ perfusion. A more comfortable patient with falling pressure or decreasing urine may need a different plan even while oxygenation improves.',
    'Choose paired outcomes that show both the intended physiologic benefit and a potential cost of treatment.',
    [
      [
        'Breathing effort and the oxygen or ventilatory support needed to maintain the prescribed target.',
        'This assesses improvement in respiratory distress and gas exchange while accounting for support intensity.',
      ],
      [
        'Blood pressure, peripheral perfusion and measured urine output over the same interval.',
        'These observations help reveal whether circulation and organ perfusion tolerate the changing treatment.',
      ],
      [
        'The date of the previous echocardiogram and the number of pillows owned at home.',
        'These details provide history but do not assess the immediate paired benefit and harm of the current treatment.',
      ],
      [
        'The admission weight and a single normal-looking rhythm strip before treatment.',
        'These baseline observations cannot replace serial assessment of respiratory and hemodynamic response.',
      ],
    ],
    [0, 1]
  ),
  s.classify(
    6,
    'partial-response',
    'How does each observation contribute to evaluating the early response?',
    'Samira shows respiratory improvement, but she still has pulmonary findings and requires support. An early urine response is useful without proving durable renal or circulatory stability. Different response domains must be evaluated together over time.',
    'Separate evidence of improvement from residual disease and avoid interpreting a single response as complete recovery.',
    [
      { id: 'benefit', text: 'Supports an early respiratory benefit' },
      { id: 'residual', text: 'Shows unresolved congestion or support need' },
      { id: 'trend', text: 'Needs continued circulatory and renal trending' },
    ],
    [
      {
        id: 'comfort',
        text: 'She speaks more comfortably and respiratory rate fell from 34 to 24.',
        correct: 'benefit',
        rationale:
          'These changes support reduced distress, although they do not independently establish that gas exchange and circulation are stable.',
      },
      {
        id: 'lungs',
        text: 'Crackles persist and SpO₂ 96% is achieved on the current respiratory support.',
        correct: 'residual',
        rationale:
          'The supported saturation and persistent lung findings should not be mistaken for resolution of the underlying congestion.',
      },
      {
        id: 'kidney',
        text: 'Blood pressure fell to 132/78 and urine is 110 mL/hour; repeat renal tests are pending.',
        correct: 'trend',
        rationale:
          'This interval may represent a tolerable early response, but serial circulation and renal measurements are needed to identify a later adverse trend.',
      },
    ]
  ),
  s.q(
    7,
    'compare-claims',
    'Which statement best summarizes Samira’s status at 10:30?',
    'Less breathlessness and a lower respiratory rate are favorable, but supported oxygenation and residual crackles show that assessment is ongoing. An early improvement must not be equated with stable circulation throughout the remainder of treatment.',
    'Choose a summary that acknowledges benefit without erasing residual disease or the need to evaluate subsequent tolerance.',
    [
      [
        'Respiratory distress has improved, but congestion and treatment tolerance still require monitored reassessment.',
        'This accurately captures the favorable change and the domains that remain unresolved.',
      ],
      [
        'The respiratory response supports reducing monitoring now, with the pending laboratory results determining later follow-up.',
        'The response is encouraging, but residual congestion and early treatment dynamics mean a monitoring reduction should follow an agreed overall reassessment, not be inferred from comfort alone.',
      ],
      [
        'Residual crackles justify escalating the existing treatment intensity before the next circulation check.',
        'Residual congestion needs attention, but current hemodynamic tolerance and trajectory must be assessed before intensifying treatment.',
      ],
      [
        'The blood pressure decline should be treated as the main sign of low cardiac output despite improved speech and urine.',
        'The fall deserves surveillance, but the current pressure, alertness and urine response do not yet establish a low-output shock state.',
      ],
    ]
  ),
  s.q(
    8,
    'perfusion-change',
    'Which interpretation best explains why the 11:30 assessment changes the urgency?',
    'New hypotension, cool skin, delayed capillary refill and oliguria indicate impaired perfusion. The cause may include treatment-related hemodynamic intolerance, low forward flow or other contributors. A satisfactory supported saturation does not resolve those circulatory concerns.',
    'Recognize that oxygenation and perfusion can diverge, and retain diagnostic uncertainty while acting on the new instability.',
    [
      [
        'There is new evidence of impaired perfusion despite earlier respiratory improvement; the mechanism needs urgent review.',
        'The combined circulation and renal findings justify escalation without prematurely naming one treatment or mechanism as the sole cause.',
      ],
      [
        'Effective decongestion has exposed intravascular depletion, making volume replacement the next established priority.',
        'Depletion is one possibility, but residual congestion and an unestablished mechanism mean the evidence supports urgent reassessment rather than treating that explanation as settled.',
      ],
      [
        'Persistent venous congestion is the main driver of low urine, so further decongestion is the immediate priority.',
        'Congestion can impair renal function, but the new hypotension and cool peripheries require assessment of forward flow and treatment tolerance before choosing that response.',
      ],
      [
        'The pressure fall is an acceptable afterload response provided oxygenation remains supported.',
        'A pressure reduction can be beneficial, but associated cool skin, delayed refill and oliguria argue that this response is not currently well tolerated.',
      ],
    ]
  ),
  s.q(
    9,
    'competing-needs',
    'What is the most appropriate nursing response before continuing the scheduled hemodynamically active treatment?',
    'The new low pressure and perfusion signs require immediate senior reassessment of the treatment plan and current physiology. Residual crackles do not justify automatic additional diuresis or vasodilation, and hypotension does not establish that an unassessed fluid bolus is appropriate.',
    'Escalate competing treatment needs with current evidence instead of applying a reflex response to one abnormal finding.',
    [
      [
        'Escalate the new perfusion findings now and obtain immediate review of the next doses and fluid/respiratory plan.',
        'This recognizes the changed tolerance and preserves clinician-directed decisions while urgent bedside assessment continues.',
      ],
      [
        'Request a cautious prescribed fluid challenge as the first response, then judge whether the next diuretic dose is tolerated.',
        'A selected patient may need fluid, but hypotension with residual pulmonary congestion requires immediate integrated assessment before choosing that pathway.',
      ],
      [
        'Prioritize a further prescribed diuretic response and reassess blood pressure when the next urine total is available.',
        'Persistent congestion can justify decongestion, but a new perfusion deficit makes waiting for a further diuretic response the wrong decision sequence.',
      ],
      [
        'Obtain urgent bedside cardiac imaging and repeat renal tests before asking the team to revise the next doses.',
        'Those investigations may clarify mechanism, but the immediate medication and perfusion review must proceed while they are arranged.',
      ],
    ]
  ),
  s.build(
    10,
    'perfusion-plan',
    'Build the immediate nursing plan while the team reassesses Samira’s competing respiratory and circulatory needs.',
    'The plan must keep both congestion and perfusion in view. A monitored, team-directed reassessment of medications, respiratory support and fluids is safer than automatically repeating treatment for the original presentation or assuming one mechanism for the hypotension.',
    'Construct a plan that responds to a changed physiologic balance and explicitly tests whether the revised treatment is tolerated.',
    [
      [
        'Immediate coordination',
        [
          [
            'Obtain urgent bedside review of the hypotension and oliguria before continuing the hemodynamically active treatment plan.',
            'This addresses the new instability and gives the team a chance to revise treatment against the current physiology.',
          ],
          [
            'Report the pressure, perfusion and urine trend with residual congestion, and confirm the revised medication and support orders.',
            'The combined handoff supports a balanced decision rather than treatment of either congestion or pressure in isolation.',
          ],
          [
            'Request a further prescribed decongestion trial and judge the need for escalation from the next urine and pressure response.',
            'Further decongestion may be considered, but the new perfusion deficit requires an integrated bedside decision before another response trial is used to decide urgency.',
          ],
          [
            'Propose a prescribed cautious fluid challenge, then reassess whether respiratory support can be reduced.',
            'Fluid may be appropriate for selected mechanisms, but persistent congestion and unknown cause mean a fluid-first strategy should not replace immediate hemodynamic reassessment.',
          ],
        ],
        'The new perfusion problem changes the treatment decision while the residual respiratory problem remains relevant.',
      ],
      [
        'Reassessment',
        [
          [
            'Trend pressure, pulse, capillary refill, alertness, urine output and respiratory support needs with the ordered laboratory checks.',
            'These measures test organ perfusion and congestion together as the team revises the treatment.',
          ],
          [
            'Use paired circulatory and respiratory observations, and assign who reviews the next renal/electrolyte results.',
            'A named owner and paired trends make it possible to detect either deterioration or intolerance promptly.',
          ],
          [
            'Trend pressure and urine with the next renal profile, and reassess respiratory effort when oxygen delivery needs to change.',
            'These measures cover circulation, but waiting for an oxygen-delivery change can miss worsening effort or congestion while saturation remains supported.',
          ],
          [
            'Track oxygen requirement, lung findings and fluid balance, using repeat renal tests to judge the perfusion response.',
            'Those observations are useful, but organ-perfusion assessment also needs current pressure, peripheral findings and alertness rather than waiting for creatinine to change.',
          ],
        ],
        'The outcome measures must cover benefit and harm over the same treatment interval.',
      ],
      [
        'Contingency',
        [
          [
            'Escalate worsening hypotension, mental-status change, rhythm disturbance or increasing respiratory support immediately.',
            'These triggers cover further circulatory and respiratory deterioration while the mechanism is still being established.',
          ],
          [
            'Activate the agreed urgent-response pathway if perfusion or breathing worsens, and bring the treatment timeline to the review.',
            'The contingency is executable without waiting for a single diagnostic label or the next routine blood draw.',
          ],
          [
            'Use a further increase in oxygen requirement as the main trigger for urgent review of the treatment plan.',
            'This would detect respiratory deterioration but could miss worsening circulation while the current oxygen support maintains saturation.',
          ],
          [
            'Request renewed review if the next creatinine rises while continuing the current pressure and urine chart.',
            'Renal tests add context, but can lag behind immediate clinical perfusion changes; bedside deterioration needs an earlier trigger.',
          ],
        ],
        'The response threshold must reflect current instability, including deterioration outside the oxygenation measure.',
      ],
    ]
  ),
  s.build(
    11,
    'cardiac-handoff',
    'Construct the handoff that explains why Samira needs urgent reassessment despite easier breathing.',
    'A useful escalation handoff conveys the sequence from respiratory benefit to new circulatory deterioration. It states what is uncertain, supplies the evidence and identifies the immediate decision needed without asserting an unproven cause.',
    'Create an evidence-based handoff that preserves uncertainty while making the urgency and next responsibilities clear.',
    [
      [
        'Current concern',
        [
          [
            'New impaired perfusion after an initial respiratory response, with residual pulmonary congestion.',
            'This accurately expresses both the new circulatory threat and the remaining respiratory problem.',
          ],
          [
            'Hypotension, cool skin and oliguria now complicate the acute heart-failure treatment course.',
            'The summary directs attention to current organ perfusion instead of reporting only the initial presentation.',
          ],
          [
            'Improving pulmonary congestion with possible treatment-related renal hypoperfusion.',
            'That is a plausible hypothesis, but the handoff should convey current systemic perfusion signs and preserve uncertainty about the mechanism rather than center on renal effects alone.',
          ],
          [
            'Persistent fluid overload with an incomplete diuretic response and a need for further decongestion.',
            'Congestion remains relevant, but this emphasis fails to foreground the new hypotension and cool peripheries that may change what treatment is tolerated.',
          ],
        ],
        'Lead with the current combined problem and avoid an unproven causal label.',
      ],
      [
        'Evidence',
        [
          [
            'Report BP 196/110 to 132/78 to 88/56, cool skin, urine falling to 15 mL/hour and the recent treatment timeline.',
            'This linked sequence helps the receiving team evaluate hemodynamic response and its relationship to interventions.',
          ],
          [
            'Include the earlier breathing improvement, current support, residual crackles, oliguria and pending renal tests.',
            'Both benefit and emerging harm are necessary to understand why the plan now needs reassessment.',
          ],
          [
            'Report the latest pressure and urine output with the current oxygen requirement; send the intervention record separately.',
            'The current values establish severity, but linking them to the earlier response and treatment timing is important to the immediate revised plan.',
          ],
          [
            'Describe the prior ventricular function, residual crackles and current renal tests awaiting review.',
            'These facts provide cardiac and congestion context, but the pressure/perfusion trajectory needs to be spoken explicitly during this urgent handoff.',
          ],
        ],
        'The evidence must make the change in trajectory visible rather than simply list isolated values.',
      ],
      [
        'Next responsibility',
        [
          [
            'Request an immediate perfusion/congestion assessment and confirmation of the next treatment, monitoring and escalation orders.',
            'This asks for the decision currently needed and supports an executable revised plan.',
          ],
          [
            'Confirm a monitored destination and who owns bedside review, medication decisions and pending renal/electrolyte results.',
            'Clear ownership prevents the deteriorating patient from being left between treatment teams.',
          ],
          [
            'Request urgent imaging and renal tests, using those results to determine when the next medication review occurs.',
            'The investigations may help determine the cause, but the hemodynamically active orders need reassessment while those results are pending.',
          ],
          [
            'Assign the next pressure and urine observations and ask the receiving team to finalize the treatment contingency after transfer.',
            'Observation ownership is necessary, but the handoff must also make the interim treatment and escalation plan executable during transfer.',
          ],
        ],
        'A concise handoff still needs a specific current decision and assigned follow-up responsibilities.',
      ],
    ],
    'handoff'
  ),
]

export const flagshipBreathingChange: ClinicalCase = {
  id: 'case-challenge-breathing-change',
  revision: '2026-12-17.1-flagship',
  title: 'The Second Look',
  topic: 'Cardiorespiratory deterioration',
  summary: 'Reassess breathing, treatment response and organ perfusion.',
  progression: 'blooms',
  scoringModel: 'equal-decisions-v1',
  reviewStatus: 'draft',
  practiceCollectionId: 'pulm_template',
  studyTopicId: 'assessment-safety',
  references: [
    {
      title:
        'NICE NG115: COPD exacerbations, blood gases and noninvasive ventilation',
      url: 'https://www.nice.org.uk/guidance/ng115/chapter/Recommendations',
    },
    {
      title:
        'Australian Commission: COPD Clinical Care Standard and controlled oxygen',
      url: 'https://www.safetyandquality.gov.au/clinical-care-standards/chronic-obstructive-pulmonary-disease',
    },
    {
      title: 'ERS/ATS: noninvasive ventilation in acute respiratory failure',
      url: 'https://publications.ersnet.org/content/erj/50/2/1602426',
    },
    {
      title:
        'NICE CG187: acute heart failure, respiratory support and treatment monitoring',
      url: 'https://www.nice.org.uk/guidance/cg187/chapter/Recommendations',
    },
    {
      title: 'NICE CG50: recognizing and responding to deterioration',
      url: 'https://www.nice.org.uk/guidance/cg50/chapter/Recommendations',
    },
  ],
  variants: [
    {
      id: 'v01',
      label: 'Course A',
      patient: 'Avery, 67',
      handoff:
        'Avery has COPD and a documented stable carbon dioxide level above the laboratory reference interval. He normally speaks comfortably and manages his own inhalers. A day of increased sputum and breathlessness has prompted hospital assessment. His escalation preferences are being checked with him while he is alert.',
      items: averyItems,
    },
    {
      id: 'v02',
      label: 'Course B',
      patient: 'Samira, 72',
      practiceCollectionId: 'multisystem_core_shock',
      topic: 'Shock & perfusion',
      handoff:
        'Samira has chronic heart failure with reduced ejection fraction and normally walks around her home without breathlessness at rest. She has had worsening sleep and exertional tolerance over three days. The acute team is assessing the current episode while the nurse establishes her baseline, medicines and recent fluid history.',
      items: samiraItems,
    },
  ],
}
