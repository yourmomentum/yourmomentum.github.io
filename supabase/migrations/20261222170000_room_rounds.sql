-- Rooms run in rounds: focus, then a break, on one clock everybody in the room shares.
-- A round is a (room, start time) pair that at least one person is in. The clock belongs to the room, so it keeps
-- going when whoever started it leaves. When nobody is left in a round, the room is quiet again.

-- Three rooms, named by length.
delete from public.rooms;
insert into public.rooms (slug, name, description, rhythm, default_len, sort) values
 ('deep-work', 'Deep Work', 'For your most important thing.', '50 min focus, 10 min break', 50, 1),
 ('quick-start', 'Quick Start', 'For when starting is the hard part.', '25 min focus, 5 min break', 25, 2),
 ('long-haul', 'Long Haul', 'One long stretch for the big stuff.', '90 min focus, 15 min break', 90, 3);

-- Who is in which round. member is a random id each browser tab keeps to itself; guests have one too.
-- Only the functions below touch this table.
create table public.room_round_members (
  slug text not null,
  round_start timestamptz not null,
  member uuid not null,
  left_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (slug, round_start, member)
);
alter table public.room_round_members enable row level security;
revoke all on public.room_round_members from anon, authenticated;

-- Keep in step with breakFor() in src/lib/rooms.ts.
create or replace function public.room_break_min(p_focus int)
returns int language sql immutable set search_path = '' as $$
  select case when p_focus <= 25 then 5 when p_focus <= 50 then 10 else 15 end;
$$;

-- A room's lengths, plus the fixed start time when it is a scheduled session (slug "s-...").
create or replace function public.room_lengths(p_slug text)
returns table (focus_min int, break_min int, starts_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.default_len, public.room_break_min(r.default_len), null::timestamptz from public.rooms r where r.slug = p_slug
  union all
  select s.duration_min, public.room_break_min(s.duration_min), s.starts_at from public.scheduled_sessions s where 's-' || s.slug = p_slug;
$$;

-- The room's clock. round_start is null when the room is quiet, and in the future when people are waiting for a round.
create or replace function public.room_clock(p_slug text)
returns table (slug text, focus_min int, break_min int, round_start timestamptz, server_now timestamptz)
language sql volatile security definer set search_path = '' as $$
  select p_slug, l.focus_min, l.break_min,
    coalesce(
      (select max(m.round_start) from public.room_round_members m
        where m.slug = p_slug and m.left_at is null
          and m.round_start + make_interval(mins => l.focus_min + l.break_min) > clock_timestamp()),
      case when l.starts_at + make_interval(mins => l.focus_min + l.break_min) > clock_timestamp() then l.starts_at end),
    clock_timestamp()
  from public.room_lengths(p_slug) l;
$$;

create or replace function public.room_clocks()
returns table (slug text, focus_min int, break_min int, round_start timestamptz, server_now timestamptz)
language sql volatile security definer set search_path = '' as $$
  select c.* from public.rooms r cross join lateral public.room_clock(r.slug) c order by r.sort;
$$;

-- Join a room. Quiet room: starts a round now. During focus: joins for the time left.
-- During the break, or while others wait: joins the next round.
create or replace function public.join_round(p_slug text, p_member uuid)
returns table (slug text, focus_min int, break_min int, round_start timestamptz, server_now timestamptz)
language plpgsql security definer set search_path = '' as $$
declare c record; t timestamptz; fixed timestamptz;
begin
  if p_member is null then raise exception 'member required'; end if;
  perform pg_advisory_xact_lock(hashtextextended('room:' || p_slug, 0));
  select * into c from public.room_clock(p_slug);
  if not found then raise exception 'room not found'; end if;
  select l.starts_at into fixed from public.room_lengths(p_slug) l;
  if fixed > clock_timestamp() + interval '10 minutes' then raise exception 'not open yet'; end if;
  if c.round_start is null then
    if fixed is not null then raise exception 'session over'; end if;
    t := date_trunc('milliseconds', clock_timestamp()); -- browsers only keep milliseconds
  elsif clock_timestamp() < c.round_start + make_interval(mins => c.focus_min) then
    t := c.round_start;
  else
    t := c.round_start + make_interval(mins => c.focus_min + c.break_min);
  end if;
  delete from public.room_round_members m where m.slug = p_slug and m.round_start < now() - interval '1 day';
  insert into public.room_round_members as m (slug, round_start, member) values (p_slug, t, p_member)
    on conflict on constraint room_round_members_pkey do update set left_at = null;
  return query select p_slug, c.focus_min, c.break_min, t, clock_timestamp();
end $$;

-- Leave a room for good (the button, or closing the tab).
create or replace function public.leave_round(p_slug text, p_member uuid)
returns void language sql security definer set search_path = '' as $$
  update public.room_round_members m set left_at = clock_timestamp()
  where m.slug = p_slug and m.member = p_member and m.left_at is null;
$$;

-- Coming back after a page reload. False when the room has moved on to a different round without them.
create or replace function public.rejoin_round(p_slug text, p_member uuid, p_start timestamptz)
returns boolean language plpgsql security definer set search_path = '' as $$
declare cur timestamptz; len int;
begin
  perform pg_advisory_xact_lock(hashtextextended('room:' || p_slug, 0));
  select c.round_start, c.focus_min + c.break_min into cur, len from public.room_clock(p_slug) c;
  -- During a break, some people are in the round that just ended and some in the next. That is still the same clock.
  if cur is not null and cur not in (p_start, p_start + make_interval(mins => len), p_start - make_interval(mins => len)) then return false; end if;
  update public.room_round_members m set left_at = null
  where m.slug = p_slug and m.member = p_member and m.round_start = p_start;
  return found;
end $$;

revoke execute on function public.room_lengths(text) from anon, authenticated, public;
revoke execute on function public.room_clock(text), public.room_clocks(), public.join_round(text, uuid),
  public.leave_round(text, uuid), public.rejoin_round(text, uuid, timestamptz) from public;
grant execute on function public.room_clock(text), public.room_clocks(), public.join_round(text, uuid),
  public.leave_round(text, uuid), public.rejoin_round(text, uuid, timestamptz) to anon, authenticated;

-- One upcoming session per host, so the list stays short.
create or replace function public.one_upcoming_session()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('host:' || new.host_id::text, 0));
  if exists (select 1 from public.scheduled_sessions s where s.host_id = new.host_id
             and s.starts_at + make_interval(mins => s.duration_min) > now()) then
    raise exception 'one upcoming session at a time';
  end if;
  return new;
end $$;
revoke execute on function public.one_upcoming_session() from anon, authenticated, public;
create trigger one_upcoming_session before insert on public.scheduled_sessions
  for each row execute function public.one_upcoming_session();
