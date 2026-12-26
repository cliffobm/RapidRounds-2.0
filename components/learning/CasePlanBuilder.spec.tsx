import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { CasePlanBuilder, CasePlanReview } from './CasePlanBuilder'
import { resolveClinicalCase } from '@/lib/learning/case-room'
import { clinicalText } from '@/lib/learning/clinical-language'
import {
  availablePoints,
  scoreCaseItem,
  type PlanCaseItem,
} from '@/lib/learning/clinical-case-types'

const plan = resolveClinicalCase(
  'case-room-neuro-deterioration'
)!.variants[0]!.items.find(
  (item): item is PlanCaseItem => item.format === 'plan'
)!
function Harness({ initial = [] }: { initial?: string[] }) {
  const [answer, setAnswer] = useState(initial)
  return (
    <CasePlanBuilder
      item={plan}
      answer={answer}
      disabled={false}
      onChange={setAnswer}
    />
  )
}

describe('supported plan construction', () => {
  it('names the constructed handoff clearly and preserves its criteria feedback', () => {
    const handoff = { ...plan, artifact: 'handoff' as const }
    render(
      <>
        <CasePlanBuilder
          item={handoff}
          answer={handoff.examples[0]!}
          disabled
          onChange={() => {}}
        />
        <CasePlanReview item={handoff} answer={handoff.examples[0]!} />
      </>
    )
    expect(
      screen.getByRole('region', {
        name: 'Your assembled handoff',
        exact: true,
      })
    ).toBeInTheDocument()
    expect(
      screen.getByText('Handoff meets this case’s criteria', { exact: true })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Your assembled plan', exact: true })
    ).not.toBeInTheDocument()
  })
  it('builds a visible artifact without revealing the key, and places keyboard focus on the next component', () => {
    render(<Harness />)
    expect(screen.getByText('0 of 3 components selected')).toBeInTheDocument()
    expect(
      screen.queryByText('Examples of coherent plans')
    ).not.toBeInTheDocument()
    for (const [index, slot] of plan.slots.entries()) {
      if (index > 0) {
        fireEvent.click(
          screen.getByRole('button', { name: 'Next component →', exact: true })
        )
        expect(
          screen.getByText(clinicalText(slot.label), { selector: 'legend' })
        ).toHaveFocus()
      }
      const option = slot.options.find((o) =>
        plan.examples[0]!.includes(`${slot.id}:${o.id}`)
      )!
      fireEvent.click(
        within(
          screen.getByRole('group', {
            name: clinicalText(slot.label),
            exact: true,
          })
        ).getByRole('radio', { name: clinicalText(option.text), exact: true })
      )
      expect(
        screen.getByRole('region', { name: 'Your assembled plan', exact: true })
      ).toHaveTextContent(clinicalText(option.text))
      expect(
        screen.queryByText(clinicalText(option.rationale), { exact: true })
      ).not.toBeInTheDocument()
    }
    expect(screen.getByText('3 of 3 components selected')).toBeInTheDocument()
  })

  it('opens the first unfinished component of a saved plan and retains the selected action in its preview', () => {
    render(<Harness initial={plan.examples[0]!.slice(0, 1)} />)
    expect(
      screen.getByRole('group', {
        name: clinicalText(plan.slots[1]!.label),
        exact: true,
      })
    ).toBeInTheDocument()
    const first = plan.slots[0]!.options.find((o) =>
      plan.examples[0]!.includes(`${plan.slots[0]!.id}:${o.id}`)
    )!
    expect(
      screen.getByRole('region', { name: 'Your assembled plan', exact: true })
    ).toHaveTextContent(clinicalText(first.text))
  })

  it('calls out an incoherent plan even when its individually useful components earn points', () => {
    const combinations = plan.slots.reduce<string[][]>(
      (sets, slot) =>
        sets.flatMap((set) =>
          slot.accepted.map((id) => [...set, `${slot.id}:${id}`])
        ),
      [[]]
    )
    const answer = combinations.find(
      (candidate) => scoreCaseItem(plan, candidate) < availablePoints(plan)
    )!
    expect(answer).toBeDefined()
    expect(scoreCaseItem(plan, answer)).toBeGreaterThan(0)
    render(<CasePlanReview item={plan} answer={answer} />)
    expect(
      screen.getByText('Plan needs revision', { exact: true })
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Plan meets this case’s criteria')
    ).not.toBeInTheDocument()
    for (const link of plan.links)
      expect(
        screen.getByText(clinicalText(link.rationale), { exact: true })
      ).toBeInTheDocument()
  })

  it('shows coherent examples and all alternative rationales after confirmation', () => {
    render(<CasePlanReview item={plan} answer={plan.examples[1]!} />)
    expect(
      screen.getByText('Plan meets this case’s criteria', { exact: true })
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByText('Your components and the alternatives', { exact: true })
    )
    for (const slot of plan.slots)
      for (const option of slot.options)
        expect(
          screen.getByText(clinicalText(option.rationale), { exact: true })
        ).toBeInTheDocument()
    expect(
      screen.getByText('Examples of coherent plans', { exact: true })
    ).toBeInTheDocument()
  })
})
