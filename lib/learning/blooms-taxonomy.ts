export const bloomStages = [
  { id: 'remember', title: 'Remember', purpose: 'Recall the essentials.' },
  {
    id: 'understand',
    title: 'Understand',
    purpose: 'Explain what the findings mean.',
  },
  {
    id: 'apply',
    title: 'Apply',
    purpose: 'Use knowledge in the current situation.',
  },
  {
    id: 'analyze',
    title: 'Analyze',
    purpose: 'Connect trends and competing explanations.',
  },
  {
    id: 'evaluate',
    title: 'Evaluate',
    purpose: 'Judge the response and revise priorities.',
  },
  {
    id: 'create',
    title: 'Create',
    purpose: 'Build and adapt a patient-specific plan.',
  },
] as const

export type BloomLevel = (typeof bloomStages)[number]['id']

export const bloomStage = (level: BloomLevel) =>
  bloomStages.find((stage) => stage.id === level)!
