import type { AttemptRecord } from './attempt-history'

// Small entry-point metadata: Home does not need any question banks to choose a
// useful next encounter. Concepts describe the reasoning being practised.
export const roundPath = [
  {
    id: 'a-change-in-breathing',
    title: 'A change in breathing',
    patient: 'Jordan · 54',
    topic: 'Respiratory',
    concepts: ['gas-exchange', 'whole-response', 'clear-handoff'],
    contrast:
      'Compare a falling oxygen reading with a patient whose oxygen reading stays in target.',
  },
  {
    id: 'the-target-is-not-the-whole-story',
    title: 'The target is not the whole story',
    patient: 'Morgan · 68',
    topic: 'Respiratory',
    concepts: ['ventilation', 'medication-timeline', 'whole-response'],
    contrast:
      'Compare oxygenation with ventilation when a target-range reading looks reassuring.',
  },
  {
    id: 'two-kinds-of-fluid-concern',
    title: 'Two kinds of fluid concern',
    patient: 'Alex · 72',
    topic: 'Perfusion',
    concepts: ['perfusion', 'fluid-context', 'whole-response'],
    contrast:
      'Compare fluid loss with congestion and impaired forward flow in the same patient.',
  },
  {
    id: 'the-dressing-is-only-one-clue',
    title: 'The dressing is only one clue',
    patient: 'Sam · 46',
    topic: 'Perfusion',
    concepts: ['perfusion', 'baseline-trend', 'clear-handoff'],
    contrast:
      'Use a postoperative trend to challenge a reassuring surface finding.',
  },
  {
    id: 'infection-and-the-circulation',
    title: 'Infection and the circulation',
    patient: 'Casey · 61',
    topic: 'Infection',
    concepts: ['perfusion', 'uncertainty', 'whole-response'],
    contrast:
      'Consider altered circulation during infection rather than assuming fluid loss is the only cause.',
  },
  {
    id: 'the-temperature-can-mislead',
    title: 'The temperature can mislead',
    patient: 'Riley · 79',
    topic: 'Infection',
    concepts: ['baseline-trend', 'uncertainty', 'clear-handoff'],
    contrast:
      'Use a patient’s baseline when temperature does not signal the deterioration.',
  },
  {
    id: 'less-urine-more-context',
    title: 'Less urine, more context',
    patient: 'Taylor · 58',
    topic: 'Fluids and renal',
    concepts: ['fluid-context', 'medication-timeline', 'whole-response'],
    contrast:
      'Connect fluid losses, renal function and medicines instead of reacting to output alone.',
  },
  {
    id: 'potassium-in-context',
    title: 'Potassium in context',
    patient: 'Drew · 64',
    topic: 'Fluids and renal',
    concepts: ['investigation-context', 'perfusion', 'clear-handoff'],
    contrast:
      'Connect an investigation to symptoms and conduction changes while checking alternative explanations.',
  },
  {
    id: 'comfortable-or-too-sedated',
    title: 'Comfortable—or too sedated?',
    patient: 'Jamie · 49',
    topic: 'Medication',
    concepts: ['ventilation', 'medication-timeline', 'whole-response'],
    contrast:
      'Compare a medication-related ventilation change with a chronic respiratory risk.',
  },
  {
    id: 'the-new-clue-changes-the-plan',
    title: 'The new clue changes the plan',
    patient: 'Avery · 57',
    topic: 'Medication',
    concepts: ['medication-timeline', 'uncertainty', 'whole-response'],
    contrast:
      'Update an infection explanation when a new exposure adds a different pattern.',
  },
] as const
export const conceptLabels: Record<string, string> = {
  'gas-exchange': 'Connect work of breathing with oxygenation',
  ventilation: 'Separate oxygenation from ventilation',
  'whole-response': 'Reassess the whole response',
  'clear-handoff': 'Make a specific handoff',
  perfusion: 'Connect circulation with organ findings',
  'fluid-context': 'Interpret fluid needs in context',
  'baseline-trend': 'Compare with this patient’s baseline',
  uncertainty: 'Revise a working explanation',
  'medication-timeline': 'Connect exposure with the response',
  'investigation-context': 'Interpret an investigation alongside the patient',
}
export const conceptPractice: Record<
  string,
  { collection: string; pillar: string }
> = {
  'gas-exchange': { collection: 'pulm_template', pillar: 'analyze_cues' },
  ventilation: { collection: 'pulm_template', pillar: 'analyze_cues' },
  'whole-response': {
    collection: 'assessment-safety',
    pillar: 'evaluate_outcomes',
  },
  'clear-handoff': { collection: 'assessment-safety', pillar: 'take_action' },
  perfusion: { collection: 'multisystem_core_shock', pillar: 'analyze_cues' },
  'fluid-context': {
    collection: 'renal-metabolic',
    pillar: 'generate_solutions',
  },
  'baseline-trend': {
    collection: 'assessment-safety',
    pillar: 'recognize_cues',
  },
  uncertainty: {
    collection: 'scenario_vignettes',
    pillar: 'prioritize_hypotheses',
  },
  'medication-timeline': {
    collection: 'medications-safety',
    pillar: 'analyze_cues',
  },
  'investigation-context': {
    collection: 'renal-metabolic',
    pillar: 'prioritize_hypotheses',
  },
}
export function nextRoundTarget(attempts: AttemptRecord[], currentId?: string) {
  const rounds = attempts
    .filter((a) => a.kind === 'rapid-round')
    .sort(
      (a, b) =>
        (Date.parse(b.completedAt ?? '') || 0) -
        (Date.parse(a.completedAt ?? '') || 0)
    )
  const latest =
    rounds.find((a) => !currentId || a.contentId === currentId) ?? rounds[0]
  const missed = latest?.concepts?.find((c) => !c.matched)?.id
  const complete = new Set(rounds.map((a) => a.contentId))
  const candidates = roundPath.filter(
    (r) => r.id !== (currentId ?? latest?.contentId)
  )
  const rank = (r: (typeof roundPath)[number]) =>
    (missed && (r.concepts as readonly string[]).includes(missed) ? 10 : 0) +
    (complete.has(r.id) ? 0 : 3)
  const round =
    [...candidates].sort((a, b) => rank(b) - rank(a))[0] ?? roundPath[0]
  return {
    round,
    concept: missed ?? null,
    reason: missed
      ? `${conceptLabels[missed] ?? 'Revisit this connection'}. ${round.contrast}`
      : latest
        ? `Try the reasoning with a contrasting patient. ${round.contrast}`
        : 'Start with Jordan: notice a change, connect the findings, then check your reasoning.',
  }
}
