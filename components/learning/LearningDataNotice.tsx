'use client'

import Link from 'next/link'
import ReviewDataDetails from './ReviewDataDetails'
import { learningSavingExplanation } from '@/lib/learning/learning-data-notice'
import { useLearningSync } from './LearnerDataProvider'

/** The same saving explanation is used on the transparency and data pages. */
export default function LearningDataNotice({
  linkToData = true,
  announceStatus = true,
}: {
  linkToData?: boolean
  announceStatus?: boolean
}) {
  const sync = useLearningSync()
  return (
    <div className="learning-data-notice">
      <p role={announceStatus ? 'status' : undefined}>
        {learningSavingExplanation({
          state: sync.state,
          reviewState: sync.reviewState,
          needsAttention: Boolean(sync.notice || sync.reviewNotice),
        })}
      </p>
      <p>
        Appearance, accessibility, optional Settings profile, goals and reminder
        preferences stay in this browser. Signing out or clearing those
        preferences does not delete account learning records.
      </p>
      {linkToData && <Link href="/settings/data">Open Your data →</Link>}
      <ReviewDataDetails />
    </div>
  )
}
