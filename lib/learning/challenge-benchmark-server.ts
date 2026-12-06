import { z } from 'zod'
import type { ChallengeOperation } from './challenge-benchmark-model'

export const benchmarkRequestLimit = 256 * 1024
export const challengeBenchmarkEnabled = () =>
  process.env.NEXT_PUBLIC_RR_CHALLENGE_BENCHMARK === 'true' &&
  process.env.RR_CHALLENGE_BENCHMARK === 'true'

// External dependencies may already be in the account ledger. Dependencies in
// this batch must precede their consumer; cycles cannot partially write.
export function orderChallengeOperations(operations: ChallengeOperation[]) {
  const pending = new Map(
    operations.map((operation) => [operation.id, operation])
  )
  if (pending.size !== operations.length) throw Error('Duplicate operation ID')
  const ordered: ChallengeOperation[] = []
  while (pending.size) {
    let advanced = false
    for (const [id, operation] of pending) {
      if (operation.dependsOn.some((dependency) => pending.has(dependency)))
        continue
      pending.delete(id)
      ordered.push(operation)
      advanced = true
    }
    if (!advanced) throw Error('Cyclic operation dependencies')
  }
  return ordered
}

const sequence = z
  .string()
  .regex(/^(0|[1-9][0-9]{0,18})$/)
  .refine((value) => BigInt(value) <= 9223372036854775807n)
export const challengeSequenceSchema = sequence
const cursorSchema = z
  .object({
    asOf: sequence,
    afterSequence: sequence,
    afterId: z.string().uuid(),
  })
  .strict()
export type ChallengeCursor = z.infer<typeof cursorSchema>
export function encodeChallengeCursor(cursor: ChallengeCursor) {
  return Buffer.from(JSON.stringify(cursor), 'utf8').toString('base64url')
}
export function decodeChallengeCursor(text: string) {
  if (text.length > 600 || !/^[a-zA-Z0-9_-]+$/.test(text))
    throw Error('Invalid history cursor')
  return cursorSchema.parse(
    JSON.parse(Buffer.from(text, 'base64url').toString('utf8'))
  )
}

export async function readBoundedChallengeBody(request: Request) {
  const declared = request.headers.get('content-length')
  if (
    declared &&
    (!/^\d+$/.test(declared) || Number(declared) > benchmarkRequestLimit)
  )
    throw Error('Request exceeds the challenge batch limit')
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    throw Error('JSON content type required')
  if (!request.body) throw Error('Missing request body')
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > benchmarkRequestLimit) {
        await reader.cancel()
        throw Error('Request exceeds the challenge batch limit')
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  ) as unknown
}
