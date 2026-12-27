import { names, sb, $, esc, inr, pic, plural, LIKES, STATUS, loadContent, getUser, isAdmin, shell, footer, longDay } from './common.js?v=29';
import { catalog, card, wireCards, askOn, WA } from './catalog.js?v=29';
import { span, isOpen, left } from './groups.js?v=29';
import { savedTrips, forget, synced } from './saved.js?v=29';

shell(null);
const content = await loadContent();
const settings = content.site_settings[0] || {};
footer(settings, { places: names(content.destinations) });
// New accounts need working email, so the owner switches them on in admin once that is set up.
const canJoin = settings.accounts_open === true;
const wa = /^[0-9]{8,15}$/.test(settings.whatsapp || '') ? settings.whatsapp : '';
const all = catalog(content);
const main = $('main');
const here = new URL('account.html', location.href).href;
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const daysTo = d => Math.round((new Date(d + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 864e5);
const groupLink = u => /^https:\/\/(chat\.whatsapp\.com|(www\.)?whatsapp\.com\/channel)\/[\w?=&-]+$/.test(u || '') ? u : '';
let recovering = false;

const field = (id, label, attrs) => `<label>${label}<input id="${id}" ${attrs}></label>`;
const OFFERS = 'Tell me about group trips, last places and offers on WhatsApp or email';
const VIEWS = {
  login: { title: 'Log in', button: 'Log in', fields: field('a-email', 'Email', 'type="email" required autocomplete="email"') + field('a-pass', 'Password', 'type="password" required autocomplete="current-password"'), links: [['signup', 'Create an account'], ['forgot', 'Forgot your password?']] },
  signup: { title: 'Create an account', button: 'Create account', fields: field('a-name', 'Full name', 'required maxlength="100" autocomplete="name"') + field('a-phone', 'WhatsApp number', 'type="tel" maxlength="20" autocomplete="tel"') + field('a-email', 'Email', 'type="email" required autocomplete="email"') + field('a-pass', 'Password (at least 8 characters)', 'type="password" required minlength="8" autocomplete="new-password"') + `<div class="checks"><label><input type="checkbox" id="a-offers">${OFFERS}</label></div>`, links: [['login', 'I already have an account']] },
  forgot: { title: 'Reset your password', button: 'Email me a link', fields: field('a-email', 'Email', 'type="email" required autocomplete="email"'), links: [['login', 'Back to log in']] },
  reset: { title: 'Choose a new password', button: 'Save password', fields: field('a-pass', 'New password (at least 8 characters)', 'type="password" required minlength="8" autocomplete="new-password"'), links: [] }
};
const GETS = [['Follow your trip', 'See your quote, your dates and what happens next.'], ['Join your WhatsApp group', 'The link opens here once your place is confirmed.'], ['Keep the trips you like', 'Save them on your phone and find them on your laptop.'], ['Pack without forgetting', 'Tick things off a list made for your trip.']];

const savedList = () => savedTrips().map(k => all.find(p => p.key === k)).filter(Boolean);
const savedBand = () => { const list = savedList(); return list.length ? `<section class="band" id="kept"><div class="wrap"><div class="head"><h2>Saved on this device</h2></div><div class="rail">${list.map(p => card(p, settings)).join('')}</div></div></section>` : ''; };

function auth(view, message = '') {
  const v = VIEWS[view];
  main.innerHTML = `<section class="band ac-in"><div class="wrap ac-cols"><div><h1>${view === 'login' || view === 'signup' ? 'Your trips, in one place' : v.title}</h1>
    ${view === 'login' || view === 'signup' ? `<dl class="ac-gets">${GETS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` : ''}</div>
    <div class="narrow"><form class="form" id="auth"><h2>${v.title}</h2>${v.fields}<button class="btn red">${v.button}</button><p class="msg" id="a-msg" role="status">${esc(message)}</p></form>
    ${canJoin ? '' : '<p class="small" style="margin-top:16px">New accounts aren\'t open yet. You don\'t need one to <a href="index.html#enquire">send an enquiry</a> or save trips.</p>'}
    <div class="ac-links">${v.links.filter(() => canJoin).map(([k, l]) => `<button class="linkbtn" data-view="${k}">${l}</button>`).join('')}</div></div></div></section><div id="kept-box">${savedBand()}</div>`;
  main.querySelectorAll('[data-view]').forEach(b => { b.onclick = () => auth(b.dataset.view); });
  wireCards($('kept-box'), settings);
  $('auth').onsubmit = async e => {
    e.preventDefault();
    const btn = e.target.querySelector('.btn'), say = t => { $('a-msg').textContent = t; };
    const email = $('a-email')?.value.trim(), password = $('a-pass')?.value;
    btn.disabled = true; say('One moment…');
    let error;
    if (view === 'login') ({ error } = await sb.auth.signInWithPassword({ email, password }));
    if (view === 'signup') {
      const r = await sb.auth.signUp({ email, password, options: { emailRedirectTo: here, data: { full_name: $('a-name').value.trim(), phone: $('a-phone').value.trim(), offers_ok: String($('a-offers').checked) } } });
      error = r.error;
      if (!error && !r.data.session) return auth('login', 'Check your email and open the link to confirm your account. Then log in here.');
    }
    if (view === 'forgot') {
      ({ error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: here }));
      if (!error) return auth('login', 'If that email has an account, a reset link is on its way.');
    }
    if (view === 'reset') { ({ error } = await sb.auth.updateUser({ password })); if (!error) recovering = false; }
    if (error) { btn.disabled = false; return say(error.message); }
    // A fresh page load moves the trips saved on this device into the account.
    location.reload();
  };
}

const STEPS = [['new', 'Request received'], ['quoted', 'Quote sent'], ['confirmed', 'Trip confirmed'], ['completed', 'Trip finished']];
const steps = (list, now) => `<ol class="ac-steps">${list.map(([k, l], i) => { const at = list.findIndex(x => x[0] === now); return `<li${i <= at ? ' class="on"' : ''}${i === at ? ' aria-current="step"' : ''}>${l}</li>`; }).join('')}</ol>`;
const TABS = { trips: 'My trips', saved: 'Saved', packing: 'Packing list', details: 'My details' };

async function home() {
  const user = await getUser(15000);
  shell(user);
  if (!user) return auth('login');
  const own = t => sb.from(t).select('*').eq('user_id', user.id).order('created_at', { ascending: false });
  const [p, q, r, g, v, admin] = await Promise.all([sb.from('profiles').select('*').eq('id', user.id).maybeSingle(), own('enquiries'), own('registrations'), sb.from('group_info').select('*'), own('trip_reviews'), isAdmin(), synced]);
  const me = { full_name: '', phone: '', food: '', emergency_name: '', emergency_phone: '', likes: [], packed: [], offers_ok: false, ...p.data };
  const save = async row => { const x = await sb.from('profiles').update(row).eq('id', user.id).select('id'); return x.error?.message || (x.data.length ? '' : 'Log in again and retry.'); };
  const find = name => all.filter(x => name.startsWith(x.name)).sort((a, b) => b.name.length - a.name.length)[0];

  // Private trips and group trips become one list with the same parts.
  const list = [
    ...(q.data || []).map(x => { const m = find(x.item); return { id: x.id, name: x.item, m, status: x.status, steps: STEPS, from: x.starts_on, to: x.starts_on && m ? new Date(Date.parse(x.starts_on + 'T00:00:00Z') + (m.days - 1) * 864e5).toISOString().slice(0, 10) : x.starts_on,
      when: x.starts_on ? longDay(x.starts_on) : x.travel_month || 'Dates open', people: x.travellers, price: x.quoted_price, note: x.reply, group: groupLink(x.group_url), done: x.status === 'completed', sent: x.created_at }; }),
    ...(r.data || []).map(x => { const d = content.departures.find(y => y.id === x.departure_id), i = (g.data || []).find(y => y.departure_id === x.departure_id), over = d && d.ends_on < today();
      return { id: x.id, name: d?.name || 'Group trip', pic: d, m: d && all.find(y => y.key === d.details), status: x.status === 'confirmed' && over ? 'completed' : x.status, steps: [['new', 'Place requested'], ['confirmed', 'Place confirmed'], ['completed', 'Trip finished']], from: d?.starts_on, to: d?.ends_on, when: d ? span(d) : '',
        people: x.people, price: d?.price == null ? null : d.price * x.people, note: i?.note, group: groupLink(i?.group_url), meet: d?.meet, done: x.status === 'confirmed' && over, sent: x.created_at }; })
  ].sort((a, b) => b.sent.localeCompare(a.sent));
  const next = list.filter(x => x.status === 'confirmed' && x.from && (x.to || x.from) >= today()).sort((a, b) => a.from.localeCompare(b.from))[0];
  const pack = [...new Set([...(next?.m?.x.packing || []), ...(settings.packing || [])])];
  let packed = me.packed.filter(x => pack.includes(x));
  const packLine = () => `${packed.length} of ${pack.length} packed`;
  const join = x => x.group ? `<a class="btn chatbtn" href="${esc(x.group)}" target="_blank" rel="noopener">${WA} Join the WhatsApp group</a>` : '';
  const talk = x => wa ? `<button type="button" class="btn line" data-talk="${esc(x.id)}">Message us</button>` : '';

  const count = x => { const n = daysTo(x.from); return n > 1 ? `<strong>${n}</strong> days to go` : n === 1 ? '<strong>Tomorrow</strong>' : n === 0 ? '<strong>Today</strong>' : '<strong>On your trip</strong>'; };
  const lead = next ? `<article class="ac-next"><div class="ac-pic">${pic(next.pic || next.m?.x || { name: next.name }, true)}</div><div><p class="ac-count">${count(next)}</p><h2>${esc(next.name)}</h2><p>${esc(next.when)}, ${plural(next.people, 'person', 'people')}${next.price != null ? `, ${inr(next.price)} in total` : ''}</p>${next.meet ? `<p>Meet at ${esc(next.meet)}</p>` : ''}${next.note ? `<p class="ac-note">${esc(next.note)}</p>` : ''}
    <div class="actions">${join(next)}${talk(next)}${next.m ? `<a class="btn line" href="${next.m.url}#itinerary">See the itinerary</a>` : ''}</div></div></article>` : '';
  const review = x => !x.done ? '' : v.data?.some(y => y.source_id === x.id) ? '<p class="small">Thank you for your review.</p>' : `<button type="button" class="btn gold" data-review="${esc(x.id)}">Write a review</button>`;
  const row = x => `<article class="ac-trip"><div class="ac-top"><h3>${x.m ? `<a href="${x.m.url}">${esc(x.name)}</a>` : esc(x.name)}</h3>${x.price != null ? `<p class="ac-price"><b>${inr(x.price)}</b> in total</p>` : ''}</div>
    <p class="small">${esc(x.when)}${x.when ? ', ' : ''}${plural(x.people, 'person', 'people')}</p>${x.status === 'cancelled' ? '<p><span class="state cancelled">Cancelled</span></p>' : steps(x.steps, x.status)}
    ${x.note ? `<p class="ac-note"><b>From No Signal Trips:</b> ${esc(x.note)}</p>` : ''}<div class="actions">${join(x)}${talk(x)}${review(x)}</div></article>`;
  const broken = q.error || r.error;

  // Real group dates for trips this person saved. "Only 2 places left" comes from the booked places in admin.
  const alerts = savedList().flatMap(p => content.departures.filter(d => d.details === p.key && d.published !== false && isOpen(d)).map(d => [p, d])).filter(([, d]) => !r.data?.some(x => x.departure_id === d.id));
  const alertBox = alerts.length ? `<ul class="ac-alerts">${alerts.map(([p, d]) => `<li><p><b>${esc(p.name)}</b> has a group on ${esc(span(d))}. ${left(d) <= 3 ? `Only ${plural(left(d), 'place')} left.` : `${left(d)} places left.`}</p><a class="btn gold" href="${p.url}#options">See the dates</a></li>`).join('')}</ul>` : '';
  const picks = () => { const have = savedTrips(); return all.filter(x => x.open && !have.includes(x.key) && (!me.likes.length || x.who.some(k => me.likes.includes(k)))).slice(0, 4); };

  const PANES = {
    trips: () => `${lead}${alertBox}${broken ? '<p class="empty">We couldn\'t load your trips. Refresh the page to try again.</p>' : list.length ? `<div class="ac-list">${list.filter(x => x !== next).map(row).join('')}</div>` : '<div class="ac-empty"><h2>No trips yet</h2><p>Send an enquiry from any trip and follow it here.</p><a class="btn red" href="index.html#trips">See our trips</a></div>'}
      ${groupLink(settings.community_url) ? `<div class="ac-club"><div><h2>No Signal travellers on WhatsApp</h2><p>New group dates, road and snow updates, and people to travel with.</p></div><a class="btn chatbtn" href="${esc(settings.community_url)}" target="_blank" rel="noopener">${WA} Join the community</a></div>` : ''}`,
    saved: () => { const s = savedList(), more = picks(); return `${s.length ? `<div class="rail">${s.map(x => card(x, settings)).join('')}</div>` : '<div class="ac-empty"><h2>Nothing saved yet</h2><p>Tap the heart on a trip to keep it here.</p><a class="btn red" href="index.html#trips">See our trips</a></div>'}
      ${more.length ? `<h2 class="ac-h">${me.likes.length ? 'Picked for you' : 'You may like these'}</h2>${me.likes.length ? '' : '<p class="soft">Choose how you travel under My details, and we match these to you.</p>'}<div class="rail">${more.map(x => card(x, settings)).join('')}</div>` : ''}`; },
    packing: () => `<div class="ac-pack"><h2>${next ? `Packing for ${esc(next.name)}` : 'Your packing list'}</h2><p id="pk-line" role="status">${packLine()}</p><progress id="pk-bar" max="${pack.length}" value="${packed.length}" aria-label="Packed"></progress>
      <div class="ac-ticks">${pack.map((x, i) => `<label><input type="checkbox" data-pack="${i}"${packed.includes(x) ? ' checked' : ''}><span>${esc(x)}</span></label>`).join('')}</div><button type="button" class="linkbtn" id="pk-clear">Untick everything</button></div>`,
    details: () => `<form class="form" id="me">${field('m-name', 'Full name', `maxlength="100" autocomplete="name" value="${esc(me.full_name)}"`)}${field('m-phone', 'WhatsApp number', `type="tel" maxlength="20" autocomplete="tel" value="${esc(me.phone)}"`)}
      <fieldset class="full"><legend>How do you like to travel?</legend><div class="checks" id="m-likes">${Object.entries(LIKES).map(([k, l]) => `<label><input type="checkbox" value="${k}"${me.likes.includes(k) ? ' checked' : ''}>${l}</label>`).join('')}</div></fieldset>
      <label class="full">Food we should know about<input id="m-food" maxlength="200" placeholder="Vegetarian, Jain, allergies" value="${esc(me.food)}"></label>
      ${field('m-en', 'Emergency contact name', `maxlength="100" value="${esc(me.emergency_name)}"`)}${field('m-ep', 'Emergency contact number', `type="tel" maxlength="20" value="${esc(me.emergency_phone)}"`)}
      <div class="full checks"><label><input type="checkbox" id="m-offers"${me.offers_ok ? ' checked' : ''}>${OFFERS}</label></div><p class="full small">You can untick this at any time. Messages about a trip you asked for still reach you. Email: ${esc(user.email)}. <a href="privacy.html">Privacy</a></p>
      <div class="full actions"><button class="btn red">Save details</button><button type="button" class="btn line" id="out">Log out</button><p id="m-msg" role="status"></p></div></form>`
  };

  const first = me.full_name.split(' ')[0];
  main.innerHTML = `<section class="band ac"><div class="wrap"><div class="ac-head"><h1>${first ? 'Hello, ' + esc(first) : 'My trips'}</h1>${admin ? '<a class="btn line" href="admin.html">Admin area</a>' : ''}</div>
    <div class="ac-tabs" role="tablist" aria-label="My account">${Object.entries(TABS).map(([k, l]) => `<button type="button" role="tab" id="t-${k}" aria-controls="pane" data-tab="${k}">${l}</button>`).join('')}</div><div id="pane" role="tabpanel"></div></div></section>`;
  const tabs = [...main.querySelectorAll('[data-tab]')], pane = $('pane');
  let on;
  const open = k => {
    on = k; pane.innerHTML = PANES[k](); pane.setAttribute('aria-labelledby', 't-' + k);
    tabs.forEach(b => { const me = b.dataset.tab === k; b.setAttribute('aria-selected', me); b.tabIndex = me ? 0 : -1; });
    history.replaceState(null, '', k === 'trips' ? location.pathname : '#' + k);
    if (k === 'details') details();
    if (k === 'packing') $('pk-clear').onclick = () => { packed = []; open('packing'); keepPack(); };
  };
  tabs.forEach((b, i) => { b.onclick = () => open(b.dataset.tab); b.onkeydown = e => { const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (n) { const t = tabs[(i + n + tabs.length) % tabs.length]; open(t.dataset.tab); t.focus(); } }; });
  document.addEventListener('taarova:saved', () => { if (on === 'saved') { const at = scrollY; open('saved'); scrollTo(0, at); } });
  wireCards(pane, settings);

  let wait;
  const keepPack = () => { clearTimeout(wait); wait = setTimeout(async () => { const bad = await save({ packed }); if (bad && $('pk-line')) $('pk-line').textContent = 'Not saved. ' + bad; }, 500); };
  pane.addEventListener('change', e => {
    if (!('pack' in e.target.dataset)) return;
    const x = pack[e.target.dataset.pack];
    packed = e.target.checked ? [...packed, x] : packed.filter(y => y !== x);
    $('pk-line').textContent = packLine(); $('pk-bar').value = packed.length; keepPack();
  });
  pane.addEventListener('click', e => {
    const t = e.target.closest('[data-talk]'), w = e.target.closest('[data-review]');
    if (t) { const x = list.find(y => y.id === t.dataset.talk); askOn(t, x.name, wa, () => `Hi No Signal Trips! ${me.full_name ? `I'm ${me.full_name}. ` : ''}This is about my trip: ${x.name}${x.when ? ', ' + x.when : ''}, ${plural(x.people, 'person', 'people')}.\nStatus: ${STATUS[x.status]}${x.price != null ? `, ${inr(x.price)}` : ''}\n`); }
    if (w) rate(list.find(y => y.id === w.dataset.review));
  });

  function details() {
    $('out').onclick = async () => { await sb.auth.signOut(); forget(); location.reload(); };
    $('me').onsubmit = async e => {
      e.preventDefault();
      const val = i => $('m-' + i).value.trim();
      const new_ = { full_name: val('name'), phone: val('phone'), food: val('food'), emergency_name: val('en'), emergency_phone: val('ep'), likes: [...$('m-likes').querySelectorAll(':checked')].map(x => x.value), offers_ok: $('m-offers').checked };
      const bad = await save(new_);
      if (!bad) Object.assign(me, new_);
      $('m-msg').textContent = bad ? 'Not saved. ' + bad : 'Saved.';
    };
  }
  function rate(x) {
    const d = document.createElement('dialog'); d.setAttribute('aria-label', 'Review ' + x.name);
    d.innerHTML = `<form class="form"><h2 class="full">How was it?</h2><p class="full">${esc(x.name)}</p><fieldset class="full"><legend>Your rating</legend><div class="checks">${[5, 4, 3, 2, 1].map(n => `<label><input type="radio" name="stars" value="${n}" required>${n} out of 5</label>`).join('')}</div></fieldset>
      <label class="full">What should other travellers know?<textarea name="text" required minlength="10" maxlength="1000"></textarea></label><label class="full">Name to show<input name="who" required maxlength="60" value="${esc(first)}"></label>
      <p class="full small">We read every review before it goes on the website.</p><div class="full actions"><button class="btn gold">Send review</button><button type="button" class="btn line" data-shut>Close</button><p role="status"></p></div></form>`;
    document.body.append(d); d.onclose = () => d.remove(); d.querySelector('[data-shut]').onclick = () => d.close();
    d.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const f = e.target.elements;
      const z = await sb.from('trip_reviews').insert({ user_id: user.id, source_id: x.id, name: f.who.value.trim(), stars: +f.stars.value, text: f.text.value.trim() });
      if (z.error) { d.querySelector('[role=status]').textContent = 'Not sent. ' + z.error.message; return; }
      (v.data ||= []).push({ source_id: x.id }); d.close(); open('trips');
    };
    d.showModal();
  }
  open(TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'trips');
}

if (!sb) main.innerHTML = '<section class="band"><div class="wrap"><h1>Log in is unavailable</h1><p class="soft">Check your connection and refresh the page.</p></div></section>';
else {
  sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') { recovering = true; setTimeout(() => auth('reset')); } });
  const problem = new URLSearchParams(location.hash.slice(1)).get('error_description');
  await getUser(15000);
  setTimeout(() => { if (!recovering) problem ? auth('login', problem) : home(); }, 50);
}
