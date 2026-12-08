/** Editorial triage only. No linguistic rule establishes clinical correctness,
 * difficulty, discrimination, or a passing educational-quality score. */
import { contentRevision } from '../learning/sessions'
import type { PlanCaseItem } from '../learning/clinical-case-types'
export type EducationalItem = {
  id: string
  surface: string
  source: string
  format:
    | 'choice'
    | 'multiple-response'
    | 'matrix'
    | 'priority'
    | 'text'
    | 'plan'
  context: string
  prompt: string
  options: { id: string; text: string }[]
  correct: string[]
  rationale: string
  planRubric?: Pick<PlanCaseItem, 'slots' | 'links' | 'examples' | 'artifact'>
}

export type QualityFlag = {
  code: string
  dimension: 'clarity' | 'alignment' | 'distractors' | 'structure'
  detail: string
  optionIds?: string[]
}

export function educationalItemRevision(item: EducationalItem) {
  return `educational-1:${contentRevision([
    item.surface,
    item.id,
    item.format,
    item.context,
    item.prompt,
    item.options.map((o) => [o.id, o.text]),
    item.correct,
    item.rationale,
    ...(item.planRubric ? [item.planRubric] : []),
  ])}`
}

const imperative =
  /^(?:arrange|assess|administer|apply|ask|begin|call|check|clarify|complete|continue|defer|delay|document|escalate|give|hold|initiate|keep|maintain|monitor|obtain|perform|prepare|provide|recommend|reassess|repeat|request|schedule|send|start|stop|treat|use|verify)\b/i

