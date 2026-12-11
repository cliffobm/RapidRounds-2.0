-- Source-only isolated-review migration. Generate its migration filename with
-- Supabase CLI before application. Never apply to the production project.
-- The independent release gate stays disabled until the verified review release.
create schema rr_learning_private;
revoke all on schema rr_learning_private from public, anon;
grant usage on schema rr_learning_private to authenticated;

create table public.rr_learning_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.rr_learning_members enable row level security;
revoke all on public.rr_learning_members from public, anon, authenticated;
grant select on public.rr_learning_members to authenticated;
create policy rr_learning_member_own_read on public.rr_learning_members
  for select to authenticated using (
    user_id=(select auth.uid()) and
    coalesce((select auth.jwt())->>'is_anonymous','false')='false' and
    (expires_at is null or expires_at>now())
  );
-- Preserve the six existing learning-enabled accounts without creating any
-- feedback/reviewer/admin membership. Additional approved learners are granted
-- rows separately through trusted provisioning, never by the public client.
insert into public.rr_learning_members(user_id)
  select user_id from public.rr_feedback_members on conflict do nothing;

drop policy rr_attempts_own_read on public.rr_learning_attempts;
drop policy rr_attempts_own_insert on public.rr_learning_attempts;
create policy rr_attempts_own_read on public.rr_learning_attempts for select to authenticated
  using(user_id=(select auth.uid()) and exists(
    select 1 from public.rr_learning_members where user_id=(select auth.uid())));
create policy rr_attempts_own_insert on public.rr_learning_attempts for insert to authenticated
  with check(user_id=(select auth.uid()) and exists(
    select 1 from public.rr_learning_members where user_id=(select auth.uid())) and
    coalesce((select auth.jwt())->>'is_anonymous','false')='false');
drop policy rr_records_own_read on public.rr_learning_records;
drop policy rr_records_own_insert on public.rr_learning_records;
drop policy rr_records_own_update on public.rr_learning_records;
create policy rr_records_own_read on public.rr_learning_records for select to authenticated
  using(user_id=(select auth.uid()) and exists(
    select 1 from public.rr_learning_members where user_id=(select auth.uid())));
create policy rr_records_own_insert on public.rr_learning_records for insert to authenticated
  with check(user_id=(select auth.uid()) and exists(
    select 1 from public.rr_learning_members where user_id=(select auth.uid())) and
    coalesce((select auth.jwt())->>'is_anonymous','false')='false');
create policy rr_records_own_update on public.rr_learning_records for update to authenticated
  using(user_id=(select auth.uid()) and exists(
    select 1 from public.rr_learning_members where user_id=(select auth.uid())))
  with check(user_id=(select auth.uid()) and exists(
    select 1 from public.rr_learning_members where user_id=(select auth.uid())));

