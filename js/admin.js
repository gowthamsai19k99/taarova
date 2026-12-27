import { sb, $, esc, inr, pic, safeUrl, MONTHS, WHO, TAGS, LIKES, LEVELS, STATUS, plural, getUser, isAdmin } from './common.js?v=29';
import { reminders } from './reminders.js?v=29';

// The database checks admin rights on every read and write. This page only decides what to show.
const main = $('main');
const opt = o => Object.entries(o);
const SORT = ['sort', 'Position (lower numbers come first)', 'int'];
const LIVE = ['published', 'Show on the website', 'bool'];
const PHOTO = ['image_url', 'Photo', 'image'];
let dests = [], extras = {}, links = {};
const SIGNED = { new: 'Waiting', confirmed: 'Confirmed', cancelled: 'Cancelled' };

const KINDS = {
  departures: { one: 'group trip', title: 'Group trips', fields: () => [
    ['name', 'Name', 'text', 1], PHOTO, ['starts_on', 'First day', 'date'], ['ends_on', 'Last day', 'date'], ['register_by', 'Last day to register', 'date'], ['seats', 'Places in total', 'int', 1],
    ['booked_direct', 'Places booked by phone or WhatsApp. Sign-ups you confirm here are added on their own', 'int', 1], ['price', 'Price per person in ₹ (empty means on request)', 'int'], ['destination_slug', 'Place', 'select', dests], ['details', 'Full itinerary to link to', 'select', links], ['meet', 'Starts from', 'text'],
    ['summary', 'Short description', 'area'], ['registration_open', 'Registration is open', 'bool'], ['popup', 'Show it in the pop-up on the homepage', 'bool'], LIVE] },
  plans: { one: 'plan', title: 'Day plans', sub: p => `${dests[p.destination_slug] || ''}, ${plural(p.days, 'day')}, ${p.group_prices?.length ? 'price by group size' : p.price == null ? 'no price yet' : inr(p.price) + ' per person'}${p.bookable === false ? ', opens in season' : ''}`, fields: () => [
    ['name', 'Name', 'text', 1], PHOTO, ['video_url', 'Short MP4 video, shown when the plan is opened', 'image', 0, 'video/mp4'], ['price', 'Price per person in ₹ (empty means we send it later)', 'int'], ['destination_slug', 'Place', 'select', dests], ['days', 'Number of days', 'int', 1],
    ['photos', 'More photos and short videos for the trip page', 'photos'], ['regular_price', 'Regular price in ₹. Shown crossed out next to a lower price. Fill it only with a price you really charge at other times', 'int'], ['stops', 'Nights in each place, such as Kasol 1, Tosh 2', 'text'], ['highlights', 'Highlights. One per line', 'lines'],
    ['choices', 'Choices people can pick. One per line: Stay | Premium | 800. The number is extra per person in ₹. Leave it empty for "Price in your quote"', 'choices'], ['group_prices', 'Price by group size. One per line: From how many people | Price each in ₹ | What this price covers', 'tiers'], ['level', 'How hard is it?', 'select', Object.fromEntries(Object.entries(LEVELS).map(([k, v]) => [k, v[0]]))], ['walk', 'How much walking', 'text'], ['season', 'Best time', 'text'], SORT, ['summary', 'Short description', 'area'],
    ['steps', 'What happens. One part per line: Title | What happens', 'days'], ['itinerary', 'Full itinerary. One line per time: Day 1, 9:00 am | What happens. To name a day, add Day 1 | Its name. For a one-day trip, leave out the day', 'days'], ['includes', 'What we arrange. One per line. If a line has the word guide, the guide is shown as included', 'lines'], ['good_to_know', 'Good to know', 'area'], ['likes', 'Good for', 'checks', LIKES], ['extras', 'Extras people can add. Set their names and prices under Experiences', 'checks', extras], ['pick', 'Main package. Show it in the Kasol or Manali section of the homepage', 'bool'], ['bookable', 'Open for booking. Untick to show the details with "Opens in season"', 'bool'], LIVE] },
  posts: { one: 'post', title: 'Blog', view: x => `blog.html?post=${encodeURIComponent(x.slug)}`, fresh: () => ({ published: false, published_on: new Date().toLocaleDateString('en-CA') }), sub: x => `${x.published ? 'On the website' : 'Draft, only admins can read it'}, ${x.published_on}`, fields: () => [
    ['name', 'Title', 'text', 1], PHOTO, ['published_on', 'Date shown', 'date'], ['summary', 'One or two lines for the list', 'area'],
    ['body', 'Post. Leave an empty line between paragraphs. Start a line with ## for a heading or - for a list. Write a link as [words](https://address)', 'long'], LIVE] },
  trips: { one: 'trip', title: 'Trips', sub: t => `${t.price == null ? 'Price on request' : inr(t.price) + ' per ' + t.price_unit}, ${plural(t.nights, 'night')}`, fields: () => [
    ['name', 'Name', 'text', 1], PHOTO, ['price', 'Price in ₹ (empty means on request)', 'int'], ['price_unit', 'Price is per', 'select', { person: 'Person', couple: 'Couple', group: 'Group' }],
    ['photos', 'More photos and short videos for the trip page', 'photos'], ['regular_price', 'Regular price in ₹. Shown crossed out next to a lower price. Fill it only with a price you really charge at other times', 'int'], ['stops', 'Nights in each place, such as Kasol 1, Tosh 2', 'text'], ['highlights', 'Highlights. One per line', 'lines'],
    ['choices', 'Choices people can pick. One per line: Stay | Premium | 800. The number is extra per person in ₹. Leave it empty for "Price in your quote"', 'choices'], ['group_prices', 'Price by group size. One per line: From how many people | Price each in ₹ | What this price covers', 'tiers'], ['nights', 'Nights', 'int', 1], ['dates', 'Dates shown', 'text'], ['destination_slug', 'Destination', 'select', dests], ['start_city', 'Starts in', 'text'], ['end_city', 'Ends in', 'text'], ['other_start', 'Same trip from another city', 'select', links], ['group_size', 'Group size, such as 6 to 12 people (empty hides it)', 'text'], ['badge', 'Label on the photo', 'text'], ['featured', 'Show it big on the homepage. If more than one is ticked, the first one is shown', 'bool'], SORT,
    ['summary', 'Short description', 'area'], ['itinerary', 'Day by day. One day per line: Title | What happens | Distance and time | Where they sleep | Meals. Leave a part empty to hide it', 'route'], ['includes', 'Included. One per line', 'lines'], ['excludes', 'Not included. One per line', 'lines'], ['packing', 'Extra things to pack for this trip. One per line', 'lines'],
    ['good_to_know', 'Good to know', 'area'], ['audience', 'Good for', 'checks', WHO], ['tags', 'Filters', 'checks', TAGS], ['months', 'Months it runs', 'months', Object.fromEntries(MONTHS.map((m, i) => [i + 1, m]))], ['bookable', 'Open for booking. Untick to show the details with "Opens in season"', 'bool'], LIVE] },
  experiences: { one: 'experience', title: 'Experiences', sub: x => x.price == null ? x.price_note || 'Price on request' : `${inr(x.price)} per ${x.price_unit}`, fields: () => [
    ['name', 'Name', 'text', 1], PHOTO, ['price', 'Price in ₹ (empty shows the note)', 'int'], ['price_unit', 'Price is for', 'select', { person: 'Each person', group: 'The whole group' }], ['price_note', 'Note when there is no price', 'text'], ['destination_slug', 'Destination', 'select', dests],
    ['summary', 'Short description', 'area'], ['place', 'Place', 'text'], ['duration', 'Duration', 'text'], SORT, ['tags', 'Filters', 'checks', TAGS], ['featured', 'Show it under Featured experiences on the homepage', 'bool'], LIVE] },
  destinations: { one: 'destination', title: 'Destinations', sub: d => d.tagline, fields: () => [['name', 'Name', 'text', 1], PHOTO, ['tagline', 'Short description', 'area'], ['about', 'Longer text for the homepage section (Kasol and Tosh, or Manali)', 'area'], ['activities', 'Things people can choose in Make your own trip. One per line', 'lines'], SORT, LIVE] },
  gallery: { one: 'photo', title: 'Photos', sub: g => /\.mp4$/i.test(g.image_url) ? 'Video' : ({ square: 'Square', tall: 'Tall', wide: 'Wide' })[g.shape], fields: () => [['image_url', 'Photo or short MP4 video', 'image', 1, 'image/jpeg,image/png,image/webp,video/mp4'], ['caption', 'Caption', 'text', 1], ['shape', 'Shape', 'select', { square: 'Square', tall: 'Tall', wide: 'Wide' }], ['cover', 'Opening photo: type 1 to fill the top of the homepage with this photo when there is no opening video. Use a wide, sharp one', 'int'], SORT, LIVE] },
  site_settings: { title: 'Website details', fields: () => [
    ['whatsapp', 'WhatsApp number with country code, digits only (919876543210)', 'text'], ['instagram', 'Instagram name', 'text'], ['email', 'Public email', 'text'], ['hero_title', 'Homepage headline', 'text', 1], ['hero_note', 'Line under the headline', 'text'],
    ['opening_url', 'Opening video on computers, a wide MP4 (remove it to show the opening photo instead)', 'image', 0, 'video/mp4'], ['opening_tall_url', 'Opening video on phones, an upright MP4 (empty uses the wide one)', 'image', 0, 'video/mp4'],
    ['hero_media_url', 'Photo or MP4 video on the cinema screen', 'image'], ['hero_poster_url', 'Still picture shown while the video loads', 'image'], ['cinema_price', 'Cinema seat price in ₹', 'int'], ['cinema_couple_price', 'Cinema price for two in ₹', 'int'],
    ['guide_free_from', 'Guide is free for one day from how many people', 'int', 1], ['guide_price', 'Guide price in ₹ per day for the whole group (empty shows "extra cost")', 'int'],
    ['from_city', 'City we bring people from, for Kasol and Tosh trips (empty hides the choice)', 'text'], ['city_pickup', 'Pickup point in that city', 'text'], ['city_drop', 'Drop point in that city', 'text'], ['city_bus_price', 'Bus there and back in ₹ per person, as the customer pays it (empty: sent in the quote)', 'int'], ['city_cab_price', 'Private cab there and back in ₹ per cab, as the customer pays it (empty: sent in the quote)', 'int'], ['city_cab_from', 'Offer the cab from how many people', 'int', 1], ['city_cab_seats', 'How many people fit in one cab', 'int', 1],
    ['packing', 'What to pack, shown on every trip page. One per line', 'lines'], ['faqs', 'Questions, shown on every trip page. One per line: Question | Answer', 'days'],
    ['start_points', 'Other places people can start from. One per line: Destination | Town | Extra per person in ₹, there and back. For example: kasol-tosh | Bhuntar | 500. Leave the number empty for "Price in your quote"', 'choices'],
    ['reviews', 'Reviews from real travellers. One per line: Name | Stars | Exact trip name | What they said. They show on that trip only', 'reviews'],
    ['community_url', 'WhatsApp community or channel link for everyone with an account (https://chat.whatsapp.com/… or https://whatsapp.com/channel/…)', 'text'],
    ['accounts_open', 'Let travellers create accounts (set up email sending first, see README)', 'bool']] }
};
const TABS = { enquiries: 'Enquiries', departures: 'Group trips', reminders: 'Reminders', trip_reviews: 'Reviews', plans: 'Day plans', trips: 'Trips', experiences: 'Experiences', destinations: 'Destinations', gallery: 'Photos', posts: 'Blog', site_settings: 'Website details' };

