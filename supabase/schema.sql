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

-- 2) AI coach usage: one counter per user per day, so your Anthropic key has a daily cap.
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day     date not null,
  count   int  not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
drop policy if exists "ai_usage: read own" on public.ai_usage;
create policy "ai_usage: read own" on public.ai_usage for select to authenticated using (auth.uid() = user_id);

-- Atomically count one request; returns the new count, or -1 if the user is over the cap.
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
