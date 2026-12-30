create function public.require_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'ADMIN_ONLY' using errcode = '42501';
  end if;
end;
$$;

create function public.like_pattern(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_text is null or btrim(p_text) = '' then null
    else '%' || replace(replace(replace(btrim(p_text), '\', '\\'), '%', '\%'), '_', '\_') || '%'
  end;
$$;

create function public.admin_overview(p_from timestamptz, p_to timestamptz)
returns table (
  department_id smallint, unit text, members bigint, kudos_sent bigint, kudos_received bigint, active_users bigint, boxes bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  perform public.require_admin();
  return query
  with k as (
    select kk.sender_id, kk.recipient_id
    from public.kudos kk
    where kk.status = 'public'
      and (p_from is null or kk.created_at >= p_from)
      and (p_to is null or kk.created_at < p_to)
  ),
  sent_by as (select k.sender_id as person_id, count(*) as n from k group by k.sender_id),
  received_by as (select k.recipient_id as person_id, count(*) as n from k group by k.recipient_id),
  boxes_of as (
    select sb.owner_id as person_id, count(*) as n
    from public.secret_boxes sb
    where (p_from is null or sb.granted_at >= p_from)
      and (p_to is null or sb.granted_at < p_to)
    group by sb.owner_id
  ),
  person as (
    select
      p.id,
      p.department_id as dept,
      coalesce(s.n, 0) as sent,
      coalesce(r.n, 0) as received,
      coalesce(b.n, 0) as got
    from public.profiles p
    left join sent_by s on s.person_id = p.id
    left join received_by r on r.person_id = p.id
    left join boxes_of b on b.person_id = p.id
  ),
  line as (
    select
      null::smallint as dept, 'All'::text as code, -1 as ord, count(*) as members,
      coalesce(sum(sent), 0)::bigint as sent, coalesce(sum(received), 0)::bigint as received,
      count(*) filter (where sent + received > 0) as active, coalesce(sum(got), 0)::bigint as got
    from person
    union all
    select
      d.id, d.code, d.sort_order::integer, count(pe.id),
      coalesce(sum(pe.sent), 0)::bigint, coalesce(sum(pe.received), 0)::bigint,
      count(pe.id) filter (where pe.sent + pe.received > 0), coalesce(sum(pe.got), 0)::bigint
    from public.departments d
    left join person pe on pe.dept = d.id
    group by d.id, d.code, d.sort_order
  )
  select line.dept, line.code, line.members, line.sent, line.received, line.active, line.got
  from line
  order by line.ord, line.code;
end;
$$;

create function public.admin_kudos(
  p_sender text, p_receiver text, p_status text, p_search text,
  p_from timestamptz, p_to timestamptz, p_limit integer, p_offset integer
)
returns table (
  id uuid, created_at timestamptz, sender_name text, is_anonymous boolean, anonymous_nickname text,
  recipient_name text, title text, body_text text, hashtags text[], heart_points bigint, status text, total bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_sender text := public.like_pattern(p_sender);
  v_receiver text := public.like_pattern(p_receiver);
  v_search text := public.like_pattern(p_search);
begin
  perform public.require_admin();
  return query
  select
    k.id, k.created_at, s.full_name, k.is_anonymous, k.anonymous_nickname, r.full_name, k.title, k.body_text,
    array(
      select h.name from public.kudo_hashtags kh join public.hashtags h on h.id = kh.hashtag_id
      where kh.kudo_id = k.id order by h.sort_order
    ),
    coalesce((select sum(he.weight) from public.hearts he where he.kudo_id = k.id), 0)::bigint,
    k.status,
    count(*) over ()
  from public.kudos k
  join public.profiles s on s.id = k.sender_id
  join public.profiles r on r.id = k.recipient_id
  where (v_sender is null or s.full_name ilike v_sender escape '\')
    and (v_receiver is null or r.full_name ilike v_receiver escape '\')
    and (p_status is null or k.status = p_status)
    and (v_search is null or k.title ilike v_search escape '\' or k.body_text ilike v_search escape '\')
    and (p_from is null or k.created_at >= p_from)
    and (p_to is null or k.created_at < p_to)
  order by k.created_at desc, k.id desc
  limit least(greatest(coalesce(p_limit, 10), 1), 1000)
  offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

create function public.admin_users(
  p_department smallint, p_level integer, p_role text, p_search text, p_limit integer, p_offset integer
)
returns table (
  id uuid, full_name text, email text, unit text, kudos_sent bigint, kudos_received bigint, heart_points bigint,
  level integer, badges bigint, six_badges_at timestamptz, last_login_at timestamptz, role text, total bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_search text := public.like_pattern(p_search);
begin
  perform public.require_admin();
  return query
  with u as (
    select
      p.id, p.full_name, p.email, d.code as unit, p.department_id as dept,
      (select count(*) from public.kudos k where k.sender_id = p.id and k.status = 'public') as sent,
      r.received,
      coalesce((
        select sum(he.weight) from public.hearts he join public.kudos k on k.id = he.kudo_id
        where k.sender_id = p.id and k.status = 'public'), 0)::bigint as hearts,
      public.star_level(r.received) as lvl,
      (select count(distinct ub.badge_id) from public.user_badges ub where ub.user_id = p.id) as badges,
      (select g.awarded_at from public.gift_awards g where g.user_id = p.id) as six_at,
      p.last_login_at, p.role
    from public.profiles p
    left join public.departments d on d.id = p.department_id
    cross join lateral (
      select count(*) as received from public.kudos k where k.recipient_id = p.id and k.status = 'public'
    ) r
  )
  select u.id, u.full_name, u.email, u.unit, u.sent, u.received, u.hearts, u.lvl, u.badges, u.six_at, u.last_login_at, u.role,
         count(*) over ()
  from u
  where (p_department is null or u.dept = p_department)
    and (p_level is null or u.lvl = p_level)
    and (p_role is null or u.role = p_role)
    and (v_search is null or u.full_name ilike v_search escape '\' or u.email ilike v_search escape '\')
  order by u.full_name, u.id
  limit least(greatest(coalesce(p_limit, 10), 1), 1000)
  offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

create function public.set_user_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('public.set_user_role'));
  perform public.require_admin();
  if p_role is null or p_role not in ('user', 'admin') then
    raise exception 'ROLE_INVALID' using errcode = '22023';
  end if;
  if p_user = (select auth.uid()) then
    raise exception 'ROLE_SELF' using errcode = '22023';
  end if;
  update public.profiles set role = p_role where id = p_user;
  if not found then
    raise exception 'USER_NOT_FOUND' using errcode = '22023';
  end if;
end;
$$;

create function public.save_campaign(p_id integer, p_name text, p_starts timestamptz, p_ends timestamptz)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_starts timestamptz;
  v_ends timestamptz;
  v_id integer;
begin
  perform public.require_admin();
  if char_length(v_name) not between 1 and 100 then
    raise exception 'CAMPAIGN_NAME' using errcode = '22023';
  end if;
  if p_starts is null or p_ends is null or p_ends <= p_starts then
    raise exception 'CAMPAIGN_RANGE' using errcode = '22023';
  end if;
  begin
    if p_id is null then
      if p_ends <= now() then
        raise exception 'CAMPAIGN_ENDED' using errcode = '22023';
      end if;
      insert into public.campaigns (name, starts_at, ends_at) values (v_name, p_starts, p_ends) returning id into v_id;
    else
      select c.starts_at, c.ends_at into v_starts, v_ends from public.campaigns c where c.id = p_id for update;
      if not found then
        raise exception 'CAMPAIGN_NOT_FOUND' using errcode = '22023';
      end if;
      if v_ends <= now() then
        raise exception 'CAMPAIGN_PAST' using errcode = '22023';
      end if;
      if p_ends <= now() then
        raise exception 'CAMPAIGN_ENDED' using errcode = '22023';
      end if;
      if v_starts <= now() and p_starts <> v_starts then
        raise exception 'CAMPAIGN_STARTED' using errcode = '22023';
      end if;
      update public.campaigns set name = v_name, starts_at = p_starts, ends_at = p_ends where id = p_id;
      v_id := p_id;
    end if;
  exception when exclusion_violation then
    raise exception 'CAMPAIGN_OVERLAP' using errcode = '22023';
  end;
  return v_id;
end;
$$;

create function public.delete_campaign(p_id integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ends timestamptz;
begin
  perform public.require_admin();
  select c.ends_at into v_ends from public.campaigns c where c.id = p_id for update;
  if not found then
    raise exception 'CAMPAIGN_NOT_FOUND' using errcode = '22023';
  end if;
  if v_ends <= now() then
    raise exception 'CAMPAIGN_PAST' using errcode = '22023';
  end if;
  delete from public.campaigns where id = p_id;
end;
$$;

revoke all on function
  public.require_admin(),
  public.like_pattern(text),
  public.admin_overview(timestamptz, timestamptz),
  public.admin_kudos(text, text, text, text, timestamptz, timestamptz, integer, integer),
  public.admin_users(smallint, integer, text, text, integer, integer),
  public.set_user_role(uuid, text),
  public.save_campaign(integer, text, timestamptz, timestamptz),
  public.delete_campaign(integer)
from public, anon, authenticated;
grant execute on function
  public.admin_overview(timestamptz, timestamptz),
  public.admin_kudos(text, text, text, text, timestamptz, timestamptz, integer, integer),
  public.admin_users(smallint, integer, text, text, integer, integer),
  public.set_user_role(uuid, text),
  public.save_campaign(integer, text, timestamptz, timestamptz),
  public.delete_campaign(integer)
to authenticated;
