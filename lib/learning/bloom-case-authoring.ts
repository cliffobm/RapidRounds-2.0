import type {
  CaseItemBase,
  CaseOption,
  CaseChoiceItem,
  PlanCaseItem,
  PlanSlot,
  PlanLink,
} from './clinical-case-types'

export type ChoiceText = [text: string, rationale: string]
export const options = (values: ChoiceText[]): CaseOption[] =>
  values.map(([text, rationale], i) => ({ id: 'abcd'[i]!, text, rationale }))
/** Deterministic answer placement, with every keyed reference remapped together. */
export function single(
  base: CaseItemBase,
  correct: number,
  values: ChoiceText[]
): CaseChoiceItem {
  const shift =
    [...base.id].reduce((n, c) => n + c.charCodeAt(0), 0) % values.length
  const ordered = values.map((_, i) => values[(i + shift) % values.length]!)
  return {
    ...base,
    format: 'single',
    options: options(ordered),
    correct: 'abcd'[(correct - shift + values.length) % values.length]!,
  }
}
export const matrix = (
  base: CaseItemBase,
  columns: { id: string; text: string }[],
  rows: { id: string; text: string; correct: string; rationale: string }[]
): CaseChoiceItem => ({ ...base, format: 'matrix', columns, rows })
export function plan(
  base: CaseItemBase,
  slots: PlanSlot[],
  links: PlanLink[],
  examples: string[][]
): PlanCaseItem {
  const maps: Record<string, Record<string, string>> = {}
  const reordered = slots.map((part, index) => {
    const shift =
      ([...base.id].reduce((n, c) => n + c.charCodeAt(0), 0) + index) %
      part.options.length
    const values = part.options.map(
      (_, i) => part.options[(i + shift) % part.options.length]!
    )
    const map = Object.fromEntries(values.map((o, i) => [o.id, 'abcd'[i]!]))
    maps[part.id] = map
    return {
      ...part,
      options: values.map((o) => ({ ...o, id: map[o.id]! })),
      accepted: part.accepted.map((id) => map[id]!),
    }
  })
  return {
    ...base,
    format: 'plan',
    slots: reordered,
    links: links.map((link) => ({
      ...link,
      pairs: link.pairs.map(([a, b]) => [
        maps[link.leftSlot]![a]!,
        maps[link.rightSlot]![b]!,
      ]),
    })),
    examples: examples.map((example) =>
      example.map((value) => {
        const [part, id] = value.split(':')
        return `${part}:${maps[part!]![id!]}`
      })
    ),
  }
}
export const slot = (
  id: string,
  label: string,
  values: ChoiceText[],
  accepted: string[],
  rationale: string
): PlanSlot => ({ id, label, options: options(values), accepted, rationale })
