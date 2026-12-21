'use client'
import { clinicalText } from '@/lib/learning/clinical-language'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { readRoundDashboard } from '@/lib/learning/round-dashboard'
import { roundPath } from '@/lib/learning/rapid-round-path'
import { useLearningSync } from './LearnerDataProvider'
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
      aria-label="Your client encounters"
    >
      <div>
        <p className="eyebrow">CLIENT ENCOUNTERS</p>
        <h2>
          {unfinished
            ? `Continue ${roundPath.find((r) => r.id === unfinished.roundId)?.title}`
            : clinicalText(
                target?.round.title ?? 'Your next client starts here.'
              )}
        </h2>
        <p>
          {unfinished
            ? `Decision ${unfinished.index + 1} of 4 · Your client and responses are kept.`
            : clinicalText(
                target?.reason ??
                  'Start with one client and build from what you know.'
              )}
        </p>
        <p className="quiet-label">
          {complete.size
            ? `${complete.size} of ${roundPath.length} encounter groups explored`
            : 'One client · Four decisions · Your pace'}
        </p>
        {unavailable && (
          <p>Saved encounter progress is unavailable in this browser.</p>
        )}
      </div>
      <div className="continue-links">
        <Link
          className="rr-button rr-button-mint"
          href={
            unfinished
              ? `/case-room/encounters?resume=${unfinished.id}`
              : `/case-room/encounters?case=${target?.round.id ?? roundPath[0].id}`
          }
        >
          {unfinished ? 'Continue your encounter' : 'Meet your next client'} →
        </Link>
        <Link className="text-link" href="/case-room/encounters">
          Explore all encounters →
        </Link>
      </div>
    </section>
  )
}
