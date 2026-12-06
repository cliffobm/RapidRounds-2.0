import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { feedbackIdentity } from '@/lib/feedback/server'
import { challengeBatchSchema } from '@/lib/learning/challenge-benchmark-model'
import {
  getArchivedChallenge,
  validateChallengeOperation,
} from '@/lib/learning/challenge-benchmark-catalog'
import {
  challengeBenchmarkEnabled,
  challengeSequenceSchema,
  decodeChallengeCursor,
  encodeChallengeCursor,
  orderChallengeOperations,
  readBoundedChallengeBody,
} from '@/lib/learning/challenge-benchmark-server'

export const dynamic = 'force-dynamic'
const reply = (value: unknown, status = 200) =>
  NextResponse.json(value, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  })
const unavailable = () =>
  reply(
    {
      error:
        'Challenge account storage is unavailable. Your device copy is kept.',
    },
    503
  )
const uuid = z.string().uuid()

export async function POST(request: NextRequest) {
  if (!challengeBenchmarkEnabled()) return reply({ error: 'Not found' }, 404)
  if (
    request.headers.get('origin') !== request.nextUrl.origin ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return reply({ error: 'Save challenge evidence from this app.' }, 403)
  let operations
  try {
    const parsed = challengeBatchSchema.parse(
      await readBoundedChallengeBody(request)
    )
    if (
      parsed.operations.some(
        (operation) => validateChallengeOperation(operation).length
      )
    )
      return reply(
        { error: 'The challenge content or response is invalid.' },
        400
      )
    operations = orderChallengeOperations(parsed.operations)
  } catch {
    return reply({ error: 'The challenge batch could not be validated.' }, 400)
  }
  try {
    const { client, user, status } = await feedbackIdentity()
    if (!client || !user)
      return reply(
        { error: 'Sign in to save your challenge evidence.' },
        status
      )
    if (request.headers.get('x-rr-challenge-owner') !== user.id)
      return reply(
        {
          error:
            'The signed-in account changed. Keep this device evidence in its original account.',
        },
        403
      )
    const result = await client.rpc('rr_challenge_apply_batch', { operations })
    if (result.error) return unavailable()
    const data = result.data
    if (data?.status === 'conflict') {
      // apply_batch rolled back every ordinary write. The audit is a distinct
      // transaction, so a conflicting device's candidate is retained without
      // weakening canonical immutability or partially accepting the batch.
      const audit = await client.rpc('rr_challenge_audit_conflict', {
        operations,
        conflict_operation_ids: data.conflictOperationIds,
      })
      if (audit.error || audit.data?.status !== 'recorded') return unavailable()
      return reply(
        {
          owner: user.id,
          conflicts: audit.data.conflicts,
          watermark: audit.data.watermark,
        },
        409
      )
    }
    if (data?.status !== 'accepted') return unavailable()
    return reply({
      owner: user.id,
      acknowledgments: data.acknowledgments,
      watermark: data.watermark,
    })
  } catch {
    return unavailable()
  }
}

export async function GET(request: NextRequest) {
  if (!challengeBenchmarkEnabled()) return reply({ error: 'Not found' }, 404)
  const query = request.nextUrl.searchParams
  const allowed = ['coreSessionId', 'slot', 'cursor', 'asOf', 'limit']
  if (
    [...query.keys()].some((key) => !allowed.includes(key)) ||
    [...new Set(query.keys())].some((key) => query.getAll(key).length !== 1)
  )
    return reply({ error: 'Invalid challenge history query.' }, 400)
  let coreSessionId: string | null = null
  let cursor: ReturnType<typeof decodeChallengeCursor> | null = null
  let asOf: string | null = null
  let limit = 100
  try {
    if (query.has('coreSessionId')) {
      coreSessionId = uuid.parse(query.get('coreSessionId'))
      if (query.get('slot') !== 'optional_challenge' || query.size !== 2)
        throw Error('Invalid binding query')
    } else {
      if (query.has('slot')) throw Error('Missing core session')
      if (query.has('cursor'))
        cursor = decodeChallengeCursor(query.get('cursor')!)
      if (query.has('asOf')) {
        asOf = challengeSequenceSchema.parse(query.get('asOf'))
        if (cursor && cursor.asOf !== asOf) throw Error('Mismatched watermark')
      }
      if (query.has('limit')) {
        const raw = z
          .string()
          .regex(/^[1-9][0-9]{0,2}$/)
          .parse(query.get('limit'))
        limit = z.number().int().min(1).max(200).parse(Number(raw))
      }
    }
  } catch {
    return reply({ error: 'Invalid challenge history query.' }, 400)
  }
  try {
    const { client, user, status } = await feedbackIdentity()
    if (!client || !user)
      return reply(
        { error: 'Sign in to load your challenge evidence.' },
        status
      )
    const expectedOwner = request.headers.get('x-rr-challenge-owner')
    if (expectedOwner !== null && expectedOwner !== user.id)
      return reply({ error: 'The signed-in account changed.' }, 403)
    const result = coreSessionId
      ? await client.rpc('rr_challenge_read_binding', {
          core_session_id: coreSessionId,
          challenge_slot: 'optional_challenge',
        })
      : await client.rpc('rr_challenge_read_history', {
          cutoff: cursor?.asOf ?? asOf,
          after_sequence: cursor?.afterSequence ?? '0',
          after_id: cursor?.afterId ?? '00000000-0000-0000-0000-000000000000',
          page_limit: limit,
        })
    if (result.error || !result.data) return unavailable()
    const data = result.data
    if (coreSessionId)
      return reply({
        owner: user.id,
        ...data,
        item: data.presentation
          ? getArchivedChallenge(data.presentation)
          : null,
      })
    return reply({
      owner: user.id,
      ...data,
      nextCursor: data.next
        ? encodeChallengeCursor({
            asOf: data.asOf,
            afterSequence: data.next.afterSequence,
            afterId: data.next.afterId,
          })
        : null,
    })
  } catch {
    return unavailable()
  }
}
