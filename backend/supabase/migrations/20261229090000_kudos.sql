create table public.hashtags (
  id smallint generated always as identity primary key,
  name text not null unique,
  sort_order smallint not null
);

create table public.kudos (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  body_html text not null check (char_length(body_html) between 1 and 20000),
  body_text text not null check (char_length(body_text) between 1 and 1000),
  is_anonymous boolean not null default false,
  anonymous_nickname text check (char_length(anonymous_nickname) between 1 and 50),
  status text not null default 'public' check (status in ('public', 'spam')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (sender_id <> recipient_id),
  check (is_anonymous = (anonymous_nickname is not null))
);

create index kudos_public_recipient_idx on public.kudos (recipient_id) where status = 'public';
create index kudos_sender_id_idx on public.kudos (sender_id);
create index kudos_created_at_idx on public.kudos (created_at desc);

create table public.kudo_hashtags (
  kudo_id uuid not null references public.kudos (id) on delete cascade,
  hashtag_id smallint not null references public.hashtags (id),
  primary key (kudo_id, hashtag_id)
);

create index kudo_hashtags_hashtag_id_idx on public.kudo_hashtags (hashtag_id);

create table public.kudo_images (
  kudo_id uuid not null references public.kudos (id) on delete cascade,
  position smallint not null check (position between 1 and 5),
  path text not null unique,
  primary key (kudo_id, position)
);

create table public.hearts (
  kudo_id uuid not null references public.kudos (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  weight smallint not null check (weight in (1, 2)),
  created_at timestamptz not null default now(),
  primary key (kudo_id, user_id)
);

create index hearts_user_id_idx on public.hearts (user_id);

create table public.campaigns (
  id integer generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 100),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  check (ends_at > starts_at),
  exclude using gist (tstzrange(starts_at, ends_at) with &&)
);

create table public.secret_boxes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  granted_at timestamptz not null default now(),
  opened_at timestamptz,
  badge_id smallint
);

create index secret_boxes_owner_id_idx on public.secret_boxes (owner_id);

alter table public.hashtags enable row level security;
alter table public.kudos enable row level security;
alter table public.kudo_hashtags enable row level security;
alter table public.kudo_images enable row level security;
alter table public.hearts enable row level security;
alter table public.campaigns enable row level security;
alter table public.secret_boxes enable row level security;

revoke all on
  public.hashtags, public.kudos, public.kudo_hashtags, public.kudo_images,
  public.hearts, public.campaigns, public.secret_boxes
from anon, authenticated;
revoke all on sequence public.hashtags_id_seq, public.campaigns_id_seq from anon, authenticated;
grant all on
  public.hashtags, public.kudos, public.kudo_hashtags, public.kudo_images,
  public.hearts, public.campaigns, public.secret_boxes
to service_role;

grant select on public.hashtags, public.campaigns to authenticated;

create policy "Signed-in users can read hashtags"
  on public.hashtags for select to authenticated using (true);

create policy "Signed-in users can read campaigns"
  on public.campaigns for select to authenticated using (true);

insert into public.hashtags (name, sort_order) values
  ('Toàn diện', 1),
  ('Giỏi chuyên môn', 2),
  ('Hiệu suất cao', 3),
  ('Truyền cảm hứng', 4),
  ('Cống hiến', 5),
  ('Aim High', 6),
  ('Be Agile', 7),
  ('Wasshoi', 8),
  ('Hướng mục tiêu', 9),
  ('Hướng khách hàng', 10),
  ('Chuẩn quy trình', 11),
  ('Giải pháp sáng tạo', 12),
  ('Quản lý xuất sắc', 13);

create function public.hero_title(p_distinct_senders bigint)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_distinct_senders > 20 then 'legend'
    when p_distinct_senders >= 10 then 'super'
    when p_distinct_senders >= 5 then 'rising'
    when p_distinct_senders >= 1 then 'new'
  end;
$$;

create function public.star_level(p_kudos_received bigint)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when p_kudos_received >= 50 then 3
    when p_kudos_received >= 20 then 2
    when p_kudos_received >= 10 then 1
    else 0
  end;
$$;

