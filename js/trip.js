import { names, $, esc, inr, pic, priceText, tripUrl, plural, loadContent, getUser, shell, footer, enquiryForm, spy } from './common.js?v=16';
import { upcoming, isOpen, batches, wire, register, span, booked } from './groups.js?v=16';
import { planName } from './plan.js?v=16';

shell(null);
const [c, user] = await Promise.all([loadContent(), getUser()]);
shell(user);
const s = c.site_settings[0] || {};
let slug = new URLSearchParams(location.search).get('trip');
if (!slug) try { slug = decodeURIComponent(location.hash.slice(1)); } catch { /* damaged link */ }
// ?plan= opens a day plan on the same page. Its times are grouped under each day.
const p = (c.plans || []).find(x => x.slug === new URLSearchParams(location.search).get('plan'));
const t = p ? { ...p, itinerary: p.itinerary?.length ? p.itinerary : p.steps, excludes: [], price_unit: 'person' } : c.trips.find(x => x.slug === slug);
// Every day opens on its own. A plan keeps its times in rows such as "Day 1, 9:00 am", and a row called "Day 1" names the day.
const more = (label, v) => v ? `<div><dt>${label}</dt><dd>${esc(v)}</dd></div>` : '';
const fold = (n, title, side, body) => `<details class="dd"${n === 1 ? ' open' : ''}><summary><span class="dd-n">Day ${n}</span><span class="dd-t">${esc(title)}</span>${side ? `<span class="dd-s">${esc(side)}</span>` : ''}</summary><div>${body}</div></details>`;
const hours = rows => `<ol class="days">${rows.map(([a, b]) => `<li><h3>${esc(a)}</h3><p class="soft">${esc(b)}</p></li>`).join('')}</ol>`;
function days() {
  if (!p) return t.itinerary.map((d, i) => fold(i + 1, d.title, d.drive, `<p>${esc(d.text)}</p>${d.drive || d.stay || d.meals ? `<dl>${more('Travel', d.drive)}${more('Night', d.stay)}${more('Meals included', d.meals)}</dl>` : ''}`)).join('');
  if (!p.itinerary?.length) return hours(t.itinerary.map(x => [x.title, x.text]));
  const names = {}, rows = {};
  for (const x of p.itinerary) {
    const [, n, time] = x.title.match(/^Day (\d+)(?:, (.+))?$/) || [null, 1, x.title];
    if (time) (rows[n] ||= []).push([time, x.text]); else names[n] = x.text;
  }
  return p.days === 1 ? hours(rows[1] || []) : Object.keys(rows).map(n => fold(+n, names[n] || '', '', hours(rows[n]))).join('');
}
// The price for each group size, such as "2 to 3 people".
const tiers = a => [...a].sort((x, y) => x.people - y.people).map((g, i, all) => { const to = all[i + 1]?.people - 1; return `<li><b>${inr(g.price)}</b> each for ${to > g.people ? `${g.people} to ${to} people` : to === g.people ? plural(g.people, 'person', 'people') : `${g.people} or more people`}<span>${esc(g.note)}</span></li>`; }).join('');
const li = a => a.map(x => `<li>${esc(x)}</li>`).join('');

