import { esc, plural, loadContent, getUser, shell, footer, names, LIKES } from './common.js?v=30';
import { catalog, places, placeBar, card, wireCards } from './catalog.js?v=30';

shell(null);
const $ = id => document.getElementById(id);
const [c, user] = await Promise.all([loadContent(), getUser()]);
shell(user);
const s = c.site_settings[0] || {}, all = catalog(c), row = places(c, all), at = new URLSearchParams(location.search);
const DAYS = { 1: '1 day', 2: '2 days', 3: '3 days', 4: '4 to 5 days', 6: '6 days or more' };
const inDays = (n, k) => k === '4' ? n === 4 || n === 5 : k === '6' ? n >= 6 : n === +k;
const COST = { low: ['Under ₹2,500', p => p != null && p < 2500], mid: ['₹2,500 to ₹6,000', p => p != null && p >= 2500 && p <= 6000], high: ['Above ₹6,000', p => p > 6000], ask: ['On request', p => p == null] };
const SORT = { '': 'Best match', price: 'Lowest price', days: 'Shortest first' };
const st = { place: row.some(p => p.id === at.get('place')) ? at.get('place') : '', days: at.get('days') || '', cost: at.get('cost') || '', who: at.get('who') || '', sort: '' };
const pickers = { days: ['Days', DAYS], cost: ['Price', Object.fromEntries(Object.entries(COST).map(([k, v]) => [k, v[0]]))], who: ['Good for', LIKES], sort: ['Sort by', SORT] };
$('filters').innerHTML = Object.entries(pickers).map(([k, [l, o]]) => `<label>${l}<select data-f="${k}">${k === 'sort' ? '' : '<option value="">Any</option>'}${Object.entries(o).map(([v, t]) => `<option value="${v}"${st[k] === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`).join('') + '<button type="button" class="linkbtn" id="clear">Clear filters</button>';
for (const k of ['days', 'cost', 'who']) st[k] = $('filters').querySelector(`[data-f=${k}]`).value;

function draw() {
  const here = row.find(p => p.id === st.place);
  const list = (here ? here.has : all).filter(p => (!st.days || inDays(p.days, st.days)) && (!st.cost || COST[st.cost][1](p.price)) && (!st.who || p.who.includes(st.who)));
  if (st.sort === 'price') list.sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9));
  if (st.sort === 'days') list.sort((a, b) => a.days - b.days);
  $('title').textContent = here ? `${here.name} trips` : 'All our trips';
  document.title = `${$('title').textContent} · No Signal Trips`;
  $('about').textContent = here ? c.destinations.find(d => d.slug === here.has[0].place && here.has.every(x => x.place === d.slug))?.tagline || '' : 'Trips to Manali, Sissu, Kasol and Tosh, and the Char Dham in Uttarakhand.';
  $('found').textContent = `${plural(list.length, 'package')} found`;
  $('list').innerHTML = list.map(p => card(p, s)).join('') || '<p class="empty">No package fits all of these. Clear a filter, or tell us what you want on WhatsApp and we plan it for you.</p>';
  $('clear').hidden = !(st.days || st.cost || st.who);
  placeBar($('places'), c, st.place);
  const q = new URLSearchParams(Object.entries(st).filter(([k, v]) => v && k !== 'sort'));
  history.replaceState(null, '', q.size ? '?' + q : location.pathname);
}
$('filters').onchange = e => { st[e.target.dataset.f] = e.target.value; draw(); };
$('clear').onclick = () => { st.days = st.cost = st.who = ''; $('filters').querySelectorAll('select:not([data-f=sort])').forEach(x => { x.value = ''; }); draw(); };
// The icons change the list without loading the page again.
$('places').onclick = e => { const a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey) return; e.preventDefault(); st.place = a.dataset.place; draw(); $('places').querySelector(`[data-place="${st.place}"]`).focus({ preventScroll: true }); scrollTo({ top: 0 }); };
draw();
wireCards($('list'), s);
$('help').onclick = () => document.getElementById('wa')?.click();
footer(s, { places: names(c.destinations) });
