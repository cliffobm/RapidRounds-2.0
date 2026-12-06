import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
import {
  archivedChallengeVersions,
  challengeItemTuple,
} from './challenge-benchmark-catalog'
import {
  sha256Canonical,
  type ChallengeOperation,
  type ChallengePresentation,
  type InitialChallengeResponse,
} from './challenge-benchmark-model'

const ownerA = '10000000-0000-4000-8000-000000000001'
const ownerB = '10000000-0000-4000-8000-000000000002'
const device = '20000000-0000-4000-8000-000000000001'
const id = (n: number) =>
  `30000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const item = archivedChallengeVersions[0]!
function presentation(n = 1): ChallengePresentation {
  return {
    ...challengeItemTuple(item),
    schemaVersion: 1,
    presentationId: id(n),
    coreSessionId: id(n + 10000),
    roundId: item.familyId,
    revision: item.bankVersion,
    variantId: 'v01',
    coreMode: 'guided',
    coreRationaleViewed: null,
    context: 'post_core_debrief',
    selectionSource: 'ordinary_bag',
    slot: 'optional_challenge',
    retestOf: null,
    displayedOptionIds: ['0', '1', '2', '3'],
    deviceId: device,
    deviceSequence: n * 10,
    predecessorEventId: null,
    clientOpenedAt: '2026-12-05T10:00:00Z',
    historyBoundary: {
      startedAt: '2026-12-05T10:00:00Z',
      priorExposure: 'unknown',
    },
    historyWatermark: null,
    source: 'native_v1',
  }
}
function opening(n = 1): ChallengeOperation {
  return {
    id: id(n),
    type: 'presentation',
    dependsOn: [],
    payload: presentation(n),
  }
}
function response(n = 1): ChallengeOperation {
  const payload: InitialChallengeResponse = {
    ...challengeItemTuple(item),
    schemaVersion: 1,
    responseId: id(n + 30000),
    presentationId: id(n),
    promptSetVersion: 'rr-reasoning-prompts-1',
    selectedOptionId: '1',
    displayedOptionIds: ['0', '1', '2', '3'],
    rationale: {
      cues: { status: 'captured', value: 'The lower rate appears reassuring.' },
      explanation: { status: 'omitted' },
      verification: { status: 'omitted' },
    },
    confidence: { status: 'captured', value: 80 },
    priorFamiliarity: 'unreported',
    help: 'unknown',
    feedbackState: 'not_available',
    clientSubmittedAt: '2026-12-05T10:01:00Z',
    deviceId: device,
    deviceSequence: n * 10 + 1,
    predecessorEventId: null,
    source: 'native_v1',
  }
  return {
    id: id(n + 30000),
    type: 'response',
    dependsOn: [opening(n).id],
    payload,
  }
}

let db: PGlite
const admin = async () => db.exec('reset role')
async function asOwner(owner = ownerA) {
  await admin()
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [owner])
  await db.query("select set_config('request.jwt.claims','{}',false)")
  await db.exec('set role authenticated')
}
async function rpc(name: string, params: unknown[]) {
  const placeholders = params.map((_, i) => `$${i + 1}`).join(',')
  const result = await db.query<{ result: any }>(
    `select public.${name}(${placeholders}) as result`,
    params
  )
  return result.rows[0]!.result
}
const apply = (operations: unknown[]) =>
  rpc('rr_challenge_apply_batch', [JSON.stringify(operations)])
const binding = () =>
  rpc('rr_challenge_read_binding', [
    presentation().coreSessionId,
    'optional_challenge',
  ])
async function count(table: string) {
  const result = await db.query<{ count: string }>(
    `select count(*)::text as count from public.${table}`
  )
  return Number(result.rows[0]!.count)
}

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`create role anon; create role authenticated;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    grant usage on schema auth to authenticated,anon;
    grant execute on function auth.uid(),auth.jwt() to authenticated,anon;
    create table public.rr_feedback_members(user_id uuid primary key,can_review boolean default false);
    create table public.rr_learning_attempts(user_id uuid not null,id text not null,payload jsonb not null,primary key(user_id,id));
    grant select on public.rr_feedback_members to authenticated;
    insert into auth.users values('${ownerA}'),('${ownerB}');
    insert into public.rr_feedback_members values('${ownerA}',false),('${ownerB}',true);`)
  try {
    await db.exec(
      await readFile(
        'supabase/migrations/20261205154002_challenge_benchmark_capture.sql',
        'utf8'
      )
    )
  } catch (error) {
    throw Error(`Migration rejected: ${(error as Error).message}`)
  }
}, 60000)
beforeEach(async () => {
  await admin()
  await db.exec(`truncate public.rr_challenge_operations,public.rr_challenge_conflicts,public.rr_learning_attempts cascade;
    update rr_benchmark_private.release_state set enabled=true`)
  await asOwner()
})
afterAll(async () => {
  if (db) await db.close()
})

describe('real disposable PostgreSQL challenge ledger', () => {
  it('has an independent disabled release gate, immutable catalog, and no learner write grants', async () => {
    await admin()
    expect(
      (
        await db.query<{ count: string }>(
          'select count(*)::text as count from public.rr_challenge_item_versions'
        )
      ).rows[0]!.count
    ).toBe('20')
    await db.exec('update rr_benchmark_private.release_state set enabled=false')
    await asOwner()
    await expect(apply([opening()])).rejects.toThrow('disabled')
    expect(await count('rr_challenge_operations')).toBe(0)
    await expect(
      db.exec(
        "update public.rr_challenge_item_versions set content_hash=repeat('0',64)"
      )
    ).rejects.toThrow('permission denied')
    for (const table of [
      'rr_challenge_operations',
      'rr_challenge_presentations',
      'rr_challenge_initial_responses',
      'rr_challenge_events',
      'rr_challenge_choice_scores',
      'rr_challenge_ratings',
      'rr_challenge_review_decisions',
    ]) {
      await expect(db.exec(`delete from public.${table}`)).rejects.toThrow(
        'permission denied'
      )
      await expect(
        db.exec(`insert into public.${table} default values`)
      ).rejects.toThrow('permission denied')
    }
  })
  it('persists independently of core completion, returns matching hashes, and replays exactly once', async () => {
    const operations = [opening(), response()]
    const first = await apply(operations)
    expect(first.status).toBe('accepted')
    expect(first.acknowledgments[0].canonicalHash).toBe(
      await sha256Canonical(operations[0])
    )
    const replay = await apply(operations)
    expect(replay).toEqual(first)
    expect(await count('rr_challenge_presentations')).toBe(1)
    expect(await count('rr_challenge_initial_responses')).toBe(1)
    expect(await count('rr_challenge_choice_scores')).toBe(1)
    const saved = await binding()
    expect(saved.initialResponse.selectedOptionId).toBe('1')
    expect(saved.scores[0].interpretation).toBe('incorrect')
    expect(saved.scores[0].clinical_at_response).toBe('pending')
    expect(saved.presentation.historyBoundary.priorExposure).toBe('unknown')
  })
  it('rolls back unrelated ordinary writes on conflict, audits idempotently, then permits unrelated retry', async () => {
    await apply([opening(), response()])
    const beforeAudit = await rpc('rr_challenge_read_history', [
      null,
      '0',
      '00000000-0000-0000-0000-000000000000',
      100,
    ])
    const altered = response() as Extract<
      ChallengeOperation,
      { type: 'response' }
    >
    altered.payload.selectedOptionId = '0'
    const unrelated = opening(2)
    const result = await apply([unrelated, altered])
    expect(result.status).toBe('conflict')
    expect(result.conflictOperationIds).toEqual([altered.id])
    expect(await count('rr_challenge_presentations')).toBe(1)
    expect((await binding()).initialResponse.selectedOptionId).toBe('1')
    const audited = await rpc('rr_challenge_audit_conflict', [
      JSON.stringify([unrelated, altered]),
      JSON.stringify(result.conflictOperationIds),
    ])
    const repeated = await rpc('rr_challenge_audit_conflict', [
      JSON.stringify([unrelated, altered]),
      JSON.stringify(result.conflictOperationIds),
    ])
    expect(audited.conflicts).toEqual(repeated.conflicts)
    expect(await count('rr_challenge_conflicts')).toBe(1)
    const oldSnapshot = await rpc('rr_challenge_read_history', [
      beforeAudit.asOf,
      '0',
      '00000000-0000-0000-0000-000000000000',
      100,
    ])
    expect(oldSnapshot.rows).toHaveLength(2)
    expect(
      oldSnapshot.rows.some((row: any) => row.recordType === 'conflict')
    ).toBe(false)
    const current = await rpc('rr_challenge_read_history', [
      null,
      '0',
      '00000000-0000-0000-0000-000000000000',
      100,
    ])
    expect(
      current.rows.find((row: any) => row.recordType === 'conflict').conflict
        .candidate.payload.selectedOptionId
    ).toBe('0')
    expect(
      current.rows.find((row: any) => row.operation?.type === 'response')
        .choiceScores[0].interpretation
    ).toBe('incorrect')
    await apply([unrelated])
    expect(await count('rr_challenge_presentations')).toBe(2)
    expect(await count('rr_challenge_initial_responses')).toBe(1)
  })
  it('keeps post-feedback practice and conservative feedback availability separate from the frozen initial response', async () => {
    const prompt: ChallengeOperation = {
      id: id(50001),
      type: 'event',
      dependsOn: [opening().id],
      payload: {
        schemaVersion: 1,
        eventId: id(50001),
        presentationId: id(1),
        offerId: null,
        eventType: 'prompt_available',
        payload: {},
        deviceId: device,
        deviceSequence: 11,
        predecessorEventId: null,
        clientOccurredAt: '2026-12-05T10:00:00Z',
      },
    }
    const initial = response() as Extract<
      ChallengeOperation,
      { type: 'response' }
    >
    initial.payload.deviceSequence = 12
    initial.payload.predecessorEventId = prompt.id
    initial.dependsOn.push(prompt.id)
    const feedback: ChallengeOperation = {
      id: id(50002),
      type: 'event',
      dependsOn: [initial.id],
      payload: {
        ...prompt.payload,
        eventId: id(50002),
        eventType: 'feedback_available',
        deviceSequence: 13,
        predecessorEventId: prompt.id,
        clientOccurredAt: '2026-12-05T10:02:00Z',
      },
    }
    await expect(apply([opening(), feedback])).rejects.toThrow()
    expect(await count('rr_challenge_presentations')).toBe(0)
    await apply([opening(), prompt, initial, feedback])
    const practice: ChallengeOperation = {
      id: id(50003),
      type: 'event',
      dependsOn: [feedback.id],
      payload: {
        ...prompt.payload,
        eventId: id(50003),
        eventType: 'practice_response',
        payload: { selectedOptionId: '0' },
        deviceSequence: 14,
        predecessorEventId: feedback.id,
        clientOccurredAt: '2026-12-05T10:03:00Z',
      },
    }
    await apply([practice])
    const restored = await binding()
    expect(restored.initialResponse.selectedOptionId).toBe('1')
    expect(restored.initialResponse.confidence.value).toBe(80)
    expect(restored.events.map((event: any) => event.eventType)).toEqual([
      'prompt_available',
      'feedback_available',
      'practice_response',
    ])
    expect(restored.scores).toHaveLength(1)
    expect(restored.scores[0].interpretation).toBe('incorrect')
  })
  it('accepts deterministic legacy imports with unknown timing and prompt provenance without fabricating exposure events', async () => {
    const p = opening() as Extract<ChallengeOperation, { type: 'presentation' }>
    p.payload = {
      ...p.payload,
      source: 'legacy_checkpoint_import',
      selectionSource: 'legacy_import',
      clientOpenedAt: null,
      deviceSequence: 0,
    }
    const r = response() as Extract<ChallengeOperation, { type: 'response' }>
    r.payload = {
      ...r.payload,
      source: 'legacy_checkpoint_import',
      promptSetVersion: 'legacy-prompts-unknown',
      clientSubmittedAt: null,
      deviceSequence: 0,
      feedbackState: 'unknown',
      rationale: {
        cues: { status: 'legacy_unknown' },
        explanation: { status: 'legacy_unknown' },
        verification: { status: 'legacy_unknown' },
      },
      confidence: { status: 'legacy_unknown' },
    }
    await apply([p, r])
    await apply([p, r])
    expect(await count('rr_challenge_presentations')).toBe(1)
    expect(await count('rr_challenge_initial_responses')).toBe(1)
    expect(await count('rr_challenge_events')).toBe(0)
    const restored = await binding()
    expect(restored.initialResponse.clientSubmittedAt).toBeNull()
    expect(restored.initialResponse.promptSetVersion).toBe(
      'legacy-prompts-unknown'
    )
  })
  it('denies anonymous sessions and uninvited identities at both the RPC and table boundaries', async () => {
    await apply([opening(), response()])
    await db.query("select set_config('request.jwt.claims',$1,false)", [
      JSON.stringify({ is_anonymous: true }),
    ])
    expect(await count('rr_challenge_initial_responses')).toBe(0)
    await expect(binding()).rejects.toThrow('authorization')
    await asOwner('90000000-0000-4000-8000-000000000099')
    expect(await count('rr_challenge_initial_responses')).toBe(0)
    await expect(apply([opening(2)])).rejects.toThrow('authorization')
  })
  it('freezes the original binding when another device draws a different presentation for the same debrief', async () => {
    await apply([opening()])
    const other = opening(2) as Extract<
      ChallengeOperation,
      { type: 'presentation' }
    >
    other.payload.coreSessionId = presentation().coreSessionId
    const result = await apply([other])
    expect(result.status).toBe('conflict')
    expect((await binding()).binding.presentationId).toBe(
      presentation().presentationId
    )
    expect(await count('rr_challenge_presentations')).toBe(1)
  })
  it('rejects forged authority, unknown keys/options, missing dependencies and cross-owner references atomically', async () => {
    for (const operations of [
      [{ ...opening(), owner_id: ownerB }],
      [
        {
          ...opening(),
          payload: { ...presentation(), contentHash: '0'.repeat(64) },
        },
      ],
      [
        opening(),
        {
          ...response(),
          payload: { ...response().payload, selectedOptionId: 'forged' },
        },
      ],
      [response()],
    ])
      await expect(apply(operations)).rejects.toThrow()
    expect(await count('rr_challenge_operations')).toBe(0)
    await apply([opening(), response()])
    await asOwner(ownerB)
    expect(await count('rr_challenge_operations')).toBe(0)
    expect((await binding()).binding).toBeNull()
    await expect(apply([response()])).rejects.toThrow()
    expect(await count('rr_challenge_initial_responses')).toBe(0)
  })
  it('rejects null direct-RPC metadata and incomplete captured values before retaining any ordinary records', async () => {
    const initial = response() as Extract<
      ChallengeOperation,
      { type: 'response' }
    >
    for (const operations of [
      [{ ...opening(), payload: { ...presentation(), source: null } }],
      [{ ...opening(), payload: { ...presentation(), historyBoundary: null } }],
      [
        opening(),
        { ...initial, payload: { ...initial.payload, priorFamiliarity: null } },
      ],
      [
        opening(),
        {
          ...initial,
          payload: { ...initial.payload, confidence: { status: 'captured' } },
        },
      ],
      [
        opening(),
        {
          ...initial,
          payload: {
            ...initial.payload,
            rationale: {
              cues: { status: null },
              explanation: { status: 'omitted' },
              verification: { status: 'omitted' },
            },
          },
        },
      ],
    ])
      await expect(apply(operations)).rejects.toThrow()
    expect(await count('rr_challenge_operations')).toBe(0)
  })
  it('reconciles a soft core parent only within its owner and exposes missing or mismatched context', async () => {
    await apply([opening(), response()])
    expect((await binding()).parentProvenance).toBe('awaiting_core')
    await admin()
    await db.query('insert into public.rr_learning_attempts values($1,$2,$3)', [
      ownerB,
      'rapid-round:' + presentation().coreSessionId,
      JSON.stringify({
        contentId: item.familyId,
        revision: item.bankVersion,
        variantId: 'v01',
      }),
    ])
    await asOwner()
    expect((await binding()).parentProvenance).toBe('awaiting_core')
    await admin()
    await db.query('insert into public.rr_learning_attempts values($1,$2,$3)', [
      ownerA,
      'rapid-round:' + presentation().coreSessionId,
      JSON.stringify({
        contentId: 'different-context',
        revision: item.bankVersion,
        variantId: 'v01',
      }),
    ])
    await asOwner()
    expect((await binding()).parentProvenance).toBe('context_mismatch')
    await admin()
    await db.query(
      'update public.rr_learning_attempts set payload=$1 where user_id=$2',
      [
        JSON.stringify({
          contentId: item.familyId,
          revision: item.bankVersion,
          variantId: 'v01',
        }),
        ownerA,
      ]
    )
    await asOwner()
    expect((await binding()).parentProvenance).toBe('context_matches')
  })
  it('returns complete watermark-bounded keyset pages beyond both former cache limits', async () => {
    await apply([opening(), response()])
    const extras = Array.from({ length: 205 }, (_, i) => opening(i + 2))
    for (let index = 0; index < extras.length; index += 100)
      await apply(extras.slice(index, index + 100))
    const first = await rpc('rr_challenge_read_history', [
      null,
      '0',
      '00000000-0000-0000-0000-000000000000',
      100,
    ])
    expect(first.rows).toHaveLength(100)
    expect(first.historyComplete).toBe(false)
    await apply([opening(500)])
    const seen = [...first.rows]
    let next = first.next
    while (next) {
      const page = await rpc('rr_challenge_read_history', [
        first.asOf,
        next.afterSequence,
        next.afterId,
        100,
      ])
      seen.push(...page.rows)
      next = page.next
    }
    expect(seen).toHaveLength(207)
    expect(new Set(seen.map((row: any) => row.operation.id)).size).toBe(207)
    expect(seen.some((row: any) => row.operation.id === opening(500).id)).toBe(
      false
    )
    expect((await binding()).initialResponse.selectedOptionId).toBe('1')
  })
  it('classifies an unanswered earlier opening as repeat across patient variants using the same device clock', async () => {
    await apply([opening()])
    expect((await binding()).exposure).toMatchObject({
      exactItemExposure: 'unknown',
      strictFirstEligible: false,
    })
    const later = opening(2) as Extract<
      ChallengeOperation,
      { type: 'presentation' }
    >
    later.payload.variantId = 'v02'
    await apply([later])
    const restored = await rpc('rr_challenge_read_binding', [
      later.payload.coreSessionId,
      'optional_challenge',
    ])
    expect(restored.initialResponse).toBeNull()
    expect(restored.exposure).toEqual({
      exactItemExposure: 'repeat',
      strictFirstEligible: false,
      reasonCodes: ['causally_prior_item_exposure'],
    })
    expect((await binding()).exposure.exactItemExposure).toBe('unknown')
  })
  it('retains both independent offline openings as ambiguous without using first server arrival or wall clocks', async () => {
    await apply([opening()])
    const independent = opening(2) as Extract<
      ChallengeOperation,
      { type: 'presentation' }
    >
    independent.payload.deviceId = '20000000-0000-4000-8000-000000000099'
    independent.payload.clientOpenedAt = '2020-01-01T00:00:00Z'
    await apply([independent])
    const second = await rpc('rr_challenge_read_binding', [
      independent.payload.coreSessionId,
      'optional_challenge',
    ])
    for (const restored of [await binding(), second]) {
      expect(restored.exposure.exactItemExposure).toBe('ambiguous')
      expect(restored.exposure.strictFirstEligible).toBe(false)
      expect(restored.exposure.reasonCodes).toContain(
        'independent_exposure_order_unresolved'
      )
    }
  })
  it('uses a causally prior server watermark and ignores an impossible future receipt claim', async () => {
    const first = await apply([opening()])
    const later = opening(2) as Extract<
      ChallengeOperation,
      { type: 'presentation' }
    >
    later.payload.deviceId = '20000000-0000-4000-8000-000000000099'
    later.payload.historyWatermark = first.watermark
    await apply([later])
    expect(
      (
        await rpc('rr_challenge_read_binding', [
          later.payload.coreSessionId,
          'optional_challenge',
        ])
      ).exposure.exactItemExposure
    ).toBe('repeat')
    expect((await binding()).exposure.exactItemExposure).toBe('unknown')
    const impossible = opening(3) as Extract<
      ChallengeOperation,
      { type: 'presentation' }
    >
    impossible.payload.deviceId = '20000000-0000-4000-8000-000000000098'
    impossible.payload.historyWatermark =
      '9999999999999999999999999999999999999999'
    await apply([impossible])
    expect(
      (
        await rpc('rr_challenge_read_binding', [
          impossible.payload.coreSessionId,
          'optional_challenge',
        ])
      ).exposure.exactItemExposure
    ).toBe('ambiguous')
  })
})
