'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '@/store/useAuth'
import { REVIEW_LEARNING_SYNC_ENABLED } from '@/lib/learning/review-cloud-flags'
import {
  reviewPackIds,
  reviewEnvelopeSchema,
  type CloudReviewRecord,
  type ReviewEnvelope,
} from '@/lib/learning/review-cloud-contract'
import {
  acknowledgeReview,
  discardReviewWrite,
  isOutboxEntryDue,
  markOutboxFailure,
  pendingReviewWrites,
  queueReviewWrite,
  outboxHasUnreadableEntries,
  isCloudOutboxStorageEvent,
} from '@/lib/learning/cloud-outbox'
import { readAccountReviews, writeAccountReview } from '@/lib/learning/review-cloud-transport'
import {
  currentLearnerScope,
  hydrateLearningRecord,
  learnerStorage,
  learningDataEvent,
  learningEventChange,
  learningStorageEventKey,
  remediationRecordKey,
} from '@/lib/learning/storage'
import { readRemediationArchive, readRemediationSession } from '@/lib/learning/remediation-pathway'
import { getRemediationPack } from '@/lib/learning/remediation-packs'
import type { RemediationPackId } from '@/lib/learning/remediation-types'

export type ReviewSyncState = 'device' | 'loading' | 'saving' | 'saved' | 'offline' | 'conflict'
export type ReviewConflict = { packId: RemediationPackId; title: string }
type View = {
  owner: string | null
  ready: boolean
  state: ReviewSyncState
  notice: string
  conflicts: ReviewConflict[]
}
const preservedKey = (owner: string, packId: RemediationPackId) =>
  `rr.review.preserved.v1:${owner}:${packId}`

// Retain the complete device envelope before an explicit conflict choice, even
// if archive capacity or the subsequent network request prevents cloud saving.
export function preservedReviewCopies(owner: string | null) {
  if (!owner) return []
  return reviewPackIds.flatMap((packId) => {
    const raw = window.localStorage.getItem(preservedKey(owner, packId))
    return raw === null ? [] : [{ packId, raw }]
  })
}

export function appendReviewArchives(
  account: ReviewEnvelope['archives'],
  additions: ReviewEnvelope['archives']
): ReviewEnvelope['archives'] {
  const result = [...account]
  for (const entry of additions)
    if (!result.some((saved) => saved.raw === entry.raw)) result.push(entry)
  if (result.length > 10)
    throw new Error('The saved review archive is full. Your copies are kept; export them from Progress before resolving this review.')
  return result
}

export function reviewPrefix(
  packId: RemediationPackId,
  shorterRaw: string | null,
  longerRaw: string | null,
  owner: string
) {
  if (shorterRaw === longerRaw) return true
  const shorter = readRemediationSession(packId, shorterRaw)
  const longer = readRemediationSession(packId, longerRaw)
  // Obsolete revisions remain opaque. Only exact equality can match them.
  return !!shorter && !!longer &&
    shorter.ownerId === owner && longer.ownerId === owner &&
    shorter.id === longer.id && shorter.revision === longer.revision &&
    shorter.startedAt === longer.startedAt &&
    shorter.answers.length <= longer.answers.length &&
    JSON.stringify(shorter.answers) === JSON.stringify(longer.answers.slice(0, shorter.answers.length)) &&
    (shorter.dueAt === null || shorter.dueAt === longer.dueAt)
}

function readEnvelope(owner: string, packId: RemediationPackId): ReviewEnvelope {
  const storage = learnerStorage(owner)
  const archiveRaw = storage.getItem(remediationRecordKey(packId, true))
  const archives = readRemediationArchive(packId, archiveRaw)
  if (archives === null) throw new Error('A review archive could not be read. Its exact device copy has been kept.')
  return reviewEnvelopeSchema.parse({
    formatVersion: 1,
    packId,
    activeRaw: storage.getItem(remediationRecordKey(packId)),
    archives,
  })
}

