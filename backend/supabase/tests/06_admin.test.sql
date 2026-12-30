begin;
select plan(68);

insert into public.departments (code, sort_order) values ('ZZ-TAP', 901), ('ZZ-TAP2', 902);
insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select ('00000000-0000-0000-0000-0000000000f' || n)::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       'adm.tap' || n || '@example.com', '{"provider":"google"}', jsonb_build_object('full_name', 'Adm Tap ' || n), now(), now()
from generate_series(1, 5) n;

create function pg_temp.act_as(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000f' || n, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.uid(n int) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000000f' || n)::uuid $$;
create function pg_temp.dept(p_code text) returns smallint language sql as $$ select id from public.departments where code = p_code $$;
create function pg_temp.kid(n int) returns uuid language sql as $$ select ('00000000-0000-0000-0000-00000000fa0' || n)::uuid $$;

update public.profiles set department_id = pg_temp.dept('ZZ-TAP') where id in (pg_temp.uid(1), pg_temp.uid(2), pg_temp.uid(3));
update public.profiles set department_id = pg_temp.dept('ZZ-TAP2') where id = pg_temp.uid(4);
update public.profiles set role = 'admin' where id = pg_temp.uid(1);

insert into public.kudos (id, sender_id, recipient_id, title, body_html, body_text, status, is_anonymous, anonymous_nickname, created_at) values
  (pg_temp.kid(1), pg_temp.uid(2), pg_temp.uid(3), 'ZZTAP one', '<p>a</p>', 'alpha', 'public', false, null, '2001-01-10T03:00:00Z'),
  (pg_temp.kid(2), pg_temp.uid(2), pg_temp.uid(4), 'ZZTAP two', '<p>b</p>', 'beta', 'public', false, null, '2001-01-11T03:00:00Z'),
  (pg_temp.kid(3), pg_temp.uid(3), pg_temp.uid(2), 'ZZTAP three', '<p>c</p>', 'gamma', 'spam', false, null, '2001-01-12T03:00:00Z'),
  (pg_temp.kid(4), pg_temp.uid(4), pg_temp.uid(2), 'ZZTAP four', '<p>d</p>', 'delta', 'public', false, null, '2001-02-20T03:00:00Z'),
  (pg_temp.kid(5), pg_temp.uid(5), pg_temp.uid(2), 'Quiet', '<p>e</p>', 'has zztap inside', 'public', true, 'Ghost', '2001-01-15T03:00:00Z');
insert into public.kudo_hashtags (kudo_id, hashtag_id) values (pg_temp.kid(1), 1), (pg_temp.kid(1), 2);
insert into public.hearts (kudo_id, user_id, weight) values (pg_temp.kid(2), pg_temp.uid(3), 2);
insert into public.secret_boxes (owner_id, granted_at) values
  (pg_temp.uid(2), '2001-01-05T00:00:00Z'), (pg_temp.uid(2), '2001-01-06T00:00:00Z'),
  (pg_temp.uid(4), '2001-01-06T00:00:00Z'), (pg_temp.uid(2), '2001-03-01T00:00:00Z');
insert into public.campaigns (name, starts_at, ends_at) values ('Tap past', '1990-01-01T00:00:00Z', '1990-01-02T00:00:00Z');

select ok(not has_function_privilege('authenticated', 'public.require_admin()', 'execute'), 'clients cannot call the admin check helper');
select ok(not has_function_privilege('authenticated', 'public.like_pattern(text)', 'execute'), 'clients cannot call the pattern helper');
select ok(not has_function_privilege('anon', 'public.admin_users(smallint, integer, text, text, integer, integer)', 'execute'), 'anon has no execute on the user list');

create temp table kept (name text primary key, id int);
grant all on kept to authenticated;

