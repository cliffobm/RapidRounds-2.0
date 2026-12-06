import {
  challengeOperationSchema,
  canonicalStringify,
  sha256Canonical,
  type ChallengeOperation,
  type ChallengePresentation,
  type ChallengeEvent,
  type InitialChallengeResponse,
} from './challenge-benchmark-model'
import { validateChallengeOperation } from './challenge-benchmark-catalog'
import { z } from 'zod'

export type ChallengeDraft = {
  selectedOptionId: string | null
  rationale: { cues: string; explanation: string; verification: string }
  captureReasoning: boolean
  confidence: number | null
  priorFamiliarity: 'no' | 'yes' | 'unsure' | 'unreported'
  help: 'none_reported' | 'hint' | 'external' | 'multiple' | 'unknown'
}
export type ChallengeEvidence = {
  presentation: ChallengePresentation
  initialResponse: InitialChallengeResponse | null
  events: ChallengeEvent[]
  draft: ChallengeDraft | null
}
export type ChallengeReceipt = {
  operationId: string
  canonicalHash: string
  serverSequence: string
}
export type ChallengeSaveStatus =
  | 'not-saved'
  | 'saved-device'
  | 'saved-account'
  | 'conflict'
type JournalOperation = {
  id: string
  operation: ChallengeOperation
  canonicalHash: string
  state: 'pending' | 'acknowledged' | 'quarantined'
  receipt?: ChallengeReceipt
  conflictId?: string
  canonical?: ChallengeOperation | null
}
type DeviceClock = {
  key: 'clock'
  deviceId: string
  deviceSequence: number
  predecessorEventId: string | null
}
type Binding = {
  key: string
  presentationId: string
  coreSessionId: string
  slot: string
}
const storeNames = [
  'presentations',
  'responses',
  'events',
  'bindings',
  'drafts',
  'operations',
  'meta',
] as const
type StoreName = (typeof storeNames)[number]
const request = <T>(value: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    value.onsuccess = () => resolve(value.result)
    value.onerror = () => reject(value.error ?? Error('Challenge storage failed'))
  })
