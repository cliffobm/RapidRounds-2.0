create or replace function rr_learning_private.enroll_tester(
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
    expiry:=date_trunc('milliseconds',now()+interval '30 days');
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
