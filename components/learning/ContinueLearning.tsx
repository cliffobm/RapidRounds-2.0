'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { ResumeActivity } from '@/lib/learning/progress'
import { learningStorage } from '@/lib/learning/storage'
export default function ContinueLearning() {
  const [snapshot, setSnapshot] = useState({
    links: [] as ResumeActivity[],
    unavailable: false,
  })
  useEffect(() => {
    let active = true,
      refresh = () => {}
    const hasOther = () =>
      Array.from({ length: learningStorage.length }, (_, i) =>
        learningStorage.key(i)
      ).some(
        (key) =>
          key &&
          ![
            'rr.blueprint.rounds.v1',
            'rr.round-completions.v1',
            'rr.round-rotation.v1',
            'rapidrounds-attempt-history-v1',
          ].includes(key)
      )
    const load = () => {
      try {
        if (!hasOther()) return
        void import('@/lib/learning/progress').then(({ readProgress }) => {
          if (!active) return
          refresh = () => {
            const progress = readProgress()
            if (active)
              setSnapshot({
                links: progress.unfinished.filter(
                  (item) => item.kind !== 'rapid-round'
                ),
                unavailable: progress.storageUnavailable,
              })
          }
          refresh()
        })
      } catch {
        if (active) setSnapshot({ links: [], unavailable: true })
      }
    }
    const read = () => {
      refresh()
      load()
    }
    load()
    window.addEventListener('storage', read)
    window.addEventListener('rapidrounds-progress', read)
    return () => {
      active = false
      window.removeEventListener('storage', read)
      window.removeEventListener('rapidrounds-progress', read)
    }
  }, [])
  if (!snapshot.links.length)
    return snapshot.unavailable ? (
      <p className="storage-notice" role="status">
        Saved progress is unavailable in this browser.
      </p>
    ) : null
  return (
    <section
      className="continue-learning"
      aria-label="Your next learning activity"
    >
      <div>
        <p className="eyebrow">OTHER SAVED ACTIVITIES</p>
        <h2>Continue learning</h2>
        <p>Pick up where you left off.</p>
      </div>
      <div className="continue-links">
        {snapshot.links.slice(0, 3).map((link) => (
          <Link className="rr-button-secondary" key={link.id} href={link.href}>
            Continue: {link.title} →
          </Link>
        ))}
        <Link className="text-link" href="/progress">
          View all progress
          {snapshot.links.length > 3
            ? ` (${snapshot.links.length} unfinished)`
            : ''}{' '}
          →
        </Link>
      </div>
    </section>
  )
}
