'use client'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { PracticeLevel } from '@/lib/learning/practice-library'
import {
  practiceSessionHref,
  type UnifiedPracticeSession,
} from '@/lib/learning/practice-session'

export default function RapidRoundSetup({
  count,
  level,
  available,
  saved,
  onCount,
  onLevel,
  onStart,
}: {
  count: 5 | 10
  level: PracticeLevel | 'all'
  available: number
  saved: UnifiedPracticeSession[]
  onCount: (value: 5 | 10) => void
  onLevel: (value: 'foundation' | 'challenge' | 'advanced') => void
  onStart: () => void
}) {
  return (
    <>
      <p className="intro-copy">
        Five or ten questions. Mixed clinical topics.
      </p>
      {saved.length > 0 && (
        <section className="practice-resume" aria-label="Unfinished rounds">
          <h2>Continue your round</h2>
          {saved.slice(0, 2).map((entry) => (
            <Link
              key={entry.id}
              className="rr-button-secondary"
              href={practiceSessionHref(entry)}
            >
              {entry.ids.length}-question round ·{' '}
              {entry.level[0]!.toUpperCase() + entry.level.slice(1)} · Question{' '}
              {entry.index + 1}
            </Link>
          ))}
        </section>
      )}
      <section
        className="practice-setup rapid-round-setup"
        aria-label="Set up your round"
      >
        <fieldset>
          <legend>Questions</legend>
          <div className="filter-row">
            {([5, 10] as const).map((value) => (
              <button
                key={value}
                type="button"
                className={`filter-chip ${count === value ? 'is-active' : ''}`}
                aria-pressed={count === value}
                onClick={() => onCount(value)}
              >
                {value} questions
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Level</legend>
          <div className="filter-row">
            {(['foundation', 'challenge', 'advanced'] as const).map((value) => (
              <button
                key={value}
                type="button"
                className={`filter-chip ${level === value ? 'is-active' : ''}`}
                aria-pressed={level === value}
                onClick={() => onLevel(value)}
              >
                {value[0]!.toUpperCase() + value.slice(1)}
              </button>
            ))}
          </div>
        </fieldset>
        <button
          type="button"
          className="rr-button"
          disabled={available < count}
          onClick={onStart}
        >
          Start round <ArrowRight size={18} aria-hidden="true" />
        </button>
        <details className="practice-customize">
          <summary>About Rapid Rounds</summary>
          <p>
            Answer independently, then explore the explanations and choose a
            focus for practice. New rounds favor questions you have not seen
            recently. Levels describe authored reasoning demands.
          </p>
        </details>
        {available < count && (
          <p role="status">
            There are not enough questions at this level for that round. Choose
            another level.
          </p>
        )}
      </section>
    </>
  )
}
