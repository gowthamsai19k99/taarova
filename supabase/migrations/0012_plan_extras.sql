-- Extras a visitor can tick on a day plan. Each plan lists the experiences it offers.
alter table public.plans add column if not exists extras text[] not null default '{}';
update public.experiences set name = 'Bonfire night', place = 'Kasol, Tosh and Manali' where slug = 'bonfire-night';
insert into public.experiences (slug, destination_slug, name, place, duration, price, price_note, tags, image_url, sort) values
('live-music-night', 'kasol-tosh', 'Live music night', 'Kasol, Tosh and Manali', '2 to 3 hours, evening', null, 'Price on request', array['night','group']::text[], '', 25)
on conflict (slug) do nothing;
insert into public.experiences (slug, destination_slug, name, place, duration, price, price_note, tags, image_url, sort) values
('kutla-day-walk', 'kasol-tosh', 'Kutla trek', 'From Tosh', 'Adds 1 day, April to November', null, 'Price on request', array['adventure']::text[], 'img/kutla-trail-rock.jpg', 95)
on conflict (slug) do nothing;
insert into public.plans (slug, destination_slug, days, name, likes, level, walk, season, summary, steps, includes, good_to_know, price, image_url, sort, video_url, extras) values
('sar-pass-trek', 'kasol-tosh', 5, 'Sar Pass trek', array['hiker','friends','solo']::text[], 'hard', 'Several hours uphill most days, up to about 4,200 m', 'May, June, September and October', 'Five days on foot from Kasol, through forest and high meadows and over a snowy pass.', '[{"title": "Day 1", "text": "Meet in Kasol, check your gear and walk up through the forest to Grahan village."}, {"title": "Day 2", "text": "Climb from Grahan to the meadow camp at Min Thach."}, {"title": "Day 3", "text": "A short, steep climb to the high camp at Nagaru. Rest early for the pass."}, {"title": "Day 4", "text": "Start before sunrise, cross Sar Pass and come down to the camp at Biskeri."}, {"title": "Day 5", "text": "Walk down to Barshaini, then take the cab back to Kasol."}]'::jsonb, array['A local trek guide for all five days','Tents, sleeping bags and mats','Cab from Barshaini back to Kasol','Itinerary and packing list on WhatsApp','Food, as listed in your quote']::text[], 'This is a high, cold trek for fit walkers. We check permits, weather and snow before you pay, and the guide may change the route or turn back. Tell us about any health condition first.', null, '', 65, '', array['cinema-under-the-stars','bonfire-night','live-music-night']::text[])
on conflict (slug) do nothing;
update public.plans p set extras = string_to_array(v.e, ' ') from (values
('kasol-chalal-manikaran', 'cinema-under-the-stars bonfire-night live-music-night'),
('kasol-cafe-day', 'cinema-under-the-stars bonfire-night live-music-night'),
('tosh-waterfall-day', 'bonfire-night live-music-night pahadi-cooking'),
('kasol-tosh-two-days', 'cinema-under-the-stars bonfire-night live-music-night pahadi-cooking kutla-day-walk village-walk'),
('kutla-trek', 'bonfire-night live-music-night pahadi-cooking village-walk'),
('kutla-camping', 'pahadi-cooking village-walk'),
('kheerganga-day-trek', 'bonfire-night live-music-night village-walk'),
('sar-pass-trek', 'cinema-under-the-stars bonfire-night live-music-night'),
('manali-temples-town', 'cinema-under-the-stars bonfire-night live-music-night stargazing paragliding'),
('atal-tunnel-sissu', 'cinema-under-the-stars bonfire-night live-music-night stargazing'),
('jogini-waterfall', 'cinema-under-the-stars bonfire-night cafe-trail paragliding'),
('old-manali-cafe-day', 'cinema-under-the-stars bonfire-night live-music-night paragliding'),
('manali-family-solang', 'cinema-under-the-stars bonfire-night stargazing snow-walk paragliding'),
('sissu-solang-two-days', 'cinema-under-the-stars bonfire-night live-music-night stargazing snow-walk paragliding'),
('lamadugh-trek', 'bonfire-night cafe-trail paragliding')) v(s, e) where p.slug = v.s;
