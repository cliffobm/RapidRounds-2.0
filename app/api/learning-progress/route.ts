import { NextRequest, NextResponse } from 'next/server'
import { learningIdentity } from '@/lib/learning/server'
import { cloudWriteSchema } from '@/lib/learning/cloud-contract'
export const dynamic = 'force-dynamic'
const headers = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
}
const reply = (value: unknown, status = 200) =>
  NextResponse.json(value, { status, headers })
export async function GET(request: NextRequest) {
  try {
    const { client, user, status } = await learningIdentity()
    if (!client || !user)
      return reply({ error: 'Sign in to load your learning history.' }, status)
    const attemptId = request.nextUrl.searchParams.get('attempt')
    if (attemptId !== null) {
      if (!/^rapid-round:[0-9a-f-]{36}$/i.test(attemptId))
        return reply({ error: 'Invalid attempt reference.' }, 400)
      const result = await client
        .from('rr_learning_attempts')
        .select('payload')
        .eq('user_id', user.id)
        .eq('id', attemptId)
        .maybeSingle()
      if (result.error)
        return reply(
          { error: 'This completed attempt is temporarily unavailable.' },
          503
        )
      if (!result.data)
        return reply(
          { error: 'That completed attempt is not available in this account.' },
          404
        )
      return reply({ owner: user.id, attempt: result.data.payload })
    }
    const pageText = request.nextUrl.searchParams.get('page') ?? '0'
    if (!/^\d{1,5}$/.test(pageText))
      return reply({ error: 'Invalid history page.' }, 400)
    const page = Number(pageText)
    const [attempts, records, summary] = await Promise.all([
      client
        .from('rr_learning_attempts')
        .select('payload')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(page * 200, page * 200 + 199),
      page === 0
        ? client
            .from('rr_learning_records')
            .select('storage_key,payload,version,updated_at')
            .eq('user_id', user.id)
            .limit(500)
        : Promise.resolve({ data: [], error: null }),
      client.rpc('rr_learning_summary'),
    ])
    if (attempts.error || records.error || summary.error)
      return reply(
        {
          error:
            'Account progress is temporarily unavailable. Your device copy is kept.',
        },
        503
      )
    return reply({
      owner: user.id,
      attempts: (attempts.data ?? []).map((a) => a.payload),
      records: (records.data ?? []).map((r) => ({
        key: r.storage_key,
        value: r.payload,
        version: r.version,
        updatedAt: r.updated_at,
      })),
      summary: summary.data,
      hasMore: attempts.data?.length === 200,
    })
  } catch {
    return reply(
      {
        error:
          'Account progress is temporarily unavailable. Your device copy is kept.',
      },
      503
    )
  }
}
export async function POST(request: NextRequest) {
  if (
    request.headers.get('origin') !== request.nextUrl.origin ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return reply({ error: 'Save progress from this app.' }, 403)
  try {
    const { client, user, status } = await learningIdentity()
    if (!client || !user)
      return reply({ error: 'Sign in to save your learning history.' }, status)
    const raw = await request.text()
    if (
      !request.headers.get('content-type')?.startsWith('application/json') ||
      raw.length > 900000
    )
      return reply({ error: 'Progress request is too large.' }, 400)
    let input: unknown
    try {
      input = JSON.parse(raw)
    } catch {
      return reply({ error: 'Invalid progress request.' }, 400)
    }
    if (!input || typeof input !== 'object' || Array.isArray(input) ||
      (input as { expectedOwner?: unknown }).expectedOwner !== user.id)
      return reply({ error: 'Your account changed. Retry from your current account.' }, 409)
    const { expectedOwner: _expectedOwner, ...payload } = input as Record<string, unknown>
    const parsed = cloudWriteSchema.safeParse(payload)
    if (!parsed.success)
      return reply(
        { error: 'The learning record could not be validated.' },
        400
      )
    let canonicalAttempts: unknown[] = []
    if (parsed.data.attempts.length) {
      const rows = parsed.data.attempts.map((a) => ({
        user_id: user.id,
        id: a.id,
        kind: a.kind,
        content_id: a.contentId,
        revision: a.revision,
        payload: a,
      }))
      const result = await client
        .from('rr_learning_attempts')
        .upsert(rows, { onConflict: 'user_id,id', ignoreDuplicates: true })
      if (result.error)
        return reply(
          { error: 'Your completed attempts could not be saved yet.' },
          503
        )
      const canonical = await client
        .from('rr_learning_attempts')
        .select('payload')
        .eq('user_id', user.id)
        .in(
          'id',
          parsed.data.attempts.map((a) => a.id)
        )
      if (canonical.error)
        return reply(
          { error: 'The saved first responses could not be verified yet.' },
          503
        )
      canonicalAttempts = (canonical.data ?? []).map((a) => a.payload)
    }
    const saved: { key: string; version: number }[] = [],
      conflicts: unknown[] = []
    for (const record of parsed.data.records) {
      if (record.version === 0) {
        const result = await client
          .from('rr_learning_records')
          .insert({
            user_id: user.id,
            storage_key: record.key,
            payload: record.value,
          })
          .select('version')
          .single()
        if (!result.error) {
          saved.push({ key: record.key, version: result.data.version })
          continue
        }
        if (result.error.code !== '23505')
          return reply(
            { error: 'Your round checkpoint could not be saved yet.' },
            503
          )
      } else {
        const result = await client
          .from('rr_learning_records')
          .update({ payload: record.value, version: record.version + 1 })
          .eq('user_id', user.id)
          .eq('storage_key', record.key)
          .eq('version', record.version)
          .select('version')
          .maybeSingle()
        if (result.error)
          return reply(
            { error: 'Your round checkpoint could not be saved yet.' },
            503
          )
        if (result.data) {
          saved.push({ key: record.key, version: result.data.version })
          continue
        }
      }
      const current = await client
        .from('rr_learning_records')
        .select('storage_key,payload,version')
        .eq('user_id', user.id)
        .eq('storage_key', record.key)
        .maybeSingle()
      if (current.error)
        return reply(
          { error: 'The current account checkpoint is unavailable.' },
          503
        )
      if (current.data)
        conflicts.push({
          key: record.key,
          value: current.data.payload,
          version: current.data.version,
        })
    }
    const summary = await client.rpc('rr_learning_summary')
    return reply({
      owner: user.id,
      saved,
      conflicts,
      attempts: canonicalAttempts,
      ...(!summary.error ? { summary: summary.data } : {}),
    })
  } catch {
    return reply(
      {
        error:
          'Your progress is kept on this device. Account saving will retry.',
      },
      503
    )
  }
}
