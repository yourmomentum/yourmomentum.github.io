-- Today's Top 3: a hidden "Later" shelf and where each task came from.
alter table public.tasks add column if not exists status text not null default 'today' check (status in ('today','later'));
alter table public.tasks add column if not exists source text not null default 'manual' check (source in ('manual','suggested','leftover','bonus'));
create index if not exists tasks_user_status_idx on public.tasks(user_id, status);
