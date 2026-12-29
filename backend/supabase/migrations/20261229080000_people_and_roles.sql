create table public.departments (
  id smallint generated always as identity primary key,
  code text not null unique,
  sort_order smallint not null
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null,
  avatar_url text,
  department_id smallint references public.departments (id),
  role text not null default 'user' check (role in ('user', 'admin')),
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

create index profiles_department_id_idx on public.profiles (department_id);

alter table public.departments enable row level security;
alter table public.profiles enable row level security;

revoke all on public.departments, public.profiles from anon, authenticated;
revoke all on sequence public.departments_id_seq from anon, authenticated;
grant all on public.departments, public.profiles to service_role;
grant select on public.departments to authenticated;
grant select (id, full_name, avatar_url, department_id) on public.profiles to authenticated;

create policy "Signed-in users can read departments"
  on public.departments for select to authenticated using (true);

create policy "Signed-in users can read profiles"
  on public.profiles for select to authenticated using (true);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Sunner'
    ),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, email, full_name, avatar_url)
select
  id,
  coalesce(email, ''),
  coalesce(nullif(raw_user_meta_data ->> 'full_name', ''), nullif(raw_user_meta_data ->> 'name', ''), nullif(split_part(coalesce(email, ''), '@', 1), ''), 'Sunner'),
  coalesce(raw_user_meta_data ->> 'avatar_url', raw_user_meta_data ->> 'picture')
from auth.users;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;

create function public.my_profile()
returns setof public.profiles
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.profiles where id = (select auth.uid());
$$;

create function public.touch_last_login()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles set last_login_at = now() where id = (select auth.uid());
$$;

revoke execute on function public.is_admin(), public.my_profile(), public.touch_last_login() from public, anon;
grant execute on function public.is_admin(), public.my_profile(), public.touch_last_login() to authenticated;

insert into public.departments (code, sort_order) values
  ('CTO', 1),
  ('SPD', 2),
  ('FCOV', 3),
  ('CEVC1', 4),
  ('CEVC2', 5),
  ('CEVC3', 6),
  ('CEVC4', 7),
  ('STVC - R&D', 8),
  ('CEVC2 - CySS', 9),
  ('FCOV - LRM', 10),
  ('CEVC2 - System', 11),
  ('OPDC - HRF', 12),
  ('CEVC1 - DSV - UI/UX 1', 13),
  ('CEVC1 - DSV', 14),
  ('CEVEC', 15),
  ('OPDC - HRD - C&C', 16),
  ('STVC', 17),
  ('FCOV - F&A', 18),
  ('CEVC1 - DSV - UI/UX 2', 19),
  ('CEVC1 - AIE', 20),
  ('OPDC - HRF - C&B', 21),
  ('FCOV - GA', 22),
  ('FCOV - ISO', 23),
  ('STVC - EE', 24),
  ('GEU - HUST', 25),
  ('CEVEC - SAPD', 26),
  ('OPDC - HRF - OD', 27),
  ('CEVEC - GSD', 28),
  ('GEU - TM', 29),
  ('STVC - R&D - DTR', 30),
  ('STVC - R&D - DPS', 31),
  ('STVC - R&D - AIR', 32),
  ('STVC - R&D - SDX', 33),
  ('PAO', 34),
  ('GEU', 35),
  ('GEU - DUT', 36),
  ('GEU - UET', 37),
  ('GEU - UIT', 38),
  ('OPDC - HRD - L&D', 39),
  ('OPDC - HRD - TI', 40),
  ('OPDC - HRD - HRBP', 41),
  ('OPDC - HRF - TA', 42),
  ('PAO - PEC', 43),
  ('IAV', 44),
  ('STVC - Infra', 45),
  ('CPV - CGP', 46),
  ('OPDC - HRD', 47),
  ('BDV', 48),
  ('CPV', 49),
  ('PAO - PAO', 50);
