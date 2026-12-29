begin;
select plan(10);

insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select ('00000000-0000-0000-0000-0000000000c' || n)::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       'spot.tap' || n || '@example.com', '{"provider":"google"}', jsonb_build_object('full_name', 'Spot ' || n), now(), now()
from generate_series(1, 4) n;
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000c4';

create function pg_temp.act_as(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000c' || n, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.uid(n int) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000000c' || n)::uuid $$;
create function pg_temp.tag() returns smallint[] language sql as $$ select array[(select min(id) from public.hashtags)] $$;
create temp table made (label text primary key, id uuid);
grant all on made to authenticated;

select hasnt_column('public', 'kudo_spotlight', 'sender_id', 'the spotlight says nothing about senders');

set local role authenticated;
select pg_temp.act_as(1);
select is((select count(*) from public.kudo_spotlight where recipient_id = pg_temp.uid(2)), 0::bigint, 'someone without kudos is not on the spotlight');

insert into made select 'first', public.send_kudo(pg_temp.uid(2), 'ONE', '<p>a</p>', 'a', pg_temp.tag(), '{}', false, null);
insert into made select 'anon', public.send_kudo(pg_temp.uid(2), 'TWO', '<p>b</p>', 'b', pg_temp.tag(), '{}', true, 'Ẩn danh');
select pg_temp.act_as(3);
insert into made select 'last', public.send_kudo(pg_temp.uid(2), 'THREE', '<p>c</p>', 'c', pg_temp.tag(), '{}', false, null);

reset role;
update public.kudos set created_at = now() - interval '3 hours' where id = (select id from made where label = 'first');
update public.kudos set created_at = now() - interval '1 hour' where id = (select id from made where label = 'anon');
update public.kudos set created_at = now() - interval '2 hours' where id = (select id from made where label = 'last');
set local role authenticated;
select pg_temp.act_as(1);

select is((select kudos from public.kudo_spotlight where recipient_id = pg_temp.uid(2)), 3, 'every public kudo received counts, anonymous ones too');
select is((select recipient_name from public.kudo_spotlight where recipient_id = pg_temp.uid(2)), 'Spot 2', 'the recipient is named');
select is(
  (select latest_at from public.kudo_spotlight where recipient_id = pg_temp.uid(2)),
  (select max(created_at) from public.kudos_feed where recipient_id = pg_temp.uid(2)),
  'the latest time is that of the newest kudo');
select is((select latest_kudo_id from public.kudo_spotlight where recipient_id = pg_temp.uid(2)), (select id from made where label = 'anon'), 'the latest kudo is the newest one, not the last inserted');
select is((select count(*) from public.kudo_spotlight where recipient_id = pg_temp.uid(1)), 0::bigint, 'sending does not put you on the spotlight');

select pg_temp.act_as(4);
select public.set_kudo_status(id, 'spam') from made where label = 'anon';
select pg_temp.act_as(1);
select is((select kudos from public.kudo_spotlight where recipient_id = pg_temp.uid(2)), 2, 'spam kudos are not counted');
select is((select latest_kudo_id from public.kudo_spotlight where recipient_id = pg_temp.uid(2)), (select id from made where label = 'last'), 'the latest kudo is never a spam one');

reset role;
set local role anon;
select throws_ok($$select count(*) from public.kudo_spotlight$$, '42501', null, 'visitors who are not signed in cannot read the spotlight');

select * from finish();
rollback;
