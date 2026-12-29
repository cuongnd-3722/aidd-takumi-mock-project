begin;
select plan(44);

insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select ('00000000-0000-0000-0000-0000000000e' || n)::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       'note.tap' || n || '@example.com', '{"provider":"google"}', jsonb_build_object('full_name', 'Note ' || n), now(), now()
from generate_series(1, 4) n;
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000e4';

create function pg_temp.act_as(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000e' || n, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.uid(n int) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000000e' || n)::uuid $$;
create temp table made (name text primary key, id uuid);
grant all on made to authenticated;
create temp table picked (name text primary key, id bigint);
grant all on picked to authenticated;
create function pg_temp.send(p_name text, p_to int, p_nick text) returns void language sql as $$
  insert into made
  select p_name, public.send_kudo(pg_temp.uid(p_to), 'A title', '<p>Thank you</p>', 'Thank you', array[1]::smallint[], array[]::text[], p_nick is not null, p_nick);
$$;
create function pg_temp.kudo(p_name text) returns uuid language sql as $$ select id from made where name = p_name $$;
create function pg_temp.notes(n int, t text) returns bigint language sql as $$
  select count(*) from public.notifications where user_id = pg_temp.uid(n) and type = t;
$$;

select has_table('public', 'notifications', 'notifications are stored');

set local role authenticated;
select pg_temp.act_as(1);
select pg_temp.send('k1', 2, null);
reset role;
select is(pg_temp.notes(2, 'kudo_received'), 1::bigint, 'a kudo tells its recipient once');
select is((select payload ->> 'sender_name' from public.notifications where user_id = pg_temp.uid(2) and type = 'kudo_received'), 'Note 1', 'the notice keeps the sender''s name');
select is((select payload ->> 'kudo_id' from public.notifications where user_id = pg_temp.uid(2) and type = 'kudo_received'), pg_temp.kudo('k1')::text, 'the notice points at the kudo');
select is(pg_temp.notes(2, 'rank_up'), 1::bigint, 'the first kudo is a rank up');
select is((select payload ->> 'title' from public.notifications where user_id = pg_temp.uid(2) and type = 'rank_up'), 'new', 'the rank up names the new title');
select is((select count(*) from public.notifications where user_id = pg_temp.uid(1)), 0::bigint, 'the sender is told nothing');

set local role authenticated;
select pg_temp.act_as(1);
select pg_temp.send('k2', 2, null);
reset role;
select is(pg_temp.notes(2, 'kudo_received'), 2::bigint, 'each kudo gets its own notice');
select is(pg_temp.notes(2, 'rank_up'), 1::bigint, 'a kudo that keeps the title is not a rank up');

set local role authenticated;
select pg_temp.act_as(3);
select pg_temp.send('k3', 2, 'Người Bí Ẩn');
reset role;
select is((select payload ->> 'sender_name' from public.notifications where user_id = pg_temp.uid(2) and payload ->> 'kudo_id' = pg_temp.kudo('k3')::text), 'Người Bí Ẩn', 'an anonymous kudo is announced under its nickname');
select ok(
  not exists (
    select 1 from public.notifications
    where payload::text like '%Note 3%' or payload::text like '%' || pg_temp.uid(3)::text || '%'),
  'nothing in a notice identifies an anonymous sender');
select is(pg_temp.notes(2, 'rank_up'), 1::bigint, 'two senders keep the first title');

set local role authenticated;
select pg_temp.act_as(3);
select public.toggle_heart(pg_temp.kudo('k1'));
reset role;
select is(pg_temp.notes(1, 'heart'), 1::bigint, 'a heart tells the kudo''s author');
select is((select payload ->> 'recipient_name' from public.notifications where user_id = pg_temp.uid(1) and type = 'heart'), 'Note 2', 'the heart notice names who the kudo was for');
set local role authenticated;
select public.toggle_heart(pg_temp.kudo('k1'));
select public.toggle_heart(pg_temp.kudo('k1'));
reset role;
select is(pg_temp.notes(1, 'heart'), 1::bigint, 'taking a heart back and giving it again does not repeat the notice');
set local role authenticated;
select pg_temp.act_as(2);
select public.toggle_heart(pg_temp.kudo('k1'));
reset role;
select is(pg_temp.notes(1, 'heart'), 2::bigint, 'another person''s heart is another notice');
select ok(
  not exists (select 1 from public.notifications where type = 'heart' and (payload::text like '%Note 3%' or payload::text like '%' || pg_temp.uid(3)::text || '%')),
  'a heart notice does not say who gave it');

insert into public.secret_boxes (owner_id) values (pg_temp.uid(1));
select is(pg_temp.notes(1, 'secret_box'), 1::bigint, 'a new Secret Box tells its owner');
insert into public.secret_boxes (owner_id, opened_at) values (pg_temp.uid(1), now());
select is(pg_temp.notes(1, 'secret_box'), 1::bigint, 'a box recorded as already opened tells nobody');

