import { esc, inr, pic, plural, priceFor, stepper } from './common.js?v=13';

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

export function packages(root, { plans, photo, own, places, free = 8, send, open }) {
  const st = { slug: (plans.find(p => p.group_prices?.length) || plans[0])?.slug, people: 2, own: false, guide: false, on: [], say: '' };
  const now = () => plans.find(x => x.slug === st.slug);
  if (places && plans.length) st.on = usual(now().days);
  // The planner knows only the plan as written, so its link hides once the places change.
  const asWritten = p => !places || usual(p.days).join() === Object.keys(PLACES).filter(k => st.on.includes(k)).join();
  root.innerHTML = `<div class="chips pack-days" role="group" aria-label="How many days">${[...new Set(plans.map(p => p.days))].map(d => `<button type="button" data-day="${d}">${length(d)}</button>`).join('')}${own ? '<button type="button" data-own>Make your own</button>' : ''}</div><div class="pack-pick" role="group" aria-label="Choose a trip"></div><div class="pack${photo ? '' : ' plain'}"></div><div class="pack-own" hidden></div>`;
  const box = root.querySelector('.pack'), choose = root.querySelector('.pack-pick'), mine = root.querySelector('.pack-own');
  own?.(mine);
  function price(p) {
    const g = priceFor(p, st.people), n = plural(st.people, 'person', 'people');
    box.querySelector('output').textContent = st.people;
    box.querySelector('.pack-price').innerHTML = g ? `<strong>${inr(g.price)}</strong><span>each. <b>${inr(g.price * st.people)}</b> for ${n}, before GST.${!asWritten(p) ? ' Changing the places can change the price.' : ''}</span>` : `<span>We'll send you the full price for <b>${n}</b> on WhatsApp before you decide.</span>`;
    const gift = st.people >= free;
    box.querySelector('.pack-guide').innerHTML = gift ? `<p><b>A local guide is free</b> for groups of ${free} or more.</p>`
      : `<div class="chips" role="group" aria-label="Local guide">${[['', 'Without a guide'], ['1', 'With a guide']].map(([v, l]) => `<button type="button" data-guide="${v}" aria-pressed="${st.guide === !!v}">${l}</button>`).join('')}</div>${st.guide ? '<p class="small">A guide costs extra. We add the price to your quote.</p>' : ''}`;
    box.querySelector('.pack-in').innerHTML = lines([...(g?.note ? [g.note] : []), ...(places && p.days === 5 && !st.on.includes('camp') ? p.includes.filter(x => !/tent|room/i.test(x)).concat('Four nights in a room, booked by us') : places && st.on.includes('camp') && p.days < 5 ? p.includes.concat('Tent, sleeping bag and mat for the camp night') : p.includes)]);
  }
  function draw() {
    const same = st.own ? [] : plans.filter(x => x.days === now().days);
    root.querySelectorAll('[data-day]').forEach(b => b.setAttribute('aria-pressed', !st.own && +b.dataset.day === now().days));
    choose.innerHTML = same.length > 1 ? same.map(x => `<button type="button" class="planc" data-p="${esc(x.slug)}" aria-pressed="${x.slug === st.slug}"><span class="pic">${pic(x)}</span><span class="body"><strong>${esc(x.name)}</strong><span class="soft">${esc(x.walk)}</span></span></button>`).join('') : '';
    root.querySelector('[data-own]')?.setAttribute('aria-pressed', st.own);
    box.hidden = st.own; mine.hidden = !st.own;
    if (st.own) return;
    const p = now(), plan = places ? route(st.on, p.days).steps : p.steps;
    box.innerHTML = `${photo ? `<div class="pack-pic">${pic(p)}</div>` : ''}<div><h3>${esc(p.name)}</h3><p class="soft">${esc(p.summary)}</p>
      ${places ? `<fieldset class="pack-places"><legend>Choose your places</legend><div class="chips">${Object.entries(PLACES).map(([k, l]) => `<button type="button" data-place="${k}" aria-pressed="${st.on.includes(k)}">${l}</button>`).join('')}</div><p class="small" role="status">${esc(st.say)}</p></fieldset>` : ''}
      <ol class="days">${plan.map(x => `<li><h4>${esc(x.title)}</h4><p class="soft">${esc(x.text)}</p></li>`).join('')}</ol>${p.itinerary?.length && asWritten(p) ? `<a class="more" href="trip.html?plan=${encodeURIComponent(p.slug)}">View the full itinerary</a>` : ''}</div>
      <aside class="pack-box">${stepper(st.people)}<div class="pack-guide"></div><div class="pack-price" role="status"></div><h4>What's included</h4><ul class="pack-in"></ul>
      <a class="btn gold" href="#enquire" data-ask>Ask for this package</a>${asWritten(p) ? '<a class="more" href="#plan" data-add>Add a bonfire or other extras</a>' : ''}</aside>`;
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
      if (places) st.on = usual(now().days);
      draw(); root.querySelector(d.p ? `[data-p="${d.p}"]` : `[data-day="${d.day}"]`).focus({ preventScroll: true });
    }
    else if (d.place) { pick(d.place); draw(); root.querySelector(`[data-place="${d.place}"]`).focus({ preventScroll: true }); }
    else if ('own' in d) { st.own = true; draw(); }
    else if (d.n) { st.people = Math.min(60, Math.max(1, st.people + +d.n)); price(p); }
    else if ('guide' in d) { st.guide = !!d.guide; price(p); box.querySelector(`[data-guide="${d.guide}"]`).focus({ preventScroll: true }); }
    else if ('add' in d) { e.preventDefault(); open(p.slug, st.people, st.guide); }
    else if ('ask' in d) {
      const g = priceFor(p, st.people);
      send({ plan: p, people: st.people, party: st.people === 1 ? 'solo' : undefined, note: `My plan: ${length(p.days)}${places ? `. Places: ${Object.keys(PLACES).filter(k => st.on.includes(k)).map(k => PLACES[k]).join(', ')}` : ''}. Guide: ${st.people >= free ? 'yes, free for our group' : st.guide ? 'yes, please add one' : 'no'}${g ? `. Price shown: ${inr(g.price)} each` : ''}` });
    }
  });
  if (plans.length) draw(); else root.hidden = true;
}

