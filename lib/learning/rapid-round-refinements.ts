import type { RapidRound, RoundPrompt } from './rapid-rounds-model'

type Teaching = {
  summary: NonNullable<RapidRound['summary']>
  normal: string
  change: string
  reassess: string
  concepts: string[]
  workshop: NonNullable<RapidRound['workshop']>
}
// Original teaching cases, not predictive patient simulations. Alternative
// updates are authored comparisons; a learner's prose is never auto-graded.
const teaching: Record<string, Teaching> = {
  'a-change-in-breathing': {
    summary: {
      situation:
        'Pneumonia on a medical ward. You are the bedside RN; the escalation team is available.',
      baseline: [
        { label: 'Breathing', value: 'RR 20/min · comfortable speech' },
        { label: 'Oxygen', value: 'SpO₂ 95% · prescribed 2 L/min' },
        { label: 'Target', value: '94–98%' },
        { label: 'Cognition', value: 'Alert' },
      ],
    },
    normal:
      'Air reaches ventilated alveoli, oxygen moves into pulmonary capillary blood, and carbon dioxide leaves with exhaled air.',
    change:
      'Pneumonia can fill or inflame alveoli. Blood passing poorly ventilated areas receives less oxygen; faster breathing may compensate without correcting the gas-exchange problem.',
    reassess:
      'Compare breathing effort, respiratory rate, alertness and oxygen requirement together. A better saturation alone cannot show that the respiratory problem has resolved.',
    concepts: [
      'gas-exchange',
      'gas-exchange',
      'clear-handoff',
      'whole-response',
    ],
    workshop: {
      hypothesis: 'The lower saturation is only an oximeter problem.',
      alternatives: [
        {
          id: 'reliable',
          label: 'A second measurement',
          update:
            'A second reliable device also reads 88%, with new confusion and RR 32/min.',
          effect: 'challenges',
          connection:
            'Agreement between reliable readings plus a clinical change makes isolated measurement error less convincing.',
          next: 'Keep urgent respiratory assessment and escalation moving while checking the setup.',
        },
        {
          id: 'artifact',
          label: 'An unreliable signal',
          update:
            'The first signal is poor. After warming the hand, two reliable readings are 95%; Jordan is alert, RR 20/min and speaking comfortably.',
          effect: 'supports',
          connection:
            'Reliable normal repeat data and an unchanged clinical assessment support an artifact explanation for that isolated reading.',
          next: 'Document the discrepancy, assess the patient and continue the ordered observation plan; reassess if the picture changes.',
        },
      ],
    },
  },
  'the-target-is-not-the-whole-story': {
    summary: {
      situation:
        'COPD with documented previous hypercapnic respiratory failure. Blood-gas assessment is available through the team.',
      baseline: [
        { label: 'Breathing', value: 'RR 22/min' },
        { label: 'Oxygen', value: 'SpO₂ 90% · controlled oxygen' },
        { label: 'Prescribed target', value: '88–92%' },
        { label: 'Cognition', value: 'Alert' },
      ],
    },
    normal:
      'Alveolar ventilation clears carbon dioxide. Pulse oximetry estimates oxygen saturation; it does not measure carbon dioxide clearance or blood pH.',
    change:
      'Reduced ventilation can retain carbon dioxide and cause respiratory acidosis. COPD and a sedating exposure can contribute; a saturation of 90% within this prescribed target does not establish adequate ventilation.',
    reassess:
      'Reassess alertness, respiratory pattern and rate, prescribed oxygen delivery and the team’s blood-gas trend. Keep the individual target while urgently reviewing new ventilatory concerns.',
    concepts: [
      'ventilation',
      'ventilation',
      'medication-timeline',
      'whole-response',
    ],
    workshop: {
      hypothesis: 'Morgan is simply resting because the oxygen target is met.',
      alternatives: [
        {
          id: 'gas',
          label: 'A gas result and a new change',
          update:
            'Morgan becomes harder to wake and the repeat blood gas shows rising carbon dioxide with a falling pH.',
          effect: 'challenges',
          connection:
            'Worsening alertness and respiratory acidosis support impaired ventilation despite a target-range saturation.',
          next: 'Report the combined clinical and gas trend for immediate bedside reassessment.',
        },
        {
          id: 'awake',
          label: 'An awake reassessment',
          update:
            'Morgan wakes readily, converses at baseline and has RR 22/min; a reviewed gas shows no new respiratory acidosis.',
          effect: 'supports',
          connection:
            'These data support ordinary rest more than the original deteriorating pattern. They do not make future respiratory monitoring unnecessary.',
          next: 'Continue the prescribed observation and oxygen plan and reassess any new change.',
        },
      ],
    },
  },
  'two-kinds-of-fluid-concern': {
    summary: {
      situation:
        'Heart failure with prescribed treatment and fluid monitoring. Urgent bedside review is available.',
      baseline: [
        { label: 'Position', value: 'Comfortable at 30°' },
        { label: 'Breathing', value: 'RR 20/min · SpO₂ 95%' },
        { label: 'Pressure', value: '132/78 mmHg' },
        { label: 'Care', value: 'Treatment and fluid plan prescribed' },
      ],
    },
    normal:
      'Forward cardiac flow supplies organs while pulmonary venous pressure remains low enough to limit fluid movement into the lungs.',
    change:
      'Impaired cardiac function can raise pulmonary venous pressure and cause congestion while effective forward flow falls. Orthopnea and crackles can therefore coexist with cool skin, a pressure decline and reduced renal output.',
    reassess:
      'Compare breathing, oxygen need, pressure, peripheral perfusion, measured output and the prescribed fluid balance. Improvement in congestion does not by itself establish recovery of organ perfusion.',
    concepts: ['perfusion', 'fluid-context', 'fluid-context', 'whole-response'],
    workshop: {
      hypothesis:
        'A lower pressure means Alex necessarily needs extra IV fluid.',
      alternatives: [
        {
          id: 'congested',
          label: 'Congestion with low flow',
          update:
            'Crackles and orthopnea worsen while Alex is cool, hypotensive and producing less urine.',
          effect: 'challenges',
          connection:
            'The pattern can include congestion and inadequate effective perfusion together; pressure alone cannot choose a fluid intervention.',
          next: 'Bring the full findings to urgent individualized review of the prescribed plan.',
        },
        {
          id: 'loss',
          label: 'A different fluid story',
          update:
            'In a different patient, large measured gastrointestinal losses accompany a pressure decline, with no new crackles or oxygen need.',
          effect: 'supports',
          connection:
            'Documented losses strengthen a reduced circulating volume explanation, while bedside assessment still determines the prescribed response.',
          next: 'Report the losses and perfusion trend and prepare the clinician-directed fluid plan with reassessment.',
        },
      ],
    },
  },
  'the-dressing-is-only-one-clue': {
    summary: {
      situation:
        'Several hours after abdominal surgery. The postoperative observation and escalation plan is available.',
      baseline: [
        { label: 'Pulse', value: '86/min' },
        { label: 'Pressure', value: '124/76 mmHg' },
        { label: 'Urine', value: 'Output maintained' },
        { label: 'Condition', value: 'Alert · comfortable at rest' },
      ],
    },
    normal:
      'Venous return supports ventricular filling and stroke volume. Adequate cardiac output maintains pressure and organ blood flow.',
    change:
      'Circulating volume loss can reduce filling and stroke volume. Tachycardia may compensate initially; falling pressure, dizziness and reduced output suggest that effective perfusion is still threatened. A small outer dressing stain cannot exclude concealed bleeding.',
    reassess:
      'Track the linked pulse, pressure, cognition, skin and urine-output response while the team investigates. Report a new decline even when help is already present.',
    concepts: [
      'baseline-trend',
      'perfusion',
      'clear-handoff',
      'whole-response',
    ],
    workshop: {
      hypothesis: 'Pain alone accounts for Sam’s tachycardia.',
      alternatives: [
        {
          id: 'persistent',
          label: 'A response that diverges',
          update:
            'Pain improves after prescribed analgesia, but pressure falls further and measured urine output remains low.',
          effect: 'challenges',
          connection:
            'The circulatory and organ findings persist despite pain relief, so pain alone does not account for the whole pattern.',
          next: 'Communicate the persistent perfusion change and response to analgesia during urgent reassessment.',
        },
        {
          id: 'resolved',
          label: 'A different response',
          update:
            'Pain settles, pulse returns toward baseline, pressure stays 124/76, and alertness and measured urine output remain unchanged.',
          effect: 'supports',
          connection:
            'A response linked to pain relief with stable perfusion findings supports pain as a contributor; it does not prove that no other problem can develop.',
          next: 'Continue the postoperative observation plan and compare subsequent findings with this reassessment.',
        },
      ],
    },
  },
  'infection-and-the-circulation': {
    summary: {
      situation:
        'Suspected infection. The local sepsis pathway and urgent response team are available.',
      baseline: [
        { label: 'Pressure', value: '126/74 mmHg' },
        { label: 'Pulse', value: '90/min' },
        { label: 'Cognition', value: 'Alert' },
        { label: 'RN role', value: 'Assess · escalate · give prescribed care' },
      ],
    },
    normal:
      'Vascular tone and circulating volume support organ blood flow. Pressure, cognition and urine output provide complementary information about the patient’s response.',
    change:
      'A severe infection-related response can alter vascular tone, permeability and blood-flow distribution. A pressure decline with new confusion and reduced output raises concern about organ perfusion even before the source is confirmed.',
    reassess:
      'Follow the clinical response, output and available investigation trends with the team. A pressure rise is only one part of the response; persistent confusion or impaired output requires renewed assessment.',
    concepts: ['perfusion', 'uncertainty', 'clear-handoff', 'whole-response'],
    workshop: {
      hypothesis:
        'The improved pressure establishes recovery from this deterioration.',
      alternatives: [
        {
          id: 'organs',
          label: 'A mixed response',
          update:
            'Pressure rises, but confusion and oliguria persist and the reviewed lactate trend has not improved.',
          effect: 'challenges',
          connection:
            'These persisting findings challenge a claim of complete recovery; no single marker establishes organ perfusion.',
          next: 'Report the mixed response and obtain reassessment of the ongoing plan.',
        },
        {
          id: 'together',
          label: 'A coordinated response',
          update:
            'Pressure, alertness and measured output improve together, and the team reviews a falling lactate trend.',
          effect: 'supports',
          connection:
            'Concordant improvement supports a response to care more strongly than pressure alone, while continued monitoring remains necessary.',
          next: 'Document the multidimensional response and continue the agreed observation schedule.',
        },
      ],
    },
  },
  'the-temperature-can-mislead': {
    summary: {
      situation:
        'Possible infection. Riley’s usual cognition and mobility are documented; the local escalation pathway is available.',
      baseline: [
        { label: 'Cognition', value: 'Usually alert' },
        { label: 'Mobility', value: 'Walks with a frame' },
        { label: 'Pressure', value: '130/72 mmHg' },
        { label: 'Breathing', value: 'RR 18/min' },
      ],
    },
    normal:
      'Temperature is one part of the physiological response to illness. An individual’s baseline cognition, respiratory rate and circulation provide independent comparison points.',
    change:
      'Serious infection-related illness can occur without fever. New confusion, tachypnea and falling pressure describe acute deterioration from Riley’s documented baseline; age or a normal temperature does not explain that change.',
    reassess:
      'Compare with Riley’s own prior assessment and evaluate the response across cognition, breathing and circulation. Consider infection and other acute causes without waiting for a fever to appear.',
    concepts: [
      'uncertainty',
      'baseline-trend',
      'clear-handoff',
      'whole-response',
    ],
    workshop: {
      hypothesis: 'The confusion is Riley’s usual baseline.',
      alternatives: [
        {
          id: 'baseline',
          label: 'A verified baseline',
          update:
            'Riley’s family and the earlier chart agree that the disorientation began today; RR and pressure have also changed.',
          effect: 'challenges',
          connection:
            'A corroborated acute change with other physiological findings challenges an assumption of chronic confusion.',
          next: 'Include the verified baseline and timing in prompt bedside review.',
        },
        {
          id: 'usual',
          label: 'A different history',
          update:
            'A verified care plan documents the same long-standing cognitive pattern; current respiratory rate, pressure and function are unchanged.',
          effect: 'supports',
          connection:
            'A consistent documented pattern supports a baseline explanation for that cognitive finding in this different scenario.',
          next: 'Continue a person-specific assessment; investigate any genuinely new symptom or change.',
        },
      ],
    },
  },
  'less-urine-more-context': {
    summary: {
      situation:
        'Ongoing vomiting with a renal-function change. The team is reviewing fluid balance and medicines.',
      baseline: [
        { label: 'Patient', value: 'Taylor · 58' },
        { label: 'Fluid history', value: 'Vomiting and reduced intake' },
        {
          label: 'Comparison',
          value: 'Earlier output and creatinine available',
        },
        { label: 'Care', value: 'Assessment and prescribed fluid plan' },
      ],
    },
    normal:
      'Renal blood flow and glomerular filtration support waste clearance and urine production. Output also depends on intake, obstruction and reliable collection.',
    change:
      'Fluid losses can reduce effective circulating volume and renal perfusion. NSAIDs can impair prostaglandin-mediated support of renal blood flow, particularly during volume depletion. Reduced filtration may also change the safe dosing of medicines cleared by the kidneys.',
    reassess:
      'Verify measured output and the collection system, compare creatinine and fluid-balance trends, and include possible obstruction and medicine exposures in individualized review. Improved pressure alone does not establish renal recovery.',
    concepts: [
      'fluid-context',
      'fluid-context',
      'medication-timeline',
      'whole-response',
    ],
    workshop: {
      hypothesis: 'The low recorded output proves worsening filtration.',
      alternatives: [
        {
          id: 'collection',
          label: 'Check how output was measured',
          update:
            'An overlooked collection container contains urine passed during the recording period; the corrected record matches the earlier output trend.',
          effect: 'challenges',
          connection:
            'The original low record is no longer reliable evidence of reduced output. The creatinine and clinical assessment still require their own interpretation.',
          next: 'Correct the record transparently and reassess the renal and fluid picture using reliable measurements.',
        },
        {
          id: 'verified',
          label: 'Reliable linked findings',
          update:
            'Collection is verified; output remains low while creatinine rises and pressure is lower after continued losses.',
          effect: 'supports',
          connection:
            'Concordant reliable measurements strengthen concern for acute renal impairment, although they do not identify a single cause.',
          next: 'Share the output, renal trend and losses for prompt assessment of the prescribed plan.',
        },
      ],
    },
  },
  'potassium-in-context': {
    summary: {
      situation:
        'An elevated potassium result with new weakness. ECG assessment and an urgent hyperkalemia pathway are available.',
      baseline: [
        { label: 'Patient', value: 'Drew · 64' },
        { label: 'Assessment', value: 'Acute medical ward' },
        { label: 'Comparison', value: 'Prior ECG and renal trend available' },
        { label: 'Role', value: 'Recognize · verify · escalate · support' },
      ],
    },
    normal:
      'Potassium gradients across cell membranes help determine electrical excitability. Renal excretion helps regulate the extracellular concentration.',
    change:
      'A high extracellular potassium concentration changes membrane excitability and can disrupt cardiac conduction. The risk cannot be inferred from symptoms or ECG alone: severe hyperkalemia can occur without characteristic ECG changes.',
    reassess:
      'Communicate the value, sample time and quality, ECG, symptoms, renal trend and medicine exposures. New instability changes the response priority while repeat testing and prescribed treatment proceed.',
    concepts: [
      'investigation-context',
      'investigation-context',
      'perfusion',
      'clear-handoff',
    ],
    workshop: {
      hypothesis: 'The severe potassium result is only a sample artifact.',
      alternatives: [
        {
          id: 'repeat',
          label: 'An urgent repeat result',
          update:
            'An urgent repeat sample without a hemolysis flag remains severely elevated, and the new conduction change persists.',
          effect: 'challenges',
          connection:
            'The repeat and clinical evidence make an artifact-only explanation less persuasive.',
          next: 'Keep the urgent pathway active and communicate the result and electrical change together.',
        },
        {
          id: 'normal',
          label: 'A verified discrepancy',
          update:
            'The original sample is confirmed hemolyzed. An urgently obtained reliable repeat is in range; clinical reassessment and ECG show no new abnormality.',
          effect: 'supports',
          connection:
            'The verified sample problem and concordant reassessment support artifact in this different scenario. A normal ECG by itself would not exclude severe hyperkalemia.',
          next: 'Have the team reconcile the results and follow its monitoring plan rather than silently dismissing the original alert.',
        },
      ],
    },
  },
  'comfortable-or-too-sedated': {
    summary: {
      situation:
        'Postoperative analgesia with supplemental oxygen. The opioid emergency protocol and emergency team are available.',
      baseline: [
        { label: 'Patient', value: 'Jamie · 49' },
        { label: 'Treatment', value: 'Recent opioid analgesia' },
        { label: 'Oxygen', value: 'Supplemental oxygen prescribed' },
        { label: 'Compare', value: 'Alertness · breathing · dose and timing' },
      ],
    },
    normal:
      'Brainstem respiratory drive supports adequate ventilation and carbon dioxide clearance. Oxygen saturation and ventilation describe different physiological functions.',
    change:
      'Opioids can reduce respiratory drive and responsiveness. Supplemental oxygen may maintain saturation while ventilation falls and carbon dioxide accumulates, so a satisfactory saturation can coexist with a dangerous respiratory change.',
    reassess:
      'Reassess responsiveness, respiratory rate and pattern, oxygen delivery and the prescribed ventilation monitoring. Recurrence is possible when the opioid effect outlasts an initial treatment response; include the exposure and follow-up plan in handoff.',
    concepts: [
      'ventilation',
      'medication-timeline',
      'ventilation',
      'whole-response',
    ],
    workshop: {
      hypothesis:
        'Pain relief and SpO₂ 97% establish a safe response to analgesia.',
      alternatives: [
        {
          id: 'slow',
          label: 'Look beyond the saturation',
          update:
            'Jamie needs repeated stimulation to respond, RR is 7/min and supplemental oxygen keeps the saturation at 97%.',
          effect: 'challenges',
          connection:
            'Marked sedation and slow breathing challenge the claim of a safe response despite a maintained saturation and less pain.',
          next: 'Obtain immediate help and support airway and breathing under the prescribed emergency pathway.',
        },
        {
          id: 'alert',
          label: 'A different clinical response',
          update:
            'Jamie is easily roused and converses normally; breathing remains at the documented baseline and pain is improved.',
          effect: 'supports',
          connection:
            'Preserved responsiveness and breathing support an appropriate initial response more than pain relief alone.',
          next: 'Continue prescribed respiratory and sedation monitoring; do not use a single reassuring reassessment to stop observation.',
        },
      ],
    },
  },
  'the-new-clue-changes-the-plan': {
    summary: {
      situation:
        'Suspected infection with urgent prescribed treatment ready. Reassess any change after a new exposure.',
      baseline: [
        { label: 'Patient', value: 'Avery · 57' },
        {
          label: 'Current concern',
          value: 'Pressure and breathing abnormalities',
        },
        { label: 'Treatment', value: 'Antibiotic infusion planned' },
        { label: 'Support', value: 'Emergency team and protocol available' },
      ],
    },
    normal:
      'Airway caliber and vascular tone support ventilation and circulation. A working explanation must account for the timing and distribution of new findings.',
    change:
      'Anaphylaxis can cause mediator-driven bronchoconstriction, vasodilation and increased vascular permeability. New hives, wheeze and a pressure fall shortly after an exposure add a pattern that the original infection explanation alone does not adequately address.',
    reassess:
      'Reassess airway, breathing and circulation together and follow the emergency pathway without waiting for allergy testing. Improvement in pressure does not establish resolution of airway or breathing involvement or eliminate recurrence risk.',
    concepts: [
      'whole-response',
      'medication-timeline',
      'uncertainty',
      'whole-response',
    ],
    workshop: {
      hypothesis: 'The original infection alone explains every new change.',
      alternatives: [
        {
          id: 'exposure',
          label: 'A new exposure timeline',
          update:
            'Widespread hives and wheeze begin within minutes of the antibiotic infusion, with a further pressure fall.',
          effect: 'challenges',
          connection:
            'The abrupt exposure-linked skin, respiratory and circulatory pattern requires an additional explanation and emergency response.',
          next: 'Stop the suspected trigger, obtain immediate help and follow the emergency anaphylaxis pathway.',
        },
        {
          id: 'before',
          label: 'A different timeline',
          update:
            'The same pressure and breathing changes were documented before any medicine; there is no new skin, airway or breathing pattern after the infusion.',
          effect: 'supports',
          connection:
            'This timeline supports the original illness as a continuing explanation more than a newly exposure-linked reaction. It cannot exclude all other causes.',
          next: 'Continue urgent assessment of the deterioration and update the working explanation if new evidence appears.',
        },
      ],
    },
  },
}
type ChoicePatch = {
  update?: string
  prompt?: string
  brief?: string
  correct?: string
  options?: { id: string; text: string; explanation: string }[]
}
const opts = (...values: [string, string][]) =>
  values.map(([text, explanation], i) => ({ id: String(i), text, explanation }))
