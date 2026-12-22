-- The guide is charged per day for the whole group. Travel from a city is what the customer pays, there and back.
alter table public.site_settings
  add column from_city text not null default '',
  add column city_pickup text not null default '',
  add column city_drop text not null default '',
  add column city_bus_price int check (city_bus_price >= 0),
  add column city_cab_price int check (city_cab_price >= 0),
  add column city_cab_from int not null default 4 check (city_cab_from between 1 and 60),
  add column city_cab_seats int not null default 6 check (city_cab_seats between 1 and 60);
update public.site_settings set guide_price = 1500, from_city = 'Delhi', city_pickup = 'Kashmiri Gate, Delhi', city_drop = 'Kashmiri Gate or Majnu Ka Tilla, Delhi' where id = 1;
