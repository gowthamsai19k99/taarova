-- Traveller accounts: saved trips, private group details, reviews, a packing list and trip reminders.

-- ---------- about the traveller ----------
alter table public.profiles
  add column food text not null default '' check (char_length(food) <= 200),
  add column emergency_name text not null default '' check (char_length(emergency_name) <= 100),
  add column emergency_phone text not null default '' check (char_length(emergency_phone) <= 20),
  add column likes text[] not null default '{}' check (cardinality(likes) <= 10),
  add column packed text[] not null default '{}' check (cardinality(packed) <= 80 and char_length(array_to_string(packed, '')) <= 8000),
  add column offers_ok boolean not null default false,
  add column offers_at timestamptz;
grant update (food, emergency_name, emergency_phone, likes, packed, offers_ok) on public.profiles to authenticated;
drop policy "read own profile" on public.profiles;
create policy "own profile, admins all" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
drop policy "edit own profile" on public.profiles;
create policy "edit own profile, admins all" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin())) with check (id = (select auth.uid()) or (select private.is_admin()));

-- Keeps the time someone said yes or no to offers.
create function private.offers_time() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.offers_ok is distinct from old.offers_ok then new.offers_at := now(); end if;
  return new;
end $$;
revoke all on function private.offers_time() from public, anon, authenticated;
create trigger offers_time before update on public.profiles for each row execute function private.offers_time();

create or replace function private.new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare yes boolean := coalesce(new.raw_user_meta_data->>'offers_ok', '') = 'true';
begin
  insert into public.profiles (id, full_name, phone, offers_ok, offers_at)
  values (new.id,
          left(coalesce(new.raw_user_meta_data->>'full_name', ''), 100),
          left(coalesce(new.raw_user_meta_data->>'phone', ''), 20),
          yes, case when yes then now() end);
  return new;
end $$;

-- ---------- saved trips ----------
create table public.saved_trips (
  user_id uuid not null references auth.users(id) on delete cascade,
  trip text not null check (trip ~ '^(plan|trip):[a-z0-9-]{1,80}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, trip)
);
revoke all on public.saved_trips from anon, authenticated;
grant select, delete on public.saved_trips to authenticated;
grant insert (user_id, trip) on public.saved_trips to authenticated;
alter table public.saved_trips enable row level security;
create policy "own saved trips, admins all" on public.saved_trips for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "save a trip" on public.saved_trips for insert to authenticated with check (user_id = (select auth.uid()));
create policy "remove a saved trip" on public.saved_trips for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- private trips ----------
alter table public.enquiries
  add column starts_on date,
  add column group_url text not null default '' check (group_url ~ '^(https://chat\.whatsapp\.com/[A-Za-z0-9?=&_-]{5,200})?$');
grant update (starts_on, group_url) on public.enquiries to authenticated;

-- ---------- group trips ----------
alter table public.registrations add column user_id uuid references auth.users(id) on delete set null;
create index registrations_user_idx on public.registrations (user_id);
grant insert (user_id) on public.registrations to anon, authenticated;
drop policy "anyone registers" on public.registrations;
create policy "guests register" on public.registrations for insert to anon with check (status = 'new' and user_id is null);
create policy "members register" on public.registrations for insert to authenticated with check (status = 'new' and (user_id is null or user_id = (select auth.uid())));
drop policy "admins read registrations" on public.registrations;
create policy "own registrations, admins all" on public.registrations for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));

-- The WhatsApp group link and meeting details. Only confirmed people can read them, so they are not in departures.
create table public.group_info (
  departure_id uuid primary key references public.departures(id) on delete cascade,
  group_url text not null default '' check (group_url ~ '^(https://chat\.whatsapp\.com/[A-Za-z0-9?=&_-]{5,200})?$'),
  note text not null default '' check (char_length(note) <= 1000)
);
revoke all on public.group_info from anon, authenticated;
grant select, insert, update, delete on public.group_info to authenticated;
alter table public.group_info enable row level security;
create policy "confirmed people read, admins all" on public.group_info for select to authenticated
  using ((select private.is_admin()) or exists (select 1 from public.registrations r where r.departure_id = group_info.departure_id and r.user_id = (select auth.uid()) and r.status = 'confirmed'));
create policy "admins add" on public.group_info for insert to authenticated with check ((select private.is_admin()));
create policy "admins edit" on public.group_info for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins delete" on public.group_info for delete to authenticated using ((select private.is_admin()));

-- ---------- reviews ----------
-- One review for each finished trip. Nothing is public until an admin adds it to the website.
create table public.trip_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_id uuid not null unique,
  trip text not null default '',
  name text not null check (char_length(name) between 1 and 60),
  stars int not null check (stars between 1 and 5),
  text text not null check (char_length(text) between 10 and 1000),
  status text not null default 'new' check (status in ('new','shown','hidden')),
  created_at timestamptz not null default now()
);
create index trip_reviews_user_idx on public.trip_reviews (user_id);
create function private.check_review() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select e.item into new.trip from public.enquiries e where e.id = new.source_id and e.user_id = new.user_id and e.status = 'completed';
  if new.trip is null then
    select d.name into new.trip from public.registrations r join public.departures d on d.id = r.departure_id
    where r.id = new.source_id and r.user_id = new.user_id and r.status = 'confirmed' and d.ends_on < (now() at time zone 'Asia/Kolkata')::date;
  end if;
  if new.trip is null then raise exception 'You can review a trip after you finish it'; end if;
  return new;
end $$;
revoke all on function private.check_review() from public, anon, authenticated;
create trigger check_review before insert on public.trip_reviews for each row execute function private.check_review();
revoke all on public.trip_reviews from anon, authenticated;
grant select, delete on public.trip_reviews to authenticated;
grant insert (user_id, source_id, name, stars, text) on public.trip_reviews to authenticated;
grant update (status) on public.trip_reviews to authenticated;
alter table public.trip_reviews enable row level security;
create policy "own reviews, admins all" on public.trip_reviews for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "review own trip" on public.trip_reviews for insert to authenticated with check (user_id = (select auth.uid()) and status = 'new');
create policy "admins edit" on public.trip_reviews for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins delete" on public.trip_reviews for delete to authenticated using ((select private.is_admin()));

-- ---------- reminders ----------
-- What was opened in WhatsApp and when, so nobody is messaged too often. Admins only.
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  enquiry_id uuid references public.enquiries(id) on delete cascade,
  kind text not null check (kind in ('saved','seats','closing','quote')),
  created_at timestamptz not null default now(),
  check (user_id is not null or enquiry_id is not null)
);
create index reminders_user_idx on public.reminders (user_id);
create index reminders_enquiry_idx on public.reminders (enquiry_id);
create table public.reminder_texts (
  kind text primary key check (kind in ('saved','seats','closing','quote')),
  body text not null check (char_length(body) between 1 and 1000)
);
revoke all on public.reminders, public.reminder_texts from anon, authenticated;
grant select, insert, update, delete on public.reminders, public.reminder_texts to authenticated;
alter table public.reminders enable row level security;
alter table public.reminder_texts enable row level security;
create policy "admins only" on public.reminders for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins only" on public.reminder_texts for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------- one WhatsApp community for every traveller ----------
alter table public.site_settings add column community_url text not null default ''
  check (community_url ~ '^(https://(chat\.whatsapp\.com|(www\.)?whatsapp\.com/channel)/[A-Za-z0-9?=&_-]{5,200})?$');
