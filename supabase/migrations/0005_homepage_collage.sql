-- Lets the owner choose which gallery photos appear in the homepage collage.
alter table public.gallery add column if not exists cover smallint check (cover between 1 and 6);
update public.gallery g set cover = v.c from (values ('kedarnath-temple', 1), ('neelkanth-sunrise', 2), ('uttarakhand-valley', 3), ('mountain-homestay', 5), ('dhari-devi-temple', 6)) v(n, c) where g.image_url = 'img/' || v.n || '.jpg';
update public.site_settings set hero_title = 'You pick the mountain. We plan the rest.', hero_note = 'Group and private trips in Himachal, Uttarakhand and Ladakh, with drivers and stays we know ourselves.' where hero_title = 'The mountains are calling';
