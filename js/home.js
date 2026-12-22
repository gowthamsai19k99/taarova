import { $, esc, inr, pic, priceText, tripUrl, safeUrl, plural, MONTHS, WHO, TAGS, loadContent, getUser, shell, footer, enquiryForm } from './common.js';
import { artFor } from './scenes.js';

shell(null);
const [c, user] = await Promise.all([loadContent(), getUser()]);
shell(user);
const s = c.site_settings[0] || {};
const st = { tag: '', where: '', when: '', who: '', dest: c.destinations[0]?.slug };

// cover
const media = safeUrl(s.hero_media_url), poster = safeUrl(s.hero_poster_url);
$('hero-title').textContent = s.hero_title;
$('hero-note').textContent = s.hero_note;
if (/\.(mp4|webm)$/i.test(media)) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('hero-media').outerHTML = `<video src="${esc(media)}" poster="${esc(poster)}" ${still ? '' : 'autoplay'} muted loop playsinline aria-hidden="true"></video>`;
} else if (media) $('hero-media').outerHTML = `<img src="${esc(media)}" alt="">`;

// search and filters
$('s-where').innerHTML += c.destinations.map(d => `<option value="${esc(d.slug)}">${esc(d.name)}</option>`).join('');
$('s-when').innerHTML += MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
$('s-who').innerHTML += Object.entries(WHO).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
const used = new Set([...c.trips, ...c.experiences].flatMap(x => x.tags));
$('chips').innerHTML = [['', 'All'], ...Object.entries(TAGS).filter(([k]) => used.has(k))].map(([k, v]) => `<button data-k="${k}" aria-pressed="${!k}">${v}</button>`).join('');

const from = slug => {
  const p = c.trips.filter(t => t.destination_slug === slug && t.price != null && t.price_unit === 'person').map(t => t.price);
  return p.length ? 'From ' + inr(Math.min(...p)) : 'Ask for a price';
};
$('tiles').innerHTML = c.destinations.map(d => `<button class="tile" data-d="${esc(d.slug)}">${pic(d)}<span>${esc(d.name)}<small>${from(d.slug)}</small></span></button>`).join('');
function feature() {
  const d = c.destinations.find(x => x.slug === st.dest);
  if (!d) return;
  $('feat').innerHTML = `${pic(d)}<h2>${esc(d.name)}</h2><p>${esc(d.tagline)}</p><a class="btn white" href="#trips" id="explore">See trips</a>`;
  $('explore').onclick = () => { $('s-where').value = d.slug; Object.assign(st, { where: d.slug, tag: '', when: '', who: '' }); $('s-when').value = $('s-who').value = ''; list(); };
  document.querySelectorAll('.tile').forEach(t => t.setAttribute('aria-pressed', t.dataset.d === st.dest));
}