const choicePatches: Record<string, ChoicePatch> = {
  'breathing-3': {
    options: opts(
      [
        'Jordan’s saturation fell from 95% to 88% on unchanged oxygen, RR rose to 32 and confusion is new; I need urgent bedside review.',
        'This gives the baseline-to-current comparison, the oxygen context and an explicit request.',
      ],
      [
        'Jordan’s saturation is 88%; I need urgent review because the pneumonia treatment may not be adequate.',
        'The urgency is clear, but this omits the new cognition and breathing findings and narrows the cause before assessment.',
      ],
      [
        'Jordan has pneumonia, RR 32 and a saturation of 88%; please review the antibiotic prescription.',
        'The observations are useful, but the request focuses on one treatment rather than the immediate whole-patient deterioration.',
      ],
      [
        'Jordan has new confusion and I need urgent review; the full respiratory chart is available at the bedside.',
        'The concern is actionable, but the receiving clinician must reconstruct the important respiratory and oxygen changes.',
      ]
    ),
  },
  'breathing-4': {
    options: opts(
      [
        'Repeat a whole respiratory assessment and report persistent tachypnea and altered mentation despite the improved saturation.',
        'The remaining clinical findings suggest an incomplete response and need reassessment alongside oxygenation.',
      ],
      [
        'Use the improved saturation to reduce oxygen under the prescription, then assess whether confusion settles.',
        'An oxygen adjustment may be prescribed, but it should not postpone assessment of ongoing altered mentation and breathing.',
      ],
      [
        'Repeat the saturation with another probe before interpreting the persistent respiratory rate.',
        'A setup check is reasonable when indicated; another oxygen reading does not address the unresolved whole respiratory picture.',
      ],
      [
        'Prioritize a delirium assessment while leaving the respiratory reassessment to the next scheduled check.',
        'Confusion deserves assessment, but separating it from the continuing respiratory findings can delay recognition of an incomplete response.',
      ]
    ),
  },
  'target-2': {
    options: opts(
      [
        'Possible inadequate ventilation; the drowsiness and RR 10 matter even with saturation in the prescribed range.',
        'Oxygen saturation does not measure ventilation or carbon dioxide, and the new clinical change needs urgent assessment.',
      ],
      [
        'Improved respiratory efficiency; the lower rate is reassuring if saturation remains between 88% and 92%.',
        'A lower rate may appear less effortful, but new drowsiness makes reduced ventilation an important competing explanation.',
      ],
      [
        'Oxygen delivery failure; changing to a higher saturation target should precede review of the new drowsiness.',
        'The delivered saturation is within the stated prescription. The missing assessment is ventilation, not an independently chosen new target.',
      ],
      [
        'Medication-related sleepiness without a respiratory effect because oxygenation has not changed.',
        'The sedating exposure is relevant, but the simultaneous breathing change means a ventilatory effect cannot be set aside.',
      ]
    ),
  },
  'fluid-heart-4': {
    options: opts(
      [
        'Breathing has improved, but the cool skin, pressure and output trend still suggest unresolved perfusion concerns.',
        'This distinguishes a respiratory benefit from persistent signs that effective organ perfusion remains uncertain.',
      ],
      [
        'The breathing response establishes improved cardiac output; urine production should be interpreted after a longer interval.',
        'A respiratory symptom response cannot establish adequate forward flow or justify ignoring the ongoing pressure and output pattern.',
      ],
      [
        'The persistent low output shows that the congestion treatment should be reversed immediately.',
        'Low output needs interpretation with the full assessment; it cannot independently choose or reverse the prescribed treatment.',
      ],
      [
        'The lower pressure establishes volume depletion, so the remaining findings support an independent fluid bolus.',
        'Congestion and low effective flow can coexist. A single pressure finding does not justify independent fluid prescribing.',
      ]
    ),
  },
  'postop-2': {
    options: opts(
      [
        'Reduced effective circulating volume is a priority hypothesis; the cause, including concealed bleeding, needs urgent assessment.',
        'The linked pressure, pulse and output changes support concern about perfusion while the team evaluates the cause.',
      ],
      [
        'Pain-related sympathetic activation is the leading explanation because the pain score is still 5/10.',
        'Pain can raise the pulse, but does not adequately account for the linked pressure decline and falling urine output.',
      ],
      [
        'A medication effect should be treated as the established cause before considering blood loss.',
        'Medication timing may be relevant, but the current information does not establish it as the sole cause of the perfusion change.',
      ],
      [
        'Low intake explains the urine change, while the small dressing stain makes a postoperative bleeding source unlikely.',
        'Reduced intake may contribute, but a surface dressing cannot exclude concealed loss or explain away the whole circulatory trend.',
      ]
    ),
  },
  'infection-2': {
    prompt:
      'Which working explanation should be tested first while urgent review begins?',
    options: opts(
      [
        'Possible impaired organ perfusion during an infection-related deterioration, while checking other causes.',
        'This accounts for the linked circulation, cognition and output changes without claiming that infection is the confirmed sole cause.',
      ],
      [
        'Isolated dehydration as a sufficient explanation, with infection assessment deferred until cultures return.',
        'Fluid deficit may contribute, but the infection context and multiple organ-related changes require a broader urgent assessment.',
      ],
      [
        'An isolated urinary problem causing low output, with the pressure and cognition interpreted separately.',
        'This fragments findings that may share a systemic perfusion problem and underweights the immediate whole-patient change.',
      ],
      [
        'A transient fever response, with routine reassessment after the next antipyretic dose.',
        'The pressure decline, confusion and reduced output are not adequately explained by temperature alone.',
      ]
    ),
  },
  'temperature-2': {
    options: opts(
      [
        'An acute multisystem change from Riley’s baseline; infection and other causes need prompt review despite the temperature.',
        'The baseline-to-current change is established even though its cause remains uncertain.',
      ],
      [
        'Probable chronic cognitive impairment, with respiratory rate and pressure assessed as separate observations.',
        'The verified alert baseline challenges a chronic explanation, and the linked physiological changes matter together.',
      ],
      [
        'A mild infection because fever is absent, with routine review unless temperature rises.',
        'A normal temperature cannot establish mild illness or override the new cognition, breathing and circulation findings.',
      ],
      [
        'A measurement problem as the main explanation because all three current observations differ from handoff.',
        'Verification is useful, but concordant clinical deterioration should not be assumed to be artifact while urgent review is delayed.',
      ]
    ),
  },
  'kidney-4': {
    options: opts(
      [
        'Verify the collection and output record, then report the persistent low trend alongside the renal and fluid reassessment.',
        'Reliable measurements establish what remains unresolved and support an individualized review rather than an assumed response.',
      ],
      [
        'Use the pressure response as evidence of renal recovery and continue routine output monitoring.',
        'Renal function and output can remain impaired after a pressure improvement; the continuing low trend still needs reassessment.',
      ],
      [
        'Treat the low output as proof of obstruction and focus the review only on urinary drainage.',
        'Collection and obstruction deserve assessment, but the fluid losses, creatinine and medicine context must stay in the picture.',
      ],
      [
        'Request the same fluid intervention again before reviewing current balance and respiratory findings.',
        'An earlier intervention may not fit the current physiology. Reassessment should guide the next prescribed intervention.',
      ]
    ),
  },
  'potassium-3': {
    options: opts(
      [
        'Activate the immediate deterioration response, sharing the potassium, new slow pulse and pressure decline while supporting ABC under protocol.',
        'The new instability changes the priority independently of when the repeat laboratory result becomes available.',
      ],
      [
        'Expedite the repeat potassium and defer a change in the response level until the new result confirms the first.',
        'Confirmation is useful, but the new slow pulse and perfusion change already require an immediate clinical response.',
      ],
      [
        'Request a routine ECG interpretation first because the laboratory value is the main abnormality.',
        'Electrical and perfusion changes are occurring in the patient now; routine interpretation should not delay the immediate response.',
      ],
      [
        'Treat the slow pulse as Drew’s expected renal baseline and ask the original review team to continue its existing plan.',
        'Renal impairment does not establish a benign baseline for new instability; the team needs the new change and urgency.',
      ]
    ),
  },
  'opioid-4': {
    options: opts(
      [
        'Continue respiratory and sedation surveillance because the opioid effect can outlast the initial emergency treatment response.',
        'A response is encouraging, but the exposure duration and recurrence risk support the prescribed continued monitoring.',
      ],
      [
        'Prioritize pain scores now because the response to emergency treatment establishes that ventilatory risk has passed.',
        'Pain remains relevant, but initial improvement does not establish that the opioid effect has ended.',
      ],
      [
        'Use the improved oxygen saturation as the main criterion for reducing sedation observations.',
        'Saturation can remain satisfactory during inadequate ventilation, especially with supplemental oxygen.',
      ],
      [
        'Resume the previous analgesia plan unchanged because the first treatment response confirms the problem was temporary.',
        'The event and current monitoring findings require individualized review of subsequent analgesia rather than an assumed return to baseline risk.',
      ]
    ),
  },
  'reaction-2': {
    options: opts(
      [
        'An exposure-linked anaphylactic reaction must be added to the working explanation while emergency assessment begins.',
        'The abrupt hives, wheeze and further pressure fall after a new infusion are not adequately explained by infection alone.',
      ],
      [
        'Progression of the original infection is sufficient because hypotension was present before the infusion.',
        'Pre-existing hypotension does not explain away the new exposure-linked skin and respiratory pattern.',
      ],
      [
        'A limited skin reaction is most likely, with the wheeze and pressure changes attributed to the original illness.',
        'This separates linked findings that can indicate respiratory and circulatory involvement in a serious reaction.',
      ],
      [
        'A first recognized reaction is unlikely enough to continue the infusion while the allergy history is rechecked.',
        'A negative allergy history does not exclude a new reaction, and the current compromise determines the emergency response.',
      ]
    ),
  },
}
type MatrixRow = [string, boolean, string]
const matrixPatches: Record<string, MatrixRow[]> = {
  'target-4': [
    [
      'Morgan becomes harder to wake.',
      true,
      'A worsening alertness trend can accompany inadequate ventilation and needs prompt review.',
    ],
    [
      'RR falls further to 7/min.',
      true,
      'The further decline in breathing rate adds a new ventilatory concern even if saturation is maintained.',
    ],
    [
      'Saturation remains 90% within the prescription, with no change in the device or reading.',
      false,
      'This row describes no new oxygenation change. It does not cancel the concerns in the other rows.',
    ],
    [
      'A repeat gas has been reviewed by the team and shows no new acidosis compared with the last gas.',
      false,
      'This investigation describes no new deterioration in this row; clinical worsening still requires attention regardless.',
    ],
  ],
  'fluid-heart-1': [
    [
      'Blood pressure is newly 92/58 with cool hands.',
      true,
      'The baseline-to-current pressure decline and peripheral finding raise concern about effective perfusion.',
    ],
    [
      'Breathlessness now prevents lying back at the previous angle.',
      true,
      'New orthopnea can reflect pulmonary congestion and needs assessment alongside circulation.',
    ],
    [
      'Bilateral ankle edema is documented as unchanged from the last assessment.',
      false,
      'It remains relevant background, but this row describes no acute change in the edema.',
    ],
    [
      'Measured urine output has remained at the previous trend over the recording period.',
      false,
      'This row does not show a new output decline. Stable output does not cancel the other acute findings.',
    ],
  ],
  'postop-4': [
    [
      'Pressure falls further and Sam becomes harder to engage.',
      true,
      'The linked worsening circulation and responsiveness require prompt reassessment.',
    ],
    [
      'Following a reviewed intervention, measured output has returned to the earlier trend.',
      false,
      'This is an improvement in that measure rather than a new decline; it cannot cancel a separate worsening finding.',
    ],
    [
      'The small outer dressing stain is unchanged.',
      false,
      'There is no new external change in this row. An unchanged surface stain does not exclude concealed bleeding.',
    ],
    [
      'A reliable repeat pulse has returned to the earlier baseline and the team has reviewed that response.',
      false,
      'This row describes a reviewed improvement, not a new adverse pulse trend. Continue assessing the whole patient.',
    ],
  ],
  'infection-3': [
    [
      'The responding team has not yet been told about the new confusion and pressure decline.',
      true,
      'The missing critical update affects the shared assessment and needs prompt communication.',
    ],
    [
      'The urgent prescribed treatment remains unprepared because the source investigation is pending.',
      true,
      'A pending investigation is not a reason to leave the already prescribed urgent plan unprepared.',
    ],
    [
      'Vascular access has been checked and the ordered investigations are already underway, with no new problem reported.',
      false,
      'The row describes completed preparation without a new gap. Continue the plan rather than inventing another problem.',
    ],
    [
      'The team has documented the next observation time and the trigger for calling sooner.',
      false,
      'This is an established follow-up plan rather than an unaddressed gap in the information shown.',
    ],
  ],
  'temperature-4': [
    [
      'Pressure falls further compared with the last assessment.',
      true,
      'A further pressure decline changes the circulation assessment and needs prompt follow-up.',
    ],
    [
      'Riley is harder to wake than during the last assessment.',
      true,
      'The worsening consciousness trend is a new concern regardless of temperature.',
    ],
    [
      'Temperature remains 36.8°C without a new change.',
      false,
      'The temperature itself is unchanged. It does not exclude an acute problem elsewhere in the assessment.',
    ],
    [
      'Respiratory rate returns to the documented baseline, with no new breathing difficulty reported.',
      false,
      'This row describes respiratory improvement rather than a new adverse change; the other findings remain important.',
    ],
  ],
  'kidney-3': [
    [
      'Repeated NSAID use during vomiting and low intake has not yet been included in the team’s review.',
      true,
      'The exposure can affect renal perfusion during volume depletion and is a relevant unreviewed contributor.',
    ],
    [
      'The pharmacist has completed a renal-dose review and current prescriptions match the documented plan.',
      false,
      'No new dosing discrepancy is described in this row, although a later renal change may prompt another review.',
    ],
    [
      'The team has documented all recently added nonprescription products and reviewed them against current renal function.',
      false,
      'This row describes a completed exposure review rather than an unresolved omission.',
    ],
    [
      'The next renal-function check and medicine-review trigger are documented, with no further clinical change reported.',
      false,
      'There is no new gap in this follow-up plan as written. Report any new change when it occurs.',
    ],
  ],
  'potassium-4': [
    [
      'The current potassium value and sample time are missing from the urgent handoff.',
      true,
      'The result and its timing inform urgency and interpretation and should be communicated now.',
    ],
    [
      'The new conduction change, slow pulse and pressure decline have not yet been communicated.',
      true,
      'These describe current instability and materially change the immediate assessment.',
    ],
    [
      'The team has already reviewed and received the current renal and relevant medicine trends.',
      false,
      'The contextual review is complete in this row; no new missing detail is described.',
    ],
    [
      'The latest reliable repeat result is already documented and has been directly acknowledged by the responding team.',
      false,
      'This is a closed communication loop, not an uncommunicated finding; continue to report subsequent changes.',
    ],
  ],
}
export function refineRapidRound(original: RapidRound): RapidRound {
  const t = teaching[original.id]!
  const steps = original.steps.map((old, index): RoundPrompt => {
    let item: RoundPrompt = structuredClone(old)
    const patch = choicePatches[item.id]
    if (item.format === 'choice' && patch) item = { ...item, ...patch }
    const rows = matrixPatches[item.id]
    if (item.format === 'matrix' && rows)
      item = {
        ...item,
        rows: rows.map(([text, urgent, explanation], i) => ({
          id: String(i),
          text,
          urgent,
          explanation,
        })),
      }
    // Update a later cue when its earlier matrix now describes a different
    // output trend. No hidden finding may be required to answer a question.
    if (item.id === 'fluid-heart-2')
      item.update =
        'Alex now has new crackles and worsening orthopnea, cool hands, lower pressure and a newly declining urine-output trend.'
    if (item.id === 'infection-3')
      item = {
        ...item,
        update:
          'The urgent team is on its way. Assess each handoff or treatment-plan update on its own: does the information shown describe a gap that needs prompt attention?',
        prompt:
          'Which updates describe an unresolved issue needing prompt follow-up?',
        brief:
          'Distinguish an unresolved gap from a task that has already been completed and communicated.',
      }
    if (item.id === 'potassium-4')
      item = {
        ...item,
        update:
          'The urgent team is assessing Drew. For each communication update, decide whether the information shown describes a gap needing prompt follow-up.',
        prompt: 'Which updates describe a gap in the immediate handoff?',
        brief:
          'Communicate missing time-sensitive information and recognize when the communication loop is already closed.',
      }
    item.concept = t.concepts[index]!
    const decision =
      item.format === 'choice'
        ? item.options.find((o) => o.id === item.correct)!.explanation
        : item.brief
    item.trace = {
      normal: t.normal,
      change: t.change,
      findings: item.update,
      decision,
      reassess: t.reassess,
    }
    item.mechanism = `${t.normal} ${t.change} ${old.mechanism}`
    return item
  })
  return {
    ...structuredClone(original),
    summary: t.summary,
    workshop: t.workshop,
    steps,
  }
}
