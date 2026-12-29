create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('kudo_received', 'heart', 'secret_box', 'rank_up', 'kudo_hidden', 'all_icons')),
  payload jsonb not null default '{}'::jsonb,
  dedupe_key text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index notifications_dedupe_idx on public.notifications (user_id, dedupe_key) where dedupe_key is not null;
create index notifications_user_idx on public.notifications (user_id, id desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant all on public.notifications to service_role;
grant select (id, user_id, type, payload, read_at, created_at) on public.notifications to authenticated;

create policy "Users read their own notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

create function public.notify(p_user uuid, p_type text, p_payload jsonb, p_key text default null)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, type, payload, dedupe_key)
  values (p_user, p_type, p_payload, p_key)
  on conflict (user_id, dedupe_key) where dedupe_key is not null do nothing;
$$;

create function public.notify_rank(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total bigint;
  v_title text;
begin
  select count(*), public.hero_title(count(distinct k.sender_id)) into v_total, v_title
  from public.kudos k where k.recipient_id = p_user and k.status = 'public';
  if v_title is not null then
    perform public.notify(p_user, 'rank_up', jsonb_build_object('title', v_title, 'kudos', v_total), 'rank:' || v_title);
  end if;
end;
$$;

create function public.notify_kudo_sent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  if new.status <> 'public' then
    return new;
  end if;
  perform 1 from public.profiles p where p.id = new.recipient_id for no key update;
  select case when new.is_anonymous then new.anonymous_nickname else p.full_name end into v_name
  from public.profiles p where p.id = new.sender_id;
  perform public.notify(new.recipient_id, 'kudo_received', jsonb_build_object('kudo_id', new.id, 'sender_name', v_name));
  perform public.notify_rank(new.recipient_id);
  return new;
end;
$$;

create trigger notify_kudo_sent
  after insert on public.kudos
  for each row execute function public.notify_kudo_sent();

create function public.notify_kudo_hidden()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.notifications n
  where n.user_id = new.recipient_id and n.type = 'kudo_received' and n.payload ->> 'kudo_id' = new.id::text;
  perform public.notify(new.sender_id, 'kudo_hidden', jsonb_build_object('kudo_id', new.id));
  return new;
end;
$$;

create trigger notify_kudo_hidden
  after update of status on public.kudos
  for each row when (new.status = 'spam' and old.status is distinct from 'spam')
  execute function public.notify_kudo_hidden();

create function public.notify_kudo_restored()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.profiles p where p.id = new.recipient_id for no key update;
  perform public.notify_rank(new.recipient_id);
  return new;
end;
$$;

create trigger notify_kudo_restored
  after update of status on public.kudos
  for each row when (new.status = 'public' and old.status is distinct from 'public')
  execute function public.notify_kudo_restored();

create function public.notify_heart()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sender uuid;
  v_recipient text;
begin
  select k.sender_id, p.full_name into v_sender, v_recipient
  from public.kudos k join public.profiles p on p.id = k.recipient_id
  where k.id = new.kudo_id;
  perform public.notify(
    v_sender, 'heart', jsonb_build_object('kudo_id', new.kudo_id, 'recipient_name', v_recipient),
    'heart:' || new.kudo_id || ':' || new.user_id);
  return new;
end;
$$;

create trigger notify_heart
  after insert on public.hearts
  for each row execute function public.notify_heart();

create function public.notify_secret_box()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.notify(new.owner_id, 'secret_box', '{}'::jsonb);
  return new;
end;
$$;

create trigger notify_secret_box
  after insert on public.secret_boxes
  for each row when (new.opened_at is null)
  execute function public.notify_secret_box();

create function public.notify_all_icons()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.notify(new.user_id, 'all_icons', jsonb_build_object('gift', new.description));
  return new;
end;
$$;

create trigger notify_all_icons
  after insert on public.gift_awards
  for each row execute function public.notify_all_icons();

create function public.mark_notification_read(p_id bigint)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications n set read_at = now()
  where n.id = p_id and n.user_id = (select auth.uid()) and n.read_at is null;
$$;

create function public.mark_all_notifications_read(p_up_to bigint default null)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications n set read_at = now()
  where n.user_id = (select auth.uid()) and n.read_at is null and (p_up_to is null or n.id <= p_up_to);
$$;

revoke all on function
  public.notify(uuid, text, jsonb, text),
  public.notify_rank(uuid),
  public.notify_kudo_sent(),
  public.notify_kudo_restored(),
  public.notify_kudo_hidden(),
  public.notify_heart(),
  public.notify_secret_box(),
  public.notify_all_icons(),
  public.mark_notification_read(bigint),
  public.mark_all_notifications_read(bigint)
from public, anon, authenticated;
grant execute on function public.mark_notification_read(bigint), public.mark_all_notifications_read(bigint) to authenticated;