create table rr_learning_private.release_state (
  singleton boolean primary key default true check(singleton),
  enabled boolean not null default false
);
insert into rr_learning_private.release_state(singleton,enabled) values(true,false);
create table rr_learning_private.pack_revisions (
  pack_id text primary key,
  current_revision text not null,
  steps jsonb not null check(jsonb_typeof(steps)='array' and jsonb_array_length(steps)=9)
);
insert into rr_learning_private.pack_revisions values
 ('renal-metabolic','renal-review-1:9bad9f77','[{"id":"renal-review-output-trend","optionIds":["A","B","C","D"]},{"id":"renal-review-baseline-creatinine","optionIds":["A","B","C","D"]},{"id":"renal-review-losses-and-edema","optionIds":["A","B","C","D"]},{"id":"renal-review-potassium-sample","optionIds":["A","B","C","D"]},{"id":"renal-review-potassium-ecg","optionIds":["A","B","C","D"]},{"id":"renal-review-acid-base-reassessment","optionIds":["A","B","C","D"]},{"id":"renal-review-transfer-congestion","optionIds":["A","B","C","D"]},{"id":"renal-review-transfer-medicines","optionIds":["A","B","C","D"]},{"id":"renal-review-delayed-new-patient","optionIds":["A","B","C","D"]}]'::jsonb),
 ('cardiorespiratory-deterioration','cardiorespiratory-review-1:850dba2f','[{"id":"cardiorespiratory-review-increasing-support","optionIds":["A","B","C","D"]},{"id":"cardiorespiratory-review-pressure-perfusion","optionIds":["A","B","C","D"]},{"id":"cardiorespiratory-review-tiring-breathing","optionIds":["A","B","C","D"]},{"id":"cardiorespiratory-review-congestion-perfusion","optionIds":["A","B","C","D"]},{"id":"cardiorespiratory-review-urgent-breathing-response","optionIds":["A","B","C","D"]},{"id":"cardiorespiratory-review-reconsider-fluid-plan","optionIds":["A","B","C","D"]},{"id":"cardiorespiratory-review-transfer-copd","optionIds":["A","B","C","D"]},{"id":"cardiorespiratory-review-transfer-cardiac","optionIds":["A","B","C","D"]},{"id":"cardiorespiratory-review-delayed-mixed-response","optionIds":["A","B","C","D"]}]'::jsonb),
 ('medication-safety','med-review-1:a6ea36fd','[{"id":"med-review-breathing-change","optionIds":["A","B","C","D"]},{"id":"med-review-kidney-change","optionIds":["A","B","C","D"]},{"id":"med-review-oxygen-ventilation","optionIds":["A","B","C","D"]},{"id":"med-review-regimen-reassessment","optionIds":["A","B","C","D"]},{"id":"med-review-rescue-priority","optionIds":["A","B","C","D"]},{"id":"med-review-recurrent-sedation","optionIds":["A","B","C","D"]},{"id":"med-review-transfer-sedatives","optionIds":["A","B","C","D"]},{"id":"med-review-transfer-plan","optionIds":["A","B","C","D"]},{"id":"med-review-delayed-new-patient","optionIds":["A","B","C","D"]}]'::jsonb);
revoke all on all tables in schema rr_learning_private from public,anon,authenticated;

create table public.rr_learning_reviews (
  user_id uuid not null references auth.users(id) on delete cascade,
  pack_id text not null check(pack_id in
    ('medication-safety','renal-metabolic','cardiorespiratory-deterioration')),
  envelope jsonb not null check(jsonb_typeof(envelope)='object' and char_length(envelope::text)<=250000),
  version bigint not null default 1 check(version>0 and version<=9007199254740991),
  updated_at timestamptz not null default now(),
  primary key(user_id,pack_id)
);
alter table public.rr_learning_reviews enable row level security;
revoke all on public.rr_learning_reviews from public,anon,authenticated;
grant select on public.rr_learning_reviews to authenticated;

