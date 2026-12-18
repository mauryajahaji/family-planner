-- Family Planner database. Paste all of this into Supabase > SQL Editor > New query > Run.
-- Safe to run again: it skips things that already exist.

create extension if not exists pgcrypto;

-- One family = one household. Invite code lets the other phones join.
create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our family',
  invite_code text unique not null default upper(substr(md5(random()::text), 1, 6)),
  settings jsonb not null default '{}'::jsonb,   -- guest mode, locked tabs, PIN hash, milk rate...
  created_at timestamptz not null default now()
);

-- Each phone login (and each TV) is a member of one family.
create table if not exists public.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  name text not null,                       -- Papa, Maa, Lado, Babu, or "Living room TV"
  role text not null default 'member' check (role in ('admin','member','tv')),
  color text,
  created_at timestamptz not null default now()
);

-- Everything the family adds: events, to-dos, bills, renewals, memories, medicines...
-- "module" says which tab it belongs to; extra fields live in "data".
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  module text not null,
  title text not null default '',
  date date,
  end_date date,
  time text,
  person text,
  done boolean not null default false,
  private boolean not null default false,
  data jsonb not null default '{}'::jsonb,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists items_family_module on public.items(family_id, module);
create index if not exists items_family_date on public.items(family_id, date);

-- Short codes a TV shows on screen so a phone can link it.
create table if not exists public.tv_pairing (
  code text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Phone notification subscriptions (used by the reminder job).
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  person text,
  sub jsonb not null,
  created_at timestamptz not null default now()
);

-- Keep updated_at fresh.
create or replace function public.touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists items_touch on public.items;
create trigger items_touch before update on public.items for each row execute function public.touch();

-- Helpers used by the privacy rules.
create or replace function public.my_family() returns uuid
language sql stable security definer set search_path = public as $$
  select family_id from public.members where user_id = auth.uid()
$$;
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.members where user_id = auth.uid()
$$;

-- Privacy rules: you only ever see your own family's rows. TVs can read but not change.
alter table public.families enable row level security;
alter table public.members enable row level security;
alter table public.items enable row level security;
alter table public.tv_pairing enable row level security;
alter table public.push_subs enable row level security;

drop policy if exists fam_read on public.families;
create policy fam_read on public.families for select using (id = public.my_family());
drop policy if exists fam_edit on public.families;
create policy fam_edit on public.families for update
  using (id = public.my_family() and public.my_role() in ('admin','member'));

drop policy if exists mem_read on public.members;
create policy mem_read on public.members for select using (family_id = public.my_family());
drop policy if exists mem_edit_self on public.members;
create policy mem_edit_self on public.members for update using (user_id = auth.uid());
drop policy if exists mem_admin_delete on public.members;
create policy mem_admin_delete on public.members for delete
  using (family_id = public.my_family() and public.my_role() = 'admin');

drop policy if exists items_read on public.items;
create policy items_read on public.items for select using (family_id = public.my_family());
drop policy if exists items_insert on public.items;
create policy items_insert on public.items for insert
  with check (family_id = public.my_family() and public.my_role() in ('admin','member'));
drop policy if exists items_update on public.items;
create policy items_update on public.items for update
  using (family_id = public.my_family() and public.my_role() in ('admin','member'));
drop policy if exists items_delete on public.items;
create policy items_delete on public.items for delete
  using (family_id = public.my_family() and public.my_role() in ('admin','member'));

drop policy if exists pair_own on public.tv_pairing;
create policy pair_own on public.tv_pairing for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists push_own on public.push_subs;
create policy push_own on public.push_subs for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- First phone: create the family (you become admin).
create or replace function public.create_family(fam_name text, my_name text, my_color text)
returns uuid language plpgsql security definer set search_path = public as $$
declare fid uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if exists (select 1 from members where user_id = auth.uid()) then raise exception 'Already in a family'; end if;
  insert into families(name) values (coalesce(nullif(fam_name,''),'Our family')) returning id into fid;
  insert into members(user_id, family_id, name, role, color) values (auth.uid(), fid, my_name, 'admin', my_color);
  return fid;
end $$;

-- Other phones: join with the invite code.
create or replace function public.join_family(code text, my_name text, my_color text)
returns uuid language plpgsql security definer set search_path = public as $$
declare fid uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select id into fid from families where invite_code = upper(trim(code));
  if fid is null then raise exception 'Invite code not found'; end if;
  insert into members(user_id, family_id, name, role, color) values (auth.uid(), fid, my_name, 'member', my_color)
  on conflict (user_id) do update set family_id = excluded.family_id, name = excluded.name, color = excluded.color;
  return fid;
end $$;

-- TV: ask for a 6-digit code to show on screen.
create or replace function public.tv_code() returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'No session'; end if;
  delete from tv_pairing where user_id = auth.uid() or created_at < now() - interval '1 hour';
  c := lpad((floor(random()*1000000))::int::text, 6, '0');
  insert into tv_pairing(code, user_id) values (c, auth.uid());
  return c;
end $$;

-- Phone: type the TV's code to link that TV to the family (read-only member).
create or replace function public.pair_tv(code text, tv_name text)
returns void language plpgsql security definer set search_path = public as $$
declare tv uuid; fid uuid;
begin
  fid := my_family();
  if fid is null or my_role() = 'tv' then raise exception 'Only family phones can link a TV'; end if;
  select user_id into tv from tv_pairing where tv_pairing.code = trim(pair_tv.code) and created_at > now() - interval '1 hour';
  if tv is null then raise exception 'TV code not found or expired'; end if;
  insert into members(user_id, family_id, name, role) values (tv, fid, coalesce(nullif(tv_name,''),'TV'), 'tv')
  on conflict (user_id) do update set family_id = fid, role = 'tv';
  delete from tv_pairing where user_id = tv;
end $$;

grant execute on function public.create_family(text,text,text), public.join_family(text,text,text),
  public.tv_code(), public.pair_tv(text,text) to authenticated;

-- Live sync: phones and TV get changes instantly.
do $$ begin
  begin alter publication supabase_realtime add table public.items; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.families; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.members; exception when duplicate_object then null; end;
end $$;

-- Photos (memories, wardrobe, notices). Private bucket, one folder per family.
insert into storage.buckets (id, name, public) values ('photos','photos', false)
on conflict (id) do nothing;
drop policy if exists photos_read on storage.objects;
create policy photos_read on storage.objects for select
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = public.my_family()::text);
drop policy if exists photos_write on storage.objects;
create policy photos_write on storage.objects for insert
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = public.my_family()::text
              and public.my_role() in ('admin','member'));
drop policy if exists photos_delete on storage.objects;
create policy photos_delete on storage.objects for delete
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = public.my_family()::text
         and public.my_role() in ('admin','member'));

-- Let signed-in users reach the tables (the privacy rules above still decide which rows).
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.families, public.members, public.items, public.tv_pairing, public.push_subs to authenticated;
