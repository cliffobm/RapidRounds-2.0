-- Isolated review only. Activation and cohort rotation are explicit release steps.
-- NULL invitation_cohort preserves every existing manually provisioned member.
alter table public.rr_learning_members
  add column invitation_cohort text check(invitation_cohort ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$'),
  add column revoked_at timestamptz,
  add constraint rr_invited_member_expiry check(invitation_cohort is null or expires_at is not null);

create table rr_learning_private.enrollment_state (
  singleton boolean primary key default true check(singleton),
  enabled boolean not null default false,
  cohort text check(cohort ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$'),
  check(not enabled or cohort is not null)
);
insert into rr_learning_private.enrollment_state(singleton,enabled) values(true,false);
alter table rr_learning_private.enrollment_state enable row level security;
revoke all on rr_learning_private.enrollment_state from public,anon,authenticated,service_role,supabase_auth_admin;
grant usage on schema rr_learning_private to service_role,supabase_auth_admin;
grant select on rr_learning_private.enrollment_state to service_role,supabase_auth_admin;
create policy rr_enrollment_state_internal_read on rr_learning_private.enrollment_state
  for select to service_role,supabase_auth_admin using(true);

create table rr_learning_private.signup_tickets (
  ticket_hash text primary key check(ticket_hash ~ '^[0-9a-f]{64}$'),
  email text not null check(email=lower(btrim(email)) and char_length(email) between 3 and 254),
  cohort text not null,
  expires_at timestamptz not null
);
alter table rr_learning_private.signup_tickets enable row level security;
revoke all on rr_learning_private.signup_tickets from public,anon,authenticated,service_role,supabase_auth_admin;
grant select,insert,delete on rr_learning_private.signup_tickets to service_role;
grant select,delete on rr_learning_private.signup_tickets to supabase_auth_admin;
create policy rr_signup_ticket_service on rr_learning_private.signup_tickets
  to service_role using(true) with check(true);
create policy rr_signup_ticket_hook_read on rr_learning_private.signup_tickets
  for select to supabase_auth_admin using(true);
create policy rr_signup_ticket_hook_consume on rr_learning_private.signup_tickets
  for delete to supabase_auth_admin using(true);

-- Only the server can mint a ticket, after checking a signed invitation.
-- The database stores its hash, never the bearer ticket or password.
create function public.rr_tester_signup_ticket(
  signup_email text,ticket_hash text,invited_cohort text,ticket_expires_at timestamptz
) returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is not null or not exists(
    select 1 from rr_learning_private.enrollment_state s
    where s.singleton and s.enabled and s.cohort=invited_cohort) then
    raise exception using errcode='42501',message='Invitation enrollment is disabled';
  end if;
  if signup_email is null or signup_email<>lower(btrim(signup_email)) or
    char_length(signup_email) not between 3 and 254 or
    signup_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or
    ticket_hash is null or ticket_hash !~ '^[0-9a-f]{64}$' or
    ticket_expires_at is null or not isfinite(ticket_expires_at) or
    ticket_expires_at<=clock_timestamp() or ticket_expires_at>clock_timestamp()+interval '5 minutes' then
    raise exception using errcode='22023',message='Invalid signup ticket';
  end if;
  delete from rr_learning_private.signup_tickets t where t.expires_at<=clock_timestamp();
  insert into rr_learning_private.signup_tickets values(ticket_hash,signup_email,invited_cohort,ticket_expires_at);
  return true;
end; $$;
revoke all on function public.rr_tester_signup_ticket(text,text,text,timestamptz) from public,anon,authenticated,supabase_auth_admin;
grant execute on function public.rr_tester_signup_ticket(text,text,text,timestamptz) to service_role;

-- Configure as Auth Before User Created. SECURITY INVOKER is intentional.
-- Editable user_metadata transports one short-lived nonce; it never grants access.
create function rr_learning_private.before_tester_user_created(event jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare signup_email text; ticket text; consumed text;
  denied jsonb:=jsonb_build_object('error',jsonb_build_object(
    'http_code',403,'message','Open a current RapidRounds invitation to create an account.'));
begin
  signup_email:=lower(btrim(event->'user'->>'email'));
  ticket:=event->'user'->'user_metadata'->>'rr_signup_ticket';
  if jsonb_typeof(event->'user'->'email') is distinct from 'string' or
    jsonb_typeof(event->'user'->'user_metadata'->'rr_signup_ticket') is distinct from 'string' or
    ticket is null or ticket !~ '^[0-9a-f]{64}$' or
    coalesce(event->'user'->>'is_anonymous','false')<>'false' or
    event->'user'->'app_metadata'->>'provider' is distinct from 'email' then
    return denied;
  end if;
  delete from rr_learning_private.signup_tickets t
    using rr_learning_private.enrollment_state s
    where t.ticket_hash=encode(sha256(convert_to(ticket,'UTF8')),'hex') and
      t.email=signup_email and t.expires_at>clock_timestamp() and
      s.singleton and s.enabled and s.cohort=t.cohort
    returning t.cohort into consumed;
  if consumed is null then return denied; end if;
  return '{}'::jsonb;
end; $$;
revoke all on function rr_learning_private.before_tester_user_created(jsonb)
  from public,anon,authenticated,service_role;
grant execute on function rr_learning_private.before_tester_user_created(jsonb) to supabase_auth_admin;

create function rr_learning_private.tester_expiry(value text) returns timestamptz
language plpgsql immutable security invoker set search_path='' as $$
declare parsed timestamptz; canonical text;
begin
  if value is null or value !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}([.][0-9]{3})?Z$' then return null; end if;
  parsed:=value::timestamptz;
  canonical:=to_char(parsed at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  if canonical<>value and replace(canonical,'.000Z','Z')<>value then return null; end if;
  return parsed;
exception when invalid_datetime_format or datetime_field_overflow then return null;
end; $$;
revoke all on function rr_learning_private.tester_expiry(text) from public,anon,authenticated,service_role,supabase_auth_admin;

-- No caller-selected subject: RLS consults the current Auth row rather than
-- stale JWT metadata. Rotation, disable, expiry and explicit revocation are immediate.
create function rr_learning_private.has_membership() returns boolean
language sql stable security definer set search_path='' as $$
  select auth.uid() is not null and
    coalesce(auth.jwt()->>'is_anonymous','false')='false' and exists(
      select 1 from public.rr_learning_members m where m.user_id=auth.uid() and
        m.revoked_at is null and (m.expires_at is null or m.expires_at>now()) and (
          m.invitation_cohort is null or exists(
            select 1 from rr_learning_private.enrollment_state s,auth.users u
            where s.singleton and s.enabled and s.cohort=m.invitation_cohort and
              u.id=m.user_id and u.deleted_at is null and not coalesce(u.is_anonymous,false) and
              u.email_confirmed_at is not null and u.email_confirmed_at<=now() and
              jsonb_typeof(u.raw_app_meta_data->'rapidrounds_tester')='object' and
              u.raw_app_meta_data->'rapidrounds_tester'->>'cohort'=m.invitation_cohort and
              rr_learning_private.tester_expiry(u.raw_app_meta_data->'rapidrounds_tester'->>'expires_at')=m.expires_at
          )
        )
    );
$$;
revoke all on function rr_learning_private.has_membership() from public,anon,authenticated,service_role,supabase_auth_admin;
grant execute on function rr_learning_private.has_membership() to authenticated;
drop policy rr_learning_member_own_read on public.rr_learning_members;
create policy rr_learning_member_own_read on public.rr_learning_members for select to authenticated
  using(user_id=(select auth.uid()) and (select rr_learning_private.has_membership()));
create or replace function rr_learning_private.can_sync() returns boolean
language sql stable security definer set search_path='' as $$
  select (select rr_learning_private.has_membership()) and
    exists(select 1 from rr_learning_private.release_state where singleton and enabled);
$$;

-- One transaction locks and verifies the authoritative identity, preserves every
-- other app_metadata key and never grants feedback, reviewer or paid privileges.
create function rr_learning_private.enroll_tester(
  subject_id uuid,expected_email text,invited_cohort text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare u auth.users%rowtype; m public.rr_learning_members%rowtype;
  entitlement jsonb; expiry timestamptz; expiry_text text; already boolean:=false;
begin
  if auth.uid() is not null or not exists(select 1 from rr_learning_private.enrollment_state s
    where s.singleton and s.enabled and s.cohort=invited_cohort) then
    raise exception using errcode='42501',message='Invitation enrollment is disabled';
  end if;
  select * into u from auth.users where id=subject_id for update;
  if u.id is null or expected_email is null or lower(btrim(u.email)) is distinct from expected_email or
    u.email_confirmed_at is null or u.email_confirmed_at>now() or
    u.deleted_at is not null or coalesce(u.is_anonymous,false) then
    raise exception using errcode='42501',message='Verified matching identity required';
  end if;
  if u.raw_app_meta_data is not null and jsonb_typeof(u.raw_app_meta_data)<>'object' then
    raise exception using errcode='22023',message='Invalid account configuration';
  end if;
  select * into m from public.rr_learning_members where user_id=subject_id for update;
  if m.revoked_at is not null then
    raise exception using errcode='42501',message='Learning access was revoked';
  end if;
  entitlement:=u.raw_app_meta_data->'rapidrounds_tester';
  expiry:=rr_learning_private.tester_expiry(entitlement->>'expires_at');
  already:=jsonb_typeof(entitlement)='object' and entitlement->>'cohort'=invited_cohort and
    expiry>now() and expiry<=now()+interval '30 days';
  if not coalesce(already,false) then
    expiry:=date_trunc('milliseconds',clock_timestamp()+interval '30 days');
    expiry_text:=to_char(expiry at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
    update auth.users set raw_app_meta_data=jsonb_set(coalesce(u.raw_app_meta_data,'{}'::jsonb),
      '{rapidrounds_tester}',jsonb_build_object('cohort',invited_cohort,'expires_at',expiry_text))
      where id=subject_id;
  end if;
  insert into public.rr_learning_members(user_id,expires_at,invitation_cohort)
    values(subject_id,expiry,invited_cohort)
    on conflict(user_id) do update set expires_at=excluded.expires_at,
      invitation_cohort=excluded.invitation_cohort
    where rr_learning_members.invitation_cohort is not null;
  return jsonb_build_object('owner',subject_id,'status',
    case when coalesce(already,false) then 'already-admitted' else 'enrolled' end);
end; $$;
revoke all on function rr_learning_private.enroll_tester(uuid,text,text) from public,anon,authenticated,supabase_auth_admin;
grant execute on function rr_learning_private.enroll_tester(uuid,text,text) to service_role;
create function public.rr_tester_enroll(subject_id uuid,expected_email text,invited_cohort text)
returns jsonb language sql security invoker set search_path='' as $$
  select rr_learning_private.enroll_tester(subject_id,expected_email,invited_cohort);
$$;
revoke all on function public.rr_tester_enroll(uuid,text,text) from public,anon,authenticated,supabase_auth_admin;
grant execute on function public.rr_tester_enroll(uuid,text,text) to service_role;

-- Keep the established review protocol and add the live membership gate to
-- its privileged implementation, including idempotent read/replay paths.
create or replace function rr_learning_private.apply(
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
  if not rr_learning_private.has_membership() then
    raise exception using errcode='42501',message='Learning membership required';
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
