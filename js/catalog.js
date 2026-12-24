// Every trip we sell, as one list: the row of places, the package cards and the "call me back" form.
import { sb, $, esc, inr, pic, plural, getUser } from './common.js?v=24';
import { chat } from './chat.js?v=24';
import { upcoming } from './groups.js?v=24';
import { heart } from './saved.js?v=24';

const icon = d => `<svg viewBox="0 0 48 34" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
const PEAKS = 'M2 31 15 11l5 6L31 3l15 28zM31 3l-3 11 4 4 3-5';
// id, name, line drawing, and the packages that visit it.
const PLACES = [
  ['kasol', 'Kasol', 'M14 25V8M14 8l-5 7h3l-4 7h12l-4-7h3zM28 22l7-13 9 13M3 30c5-3 9 3 14 0s9 3 14 0 9 3 14 0', x => x.place === 'kasol-tosh'],
  ['tosh', 'Tosh', 'M3 31h42M7 31V21l6-5 6 5v10M11 31v-5h4v5M24 31V18l7-6 7 6v13M28 22h6M28 26h6M14 11l7-9 6 7', /\bTosh\b/],
  ['manikaran', 'Manikaran', 'M7 22h34c-2 6-7 9-17 9S9 28 7 22zM16 16c-3-4 3-6 0-11M24 16c-3-4 3-7 0-13M32 16c-3-4 3-6 0-11', /Manikaran/],
  ['kutla', 'Kutla', 'M4 30 24 7l20 23zM24 13l-7 17M24 13l7 17M24 7l-2-4M24 7l2-4', /Kutla/],
  ['manali', 'Manali', 'M24 1v4M17 12l7-7 7 7zM13 20l5-8h12l5 8zM8 28l6-8h20l6 8zM12 28v4M36 28v4M21 32v-4h6v4M5 32h38', x => x.place === 'manali'],
  ['sissu', 'Sissu', 'M2 31 16 9l6 7 7-10 17 25zM16 31v-4a8 8 0 0 1 16 0v4M24 31v-3M24 25v-2', /Sissu/],
  ['kedarnath', 'Kedarnath', 'M9 31h30M13 31V19h22v12M16 19c0-8 5-11 8-15 3 4 8 7 8 15M24 4V1M21 31v-7h6v7', /Kedarnath/],
  ['badrinath', 'Badrinath', 'M7 31h34M10 31V14h28v17M8 14h32M15 14l9-9 9 9M24 5V1M19 31v-7a5 5 0 0 1 10 0v7M14 19v4M34 19v4', /Badrinath/],
  ['ladakh', 'Ladakh', 'M8 31h32M12 31v-4h24v4M15 27c0-6 4-9 9-9s9 3 9 9M20 18v-3h8v3M21 15l3-13 3 13', x => x.place === 'ladakh']
];

// "Kasol 1, Tosh 2" means one night in Kasol and two in Tosh. Trips without it use the places they sleep.
export function stops(x) {
  if (x.stops) return x.stops.split(',').map(s => s.trim().match(/^(.*?)\s*(\d+)$/)).filter(Boolean).map(([, p, n]) => [p, +n]);
  const n = {};
  for (const { stay } of x.itinerary || []) if (stay && !/^(on the road|overnight)/i.test(stay)) n[stay] = (n[stay] || 0) + 1;
  return Object.entries(n);
}
export const baseOf = (x, c) => x.start_city || (x.destination_slug === 'kasol-tosh' ? 'Kasol' : c.destinations.find(d => d.slug === x.destination_slug)?.name || '');
// What travellers said about one trip. Reviews are typed in admin and nothing shows until there is one.
export const reviewsOf = (name, s) => (s.reviews || []).filter(r => r.trip === name && r.text);
export const stars = list => list.reduce((a, r) => a + r.stars, 0) / list.length;
export const starText = list => `<span class="stars"><svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="m10 1 2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L10 15.100 4.400 18.200l1.200-6.300L1 7.600l6.300-.8z"/></svg><b>${stars(list).toFixed(1)}</b> (${plural(list.length, 'review')})</span>`;
// The crossed-out price appears only when a higher regular price is saved in admin.
export const saving = (x, price) => x.regular_price > price ? `<span class="was"><s>${inr(x.regular_price)}</s> <b>Save ${inr(x.regular_price - price)}</b></span>` : '';

export function catalog(c) {
  const dated = new Set(upcoming(c).map(d => d.details));
  const make = (kind, x) => {
    const tiers = x.group_prices || [], low = tiers.length ? tiers.reduce((a, b) => b.price < a.price ? b : a) : null;
    const days = kind === 'plan' ? x.days : x.itinerary?.length || x.nights + 1;
    const key = `${kind}:${x.slug}`, open = x.bookable !== false;
    return {
      x, key, name: x.name, days, nights: kind === 'plan' ? days - 1 : x.nights, place: x.destination_slug, url: `trip.html?${kind}=${encodeURIComponent(x.slug)}`,
      stops: stops(x), base: baseOf(x, c), open, price: open ? low?.price ?? x.price ?? null : null,
      unit: low ? low.people > 1 ? `each, for ${low.people} or more people` : 'each' : x.price_unit === 'couple' ? 'for two people' : x.price_unit === 'group' ? 'for the group' : 'per person',
      who: x.likes || x.audience || [], tag: !open ? 'Opens in season' : dated.has(key) ? 'Group dates open' : x.badge || '',
      words: [x.name, x.summary, x.stops, ...stops(x).map(s => s[0]), ...(kind === 'trip' ? x.itinerary.map(d => d.title) : [])].join(' ')
    };
  };
  const all = [...(c.plans || []).map(p => make('plan', p)), ...c.trips.map(t => make('trip', t))];
  const rank = p => p.open && p.x.featured ? -1 : p.open ? p.price != null ? p.x.pick ? 0 : 1 : 2 : 3;
  return all.map((p, i) => [p, i]).sort(([a, i], [b, j]) => rank(a) - rank(b) || i - j).map(([p]) => p);
}

// Only places with a package get an icon. A new destination added in admin joins the row by itself.
export function places(c, all = catalog(c)) {
  const hit = (m, x) => typeof m === 'function' ? m(x) : m.test(x.words);
  const list = PLACES.map(([id, name, d, m]) => ({ id, name, d, has: all.filter(x => hit(m, x)) }));
  const known = ['kasol-tosh', 'manali', 'ladakh', 'kedarnath-badrinath'];
  for (const d of c.destinations) if (!known.includes(d.slug)) list.push({ id: d.slug, name: d.name, d: PEAKS, has: all.filter(x => x.place === d.slug) });
  return list.filter(p => p.has.length);
}
export function placeBar(el, c, on = null) {
  const tile = (id, name, d, url) => `<a href="${url}" data-place="${esc(id)}"${on === id ? ' aria-current="true"' : ''}>${icon(d)}<span>${esc(name)}</span></a>`;
  el.innerHTML = `<div class="wrap">${tile('', 'All trips', PEAKS, 'packages.html')}${places(c).map(p => tile(p.id, p.name, p.d, `packages.html?place=${encodeURIComponent(p.id)}`)).join('')}</div>`;
  const now = el.querySelector('[aria-current]'), row = el.firstChild;
  if (now) row.scrollLeft = now.offsetLeft - row.clientWidth / 2 + now.offsetWidth / 2;
}

export const length = p => `${plural(p.days, 'day')}${p.nights ? `, ${plural(p.nights, 'night')}` : ''}`;
export const stopLine = p => p.stops.length ? p.stops.map(([n, k]) => `${plural(k, 'night')} ${esc(n)}`).join(', ') : p.base ? `Day trip from ${esc(p.base)}` : '';
const PHONE = icon('M17 4c-3 0-5 2-5 5 1 11 9 19 20 20 3 0 5-2 5-5l-6-4-4 3c-3-1-6-4-7-7l3-4z').replace('0 0 48 34', '8 0 33 33');
export const WA = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.200 19.600L3 29l6.600-1.700A13 13 0 1 0 16 3Zm0 2.300a10.700 10.700 0 1 1-5.500 19.900l-.4-.2-3.700 1 1-3.600-.3-.4A10.700 10.700 0 0 1 16 5.300Zm5.300 13.400c-.3-.2-1.700-.8-1.900-.9s-.5-.2-.7.2-.7.900-.9 1.100-.3.2-.6 0a7.700 7.700 0 0 1-3.800-3.300c-.3-.5.3-.5.8-1.500.1-.2 0-.4 0-.5l-.9-2.100c-.2-.5-.4-.5-.6-.5h-.6a1 1 0 0 0-.8.4 3.200 3.200 0 0 0-1 2.400 5.500 5.500 0 0 0 1.200 2.900 12.700 12.700 0 0 0 4.800 4.300c1.800.8 2.500.9 3.400.7a2.900 2.900 0 0 0 1.900-1.300 2.400 2.400 0 0 0 .2-1.300c-.1-.2-.3-.3-.5-.6Z"/></svg>';
const number = s => /^[0-9]{8,15}$/.test(s.whatsapp || '') ? s.whatsapp : '';

export function card(p, s) {
  const said = reviewsOf(p.name, s), wa = number(s);
  return `<article class="pk"><div class="pic">${pic(p.x)}${p.tag ? `<span class="pk-tag">${esc(p.tag)}</span>` : ''}</div>${heart(p.key, p.name)}
    <div class="pk-txt"><p class="pk-days"><b>${length(p)}</b>${said.length ? starText(said) : ''}</p><h3><a href="${p.url}">${esc(p.name)}</a></h3><p class="pk-stops">${stopLine(p)}</p>
    <p class="pk-price">${!p.open ? '<b>Price before the season</b>' : p.price == null ? '<b>Price on request</b><span>We send it on WhatsApp</span>' : `<b>${inr(p.price)}</b><span>${p.unit}</span>${saving(p.x, p.price)}`}</p>
    <div class="pk-act">${wa ? `<a class="ic" href="tel:+${wa}" aria-label="Call us about ${esc(p.name)}">${PHONE}</a><button type="button" class="ic green" data-wa="${esc(p.name)}" aria-label="WhatsApp us about ${esc(p.name)}">${WA}</button>` : ''}<button type="button" class="btn line" data-call="${esc(p.name)}">Request a call</button></div></div></article>`;
}
export function wireCards(root, s) {
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-wa], [data-call]');
    if (b) b.dataset.call ? callback(b.dataset.call) : askOn(b, b.dataset.wa, number(s));
  });
}
// The same short chat as the green button, already set to one trip.
export function askOn(from, item, wa, ready) {
  document.querySelector('.chat-for')?.remove();
  const box = document.createElement('div'), b = document.createElement('button');
  box.className = 'chat-for'; b.className = 'vh'; b.tabIndex = -1; b.onfocus = () => from.focus({ preventScroll: true });
  box.append(b); document.body.append(box);
  chat(b, { wa, item, ready }); b.click();
}

export function callback(item) {
  const box = document.createElement('dialog');
  box.className = 'call'; box.setAttribute('aria-label', 'Request a call');
  box.innerHTML = `<form class="form"><div class="full"><h2>Request a call</h2><p style="margin-top:8px">${esc(item)}</p></div>
    <label class="full">Your name<input name="name" required maxlength="100" autocomplete="name"></label>
    <label class="full">Phone number<input name="phone" required type="tel" inputmode="tel" autocomplete="tel" pattern="[0-9+ \\(\\)\\-]{8,20}" title="A phone number with at least 8 digits"></label>
    <label class="full">Best time to call<select name="time"><option>Any time</option><option>Morning</option><option>Afternoon</option><option>Evening</option></select></label>
    <label class="trap" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label>
    <div class="full actions"><button class="btn gold">Request a call</button><button type="button" class="btn line" data-shut>Close</button></div>
    <p class="full small">We use your number only to talk about your trip. <a href="privacy.html">Privacy</a></p><p class="full msg" role="status"></p></form>`;
  document.body.append(box);
  box.onclose = () => box.remove();
  box.querySelector('[data-shut]').onclick = () => box.close();
  box.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const f = e.target.elements, say = t => { box.querySelector('.msg').innerHTML = t; }, go = box.querySelector('.gold');
    if (f.website.value) return;
    const digits = f.phone.value.replace(/\D/g, '').length, name = f.name.value.trim();
    if (!name) return say('Type your name.');
    if (digits < 8 || digits > 15) return say('Check your phone number. It needs 8 to 15 digits.');
    go.disabled = true; say('Sending…');
    let error;
    try { error = sb ? (await sb.from('enquiries').insert({ user_id: (await getUser(10000))?.id || null, name, phone: f.phone.value.trim(), item: item.slice(0, 120), notes: `Please call me. Best time: ${f.time.value}.` })).error : { message: 'offline' }; } catch (x) { error = x; }
    if (error) { go.disabled = false; return say(`<b>Your request was not sent.</b> ${/Too many/.test(error.message) ? 'Too many requests came in. Try again in an hour.' : 'Check your connection and try again.'}`); }
    go.remove(); say(`<b>We have your request.</b> We'll call you on ${esc(f.phone.value)}.`);
  };
  box.showModal();
}
