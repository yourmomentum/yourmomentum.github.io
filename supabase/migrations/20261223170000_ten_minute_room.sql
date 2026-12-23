-- A 10 minute room with no break, for the smallest start. Rooms now run from shortest to longest.
-- Keep in step with breakFor() in src/lib/rooms.ts.
create or replace function public.room_break_min(p_focus int)
returns int language sql immutable set search_path = '' as $$
  select case when p_focus <= 10 then 0 when p_focus <= 25 then 5 when p_focus <= 50 then 10 else 15 end;
$$;

insert into public.rooms (slug, name, description, rhythm, default_len, sort)
  values ('tiny-win', 'Tiny Win', 'Ten minutes on one small thing.', '10 min focus, no break', 10, 1);
update public.rooms set sort = 2 where slug = 'quick-start';
update public.rooms set sort = 3 where slug = 'deep-work';
update public.rooms set sort = 4 where slug = 'long-haul';
