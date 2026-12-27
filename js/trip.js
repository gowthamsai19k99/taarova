import { names, $, esc, inr, pic, album, priceFor, tripUrl, plural, MONTHS, LIKES, WHO, loadContent, getUser, shell, footer, enquiryForm, spy, longDay } from './common.js?v=29';
import { upcoming, isOpen, register, span, booked, left, shortDay } from './groups.js?v=29';
import { catalog, placeBar, card, wireCards, stops, baseOf, reviewsOf, starText, saving, length, stopLine, WA, askOn } from './catalog.js?v=29';
import { hire, guideCost } from './package.js?v=29';
import { planName } from './plan.js?v=29';
import { heart } from './saved.js?v=29';
import { TOSH } from './stays.js?v=29';

shell(null);
const [c, user] = await Promise.all([loadContent(), getUser()]);
shell(user);
const s = c.site_settings[0] || {};
let slug = new URLSearchParams(location.search).get('trip');
if (!slug) try { slug = decodeURIComponent(location.hash.slice(1)); } catch { /* damaged link */ }
// ?plan= opens a day plan on the same page. Its times are grouped under each day.
const p = (c.plans || []).find(x => x.slug === new URLSearchParams(location.search).get('plan'));
const t = p ? { ...p, itinerary: p.itinerary?.length ? p.itinerary : p.steps, price_unit: 'person' } : c.trips.find(x => x.slug === slug);
// Every day opens on its own. A plan keeps its times in rows such as "Day 1, 9:00 am", and a row called "Day 1" names the day.
const more = (label, v) => v ? `<div><dt>${label}</dt><dd>${esc(v)}</dd></div>` : '';
const fold = (n, title, side, body) => `<details class="dd"${n === 1 ? ' open' : ''}><summary><span class="dd-n">Day ${n}</span><span class="dd-t">${esc(title)}</span>${side ? `<span class="dd-s">${esc(side)}</span>` : ''}</summary><div>${body}</div></details>`;
const hours = rows => `<ol class="days">${rows.map(([a, b]) => `<li><h3>${esc(a)}</h3><p class="soft">${esc(b)}</p></li>`).join('')}</ol>`;
function days() {
  if (!p) return t.itinerary.map((d, i) => fold(i + 1, d.title, d.drive, `<p>${esc(d.text)}</p>${d.drive || d.stay || d.meals ? `<dl>${more('Travel', d.drive)}${more('Night', d.stay)}${more('Meals included', d.meals)}</dl>` : ''}`)).join('');
  if (!p.itinerary?.length) return hours(t.itinerary.map(x => [x.title, x.text]));
  const names = {}, rows = {};
  for (const x of p.itinerary) {
    const [, n, time] = x.title.match(/^Day (\d+)(?:, (.+))?$/) || [null, 1, x.title];
    if (time) (rows[n] ||= []).push([time, x.text]); else names[n] = x.text;
  }
  return p.days === 1 ? hours(rows[1] || []) : Object.keys(rows).map(n => fold(+n, names[n] || '', '', hours(rows[n]))).join('');
}
const li = a => a.map(x => `<li>${esc(x)}</li>`).join('');
const box = (id, title, body, side = '') => body ? `<section class="tb" id="${id}"><div class="dd-top"><h2>${title}</h2>${side}</div>${body}</section>` : '';

