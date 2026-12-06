import type { PillarId } from './pillars'

export type CaseOption = { id: string; text: string; rationale: string }
export type CaseItem = {
  id: string
  skill: PillarId
  update: string
  observations: string[]
  prompt: string
  keyCues: string[]
  reasoning: string
  debrief: string
} & (
  | { format: 'single'; options: CaseOption[]; correct: string }
  | {
      format: 'select-n'
      select: number
      options: CaseOption[]
      correct: string[]
    }
  | {
      format: 'matrix'
      columns: { id: string; text: string }[]
      rows: { id: string; text: string; correct: string; rationale: string }[]
    }
)
export type ClinicalCase = {
  id: string
  revision: string
  title: string
  topic: string
  summary: string
  practiceCollectionId: string
  studyTopicId: string
  reviewStatus: 'draft'
  references: { title: string; url: string }[]
  variants: {
    id: 'v01' | 'v02'
    label: string
    patient: string
    handoff: string
    items: CaseItem[]
  }[]
}
export type CaseResponse = Record<string, string[]>

export function availablePoints(item: CaseItem): number {
  return item.format === 'matrix'
    ? item.rows.length
    : item.format === 'select-n'
      ? item.select
      : 1
}
/** 0/1 per correct response. Select-N is capped at N; matrices score each row. */
export function scoreCaseItem(item: CaseItem, answer: string[]): number {
  if (!completeCaseAnswer(item, answer)) return 0
  if (item.format === 'single')
    return answer.length === 1 && answer[0] === item.correct ? 1 : 0
  if (item.format === 'select-n') {
    if (
      answer.length !== item.select ||
      answer.some((id) => !item.options.some((o) => o.id === id))
    )
      return 0
    return answer.filter((id) => item.correct.includes(id)).length
  }
  if (
    answer.length !== item.rows.length ||
    item.rows.some(
      (row) => answer.filter((id) => id.startsWith(`${row.id}:`)).length !== 1
    )
  )
    return 0
  return item.rows.filter((row) => answer.includes(`${row.id}:${row.correct}`))
    .length
}

export function completeCaseAnswer(item: CaseItem, answer: string[]): boolean {
  if (new Set(answer).size !== answer.length) return false
  if (item.format === 'matrix')
    return (
      answer.length === item.rows.length &&
      item.rows.every(
        (row) =>
          answer.filter((id) =>
            item.columns.some((c) => id === `${row.id}:${c.id}`)
          ).length === 1
      )
    )
  return (
    answer.length === (item.format === 'select-n' ? item.select : 1) &&
    answer.every((id) => item.options.some((o) => o.id === id))
  )
}
