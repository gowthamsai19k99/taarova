-- Both one-day trips sit under "1 day", the two-day trip covers both, and plans can hold a full itinerary with times.
alter table public.plans add column if not exists itinerary jsonb not null default '[]' check (jsonb_typeof(itinerary) = 'array');
update public.plans set sort = 35, pick = true, summary = 'The shopping street, the cafés, a forest walk to Chalal and the hot springs at Manikaran, all from Kasol.', steps = '[{"title": "Morning", "text": "We meet you at the Kasol bus stand or your room. Start with the Kasol shopping street."}, {"title": "Midday", "text": "Stop at the cafés by the river."}, {"title": "Afternoon", "text": "Cross the bridge and walk through the pines to Chalal village."}, {"title": "Evening", "text": "Drive to Manikaran for the gurudwara, the temple and the hot springs. Then we take you back to the bus stand or your room."}]'::jsonb, includes = array['Pick-up and drop at the Kasol bus stand or your room in Kasol', 'A room to freshen up and leave your bags', 'Itinerary and instructions on WhatsApp', 'Food, as listed in your quote'] where slug = 'kasol-chalal-manikaran';
update public.plans set summary = 'Everything in one trip: Kasol, Chalal and Manikaran on the first day, then the village and waterfall at Tosh.', steps = '[{"title": "Day 1", "text": "Pick-up in Kasol and a room to freshen up. The shopping street, the cafés and a walk to Chalal, then Manikaran. Drive up to Tosh for the night."}, {"title": "Day 2", "text": "Tosh village and a walk to the waterfall, lunch at a café, then the drive back down to Kasol."}]'::jsonb where slug = 'kasol-tosh-two-days';

do $$
declare
  meet text := 'We meet you at the Kasol bus stand or your room. Freshen up and leave your bags.';
  chalal text := 'Cross the bridge and walk through the pines to Chalal village, then walk back';
  hot text := 'the gurudwara, the temple and the hot springs.';
  fall jsonb := '[{"title":"Day 9, 10:00 am","text":"Walk uphill to the Tosh waterfall, about 45 minutes, then walk back down."},{"title":"Day 9, 1:00 pm","text":"Lunch at a café in Tosh."},{"title":"Day 9, 2:30 pm","text":"Drive back down to Kasol."},{"title":"Day 9, 4:00 pm","text":"You reach Kasol."}]';
  climb jsonb := '[{"title":"Day 3, 9:00 am","text":"Walk up through the forest to Kutla. It is a steep climb, so we take it slowly."}]';
  start jsonb;
begin
  update public.plans set itinerary = jsonb_build_array(
    jsonb_build_object('title','9:00 am','text',meet),
    jsonb_build_object('title','10:00 am','text','Drive up to Tosh. It takes about an hour and a half, and the last part of the road is rough.'),
    jsonb_build_object('title','11:30 am','text','Walk through the lanes and old wooden houses of Tosh village.'),
    jsonb_build_object('title','12:15 pm','text','Walk uphill to the waterfall, about 45 minutes. Rest there, then walk back down.'),
    jsonb_build_object('title','2:30 pm','text','Lunch at a café facing the snow peaks.'),
    jsonb_build_object('title','4:00 pm','text','Drive back down to Kasol.'),
    jsonb_build_object('title','5:30 pm','text','We drop you at the Kasol bus stand or your room.')) where slug = 'tosh-waterfall-day';
  update public.plans set itinerary = jsonb_build_array(
    jsonb_build_object('title','9:00 am','text',meet),
    jsonb_build_object('title','10:00 am','text','Walk along the Kasol shopping street and look through the small shops.'),
    jsonb_build_object('title','11:30 am','text','Sit down at one of the cafés by the river.'),
    jsonb_build_object('title','1:00 pm','text',chalal || ' to Kasol.'),
    jsonb_build_object('title','3:30 pm','text','Drive to Manikaran, about 5 km away, for ' || hot),
    jsonb_build_object('title','5:30 pm','text','Drive back. We drop you at the Kasol bus stand or your room.')) where slug = 'kasol-chalal-manikaran';
  update public.plans set itinerary = jsonb_build_array(
    jsonb_build_object('title','Day 1, 9:00 am','text',meet),
    jsonb_build_object('title','Day 1, 10:00 am','text','The Kasol shopping street, then the cafés by the river.'),
    jsonb_build_object('title','Day 1, 12:30 pm','text',chalal || '.'),
    jsonb_build_object('title','Day 1, 3:00 pm','text','Manikaran for ' || hot),
    jsonb_build_object('title','Day 1, 5:00 pm','text','Drive up to Tosh.'),
    jsonb_build_object('title','Day 1, 6:30 pm','text','Settle into your room in Tosh. Dinner is included.'),
    jsonb_build_object('title','Day 2, 8:30 am','text','Breakfast in Tosh, included. Then walk through the village lanes and old wooden houses.'))
    || replace(fall::text, 'Day 9', 'Day 2')::jsonb where slug = 'kasol-tosh-two-days';
  start := jsonb_build_array(
    jsonb_build_object('title','Day 1, 10:00 am','text',meet),
    jsonb_build_object('title','Day 1, 11:30 am','text','The Kasol shopping street, then the cafés by the river.'),
    jsonb_build_object('title','Day 1, 2:30 pm','text',chalal || '.'),
    jsonb_build_object('title','Day 1, 6:00 pm','text','A free evening in Kasol. Night in Kasol.'),
    jsonb_build_object('title','Day 2, 10:00 am','text','Drive to Manikaran for ' || hot),
    jsonb_build_object('title','Day 2, 2:00 pm','text','Drive up to Tosh.'),
    jsonb_build_object('title','Day 2, 4:00 pm','text','Settle into your room and walk through the village. Night in Tosh.'));
  update public.plans set itinerary = start || replace(fall::text, 'Day 9', 'Day 3')::jsonb where slug = 'kasol-tosh-three-days';
  update public.plans set itinerary = start || climb || '[{"title":"Day 3, 1:00 pm","text":"Lunch and a rest in the Kutla meadow."},{"title":"Day 3, 2:30 pm","text":"Walk back down to Tosh. Night in Tosh."}]'::jsonb
    || replace(fall::text, 'Day 9', 'Day 4')::jsonb where slug = 'kasol-tosh-four-days';
  update public.plans set itinerary = start || climb || '[{"title":"Day 3, 1:00 pm","text":"Lunch, then we pitch the camp."},{"title":"Day 3, 6:00 pm","text":"Dinner outdoors. Night in a tent at Kutla."},{"title":"Day 4, 8:30 am","text":"Breakfast in the meadow."},{"title":"Day 4, 10:30 am","text":"Walk back down to Tosh. A free afternoon in the village. Night in Tosh."}]'::jsonb
    || replace(fall::text, 'Day 9', 'Day 5')::jsonb where slug = 'kasol-tosh-five-days';
end $$;