export function useReviewCloudSync(owner: string | null, enabled: boolean) {
  const active = REVIEW_LEARNING_SYNC_ENABLED && enabled && owner !== null
  const [view, setView] = useState<View>({
    owner: null, ready: !active, state: active ? 'loading' : 'device', notice: '', conflicts: [],
  })
  const actions = useRef({ retry: () => {}, continueAccount: (_packId: RemediationPackId) => {} })
  useEffect(() => {
    if (!active || !owner) {
      setView({ owner, ready: true, state: 'device', notice: '', conflicts: [] })
      actions.current = { retry: () => {}, continueAccount: () => {} }
      return
    }
    const controller = new AbortController()
    let cancelled = false, busy = false, rerun = false, initialized = false, scheduled = false
    let queuedRefresh = false, queuedForce = false
    let retryTimer: number | null = null
    let automaticRetryAllowed = true
    const records = new Map<RemediationPackId, CloudReviewRecord>()
    const conflicts = new Map<RemediationPackId, CloudReviewRecord>()
    const owns = () => !cancelled && !controller.signal.aborted &&
      currentLearnerScope() === owner && (useAuth.getState().user?.id ?? null) === owner
    const update = (patch: Partial<View>) => {
      if (owns()) setView((previous) => ({ ...previous, ...patch, owner }))
    }
    const conflictList = () => [...conflicts.keys()].map((packId) => ({
      packId, title: getRemediationPack(packId).title,
    }))
    const receiptKey = `rr.review.sync.v1:${owner}`
    try {
      const cached = JSON.parse(window.localStorage.getItem(receiptKey) ?? '[]')
      if (Array.isArray(cached)) for (const record of cached) {
        if (reviewPackIds.includes(record?.packId) && Number.isInteger(record?.version) && record.version >= 0 &&
            reviewEnvelopeSchema.safeParse(record.envelope).success)
          records.set(record.packId, record)
      }
    } catch {}
    const remember = (record: CloudReviewRecord) => {
      if (!owns()) return
      records.set(record.packId, record)
      window.localStorage.setItem(receiptKey, JSON.stringify([...records.values()]))
    }
    const apply = (envelope: ReviewEnvelope) => {
      if (!owns()) return
      // Archives first: interrupted hydration cannot discard the preserved raw.
      hydrateLearningRecord(owner, remediationRecordKey(envelope.packId, true), JSON.stringify(envelope.archives), { source: 'cloud' })
      if (!owns()) return
      hydrateLearningRecord(owner, remediationRecordKey(envelope.packId), envelope.activeRaw, { source: 'cloud' })
    }
    const preserve = (packId: RemediationPackId, envelope: ReviewEnvelope) => {
      if (!owns()) throw Error('Account changed during review resolution.')
      const key = preservedKey(owner, packId)
      const raw = window.localStorage.getItem(key)
      const copies = raw === null ? [] : JSON.parse(raw)
      if (!Array.isArray(copies)) throw Error('The preserved device copies could not be read. No review was replaced.')
      if (!copies.some((entry) => JSON.stringify(entry.envelope) === JSON.stringify(envelope))) {
        window.localStorage.setItem(key, JSON.stringify([...copies, {
          preservedAt: new Date().toISOString(), envelope,
        }]))
      }
    }
    const enqueue = (value: Parameters<typeof queueReviewWrite>[1]) => {
      const pending = queueReviewWrite(owner, value)
      if (!pending) throw Error('A review could not be queued safely. Existing device and account copies are kept; export them from Progress before retrying.')
      return pending
    }
    const draft = (local: ReviewEnvelope, remote?: CloudReviewRecord) => {
      const raw = remote?.envelope.activeRaw ?? null
      const fresh = readRemediationSession(local.packId, local.activeRaw)
      const recovering = raw !== null && !readRemediationSession(local.packId, raw) &&
        !!fresh && fresh.ownerId === owner && fresh.answers.length === 0 &&
        local.archives.some((entry) => entry.raw === raw)
      return {
        packId: local.packId,
        version: remote?.version ?? 0,
        envelope: local,
        action: recovering ? 'recover' as const : 'advance' as const,
      }
    }
    const reconcile = (remote: CloudReviewRecord) => {
      if (!owns()) return
      remember(remote)
      const local = readEnvelope(owner, remote.packId)
      if (local.activeRaw === null && local.archives.length === 0) {
        apply(remote.envelope)
        conflicts.delete(remote.packId)
        return
      }
      const archives = appendReviewArchives(remote.envelope.archives, local.archives)
      const recovery = draft(local, remote).action === 'recover'
      if (local.activeRaw === remote.envelope.activeRaw ||
          reviewPrefix(remote.packId, local.activeRaw, remote.envelope.activeRaw, owner)) {
        const next = { ...remote.envelope, archives }
        apply(next)
        conflicts.delete(remote.packId)
        if (JSON.stringify(next) !== JSON.stringify(remote.envelope))
          enqueue(draft(next, remote))
      } else if (remote.envelope.activeRaw === null ||
          reviewPrefix(remote.packId, remote.envelope.activeRaw, local.activeRaw, owner) || recovery) {
        conflicts.delete(remote.packId)
        enqueue(draft({ ...local, archives }, remote))
      } else {
        preserve(remote.packId, local)
        conflicts.set(remote.packId, remote)
      }
    }
    const capture = () => {
      if (!owns()) return
      for (const packId of reviewPackIds) {
        if (conflicts.has(packId)) continue
        const local = readEnvelope(owner, packId)
        if (local.activeRaw === null && local.archives.length === 0) continue
        const remote = records.get(packId)
        const pending = pendingReviewWrites(owner).find((entry) => entry.write.packId === packId)
        if (pending && JSON.stringify(pending.write.envelope) === JSON.stringify(local)) continue
        if (!remote || JSON.stringify(local) !== JSON.stringify(remote.envelope)) {
          const next = draft(local, remote)
          if (pending) next.version = pending.write.version
          enqueue(next)
        }
      }
    }
    const cancelRetry = () => {
      if (retryTimer !== null) window.clearTimeout(retryTimer)
      retryTimer = null
    }
    const armRetry = () => {
      cancelRetry()
      if (!owns() || !automaticRetryAllowed || document.visibilityState !== 'visible' || navigator.onLine === false) return
      const entries = pendingReviewWrites(owner).filter((entry) => !conflicts.has(entry.write.packId))
      if (!entries.length) return
      retryTimer = window.setTimeout(() => {
        retryTimer = null
        if (owns()) void run(!initialized)
      }, Math.min(60_000, Math.max(1000, Math.min(...entries.map((entry) => entry.nextAttemptAt)) - Date.now())))
    }
    const run = async (refresh = false, force = false) => {
      if (!owns()) return
      if (busy) {
        rerun = true
        queuedRefresh ||= refresh
        queuedForce ||= force
        return
      }
      busy = true
      cancelRetry()
      update({ state: initialized ? 'saving' : 'loading', notice: '' })
      try {
        if (refresh || !initialized) {
          const data = await readAccountReviews(owner, controller.signal)
          if (!owns()) return
          if (data.owner !== owner) throw Error('The account review owner could not be verified.')
          // Replay pending operations before reconciling snapshots: an ACK lost
          // after commit must retry its original id, not manufacture a branch.
          for (const record of data.reviews) remember(record)
          for (const record of data.reviews)
            if (!pendingReviewWrites(owner).some((entry) => entry.write.packId === record.packId))
              reconcile(record)
          initialized = true
        }
        capture()
        // Bound each pass; newer writes created while an operation is in flight
        // are processed by the queued follow-up, never acknowledged as the old one.
        const attempted = new Set<string>()
        for (const pending of pendingReviewWrites(owner)) {
          if (!owns()) return
          if (conflicts.has(pending.write.packId) || (!force && !isOutboxEntryDue(pending))) continue
          attempted.add(pending.operationId)
          try {
            const data = await writeAccountReview(owner, pending, controller.signal)
            if (!owns()) return
            if (data.owner !== owner) throw Error('The saved review owner could not be verified.')
            remember(data.record)
            if (data.saved) {
              acknowledgeReview(owner, pending.operationId, pending.write.packId, data.owner)
              reconcile(data.record)
            } else {
              // Rebase only a safe prefix/recovery. Divergent committed answers
              // stay local until the learner explicitly chooses the account copy.
              reconcile(data.record)
              if (conflicts.has(pending.write.packId)) preserve(pending.write.packId, readEnvelope(owner, pending.write.packId))
            }
          } catch (error) {
            if (!owns()) return
            markOutboxFailure(owner, pending.operationId)
            throw error
          }
        }
        if (!owns()) return
        const pending = pendingReviewWrites(owner)
        if (pending.some((entry) => !conflicts.has(entry.write.packId) && !attempted.has(entry.operationId) && isOutboxEntryDue(entry))) rerun = true
        update({
          ready: true,
          state: conflicts.size ? 'conflict' : outboxHasUnreadableEntries(owner) ? 'offline' : pending.length ? 'saving' : 'saved',
          conflicts: conflictList(),
          notice: outboxHasUnreadableEntries(owner) ? 'A pending record could not be read. Its exact device copy is kept; export progress before changing browser storage.' : '',
        })
      } catch (error) {
        if (!owns()) return
        try { capture() } catch { automaticRetryAllowed = false }
        const status = typeof error === 'object' && error !== null && 'status' in error ? Number(error.status) : 0
        if (status && status < 500 && ![408, 429].includes(status)) automaticRetryAllowed = false
        for (const entry of pendingReviewWrites(owner))
          if (isOutboxEntryDue(entry)) markOutboxFailure(owner, entry.operationId)
        update({
          ready: true, state: conflicts.size ? 'conflict' : 'offline', conflicts: conflictList(),
          notice: error instanceof Error ? error.message : 'Reviews remain on this device. Account saving is unavailable.',
        })
      } finally {
        busy = false
        if (owns() && rerun) {
          const refreshAgain = queuedRefresh, forceAgain = queuedForce
          rerun = false; queuedRefresh = false; queuedForce = false
          void run(refreshAgain, forceAgain)
        }
        else armRetry()
      }
    }
    const schedule = () => {
      if (!owns() || scheduled) return
      automaticRetryAllowed = true
      scheduled = true
      queueMicrotask(() => {
        scheduled = false
        if (!owns()) return
        try { capture() } catch (error) {
          update({ ready: true, state: 'offline', notice: error instanceof Error ? error.message : 'Your device copy is kept.' })
          return
        }
        void run(false)
      })
    }
    const changed = (event: Event) => {
      const change = learningEventChange(event, owner)
      if (!owns() || !change || change.source !== 'local') return
      if (reviewPackIds.some((packId) => change.key === remediationRecordKey(packId) || change.key === remediationRecordKey(packId, true)))
        schedule()
    }
    const stored = (event: StorageEvent) => {
      const key = learningStorageEventKey(event, owner)
      if (!owns()) return
      if (isCloudOutboxStorageEvent(event, owner)) { void run(true); return }
      if (key === null) return
      if (key === '' || reviewPackIds.some((packId) =>
        key === remediationRecordKey(packId) || key === remediationRecordKey(packId, true)))
        void run(true)
    }
    const resume = () => {
      if (document.visibilityState !== 'visible') { cancelRetry(); return }
      if (automaticRetryAllowed) void run(true)
    }
    const unsubscribe = useAuth.subscribe((state) => {
      if ((state.user?.id ?? null) !== owner) { cancelRetry(); controller.abort() }
    })
    actions.current = {
      retry: () => { automaticRetryAllowed = true; void run(true, true) },
      continueAccount: (packId) => {
        if (!owns()) return
        const remote = conflicts.get(packId)
        if (!remote) return
        try {
          const local = readEnvelope(owner, packId)
          preserve(packId, local)
          const additions = [...local.archives]
          if (local.activeRaw !== null && local.activeRaw !== remote.envelope.activeRaw)
            additions.push({ archivedAt: new Date().toISOString(), raw: local.activeRaw })
          const envelope = { ...remote.envelope, archives: appendReviewArchives(remote.envelope.archives, additions) }
          for (const pending of pendingReviewWrites(owner))
            if (pending.write.packId === packId)
              discardReviewWrite(owner, pending.operationId, packId)
          if (!owns()) return
          enqueue({ packId, version: remote.version, envelope, action: 'advance' })
          apply(envelope)
          conflicts.delete(packId)
          update({ state: 'saving', conflicts: conflictList(), notice: '' })
          void run(false, true)
        } catch (error) {
          update({ state: 'conflict', notice: error instanceof Error ? error.message : 'No review was replaced; your device copy is kept.' })
        }
      },
    }
    update({ ready: false, state: 'loading', notice: '', conflicts: [] })
    window.addEventListener(learningDataEvent, changed)
    window.addEventListener('storage', stored)
    window.addEventListener('focus', resume)
    window.addEventListener('online', resume)
    document.addEventListener('visibilitychange', resume)
    void run(true)
    return () => {
      cancelled = true
      cancelRetry()
      controller.abort()
      unsubscribe()
      window.removeEventListener(learningDataEvent, changed)
      window.removeEventListener('storage', stored)
      window.removeEventListener('focus', resume)
      window.removeEventListener('online', resume)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [owner, active])
  const ownedView = view.owner === owner ? view : {
    owner, ready: !active, state: active ? 'loading' as const : 'device' as const, notice: '', conflicts: [],
  }
  return {
    ...ownedView,
    enabled: active,
    retry: useCallback(() => actions.current.retry(), []),
    continueAccount: useCallback((packId: RemediationPackId) => actions.current.continueAccount(packId), []),
  }
}