export function scanEducationalItem(item: EducationalItem): QualityFlag[] {
  const flags: QualityFlag[] = []
  const add = (flag: QualityFlag) => flags.push(flag)
  if (!item.prompt.trim())
    add({
      code: 'missing-prompt',
      dimension: 'structure',
      detail: 'No learner-facing lead-in.',
    })
  if (new Set(item.options.map((o) => o.id)).size !== item.options.length)
    add({
      code: 'duplicate-option-id',
      dimension: 'structure',
      detail: 'Option IDs are not unique.',
    })
  if (
    new Set(item.options.map((o) => o.text.trim().toLowerCase())).size !==
    item.options.length
  )
    add({
      code: 'duplicate-option-text',
      dimension: 'structure',
      detail: 'At least two choices use the same wording.',
    })
  if (
    item.format !== 'text' &&
    ((item.format !== 'matrix' && !item.correct.length) ||
      item.correct.some((id) => !item.options.some((o) => o.id === id)))
  )
    add({
      code: 'invalid-answer-key',
      dimension: 'structure',
      detail: 'The key must identify existing choices.',
    })
  if (item.format === 'choice' && item.correct.length !== 1)
    add({
      code: 'single-best-key-count',
      dimension: 'structure',
      detail: 'Single-best-answer item requires exactly one key.',
    })
  if (item.format === 'plan') {
    const rubric = item.planRubric
    const slotIds = rubric?.slots.map((slot) => slot.id) ?? []
    const valid =
      rubric &&
      rubric.slots.length >= 2 &&
      new Set(slotIds).size === slotIds.length &&
      rubric.slots.every(
        (slot) =>
          slot.accepted.length > 0 &&
          slot.accepted.every((id) =>
            slot.options.some((option) => option.id === id)
          )
      ) &&
      // Independent clinical parts do not require a compatibility score.
      // Authored relationships still require valid references and pairs.
      rubric.links.every(
        (link) =>
          link.leftSlot !== link.rightSlot &&
          slotIds.includes(link.leftSlot) &&
          slotIds.includes(link.rightSlot) &&
          link.pairs.length > 0 &&
          link.pairs.every(
            ([left, right]) =>
              rubric.slots
                .find((slot) => slot.id === link.leftSlot)!
                .accepted.includes(left) &&
              rubric.slots
                .find((slot) => slot.id === link.rightSlot)!
                .accepted.includes(right)
          )
      ) &&
      new Set(rubric.examples.map((example) => [...example].sort().join('|')))
        .size >= 2 &&
      rubric.examples.every((example) => {
        const chosen = (slotId: string) =>
          rubric.slots
            .find((slot) => slot.id === slotId)
            ?.options.find((option) =>
              example.includes(`${slotId}:${option.id}`)
            )?.id
        return (
          example.length === rubric.slots.length &&
          new Set(example).size === example.length &&
          rubric.slots.every((slot) =>
            slot.accepted.includes(chosen(slot.id) ?? '')
          ) &&
          rubric.links.every((link) =>
            link.pairs.some(
              ([left, right]) =>
                chosen(link.leftSlot) === left &&
                chosen(link.rightSlot) === right
            )
          )
        )
      })
    if (!valid)
      add({
        code: 'invalid-plan-rubric',
        dimension: 'structure',
        detail:
          'Plan components, compatibility rules and two distinct coherent examples must agree. This checks the authored rubric, not clinical correctness.',
      })
  }
  if (
    /scripted teaching update|not a prediction of treatment response/i.test(
      `${item.context} ${item.prompt}`
    )
  )
    add({
      code: 'authoring-language-in-stem',
      dimension: 'clarity',
      detail:
        'Authoring commentary interrupts the clinical decision; move it to teaching or format guidance.',
    })
  if (
    /which concern should determine the urgency|what should guide your next evaluation|which comparison is most useful|select the two elements that best support the current reasoning and plan/i.test(
      item.prompt
    )
  )
    add({
      code: 'vague-lead-in',
      dimension: 'clarity',
      detail: 'Specify the clinical decision and the requested answer type.',
    })
  if (
    item.options.length === 2 &&
    item.options.every((o) => /^(?:true|false)$/i.test(o.text)) &&
    /(?:is|are) most likely\s*:\s*$/i.test(item.prompt)
  )
    add({
      code: 'incomplete-true-false-statement',
      dimension: 'clarity',
      detail:
        'A true/false item requires a complete assertion; this lead-in is unfinished.',
    })
  const aggregate = item.options.filter((o) =>
    /^(?:all|none) of the above[.]?$/i.test(o.text)
  )
  if (aggregate.length)
    add({
      code: 'aggregate-option',
      dimension: 'distractors',
      detail:
        'An aggregate alternative can reward elimination instead of answering the clinical lead-in.',
      optionIds: aggregate.map((o) => o.id),
    })

  // Deliberately conservative: many noun phrases describe actions correctly.
  // This flags an obvious mismatch for a reader; it never rewrites the item.
  const findingLead =
    /which (?:finding|concern|interpretation|explanation|complication)\b/i.test(
      item.prompt
    )
  const actionChoices = item.options.filter((o) =>
    imperative.test(o.text.trim())
  )
  if (findingLead && actionChoices.length > item.options.length / 2)
    add({
      code: 'finding-lead-action-options',
      dimension: 'alignment',
      detail:
        'The lead-in requests a finding/interpretation, but most choices ask the learner to act.',
      optionIds: actionChoices.map((o) => o.id),
    })
  const absolute = item.options.filter(
    (o) =>
      !item.correct.includes(o.id) &&
      /\b(?:always|never|proves?|rules out|sole|only)\b/i.test(o.text)
  )
  if (absolute.length)
    add({
      code: 'absolute-distractor-language',
      dimension: 'distractors',
      detail:
        'Check whether absolute wording makes the distractor easy to reject without clinical reasoning.',
      optionIds: absolute.map((o) => o.id),
    })
  const giveaway = item.options.filter(
    (o) =>
      !item.correct.includes(o.id) &&
      /\bignore\b|unsupervised exercise|visiting (?:time|hours)|most interesting|newest-looking/i.test(
        o.text
      )
  )
  if (giveaway.length)
    add({
      code: 'obvious-distractor-shortcut',
      dimension: 'distractors',
      detail:
        'Potentially irrelevant or plainly unsafe alternative; review plausibility against the scenario.',
      optionIds: giveaway.map((o) => o.id),
    })
  if (
    !item.rationale.trim() ||
    /rationale pending|compare this response with the correct answer and its rationale/i.test(
      item.rationale
    )
  )
    add({
      code: 'rationale-review-needed',
      dimension: 'clarity',
      detail:
        'A usable explanation is missing or contains a fallback placeholder.',
    })
  return flags
}

export const educationalQualityDimensions = {
  clinicalAccuracy:
    'Requires an identified qualified clinical reviewer and current source verification; static checks cannot assign a score.',
  clarity:
    'Can the learner understand the situation and one definite decision without guessing what the writer intended?',
  alignment:
    'Do the lead-in, keyed response and all alternatives ask for the same kind of answer?',
  distractors:
    'Are alternatives clinically plausible competing interpretations or actions, requiring reasoning to reject?',
} as const