if (!t) {
  $('main').innerHTML = `<section class="band"><div class="wrap"><h1>We couldn't find that trip</h1><p class="soft" style="margin:16px 0 24px">It may have been renamed or taken down.</p><a class="btn red" href="index.html#trips">See all trips</a></div></section>`;
} else {
  document.title = t.name + ' · Taarova';
  document.querySelector('meta[name=description]').content = t.summary;
  const shut = t.bookable === false, others = c.trips.filter(x => x.slug !== t.slug).slice(0, 4);
  const key = (p ? 'plan:' : 'trip:') + t.slug, dates = shut ? [] : upcoming(c).filter(g => g.details === key), free = dates.filter(isOpen);
  // The same trip from another city: a trip names its partner in admin, and the partner links back.
  const find = k => { const [kind, id] = k.split(':'), x = c[kind + 's']?.find(y => y.slug === id); return x && { url: `trip.html?${kind}=${encodeURIComponent(id)}`, city: x.start_city || 'Kasol' }; };
  const back = c.trips.find(x => x.other_start === key);
  const swap = t.other_start ? find(t.other_start) : back && { url: tripUrl(back), city: back.start_city };
  const city = p ? 'Kasol' : t.start_city;
  const least = p?.group_prices?.length ? Math.min(...p.group_prices.map(g => g.price)) : t.price ?? free[0]?.price;
  const road = p ? 0 : t.itinerary.filter(d => /^(on the road|overnight)/i.test(d.stay || '')).length;
  const facts = [
    ['Route', p ? '' : t.start_city && (t.end_city ? `${t.start_city} to ${t.end_city}` : `From ${t.start_city}`)],
    ['How long', p ? plural(p.days, 'day') + (p.days > 1 ? ', ' + plural(p.days - 1, 'night') : '') : `${plural(t.itinerary.length || t.nights + 1, 'day')}, ${plural(t.nights, 'night')}${road ? ` in a room, ${plural(road, 'night')} on the road` : ''}`],
    ['Dates', p ? '' : t.dates], ['Best time', p?.season], ['Walking', p?.walk], ['Group size', t.group_size]
  ].filter(([, v]) => v);
  const pack = [...(t.packing || []), ...(s.packing || [])], faqs = s.faqs || [];
  const parts = [['itinerary', 'Day by day', t.itinerary.length], ['dates', 'Upcoming dates', dates.length], ['included', "What's included", t.includes.length], ['pack', 'What to pack', pack.length], ['refunds', 'Payment and refunds', 1], ['questions', 'Questions', faqs.length]].filter(x => x[2]);
  const act = shut ? 'Tell me when it opens' : free.length === 1 ? 'Register' : free.length ? 'See dates' : 'Ask for dates';
  $('main').innerHTML = `
  <header class="top"><div class="wrap"><div><h1>${esc(t.name)}</h1><p>${esc(t.summary)}</p>
    ${swap ? `<div class="start"><span>Start from</span><div class="chips"><a aria-current="true">${esc(city)}</a><a href="${swap.url}">${esc(swap.city)}</a></div></div>` : ''}
    <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div><div class="pic">${pic(t, true)}</div></div></header>
  <div class="jump" id="jump" role="navigation" aria-label="On this page"><div class="wrap">${parts.map(([id, name]) => `<a href="#${id}">${name}</a>`).join('')}</div></div>
  <div class="band"><div class="wrap detail"><div>
    ${t.itinerary.length ? `<section id="itinerary"><div class="dd-top"><h2>${p?.days === 1 ? 'Your day, hour by hour' : 'Day by day'}</h2><button type="button" class="linkbtn" id="all" hidden>Open all days</button></div>${days()}${p ? '<p class="small" style="margin-top:18px">Times are a guide. The road and the weather can change them.</p>' : ''}</section>` : ''}
    ${dates.length ? `<section id="dates"><h2>Upcoming dates</h2>${batches(dates)}</section>` : ''}
    ${t.includes.length ? `<section id="included" class="cols"><div><h2>Included</h2><ul>${li(t.includes)}</ul></div>${t.excludes.length ? `<div><h2>Not included</h2><ul class="soft">${li(t.excludes)}</ul></div>` : ''}</section>` : ''}
    ${t.good_to_know ? `<section><h2>Good to know</h2><p>${esc(t.good_to_know)}</p></section>` : ''}
    ${pack.length ? `<section id="pack"><h2>What to pack</h2><ul class="two-col">${li(pack)}</ul></section>` : ''}
    <section id="refunds"><h2>Payment and refunds</h2><p>You pay a deposit only after you agree to the quote. If you cancel, the refund depends on how close the trip is and what hotels and drivers have already charged. Your quote lists the refund for your dates, so you can read it before you pay.</p><p style="margin-top:12px">If we cancel before the trip starts, you choose new dates or a refund of what you paid us. <a href="terms.html">Booking terms</a></p></section>
    ${faqs.length ? `<section id="questions"><h2>Questions</h2>${faqs.map(f => `<details class="dd ask-q"><summary><span class="dd-t">${esc(f.title)}</span></summary><div><p>${esc(f.text)}</p></div></details>`).join('')}</section>` : ''}
  </div><aside class="buy">${shut ? '<strong>Opens in season</strong><span>Read the plan now. We add dates and prices before the season starts.</span>' : p?.group_prices?.length ? `<h2>Price</h2><ul class="tierlist">${tiers(p.group_prices)}</ul><span class="small">Before GST. Your quote has the final price.</span>` : least == null ? '<strong>Price on request</strong><span>Tell us your dates and group size, and we send you the full price.</span>' : `<span class="soft">From</span><strong>${inr(least)}</strong><span class="soft">per ${esc(t.price == null ? 'person' : t.price_unit)}, plus GST</span>`}
    ${free.length ? `<p><b>Next: ${esc(span(free[0]))}</b><br>${booked(free[0])} of ${free[0].seats} places booked</p>` : ''}
    <button type="button" class="btn red" data-act>${act}</button>${free.length ? '<a class="more" href="#enquire">Ask about other dates</a>' : ''}${p ? `<p class="small">Go with or without a local guide. A guide ${s.guide_price == null ? 'costs extra' : `is ${inr(s.guide_price)} a day for your whole group`}, and ${p.days > 1 ? 'one day is' : 'it is'} free for groups of ${s.guide_free_from || 8} or more.</p>` : ''}<p class="small">${free.length ? 'Registering' : 'An enquiry'} is free. You pay a deposit only after you agree to the quote.</p></aside></div></div>
  <section class="band sky" id="enquire"><div class="wrap"><div class="head"><h2>Ask about this trip</h2></div><div id="enquiry"></div></div></section>
  <section class="band" id="more"><div class="wrap"><div class="head"><h2>${p ? 'Longer trips' : 'Other trips'}</h2></div><div class="row">${others.map(x => `<a class="trip" href="${tripUrl(x)}"><div class="pic">${pic(x)}</div><div><h3>${esc(x.name)}</h3><p class="soft">${plural(x.nights, 'night')}</p><p class="price">${priceText(x)}</p></div></a>`).join('')}</div></div></section>
  <div class="bar" id="bar"><p>${shut ? '<b>Opens in season</b>' : least == null ? '<b>Price on request</b>' : `From <b>${inr(least)}</b><br>per ${esc(p || t.price == null ? 'person' : t.price_unit)}`}</p><button type="button" class="btn gold" data-act>${act}</button></div>`;
  // Scroll without changing the address, which holds the trip's name.
  $('main').addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a) { e.preventDefault(); $(a.hash.slice(1)).scrollIntoView(); }
    if (e.target.closest('[data-act]')) free.length === 1 ? register(free[0], s) : $(free.length ? 'dates' : 'enquire').scrollIntoView();
  });
  wire($('main'), dates, s);
  spy($('jump'));
  const folds = [...document.querySelectorAll('#itinerary .dd')];
  if (folds.length > 1) { $('all').hidden = false; $('all').onclick = () => { const open = folds.some(d => !d.open); folds.forEach(d => { d.open = open; }); $('all').textContent = open ? 'Close all days' : 'Open all days'; }; }
  // On phones the price and button stay at the bottom until the visitor reaches the form.
  const bar = () => { const off = $('enquire').getBoundingClientRect().top < innerHeight - 90; $('bar').hidden = off; document.body.classList.toggle('has-bar', !off); };
  addEventListener('scroll', bar, { passive: true }); bar();
  enquiryForm($('enquiry'), { items: [...(p ? c.plans.filter(x => x.bookable !== false).map(planName) : []), ...c.trips.map(x => x.name)], selected: p ? planName(p) : t.name, settings: s, user });
}
footer(s, { places: names(c.destinations), item: t?.name });
