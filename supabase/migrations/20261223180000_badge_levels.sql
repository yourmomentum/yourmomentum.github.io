-- Harder badges with levels. Levels past the first are saved in earned_badges as '<key>-2', '<key>-3'.
-- Room sessions count towards badges from 10 minutes, except towards the first one joined.
create or replace function public.badge_stats(p_tz text default 'UTC')
returns json language sql stable security invoker set search_path = '' as $$
  with me as (select (select auth.uid()) as id),
  act as (select a.kind, a.pts, (a.created_at at time zone p_tz)::date as day from public.activity a, me where a.user_id = me.id),
  days as (select day, day - lag(day) over (order by day) as gap from (select distinct day from act) d),
  tks as (select t.* from public.tasks t, me where t.user_id = me.id),
  gls as (select g.* from public.goals g, me where g.user_id = me.id),
  ses as (select s.* from public.room_sessions s, me where s.user_id = me.id and s.length_min >= 10),
  chs as (select c.* from public.challenges c, me where c.user_id = me.id and c.completed_at is not null)
  select json_build_object(
    'tasks', (select count(*) from act where kind = 'task'),
    'top_days', (select count(*) from (select 1 from tks where done_at is not null and source <> 'bonus' group by day having count(*) >= 3) x),
    'bonus', (select count(*) from tks where done_at is not null and source = 'bonus'),
    'slices', (select count(*) from tks where goal_id is not null and source not in ('suggested', 'leftover')),
    'points', (select coalesce(sum(pts), 0) from act),
    'days', (select count(*) from days),
    'longest_gap', (select coalesce(max(gap), 0) from days),
    'challenges', (select count(*) from chs),
    'long_challenges', (select count(*) from chs where days_target >= 14),
    'goal_pct', (select coalesce(max(pct), 0) from gls),
    'goals_done', (select count(*) from gls where pct >= 100),
    'strong_areas', (select count(*) from (select 1 from gls g join tks t on t.goal_id = g.id where t.done_at is not null group by g.area having count(*) >= 5) x),
    'someday', (select count(*) from gls where someday),
    'sessions', (select count(*) from ses),
    'room_mins', (select coalesce(sum(length_min), 0) from ses),
    'honest', (select count(*) from ses where result <> 'done'),
    'hosted', (select count(*) from public.scheduled_sessions s, me where s.host_id = me.id)
  );
$$;
