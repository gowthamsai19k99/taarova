import { SUPABASE_URL, SUPABASE_KEY } from './config.js?v=30';
import { drawing, skyline } from './peaks.js?v=30';
import { chat } from './chat.js?v=30';

export const sb = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
// Trips and photos load through a client with no login, so a slow login check can never hold up the page.
const open = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'taarova-public' } }) : null;
export const $ = id => document.getElementById(id);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const inr = n => '₹' + Number(n).toLocaleString('en-IN');
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WHO = { solo: 'Just me (solo)', couple: 'My partner', friends: 'My friends', family: 'My family' };
export const TAGS = { yatra: 'Temple yatra', weekend: 'Weekend', snow: 'Snow', group: 'Group trips', private: 'Private trips', night: 'Evenings', adventure: 'Adventure' };
export const LIKES = { first: 'First time here', solo: 'Solo travellers', family: 'Families', hiker: 'Hikers', cafe: 'Cafés and slow days', couple: 'Couples', friends: 'Friends' };
export const LEVELS = { easy: ['Easy', 'Fine for most people.'], moderate: ['Moderate', 'Some steep walking.'], hard: ['Hard', 'A long day, so you need to be fit.'] };
export const STATUS = { new: 'Received', quoted: 'Quote sent', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' };

// Only pictures from this site or an https address are ever put on the page.
export const safeUrl = u => /^img\/[\w.-]+$/.test(u || '') || /^(https:\/\/|http:\/\/localhost:)[^\s"'<>]+$/.test(u || '') ? u : '';
export const isClip = u => /\.mp4$/i.test(u || '');
// Clips kept in img/ have a still picture with the same name. Uploaded ones show their first frame.
const still = u => u.startsWith('img/') ? ` poster="${esc(u.replace(/mp4$/i, 'jpg'))}" preload="none"` : ' preload="metadata"';
// Clips named stock-… were not filmed by us, so the page says so.
export const example = u => /^img\/stock-/.test(u || '') ? '<span class="eg">Example video</span>' : '';
export const clip = (url, label) => {
  const u = safeUrl(url);
  return isClip(u) ? `<button type="button" class="clip" aria-label="${esc(label)}. Play or pause the video"><video src="${esc(u)}"${still(u).replace(' poster=', ' data-poster=')} muted loop playsinline></video>${example(u)}</button>` : '';
};
// Clips play only while they are on screen. A tap pauses one, and it stays paused.
export function playClips(root) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seen = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
    if (!isIntersecting) v.pause(); else if (!calm && !v.dataset.held) v.play().catch(() => {});
  }), { threshold: .4 });
  // The still picture loads a little before the clip comes on screen.
  const near = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => { if (isIntersecting) { v.poster = v.dataset.poster; near.unobserve(v); } }), { rootMargin: '700px' });
  root.querySelectorAll('.clip').forEach(b => {
    const v = b.firstChild;
    if (v.dataset.poster) near.observe(v);
    v.muted = true;
    v.onplay = v.onpause = () => b.classList.toggle('paused', v.paused);
    b.classList.add('paused');
    b.onclick = () => { if (v.paused) { delete v.dataset.held; v.play().catch(() => {}); } else { v.dataset.held = 1; v.pause(); } };
    seen.observe(v);
  });
}
// Every photo of a trip or a stay, one after the other.
export function album(shots, name, at = 0) {
  const d = document.createElement('dialog');
  d.className = 'album'; d.setAttribute('aria-label', 'Photos of ' + name);
  d.innerHTML = `<div class="album-top"><strong>${esc(name)}</strong><button type="button" class="btn line" autofocus>Close</button></div><div class="album-in">${shots.map(x => isClip(x.image_url) ? clip(x.image_url, x.name) : `<div>${pic(x, true)}</div>`).join('')}</div>`;
  document.body.append(d); d.onclose = () => d.remove(); d.querySelector('.btn').onclick = () => d.close();
  d.showModal(); playClips(d); d.querySelector('.album-in').children[at]?.scrollIntoView({ block: 'start' });
}
export const pic = (x, eager) => {
  const u = safeUrl(x.image_url);
  if (isClip(u)) return `<video src="${esc(u)}"${still(u)} muted playsinline aria-label="${esc(x.name || x.caption)}"></video>`;
  return u ? `<img src="${esc(u)}" alt="${esc(x.name || x.caption)}"${eager ? '' : ' loading="lazy"'}>` : drawing(x.slug);
};
export const priceText = t => t.bookable === false ? '<b class="soon">Opens in season</b>' : t.price == null ? 'Price on request' : `From <b>${inr(t.price)}</b> per ${esc(t.price_unit)}`;
// The price for a group: the line with the highest number of people that this group reaches.
export const priceFor = (x, n) => [...(x.group_prices || [])].sort((a, b) => b.people - a.people).find(g => n >= g.people) || (x.price == null || (x.price_unit && x.price_unit !== 'person') ? null : { price: x.price, note: '' });
export const stepper = n => `<div class="count"><span>How many people?</span><button type="button" data-n="-1" aria-label="One person fewer">−</button><output>${n}</output><button type="button" data-n="1" aria-label="One person more">+</button></div>`;
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const names = list => (list || []).map(x => x.name);
export const tripUrl = t => `trip.html?trip=${encodeURIComponent(t.slug)}#${encodeURIComponent(t.slug)}`;

