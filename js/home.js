import { names, $, esc, inr, pic, priceText, tripUrl, safeUrl, plural, WHO, TAGS, LEVELS, loadContent, getUser, shell, footer, enquiryForm, isClip, clip, playClips } from './common.js?v=11';
import { horizon, ridges } from './peaks.js?v=11';
import { planner, planName } from './plan.js?v=11';
import { builder } from './build.js?v=11';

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
const st = { tag: '' };
const used = new Set(c.trips.flatMap(t => t.tags));
$('chips').innerHTML = [['', 'All'], ...Object.entries(TAGS).filter(([k]) => used.has(k))].map(([k, v]) => `<button data-k="${k}">${v}</button>`).join('');
function list() {
  const trips = c.trips.filter(t => !st.tag || t.tags.includes(st.tag));
  $('trip-grid').innerHTML = trips.map((t, i) => `<a class="trip${!i && trips.length % 3 === 1 && trips.length > 1 ? ' wide' : ''}" href="${tripUrl(t)}"><div class="pic">${pic(t)}</div>
    <div><h3>${esc(t.name)}</h3><p class="soft">${plural(t.nights, 'night')}${t.start_city ? ' from ' + esc(t.start_city) : ''}</p><p class="soft">${esc(t.dates)}</p><p class="price">${priceText(t)}</p></div></a>`).join('')
    + `<a class="trip own${trips.length % 3 ? '' : ' across'}" href="#enquire" data-item="Custom trip"><h3>${trips.length ? 'Want something else?' : 'No trip matches that yet'}</h3><p>Tell us the place, the dates and your budget. We'll plan a trip around you.</p><span class="btn line">Ask for a custom trip</span></a>`;
  $('count').innerHTML = `${plural(trips.length, 'trip')}. GST is extra.`;
  document.querySelectorAll('#chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === st.tag));
}
$('chips').onclick = e => { const b = e.target.closest('button'); if (b) { st.tag = b.dataset.k; list(); } };

// Only the bike is a photo of the real vehicle so far. The others show the country they drive through.
$('ride-grid').innerHTML = [
  ['Cars', 'For couples and families who want their own pace.', 'clip-kasol-river', 'Ask for a car'],
  ['Vans', 'For groups who want to travel together.', 'uttarakhand-valley', 'Ask for a van'],
  ['Bikes', 'For the open road around Manali and up to Ladakh.', 'himalayan-bike', 'Ask for a bike'],
  ['Hotels and homestays', 'From village homes to hotels, to suit your budget.', 'mountain-homestay', 'Ask for a room']
].map(([t, p, img, ask]) => `<a href="#enquire" data-item="Custom trip" data-note="I need: ${t}"><span class="pic"><img src="img/${img}.jpg" alt="" loading="lazy"></span><strong>${t}</strong><span class="soft">${p}</span><span class="go">${ask}</span></a>`).join('');

// Experiences: the film night, then every evening with a photo, then the long journeys. Visitors swipe or use the names.
const cost = x => x.price == null ? esc(x.price_note || 'Price on request') : `From <b>${inr(x.price)}</b>${x.price_unit === 'group' ? ' per group' : ' each'}`;
const isNight = x => x.tags.includes('night') || /night|evening/i.test(x.name + x.duration);
const evenings = c.experiences.filter(x => isNight(x) && !x.tags.includes('yatra') && x.slug !== 'cinema-under-the-stars');
const view = x => `<div class="view">${isClip(x.image_url) ? clip(x.image_url, x.name) : pic(x)}</div>`;
$('deck').insertAdjacentHTML('beforeend', evenings.filter(x => safeUrl(x.image_url)).map(x => `<article class="scene" data-name="${esc(x.name)}">${view(x)}<div class="txt"><h3>${esc(x.name)}</h3>${x.summary ? `<p>${esc(x.summary)}</p>` : ''}
    <dl class="tiers"><div><dt>Where</dt><dd>${esc(x.place)}</dd></div><div><dt>How long</dt><dd>${esc(x.duration)}</dd></div><div><dt>Price</dt><dd>${cost(x)}</dd></div></dl><a class="btn gold" href="#enquire" data-item="${esc(x.name)}">Ask about this</a></div></article>`).join('')
  + c.trips.filter(t => t.nights >= 5).map(t => `<article class="scene" data-name="${esc(t.name)}">${view(t)}<div class="txt"><h3>${esc(t.name)}</h3><p>${esc(t.summary)}</p>
    <dl class="tiers"><div><dt>How long</dt><dd>${plural(t.nights, 'night')}</dd></div><div><dt>When</dt><dd>${esc(t.dates.split(',')[0])}</dd></div><div><dt>Price</dt><dd>${priceText(t)}</dd></div></dl><a class="btn gold" href="${tripUrl(t)}">See the full plan</a></div></article>`).join(''));
playClips($('deck'));
$('night-more').innerHTML = evenings.filter(x => !safeUrl(x.image_url)).map(x => `<li><a href="#enquire" data-item="${esc(x.name)}"><strong>${esc(x.name)}</strong><span>${esc(x.summary || x.place)}</span><span class="price">${cost(x)}</span></a></li>`).join('');
const deck = $('deck'), scenes = [...deck.children];
let at = 0;
$('deck-tabs').innerHTML = scenes.map((x, i) => `<button type="button" data-i="${i}">${esc(x.dataset.name)}</button>`).join('');
const show = i => { at = i; [...$('deck-tabs').children].forEach((b, j) => b.setAttribute('aria-pressed', i === j)); $('deck-back').disabled = !i; $('deck-next').disabled = i === scenes.length - 1; const b = $('deck-tabs').children[i]; $('deck-tabs').scrollTo({ left: b.offsetLeft - 18 }); };
const go = i => deck.scrollTo({ left: scenes[i].offsetLeft });
$('deck-tabs').onclick = e => { if (e.target.dataset.i) go(+e.target.dataset.i); };
$('deck-back').onclick = () => go(Math.max(0, at - 1));
$('deck-next').onclick = () => go(Math.min(scenes.length - 1, at + 1));
const watch = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) show(scenes.indexOf(e.target)); }), { root: deck, threshold: .6 });
scenes.forEach(x => watch.observe(x));
show(0);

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
const send = ({ item, people, party, note }) => {
  $('e-item').value = item;
  $('e-count').value = people;
  if (party || (people > 1 && $('e-party').value === WHO.solo)) $('e-party').value = WHO[party || 'friends'];
  // Choosing again replaces the last plan and keeps anything the visitor typed.
  $('e-notes').value = [note, ...$('e-notes').value.split('\n').filter(l => !l.startsWith('My plan:') && l !== "I'm travelling solo.")].join('\n').trim();
  $('enq').dispatchEvent(new Event('input'));
};
const plans = planner(c, s, send);

