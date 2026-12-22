import { $, esc, inr, pic, plural, priceFor, clip, playClips, LIKES, LEVELS } from './common.js?v=15';

// Pick a place, a style and the days, then a plan. `send` hands the choice to the enquiry form.
export function planner(c, s, send) {
  const root = $('planner');
  const places = c.destinations.filter(d => (c.plans || []).some(p => p.destination_slug === d.slug));
  if (!places.length) { $('plan').hidden = true; return; }
  const free = s.guide_free_from || 8;
  const st = { place: places[0].slug, like: '', days: 0, plan: '', people: 2, guide: null, extras: [] };
  const extrasOf = p => (p.extras || []).map(x => c.experiences.find(e => e.slug === x)).filter(Boolean);
  // A plan whose list of what we arrange names a guide always comes with one.
  const guided = p => p.includes.some(x => /\bguide\b/i.test(x));
  const press = (k, v, label, on) => `<button type="button" data-k="${k}" data-v="${esc(v)}" aria-pressed="${on}">${label}</button>`;
  const length = n => plural(n, 'day');
  root.innerHTML = `<fieldset class="ask1"><legend>Where are you going?</legend><div class="chips places">${places.map(d => press('place', d.slug, esc(d.name), false)).join('')}</div></fieldset>
    <div class="asks"><fieldset><legend>What suits you?</legend><div class="chips" id="p-like"></div></fieldset>
    <fieldset><legend>How long?</legend><div class="chips" id="p-days"></div></fieldset></div>
    <p class="soft" id="p-count" role="status"></p><div class="plans" id="p-list"></div><div id="p-detail" tabindex="-1"></div>`;

  const closed = p => p.bookable === false;
  function draw() {
    const here = c.plans.filter(p => p.destination_slug === st.place);
    const days = [...new Set(here.map(p => p.days))].sort((a, b) => a - b);
    if (st.days && !days.includes(st.days)) st.days = 0;
    root.querySelectorAll('.places button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.place));
    $('p-like').innerHTML = press('like', '', 'Show all', !st.like) + Object.entries(LIKES).filter(([k]) => here.some(p => p.likes.includes(k))).map(([k, l]) => press('like', k, l, st.like === k)).join('');
    $('p-days').innerHTML = press('days', 0, 'Any', !st.days) + days.map(n => press('days', n, length(n), st.days === n)).join('');
    const list = here.filter(p => (!st.like || p.likes.includes(st.like)) && (!st.days || p.days === st.days));
    if (!list.some(p => p.slug === st.plan)) st.plan = '';
    $('p-count').innerHTML = list.length ? `${plural(list.length, 'plan')}. Tap one to see what happens.` : 'No plan fits both choices yet. <button type="button" class="linkbtn" data-k="reset">Show all plans here</button>';
    $('p-list').innerHTML = list.map(p => `<button type="button" class="planc" data-k="plan" data-v="${esc(p.slug)}" aria-pressed="${p.slug === st.plan}"><span class="pic">${pic(p)}</span>
      <span class="body"><span class="meta"><b>${length(p.days)}</b><b class="lv ${esc(p.level)}">${esc((LEVELS[p.level] || LEVELS.easy)[0])}</b></span>${closed(p) ? '<b class="soon">Opens in season</b>' : ''}<strong>${esc(p.name)}</strong><span class="soft">${esc(p.walk)}</span></span></button>`).join('');
    detail();
  }

  function detail() {
    const p = c.plans.find(x => x.slug === st.plan);
    if (!p) { $('p-detail').innerHTML = ''; return; }
    const lv = LEVELS[p.level] || LEVELS.easy;
    $('p-detail').innerHTML = `<div class="chosen"><div>${clip(p.video_url, p.name)}<h3>${esc(p.name)}</h3><p>${esc(p.summary)}</p>
        <dl class="know"><div><dt>Time</dt><dd>${length(p.days)}</dd></div><div><dt>Walking</dt><dd>${esc(p.walk)}</dd></div><div><dt>Level</dt><dd>${esc(lv[0])}. ${esc(lv[1])}</dd></div>${p.season ? `<div><dt>Best time</dt><dd>${esc(p.season)}</dd></div>` : ''}</dl>
        <ol class="days">${p.steps.map(x => `<li><h4>${esc(x.title)}</h4><p class="soft">${esc(x.text)}</p></li>`).join('')}</ol>${p.itinerary?.length ? `<p><a class="more" href="trip.html?plan=${encodeURIComponent(p.slug)}">View the full itinerary</a></p>` : ''}
        ${p.good_to_know ? `<p><b>Good to know:</b> ${esc(p.good_to_know)}</p>` : ''}</div>
      <aside class="yours"><h4>What we arrange</h4><ul>${p.includes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        ${closed(p) ? `<div class="shut"><h4>Opens in season</h4><p>You can't book this one yet. Have a look at the plan now, and check back closer to the season.</p>${p.season ? `<p><b>Best time:</b> ${esc(p.season)}</p>` : ''}</div></aside></div>` : `<label>How many people?<input id="p-people" type="number" min="1" max="60" value="${st.people}" inputmode="numeric"></label><div id="p-guide"></div>
        ${extrasOf(p).length ? `<fieldset class="extras"><legend>Add extras</legend>${extrasOf(p).map(x => `<label class="tick"><input type="checkbox" value="${esc(x.slug)}" ${st.extras.includes(x.slug) ? 'checked' : ''}><span><b>${esc(x.name)}</b><span>${esc(x.duration)}</span></span><span class="cost">${x.price == null ? 'On request' : inr(x.price) + (x.price_unit === 'group' ? ' per group' : ' each')}</span></label>`).join('')}</fieldset>` : ''}
        <div id="p-price" role="status"></div><a class="btn gold" href="#enquire" id="p-send">Ask for this plan</a><p class="small">Asking is free. You pay only after you agree to the quote.</p></aside></div>`}`;
    playClips($('p-detail'));
    if (closed(p)) return;
    if (st.guide === null) st.guide = p.level !== 'easy';
    $('p-people').oninput = e => { const n = Math.round(+e.target.value); if (n >= 1 && n <= 60) { st.people = n; money(p); } };
    $('p-people').onchange = e => { e.target.value = st.people; };
    root.querySelectorAll('.extras input').forEach(i => { i.onchange = () => { st.extras = [...root.querySelectorAll('.extras :checked')].map(y => y.value); money(p); }; });
    $('p-send').onclick = () => {
      const g = guided(p) ? 'Guide: included' : st.people >= free ? (p.days === 1 ? 'Guide: yes, free for our group' : st.guide ? 'Guide: every day, one day free' : 'Guide: free for one day') : st.guide ? 'Guide: yes, please add one' : 'Guide: no';
      send({ item: planName(p), people: st.people, party: st.people === 1 ? 'solo' : { family: 'family', couple: 'couple', friends: 'friends' }[st.like], note: `My plan: ${length(p.days)}. ${g}${st.extras.length ? `. Extras: ${extrasOf(p).filter(x => st.extras.includes(x.slug)).map(x => x.name).join(', ')}` : ''}` });
    };
    money(p);
  }

  function money(p) {
    const own = guided(p), gift = st.people >= free, paid = own ? 0 : p.days - (gift ? 1 : 0);
    $('p-guide').innerHTML = own ? '<p><b>A local guide is included.</b></p>' : !paid ? `<p><b>A local guide is free</b> for groups of ${free} or more.</p>`
      : `<label class="tick"><input type="checkbox" id="p-g" ${st.guide ? 'checked' : ''}><span>${gift ? 'Keep the guide every day' : 'Add a local guide'}${s.guide_price == null ? ' (extra cost)' : ` for ${inr(s.guide_price)} ${gift ? 'per extra day' : 'a day'}, for the whole group`}. ${gift ? 'Your group gets one day free.' : `${p.days > 1 ? 'One day is free' : 'Free'} from ${free} people.`}${p.level === 'easy' ? '' : ' We recommend one for this trek.'}</span></label>`;
    if (paid) $('p-g').onchange = e => { st.guide = e.target.checked; money(p); $('p-g').focus(); };
    const guide = paid > 0 && st.guide;
    const picked = extrasOf(p).filter(x => st.extras.includes(x.slug)), more = picked.reduce((n, x) => n + (x.price || 0) * (x.price_unit === 'group' ? 1 : st.people), 0);
    const g = priceFor(p, st.people), ask = picked.filter(x => x.price == null).map(x => esc(x.name)).join(', ');
    const sum = (more ? `<p>Extras for ${plural(st.people, 'person', 'people')}: from <b>${inr(more)}</b></p>` : '') + (ask ? `<p>We'll add the price of: ${ask}</p>` : '');
    if (!g) { $('p-price').innerHTML = `${sum}${guide && s.guide_price != null ? `<p>Guide for ${plural(paid, gift ? 'extra day' : 'day')}: <b>${inr(s.guide_price * paid)}</b> for the group</p>` : ''}<p>We'll send you the full price before you decide.</p>`; return; }
    const known = !guide || s.guide_price != null, total = g.price * st.people + (guide && known ? s.guide_price * paid : 0) + more;
    $('p-price').innerHTML = `${g.note ? `<p>${esc(g.note)}.</p>` : ''}<p>${inr(g.price)} × ${plural(st.people, 'person', 'people')}${guide ? (known ? ` + ${inr(s.guide_price * paid)} guide` : ' + guide') : ''}</p>${sum}<strong>${inr(total)}</strong><p class="small">Estimate before GST. Your quote has the final price.</p>`;
  }

  // A solo traveller starts at one person, everyone else at two.
  const crowd = like => { if (like === 'solo') st.people = 1; else if (st.like === 'solo' && st.people === 1) st.people = 2; };
  root.onclick = e => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const { k, v } = b.dataset;
    if (k === 'like') crowd(v);
    if (k === 'reset') Object.assign(st, { like: '', days: 0 });
    else if (k === 'days') st.days = +v;
    else { if (k === 'plan') Object.assign(st, { guide: null, extras: [] }); st[k] = v; }
    draw();
    // The buttons were drawn again, so put the keyboard back where it was.
    if (k === 'plan') { $('p-detail').focus({ preventScroll: true }); $('p-detail').scrollIntoView({ block: 'start' }); }
    else (root.querySelector(`[data-k="${k}"][data-v="${CSS.escape(v ?? '')}"]`) || root.querySelector('#p-like button')).focus({ preventScroll: true });
  };
  draw();
  const open = (slug, people, guide = null) => {
    const p = c.plans.find(x => x.slug === slug);
    if (!p) return;
    if (people) st.people = people;
    Object.assign(st, { place: p.destination_slug, like: '', days: 0, plan: slug, guide, extras: [] });
    draw();
    $('p-detail').focus({ preventScroll: true }); $('p-detail').scrollIntoView({ block: 'start' });
  };
  return { open, solo() { crowd('solo'); Object.assign(st, { like: 'solo', days: 0 }); draw(); } };
}
export const planName = p => `${p.name} (${plural(p.days, 'day')})`;
