begin;
select plan(81);

insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select ('00000000-0000-0000-0000-0000000000b' || n)::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       'kudo.tap' || n || '@example.com', '{"provider":"google"}', jsonb_build_object('full_name', 'Tap ' || n), now(), now()
from generate_series(1, 9) n;
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000b9';
update public.profiles set avatar_url = 'https://example.com/b1.png', department_id = (select min(id) from public.departments)
where id = '00000000-0000-0000-0000-0000000000b1';

create function pg_temp.act_as(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000b' || n, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.uid(n int) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000000b' || n)::uuid $$;
create function pg_temp.tags(variadic n int[]) returns smallint[] language sql as $$
  select array_agg(id order by sort_order) from (select id, sort_order from public.hashtags order by sort_order limit n[1]) t
$$;
create function pg_temp.upload(n int, object_name text) returns void language sql as $$
  insert into storage.objects (bucket_id, name, owner_id) values ('kudo-images', object_name, '00000000-0000-0000-0000-0000000000b' || n);
$$;
create temp table made (label text primary key, id uuid);
grant all on made to authenticated;

select is((select count(*) from public.hashtags), 13::bigint, '13 hashtags are seeded');
select hasnt_column('public', 'profile_stats', 'distinct_senders', 'the exact number of distinct senders is not published');
select is(array(select public.hero_title(n) from unnest(array[0, 1, 4, 5, 9, 10, 20, 21]) n),
  array[null, 'new', 'new', 'rising', 'rising', 'super', 'super', 'legend'], 'hero titles follow 1-4, 5-9, 10-20, more than 20');
select is(array(select public.star_level(n) from unnest(array[9, 10, 19, 20, 49, 50]) n), array[0, 1, 1, 2, 2, 3], 'stars come at 10, 20 and 50 kudos');
select pg_temp.upload(1, '11111111-1111-4111-8111-111111111111');
select pg_temp.upload(1, '22222222-2222-4222-8222-222222222222');
select pg_temp.upload(2, '33333333-3333-4333-8333-333333333333');

set local role authenticated;
select pg_temp.act_as(1);

-- sending
insert into made select 'plain', public.send_kudo(pg_temp.uid(2), 'IDOL', '<p>Thanks</p>', 'Thanks', pg_temp.tags(2), array['11111111-1111-4111-8111-111111111111'], false, null);
select is((select count(*) from public.kudos_feed where id = (select id from made where label = 'plain')), 1::bigint, 'a sent kudo appears in the feed');
select is((select sender_id from public.kudos_feed where id = (select id from made where label = 'plain')), pg_temp.uid(1), 'a named kudo shows its sender');
select is((select array_length(hashtag_ids, 1) from public.kudos_feed where id = (select id from made where label = 'plain')), 2, 'the feed carries the hashtags');
select is((select image_paths from public.kudos_feed where id = (select id from made where label = 'plain')), array['11111111-1111-4111-8111-111111111111'], 'the feed carries the image paths');

