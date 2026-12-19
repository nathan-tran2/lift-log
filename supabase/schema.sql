-- Lift log: Supabase schema. Run once in the Supabase SQL editor.
-- Every row and file belongs to one signed-in user; Row Level Security keeps them private.

-- 1) Documents: the app stores each workout, weigh-in, activity, food day, max and coach note as one JSON document.
create table if not exists public.docs (
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  path       text        not null,
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, path)
);
alter table public.docs enable row level security;

drop policy if exists "docs: read own"   on public.docs;
drop policy if exists "docs: insert own" on public.docs;
drop policy if exists "docs: update own" on public.docs;
drop policy if exists "docs: delete own" on public.docs;
create policy "docs: read own"   on public.docs for select to authenticated using (auth.uid() = user_id);
create policy "docs: insert own" on public.docs for insert to authenticated with check (auth.uid() = user_id);
create policy "docs: update own" on public.docs for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "docs: delete own" on public.docs for delete to authenticated using (auth.uid() = user_id);

-- Keep documents a sane size (256 KB each).
alter table public.docs drop constraint if exists docs_size;
alter table public.docs add constraint docs_size check (pg_column_size(data) < 262144);

-- 2) AI coach usage: one counter per user per day (daily request cap), plus a site-wide daily spending cap.
--    Service-role only: the coach function reads and writes these; the browser asks it via {"peek": true}.
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day     date not null,
  count   int  not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
create table if not exists public.ai_site_usage (
  day      date          primary key,
  requests int           not null default 0,
  cents    numeric(12,4) not null default 0
);
alter table public.ai_site_usage enable row level security;
revoke all on public.ai_site_usage from anon, authenticated;

drop policy if exists "ai_usage: read own" on public.ai_usage;
revoke all on public.ai_usage from anon, authenticated;

-- Reserve one request: checks the site budget (with the worst-case cost) and the user's daily cap together.
create or replace function public.ai_reserve(p_user uuid, p_cap int, p_est numeric, p_site_cap numeric)
returns json language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'America/New_York')::date; n int; c numeric;
begin
  insert into ai_site_usage (day) values (d) on conflict (day) do nothing;
  select cents into c from ai_site_usage where day = d for update;
  if c + p_est > p_site_cap then return json_build_object('ok', false, 'reason', 'site'); end if;
  insert into ai_usage (user_id, day, count) values (p_user, d, 1)
  on conflict (user_id, day) do update set count = ai_usage.count + 1
  returning count into n;
  if n > p_cap then
    update ai_usage set count = count - 1 where user_id = p_user and day = d;
    return json_build_object('ok', false, 'reason', 'user');
  end if;
  update ai_site_usage set requests = requests + 1, cents = cents + p_est where day = d;
  return json_build_object('ok', true, 'used', n, 'day', d);
end $$;

-- Settle a reservation to the real cost (p_delta = actual - estimate), or refund it entirely if Claude failed.
create or replace function public.ai_settle(p_user uuid, p_day date, p_delta numeric, p_refund boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update ai_site_usage set cents = greatest(0, cents + p_delta), requests = requests - (case when p_refund then 1 else 0 end) where day = p_day;
  if p_refund then update ai_usage set count = greatest(0, count - 1) where user_id = p_user and day = p_day; end if;
end $$;

revoke all on function public.ai_reserve(uuid, int, numeric, numeric) from public, anon, authenticated;
revoke all on function public.ai_settle(uuid, date, numeric, boolean) from public, anon, authenticated;
grant execute on function public.ai_reserve(uuid, int, numeric, numeric) to service_role;
grant execute on function public.ai_settle(uuid, date, numeric, boolean) to service_role;

-- Older per-user-only counter, kept as the coach function's fallback.
create or replace function public.ai_bump(p_user uuid, p_cap int)
returns int language plpgsql security definer set search_path = public as $$
declare n int; d date := (now() at time zone 'America/New_York')::date;
begin
  insert into ai_usage (user_id, day, count) values (p_user, d, 1)
  on conflict (user_id, day) do update set count = ai_usage.count + 1
  returning count into n;
  if n > p_cap then
    update ai_usage set count = count - 1 where user_id = p_user and day = d;
    return -1;
  end if;
  return n;
end $$;
revoke all on function public.ai_bump(uuid, int) from public, anon, authenticated;
grant execute on function public.ai_bump(uuid, int) to service_role;

-- 3) Photos and videos: a private bucket; each user can only touch files in their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 52428800, array['image/*', 'video/*'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media: read own"   on storage.objects;
drop policy if exists "media: upload own" on storage.objects;
drop policy if exists "media: update own" on storage.objects;
drop policy if exists "media: delete own" on storage.objects;
create policy "media: read own"   on storage.objects for select to authenticated using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media: upload own" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media: update own" on storage.objects for update to authenticated using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media: delete own" on storage.objects for delete to authenticated using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
