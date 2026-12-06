import { webcrypto } from 'node:crypto'
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import {
  ChallengeBenchmarkStore,
  ImmutableChallengeConflict,
  type ChallengeDraft,
} from './challenge-benchmark-store'
import { challengeItemTuple, getCurrentChallengeVersion } from './challenge-benchmark-catalog'
import { sha256Canonical, type ChallengeEvent, type ChallengePresentation, type InitialChallengeResponse } from './challenge-benchmark-model'

beforeAll(() => vi.stubGlobal('crypto', webcrypto))
afterEach(() => vi.restoreAllMocks())
const item = getCurrentChallengeVersion('challenge:breathing-gas-trend')!
const tuple = challengeItemTuple(item)
const draft: ChallengeDraft = {
  selectedOptionId: '1', rationale: { cues: 'Lower rate, but new drowsiness.', explanation: '', verification: '' },
  captureReasoning: true, confidence: 80, priorFamiliarity: 'unreported', help: 'unknown',
}
async function opened(store: ChallengeBenchmarkStore, coreSessionId = crypto.randomUUID()) {
  const presentation: ChallengePresentation = {
    ...tuple, schemaVersion: 1, presentationId: crypto.randomUUID(), coreSessionId,
    roundId: item.familyId, revision: item.bankVersion, variantId: 'v01', coreMode: 'guided',
    coreRationaleViewed: null, context: 'post_core_debrief', selectionSource: 'ordinary_bag',
    slot: 'optional_challenge', retestOf: null, displayedOptionIds: ['2', '1', '3', '0'],
    ...await store.reserveClock(), clientOpenedAt: new Date().toISOString(),
    historyBoundary: await store.historyBoundary(), historyWatermark: await store.watermark(), source: 'native_v1',
  }
  const prompt: ChallengeEvent = {
    schemaVersion: 1, eventId: crypto.randomUUID(), presentationId: presentation.presentationId,
    offerId: null, eventType: 'prompt_available', payload: {},
    ...await store.reserveClock(), clientOccurredAt: new Date().toISOString(),
  }
  return store.openPresentation(presentation, prompt)
}
async function response(store: ChallengeBenchmarkStore, presentation: ChallengePresentation): Promise<InitialChallengeResponse> {
  return {
    ...tuple, schemaVersion: 1, responseId: crypto.randomUUID(), presentationId: presentation.presentationId,
    promptSetVersion: 'rr-reasoning-prompts-1', selectedOptionId: '1',
    displayedOptionIds: presentation.displayedOptionIds,
    rationale: { cues: {status:'captured',value:'Lower rate, but new drowsiness.'}, explanation: {status:'omitted'}, verification: {status:'not_requested'} },
    confidence: {status:'captured',value:80}, priorFamiliarity: 'unreported', help: 'unknown', feedbackState: 'not_available',
    clientSubmittedAt: new Date().toISOString(), ...await store.reserveClock(), source: 'native_v1',
  }
}
async function event(store: ChallengeBenchmarkStore, presentationId: string, eventType: ChallengeEvent['eventType'], payload: ChallengeEvent['payload'] = {}): Promise<ChallengeEvent> {
  return {
    schemaVersion:1, eventId:crypto.randomUUID(), presentationId, offerId:null,
    eventType, payload, ...await store.reserveClock(), clientOccurredAt:new Date().toISOString(),
  }
}
function setup(owner = crypto.randomUUID(), indexedDB = new IDBFactory(), databaseName = crypto.randomUUID()) {
  return {store:new ChallengeBenchmarkStore(owner,{indexedDB,databaseName}),owner,indexedDB,databaseName}
}

