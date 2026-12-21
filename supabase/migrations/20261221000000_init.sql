-- Your Momentum: initial schema

-- Profiles ---------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Friend',
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles: read own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: update own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "profiles: insert own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(coalesce(new.email, 'Friend'), '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Goals ------------------------------------------------------------------
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  area text not null default 'Life',
  title text not null check (char_length(title) between 1 and 200),
  pct int not null default 0 check (pct between 0 and 100),
  month_focus text not null default '',
  week_focus text not null default '',
  steps text[] not null default '{}',
  year int not null default extract(year from now())::int,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
create index goals_user_idx on public.goals(user_id);

-- Tasks (daily micro-tasks) ------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  label text not null check (char_length(label) between 1 and 300),
  mins int not null default 20,
  pts int not null default 15,
  day date not null default current_date,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index tasks_user_day_idx on public.tasks(user_id, day);
create index tasks_goal_idx on public.tasks(goal_id);

-- Challenges ---------------------------------------------------------------
create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  days_target int not null default 3 check (days_target between 1 and 100),
  started_on date not null default current_date,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index challenges_user_idx on public.challenges(user_id);

create table public.challenge_days (
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day date not null default current_date,
  primary key (challenge_id, day)
);
create index challenge_days_user_idx on public.challenge_days(user_id);

-- Activity log (proof of work, points, heatmap) -----------------------------
create table public.activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('task','room','win','challenge','goal')),
  what text not null,
  pts int not null default 0 check (pts between -100 and 200),
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index activity_user_time_idx on public.activity(user_id, created_at desc);

-- Room sessions a logged-in user completed --------------------------------
create table public.room_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  room_slug text not null,
  room_name text not null,
  intent text not null default '',
  length_min int not null default 50,
  result text not null check (result in ('done','part','not')),
  created_at timestamptz not null default now()
);
create index room_sessions_user_idx on public.room_sessions(user_id, created_at desc);

