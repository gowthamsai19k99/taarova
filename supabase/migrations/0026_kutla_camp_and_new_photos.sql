-- The Kutla camp photo for forest food and the five-day camping plan.
update public.experiences set image_url = 'img/kutla-camp-fire.jpg' where slug = 'forest-food-kutla';
update public.plans set image_url = 'img/kutla-camp-fire.jpg' where slug = 'kasol-tosh-five-days';
-- Two swaps in the photo section.
update public.gallery set image_url = 'img/clip-kedarnath-temple.mp4', caption = 'Morning at Kedarnath' where image_url = 'img/clip-kasol-river.mp4';
update public.gallery set image_url = 'img/gangotri-road.jpg', caption = 'On the road to Gangotri' where image_url = 'img/kedarnath-tent.jpg';
-- The new temple photo waits on the hidden Kedarnath trip.
update public.trips set photos = array_replace(photos, 'img/kedarnath-tent.jpg', 'img/kedarnath-temple-front.jpg') where slug = 'kedarnath-badrinath-yatra';
