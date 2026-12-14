-- Isolated project ztjudfbsvwqnmqqgkknn only, AFTER invitation-enrollment.sql.
-- Rollback-only synthetic accounts; no Auth HTTP/email, credentials, or real
-- learner payloads. Output is limited to boolean/count acceptance results.
begin;
set local statement_timeout='20s';
create temporary table rr_invitation_acceptance_results(passed boolean not null,hook_role_assumed boolean not null) on commit drop;
do $acceptance$
declare
  owner_a uuid:=gen_random_uuid(); owner_b uuid:=gen_random_uuid();
  signup_email text:='rr-invitation-acceptance-'||gen_random_uuid()||'@example.invalid';
  ticket text:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
  ticket_hash text; event jsonb; response jsonb; entitlement jsonb; expiry timestamptz;
  manual_before jsonb; manual_after jsonb; manual_count integer;
  checks boolean[]:='{}'; denied boolean; n bigint; relation_name text; hook_role_assumed boolean:=false;
  challenge_before jsonb:='{}'; challenge_after jsonb:='{}';
  candidate jsonb; revision_value text; snapshot jsonb; operation_a uuid:=gen_random_uuid();
begin
  select count(*),coalesce(jsonb_agg(to_jsonb(m) order by user_id),'[]'::jsonb)
    into manual_count,manual_before from public.rr_learning_members m where invitation_cohort is null;
  checks:=checks||(manual_count=6);
  for relation_name in select tablename from pg_tables
    where schemaname='public' and tablename like 'rr_challenge_%' order by tablename loop
    execute format('select count(*) from public.%I',relation_name) into n;
    challenge_before:=challenge_before||jsonb_build_object(relation_name,n);
  end loop;
  -- Benchmark storage is intentionally absent on the hosted review project.
  -- An absent gate or an explicitly disabled existing gate both count as off.
  if to_regclass('rr_benchmark_private.release_state') is null then
    checks:=checks||true;
  else
    execute 'select exists(select 1 from rr_benchmark_private.release_state where singleton and not enabled)' into denied;
    checks:=checks||denied;
  end if;
  -- This activation is transaction-local; ROLLBACK restores the hosted state.
  update rr_learning_private.enrollment_state set enabled=true,cohort='acceptance-only' where singleton;
  update rr_learning_private.release_state set enabled=true where singleton;
  ticket_hash:=encode(sha256(convert_to(ticket,'UTF8')),'hex');
  perform set_config('request.jwt.claim.sub','',true);
  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  execute 'set local role service_role';
  checks:=checks||public.rr_tester_signup_ticket(signup_email,ticket_hash,'acceptance-only',clock_timestamp()+interval '1 minute');
  execute 'reset role';
  event:=jsonb_build_object('user',jsonb_build_object('id',owner_a,'email',signup_email,'is_anonymous',false,
    'app_metadata',jsonb_build_object('provider','email'),
    'user_metadata',jsonb_build_object('rr_signup_ticket',ticket,'role','admin')));
  -- Hosted postgres may not be allowed to SET ROLE supabase_auth_admin.
  -- Check the hook's exact delegated permissions even when behavior is exercised
  -- by the operator. The output records whether the Auth role was actually used.
  checks:=checks||has_schema_privilege('supabase_auth_admin','rr_learning_private','USAGE');
  checks:=checks||not has_schema_privilege('supabase_auth_admin','rr_learning_private','CREATE');
  checks:=checks||has_function_privilege('supabase_auth_admin','rr_learning_private.before_tester_user_created(jsonb)','EXECUTE');
  checks:=checks||not has_function_privilege('authenticated','rr_learning_private.before_tester_user_created(jsonb)','EXECUTE');
  checks:=checks||not has_function_privilege('anon','rr_learning_private.before_tester_user_created(jsonb)','EXECUTE');
  checks:=checks||not has_function_privilege('service_role','rr_learning_private.before_tester_user_created(jsonb)','EXECUTE');
  checks:=checks||has_table_privilege('supabase_auth_admin','rr_learning_private.signup_tickets','SELECT');
  checks:=checks||has_table_privilege('supabase_auth_admin','rr_learning_private.signup_tickets','DELETE');
  checks:=checks||not has_table_privilege('supabase_auth_admin','rr_learning_private.signup_tickets','INSERT,UPDATE');
  checks:=checks||has_table_privilege('supabase_auth_admin','rr_learning_private.enrollment_state','SELECT');
  checks:=checks||not has_table_privilege('supabase_auth_admin','rr_learning_private.enrollment_state','INSERT,UPDATE,DELETE');
  checks:=checks||not has_function_privilege('supabase_auth_admin','public.rr_tester_signup_ticket(text,text,text,timestamptz)','EXECUTE');
  checks:=checks||exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='rr_learning_private' and p.proname='before_tester_user_created' and not p.prosecdef);
  hook_role_assumed:=pg_has_role(current_user,'supabase_auth_admin','MEMBER');
  if hook_role_assumed then
    begin execute 'set local role supabase_auth_admin';
    exception when insufficient_privilege then hook_role_assumed:=false; end;
  end if;

  response:=rr_learning_private.before_tester_user_created(jsonb_set(event,'{user,email}','"wrong@example.invalid"'));
  checks:=checks||(response ? 'error');
  checks:=checks||(rr_learning_private.before_tester_user_created(event)='{}'::jsonb);
  checks:=checks||(rr_learning_private.before_tester_user_created(event) ? 'error');
  if hook_role_assumed then
    denied:=false;
    begin perform public.rr_tester_signup_ticket(signup_email,ticket_hash,'acceptance-only',clock_timestamp()+interval '1 minute');
    exception when insufficient_privilege then denied:=true; end;
    checks:=checks||denied;
    execute 'reset role';
  else
    checks:=checks||not has_function_privilege('supabase_auth_admin','public.rr_tester_signup_ticket(text,text,text,timestamptz)','EXECUTE');
  end if;
  -- Exercise the actual hosted INSERT profile trigger without credentials or mail.
  insert into auth.users(id,email,email_confirmed_at,is_anonymous,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
    values(owner_a,signup_email,now(),false,'{"provider":"email","role":"student","unrelated":{"keep":true}}',
      '{"display_name":"Synthetic acceptance account","role":"admin"}',now(),now()),
      (owner_b,'rr-unconfirmed-'||owner_b||'@example.invalid',null,false,'{}','{}',now(),now());
  execute 'set local role service_role';
  denied:=false;
  begin perform public.rr_tester_enroll(owner_b,'rr-unconfirmed-'||owner_b||'@example.invalid','acceptance-only');
  exception when insufficient_privilege then denied:=true; end;
  checks:=checks||denied;
  denied:=false;
  begin perform public.rr_tester_enroll(owner_a,'wrong@example.invalid','acceptance-only');
  exception when insufficient_privilege then denied:=true; end;
  checks:=checks||denied;
  response:=public.rr_tester_enroll(owner_a,signup_email,'acceptance-only');
  checks:=checks||(response->>'owner'=owner_a::text and response->>'status'='enrolled');
  execute 'reset role';
  select raw_app_meta_data->'rapidrounds_tester' into entitlement from auth.users where id=owner_a;
  select expires_at into expiry from public.rr_learning_members where user_id=owner_a;
  checks:=checks||(expiry>now() and expiry<=clock_timestamp()+interval '30 days');
  checks:=checks||exists(select 1 from auth.users where id=owner_a and
    raw_app_meta_data->>'role'='student' and raw_app_meta_data->'unrelated'='{"keep":true}'::jsonb and
    not(raw_app_meta_data ? 'subscription'));
  execute 'set local role service_role';
  response:=public.rr_tester_enroll(owner_a,signup_email,'acceptance-only');
  checks:=checks||(response->>'status'='already-admitted');
  execute 'reset role';
  checks:=checks||exists(select 1 from public.rr_learning_members where user_id=owner_a and expires_at=expiry);
  checks:=checks||not exists(select 1 from public.rr_feedback_members where user_id in(owner_a,owner_b));
  select current_revision into revision_value from rr_learning_private.pack_revisions where pack_id='medication-safety';
  snapshot:=jsonb_build_object('formatVersion',1,'id','review:synthetic-acceptance','ownerId',owner_a,
    'packId','medication-safety','revision',revision_value,'startedAt','2026-12-14T12:00:00.000Z',
    'updatedAt','2026-12-14T12:00:00.000Z','answers','[]'::jsonb,'dueAt',null);
  candidate:=jsonb_build_object('formatVersion',1,'packId','medication-safety','activeRaw',snapshot::text,'archives','[]'::jsonb);
  perform set_config('request.jwt.claim.sub',owner_a::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_a,'is_anonymous',false,
    'app_metadata',jsonb_build_object('rapidrounds_tester',entitlement))::text,true);
  execute 'set local role authenticated';
  insert into public.rr_learning_records(user_id,storage_key,payload) values(owner_a,'acceptance-only','[]');
  insert into public.rr_learning_attempts(user_id,id,kind,content_id,revision,payload)
    values(owner_a,'acceptance-only','practice','synthetic','v1',
      '{"id":"acceptance-only","kind":"practice","contentId":"synthetic","revision":"v1"}');
  response:=public.rr_learning_review_apply(owner_a,operation_a,'medication-safety',0,candidate,'advance');
  checks:=checks||(response->>'saved'='true');
  denied:=false;
  begin perform public.rr_tester_enroll(owner_a,signup_email,'acceptance-only');
  exception when insufficient_privilege then denied:=true; end;
  checks:=checks||denied;
  execute 'reset role';
  perform set_config('request.jwt.claim.sub',owner_b::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_b,'is_anonymous',false)::text,true);
  execute 'set local role authenticated';
  select count(*) into n from public.rr_learning_records;checks:=checks||(n=0);
  select count(*) into n from public.rr_learning_attempts;checks:=checks||(n=0);
  select count(*) into n from public.rr_learning_reviews;checks:=checks||(n=0);
  denied:=false;
  begin perform public.rr_learning_review_apply(owner_a,gen_random_uuid(),'medication-safety',0,candidate,'advance');
  exception when insufficient_privilege then denied:=true; end;
  checks:=checks||denied;
  execute 'reset role';
  perform set_config('request.jwt.claim.sub',owner_a::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_a,'is_anonymous',false,
    'app_metadata',jsonb_build_object('rapidrounds_tester',entitlement))::text,true);
  -- Retain the old JWT claims while exercising each authoritative revoke path.
  update rr_learning_private.enrollment_state set enabled=false where singleton;
  execute 'set local role authenticated';
  select count(*) into n from public.rr_learning_records;checks:=checks||(n=0);
  execute 'reset role';
  update rr_learning_private.enrollment_state set enabled=true,cohort='rotated' where singleton;
  execute 'set local role authenticated';
  select count(*) into n from public.rr_learning_reviews;checks:=checks||(n=0);
  execute 'reset role';
  update rr_learning_private.enrollment_state set cohort='acceptance-only' where singleton;
  update auth.users set raw_app_meta_data=raw_app_meta_data-'rapidrounds_tester' where id=owner_a;
  execute 'set local role authenticated';
  select count(*) into n from public.rr_learning_attempts;checks:=checks||(n=0);
  execute 'reset role';
  update auth.users set raw_app_meta_data=jsonb_set(raw_app_meta_data,'{rapidrounds_tester}',entitlement) where id=owner_a;
  update public.rr_learning_members set expires_at=now()-interval '1 second' where user_id=owner_a;
  execute 'set local role authenticated';
  select count(*) into n from public.rr_learning_records;checks:=checks||(n=0);
  execute 'reset role';
  update public.rr_learning_members set expires_at=expiry,revoked_at=now() where user_id=owner_a;
  execute 'set local role authenticated';
  denied:=false;
  begin perform public.rr_learning_review_apply(owner_a,operation_a,'medication-safety',0,candidate,'advance');
  exception when insufficient_privilege then denied:=true; end;
  checks:=checks||denied;
  execute 'reset role';
  perform set_config('request.jwt.claim.sub','',true);
  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  execute 'set local role service_role';
  denied:=false;
  begin perform public.rr_tester_enroll(owner_a,signup_email,'acceptance-only');
  exception when insufficient_privilege then denied:=true; end;
  checks:=checks||denied;
  execute 'reset role';
  select coalesce(jsonb_agg(to_jsonb(m) order by user_id),'[]'::jsonb) into manual_after
    from public.rr_learning_members m where invitation_cohort is null;
  checks:=checks||(manual_before=manual_after);
  for relation_name in select tablename from pg_tables
    where schemaname='public' and tablename like 'rr_challenge_%' order by tablename loop
    execute format('select count(*) from public.%I',relation_name) into n;
    challenge_after:=challenge_after||jsonb_build_object(relation_name,n);
  end loop;
  checks:=checks||(challenge_before=challenge_after);
  -- Benchmark storage is intentionally absent on the hosted review project.
  -- An absent gate or an explicitly disabled existing gate both count as off.
  if to_regclass('rr_benchmark_private.release_state') is null then
    checks:=checks||true;
  else
    execute 'select exists(select 1 from rr_benchmark_private.release_state where singleton and not enabled)' into denied;
    checks:=checks||denied;
  end if;
  insert into rr_invitation_acceptance_results select coalesce(value,false),hook_role_assumed from unnest(checks) value;
end;
$acceptance$;
select count(*) as checks_run,count(*) filter(where not passed) as failed_checks,
  bool_and(passed) as all_checks_passed,bool_and(hook_role_assumed) as hook_role_assumed from rr_invitation_acceptance_results;
rollback;

