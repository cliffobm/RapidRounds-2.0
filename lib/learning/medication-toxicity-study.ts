import type { ClinicalTopic } from './material-study'

/** Original mechanism-focused educational draft. Named clinical review is pending. */
export const medicationToxicityStudyTopics: ClinicalTopic[] = [
  {
    id: 'medication-toxicity',
    title: 'Medication safety and toxicity',
    minutes: 16,
    objective:
      'Connect actual exposure, changing clearance and supported treatment responses to safer medication decisions.',
    practiceCollectionId: 'medications-safety',
    evolvingCaseIds: ['lithium-toxicity', 'insulin-safety'],
    sources: [
      'medicationSafety',
      'lithiumLabel',
      'opioidSafety',
      'naloxoneLabel',
      'ventilationMechanics',
      'insulinSafety',
      'aki',
      'apixabanLabel',
      'digoxinLabel',
    ],
    sections: [
      {
        heading: 'Lithium: the same dose can become a different exposure',
        body: 'A prescription describes what should be given; it does not show how much drug remains in the body. Lithium depends on renal elimination. Reduced kidney function, fluid or sodium losses, and interacting medicines can change exposure without a new lithium prescription. Reconstruct the last doses, recent illness, intake and newly added medicines. A new coarse tremor, unsteady gait, vomiting or cognitive change needs clinical assessment rather than being grouped with a previously stable fine tremor.\n\nA drug concentration must be interpreted with its collection time and the examination. Routine lithium monitoring is commonly timed about 12 hours after the last dose. An urgent symptomatic assessment should not be postponed while waiting for a routine monitoring window. Report when the sample and last dose occurred, the renal trend and the clinical changes; use the authorized escalation/medication pathway for suspected toxicity. A concentration within a familiar interval does not, by itself, establish safety for this patient.',
        example:
          'A person on long-standing lithium develops diarrhea, starts an over-the-counter NSAID and becomes unsteady. Creatinine has risen from baseline. A concentration collected soon after a dose is not interchangeable with the person’s routine timed results. Bring the exposure timeline, renal change and examination together for urgent review; do not explain away the new gait problem as an expected stable side effect.',
        check: {
          prompt:
            'A person taking lithium has new ataxia after fluid loss and an acute creatinine rise. The reported concentration is within the laboratory interval, but its collection time is unclear. Which interpretation is most useful?',
          options: [
            'The result supports the previous regimen; reassess the gait after the next routine timed concentration.',
            'The examination and clearance change require urgent assessment; the untimed result does not settle the toxicity question.',
            'Reduced intake probably lowered absorption enough to offset the renal change; establish tolerance with the next scheduled dose.',
            'The laboratory interval is more reliable than the exposure history; compare several concentrations before changing the assessment.',
          ],
          correct: 1,
          rationale:
            'The new neurologic change and renal decline are patient-specific safety signals. Urgent review should integrate them with actual doses, illness and sample timing. A familiar laboratory interval cannot replace that assessment. Waiting for a routine result, testing tolerance with another dose or assuming reduced intake offsets impaired elimination would close the explanation before the current changes have been evaluated.',
        },
      },
      {
        heading:
          'Opioids: assess ventilation and anticipate return of the effect',
        body: 'Opioids can suppress respiratory drive. Respiratory rate is useful, but depth, arousal and the ability to sustain breathing also matter. Minute ventilation is the volume moved each minute: respiratory rate multiplied by tidal volume. Rapid but very shallow breaths can still move little air. Supplemental oxygen may maintain saturation while ventilation becomes inadequate and carbon dioxide rises, so a reassuring SpO₂ does not settle the breathing assessment.\n\nObtain urgent assistance and support airway and ventilation through the authorized emergency pathway when indicated. Naloxone can reverse an opioid contribution, but it does not reverse every coadministered sedative or resolve every cause of altered consciousness. Its effect may end before the opioid effect does. After a response, reassess the pattern and depth of breathing, arousal and other relevant observations at the ordered level of monitoring. A person who is briefly awake still needs an explicit surveillance and rescue plan. Persistent abnormalities require reassessment of competing causes.',
        example:
          'After prescribed opioid analgesia, a patient becomes difficult to wake and breathes shallowly at 7/min despite SpO₂ 97% on oxygen. Following assisted ventilation and ordered naloxone, breathing improves. Thirty minutes later the patient again drifts off during conversation. The earlier response supports an opioid contribution, but the new trend calls for renewed airway/ventilation assessment and the rescue pathway, not reliance on the earlier saturation.',
        check: {
          prompt:
            'An opioid given at 12:00 causes respiratory depression. Ordered naloxone at 12:40 restores normal spontaneous breathing and alertness. At 12:50 the patient remains fully awake with adequate breathing depth and SpO₂ 97% on unchanged oxygen. Which interpretation best guides continued respiratory surveillance?',
          options: [
            'Normal spontaneous breathing and alertness indicate that the important opioid effect has ended; routine observations can resume.',
            'The timing of pain return should determine the surveillance period because analgesia and respiratory depression resolve together.',
            'Stable saturation on unchanged oxygen supports ending close surveillance once the respiratory rate is also within range.',
            'The recovery occurred during reversal; opioid activity can outlast naloxone and respiratory depression can recur as reversal wears off.',
          ],
          correct: 3,
          rationale:
            'The relative duration of opioid and reversal explains recurrence risk even after a complete initial recovery. Normal breathing at 12:50 does not establish how the patient will breathe when reversal wanes. Pain return does not define a safe observation period, and oxygen saturation is not a substitute for ventilation assessment. Continue the ordered surveillance of breathing depth, pattern and arousal, with authorized rescue available and reassessment of competing causes if abnormalities recur.',
        },
      },
      {
        heading: 'Insulin: match exposure to nutrition and current clearance',
        body: 'Insulin continues to act after it has been administered, even if a meal is canceled or a feed stops. A medication record therefore needs the actual administration time and dose, alongside the amount and timing of carbohydrate delivered. Renal impairment can increase hypoglycemia risk and change the required regimen. Review new illness and clearance changes with the authorized team rather than carrying forward an unchanged schedule by habit.\n\nA low glucose episode needs immediate treatment through the appropriate ordered route and repeat assessment. Preventing another episode is a separate task: consider the duration of active exposure, whether nutrition can safely resume and whether an interim carbohydrate plan is needed. In type 1 diabetes, basal insulin supports fasting needs and cannot be treated as interchangeable with meal coverage or correction insulin. Its individualized dose and support need review during NPO status. Inpatient CGM is useful for trends, while the hospital protocol determines confirmatory POC testing for treatment and dosing decisions. A normal value after rescue or during a dextrose infusion describes a supported response, not readiness to remove support.',
        example:
          'A nutritional insulin dose is administered for continuous feeding. The tube becomes unusable an hour later, and kidney function has worsened. A low glucose improves after IV rescue but falls again before feeding can restart. The next request needs both an authorized interim carbohydrate/monitoring plan and review of subsequent insulin. Repeated rescue alone leaves the continuing mismatch unresolved.',
        check: {
          prompt:
            'An NPO patient with type 1 diabetes has stabilized on a prescribed dextrose bridge after excess meal insulin. The next basal dose is due later today. Which request best addresses the continuing situation?',
          options: [
            'Review basal, nutritional and correctional components separately, with a carbohydrate transition and POC monitoring plan.',
            'Keep the prior meal schedule and use the dextrose bridge to compensate until oral intake resumes.',
            'Replace the basal component with correction insulin while NPO, using the current glucose as the trigger.',
            'Return glucose checks to premeal timing after the next normal result to reduce unnecessary testing.',
          ],
          correct: 0,
          rationale:
            'The insulin components serve different purposes. Type 1 fasting requirements remain, while meal coverage must match actual intake and the excess exposure needs support and surveillance. The prescribing team should individualize these orders and the transition from dextrose. Preserving an inappropriate meal schedule, substituting correction for basal needs or treating one supported normal result as an endpoint fails to resolve the relevant mismatch.',
        },
      },
      {
        heading: 'Drug tests: ask what the measurement can establish',
        body: 'A test is useful when it measures the effect relevant to the decision. Apixaban inhibits factor Xa; routine PT/INR results do not reliably quantify its anticoagulant effect. A normal INR therefore cannot explain away new bleeding or establish that anticoagulant exposure has ended. Reconstruct last doses and interacting medicines, assess the patient and communicate the bleeding/perfusion trend. Decisions about interruption or reversal belong to the authorized clinical pathway and the specific drug.\n\nDigoxin illustrates a different limitation. Its serum concentration depends on sampling time and must be interpreted with symptoms, rhythm, renal function and electrolytes. Routine concentrations are obtained just before a scheduled dose or at least six hours after the last dose; an early post-dose value reflects distribution as well as exposure. Reduced renal clearance and potassium or magnesium depletion can increase concern, including when a reported concentration is not markedly elevated. New gastrointestinal, visual or cardiac findings require assessment. An isolated number should not determine an independent dose change or substitute for reviewing the current patient.',
        example:
          'One patient on apixaban has new melena and falling hemoglobin despite INR 1.1. Another taking digoxin develops nausea and a new slow rhythm after renal function worsens and potassium falls. The first needs evaluation of actual bleeding and exposure; the second needs an integrated rhythm, clearance, electrolyte and sample-timing assessment. The same shortcut—“the number is in range”—fails for different reasons.',
        check: {
          prompt:
            'A patient taking digoxin has new nausea and a new slow rhythm after renal function declines. Potassium is 3.0 mmol/L; the drug level was collected one hour after a dose. What should guide interpretation?',
          options: [
            'Use the early level to calculate the next maintenance dose before repeating the examination.',
            'Treat the potassium result as the explanation for the rhythm and consider the drug exposure after electrolyte correction.',
            'Integrate rhythm, symptoms, renal function, electrolytes and sample timing in urgent medication review.',
            'Compare the drug level with its laboratory interval first, then use clinical findings if it exceeds the upper limit.',
          ],
          correct: 2,
          rationale:
            'The new rhythm and symptoms are important regardless of whether a concentration appears acceptable. Renal decline can increase exposure, electrolyte depletion changes susceptibility and an early sample is not equivalent to a properly timed monitoring result. Address the clinical state through the authorized pathway while the team interprets the level and contributing factors; neither a dose calculation from that early result nor a single-factor explanation is sufficient.',
        },
      },
    ],
  },
]
