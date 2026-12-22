-- Fuller trip pages, shared packing list and questions, and a blog.
alter table public.trips
  add column end_city text not null default '',
  add column other_start text not null default '' check (other_start = '' or other_start ~ '^(plan|trip):[a-z0-9-]{2,60}$'),
  add column group_size text not null default '',
  add column packing text[] not null default '{}';
alter table public.site_settings
  add column packing text[] not null default '{}',
  add column faqs jsonb not null default '[]' check (jsonb_typeof(faqs) = 'array');

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name text not null check (char_length(name) between 1 and 120),
  summary text not null default '' check (char_length(summary) <= 300),
  image_url text not null default '',
  body text not null default '' check (char_length(body) <= 30000),
  published_on date not null default current_date,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
revoke all on public.posts from anon, authenticated;
grant select on public.posts to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;
alter table public.posts enable row level security;
create policy "visitors read published" on public.posts for select to anon using (published);
create policy "members read published, admins all" on public.posts for select to authenticated using (published or (select private.is_admin()));
create policy "admins add" on public.posts for insert to authenticated with check ((select private.is_admin()));
create policy "admins edit" on public.posts for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins delete" on public.posts for delete to authenticated using ((select private.is_admin()));

update public.trips t set end_city = v.e from (values ('kedarnath-badrinath-yatra','Haridwar'), ('char-dham-yatra','Haridwar'), ('kasol-tosh-group-trip','Delhi'), ('manali-snow-trip','Delhi'), ('manali-couple-escape','Delhi'), ('manali-family-trip','Manali'), ('ladakh-road-trip','Leh')) v(s,e) where t.slug = v.s;
update public.trips set itinerary = jsonb_set(itinerary, '{0,title}', '"Leave Delhi at night"') where slug = 'manali-snow-trip';
-- Where each night is spent, one place per day.
update public.trips t set itinerary = (
  select jsonb_agg(case when coalesce(v.p[d.n], '') = '' then d.x else d.x || jsonb_build_object('stay', v.p[d.n]) end order by d.n)
  from jsonb_array_elements(t.itinerary) with ordinality d(x, n))
from (values
  ('kedarnath-badrinath-yatra', array['Guptkashi','Kedarnath','Guptkashi','Badrinath','Rudraprayag','']),
  ('char-dham-yatra', array['Barkot','Barkot','Uttarkashi','Uttarkashi','Guptkashi','Kedarnath','Guptkashi','Badrinath','Rudraprayag','']),
  ('manali-snow-trip', array['Overnight bus','Manali','Manali','Manali','Overnight bus']),
  ('manali-couple-escape', array['Manali','Manali','Manali','Overnight bus']),
  ('manali-family-trip', array['Manali','Manali','Manali','Manali','']),
  ('ladakh-road-trip', array['Jispa','Leh','Leh','Nubra Valley','Pangong','Leh','Leh',''])
) v(s, p) where t.slug = v.s;
update public.trips set name = 'Kasol and Tosh, Delhi to Delhi', price = null, other_start = 'plan:kasol-tosh-three-days', itinerary = '[{"title":"Leave Delhi in the evening","text":"Meet the group at Kashmiri Gate, Delhi, and travel through the night. The road is flat to Chandigarh, then climbs through the hills to Bhuntar.","drive":"About 500 km, 11 to 13 hours","stay":"On the road"},{"title":"Kasol and Chalal","text":"Check in and rest. Then walk through the pines to Chalal village and spend the evening at the riverside cafés.","drive":"Short walks","stay":"Kasol","meals":"Dinner"},{"title":"Manikaran and Tosh","text":"Visit the gurudwara, the temple and the hot springs at Manikaran, then drive through Barshaini up to Tosh. Bonfire at night, weather permitting.","drive":"About 21 km, 1 to 1.5 hours","stay":"Tosh","meals":"Breakfast and dinner"},{"title":"Tosh, then back towards Delhi","text":"A morning walk around the village, then drive down and travel through the night.","drive":"About 520 km, overnight","stay":"On the road","meals":"Breakfast"},{"title":"Reach Delhi","text":"We drop you at Kashmiri Gate or Majnu Ka Tilla in the morning. Leave some spare time before an onward train or flight, because mountain roads can be slow."}]'::jsonb where slug = 'kasol-tosh-group-trip';
update public.plans p set itinerary = v.h::jsonb || p.itinerary from (values
  ('kasol-tosh-two-days', '[{"title":"Day 1","text":"Kasol, Chalal and Manikaran"},{"title":"Day 2","text":"Tosh village and waterfall"}]'),
  ('kasol-tosh-three-days', '[{"title":"Day 1","text":"Kasol and Chalal"},{"title":"Day 2","text":"Manikaran and Tosh"},{"title":"Day 3","text":"Tosh waterfall and back"}]'),
  ('kasol-tosh-four-days', '[{"title":"Day 1","text":"Kasol and Chalal"},{"title":"Day 2","text":"Manikaran and Tosh"},{"title":"Day 3","text":"Walk to Kutla"},{"title":"Day 4","text":"Tosh waterfall and back"}]'),
  ('kasol-tosh-five-days', '[{"title":"Day 1","text":"Kasol and Chalal"},{"title":"Day 2","text":"Manikaran and Tosh"},{"title":"Day 3","text":"Up to Kutla for the night"},{"title":"Day 4","text":"Down to Tosh"},{"title":"Day 5","text":"Tosh waterfall and back"}]')
) v(s, h) where p.slug = v.s;
update public.site_settings set packing = array['Warm layers and a jacket, because evenings are cold even in summer', 'A rain jacket', 'Walking shoes with good grip', 'Your own medicines', 'A water bottle you can refill', 'A power bank and a small torch', 'A valid photo ID', 'Some cash, because small villages may not have an ATM'], faqs = '[{"title":"Can I come alone?","text":"Yes. Join a group trip on a fixed date, or ask us to plan a trip just for you."},{"title":"When do I pay?","text":"You pay a deposit only after you agree to the quote. The quote says how much it is and when the rest is due."},{"title":"What happens if snow or rain closes the road?","text":"We offer a safe alternative route, stay or date where we can. If we cancel before the trip starts, you choose new dates or a refund of what you paid us."},{"title":"Can I choose where I start?","text":"Yes. Tell us your city in the enquiry, and we include the travel in your quote or meet you in the mountains."},{"title":"Do I need any documents?","text":"Carry a valid photo ID. Some places also need a permit or registration, and we tell you which ones with your quote."}]'::jsonb where id = 1;
