import { example, names, $, esc, inr, pic, priceFor, safeUrl, plural, WHO, loadContent, getUser, shell, footer, enquiryForm, isClip, clip, playClips, postCard } from './common.js?v=30';
import { ridges } from './peaks.js?v=30';
import { planName } from './plan.js?v=30';
import { packages, tripPack } from './package.js?v=30';
import { catalog, wireCards } from './catalog.js?v=30';
import { groupTrips, isOpen, joinLine } from './groups.js?v=30';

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
$('dusk').innerHTML = ridges(['#9fb7c9', '#43607c', '#0a1128']);
$('dawn').innerHTML = ridges(['#43607c', getComputedStyle(document.body).backgroundColor]);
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
const main = catalog(c).find(p => p.open && p.x.featured);
const kasol = (c.plans || []).filter(p => p.destination_slug === 'kasol-tosh' && p.pick && p.bookable !== false).sort((a, b) => a.days - b.days || a.sort - b.sort);
const range = `${kasol[0]?.days} to ${kasol.at(-1)?.days} days`;
// Step 1 joins a photo of each trip. Step 2 draws the route with what we settle together.
$('step-pick').innerHTML = [main && ['manali', 'stock-hadimba-snow', 'Manali and Sissu', plural(main.days, 'day')], kasol.length && ['kasol', 'stream-cafe', 'Kasol, Chalal and Tosh', range]].filter(Boolean).map(([id, img, a, b]) => `<a href="#${id}"><img src="img/${img}.jpg" alt="" loading="lazy"><span><b>${a}</b>${b}</span></a>`).join('');
$('step-quote').innerHTML = `<img src="img/plan-map.svg" alt="Route from Delhi to Manali, Sissu, Kasol and Tosh" loading="lazy">${['Sissu', 'Manali', 'Kasol', 'Tosh', 'From Delhi'].map(x => `<i class="at-${x.split(' ').pop().toLowerCase()}" aria-hidden="true">${x}</i>`).join('')}
  <div class="note"><strong>Your plan</strong><ul>${['Your dates', 'Cab and driver', 'Room in your budget', 'Price before you pay'].map(x => `<li>${x}</li>`).join('')}</ul></div>`;

// solo travellers
$('solo-clip').innerHTML = clip('img/clip-stream-bridge.mp4', 'Walking across a mountain stream with a dog');
playClips($('solo-clip'));
// Cars and vans have no picture until there is a photo of the real one. Add its name in img/ as the third part.
$('ride-grid').innerHTML = [
  ['Bikes', 'For the open road around Manali and Kasol.', 'himalayan-bike', 'Ask for a bike'],
  ['Hotels and homestays', 'From village homes to hotels, to suit your budget.', 'tosh-stay-double', 'See our stay in Tosh', 'stay.html'],
  ['Cars', 'For couples and families who want their own pace.', '', 'Ask for a car'],
  ['Vans', 'For groups who want to travel together.', '', 'Ask for a van']
].map(([t, p, img, ask, page]) => `<a ${page ? `href="${page}"` : `href="#enquire" data-item="Custom trip" data-note="I need: ${t}"`}${img ? '' : ' class="bare"'}>${img ? `<span class="pic"><img src="img/${img}.jpg" alt="" loading="lazy"></span>` : ''}<strong>${t}</strong><span class="soft">${p}</span><span class="go">${ask}</span></a>`).join('');

