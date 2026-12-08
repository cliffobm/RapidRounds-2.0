import { bloomStages } from '@/lib/learning/blooms-taxonomy'
import type { CaseItem } from '@/lib/learning/clinical-case-types'

export default function BloomProgress({
  items,
  index,
  answered,
  complete = false,
  showCurrent = true,
}: {
  items: CaseItem[]
  index: number
  answered: number
  complete?: boolean
  showCurrent?: boolean
}) {
  return (
    <ol className="bloom-progress" aria-label="Bloom learning progression">
      {bloomStages.map((stage, stageIndex) => {
        const indices = items.flatMap((item, i) =>
          item.bloomLevel === stage.id ? [i] : []
        )
        const current =
          showCurrent && !complete && items[index]?.bloomLevel === stage.id
        const finished =
          indices.length > 0 && indices.every((i) => i < answered)
        return (
          <li
            key={stage.id}
            aria-current={current ? 'step' : undefined}
            className={current ? 'is-current' : finished ? 'is-complete' : ''}
          >
            <span className="bloom-step-number" aria-hidden="true">
              {finished ? '✓' : stageIndex + 1}
            </span>
            <span>
              {stage.title}
              <small>
                {current
                  ? 'Current stage'
                  : finished
                    ? 'Answered'
                    : `${indices.length} questions`}
              </small>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
