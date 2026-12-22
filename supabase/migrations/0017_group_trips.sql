-- Group trips with fixed dates. Visitors register for them, and only admins can read who did.
create table public.departures (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name text not null check (char_length(name) between 1 and 120),
  image_url text not null default '',
  destination_slug text not null references public.destinations(slug) on update cascade,
  details text not null default '' check (details = '' or details ~ '^(plan|trip):[a-z0-9-]{2,60}$'),
  starts_on date not null,
  ends_on date not null,
  register_by date not null,
  seats int not null check (seats between 1 and 200),
  booked_direct int not null default 0 check (booked_direct >= 0),
  booked_site int not null default 0 check (booked_site >= 0),
  price int check (price >= 0),
  meet text not null default '' check (char_length(meet) <= 120),
  summary text not null default '' check (char_length(summary) <= 600),
  registration_open boolean not null default true,
  popup boolean not null default true,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  constraint departures_dates check (ends_on >= starts_on and register_by <= starts_on),
  constraint departures_places check (booked_direct + booked_site <= seats)
);
create index departures_destination_idx on public.departures (destination_slug);

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  departure_id uuid not null references public.departures(id),
  name text not null check (char_length(name) between 1 and 100),
  phone text not null check (phone ~ '^[0-9+ ()-]{8,20}$' and char_length(regexp_replace(phone, '[^0-9]', '', 'g')) between 8 and 15),
  people int not null default 1 check (people between 1 and 20),
  notes text not null default '' check (char_length(notes) <= 500),
  status text not null default 'new' check (status in ('new','confirmed','cancelled')),
  created_at timestamptz not null default now()
);
create index registrations_departure_idx on public.registrations (departure_id, created_at);

-- A registration needs an open trip with enough places. The hourly limits slow down spam.
create function private.check_registration() returns trigger
language plpgsql security definer set search_path = '' as $$
declare d public.departures;
begin
  select * into d from public.departures where id = new.departure_id;
  if d.id is null or not d.published or not d.registration_open or d.register_by < (now() at time zone 'Asia/Kolkata')::date then
    raise exception 'Registration is closed';
  end if;
  if new.people > d.seats - d.booked_direct - d.booked_site then
    raise exception 'Not enough places left';
  end if;
  if (select count(*) from public.registrations
      where created_at > now() - interval '1 hour'
        and right(regexp_replace(phone, '[^0-9]', '', 'g'), 10) = right(regexp_replace(new.phone, '[^0-9]', '', 'g'), 10)) >= 5
  or (select count(*) from public.registrations where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Too many registrations right now. Please try again later.';
  end if;
  return new;
end $$;
revoke all on function private.check_registration() from public, anon, authenticated;
create trigger check_registration before insert on public.registrations
  for each row execute function private.check_registration();

-- Only confirmed people count as booked. The row lock stops two confirmations from taking the same place.
create function private.count_registrations() returns trigger
language plpgsql security definer set search_path = '' as $$
declare d uuid := coalesce(new.departure_id, old.departure_id);
begin
  perform 1 from public.departures where id = d for update;
  update public.departures set booked_site = (select coalesce(sum(people), 0) from public.registrations where departure_id = d and status = 'confirmed') where id = d;
  return null;
end $$;
revoke all on function private.count_registrations() from public, anon, authenticated;
create trigger count_registrations after update of status, people or delete on public.registrations
  for each row execute function private.count_registrations();

revoke all on public.departures, public.registrations from anon, authenticated;
grant select on public.departures to anon, authenticated;
grant delete on public.departures to authenticated;
grant insert (slug, name, image_url, destination_slug, details, starts_on, ends_on, register_by, seats, booked_direct, price, meet, summary, registration_open, popup, published) on public.departures to authenticated;
grant update (name, image_url, destination_slug, details, starts_on, ends_on, register_by, seats, booked_direct, price, meet, summary, registration_open, popup, published) on public.departures to authenticated;
grant insert (departure_id, name, phone, people, notes) on public.registrations to anon, authenticated;
grant select, delete on public.registrations to authenticated;
grant update (status, people) on public.registrations to authenticated;

alter table public.departures enable row level security;
alter table public.registrations enable row level security;
create policy "visitors read published" on public.departures for select to anon using (published);
create policy "members read published, admins all" on public.departures for select to authenticated using (published or (select private.is_admin()));
create policy "admins add" on public.departures for insert to authenticated with check ((select private.is_admin()));
create policy "admins edit" on public.departures for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins delete" on public.departures for delete to authenticated using ((select private.is_admin()));
create policy "anyone registers" on public.registrations for insert to anon, authenticated with check (status = 'new');
create policy "admins read registrations" on public.registrations for select to authenticated using ((select private.is_admin()));
create policy "admins update registrations" on public.registrations for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins delete registrations" on public.registrations for delete to authenticated using ((select private.is_admin()));
