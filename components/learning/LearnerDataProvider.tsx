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
    let cancelled = false,
      busy = false,
      ready = false,
      bootstrapped = false,
      membershipUnavailable = false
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
    const storage = learnerStorage(id)
    const update = (patch: Partial<typeof view>) => {
      if (!cancelled) setView((v) => ({ ...v, ...patch, owner: id }))
    }
    const keepAccountDeviceProgress = () => {
      // An admitted reviewer can lack cloud membership. Keep their UUID-owned
      // records locally without treating this permission boundary as an outage.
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
    const notify = () => window.dispatchEvent(new Event('rapidrounds-progress'))
    const list = () =>
      Array.from({ length: storage.length }, (_, i) => storage.key(i)!).filter(
        (k) => k && k !== historyKey && isCloudLearningRecordKey(k)
      )
    const flush = async () => {
      if (
        cancelled ||
        busy ||
        !ready ||
        membershipUnavailable ||
        currentLearnerScope() !== id
      )
        return
      let attempts: AttemptRecord[] = []
      try {
        attempts = learningAttemptBatch(
          readAttempts(storage.getItem(historyKey)).filter(
            (a) => !acknowledged.has(a.id)
          )
        )
      } catch {
        return
      }
      const records: CloudRecord[] = []
      let size = JSON.stringify(attempts).length
      try {
        for (const key of dirty) {
          if (conflicts.has(key)) continue
          const raw = storage.getItem(key) ?? 'null'
          if (size + raw.length > 650000) break
          const value = JSON.parse(raw)
          const parsed = cloudRecordSchema.safeParse({
            key,
            value,
            version: versions.get(key) ?? 0,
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
        if (conflicts.size)
          update({ state: 'conflict', conflicts: [...conflicts.values()] })
        return
      }
      busy = true
      let successful = false
      update({ state: 'saving', notice: '' })
      try {
        const response = await fetch('/api/learning-progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ attempts, records }),
          cache: 'no-store',
        })
        if (cancelled) return
        if (response.status === 403) {
          keepAccountDeviceProgress()
          return
        }
        const data = await response.json()
        if (!response.ok)
          throw Error(data.error ?? 'Account saving is unavailable.')
        if (cancelled) return
        const canonical = readAttempts(JSON.stringify(data.attempts ?? []))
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
        for (const item of data.saved ?? []) {
          versions.set(item.key, item.version)
          const sent = records.find((r) => r.key === item.key)
          if (sent) {
            receipt(item.key, item.version, JSON.stringify(sent.value))
            if (
              JSON.stringify(sent.value) ===
              (storage.getItem(item.key) ?? 'null')
            )
              dirty.delete(item.key)
          }
        }
        for (const item of data.conflicts ?? []) {
          const parsed = cloudRecordSchema.safeParse(item)
          if (!parsed.success) continue
          versions.set(item.key, item.version)
          if (item.key === ROUND_COMPLETIONS_KEY) {
            const merged = JSON.stringify([
              ...new Set([
                ...readCompletedRoundIds(JSON.stringify(item.value)),
                ...readCompletedRoundIds(storage.getItem(item.key)),
              ]),
            ])
            hydrateLearningRecord(id, item.key, merged)
            dirty.add(item.key)
            notify()
          } else if (
            JSON.stringify(item.value) === (storage.getItem(item.key) ?? 'null')
          ) {
            dirty.delete(item.key)
            receipt(item.key, item.version, JSON.stringify(item.value))
          } else conflicts.set(item.key, parsed.data)
        }
        update({
          state: conflicts.size
            ? 'conflict'
            : dirty.size ||
                readAttempts(storage.getItem(historyKey)).some(
                  (a) => !acknowledged.has(a.id)
                )
              ? 'saving'
              : 'saved',
          conflicts: [...conflicts.values()],
          ...(data.summary ? { summary: data.summary } : {}),
        })
        successful = true
      } catch (error) {
        update({
          state: 'offline',
          notice:
            error instanceof Error
              ? error.message
              : 'Account saving is unavailable. Your device copy is kept.',
        })
      } finally {
        busy = false
      }
      if (successful && !bootstrapped) void bootstrap()
    }
    const bootstrap = async () => {
      if (cancelled || busy || membershipUnavailable) return
      busy = true
      const background = ready
      update({ ready, state: 'loading', notice: '' })
      try {
        const response = await fetch('/api/learning-progress', {
          cache: 'no-store',
        })
        if (cancelled) return
        if (response.status === 403) {
          keepAccountDeviceProgress()
          return
        }
        const data = await response.json()
        if (!response.ok || data.owner !== id)
          throw Error(
            data.error ?? 'Your account history could not be verified.'
          )
        if (cancelled) return
        const account = readAttempts(JSON.stringify(data.attempts ?? []))
        account.forEach((a) => acknowledged.add(a.id))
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
          if (cancelled) return
          const owned = readRoundSessions(
            storage.getItem('rr.blueprint.rounds.v1')
          )
            .filter((s) => s.complete)
            .map(rapidRoundAttempt)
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
          const local = storage.getItem(record.key),
            remote = JSON.stringify(record.value)
          if (record.key === ROUND_COMPLETIONS_KEY) {
            const merged = JSON.stringify([
              ...new Set([
                ...readCompletedRoundIds(remote),
                ...readCompletedRoundIds(local),
              ]),
            ])
            hydrateLearningRecord(id, record.key, merged)
            if (merged !== remote) dirty.add(record.key)
            receipt(record.key, record.version, remote)
            continue
          }
          const decision = checkpointDecision(
            local,
            remote,
            record.version,
            receipts[record.key]
          )
          if (
            decision === 'account' &&
            !(background && local !== null && local !== remote)
          ) {
            hydrateLearningRecord(id, record.key, remote)
            receipt(record.key, record.version, remote)
          } else {
            dirty.add(record.key)
            if (
              decision === 'conflict' ||
              (background && decision === 'account')
            )
              conflicts.set(record.key, record)
          }
        }
        for (const key of list()) if (!versions.has(key)) dirty.add(key)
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
        ready = true
        try {
          list().forEach((k) => dirty.add(k))
        } catch {}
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
      }
    }
    const changed = (event: Event) => {
      const detail = (event as CustomEvent).detail
      if (detail?.owner !== id) return
      if (detail.key && !isCloudLearningRecordKey(detail.key)) return
      if (detail.key && detail.key !== historyKey) dirty.add(detail.key)
      const conflict = conflicts.get(detail.key)
      if (
        conflict &&
        storage.getItem(detail.key) === JSON.stringify(conflict.value)
      ) {
        conflicts.delete(detail.key)
        dirty.delete(detail.key)
        receipt(detail.key, conflict.version, JSON.stringify(conflict.value))
        update({ conflicts: [...conflicts.values()] })
      }
      if (!busy && !membershipUnavailable)
        update({ state: conflicts.size ? 'conflict' : 'saving' })
    }
    actions.current = {
      retry: () => {
        if (membershipUnavailable) {
          membershipUnavailable = false
          void bootstrap()
        } else if (!bootstrapped) void bootstrap()
        else void flush()
      },
      importHistory: async () => {
        importDeviceLearningRecords(id)
        // Load the legacy adapters only when the learner explicitly claims
        // device history; the Home route need not download every question bank.
        const { readProgress } = await import('@/lib/learning/progress')
        const old = readProgress(learnerStorage(null)).attempts
        hydrateLearningRecord(
          id,
          historyKey,
          JSON.stringify(
            mergeAttempts(readAttempts(storage.getItem(historyKey)), old)
          )
        )
        list().forEach((k) => dirty.add(k))
        update({
          importAvailable: false,
          state: membershipUnavailable ? 'device' : 'saving',
        })
        notify()
        await flush()
      },
      resolve: (key, source) => {
        const record = conflicts.get(key)
        if (!record) return
        versions.set(key, record.version)
        receipt(key, record.version, JSON.stringify(record.value))
        if (source === 'account') {
          hydrateLearningRecord(id, key, JSON.stringify(record.value))
          dirty.delete(key)
        } else dirty.add(key)
        conflicts.delete(key)
        update({
          conflicts: [...conflicts.values()],
          state: conflicts.size ? 'conflict' : 'saving',
        })
        notify()
        if (source === 'account') window.location.reload()
        else void flush()
      },
    }
    window.addEventListener(learningDataEvent, changed)
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void flush()
    }, 2500)
    const online = () => void bootstrap()
    window.addEventListener('online', online)
    void bootstrap()
    return () => {
      cancelled = true
      window.clearInterval(interval)
      window.removeEventListener(learningDataEvent, changed)
      window.removeEventListener('online', online)
    }
  }, [id])
  const context: Context = {
    ...view,
    retry: () => actions.current.retry(),
    importHistory: () => actions.current.importHistory(),
    resolve: (key, source) => actions.current.resolve(key, source),
  }
  if (
    !publicAuth &&
    DATABASE_CONFIGURED &&
    (loading || view.owner !== id || !view.ready)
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
export function LearningSyncStatus() {
  const sync = useLearningSync()
  return (
    <div className="learning-sync">
      <span aria-live="polite">
        {
          {
            device: 'Device progress',
            loading: 'Loading account progress…',
            saving: 'Saving to your account…',
            saved: 'Saved to your account',
            offline: 'Account sync unavailable · device mode',
            conflict: 'The account has a different checkpoint',
          }[sync.state]
        }
      </span>
      {(sync.state === 'offline' ||
        (sync.state === 'device' && !!sync.notice)) && (
        <button className="text-link" onClick={sync.retry}>
          {sync.state === 'device'
            ? 'Check account saving'
            : 'Retry account saving'}
        </button>
      )}
      {sync.notice && <p>{sync.notice}</p>}
      {sync.conflicts.map((record) => (
        <div key={record.key} className="learning-conflict">
          <p>
            Choose which checkpoint to continue for{' '}
            {checkpointLabel(record.key)}. Completed attempts already recorded
            in your account are kept.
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
    </div>
  )
}
