alter table public.event_settings add column opens_at timestamptz;

create function public.event_locked()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not public.is_admin()
    and exists (select 1 from public.event_settings e where e.opens_at > now());
$$;

revoke all on function public.event_locked() from public, anon, authenticated;
grant execute on function public.event_locked() to authenticated;

grant select, update on public.event_settings to service_role;
