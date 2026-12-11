import { NextRequest, NextResponse } from 'next/server'
import { learningIdentity } from '@/lib/learning/server'
import { reviewLearningSyncEnabled } from '@/lib/learning/review-cloud-flags'
import {
  cloudReviewRecordSchema, reviewEnvelopeOwnedBy, reviewSnapshot,
  reviewWriteSchema, reviewWriteResponseSchema,
} from '@/lib/learning/review-cloud-contract'
import { getRemediationPack } from '@/lib/learning/remediation-packs'
import { readRemediationSession } from '@/lib/learning/remediation-pathway'
export const dynamic = 'force-dynamic'
const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' }
const reply = (value: unknown, status = 200) => NextResponse.json(value, { status, headers })
export async function GET() {
  if (!reviewLearningSyncEnabled()) return reply({ error: 'Review cloud saving is unavailable.' }, 503)
  try {
    const { client, user, status } = await learningIdentity()
    if (!client || !user) return reply({ error: 'Sign in with enabled learning access.' }, status)
    const result = await client.from('rr_learning_reviews')
      .select('pack_id,envelope,version').eq('user_id', user.id).limit(3)
    if (result.error) throw Error()
    const reviews = (result.data ?? []).map((row) =>
      cloudReviewRecordSchema.parse({ packId: row.pack_id, envelope: row.envelope, version: row.version }))
    return reply({ owner: user.id, reviews })
  } catch { return reply({ error: 'Saved reviews are unavailable. Your browser copy is kept.' }, 503) }
}
export async function POST(request: NextRequest) {
  if (request.headers.get('origin') !== request.nextUrl.origin ||
    request.headers.get('sec-fetch-site') === 'cross-site')
    return reply({ error: 'Save reviews from this app.' }, 403)
  if (!reviewLearningSyncEnabled()) return reply({ error: 'Review cloud saving is unavailable.' }, 503)
  try {
    const { client, user, status } = await learningIdentity()
    if (!client || !user) return reply({ error: 'Sign in with enabled learning access.' }, status)
    const raw = await request.text()
    if (!request.headers.get('content-type')?.startsWith('application/json') || raw.length > 300_000)
      return reply({ error: 'This review request exceeds its bounds.' }, 400)
    let value: unknown
    try { value = JSON.parse(raw) } catch { return reply({ error: 'Invalid review request.' }, 400) }
    const parsed = reviewWriteSchema.safeParse(value)
    if (!parsed.success) return reply({ error: 'This review record could not be validated.' }, 400)
    const input = parsed.data
    if (input.expectedOwner !== user.id)
      return reply({ error: 'Your account changed. Retry from your current account.' }, 409)
    if (!reviewEnvelopeOwnedBy(input.envelope, user.id))
      return reply({ error: 'This review belongs to a different account or is unreadable.' }, 400)
    const snapshot = reviewSnapshot(input.envelope.activeRaw)!
    const pack = getRemediationPack(input.packId)
    // Current sessions must meet their real content schema. Older versions are
    // transported only as historical snapshots, never interpreted using new keys.
    if (snapshot.revision === pack.revision &&
      !readRemediationSession(input.packId, input.envelope.activeRaw))
      return reply({ error: 'This review does not match its content version.' }, 400)
    if (input.action === 'recover' &&
      (snapshot.revision !== pack.revision || snapshot.answers.length !== 0))
      return reply({ error: 'Recovery must start an empty current review.' }, 400)
    const result = await client.rpc('rr_learning_review_apply', {
      expected_owner: user.id, operation_id: input.operationId, pack_id: input.packId,
      expected_version: input.version, candidate: input.envelope, requested_action: input.action,
    })
    if (result.error) {
      const code = result.error.code
      return reply({ error: code === '22023'
        ? 'This review update is invalid; your saved work is kept.'
        : 'Your review is kept on this browser. Account saving will retry.' },
      code === '22023' ? 400 : code === '42501' ? 403 : 503)
    }
    const response = reviewWriteResponseSchema.safeParse(result.data)
    if (!response.success || response.data.owner !== user.id) throw Error()
    return reply(response.data)
  } catch { return reply({ error: 'Your review is kept on this browser. Account saving will retry.' }, 503) }
}
