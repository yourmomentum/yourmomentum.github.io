-- When a goal was marked complete. Empty while it is still in progress.
alter table public.goals add column if not exists finished_at timestamptz;

-- Goals finished before this column existed: the date is on their "goal complete" activity entry.
update public.goals g
set finished_at = a.at
from (select meta->>'goal_id' as goal_id, max(created_at) as at from public.activity where kind = 'goal' group by 1) a
where a.goal_id = g.id::text and g.pct >= 100 and g.finished_at is null;
