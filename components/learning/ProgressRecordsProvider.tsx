'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { AttemptRecord } from '@/lib/learning/attempt-history'
import { readProgress, type ProgressSnapshot } from '@/lib/learning/progress'
import {
  readRemediationSession,
  readRemediationArchive,
  REMEDIATION_KEY,
  REMEDIATION_ARCHIVE_KEY,
} from '@/lib/learning/remediation'
import {
  currentLearnerScope,
  learnerStorage,
  remediationRecordKey,
  learningDataEvent,
  learningEventChange,
  learningStorageEventKey,
} from '@/lib/learning/storage'
import { remediationPacks } from '@/lib/learning/remediation-packs'
import {
  readRemediationSession as readPathwaySession,
  readRemediationArchive as readPathwayArchive,
} from '@/lib/learning/remediation-pathway'
import { useLearningSync } from './LearnerDataProvider'
import { useAuth } from '@/store/useAuth'
import { readAttempts } from '@/lib/learning/attempt-history'
import { REVIEW_LEARNING_SYNC_ENABLED } from '@/lib/learning/review-cloud-flags'
import { readAccountReviews } from '@/lib/learning/review-cloud-transport'
import { preservedReviewCopies } from './useReviewCloudSync'
import type { CloudReviewRecord } from '@/lib/learning/review-cloud-contract'
import {
  CLOUD_OUTBOX_PREFIX,
  pendingAttempts,
  pendingCheckpoints,
  pendingReviewWrites,
  outboxHasUnreadableEntries,
} from '@/lib/learning/cloud-outbox'
import { ProgressRecordsContext } from './ProgressRecordsContext'

const emptySnapshot: ProgressSnapshot = {
  attempts: [],
  unfinished: [],
  storageUnavailable: false,
}