-- No exposed table grants can bypass the controlled review protocol.
create table rr_learning_private.review_operations (
  user_id uuid not null references auth.users(id) on delete cascade,
  operation_id uuid not null,
  pack_id text not null,
  request_hash text not null check(request_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  primary key(user_id,operation_id)
);
alter table rr_learning_private.review_operations enable row level security;
revoke all on rr_learning_private.review_operations from public,anon,authenticated;

create function rr_learning_private.can_sync() returns boolean
language sql stable security definer set search_path='' as $$
  select auth.uid() is not null and
    coalesce(auth.jwt()->>'is_anonymous','false')='false' and
    exists(select 1 from public.rr_learning_members m where m.user_id=auth.uid()
      and (m.expires_at is null or m.expires_at>now())) and
    exists(select 1 from rr_learning_private.release_state where singleton and enabled);
$$;
revoke all on function rr_learning_private.can_sync() from public,anon,authenticated;
grant execute on function rr_learning_private.can_sync() to authenticated;
create policy rr_learning_reviews_own_read on public.rr_learning_reviews for select to authenticated
  using(user_id=(select auth.uid()) and (select rr_learning_private.can_sync()));

create function rr_learning_private.snapshot(raw text, subject uuid, selected_pack text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare s jsonb; a jsonb; previous timestamptz; at_time timestamptz; expected_due timestamptz;
begin
  if raw is null or octet_length(raw) not between 1 and 20000 then
    raise exception using errcode='22023',message='Invalid review snapshot';
  end if;
  s:=raw::jsonb;
  if jsonb_typeof(s) is distinct from 'object' or
    not(s ?& array['formatVersion','id','ownerId','packId','revision','startedAt','updatedAt','answers','dueAt']) or
    (select count(*) from jsonb_object_keys(s))<>9 or s->'formatVersion'<>'1'::jsonb or
    s->>'ownerId' is distinct from subject::text or s->>'packId' is distinct from selected_pack or
    jsonb_typeof(s->'id') is distinct from 'string' or char_length(s->>'id') not between 6 and 150 or
    jsonb_typeof(s->'revision') is distinct from 'string' or char_length(s->>'revision') not between 1 and 150 or
    jsonb_typeof(s->'answers') is distinct from 'array' or jsonb_array_length(s->'answers')>9 then
    raise exception using errcode='22023',message='Invalid owned review snapshot';
  end if;
  if jsonb_typeof(s->'startedAt') is distinct from 'string' or
    jsonb_typeof(s->'updatedAt') is distinct from 'string' or
    (s->>'startedAt')!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]([.][0-9]{1,3})?Z$' or
    (s->>'updatedAt')!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]([.][0-9]{1,3})?Z$' then
    raise exception using errcode='22023',message='Invalid review time';
  end if;
  previous:=(s->>'startedAt')::timestamptz;
  for a in select value from jsonb_array_elements(s->'answers') loop
    if jsonb_typeof(a) is distinct from 'object' or
      not(a ?& array['itemId','selected','answeredAt']) or
      (select count(*) from jsonb_object_keys(a))<>3 or
      jsonb_typeof(a->'itemId') is distinct from 'string' or char_length(a->>'itemId') not between 1 and 100 or
      jsonb_typeof(a->'selected') is distinct from 'string' or char_length(a->>'selected') not between 1 and 20 or
      jsonb_typeof(a->'answeredAt') is distinct from 'string' or
      (a->>'answeredAt')!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]([.][0-9]{1,3})?Z$' then
      raise exception using errcode='22023',message='Invalid committed review answer';
    end if;
    at_time:=(a->>'answeredAt')::timestamptz;
    if at_time<previous then raise exception using errcode='22023',message='Review answer time regressed'; end if;
    previous:=at_time;
  end loop;
  if (select count(distinct value->>'itemId') from jsonb_array_elements(s->'answers'))<>
    jsonb_array_length(s->'answers') or previous<>(s->>'updatedAt')::timestamptz then
    raise exception using errcode='22023',message='Invalid review response history';
  end if;
  if jsonb_array_length(s->'answers')>=8 then
    expected_due:=((s->'answers'->7)->>'answeredAt')::timestamptz+interval '24 hours';
    if jsonb_typeof(s->'dueAt') is distinct from 'string' or
      (s->>'dueAt')!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]([.][0-9]{1,3})?Z$' or
      s->>'dueAt'<>to_char(expected_due at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') or
      (jsonb_array_length(s->'answers')=9 and
        ((s->'answers'->8)->>'answeredAt')::timestamptz<expected_due) then
      raise exception using errcode='22023',message='Invalid delayed review timing';
    end if;
  elsif s->'dueAt' is distinct from 'null'::jsonb then
    raise exception using errcode='22023',message='Premature review due time';
  end if;
  return s;
exception when invalid_text_representation or invalid_datetime_format or datetime_field_overflow then
  raise exception using errcode='22023',message='Unreadable review snapshot';
end; $$;
revoke all on function rr_learning_private.snapshot(text,uuid,text) from public,anon,authenticated;

create function rr_learning_private.current_snapshot(s jsonb,selected_pack text) returns boolean
language sql stable security invoker set search_path='' as $$
  select exists(select 1 from rr_learning_private.pack_revisions p
    where p.pack_id=selected_pack and p.current_revision=s->>'revision' and
    not exists(select 1 from jsonb_array_elements(s->'answers') with ordinality a(value,n)
      where a.value->>'itemId' is distinct from p.steps->(a.n::integer-1)->>'id' or
        not (p.steps->(a.n::integer-1)->'optionIds' @> jsonb_build_array(a.value->>'selected'))));
$$;
revoke all on function rr_learning_private.current_snapshot(jsonb,text) from public,anon,authenticated;

create function rr_learning_private.prefix(shorter jsonb,longer jsonb) returns boolean
language sql immutable security invoker set search_path='' as $$
  select jsonb_typeof(shorter)='array' and jsonb_typeof(longer)='array' and
    jsonb_array_length(shorter)<=jsonb_array_length(longer) and
    not exists(select 1 from jsonb_array_elements(shorter) with ordinality a(value,n)
      where a.value is distinct from longer->(a.n::integer-1));
$$;
revoke all on function rr_learning_private.prefix(jsonb,jsonb) from public,anon,authenticated;

create function rr_learning_private.apply(
  expected_owner uuid, operation_id uuid, pack_id text, expected_version bigint,
  candidate jsonb, requested_action text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
  subject uuid:=auth.uid(); existing public.rr_learning_reviews%rowtype;
  old_session jsonb; next_session jsonb; entry jsonb; prior jsonb; request_value jsonb;
  prior_hash text; request_hash_value text;
  canonical jsonb; revision_value text; accepted boolean:=false; same_session boolean;
begin
  if subject is null or expected_owner is distinct from subject or
    coalesce(auth.jwt()->>'is_anonymous','false')<>'false' then
    raise exception using errcode='42501',message='Review owner authorization required';
  end if;
  if not exists(select 1 from rr_learning_private.release_state where singleton and enabled) then
    raise exception using errcode='55000',message='Review learning release is disabled';
  end if;
  -- Serialize this account's three small review records, including initial
  -- inserts and request replay, without trusting any client-side lock.
  perform 1 from public.rr_learning_members m where m.user_id=subject and
    (m.expires_at is null or m.expires_at>now()) for update;
  if not found then raise exception using errcode='42501',message='Learning membership required'; end if;
  if operation_id is null or expected_version is null or expected_version<0 or
    expected_version>9007199254740991 or requested_action not in ('advance','recover') or
    requested_action is null then
    raise exception using errcode='22023',message='Invalid review operation';
  end if;
  select p.current_revision into revision_value from rr_learning_private.pack_revisions p
    where p.pack_id=apply.pack_id;
  if revision_value is null then raise exception using errcode='22023',message='Unknown review pack'; end if;
  request_value:=jsonb_build_object('packId',pack_id,'version',expected_version,
    'envelope',candidate,'action',requested_action);
  request_hash_value:=encode(sha256(convert_to(request_value::text,'UTF8')),'hex');
  select o.request_hash into prior_hash from rr_learning_private.review_operations o
    where o.user_id=subject and o.operation_id=apply.operation_id;
  select r.* into existing from public.rr_learning_reviews r
    where r.user_id=subject and r.pack_id=apply.pack_id for update;
  if prior_hash is not null then
    if prior_hash<>request_hash_value then raise exception using errcode='22023',message='Operation ID was reused with different data'; end if;
    canonical:=jsonb_build_object('packId',existing.pack_id,'version',existing.version,'envelope',existing.envelope);
    return jsonb_build_object('owner',subject,'saved',true,'record',canonical);
  end if;
  if candidate is null or jsonb_typeof(candidate) is distinct from 'object' or
    not(candidate ?& array['formatVersion','packId','activeRaw','archives']) or
    (select count(*) from jsonb_object_keys(candidate))<>4 or
    candidate->'formatVersion'<>'1'::jsonb or candidate->>'packId' is distinct from pack_id or
    jsonb_typeof(candidate->'activeRaw') is distinct from 'string' or
    jsonb_typeof(candidate->'archives') is distinct from 'array' or
    jsonb_array_length(candidate->'archives')>10 or octet_length(candidate::text)>240000 then
    raise exception using errcode='22023',message='Invalid review envelope';
  end if;
  next_session:=rr_learning_private.snapshot(candidate->>'activeRaw',subject,pack_id);
  if next_session->>'revision'=revision_value and
    not rr_learning_private.current_snapshot(next_session,pack_id) then
    raise exception using errcode='22023',message='Current review answers do not match the published items';
  end if;
  for entry in select value from jsonb_array_elements(candidate->'archives') loop
    if jsonb_typeof(entry) is distinct from 'object' or
      not(entry ?& array['archivedAt','raw']) or
      (select count(*) from jsonb_object_keys(entry))<>2 or
      jsonb_typeof(entry->'raw') is distinct from 'string' or
      octet_length(entry->>'raw') not between 1 and 20000 or
      jsonb_typeof(entry->'archivedAt') is distinct from 'string' or
      (entry->>'archivedAt')!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]([.][0-9]{1,3})?Z$' then
      raise exception using errcode='22023',message='Invalid preserved review copy';
    end if;
    perform (entry->>'archivedAt')::timestamptz;
    -- Readable copies must retain this account; unreadable historical raw is
    -- never interpreted or graded. The exact string is retained unchanged.
    begin
      prior:=(entry->>'raw')::jsonb;
      if jsonb_typeof(prior)='object' and prior ? 'ownerId' and
        prior->>'ownerId' is distinct from subject::text then
        raise exception using errcode='22023',message='Preserved review belongs to another account';
      end if;
    exception when invalid_text_representation then null;
    end;
  end loop;
  if (select count(distinct value->>'raw') from jsonb_array_elements(candidate->'archives'))<>
    jsonb_array_length(candidate->'archives') then
    raise exception using errcode='22023',message='Duplicate preserved review copy';
  end if;
  if requested_action='recover' and
    (next_session->>'revision'<>revision_value or jsonb_array_length(next_session->'answers')<>0) then
    raise exception using errcode='22023',message='Recovery requires an empty current review';
  end if;
  if existing.user_id is null then
    if expected_version<>0 then raise exception using errcode='22023',message='Unknown account review version'; end if;
    insert into public.rr_learning_reviews(user_id,pack_id,envelope) values(subject,pack_id,candidate)
      returning * into existing;
    accepted:=true;
  else
    begin old_session:=rr_learning_private.snapshot(existing.envelope->>'activeRaw',subject,pack_id);
    exception when sqlstate '22023' then old_session:=null; end;
    if old_session->>'revision'=revision_value and
      not rr_learning_private.current_snapshot(old_session,pack_id) then old_session:=null; end if;
    same_session:=old_session is not null and
      (old_session-array['answers','updatedAt','dueAt'])=(next_session-array['answers','updatedAt','dueAt']);
    if requested_action='advance' and same_session and
      rr_learning_private.prefix(next_session->'answers',old_session->'answers') and
      rr_learning_private.prefix(candidate->'archives',existing.envelope->'archives') then
      accepted:=true; -- identical/subsumed retry cannot regress canonical work.
    elsif expected_version=existing.version then
      if requested_action='advance' and same_session and
        rr_learning_private.prefix(old_session->'answers',next_session->'answers') and
        rr_learning_private.prefix(existing.envelope->'archives',candidate->'archives') then
        update public.rr_learning_reviews r set envelope=candidate,version=r.version+1,
          updated_at=clock_timestamp() where r.user_id=subject and r.pack_id=apply.pack_id returning * into existing;
        accepted:=true;
      elsif requested_action='recover' and
        (old_session is null or old_session->>'revision'<>revision_value) and
        (old_session is null or old_session->>'id'<>next_session->>'id') and
        rr_learning_private.prefix(existing.envelope->'archives',candidate->'archives') and
        exists(select 1 from jsonb_array_elements(candidate->'archives') a
          where a->>'raw'=existing.envelope->>'activeRaw') then
        update public.rr_learning_reviews r set envelope=candidate,version=r.version+1,
          updated_at=clock_timestamp() where r.user_id=subject and r.pack_id=apply.pack_id returning * into existing;
        accepted:=true;
      end if;
    end if;
  end if;
  canonical:=jsonb_build_object('packId',existing.pack_id,'version',existing.version,'envelope',existing.envelope);
  if accepted then
    insert into rr_learning_private.review_operations(user_id,operation_id,pack_id,request_hash)
      values(subject,operation_id,pack_id,request_hash_value);
    return jsonb_build_object('owner',subject,'saved',true,'record',canonical);
  end if;
  return jsonb_build_object('owner',subject,'saved',false,'conflict',true,'record',canonical);
exception when invalid_text_representation or invalid_datetime_format or datetime_field_overflow then
  raise exception using errcode='22023',message='Invalid review request';
end; $$;
revoke all on function rr_learning_private.apply(uuid,uuid,text,bigint,jsonb,text) from public,anon,authenticated;
grant execute on function rr_learning_private.apply(uuid,uuid,text,bigint,jsonb,text) to authenticated;

create function public.rr_learning_review_apply(
  expected_owner uuid, operation_id uuid, pack_id text, expected_version bigint,
  candidate jsonb, requested_action text
) returns jsonb language sql security invoker set search_path='' as $$
  select rr_learning_private.apply(expected_owner,operation_id,pack_id,expected_version,candidate,requested_action);
$$;
revoke all on function public.rr_learning_review_apply(uuid,uuid,text,bigint,jsonb,text) from public,anon,authenticated;
grant execute on function public.rr_learning_review_apply(uuid,uuid,text,bigint,jsonb,text) to authenticated;
