import { names, $, esc, inr, pic, priceText, tripUrl, safeUrl, plural, MONTHS, WHO, TAGS, loadContent, getUser, shell, footer, enquiryForm, isClip, clip, playClips } from './common.js?v=10';
import { horizon, ridges } from './peaks.js?v=10';
import { planner, planName } from './plan.js?v=10';

// On the homepage itself, menu links scroll instead of loading the page again.
const nav = user => { shell(user); here($('nav')); paint(); };
// The menu is clear over the opening photo and turns white once the visitor scrolls or opens it.
const paint = () => {
  const over = scrollY < 40 && !$('menu').classList.contains('open');
  $('nav').classList.toggle('over', over);
  $('nav').querySelector('.logo img').src = `img/${over ? 'logo-white' : 'logo'}.svg`;
};
addEventListener('scroll', paint, { passive: true });
$('nav').addEventListener('click', paint);
const here = root => root.querySelectorAll('a[href^="index.html#"]').forEach(a => a.setAttribute('href', a.getAttribute('href').slice(10)));

nav(null);
$('horizon').innerHTML = horizon();
// The mountain line draws itself when the visitor reaches it.
new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { $('horizon').classList.add('seen'); o.disconnect(); } }, { threshold: .4 }).observe($('horizon'));
$('dusk').innerHTML = ridges(['#9fb7c9', '#43607c', '#0a1128']);
$('dawn').innerHTML = ridges(['#1d2c50', '#ffffff']);
const [c, user] = await Promise.all([loadContent(), getUser()]);
nav(user);
const s = c.site_settings[0] || {};

// Full-screen opening: a wide video on computers and an upright one on phones, both chosen in admin.
// Without a video, the photo given place 1 in admin fills it.
if (s.hero_title) $('hero-title').innerHTML = s.hero_title.match(/[^.!?]+[.!?]*/g).map(x => `<span>${esc(x.trim())}</span>`).join(' ');
if (s.hero_note) $('hero-note').textContent = s.hero_note;
const cover = c.gallery.find(g => g.cover === 1 && safeUrl(g.image_url) && !isClip(g.image_url));
const upright = matchMedia('(max-width:900px) and (orientation:portrait)');
const icon = held => { $('hold').innerHTML = `<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path d="${held ? 'M5 3l10 6-10 6z' : 'M4 3h3.5v12H4zM10.5 3H14v12h-3.5z'}"/></svg>`; $('hold').setAttribute('aria-label', held ? 'Play the background video' : 'Pause the background video'); };
let film, held = false;
function opening() {
  const u = safeUrl((upright.matches && s.opening_tall_url) || s.opening_url), img = $('hero-photo');
  const photo = !isClip(u), poster = !photo && u.startsWith('img/') ? u.replace(/mp4$/i, 'jpg') : '';
  film?.remove(); film = null; $('hold').hidden = true;
  $('top').classList.toggle('own', !poster);
  if (!poster) {
    $('hero-tall')?.remove();
    img.src = cover?.image_url || 'img/kedarnath-temple.jpg'; img.alt = cover?.caption || 'Kedarnath temple';
  }
  // The still picture stays for visitors who save data, are on a slow connection or turn motion off.
  const net = navigator.connection || {};
  if (photo || net.saveData || /2g|3g/.test(net.effectiveType) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  film = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src: u });
  film.setAttribute('aria-hidden', 'true');
  film.onplaying = e => { e.target.classList.add('on'); $('hold').hidden = false; };
  $('top').querySelector('picture').after(film);
  if (!held) film.play().catch(() => {});
}
icon(false);
$('hold').onclick = () => { held = !held; icon(held); held ? film?.pause() : film?.play().catch(() => {}); };
opening();
upright.addEventListener('change', opening);
new IntersectionObserver(([e]) => { if (!film || held) return; e.isIntersecting ? film.play().catch(() => {}) : film.pause(); }).observe($('top'));

