'use client'
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/store/useAuth'
import { DATABASE_CONFIGURED } from '@/lib/env'
import { testerPublicPages } from '@/lib/tester-access'
import {
  historyKey,
  readAttempts,
  type AttemptRecord,
} from '@/lib/learning/attempt-history'
import {
  cloudRecordSchema,
  learningAttemptBatch,
  type CloudRecord,
  type LearningSummary,
} from '@/lib/learning/cloud-contract'
import {
  currentLearnerScope,
  deviceLearningRecords,
  hydrateLearningRecord,
  importDeviceLearningRecords,
  isCloudLearningRecordKey,
  learnerStorage,
  learningDataEvent,
  setLearnerScope,
  learningEventChange,
  learningStorageEventKey,
} from '@/lib/learning/storage'
import {
  checkpointDecision,
  checkpointHash,
  checkpointLabel,
  type CheckpointReceipt,
} from '@/lib/learning/sync-checkpoint'
import {
  ROUND_COMPLETIONS_KEY,
  readCompletedRoundIds,
} from '@/lib/learning/round-dashboard'

import {
  configureCloudCapture,
  enqueueAttempt,
  queueCheckpoint,
  pendingAttempts,
  pendingCheckpoints,
  acknowledgeAttempts,
  recordAcknowledgedAttempts,
  acknowledgeCheckpoint,
  isOutboxEntryDue,
  markOutboxFailure,
  outboxHasUnreadableEntries,
  isCloudOutboxStorageEvent,
  discardCheckpointWrite,
} from '@/lib/learning/cloud-outbox'
import { useReviewCloudSync, type ReviewConflict } from './useReviewCloudSync'
import type { RemediationPackId } from '@/lib/learning/remediation-types'

type SyncState =
  | 'device'
  | 'loading'
  | 'saving'
  | 'saved'
  | 'offline'
  | 'conflict'
