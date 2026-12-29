begin;
select plan(43);

insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select ('00000000-0000-0000-0000-0000000000d' || n)::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       'box.tap' || n || '@example.com', '{"provider":"google"}', jsonb_build_object('full_name', 'Box ' || n), now(), now()
from generate_series(1, 3) n;

create function pg_temp.act_as(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000d' || n, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.uid(n int) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000000d' || n)::uuid $$;
create function pg_temp.give(n int, boxes int) returns void language sql as $$
  insert into public.secret_boxes (owner_id) select pg_temp.uid(n) from generate_series(1, boxes);
$$;
create temp table draws (n serial primary key, badge text, gift boolean, unopened int);
grant all on draws to authenticated;
grant usage on sequence draws_n_seq to authenticated;
create function pg_temp.open_until_gift(most int) returns void language plpgsql as $$
begin
  for i in 1..most loop
    insert into draws (badge, gift, unopened) select badge, gift, unopened from public.open_secret_box();
    exit when (select gift from draws order by n desc limit 1);
  end loop;
end;
$$;

select is((select count(*) from public.badges), 6::bigint, 'there are six icons');
select is((select sum(weight) from public.badges), 100::bigint, 'the drop rates add up to 100');
select results_eq(
  $$select slug, weight from public.badges order by sort_order$$,
  $$values ('stay-gold', 30), ('flow-to-horizon', 25), ('touch-of-light', 20), ('beyond-the-boundary', 10), ('revival', 10), ('root-further', 5)$$,
  'each icon has its drop rate');

select results_eq(
  $$select (select slug from public.badges where id = public.pick_badge(r)) from unnest(array[0, 0.2999, 0.3, 0.5499, 0.55, 0.7499, 0.75, 0.8499, 0.85, 0.9499, 0.95, 0.999999]::float8[]) with ordinality as t (r, o) order by o$$,
  $$values ('stay-gold'), ('stay-gold'), ('flow-to-horizon'), ('flow-to-horizon'), ('touch-of-light'), ('touch-of-light'), ('beyond-the-boundary'), ('beyond-the-boundary'), ('revival'), ('revival'), ('root-further'), ('root-further')$$,
  'a roll maps to the icon whose share it falls in');
select throws_ok($$select public.pick_badge(1)$$, '22023', 'BAD_ROLL', 'a roll of 1 or more is refused');
select throws_ok($$select public.pick_badge(-0.1)$$, '22023', 'BAD_ROLL', 'a negative roll is refused');

create temp table rates as
select b.slug, b.weight, count(d.id) * 100.0 / 10000 as rate
from public.badges b
left join (select public.pick_badge(public.box_roll()) as id from generate_series(1, 10000)) d on d.id = b.id
group by b.slug, b.weight;
select is((select count(*) from rates where abs(rate - weight) > 2), 0::bigint, 'over 10,000 draws every icon is within 2 points of its rate');
select is((select sum(rate) from rates), 100.0, 'every draw is one of the six icons');

set local role authenticated;
select pg_temp.act_as(1);
select throws_ok($$select * from public.open_secret_box()$$, '22023', 'NO_SECRET_BOX', 'opening with no box fails');
select throws_ok($$select public.pick_badge(0.5)$$, '42501', null, 'a client cannot call the draw directly');
select throws_ok($$select public.box_roll()$$, '42501', null, 'a client cannot call the random source directly');
select throws_ok($$insert into public.user_badges (user_id, badge_id, box_id) values (pg_temp.uid(1), 1, gen_random_uuid())$$, '42501', null, 'a client cannot give itself an icon');
select throws_ok($$insert into public.gift_awards (user_id, description) values (pg_temp.uid(1), 'x')$$, '42501', null, 'a client cannot give itself a gift');
select throws_ok($$insert into public.secret_boxes (owner_id) values (pg_temp.uid(1))$$, '42501', null, 'a client cannot give itself a box');
select throws_ok($$update public.badges set weight = 100$$, '42501', null, 'a client cannot change the drop rates');

reset role;
select pg_temp.give(1, 2);
select is((select count(*) from public.secret_boxes where owner_id = pg_temp.uid(1) and badge_id is null), 0::bigint, 'a box gets its icon when it is granted, not when it is opened');
select col_not_null('public', 'secret_boxes', 'badge_id', 'no box exists without an icon');
create temp table planned as
select b.slug, row_number() over (order by sb.granted_at, sb.id) as turn
from public.secret_boxes sb join public.badges b on b.id = sb.badge_id
where sb.owner_id = pg_temp.uid(1);
grant select on planned to authenticated;
set local role authenticated;
select pg_temp.act_as(1);
select throws_ok($$select badge_id from public.secret_boxes$$, '42501', null, 'a client cannot read what is inside a box');
select pg_temp.act_as(2);
select throws_ok($$select * from public.open_secret_box()$$, '22023', 'NO_SECRET_BOX', 'someone else cannot open my box');
reset role;
select is((select count(*) from public.secret_boxes where owner_id = pg_temp.uid(1) and opened_at is null), 2::bigint, 'my boxes stay unopened after their attempt');

