-- The homepage gives each place its own section, and experiences get a short text of their own.
alter table public.destinations add column if not exists about text not null default '';
alter table public.destinations add column if not exists activities text[] not null default '{}';
alter table public.plans add column if not exists pick boolean not null default false;
alter table public.experiences add column if not exists summary text not null default '';
update public.destinations set about = 'Riverside cafés, forest walks and a village that faces the snow. It suits a small budget, and two days are enough to see both sides of the valley. If this is your first trip with us, go here.', activities = array['Café hopping in Kasol','Manikaran hot springs','Chalal village walk','Tosh village and waterfall','Kutla trek','Camping at Kutla','Pahadi cooking','Bonfire night','Film night','Live music'] where slug = 'kasol-tosh';
update public.destinations set about = 'Bigger mountains, longer drives and more for the whole family: old temples, snow, paragliding, and the road through the Atal Tunnel to Sissu.', activities = array['Hadimba Temple','Old Manali cafés','Solang Valley','Atal Tunnel and Sissu','Jogini waterfall','Snow walk','Paragliding','Stargazing','Bonfire night','Film night'] where slug = 'manali';
update public.plans set pick = true where slug in ('kasol-tosh-two-days', 'kutla-camping', 'tosh-waterfall-day', 'kasol-cafe-day', 'kasol-chalal-manikaran', 'manali-temples-town', 'atal-tunnel-sissu', 'jogini-waterfall', 'old-manali-cafe-day', 'manali-family-solang');
update public.experiences set summary = 'Blankets, hot chocolate, popcorn and a big screen in the mountains.' where slug = 'cinema-under-the-stars';
update public.experiences set summary = 'Sit close, warm your hands and stay up talking. We bring the wood and look after the fire.' where slug = 'bonfire-night';
update public.experiences set summary = 'Local musicians play for your group, by the fire or indoors.' where slug = 'live-music-night';
update public.experiences set summary = 'Walk a little way from the lights and look up. It needs a clear night, so we pick the evening with you.' where slug = 'stargazing';
update public.experiences set summary = 'Help cook a mountain dinner over the fire in Tosh, then sit down and eat it together.' where slug = 'pahadi-cooking';
update public.experiences set destination_slug = 'manali', place = 'Manali and Kasol' where slug = 'stargazing';
update public.experiences set image_url = 'img/clip-camp-cooking.mp4', place = 'Tosh' where slug = 'pahadi-cooking';
update public.trips set image_url = 'img/himalayan-bike.jpg', summary = 'Eight days over the high passes to Leh, Nubra and Pangong in a shared SUV. Would you rather ride? Ask us for a bike.' where slug = 'ladakh-road-trip';
update public.trips set image_url = 'img/kedarnath-temple.jpg' where slug = 'kedarnath-badrinath-yatra';
-- Jibhi is hidden, not deleted. The owner can show it again in admin.
update public.trips set published = false where slug = 'jibhi-weekend';
update public.destinations set published = false where slug = 'jibhi';
update public.plans set image_url = 'img/himachal-snow-peaks.jpg' where slug = 'kasol-tosh-two-days';
