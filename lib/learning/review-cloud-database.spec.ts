import {afterAll,beforeAll,beforeEach,describe,expect,it} from 'vitest'
import {PGlite} from '@electric-sql/pglite'
import {readFile} from 'node:fs/promises'
import {getRemediationPack} from './remediation-packs'
import {reviewPackIds,type ReviewEnvelope} from './review-cloud-contract'
const ownerA='10000000-0000-4000-8000-000000000001'
const ownerB='10000000-0000-4000-8000-000000000002'
const ownerC='10000000-0000-4000-8000-000000000003'
const operation=(n:number)=>'20000000-0000-4000-8000-'+String(n).padStart(12,'0')
let db:PGlite
const admin=()=>db.exec('reset role')
async function asOwner(owner=ownerA,anonymous=false) {
  await admin()
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner])
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({is_anonymous:anonymous})])
  await db.exec('set role authenticated')
}
function envelope(packId:typeof reviewPackIds[number]='medication-safety',count=0,
  revision=getRemediationPack(packId).revision,sessionId='review:synthetic-session'):ReviewEnvelope {
  const pack=getRemediationPack(packId)
  const startedAt='2026-12-11T10:00:00.000Z'
  const answers=pack.steps.slice(0,count).map((step,i)=>({
    itemId:step.id,selected:'A',answeredAt:new Date(Date.parse(startedAt)+
      (i===8?86_400_000+8*60_000:(i+1)*60_000)).toISOString()}))
  return {formatVersion:1,packId,activeRaw:JSON.stringify({formatVersion:1,id:sessionId,
    ownerId:ownerA,packId,revision,startedAt,updatedAt:answers.at(-1)?.answeredAt??startedAt,
    answers,dueAt:count>=8?new Date(Date.parse(answers[7]!.answeredAt)+86_400_000).toISOString():null}),archives:[]}
}
async function apply(value:ReviewEnvelope,version=0,n=1,action='advance',owner=ownerA) {
  const result=await db.query<{result:any}>(
    'select public.rr_learning_review_apply($1,$2,$3,$4,$5::jsonb,$6) as result',
    [owner,operation(n),value.packId,version,JSON.stringify(value),action])
  return result.rows[0]!.result
}
async function row(pack='medication-safety') {
  const result=await db.query<{envelope:ReviewEnvelope;version:number}>(
    'select envelope,version from public.rr_learning_reviews where pack_id=$1',[pack])
  return result.rows[0]
}
beforeAll(async()=>{
  db=new PGlite()
  await db.exec([
    'create role anon;create role authenticated;create schema auth;',
    'create table auth.users(id uuid primary key,email_confirmed_at timestamptz,deleted_at timestamptz,is_anonymous boolean default false);',
    "create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;",
    "create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;",
    'grant usage on schema auth to authenticated,anon;',
    'grant execute on function auth.uid(),auth.jwt() to authenticated,anon;',
    "insert into auth.users(id,email_confirmed_at) values('"+ownerA+"',now()),('"+ownerB+"',now());",
    "insert into auth.users(id) values('"+ownerC+"');",
  ].join('\n'))
  await db.exec(await readFile('supabase/migrations/20261124184807_tester_item_feedback.sql','utf8'))
  await db.exec(await readFile('supabase/migrations/20261203162806_learning_history_and_content_review.sql','utf8'))
  await db.exec(await readFile('supabase/review-learning-sync.sql','utf8'))
},60_000)
beforeEach(async()=>{
  await admin()
  await db.exec('truncate rr_learning_private.review_operations,public.rr_learning_reviews,public.rr_learning_attempts,public.rr_learning_records;'+
    'update rr_learning_private.release_state set enabled=true;'+
    'update public.rr_learning_members set expires_at=null;'+
    "delete from public.rr_learning_members where user_id='"+ownerC+"';")
  await asOwner()
})
afterAll(async()=>{if(db)await db.close()})
describe('real isolated PostgreSQL learning/review protocol',()=>{
  it('matches the CLI-generated migration and current content manifests',async()=>{
    expect(await readFile('supabase/migrations/20261211162753_review_learning_sync.sql','utf8'))
      .toBe(await readFile('supabase/review-learning-sync.sql','utf8'))
    await admin()
    const manifest=await db.query<{pack_id:typeof reviewPackIds[number];current_revision:string;steps:unknown[]}>(
      'select * from rr_learning_private.pack_revisions')
    expect(manifest.rows).toHaveLength(3)
    for(const entry of manifest.rows){
      const pack=getRemediationPack(entry.pack_id)
      expect(entry.current_revision).toBe(pack.revision)
      expect(entry.steps).toEqual(pack.steps.map(step=>({id:step.id,optionIds:step.options.map(option=>option.id)})))
    }
  })
  it('executes the hosted smoke as a rollback-only synthetic transaction with boolean/count output',async()=>{
    await admin()
    const results=await db.exec(await readFile('supabase/review-learning-acceptance.sql','utf8'))
    const output=results.flatMap(result=>result.rows??[]).find((value:any)=>'all_checks_passed' in value) as any
    expect(output).toMatchObject({all_checks_passed:true})
    expect(Number(output.failed_checks)).toBe(0)
    expect(Number(output.checks_run)).toBeGreaterThanOrEqual(12)
    expect((await db.query('select * from public.rr_learning_reviews')).rows).toHaveLength(0)
    await asOwner()
  })
  it('keeps the database release off until an explicit isolated activation',async()=>{
    await admin();await db.exec('update rr_learning_private.release_state set enabled=false')
    await asOwner()
    await expect(apply(envelope())).rejects.toThrow('disabled')
    expect(await row()).toBeUndefined()
  })
  it('grants approved learners learning access without feedback or reviewer rights',async()=>{
    await admin();await db.query('insert into public.rr_learning_members(user_id)values($1)',[ownerC])
    await asOwner(ownerC)
    const payload={id:'synthetic',kind:'practice',contentId:'medications',revision:'v1'}
    await db.query('insert into public.rr_learning_attempts(user_id,id,kind,content_id,revision,payload)values($1,$2,$3,$4,$5,$6::jsonb)',
      [ownerC,payload.id,payload.kind,payload.contentId,payload.revision,JSON.stringify(payload)])
    await db.query('insert into public.rr_learning_records(user_id,storage_key,payload)values($1,$2,$3::jsonb)',
      [ownerC,'rr.blueprint.rounds.v1','[]'])
    expect((await db.query('select * from public.rr_feedback_members')).rows).toHaveLength(0)
    await expect(db.query('insert into public.rr_feedback_members(user_id,can_review)values($1,true)',[ownerC]))
      .rejects.toThrow('permission denied')
    expect((await db.query<{s:any}>('select public.rr_learning_summary() as s')).rows[0]!.s.attempts).toBe(1)
  })
  it('persists three independent packs without exposing another account',async()=>{
    for(const [index,pack] of reviewPackIds.entries()){
      expect((await apply(envelope(pack),0,index+1)).saved).toBe(true)
      expect((await row(pack))?.envelope.packId).toBe(pack)
    }
    expect((await db.query('select * from public.rr_learning_reviews')).rows).toHaveLength(3)
    await asOwner(ownerB)
    expect((await db.query('select * from public.rr_learning_reviews')).rows).toHaveLength(0)
    await expect(apply(envelope(),0,99,'advance',ownerA)).rejects.toThrow('authorization')
  })
  it('denies direct table writes, membership escalation and arbitrary private calls',async()=>{
    await apply(envelope())
    for(const sql of ['delete from public.rr_learning_reviews',
      "update public.rr_learning_reviews set envelope='{}'",
      'insert into public.rr_learning_reviews default values',
      'delete from public.rr_learning_members',
      'select * from rr_learning_private.review_operations',
      'update rr_learning_private.release_state set enabled=true'])
      await expect(db.exec(sql)).rejects.toThrow('permission denied')
    await expect(db.exec("select rr_learning_private.snapshot('{}',null,'medication-safety')")).rejects.toThrow('permission denied')
  })
  it('retains first answers and rejects stale divergent device responses',async()=>{
    const one=envelope('medication-safety',1)
    await apply(one,0,1)
    const branch=envelope('medication-safety',2)
    const changed=JSON.parse(branch.activeRaw!);changed.answers[0].selected='B'
    branch.activeRaw=JSON.stringify(changed)
    expect(await apply(branch,1,2)).toMatchObject({saved:false,conflict:true,record:{version:1}})
    expect((await row())!.envelope.activeRaw).toBe(one.activeRaw)
    expect(await apply(envelope('medication-safety',2),1,3)).toMatchObject({saved:true,record:{version:2}})
    expect(await apply(one,1,4)).toMatchObject({saved:true,record:{version:2}})
    expect((await row())!.envelope.activeRaw).toBe(envelope('medication-safety',2).activeRaw)
  })
  it('replays acknowledged operations idempotently and rejects changed operation identities',async()=>{
    const first=envelope()
    await apply(first,0,1);await apply(envelope('medication-safety',1),1,2)
    expect(await apply(first,0,1)).toMatchObject({saved:true,record:{version:2}})
    await expect(apply(envelope('medication-safety',2),1,1)).rejects.toThrow('reused')
    await admin()
    const operations=await db.query<{request_hash:string}>('select * from rr_learning_private.review_operations')
    expect(operations.rows).toHaveLength(2)
    for(const entry of operations.rows){
      expect(entry.request_hash).toMatch(/^[0-9a-f]{64}$/)
      expect(entry).not.toHaveProperty('request')
    }
  })
  it('allows append-only preservation of a losing device copy before account continuation',async()=>{
    const active=envelope('medication-safety',1)
    await apply(active,0,1)
    const kept={...active,archives:[{archivedAt:'2026-12-11T12:00:00.000Z',raw:'exact losing copy'}]}
    expect((await apply(kept,1,2)).saved).toBe(true)
    expect((await row())!.envelope.archives).toEqual(kept.archives)
    expect((await apply(active,1,3)).record.envelope.archives).toEqual(kept.archives)
    const rewritten={...kept,archives:[{...kept.archives[0]!,raw:'changed copy'}]}
    expect((await apply(rewritten,2,4)).conflict).toBe(true)
  })
  it.each(reviewPackIds)('atomically preserves exact previous-version %s raw before empty current recovery',async(pack)=>{
    const old=envelope(pack,8,'previous-published-revision','review:old-synthetic')
    old.activeRaw=' \n'+old.activeRaw+'\n'
    await apply(old,0,1)
    const next=envelope(pack,0,getRemediationPack(pack).revision,'review:new-synthetic')
    expect((await apply(next,1,2,'recover')).conflict).toBe(true)
    next.archives=[{archivedAt:'2026-12-12T12:00:00.000Z',raw:old.activeRaw!}]
    const recovered=await apply(next,1,3,'recover')
    expect(recovered).toMatchObject({saved:true,record:{version:2}})
    expect(recovered.record.envelope.archives[0].raw).toBe(old.activeRaw)
    expect(JSON.parse(recovered.record.envelope.activeRaw)).toMatchObject({answers:[],dueAt:null})
    const reset=envelope(pack,0,getRemediationPack(pack).revision,'review:another-empty')
    reset.archives=[...next.archives,{archivedAt:'2026-12-12T13:00:00.000Z',raw:next.activeRaw!}]
    expect((await apply(reset,2,4,'recover')).conflict).toBe(true)
    expect((await row(pack))!.envelope.activeRaw).toBe(next.activeRaw)
  })
  it('rejects direct-RPC invented current items and recovers unreadable current work explicitly',async()=>{
    const invalid=envelope('medication-safety',1)
    const value=JSON.parse(invalid.activeRaw!);value.answers[0].itemId='invented'
    invalid.activeRaw=JSON.stringify(value)
    await expect(apply(invalid)).rejects.toThrow('published items')
    await admin()
    await db.query('insert into public.rr_learning_reviews(user_id,pack_id,envelope)values($1,$2,$3::jsonb)',
      [ownerA,invalid.packId,JSON.stringify(invalid)])
    await asOwner()
    const next=envelope('medication-safety',0,getRemediationPack('medication-safety').revision,'review:recovered-current')
    next.archives=[{archivedAt:'2026-12-11T12:00:00.000Z',raw:invalid.activeRaw!}]
    expect((await apply(next,1,2,'recover')).saved).toBe(true)
  })
  it('rejects an equivalent but noncanonical delayed timestamp instead of storing an unreadable current review',async()=>{
    const canonical=envelope('medication-safety',8)
    const altered=JSON.parse(canonical.activeRaw!)
    altered.dueAt=altered.dueAt.replace('.000Z','Z')
    const equivalent={...canonical,activeRaw:JSON.stringify(altered)}
    await expect(apply(equivalent,0,1)).rejects.toThrow('timing')
    expect(await row()).toBeUndefined()
    expect((await apply(canonical,0,2)).saved).toBe(true)
  })
  it('rejects oversized, cross-owner and premature records without partial writes',async()=>{
    const old=envelope('medication-safety',8,'previous-published-revision')
    await apply(old,0,1)
    const bad=envelope()
    bad.archives=[{archivedAt:'2026-12-11T12:00:00.000Z',raw:'x'.repeat(20_001)}]
    await expect(apply(bad,1,2,'recover')).rejects.toThrow()
    const forged=envelope()
    forged.archives=[{archivedAt:'2026-12-11T12:00:00.000Z',raw:JSON.stringify({ownerId:ownerB})}]
    await expect(apply(forged,1,3,'recover')).rejects.toThrow('another account')
    const early=envelope('medication-safety',9)
    const value=JSON.parse(early.activeRaw!)
    value.answers[8].answeredAt=value.answers[7].answeredAt;value.updatedAt=value.answers[8].answeredAt
    early.activeRaw=JSON.stringify(value)
    await expect(apply(early,1,4)).rejects.toThrow('timing')
    expect((await row())!.envelope.activeRaw).toBe(old.activeRaw)
    await admin()
    expect((await db.query('select * from rr_learning_private.review_operations')).rows).toHaveLength(1)
  })
  it('revokes reads and writes for anonymous, expired and unprovisioned learners',async()=>{
    await apply(envelope(),0,1)
    await asOwner(ownerA,true)
    expect(await row()).toBeUndefined()
    await expect(apply(envelope(),0,2)).rejects.toThrow('authorization')
    await asOwner(ownerC)
    await expect(apply(envelope(),0,3,'advance',ownerC)).rejects.toThrow('membership')
    await admin()
    await db.query("update public.rr_learning_members set expires_at='2000-01-01' where user_id=$1",[ownerA])
    await asOwner()
    expect(await row()).toBeUndefined()
    await expect(apply(envelope(),0,4)).rejects.toThrow('membership')
  })
})
