import { cloudCaptureEnabled, pendingCheckpoints, queueCheckpoint, setCloudCaptureScope } from './cloud-outbox'
import type { RemediationPackId } from './remediation-types'

// Learning data has one owner on a shared browser. Device preferences and
// feedback drafts are deliberately outside this store.
export const learningDataEvent = 'rr-learning-data'
const prefix = 'rr.learner.v2:'
let learnerId: string | null = null
export function setLearnerScope(id: string | null) {
  learnerId = id
  setCloudCaptureScope(id)
}
export function currentLearnerScope() {
  return learnerId
}
export function isLearningRecordKey(key: string) {
  return (
    key.length <= 240 &&
    /^(?:rapidrounds-(?:attempt-history-v1|activity-v1|practice-sessions-v1|rapid-response-v1|study-v1|quick-attempt)|rapidrounds-remediation(?:-archive)?-v1(?::(?:renal-metabolic|cardiorespiratory-deterioration))?|rapidrounds-(?:session-v1|evolving-v1|evolving-archive|quick-v1|study-session-v1|clinical-study-v1):[a-zA-Z0-9:_-]+|rr\.(?:blueprint\.rounds|round-completions|round-rotation)\.v1|scenario_(?:progress|completion)_[a-zA-Z0-9_-]+|scenario_completions)$/.test(
      key
    )
  )
}
// Reviews stay outside generic cloud checkpoints and unassigned-device import.
// Their dedicated, owner-checked path is enabled separately; device copies remain
// inside normal account-scoped cache clearing.
export function isCloudLearningRecordKey(key: string) {
  return (
    isLearningRecordKey(key) &&
    !/^rapidrounds-remediation(?:-archive)?-v1(?::|$)/.test(key)
  )
}
function ownerKey(id: string | null, key: string) {
  return id ? `${prefix}${id}:${key}` : key
}
export function remediationRecordKey(
  packId: RemediationPackId,
  archive = false
) {
  const base = archive
    ? 'rapidrounds-remediation-archive-v1'
    : 'rapidrounds-remediation-v1'
  if (packId === 'medication-safety') return base
  if (
    packId === 'renal-metabolic' ||
    packId === 'cardiorespiratory-deterioration'
  )
    return `${base}:${packId}`
  throw new Error('Unsupported review pathway')
}
export const REMEDIATION_STORAGE_EVENT_KEY = (
  id: string | null,
  packId: RemediationPackId = 'medication-safety'
) => ownerKey(id, remediationRecordKey(packId))
export type LearningChangeSource = 'local' | 'cloud' | 'cache'
export type LearningChange = { owner: string | null; key: string; source: LearningChangeSource }
function notifyLearningChange(owner: string | null, key: string, source: LearningChangeSource) {
  window.dispatchEvent(new CustomEvent(learningDataEvent, { detail: { key, owner, source } }))
  window.dispatchEvent(new Event('rapidrounds-progress'))
}
export function learningEventChange(event: Event, owner: string | null): LearningChange | null {
  if (event.type !== learningDataEvent) return null
  const detail = (event as CustomEvent).detail
  if (!detail || detail.owner !== owner || typeof detail.key !== 'string' || (detail.key !== '' && !isLearningRecordKey(detail.key))) return null
  const source = detail.source ?? 'local'
  if (source !== 'local' && source !== 'cloud' && source !== 'cache') return null
  return { owner, key: detail.key, source }
}
export function isLearningDataEvent(event: Event, owner: string | null, key?: string) {
  const detail = learningEventChange(event, owner)
  return !!detail && (key === undefined || detail.key === key)
}
export function learningStorageEventKey(event: StorageEvent, owner: string | null): string | null {
  if (event.storageArea !== null && event.storageArea !== window.localStorage) return null
  if (event.key === null) return ''
  const start = owner ? prefix + owner + ':' : ''
  if (start && !event.key.startsWith(start)) return null
  const key = start ? event.key.slice(start.length) : event.key
  return isLearningRecordKey(key) ? key : null
}
export function hydrateLearningRecord(
  id: string | null,
  key: string,
  value: string | null,
  options?: { source: 'cloud' | 'cache'; notify?: boolean }
): boolean {
  if (!isLearningRecordKey(key)) throw new Error('Unsupported learning record')
  // Missing local cache is not permission to resurrect a pending deletion.
  // Explicit account-conflict resolution discards the pending write first.
  if (id && options?.source !== 'cache' && isCloudLearningRecordKey(key)) {
    const pending = pendingCheckpoints(id).find(entry => entry.key === key)
    if (pending && pending.raw !== (value ?? 'null')) return false
  }
  if (window.localStorage.getItem(ownerKey(id, key)) === value) return true
  if (value === null) window.localStorage.removeItem(ownerKey(id, key))
  else window.localStorage.setItem(ownerKey(id, key), value)
  if (options && options.notify !== false) notifyLearningChange(id, key, options.source)
  return true
}
export function learnerStorage(id: string | null) {
  const keys = () => {
    const result: string[] = []
    const start = id ? `${prefix}${id}:` : ''
    for (let i = 0; i < window.localStorage.length; i++) {
      const raw = window.localStorage.key(i)
      if (!raw || (start && !raw.startsWith(start))) continue
      const key = start ? raw.slice(start.length) : raw
      if (isLearningRecordKey(key)) result.push(key)
    }
    return result
  }
  const notify = (key: string, source: LearningChangeSource = 'local') => notifyLearningChange(id, key, source)
  return {
    get length() {
      return keys().length
    },
    key(index: number) {
      return keys()[index] ?? null
    },
    getItem(key: string) {
      if (!isLearningRecordKey(key))
        throw new Error('Unsupported learning record')
      const raw = window.localStorage.getItem(ownerKey(id, key))
      if (raw !== null) return raw
      // The first pilot already tagged new rounds by Auth UUID. Only that
      // account's tag can be migrated automatically; unowned history is opt-in.
      if (key === 'rr.blueprint.rounds.v1') {
        const legacy = window.localStorage.getItem(`${key}:${id ?? 'offline'}`)
        if (legacy !== null) {
          hydrateLearningRecord(id, key, legacy)
          return legacy
        }
      }
      return null
    },
    setItem(key: string, value: string) {
      if (!isLearningRecordKey(key))
        throw new Error('Unsupported learning record')
      if (window.localStorage.getItem(ownerKey(id, key)) === value) return
      if (id === learnerId && cloudCaptureEnabled(id) && key !== 'rapidrounds-attempt-history-v1' && isCloudLearningRecordKey(key) && !queueCheckpoint(id, key, value)) throw new Error('Pending account progress could not be retained; the earlier device copy is kept.')
      window.localStorage.setItem(ownerKey(id, key), value)
      notify(key)
    },
    removeItem(key: string) {
      if (!isLearningRecordKey(key))
        throw new Error('Unsupported learning record')
      if (id === learnerId && cloudCaptureEnabled(id) && key !== 'rapidrounds-attempt-history-v1' && isCloudLearningRecordKey(key) && !queueCheckpoint(id, key, 'null')) throw new Error('Pending checkpoint deletion could not be retained; the device copy is kept.')
      window.localStorage.removeItem(ownerKey(id, key))
      notify(key)
    },
    clear() {
      for (const key of keys())
        window.localStorage.removeItem(ownerKey(id, key))
      notify('', 'cache')
    },
  }
}
export const learningStorage = {
  get length() {
    return learnerStorage(learnerId).length
  },
  key: (index: number) => learnerStorage(learnerId).key(index),
  getItem: (key: string) => learnerStorage(learnerId).getItem(key),
  setItem: (key: string, value: string) =>
    learnerStorage(learnerId).setItem(key, value),
  removeItem: (key: string) => learnerStorage(learnerId).removeItem(key),
}
export function deviceLearningRecords() {
  const storage = learnerStorage(null)
  return Array.from(
    { length: storage.length },
    (_, i) => storage.key(i)!
  ).filter((key) => Boolean(key) && isCloudLearningRecordKey(key))
}
export function importDeviceLearningRecords(id: string) {
  if (id !== learnerId) throw new Error('Sign in to import your own history')
  const target = learnerStorage(id)
  let imported = 0
  for (const key of deviceLearningRecords()) {
    if (target.getItem(key) !== null) continue
    const value = learnerStorage(null).getItem(key)
    if (value !== null) {
      target.setItem(key, value)
      imported++
    }
  }
  return imported
}
