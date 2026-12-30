import type { CaseItem } from '../clinical-case-types'
import type { PillarId } from '../pillars'

// Prompt-specific editorial annotations, independent of array position or Bloom
// label. The old published course is frozen separately for saved sessions.
const annotations: Record<string, { skill: PillarId; keyCues: string[] }> = {
  'flagship-kidney-maya-01-baseline': {
    skill: 'recognize_cues',
    keyCues: [
      'Creatinine rose from 0.9 to 2.1 mg/dL during the short illness.',
      'Urine output is 90 mL over six hours at a body weight of 70 kg.',
    ],
  },
  'flagship-kidney-maya-02-measurement': {
    skill: 'take_action',
    keyCues: ['The recorded urine total is 90 mL over six hours.'],
  },
  'flagship-kidney-maya-03-mechanism': {
    skill: 'analyze_cues',
    keyCues: [
      'Three days of diarrhea preceded admission.',
      'Recent naproxen exposure and usual lisinopril use.',
      'Creatinine rose to 2.1 mg/dL with oliguria and low admission pressure.',
    ],
  },
  'flagship-kidney-maya-04-risk': {
    skill: 'analyze_cues',
    keyCues: [
      'Confirmed potassium increased from 5.6 to 6.4 mmol/L.',
      'Urine output remains around 10 mL/hour.',
      'The current ECG has no new peaked T waves or QRS prolongation.',
    ],
  },
  'flagship-kidney-maya-05-monitoring': {
    skill: 'take_action',
    keyCues: [
      'Confirmed potassium is now 6.7 mmol/L.',
      'Emergency treatment is prescribed and monitored care is available.',
      'Urine remains around 10 mL/hour despite no new ECG change.',
    ],
  },
  'flagship-kidney-maya-06-hypoglycemia': {
    skill: 'generate_solutions',
    keyCues: [
      'IV insulin with glucose has been prescribed for hyperkalemia.',
      'Pretreatment glucose is 92 mg/dL and Maya has no diabetes.',
      'Markedly impaired urine output persists during the acute kidney problem.',
    ],
  },
  'flagship-kidney-maya-07-separate-problems': {
    skill: 'analyze_cues',
    keyCues: [
      'Sweating and difficulty concentrating occur with glucose 54 mg/dL after insulin.',
      'New crackles and room-air saturation 91% accompany a positive 1.4 L balance.',
      'Urine remains 15 mL/hour despite blood pressure 122/72.',
    ],
  },
  'flagship-kidney-maya-08-next-assessment': {
    skill: 'prioritize_hypotheses',
    keyCues: [
      'New bilateral basal crackles and saturation falling from 97% to 91%.',
      'Cumulative balance is positive 1.4 L during persistent oliguria.',
      'The respiratory findings are new compared with the initially clear lungs.',
    ],
  },
  'flagship-kidney-maya-09-rebound': {
    skill: 'evaluate_outcomes',
    keyCues: [
      'Potassium fell after insulin/glucose, then rose again to a confirmed 6.3 mmol/L.',
      'Urine output remains below 20 mL/hour.',
      'Oxygen requirement is increasing and crackles persist.',
    ],
  },
  'flagship-kidney-maya-10-escalation': {
    skill: 'take_action',
    keyCues: [
      'Recurrent hyperkalemia follows the temporary treatment response.',
      'Persistent oliguria accompanies increasing respiratory support.',
      'A colleague proposes waiting for a routine blood draw.',
    ],
  },
  'flagship-kidney-maya-11-bridge-plan': {
    skill: 'generate_solutions',
    keyCues: [
      'Recurrent potassium elevation and poor urine output remain unresolved.',
      'Respiratory congestion is worsening while specialist assessment is arranged.',
      'Recent insulin-associated hypoglycemia requires continued timed surveillance.',
      'The receiving team and pending result owners need an explicit plan.',
    ],
  },
  'flagship-kidney-maya-12-handoff': {
    skill: 'generate_solutions',
    keyCues: [
      'Potassium changed from 6.7 to 5.3 to 6.3 mmol/L while oliguria continued.',
      'Respiratory support is increasing; congestion remains present.',
      'Insulin-associated glucose 54 mg/dL was treated, with surveillance still needed.',
      'Specialist review, monitored destination and test ownership remain active handoff tasks.',
    ],
  },
}

export function refineMayaCaseItem(item: CaseItem): CaseItem {
  const annotation = annotations[item.id]
  if (!annotation)
    throw new Error(`Missing prompt-specific Maya annotation: ${item.id}`)
  return { ...item, ...annotation }
}