set local role authenticated;
select pg_temp.act_as(2);
select throws_ok($$select * from public.admin_overview(null, null)$$, '42501', 'ADMIN_ONLY', 'a normal user cannot read the overview');
select throws_ok($$select * from public.admin_kudos(null, null, null, null, null, null, 10, 0)$$, '42501', 'ADMIN_ONLY', 'a normal user cannot list kudos for review');
select throws_ok($$select * from public.admin_users(null, null, null, null, 10, 0)$$, '42501', 'ADMIN_ONLY', 'a normal user cannot list users');
select throws_ok($$select public.set_user_role(pg_temp.uid(2), 'admin')$$, '42501', 'ADMIN_ONLY', 'a normal user cannot make themself admin');
select throws_ok($$select public.save_campaign(null, 'Mine', '2090-01-01T00:00:00Z', '2090-01-02T00:00:00Z')$$, '42501', 'ADMIN_ONLY', 'a normal user cannot create a campaign');
select throws_ok($$select public.delete_campaign(1)$$, '42501', 'ADMIN_ONLY', 'a normal user cannot delete a campaign');
reset role;
set local role anon;
select throws_ok($$select * from public.admin_users(null, null, null, null, 10, 0)$$, '42501', null, 'a signed-out visitor cannot call admin functions');
select throws_ok($$select public.set_user_role('00000000-0000-0000-0000-0000000000f2', 'admin')$$, '42501', null, 'a signed-out visitor cannot change roles');
select throws_ok($$select * from public.admin_overview(null, null)$$, '42501', null, 'a signed-out visitor cannot read the overview');
select throws_ok($$select * from public.admin_kudos(null, null, null, null, null, null, 10, 0)$$, '42501', null, 'a signed-out visitor cannot list kudos');
select throws_ok($$select public.save_campaign(null, 'Anon', '2090-01-01T00:00:00Z', '2090-01-02T00:00:00Z')$$, '42501', null, 'a signed-out visitor cannot create a campaign');
select throws_ok($$select public.delete_campaign(1)$$, '42501', null, 'a signed-out visitor cannot delete a campaign');
reset role;

set local role authenticated;
select pg_temp.act_as(1);

select is((select unit from public.admin_overview(null, null) limit 1), 'All', 'the overview starts with the All row');
select results_eq(
  $$select members, kudos_sent, kudos_received, active_users, boxes from public.admin_overview('2001-01-01T00:00:00Z', '2001-02-01T00:00:00Z') where unit = 'ZZ-TAP'$$,
  $$values (3::bigint, 2::bigint, 2::bigint, 2::bigint, 2::bigint)$$,
  'a unit''s row counts its members, public kudos sent and received, active users and boxes in the range');
select results_eq(
  $$select members, kudos_sent, kudos_received, active_users, boxes from public.admin_overview('2001-01-01T00:00:00Z', '2001-02-01T00:00:00Z') where unit = 'ZZ-TAP2'$$,
  $$values (1::bigint, 0::bigint, 1::bigint, 1::bigint, 1::bigint)$$,
  'another unit gets its own numbers');
select results_eq(
  $$select kudos_sent, kudos_received, active_users, boxes from public.admin_overview('2001-01-01T00:00:00Z', '2001-02-01T00:00:00Z') where unit = 'All'$$,
  $$values (3::bigint, 3::bigint, 4::bigint, 3::bigint)$$,
  'the All row also counts people without a unit');
select is(
  (select kudos_received from public.admin_overview('2001-01-01T00:00:00Z', '2001-03-01T00:00:00Z') where unit = 'ZZ-TAP'), 3::bigint,
  'a wider range counts more');
select is(
  (select kudos_sent from public.admin_overview('2001-01-12T00:00:00Z', '2001-01-13T00:00:00Z') where unit = 'ZZ-TAP'), 0::bigint,
  'a spam kudo is not counted');
reset role;
select is(
  (select members from public.admin_overview(null, null) where unit = 'All'),
  (select count(*) from public.profiles),
  'All members is everyone');
set local role authenticated;

