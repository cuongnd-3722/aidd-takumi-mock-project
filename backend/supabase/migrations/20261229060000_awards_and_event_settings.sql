create table public.awards (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sort_order smallint not null unique,
  image_path text not null,
  quantity smallint not null check (quantity > 0),
  prize_primary_vnd integer not null check (prize_primary_vnd > 0),
  prize_secondary_vnd integer check (prize_secondary_vnd > 0)
);

create table public.award_translations (
  slug text not null references public.awards (slug) on delete cascade,
  locale text not null check (locale in ('vi', 'en')),
  name text not null,
  nav_label text not null,
  card_description text not null,
  description text not null,
  unit text not null,
  prize_primary_note text,
  prize_secondary_note text,
  primary key (slug, locale)
);

create table public.event_settings (
  id boolean primary key default true check (id),
  starts_at timestamptz not null,
  venue_vi text not null,
  venue_en text not null
);

alter table public.awards enable row level security;
alter table public.award_translations enable row level security;
alter table public.event_settings enable row level security;

revoke all on public.awards, public.award_translations, public.event_settings from anon, authenticated;
grant select on public.awards, public.award_translations, public.event_settings to authenticated;

create policy "Signed-in users can read awards"
  on public.awards for select to authenticated using (true);

create policy "Signed-in users can read award translations"
  on public.award_translations for select to authenticated using (true);

create policy "Signed-in users can read event settings"
  on public.event_settings for select to authenticated using (true);
