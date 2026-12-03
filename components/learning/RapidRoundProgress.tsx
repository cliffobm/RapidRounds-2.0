'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { readRoundDashboard } from '@/lib/learning/round-dashboard'
import { roundPath } from '@/lib/learning/rapid-round-path'
import { useLearningSync, LearningSyncStatus } from './LearnerDataProvider'
export default function RapidRoundProgress({
  showEmpty = false,
}: {
  showEmpty?: boolean
}) {
  const sync = useLearningSync()
  const [data, setData] = useState<ReturnType<
      typeof readRoundDashboard
    > | null>(null),
    [unavailable, setUnavailable] = useState(false)
  useEffect(() => {
    const read = () => {
      try {
        setData(readRoundDashboard())
        setUnavailable(false)
      } catch {
        setUnavailable(true)
      }
    }
    read()
    window.addEventListener('storage', read)
    window.addEventListener('rapidrounds-progress', read)
    return () => {
      window.removeEventListener('storage', read)
      window.removeEventListener('rapidrounds-progress', read)
    }
  }, [])
  if (!data && !showEmpty && !unavailable) return null
  const complete = new Set(
      [...(data?.complete ?? []), ...(sync.summary?.roundIds ?? [])].filter(
        (id) => roundPath.some((r) => r.id === id)
      )
    ),
    unfinished = data?.unfinished[0],
    target = data?.target
  return (
    <section
      className="continue-learning round-path-card"
      aria-label="Your Rapid Rounds practice path"
    >
      <div>
        <p className="eyebrow">YOUR NEXT RAPID ROUND</p>
        <h2>
          {unfinished
            ? `Continue ${roundPath.find((r) => r.id === unfinished.roundId)?.title}`
            : (target?.round.title ?? 'Your next connection starts here.')}
        </h2>
        <p>
          {unfinished
            ? `Presentation ${unfinished.variantId.slice(1)} · Prompt ${unfinished.index + 1} of 4 · Your exact patient and responses are kept.`
            : (target?.reason ??
              'Start with one patient and build from what you know.')}
        </p>
        <p className="quiet-label">
          {complete.size
            ? `${complete.size} of ${roundPath.length} patient encounters explored`
            : 'One patient · Four focused prompts · Your pace'}
        </p>
        {!unfinished && (
          <p className="quiet-label">
            10 presentations per scenario · Shuffled without consecutive repeats
          </p>
        )}
        {unavailable && (
          <p>Saved round progress is unavailable in this browser.</p>
        )}
        <LearningSyncStatus />
      </div>
      <div className="continue-links">
        <Link
          className="rr-button rr-button-mint"
          href={
            unfinished
              ? `/rapid-rounds?resume=${unfinished.id}`
              : `/rapid-rounds?case=${target?.round.id ?? roundPath[0].id}`
          }
        >
          {unfinished ? 'Continue your round' : 'Meet your next patient'} →
        </Link>
        <Link className="text-link" href="/rapid-rounds">
          Explore all encounters →
        </Link>
      </div>
    </section>
  )
}