function login(message = '') {
  main.innerHTML = `<section class="band"><div class="narrow"><div class="head"><div><h1>Admin log in</h1><p class="soft">For the No Signal Trips team. Travellers can <a href="account.html">log in here</a>.</p></div></div>
    <form class="form" id="f"><label>Email<input id="l-email" type="email" required autocomplete="email"></label><label>Password<input id="l-pass" type="password" required autocomplete="current-password"></label>
    <button class="btn red">Log in</button><p class="msg" id="l-msg" role="status">${esc(message)}</p></form></div></section>`;
  $('f').onsubmit = async e => {
    e.preventDefault(); $('l-msg').textContent = 'One moment…';
    const { error } = await sb.auth.signInWithPassword({ email: $('l-email').value.trim(), password: $('l-pass').value });
    error ? $('l-msg').textContent = error.message : start();
  };
}

async function start() {
  const user = await getUser(15000);
  if (!user) return login();
  if (!await isAdmin()) {
    main.innerHTML = `<section class="band"><div class="narrow"><h1>No admin access</h1><p class="soft" style="margin:16px 0">${esc(user.email)} is a traveller account. Ask the site owner to add it as an admin.</p><div class="actions"><a class="btn red" href="account.html">My trips</a><button class="btn line" id="out">Log out</button></div></div></section>`;
    $('out').onclick = out; return;
  }
  // With two-step login on, the database also refuses admin work until the code is given.
  const [f, level] = await Promise.all([sb.auth.mfa.listFactors(), sb.auth.mfa.getAuthenticatorAssuranceLevel()]);
  if (f.error || level.error) return login('We couldn\'t check your login. Check your connection and try again.');
  if (f.data.totp[0] && level.data.currentLevel !== 'aal2') return askCode(f.data.totp[0]);
  main.innerHTML = `<section class="band"><div class="wrap"><div class="head"><h1>Admin</h1><div class="actions"><a class="btn line" href="index.html">View website</a><button class="btn line" id="two">Two-step login: ${f.data.totp[0] ? 'on' : 'off'}</button><button class="btn line" id="out">Log out</button></div></div>
    <div class="tabs" id="tabs">${opt(TABS).map(([k, v]) => `<button data-t="${k}">${v}</button>`).join('')}</div><div id="body"></div></div></section>`;
  $('out').onclick = out;
  $('two').onclick = twoStep;
  $('tabs').onclick = e => { if (e.target.dataset.t) open(e.target.dataset.t); };
  open('enquiries');
}
const CODE = id => `<label>6-digit code<input id="${id}" required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" title="The 6 digits from your app"></label>`;
function askCode(factor) {
  main.innerHTML = `<section class="band"><div class="narrow"><div class="head"><div><h1>Enter your code</h1><p class="soft">Open the app where you keep your login codes and type the one for No Signal Trips.</p></div></div>
    <form class="form" id="f">${CODE('l-code')}<div class="actions"><button class="btn red">Continue</button><button type="button" class="btn line" id="out">Log out</button></div><p class="msg" id="l-msg" role="status"></p></form></div></section>`;
  $('out').onclick = out; $('l-code').focus();
  $('f').onsubmit = async e => {
    e.preventDefault(); $('l-msg').textContent = 'One moment…';
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code: $('l-code').value });
    if (error) { $('l-msg').textContent = 'That code didn\'t work. Wait for a new one and try again.'; $('l-code').value = ''; $('l-code').focus(); } else start();
  };
}
async function twoStep() {
  const d = document.createElement('dialog'), say = t => { d.querySelector('.msg').textContent = t; };
  const { data, error } = await sb.auth.mfa.listFactors();
  const on = data?.totp[0];
  d.innerHTML = `<form class="form"><h2 class="full">Two-step login</h2>${on ? '<p class="full">It is on. Logging in needs your password and a code from your phone.</p>' : '<p class="full">Even if someone learns your password, they can\'t get in without a code from your phone. You need an app that makes login codes, such as Apple Passwords or Google Authenticator.</p><div class="full" data-qr></div>'}
    <div class="full actions"><button class="btn ${on ? 'line' : 'red'}">${on ? 'Turn off' : 'Set it up'}</button><button type="button" class="btn line" data-close>Close</button></div><p class="full msg" role="status">${error ? 'We couldn\'t check this. Close it and try again.' : ''}</p></form>`;
  document.body.append(d); d.showModal(); d.onclose = () => d.remove();
  d.querySelector('[data-close]').onclick = () => d.close();
  let fresh;
  d.querySelector('form').onsubmit = async e => {
    e.preventDefault(); if (error) return; say('One moment…');
    if (on) {
      if (!confirm('Turn off two-step login? Your admin will be protected by your password only.')) return say('');
      const r = await sb.auth.mfa.unenroll({ factorId: on.id });
      if (r.error) return say(r.error.message);
      await sb.auth.refreshSession(); d.close(); return start();
    }
    if (!fresh) {
      for (const x of data.all.filter(y => y.status !== 'verified')) await sb.auth.mfa.unenroll({ factorId: x.id });
      const r = await sb.auth.mfa.enroll({ factorType: 'totp', issuer: 'No Signal Trips', friendlyName: 'Admin phone' });
      if (r.error) return say(r.error.message);
      fresh = r.data; say('');
      d.querySelector('[data-qr]').innerHTML = `<p>Scan this with your app, then type the code it shows.</p><img alt="Square code to scan with your login code app" style="width:200px;height:200px;margin:14px 0;background:#fff"><p>On this phone already? <a data-app>Add it to your app</a>, or type this key: <b style="overflow-wrap:anywhere">${esc(fresh.totp.secret)}</b></p><div style="margin-top:14px">${CODE('two-code')}</div>`;
      d.querySelector('[data-qr] img').src = fresh.totp.qr_code; d.querySelector('[data-app]').href = fresh.totp.uri;
      d.querySelector('.btn').textContent = 'Turn on'; return;
    }
    const r = await sb.auth.mfa.challengeAndVerify({ factorId: fresh.id, code: $('two-code').value });
    if (r.error) return say('That code didn\'t work. Wait for a new one and try again.');
    d.close(); start();
  };
}
const out = async () => { await sb.auth.signOut(); login(); };
const fail = e => `<p class="empty">Something went wrong: ${esc(e.message)}</p>`;
let current;

