-- Local-only sample people. They have no usable password until `npm run dev-user` sets one.
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, confirmation_token, recovery_token, email_change, email_change_token_new, raw_app_meta_data, raw_user_meta_data, created_at, updated_at) values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner01@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Nguyễn Minh Anh"}', now(), now()),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner02@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Trần Quốc Bảo"}', now(), now()),
  ('10000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner03@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Lê Thu Hà"}', now(), now()),
  ('10000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner04@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Phạm Đức Huy"}', now(), now()),
  ('10000000-0000-4000-8000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner05@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Hoàng Lan Chi"}', now(), now()),
  ('10000000-0000-4000-8000-000000000006', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner06@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Vũ Thành Long"}', now(), now()),
  ('10000000-0000-4000-8000-000000000007', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner07@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Đặng Ngọc Mai"}', now(), now()),
  ('10000000-0000-4000-8000-000000000008', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner08@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Bùi Gia Khánh"}', now(), now()),
  ('10000000-0000-4000-8000-000000000009', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner09@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Đỗ Hải Yến"}', now(), now()),
  ('10000000-0000-4000-8000-000000000010', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner10@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Ngô Tuấn Kiệt"}', now(), now()),
  ('10000000-0000-4000-8000-000000000011', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner11@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Dương Thuỳ Linh"}', now(), now()),
  ('10000000-0000-4000-8000-000000000012', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner12@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Lý Hoàng Nam"}', now(), now()),
  ('10000000-0000-4000-8000-000000000013', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner13@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Trịnh Phương Thảo"}', now(), now()),
  ('10000000-0000-4000-8000-000000000014', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner14@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Mai Xuân Trường"}', now(), now()),
  ('10000000-0000-4000-8000-000000000015', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner15@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Đinh Khánh Vy"}', now(), now()),
  ('10000000-0000-4000-8000-000000000016', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner16@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Phan Văn Sơn"}', now(), now()),
  ('10000000-0000-4000-8000-000000000017', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner17@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Hồ Bảo Ngọc"}', now(), now()),
  ('10000000-0000-4000-8000-000000000018', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner18@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Tạ Quang Vinh"}', now(), now()),
  ('10000000-0000-4000-8000-000000000019', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner19@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Cao Thị Hương"}', now(), now()),
  ('10000000-0000-4000-8000-000000000020', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner20@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Lương Đình Phúc"}', now(), now()),
  ('10000000-0000-4000-8000-000000000021', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner21@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Võ Minh Châu"}', now(), now()),
  ('10000000-0000-4000-8000-000000000022', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner22@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Châu Nhật Tân"}', now(), now()),
  ('10000000-0000-4000-8000-000000000023', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner23@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Kiều Diễm My"}', now(), now()),
  ('10000000-0000-4000-8000-000000000024', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner24@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Tô Hữu Đạt"}', now(), now()),
  ('10000000-0000-4000-8000-000000000025', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner25@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Quách Thanh Tâm"}', now(), now()),
  ('10000000-0000-4000-8000-000000000026', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner26@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Lâm Gia Hân"}', now(), now()),
  ('10000000-0000-4000-8000-000000000027', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner27@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Thái Anh Tuấn"}', now(), now()),
  ('10000000-0000-4000-8000-000000000028', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner28@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"La Bích Phượng"}', now(), now()),
  ('10000000-0000-4000-8000-000000000029', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner29@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Doãn Trung Hiếu"}', now(), now()),
  ('10000000-0000-4000-8000-000000000030', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sunner30@example.com', '', now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Từ Mỹ Duyên"}', now(), now());

update public.profiles p
set department_id = d.id
from (values
  ('10000000-0000-4000-8000-000000000001', 'CEVC1'),
  ('10000000-0000-4000-8000-000000000002', 'CEVC1'),
  ('10000000-0000-4000-8000-000000000003', 'CEVC1 - DSV'),
  ('10000000-0000-4000-8000-000000000004', 'CEVC2'),
  ('10000000-0000-4000-8000-000000000005', 'CEVC2'),
  ('10000000-0000-4000-8000-000000000006', 'CEVC2 - System'),
  ('10000000-0000-4000-8000-000000000007', 'CEVC3'),
  ('10000000-0000-4000-8000-000000000008', 'CEVC3'),
  ('10000000-0000-4000-8000-000000000009', 'CEVC4'),
  ('10000000-0000-4000-8000-000000000010', 'CEVC4'),
  ('10000000-0000-4000-8000-000000000011', 'OPDC - HRD - C&C'),
  ('10000000-0000-4000-8000-000000000012', 'OPDC - HRD - C&C'),
  ('10000000-0000-4000-8000-000000000013', 'OPDC - HRF'),
  ('10000000-0000-4000-8000-000000000014', 'STVC - R&D'),
  ('10000000-0000-4000-8000-000000000015', 'STVC - R&D'),
  ('10000000-0000-4000-8000-000000000016', 'STVC - Infra'),
  ('10000000-0000-4000-8000-000000000017', 'FCOV - F&A'),
  ('10000000-0000-4000-8000-000000000018', 'FCOV - GA'),
  ('10000000-0000-4000-8000-000000000019', 'GEU - HUST'),
  ('10000000-0000-4000-8000-000000000020', 'GEU - UET'),
  ('10000000-0000-4000-8000-000000000021', 'CEVEC'),
  ('10000000-0000-4000-8000-000000000022', 'CEVEC - GSD'),
  ('10000000-0000-4000-8000-000000000023', 'PAO'),
  ('10000000-0000-4000-8000-000000000024', 'PAO - PEC'),
  ('10000000-0000-4000-8000-000000000025', 'CPV'),
  ('10000000-0000-4000-8000-000000000026', 'BDV'),
  ('10000000-0000-4000-8000-000000000027', 'IAV'),
  ('10000000-0000-4000-8000-000000000028', 'SPD'),
  ('10000000-0000-4000-8000-000000000029', 'CTO'),
  ('10000000-0000-4000-8000-000000000030', 'CEVC1 - AIE')
) as s (id, code)
join public.departments d on d.code = s.code
where p.id = s.id::uuid;

update public.profiles set role = 'admin' where id = '10000000-0000-4000-8000-000000000001';

insert into public.campaigns (name, starts_at, ends_at)
values ('Ngày x2 tim', '2025-12-20 00:00+07', '2025-12-21 00:00+07');

with sample as (
  select
    i,
    ('10000000-0000-4000-8000-' || lpad(((i * 7) % 30 + 1)::text, 12, '0'))::uuid as sender_id,
    case when i % 3 = 0 then 3 else (i * 11 + 3) % 30 + 1 end as recipient_no
  from generate_series(1, 80) i
)
insert into public.kudos (id, sender_id, recipient_id, title, body_html, body_text, is_anonymous, anonymous_nickname, status, created_at, updated_at)
select
  ('20000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid,
  sender_id,
  r.recipient_id,
  (array['IDOL GIỚI TRẺ', 'NGƯỜI TRUYỀN LỬA', 'CHIẾN BINH DEADLINE', 'ĐỒNG ĐỘI TUYỆT VỜI', 'BẬC THẦY GỠ RỐI'])[i % 5 + 1],
  '<p>' || b.body || '</p>',
  b.body,
  i % 7 = 0,
  case when i % 7 = 0 then (array['Doraemon', 'Anh Hùng Xạ Điêu', 'Người Bí Ẩn'])[(i / 7) % 3 + 1] end,
  case when i % 26 = 0 then 'spam' else 'public' end,
  now() - i * interval '5 hours',
  now() - i * interval '5 hours'
from sample
cross join lateral (
  select ('10000000-0000-4000-8000-' || lpad(
    (case when recipient_no = (i * 7) % 30 + 1 then recipient_no % 30 + 1 else recipient_no end)::text, 12, '0'))::uuid as recipient_id
) r
cross join lateral (
  select (array[
    'Cảm ơn bạn đã luôn hỗ trợ cả team trong suốt dự án vừa qua. Nhờ có bạn mà mọi việc trôi chảy hơn rất nhiều!',
    'Bạn đã không ngại khó, ở lại cùng mọi người xử lý sự cố đến tận khuya. Thật sự rất trân trọng tinh thần ấy.',
    'Một năm làm việc cùng bạn là một năm mình học được rất nhiều điều. Chúc bạn luôn giữ được ngọn lửa nhiệt huyết.',
    'Cảm ơn vì những buổi review tận tâm và những góp ý thẳng thắn. Bạn giúp mình tiến bộ từng ngày.'
  ])[i % 4 + 1] as body
) b;

insert into public.kudo_hashtags (kudo_id, hashtag_id)
select distinct k.id, t.id
from public.kudos k
cross join lateral (select right(k.id::text, 12)::int as i) n
join public.hashtags t on t.sort_order in (n.i % 13 + 1, (n.i * 3) % 13 + 1, (n.i * 5 + 2) % 13 + 1);

insert into public.hearts (kudo_id, user_id, weight)
select k.id, p.id, 1
from public.kudos k
cross join lateral (select right(k.id::text, 12)::int as i) n
join public.profiles p on p.id <> k.sender_id and p.email like 'sunner%@example.com'
where abs(hashtext(n.i || '-' || p.email)) % 100 < (n.i % 17) * 3;

select public.grant_secret_boxes(id) from public.profiles;
