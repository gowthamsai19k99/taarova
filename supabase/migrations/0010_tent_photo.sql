insert into public.gallery (image_url, caption, shape, sort)
select 'img/kedarnath-tent.jpg', 'Our tent near Kedarnath', 'tall', 34
where not exists (select 1 from public.gallery where image_url = 'img/kedarnath-tent.jpg');