async function open(tab) {
  current = tab;
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tab));
  $('body').innerHTML = '<p class="soft">Loading…</p>';
  if (tab === 'enquiries') return enquiries();
  if (tab === 'reminders') return reminders($('body'), () => current === 'reminders');
  if (tab === 'trip_reviews') return said();
  const order = tab === 'site_settings' ? 'id' : tab === 'departures' ? 'starts_on' : tab === 'posts' ? 'published_on' : 'sort';
  const [r, d, x, p, t] = await Promise.all([sb.from(tab).select('*').order(order), sb.from('destinations').select('slug,name').order('sort'), sb.from('experiences').select('slug,name').order('sort'), sb.from('plans').select('slug,name,days').order('sort'), sb.from('trips').select('slug,name').order('sort')]);
  if (current !== tab) return;
  const bad = [r, d, x, p, t].find(y => y.error);
  if (bad) { $('body').innerHTML = fail(bad.error); return; }
  links = Object.fromEntries([['', 'None'], ...p.data.map(y => ['plan:' + y.slug, `${esc(y.name)} (${plural(y.days, 'day')})`]), ...t.data.map(y => ['trip:' + y.slug, esc(y.name)])]);
  dests = Object.fromEntries(d.data.map(x => [x.slug, x.name]));
  extras = Object.fromEntries(x.data.map(e => [e.slug, esc(e.name)]));
  if (tab === 'departures') return groups(r.data);
  const k = KINDS[tab];
  if (tab === 'site_settings') { $('body').innerHTML = '<div id="one"></div>'; return editor($('one'), tab, r.data[0], () => open(tab)); }
  $('body').innerHTML = `<div class="head"><p class="soft">${r.data.length} in total. Changes appear on the website straight away.</p><button class="btn red" id="add">Add ${k.one}</button></div>
    <div class="list">${r.data.map((x, i) => `<article class="item"><div class="thumb">${pic(x)}</div><div class="grow"><h3>${esc(x.name || x.caption)}</h3><p class="small">${esc(k.sub(x))}</p></div>${x.published ? '' : '<span class="state cancelled">Hidden</span>'}${k.view ? `<a class="btn line" href="${k.view(x)}" target="_blank">Read</a>` : ''}<button class="btn white" data-i="${i}">Edit</button></article>`).join('')}</div>`;
  $('add').onclick = () => dialog(tab, k.fresh?.() || {});
  $('body').querySelector('.list').onclick = e => { if (e.target.dataset.i) dialog(tab, r.data[e.target.dataset.i]); };
}

