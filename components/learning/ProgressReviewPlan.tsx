'use client'

import Link from 'next/link'
import FocusedReviewOverview from './FocusedReviewOverview'
import { useProgressRecords } from './ProgressRecordsContext'

export default function ProgressReviewPlan() {
  const { allAttempts } = useProgressRecords()

  return (
    <>
      <FocusedReviewOverview attempts={allAttempts} />
      <div className="quick-launch">
        <Link className="text-link" href="/practice">
          Choose a practice topic →
        </Link>
        <Link className="text-link" href="/progress">
          View progress →
        </Link>
      </div>
    </>
  )
}
