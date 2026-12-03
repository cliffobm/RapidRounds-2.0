import { NextRequest, NextResponse } from 'next/server'
import { feedbackIdentity } from '@/lib/feedback/server'
import { contentReviewSchema } from '@/lib/feedback/content-review'
import {
  getRapidRound,
  roundReviewReference,
} from '@/lib/learning/rapid-rounds'
export const dynamic = 'force-dynamic'
const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  })
export async function GET(request: NextRequest) {
  try {
    const identity = await feedbackIdentity()
    if (!identity.client)
      return reply(
        { error: 'Sign in to view clinical review records.' },
        identity.status
      )
    let query = identity.client
      .from('rr_content_reviews')
      .select(
        'id,round_id,revision,verdict,reviewer_name,credentials,note,created_at'
      )
      .order('created_at', { ascending: false })
    const round = request.nextUrl.searchParams.get('round'),
      revision = request.nextUrl.searchParams.get('revision')
    if (round) query = query.eq('round_id', round)
    if (revision) query = query.eq('revision', revision)
    const result = await query.limit(200)
    if (result.error)
      return reply({ error: 'Clinical review records are unavailable.' }, 503)
    return reply({ reviews: result.data ?? [], reviewer: identity.reviewer })
  } catch {
    return reply({ error: 'Clinical review records are unavailable.' }, 503)
  }
}
export async function POST(request: NextRequest) {
  if (
    request.headers.get('origin') !== request.nextUrl.origin ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return reply({ error: 'Record a review from this app.' }, 403)
  try {
    const identity = await feedbackIdentity()
    if (!identity.client || !identity.user)
      return reply(
        { error: 'Sign in to record a clinical review.' },
        identity.status
      )
    if (!identity.reviewer)
      return reply(
        { error: 'Clinical review requires reviewer membership.' },
        403
      )
    const raw = await request.text()
    if (
      !request.headers.get('content-type')?.startsWith('application/json') ||
      raw.length > 16000
    )
      return reply({ error: 'Send a review within the size limit.' }, 400)
    let input: unknown
    try {
      input = JSON.parse(raw)
    } catch {
      return reply({ error: 'Check the review details.' }, 400)
    }
    const parsed = contentReviewSchema.safeParse(input)
    if (
      !parsed.success ||
      !getRapidRound(parsed.data.roundId, parsed.data.revision)
    )
      return reply(
        {
          error:
            'Choose an available round revision, identify yourself and complete the review checks.',
        },
        400
      )
    const v = parsed.data
    const inspected = getRapidRound(v.roundId, v.revision)!
    const result = await identity.client
      .from('rr_content_reviews')
      .insert({
        round_id: roundReviewReference(
          inspected.id,
          v.revision,
          inspected.variantId
        ),
        revision: v.revision,
        verdict: v.verdict,
        reviewer_id: identity.user.id,
        reviewer_name: v.reviewerName,
        credentials: v.credentials,
        note: v.note,
        checks: v.checks,
      })
      .select('id')
      .single()
    if (result.error)
      return reply({ error: 'The clinical review could not be recorded.' }, 503)
    return reply({ review: result.data }, 201)
  } catch {
    return reply({ error: 'The clinical review could not be recorded.' }, 503)
  }
}