select throws_ok($$select public.send_kudo(pg_temp.uid(1), 'T', '<p>x</p>', 'x', pg_temp.tags(1), '{}', false, null)$$, '22023', 'KUDO_SELF', 'sending to yourself is rejected');
select throws_ok($$select public.send_kudo('00000000-0000-0000-0000-00000000dead', 'T', '<p>x</p>', 'x', pg_temp.tags(1), '{}', false, null)$$, '22023', 'KUDO_RECIPIENT', 'an unknown recipient is rejected');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), 'T', '<p>x</p>', 'x', pg_temp.tags(6), '{}', false, null)$$, '22023', 'KUDO_HASHTAGS', '6 hashtags are rejected');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), 'T', '<p>x</p>', 'x', '{}', '{}', false, null)$$, '22023', 'KUDO_HASHTAGS', 'no hashtag is rejected');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), 'T', '<p>x</p>', 'x', array[9999]::smallint[], '{}', false, null)$$, '22023', 'KUDO_HASHTAGS', 'an unknown hashtag is rejected');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), '  ', '<p>x</p>', 'x', pg_temp.tags(1), '{}', false, null)$$, '22023', 'KUDO_TITLE', 'a blank title is rejected');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), E'\n\t\u200B', '<p>x</p>', 'x', pg_temp.tags(1), '{}', false, null)$$, '22023', 'KUDO_TITLE', 'a title of invisible characters is rejected');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), 'T', '<p>x</p>', E'\n\uFEFF', pg_temp.tags(1), '{}', false, null)$$, '22023', 'KUDO_BODY', 'a message of invisible characters is rejected');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), 'T', '<p>x</p>', 'x', pg_temp.tags(1), '{}', true, E'\n')$$, '22023', 'KUDO_NICKNAME', 'a nickname of line breaks is rejected');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), repeat('a', 101), '<p>x</p>', 'x', pg_temp.tags(1), '{}', false, null)$$, '22023', 'KUDO_TITLE', 'a 101-character title is rejected');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), 'T', '<p>x</p>', repeat('a', 1001), pg_temp.tags(1), '{}', false, null)$$, '22023', 'KUDO_BODY', '1001 characters of text are rejected');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), 'T', '<p></p>', ' ', pg_temp.tags(1), '{}', false, null)$$, '22023', 'KUDO_BODY', 'an empty message is rejected');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), 'T', '<p>x</p>', 'x', pg_temp.tags(1), '{}', true, ' ')$$, '22023', 'KUDO_NICKNAME', 'an anonymous kudo needs a nickname');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), 'T', '<p>x</p>', 'x', pg_temp.tags(1), '{}', true, repeat('n', 51))$$, '22023', 'KUDO_NICKNAME', 'a 51-character nickname is rejected');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), 'T', '<p>x</p>', 'x', pg_temp.tags(1), array['33333333-3333-4333-8333-333333333333'], false, null)$$, '22023', 'KUDO_IMAGES', 'someone else''s upload cannot be attached');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), 'T', '<p>x</p>', 'x', pg_temp.tags(1), array['11111111-1111-4111-8111-111111111111'], false, null)$$, '22023', 'KUDO_IMAGES', 'an image already on a kudo cannot be attached again');
select throws_ok($$select public.send_kudo(pg_temp.uid(2), 'T', '<p>x</p>', 'x', pg_temp.tags(1), array['a','b','c','d','e','f'], false, null)$$, '22023', 'KUDO_IMAGES', '6 images are rejected');

-- anonymity
insert into made select 'anon', public.send_kudo(pg_temp.uid(2), 'SECRET', '<p>Psst</p>', 'Psst', pg_temp.tags(1), array['22222222-2222-4222-8222-222222222222'], true, 'Doraemon');
select is((select is_mine from public.kudos_feed where id = (select id from made where label = 'anon')), true, 'the author recognises their own anonymous kudo');
select pg_temp.act_as(3);
select is((select sender_name from public.kudos_feed where id = (select id from made where label = 'anon')), 'Doraemon', 'an anonymous kudo shows the nickname');
select is((select (to_jsonb(f) - 'recipient_id')::text like '%0000000000b1%' from public.kudos_feed f where id = (select id from made where label = 'anon')), false,
  'no feed column of an anonymous kudo contains the sender id');
select is((select is_mine from public.kudos_feed where id = (select id from made where label = 'anon')), false, 'other people are not told it is theirs');
select is((select num_nonnulls(sender_id, sender_avatar_url, sender_department_code, sender_hero_title, sender_star_level)
  from public.kudos_feed where id = (select id from made where label = 'anon')), 0, 'an anonymous kudo carries no sender avatar, department, title or stars');
select is((select recipient_hero_title from public.kudos_feed where id = (select id from made where label = 'anon')), 'new', 'the feed carries the recipient''s hero title');
select throws_ok('select sender_id from public.kudos', '42501', null, 'the kudos table is not readable by users');
select throws_ok('select user_id from public.hearts', '42501', null, 'the hearts table is not readable by users');
select throws_ok('select owner_id from public.secret_boxes', '42501', null, 'the secret box table is not readable by users');
select throws_ok('select path from public.kudo_images', '42501', null, 'the image table is not readable by users');
select is((select kudos_sent from public.profile_stats where id = pg_temp.uid(1)), 1::bigint, 'other people do not see anonymous kudos in a sender''s sent count');
select is((select count(*) from storage.objects where bucket_id = 'kudo-images' and to_jsonb(objects)::text like '%0000000000b1%'), 0::bigint,
  'attached images no longer name their uploader');
select is((select count(*) from storage.objects where name = '22222222-2222-4222-8222-222222222222'), 1::bigint, 'images of visible kudos can be read by signed-in users');
select is((select count(*) from storage.objects where name = '33333333-3333-4333-8333-333333333333'), 0::bigint, 'an unattached upload is visible only to its uploader');
select pg_temp.act_as(1);
select is((select kudos_sent from public.profile_stats where id = pg_temp.uid(1)), 2::bigint, 'the sender sees all their sent kudos');