// A yatra shows its days and a count of people. Its price appears once it has one and is open.
export function yatra(root, t, { url, send }) {
  let n = 2;
  const shut = t.bookable === false;
  root.innerHTML = `<div class="yatra-pic">${pic(t)}</div><h3>${esc(t.name)}</h3><p class="yatra-facts">${plural(t.nights + 1, 'day')}${t.start_city ? ' from ' + esc(t.start_city) : ''}${shut ? ' <b class="soon">Opens in season</b>' : ''}</p><p class="soft">${esc(t.summary)}</p>
    <ol class="yatra-days">${t.itinerary.map(d => `<li>${esc(d.title)}</li>`).join('')}</ol>
    ${stepper(n)}<p class="yatra-price" role="status"></p><div class="actions"><a class="btn gold" href="#enquire">${shut ? 'Tell me when it opens' : 'Ask for this yatra'}</a><a class="more" href="${url}">Read the full plan</a></div>`;
  const draw = () => {
    const g = shut ? null : priceFor(t, n), who = plural(n, 'person', 'people');
    root.querySelector('output').textContent = n;
    root.querySelector('.yatra-price').innerHTML = g ? `<b>${inr(g.price)}</b> each, <b>${inr(g.price * n)}</b> for ${who}, before GST.` : `We'll send you the price for <b>${who}</b> when dates open.`;
  };
  root.onclick = e => {
    const b = e.target.closest('[data-n], .btn');
    if (!b) return;
    if (b.dataset.n) { n = Math.min(60, Math.max(1, n + +b.dataset.n)); draw(); }
    else send({ item: t.name, people: n, party: n === 1 ? 'solo' : undefined, note: shut ? 'My plan: please tell me the dates and price when this opens' : `My plan: ${plural(t.nights + 1, 'day')}` });
  };
  draw();
}
