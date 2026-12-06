import { webcrypto } from 'node:crypto'
import { IDBFactory } from 'fake-indexeddb'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { challengeItemTuple, getCurrentChallengeVersion } from './challenge-benchmark-catalog'
import { sha256Canonical, type ChallengeEvent, type ChallengeOperation, type ChallengePresentation } from './challenge-benchmark-model'
import { ChallengeBenchmarkStore } from './challenge-benchmark-store'
import { flushChallengeOutbox } from './challenge-benchmark-sync'

beforeAll(()=>vi.stubGlobal('crypto',webcrypto))
function setup(){
 const owner=crypto.randomUUID(),store=new ChallengeBenchmarkStore(owner,{indexedDB:new IDBFactory(),databaseName:crypto.randomUUID()})
 return {owner,store}
}
async function open(store:ChallengeBenchmarkStore){
 const item=getCurrentChallengeVersion('challenge:breathing-gas-trend')!
 const presentation:ChallengePresentation={
  ...challengeItemTuple(item),schemaVersion:1,presentationId:crypto.randomUUID(),coreSessionId:crypto.randomUUID(),roundId:item.familyId,
  revision:item.bankVersion,variantId:'v01',coreMode:'guided',coreRationaleViewed:null,context:'post_core_debrief',selectionSource:'ordinary_bag',
  slot:'optional_challenge',retestOf:null,displayedOptionIds:['0','1','2','3'],...await store.reserveClock(),clientOpenedAt:new Date().toISOString(),
  historyBoundary:await store.historyBoundary(),historyWatermark:null,source:'native_v1',
 }
 const prompt:ChallengeEvent={schemaVersion:1,eventId:crypto.randomUUID(),presentationId:presentation.presentationId,offerId:null,eventType:'prompt_available',payload:{},...await store.reserveClock(),clientOccurredAt:new Date().toISOString()}
 return store.openPresentation(presentation,prompt)
}
async function success(owner:string, operations:ChallengeOperation[]){
 return Response.json({owner,acknowledgments:await Promise.all(operations.map(async(operation,i)=>({operationId:operation.id,canonicalHash:await sha256Canonical(operation),serverSequence:String(i+1)}))),watermark:String(operations.length)})
}
describe('independent challenge synchronization',()=>{
 it('AUTO-11 retries a lost server response with the original operation IDs',async()=>{
  const {owner,store}=setup();await open(store)
  const original=await store.pending(),canonical=new Map<string,ChallengeOperation>()
  let calls=0,firstBatch:ChallengeOperation[]=[]
  const fetcher=vi.fn(async(_input:RequestInfo|URL,init?:RequestInit)=>{
   expect(new Headers(init?.headers).get('X-RR-Challenge-Owner')).toBe(owner)
   const operations:ChallengeOperation[]=JSON.parse(String(init?.body)).operations
   operations.forEach(op=>canonical.set(op.id,op));calls++
   if(calls===1){firstBatch=operations;throw Error('Connection closed after commit')}
   expect(operations).toEqual(firstBatch)
   return success(owner,operations)
  }) as unknown as typeof fetch
  expect((await flushChallengeOutbox(store,{activeOwner:()=>owner,fetch:fetcher})).state).toBe('offline')
  expect(await store.pending()).toEqual(original)
  expect((await flushChallengeOutbox(store,{activeOwner:()=>owner,fetch:fetcher})).state).toBe('saved')
  expect(canonical.size).toBe(original.length)
  expect(await store.pending()).toEqual([])
 })
 it('AUTO-35 quarantines conflict dependents and retries unrelated evidence after the rolled-back batch',async()=>{
  const {owner,store}=setup();const opened=await open(store)
  const offer:ChallengeEvent={schemaVersion:1,eventId:crypto.randomUUID(),presentationId:null,offerId:crypto.randomUUID(),eventType:'offer',payload:{},...await store.reserveClock(),predecessorEventId:null,clientOccurredAt:new Date().toISOString()}
  await store.appendEvent(offer)
  const original=await store.pending();let calls=0
  const fetcher=vi.fn(async(_input:RequestInfo|URL,init?:RequestInit)=>{
   const operations:ChallengeOperation[]=JSON.parse(String(init?.body)).operations;calls++
   if(calls===1)return Response.json({owner,conflicts:[{operationIds:[opened.presentation.presentationId],conflictId:crypto.randomUUID(),canonical:null}],watermark:'0'},{status:409})
   expect(operations.map(op=>op.id)).toEqual([offer.eventId])
   expect(operations[0]).toEqual(original.find(op=>op.id===offer.eventId))
   return success(owner,operations)
  }) as unknown as typeof fetch
  const result=await flushChallengeOutbox(store,{activeOwner:()=>owner,fetch:fetcher})
  expect(result).toEqual({state:'conflict',acknowledged:1})
  expect(await store.pending()).toEqual([])
  expect(await store.conflicts()).toHaveLength(2)
  expect(await store.status(opened.presentation.presentationId)).toBe('conflict')
  expect(fetcher).toHaveBeenCalledTimes(2)
 })
 it('AUTO-15 will not flush or accept an in-flight receipt after the authenticated account changes',async()=>{
  const {owner,store}=setup();await open(store)
  let active:string|null=owner,release!:(value:Response)=>void
  const fetcher=vi.fn(()=>new Promise<Response>(resolve=>{release=resolve})) as unknown as typeof fetch
  const flushing=flushChallengeOutbox(store,{activeOwner:()=>active,fetch:fetcher})
  await vi.waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(1))
  active=crypto.randomUUID();release(await success(owner,await store.pending()))
  expect((await flushing).state).toBe('cancelled')
  expect(await store.pending()).toHaveLength(2)
  expect((await flushChallengeOutbox(store,{activeOwner:()=>active,fetch:fetcher})).state).toBe('cancelled')
  expect(fetcher).toHaveBeenCalledTimes(1)
 })
 it('AUTO-16 rejects forged hashes or a mismatched receipt owner without acknowledging local evidence',async()=>{
  const {owner,store}=setup();await open(store)
  const fetcher=vi.fn(async()=>Response.json({owner:crypto.randomUUID(),acknowledgments:[],watermark:'2'})) as unknown as typeof fetch
  expect((await flushChallengeOutbox(store,{activeOwner:()=>owner,fetch:fetcher})).state).toBe('offline')
  expect(await store.pending()).toHaveLength(2)
  const badHash=vi.fn(async()=>Response.json({owner,acknowledgments:(await store.pending()).map(op=>({operationId:op.id,canonicalHash:'0'.repeat(64),serverSequence:'1'})),watermark:'2'})) as unknown as typeof fetch
  expect((await flushChallengeOutbox(store,{activeOwner:()=>owner,fetch:badHash})).state).toBe('offline')
  expect(await store.pending()).toHaveLength(2)
 })
 it('bounds batches by UTF-8 bytes and operation count rather than JavaScript character length',async()=>{
  const {owner,store}=setup();const evidence=await open(store)
  for(let i=0;i<80;i++)await store.appendEvent({schemaVersion:1,eventId:crypto.randomUUID(),presentationId:evidence.presentation.presentationId,offerId:null,eventType:'reflection',payload:{reflection:'界'.repeat(1200)},...await store.reserveClock(),clientOccurredAt:new Date().toISOString()})
  let batches=0,total=0
  const fetcher=vi.fn(async(_input:RequestInfo|URL,init?:RequestInit)=>{
   const body=String(init?.body),operations:ChallengeOperation[]=JSON.parse(body).operations
   expect(new TextEncoder().encode(body).byteLength).toBeLessThanOrEqual(256*1024)
   expect(operations.length).toBeLessThanOrEqual(100)
   batches++;total+=operations.length
   return success(owner,operations)
  }) as unknown as typeof fetch
  expect((await flushChallengeOutbox(store,{activeOwner:()=>owner,fetch:fetcher})).state).toBe('saved')
  expect(batches).toBeGreaterThan(1);expect(total).toBe(82)
 })
})