function list() {
  const base = x => (!st.tag || x.tags.includes(st.tag)) && (!st.where || x.destination_slug === st.where);
  const trips = c.trips.filter(t => base(t) && (!st.who || t.audience.includes(st.who)) && (!st.when || t.months.includes(+st.when)));
  const exps = c.experiences.filter(base);
  const filtered = st.tag || st.where || st.when || st.who;
  $('trip-row').innerHTML = trips.map(t => `<a class="trip" href="${tripUrl(t)}"><div class="pic">${pic(t)}${t.badge ? `<span class="tag">${esc(t.badge)}</span>` : ''}<span class="nights">${plural(t.nights, 'night')}</span></div>
    <h3>${esc(t.name)}</h3><p class="small">${esc(t.dates)}</p><p class="small">${priceText(t)}</p></a>`).join('')
    || '<p class="empty">No trip matches that yet. Send us an enquiry below and we\'ll plan one for you.</p>';
  $('count').innerHTML = `${trips.length} ${trips.length === 1 ? 'trip' : 'trips'}. GST is extra.${filtered ? ' <button class="linkbtn" id="clear">Show all</button>' : ''}`;
  if (filtered) $('clear').onclick = () => { Object.assign(st, { tag: '', where: '', when: '', who: '' }); ['s-where', 's-when', 's-who'].forEach(i => { $(i).value = ''; }); list(); };
  $('exp').innerHTML = exps.map(x => `<a class="exp" href="#enquire" data-item="${esc(x.name)}"><div class="pic">${pic(x)}</div><div><h3>${esc(x.name)}</h3><p class="small">${esc(x.place)}</p><p class="small">${esc(x.duration)}</p><p class="small"><b>${x.price == null ? esc(x.price_note || 'Price on request') : 'From ' + inr(x.price)}</b></p></div></a>`).join('')
    || '<p class="empty">No experiences match that filter.</p>';
  document.querySelectorAll('#chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === st.tag));
}

$('chips').onclick = e => { const b = e.target.closest('button'); if (b) { st.tag = b.dataset.k; list(); } };
$('tiles').onclick = e => { const b = e.target.closest('.tile'); if (b) { st.dest = b.dataset.d; feature(); } };
$('search').onsubmit = e => {
  e.preventDefault();
  Object.assign(st, { tag: '', where: $('s-where').value, when: $('s-when').value, who: $('s-who').value });
  if (st.where) { st.dest = st.where; feature(); }
  list(); $('trips').scrollIntoView();
};
document.querySelector('.arrows').onclick = e => { const d = e.target.dataset.d; if (d) $('trip-row').scrollBy({ left: d * $('trip-row').clientWidth * .8, behavior: 'smooth' }); };
document.addEventListener('click', e => { const a = e.target.closest('[data-item]'); if (a) $('e-item').value = a.dataset.item; });

// Day to night. The photos come from the destination and the two experiences, so changing them in admin changes them here.
const find = (list, slug) => list.find(x => x.slug === slug);
const HOURS = [
  ['Day', 'Follow the river', 'Long valley roads, small villages and snow on the peaks above.', find(c.destinations, 'kedarnath-badrinath'), '#trips', 'See trips'],
  ['Evening', 'Sit by the fire', 'Hot food, good stories and sparks going up into the dark.', find(c.experiences, 'bonfire-night'), '#enquire', 'Ask about a bonfire'],
  ['Night', 'Look up', 'Away from the city lights, the stars come out over the ridge.', find(c.experiences, 'stargazing'), '#enquire', 'Ask about stargazing']
].filter(h => h[3]);
$('hours').innerHTML = HOURS.map(([when, title, text, x, href, cta], i) => `<article class="hour${i ? '' : ' open'}">${pic(x)}
  <button aria-expanded="${!i}"><span>${when}</span><strong>${title}</strong></button>
  <div class="more"><p>${text}</p><a class="btn white" href="${href}"${href === '#enquire' ? ` data-item="${esc(x.name)}"` : ''}>${cta}</a></div></article>`).join('');
$('day').hidden = !HOURS.length;
$('hours').onclick = e => {
  const h = e.target.closest('.hour');
  if (!h || e.target.closest('a')) return;
  document.querySelectorAll('.hour').forEach(x => { x.classList.toggle('open', x === h); x.querySelector('button').setAttribute('aria-expanded', x === h); });
};

// the rest of the page
$('cin-art').innerHTML = artFor('cinema-under-the-stars');
$('tiers').innerHTML = [['Seat', s.cinema_price], ['Private setup for two', s.cinema_couple_price], ['Birthdays and proposals', null]].map(([l, p]) => `<div><dt>${l}</dt><dd>${p == null ? 'On request' : inr(p)}</dd></div>`).join('');
$('gal').innerHTML = c.gallery.map(g => `<figure class="${esc(g.shape)}">${pic(g)}<figcaption>${esc(g.caption)}</figcaption></figure>`).join('');
feature(); list();
enquiryForm($('enquiry'), { items: [...c.trips, ...c.experiences].map(x => x.name), settings: s, user });
footer(s);
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