set local role authenticated;
select pg_temp.act_as(1);
insert into draws (badge, gift, unopened) select badge, gift, unopened from public.open_secret_box();
select is((select badge from draws order by n desc limit 1), (select slug from planned where turn = 1), 'opening reveals the icon the box already held');
select is((select unopened from draws order by n desc limit 1), 1, 'opening returns how many boxes are left');
select is((select gift from draws order by n desc limit 1), false, 'one icon is not a full collection');
select is((select boxes_opened from public.profile_stats where id = pg_temp.uid(1)), 1::bigint, 'opened goes up by one');
select is((select boxes_unopened from public.profile_stats where id = pg_temp.uid(1)), 1::bigint, 'unopened goes down by one');
select results_eq(
  $$select slug from public.profile_badges where user_id = pg_temp.uid(1)$$,
  $$select badge from draws order by n desc limit 1$$,
  'the icon is in my collection');
select hasnt_column('public', 'profile_badges', 'copies', 'a collection does not say how many boxes someone opened');
select hasnt_column('public', 'profile_badges', 'first_obtained_at', 'a collection does not say when boxes were opened');
reset role;
select is(
  (select b.slug from public.secret_boxes sb join public.badges b on b.id = sb.badge_id where sb.owner_id = pg_temp.uid(1) and sb.opened_at is not null),
  (select badge from draws order by n desc limit 1),
  'the box records the icon it gave');
select is((select count(*) from public.user_badges ub join public.secret_boxes sb on sb.id = ub.box_id where ub.user_id = pg_temp.uid(1) and sb.owner_id = pg_temp.uid(1)), 1::bigint, 'the icon is tied to the box it came from');
select col_is_unique('public', 'user_badges', 'box_id', 'a box can give only one icon');

set local role authenticated;
select pg_temp.act_as(1);
insert into draws (badge, gift, unopened) select badge, gift, unopened from public.open_secret_box();
select is((select badge from draws order by n desc limit 1), (select slug from planned where turn = 2), 'boxes open in the order they were granted');
select is((select unopened from draws order by n desc limit 1), 0, 'the last box leaves none');
select throws_ok($$select * from public.open_secret_box()$$, '22023', 'NO_SECRET_BOX', 'a box cannot be opened twice');

reset role;
truncate draws;
select ok(
  pg_get_functiondef('public.open_secret_box()'::regprocedure) ~ 'for no key update',
  'opening takes the owner''s lock, so parallel opens cannot miss the gift');
with boxes as (
  insert into public.secret_boxes (owner_id, opened_at, badge_id)
  select pg_temp.uid(3), now(), id from public.badges where slug <> 'root-further'
  returning id, badge_id
)
insert into public.user_badges (user_id, badge_id, box_id) select pg_temp.uid(3), badge_id, id from boxes;
select pg_temp.give(3, 400);
set local role authenticated;
select pg_temp.act_as(3);
select pg_temp.open_until_gift(400);
select is((select count(*) from draws where gift), 1::bigint, 'the gift is earned');
select is((select badge from draws where gift), 'root-further', 'it is earned by the draw that completes the six icons');
select is((select count(*) from draws where badge = 'root-further'), 1::bigint, 'and by the first such draw');
select pg_temp.open_until_gift(30);
reset role;
select is((select count(*) from public.gift_awards where user_id = pg_temp.uid(3)), 1::bigint, 'further boxes never create a second gift');

set local role authenticated;
select pg_temp.act_as(1);
select is((select count(*) from public.profile_badges where user_id = pg_temp.uid(3)), 6::bigint, 'anyone signed in can see a collection');
select results_eq(
  $$select full_name, description from public.latest_gifts where user_id = pg_temp.uid(3)$$,
  $$values ('Box 3', 'Quà bí ẩn từ BTC')$$,
  'the gift is listed with the winner''s name');

reset role;
set local role anon;
select throws_ok($$select * from public.open_secret_box()$$, '42501', null, 'visitors who are not signed in cannot open boxes');
select throws_ok($$select count(*) from public.latest_gifts$$, '42501', null, 'visitors who are not signed in cannot read the gift list');

select * from finish();
rollback;