select is((select count(*) from public.admin_kudos(null, null, null, 'zztap', null, null, 10, 0)), 5::bigint, 'search looks in the title and the text, any case');
select is((select total from public.admin_kudos(null, null, null, 'zztap', null, null, 2, 0) limit 1), 5::bigint, 'each page carries the total');
select is((select count(*) from public.admin_kudos(null, null, null, 'zztap', null, null, 2, 4)), 1::bigint, 'the last page holds the rest');
select is((select id from public.admin_kudos(null, null, null, 'zztap', null, null, 1, 0)), pg_temp.kid(4), 'newest first');
select is((select count(*) from public.admin_kudos(null, null, 'spam', 'zztap', null, null, 10, 0)), 1::bigint, 'filter by status');
select is((select count(*) from public.admin_kudos('adm tap 2', null, null, 'zztap', null, null, 10, 0)), 2::bigint, 'filter by sender name');
select is((select count(*) from public.admin_kudos(null, 'Adm Tap 2', null, 'zztap', null, null, 10, 0)), 3::bigint, 'filter by receiver name');
select is((select count(*) from public.admin_kudos(null, null, null, 'zztap', '2001-01-01T00:00:00Z', '2001-02-01T00:00:00Z', 10, 0)), 4::bigint, 'filter by date');
select is((select count(*) from public.admin_kudos(null, null, null, '%', '2001-01-01T00:00:00Z', '2001-02-01T00:00:00Z', 10, 0)), 0::bigint, 'a percent sign is searched for, not treated as a wildcard');
select is((select count(*) from public.admin_kudos(null, null, null, 'ZZTAP_one', '2001-01-01T00:00:00Z', '2001-02-01T00:00:00Z', 10, 0)), 0::bigint, 'an underscore is not a wildcard either');
select results_eq(
  $$select sender_name, is_anonymous, anonymous_nickname from public.admin_kudos(null, null, null, 'has zztap inside', null, null, 10, 0)$$,
  $$values ('Adm Tap 5', true, 'Ghost')$$,
  'an admin sees who really sent an anonymous kudo');
select is((select count(*) from public.admin_kudos('Adm Tap 5', null, null, 'zztap', null, null, 10, 0)), 1::bigint, 'and can filter by that sender');
select results_eq(
  $$select hashtags, heart_points from public.admin_kudos(null, null, null, 'ZZTAP one', null, null, 10, 0)$$,
  $$select array(select name from public.hashtags where id in (1, 2) order by sort_order), 0::bigint$$,
  'a row lists its hashtags and hearts');
select is((select heart_points from public.admin_kudos(null, null, null, 'ZZTAP two', null, null, 10, 0)), 2::bigint, 'heart points include double hearts');
select is((select count(*) from public.admin_kudos(null, null, null, 'zztap', null, null, 100000, 0)), 5::bigint, 'a huge page size is capped, not refused');

select is((select count(*) from public.admin_users(null, null, null, 'adm tap', 10, 0)), 5::bigint, 'search users by name');
select is((select count(*) from public.admin_users(null, null, null, 'ADM.TAP4@', 10, 0)), 1::bigint, 'or by email');
select results_eq(
  $$select email, unit, kudos_sent, kudos_received, heart_points, level, badges, role from public.admin_users(null, null, null, 'Adm Tap 2', 10, 0)$$,
  $$values ('adm.tap2@example.com', 'ZZ-TAP', 2::bigint, 2::bigint, 2::bigint, 0, 0::bigint, 'user')$$,
  'a user row carries the totals');
select is((select count(*) from public.admin_users(pg_temp.dept('ZZ-TAP'), null, null, 'adm tap', 10, 0)), 3::bigint, 'filter by unit');
select is((select count(*) from public.admin_users(null, null, 'admin', 'adm tap', 10, 0)), 1::bigint, 'filter by role');
select is((select count(*) from public.admin_users(null, 0, null, 'adm tap', 10, 0)), 5::bigint, 'filter by level');
select is((select count(*) from public.admin_users(null, 2, null, 'adm tap', 10, 0)), 0::bigint, 'nobody here is at level 2');
select is((select total from public.admin_users(null, null, null, 'adm tap', 2, 0) limit 1), 5::bigint, 'user pages carry the total');

select lives_ok($$select public.set_user_role(pg_temp.uid(2), 'admin')$$, 'an admin can promote a user');
reset role;
select is((select role from public.profiles where id = pg_temp.uid(2)), 'admin', 'the role is stored');
set local role authenticated;
select lives_ok($$select public.set_user_role(pg_temp.uid(2), 'user')$$, 'and demote them again');
select throws_ok($$select public.set_user_role(pg_temp.uid(1), 'user')$$, '22023', 'ROLE_SELF', 'an admin cannot change their own role');
select throws_ok($$select public.set_user_role(pg_temp.uid(3), 'owner')$$, '22023', 'ROLE_INVALID', 'only known roles are accepted');
select throws_ok($$select public.set_user_role('00000000-0000-0000-0000-00000000dead', 'admin')$$, '22023', 'USER_NOT_FOUND', 'an unknown user is refused');

