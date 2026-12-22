-- Badges someone has earned. Kept for good: rows are only ever added by the app, never removed.
create table public.earned_badges (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9_-]{1,40}$'),
  earned_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.earned_badges enable row level security;
create policy "earned_badges: owner select" on public.earned_badges for select to authenticated using ((select auth.uid()) = user_id);
create policy "earned_badges: owner insert" on public.earned_badges for insert to authenticated with check ((select auth.uid()) = user_id);

-- All-time totals behind the badges, for the caller only. The app decides which badge each total earns (src/lib/badges.ts).
create or replace function public.badge_stats(p_tz text default 'UTC')
returns json language sql stable security invoker set search_path = '' as $$
  with me as (select (select auth.uid()) as id),
  act as (select a.kind, a.pts, (a.created_at at time zone p_tz)::date as day from public.activity a, me where a.user_id = me.id),
  days as (select day, day - lag(day) over (order by day) as gap from (select distinct day from act) d),
  tks as (select t.* from public.tasks t, me where t.user_id = me.id),
  gls as (select g.* from public.goals g, me where g.user_id = me.id),
  ses as (select s.* from public.room_sessions s, me where s.user_id = me.id),
  chs as (select c.* from public.challenges c, me where c.user_id = me.id and c.completed_at is not null)
  select json_build_object(
    'tasks', (select count(*) from act where kind = 'task'),
    'best_day', (select coalesce(max(n), 0) from (select count(*) as n from tks where done_at is not null and source <> 'bonus' group by day) x),
    'bonus', (select count(*) from tks where done_at is not null and source = 'bonus'),
    'slices', (select count(*) from tks where goal_id is not null and source not in ('suggested', 'leftover')),
    'points', (select coalesce(sum(pts), 0) from act),
    'days', (select count(*) from days),
    'longest_gap', (select coalesce(max(gap), 0) from days),
    'challenges', (select count(*) from chs),
    'longest_challenge', (select coalesce(max(days_target), 0) from chs),
    'goal_pct', (select coalesce(max(pct), 0) from gls),
    'goals_done', (select count(*) from gls where pct >= 100),
    'areas', (select count(distinct g.area) from gls g join tks t on t.goal_id = g.id where t.done_at is not null),
    'someday', (select count(*) from gls where someday),
    'sessions', (select count(*) from ses),
    'room_mins', (select coalesce(sum(length_min), 0) from ses),
    'honest', (select count(*) from ses where result <> 'done'),
    'hosted', (select count(*) from public.scheduled_sessions s, me where s.host_id = me.id)
  );
$$;
revoke execute on function public.badge_stats(text) from anon, public;
grant execute on function public.badge_stats(text) to authenticated;

-- Slice Helper Pro used to count the app's own suggestions too. Anyone who already had it keeps it.
insert into public.earned_badges (user_id, key)
  select user_id, 'slice' from public.tasks where goal_id is not null group by user_id having count(*) >= 3
  on conflict do nothing;
