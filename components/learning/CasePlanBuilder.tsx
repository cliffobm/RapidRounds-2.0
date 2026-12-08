'use client'
import { useEffect, useRef, useState } from 'react'
import {
  planCriteria,
  type PlanCaseItem,
} from '@/lib/learning/clinical-case-types'

type Props = {
  item: PlanCaseItem
  answer: string[]
  disabled: boolean
  onChange: (answer: string[]) => void
}

export function CasePlanBuilder({ item, answer, disabled, onChange }: Props) {
  const artifact = item.artifact === 'handoff' ? 'handoff' : 'plan'
  const [active, setActive] = useState(() =>
    Math.max(
      0,
      item.slots.findIndex(
        (slot) => !answer.some((id) => id.startsWith(`${slot.id}:`))
      )
    )
  )
  const slot = item.slots[active]!
  const legend = useRef<HTMLLegendElement>(null)
  const previousActive = useRef(active)
  useEffect(() => {
    if (previousActive.current !== active) legend.current?.focus()
    previousActive.current = active
  }, [active])
  const filled = item.slots.filter((part) =>
    answer.some((id) => id.startsWith(`${part.id}:`))
  ).length
  return (
    <section
      className="case-plan-builder"
      aria-label={
        artifact === 'handoff' ? 'Build your handoff' : 'Build your care plan'
      }
    >
      <p className="case-plan-instruction">
        {artifact === 'handoff'
          ? 'Build a time-linked handoff whose timeline, interpretation and next steps agree.'
          : 'Build a plan whose action, reassessment and contingency work together.'}
      </p>
      <ol
        className="case-plan-tabs"
        aria-label={
          artifact === 'handoff' ? 'Handoff components' : 'Plan components'
        }
      >
        {item.slots.map((part, index) => (
          <li key={part.id}>
            <button
              type="button"
              aria-pressed={active === index}
              aria-label={`${index + 1} ${part.label}`}
              onClick={() => setActive(index)}
            >
              <span>{index + 1}</span>{' '}
              {artifact === 'handoff'
                ? ['Timeline', 'Findings', 'Next steps'][index]
                : ['Action', 'Recheck', 'Respond'][index]}
              {answer.some((id) => id.startsWith(`${part.id}:`)) && (
                <span className="sr-only"> · Selected</span>
              )}
            </button>
          </li>
        ))}
      </ol>
      <fieldset disabled={disabled}>
        <legend ref={legend} tabIndex={-1}>
          {slot.label}
        </legend>
        {slot.options.map((option) => (
          <label className="clinical-case-choice" key={option.id}>
            <input
              type="radio"
              name={`${item.id}:${slot.id}`}
              checked={answer.includes(`${slot.id}:${option.id}`)}
              onChange={() =>
                onChange([
                  ...answer.filter((id) => !id.startsWith(`${slot.id}:`)),
                  `${slot.id}:${option.id}`,
                ])
              }
            />
            {option.text}
          </label>
        ))}
      </fieldset>
      {active < item.slots.length - 1 && (
        <button
          type="button"
          className="rr-button-secondary"
          onClick={() => setActive(active + 1)}
        >
          Next component →
        </button>
      )}
      <div
        className="case-plan-preview"
        role="region"
        aria-label={`Your assembled ${artifact}`}
      >
        <h3>Your assembled {artifact}</h3>
        <p role="status">
          {filled} of {item.slots.length} components selected
        </p>
        <dl>
          {item.slots.map((part) => (
            <div key={part.id}>
              <dt>{part.label}</dt>
              <dd>
                {part.options.find((option) =>
                  answer.includes(`${part.id}:${option.id}`)
                )?.text ?? 'Choose a component.'}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

export function CasePlanReview({
  item,
  answer,
}: {
  item: PlanCaseItem
  answer: string[]
}) {
  const artifact = item.artifact === 'handoff' ? 'Handoff' : 'Plan'
  const criteria = planCriteria(item, answer)
  const coherent = criteria.every((criterion) => criterion.earned === 1)
  return (
    <div className="case-plan-review">
      <h3>
        {artifact === 'Handoff'
          ? 'How your handoff supports the next team'
          : 'How your plan fits this patient'}
      </h3>
      <p className="case-plan-verdict">
        <strong>
          {coherent
            ? `${artifact} meets this case’s criteria`
            : `${artifact} needs revision`}
        </strong>
      </p>
      {!coherent && (
        <p>
          Points can reflect useful components even when the whole response does
          not fit. Review the unmet criteria before carrying it forward.
        </p>
      )}
      {criteria.map((criterion) => (
        <div className="case-plan-criterion" key={criterion.id}>
          <p>
            <strong>
              {criterion.label} · {criterion.earned} / 1
            </strong>
          </p>
          <p>{criterion.feedback}</p>
        </div>
      ))}
      <details>
        <summary>Your components and the alternatives</summary>
        {item.slots.map((slot) => (
          <section key={slot.id} aria-label={`${slot.label} component review`}>
            <h4>{slot.label}</h4>
            {slot.options.map((option) => (
              <div key={option.id}>
                <p>
                  <strong>{option.text}</strong>
                  {answer.includes(`${slot.id}:${option.id}`) && ' · Selected'}
                </p>
                <p>{option.rationale}</p>
              </div>
            ))}
          </section>
        ))}
      </details>
      <details>
        <summary>
          {artifact === 'Handoff'
            ? 'Examples of coherent handoffs'
            : 'Examples of coherent plans'}
        </summary>
        <p>
          More than one response can meet the criteria. Individual components
          must also fit together.
        </p>
        {item.examples.map((example, index) => (
          <div key={index}>
            <h4>Example {index + 1}</h4>
            <ul>
              {item.slots.map((slot) => (
                <li key={slot.id}>
                  <strong>{slot.label}:</strong>{' '}
                  {
                    slot.options.find((option) =>
                      example.includes(`${slot.id}:${option.id}`)
                    )?.text
                  }
                </li>
              ))}
            </ul>
          </div>
        ))}
      </details>
    </div>
  )
}
