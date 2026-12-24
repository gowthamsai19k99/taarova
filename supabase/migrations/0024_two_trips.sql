-- The site shows two trips for now. The others are hidden, not deleted: tick "Show on the website" in admin to bring one back.
update public.trips set published = (slug = 'manali-sissu-kasol-six-days');
update public.plans set published = (destination_slug = 'kasol-tosh' and pick);
update public.destinations set published = (slug in ('kasol-tosh', 'manali'));
update public.destinations set name = 'Kasol, Chalal & Tosh', about = replace(about, ' If this is your first trip with us, go here.', '') where slug = 'kasol-tosh';
update public.experiences set published = false where slug in ('badrinath-aarti', 'dhari-devi');
update public.site_settings set hero_note = 'Group and private trips to Manali, Sissu, Kasol and Tosh, with drivers and stays we know ourselves.' where id = 1;