// how it works: real plans to pick from, then what a quote covers
const picks = c.destinations.map(d => (c.plans || []).filter(p => p.destination_slug === d.slug)).filter(a => a.length).flatMap(a => a.slice(0, 2)).slice(0, 4);
$('step-pick').innerHTML = `<ul>${picks.map(p => `<li><b>${esc(p.name)}</b><span>${plural(p.days, 'day')}</span></li>`).join('')}</ul>`;
$('step-quote').innerHTML = `<strong>Your quote</strong><dl>${[['Dates', 'The ones you choose'], ['Cab', 'With a local driver'], ['Room', 'To suit your budget'], ['Guide', `Free from ${s.guide_free_from || 8} people`], ['Price', 'In full, before you pay']].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

// solo travellers
$('solo-clip').innerHTML = clip('img/clip-stream-bridge.mp4', 'Walking across a mountain stream with a dog');
playClips($('solo-clip'));
const joins = c.trips.filter(t => t.audience.includes('solo') && t.tags.includes('group'));
$('solo-title').hidden = !joins.length;
$('solo-trips').innerHTML = joins.map(t => `<li><a href="${tripUrl(t)}"><strong>${esc(t.name)}</strong><span>${plural(t.nights, 'night')}</span><span class="price">${priceText(t)}</span></a></li>`).join('');

// trips
const st = { tag: '', where: '', when: '', who: '' };
$('s-where').innerHTML += c.destinations.map(d => `<option value="${esc(d.slug)}">${esc(d.name)}</option>`).join('');
$('s-when').innerHTML += MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
$('s-who').innerHTML += Object.entries(WHO).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
const used = new Set(c.trips.flatMap(t => t.tags));
$('chips').innerHTML = [['', 'All'], ...Object.entries(TAGS).filter(([k]) => used.has(k))].map(([k, v]) => `<button data-k="${k}">${v}</button>`).join('');
function list() {
  const trips = c.trips.filter(t => (!st.tag || t.tags.includes(st.tag)) && (!st.where || t.destination_slug === st.where) && (!st.who || t.audience.includes(st.who)) && (!st.when || t.months.includes(+st.when)));
  const filtered = Object.values(st).some(Boolean);
  $('trip-grid').innerHTML = trips.map((t, i) => `<a class="trip${!i && trips.length % 3 === 1 && trips.length > 1 ? ' wide' : ''}" href="${tripUrl(t)}"><div class="pic">${pic(t)}</div>
    <div><h3>${esc(t.name)}</h3><p class="soft">${plural(t.nights, 'night')}${t.start_city ? ' from ' + esc(t.start_city) : ''}</p><p class="soft">${esc(t.dates)}</p><p class="price">${priceText(t)}</p></div></a>`).join('')
    + `<a class="trip own" href="#enquire" data-item="Custom trip"><h3>${trips.length ? 'Want something else?' : 'No trip matches that yet'}</h3><p>Tell us the place, the dates and your budget. We'll plan a trip around you.</p><span class="btn line">Ask for a custom trip</span></a>`;
  $('count').innerHTML = `${plural(trips.length, 'trip')}. GST is extra.${filtered ? ' <button class="linkbtn" id="clear">Show all trips</button>' : ''}`;
  if (filtered) $('clear').onclick = () => { Object.assign(st, { tag: '', where: '', when: '', who: '' }); $('search').reset(); list(); };
  document.querySelectorAll('#chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === st.tag));
}
$('chips').onclick = e => { const b = e.target.closest('button'); if (b) { st.tag = b.dataset.k; list(); } };
$('search').onchange = () => { Object.assign(st, { where: $('s-where').value, when: $('s-when').value, who: $('s-who').value }); list(); };
$('search').onsubmit = e => e.preventDefault();

