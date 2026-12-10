-- GovEats Seoul schema (idempotent: safe to run repeatedly in the Supabase SQL Editor)

-- ─── Tables ───────────────────────────────────────────────────────────────

create table if not exists public.gov_eats_restaurants (
  id text primary key,
  slug text unique not null,
  name_en text not null,
  name_ko text not null,
  district text not null,
  district_label text not null,
  address_en text,
  address_ko text,
  category text,
  tagline_en text,
  story_en text,
  top_agency_en text,
  top_agency_ko text,
  receipt_count int not null default 0,
  total_spent_krw bigint not null default 0,
  avg_spend_per_person_krw int not null default 0,
  checkins_count int not null default 0,
  spicy_level int not null default 0 check (spicy_level between 0 and 3),
  solo_friendly bool not null default true,
  english_menu bool not null default false,
  card_accepted bool not null default true,
  reservation_needed bool not null default false,
  tourist_trap_score int not null default 1 check (tourist_trap_score between 1 and 10),
  price_tier int not null default 1 check (price_tier between 1 and 3),
  lat double precision,
  lng double precision,
  map_x double precision,
  map_y double precision,
  naver_map_url text,
  google_map_url text,
  signature_menus jsonb not null default '[]'::jsonb,
  order_phrase_ko text,
  order_phrase_romanized text,
  order_phrase_en text,
  pro_tip_en text,
  created_at timestamptz not null default now()
);

create table if not exists public.gov_eats_expenses (
  id text primary key,
  restaurant_id text not null references public.gov_eats_restaurants(id) on delete cascade,
  agency_en text not null,
  agency_ko text not null,
  department_en text,
  spent_at date not null,
  amount_krw int not null,
  headcount int not null default 1,
  purpose_en text,
  purpose_ko text
);

create table if not exists public.gov_eats_reviews (
  id uuid primary key default gen_random_uuid(),
  restaurant_id text not null references public.gov_eats_restaurants(id) on delete cascade,
  author_name text not null,
  country_code text not null,
  rating int not null check (rating between 1 and 5),
  ordered_dish text,
  comment text not null,
  created_at timestamptz not null default now()
);

create index if not exists gov_eats_expenses_restaurant_idx on public.gov_eats_expenses (restaurant_id, spent_at desc);
create index if not exists gov_eats_reviews_restaurant_idx on public.gov_eats_reviews (restaurant_id, created_at desc);

-- ─── Row Level Security ───────────────────────────────────────────────────

alter table public.gov_eats_restaurants enable row level security;
alter table public.gov_eats_expenses enable row level security;
alter table public.gov_eats_reviews enable row level security;

drop policy if exists "gov_eats_restaurants_public_read" on public.gov_eats_restaurants;
create policy "gov_eats_restaurants_public_read" on public.gov_eats_restaurants
  for select to anon, authenticated using (true);

drop policy if exists "gov_eats_expenses_public_read" on public.gov_eats_expenses;
create policy "gov_eats_expenses_public_read" on public.gov_eats_expenses
  for select to anon, authenticated using (true);

drop policy if exists "gov_eats_reviews_public_read" on public.gov_eats_reviews;
create policy "gov_eats_reviews_public_read" on public.gov_eats_reviews
  for select to anon, authenticated using (true);

drop policy if exists "gov_eats_reviews_public_insert" on public.gov_eats_reviews;
create policy "gov_eats_reviews_public_insert" on public.gov_eats_reviews
  for insert to anon, authenticated
  with check (
    rating between 1 and 5
    and char_length(author_name) between 1 and 40
    and char_length(country_code) between 2 and 3
    and char_length(comment) between 1 and 500
    and coalesce(char_length(ordered_dish), 0) <= 80
  );

grant usage on schema public to anon, authenticated;
grant select on public.gov_eats_restaurants, public.gov_eats_expenses, public.gov_eats_reviews to anon, authenticated;
grant insert on public.gov_eats_reviews to anon, authenticated;

-- ─── Check-in RPC (bypasses RLS so anon can only increment, never edit rows) ──

create or replace function public.gov_eats_increment_checkin(p_restaurant_id text)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count int;
begin
  update public.gov_eats_restaurants
     set checkins_count = checkins_count + 1
   where id = p_restaurant_id
  returning checkins_count into new_count;
  return new_count;
end;
$$;

revoke all on function public.gov_eats_increment_checkin(text) from public;
grant execute on function public.gov_eats_increment_checkin(text) to anon, authenticated, service_role;

-- ─── Realtime ─────────────────────────────────────────────────────────────

do $$
begin
  alter publication supabase_realtime add table public.gov_eats_reviews;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.gov_eats_restaurants;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