// Kasol and Tosh come first, then Manali. Each has its own picks and its own "make your own trip".
const lv = p => (LEVELS[p.level] || LEVELS.easy)[0].toLowerCase();
for (const [box, slug] of [['kasol', 'kasol-tosh'], ['manali', 'manali']]) {
  const d = c.destinations.find(x => x.slug === slug), el = $(box), at = k => el.querySelector(`[data-${k}]`);
  if (!d) { el.hidden = true; continue; }
  at('about').textContent = d.about || d.tagline;
  const picks = (c.plans || []).filter(p => p.destination_slug === slug && p.pick).sort((a, b) => b.days - a.days || a.sort - b.sort);
  at('picks').innerHTML = (box === 'kasol' ? picks.slice(0, 5) : [...picks].sort((a, b) => a.sort - b.sort)).map(p => box === 'kasol'
    ? `<a href="#plan" data-open="${esc(p.slug)}">${pic(p)}<span><strong>${esc(p.name)}</strong><span>${plural(p.days, 'day')}, ${lv(p)}</span></span></a>`
    : `<li><a href="#plan" data-open="${esc(p.slug)}"><strong>${esc(p.name)}</strong><span class="soft">${esc(p.summary)}</span><b>${plural(p.days, 'day')}</b></a></li>`).join('');
  const adds = c.experiences.filter(x => x.destination_slug === slug && !isNight(x));
  at('adds').innerHTML = adds.length ? `<b>Add to your trip:</b> ${adds.map(x => `${esc(x.name)} (${x.price == null ? 'price on request' : 'from ' + inr(x.price)})`).join(', ')}` : '';
  if (d.activities?.length) builder(at('build'), d, send);
}
document.addEventListener('click', e => { const a = e.target.closest('[data-open]'); if (a && plans) { e.preventDefault(); plans.open(a.dataset.open); } });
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