export default function ProgressRecordsProvider({
  children,
}: {
  children: ReactNode
}) {
  const owner = useAuth((state) => state.user?.id ?? null)
  return (
    <OwnerProgressRecords key={owner ?? 'offline'} owner={owner}>
      {children}
    </OwnerProgressRecords>
  )
}
function OwnerProgressRecords({
  owner,
  children,
}: {
  owner: string | null
  children: ReactNode
}) {
  const sync = useLearningSync()
  const userId = useAuth((s) => s.user?.id)
  const [earlier, setEarlier] = useState<AttemptRecord[]>([]),
    [historyPage, setHistoryPage] = useState(1),
    [historyBusy, setHistoryBusy] = useState(false),
    [historyEnd, setHistoryEnd] = useState(false),
    [historyNotice, setHistoryNotice] = useState('')
  const [snapshot, setSnapshot] = useState<ProgressSnapshot>(emptySnapshot)
  const [loaded, setLoaded] = useState(false)
  const [exportNotice, setExportNotice] = useState('')
  const lifetime = useRef<AbortController | null>(null)
  const mounted = useRef(true)
  const owns = () =>
    mounted.current &&
    currentLearnerScope() === owner &&
    (useAuth.getState().user?.id ?? null) === owner
  useEffect(() => {
    mounted.current = true
    const controller = new AbortController()
    lifetime.current = controller
    const refresh = () => {
      if (
        controller.signal.aborted ||
        currentLearnerScope() !== owner ||
        (useAuth.getState().user?.id ?? null) !== owner
      )
        return
      setSnapshot(readProgress())
      setLoaded(true)
    }
    refresh()
    const stored = (event: StorageEvent) => {
      if (learningStorageEventKey(event, owner) !== null) refresh()
    }
    const changed = (event: Event) => {
      if (learningEventChange(event, owner)) refresh()
    }
    const unsubscribe = useAuth.subscribe((state) => {
      if ((state.user?.id ?? null) !== owner) controller.abort()
    })
    window.addEventListener('storage', stored)
    window.addEventListener(learningDataEvent, changed)
    window.addEventListener('rapidrounds-progress', refresh)
    return () => {
      mounted.current = false
      controller.abort()
      unsubscribe()
      window.removeEventListener('storage', stored)
      window.removeEventListener(learningDataEvent, changed)
      window.removeEventListener('rapidrounds-progress', refresh)
    }
  }, [owner])

  const allAttempts = [
    ...new Map(
      [...snapshot.attempts, ...earlier].map((a) => [a.id, a])
    ).values(),
  ]
  async function loadEarlier() {
    if (!owns()) return
    setHistoryBusy(true)
    setHistoryNotice('')
    try {
      const r = await fetch(`/api/learning-progress?page=${historyPage}`, {
        cache: 'no-store',
        signal: lifetime.current?.signal ?? null,
      })
      if (!owns()) return
      const data = await r.json()
      if (!owns()) return
      if (!r.ok || data.owner !== owner)
        throw Error(data.error ?? 'Earlier account history is unavailable.')
      setEarlier((v) => [
        ...new Map(
          [...v, ...readAttempts(JSON.stringify(data.attempts))].map((a) => [
            a.id,
            a,
          ])
        ).values(),
      ])
      setHistoryPage((p) => p + 1)
      setHistoryEnd(!data.hasMore)
    } catch (e) {
      if (!owns()) return
      setHistoryNotice(
        e instanceof Error ? e.message : 'Earlier history could not be loaded.'
      )
    } finally {
      if (owns()) setHistoryBusy(false)
    }
  }
  async function exportProgress() {
    const owner = userId ?? null
    const assertOwner = () => {
      if (
        !mounted.current ||
        lifetime.current?.signal.aborted ||
        currentLearnerScope() !== owner ||
        (useAuth.getState().user?.id ?? null) !== owner
      )
        throw Error('Account changed during export')
    }
    try {
      assertOwner()
      setExportNotice('Preparing your progress export…')
      const exported = new Map(allAttempts.map((a) => [a.id, a]))
      const pendingActivity = owner ? pendingAttempts(owner) : []
      for (const entry of pendingActivity)
        exported.set(entry.attempt.id, entry.attempt)
      const pendingCheckpointWrites = owner ? pendingCheckpoints(owner) : []
      const pendingReviewOperations = owner ? pendingReviewWrites(owner) : []
      // Export exact durable queue text, including unreadable entries, so an
      // offline backup never silently drops records beyond the 200-item cache.
      const preservedCheckpointCopies = owner
        ? Object.keys(window.localStorage)
            .filter((key) =>
              key.startsWith('rr.checkpoint.preserved.v1:' + owner + ':')
            )
            .map((key) => ({ key, raw: window.localStorage.getItem(key) }))
        : []
      const rawPendingWrites = owner
        ? Object.keys(window.localStorage)
            .filter((key) =>
              key.startsWith(
                CLOUD_OUTBOX_PREFIX + encodeURIComponent(owner) + ':'
              )
            )
            .map((key) => ({ key, raw: window.localStorage.getItem(key) }))
        : []
      // Pin browser data to the initiating owner before any asynchronous work.
      const storage = learnerStorage(owner)
      const reviewRaw = storage.getItem(REMEDIATION_KEY)
      const review = readRemediationSession(reviewRaw)
      const archives =
        readRemediationArchive(storage.getItem(REMEDIATION_ARCHIVE_KEY)) ?? []
      const reviews = remediationPacks.map((pack) => {
        const raw = storage.getItem(remediationRecordKey(pack.id))
        const archiveRaw = storage.getItem(remediationRecordKey(pack.id, true))
        const session = readPathwaySession(pack.id, raw)
        return {
          packId: pack.id,
          revision: pack.revision,
          session: session?.ownerId === owner ? session : null,
          raw,
          archives: readPathwayArchive(pack.id, archiveRaw) ?? [],
          archiveRaw,
        }
      })
      let accountExportComplete = !userId
      let accountExportWarning = ''
      let accountReviews: CloudReviewRecord[] = []
      if (userId && sync.summary) {
        try {
          let page = 0
          for (;;) {
            const response = await fetch(
              `/api/learning-progress?page=${page}`,
              {
                cache: 'no-store',
                signal: lifetime.current?.signal ?? null,
              }
            )
            assertOwner()
            const data = await response.json()
            assertOwner()
            if (!response.ok || data.owner !== userId)
              throw Error('Account export unavailable')
            for (const a of readAttempts(JSON.stringify(data.attempts)))
              exported.set(a.id, a)
            if (!data.hasMore) break
            page++
          }
          accountExportComplete = true
        } catch {
          assertOwner()
          accountExportWarning =
            'Account history was unavailable; this export includes the device cache.'
        }
      } else if (userId) {
        accountExportWarning =
          'Account history has not been loaded; this export includes the device cache.'
      }
      if (userId && REVIEW_LEARNING_SYNC_ENABLED) {
        try {
          const data = await readAccountReviews(
            userId,
            lifetime.current?.signal
          )
          assertOwner()
          accountReviews = data.reviews
        } catch {
          assertOwner()
          accountExportComplete = false
          accountExportWarning =
            'Account review data was unavailable; exact device copies are included.'
        }
      }
      assertOwner()
      const preservedDeviceReviewCopies = preservedReviewCopies(owner)
      const blob = new Blob(
        [
          JSON.stringify(
            {
              format: 'rapidrounds-progress-export-v1',
              exportedAt: new Date().toISOString(),
              attempts: [...exported.values()],
              unfinished: snapshot.unfinished,
              browserOnlyReview: review?.ownerId === owner ? review : null,
              browserOnlyReviewRaw: reviewRaw,
              browserOnlyReviewArchives: archives,
              browserOnlyReviews: reviews,
              // Retained legacy export fields above so old review tooling can
              // still recover the exact raw. These names no longer imply that
              // review data is excluded from account sync.
              focusedReviews: reviews,
              accountReviews,
              preservedDeviceReviewCopies,
              accountExportComplete,
              accountExportWarning,
              reviewSyncState: sync.reviewState,
              pendingActivity,
              pendingCheckpointWrites,
              pendingReviewOperations,
              rawPendingWrites,
              preservedCheckpointCopies,
              pendingDataUnreadable: owner
                ? outboxHasUnreadableEntries(owner)
                : false,
            },
            null,
            2
          ),
        ],
        { type: 'application/json' }
      )
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `rapidrounds-progress-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(link)
      try {
        assertOwner()
        link.click()
      } finally {
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
      if (owns())
        setExportNotice(
          accountExportWarning ||
            'Your progress export is ready in your downloads.'
        )
    } catch {
      if (!owns()) return
      setExportNotice(
        'The complete export could not be prepared. Your saved progress is unchanged; retry when account history is available.'
      )
    }
  }

  return (
    <ProgressRecordsContext.Provider
      value={{
        owner,
        snapshot,
        allAttempts,
        loaded,
        historyBusy,
        historyEnd,
        historyNotice,
        loadEarlier,
        exportProgress,
        exportNotice,
        owns,
      }}
    >
      {children}
    </ProgressRecordsContext.Provider>
  )
}