// Featured experiences: the film night, then the ones ticked in admin. Visitors swipe or use the names.
const cost = x => x.price == null ? esc(x.price_note || 'Price on request') : `From <b>${inr(x.price)}</b>${x.price_unit === 'group' ? ' per group' : ' each'}`;
const featured = c.experiences.filter(x => x.featured && x.slug !== 'cinema-under-the-stars');
const view = x => `<div class="view">${isClip(x.image_url) ? clip(x.image_url, x.name) : pic(x)}</div>`;
$('deck').insertAdjacentHTML('beforeend', featured.filter(x => safeUrl(x.image_url)).map(x => `<article class="scene" data-name="${esc(x.name)}">${view(x)}<div class="txt"><h3>${esc(x.name)}</h3>${x.summary ? `<p>${esc(x.summary)}</p>` : ''}
    <dl class="tiers"><div><dt>Where</dt><dd>${esc(x.place)}</dd></div><div><dt>How long</dt><dd>${esc(x.duration)}</dd></div><div><dt>Price</dt><dd>${cost(x)}</dd></div></dl><a class="btn gold" href="#enquire" data-item="${esc(x.name)}">Ask about this</a></div></article>`).join('') + `<article class="scene" id="gatherings" data-name="Gatherings"><div class="view">${clip('img/clip-crystal-artist.mp4', 'A masked artist balancing a crystal ball among bamboo')}<span class="view-from">Crystal ball artist, Kyoto</span></div>
  <div class="txt"><span class="gx-soon">Coming soon</span><h3>No Signal Gatherings</h3><p>Mountain music, unexpected performances and shared tables. It's an idea we're working on, and nothing is open to book yet.</p><a class="btn line" href="gatherings.html">See what we're imagining</a></div></article>`);
playClips($('deck'));
$('night-more').innerHTML = featured.filter(x => !safeUrl(x.image_url)).map(x => `<li><a href="#enquire" data-item="${esc(x.name)}"><strong>${esc(x.name)}</strong><span>${esc(x.summary || x.place)}</span><span class="price">${cost(x)}</span></a></li>`).join('');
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
  ? `<video src="${esc(media)}" poster="${esc(poster)}" preload="none" muted loop playsinline aria-label="${/film/.test(media) ? 'Friends on blankets watching a film on an outdoor screen' : 'Film night'}"></video>${example(media)}`
  : `<img src="${esc(media || 'img/himachal-mist-poster.jpg')}" alt="">`);
// The film loads only when the visitor gets near it.
const reel = $('screen').querySelector('video');
if (reel && !still) new IntersectionObserver(([e]) => { e.isIntersecting ? reel.play().catch(() => {}) : reel.pause(); }, { rootMargin: '200px' }).observe(reel);
$('tiers').innerHTML = [['Seat', s.cinema_price], ['Private setup for two', s.cinema_couple_price], ['Birthdays and proposals', null]].map(([l, p]) => `<div><dt>${l}</dt><dd>${p == null ? 'On request' : inr(p)}</dd></div>`).join('');

const clips = c.gallery.filter(g => isClip(g.image_url));
$('clips').innerHTML = clips.map(g => `<figure>${clip(g.image_url, g.caption)}<figcaption>${esc(g.caption)}</figcaption></figure>`).join('');
$('clips').hidden = !clips.length;
playClips($('clips'));
$('gal').innerHTML = c.gallery.filter(g => !isClip(g.image_url)).map(g => `<figure class="${esc(g.shape)}">${pic(g)}<figcaption>${esc(g.caption)}</figcaption></figure>`).join('');
enquiryForm($('enquiry'), { items: [...(c.plans || []).filter(p => p.bookable !== false).map(planName), ...[...c.trips, ...c.experiences].map(x => x.name)], settings: s, user });
const send = ({ item, plan, people, party, note }) => {
  $('e-item').value = plan ? planName(plan) : item;
  $('e-count').value = people;
  if (party || (people > 1 && $('e-party').value === WHO.solo)) $('e-party').value = WHO[party || 'friends'];
  // Choosing again replaces the last plan and keeps anything the visitor typed.
  $('e-notes').value = [note, ...$('e-notes').value.split('\n').filter(l => !l.startsWith('My plan:') && l !== "I'm travelling solo.")].join('\n').trim();
  $('enq').dispatchEvent(new Event('input'));
};
const groups = groupTrips(c, s);

