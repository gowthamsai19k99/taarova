-- One trip can be shown big on the homepage. It is ticked in admin.
alter table public.trips add column if not exists featured boolean not null default false;

insert into public.trips (slug, destination_slug, name, summary, nights, start_city, end_city, price, price_unit, dates, months, audience, tags, badge, image_url, itinerary, includes, excludes, good_to_know, sort, group_prices, packing, stops, photos, highlights, choices, featured)
values ('manali-sissu-kasol-six-days',
  'manali',
  'Manali, Sissu and Kasol in six days',
  'Old temples, snow at Solang, the Atal Tunnel to Sissu, then riverside cafés and a bonfire in Kasol. Start from Delhi or Hyderabad.',
  5,
  'Delhi',
  'Delhi',
  10999,
  'person',
  'December to March, dates on request',
  '{12,1,2,3}',
  array['solo','friends','couple','family']::text[],
  array['group','snow','night']::text[],
  'Winter',
  'img/tosh-stay-lake.jpg',
  '[{"title": "Leave Delhi in the evening", "text": "Meet us at Kashmiri Gate, Delhi, and travel through the night to Manali.", "drive": "About 530 km, 12 to 14 hours", "stay": "Overnight bus"}, {"title": "Hadimba Temple and Old Manali", "text": "Check in and rest. Then Hadimba Temple and its cedar forest, the temple and hot springs at Vashisht, the lanes of Old Manali and an evening on Mall Road.", "drive": "Short drives around town", "stay": "Manali", "meals": "Dinner"}, {"title": "Solang Valley, Atal Tunnel and Sissu", "text": "Snow time at Solang Valley, then through the Atal Tunnel to Sissu for the lake and the waterfall view. Back to Manali for the night.", "drive": "About 80 km there and back", "stay": "Manali", "meals": "Breakfast and dinner"}, {"title": "Down the valley to Kasol", "text": "Drive through Kullu along the Beas, then up the Parvati Valley to Kasol. Cafés by the river, the market street, and a bonfire at night.", "drive": "About 75 km, 3 hours", "stay": "Kasol", "meals": "Breakfast and dinner"}, {"title": "Manikaran and Chalal, then the night bus", "text": "Visit the gurudwara, the temple and the hot springs at Manikaran, and walk through the pines to Chalal. Board the bus to Delhi in the evening.", "drive": "Overnight to Delhi", "stay": "Overnight bus", "meals": "Breakfast"}, {"title": "Reach Delhi", "text": "We drop you at Kashmiri Gate or Majnu Ka Tilla in the morning. Leave some spare time before an onward train or flight, because mountain roads can be slow."}]'::jsonb,
  array['Overnight bus from Delhi and back','2 nights in Manali and 1 night in Kasol, with a room for every 2 people','3 breakfasts and 3 dinners','Cab for all the sightseeing in the plan','A bonfire night in Kasol','Itinerary and instructions on WhatsApp']::text[],
  array['Travel to Delhi and back, unless you start from Hyderabad','Lunch and café bills','Ropeway, paragliding, rafting, snow rides and other paid activities','Snow clothes and entry tickets','A 4x4 vehicle, if snow makes it necessary','5% GST']::text[],
  'Snow depends on the weather, and heavy snow can close the road to Solang, the Atal Tunnel or Sissu. If it does, we go to Naggar instead. The Hyderabad price adds a sleeper train to Delhi and back, about one more day each way. If you want to fly, we send you a price.',
  5,
  '[{"people": 4, "price": 10999, "note": "The bus from Delhi and back, a room for every 2 people, meals and sightseeing in the plan"}]'::jsonb,
  array['Gloves, a warm cap and thick socks']::text[],
  'Manali 2, Kasol 1',
  array['img/clip-bonfire-friends.mp4','img/stream-cafe.jpg','img/manikaran-dusk.jpg','img/bonfire-sparks.jpg','img/clip-kasol-river.mp4']::text[],
  array['Hadimba Temple, Vashisht and Old Manali','Solang Valley, the Atal Tunnel and Sissu','Kasol cafés, Chalal and Manikaran','A bonfire night in Kasol']::text[],
  '[{"group": "Start", "name": "Delhi", "add": 0}, {"group": "Start", "name": "Hyderabad", "add": 2000}, {"group": "Stay", "name": "Budget", "add": 0}, {"group": "Stay", "name": "Standard", "add": null}, {"group": "Stay", "name": "Premium", "add": null}, {"group": "Room sharing", "name": "Double", "add": 0}, {"group": "Room sharing", "name": "Single", "add": null}, {"group": "Room sharing", "name": "Triple", "add": null}]'::jsonb,
  true)
on conflict (slug) do nothing;
