-- What the package cards and trip pages show: more photos, highlights, nights in each place, choices and a regular price.
-- choices holds {group, name, add}. add is the extra per person in rupees, and null means the price comes in the quote.
alter table public.plans
  add column if not exists photos text[] not null default '{}',
  add column if not exists highlights text[] not null default '{}',
  add column if not exists stops text not null default '',
  add column if not exists choices jsonb not null default '[]' check (jsonb_typeof(choices) = 'array'),
  add column if not exists regular_price int check (regular_price >= 0);
alter table public.trips
  add column if not exists photos text[] not null default '{}',
  add column if not exists highlights text[] not null default '{}',
  add column if not exists stops text not null default '',
  add column if not exists choices jsonb not null default '[]' check (jsonb_typeof(choices) = 'array'),
  add column if not exists regular_price int check (regular_price >= 0);
-- Reviews from real travellers: {name, stars, trip, text}.
alter table public.site_settings add column if not exists reviews jsonb not null default '[]' check (jsonb_typeof(reviews) = 'array');
-- Other towns a trip can start from: {group: destination slug, name, add}. add works as in choices.
alter table public.site_settings add column if not exists start_points jsonb not null default '[]' check (jsonb_typeof(start_points) = 'array');
