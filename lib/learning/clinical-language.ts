/**
 * Learner-facing terminology only. Never apply this to IDs, stored definitions,
 * hashes, answer keys, citations or source titles. Keeping the source unchanged
 * preserves published sessions and their grading while improving the display.
 */
export function clinicalText(value: string): string {
  // Preserve embedded links verbatim, including path/query words such as patient.
  return value
    .split(/(https?:\/\/[^\s<>"']+)/g)
    .map((part, index) => (index % 2 ? part : displayText(part)))
    .join('')
}

const phrases: [string, string][] = [
  // Clarify old saved editions without replacing their stored definitions.
  [
    'the infusion trigger has remained disconnected',
    'the infusion suspected of causing the reaction has remained stopped',
  ],
  [
    'Activate the emergency response and assess and support airway and breathing within training and protocol.',
    'Activate the rapid response team and assess and support the client’s airway and breathing within your scope of practice.',
  ],
  [
    'Activate the urgent deterioration response, reassess airway and breathing, and report the GCS trend.',
    'Activate the rapid response team, assess and support the client’s airway and breathing within your scope of practice, and report the GCS trend.',
  ],
  [
    'New focal neurologic evidence',
    'Supports current neurologic deterioration',
  ],
  ['Check for a reversible alternative', 'Helps exclude an alternative cause'],
  [
    'Historical information that predates the change',
    'Provides historical context',
  ],
  [
    'Improvement is multidomain but incomplete.',
    'Several findings have improved, but recovery is incomplete.',
  ],
  [
    'closes the multidomain perfusion loop',
    'checks perfusion across mental status, skin findings and urine output',
  ],
  ['multidomain evidence', 'combined clinical findings'],
  [
    'multidomain perfusion assessment',
    'assessment of circulation and organ function',
  ],
  ['multidomain assessment', 'assessment of circulation and organ function'],
  [
    'within training and protocol',
    'within your scope of practice and facility policy',
  ],
  ['repeat gas assessment', 'repeat blood gas measurement'],
  ['repeat-gas timing', 'repeat blood gas timing'],
  ['repeat gas', 'repeat blood gas'],
  ['arterial gas', 'arterial blood gas'],
  ['The gas results favor', 'The blood gas results favor'],
  [
    'The gas and clinical change are concordant and answer a problem oximetry cannot measure.',
    'The blood gas results and change in alertness indicate worsening ventilation, which pulse oximetry does not measure.',
  ],
  [
    'Increased metabolic carbon dioxide production is needed to explain the gas trend',
    'Increased metabolic carbon dioxide production is needed to explain the blood gas trend',
  ],
  [
    'The gas trend with worsening airflow and consciousness may indicate failing ventilation rather than normalization.',
    'The blood gas trend, worsening airflow and reduced alertness may indicate failing ventilation rather than recovery.',
  ],
  [
    'Arousal can transiently improve breathing.',
    'Increased alertness can temporarily improve breathing.',
  ],
  // The source may describe reversal rather than stimulation; retain that distinction.
  ['initial arousal response', 'initial return of alertness'],
  ['brief arousal response', 'brief return of alertness'],
  [
    'New poor arousal with slow, shallow breathing',
    'New difficulty waking with slow, shallow breathing',
  ],
  ['Improving global arousal', 'Improving overall alertness'],
  ['Reduced arousal', 'Reduced alertness'],
  ['reduced arousal', 'reduced alertness'],
  ['declining arousal', 'declining alertness'],
  ['improved arousal', 'improved alertness'],
  ['depressed arousal', 'reduced alertness'],
  ['impaired arousal', 'reduced alertness'],
  ['Partial arousal', 'Partial return of alertness'],
  ['partial arousal', 'partial return of alertness'],
  ['arousal and breathing worsen', 'alertness and breathing worsen'],
  ['Arousal declined', 'Alertness declined'],
  ['Difficult arousal', 'Difficulty waking'],
  ['difficult arousal', 'difficulty waking'],
  ['wait for arousal', 'wait for the client to become more alert'],
]

function matchCase(source: string, replacement: string) {
  if (source === source.toUpperCase()) return replacement.toUpperCase()
  return source[0] === source[0]?.toUpperCase()
    ? replacement[0]!.toUpperCase() + replacement.slice(1)
    : replacement
}

function displayText(value: string): string {
  let text = value
  for (const [before, after] of phrases) text = text.split(before).join(after)
  return text
    .replace(/\bhandovers?\b/gi, (word) =>
      matchCase(
        word,
        word.toLowerCase() === 'handovers' ? 'handoffs' : 'handoff'
      )
    )
    .replace(
      // PCA and patient–ventilator interaction are established clinical terms.
      /\bpatients?\b(?![\s\u00a0\-\u2010-\u2015]+(?:controlled|ventilator)\b)/gi,
      (word) =>
        matchCase(
          word,
          word.toLowerCase() === 'patients' ? 'clients' : 'client'
        )
    )
}
