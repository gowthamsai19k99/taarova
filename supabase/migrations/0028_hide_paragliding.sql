-- Paragliding is not offered for now. The entries stay in Admin and can be shown again there.
update public.experiences set published = false where slug in ('paragliding', 'bir-billing-paragliding');
update public.destinations set about = replace(about, 'old temples, snow, paragliding, and the road', 'old temples, snow, and the road'), activities = array_remove(activities, 'Paragliding') where slug = 'manali';
