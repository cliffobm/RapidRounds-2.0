-- Execute only AFTER the verified migration in isolated review project
-- ztjudfbsvwqnmqqgkknn. This script never commits and prints only booleans/counts.
begin;
create temporary table rr_cloud_acceptance_results(passed boolean not null) on commit drop;
grant select,insert on rr_cloud_acceptance_results to authenticated;
do $acceptance$
declare
  owner_a uuid; owner_b uuid; candidate jsonb; original jsonb; branch jsonb;
  old_review jsonb; recovered jsonb; response jsonb; snapshot jsonb;
  pack text:='medication-safety'; revision_value text; step_id text;
  operation_a uuid:=gen_random_uuid(); operation_b uuid:=gen_random_uuid();
  time_value text:='2026-12-11T12:00:00.000Z';
  checks boolean[]:='{}'; denied boolean; visible_count integer;
begin
  -- UUIDs stay inside this transaction. No email or real learner payload read.
  select m.user_id into owner_a from public.rr_learning_members m
    where (m.expires_at is null or m.expires_at>now()) and not exists(
      select 1 from public.rr_learning_reviews r where r.user_id=m.user_id)
    order by m.user_id limit 1;
  select m.user_id into owner_b from public.rr_learning_members m
    where m.user_id<>owner_a and (m.expires_at is null or m.expires_at>now())
    order by m.user_id limit 1;
  if owner_a is null or owner_b is null then
    raise exception 'Two learning members and one unused synthetic review workspace are required';
  end if;
  select current_revision,steps->0->>'id' into revision_value,step_id
    from rr_learning_private.pack_revisions where pack_id=pack;
  snapshot:=jsonb_build_object('formatVersion',1,'id','med-review:acceptance-'||gen_random_uuid(),
    'ownerId',owner_a,'packId',pack,'revision',revision_value,'startedAt',time_value,
    'updatedAt',time_value,'answers','[]'::jsonb,'dueAt',null);
  candidate:=jsonb_build_object('formatVersion',1,'packId',pack,
    'activeRaw',snapshot::text,'archives','[]'::jsonb);
  original:=candidate;

  update rr_learning_private.release_state set enabled=false where singleton;
  perform set_config('request.jwt.claim.sub',owner_a::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_a,'is_anonymous',false)::text,true);
  execute 'set local role authenticated';
  denied:=false;
  begin perform public.rr_learning_review_apply(owner_a,operation_a,pack,0,candidate,'advance');
  exception when sqlstate '55000' then denied:=true; end;
  checks:=checks||denied;
  execute 'reset role';
  -- Transaction-only activation; the final ROLLBACK restores the release gate.
  update rr_learning_private.release_state set enabled=true where singleton;
  execute 'set local role authenticated';
  response:=public.rr_learning_review_apply(owner_a,operation_a,pack,0,candidate,'advance');
  checks:=checks||(response->>'saved'='true' and (response->'record'->>'version')::integer=1);
  snapshot:=jsonb_set(snapshot,'{answers}',jsonb_build_array(
    jsonb_build_object('itemId',step_id,'selected','A','answeredAt',time_value)));
  candidate:=jsonb_set(candidate,'{activeRaw}',to_jsonb(snapshot::text));
  response:=public.rr_learning_review_apply(owner_a,operation_b,pack,1,candidate,'advance');
  checks:=checks||(response->>'saved'='true' and (response->'record'->>'version')::integer=2);
  response:=public.rr_learning_review_apply(owner_a,operation_a,pack,0,original,'advance');
  checks:=checks||(response->>'saved'='true' and (response->'record'->>'version')::integer=2);

  branch:=jsonb_set(candidate,'{activeRaw}',to_jsonb(
    jsonb_set(snapshot,'{answers,0,selected}','"B"'::jsonb)::text));
  response:=public.rr_learning_review_apply(owner_a,gen_random_uuid(),pack,2,branch,'advance');
  checks:=checks||(response->>'saved'='false' and response->>'conflict'='true' and
    response->'record'->'envelope'->>'activeRaw'=candidate->>'activeRaw');
  -- Explicit continuation keeps the losing copy in an append-only archive.
  candidate:=jsonb_set(candidate,'{archives}',jsonb_build_array(
    jsonb_build_object('archivedAt',time_value,'raw',branch->>'activeRaw')));
  response:=public.rr_learning_review_apply(owner_a,gen_random_uuid(),pack,2,candidate,'advance');
  checks:=checks||(response->>'saved'='true' and jsonb_array_length(response->'record'->'envelope'->'archives')=1);

  denied:=false;
  begin update public.rr_learning_reviews set version=version+1 where user_id=owner_a;
  exception when insufficient_privilege then denied:=true; end;
  checks:=checks||denied;
  denied:=false;
  begin perform public.rr_learning_review_apply(owner_b,gen_random_uuid(),pack,0,candidate,'advance');
  exception when insufficient_privilege then denied:=true; end;
  checks:=checks||denied;
  perform set_config('request.jwt.claim.sub',owner_b::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_b,'is_anonymous',false)::text,true);
  select count(*) into visible_count from public.rr_learning_reviews where user_id=owner_a;
  checks:=checks||(visible_count=0);
  perform set_config('request.jwt.claim.sub',owner_a::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_a,'is_anonymous',true)::text,true);
  select count(*) into visible_count from public.rr_learning_reviews where user_id=owner_a;
  checks:=checks||(visible_count=0);
  denied:=false;
  begin perform public.rr_learning_review_apply(owner_a,gen_random_uuid(),pack,3,candidate,'advance');
  exception when insufficient_privilege then denied:=true; end;
  checks:=checks||denied;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_a,'is_anonymous',false)::text,true);

  pack:='renal-metabolic';
  execute 'reset role';
  select current_revision into revision_value from rr_learning_private.pack_revisions where pack_id=pack;
  execute 'set local role authenticated';
  snapshot:=jsonb_build_object('formatVersion',1,'id','review:acceptance-old-'||gen_random_uuid(),
    'ownerId',owner_a,'packId',pack,'revision','acceptance-previous-version','startedAt',time_value,
    'updatedAt',time_value,'answers','[]'::jsonb,'dueAt',null);
  old_review:=jsonb_build_object('formatVersion',1,'packId',pack,
    'activeRaw',E' \n'||snapshot::text||E'\n','archives','[]'::jsonb);
  response:=public.rr_learning_review_apply(owner_a,gen_random_uuid(),pack,0,old_review,'advance');
  checks:=checks||(response->>'saved'='true');
  snapshot:=jsonb_set(jsonb_set(snapshot,'{revision}',to_jsonb(revision_value)),
    '{id}',to_jsonb('review:acceptance-new-'||gen_random_uuid()));
  recovered:=jsonb_build_object('formatVersion',1,'packId',pack,'activeRaw',snapshot::text,
    'archives',jsonb_build_array(jsonb_build_object('archivedAt',time_value,'raw',old_review->>'activeRaw')));
  response:=public.rr_learning_review_apply(owner_a,gen_random_uuid(),pack,1,recovered,'recover');
  checks:=checks||(response->>'saved'='true' and
    response->'record'->'envelope'->'archives'->0->>'raw'=old_review->>'activeRaw');
  snapshot:=jsonb_set(snapshot,'{id}',to_jsonb('review:acceptance-reset-'||gen_random_uuid()));
  branch:=jsonb_set(jsonb_set(recovered,'{activeRaw}',to_jsonb(snapshot::text)),'{archives}',
    recovered->'archives'||jsonb_build_array(jsonb_build_object('archivedAt',time_value,'raw',recovered->>'activeRaw')));
  response:=public.rr_learning_review_apply(owner_a,gen_random_uuid(),pack,2,branch,'recover');
  checks:=checks||(response->>'saved'='false' and response->>'conflict'='true');
  insert into rr_cloud_acceptance_results select unnest(checks);
  if exists(select 1 from rr_cloud_acceptance_results where not passed) then
    raise exception 'Isolated cloud acceptance assertion failed';
  end if;
  execute 'reset role';
end;
$acceptance$;
select bool_and(passed) as all_checks_passed,count(*) as checks_run,
  count(*) filter(where not passed) as failed_checks from rr_cloud_acceptance_results;
rollback;
