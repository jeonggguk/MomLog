-- 우리 아기 기록. Supabase SQL Editor에서 한 번 실행합니다.
-- 로그인 없이 anon 키로 기록을 읽고 씁니다. 주소가 공개되면 기록도 열립니다.

create extension if not exists pgcrypto;

create table if not exists public.baby (
  id integer primary key check (id = 1),
  name text not null default '',
  birth_date date,
  birth_time text,
  birth_weight numeric(4, 2),
  theme text not null default 'light' check (theme in ('light', 'dark')),
  notifications jsonb not null default '{"enabled": false, "feedingIntervalHours": 3}'::jsonb,
  profile_path text,
  updated_at timestamptz not null default now()
);

create table if not exists public.records (
  id uuid primary key default gen_random_uuid(),
  record_date date not null,
  record_time text not null,
  type text not null,
  memo text not null default '',
  data jsonb not null default '{}'::jsonb,
  created_by uuid,
  updated_by uuid,
  created_by_role text check (created_by_role in ('mother', 'father')),
  updated_by_role text check (updated_by_role in ('mother', 'father')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists records_date_time_idx on public.records (record_date, record_time);
create index if not exists records_type_date_idx on public.records (type, record_date);

alter table public.baby enable row level security;
alter table public.records enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update on public.baby to anon, authenticated;
grant select, insert, update, delete on public.records to anon, authenticated;

drop policy if exists baby_select on public.baby;
create policy baby_select on public.baby
  for select to anon, authenticated
  using (true);

drop policy if exists baby_insert on public.baby;
create policy baby_insert on public.baby
  for insert to anon, authenticated
  with check (true);

drop policy if exists baby_update on public.baby;
create policy baby_update on public.baby
  for update to anon, authenticated
  using (true)
  with check (true);

drop policy if exists records_select on public.records;
create policy records_select on public.records
  for select to anon, authenticated
  using (true);

drop policy if exists records_insert on public.records;
create policy records_insert on public.records
  for insert to anon, authenticated
  with check (true);

drop policy if exists records_update on public.records;
create policy records_update on public.records
  for update to anon, authenticated
  using (true)
  with check (true);

drop policy if exists records_delete on public.records;
create policy records_delete on public.records
  for delete to anon, authenticated
  using (true);

insert into storage.buckets (id, name, public)
values ('baby-photos', 'baby-photos', false)
on conflict (id) do nothing;

drop policy if exists baby_photos_select on storage.objects;
create policy baby_photos_select on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'baby-photos');

drop policy if exists baby_photos_insert on storage.objects;
create policy baby_photos_insert on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'baby-photos');

drop policy if exists baby_photos_update on storage.objects;
create policy baby_photos_update on storage.objects
  for update to anon, authenticated
  using (bucket_id = 'baby-photos')
  with check (bucket_id = 'baby-photos');

drop policy if exists baby_photos_delete on storage.objects;
create policy baby_photos_delete on storage.objects
  for delete to anon, authenticated
  using (bucket_id = 'baby-photos');

do $$
begin
  alter publication supabase_realtime add table public.records;
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.baby;
exception
  when duplicate_object then null;
end $$;

insert into public.baby (id)
values (1)
on conflict (id) do nothing;