const TABLES = ['destinations', 'trips', 'experiences', 'gallery', 'plans', 'departures', 'posts', 'site_settings'];
let stories = false; // the menu links to the blog once a post is live
export async function loadContent() {
  if (open) {
    try {
      const live = Promise.all(TABLES.map(async t => {
        let q = open.from(t).select(t === 'posts' ? 'slug,name,summary,image_url,published_on' : '*');
        if (t !== 'site_settings') q = q.eq('published', true).order(...(t === 'posts' ? ['published_on', { ascending: false }] : [t === 'departures' ? 'starts_on' : 'sort']));
        const { data, error } = await q;
        if (error) throw error;
        return [t, data];
      }));
      const late = new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 6000));
      const all = Object.fromEntries(await Promise.race([live, late]));
      stories = all.posts.length > 0;
      return all;
    } catch (e) { console.warn('Live content unavailable, using the saved copy.', e.message); }
  }
  const saved = await (await fetch('data/content.json')).json();
  return Object.fromEntries(Object.entries(saved).map(([k, v]) => [k, v.filter(x => x.published !== false)]));
}

export const getUser = async (wait = 2500) => {
  if (!sb) return null;
  const late = new Promise(r => setTimeout(r, wait));
  try { return (await Promise.race([sb.auth.getSession(), late]))?.data.session?.user || null; } catch { return null; }
};
// Fills in the name and number of someone who is logged in. What they already typed stays.
export async function fillIn(name, phone) {
  const u = await getUser(); if (!u) return;
  const { data } = await sb.from('profiles').select('full_name,phone').eq('id', u.id).maybeSingle();
  if (data && !name.value) name.value = data.full_name;
  if (data && !phone.value) phone.value = data.phone;
}
export const isAdmin = async () => {
  const { data } = await sb.from('admins').select('user_id').maybeSingle();
  return !!data;
};

// Marks the link in a bar for the part of the page that is on screen.
export function spy(bar) {
  const marks = [...bar.querySelectorAll('a[href^="#"]')].map(a => [a, document.getElementById(a.hash.slice(1))]);
  let lit = null;
  const mark = () => {
    let on = null, best = -1e9;
    for (const [a, el] of marks) { const r = el.getBoundingClientRect(); if (r.top < innerHeight * .45 && r.bottom > 140 && r.top > best) { on = a; best = r.top; } }
    if (on === lit) return;
    lit?.removeAttribute('aria-current'); lit = on;
    if (on) { on.setAttribute('aria-current', 'true'); const w = bar.firstChild; w.scrollTo({ left: on.offsetLeft - w.clientWidth / 2 + on.offsetWidth / 2 }); }
  };
  addEventListener('scroll', mark, { passive: true });
  mark();
}
export const longDay = d => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
export const postCard = p => `<a class="trip" href="blog.html?post=${encodeURIComponent(p.slug)}"><div class="pic">${pic(p)}</div><div><h3>${esc(p.name)}</h3><p class="soft">${esc(p.summary)}</p></div></a>`;

const logo = (file) => `<img src="img/${file}.svg" width="264" height="46" alt="No Signal Trips">`;