function dialog(tab, row) {
  const d = document.createElement('dialog');
  d.setAttribute('aria-label', (row.id ? 'Edit ' : 'Add ') + KINDS[tab].one);
  d.innerHTML = '<div></div>'; document.body.append(d);
  // Remove at once: the form fields use ids, so two open editors would mix up their rows.
  const shut = () => { d.close(); d.remove(); };
  d.onclose = () => d.remove();
  editor(d.firstChild, tab, row, () => { shut(); open(tab); }, shut);
  d.showModal();
}

function control([key, label, type, extra, accept], row) {
  const id = 'x-' + key, v = row[key];
  if (type === 'text') return `<label>${label}<input id="${id}" value="${esc(v)}" ${extra ? 'required' : ''}></label>`;
  if (type === 'int') return `<label>${label}<input id="${id}" type="number" min="0" step="1" value="${esc(v ?? (key === 'sort' ? 100 : ''))}" ${extra || key === 'sort' ? 'required' : ''}></label>`;
  if (type === 'date') return `<label>${label}<input id="${id}" type="date" value="${esc(v)}" required></label>`;
  if (type === 'long') return `<label class="full">${label}<textarea id="${id}" style="min-height:420px">${esc(v)}</textarea></label>`;
  if (type === 'route') return `<label class="full">${label}<textarea id="${id}" style="min-height:240px">${esc((v || []).map(d => [d.title, d.text, d.drive, d.stay, d.meals].map(x => x || '').join(' | ').replace(/[ |]+$/, '')).join('\n'))}</textarea></label>`;
  if (type === 'area') return `<label class="full">${label}<textarea id="${id}">${esc(v)}</textarea></label>`;
  if (type === 'lines') return `<label class="full">${label}<textarea id="${id}">${esc((v || []).join('\n'))}</textarea></label>`;
  if (type === 'days') return `<label class="full">${label}<textarea id="${id}" style="min-height:190px">${esc((v || []).map(d => d.title + ' | ' + d.text).join('\n'))}</textarea></label>`;
  if (type === 'tiers') return `<label class="full">${label}<textarea id="${id}">${esc((v || []).map(g => [g.people, g.price, g.note].join(' | ')).join('\n'))}</textarea></label>`;
  if (type === 'photos') return `<fieldset class="full"><legend>${label}</legend><div class="shots" id="${id}-show"></div><input type="file" multiple id="${id}-file" aria-label="Add photos" accept="image/jpeg,image/png,image/webp,video/mp4"><input type="hidden" id="${id}" value="${esc(JSON.stringify(v || []))}"></fieldset>`;
  if (type === 'choices') return `<label class="full">${label}<textarea id="${id}">${esc((v || []).map(o => [o.group, o.name, o.add ?? ''].join(' | ').trim()).join('\n'))}</textarea></label>`;
  if (type === 'reviews') return `<label class="full">${label}<textarea id="${id}" style="min-height:190px">${esc((v || []).map(r => [r.name, r.stars, r.trip, r.text].join(' | ')).join('\n'))}</textarea></label>`;
  if (type === 'select') return `<label>${label}<select id="${id}">${opt(extra).map(([k, l]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  if (type === 'bool') return `<div class="full checks"><label><input type="checkbox" id="${id}" ${v === false ? '' : 'checked'}>${label}</label></div>`;
  if (type === 'checks' || type === 'months') return `<fieldset class="full" id="${id}"><legend>${label}</legend><div class="checks">${opt(extra).map(([k, l]) => `<label><input type="checkbox" value="${k}" ${(v || []).map(String).includes(k) ? 'checked' : ''}>${l}</label>`).join('')}</div></fieldset>`;
  return `<fieldset class="full"><legend>${label}</legend><div class="up"><div class="thumb" id="${id}-show"></div><input type="file" id="${id}-file" aria-label="Choose a file for ${esc(label)}" accept="${accept || 'image/jpeg,image/png,image/webp' + (key === 'hero_media_url' ? ',video/mp4' : '')}"><button type="button" class="linkbtn" id="${id}-none">Remove</button></div><input type="hidden" id="${id}" value="${esc(v)}"></fieldset>`;
}
const read = ([key, , type]) => {
  const e = $('x-' + key), lines = () => e.value.split('\n').map(x => x.trim()).filter(Boolean);
  if (type === 'int') return e.value === '' ? null : +e.value;
  if (type === 'bool') return e.checked;
  if (type === 'lines') return lines();
  if (type === 'days') return lines().map(l => { const i = l.indexOf('|'); return i < 0 ? { title: l, text: '' } : { title: l.slice(0, i).trim(), text: l.slice(i + 1).trim() }; });
  if (type === 'route') return lines().map(l => { const [title, text = '', drive, stay, meals] = l.split('|').map(x => x.trim()); return { title, text, ...(drive && { drive }), ...(stay && { stay }), ...(meals && { meals }) }; });
  if (type === 'tiers') return lines().map(l => l.split('|').map(x => x.trim())).map(([n, p, ...t]) => ({ people: Math.round(+n), price: Math.round(+(p || '').replace(/[₹,\s]/g, '')), note: t.join(' | ') })).filter(g => g.people > 0 && g.price > 0);
  if (type === 'photos') return JSON.parse(e.value);
  if (type === 'choices') return lines().map(l => l.split('|').map(x => x.trim())).filter(([g, n]) => g && n).map(([group, name, add = '']) => { const n = add.replace(/[₹+,\s]/g, ''); return { group, name, add: n === '' || !(+n >= 0) ? null : Math.round(+n) }; });
  if (type === 'reviews') return lines().map(l => l.split('|').map(x => x.trim())).map(([name, stars, trip, ...t]) => ({ name, stars: Math.min(5, Math.max(1, Math.round(+stars) || 5)), trip: trip || '', text: t.join(' | ') })).filter(r => r.name && r.text);
  if (type === 'checks' || type === 'months') return [...e.querySelectorAll(':checked')].map(c => type === 'months' ? +c.value : c.value);
  return e.value.trim();
};

// Phone photos are large, so they are made smaller before upload.
async function shrink(file, most) {
  if (!file.type.startsWith('image/')) return file;
  const img = await createImageBitmap(file).catch(() => { throw new Error('This picture can\'t be read. Save it as JPG and try again.'); });
  const k = Math.min(1, most / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .84));
}
async function upload(file) {
  // The opening photo fills the whole screen, so it stays larger.
  const blob = await shrink(file, $('x-cover')?.value === '1' ? 2880 : 1800);
  if (blob.size > 20 * 1024 * 1024) throw new Error('This file is over 20 MB.');
  const name = crypto.randomUUID() + (blob.type === 'video/mp4' ? '.mp4' : '.jpg');
  const { error } = await sb.storage.from('photos').upload(name, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw error;
  return sb.storage.from('photos').getPublicUrl(name).data.publicUrl;
}

function editor(el, tab, row, done, cancel) {
  const k = KINDS[tab], fields = k.fields();
  el.innerHTML = `<form class="form"><h2 class="full">${row.id ? (k.one ? 'Edit ' + k.one : k.title) : 'Add ' + k.one}</h2>${fields.map(f => control(f, row)).join('')}
    <div class="full actions"><button class="btn red" id="x-save">Save</button>${cancel ? '<button type="button" class="btn line" id="x-cancel">Cancel</button>' : ''}${cancel && row.id ? '<button type="button" class="linkbtn" id="x-del">Delete</button>' : ''}<p id="x-msg" role="status"></p></div></form>`;
  const say = t => { $('x-msg').textContent = t; };
  let busy = 0;
  fields.filter(f => f[2] === 'image').forEach(([key]) => {
    const id = 'x-' + key;
    const show = () => { const u = safeUrl($(id).value); $(id + '-show').innerHTML = !u ? '<span class="small">None</span>' : /\.mp4$/i.test(u) ? `<video src="${esc(u)}" muted></video>` : `<img src="${esc(u)}" alt="">`; };
    show();
    $(id + '-none').onclick = () => { $(id).value = ''; $(id + '-file').value = ''; show(); };
    $(id + '-file').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      busy++; $('x-save').disabled = true; say('Uploading…');
      try { $(id).value = await upload(file); show(); say('Uploaded. Press Save to use it.'); } catch (x) { say('Not uploaded. ' + x.message); }
      if (!--busy) $('x-save').disabled = false;
    };
  });
  // Several photos for one trip. They show in this order, after the main photo.
  fields.filter(f => f[2] === 'photos').forEach(([key]) => {
    const id = 'x-' + key, list = () => JSON.parse($(id).value), put = a => { $(id).value = JSON.stringify(a); show(); };
    const show = () => { $(id + '-show').innerHTML = list().map((u, i) => `<div>${/\.mp4$/i.test(u) ? `<video src="${esc(safeUrl(u))}" muted></video>` : `<img src="${esc(safeUrl(u))}" alt="Photo ${i + 1}">`}<button type="button" class="linkbtn" data-first="${i}">Move first</button><button type="button" class="linkbtn" data-gone="${i}">Remove</button></div>`).join('') || '<span class="small">None</span>'; };
    show();
    $(id + '-show').onclick = e => { const d = e.target.dataset, a = list(); if (d.gone) { a.splice(+d.gone, 1); put(a); } if (d.first) { a.unshift(...a.splice(+d.first, 1)); put(a); } };
    $(id + '-file').onchange = async e => {
      busy++; $('x-save').disabled = true;
      try { let n = 0; for (const file of [...e.target.files]) { say(`Uploading ${++n}…`); put([...list(), await upload(file)]); } say('Uploaded. Press Save to use them.'); } catch (x) { say('Not uploaded. ' + x.message); }
      e.target.value = '';
      if (!--busy) $('x-save').disabled = false;
    };
  });
  if (cancel) $('x-cancel').onclick = cancel;
  if ($('x-del')) $('x-del').onclick = async () => {
    if (!confirm(`Delete "${row.name || row.caption}"? This can't be undone.`)) return;
    const { data, error } = await sb.from(tab).delete().eq('id', row.id).select('id');
    if (error?.code === '23503') return say(tab === 'departures' ? 'People have signed up for this trip. Untick "Show on the website" to hide it instead.' : 'Trips, experiences or group trips still use this destination. Move or delete them first.');
    error || !data.length ? say('Not deleted. ' + (error?.message || '')) : done();
  };
  el.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const data = Object.fromEntries(fields.map(f => [f[0], read(f)]));
    if (tab === 'gallery' && !data.image_url) return say('Choose a photo or video first.');
    if (tab === 'gallery' && data.cover != null && (data.cover < 1 || data.cover > 6)) return say('Type 1 for the opening photo, or leave that box empty.');
    if (tab === 'departures') {
      if (data.ends_on < data.starts_on) return say('The last day is before the first day.');
      if (data.register_by > data.starts_on) return say('The last day to register must be on or before the first day.');
      if (data.booked_direct + (row.booked_site || 0) > data.seats) return say('More places are booked than the total. Raise the total or lower the booked places.');
    }
    if (tab === 'site_settings') {
      data.whatsapp = data.whatsapp.replace(/\D/g, '');
      if (data.whatsapp && data.whatsapp.length < 11) return say('Add the country code to the WhatsApp number, for example 91 for India.');
    }
    if (!row.id && tab !== 'gallery') data.slug = (data.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'item') + '-' + Math.random().toString(36).slice(2, 6);
    $('x-save').disabled = true; say('Saving…');
    const q = row.id ? sb.from(tab).update(data).eq('id', row.id) : sb.from(tab).insert(data);
    const r = await q.select('id');
    if (r.error || !r.data.length) { $('x-save').disabled = false; return say('Not saved. ' + (r.error?.message || 'Log in again and retry.')); }
    if (tab === 'site_settings') { $('x-save').disabled = false; return say('Saved.'); }
    done();
  };
}