describe('separate durable challenge journal', () => {
  it('AUTO-09 retries a temporarily denied database opening without replacing the store or reloading the page', async () => {
    const backend = new IDBFactory()
    let calls = 0
    const factory = { open: vi.fn((name: string, version: number) => {
      if (calls++ > 0) return backend.open(name, version)
      const opening: any = { error: new DOMException('Temporarily denied', 'UnknownError') }
      queueMicrotask(() => opening.onerror?.(new Event('error')))
      return opening as IDBOpenDBRequest
    }) } as unknown as IDBFactory
    const store = new ChallengeBenchmarkStore(crypto.randomUUID(), { indexedDB: factory, databaseName: crypto.randomUUID() })
    const coreId = crypto.randomUUID()
    await expect(store.getByBinding(coreId)).rejects.toThrow('Temporarily denied')
    expect(await store.getByBinding(coreId)).toBeNull()
    const saved = await opened(store, coreId)
    expect((await store.getByBinding(coreId))?.presentation.presentationId).toBe(saved.presentation.presentationId)
    expect(factory.open).toHaveBeenCalledTimes(2)
    await store.close()
  })
  it('AUTO-09 closes a late successful blocked request and keeps the newer retried connection usable', async () => {
    const backend = new IDBFactory()
    let calls = 0
    let blocked: any
    const factory = { open: vi.fn((name: string, version: number) => {
      if (calls++ > 0) return backend.open(name, version)
      blocked = {}
      queueMicrotask(() => blocked.onblocked?.(new Event('blocked')))
      return blocked as IDBOpenDBRequest
    }) } as unknown as IDBFactory
    const store = new ChallengeBenchmarkStore(crypto.randomUUID(), { indexedDB: factory, databaseName: crypto.randomUUID() })
    const coreId = crypto.randomUUID()
    await expect(store.getByBinding(coreId)).rejects.toThrow('Close the other challenge tab')
    expect(await store.getByBinding(coreId)).toBeNull()
    const late = { close: vi.fn() }
    blocked.result = late
    blocked.onsuccess(new Event('success'))
    expect(late.close).toHaveBeenCalledTimes(1)
    expect(await store.getByBinding(coreId)).toBeNull()
    expect(factory.open).toHaveBeenCalledTimes(2)
    await store.close()
  })
  it('AUTO-04 restores the exact presentation, order and draft after closing the database without a second prompt exposure', async () => {
    const {store,owner,indexedDB,databaseName} = setup()
    const initial = await opened(store)
    await store.saveDraft(initial.presentation.presentationId, draft)
    await store.close()
    const restored = new ChallengeBenchmarkStore(owner,{indexedDB,databaseName})
    const evidence = await restored.getByBinding(initial.presentation.coreSessionId!)
    expect(evidence?.presentation).toEqual(initial.presentation)
    expect(evidence?.draft).toEqual(draft)
    expect(evidence?.initialResponse).toBeNull()
    expect(evidence?.events).toHaveLength(1)
    expect((await opened(restored, initial.presentation.coreSessionId!)).presentation.presentationId).toBe(initial.presentation.presentationId)
    expect((await restored.getEvidence(initial.presentation.presentationId))?.events).toHaveLength(1)
  })
  it('AUTO-03 retains bindings independently of the 30-checkpoint and 200-attempt cache limits', async () => {
    const {store} = setup()
    const original = await opened(store)
    const first = await response(store,original.presentation)
    await store.submitInitial(first)
    for(let i=0;i<35;i++) await opened(store)
    window.localStorage.setItem('rr.blueprint.rounds.v1','[]')
    window.localStorage.setItem('rapidrounds-attempt-history-v1','[]')
    expect((await store.listEvidence())).toHaveLength(36)
    expect((await store.getByBinding(original.presentation.coreSessionId!))?.initialResponse).toEqual(first)
  })
  it('AUTO-05 freezes wrong initial reasoning and confidence while corrected answers remain separate practice events', async () => {
    const {store} = setup()
    const opening = await opened(store)
    const first = await response(store,opening.presentation)
    await store.submitInitial(first)
    await store.appendEvent(await event(store,opening.presentation.presentationId,'feedback_available'))
    await store.appendEvent(await event(store,opening.presentation.presentationId,'practice_response',{selectedOptionId:'0'}))
    await expect(store.submitInitial({...first,responseId:crypto.randomUUID(),selectedOptionId:'0',confidence:{status:'captured',value:100}})).rejects.toBeInstanceOf(ImmutableChallengeConflict)
    const evidence = await store.getEvidence(opening.presentation.presentationId)
    expect(evidence?.initialResponse).toEqual(first)
    expect(evidence?.events.find((e)=>e.eventType==='practice_response')?.payload.selectedOptionId).toBe('0')
    expect(await store.submitInitial(first)).toEqual(first)
  })
  it('AUTO-09 rolls the entire presentation, binding, exposure and outbox back when its transaction fails', async () => {
    const {store} = setup()
    const add = IDBObjectStore.prototype.add
    const spy = vi.spyOn(IDBObjectStore.prototype,'add').mockImplementation(function(this:IDBObjectStore,value:unknown,key?:IDBValidKey){
      if(this.name==='operations' && (value as any).operation.type==='event') throw Error('Simulated storage exhaustion')
      return key===undefined ? add.call(this,value) : add.call(this,value,key)
    })
    const coreId=crypto.randomUUID()
    await expect(opened(store,coreId)).rejects.toThrow('Simulated storage exhaustion')
    spy.mockRestore()
    expect(await store.getByBinding(coreId)).toBeNull()
    expect(await store.listEvidence()).toEqual([])
    expect(await store.pending()).toEqual([])
  })
  it('AUTO-09 rejects an invalid draft without replacing the last saved draft', async () => {
    const {store}=setup()
    const opening=await opened(store)
    await store.saveDraft(opening.presentation.presentationId,draft)
    await expect(store.saveDraft(opening.presentation.presentationId,{...draft,rationale:{...draft.rationale,cues:'x'.repeat(401)}})).rejects.toThrow()
    await expect(store.saveDraft(opening.presentation.presentationId,{...draft,confidence:35})).rejects.toThrow()
    expect((await store.getEvidence(opening.presentation.presentationId))?.draft).toEqual(draft)
  })
  it('AUTO-10 cannot journal feedback before a response and preserves the response across an interrupted feedback intent', async () => {
    const {store,owner,indexedDB,databaseName}=setup()
    const opening=await opened(store)
    await expect(store.appendEvent(await event(store,opening.presentation.presentationId,'feedback_available'))).rejects.toThrow('Save the initial response')
    const initial=await response(store,opening.presentation)
    await store.submitInitial(initial)
    await store.close()
    const reopened=new ChallengeBenchmarkStore(owner,{indexedDB,databaseName})
    expect((await reopened.getEvidence(opening.presentation.presentationId))?.initialResponse).toEqual(initial)
    expect((await reopened.getEvidence(opening.presentation.presentationId))?.events.some(e=>e.eventType==='feedback_available')).toBe(false)
    const feedback=await event(reopened,opening.presentation.presentationId,'feedback_available')
    await reopened.appendEvent(feedback)
    const op=(await reopened.pending()).find(o=>o.id===feedback.eventId)!
    expect(op.dependsOn).toContain(initial.responseId)
  })
  it('AUTO-15 keeps both evidence and pending operations in owner-partitioned databases', async () => {
    const {store,indexedDB,databaseName}=setup()
    const opening=await opened(store)
    const other=new ChallengeBenchmarkStore(crypto.randomUUID(),{indexedDB,databaseName})
    expect(await other.getByBinding(opening.presentation.coreSessionId!)).toBeNull()
    expect(await other.pending()).toEqual([])
    expect(await other.listEvidence()).toEqual([])
    expect((await store.pending())).toHaveLength(2)
  })
  it('AUTO-03 recovers archived evidence onto a fresh device with no local core cache', async () => {
    const {store}=setup()
    const opening=await opened(store)
    await store.submitInitial(await response(store,opening.presentation))
    const operations=await store.pending()
    const second=setup(store.owner).store
    await second.hydrateOperations([...operations].reverse(),'123')
    expect(await second.getByBinding(opening.presentation.coreSessionId!)).toEqual(await store.getEvidence(opening.presentation.presentationId))
    expect(await second.pending()).toEqual([])
    expect(await second.status(opening.presentation.presentationId)).toBe('saved-account')
  })
  it('AUTO-11 retains pending operations when an acknowledgment hash does not match', async () => {
    const {store}=setup()
    const opening=await opened(store)
    const operations=await store.pending()
    await expect(store.acknowledge([{operationId:operations[0]!.id,canonicalHash:'0'.repeat(64),serverSequence:'1'}])).rejects.toThrow('did not match')
    expect(await store.pending()).toHaveLength(2)
    expect(await store.status(opening.presentation.presentationId)).toBe('saved-device')
    await store.acknowledge(await Promise.all(operations.map(async operation=>({operationId:operation.id,canonicalHash:await sha256Canonical(operation),serverSequence:'2'}))),'2')
    expect(await store.status(opening.presentation.presentationId)).toBe('saved-account')
  })
  it('AUTO-33 begins with a persisted unknown-exposure boundary instead of manufacturing a first-ever baseline', async () => {
    const {store,owner,indexedDB,databaseName}=setup()
    const boundary=await store.historyBoundary()
    expect(boundary.priorExposure).toBe('unknown')
    expect(boundary.startedAt).toBeTruthy()
    await store.close()
    expect(await new ChallengeBenchmarkStore(owner,{indexedDB,databaseName}).historyBoundary()).toEqual(boundary)
  })
  it('keeps an unsubmitted draft labeled device-only even after the presentation is acknowledged', async () => {
    const {store}=setup()
    const opening=await opened(store)
    const operations=await store.pending()
    await store.acknowledge(await Promise.all(operations.map(async operation=>({operationId:operation.id,canonicalHash:await sha256Canonical(operation),serverSequence:'1'}))),'1')
    expect(await store.status(opening.presentation.presentationId)).toBe('saved-account')
    await store.saveDraft(opening.presentation.presentationId,draft)
    expect(await store.status(opening.presentation.presentationId)).toBe('saved-device')
  })
  it('AUTO-35 does not let a quarantined predecessor poison new unrelated challenge presentations', async () => {
    const {store}=setup()
    const initial=await opened(store)
    await store.quarantine([initial.presentation.presentationId],crypto.randomUUID())
    expect((await store.reserveClock()).predecessorEventId).toBeNull()
    const next=await opened(store)
    expect((await store.pending()).map(op=>op.payload.presentationId)).toEqual([next.presentation.presentationId,next.presentation.presentationId])
    expect((await store.getEvidence(initial.presentation.presentationId))?.presentation).toEqual(initial.presentation)
  })
  it('AUTO-28 imports only evidenced legacy first responses atomically and idempotently without fabricated exposure times', async () => {
    const {store}=setup()
    const template=(await opened(setup().store)).presentation
    const presentation:ChallengePresentation={...template,selectionSource:'legacy_import',source:'legacy_checkpoint_import',clientOpenedAt:null,deviceSequence:0,predecessorEventId:null,historyBoundary:{startedAt:null,priorExposure:'unknown'}}
    const initial:InitialChallengeResponse={...await response(store,presentation),source:'legacy_checkpoint_import',promptSetVersion:'legacy-prompts-unknown',clientSubmittedAt:null,feedbackState:'unknown',deviceSequence:0,predecessorEventId:null,confidence:{status:'legacy_unknown'},rationale:{cues:{status:'legacy_unknown'},explanation:{status:'legacy_unknown'},verification:{status:'legacy_unknown'}}}
    const value={presentation,initialResponse:initial}
    expect((await store.importLegacy(value)).initialResponse).toEqual(initial)
    await store.importLegacy(value)
    expect(await store.pending()).toHaveLength(2)
    expect((await store.getEvidence(presentation.presentationId))?.events).toEqual([])
    const selectedOnly={...presentation,presentationId:crypto.randomUUID(),coreSessionId:crypto.randomUUID()}
    expect((await store.importLegacy({presentation:selectedOnly,initialResponse:null})).initialResponse).toBeNull()
    expect((await store.getEvidence(selectedOnly.presentationId))?.events).toEqual([])
  })
  it('allocates monotonic device clocks across concurrent transactions and remembers the causal event', async () => {
    const {store}=setup()
    const clocks=await Promise.all(Array.from({length:5},()=>store.reserveClock()))
    expect(clocks.map(c=>c.deviceSequence).sort()).toEqual([1,2,3,4,5])
    expect(new Set(clocks.map(c=>c.deviceId)).size).toBe(1)
    const opening=await opened(store)
    expect((await store.reserveClock()).predecessorEventId).toBe(opening.events[0]!.eventId)
  })
})

export { opened, response, event, setup }
