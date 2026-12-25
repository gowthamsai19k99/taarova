import { esc, inr, isClip, pic, plural, priceFor, safeUrl, stepper } from './common.js?v=28';

const lines = a => a.map(x => `<li>${esc(x)}</li>`).join('');

// One place, one package for each number of days. Choose the days and the people to see the price.
// The valley trip in half days. Each place fills one or more, and the last half day is the drive back.
const PLACES = { kasol: 'Kasol cafés', chalal: 'Chalal village', manikaran: 'Manikaran hot springs', tosh: 'Tosh and its waterfall', kutla: 'Kutla meadow walk', camp: 'Camp night at Kutla' };
const NEEDS = { kutla: 'tosh', camp: 'kutla' };
const usual = days => Object.keys(PLACES).slice(0, days + 1);
// Returns the plan for each day. It can be longer than the days asked for, and then the places don't fit.
function route(on, days) {
  const has = k => on.includes(k), half = [];
  if (has('kasol')) half.push('Time in the Kasol cafés by the river.');
  if (has('chalal')) half.push('Walk through the pines to Chalal village.');
  if (has('manikaran')) half.push('Manikaran for the gurudwara, the temple and the hot springs.');
  if (has('tosh')) half.push('Drive up to Tosh for the night.');
  if (has('kutla')) {
    if (half.length % 2) half.push('A free afternoon in Tosh.');
    half.push('Walk up through the forest to Kutla.', has('camp') ? 'Pitch camp and eat dinner outdoors.' : 'Lunch in the meadow, then walk back down to Tosh.');
    if (has('camp')) half.push('Breakfast in the meadow, then walk back down to Tosh.', 'A free afternoon in the village.');
  }
  const end = [...(has('tosh') ? ['Walk to the Tosh waterfall and stop for a café lunch.'] : []), has('tosh') ? 'Drive back down to Kasol.' : 'Pack up at your own pace, then drop-off.'];
  const need = Math.ceil((half.length + end.length) / 2);
  while (half.length + end.length < days * 2) half.push('Free time to rest or explore.');
  const all = [...half, ...end], out = [];
  for (let i = 0; i < all.length; i += 2) out.push(all[i] === all[i + 1] ? 'A free day to rest, explore or add an experience.' : all.slice(i, i + 2).join(' '));
  out[0] = 'Pick-up and a room to freshen up. ' + out[0];
  return { need, steps: out.map((text, i) => ({ title: 'Day ' + (i + 1), text })) };
}
export const length = n => n === 1 ? '1 day' : `${n} days, ${plural(n - 1, 'night')}`;

// Large groups get a guide free for one day and pay for the other days.
// What a guide adds for the whole group. Null means the price isn't set yet.
export const guideCost = (rate, days) => rate == null ? null : rate * days;

// The box to tick to hire a guide. `gift` means the group already gets one day free.
export const hire = ({ on, rate, gift, free, days, tip = '' }) => `<div class="hire"><h4>Local guide</h4><label class="tick"><input type="checkbox" data-hire${on ? ' checked' : ''}><span><b>${gift ? 'Keep the guide every day' : 'Hire a local guide'}</b><span>${rate == null ? 'Extra cost, added to your quote' : `${inr(rate)} ${gift ? 'for each extra day' : 'a day'}, for your whole group`}</span></span></label><p class="small">${tip}${gift ? 'Your group gets a guide free for one day.' : `${days > 1 ? 'One day is free' : 'Free'} for groups of ${free} or more.`}</p></div>`;

