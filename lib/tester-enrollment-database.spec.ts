import { PGlite } from '@electric-sql/pglite'
import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { beforeAll, beforeEach, afterAll, describe, it, expect } from 'vitest'
let db: PGlite
const manual = Array.from(
  { length: 6 },
  (_, n) => '10000000-0000-4000-8000-' + String(n + 1).padStart(12, '0')
)
const learner = '10000000-0000-4000-8000-000000000007'
const other = '10000000-0000-4000-8000-000000000008'
const email = 'learner@example.edu',
  cohort = 'pilot'
const rawTicket = 'a'.repeat(64),
  hash = createHash('sha256').update(rawTicket).digest('hex')
let originalManual: unknown[]
async function invitationHistory() {
  return (await readdir('supabase/migrations'))
    .filter(
      (name) =>
        name.endsWith('_invitation_enrollment.sql') ||
        name.endsWith('_invitation_expiry_anchor.sql')
    )
    .sort()
}

const admin = () =>
  db.exec(
    "reset role;select set_config('request.jwt.claim.sub','',false);select set_config('request.jwt.claims','{}',false);"
  )
async function role(value: string, id = '') {
  await admin()
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id])
  await db.query("select set_config('request.jwt.claims',$1,false)", [
    JSON.stringify({
      role: value,
      is_anonymous: false,
      app_metadata: {
        rapidrounds_tester: { cohort, expires_at: '2099-01-01T00:00:00.000Z' },
      },
    }),
  ])
  await db.exec('set role ' + value)
}
const service = () => role('service_role')
async function enroll(id = learner, expected = email, selected = cohort) {
  return (
    await db.query<{ value: any }>(
      'select public.rr_tester_enroll($1,$2,$3) as value',
      [id, expected, selected]
    )
  ).rows[0]!.value
}
async function ticket(selected = cohort) {
  await service()
  return db.query(
    "select public.rr_tester_signup_ticket($1,$2,$3,clock_timestamp()+interval '1 minute')",
    [email, hash, selected]
  )
}
function event(ticket = rawTicket, selectedEmail = email, provider = 'email') {
  return {
    user: {
      email: selectedEmail,
      is_anonymous: false,
      app_metadata: { provider },
      user_metadata: { rr_signup_ticket: ticket, role: 'admin' },
    },
  }
}
async function hook(value = event()) {
  await role('supabase_auth_admin')
  return (
    await db.query<{ value: any }>(
      'select rr_learning_private.before_tester_user_created($1::jsonb) as value',
      [JSON.stringify(value)]
    )
  ).rows[0]!.value
}
async function canRead() {
  await role('authenticated', learner)
  return (await db.query('select * from public.rr_learning_records')).rows
    .length
}
beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon;create role authenticated;create role service_role bypassrls;create role supabase_auth_admin;
    create schema auth;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,deleted_at timestamptz,
      is_anonymous boolean default false,raw_app_meta_data jsonb default '{}',raw_user_meta_data jsonb default '{}',created_at timestamptz,updated_at timestamptz);
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create function auth.jwt() returns jsonb language sql stable as
      $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
    grant usage on schema auth to authenticated,anon,service_role,supabase_auth_admin;
    grant execute on function auth.uid(),auth.jwt() to authenticated,anon,service_role,supabase_auth_admin;
  `)
  for (const [n, id] of manual.entries())
    await db.query(
      'insert into auth.users(id,email,email_confirmed_at)values($1,$2,now())',
      [id, 'manual' + n + '@example.edu']
    )
  for (const path of [
    '20261124184807_tester_item_feedback.sql',
    '20261203162806_learning_history_and_content_review.sql',
    '20261211170015_review_learning_sync.sql',
  ])
    await db.exec(await readFile('supabase/migrations/' + path, 'utf8'))
  originalManual = (
    await db.query(
      'select user_id,expires_at,created_at from public.rr_learning_members order by user_id'
    )
  ).rows
  await db.query(
    'insert into auth.users(id,email,email_confirmed_at)values($1,$2,now()),($3,$4,null)',
    [learner, email, other, 'other@example.edu']
  )
  for (const migration of await invitationHistory())
    await db.exec(await readFile('supabase/migrations/' + migration, 'utf8'))
}, 60_000)
beforeEach(async () => {
  await admin()
  await db.exec(
    'truncate rr_learning_private.signup_tickets,rr_learning_private.review_operations,public.rr_learning_reviews,' +
      'public.rr_learning_records,public.rr_learning_attempts;delete from public.rr_learning_members where invitation_cohort is not null;' +
      "update rr_learning_private.enrollment_state set enabled=true,cohort='pilot';" +
      'update rr_learning_private.release_state set enabled=true;'
  )
  await db.query(
    "update auth.users set raw_app_meta_data='{}',raw_user_meta_data='{}',email_confirmed_at=now()," +
      'is_anonymous=false,deleted_at=null where id=$1',
    [learner]
  )
})
afterAll(async () => {
  if (db) await db.close()
})
describe('real PostgreSQL invitation authorization', () => {
  it('retains the established review conflict, recovery, and ownership protocol after the new gate', async () => {
    const results = await db.exec(
      await readFile('supabase/review-learning-acceptance.sql', 'utf8')
    )
    const output = results
      .flatMap((result) => result.rows ?? [])
      .find((row: any) => 'all_checks_passed' in row) as any
    expect(output).toMatchObject({ all_checks_passed: true })
    expect(Number(output.failed_checks)).toBe(0)
    expect(Number(output.checks_run)).toBeGreaterThanOrEqual(12)
  })
  it.each([
    { withBenchmark: false, operatorOnly: false },
    { withBenchmark: true, operatorOnly: false },
    { withBenchmark: false, operatorOnly: true },
  ])(
    'runs rollback-only hosted acceptance with benchmark=$withBenchmark and restricted operator=$operatorOnly',
    async ({ withBenchmark, operatorOnly }) => {
      let script = await readFile(
        'supabase/invitation-enrollment-acceptance.sql',
        'utf8'
      )
      if (operatorOnly) {
        // Emulate hosted postgres without changing any role grants.
        script = script.replace(
          "hook_role_assumed:=pg_has_role(current_user,'supabase_auth_admin','MEMBER');",
          'hook_role_assumed:=false;'
        )
      }
      let results
      if (withBenchmark) {
        await db.exec('begin')
        try {
          await db.exec(
            await readFile(
              'supabase/migrations/20261205154002_challenge_benchmark_capture.sql',
              'utf8'
            )
          )
          // Use one outer rollback so the optional benchmark schema is also removed.
          script = script.replace(/^begin;$/m, '').replace(/^rollback;$/m, '')
          results = await db.exec(script)
        } finally {
          await db.exec('rollback')
        }
      } else {
        expect(
          (
            await db.query(
              "select to_regclass('rr_benchmark_private.release_state') as gate"
            )
          ).rows[0]!.gate
        ).toBeNull()
        try {
          results = await db.exec(script)
        } finally {
          await db.exec('rollback')
        }
      }
      const output = results
        .flatMap((result) => result.rows ?? [])
        .find((row: any) => 'all_checks_passed' in row) as any
      expect(output, JSON.stringify(output)).toMatchObject({
        all_checks_passed: true,
        hook_role_assumed: !operatorOnly,
      })
      expect(Number(output.failed_checks)).toBe(0)
      expect(Number(output.checks_run)).toBeGreaterThanOrEqual(43)
      expect(
        (await db.query('select * from public.rr_learning_members')).rows
      ).toHaveLength(6)
      expect(
        (await db.query('select * from public.rr_learning_records')).rows
      ).toHaveLength(0)
      expect(
        (
          await db.query(
            "select to_regclass('rr_benchmark_private.release_state') as gate"
          )
        ).rows[0]!.gate
      ).toBeNull()
    }
  )
  it('replays the recorded initial and corrective migrations exactly and preserves all six manual rows', async () => {
    const files = await invitationHistory()
    const initialFiles = files.filter((name) =>
      name.endsWith('_invitation_enrollment.sql')
    )
    const corrections = files.filter((name) =>
      name.endsWith('_invitation_expiry_anchor.sql')
    )
    expect(initialFiles).toHaveLength(1)
    expect(corrections).toHaveLength(1)
    expect(files).toEqual([initialFiles[0], corrections[0]])
    const canonical = (
      await readFile('supabase/invitation-enrollment.sql', 'utf8')
    ).replace(/\r\n/g, '\n')
    const initial = (
      await readFile('supabase/migrations/' + initialFiles[0], 'utf8')
    ).replace(/\r\n/g, '\n')
    const correction = (
      await readFile('supabase/migrations/' + corrections[0], 'utf8')
    ).replace(/\r\n/g, '\n')
    const stable = "date_trunc('milliseconds',now()+interval '30 days')"
    const original =
      "date_trunc('milliseconds',clock_timestamp()+interval '30 days')"
    expect(canonical.split(stable)).toHaveLength(2)
    expect(initial).toBe(canonical.replace(stable, original))
    const start = canonical.indexOf(
      'create function rr_learning_private.enroll_tester('
    )
    const end = canonical.indexOf(
      'revoke all on function rr_learning_private.enroll_tester(',
      start
    )
    const definition = canonical.slice(start, end).trim()
    expect(correction.trim()).toBe(
      definition.replace('create function ', 'create or replace function ')
    )
    const body = definition
      .slice(
        definition.indexOf('as $$') + 'as $$'.length,
        definition.lastIndexOf('$$;')
      )
      .trim()
    const fn = (
      await db.query<{
        prosrc: string
        prosecdef: boolean
        proconfig: string[]
      }>(
        'select p.prosrc,p.prosecdef,p.proconfig from pg_proc p join pg_namespace n on n.oid=p.pronamespace ' +
          "where n.nspname='rr_learning_private' and p.proname='enroll_tester'"
      )
    ).rows[0]!
    // PostgreSQL normalizes Windows line endings while parsing the function.
    expect(fn.prosrc.trim().replace(/\r\n/g, '\n')).toBe(
      body.replace(/\r\n/g, '\n')
    )
    expect(fn.prosecdef).toBe(true)
    expect(fn.proconfig).toContain('search_path=""')
    expect(
      (
        await db.query(
          "select has_function_privilege('service_role','rr_learning_private.enroll_tester(uuid,text,text)','execute') as service," +
            "has_function_privilege('authenticated','rr_learning_private.enroll_tester(uuid,text,text)','execute') as learner"
        )
      ).rows[0]
    ).toMatchObject({ service: true, learner: false })
    expect(
      (
        await db.query(
          'select user_id,expires_at,created_at from public.rr_learning_members order by user_id'
        )
      ).rows
    ).toEqual(originalManual)
    await role('authenticated', manual[0])
    expect(
      (await db.query('select rr_learning_private.has_membership() as yes'))
        .rows[0]!.yes
    ).toBe(true)
  })
  it('requires the service role for ticket minting and authoritative membership provisioning', async () => {
    for (const value of ['anon', 'authenticated', 'supabase_auth_admin']) {
      await role(value, value === 'authenticated' ? learner : '')
      await expect(enroll()).rejects.toThrow('permission denied')
      await expect(
        db.query(
          "select public.rr_tester_signup_ticket($1,$2,$3,now()+interval '1 minute')",
          [email, hash, cohort]
        )
      ).rejects.toThrow('permission denied')
    }
    await role('authenticated', learner)
    await expect(
      db.query('insert into public.rr_learning_members(user_id)values($1)', [
        learner,
      ])
    ).rejects.toThrow('permission denied')
    await expect(
      db.query('select * from rr_learning_private.signup_tickets')
    ).rejects.toThrow('permission denied')
  })
  it('consumes an email-bound ticket once without granting identity metadata any privileges', async () => {
    await ticket()
    expect(await hook(event(rawTicket, 'wrong@example.edu'))).toHaveProperty(
      'error'
    )
    expect(await hook()).toEqual({})
    expect(await hook()).toHaveProperty('error')
    await admin()
    expect(
      (await db.query('select * from rr_learning_private.signup_tickets')).rows
    ).toHaveLength(0)
    expect(
      (
        await db.query(
          'select * from public.rr_learning_members where user_id=$1',
          [learner]
        )
      ).rows
    ).toHaveLength(0)
    expect(
      (
        await db.query(
          'select * from public.rr_feedback_members where user_id=$1',
          [learner]
        )
      ).rows
    ).toHaveLength(0)
  })
  it('rejects missing/forged tickets and OAuth signup without consuming a valid ticket', async () => {
    await ticket()
    expect(await hook(event('b'.repeat(64)))).toHaveProperty('error')
    expect(await hook(event(rawTicket, email, 'google'))).toHaveProperty(
      'error'
    )
    expect(
      await hook({
        user: {
          email,
          is_anonymous: false,
          app_metadata: { provider: 'email' },
          user_metadata: { role: 'admin' },
        },
      } as any)
    ).toHaveProperty('error')
    expect(await hook()).toEqual({})
  })
  it('rejects expired, disabled and rotated signup tickets', async () => {
    await ticket()
    await admin()
    await db.exec(
      "update rr_learning_private.signup_tickets set expires_at=now()-interval '1 second'"
    )
    expect(await hook()).toHaveProperty('error')
    await admin()
    await db.exec('truncate rr_learning_private.signup_tickets')
    await ticket()
    await admin()
    await db.exec(
      "update rr_learning_private.enrollment_state set cohort='replacement'"
    )
    expect(await hook()).toHaveProperty('error')
    await service()
    await expect(enroll()).rejects.toThrow('disabled')
    await admin()
    await db.exec(
      "update rr_learning_private.enrollment_state set cohort='pilot',enabled=false"
    )
    expect(await hook()).toHaveProperty('error')
  })
  it('bounds ticket lifetimes and keeps the hook private and security invoker', async () => {
    await service()
    await expect(
      db.query(
        "select public.rr_tester_signup_ticket($1,$2,$3,now()+interval '6 minutes')",
        [email, hash, cohort]
      )
    ).rejects.toThrow('Invalid signup ticket')
    await expect(
      db.query(
        'select rr_learning_private.before_tester_user_created($1::jsonb)',
        [JSON.stringify(event())]
      )
    ).rejects.toThrow('permission denied')
    await admin()
    expect(
      (
        await db.query(
          "select prosecdef from pg_proc where proname='before_tester_user_created'"
        )
      ).rows[0]!.prosecdef
    ).toBe(false)
  })
  it('atomically grants only trusted admission and learning access, preserving other app metadata', async () => {
    await db.query(
      'update auth.users set raw_app_meta_data=$1::jsonb,raw_user_meta_data=$2::jsonb where id=$3',
      [
        JSON.stringify({
          provider: 'email',
          role: 'student',
          unrelated: { keep: true },
        }),
        JSON.stringify({
          role: 'reviewer',
          rapidrounds_tester: { cohort: 'forged' },
        }),
        learner,
      ]
    )
    await service()
    expect(await enroll()).toEqual({ owner: learner, status: 'enrolled' })
    await admin()
    const u = (
      await db.query<{ raw_app_meta_data: any }>(
        'select raw_app_meta_data from auth.users where id=$1',
        [learner]
      )
    ).rows[0]!.raw_app_meta_data
    expect(u).toMatchObject({
      provider: 'email',
      role: 'student',
      unrelated: { keep: true },
      rapidrounds_tester: { cohort },
    })
    expect(
      (
        await db.query(
          'select * from public.rr_feedback_members where user_id=$1',
          [learner]
        )
      ).rows
    ).toHaveLength(0)
    await role('authenticated', learner)
    expect(
      (await db.query('select rr_learning_private.has_membership() as yes'))
        .rows[0]!.yes
    ).toBe(true)
    await expect(
      db.query(
        'insert into public.rr_feedback_members(user_id,can_review)values($1,true)',
        [learner]
      )
    ).rejects.toThrow('permission denied')
  })
  it('repairs a missing invitation membership idempotently without extending first admission', async () => {
    await service()
    await enroll()
    await admin()
    const first = (
      await db.query('select raw_app_meta_data from auth.users where id=$1', [
        learner,
      ])
    ).rows[0]
    await db.query('delete from public.rr_learning_members where user_id=$1', [
      learner,
    ])
    await service()
    expect(await enroll()).toEqual({
      owner: learner,
      status: 'already-admitted',
    })
    await admin()
    expect(
      (
        await db.query('select raw_app_meta_data from auth.users where id=$1', [
          learner,
        ])
      ).rows[0]
    ).toEqual(first)
    expect(
      (
        await db.query(
          'select * from public.rr_learning_members where user_id=$1',
          [learner]
        )
      ).rows
    ).toHaveLength(1)
  })
  it('requires the supplied verified identity and authoritative matching email', async () => {
    await service()
    await expect(enroll(learner, 'other@example.edu')).rejects.toThrow(
      'Verified matching'
    )
    await expect(enroll(other, 'other@example.edu')).rejects.toThrow(
      'Verified matching'
    )
    await admin()
    await db.query('update auth.users set is_anonymous=true where id=$1', [
      learner,
    ])
    await service()
    await expect(enroll()).rejects.toThrow('Verified matching')
  })
  it('rolls back entitlement writes if membership provisioning fails', async () => {
    await db.exec(
      "create function public.synthetic_deny()returns trigger language plpgsql as $$begin raise exception 'synthetic failure';end;$$;" +
        'create trigger synthetic_deny before insert on public.rr_learning_members for each row execute function public.synthetic_deny();'
    )
    await service()
    await expect(enroll()).rejects.toThrow('synthetic failure')
    await admin()
    await db.exec(
      'drop trigger synthetic_deny on public.rr_learning_members;drop function public.synthetic_deny()'
    )
    expect(
      (
        await db.query<{ raw_app_meta_data: any }>(
          'select raw_app_meta_data from auth.users where id=$1',
          [learner]
        )
      ).rows[0]!.raw_app_meta_data
    ).toEqual({})
  })
  it('denies direct REST reads and privileged review replay after revocation, despite stale JWT metadata', async () => {
    await service()
    await enroll()
    await role('authenticated', learner)
    await db.query(
      "insert into public.rr_learning_records(user_id,storage_key,payload)values($1,'saved','[]')",
      [learner]
    )
    expect(await canRead()).toBe(1)
    await admin()
    await db.query(
      'update public.rr_learning_members set revoked_at=now() where user_id=$1',
      [learner]
    )
    expect(await canRead()).toBe(0)
    await expect(
      db.query(
        "select public.rr_learning_review_apply($1,$2,'medication-safety',0,'{}','advance')",
        [learner, '20000000-0000-4000-8000-000000000001']
      )
    ).rejects.toThrow('membership')
    await service()
    await expect(enroll()).rejects.toThrow('revoked')
    await admin()
    expect(
      (await db.query('select * from public.rr_learning_records')).rows
    ).toHaveLength(1)
  })
  it.each(['disabled', 'rotated', 'metadata-revoked', 'expired'])(
    'revokes live access for %s without trusting token claims',
    async (reason) => {
      await service()
      await enroll()
      await role('authenticated', learner)
      await db.query(
        "insert into public.rr_learning_records(user_id,storage_key,payload)values($1,'saved','[]')",
        [learner]
      )
      await admin()
      if (reason === 'disabled')
        await db.exec(
          'update rr_learning_private.enrollment_state set enabled=false'
        )
      if (reason === 'rotated')
        await db.exec(
          "update rr_learning_private.enrollment_state set cohort='next'"
        )
      if (reason === 'metadata-revoked')
        await db.query(
          "update auth.users set raw_app_meta_data='{}' where id=$1",
          [learner]
        )
      if (reason === 'expired')
        await db.query(
          "update public.rr_learning_members set expires_at=now()-interval '1 second' where user_id=$1",
          [learner]
        )
      expect(await canRead()).toBe(0)
      await expect(
        db.query(
          "insert into public.rr_learning_records(user_id,storage_key,payload)values($1,'new','[]')",
          [learner]
        )
      ).rejects.toThrow('row-level security')
    }
  )
})