// Trips to compare: the one ticked as featured in admin, Kasol with the plans ticked as "our pick", and the first Uttarakhand trip.
const valley = c.destinations.find(d => d.slug === 'kasol-tosh');
let days = null;
if (valley && kasol.length) {
  const el = $('kasol');
  el.querySelector('[data-about]').textContent = valley.about || valley.tagline;
  const group = groups.find(g => g.destination_slug === valley.slug && isOpen(g));
  if (group) el.querySelector('.intro').insertAdjacentHTML('afterend', joinLine(group));
  days = packages(el.querySelector('[data-pack]'), {
    plans: kasol, photo: true, places: true, free: s.guide_free_from, guide: s.guide_price, send,
    from: s.from_city ? { city: s.from_city, pickup: s.city_pickup, drop: s.city_drop, bus: s.city_bus_price, cab: s.city_cab_price, cabFrom: s.city_cab_from || 4, seats: s.city_cab_seats || 6 } : null
  }).days;
}
if (main) tripPack($('manali'), main.x, { url: main.url, send });
const yatra = catalog(c).find(p => p.place === 'kedarnath-badrinath');
if (yatra) tripPack($('uttarakhand'), yatra.x, { url: yatra.url, send });
const each = (x, n = 4) => { const g = priceFor(x, n); return g ? inr(g.price) : 'On request'; };
const starts = (main?.x.choices || []).filter(x => x.group === 'Start' && x.add != null);
const shorter = [...new Map(kasol.map(p => [p.days, p])).values()].filter(p => p.days % 2);
const pair = [
  main && ['manali', main.name, pic(main.x), [
    ['How long', `${plural(main.days, 'day')}, ${plural(main.nights, 'night')}`],
    ['Price each, 4 or more people', main.price == null ? 'On request' : starts.length ? starts.map(x => `<b>${inr(main.price + x.add)}</b> from ${esc(x.name)}`).join('<br>') : `<b>${inr(main.price)}</b>`],
    ['What you see', 'Hadimba Temple, Old Manali, Solang Valley, the Atal Tunnel, Sissu and Kasol'],
    ['Good for', 'Snow and a full winter holiday'],
    ['Best time', 'December to March'],
    ['Getting there', 'The bus from Delhi and back is in the price']]],
  valley && kasol.length && ['kasol', 'Kasol, Chalal and Tosh', pic(valley), [
    ['How long', `${range}, you choose`],
    ['Price each, 4 or more people', shorter.map(p => `<b>${each(p)}</b> for ${plural(p.days, 'day')}`).join('<br>')],
    ['What you see', 'Kasol cafés, Chalal village, Manikaran hot springs, and Tosh and its waterfall'],
    ['Good for', 'A short break on a small budget'],
    ['Best time', 'March to November for Tosh. Kasol is open all year'],
    ['Getting there', `You meet us in Kasol${s.from_city && s.city_bus_price ? `, or add the ${esc(s.from_city)} bus for ${inr(s.city_bus_price)}` : ''}`]]],
  yatra && ['uttarakhand', `Uttarakhand: ${yatra.name}`, pic(yatra.x), [
    ['How long', `${plural(yatra.days, 'day')}, ${plural(yatra.nights, 'night')}`],
    ['Price each', yatra.open ? yatra.price == null ? 'On request' : `<b>${inr(yatra.price)}</b>` : '<span class="soon">Opens in season</span><br>We add the price before it opens'],
    ['What you see', 'Yamunotri, Gangotri, Kedarnath and Badrinath'],
    ['Good for', 'A temple journey with family or friends'],
    ['Best time', 'May, June, September and October'],
    ['Getting there', `Starts and ends in ${esc(yatra.x.start_city)}`]]]
].filter(Boolean);
$('worlds').dataset.n = pair.length;
$('worlds').innerHTML = pair.map(([id, name, img, rows]) => `<article><div class="pic">${img}</div><h3>${esc(name)}</h3>
  <dl>${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><button type="button" class="btn" data-world="${id}" aria-label="Show ${esc(name)}"></button></article>`).join('');

