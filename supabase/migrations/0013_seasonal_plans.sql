-- Seasonal treks show their details but can't be booked until the owner opens them in admin.
alter table public.plans add column if not exists bookable boolean not null default true;
update public.plans set bookable = false where slug in ('sar-pass-trek', 'kheerganga-day-trek');
-- An extra can cost one price for the whole group, like a bonfire.
alter table public.experiences add column if not exists price_unit text not null default 'person' check (price_unit in ('person', 'group'));
update public.experiences set price = 900, price_unit = 'group' where slug = 'bonfire-night';
