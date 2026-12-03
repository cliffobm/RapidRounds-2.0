-- Isolated tester project: private learner history and accountable review.
create table public.rr_learning_attempts (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 240),
  kind text not null check (kind in ('rapid-round','rapid-response','study','practice','guided-case','evolving-case','legacy-practice','quick-check')),
  content_id text not null check (char_length(content_id) between 1 and 150),
  revision text not null check (char_length(revision) between 1 and 150),
  payload jsonb not null check (jsonb_typeof(payload)='object' and char_length(payload::text)<=30000 and payload ?& array['id','kind','contentId','revision'] and payload->>'id'=id and payload->>'kind'=kind and payload->>'contentId'=content_id and payload->>'revision'=revision),
  created_at timestamptz not null default now(),
  primary key (user_id,id)
);
create index rr_learning_attempts_recent on public.rr_learning_attempts(user_id,created_at desc);
alter table public.rr_learning_attempts enable row level security;
revoke all on public.rr_learning_attempts from anon,authenticated;
grant select on public.rr_learning_attempts to authenticated;
grant insert(user_id,id,kind,content_id,revision,payload) on public.rr_learning_attempts to authenticated;
create policy rr_attempts_own_read on public.rr_learning_attempts for select to authenticated using (user_id=(select auth.uid()) and exists(select 1 from public.rr_feedback_members where user_id=(select auth.uid())));
create policy rr_attempts_own_insert on public.rr_learning_attempts for insert to authenticated with check (
  user_id=(select auth.uid()) and exists(select 1 from public.rr_feedback_members where user_id=(select auth.uid())) and coalesce((select auth.jwt())->>'is_anonymous','false')='false'
);

create table public.rr_learning_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_key text not null check (char_length(storage_key) between 1 and 240),
  payload jsonb not null check (char_length(payload::text)<=250000),
  version bigint not null default 1 check (version>0),
  updated_at timestamptz not null default now(),
  primary key(user_id,storage_key)
);
alter table public.rr_learning_records enable row level security;
revoke all on public.rr_learning_records from anon,authenticated;
grant select on public.rr_learning_records to authenticated;
grant insert(user_id,storage_key,payload) on public.rr_learning_records to authenticated;
grant update(payload,version) on public.rr_learning_records to authenticated;
create policy rr_records_own_read on public.rr_learning_records for select to authenticated using(user_id=(select auth.uid()) and exists(select 1 from public.rr_feedback_members where user_id=(select auth.uid())));
create policy rr_records_own_insert on public.rr_learning_records for insert to authenticated with check (
  user_id=(select auth.uid()) and exists(select 1 from public.rr_feedback_members where user_id=(select auth.uid())) and coalesce((select auth.jwt())->>'is_anonymous','false')='false'
);
create policy rr_records_own_update on public.rr_learning_records for update to authenticated using(user_id=(select auth.uid()) and exists(select 1 from public.rr_feedback_members where user_id=(select auth.uid()))) with check(user_id=(select auth.uid()) and exists(select 1 from public.rr_feedback_members where user_id=(select auth.uid())));
create function public.rr_learning_record_version() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if new.version<>old.version+1 then raise exception 'Checkpoint version must advance by one'; end if;
  new.updated_at:=clock_timestamp();
  return new;
end; $$;
revoke all on function public.rr_learning_record_version() from public,anon,authenticated;
create trigger rr_learning_record_version before update on public.rr_learning_records for each row execute function public.rr_learning_record_version();

create function public.rr_learning_summary() returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('attempts',count(*),'roundIds',coalesce(jsonb_agg(distinct content_id) filter(where kind='rapid-round'),'[]'::jsonb))
  from public.rr_learning_attempts where user_id=(select auth.uid());
$$;
revoke all on function public.rr_learning_summary() from public,anon;
grant execute on function public.rr_learning_summary() to authenticated;

create table public.rr_content_reviews (
  id uuid primary key default gen_random_uuid(),
  round_id text not null check(char_length(round_id) between 1 and 150),
  revision text not null check(char_length(revision) between 1 and 150),
  verdict text not null check(verdict in ('reviewed','needs_changes')),
  reviewer_id uuid not null references auth.users(id) on delete cascade,
  reviewer_name text not null check(char_length(trim(reviewer_name)) between 3 and 120),
  credentials text not null check(char_length(trim(credentials)) between 2 and 120),
  note text not null default '' check(char_length(note)<=2000),
  checks jsonb not null check(jsonb_typeof(checks)='object'),
  created_at timestamptz not null default now(),
  check(verdict<>'reviewed' or (checks @> '{"scope":true,"key":true,"mechanism":true,"alternatives":true,"evidence":true,"accessibility":true}'::jsonb))
);
create index rr_content_reviews_version on public.rr_content_reviews(round_id,revision,created_at desc);
alter table public.rr_content_reviews enable row level security;
revoke all on public.rr_content_reviews from anon,authenticated;
grant select on public.rr_content_reviews to authenticated;
grant insert(round_id,revision,verdict,reviewer_id,reviewer_name,credentials,note,checks) on public.rr_content_reviews to authenticated;
create policy rr_content_member_read on public.rr_content_reviews for select to authenticated using(exists(select 1 from public.rr_feedback_members where user_id=(select auth.uid())));
create policy rr_content_reviewer_insert on public.rr_content_reviews for insert to authenticated with check(
  reviewer_id=(select auth.uid()) and exists(select 1 from public.rr_feedback_members where user_id=(select auth.uid()) and can_review)
);

alter table public.rr_item_feedback add column published_revision text not null default '' check(char_length(published_revision)<=160);
alter table public.rr_item_feedback add column resolution_href text not null default '' check(resolution_href='' or (resolution_href ~ '^/(rapid-rounds|practice|study|rr/|evolving/|rapid-response)' and resolution_href !~ '[\\[:cntrl:]]' and char_length(resolution_href)<=500));
grant update(published_revision,resolution_href) on public.rr_item_feedback to authenticated;
create or replace function public.rr_feedback_record_review() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  new.reviewed_at:=clock_timestamp();
  new.review_history:=old.review_history||jsonb_build_array(jsonb_build_object('reviewer_id',auth.uid(),'at',new.reviewed_at,'from',old.status,'to',new.status,'note',new.reviewer_note,'published_revision',new.published_revision,'resolution_href',new.resolution_href));
  return new;
end; $$;
revoke all on function public.rr_feedback_record_review() from public,anon,authenticated;
