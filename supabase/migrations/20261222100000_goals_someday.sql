-- Someday list: goals saved for later. They don't count towards the active goal limit, which lives in the app (src/lib/data.tsx).
alter table public.goals add column if not exists someday boolean not null default false;