create function public.clean_text(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(p_text, '^[\s\u200B-\u200D\uFEFF]+|[\s\u200B-\u200D\uFEFF]+$', '', 'g');
$$;

create view public.profile_stats with (security_barrier = true) as
select
  p.id,
  r.kudos_received,
  s.kudos_sent,
  s.heart_points,
  public.hero_title(r.distinct_senders) as hero_title,
  public.star_level(r.kudos_received) as star_level,
  b.boxes_opened,
  b.boxes_unopened
from public.profiles p
cross join lateral (
  select count(*) as kudos_received, count(distinct k.sender_id) as distinct_senders
  from public.kudos k
  where k.recipient_id = p.id and k.status = 'public'
) r
cross join lateral (
  select
    count(*) as kudos_sent,
    coalesce(sum((select sum(h.weight) from public.hearts h where h.kudo_id = k.id)), 0)::bigint as heart_points
  from public.kudos k
  where k.sender_id = p.id
    and k.status = 'public'
    and (not k.is_anonymous or p.id = (select auth.uid()))
) s
cross join lateral (
  select
    case when p.id = (select auth.uid()) then count(*) filter (where sb.opened_at is not null) end as boxes_opened,
    case when p.id = (select auth.uid()) then count(*) filter (where sb.opened_at is null) end as boxes_unopened
  from public.secret_boxes sb
  where sb.owner_id = p.id
) b;

create view public.kudos_feed with (security_barrier = true) as
select
  k.id,
  k.status,
  k.title,
  k.body_html,
  k.body_text,
  k.is_anonymous,
  k.created_at,
  k.updated_at,
  k.sender_id = (select auth.uid()) as is_mine,
  case when not k.is_anonymous then k.sender_id end as sender_id,
  case when k.is_anonymous then k.anonymous_nickname else sp.full_name end as sender_name,
  case when not k.is_anonymous then sp.avatar_url end as sender_avatar_url,
  case when not k.is_anonymous then sd.code end as sender_department_code,
  case when not k.is_anonymous then public.hero_title(ss.distinct_senders) end as sender_hero_title,
  case when not k.is_anonymous then public.star_level(ss.kudos_received) end as sender_star_level,
  k.recipient_id,
  rp.full_name as recipient_name,
  rp.avatar_url as recipient_avatar_url,
  rp.department_id as recipient_department_id,
  rd.code as recipient_department_code,
  public.hero_title(rs.distinct_senders) as recipient_hero_title,
  public.star_level(rs.kudos_received) as recipient_star_level,
  coalesce((select sum(h.weight) from public.hearts h where h.kudo_id = k.id), 0)::bigint as heart_points,
  exists (select 1 from public.hearts h where h.kudo_id = k.id and h.user_id = (select auth.uid())) as hearted_by_me,
  coalesce(
    (select array_agg(t.id order by t.sort_order)
     from public.kudo_hashtags kh join public.hashtags t on t.id = kh.hashtag_id
     where kh.kudo_id = k.id),
    '{}'
  ) as hashtag_ids,
  coalesce(
    (select array_agg(t.name order by t.sort_order)
     from public.kudo_hashtags kh join public.hashtags t on t.id = kh.hashtag_id
     where kh.kudo_id = k.id),
    '{}'
  ) as hashtag_names,
  coalesce(
    (select array_agg(ki.path order by ki.position) from public.kudo_images ki where ki.kudo_id = k.id),
    '{}'
  ) as image_paths
from public.kudos k
join public.profiles sp on sp.id = k.sender_id
left join public.departments sd on sd.id = sp.department_id
cross join lateral (
  select count(*) as kudos_received, count(distinct x.sender_id) as distinct_senders
  from public.kudos x
  where x.recipient_id = k.sender_id and x.status = 'public' and not k.is_anonymous
) ss
join public.profiles rp on rp.id = k.recipient_id
left join public.departments rd on rd.id = rp.department_id
cross join lateral (
  select count(*) as kudos_received, count(distinct x.sender_id) as distinct_senders
  from public.kudos x
  where x.recipient_id = k.recipient_id and x.status = 'public'
) rs
where k.status = 'public' or k.sender_id = (select auth.uid());

revoke all on public.profile_stats, public.kudos_feed from anon, authenticated;
grant select on public.profile_stats, public.kudos_feed to authenticated, service_role;

create function public.grant_secret_boxes(p_owner uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_points bigint;
  v_have bigint;
begin
  perform 1 from public.profiles where id = p_owner for no key update;
  select coalesce(sum(h.weight), 0) into v_points
  from public.hearts h join public.kudos k on k.id = h.kudo_id
  where k.sender_id = p_owner and k.status = 'public';
  select count(*) into v_have from public.secret_boxes where owner_id = p_owner;
  insert into public.secret_boxes (owner_id)
  select p_owner from generate_series(1, v_points / 5 - v_have);
end;
$$;

create function public.check_kudo_content(p_title text, p_body_html text, p_body_text text, p_hashtag_ids smallint[])
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_title is null or char_length(public.clean_text(p_title)) not between 1 and 100 then
    raise exception 'KUDO_TITLE' using errcode = '22023';
  end if;
  if p_body_text is null or char_length(public.clean_text(p_body_text)) not between 1 and 1000
     or p_body_html is null or char_length(p_body_html) not between 1 and 20000 then
    raise exception 'KUDO_BODY' using errcode = '22023';
  end if;
  if p_hashtag_ids is null
     or coalesce(cardinality(p_hashtag_ids), 0) not between 1 and 5
     or (select count(distinct t.id) from public.hashtags t where t.id = any (p_hashtag_ids)) <> cardinality(p_hashtag_ids) then
    raise exception 'KUDO_HASHTAGS' using errcode = '22023';
  end if;
end;
$$;

create function public.set_kudo_parts(p_kudo uuid, p_hashtag_ids smallint[], p_image_paths text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_paths text[] := coalesce(p_image_paths, '{}');
  v_uid text := (select auth.uid())::text;
  v_old text[] := array(select ki.path from public.kudo_images ki where ki.kudo_id = p_kudo);
begin
  if cardinality(v_paths) > 5
     or (select count(distinct x) from unnest(v_paths) x) <> cardinality(v_paths)
     or exists (
       select 1 from unnest(v_paths) x
       where not exists (select 1 from public.kudo_images ki where ki.kudo_id = p_kudo and ki.path = x)
         and not exists (
           select 1 from storage.objects o
           where o.bucket_id = 'kudo-images' and o.name = x and o.owner_id = v_uid
         )
     ) then
    raise exception 'KUDO_IMAGES' using errcode = '22023';
  end if;

  delete from public.kudo_hashtags where kudo_id = p_kudo;
  insert into public.kudo_hashtags (kudo_id, hashtag_id) select p_kudo, x from unnest(p_hashtag_ids) x;

  delete from public.kudo_images where kudo_id = p_kudo;
  update storage.objects set owner_id = v_uid
  where bucket_id = 'kudo-images' and name = any (v_old) and not (name = any (v_paths));
  insert into public.kudo_images (kudo_id, position, path)
  select p_kudo, ordinality, x from unnest(v_paths) with ordinality as u (x, ordinality);

  update storage.objects set owner = null, owner_id = null
  where bucket_id = 'kudo-images' and name = any (v_paths) and owner_id = v_uid;
end;
$$;

create function public.send_kudo(
  p_recipient uuid,
  p_title text,
  p_body_html text,
  p_body_text text,
  p_hashtag_ids smallint[],
  p_image_paths text[],
  p_is_anonymous boolean,
  p_nickname text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_anonymous boolean := coalesce(p_is_anonymous, false);
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'NOT_SIGNED_IN' using errcode = '42501';
  end if;
  if p_recipient = v_uid then
    raise exception 'KUDO_SELF' using errcode = '22023';
  end if;
  if p_recipient is null or not exists (select 1 from public.profiles where id = p_recipient) then
    raise exception 'KUDO_RECIPIENT' using errcode = '22023';
  end if;
  perform public.check_kudo_content(p_title, p_body_html, p_body_text, p_hashtag_ids);
  if v_anonymous and (p_nickname is null or char_length(public.clean_text(p_nickname)) not between 1 and 50) then
    raise exception 'KUDO_NICKNAME' using errcode = '22023';
  end if;

  insert into public.kudos (sender_id, recipient_id, title, body_html, body_text, is_anonymous, anonymous_nickname)
  values (
    v_uid, p_recipient, public.clean_text(p_title), p_body_html, public.clean_text(p_body_text), v_anonymous,
    case when v_anonymous then public.clean_text(p_nickname) end
  )
  returning id into v_id;

  perform public.set_kudo_parts(v_id, p_hashtag_ids, p_image_paths);
  return v_id;
end;
$$;

create function public.update_kudo(
  p_id uuid,
  p_title text,
  p_body_html text,
  p_body_text text,
  p_hashtag_ids smallint[],
  p_image_paths text[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.kudos where id = p_id and sender_id = (select auth.uid())) then
    raise exception 'KUDO_NOT_YOURS' using errcode = '42501';
  end if;
  if exists (select 1 from public.kudos where id = p_id and status = 'spam') then
    raise exception 'KUDO_LOCKED' using errcode = '22023';
  end if;
  perform public.check_kudo_content(p_title, p_body_html, p_body_text, p_hashtag_ids);
  update public.kudos
  set title = public.clean_text(p_title), body_html = p_body_html, body_text = public.clean_text(p_body_text), updated_at = now()
  where id = p_id;
  perform public.set_kudo_parts(p_id, p_hashtag_ids, p_image_paths);
end;
$$;

create function public.toggle_heart(p_kudo uuid)
returns table (hearted boolean, heart_points bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_sender uuid;
  v_removed integer;
begin
  if v_uid is null then
    raise exception 'NOT_SIGNED_IN' using errcode = '42501';
  end if;
  select k.sender_id into v_sender from public.kudos k where k.id = p_kudo and k.status = 'public';
  if v_sender is null then
    raise exception 'KUDO_NOT_FOUND' using errcode = '22023';
  end if;
  if v_sender = v_uid then
    raise exception 'HEART_OWN' using errcode = '22023';
  end if;

  perform 1 from public.profiles p where p.id = v_sender for no key update;
  delete from public.hearts h where h.kudo_id = p_kudo and h.user_id = v_uid;
  get diagnostics v_removed = row_count;
  if v_removed = 0 then
    insert into public.hearts (kudo_id, user_id, weight)
    values (
      p_kudo, v_uid,
      case when exists (select 1 from public.campaigns c where now() >= c.starts_at and now() < c.ends_at) then 2 else 1 end
    );
    perform public.grant_secret_boxes(v_sender);
  end if;

  return query
  select v_removed = 0, coalesce((select sum(h.weight) from public.hearts h where h.kudo_id = p_kudo), 0)::bigint;
end;
$$;

create function public.set_kudo_status(p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sender uuid;
begin
  if not public.is_admin() then
    raise exception 'ADMIN_ONLY' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('public', 'spam') then
    raise exception 'KUDO_STATUS' using errcode = '22023';
  end if;
  update public.kudos set status = p_status where id = p_id returning sender_id into v_sender;
  if v_sender is null then
    raise exception 'KUDO_NOT_FOUND' using errcode = '22023';
  end if;
  perform public.grant_secret_boxes(v_sender);
end;
$$;

create function public.kudo_image_visible(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.kudo_images ki join public.kudos k on k.id = ki.kudo_id
    where ki.path = p_name and (k.status = 'public' or k.sender_id = (select auth.uid()))
  );
$$;

create function public.protect_kudo_image()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.bucket_id = 'kudo-images'
     and exists (select 1 from public.kudo_images ki where ki.path = old.name)
     and (
       new.owner_id is not null
       or new.owner is not null
       or new.version is distinct from old.version
       or new.name <> old.name
       or new.bucket_id <> old.bucket_id
     ) then
    raise exception 'KUDO_IMAGE_LOCKED' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger protect_kudo_image
  before update on storage.objects
  for each row execute function public.protect_kudo_image();

revoke execute on function
  public.hero_title(bigint),
  public.star_level(bigint),
  public.clean_text(text),
  public.protect_kudo_image(),
  public.grant_secret_boxes(uuid),
  public.check_kudo_content(text, text, text, smallint[]),
  public.set_kudo_parts(uuid, smallint[], text[]),
  public.send_kudo(uuid, text, text, text, smallint[], text[], boolean, text),
  public.update_kudo(uuid, text, text, text, smallint[], text[]),
  public.toggle_heart(uuid),
  public.set_kudo_status(uuid, text),
  public.kudo_image_visible(text)
from public, anon, authenticated;

grant execute on function
  public.hero_title(bigint),
  public.star_level(bigint),
  public.send_kudo(uuid, text, text, text, smallint[], text[], boolean, text),
  public.update_kudo(uuid, text, text, text, smallint[], text[]),
  public.toggle_heart(uuid),
  public.set_kudo_status(uuid, text),
  public.kudo_image_visible(text)
to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kudo-images', 'kudo-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Users upload kudo images under a random name"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'kudo-images'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and owner_id = (select auth.uid())::text
  );

create policy "Users read their uploads and images of visible kudos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'kudo-images'
    and (owner_id = (select auth.uid())::text or public.kudo_image_visible(name))
  );

create policy "Users delete their unattached uploads"
  on storage.objects for delete to authenticated
  using (bucket_id = 'kudo-images' and owner_id = (select auth.uid())::text);
