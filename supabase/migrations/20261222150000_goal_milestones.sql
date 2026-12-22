-- Monthly milestones: one small step per goal per month, kept on the goal as [{ month: 'YYYY-MM', title, reached_at }].
-- month_focus stays as the title of the current one (and of the first one, for a Someday goal).
alter table public.goals add column if not exists milestones jsonb not null default '[]' check (jsonb_typeof(milestones) = 'array');

-- What people already wrote as "this month's focus" becomes their current milestone.
-- In the last days of a month it counts for the next one, as in src/lib/milestones.ts.
update public.goals
set milestones = jsonb_build_array(jsonb_build_object('month', to_char(now() + interval '5 days', 'YYYY-MM'), 'title', month_focus, 'reached_at', null))
where milestones = '[]' and btrim(month_focus) <> '' and pct < 100 and not someday and not archived;

-- Reaching one is logged in the proof of work.
alter table public.activity drop constraint if exists activity_kind_check;
alter table public.activity add constraint activity_kind_check check (kind in ('task','room','win','challenge','goal','milestone'));
