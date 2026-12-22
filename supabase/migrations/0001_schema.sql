-- Taarova: tables, access rules and photo storage

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- ---------- people ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 100),
  phone text not null default '' check (char_length(phone) <= 20),
  created_at timestamptz not null default now()
);

-- Who may use the admin area. Rows are added only from the Supabase SQL editor.
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

create function private.new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id,
          left(coalesce(new.raw_user_meta_data->>'full_name', ''), 100),
          left(coalesce(new.raw_user_meta_data->>'phone', ''), 20));
  return new;
end $$;
revoke all on function private.new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.new_user();

-- ---------- website content ----------
create table public.destinations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name text not null check (char_length(name) between 1 and 80),
  tagline text not null default '',
  image_url text not null default '',
  sort int not null default 100,
  published boolean not null default true
);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  destination_slug text not null references public.destinations(slug) on update cascade,
  name text not null check (char_length(name) between 1 and 100),
  summary text not null default '',
  nights int not null check (nights between 0 and 60),
  start_city text not null default '',
  price int check (price >= 0),
  price_unit text not null default 'person' check (price_unit in ('person','couple','group')),
  dates text not null default 'Dates on request',
  months int[] not null default '{}',
  audience text[] not null default '{}',
  tags text[] not null default '{}',
  badge text not null default '',
  image_url text not null default '',
  itinerary jsonb not null default '[]' check (jsonb_typeof(itinerary) = 'array'),
  includes text[] not null default '{}',
  excludes text[] not null default '{}',
  good_to_know text not null default '',
  sort int not null default 100,
  published boolean not null default true,
  updated_at timestamptz not null default now()
);
create index trips_destination_idx on public.trips (destination_slug);

create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  destination_slug text not null references public.destinations(slug) on update cascade,
  name text not null check (char_length(name) between 1 and 100),
  place text not null default '',
  duration text not null default '',
  price int check (price >= 0),
  price_note text not null default '',
  tags text[] not null default '{}',
  image_url text not null default '',
  sort int not null default 100,
  published boolean not null default true
);
create index experiences_destination_idx on public.experiences (destination_slug);

create table public.gallery (
  id uuid primary key default gen_random_uuid(),
  caption text not null default '' check (char_length(caption) <= 120),
  image_url text not null,
  shape text not null default 'square' check (shape in ('square','tall','wide')),
  sort int not null default 100,
  published boolean not null default true
);

create table public.site_settings (
  id int primary key default 1 check (id = 1),
  hero_title text not null default 'The mountains are calling',
  hero_note text not null default '',
  hero_media_url text not null default '',
  hero_poster_url text not null default '',
  whatsapp text not null default '' check (whatsapp ~ '^[0-9]{0,15}$'),
  instagram text not null default '',
  email text not null default '',
  cinema_price int,
  cinema_couple_price int
);

-- ---------- enquiries ----------
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null check (char_length(name) between 1 and 100),
  phone text not null check (phone ~ '^[0-9+ ()-]{8,20}$'),
  item text not null check (char_length(item) between 1 and 120),
  party text not null default '' check (char_length(party) <= 40),
  travellers int not null default 1 check (travellers between 1 and 60),
  travel_month text not null default '' check (char_length(travel_month) <= 20),
  start_city text not null default '' check (char_length(start_city) <= 80),
  notes text not null default '' check (char_length(notes) <= 1000),
  status text not null default 'new' check (status in ('new','quoted','confirmed','completed','cancelled')),
  quoted_price int check (quoted_price >= 0),
  reply text not null default '' check (char_length(reply) <= 1000),
  created_at timestamptz not null default now()
);
create index enquiries_user_idx on public.enquiries (user_id);
create index enquiries_created_idx on public.enquiries (created_at desc);
create index enquiries_phone_idx on public.enquiries (phone, created_at);

-- Slows down form spam: 5 per phone number and 60 overall in an hour.
create function private.limit_enquiries() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.enquiries where phone = new.phone and created_at > now() - interval '1 hour') >= 5
  or (select count(*) from public.enquiries where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Too many enquiries right now. Please try again later.';
  end if;
  return new;
end $$;
revoke all on function private.limit_enquiries() from public, anon, authenticated;
create trigger limit_enquiries before insert on public.enquiries
  for each row execute function private.limit_enquiries();

create function private.touch() returns trigger
language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;
create trigger trips_touch before update on public.trips for each row execute function private.touch();

-- ---------- grants ----------
revoke all on all tables in schema public from anon, authenticated;
grant select on public.destinations, public.trips, public.experiences, public.gallery, public.site_settings to anon, authenticated;
grant insert, update, delete on public.destinations, public.trips, public.experiences, public.gallery to authenticated;
grant update on public.site_settings to authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant select on public.admins to authenticated;
grant insert (user_id, name, phone, item, party, travellers, travel_month, start_city, notes) on public.enquiries to anon, authenticated;
grant select, delete on public.enquiries to authenticated;
grant update (status, quoted_price, reply) on public.enquiries to authenticated;

-- ---------- row level security ----------
alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.destinations enable row level security;
alter table public.trips enable row level security;
alter table public.experiences enable row level security;
alter table public.gallery enable row level security;
alter table public.site_settings enable row level security;
alter table public.enquiries enable row level security;

create policy "read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "see own admin row" on public.admins for select to authenticated using (user_id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['destinations','trips','experiences','gallery'] loop
    execute format('create policy "visitors read published" on public.%I for select to anon using (published)', t);
    execute format('create policy "members read published, admins all" on public.%I for select to authenticated using (published or (select private.is_admin()))', t);
    execute format('create policy "admins add" on public.%I for insert to authenticated with check ((select private.is_admin()))', t);
    execute format('create policy "admins edit" on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    execute format('create policy "admins delete" on public.%I for delete to authenticated using ((select private.is_admin()))', t);
  end loop;
end $$;

create policy "everyone reads settings" on public.site_settings for select to anon, authenticated using (true);
create policy "admins edit settings" on public.site_settings for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "guests send enquiries" on public.enquiries for insert to anon with check (user_id is null);
create policy "members send enquiries" on public.enquiries for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own enquiries, admins all" on public.enquiries for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "admins update enquiries" on public.enquiries for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins delete enquiries" on public.enquiries for delete to authenticated using ((select private.is_admin()));

-- ---------- photo storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 20971520, array['image/jpeg','image/png','image/webp','video/mp4']);

create policy "admins list photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (select private.is_admin()));
create policy "admins upload photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (select private.is_admin()));
create policy "admins replace photos" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (select private.is_admin())) with check (bucket_id = 'photos' and (select private.is_admin()));
create policy "admins delete photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (select private.is_admin()));