// `from` is the city we can bring people from: { city, pickup, drop, bus, cab, cabFrom, seats }. Its prices are for the way there and back.
export function packages(root, { plans, photo, own, places, free = 8, guide = null, from, send }) {
  const st = { slug: (plans.find(p => p.days === 2 && p.group_prices?.length) || plans.find(p => p.group_prices?.length) || plans[0])?.slug, people: 2, own: false, guide: false, far: false, cab: false, on: [], say: '' };
  const byCab = () => st.far && st.cab && st.people >= from.cabFrom;
  const travel = () => !st.far ? 0 : byCab() ? (from.cab == null ? null : from.cab * Math.ceil(st.people / from.seats)) : from.bus == null ? null : from.bus * st.people;
  const ride = () => `${byCab() ? 'private cab' : 'bus'} from ${from.city} and back`;
  const now = () => plans.find(x => x.slug === st.slug);
  // Short trips follow the plan as written. From 3 days the visitor can also choose the places.
  const roam = p => places && p.days > 2;
  if (roam(now() || {})) st.on = usual(now().days);
  // The planner knows only the plan as written, so its link hides once the places change.
  const asWritten = p => !roam(p) || usual(p.days).join() === Object.keys(PLACES).filter(k => st.on.includes(k)).join();
  root.innerHTML = `<div class="screen-card"><div class="pack-top"><div class="chips pack-days" role="group" aria-label="How many days">${[...new Set(plans.map(p => p.days))].map(d => `<button type="button" data-day="${d}">${plural(d, 'day')}</button>`).join('')}${own ? '<button type="button" data-own>Make your own</button>' : ''}</div>
    ${stepper(st.people)}<div class="pack-price" role="status"></div><a class="btn gold" href="#enquire" data-ask>Ask for this trip</a></div>
    <div class="pack-pick" role="group" aria-label="Choose a trip"></div><div class="pack${photo ? '' : ' plain'}"></div><div class="pack-own" hidden></div></div>`;
  const box = root.querySelector('.pack'), choose = root.querySelector('.pack-pick'), mine = root.querySelector('.pack-own'), top = root.querySelector('.pack-top');
  own?.(mine);
  let shown = {};
  function price(p) {
    const g = priceFor(p, st.people), n = plural(st.people, 'person', 'people');
    top.querySelector('output').textContent = st.people;
    const gift = st.people >= free, paid = p.days - (gift ? 1 : 0), extra = st.guide && paid ? guideCost(guide, paid) : 0, far = travel();
    const total = g && g.price * st.people + (extra || 0) + (far || 0);
    const rows = [...(g && (extra || far) ? [['Trip', `${inr(g.price)} each`]] : []), ...(extra ? [[`Guide, ${plural(paid, gift ? 'extra day' : 'day')}`, `${inr(extra)} per group`]] : []), ...(far ? [[byCab() ? 'Cab from ' + esc(from.city) : 'Bus from ' + esc(from.city), byCab() ? `${inr(far)} per group` : `${inr(from.bus)} each`]] : [])];
    const later = [...(extra === null ? ['the guide'] : []), ...(far === null ? ['the ' + esc(ride())] : [])].join(' and ');
    shown = { each: total && Math.ceil(total / st.people), total, later: later.replace(/&amp;/g, '&') };
    top.querySelector('.pack-price').innerHTML = g ? `<strong>${inr(Math.ceil(total / st.people))}</strong><span>each. <b>${inr(total)}</b> for ${n}, before GST.${!asWritten(p) ? ' Changing the places can change the price.' : ''}</span>` : `<span>We'll send you the full price for <b>${n}</b> on WhatsApp before you decide.</span>`;
    box.querySelector('.pack-rows').innerHTML = (rows.length ? `<dl>${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` : '') + (g && later ? `<span class="plus">This doesn't include ${later}. We add that price to your quote.</span>` : '');
    if (from) {
      const chip = (k, v, l, on) => `<button type="button" data-${k}="${v}" aria-pressed="${on}">${l}</button>`;
      box.querySelector('.pack-from').innerHTML = `<h4>Where do you start?</h4><div class="chips" role="group" aria-label="Where you start">${chip('far', '', 'Kasol', !st.far)}${chip('far', '1', `${esc(from.city)} to ${esc(from.city)}`, st.far)}</div>${st.far ? (st.people >= from.cabFrom ? `<div class="chips" role="group" aria-label="How you travel">${chip('cab', '', 'Bus', !st.cab)}${chip('cab', '1', 'Private cab', st.cab)}</div>` : '') + `<p class="small">${byCab() ? 'We arrange the cab' : 'We book your bus seats'} both ways. Add a night on the road each way.${from.pickup ? `<br><b>Pickup:</b> ${esc(from.pickup)}` : ''}${from.drop ? `<br><b>Drop:</b> ${esc(from.drop)}` : ''}${st.people < from.cabFrom ? '<br>' : ''}${st.people < from.cabFrom ? ` From ${from.cabFrom} people you can also choose a private cab.` : ''}</p>` : ''}`;
    }
    box.querySelector('.pack-local').innerHTML = !paid ? `<p><b>A local guide is free</b> for groups of ${free} or more.</p>`
      : hire({ on: st.guide, rate: guide, gift, free, days: p.days });
    box.querySelector('.pack-in').innerHTML = lines([...(st.far ? [byCab() ? `Private cab from ${from.city} and back` : `Bus seats from ${from.city} and back`] : []), ...(g?.note ? [g.note] : []), ...(roam(p) && p.days === 5 && !st.on.includes('camp') ? p.includes.filter(x => !/tent|room/i.test(x)).concat('Four nights in a room, booked by us') : roam(p) && st.on.includes('camp') && p.days < 5 ? p.includes.concat('Tent, sleeping bag and mat for the camp night') : p.includes)]);
  }
  function draw() {
    const same = st.own ? [] : plans.filter(x => x.days === now().days);
    root.querySelectorAll('[data-day]').forEach(b => b.setAttribute('aria-pressed', !st.own && +b.dataset.day === now().days));
    choose.innerHTML = same.length > 1 ? same.map(x => `<button type="button" class="planc" data-p="${esc(x.slug)}" aria-pressed="${x.slug === st.slug}"><span class="pic">${pic(x)}</span><span class="body"><strong>${esc(x.name)}</strong><span class="soft">${esc(x.walk)}</span></span></button>`).join('') : '';
    root.querySelector('[data-own]')?.setAttribute('aria-pressed', st.own);
    box.hidden = st.own; mine.hidden = !st.own; top.classList.toggle('just-days', st.own);
    if (st.own) return;
    const p = now(), plan = roam(p) ? route(st.on, p.days).steps : p.steps;
    // Each day is one short line that opens to show the hours.
    const hours = x => asWritten(p) ? (p.itinerary || []).filter(i => i.title.startsWith(x.title + ', ')) : [];
    const day = x => p.days === 1 ? `<h4>${esc(x.title)}</h4><p class="soft">${esc(x.text)}</p>` : `<details><summary><b>${esc(x.title)}</b><span>${esc(x.text)}</span></summary>${hours(x).length ? `<dl>${hours(x).map(i => `<div><dt>${esc(i.title.slice(x.title.length + 2))}</dt><dd>${esc(i.text)}</dd></div>`).join('')}</dl>` : ''}</details>`;
    box.innerHTML = `${photo ? `<div class="pack-pic">${pic(p)}</div>` : ''}<div><h3>${esc(p.name)}</h3><p class="soft"><b>${length(p.days)}.</b> ${esc(p.summary)}</p>
      ${roam(p) ? `<fieldset class="pack-places"><legend>Choose your places</legend><div class="chips">${Object.entries(PLACES).map(([k, l]) => `<button type="button" data-place="${k}" aria-pressed="${st.on.includes(k)}">${l}</button>`).join('')}</div><p class="small" role="status">${esc(st.say)}</p></fieldset>` : ''}
      <ol class="days">${plan.map(x => `<li>${day(x)}</li>`).join('')}</ol>${p.itinerary?.length && asWritten(p) ? `<a class="more" href="trip.html?plan=${encodeURIComponent(p.slug)}">View the full itinerary</a>` : ''}</div>
      <aside class="pack-box">${from ? '<div class="pack-guide pack-from"></div>' : ''}<div class="pack-guide pack-local"></div><div class="pack-rows"></div><details class="pack-inc"><summary>What's included</summary><ul class="pack-in"></ul></details><a class="more" href="#experiences">See the bonfire and other extras</a></aside>`;
    price(p);
  }
  // Kutla needs Tosh, and the camp needs Kutla. If the places need more days, the longer trip opens.
  function pick(k) {
    st.say = '';
    if (st.on.includes(k)) {
      const gone = [k]; for (const [a, b] of Object.entries(NEEDS)) if (gone.includes(b)) gone.push(a);
      if (st.on.some(x => !gone.includes(x))) st.on = st.on.filter(x => !gone.includes(x)); else st.say = 'Keep at least one place.';
      return;
    }
    const add = [k]; while (NEEDS[add[0]]) add.unshift(NEEDS[add[0]]);
    const on = [...new Set([...st.on, ...add])], { need } = route(on, 0), p = now();
    if (need > p.days) {
      const more = plans.find(x => x.days >= need);
      if (!more) { st.say = 'That needs more days. Ask us for a longer trip.'; return; }
      st.slug = more.slug; st.say = `That needs ${need} days, so we changed your trip to ${more.days} days.`;
    }
    st.on = on;
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button, a'), p = now();
    if (!b || mine.contains(b)) return;
    const d = b.dataset;
    if (d.p || d.day) {
      st.slug = d.p || plans.find(x => x.days === +d.day).slug; st.own = false; st.say = '';
      if (roam(now())) st.on = usual(now().days);
      draw(); root.querySelector(d.p ? `[data-p="${d.p}"]` : `[data-day="${d.day}"]`).focus({ preventScroll: true });
    }
    else if (d.place) { pick(d.place); draw(); root.querySelector(`[data-place="${d.place}"]`).focus({ preventScroll: true }); }
    else if ('own' in d) { st.own = true; draw(); }
    else if (d.n) { st.people = Math.min(60, Math.max(1, st.people + +d.n)); price(p); }
    else if ('far' in d) { st.far = !!d.far; price(p); box.querySelector(`[data-far="${d.far}"]`).focus({ preventScroll: true }); }
    else if ('cab' in d) { st.cab = !!d.cab; price(p); box.querySelector(`[data-cab="${d.cab}"]`).focus({ preventScroll: true }); }
    else if ('ask' in d) {
      const g = priceFor(p, st.people);
      send({ plan: p, people: st.people, party: st.people === 1 ? 'solo' : undefined, note: `My plan: ${length(p.days)}${roam(p) ? `. Places: ${Object.keys(PLACES).filter(k => st.on.includes(k)).map(k => PLACES[k]).join(', ')}` : ''}. Guide: ${st.people >= free ? (p.days === 1 ? 'yes, free for our group' : st.guide ? 'every day, one day free' : 'free for one day') : st.guide ? 'yes, please add one' : 'no'}${from ? `. Start: ${st.far ? `${from.city} to ${from.city}, by ${byCab() ? 'private cab' : 'bus'}` : 'Kasol'}` : ''}${g ? `. Price shown: ${inr(shown.each)} each, ${inr(shown.total)} in total${shown.later ? `, without ${shown.later}` : ''}` : ''}` });
    }
  });
  root.addEventListener('change', e => { if (!e.target.matches('[data-hire]')) return; st.guide = e.target.checked; price(now()); box.querySelector('[data-hire]').focus({ preventScroll: true }); });
  if (plans.length) draw(); else root.hidden = true;
  return { days(n) { const p = plans.find(x => x.days === n); if (!p) return; st.slug = p.slug; st.own = false; if (roam(p)) st.on = usual(n); draw(); } };
}

