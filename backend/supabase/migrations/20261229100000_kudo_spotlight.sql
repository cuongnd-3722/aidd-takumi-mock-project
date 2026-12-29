create view public.kudo_spotlight with (security_barrier = true) as
select
  k.recipient_id,
  p.full_name as recipient_name,
  count(*)::int as kudos,
  (array_agg(k.id order by k.created_at desc, k.id desc))[1] as latest_kudo_id,
  max(k.created_at) as latest_at
from public.kudos k
join public.profiles p on p.id = k.recipient_id
where k.status = 'public'
group by k.recipient_id, p.full_name;

revoke all on public.kudo_spotlight from anon, authenticated;
grant select on public.kudo_spotlight to authenticated, service_role;
