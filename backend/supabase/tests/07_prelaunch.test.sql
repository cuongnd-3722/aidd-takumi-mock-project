begin;
select plan(9);

insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select ('00000000-0000-0000-0000-0000000000e' || n)::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       'lock.tap' || n || '@example.com', '{"provider":"google"}', jsonb_build_object('full_name', 'Lock Tap ' || n), now(), now()
from generate_series(1, 2) n;
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000e1';

create function pg_temp.act_as(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000e' || n, 'role', 'authenticated')::text, true);
$$;

select has_column('public', 'event_settings', 'opens_at', 'the event has an opening time');
select is((select opens_at from public.event_settings), null, 'no opening time is set by default');
select ok(not has_function_privilege('anon', 'public.event_locked()', 'execute'), 'a signed-out visitor cannot ask about the lock');

set local role authenticated;
select pg_temp.act_as(2);
select is(public.event_locked(), false, 'with no opening time nobody is locked');
reset role;

update public.event_settings set opens_at = now() + interval '1 hour';
set local role authenticated;
select is(public.event_locked(), true, 'before the opening time a user is locked');
select throws_ok($$update public.event_settings set opens_at = null$$, '42501', null, 'a user cannot lift the lock');
select pg_temp.act_as(1);
select is(public.event_locked(), false, 'an admin is not locked');
reset role;

update public.event_settings set opens_at = now() - interval '1 second';
set local role authenticated;
select pg_temp.act_as(2);
select is(public.event_locked(), false, 'after the opening time nobody is locked');
reset role;

select is(
  (select prosecdef from pg_proc where oid = 'public.event_locked()'::regprocedure), true,
  'the lock check does not depend on what the caller may read');

select * from finish();
rollback;