// A copy to keep. Cells that start like a formula get a quote mark, so a spreadsheet never runs text a visitor typed.
function saveCsv(data, cols = ['created_at', 'name', 'phone', 'item', 'party', 'travellers', 'travel_month', 'start_city', 'notes', 'status', 'quoted_price', 'reply'], file = 'no-signal-trips-enquiries.csv') {
  const cell = v => { const t = String(v ?? ''); return '"' + (/^[=+\-@\t\r]/.test(t) ? "'" + t : t).replace(/"/g, '""') + '"'; };
  const text = '\ufeff' + [cols, ...data.map(x => cols.map(c => x[c]))].map(r => r.map(cell).join(',')).join('\r\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })), download: file });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const waLink = u => !u || /^https:\/\/chat\.whatsapp\.com\/[\w?=&-]{5,200}$/.test(u), BADLINK = 'Paste the invite link from WhatsApp. It starts with https://chat.whatsapp.com/';
const waNumber = p => { const n = p.replace(/\D/g, ''); return n.length === 10 ? '91' + n : n.replace(/^0+/, ''); };

// Every group trip with the people who signed up. Confirming someone adds them to the places booked on the website.
async function groups(trips) {
  const [r, info] = await Promise.all([sb.from('registrations').select('*').order('created_at').limit(1000), sb.from('group_info').select('*')]);
  const more = id => info.data?.find(x => x.departure_id === id) || { group_url: '', note: '' };
  if (current !== 'departures') return;
  if (r.error) { $('body').innerHTML = fail(r.error); return; }
  const waiting = r.data.filter(x => x.status === 'new').length;
  $('body').innerHTML = `<div class="head"><p class="soft">${waiting ? `${plural(waiting, 'sign-up')} waiting for you to confirm. ` : ''}Names and numbers are shown only here, never on the website.</p><button class="btn red" id="add">Add group trip</button></div>
    <div class="list">${trips.map((d, i) => { const who = r.data.filter(x => x.departure_id === d.id); return `<section class="item gt-admin"><div class="thumb">${pic(d)}</div><div class="grow"><h3>${esc(d.name)}</h3><p class="small">${esc(d.starts_on)} to ${esc(d.ends_on)}. Register by ${esc(d.register_by)}. ${d.booked_direct + d.booked_site} of ${d.seats} places booked${d.booked_direct ? ` (${d.booked_direct} by phone or WhatsApp)` : ''}.</p></div>
      ${d.published ? d.registration_open ? '' : '<span class="state cancelled">Closed</span>' : '<span class="state cancelled">Hidden</span>'}${who.length ? `<button class="btn line" data-csv="${i}">Download list</button>` : ''}<button class="btn line" data-copy="${i}">Add another date</button><button class="btn white" data-i="${i}">Edit</button>
      <ul>${who.map(x => `<li data-id="${x.id}"><div><strong>${esc(x.name)}</strong>, ${plural(x.people, 'person', 'people')}<br><a href="tel:+${waNumber(x.phone)}">${esc(x.phone)}</a> · <a href="https://wa.me/${waNumber(x.phone)}" target="_blank" rel="noopener">WhatsApp</a>${x.notes ? `<br>${esc(x.notes)}` : ''}</div>
        <select aria-label="Status for ${esc(x.name)}">${opt(SIGNED).map(([k, l]) => `<option value="${k}"${k === x.status ? ' selected' : ''}>${l}</option>`).join('')}</select><button type="button" class="linkbtn" data-del>Delete</button><p role="status"></p></li>`).join('') || '<li class="small">No sign-ups yet.</li>'}</ul><form class="form gt-info" data-info="${esc(d.id)}"><label>WhatsApp group link. Only confirmed people with an account see it<input name="group_url" placeholder="https://chat.whatsapp.com/…" value="${esc(more(d.id).group_url)}"></label><label>Note for confirmed people, such as where to meet or the driver's number<input name="note" maxlength="1000" value="${esc(more(d.id).note)}"></label><div class="full actions"><button class="btn white">Save group details</button><p role="status"></p></div></form></section>`; }).join('') || '<p class="empty">No group trips yet. Add one with its dates and number of places, and it appears on the homepage.</p>'}</div>`;
  $('add').onclick = () => dialog('departures', { seats: 12, booked_direct: 0 });
  const list = $('body').querySelector('.list');
  list.onclick = async e => {
    const { i, csv, copy } = e.target.dataset;
    // A new date starts as a copy, without the old dates, bookings or people.
    if (copy) { const { name, image_url, destination_slug, details, seats, price, meet, summary, popup } = trips[copy]; return dialog('departures', { name, image_url, destination_slug, details, seats, price, meet, summary, popup, booked_direct: 0 }); }
    if (i) return dialog('departures', trips[i]);
    if (csv) return saveCsv(r.data.filter(x => x.departure_id === trips[csv].id), ['name', 'phone', 'people', 'notes', 'status', 'created_at'], trips[csv].slug + '.csv');
    if (!('del' in e.target.dataset)) return;
    const li = e.target.closest('li'), x = r.data.find(y => y.id === li.dataset.id);
    if (!confirm(`Delete the sign-up from ${x.name}? This can't be undone.`)) return;
    const q = await sb.from('registrations').delete().eq('id', x.id);
    q.error ? li.querySelector('[role=status]').textContent = 'Not deleted. ' + q.error.message : open('departures');
  };
  list.onsubmit = async e => {
    e.preventDefault();
    const f = e.target, say = t => { f.querySelector('[role=status]').textContent = t; }, group_url = f.group_url.value.trim();
    if (!waLink(group_url)) return say(BADLINK);
    const { error } = await sb.from('group_info').upsert({ departure_id: f.dataset.info, group_url, note: f.note.value.trim() }, { onConflict: 'departure_id' });
    say(error ? 'Not saved. ' + error.message : 'Saved.');
  };
  list.onchange = async e => {
    if (e.target.closest('form')) return;
    const li = e.target.closest('li'), x = r.data.find(y => y.id === li.dataset.id);
    e.target.disabled = true;
    const q = await sb.from('registrations').update({ status: e.target.value }).eq('id', x.id).select('id');
    if (!q.error && q.data.length) return open('departures');
    e.target.disabled = false; e.target.value = x.status;
    li.querySelector('[role=status]').textContent = q.error?.code === '23514' ? 'Not confirmed. There are not enough places left.' : 'Not saved. ' + (q.error?.message || 'Log in again and retry.');
  };
}

// Reviews that travellers wrote in their account. Showing one copies it to Website details, where it can be edited or removed.
async function said() {
  const [r, p, t] = await Promise.all([sb.from('trip_reviews').select('*').order('created_at', { ascending: false }), sb.from('plans').select('name').order('sort'), sb.from('trips').select('name').order('sort')]);
  if (current !== 'trip_reviews') return;
  const bad = [r, p, t].find(x => x.error); if (bad) { $('body').innerHTML = fail(bad.error); return; }
  const trips = [...p.data, ...t.data].map(x => x.name), guess = x => trips.filter(n => x.startsWith(n)).sort((a, b) => b.length - a.length)[0];
  $('body').innerHTML = `<p class="soft rm-top">Only people who finished a trip with you can write one. A review goes on the website when you press Show.</p><div class="list">${r.data.map((x, i) => `<article class="item" data-i="${i}"><div class="grow"><h3>${esc(x.name)}, ${x.stars} out of 5</h3><p class="small">${esc(x.trip)}</p><p style="margin-top:6px">${esc(x.text)}</p></div>
    ${x.status === 'shown' ? '<span class="state confirmed">On the website</span>' : `<label class="rv-on">Show it on<select>${trips.map(n => `<option${n === guess(x.trip) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label><button type="button" class="btn white" data-show>Show</button>`}<button type="button" class="linkbtn" data-del>Delete</button><p role="status"></p></article>`).join('') || '<p class="empty">No reviews yet. After you set a trip to Completed, the traveller can write one in their account.</p>'}</div>`;
  $('body').querySelector('.list').onclick = async e => {
    const el = e.target.closest('.item'), b = e.target.closest('[data-show], [data-del]'); if (!b) return;
    const x = r.data[el.dataset.i], say = m => { el.querySelector('[role=status]').textContent = m; };
    if ('del' in b.dataset) {
      if (!confirm(`Delete the review from ${x.name}? ${x.status === 'shown' ? 'Its copy stays in Website details until you remove it there.' : "This can't be undone."}`)) return;
      const q = await sb.from('trip_reviews').delete().eq('id', x.id);
      return q.error ? say('Not deleted. ' + q.error.message) : open('trip_reviews');
    }
    b.disabled = true;
    const s = await sb.from('site_settings').select('id,reviews').single();
    const clean = v => v.replace(/\s*\n\s*/g, ' ').replace(/\|/g, '/');
    const q = s.error ? s : await sb.from('site_settings').update({ reviews: [...(s.data.reviews || []), { name: clean(x.name), stars: x.stars, trip: el.querySelector('select').value, text: clean(x.text) }] }).eq('id', s.data.id).select('id');
    if (q.error) { b.disabled = false; return say('Not shown. ' + q.error.message); }
    const z = await sb.from('trip_reviews').update({ status: 'shown' }).eq('id', x.id);
    z.error ? say('It is on the website, but this list was not updated. ' + z.error.message) : open('trip_reviews');
  };
}

async function enquiries() {
  const [{ data, error }, people] = await Promise.all([sb.from('enquiries').select('*').order('created_at', { ascending: false }).limit(1000), sb.from('profiles').select('id,food,emergency_name,emergency_phone')]);
  const who = Object.fromEntries((people.data || []).map(x => [x.id, x]));
  if (current !== 'enquiries') return;
  if (error) { $('body').innerHTML = fail(error); return; }
  const fresh = data.filter(x => x.status === 'new').length;
  $('body').innerHTML = `<div class="head"><p class="soft">${data.length ? `${fresh} new, ${data.length} in total` : ''}</p>${data.length ? '<button class="btn line" id="csv">Download as spreadsheet</button>' : ''}</div><div class="list">${data.map((x, i) => {
    const digits = x.phone.replace(/\D/g, ''), wa = digits.length === 10 ? '91' + digits : digits.replace(/^0+/, '');
    return `<form class="item" data-i="${i}"><div class="grow"><h3>${esc(x.name)}: ${esc(x.item)}</h3>
      <p class="small">${plural(x.travellers, 'traveller')}, ${esc(x.party)}. ${esc(x.travel_month)}. From ${esc(x.start_city || 'not given')}. Sent ${new Date(x.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}${x.user_id ? '. Has an account' : ''}</p>
      ${x.notes ? `<p style="margin-top:6px">${esc(x.notes)}</p>` : ''}<p style="margin-top:6px"><a href="tel:+${wa}">${esc(x.phone)}</a> · <a href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a></p></div>
      <div class="form" style="flex:2 1 420px;padding:0"><label>Status<select name="status">${opt(STATUS).map(([k, l]) => `<option value="${k}"${k === x.status ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>Quote in ₹<input name="quoted_price" type="number" min="0" value="${x.quoted_price ?? ''}"></label><label>First day of the trip<input name="starts_on" type="date" value="${esc(x.starts_on)}"></label><label>WhatsApp group link<input name="group_url" placeholder="https://chat.whatsapp.com/…" value="${esc(x.group_url)}"></label><label class="full">Message the traveller sees in their account<input name="reply" maxlength="1000" value="${esc(x.reply)}"></label>${x.user_id && who[x.user_id] ? `<p class="full small">${[who[x.user_id].food && 'Food: ' + who[x.user_id].food, who[x.user_id].emergency_phone && `Emergency contact: ${who[x.user_id].emergency_name} ${who[x.user_id].emergency_phone}`].filter(Boolean).map(esc).join('. ')}</p>` : ''}
      <div class="full actions"><button class="btn white">Save</button><button type="button" class="linkbtn" data-del>Delete</button><p role="status"></p></div></div></form>`;
  }).join('') || '<p class="empty">No enquiries yet. They appear here as soon as someone sends the form.</p>'}</div>`;
  if (data.length) $('csv').onclick = () => saveCsv(data);
  $('body').querySelectorAll('form').forEach(f => {
    const x = data[f.dataset.i], say = t => { f.querySelector('[role=status]').textContent = t; };
    f.onsubmit = async e => {
      e.preventDefault();
      if (!waLink(f.group_url.value.trim())) return say(BADLINK);
      const r = await sb.from('enquiries').update({ starts_on: f.starts_on.value || null, group_url: f.group_url.value.trim(), status: f.status.value, quoted_price: f.quoted_price.value === '' ? null : +f.quoted_price.value, reply: f.reply.value.trim() }).eq('id', x.id).select('id');
      say(r.error || !r.data.length ? 'Not saved. ' + (r.error?.message || '') : 'Saved.');
    };
    f.querySelector('[data-del]').onclick = async () => {
      if (!confirm(`Delete the enquiry from ${x.name}? This can't be undone.`)) return;
      const r = await sb.from('enquiries').delete().eq('id', x.id);
      r.error ? say('Not deleted. ' + r.error.message) : enquiries();
    };
  });
}

// Never run inside another website's frame, where clicks could be tricked.
if (window.top !== window.self) main.textContent = 'Open the admin page in its own tab.';
else sb ? start() : main.innerHTML = '<section class="band"><div class="wrap"><h1>Can\'t reach the database</h1><p class="soft">Check your connection and refresh.</p></div></section>';
