alter table public.site_settings add column opening_url text not null default '';
alter table public.site_settings add column opening_tall_url text not null default '';
update public.site_settings set opening_url = 'img/opening-wide.mp4', opening_tall_url = 'img/opening-tall.mp4' where id = 1;