// The trip ticked as featured in admin, with its place standing behind the peaks.
const star = main;
const FILMS = { 'img/clip-bonfire-friends.mp4': 'Friends around a bonfire in the snow', 'img/clip-snow-walk.mp4': 'Walking through fresh snow towards the peaks', 'img/clip-kasol-riverside.mp4': 'The river and hills from a café in Kasol' };
if (star) {
  const t = star.x, place = c.destinations.find(d => d.slug === t.destination_slug)?.name || t.name, films = (t.photos || []).filter(isClip).slice(0, 3);
  $('star').innerHTML = `<h2 class="vh">Your ${esc(place)} story starts here</h2>
    <div class="star-sky" aria-hidden="true"><span class="star-your">Your</span><span class="star-word" style="--n:${Math.max(6, place.length)}">${esc(place)}</span><img src="img/winter-peaks.webp" loading="lazy" alt="" width="1055" height="1000"></div>
    <div class="wrap star-in"><div><p class="star-line serif" aria-hidden="true">story starts here.</p>
      <h3><a href="${star.url}">${esc(t.name)}</a></h3><ul>${(t.highlights || []).slice(0, 4).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="star-price">${star.price == null ? '<b>Price on request</b>' : `<b>${inr(star.price)}</b><span>${t.start_city ? `from ${esc(t.start_city)}<br>` : ''}${star.unit}, plus GST</span>`}</p>${star.price == null ? '' : (t.choices || []).filter(x => x.group === 'Start' && x.add).map(x => `<p class="star-also"><b>${inr(star.price + x.add)}</b> from ${esc(x.name)}</p>`).join('')}
      <div class="go"><a class="btn gold" href="${star.url}">See the full plan</a><button type="button" class="btn line" data-wa="${esc(t.name)}">Start a chat</button></div></div>
      ${films.length ? `<div class="star-films" data-n="${films.length}">${films.map(u => `<div class="star-film">${clip(u, FILMS[u] || 'A moment from the trip')}</div>`).join('')}</div>` : ''}</div>`;
  $('star').hidden = false;
  playClips($('star')); wireCards($('star'), s);
}
// Shows one trip at a time. The section takes that trip's colour.
function world(id) {
  $('trips').dataset.on = id;
  document.querySelectorAll('.world').forEach(w => { w.hidden = w.id !== id; });
  $('worlds').querySelectorAll('[data-world]').forEach(b => { const on = b.dataset.world === id; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Shown below' : 'See this trip'; });
  dispatchEvent(new Event('scroll'));
}
$('worlds').onclick = e => { const b = e.target.closest('[data-world]'); if (b) { world(b.dataset.world); $(b.dataset.world).scrollIntoView(); } };
// A link to a trip opens it first, so the page has somewhere to scroll. Old links to the whole valley open the 3-day trip.
function reach(hash) {
  const id = hash === '#valley' ? 'kasol' : hash.slice(1), el = id && document.getElementById(id), w = el?.closest('.world');
  if (hash === '#valley') days?.(3);
  if (w) world(w.id);
  return el;
}
if (pair.length) world(pair[0][0]); else $('trips').hidden = true;
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) reach(a.hash); }, true);
addEventListener('hashchange', () => reach(location.hash)?.scrollIntoView());
const posts = (c.posts || []).slice(0, 3);
$('blog').hidden = !posts.length;
$('blog-row').innerHTML = posts.map(postCard).join('');
footer(s, { places: names(c.destinations) });
here($('footer'));
document.addEventListener('click', e => {
  const a = e.target.closest('[data-item]');
  if (!a) return;
  $('e-item').value = a.dataset.item;
  if (a.dataset.party) { $('e-party').value = WHO[a.dataset.party]; $('e-party').dispatchEvent(new Event('change')); }
  if (a.dataset.note && !$('e-notes').value.includes(a.dataset.note)) $('e-notes').value = ($('e-notes').value + '\n' + a.dataset.note).trim();
});
if (location.hash) reach(location.hash)?.scrollIntoView();