if (!t) {
  $('main').innerHTML = `<section class="band"><div class="wrap"><h1>We couldn't find that trip</h1><p class="soft" style="margin:16px 0 24px">It may have been renamed or taken down.</p><a class="btn red" href="index.html#trips">See our trips</a></div></section>`;
} else {
  document.title = t.name + ' · No Signal Trips';
  document.querySelector('meta[name=description]').content = t.summary;
  const all = catalog(c), key = (p ? 'plan:' : 'trip:') + t.slug, me = all.find(x => x.key === key);
  const shut = !me.open, dates = shut ? [] : upcoming(c).filter(g => g.details === key), base = baseOf(t, c), couple = t.price_unit === 'couple';
  const said = reviewsOf(t.name, s), wa = /^[0-9]{8,15}$/.test(s.whatsapp || '') ? s.whatsapp : '';

  // ---------- what the visitor can choose ----------
  const tiers = shut ? [] : [...(t.group_prices || [])].sort((a, b) => a.people - b.people), free = s.guide_free_from || 8;
  // Trips of the same place in other lengths. Each one is its own page, so the address can be shared.
  const family = p && !shut ? c.plans.filter(x => x.destination_slug === p.destination_slug && (x.pick || !p.pick) && x.bookable !== false).sort((a, b) => a.days - b.days || a.sort - b.sort) : [];
  // The same trip from another city: a trip names its partner in admin, and the partner links back.
  const partner = k => { const [kind, id] = k.split(':'), x = c[kind + 's']?.find(y => y.slug === id); return x && { url: `trip.html?${kind}=${encodeURIComponent(id)}`, city: baseOf(x, c) }; };
  const far = p?.destination_slug === 'kasol-tosh' && !shut && s.from_city ? { city: s.from_city, bus: s.city_bus_price, cab: s.city_cab_price, from: s.city_cab_from || 4, seats: s.city_cab_seats || 6 } : null;
  const back = !far && c.trips.find(x => x.other_start === key), swap = far ? null : t.other_start ? partner(t.other_start) : back && { url: tripUrl(back), city: baseOf(back, c) };
  const groups = {}; if (!shut) for (const o of t.choices || []) (groups[o.group] ||= []).push(o);
  // Where people can start and end: here, a nearby town, or the city we bring people from.
  const starts = !p || shut ? [] : [{ name: base }, ...(s.start_points || []).filter(x => x.group === p.destination_slug && x.name !== base), ...(far ? [{ name: far.city, far: true }] : [])];
  // Someone travelling alone has their own room, so they don't see room sharing.
  const asked = () => Object.keys(groups).filter(k => k !== 'Room sharing' || st.n > 1);
  const SIZES = [[1, 1, 'Solo'], [2, 5, 'Micro group'], [6, 10, 'Small group'], [11, 15, 'Social group'], [16, 20, 'Full batch']];
  const at = n => couple ? { price: t.price, note: '' } : tiers.length && n < tiers[0].people ? null : priceFor(t, n);
  // The car we expect to send for this many people, unless they pick another one.
  const vehicle = () => {
    const pick = groups.Cab && options('Cab')[st.pick.Cab];
    if (pick && pick.add == null && pick.name !== 'Private cab') return pick.name;
    return (pick?.name === 'Shared cab' ? 'Shared local cab. If we use a private one: ' : '') + (st.n < 4 ? 'Swift Dzire or similar' : st.n < 7 ? 'Ertiga or similar' : 'Two cabs or a Tempo Traveller');
  };
  const extras = shut ? [] : (t.extras || []).map(k => (c.experiences || []).find(x => x.slug === k)).filter(Boolean);
  const st = { n: couple ? 2 : tiers.length ? Math.max(2, tiers[0].people) : 2, start: '', far: false, cab: false, guide: false, date: '', pick: Object.fromEntries(Object.keys(groups).map(k => [k, 0])), more: [] };
  const base_ = () => at(st.n);
  // The cab in the price depends on the group: one person shares, and a group gets its own.
  const options = k => k === 'Room sharing' ? groups[k].filter(o => o.name !== 'Triple' || st.n > 2) : k !== 'Cab' ? groups[k] : /shared cab/i.test(base_()?.note || '') ? [{ name: 'Shared cab', add: 0 }, { name: 'Private cab', add: null }, ...groups[k]] : [{ name: 'Private cab', add: 0 }, ...groups[k]];
  const byCab = () => st.cab;

  function sum() {
    const d = dates.find(x => x.id === st.date);
    if (d) return { each: d.price, total: d.price == null ? null : d.price * st.n, rows: [], later: [], group: d };
    const g = shut ? null : base_(), rows = [], later = [];
    let total = g?.price == null ? null : couple ? g.price : g.price * st.n;
    const add = (name, cost, how) => { if (cost == null) later.push(name); else if (cost) { rows.push([name, how]); if (total != null) total += cost; } };
    if (far && st.far) byCab() ? add(`Cab from ${far.city} and back`, far.cab == null ? null : far.cab * Math.ceil(st.n / far.seats), `${inr(far.cab || 0)} per cab`) : add(`Bus from ${far.city} and back`, far.bus == null ? null : far.bus * st.n, `${inr(far.bus || 0)} each`);
    const town = starts.find(x => x.name === st.start && !x.far); if (town) add(`Travel from ${town.name} and back`, town.add == null ? null : town.add * st.n, `${inr(town.add || 0)} each`);
    const paid = p ? p.days - (st.n >= free ? 1 : 0) : 0;
    if (st.guide && paid) add(`Local guide, ${plural(paid, 'day')}`, guideCost(s.guide_price, paid), `${inr((s.guide_price || 0) * paid)} for the group`);
    for (const k of asked()) { const o = options(k)[st.pick[k]] || options(k)[0]; add(k === 'Cab' ? o.name : `${o.name} ${k === 'Room sharing' ? 'room' : k.toLowerCase()}`, o.add == null ? null : o.add * st.n, `${inr(o.add || 0)} each`); }
    for (const x of extras) if (st.more.includes(x.slug)) add(x.name, x.price == null ? null : x.price * (x.price_unit === 'group' ? 1 : st.n), `${inr(x.price || 0)} ${x.price_unit === 'group' ? 'for the group' : 'each'}`);
    if (rows.length && g) rows.unshift(['Trip', couple ? `${inr(g.price)} for two` : `${inr(g.price)} each`]);
    return { g, rows, later, total, each: total == null ? null : couple ? total : Math.ceil(total / st.n), plain: !rows.length };
  }
  const per = couple ? 'for two people' : t.price_unit === 'group' ? 'for the group' : 'per person';
  const ico = d => `<svg class="i" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const CAL = ico('M3 5h14v12H3zM3 9h14M7 3v4M13 3v4'), PIN = ico('M10 18s6-5.500 6-10a6 6 0 0 0-12 0c0 4.500 6 10 6 10zM10 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'), CAR = ico('M3 14v-4l2-5h10l2 5v4zM3 10h14M5 14v2M15 14v2M6 12h.01M14 12h.01');
  const MEN = ico('M7 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 17c0-3 2-5 5-5s5 2 5 5M13 3.500a3 3 0 0 1 0 5M15 12.500c2 .6 3 2.300 3 4.500');
  const brief = d => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const iso = d => d.toLocaleDateString('en-CA'), today = iso(new Date());
  st.cal = (dates[0]?.starts_on || today).slice(0, 7);
  // One month at a time. Dates we set for a group are marked with the places left, and any other day is a private trip.
  function calendar(r) {
    const [y, m] = st.cal.split('-').map(Number), blank = (new Date(y, m - 1, 1).getDay() + 6) % 7, many = new Date(y, m, 0).getDate();
    const from = r.group?.starts_on || st.day || '', to = r.group?.ends_on || (from ? iso(new Date(+from.slice(0, 4), +from.slice(5, 7) - 1, +from.slice(8) + me.days - 1)) : '');
    const cells = Array.from({ length: many }, (_, i) => {
      const d = `${st.cal}-${String(i + 1).padStart(2, '0')}`, g = dates.find(x => x.starts_on === d && isOpen(x));
      return `<button type="button" data-day="${d}"${d < today ? ' disabled' : ''} class="${g ? 'go' : ''}${from && d >= from && d <= to ? ' in' : ''}" aria-pressed="${d === from}" aria-label="${longDay(d)}${g ? `, group trip, ${plural(left(g), 'place')} left` : ''}">${i + 1}${g ? `<small>${left(g)} left</small>` : ''}</button>`;
    }).join('');
    return `<div class="cal"><div class="cal-top"><button type="button" data-cal="-1" aria-label="Month before"${st.cal <= today.slice(0, 7) ? ' disabled' : ''}>‹</button><b>${MONTHS[m - 1]} ${y}</b><button type="button" data-cal="1" aria-label="Next month">›</button></div>
      <div class="cal-grid">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => `<span aria-hidden="true">${d}</span>`).join('')}${'<i></i>'.repeat(blank)}${cells}</div></div>
      <p class="small">${from ? `<b>${brief(from)}${to !== from ? ` to ${brief(to)}` : ''}</b>, ${r.group ? `group trip. ${booked(r.group)} of ${r.group.seats} places booked. Register by ${shortDay(r.group.register_by)}.` : 'private trip for your group.'}` : dates.length ? 'Yellow days are our group trips. Any other day is a private trip.' : 'Pick the day you want to start, or leave it empty.'}</p>`;
  }
  const chip = (attr, v, label, on, small = '') => `<button type="button" data-${attr}="${esc(v)}" aria-pressed="${on}"><span>${label}</span>${small ? `<small>${small}</small>` : ''}</button>`;
  const set = (title, body, note = '') => `<div class="opt"><h3>${title}</h3><div class="picks" role="group" aria-label="${title}">${body}</div>${note ? `<p class="small">${note}</p>` : ''}</div>`;

  function panel() {
    const r = sum(), g = r.g, gift = p && st.n >= free, paid = p ? p.days - (gift ? 1 : 0) : 0;
    const own = r.group ? '' : `
      ${starts.length > 1 ? set('Start & end point', starts.map((x, i) => chip('start', i ? x.name : '', `${PIN}${esc(x.name)} to ${esc(x.name)}`, st.start === (i ? x.name : ''), !i ? far?.bus ? `Save ${inr(far.bus)}` : '' : x.far ? far.bus == null ? '' : `+${inr(far.bus)}` : x.add ? `+${inr(x.add)}` : '')).join(''), !st.start && far?.bus ? `The saving is compared with starting from ${esc(far.city)} by bus.` : st.far ? `Pickup: ${esc(s.city_pickup)}. Drop: ${esc(s.city_drop)}. Add a night on the road each way.` : '') : ''}
      ${far && st.far ? set(`From ${esc(far.city)} and back`, chip('ride', '', 'Bus, both ways', !st.cab, far.bus == null ? '' : `+${inr(far.bus)}`) + chip('ride', '1', 'Private cab, both ways', st.cab, far.cab == null ? '' : `${inr(far.cab)} per cab`)) : ''}
      ${asked().map(k => set({ Stay: 'Stay category', Cab: 'Vehicle type' }[k] || esc(k), options(k).map((o, i) => chip('pick', k + '|' + i, esc(o.name), (options(k)[st.pick[k]] ? st.pick[k] : 0) === i, o.add ? `+${inr(o.add)}` : '')).join('')) + (k === 'Cab' ? `<div class="opt car">${CAR}<p><b>Expected vehicle</b><br>${esc(vehicle())}</p></div>` : '')).join('')}
