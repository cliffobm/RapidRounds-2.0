import type { ClinicalTopic } from './material-study'

// Original mechanism-focused formative material; clinical review is pending.
export const ncjmmStudyTopics: ClinicalTopic[] = [
  {
    id: 'neurologic-trends',
    title: 'Neurologic trends and secondary injury',
    minutes: 12,
    objective:
      'Connect changing examination findings, oxygenation, ventilation and perfusion to the next neurologic decision.',
    practiceCollectionId: 'neuro_template',
    evolvingCaseIds: ['neuro-deterioration'],
    sources: [
      'headInjury',
      'acsTbi2024',
      'ventilatoryFailure',
      'medicationSafety',
    ],
    sections: [
      {
        heading: 'Compare functions, not just a total',
        body: 'A neurologic examination samples several functions: arousal, orientation and language, pupils, and motor responses. Record the person’s baseline, the time, the individual findings and conditions that affect interpretation, such as sedation, intubation, language barriers or an existing deficit. The Glasgow Coma Scale adds eye, verbal and motor responses, but the same total can conceal a worsening component offset by improvement elsewhere. A loss of command following, a new motor asymmetry or a newly sluggish unequal pupil should not be discounted because the person still opens their eyes. Prompt confirmation can improve reliability when another competent observer is immediately available; it should not delay urgent escalation. An earlier normal scan describes an earlier state and must be interpreted against today’s examination.',
        example:
          'At 14:00 the patient is E3 V4 M6 and follows commands. At 14:30 the patient is E4 V4 M5 and no longer follows commands. Both totals are 13, but the motor change is a deterioration that needs prompt reassessment. Report the behavior and components, rather than saying the score is unchanged.',
        check: {
          prompt:
            'Which handover best preserves the important information when the GCS total remains 13?',
          options: [
            'The total remains stable, with better spontaneous eye opening',
            'Command following has been lost despite the same total; give the timed component scores',
            'The difference is probably observer variation; compare totals at the next scheduled check',
          ],
          correct: 1,
          rationale:
            'The component change reveals what the sum hides. Give the timing, observed motor behavior, assessment conditions and accompanying findings so the team can investigate promptly; do not assume one improving component offsets another that worsens.',
        },
      },
      {
        heading: 'Separate pressure from perfusion',
        body: 'In a monitored patient, cerebral perfusion pressure is commonly approximated as mean arterial pressure minus intracranial pressure: CPP = MAP − ICP. This is a useful pressure gradient, not a direct measurement of regional blood flow or oxygen delivery. A rising ICP can narrow the gradient, but so can a falling systemic pressure. Therefore, an intervention that lowers ICP may still be followed by poorer estimated perfusion if MAP falls further. Consider the paired pressure trends, the prescribed individual targets, examination, oxygenation, fluid balance and treatment exposure. Cerebral autoregulation may be impaired after injury, making systemic hypotension particularly consequential. Nursing reassessment should report the actual trajectory and prepare clinician-directed correction rather than independently changing osmotherapy, fluid or vasopressor treatment.',
        example:
          'Before treatment, MAP 88 and ICP 25 give an estimated CPP of 63 mm Hg. Afterwards MAP 67 and ICP 21 give 46 mm Hg. ICP improved by 4, but MAP fell by 21: the estimated perfusion gradient worsened. Verify the readings and escalate the paired trend rather than describing the ICP response as complete success.',
        check: {
          prompt:
            'Which finding most challenges the claim that a lower ICP proves improved cerebral perfusion?',
          options: [
            'A larger simultaneous fall in MAP that reduces the estimated perfusion gradient',
            'An unchanged oxygen saturation on the same oxygen setting',
            'A lower pain score after the prescribed treatment',
          ],
          correct: 0,
          rationale:
            'Perfusion pressure depends on both MAP and ICP. Saturation and comfort add useful information but do not establish that the pressure gradient or cerebral blood flow has improved. Interpret the change against the authorized targets and the whole assessment.',
        },
      },
      {
        heading: 'Oxygenation and ventilation answer different questions',
        body: 'Oxygen saturation estimates how much hemoglobin carries oxygen. Ventilation removes carbon dioxide. Supplemental oxygen may keep saturation reassuring while shallow or slow breathing reduces carbon dioxide clearance. Minute ventilation is tidal volume multiplied by respiratory rate; alveolar ventilation also accounts for air moving through dead space that does not participate in gas exchange. Carbon dioxide can rise when effective ventilation falls. In the injured brain, hypercapnia can increase cerebral vascular volume and contribute to raised intracranial pressure. Very low carbon dioxide can reduce cerebral blood flow, so a low value is not automatically safer. Assess the patient, delivered breaths, airway and ventilator, the capnography trend and blood gas when indicated. Correct problems through the prescribed airway and ventilation plan rather than choosing a carbon dioxide target independently.',
        example:
          'After deeper sedation, delivered minute ventilation falls and PaCO₂ rises while saturation stays 98% on oxygen. A rising ICP in this context calls for prompt ventilation and neurologic review. The normal saturation cannot resolve the carbon dioxide concern, and it does not establish that a new structural problem is absent.',
        check: {
          prompt:
            'Why can a satisfactory saturation coexist with a ventilation-related cerebral risk?',
          options: [
            'Oxygen saturation directly measures carbon dioxide removal only when oxygen is unchanged',
            'A normal saturation establishes that minute ventilation is adequate despite sedation',
            'Supplemental oxygen can preserve saturation while reduced ventilation allows carbon dioxide to rise',
          ],
          correct: 2,
          rationale:
            'Oxygenation and carbon dioxide clearance are related but distinct processes. Sedation and reduced effective ventilation may cause hypercapnia before oxygen-supported saturation falls. Interpret respiratory mechanics, examination and gas measurements together.',
        },
      },
      {
        heading: 'Explain the response without closing the case',
        body: 'Ask which findings an intervention explains and which remain unexplained. If opioid reversal restores breathing but a new focal deficit persists, medication effect may be one contributor rather than the complete diagnosis. If sodium has fallen rapidly while the examination changes, the biochemical disturbance may be important without proving its mechanism or excluding a concurrent intracranial problem. Separate observation from inference: report what changed, the timing, the available evidence and the important uncertainty. A sound plan names the next reassessment and a contingency for worsening consciousness, seizures, breathing or perfusion. During transfer or handover, include the last reliable baseline, changes after treatment, medication exposure, test timing and unresolved findings. Clinical judgment remains an ongoing evaluation rather than a one-time label.',
        example:
          'After prescribed opioid reversal, respiratory rate rises from 7 to 15 and the patient opens the eyes. New unilateral arm weakness remains. Continue respiratory surveillance while urgently escalating the focal finding; do not wait for drug clearance to decide whether a separate neurologic threat exists.',
        check: {
          prompt:
            'Which conclusion best fits improved ventilation with persistent new unilateral weakness?',
          options: [
            'The opioid explains the event, and focal testing can wait until the medicine clears',
            'A medication effect contributed, while the remaining focal change needs urgent separate evaluation',
            'Failure of the focal finding to improve proves a specific intracranial hemorrhage',
          ],
          correct: 1,
          rationale:
            'The response supports a respiratory medication effect without explaining the entire presentation. Urgent evaluation of the persistent focal change is needed, but that change alone does not identify a particular lesion. Preserve both safety pathways and the uncertainty.',
        },
      },
    ],
  },
  {
    id: 'sepsis-reassessment',
    title: 'Sepsis response, perfusion and treatment risk',
    minutes: 12,
    objective:
      'Evaluate infection treatment through organ trends, treatment intensity, fluid response and source control.',
    practiceCollectionId: 'sepsis_septic_shock',
    evolvingCaseIds: ['sepsis-reassessment'],
    sources: ['sepsis', 'ssc2026', 'fluids', 'aki', 'medicationSafety'],
    sections: [
      {
        heading: 'Read several perfusion signals together',
        body: 'Systemic blood pressure helps drive organ blood flow, but a pressure value does not directly show whether tissues receive and use enough oxygen. During infection, vascular tone, capillary function, cardiac performance and effective circulating volume may change. Follow mentation relative to baseline, capillary refill, skin findings, urine output, breathing and relevant laboratory trends alongside pressure. Low urine output also requires assessment of drainage, obstruction, renal function and medication effects; it is not a specific diagnosis of low volume. Lactate can rise for several reasons and should be interpreted in context. A low screening score or a falling temperature after an antipyretic cannot override a concerning patient trajectory. Escalate meaningful change using the local clinical pathway and actual findings.',
        example:
          'Pressure stays near 112/70 while refill lengthens, attention worsens and urine output falls. Those converging findings require reassessment even if the temperature is lower. Check measurement and drainage issues promptly, but do not postpone the broader review until hypotension or a higher screening score appears.',
        check: {
          prompt: 'Which summary best supports a useful escalation?',
          options: [
            'Pressure is stable, but refill, attention and urine output have worsened over the last hour',
            'Temperature improved, so circulation is responding despite the other changes',
            'The screening score is low, so repeat it before requesting clinical assessment',
          ],
          correct: 0,
          rationale:
            'The first summary makes the conflict and trajectory visible. Neither an isolated pressure nor a screening threshold can establish adequate perfusion. Describe the observations, timing and treatment context rather than reducing the handover to one reassuring number.',
        },
      },
      {
        heading: 'Ask whether more fluid can help and whether it can harm',
        body: 'A fluid bolus aims to increase effective preload and cardiac output when the circulation is responsive. Persistent hypotension does not prove that another bolus will increase flow. A passive leg raise with an appropriate real-time stroke-volume or cardiac-output measurement can provide dynamic information when performed correctly; an unmeasured change in leg position is not the same test. Fluid responsiveness and fluid tolerance are separate: a patient may have limited flow benefit, pulmonary congestion, or both. Heart failure and kidney dysfunction make careful reassessment especially important, but neither condition automatically prohibits all resuscitation. After initial treatment, compare perfusion response with oxygen requirements, lung findings, fluid balance and the authorized hemodynamic plan. The team may need pressure support and cardiopulmonary assessment rather than repeated fixed-volume treatment.',
        example:
          'After initial prescribed fluid, MAP remains low, oxygen requirements rise and new crackles appear. A technically adequate leg raise produces little measured stroke-volume change. Report the ongoing hypoperfusion and intolerance signals together and obtain urgent individualized review rather than automatically selecting either more fluid or a diuretic.',
        check: {
          prompt:
            'What makes an automatic further bolus questionable in this patient?',
          options: [
            'The diagnosis of kidney disease establishes that all intravenous fluid is harmful',
            'Low MAP confirms that more fluid will increase cardiac output',
            'Minimal measured flow response together with worsening respiratory congestion reduces the expected benefit-to-risk balance',
          ],
          correct: 2,
          rationale:
            'The dynamic response and respiratory trend inform the expected benefit and harm of additional fluid. Neither a diagnostic label nor a pressure value supplies that answer alone. The appropriate action is timely clinician-directed reassessment, not an independent blanket treatment rule.',
        },
      },
      {
        heading: 'Treat infection and evaluate the anatomical source',
        body: 'Antimicrobials target susceptible organisms, while source control addresses an infected focus that may need drainage, removal of infected material or relief of obstruction. These tasks may be needed together. Obtain ordered cultures as promptly as possible, ideally before treatment, while avoiding unnecessary delay in time-sensitive antimicrobial administration during shock. Use parallel staffing and access rather than accepting routine collection logistics as a reason to wait. When imaging identifies an actionable source, communicate pending intervention and changing support requirements promptly to the responsible teams. After microbiology and susceptibilities return, reassess the empirical regimen, kidney-related exposure, adverse effects and intended duration with the prescriber. Initial severity alone is not a reason to retain every broad agent indefinitely.',
        example:
          'The patient has a documented obstructed infected urinary source. A pressure of 67 is maintained with twice the earlier norepinephrine dose, and output remains low while the procedure is pending. The source-control team needs the dose trajectory and organ findings now, even though the displayed pressure is better than before.',
        check: {
          prompt:
            'Why is an increasing vasopressor requirement relevant to a pending source-control handover?',
          options: [
            'A supported MAP above target makes the original procedure timing adequate by itself',
            'The same pressure on more support may conceal worsening shock and changes the urgency of coordinated review',
            'Increasing support proves the source-control procedure will resolve every cause of hypotension',
          ],
          correct: 1,
          rationale:
            'Treatment intensity is part of the result. Rising support with an unresolved source and ongoing organ concerns should be communicated promptly. It does not prove the source is the sole cause or predetermine the procedural approach.',
        },
      },
      {
        heading: 'Evaluate recovery without chasing one number',
        body: 'Assess the direction, concordance and support required for the response. Better mentation, refill and output may indicate improvement while lactate remains elevated; that does not automatically justify more fluid until the laboratory value normalizes. Conversely, a normal MAP achieved with rapidly increasing vasopressor support can coexist with worsening shock. Ask what is improving, what is deteriorating, and what new harm or second diagnosis might explain the mismatch. Set explicit next checks and a contingency for recurrent instability. A sudden new chest-pain and hypoxemia pattern during pneumonia treatment, for example, should reopen the differential rather than automatically become worsening sepsis. After recovery, communicate unresolved issues, medication changes, follow-up needs and symptoms that require reassessment. Improvement is a trajectory to verify, not a single threshold crossed.',
        example:
          'Lactate falls while attention, refill and output improve, but oxygen needs rise and crackles develop. Continue assessment of the persistent biochemical abnormality and respiratory change; do not call the patient fully recovered, and do not use lactate normalization as an automatic fluid prescription.',
        check: {
          prompt:
            'Which question best tests whether the current resuscitation plan still fits?',
          options: [
            'Which organ trends improved, what support produced that result, and what new risk now needs reassessment?',
            'Has a single laboratory result entered its reference range?',
            'Does the admission diagnosis still explain every new finding without reopening the differential?',
          ],
          correct: 0,
          rationale:
            'A useful evaluation integrates physiologic response, treatment intensity and emerging harm. It also preserves uncertainty and identifies the next assessment instead of treating either the admitting diagnosis or a target value as a complete explanation.',
        },
      },
    ],
  },
]