-- Owner-only RLS for personal tables ---------------------------------------
do $$
declare t text;
begin
  foreach t in array array['goals','tasks','challenges','challenge_days','activity','room_sessions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%s: owner select" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t, t);
    execute format('create policy "%s: owner insert" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t, t);
    execute format('create policy "%s: owner update" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t, t);
    execute format('create policy "%s: owner delete" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t, t);
  end loop;
end $$;

-- Public rooms -----------------------------------------------------------------
create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  name text not null,
  description text not null default '',
  rhythm text not null default '50 / 10',
  default_len int not null default 50,
  sort int not null default 100,
  created_at timestamptz not null default now()
);
alter table public.rooms enable row level security;
create policy "rooms: anyone can read" on public.rooms for select to anon, authenticated using (true);

insert into public.rooms (slug, name, description, rhythm, default_len, sort) values
 ('morning-deep-work', 'Morning Deep Work', 'Writers, founders and students getting their most important thing done before lunch.', '50 / 10', 50, 1),
 ('founders-focus-hour', 'Founders Focus Hour', 'One long block for the work that moves your business.', '90 min', 90, 2),
 ('quick-25s', 'Quick 25s', 'Short sprints for when starting is the hard part.', '25 / 5', 25, 3),
 ('evening-wind-down', 'Evening Admin Hour', 'Clear the small stuff so tomorrow starts clean.', '50 / 10', 50, 4);

-- Scheduled sessions -------------------------------------------------------------
create table public.scheduled_sessions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique default lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  starts_at timestamptz not null,
  duration_min int not null default 50 check (duration_min between 10 and 240),
  visibility text not null default 'public' check (visibility in ('public','invite')),
  host_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  host_name text not null default '',
  created_at timestamptz not null default now()
);
create index scheduled_sessions_start_idx on public.scheduled_sessions(starts_at);
create index scheduled_sessions_host_idx on public.scheduled_sessions(host_id);

create table public.session_rsvps (
  session_id uuid not null references public.scheduled_sessions(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (session_id, user_id)
);
create index session_rsvps_user_idx on public.session_rsvps(user_id);

alter table public.scheduled_sessions enable row level security;
alter table public.session_rsvps enable row level security;

create policy "sessions: read public or own" on public.scheduled_sessions for select to anon, authenticated
  using (visibility = 'public' or host_id = (select auth.uid())
         or exists (select 1 from public.session_rsvps r where r.session_id = scheduled_sessions.id and r.user_id = (select auth.uid())));
create policy "sessions: host insert" on public.scheduled_sessions for insert to authenticated with check (host_id = (select auth.uid()));
create policy "sessions: host update" on public.scheduled_sessions for update to authenticated using (host_id = (select auth.uid())) with check (host_id = (select auth.uid()));
create policy "sessions: host delete" on public.scheduled_sessions for delete to authenticated using (host_id = (select auth.uid()));

create policy "rsvps: read own" on public.session_rsvps for select to authenticated using (user_id = (select auth.uid()));
create policy "rsvps: insert own" on public.session_rsvps for insert to authenticated with check (user_id = (select auth.uid()));
create policy "rsvps: delete own" on public.session_rsvps for delete to authenticated using (user_id = (select auth.uid()));

-- Look up any session (incl. invite-only) by its invite slug, with a going count.
create or replace function public.session_by_slug(p_slug text)
returns table (id uuid, slug text, title text, description text, starts_at timestamptz, duration_min int,
               visibility text, host_name text, going bigint, is_host boolean, am_going boolean)
language sql stable security definer set search_path = '' as $$
  select s.id, s.slug, s.title, s.description, s.starts_at, s.duration_min, s.visibility, s.host_name,
         (select count(*) from public.session_rsvps r where r.session_id = s.id) as going,
         s.host_id = auth.uid() as is_host,
         exists (select 1 from public.session_rsvps r where r.session_id = s.id and r.user_id = auth.uid()) as am_going
  from public.scheduled_sessions s where s.slug = p_slug;
$$;

-- Upcoming sessions visible to the caller, with going counts.
create or replace function public.upcoming_sessions()
returns table (id uuid, slug text, title text, description text, starts_at timestamptz, duration_min int,
               visibility text, host_name text, going bigint, is_host boolean, am_going boolean)
language sql stable security definer set search_path = '' as $$
  select s.id, s.slug, s.title, s.description, s.starts_at, s.duration_min, s.visibility, s.host_name,
         (select count(*) from public.session_rsvps r where r.session_id = s.id) as going,
         s.host_id = auth.uid() as is_host,
         exists (select 1 from public.session_rsvps r where r.session_id = s.id and r.user_id = auth.uid()) as am_going
  from public.scheduled_sessions s
  where s.starts_at + make_interval(mins => s.duration_min) > now()
    and (s.visibility = 'public' or s.host_id = auth.uid()
         or exists (select 1 from public.session_rsvps r where r.session_id = s.id and r.user_id = auth.uid()))
  order by s.starts_at
  limit 50;
$$;

-- RSVP to a session by slug (works for invite-only links).
create or replace function public.rsvp_session(p_slug text, p_going boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare sid uuid;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  select id into sid from public.scheduled_sessions where slug = p_slug;
  if sid is null then raise exception 'not found'; end if;
  if p_going then
    insert into public.session_rsvps(session_id, user_id) values (sid, auth.uid()) on conflict do nothing;
  else
    delete from public.session_rsvps where session_id = sid and user_id = auth.uid();
  end if;
end $$;

revoke execute on function public.rsvp_session(text, boolean) from anon, public;
grant execute on function public.rsvp_session(text, boolean) to authenticated;
grant execute on function public.session_by_slug(text) to anon, authenticated;
grant execute on function public.upcoming_sessions() to anon, authenticated;
revoke execute on function public.handle_new_user() from anon, authenticated, public;
