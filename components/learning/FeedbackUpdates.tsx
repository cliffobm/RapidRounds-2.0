'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/store/useAuth'
import type { FeedbackReport } from '@/lib/feedback/schema'
import { DATABASE_CONFIGURED } from '@/lib/env'
export default function FeedbackUpdates() {
  const id = useAuth((s) => s.user?.id),
    [reports, setReports] = useState<FeedbackReport[]>([])
  useEffect(() => {
    if (!DATABASE_CONFIGURED || !id) return
    let active = true
    const load = () => {
      void fetch('/api/item-feedback?mine=1', { cache: 'no-store' })
        .then(async (r) => {
          if (!r.ok) return
          const data = await r.json()
          if (active)
            setReports(
              (data.reports ?? [])
                .filter((r: FeedbackReport) => r.reviewer_note)
                .slice(0, 3)
            )
        })
        .catch(() => {})
    }
    load()
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') load()
    }, 60000)
    return () => {
      active = false
      clearInterval(interval)
    }
  }, [id])
  if (!reports.length) return null
  return (
    <section className="feedback-updates" aria-label="Updates on your feedback">
      <h2>Your feedback made a connection</h2>
      {reports.map((r) => (
        <article key={r.id}>
          <h3>{r.prompt}</h3>
          <p>{r.reviewer_note}</p>
          <Link
            className="text-link"
            href={
              r.published_revision &&
              r.resolution_href?.startsWith('/rapid-rounds?')
                ? r.resolution_href
                : '/feedback'
            }
          >
            {r.published_revision
              ? `View revision ${r.published_revision}`
              : 'Read the reviewer response'}{' '}
            →
          </Link>
        </article>
      ))}
      <Link href="/feedback">View all your reports →</Link>
    </section>
  )
}
