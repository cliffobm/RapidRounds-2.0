import type { PillarId } from './pillars'
import type { BloomLevel } from './blooms-taxonomy'

export type CaseOption = { id: string; text: string; rationale: string }
export type CaseItemBase = {
  id: string
  skill: PillarId
  update: string
  observations: string[]
  prompt: string
  keyCues: string[]
  reasoning: string
  debrief: string
  bloomLevel?: BloomLevel
  objective?: string
  /** An embedded decision requiring integration; it retains the same score weight. */
  challenge?: boolean
}
export type PlanSlot = {
  id: string
  label: string
  options: CaseOption[]
  accepted: string[]
  rationale: string
}
export type PlanLink = {
  id: string
  label: string
  leftSlot: string
  rightSlot: string
  pairs: [string, string][]
  rationale: string
}
export type PlanCaseItem = CaseItemBase & {
  format: 'plan'
  artifact?: 'care-plan' | 'handoff'
  slots: PlanSlot[]
  links: PlanLink[]
  /** Two or more coherent examples; not an exhaustive list of valid plans. */
  examples: string[][]
}
export type CaseChoiceItem = CaseItemBase &
  (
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
export type CaseItem = CaseChoiceItem | PlanCaseItem
export type ClinicalCase = {
  id: string
  revision: string
  title: string
  topic: string
  summary: string
  practiceCollectionId: string
  studyTopicId: string
  reviewStatus: 'draft'
  progression?: 'blooms'
  scoringModel?: 'equal-decisions-v1'
  sourceCaseId?: string
  references: { title: string; url: string }[]
  variants: {
    id: 'v01' | 'v02'
    label: string
    patient: string
    /** A course can focus on a different clinical topic within the same family. */
    practiceCollectionId?: string
    topic?: string
    handoff: string
    items: CaseItem[]
  }[]
}
export type CaseResponse = Record<string, string[]>

/** Preserve the component rubric; new revisions weight each decision equally. */
export function caseCredit(
  story: ClinicalCase,
  items: CaseItem[],
  answers: string[][]
) {
  const equal = story.scoringModel === 'equal-decisions-v1'
  return {
    earned: items.reduce(
      (sum, item, i) =>
        sum +
        scoreCaseItem(item, answers[i] ?? []) /
          (equal ? availablePoints(item) : 1),
      0
    ),
    possible: equal
      ? items.length
      : items.reduce((sum, item) => sum + availablePoints(item), 0),
  }
}

export function caseOutcome(item: CaseItem, answer: string[]) {
  const earned = scoreCaseItem(item, answer)
  return earned === availablePoints(item)
    ? 'Correct'
    : earned > 0
      ? 'Partly correct'
      : 'Review needed'
}

/** Check an in-progress response without requiring every part to be filled. */
export function validCaseSelection(item: CaseItem, answer: string[]): boolean {
  if (new Set(answer).size !== answer.length) return false
  if (item.format === 'matrix')
    return (
      answer.every((id) =>
        item.rows.some((row) =>
          item.columns.some((column) => id === `${row.id}:${column.id}`)
        )
      ) &&
      item.rows.every(
        (row) => answer.filter((id) => id.startsWith(`${row.id}:`)).length <= 1
      )
    )
  if (item.format === 'plan')
    return (
      answer.every((id) =>
        item.slots.some((slot) =>
          slot.options.some((option) => id === `${slot.id}:${option.id}`)
        )
      ) &&
      item.slots.every(
        (slot) =>
          answer.filter((id) => id.startsWith(`${slot.id}:`)).length <= 1
      )
    )
  return (
    answer.length <= (item.format === 'select-n' ? item.select : 1) &&
    answer.every((id) => item.options.some((option) => option.id === id))
  )
}

export function planCriteria(item: PlanCaseItem, answer: string[]) {
  const selected = (slotId: string) =>
    item.slots
      .find((slot) => slot.id === slotId)
      ?.options.find((option) => answer.includes(`${slotId}:${option.id}`))?.id
  return [
    ...item.slots.map((slot) => ({
      id: slot.id,
      label: slot.label,
      earned: Number(slot.accepted.includes(selected(slot.id) ?? '')),
      feedback: slot.rationale,
    })),
    ...item.links.map((link) => ({
      id: link.id,
      label: link.label,
      earned: Number(
        link.pairs.some(
          ([left, right]) =>
            selected(link.leftSlot) === left &&
            selected(link.rightSlot) === right
        )
      ),
      feedback: link.rationale,
    })),
  ]
}

export function availablePoints(item: CaseItem): number {
  return item.format === 'plan'
    ? item.slots.length + item.links.length
    : item.format === 'matrix'
      ? item.rows.length
      : item.format === 'select-n'
        ? item.select
        : 1
}
/** 0/1 per correct response. Select-N is capped at N; matrices score each row. */
export function scoreCaseItem(item: CaseItem, answer: string[]): number {
  if (!completeCaseAnswer(item, answer)) return 0
  if (item.format === 'plan')
    return planCriteria(item, answer).reduce(
      (sum, criterion) => sum + criterion.earned,
      0
    )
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
  if (!validCaseSelection(item, answer)) return false
  if (item.format === 'plan') return answer.length === item.slots.length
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