// Only the bike is a photo of the real vehicle so far. The others show the country they drive through.
$('ride-grid').innerHTML = [
  ['Cars', 'For couples and families who want their own pace.', 'clip-kasol-river', 'Ask for a car'],
  ['Vans', 'For groups who want to travel together.', 'uttarakhand-valley', 'Ask for a van'],
  ['Bikes', 'For the open road around Manali and up to Ladakh.', 'himalayan-bike', 'Ask for a bike'],
  ['Hotels and homestays', 'From village homes to hotels, to suit your budget.', 'mountain-homestay', 'Ask for a room']
].map(([t, p, img, ask]) => `<a href="#enquire" data-item="Custom trip" data-note="I need: ${t}"><span class="pic"><img src="img/${img}.jpg" alt="" loading="lazy"></span><strong>${t}</strong><span class="soft">${p}</span><span class="go">${ask}</span></a>`).join('');

// things to do, split into day and night
const cost = x => x.price == null ? esc(x.price_note || 'Price on request') : `From <b>${inr(x.price)}</b>${x.price_unit === 'group' ? ' per group' : ''}`;
const card = x => `<a href="#enquire" data-item="${esc(x.name)}"><div class="pic">${pic(x)}</div><div><h3>${esc(x.name)}</h3><p class="soft">${esc(x.place)}</p><p class="soft">${esc(x.duration)}</p><p class="price">${cost(x)}</p></div></a>`;
const isNight = x => x.tags.includes('night') || /night|evening/i.test(x.name + x.duration);
$('day-list').innerHTML = c.experiences.filter(x => !isNight(x)).map(card).join('');
$('night-list').innerHTML = c.experiences.filter(x => isNight(x) && x.slug !== 'cinema-under-the-stars').map(card).join('');

// the cinema screen plays the video chosen in admin
const media = safeUrl(s.hero_media_url), poster = safeUrl(s.hero_poster_url);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
$('screen').innerHTML = (/\.(mp4|webm)$/i.test(media)
  ? `<video src="${esc(media)}" poster="${esc(poster)}" ${still ? '' : 'autoplay'} muted loop playsinline aria-label="Mist moving over a green mountain valley"></video>`
  : `<img src="${esc(media || 'img/himachal-mist-poster.jpg')}" alt="">`);
$('tiers').innerHTML = [['Seat', s.cinema_price], ['Private setup for two', s.cinema_couple_price], ['Birthdays and proposals', null]].map(([l, p]) => `<div><dt>${l}</dt><dd>${p == null ? 'On request' : inr(p)}</dd></div>`).join('');

const clips = c.gallery.filter(g => isClip(g.image_url));
$('clips').innerHTML = clips.map(g => `<figure>${clip(g.image_url, g.caption)}<figcaption>${esc(g.caption)}</figcaption></figure>`).join('');
$('clips').hidden = !clips.length;
playClips($('clips'));
$('gal').innerHTML = c.gallery.filter(g => !isClip(g.image_url)).map(g => `<figure class="${esc(g.shape)}">${pic(g)}<figcaption>${esc(g.caption)}</figcaption></figure>`).join('');
list();
enquiryForm($('enquiry'), { items: [...(c.plans || []).filter(p => p.bookable !== false).map(planName), ...[...c.trips, ...c.experiences].map(x => x.name)], settings: s, user });
const plans = planner(c, s, ({ item, people, party, note }) => {
  $('e-item').value = item;
  $('e-count').value = people;
  if (party || (people > 1 && $('e-party').value === WHO.solo)) $('e-party').value = WHO[party || 'friends'];
  // Choosing again replaces the last plan and keeps anything the visitor typed.
  $('e-notes').value = [note, ...$('e-notes').value.split('\n').filter(l => !l.startsWith('My plan:') && l !== "I'm travelling solo.")].join('\n').trim();
  $('enq').dispatchEvent(new Event('input'));
});
$('solo-plans').onclick = () => plans?.solo();
footer(s, { places: names(c.destinations) });
here($('footer'));
document.addEventListener('click', e => {
  const a = e.target.closest('[data-item]');
  if (!a) return;
  $('e-item').value = a.dataset.item;
  if (a.dataset.party) { $('e-party').value = WHO[a.dataset.party]; $('e-party').dispatchEvent(new Event('change')); }
  if (a.dataset.note && !$('e-notes').value.includes(a.dataset.note)) $('e-notes').value = ($('e-notes').value + '\n' + a.dataset.note).trim();
});
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
