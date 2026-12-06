import { sha256Canonical, type ChallengeOperation } from './challenge-benchmark-model'
import {
  ChallengeBenchmarkStore,
  topologicalOperations,
  type ChallengeReceipt,
} from './challenge-benchmark-store'

export type ChallengeSyncResult = {
  state: 'saved' | 'pending' | 'conflict' | 'cancelled' | 'offline'
  acknowledged: number
  notice?: string
}
export type ChallengeSyncOptions = {
  activeOwner: () => string | null
  fetch?: typeof fetch
  signal?: AbortSignal
}
const MAX_BYTES = 256 * 1024
function nextBatch(operations: ChallengeOperation[]) {
  const batch: ChallengeOperation[] = []
  for (const operation of topologicalOperations(operations)) {
    if (batch.length === 100) break
    const bytes = new TextEncoder().encode(JSON.stringify({ operations: [...batch, operation] })).byteLength
    if (bytes > MAX_BYTES) {
      if (!batch.length) throw Error('This challenge record exceeds the sync request limit')
      break
    }
    batch.push(operation)
  }
  return batch
}
export async function flushChallengeOutbox(
  store: ChallengeBenchmarkStore,
  options: ChallengeSyncOptions
): Promise<ChallengeSyncResult> {
  let acknowledged = 0
  const active = () => !options.signal?.aborted && options.activeOwner() === store.owner
  const fetcher = options.fetch ?? globalThis.fetch
  try {
    // Bound one interval's network work. A large journal resumes on the next
    // interval without changing operation IDs or dropping pending evidence.
    for (let requestCount = 0; requestCount < 20; requestCount++) {
      if (!active()) return { state: 'cancelled', acknowledged }
      const pending = await store.pending()
      if (!active()) return { state: 'cancelled', acknowledged }
      if (!pending.length) {
        const conflicts = await store.conflicts()
        return { state: conflicts.length ? 'conflict' : 'saved', acknowledged }
      }
      const operations = nextBatch(pending)
      if (!active()) return { state: 'cancelled', acknowledged }
      const response = await fetcher('/api/challenge-benchmark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-RR-Challenge-Owner': store.owner },
        body: JSON.stringify({ operations }),
        cache: 'no-store',
        ...(options.signal ? { signal: options.signal } : {}),
      })
      if (!active()) return { state: 'cancelled', acknowledged }
      const data: unknown = await response.json()
      if (!active()) return { state: 'cancelled', acknowledged }
      if (!data || typeof data !== 'object') throw Error('Account saving returned an invalid response')
      const result = data as Record<string, unknown>
      if (result.owner !== store.owner) throw Error('The account acknowledgment belongs to another owner')
      if (response.status === 409) {
        if (!Array.isArray(result.conflicts) || !result.conflicts.length) throw Error('The account conflict could not be verified')
        const sentIds = new Set(operations.map((operation) => operation.id))
        for (const value of result.conflicts) {
          const conflict = value as { operationIds?: unknown; conflictId?: unknown; canonical?: unknown }
          if (
            !Array.isArray(conflict.operationIds) || !conflict.operationIds.length ||
            !conflict.operationIds.every((id) => typeof id === 'string' && sentIds.has(id)) ||
            typeof conflict.conflictId !== 'string' || !conflict.conflictId
          ) throw Error('The account conflict did not identify the submitted operations')
          if (!active()) return { state: 'cancelled', acknowledged }
          await store.quarantine(conflict.operationIds as string[], conflict.conflictId,
            (conflict.canonical ?? null) as ChallengeOperation | null)
        }
        // The server rolled back every ordinary write in this batch. Do not
        // acknowledge unrelated operations; retry them with their original IDs.
        continue
      }
      if (!response.ok) throw Error('Account saving is unavailable. Your device copy is kept.')
      if (!Array.isArray(result.acknowledgments) || result.acknowledgments.length !== operations.length || typeof result.watermark !== 'string' || !/^\d+$/.test(result.watermark)) {
        throw Error('The complete account acknowledgment could not be verified')
      }
      const receipts = result.acknowledgments as ChallengeReceipt[]
      const byId = new Map(operations.map((operation) => [operation.id, operation]))
      const seen = new Set<string>()
      for (const receipt of receipts) {
        const operation = byId.get(receipt.operationId)
        if (!operation || seen.has(receipt.operationId) || !/^\d+$/.test(receipt.serverSequence) || receipt.canonicalHash !== await sha256Canonical(operation)) {
          throw Error('The account acknowledgment did not match the saved evidence')
        }
        seen.add(receipt.operationId)
      }
      if (!active()) return { state: 'cancelled', acknowledged }
      await store.acknowledge(receipts, result.watermark)
      acknowledged += receipts.length
    }
    return { state: 'pending', acknowledged }
  } catch (error) {
    if (!active()) return { state: 'cancelled', acknowledged }
    return {
      state: 'offline', acknowledged,
      notice: error instanceof Error ? error.message : 'Account saving is unavailable. Your device copy is kept.',
    }
  }
}
