create table public.badges (
  id smallint primary key,
  slug text not null unique,
  name text not null,
  weight integer not null check (weight > 0),
  sort_order smallint not null unique
);

insert into public.badges (id, slug, name, weight, sort_order) values
  (1, 'stay-gold', 'STAY GOLD', 30, 1),
  (2, 'flow-to-horizon', 'FLOW TO HORIZON', 25, 2),
  (3, 'touch-of-light', 'TOUCH OF LIGHT', 20, 3),
  (4, 'beyond-the-boundary', 'BEYOND THE BOUNDARY', 10, 4),
  (5, 'revival', 'REVIVAL', 10, 5),
  (6, 'root-further', 'ROOT FURTHER', 5, 6);

create function public.box_roll()
returns double precision
language sql
volatile
set search_path = ''
as $$
  select (('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint)::double precision / 4294967296.0;
$$;

create function public.pick_badge(p_roll double precision)
returns smallint
language plpgsql
stable
set search_path = ''
as $$
begin
  if p_roll is null or p_roll < 0 or p_roll >= 1 then
    raise exception 'BAD_ROLL' using errcode = '22023';
  end if;
  return (
    select w.id
    from (
      select b.id, sum(b.weight) over (order by b.sort_order) as upto, sum(b.weight) over () as total
      from public.badges b
    ) w
    where p_roll * w.total < w.upto
    order by w.upto
    limit 1
  );
end;
$$;

update public.secret_boxes
set badge_id = public.pick_badge(public.box_roll())
where badge_id is null;

alter table public.secret_boxes
  alter column badge_id set default public.pick_badge(public.box_roll()),
  alter column badge_id set not null,
  add constraint secret_boxes_badge_id_fkey foreign key (badge_id) references public.badges (id);

create table public.user_badges (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  badge_id smallint not null references public.badges (id),
  box_id uuid not null unique references public.secret_boxes (id) on delete cascade,
  obtained_at timestamptz not null default now()
);

create index user_badges_user_id_idx on public.user_badges (user_id);

create table public.gift_awards (
  id bigint generated always as identity primary key,
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  description text not null,
  awarded_at timestamptz not null default now()
);

create index gift_awards_awarded_at_idx on public.gift_awards (awarded_at desc);

alter table public.badges enable row level security;
alter table public.user_badges enable row level security;
alter table public.gift_awards enable row level security;

revoke all on public.badges, public.user_badges, public.gift_awards from anon, authenticated;
grant all on public.badges, public.user_badges, public.gift_awards to service_role;
grant select on public.badges to authenticated;

create policy "Signed-in users can read badges"
  on public.badges for select to authenticated
  using (true);

create view public.profile_badges with (security_barrier = true) as
select distinct ub.user_id, b.slug
from public.user_badges ub
join public.badges b on b.id = ub.badge_id;

create view public.latest_gifts with (security_barrier = true) as
select g.user_id, p.full_name, p.avatar_url, g.description, g.awarded_at
from public.gift_awards g
join public.profiles p on p.id = g.user_id;

revoke all on public.profile_badges, public.latest_gifts from anon, authenticated;
grant select on public.profile_badges, public.latest_gifts to authenticated, service_role;

create function public.open_secret_box()
returns table (badge text, gift boolean, unopened integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_box uuid;
  v_badge smallint;
  v_gifts integer := 0;
begin
  if v_uid is null then
    raise exception 'NOT_SIGNED_IN' using errcode = '42501';
  end if;
  perform 1 from public.profiles p where p.id = v_uid for no key update;
  select sb.id, sb.badge_id into v_box, v_badge
  from public.secret_boxes sb
  where sb.owner_id = v_uid and sb.opened_at is null
  order by sb.granted_at, sb.id
  limit 1
  for update;
  if v_box is null then
    raise exception 'NO_SECRET_BOX' using errcode = '22023';
  end if;

  update public.secret_boxes sb set opened_at = now() where sb.id = v_box;
  insert into public.user_badges (user_id, badge_id, box_id) values (v_uid, v_badge, v_box);

  if (select count(distinct ub.badge_id) from public.user_badges ub where ub.user_id = v_uid)
     = (select count(*) from public.badges) then
    insert into public.gift_awards (user_id, description)
    values (v_uid, 'Quà bí ẩn từ BTC')
    on conflict (user_id) do nothing;
    get diagnostics v_gifts = row_count;
  end if;

  return query
  select
    b.slug,
    v_gifts > 0,
    (select count(*)::integer from public.secret_boxes sb where sb.owner_id = v_uid and sb.opened_at is null)
  from public.badges b
  where b.id = v_badge;
end;
$$;

revoke all on function public.box_roll(), public.pick_badge(double precision), public.open_secret_box()
from public, anon, authenticated;
grant execute on function public.open_secret_box() to authenticated;
grant execute on function public.box_roll(), public.pick_badge(double precision), public.open_secret_box() to service_role;