`;
    const addons = r.group ? '' : `
      ${p && s.guide_price !== undefined ? `<div class="opt">${!paid ? `<h3>Local guide</h3><p>Free for groups of ${free} or more.</p>` : hire({ on: st.guide, rate: s.guide_price, gift, free, days: p.days })}</div>` : ''}
      ${extras.length ? `<div class="opt"><h3>Add something special</h3><div class="ticks">${extras.map(x => `<label class="tick"><input type="checkbox" data-more="${esc(x.slug)}"${st.more.includes(x.slug) ? ' checked' : ''}><span><b>${esc(x.name)}</b><span>${x.price == null ? 'Price in your quote' : `${inr(x.price)} ${x.price_unit === 'group' ? 'for your whole group' : 'each'}`}</span></span></label>`).join('')}</div></div>` : ''}`;
    $('opts').innerHTML = `
      ${family.length > 1 ? `<div class="opt"><h3>Duration</h3><div class="durs">${family.map(x => `<a href="trip.html?plan=${encodeURIComponent(x.slug)}#options"${x.slug === t.slug ? ' aria-current="true"' : ''}><span class="pic">${pic(x)}<b>${plural(x.days, 'day')}</b></span>${x.group_prices?.length ? `<span>Starting from</span><small>${inr(Math.min(...x.group_prices.map(y => y.price)))}</small>` : '<span>On request</span>'}<span class="vh">${esc(x.name)}</span></a>`).join('')}</div></div>` : ''}
      ${swap ? `<div class="opt"><h3>Start from</h3><div class="picks"><button type="button" aria-pressed="true"><span>${esc(base)}</span></button><a href="${swap.url}">${esc(swap.city)}</a></div></div>` : ''}
      ${own}
      ${shut ? '' : `<div class="opt"><h3>Trip dates</h3>${dates.length ? `<div class="dates" role="group" aria-label="Group trip dates">${dates.slice(0, st.all ? 99 : 6).map(d => `<button type="button" data-date="${esc(d.id)}" aria-pressed="${st.date === d.id}"${isOpen(d) ? '' : ' disabled'}>${CAL}<span>${brief(d.starts_on)} - ${brief(d.ends_on)}</span><em>${isOpen(d) ? `${left(d)} left` : left(d) ? 'Closed' : 'Full'}</em></button>`).join('')}</div>${dates.length > 6 && !st.all ? `<button type="button" class="linkbtn" data-all>+${dates.length - 6} more</button>` : ''}` : ''}${calendar(r)}</div>`}
      ${couple || shut ? '' : `<div class="opt"><h3>Choose your group size</h3>${r.group ? '' : `<div class="picks sizes" role="group" aria-label="Group size">${SIZES.map(([a, b, name]) => { const low = Math.min(...Array.from({ length: b - a + 1 }, (_, i) => at(a + i)?.price ?? Infinity)); return `<button type="button" data-size="${a}" aria-pressed="${st.n >= a && st.n <= b}">${MEN}<span>${name}<small>${a === b ? '1 traveller' : `${a}-${b} travellers`}</small></span>${low < Infinity ? `<em>${a === b ? '' : 'from '}${inr(low)}</em>` : ''}</button>`; }).join('')}</div>`}<div class="count"><span>Exact number of people</span><button type="button" data-n="-1" aria-label="One person fewer">−</button><output>${st.n}</output><button type="button" data-n="1" aria-label="One person more">+</button></div></div>`}
      ${addons}
      <div class="final" role="status"><h3>${shut ? 'Price' : r.each == null ? 'Your price' : 'Final price'}</h3>${priceBox(r, true)}</div>`;
    $('side').innerHTML = priceBox(r);
    if ($('cmp')) $('cmp').innerHTML = compare();
    $('barp').innerHTML = r.each == null ? `<b>${shut ? 'Opens in season' : 'Price on request'}</b>` : `<b>${inr(r.each)}</b> ${per}${r.plain && r.g ? saving(t, r.each) : ''}`;
    const text = `Hi No Signal Trips! I'd like to know more about ${t.name}.\nPeople: ${st.n}\n${note()}`;
    st.text = text;
    document.querySelectorAll('[data-act]').forEach(b => { b.textContent = act(); });
    $('ask').hidden = !!r.group; $('join').hidden = !r.group;
    // The default too, so the number stays after the form is sent and cleared.
    if ($('e-count')) { $('e-count').defaultValue = st.n; if (document.activeElement !== $('e-count')) $('e-count').value = st.n; }
  }
  function priceBox(r, long) {
    if (r.each == null) return `<strong>${shut ? 'Opens in season' : 'Price on request'}</strong><p>${shut ? 'Read the plan now. We add dates and prices before the season starts.' : tiers.length && st.n < tiers[0].people ? `This trip has a set price from ${tiers[0].people} people. We send you a price for ${plural(st.n, 'person', 'people')}.` : 'Send us your choices and we reply with the full price.'}</p>`;
    return `<strong>${inr(r.each)}</strong><span class="per">${per}</span>${r.plain && r.g ? saving(t, r.each) : ''}
      ${couple ? '' : `<p>${inr(r.total)} for ${plural(st.n, 'person', 'people')}, plus GST.</p>`}
      ${long && r.rows.length ? `<dl>${r.rows.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : ''}
      ${r.later.length ? `<p class="plus">Not in this price yet: ${esc(r.later.join(', '))}. We add it to your quote.</p>` : ''}
      ${long ? '<p class="small">The price changes with the options you pick.</p>' : ''}
      ${long && r.g?.note ? `<p class="small">This price covers: ${esc(r.g.note)}.</p>` : ''}`;
  }
  // The other lengths side by side, for the number of people chosen.
  function compare() {
    return `<table class="cmp"><thead><tr><th>Trip</th><th>Length</th><th>Nights</th><th>Each, for ${plural(st.n, 'person', 'people')}</th></tr></thead><tbody>${family.map(x => { const y = all.find(z => z.key === 'plan:' + x.slug), g = priceFor(x, st.n); return `<tr${x.slug === t.slug ? ' aria-current="true"' : ''}><th scope="row">${x.slug === t.slug ? esc(x.name) : `<a href="${y.url}">${esc(x.name)}</a>`}</th><td>${plural(x.days, 'day')}</td><td>${y.stops.length ? stopLine(y) : 'Day trip'}</td><td>${g ? `<b>${inr(g.price)}</b>` : 'On request'}</td></tr>`; }).join('')}</tbody></table>`;
  }
  const act = () => shut ? 'Tell me when it opens' : st.date ? 'Register' : 'Send enquiry';
  // Everything chosen above, in words, so the request says what the visitor saw.
  function note() {
    const r = sum();
    if (r.group) return `Dates: ${span(r.group)}`;
    if (shut) return 'Please tell me the dates and price when this opens.';
    return [`Length: ${length(me)}`, st.day && `Start date: ${longDay(st.day)}`, starts.length > 1 && `Start and end: ${st.far ? `${far.city}, by ${byCab() ? 'private cab' : 'bus'}` : st.start || base}`,
      ...asked().map(k => `${k}: ${(options(k)[st.pick[k]] || options(k)[0]).name}`), p && `Guide: ${st.guide ? 'yes, please add one' : st.n >= free ? 'only the free day' : 'no'}`, st.more.length && `Extras: ${extras.filter(x => st.more.includes(x.slug)).map(x => x.name).join(', ')}`,
      r.each == null ? 'Price: please send a quote' : `Price shown: ${inr(r.each)} ${per}, ${inr(r.total)} in total${r.later.length ? `, without ${r.later.join(', ')}` : ''}`].filter(Boolean).join('\n');
  }

  // ---------- the page ----------
  const shots = [t.image_url, ...(t.photos || [])].filter((u, i, a) => u && a.indexOf(u) === i).map(u => ({ image_url: u, name: t.name, slug: t.slug }));
  if (!shots.length) shots.push({ name: t.name, slug: t.slug });
  const show = Math.min(5, shots.length === 4 ? 3 : shots.length);
  const pack = [...(t.packing || []), ...(s.packing || [])], faqs = s.faqs || [];
  const road = p ? 0 : t.itinerary.filter(d => /^(on the road|overnight)/i.test(d.stay || '')).length;
  const meals = t.includes.find(x => /breakfast|dinner/i.test(x));
  const out = p ? ['Meals not listed under Included', 'Entry tickets and paid activities', `A local guide, unless you add one or your group has ${free} or more people`, 'Anything not listed under Included', 'GST'] : t.excludes;
  const facts = [
    ['Duration', length(me) + (road ? `, ${plural(road, 'night')} of them on the road` : '')], ['Start and end', t.end_city && t.end_city !== base ? `${base} to ${t.end_city}` : base], ['Stay', stopLine(me)], ['Meals', meals],
    ['Walking', p?.walk], ['Best time', p?.season || t.dates], ['Group size', t.group_size], ['Vehicle', p && groups.Cab ? 'Swift Dzire, Ertiga or Innova Crysta, by group size and choice' : ''], ['Ideal for', (t.likes || t.audience || []).map(k => LIKES[k] || WHO[k]).filter(Boolean).join(', ')]
  ].filter(([, v]) => v);
  const inTosh = p && !shut && p.destination_slug === 'kasol-tosh' && me.stops.some(z => z[0] === 'Tosh');
  const parts = [['highlights', 'Highlights', t.highlights?.length], ['options', 'Options', 1], ['compare', 'Compare', family.length > 1], ['itinerary', 'Itinerary', t.itinerary.length], ['sleep', 'Your stay', inTosh], ['included', 'Included', t.includes.length], ['details', 'In short', 1], ['know', 'Before you go', t.good_to_know || pack.length], ['questions', 'Questions', faqs.length], ['refunds', 'Refunds', 1]].filter(x => x[2]);
  const seeAll = shots.length > 1 ? `<button type="button" class="gal-all" id="gal-all">View all ${shots.length} photos</button>` : '';
  const like = all.filter(x => x.key !== key && x.place === t.destination_slug && x.open).concat(all.filter(x => x.key !== key && x.place !== t.destination_slug && x.open)).slice(0, 4);

  $('main').innerHTML = `<div class="tour wrap">
  <div class="shotgrid" data-n="${show}">${!shots[0].image_url ? pic(shots[0]) : shots.slice(0, show).map((x, i) => `<button type="button" data-shot="${i}" aria-label="Open photo ${i + 1} of ${shots.length}">${pic(x, i === 0)}</button>`).join('')}${seeAll}</div>
  <div class="tour-cols"><div class="tour-main">
    <header class="tour-head"><h1>${esc(t.name)}</h1><p class="tour-days"><b>${length(me)}</b>${me.stops.length ? `<span>${stopLine(me)}</span>` : ''}${said.length ? starText(said) : ''}</p>
      <p class="crumbs"><a href="index.html">Home</a><a href="index.html#trips">Trips</a><span>${esc(t.name)}</span></p><p>${esc(t.summary)}</p><div class="keep">${heart(key, t.name, true)}<button type="button" class="sv sv-w" data-share><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8"/></svg><span>Send to a friend</span></button><span class="small" id="shared" role="status"></span></div></header>
    <div class="tabs2" role="tablist" aria-label="Trip or reviews"><button type="button" role="tab" id="tab-plan" aria-controls="pane-plan" aria-selected="true">Trip plan</button><button type="button" role="tab" id="tab-says" aria-controls="pane-says" aria-selected="false" tabindex="-1">Reviews${said.length ? ` (${said.length})` : ''}</button></div>
    <div id="pane-plan" role="tabpanel" aria-labelledby="tab-plan">
    <div class="jump" id="jump" role="navigation" aria-label="On this page"><div class="wrap">${parts.map(([id, name]) => `<a href="#${id}">${name}</a>`).join('')}</div></div>
    ${box('highlights', 'Highlights', t.highlights?.length ? `<ul class="high">${li(t.highlights)}</ul>` : '')}
    <section class="tb options" id="options"><h2>${shut ? 'Dates and price' : 'Package options'}</h2><div id="opts"></div></section>
    ${box('compare', 'Compare trips', family.length > 1 ? '<div id="cmp"></div>' : '')}
    ${box('itinerary', p?.days === 1 ? 'Your day, hour by hour' : 'Itinerary', t.itinerary.length ? days() + (p ? '<p class="small" style="margin-top:18px">Times are a guide. The road and the weather can change them.</p>' : '') : '', '<button type="button" class="linkbtn" id="all" hidden>Open all days</button>')}
    ${box('sleep', 'Where you can stay and eat in Tosh', inTosh ? `<p>${esc(TOSH.name)} is a guest house and café run by a friend of ours. Ask for it, and we check if it is free for your dates. You walk the last 20 minutes, so carry a backpack.</p><div class="sleep">${[TOSH.top[2], TOSH.rooms[0], TOSH.top[1], TOSH.cafe[1]].map(x => `<figure>${pic(x)}<figcaption>${esc(x.name)}</figcaption></figure>`).join('')}</div><a class="btn line" href="${TOSH.url}">See the rooms, food and views</a>` : '')}
    <section class="cols inout" id="included"><div><h2>Included</h2><ul class="yes">${li(t.includes)}</ul></div><div><h2>Not included</h2><ul class="no">${li(out)}</ul></div></section>
    ${box('details', 'Your trip in short', `<dl class="glance">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${p && k === 'Stay' || k === 'Stay' ? v : esc(v)}</dd></div>`).join('')}</dl>`)}
    ${box('know', 'Know before you go', (t.good_to_know ? `<p>${esc(t.good_to_know)}</p>` : '') + (pack.length ? `<details class="dd ask-q"><summary><span class="dd-t">What to pack</span></summary><div><ul class="two-col">${li(pack)}</ul></div></details>` : ''))}
    ${box('questions', 'Questions', faqs.map(f => `<details class="dd ask-q"><summary><span class="dd-t">${esc(f.title)}</span></summary><div><p>${esc(f.text)}</p></div></details>`).join(''))}
    ${box('refunds', 'Payment and refunds', '<p>You pay a deposit only after you agree to the quote. If you cancel, the refund depends on how close the trip is and what hotels and drivers have already charged. Your quote lists the refund for your dates, so you can read it before you pay.</p><p style="margin-top:12px">If we cancel before the trip starts, you choose new dates or a refund of what you paid us. <a href="terms.html">Booking terms</a></p>')}
    </div>
    <div id="pane-says" role="tabpanel" aria-labelledby="tab-says" hidden>${box('reviews', 'Reviews', said.length ? `<p>${starText(said)}</p><div class="says">${said.map(r => `<figure><blockquote>${esc(r.text)}</blockquote><figcaption>${esc(r.name)}, ${r.stars} out of 5</figcaption></figure>`).join('')}</div>` : '<p>No reviews for this trip yet. We add them here after people travel with us.</p>')}</div>
  </div>
  <aside class="book" id="book"><div class="book-in"><p class="pmeta"><span>${CAL}${me.nights ? `${me.days}D/${me.nights}N` : '1 day'}</span><span>${PIN}${esc(me.stops.length ? me.stops.map(z => z[0]).slice(0, 2).join(' and ') : me.base)}</span>${said.length ? starText(said) : ''}</p><div id="side" class="side" role="status"></div>
    <div id="join" hidden><button type="button" class="btn gold wide" data-join>Register for this date</button><p class="small">Nothing to pay now. We contact you to confirm your place.</p></div>
    <div id="ask"><h2 class="vh">${shut ? 'Hear when it opens' : 'Send an enquiry'}</h2><div id="enquiry"></div></div>
    ${wa ? `<button type="button" class="btn chatbtn wide" data-chat>${WA} Start a chat</button>` : ''}</div></aside></div></div>
  <section class="band" id="more"><div class="wrap"><div class="head"><h2>You may also like</h2></div><div class="rail">${like.map(x => card(x, s)).join('')}</div></div></section>
  <div class="bar" id="bar"><p id="barp"></p>${wa ? `<button type="button" class="ic green" data-chat aria-label="Start a chat on WhatsApp">${WA}</button>` : ''}<button type="button" class="btn gold" data-act></button></div>`;

  enquiryForm($('enquiry'), { items: [p ? planName(p) : t.name], selected: p ? planName(p) : t.name, settings: s, user, brief: true, extra: note, act: act() });
  panel();
  $('e-count').max = 60; if (couple) $('e-count').closest('label').hidden = true;
  $('e-count').addEventListener('input', e => { const n = +e.target.value; if (n >= 1 && n <= 60 && !couple) { st.n = n; panel(); } });

  $('opts').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const d = b.dataset, before = [...$('opts').querySelectorAll('button')].indexOf(b);
    if (d.n) st.n = Math.min(60, Math.max(1, st.n + +d.n));
    else if (d.size) st.n = +d.size;
    else if ('start' in d) { st.start = d.start; st.far = !!starts.find(x => x.name === d.start)?.far; }
    else if ('ride' in d) st.cab = !!d.ride;
    else if (d.pick) { const [k, i] = d.pick.split('|'); st.pick[k] = +i; }
    else if ('all' in d) st.all = true;
    else if (d.cal) { const [y, m] = st.cal.split('-').map(Number); st.cal = iso(new Date(y, m - 1 + +d.cal, 1)).slice(0, 7); }
    else if (d.day || d.date) {
      const g = d.day ? dates.find(x => x.starts_on === d.day && isOpen(x)) : st.date === d.date ? null : dates.find(x => x.id === d.date);
      st.date = g?.id || ''; st.day = g || st.day === d.day ? '' : d.day || '';
      if (g) { st.n = Math.min(st.n, left(g)); st.cal = g.starts_on.slice(0, 7); }
      $('e-month').value = st.day ? MONTHS[+st.day.slice(5, 7) - 1] : 'Not sure yet';
    }
    else return;
    panel();
    // The buttons are drawn again, so put the keyboard back on the one that was pressed.
    const same = [...$('opts').querySelectorAll('button')], again = same.find(x => Object.keys(d).length && Object.entries(d).every(([k, v]) => x.dataset[k] === v)) || same[before];
    again?.focus({ preventScroll: true });
  });
  $('opts').addEventListener('change', e => {
    const x = e.target;
    if ('hire' in x.dataset) { st.guide = x.checked; panel(); $('opts').querySelector('[data-hire]')?.focus({ preventScroll: true }); }
    if (x.dataset.more) { st.more = x.checked ? [...st.more, x.dataset.more] : st.more.filter(k => k !== x.dataset.more); panel(); $('opts').querySelector(`[data-more="${x.dataset.more}"]`)?.focus({ preventScroll: true }); }
  });
  // Scroll without changing the address, which holds the trip's name.
  $('main').addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), shot = e.target.closest('[data-shot]');
    if (a) { e.preventDefault(); $(a.hash.slice(1)).scrollIntoView(); }
    if (shot || e.target.closest('#gal-all')) album(shots, t.name, shot ? +shot.dataset.shot : 0);
    const talk = e.target.closest('[data-chat]'); if (talk) { document.querySelector('.help')?.remove(); askOn(talk, t.name, wa, () => st.text); }
    if (e.target.closest('[data-share]')) share();
    if (e.target.closest('[data-join]')) register(dates.find(d => d.id === st.date), s);
    if (e.target.closest('[data-act]')) st.date ? register(dates.find(d => d.id === st.date), s) : $('book').scrollIntoView();
  });
  async function share() {
    const url = new URL(me.url, location.href).href;
    try {
      if (navigator.share) return await navigator.share({ title: t.name, text: `Shall we do this one? ${t.name}`, url });
      await navigator.clipboard.writeText(url); $('shared').textContent = 'Link copied.';
    } catch (x) { if (x.name !== 'AbortError') $('shared').textContent = 'Copy the address of this page to share it.'; }
  }
  // Trip plan and reviews. The arrow keys move between them too.
  const tabs = [$('tab-plan'), $('tab-says')];
  const show2 = b => { tabs.forEach(x => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $(x.getAttribute('aria-controls')).hidden = !on; }); };
  tabs.forEach((b, i) => { b.onclick = () => show2(b); b.onkeydown = e => { if (/^Arrow(Left|Right)$/.test(e.key)) { show2(tabs[1 - i]); tabs[1 - i].focus(); } }; });
  // A small offer of help. Once closed, it stays closed for the visit.
  let quiet = !wa; try { quiet ||= !!sessionStorage.getItem('taarova-help'); } catch { /* storage is optional */ }
  if (!quiet) setTimeout(() => {
    if (document.querySelector('dialog[open], .chat:not([hidden])')) return;
    const h = document.createElement('aside');
    h.className = 'help'; h.setAttribute('aria-label', 'Need help planning?');
    h.innerHTML = `<span class="help-i">${WA}</span><p><strong>Need help planning?</strong>We're here to help.</p><button type="button" class="btn chatbtn" data-now>Chat now</button><button type="button" class="help-x" aria-label="Close">×</button>`;
    document.body.append(h);
    h.addEventListener('click', e => { if (e.target.closest('button')) { if (e.target.closest('[data-now]')) askOn($('main').querySelector('[data-chat]'), t.name, wa, () => st.text); h.remove(); try { sessionStorage.setItem('taarova-help', '1'); } catch { /* optional */ } } });
  }, 8000);
  wireCards($('more'), s);
  spy($('jump'));
  const folds = [...document.querySelectorAll('#itinerary .dd')];
  if (folds.length > 1) { $('all').hidden = false; $('all').onclick = () => { const open = folds.some(d => !d.open); folds.forEach(d => { d.open = open; }); $('all').textContent = open ? 'Close all days' : 'Open all days'; }; }
  // On phones the price and button stay at the bottom until the visitor reaches the form.
  const bar = () => { const r = $('book').getBoundingClientRect(), off = r.top < innerHeight - 160 && r.bottom > 0; $('bar').hidden = off; document.body.classList.toggle('has-bar', !off); };
  addEventListener('scroll', bar, { passive: true }); bar();
  if (location.hash === '#options') $('options').scrollIntoView();
}
footer(s, { places: names(c.destinations), item: t?.name });
