begin;
select plan(24);

insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'tap.user@example.com', '{"provider":"google"}', '{"full_name":"Tap User","avatar_url":"https://example.com/a.png"}', now(), now()),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'tap.admin@example.com', '{"provider":"google"}', '{"name":"Tap Admin"}', now(), now()),
  ('00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'tap.noname@example.com', '{"provider":"google"}', '{}', now(), now());
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000a2';

select is((select full_name from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'), 'Tap User',
  'a profile is created at signup with the Google full name');
select is((select avatar_url from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'), 'https://example.com/a.png',
  'the profile keeps the Google avatar');
select is((select full_name from public.profiles where id = '00000000-0000-0000-0000-0000000000a2'), 'Tap Admin',
  'the name falls back to the "name" field');
select is((select full_name from public.profiles where id = '00000000-0000-0000-0000-0000000000a3'), 'tap.noname',
  'the name falls back to the email local part');
select is((select role from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'), 'user', 'new profiles are plain users');
select cmp_ok((select count(*) from public.departments), '>=', 40::bigint, 'departments are seeded');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select is((select count(*) from (select id, full_name, avatar_url, department_id from public.profiles) p where id::text like '%00a_'), 3::bigint,
  'a signed-in user can read the public columns of every profile');
select throws_ok('select email from public.profiles', '42501', null, 'a signed-in user cannot read other people''s email');
select throws_ok('select role from public.profiles', '42501', null, 'a signed-in user cannot read roles from the table');
select throws_ok($$update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000a1'$$, '42501', null,
  'a user cannot make themselves admin');
select throws_ok($$insert into public.departments (code) values ('HACK')$$, '42501', null, 'a user cannot add departments');
select is((select email from public.my_profile()), 'tap.user@example.com', 'my_profile returns my own row, email included');
select is(public.is_admin(), false, 'a plain user is not an admin');
select public.touch_last_login();
select isnt((select last_login_at from public.my_profile()), null, 'touch_last_login records my sign-in time');

select throws_ok($$update public.profiles set full_name = 'Hacked' where id = '00000000-0000-0000-0000-0000000000a2'$$, '42501', null,
  'a user cannot rename someone else');
select throws_ok($$insert into public.profiles (id, email, full_name) values ('00000000-0000-0000-0000-0000000000a9', 'x@example.com', 'X')$$, '42501', null,
  'a user cannot add profiles');
select throws_ok($$delete from public.profiles where id = '00000000-0000-0000-0000-0000000000a2'$$, '42501', null,
  'a user cannot delete profiles');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select is((select last_login_at from public.my_profile()), null, 'recording my sign-in leaves other people untouched');
select is(public.is_admin(), true, 'an admin is recognised');

set local role anon;
select throws_ok('select id from public.profiles', '42501', null, 'signed-out visitors read no profiles');

select throws_ok('select id from public.departments', '42501', null, 'signed-out visitors read no departments');
select throws_ok('select public.is_admin()', '42501', null, 'signed-out visitors cannot ask about roles');
select throws_ok('select * from public.my_profile()', '42501', null, 'signed-out visitors cannot load a profile');
select throws_ok('select public.touch_last_login()', '42501', null, 'signed-out visitors cannot record a sign-in');

select * from finish();
rollback;
