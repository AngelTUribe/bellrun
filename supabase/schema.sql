create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 24),
  created_at timestamptz not null default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  invite_code text not null unique,
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.daily_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mode text not null check (mode in ('quick', 'live')),
  trade_date date not null,
  allocations jsonb not null default '{}'::jsonb,
  current_value numeric not null default 10000,
  current_floor integer not null default 0,
  pnl_percent numeric not null default 0,
  timeline jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  constraint daily_runs_user_mode_date_key unique (user_id, mode, trade_date)
);

alter table public.daily_runs
  add column if not exists timeline jsonb not null default '[]'::jsonb;

update public.daily_runs
set timeline = '[]'::jsonb
where timeline is null;

alter table public.daily_runs
  alter column timeline set default '[]'::jsonb,
  alter column timeline set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'daily_runs_user_mode_date_key'
      and conrelid = 'public.daily_runs'::regclass
  ) then
    alter table public.daily_runs
      add constraint daily_runs_user_mode_date_key unique (user_id, mode, trade_date);
  end if;
end;
$$;

create index if not exists group_members_user_id_idx on public.group_members (user_id);
create index if not exists daily_runs_date_mode_idx on public.daily_runs (trade_date, mode);

create or replace function public.is_group_member(target_group uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = target_group and user_id = auth.uid()
  );
$$;

create or replace function public.shares_group_with(target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.user_id = auth.uid() and theirs.user_id = target_user
  );
$$;

create or replace function public.add_group_creator()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.group_members (group_id, user_id) values (new.id, new.created_by);
  return new;
end;
$$;

drop trigger if exists groups_add_creator on public.groups;
create trigger groups_add_creator
after insert on public.groups
for each row execute function public.add_group_creator();

create or replace function public.join_group_by_invite(invite_code_input text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  matched_group uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in to join a group.';
  end if;

  select id into matched_group
  from public.groups
  where invite_code = upper(trim(invite_code_input));

  if matched_group is null then
    raise exception 'That invite code was not found.';
  end if;

  insert into public.group_members (group_id, user_id)
  values (matched_group, auth.uid())
  on conflict (group_id, user_id) do nothing;

  return matched_group;
end;
$$;

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.daily_runs enable row level security;

drop policy if exists "Authenticated users can read display names" on public.profiles;
create policy "Authenticated users can read display names"
on public.profiles for select
to authenticated
using (auth.uid() is not null);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
on public.profiles for insert
to authenticated
with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
on public.profiles for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "Members can read their groups" on public.groups;
create policy "Members can read their groups"
on public.groups for select
to authenticated
using (public.is_group_member(id));

drop policy if exists "Users can create groups" on public.groups;
create policy "Users can create groups"
on public.groups for insert
to authenticated
with check (auth.uid() = created_by);

drop policy if exists "Members can read group membership" on public.group_members;
create policy "Members can read group membership"
on public.group_members for select
to authenticated
using (public.is_group_member(group_id));

drop policy if exists "Users can read runs for their groups" on public.daily_runs;
create policy "Users can read runs for their groups"
on public.daily_runs for select
to authenticated
using (auth.uid() = user_id or public.shares_group_with(user_id));

drop policy if exists "Users can create their own daily runs" on public.daily_runs;
create policy "Users can create their own daily runs"
on public.daily_runs for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can update their own daily runs" on public.daily_runs;
create policy "Users can update their own daily runs"
on public.daily_runs for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

grant usage on schema public to authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select, insert on table public.groups to authenticated;
grant select on table public.group_members to authenticated;
grant select, insert, update on table public.daily_runs to authenticated;

revoke all on function public.is_group_member(uuid) from public, anon;
revoke all on function public.shares_group_with(uuid) from public, anon;
revoke all on function public.join_group_by_invite(text) from public, anon;
grant execute on function public.is_group_member(uuid) to authenticated;
grant execute on function public.shares_group_with(uuid) to authenticated;
grant execute on function public.join_group_by_invite(text) to authenticated;