export function shell(user) {
  $('nav').innerHTML = `<a class="logo" href="index.html">${logo('logo')}</a>
    <div class="menu" id="menu">
      <a href="index.html#manali">Manali and Sissu</a><a href="index.html#kasol">Kasol and Tosh</a><a href="index.html#uttarakhand">Uttarakhand</a>
      <a href="index.html#experiences">Experiences</a><a href="gatherings.html">Gatherings</a><a href="index.html#gallery">Photos</a><a href="index.html#ride">Cars and stays</a>${stories ? '<a href="blog.html">Blog</a>' : ''}
    </div>
    <a class="login" href="account.html">${user ? 'My trips' : 'Log in'}</a>
    <a class="btn red plan" href="index.html#trips">Plan my trip</a>
    <button class="burger" id="burger" aria-label="Menu" aria-expanded="false" aria-controls="menu"><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M2 6h18M2 11h18M2 16h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`;
  const toggle = open => { $('menu').classList.toggle('open', open); $('burger').setAttribute('aria-expanded', open); };
  $('burger').onclick = () => toggle(!$('menu').classList.contains('open'));
  $('menu').onclick = () => toggle(false);
}

// The WhatsApp button opens a short chat first. `ask` holds its places, and the trip when the page is about one.
export function footer(s = {}, ask = {}) {
  const wa = /^[0-9]{8,15}$/.test(s.whatsapp || '') ? s.whatsapp : '';
  const ig = (s.instagram || '').replace(/^@/, '').replace(/[^\w.]/g, '');
  const rows = [
    wa && `<a href="https://wa.me/${wa}">WhatsApp +${wa}</a>`,
    ig && `<a href="https://instagram.com/${ig}">Instagram @${ig}</a>`,
    s.email && `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`
  ].filter(Boolean);
  $('footer').innerHTML = `<div class="skyline">${skyline()}</div><div class="wrap">
    <div><a class="logo" href="index.html"><img src="img/logo-hikers.svg" width="270" height="150" alt="No Signal Trips"></a><p class="small">Mountain trips in Himachal and Uttarakhand.</p></div>
    <div class="small links">${rows.join('') || '<a href="index.html#enquire">Send us an enquiry</a>'}</div>
    <div class="small links"><a href="account.html">My account</a>${stories ? '<a href="blog.html">Blog</a>' : ''}<a href="terms.html">Booking terms</a><a href="privacy.html">Privacy</a><span>© ${new Date().getFullYear()} No Signal Trips</span></div></div>
    ${wa ? `<button type="button" class="wa" id="wa" aria-label="Write to us on WhatsApp" aria-haspopup="dialog" aria-expanded="false"><svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><path fill="#fff" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm5.8 15.7c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.7 8.7 0 0 1-4.3-3.8c-.3-.6.3-.5 1-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.5 4.9c2 .9 2.8 1 3.9.8a3.3 3.3 0 0 0 2.1-1.5 2.7 2.7 0 0 0 .2-1.5c-.1-.2-.3-.3-.6-.4Z"/></svg></button>` : ''}`;
  if (wa) chat($('wa'), { wa, ...ask });
}