set local role authenticated;
select pg_temp.act_as(4);
select public.set_kudo_status(pg_temp.kudo('k1'), 'spam');
reset role;
select is(pg_temp.notes(1, 'kudo_hidden'), 1::bigint, 'hiding a kudo tells its author');
select is(
  (select count(*) from public.notifications where user_id = pg_temp.uid(2) and payload ->> 'kudo_id' = pg_temp.kudo('k1')::text),
  0::bigint, 'the recipient''s notice about a hidden kudo is withdrawn');
select ok(
  not exists (select 1 from public.notifications where type = 'kudo_hidden' and (payload::text like '%Note 4%' or payload::text like '%' || pg_temp.uid(4)::text || '%')),
  'the notice never names the admin');
set local role authenticated;
select public.set_kudo_status(pg_temp.kudo('k1'), 'spam');
reset role;
select is(pg_temp.notes(1, 'kudo_hidden'), 1::bigint, 'hiding an already hidden kudo is not announced again');
set local role authenticated;
select public.set_kudo_status(pg_temp.kudo('k1'), 'public');
reset role;
select is(pg_temp.notes(1, 'kudo_hidden'), 1::bigint, 'restoring a kudo is not announced');

insert into public.kudos (id, sender_id, recipient_id, title, body_html, body_text, status)
values ('00000000-0000-0000-0000-00000000e0aa', pg_temp.uid(1), pg_temp.uid(4), 'Held back', '<p>Hi</p>', 'Hi', 'spam');
select is((select count(*) from public.notifications where user_id = pg_temp.uid(4)), 0::bigint, 'a kudo that starts hidden tells its recipient nothing');
update public.kudos set status = 'public' where id = '00000000-0000-0000-0000-00000000e0aa';
select is(pg_temp.notes(4, 'rank_up'), 1::bigint, 'a title first reached when a kudo is restored is announced');
update public.kudos set status = 'spam' where id = '00000000-0000-0000-0000-00000000e0aa';
update public.kudos set status = 'public' where id = '00000000-0000-0000-0000-00000000e0aa';
select is(pg_temp.notes(4, 'rank_up'), 1::bigint, 'a title is announced once, however often it is lost and regained');

insert into public.secret_boxes (owner_id, badge_id) select pg_temp.uid(3), id from public.badges;
set local role authenticated;
select pg_temp.act_as(3);
do $$ begin for i in 1..6 loop perform * from public.open_secret_box(); end loop; end $$;
reset role;
select is(pg_temp.notes(3, 'all_icons'), 1::bigint, 'collecting all six icons is announced once');
select is((select payload ->> 'gift' from public.notifications where user_id = pg_temp.uid(3) and type = 'all_icons'), 'Quà bí ẩn từ BTC', 'the notice names the gift');

insert into picked select 'theirs', min(id) from public.notifications where user_id = pg_temp.uid(1);
insert into picked select 'mine', min(id) from public.notifications where user_id = pg_temp.uid(2);

set local role authenticated;
select pg_temp.act_as(2);
select is((select count(*) from public.notifications where user_id <> pg_temp.uid(2)), 0::bigint, 'I cannot read anyone else''s notifications');
select ok((select count(*) from public.notifications) > 0, 'I can read my own');
select throws_ok($$select dedupe_key from public.notifications$$, '42501', null, 'the de-duplication key, which names who gave a heart, is not readable');
select throws_ok($$insert into public.notifications (user_id, type) values (pg_temp.uid(2), 'secret_box')$$, '42501', null, 'a client cannot write a notification');
select throws_ok($$update public.notifications set read_at = now()$$, '42501', null, 'a client cannot change notifications directly');
select throws_ok($$delete from public.notifications$$, '42501', null, 'a client cannot delete notifications');
select public.mark_notification_read((select id from picked where name = 'theirs'));
select public.mark_notification_read((select id from picked where name = 'mine'));
reset role;
select is((select read_at from public.notifications where id = (select id from picked where name = 'theirs')), null, 'marking someone else''s notice does nothing');
select isnt((select read_at from public.notifications where id = (select id from picked where name = 'mine')), null, 'marking my notice records when I read it');
select ok((select count(*) from public.notifications where user_id = pg_temp.uid(2) and read_at is null) > 0, 'my other notices stay unread');

set local role authenticated;
select pg_temp.act_as(2);
select public.mark_all_notifications_read((select id from picked where name = 'mine'));
reset role;
select ok((select count(*) from public.notifications where user_id = pg_temp.uid(2) and read_at is null) > 0, 'mark all read up to a notice leaves newer ones unread');
set local role authenticated;
select public.mark_all_notifications_read();
reset role;
select is((select count(*) from public.notifications where user_id = pg_temp.uid(2) and read_at is null), 0::bigint, 'mark all read clears mine');
select ok((select count(*) from public.notifications where user_id = pg_temp.uid(1) and read_at is null) > 0, 'and leaves everyone else''s alone');

set local role anon;
select throws_ok($$select * from public.notifications$$, '42501', null, 'a signed-out visitor cannot read notifications');
select throws_ok($$select public.mark_all_notifications_read()$$, '42501', null, 'a signed-out visitor cannot mark anything read');
reset role;
select throws_ok($$insert into public.notifications (user_id, type) values (pg_temp.uid(1), 'bogus')$$, '23514', null, 'only known kinds of notice can be stored');

select * from finish();
rollback;
