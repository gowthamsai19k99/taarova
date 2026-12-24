-- One person pays 2,350 for either one-day plan.
update public.plans set group_prices = (select jsonb_agg(case when (g->>'people')::int = 1 then jsonb_set(g, '{price}', '2350') else g end order by n) from jsonb_array_elements(group_prices) with ordinality x(g, n)) where slug in ('tosh-waterfall-day', 'kasol-chalal-manikaran');
-- Two days for one person is 2,650, so it stays above one day.
update public.plans set group_prices = (select jsonb_agg(case when (g->>'people')::int = 1 then jsonb_set(g, '{price}', '2650') else g end order by n) from jsonb_array_elements(group_prices) with ordinality x(g, n)) where slug = 'kasol-tosh-two-days';
-- Three clips for the Manali trip: bonfire, snow walk, Kasol riverside.
update public.trips set photos = array['img/clip-bonfire-friends.mp4', 'img/clip-snow-walk.mp4', 'img/clip-kasol-riverside.mp4', 'img/stream-cafe.jpg', 'img/manikaran-dusk.jpg', 'img/bonfire-sparks.jpg'] where slug = 'manali-sissu-kasol-six-days';
