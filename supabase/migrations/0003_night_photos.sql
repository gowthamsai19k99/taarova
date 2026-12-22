-- Real photos for the bonfire and stargazing
update public.experiences set image_url = 'img/bonfire-sparks.jpg' where slug = 'bonfire-night';
update public.experiences set image_url = 'img/night-sky-ridge.jpg' where slug = 'stargazing';
insert into public.gallery (caption, image_url, shape, sort) values
('Sparks from the evening fire', 'img/bonfire-sparks.jpg', 'wide', 35),
('Stars over the ridge', 'img/night-sky-ridge.jpg', 'tall', 65);
update public.gallery set shape = 'tall' where image_url = 'img/neelkanth-sunrise.jpg';
update public.gallery g set sort = v.s from (values ('himachal-snow-peaks',10),('kedarnath-temple',20),('kedarnath-trek',30),('bonfire-sparks',40),('neelkanth-sunrise',50),('mountain-homestay',60),('night-sky-ridge',70),('uttarakhand-valley',80),('dhari-devi-temple',90),('badrinath-night',100),('kedarnath-trishul',110)) v(n,s)
where g.image_url = 'img/'||v.n||'.jpg';
