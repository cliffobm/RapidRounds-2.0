'use client'
import { clinicalText } from '@/lib/learning/clinical-language'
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
          !['rr.round-rotation.v1', 'rapidrounds-attempt-history-v1'].includes(
            key
          )
      )
    const load = () => {
      try {
        if (!hasOther()) {
          if (active) setSnapshot({ links: [], unavailable: false })
          return
        }
        void import('@/lib/learning/progress')
          .then(({ readProgress }) => {
            if (!active) return
            refresh = () => {
              const progress = readProgress()
              if (active)
                setSnapshot({
                  links: progress.unfinished,
                  unavailable: progress.storageUnavailable,
                })
            }
            refresh()
          })
          .catch(() => {
            if (active) setSnapshot({ links: [], unavailable: true })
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
        <p className="eyebrow">PICK UP WHERE YOU LEFT OFF</p>
        <h2>Continue learning</h2>
      </div>
      <div className="continue-links">
        {snapshot.links.slice(0, 1).map((link) => (
          <Link className="rr-button-secondary" key={link.id} href={link.href}>
            Continue: {clinicalText(link.title)} →
          </Link>
        ))}
        <Link className="text-link" href="/progress">
          View all progress
          {snapshot.links.length > 1
            ? ` (${snapshot.links.length} unfinished)`
            : ''}{' '}
          →
        </Link>
      </div>
    </section>
  )
}