insert into kept select 'future', public.save_campaign(null, '  Tap future  ', '2090-01-01T00:00:00Z', '2090-01-02T00:00:00Z');
select is((select name from public.campaigns where id = (select id from kept where name = 'future')), 'Tap future', 'an admin can create a campaign; its name is trimmed');
select throws_ok($$select public.save_campaign(null, 'Clash', '2090-01-01T12:00:00Z', '2090-01-03T00:00:00Z')$$, '22023', 'CAMPAIGN_OVERLAP', 'campaigns cannot overlap');
select throws_ok($$select public.save_campaign(null, 'Backwards', '2091-01-02T00:00:00Z', '2091-01-01T00:00:00Z')$$, '22023', 'CAMPAIGN_RANGE', 'a campaign must end after it starts');
select throws_ok($$select public.save_campaign(null, '   ', '2091-01-01T00:00:00Z', '2091-01-02T00:00:00Z')$$, '22023', 'CAMPAIGN_NAME', 'a campaign needs a name');
select lives_ok($$select public.save_campaign((select id from kept where name = 'future'), 'Tap renamed', '2090-01-01T00:00:00Z', '2090-01-05T00:00:00Z')$$, 'an upcoming campaign can be edited, even into its own old window');
select throws_ok(
  $$select public.save_campaign((select id from public.campaigns where name = 'Tap past'), 'Rewritten', '1990-01-01T00:00:00Z', '1990-01-02T00:00:00Z')$$,
  '22023', 'CAMPAIGN_PAST', 'a finished campaign cannot be edited');
select throws_ok($$select public.delete_campaign((select id from public.campaigns where name = 'Tap past'))$$, '22023', 'CAMPAIGN_PAST', 'or deleted');
select throws_ok($$select public.save_campaign(-5, 'Nobody', '2092-01-01T00:00:00Z', '2092-01-02T00:00:00Z')$$, '22023', 'CAMPAIGN_NOT_FOUND', 'editing an unknown campaign is refused');
reset role;
delete from public.campaigns where starts_at <= now() + interval '1 hour' and ends_at > now() - interval '1 hour';
set local role authenticated;
select lives_ok($$select public.save_campaign(null, 'Tap now', now() - interval '1 minute', now() + interval '1 hour')$$, 'an admin can start a campaign that is running now');
select public.toggle_heart(pg_temp.kid(4));
reset role;
select is((select weight from public.hearts where kudo_id = pg_temp.kid(4) and user_id = pg_temp.uid(1)), 2::smallint, 'a heart given while that campaign runs is worth 2');
set local role authenticated;
select throws_ok($$select public.save_campaign(null, 'Typo year', '2001-01-01T00:00:00Z', '2001-01-02T00:00:00Z')$$, '22023', 'CAMPAIGN_ENDED', 'a campaign cannot be created in the past');
select throws_ok($$select public.save_campaign((select id from kept where name = 'future'), 'Moved back', '2001-01-01T00:00:00Z', '2001-01-02T00:00:00Z')$$, '22023', 'CAMPAIGN_ENDED', 'or moved into the past');
select throws_ok($$select public.save_campaign((select id from public.campaigns where name = 'Tap now'), 'Tap now', now() - interval '2 days', now() + interval '1 hour')$$, '22023', 'CAMPAIGN_STARTED', 'a running campaign keeps its start');
select lives_ok($$select public.save_campaign((select id from public.campaigns where name = 'Tap now'), 'Tap now longer', (select starts_at from public.campaigns where name = 'Tap now'), now() + interval '2 hours')$$, 'a running campaign can be renamed and extended');
select lives_ok($$select public.delete_campaign((select id from public.campaigns where name = 'Tap now longer'))$$, 'a running campaign can be stopped by deleting it');
select lives_ok($$select public.delete_campaign((select id from kept where name = 'future'))$$, 'an upcoming campaign can be deleted');
select throws_ok($$select public.delete_campaign(-5)$$, '22023', 'CAMPAIGN_NOT_FOUND', 'deleting an unknown campaign is refused');
reset role;

select * from finish();
rollback;