type Context = {
  state: SyncState
  summary: LearningSummary | null
  notice: string
  importAvailable: boolean
  retry: () => void
  importHistory: () => Promise<void>
  conflicts: CloudRecord[]
  resolve: (key: string, source: 'account' | 'device') => void
  reviewState: SyncState
  reviewNotice: string
  reviewConflicts: ReviewConflict[]
  continueAccountReview: (packId: RemediationPackId) => void
}
const defaultContext: Context = {
  state: 'device',
  summary: null,
  notice: '',
  importAvailable: false,
  retry: () => {},
  importHistory: async () => {},
  conflicts: [],
  resolve: () => {},
  reviewState: 'device',
  reviewNotice: '',
  reviewConflicts: [],
  continueAccountReview: () => {},
}
const LearnerContext = createContext<Context>(defaultContext)
export const useLearningSync = () => useContext(LearnerContext)
function mergeAttempts(account: AttemptRecord[], device: AttemptRecord[]) {
  const values = new Map(account.map((a) => [a.id, a]))
  for (const a of device) if (!values.has(a.id)) values.set(a.id, a)
  return [...values.values()]
    .sort(
      (a, b) =>
        (Date.parse(a.completedAt ?? '') || 0) -
        (Date.parse(b.completedAt ?? '') || 0)
    )
    .slice(-200)
}
export default function LearnerDataProvider({
  children,
}: {
  children: ReactNode
}) {
  const user = useAuth((s) => s.user),
    loading = useAuth((s) => s.loading)
  const id = user?.id ?? null,
    pathname = usePathname()
  const publicAuth = testerPublicPages.includes(pathname ?? '')
  const [view, setView] = useState<{
    owner: string | null
    ready: boolean
    state: SyncState
    summary: LearningSummary | null
    notice: string
    conflicts: CloudRecord[]
    importAvailable: boolean
  }>({
    owner: null,
    ready: !DATABASE_CONFIGURED,
    state: DATABASE_CONFIGURED ? 'loading' : 'device',
    summary: null,
    notice: '',
    conflicts: [],
    importAvailable: false,
  })
  const actions = useRef({
    retry: () => {},
    importHistory: async () => {},
    resolve: (_key: string, _source: 'account' | 'device') => {},
  })
  useEffect(() => {
    setLearnerScope(id)
    configureCloudCapture(id, DATABASE_CONFIGURED && !!id)
    if (!DATABASE_CONFIGURED || !id) {
      setView({
        owner: id,
        ready: true,
        state: 'device',
        summary: null,
        notice: '',
        conflicts: [],
        importAvailable: false,
      })
      return
    }
    setView({
      owner: id,
      ready: false,
      state: 'loading',
      summary: null,
      notice: '',
      conflicts: [],
      importAvailable: false,
    })
    const controller = new AbortController()
    let flushQueued = false
    let retryTimer: number | null = null
    let automaticRetryAllowed = true
    let cancelled = false,
      busy = false,
      ready = false,
      bootstrapped = false,
      membershipUnavailable = false
    const owns = () =>
      !cancelled && !controller.signal.aborted &&
      currentLearnerScope() === id &&
      (useAuth.getState().user?.id ?? null) === id
    const receiptKey = `rr.learning.sync.v1:${id}`
    let receipts: Record<string, CheckpointReceipt> = {}
    try {
      const value = JSON.parse(window.localStorage.getItem(receiptKey) ?? '{}')
      if (value && typeof value === 'object' && !Array.isArray(value))
        receipts = value
    } catch {}
    const receipt = (key: string, version: number, raw: string) => {
      receipts[key] = { version, hash: checkpointHash(raw) }
      try {
        window.localStorage.setItem(receiptKey, JSON.stringify(receipts))
      } catch {}
    }
    const versions = new Map<string, number>(),
      acknowledged = new Set<string>(),
      dirty = new Set<string>(),
      conflicts = new Map<string, CloudRecord>()
    const attemptConflicts = new Set<string>()
    const storage = learnerStorage(id)
    const update = (patch: Partial<typeof view>) => {
      if (owns()) setView((v) => ({ ...v, ...patch, owner: id }))
    }
    const keepAccountDeviceProgress = () => {
      // Authorization unavailable: retain UUID-owned device work without
      // granting feedback membership or erasing the durable outbox.
      membershipUnavailable = true
      ready = true
      conflicts.clear()
      update({
        ready: true,
        state: 'device',
        summary: null,
        conflicts: [],
        notice:
          'Progress stays with this account in this browser. Cloud saving is not enabled for this account. Return to this browser to resume your work.',
      })
    }
    const retainAttempt = (attempt: AttemptRecord) => {
      if (!enqueueAttempt(id, attempt)) throw Error('An activity could not be retained for account saving. Existing device copies are kept; export your progress before clearing browser data.')
    }
    const retainCheckpoint = (key: string, raw: string) => {
      if (!queueCheckpoint(id, key, raw)) throw Error('A checkpoint could not be retained for account saving. Existing device copies are kept; export your progress before clearing browser data.')
    }
    const cancelRetry = () => {
      if (retryTimer !== null) window.clearTimeout(retryTimer)
      retryTimer = null
    }
    const armRetry = () => {
      cancelRetry()
      if (!owns() || membershipUnavailable || !automaticRetryAllowed ||
          document.visibilityState !== 'visible' || navigator.onLine === false) return
      const entries = [...pendingAttempts(id).filter((entry) => !attemptConflicts.has(entry.attempt.id)), ...pendingCheckpoints(id).filter((entry) => !conflicts.has(entry.key))]
      if (!entries.length) return
      const next = Math.min(...entries.map((entry) => entry.nextAttemptAt))
      retryTimer = window.setTimeout(() => {
        retryTimer = null
        if (owns()) void (bootstrapped ? flush() : bootstrap())
      }, Math.min(60_000, Math.max(1000, next - Date.now())))
    }
    const notify = () => window.dispatchEvent(new Event('rapidrounds-progress'))
    const list = () =>
      Array.from({ length: storage.length }, (_, i) => storage.key(i)!).filter(
        (k) => k && k !== historyKey && isCloudLearningRecordKey(k)
      )
    const flush = async (force = false) => {
      if (
        !owns() ||
        busy ||
        !ready ||
        membershipUnavailable ||
        currentLearnerScope() !== id
      )
        return
      cancelRetry()
      let attempts: AttemptRecord[] = []
      const sentAttempts = pendingAttempts(id).filter((entry) => !attemptConflicts.has(entry.attempt.id) && (force || isOutboxEntryDue(entry)))
      const sentCheckpoints = pendingCheckpoints(id).filter((entry) => force || isOutboxEntryDue(entry))
      const sentByKey = new Map(sentCheckpoints.map((entry) => [entry.key, entry]))
      try {
        attempts = learningAttemptBatch(
          sentAttempts.map((entry) => entry.attempt)
        )
      } catch {
        return
      }
      const records: CloudRecord[] = []
      let size = JSON.stringify(attempts).length
      try {
        for (const pending of sentCheckpoints) {
          const key = pending.key
          if (conflicts.has(key)) continue
          const raw = pending.raw
          if (size + raw.length > 650000) break
          const value = JSON.parse(raw)
          const parsed = cloudRecordSchema.safeParse({
            key,
            value,
            version: versions.get(key) ?? receipts[key]?.version ?? 0,
          })
          if (parsed.success) {
            records.push(parsed.data)
            size += raw.length
          }
          if (records.length === 5) break
        }
      } catch {
        update({
          state: 'offline',
          notice:
            'A device record could not be read. Your account copy has not been replaced.',
        })
        return
      }
      if (!attempts.length && !records.length) {
        update({
          state: conflicts.size || attemptConflicts.size ? 'conflict' : outboxHasUnreadableEntries(id) || pendingAttempts(id).length || pendingCheckpoints(id).length ? 'offline' : 'saved',
          conflicts: [...conflicts.values()],
          notice: attemptConflicts.size ? 'An activity has different answers under the same saved identity. The account result is unchanged and the pending device copy is kept. Export progress to retain both for review.'
            : outboxHasUnreadableEntries(id)
            ? 'A pending record could not be read. Its exact device copy is kept; export progress before changing browser storage.'
            : pendingAttempts(id).length || pendingCheckpoints(id).length
            ? 'Changes are kept on this device and waiting to retry account saving.' : '',
        })
        armRetry()
        return
      }
      busy = true
      let successful = false
      update({ state: 'saving', notice: '' })
      try {
        const response = await fetch('/api/learning-progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ expectedOwner: id, attempts, records }),
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!owns()) return
        if (response.status === 403) {
          keepAccountDeviceProgress()
          return
        }
        const data = await response.json()
        if (!owns()) return
        if (!response.ok || data.owner !== id) {
          automaticRetryAllowed = !response.ok && (response.status >= 500 || [408, 429].includes(response.status))
          throw Error(data.error ?? 'The account save could not be verified.')
        }
        const canonical = readAttempts(JSON.stringify(data.attempts ?? []))
        const savedRecords: { key: string; version: number }[] = Array.isArray(data.saved)
          ? data.saved.filter((item: any) => typeof item?.key === 'string' && Number.isSafeInteger(item.version) && item.version > 0)
          : []
        const conflictRecords: CloudRecord[] = Array.isArray(data.conflicts)
          ? data.conflicts.flatMap((item: unknown) => { const parsed = cloudRecordSchema.safeParse(item); return parsed.success ? [parsed.data] : [] })
          : []
        if (attempts.some((attempt) => !canonical.some((item) => item.id === attempt.id)) ||
            records.some((record) => !savedRecords.some((item) => item.key === record.key) && !conflictRecords.some((item) => item.key === record.key)))
          throw Error('The account did not confirm every submitted record. Pending device copies are kept and will retry.')
        if (!recordAcknowledgedAttempts(id, canonical, data.owner)) throw Error('Account acknowledgments could not be retained on this device. Your pending copies are kept.')
        if (canonical.length) {
          hydrateLearningRecord(
            id,
            historyKey,
            JSON.stringify(
              mergeAttempts(
                canonical,
                readAttempts(storage.getItem(historyKey))
              )
            )
          )
          notify()
        }
        attempts.forEach((a) => acknowledged.add(a.id))
        const exactAttempts = sentAttempts.filter((entry) =>
          canonical.some((item) => item.id === entry.attempt.id && JSON.stringify(item) === JSON.stringify(entry.attempt)))
        for (const entry of sentAttempts)
          if (attempts.some((item) => item.id === entry.attempt.id) && !exactAttempts.includes(entry)) attemptConflicts.add(entry.attempt.id)
        acknowledgeAttempts(id, exactAttempts, data.owner, exactAttempts.map((entry) => entry.attempt.id))
        for (const item of savedRecords) {
          versions.set(item.key, item.version)
          const sent = records.find((r) => r.key === item.key)
          if (sent) {
            const pending = sentByKey.get(item.key)
            if (pending) acknowledgeCheckpoint(id, pending.operationId, item.key, data.owner)
            receipt(item.key, item.version, JSON.stringify(sent.value))
            if (
              JSON.stringify(sent.value) ===
              (storage.getItem(item.key) ?? 'null')
            )
              dirty.delete(item.key)
          }
        }
        for (const item of conflictRecords) {
          const parsed = cloudRecordSchema.safeParse(item)
          if (!parsed.success) continue
          versions.set(item.key, item.version)
          if (item.key === ROUND_COMPLETIONS_KEY) {
            if (sentByKey.get(item.key)?.raw === 'null') {
              conflicts.set(item.key, parsed.data)
              continue
            }
            const merged = JSON.stringify([
              ...new Set([
                ...readCompletedRoundIds(JSON.stringify(item.value)),
                ...readCompletedRoundIds(storage.getItem(item.key)),
              ]),
            ])
            retainCheckpoint(item.key, merged)
            if (!hydrateLearningRecord(id, item.key, merged, { source: 'cloud' })) throw Error('The round checkpoint changed during saving. Your pending copy is kept.')
            dirty.add(item.key)
            notify()
          } else if (
            JSON.stringify(item.value) === (storage.getItem(item.key) ?? 'null')
          ) {
            dirty.delete(item.key)
            const pending = sentByKey.get(item.key)
            if (pending) acknowledgeCheckpoint(id, pending.operationId, item.key, data.owner)
            receipt(item.key, item.version, JSON.stringify(item.value))
          } else conflicts.set(item.key, parsed.data)
        }
        update({
          state: conflicts.size || attemptConflicts.size
            ? 'conflict'
            : outboxHasUnreadableEntries(id) ? 'offline'
            : pendingCheckpoints(id).length || pendingAttempts(id).length
              ? 'saving'
              : 'saved',
          conflicts: [...conflicts.values()],
          ...(data.summary ? { summary: data.summary } : {}),
          notice: attemptConflicts.size ? 'An activity has different answers under the same saved identity. The account result is unchanged and the pending device copy is kept. Export progress to retain both for review.' : outboxHasUnreadableEntries(id) ? 'A pending record could not be read. Export your progress to keep its exact raw copy.' : '',
        })
        successful = true
      } catch (error) {
        if (!owns()) return
        for (const entry of [...sentAttempts.filter((entry) => attempts.some((attempt) => attempt.id === entry.attempt.id)), ...sentCheckpoints.filter((entry) => records.some((record) => record.key === entry.key))]) markOutboxFailure(id, entry.operationId)
        update({
          state: 'offline',
          notice:
            error instanceof Error
              ? error.message
              : 'Account saving is unavailable. Your device copy is kept.',
        })
      } finally {
        busy = false
        armRetry()
      }
      if (successful && !bootstrapped) void bootstrap()
      else if (owns() && (flushQueued || (successful && (pendingAttempts(id).some((entry) => !attemptConflicts.has(entry.attempt.id) && isOutboxEntryDue(entry)) || pendingCheckpoints(id).some((entry) => !conflicts.has(entry.key) && isOutboxEntryDue(entry)))))) {
        flushQueued = false
        void flush()
      }
    }
    const bootstrap = async (force = false) => {
      if (!owns() || busy || membershipUnavailable) return
      cancelRetry()
      busy = true
      const background = ready
      update({ ready, state: 'loading', notice: '' })
      try {
        const response = await fetch('/api/learning-progress', {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!owns()) return
        if (response.status === 403) {
          keepAccountDeviceProgress()
          return
        }
        const data = await response.json()
        if (!owns()) return
        if (!response.ok || data.owner !== id) {
          automaticRetryAllowed = !response.ok && (response.status >= 500 || [408, 429].includes(response.status))
          throw Error(data.error ?? 'Your account history could not be verified.')
        }
        if (!owns()) return
        const account = readAttempts(JSON.stringify(data.attempts ?? []))
        if (!recordAcknowledgedAttempts(id, account, data.owner)) throw Error('Account acknowledgments could not be retained on this device. Your pending copies are kept.')
        account.forEach((a) => acknowledged.add(a.id))
        const exactAccountAttempts = pendingAttempts(id).filter((entry) =>
          account.some((item) => item.id === entry.attempt.id && JSON.stringify(item) === JSON.stringify(entry.attempt)))
        for (const entry of pendingAttempts(id))
          if (account.some((item) => item.id === entry.attempt.id) && !exactAccountAttempts.includes(entry)) attemptConflicts.add(entry.attempt.id)
        acknowledgeAttempts(id, exactAccountAttempts, data.owner, exactAccountAttempts.map((entry) => entry.attempt.id))
        // Capture the owned device cache before the combined 200-record view is
        // trimmed. Older unsynced attempts must survive a newer account history.
        for (const attempt of readAttempts(storage.getItem(historyKey)))
          if (!acknowledged.has(attempt.id)) retainAttempt(attempt)
        hydrateLearningRecord(
          id,
          historyKey,
          JSON.stringify(
            mergeAttempts(account, readAttempts(storage.getItem(historyKey)))
          )
        )
        // The original pilot was already owned by its Auth UUID. Recover only
        // that tag automatically; shared unassigned history remains opt-in.
        const migrationKey = `rr.rounds.migrated.v2:${id}`
        if (
          window.localStorage.getItem(`${'rr.blueprint.rounds.v1'}:${id}`) !==
            null &&
          !window.localStorage.getItem(migrationKey)
        ) {
          const { readRoundSessions, rapidRoundAttempt } = await import(
            '@/lib/learning/rapid-round-session'
          )
          if (!owns()) return
          const owned = readRoundSessions(
            storage.getItem('rr.blueprint.rounds.v1')
          )
            .filter((s) => s.complete)
            .map(rapidRoundAttempt)
          owned.forEach(retainAttempt)
          hydrateLearningRecord(
            id,
            historyKey,
            JSON.stringify(
              mergeAttempts(readAttempts(storage.getItem(historyKey)), owned)
            )
          )
          window.localStorage.setItem(migrationKey, 'true')
        }
        for (const value of data.records ?? []) {
          const parsed = cloudRecordSchema.safeParse({
            key: value.key,
            value: value.value,
            version: value.version,
          })
          if (!parsed.success) continue
          const record = parsed.data
          versions.set(record.key, record.version)
          const pending = pendingCheckpoints(id).find((entry) => entry.key === record.key)
          const local = pending?.raw ?? storage.getItem(record.key),
            remote = JSON.stringify(record.value)
          if (record.key === ROUND_COMPLETIONS_KEY) {
            if (pending?.raw === 'null') {
              if (remote === 'null') {
                if (!acknowledgeCheckpoint(id, pending.operationId, record.key, data.owner)) throw Error('The pending deletion changed. Its copy is kept.')
                if (!hydrateLearningRecord(id, record.key, null, { source: 'cloud' })) throw Error('The pending deletion changed. Its copy is kept.')
                receipt(record.key, record.version, remote)
              } else {
                dirty.add(record.key)
                conflicts.set(record.key, record)
              }
              continue
            }
            const merged = JSON.stringify([
              ...new Set([
                ...readCompletedRoundIds(remote),
                ...readCompletedRoundIds(local),
              ]),
            ])
            if (merged !== remote) {
              dirty.add(record.key)
              retainCheckpoint(record.key, merged)
            }
            if (!hydrateLearningRecord(id, record.key, merged, { source: 'cloud' })) throw Error('The pending round checkpoint changed. Its copy is kept.')
            receipt(record.key, record.version, remote)
            continue
          }
          const decision = pending && pending.raw !== remote
            ? receipts[record.key]?.version === record.version ? 'device' : 'conflict'
            : checkpointDecision(
            local,
            remote,
            record.version,
            receipts[record.key]
          )
          if (
            decision === 'account' &&
            !(background && local !== null && local !== remote)
          ) {
            if (pending && !acknowledgeCheckpoint(id, pending.operationId, record.key, data.owner)) throw Error('The pending checkpoint changed. Its copy is kept.')
            if (!hydrateLearningRecord(id, record.key, record.value === null ? null : remote, { source: 'cloud' })) throw Error('The pending checkpoint changed. Its copy is kept.')
            receipt(record.key, record.version, remote)
          } else {
            dirty.add(record.key)
            retainCheckpoint(record.key, local ?? 'null')
            if (
              decision === 'conflict' ||
              (background && decision === 'account')
            )
              conflicts.set(record.key, record)
          }
        }
        for (const key of list()) if (!versions.has(key)) {
          dirty.add(key)
          retainCheckpoint(key, storage.getItem(key) ?? 'null')
        }
        for (const attempt of readAttempts(storage.getItem(historyKey)))
          if (!acknowledged.has(attempt.id)) retainAttempt(attempt)
        ready = true
        bootstrapped = true
        update({
          ready: true,
          state: conflicts.size
            ? 'conflict'
            : dirty.size ||
                readAttempts(storage.getItem(historyKey)).some(
                  (a) => !acknowledged.has(a.id)
                )
              ? 'saving'
              : 'saved',
          summary: data.summary ?? null,
          conflicts: [...conflicts.values()],
          importAvailable: deviceLearningRecords().length > 0,
        })
        notify()
      } catch (error) {
        if (!owns()) return
        ready = true
        try {
          list().forEach((k) => {
            dirty.add(k)
            retainCheckpoint(k, storage.getItem(k) ?? 'null')
          })
          readAttempts(storage.getItem(historyKey)).forEach((attempt) => retainAttempt(attempt))
          for (const entry of [...pendingAttempts(id), ...pendingCheckpoints(id)]) markOutboxFailure(id, entry.operationId)
        } catch { automaticRetryAllowed = false }
        update({
          ready: true,
          state: 'offline',
          notice:
            error instanceof Error
              ? error.message
              : 'Your account history is unavailable. Your device copy is kept.',
        })
      } finally {
        busy = false
        armRetry()
      }
      if (owns() && bootstrapped) void flush(force)
    }
    const changed = (event: Event) => {
      const detail = learningEventChange(event, id)
      if (!owns() || !detail || detail.source !== 'local') return
      if (detail.key && !isCloudLearningRecordKey(detail.key)) return
      try {
      if (detail.key && detail.key !== historyKey) {
        dirty.add(detail.key)
        retainCheckpoint(detail.key, storage.getItem(detail.key) ?? 'null')
      }
      if (!membershipUnavailable) {
        update({ state: conflicts.size ? 'conflict' : 'saving' })
        if (busy) flushQueued = true
        else queueMicrotask(() => { if (owns()) void flush() })
      }
      } catch (error) {
        update({ state: 'offline', notice: error instanceof Error ? error.message : 'Your device copy is kept.' })
      }
    }
    actions.current = {
      retry: () => {
        if (!owns()) return
        automaticRetryAllowed = true
        if (membershipUnavailable) {
          membershipUnavailable = false
          void bootstrap(true)
        } else if (!bootstrapped) void bootstrap(true)
        else void flush(true)
      },
      importHistory: async () => {
        if (!owns()) return
        try {
        importDeviceLearningRecords(id)
        // Load the legacy adapters only when the learner explicitly claims
        // device history; the Home route need not download every question bank.
        const { readProgress } = await import('@/lib/learning/progress')
        if (!owns()) return
        const old = readProgress(learnerStorage(null)).attempts
        old.forEach(retainAttempt)
        hydrateLearningRecord(
          id,
          historyKey,
          JSON.stringify(
            mergeAttempts(readAttempts(storage.getItem(historyKey)), old)
          )
        )
        list().forEach((k) => {
          dirty.add(k)
          retainCheckpoint(k, storage.getItem(k) ?? 'null')
        })
        update({
          importAvailable: false,
          state: membershipUnavailable ? 'device' : 'saving',
        })
        notify()
        await flush()
        } catch (error) {
          update({ state: 'offline', notice: error instanceof Error ? error.message : 'Import could not be saved. Your original copies are kept.' })
        }
      },
      resolve: (key, source) => {
        if (!owns()) return
        try {
        const record = conflicts.get(key)
        if (!record) return
        versions.set(key, record.version)
        receipt(key, record.version, JSON.stringify(record.value))
        if (source === 'account') {
          const pending = pendingCheckpoints(id).find((entry) => entry.key === key)
          if (pending) {
            const preservedKey = `rr.checkpoint.preserved.v1:${id}:${encodeURIComponent(key)}`
            const copies = JSON.parse(window.localStorage.getItem(preservedKey) ?? '[]')
            if (!Array.isArray(copies)) throw Error('The device checkpoint archive could not be read. No copy was replaced.')
            window.localStorage.setItem(preservedKey, JSON.stringify([...copies, { preservedAt: new Date().toISOString(), raw: pending.raw }]))
            if (!discardCheckpointWrite(id, pending.operationId, key)) throw Error('The pending checkpoint changed. No copy was replaced.')
          }
          if (!hydrateLearningRecord(id, key, record.value === null ? null : JSON.stringify(record.value), { source: 'cloud' })) throw Error('The pending checkpoint changed. No copy was replaced.')
          dirty.delete(key)
        } else {
          dirty.add(key)
          retainCheckpoint(key, storage.getItem(key) ?? 'null')
        }
        conflicts.delete(key)
        update({
          conflicts: [...conflicts.values()],
          state: conflicts.size ? 'conflict' : 'saving',
        })
        notify()
        void flush()
        } catch (error) {
          update({ state: 'offline', notice: error instanceof Error ? error.message : 'No checkpoint was replaced.' })
        }
      },
    }
    const resume = () => {
      if (document.visibilityState !== 'visible') { cancelRetry(); return }
      if (owns() && automaticRetryAllowed) void bootstrap()
    }
    const stored = (event: StorageEvent) => {
      const key = learningStorageEventKey(event, id)
      if (owns() && (isCloudOutboxStorageEvent(event, id) || (key !== null && (key === '' || isCloudLearningRecordKey(key))))) resume()
    }
    const unsubscribe = useAuth.subscribe((state) => {
      if ((state.user?.id ?? null) !== id) { cancelRetry(); controller.abort() }
    })
    window.addEventListener(learningDataEvent, changed)
    window.addEventListener('storage', stored)
    window.addEventListener('online', resume)
    window.addEventListener('focus', resume)
    document.addEventListener('visibilitychange', resume)
    void bootstrap()
    return () => {
      cancelled = true
      cancelRetry()
      controller.abort()
      unsubscribe()
      window.removeEventListener(learningDataEvent, changed)
      window.removeEventListener('storage', stored)
      window.removeEventListener('online', resume)
      window.removeEventListener('focus', resume)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [id])
  const reviews = useReviewCloudSync(id, DATABASE_CONFIGURED && view.owner === id && view.ready)
  const ownedView = view.owner === id ? view : { ...view, summary: null, conflicts: [], importAvailable: false, notice: '', state: 'loading' as const }
  const combinedState = !reviews.enabled ? ownedView.state
    : ownedView.state === 'device' ? 'device'
    : ownedView.state === 'conflict' || reviews.state === 'conflict' ? 'conflict'
    : ownedView.state === 'offline' || reviews.state === 'offline' ? 'offline'
    : ownedView.state === 'loading' || reviews.state === 'loading' ? 'loading'
    : ownedView.state === 'saving' || reviews.state === 'saving' ? 'saving' : 'saved'
  const context: Context = {
    ...ownedView,
    state: combinedState,
    reviewState: reviews.state,
    reviewNotice: reviews.notice,
    reviewConflicts: reviews.conflicts,
    continueAccountReview: reviews.continueAccount,
    retry: () => { actions.current.retry(); reviews.retry() },
    importHistory: () => actions.current.importHistory(),
    resolve: (key, source) => actions.current.resolve(key, source),
  }
  if (
    !publicAuth &&
    DATABASE_CONFIGURED &&
    (loading || view.owner !== id || !view.ready || (reviews.enabled && !reviews.ready))
  )
    return (
      <div className="rr-experience" role="status">
        <p>Loading your saved learning…</p>
      </div>
    )
  if (!publicAuth && DATABASE_CONFIGURED && !id)
    return (
      <div className="rr-experience">
        <p>Sign in to open your saved rounds.</p>
        <Link href="/tester-login">Tester sign in</Link>
      </div>
    )
  return (
    <LearnerContext.Provider value={context}>
      <div key={id ?? 'offline'} className="learner-workspace">
        {children}
      </div>
    </LearnerContext.Provider>
  )
}
export function LearningSyncStatus({
  reviewOnly = false,
  compact = false,
}: { reviewOnly?: boolean; compact?: boolean } = {}) {
  const sync = useLearningSync()
  const state = reviewOnly ? sync.reviewState : sync.state
  return (
    <div className="learning-sync">
      <span aria-live="polite">
        {compact && state === 'device' && sync.notice ? 'Saved on this device only' : compact && state === 'saved' && (sync.notice || sync.reviewNotice) ? 'Some learning records need attention' :
          {
            device: reviewOnly
              ? 'Review saved on this device'
              : 'Device progress',
            loading: 'Loading account progress…',
            saving: 'Saving to your account…',
            saved: 'Progress saved to your account',
            offline: 'Account sync unavailable · changes kept on this device',
            conflict: 'Choose which saved work to continue',
          }[state]}
      </span>
      {compact &&
        (state === 'offline' ||
          state === 'conflict' ||
          !!sync.notice ||
          !!sync.reviewNotice) && (
          <Link className="text-link" href="/settings/data">
            Review saving options
          </Link>
        )}
      {!compact && (
        <>
          {(state === 'offline' || (state === 'device' && !!sync.notice)) && (
            <button className="text-link" onClick={sync.retry}>
              {state === 'device'
                ? 'Check account saving'
                : 'Retry account saving'}
            </button>
          )}
          {sync.notice && <p>{sync.notice}</p>}
          {sync.state === 'conflict' &&
            !sync.conflicts.length &&
            !sync.reviewConflicts.length && (
              <Link className="text-link" href="/settings/data">
                Export saved and pending activity copies
              </Link>
            )}
          {sync.reviewNotice && <p>{sync.reviewNotice}</p>}
          {sync.reviewConflicts.map((conflict) => (
            <div key={conflict.packId} className="learning-conflict">
              <p>
                {conflict.title} has different committed answers on this device
                and in your account. Your device copy is preserved. Continuing
                the account review also saves this copy in its archive when
                space is available.
              </p>
              <button
                className="rr-button-secondary"
                onClick={() => sync.continueAccountReview(conflict.packId)}
              >
                Keep device copy and continue account review
              </button>
              <Link className="text-link" href="/settings/data">
                Export both copies from Your data
              </Link>
            </div>
          ))}
          {sync.conflicts.map((record) => (
            <div key={record.key} className="learning-conflict">
              <p>
                Choose which checkpoint to continue for{' '}
                {checkpointLabel(record.key)}. Completed attempts already
                recorded in your account are kept.
              </p>
              <button
                className="rr-button-secondary"
                onClick={() => sync.resolve(record.key, 'account')}
              >
                Use account checkpoint
              </button>
              <button
                className="text-link"
                onClick={() => sync.resolve(record.key, 'device')}
              >
                Keep this device checkpoint
              </button>
            </div>
          ))}
        </>
      )}
    </div>
  )
}