// One trip with fixed days: where it starts, how many people, the price, and every day in full.
export function tripPack(root, t, { url, send }) {
  const shut = t.bookable === false, shots = shut ? (t.photos || []).filter(u => safeUrl(u) && !isClip(u)).slice(0, 3) : [];
  const starts = (t.choices || []).filter(x => x.group === 'Start'), low = Math.min(...(t.group_prices || []).map(g => g.people));
  const st = { start: 0, n: Number.isFinite(low) ? Math.max(2, low) : 2 };
  root.innerHTML = `<div class="intro"><h3>${esc(t.name)}</h3><p>${esc(t.summary)}</p></div><div class="screen-card">${shots.length ? `<div class="pack-shots">${shots.map(u => pic({ image_url: u, name: t.name })).join('')}</div>` : ''}<div class="pack-top">
    ${starts.length ? `<div class="chips pack-days" role="group" aria-label="Where you start">${starts.map((x, i) => `<button type="button" data-start="${i}">From ${esc(x.name)}</button>`).join('')}</div>` : `<p class="pack-base">${shut ? '<span class="soon">Opens in season</span>' : ''}From ${esc(t.start_city)}</p>`}
    ${stepper(st.n)}<div class="pack-price" role="status"></div><a class="btn gold" href="#enquire" data-ask>${shut ? 'Ask about next season' : 'Ask for this trip'}</a></div>
    <div class="pack plain"><div><ol class="days whole">${t.itinerary.map((d, i) => `<li><h4>Day ${i + 1}: ${esc(d.title)}</h4><p class="soft">${esc(d.text)}</p></li>`).join('')}</ol>${t.good_to_know ? `<p class="know-first"><b>Good to know:</b> ${esc(t.good_to_know)}</p>` : ''}</div>
    <aside class="pack-box"><h4>What's included</h4><ul>${lines(t.includes)}</ul><h4>Not included</h4><ul>${lines(t.excludes)}</ul><a class="more" href="${url}">See photos and the full plan</a></aside></div></div>`;
  const cost = () => { const g = priceFor(t, st.n), x = starts[st.start]; return g && !(st.n < low) && x?.add !== null ? g.price + (x?.add || 0) : null; };
  const draw = () => {
    const each = cost(), who = plural(st.n, 'person', 'people');
    root.querySelector('output').textContent = st.n;
    root.querySelectorAll('[data-start]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.start === st.start));
    root.querySelector('.pack-price').innerHTML = shut ? '<span>Read the plan now. We add dates and prices before the season starts.</span>' : each == null ? `<span>We'll send you the price for <b>${who}</b> on WhatsApp.${Number.isFinite(low) && st.n < low ? ` The set price is for ${low} or more.` : ''}</span>` : `<strong>${inr(each)}</strong><span>each. <b>${inr(each * st.n)}</b> for ${who}, before GST.</span>`;
  };
  root.onclick = e => {
    const b = e.target.closest('[data-start], [data-n], [data-ask]');
    if (!b) return;
    if (b.dataset.start) st.start = +b.dataset.start;
    else if (b.dataset.n) st.n = Math.min(60, Math.max(1, st.n + +b.dataset.n));
    else { const p = cost(); send({ item: t.name, people: st.n, party: st.n === 1 ? 'solo' : undefined, note: `My plan: ${plural(t.itinerary.length, 'day')}${starts.length ? `, from ${starts[st.start].name}` : ''}${p == null ? '' : `. Price shown: ${inr(p)} each, ${inr(p * st.n)} in total`}` }); }
    draw();
  };
  draw();
}