-- hearts
select throws_ok($$select public.toggle_heart((select id from made where label = 'plain'))$$, '22023', 'HEART_OWN', 'you cannot heart your own kudo');
select pg_temp.act_as(3);
select is((select hearted from public.toggle_heart((select id from made where label = 'plain'))), true, 'a first click adds a heart');
select is((select heart_points from public.kudos_feed where id = (select id from made where label = 'plain')), 1::bigint, 'a normal heart is worth 1 point');
select is((select hearted_by_me from public.kudos_feed where id = (select id from made where label = 'plain')), true, 'the feed knows I hearted it');
select is((select hearted from public.toggle_heart((select id from made where label = 'plain'))), false, 'a second click removes it');
select is((select heart_points from public.kudos_feed where id = (select id from made where label = 'plain')), 0::bigint, 'one person never holds more than one heart on a kudo');

reset role;
insert into public.campaigns (name, starts_at, ends_at) values ('Double day', now() - interval '1 hour', now() + interval '1 hour');
select throws_ok($$insert into public.campaigns (name, starts_at, ends_at) values ('Clash', now(), now() + interval '2 hours')$$, '23P01', null, 'overlapping campaigns are rejected');
set local role authenticated;

select pg_temp.act_as(3);
select public.toggle_heart((select id from made where label = 'plain'));
select is((select heart_points from public.kudos_feed where id = (select id from made where label = 'plain')), 2::bigint, 'a heart during a campaign is worth 2 points');
reset role;
delete from public.campaigns;
set local role authenticated;
select pg_temp.act_as(3);
select public.toggle_heart((select id from made where label = 'plain'));
select is((select heart_points from public.kudos_feed where id = (select id from made where label = 'plain')), 0::bigint, 'removing a double heart removes both points');

-- secret boxes: user 1 collects hearts on both kudos
select public.toggle_heart((select id from made where label = 'plain'));
select pg_temp.act_as(4); select public.toggle_heart((select id from made where label = 'plain'));
select pg_temp.act_as(5); select public.toggle_heart((select id from made where label = 'plain'));
select pg_temp.act_as(6); select public.toggle_heart((select id from made where label = 'anon'));
select pg_temp.act_as(1);
select is((select boxes_unopened from public.profile_stats where id = pg_temp.uid(1)), 0::bigint, '4 heart points grant no box');
select pg_temp.act_as(7); select public.toggle_heart((select id from made where label = 'anon'));
select pg_temp.act_as(1);
select is((select boxes_unopened from public.profile_stats where id = pg_temp.uid(1)), 1::bigint, '5 heart points across all my kudos grant 1 box');
select is((select heart_points from public.profile_stats where id = pg_temp.uid(1)), 5::bigint, 'I see all my heart points');
select pg_temp.act_as(7); select public.toggle_heart((select id from made where label = 'anon'));
select is((select heart_points from public.profile_stats where id = pg_temp.uid(1)), 3::bigint, 'other people do not see hearts on my anonymous kudos');
select is((select boxes_unopened from public.profile_stats where id = pg_temp.uid(1)), null, 'other people do not see my box counts');
select pg_temp.act_as(1);
select is((select boxes_unopened from public.profile_stats where id = pg_temp.uid(1)), 1::bigint, 'removing a heart never takes a box back');
select pg_temp.act_as(7); select public.toggle_heart((select id from made where label = 'anon'));
select pg_temp.act_as(1);
select is((select boxes_unopened from public.profile_stats where id = pg_temp.uid(1)), 1::bigint, 'reaching 5 again grants no second box');

-- titles and stars
select is((select hero_title from public.profile_stats where id = pg_temp.uid(2)), 'new', '1 distinct sender makes a New Hero');
select is((select hero_title from public.profile_stats where id = pg_temp.uid(8)), null, 'nobody is a hero without kudos');
select is((select star_level from public.profile_stats where id = pg_temp.uid(2)), 0, 'fewer than 10 kudos give no star');
select is((select kudos_received from public.profile_stats where id = pg_temp.uid(2)), 2::bigint, 'received kudos are counted');

