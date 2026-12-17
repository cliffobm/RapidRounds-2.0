import type { CaseItem, CaseItemBase, PlanSlot } from '../clinical-case-types'
import type { BloomLevel } from '../blooms-taxonomy'
import type { PillarId } from '../pillars'
import {
  single,
  matrix,
  plan,
  slot,
  type ChoiceText,
} from '../bloom-case-authoring'

export type Scene = { update: string; observations: string[] }
const levels: BloomLevel[] = [
  'remember',
  'remember',
  'understand',
  'understand',
  'apply',
  'apply',
  'analyze',
  'analyze',
  'evaluate',
  'evaluate',
  'create',
  'create',
]
const skills: PillarId[] = [
  'recognize_cues',
  'recognize_cues',
  'analyze_cues',
  'generate_solutions',
  'take_action',
  'prioritize_hypotheses',
  'analyze_cues',
  'prioritize_hypotheses',
  'evaluate_outcomes',
  'take_action',
  'generate_solutions',
  'evaluate_outcomes',
]
const objectives: Record<BloomLevel, string> = {
  remember: 'Retrieve the clinical baseline and recognize a meaningful change.',
  understand:
    'Explain the physiologic connection between the important findings.',
  apply: 'Use the current evidence to select an appropriate nursing response.',
  analyze:
    'Weigh competing explanations against the time-linked patient findings.',
  evaluate:
    'Judge improvement, residual risk and the safety of the proposed next step.',
  create:
    'Construct a coherent action, reassessment and escalation plan for this patient.',
}
export function authorFlagship(prefix: string, scenes: Scene[]) {
  const base = (
    n: number,
    name: string,
    prompt: string,
    reasoning: string,
    debrief: string
  ): CaseItemBase => ({
    id: `${prefix}-${String(n + 1).padStart(2, '0')}-${name}`,
    bloomLevel: levels[n]!,
    skill: skills[n]!,
    ...scenes[Math.floor(n / 2)]!,
    keyCues: [...scenes[Math.floor(n / 2)]!.observations],
    prompt,
    reasoning,
    debrief,
    objective: objectives[levels[n]!],
    ...(n >= 6 ? { challenge: true } : {}),
  })
  return {
    q: (
      n: number,
      name: string,
      prompt: string,
      reasoning: string,
      debrief: string,
      choices: ChoiceText[]
    ): CaseItem =>
      single(base(n, name, prompt, reasoning, debrief), 0, choices),
    select: (
      n: number,
      name: string,
      prompt: string,
      reasoning: string,
      debrief: string,
      choices: ChoiceText[],
      correct: number[]
    ): CaseItem => {
      const raw = single(base(n, name, prompt, reasoning, debrief), 0, choices)
      if (raw.format !== 'single') throw Error('Choice authoring')
      return {
        ...raw,
        format: 'select-n',
        select: correct.length,
        correct: raw.options
          .filter((o) => correct.some((i) => choices[i]![0] === o.text))
          .map((o) => o.id),
      }
    },
    classify: (
      n: number,
      name: string,
      prompt: string,
      reasoning: string,
      debrief: string,
      columns: { id: string; text: string }[],
      rows: { id: string; text: string; correct: string; rationale: string }[]
    ): CaseItem =>
      matrix(base(n, name, prompt, reasoning, debrief), columns, rows),
    build: (
      n: number,
      name: string,
      prompt: string,
      reasoning: string,
      debrief: string,
      groups: [string, ChoiceText[], string][],
      artifact: 'care-plan' | 'handoff' = 'care-plan'
    ): CaseItem => {
      const slots: PlanSlot[] = groups.map(([label, choices, rationale], i) =>
        slot(`part${i + 1}`, label, choices, ['a', 'b'], rationale)
      )
      return {
        ...plan(
          base(n, name, prompt, reasoning, debrief),
          slots,
          [],
          ['a', 'b'].map((id) => slots.map((part) => `${part.id}:${id}`))
        ),
        artifact,
      }
    },
  }
}