// ---------- enquiry form, used on the home page and on every trip page ----------
// `brief` is the short form on a trip page. `extra` writes the choices made above it, and they go in the notes.
export function enquiryForm(el, { items, selected, settings, user, brief, extra, act = 'Send enquiry' }) {
  const KEY = brief ? 'taarova-book' : 'taarova-enquiry';
  const opts = (list, v) => list.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
  const off = brief ? ' hidden' : '';
  el.innerHTML = `<form class="form${brief ? ' brief' : ''}" id="enq">
    <label>${brief ? '<span class="vh">Full name</span>' : 'Your name'}<input id="e-name"${brief ? ' placeholder="Full name"' : ''} required maxlength="100" autocomplete="name"></label>
    <label>${brief ? '<span class="vh">Phone or WhatsApp number</span>' : 'Phone or WhatsApp number'}<input id="e-phone"${brief ? ' placeholder="Phone or WhatsApp number"' : ''} required type="tel" inputmode="tel" autocomplete="tel" pattern="[0-9+ \\(\\)\\-]{8,20}" title="A phone number with at least 8 digits"></label>
    ${brief ? '<label><span class="vh">Email address, optional</span><input id="e-email" placeholder="Email (optional)" type="email" autocomplete="email" maxlength="120"></label>' : ''}
    <label${off}>Trip or experience<select id="e-item">${opts([...items, 'Custom trip'], selected)}</select></label>
    <label${off}>Travelling with<select id="e-party">${opts(Object.values(WHO))}</select></label>
    <label class="num">Number of travellers<input id="e-count" type="number" min="1" max="60" value="1" required></label>
    <label${off}>Month<select id="e-month">${opts(['Not sure yet', ...MONTHS])}</select></label>
    <label class="full"${off}>Starting from<input id="e-from" maxlength="80" placeholder="Delhi, Chandigarh, Haridwar"></label>
    <label class="full">${brief ? '<span class="vh">Special requests, optional</span>' : 'Anything else?'}<textarea id="e-notes" maxlength="${brief ? 400 : 1000}" placeholder="${brief ? 'Special requests (optional)' : 'Budget, special occasion, food preferences'}"></textarea></label>
    <label class="trap" aria-hidden="true">Leave this empty<input id="e-website" tabindex="-1" autocomplete="off"></label>
    <div class="full actions"><button class="btn red" id="e-send">${act}</button>
    <p class="small">${brief ? 'Nothing to pay now. We confirm the details with you first.' : 'We use these details only to plan your trip.'} <a href="privacy.html">Privacy</a></p></div>
    <p class="full msg" id="e-msg" role="status"></p></form>`;
  // The short form keeps only who you are, because the rest belongs to one trip.
  const ids = brief ? ['name', 'phone', 'email'] : ['name', 'phone', 'item', 'party', 'count', 'month', 'from', 'notes'];
  try {
    const d = JSON.parse(sessionStorage.getItem(KEY) || '{}');
    ids.forEach(i => { if (d[i] && !(i === 'item' && selected)) $('e-' + i).value = d[i]; });
    if (!$('e-item').value) $('e-item').value = 'Custom trip';
  } catch { /* storage is optional */ }
  const form = $('enq');
  fillIn($('e-name'), $('e-phone')).catch(() => {});
  form.oninput = () => { try { sessionStorage.setItem(KEY, JSON.stringify(Object.fromEntries(ids.map(i => [i, $('e-' + i).value])))); } catch { /* optional */ } };
  // One person is solo and a couple is two, until the visitor says otherwise.
  $('e-party').onchange = e => {
    const n = { [WHO.solo]: 1, [WHO.couple]: 2 }[e.target.value];
    if (n) $('e-count').value = n; else if ($('e-count').value === '1') $('e-count').value = 2;
  };
  form.onsubmit = async e => {
    e.preventDefault();
    if ($('e-website').value) return;
    const digits = $('e-phone').value.replace(/\D/g, '').length;
    if (digits < 8 || digits > 15) { $('e-msg').textContent = 'Check your phone number. It needs 8 to 15 digits.'; $('e-phone').focus(); return; }
    // Ask again now: the visitor may have logged in or out in another tab.
    const now = await getUser(10000);
    const v = i => $('e-' + i).value.trim();
    const row = { user_id: now?.id || null, name: v('name'), phone: v('phone'), item: v('item'), party: v('party'), travellers: +v('count'), travel_month: v('month'), start_city: v('from'), notes: v('notes') };
    if (brief) { row.party = row.travellers === 1 ? WHO.solo : ''; row.start_city = ''; row.notes = [v('email') && `Email: ${v('email')}`, extra(), row.notes].filter(Boolean).join('\n').slice(0, 1000); }
    const wa = /^[0-9]{8,15}$/.test(settings?.whatsapp || '') ? settings.whatsapp : '';
    const text = `Hi No Signal Trips! I'm ${row.name}.\nTrip: ${row.item}\nTravelling with: ${row.party ? row.party + ', ' : ''}${plural(row.travellers, 'traveller')}${brief && row.travel_month === 'Not sure yet' ? '' : `\nMonth: ${row.travel_month}`}${brief ? '' : `\nFrom: ${row.start_city || 'not sure yet'}`}${row.notes ? '\n' + row.notes : ''}`;
    const waBtn = wa ? ` <a class="btn white" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(text)}">Send on WhatsApp</a>` : '';
    $('e-send').disabled = true; $('e-msg').textContent = 'Sending…';
    let error;
    try { error = sb ? (await sb.from('enquiries').insert(row)).error : { message: 'offline' }; } catch (x) { error = x; }
    $('e-send').disabled = false;
    if (error) {
      const many = /Too many/.test(error.message);
      $('e-msg').innerHTML = `<b>Your enquiry was not sent.</b> ${many ? 'Too many enquiries came in. Please try again in an hour.' : 'Check your connection and try again.'}${waBtn}`;
      return;
    }
    try { sessionStorage.removeItem(KEY); } catch { /* optional */ }
    form.reset();
    $('e-msg').innerHTML = `<b>${brief ? 'We have your request.' : 'Enquiry received.'}</b> We'll contact you on ${esc(row.phone)}. ${wa ? 'For a faster reply, send it on WhatsApp as well. ' : ''}${now ? 'You can follow it in <a href="account.html">My trips</a>.' : ''}${waBtn}`;
  };
}