-- moderation
select throws_ok($$select public.set_kudo_status((select id from made where label = 'plain'), 'spam')$$, '42501', null, 'a plain user cannot moderate');
select pg_temp.act_as(9);
select public.set_kudo_status((select id from made where label = 'plain'), 'spam');
select pg_temp.act_as(3);
select is((select count(*) from public.kudos_feed where id = (select id from made where label = 'plain')), 0::bigint, 'a spam kudo leaves the feed');
select is((select kudos_received from public.profile_stats where id = pg_temp.uid(2)), 1::bigint, 'a spam kudo leaves the counters');
select throws_ok($$select public.toggle_heart((select id from made where label = 'plain'))$$, '22023', 'KUDO_NOT_FOUND', 'a spam kudo cannot be hearted');
select is((select count(*) from storage.objects where name = '11111111-1111-4111-8111-111111111111'), 0::bigint, 'images of a spam kudo are hidden from other people');
select pg_temp.act_as(1);
select is((select count(*) from storage.objects where name = '11111111-1111-4111-8111-111111111111'), 1::bigint, 'the author still sees the images of their spam kudo');
select throws_ok($$select public.update_kudo((select id from made where label = 'plain'), 'Edited', '<p>x</p>', 'x', pg_temp.tags(1), '{}')$$, '22023', 'KUDO_LOCKED', 'a spam kudo cannot be edited');
select is((select status from public.kudos_feed where id = (select id from made where label = 'plain')), 'spam', 'the author still sees their spam kudo');
select pg_temp.act_as(9);
select public.set_kudo_status((select id from made where label = 'plain'), 'public');
select pg_temp.act_as(3);
select is((select count(*) from public.kudos_feed where id = (select id from made where label = 'plain')), 1::bigint, 'Un Spam restores the kudo');

-- editing
select throws_ok($$select public.update_kudo((select id from made where label = 'plain'), 'Hacked', '<p>x</p>', 'x', pg_temp.tags(1), '{}')$$, '42501', null, 'only the author can edit');
select pg_temp.act_as(1);
select public.update_kudo((select id from made where label = 'plain'), 'IDOL 2', '<p>Edited</p>', 'Edited', pg_temp.tags(3), '{}');
select is((select title || '/' || array_length(hashtag_ids, 1) || '/' || coalesce(array_length(image_paths, 1), 0) || '/' || heart_points from public.kudos_feed where id = (select id from made where label = 'plain')),
  'IDOL 2/3/0/3', 'an edit replaces title, hashtags and images and keeps hearts');

select is((select count(*) from storage.objects where name = '11111111-1111-4111-8111-111111111111'), 1::bigint, 'an image removed by an edit goes back to its author');
select pg_temp.act_as(3);
select is((select count(*) from storage.objects where name = '11111111-1111-4111-8111-111111111111'), 0::bigint, 'and is no longer visible to other people');

-- boxes and moderation: user 1 has 3 points on "plain", 2 on "anon", 1 box
select pg_temp.act_as(9);
select public.set_kudo_status((select id from made where label = 'anon'), 'spam');
select pg_temp.act_as(1);
select is((select boxes_unopened from public.profile_stats where id = pg_temp.uid(1)), 1::bigint, 'hiding a kudo never takes a box back');
select pg_temp.act_as(2); select public.toggle_heart((select id from made where label = 'plain'));
select pg_temp.act_as(6); select public.toggle_heart((select id from made where label = 'plain'));
select pg_temp.act_as(7); select public.toggle_heart((select id from made where label = 'plain'));
select pg_temp.act_as(8); select public.toggle_heart((select id from made where label = 'plain'));
select pg_temp.act_as(9); select public.toggle_heart((select id from made where label = 'plain'));
select pg_temp.act_as(1);
select is((select boxes_unopened from public.profile_stats where id = pg_temp.uid(1)), 1::bigint, 'hearts on a hidden kudo do not count toward boxes (8 visible points)');
select pg_temp.act_as(9);
select public.set_kudo_status((select id from made where label = 'anon'), 'public');
select pg_temp.act_as(1);
select is((select boxes_unopened from public.profile_stats where id = pg_temp.uid(1)), 2::bigint, 'Un Spam brings the points back: 10 points make 2 boxes');

reset role;
select throws_ok($$update storage.objects set owner_id = '00000000-0000-0000-0000-0000000000b1' where name = '22222222-2222-4222-8222-222222222222'$$, '42501', 'KUDO_IMAGE_LOCKED', 'an attached image cannot get an owner again');
select throws_ok($$update storage.objects set version = 'v2' where name = '22222222-2222-4222-8222-222222222222'$$, '42501', 'KUDO_IMAGE_LOCKED', 'an attached image cannot be replaced');
set local role authenticated;

set local role anon;
select throws_ok('select id from public.kudos_feed', '42501', null, 'signed-out visitors read no kudos');
select throws_ok('select id from public.profile_stats', '42501', null, 'signed-out visitors read no stats');
select throws_ok($$select public.toggle_heart('00000000-0000-0000-0000-000000000000')$$, '42501', null, 'signed-out visitors cannot heart');

select * from finish();
rollback;