function complete(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error ?? Error('Challenge transaction aborted'))
    tx.onerror = () => reject(tx.error ?? Error('Challenge storage failed'))
  })
}
export class ImmutableChallengeConflict extends Error {
  constructor(public readonly operationIds: string[]) {
    super('An original challenge record already exists. It has not been replaced.')
    this.name = 'ImmutableChallengeConflict'
  }
}
function operationFor(
  type: ChallengeOperation['type'],
  payload: ChallengeOperation['payload'],
  extraDependencies: string[] = []
): ChallengeOperation {
  const p = payload as ChallengePresentation & InitialChallengeResponse & ChallengeEvent
  const id = type === 'presentation' ? p.presentationId : type === 'response' ? p.responseId : p.eventId
  const dependencies = [
    ...(type !== 'presentation' && p.presentationId ? [p.presentationId] : []),
    ...(p.predecessorEventId ? [p.predecessorEventId] : []),
    ...extraDependencies,
  ]
  return challengeOperationSchema.parse({
    id,
    type,
    dependsOn: [...new Set(dependencies)].filter((value) => value !== id),
    payload,
  })
}
export const challengeDraftSchema = z.object({
  selectedOptionId: z.string().max(180).nullable(),
  rationale: z.object({ cues: z.string().max(400), explanation: z.string().max(400), verification: z.string().max(400) }).strict(),
  captureReasoning: z.boolean(),
  confidence: z.number().int().min(0).max(100).multipleOf(10).nullable(),
  priorFamiliarity: z.enum(['no', 'yes', 'unsure', 'unreported']),
  help: z.enum(['none_reported', 'hint', 'external', 'multiple', 'unknown']),
}).strict()
export class ChallengeBenchmarkStore {
  private database: Promise<IDBDatabase> | null = null
  private readonly factory: IDBFactory | undefined
  private readonly databaseName: string
  constructor(
    public readonly owner: string,
    options: { indexedDB?: IDBFactory; databaseName?: string } = {}
  ) {
    if (!owner || owner.length > 160) throw Error('A challenge owner is required')
    this.factory = options.indexedDB ?? globalThis.indexedDB
    // Even a supplied test/application database name is partitioned by owner.
    this.databaseName = `${options.databaseName ?? 'rr.challenge-benchmark.v1'}:${owner}`
  }
  private db() {
    if (!this.database) {
      let failed = false
      const connection = new Promise<IDBDatabase>((resolve, reject) => {
        if (!this.factory) return reject(Error('Durable challenge storage is unavailable'))
        const opening = this.factory.open(this.databaseName, 1)
        opening.onupgradeneeded = () => {
          const db = opening.result
          db.createObjectStore('presentations', { keyPath: 'presentationId' })
          db.createObjectStore('responses', { keyPath: 'presentationId' })
          db.createObjectStore('events', { keyPath: 'eventId' })
          db.createObjectStore('bindings', { keyPath: 'key' })
          db.createObjectStore('drafts', { keyPath: 'presentationId' })
          db.createObjectStore('operations', { keyPath: 'id' })
          db.createObjectStore('meta', { keyPath: 'key' })
        }
        opening.onsuccess = () => {
          const db = opening.result
          // A blocked request can succeed after its caller has already seen a
          // rejection and started a new attempt. Retire that late connection.
          if (failed) { db.close(); return }
          db.onversionchange = () => {
            db.close()
            if (this.database === guarded) this.database = null
          }
          resolve(db)
        }
        opening.onerror = () => {
          failed = true
          reject(opening.error ?? Error('Durable challenge storage is unavailable'))
        }
        opening.onblocked = () => {
          failed = true
          reject(Error('Close the other challenge tab and retry saving'))
        }
      })
      const guarded = connection.catch((error) => {
        if (this.database === guarded) this.database = null
        throw error
      })
      this.database = guarded
    }
    return this.database
  }
  private async transaction<T>(
    names: readonly StoreName[],
    mode: IDBTransactionMode,
    action: (tx: IDBTransaction) => Promise<T>
  ): Promise<T> {
    const db = await this.db()
    const tx = db.transaction([...names], mode)
    const done = complete(tx)
    try {
      const value = await action(tx)
      await done
      return value
    } catch (error) {
      try { tx.abort() } catch {}
      await done.catch(() => {})
      throw error
    }
  }
  async close() {
    const opening = this.database
    this.database = null
    const db = await opening?.catch(() => null)
    db?.close()
  }
  async reserveClock() {
    return this.transaction(['meta'], 'readwrite', async (tx) => {
      const store = tx.objectStore('meta')
      const prior = await request(store.get('clock')) as DeviceClock | undefined
      const clock: DeviceClock = {
        key: 'clock',
        deviceId: prior?.deviceId ?? crypto.randomUUID(),
        deviceSequence: (prior?.deviceSequence ?? 0) + 1,
        predecessorEventId: prior?.predecessorEventId ?? null,
      }
      await request(store.put(clock))
      const { key: _, ...stamp } = clock
      return stamp
    })
  }
  async historyBoundary() {
    return this.transaction(['meta'], 'readwrite', async (tx) => {
      const store = tx.objectStore('meta')
      const existing = await request(store.get('history-boundary')) as {value:{startedAt:string|null;priorExposure:'unknown'|'known'}} | undefined
      if (existing) return existing.value
      const value = { startedAt: new Date().toISOString(), priorExposure: 'unknown' as const }
      await request(store.put({ key: 'history-boundary', value }))
      return value
    })
  }
  async getByBinding(coreSessionId: string, slot = 'optional_challenge') {
    const binding = await this.transaction(['bindings'], 'readonly', async (tx) =>
      await request(tx.objectStore('bindings').get(`${coreSessionId}:${slot}`)) as Binding | undefined)
    return binding ? this.getEvidence(binding.presentationId) : null
  }
  async getEvidence(presentationId: string): Promise<ChallengeEvidence | null> {
    return this.transaction(['presentations', 'responses', 'events', 'drafts'], 'readonly', async (tx) => {
      const [presentation, response, events, draft] = await Promise.all([
        request(tx.objectStore('presentations').get(presentationId)),
        request(tx.objectStore('responses').get(presentationId)),
        request(tx.objectStore('events').getAll()),
        request(tx.objectStore('drafts').get(presentationId)),
      ])
      if (!presentation) return null
      return {
        presentation,
        initialResponse: response ?? null,
        events: events.filter((event: ChallengeEvent) => event.presentationId === presentationId),
        draft: draft?.value ?? null,
      }
    })
  }
  async listEvidence() {
    const ids = await this.transaction(['presentations'], 'readonly', async (tx) =>
      await request(tx.objectStore('presentations').getAllKeys()))
    const values = await Promise.all(ids.map((id) => this.getEvidence(String(id))))
    return values.filter((value): value is ChallengeEvidence => value !== null)
  }
  private async prepared(operations: ChallengeOperation[]) {
    const items = await Promise.all(operations.map(async (value) => {
      const operation = challengeOperationSchema.parse(value)
      const errors = validateChallengeOperation(operation)
      if (errors.length) throw Error(errors.join('; '))
      return { id: operation.id, operation, canonicalHash: await sha256Canonical(operation), state: 'pending' as const }
    }))
    topologicalOperations(items.map((item) => item.operation))
    return items
  }
  private async insert(tx: IDBTransaction, item: JournalOperation, remote = false) {
    const journal = tx.objectStore('operations')
    const existing = await request(journal.get(item.id)) as JournalOperation | undefined
    if (existing) {
      if (existing.canonicalHash !== item.canonicalHash) throw new ImmutableChallengeConflict([item.id])
      if (remote) await request(journal.put(item))
      return
    }
    if (!remote) {
      for (const dependency of item.operation.dependsOn) {
        const prior = await request(journal.get(dependency)) as JournalOperation | undefined
        if (prior?.state === 'quarantined') throw new ImmutableChallengeConflict([item.id, dependency])
      }
    }
    const operation = item.operation
    if (operation.type === 'presentation') {
      const presentation = operation.payload
      const presentations = tx.objectStore('presentations')
      const prior = await request(presentations.get(presentation.presentationId))
      if (prior && canonicalStringify(prior) !== canonicalStringify(presentation)) throw new ImmutableChallengeConflict([operation.id])
      if (presentation.coreSessionId && presentation.slot) {
        const binding: Binding = {
          key: `${presentation.coreSessionId}:${presentation.slot}`,
          coreSessionId: presentation.coreSessionId,
          slot: presentation.slot,
          presentationId: presentation.presentationId,
        }
        const previous = await request(tx.objectStore('bindings').get(binding.key)) as Binding | undefined
        if (previous && previous.presentationId !== presentation.presentationId) throw new ImmutableChallengeConflict([operation.id, previous.presentationId])
        await request(tx.objectStore('bindings').put(binding))
      }
      await request(presentations.put(presentation))
    } else if (operation.type === 'response') {
      const response = operation.payload
      const presentation = await request(tx.objectStore('presentations').get(response.presentationId)) as ChallengePresentation | undefined
      if (!presentation) throw Error('Save the challenge presentation before its response')
      for (const key of ['itemId', 'contentVersion', 'keyVersion', 'bankVersion', 'contentHash'] as const) {
        if (presentation[key] !== response[key]) throw Error('The response does not match its original challenge')
      }
      if (canonicalStringify(presentation.displayedOptionIds) !== canonicalStringify(response.displayedOptionIds)) throw Error('The original option order must be preserved')
      if (presentation.source !== response.source) throw Error('Original response provenance must match its presentation')
      const prior = await request(tx.objectStore('responses').get(response.presentationId))
      if (prior && canonicalStringify(prior) !== canonicalStringify(response)) throw new ImmutableChallengeConflict([operation.id, prior.responseId])
      const events = await request(tx.objectStore('events').getAll()) as ChallengeEvent[]
      if (!remote && response.source === 'native_v1' && events.some((event) =>
        event.presentationId === response.presentationId && ['feedback_available', 'historical_content_view'].includes(event.eventType))) {
        throw Error('Feedback was already available; this cannot become a new initial response')
      }
      await request(tx.objectStore('responses').put(response))
    } else {
      const event = operation.payload
      const presentation = event.presentationId ? await request(tx.objectStore('presentations').get(event.presentationId)) as ChallengePresentation | undefined : undefined
      if (event.presentationId && !presentation) throw Error('Save the challenge presentation before its events')
      if (event.payload.selectedOptionId !== undefined && !presentation?.displayedOptionIds.includes(event.payload.selectedOptionId)) throw Error('Unknown challenge practice option')
      await request(tx.objectStore('events').put(event))
      const clock = await request(tx.objectStore('meta').get('clock')) as DeviceClock | undefined
      if (clock && clock.deviceId === event.deviceId) await request(tx.objectStore('meta').put({
        ...clock,
        deviceSequence: Math.max(clock.deviceSequence, event.deviceSequence),
        predecessorEventId: event.eventId,
      }))
    }
    await request(journal.add(item))
  }
  async openPresentation(presentation: ChallengePresentation, promptEvent: ChallengeEvent | null) {
    if (presentation.coreSessionId && presentation.slot) {
      const existing = await this.getByBinding(presentation.coreSessionId, presentation.slot)
      if (existing) return existing
    }
    if (promptEvent === null ? presentation.source !== 'legacy_checkpoint_import' :
      promptEvent.eventType !== 'prompt_available' || promptEvent.presentationId !== presentation.presentationId) throw Error('Opening must record prompt availability')
    const items = await this.prepared([
      operationFor('presentation', presentation),
      ...(promptEvent ? [operationFor('event', promptEvent)] : []),
    ])
    await this.transaction(storeNames, 'readwrite', async (tx) => {
      for (const item of items) await this.insert(tx, item)
    })
    return (await this.getEvidence(presentation.presentationId))!
  }
  async importLegacy(value: {
    presentation: ChallengePresentation
    initialResponse: InitialChallengeResponse | null
  }) {
    if (value.presentation.source !== 'legacy_checkpoint_import' ||
      value.initialResponse && value.initialResponse.source !== 'legacy_checkpoint_import') {
      throw Error('Legacy import requires explicit historical provenance')
    }
    const items = await this.prepared([
      operationFor('presentation', value.presentation),
      ...(value.initialResponse ? [operationFor('response', value.initialResponse)] : []),
    ])
    // Historical first answers and their original binding commit together;
    // neither a crash nor a second importer may leave a fabricated exposure.
    await this.transaction(storeNames, 'readwrite', async (tx) => {
      for (const item of items) await this.insert(tx, item)
    })
    return (await this.getEvidence(value.presentation.presentationId))!
  }
  async saveDraft(presentationId: string, value: ChallengeDraft) {
    challengeDraftSchema.parse(value)
    await this.transaction(['presentations', 'responses', 'drafts'], 'readwrite', async (tx) => {
      const presentation = await request(tx.objectStore('presentations').get(presentationId)) as ChallengePresentation | undefined
      if (!presentation) throw Error('The challenge presentation is unavailable')
      if (value.selectedOptionId !== null && !presentation.displayedOptionIds.includes(value.selectedOptionId)) throw Error('Unknown challenge option')
      if (await request(tx.objectStore('responses').get(presentationId))) throw Error('The initial response is already frozen')
      await request(tx.objectStore('drafts').put({ presentationId, value }))
    })
  }
  async submitInitial(response: InitialChallengeResponse) {
    const item = (await this.prepared([operationFor('response', response)]))[0]!
    await this.transaction(storeNames, 'readwrite', async (tx) => { await this.insert(tx, item) })
    return (await this.getEvidence(response.presentationId))!.initialResponse!
  }
  async appendEvent(event: ChallengeEvent) {
    // A feedback intent depends on the immutable initial submission, not merely
    // the prompt. Its commit must precede rendering the answer explanation.
    const evidence = event.presentationId ? await this.getEvidence(event.presentationId) : null
    if (event.eventType === 'feedback_available' && !evidence?.initialResponse) throw Error('Save the initial response before making feedback available')
    const dependencies = event.eventType === 'feedback_available' && evidence?.initialResponse ? [evidence.initialResponse.responseId] : []
    const item = (await this.prepared([operationFor('event', event, dependencies)]))[0]!
    await this.transaction(storeNames, 'readwrite', async (tx) => { await this.insert(tx, item) })
    return event
  }
  async pending() {
    return this.transaction(['operations'], 'readonly', async (tx) => {
      const values = await request(tx.objectStore('operations').getAll()) as JournalOperation[]
      return values.filter((value) => value.state === 'pending').map((value) => value.operation)
    })
  }
  async acknowledge(receipts: ChallengeReceipt[], watermark?: string) {
    await this.transaction(['operations', 'meta'], 'readwrite', async (tx) => {
      for (const receipt of receipts) {
        const store = tx.objectStore('operations')
        const value = await request(store.get(receipt.operationId)) as JournalOperation | undefined
        if (!value || value.canonicalHash !== receipt.canonicalHash || !/^\d+$/.test(receipt.serverSequence)) throw Error('The account acknowledgment did not match the saved operation')
        if (value.state === 'quarantined') continue
        await request(store.put({ ...value, state: 'acknowledged', receipt }))
      }
      if (watermark !== undefined) {
        if (!/^\d+$/.test(watermark)) throw Error('Invalid account watermark')
        const existing = await request(tx.objectStore('meta').get('watermark')) as {value:string} | undefined
        if (!existing || BigInt(watermark) > BigInt(existing.value)) await request(tx.objectStore('meta').put({ key: 'watermark', value: watermark }))
      }
    })
  }
  async watermark() {
    return this.transaction(['meta'], 'readonly', async (tx) =>
      (await request(tx.objectStore('meta').get('watermark')) as {value:string} | undefined)?.value ?? null)
  }
  async quarantine(operationIds: string[], conflictId: string, canonical: ChallengeOperation | null = null) {
    const canonicalValue = canonical === null ? null : challengeOperationSchema.parse(canonical)
    await this.transaction(['operations', 'meta'], 'readwrite', async (tx) => {
      const store = tx.objectStore('operations')
      const values = await request(store.getAll()) as JournalOperation[]
      const blocked = new Set(operationIds)
      let changed = true
      while (changed) {
        changed = false
        for (const value of values) if (!blocked.has(value.id) && value.operation.dependsOn.some((id) => blocked.has(id))) {
          blocked.add(value.id)
          changed = true
        }
      }
      for (const value of values) if (blocked.has(value.id)) await request(store.put({
        ...value, state: 'quarantined', conflictId, canonical: canonicalValue,
      }))
      const clock = await request(tx.objectStore('meta').get('clock')) as DeviceClock | undefined
      if (clock?.predecessorEventId && blocked.has(clock.predecessorEventId)) {
        const safe = values.filter((value) => value.operation.type === 'event' &&
          value.operation.payload.deviceId === clock.deviceId && !blocked.has(value.id) && value.state !== 'quarantined')
          .sort((a, b) => b.operation.payload.deviceSequence - a.operation.payload.deviceSequence)[0]
        await request(tx.objectStore('meta').put({ ...clock, predecessorEventId: safe?.id ?? null }))
      }
    })
  }
  async conflicts() {
    return this.transaction(['operations'], 'readonly', async (tx) => {
      const values = await request(tx.objectStore('operations').getAll()) as JournalOperation[]
      return values.filter((value) => value.state === 'quarantined')
    })
  }
  async status(presentationId: string): Promise<ChallengeSaveStatus> {
    const evidence = await this.getEvidence(presentationId)
    if (!evidence) return 'not-saved'
    return this.transaction(['operations'], 'readonly', async (tx) => {
      const values = await request(tx.objectStore('operations').getAll()) as JournalOperation[]
      const relevant = values.filter((value) => value.operation.payload.presentationId === presentationId)
      if (relevant.some((value) => value.state === 'quarantined')) return 'conflict'
      if (evidence.draft && !evidence.initialResponse) return 'saved-device'
      return relevant.length && relevant.every((value) => value.state === 'acknowledged') ? 'saved-account' : 'saved-device'
    })
  }
  async hydrateOperations(operations: ChallengeOperation[], watermark: string) {
    if (!/^\d+$/.test(watermark)) throw Error('Invalid account watermark')
    const items = await this.prepared(operations)
    // The API has already validated dependencies; older causal predecessors may
    // belong to account pages that have not been cached on this device.
    const ordered = topologicalOperations(items.map((item) => item.operation))
    const byId = new Map(items.map((item) => [item.id, item]))
    try {
      await this.transaction(storeNames, 'readwrite', async (tx) => {
        for (const operation of ordered) {
          const item = byId.get(operation.id)!
          await this.insert(tx, { ...item, state: 'acknowledged', receipt: {
            operationId: item.id, canonicalHash: item.canonicalHash, serverSequence: watermark,
          } }, true)
        }
        const existing = await request(tx.objectStore('meta').get('watermark')) as {value:string} | undefined
        if (!existing || BigInt(watermark) > BigInt(existing.value)) await request(tx.objectStore('meta').put({ key: 'watermark', value: watermark }))
      })
    } catch (error) {
      if (error instanceof ImmutableChallengeConflict) {
        const canonical = operations.find((operation) => error.operationIds.includes(operation.id)) ?? null
        await this.quarantine(error.operationIds, `account-recovery:${watermark}`, canonical)
      }
      throw error
    }
  }
}

export function topologicalOperations(operations: ChallengeOperation[]) {
  const byId = new Map(operations.map((operation) => [operation.id, operation]))
  if (byId.size !== operations.length) throw Error('Duplicate challenge operation IDs')
  const result: ChallengeOperation[] = []
  const visiting = new Set<string>(), visited = new Set<string>()
  const visit = (operation: ChallengeOperation) => {
    if (visited.has(operation.id)) return
    if (visiting.has(operation.id)) throw Error('Challenge dependencies contain a cycle')
    visiting.add(operation.id)
    for (const dependency of operation.dependsOn) {
      const parent = byId.get(dependency)
      if (parent) visit(parent)
    }
    visiting.delete(operation.id)
    visited.add(operation.id)
    result.push(operation)
  }
  operations.forEach(visit)
  return result
}
