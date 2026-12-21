'use client'
import { useEffect, useRef, useState } from 'react'
import {
  planCriteria,
  type PlanCaseItem,
} from '@/lib/learning/clinical-case-types'
import { clinicalText } from '@/lib/learning/clinical-language'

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
          ? 'Choose the best response for each part of your handoff.'
          : 'Choose the best response for each part of your plan.'}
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
              aria-label={`${index + 1} ${clinicalText(part.label)}`}
              onClick={() => setActive(index)}
            >
              <span>{index + 1}</span> {clinicalText(part.label)}
              {answer.some((id) => id.startsWith(`${part.id}:`)) && (
                <span className="sr-only"> · Selected</span>
              )}
            </button>
          </li>
        ))}
      </ol>
      <fieldset disabled={disabled}>
        <legend ref={legend} tabIndex={-1}>
          {clinicalText(slot.label)}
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
            {clinicalText(option.text)}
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
              <dt>{clinicalText(part.label)}</dt>
              <dd>
                {clinicalText(
                  part.options.find((option) =>
                    answer.includes(`${part.id}:${option.id}`)
                  )?.text ?? 'Choose a component.'
                )}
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
          : 'How your plan fits this client'}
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
          Some parts fit, but the whole plan needs another look. Review the
          feedback below.
        </p>
      )}
      {criteria.map((criterion) => (
        <div className="case-plan-criterion" key={criterion.id}>
          <p>
            <strong>
              {clinicalText(criterion.label)} ·{' '}
              {criterion.earned ? 'Met' : 'Review needed'}
            </strong>
          </p>
          <p>{clinicalText(criterion.feedback)}</p>
        </div>
      ))}
      <details>
        <summary>Your components and the alternatives</summary>
        {item.slots.map((slot) => (
          <section
            key={slot.id}
            aria-label={`${clinicalText(slot.label)} component review`}
          >
            <h4>{clinicalText(slot.label)}</h4>
            {slot.options.map((option) => (
              <div key={option.id}>
                <p>
                  <strong>{clinicalText(option.text)}</strong>
                  {answer.includes(`${slot.id}:${option.id}`) && ' · Selected'}
                </p>
                <p>{clinicalText(option.rationale)}</p>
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
                  <strong>{clinicalText(slot.label)}:</strong>{' '}
                  {clinicalText(
                    slot.options.find((option) =>
                      example.includes(`${slot.id}:${option.id}`)
                    )?.text ?? ''
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </details>
    </div>
  )
}
