-- Real photos and short clips from the Kasol, Tosh and Kutla side.
alter table public.plans add column if not exists video_url text not null default '';
update public.plans set image_url = 'img/manikaran-dusk.jpg', video_url = '' where slug = 'kasol-chalal-manikaran';
update public.plans set image_url = 'img/clip-kasol-river.jpg', video_url = 'img/clip-kasol-river.mp4' where slug = 'kasol-cafe-day';
update public.plans set image_url = 'img/stream-cafe.jpg', video_url = 'img/clip-stream-bridge.mp4' where slug = 'tosh-waterfall-day';
update public.plans set image_url = 'img/tosh-cafe-view.jpg', video_url = '' where slug = 'kasol-tosh-two-days';
update public.plans set image_url = 'img/kutla-trail-rock.jpg', video_url = 'img/clip-forest-trail.mp4' where slug = 'kutla-trek';
update public.experiences set image_url = 'img/clip-camp-cooking.jpg' where slug = 'pahadi-cooking';
update public.experiences set image_url = 'img/clip-stream-bridge.jpg' where slug = 'village-walk';
insert into public.gallery (id, caption, image_url, shape, sort) values
('f0e42eef-acca-4271-9f7a-e5b9f22837a4', 'This way to Kutla', 'img/kutla-trail-rock.jpg', 'tall', 12),
('99b12f65-f9ab-4ed0-a9a3-d6c64dc6e3dc', 'Lunch above the valley in Tosh', 'img/tosh-cafe-view.jpg', 'tall', 14),
('15a783e7-01fa-483c-95f0-e7c237b2dfc4', 'Manikaran at dusk', 'img/manikaran-dusk.jpg', 'square', 16),
('67502f20-cd13-49dc-9256-62bc35f67843', 'A café over the stream', 'img/stream-cafe.jpg', 'square', 22),
('fa579277-ce26-4614-8524-d614a16c0b1f', 'By the river in the forest', 'img/forest-river-rocks.jpg', 'square', 32),
('55db5b58-652a-4c4a-8aa0-aff0dedebb1d', 'Café fries in the sun', 'img/cafe-fries.jpg', 'square', 42),
('0815f874-b1af-4f2e-ad9f-9888bfc2c0ee', 'On the forest trail', 'img/clip-forest-trail.mp4', 'tall', 201),
('fc29cd13-7237-415f-ac99-f8aabc329e6c', 'Crossing the stream', 'img/clip-stream-bridge.mp4', 'tall', 202),
('e95d766c-382e-4272-ade7-cd727bc1cfd9', 'Camping at Kutla', 'img/clip-kutla-camp.mp4', 'tall', 203),
('db2e4b13-2149-49af-a814-1508dd989330', 'Dinner cooked at camp', 'img/clip-camp-cooking.mp4', 'tall', 204),
('b405b7d6-5f1d-4e4b-beac-dabc1000f854', 'A riverside café', 'img/clip-kasol-river.mp4', 'tall', 205),
('892cda05-19d4-48f6-ac9a-b7842910dce6', 'River through the pines', 'img/clip-forest-river.mp4', 'tall', 206)
on conflict (id) do nothing;
