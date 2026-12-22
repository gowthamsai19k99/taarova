import { names, $, esc, inr, pic, priceText, tripUrl, plural, loadContent, getUser, shell, footer, enquiryForm } from './common.js?v=13';
import { upcoming, isOpen, joinLine } from './groups.js?v=13';
import { planName } from './plan.js?v=13';

shell(null);
const [c, user] = await Promise.all([loadContent(), getUser()]);
shell(user);
const s = c.site_settings[0] || {};
let slug = new URLSearchParams(location.search).get('trip');
if (!slug) try { slug = decodeURIComponent(location.hash.slice(1)); } catch { /* damaged link */ }
// ?plan= opens a day plan on the same page. Its times are grouped under each day.
const p = (c.plans || []).find(x => x.slug === new URLSearchParams(location.search).get('plan'));
const t = p ? { ...p, itinerary: p.itinerary?.length ? p.itinerary : p.steps, excludes: [], price_unit: 'person' } : c.trips.find(x => x.slug === slug);
function days(list) {
  const out = [];
  for (const x of list) {
    const [, day, time] = x.title.match(/^(Day \d+), (.+)$/) || [null, '', x.title];
    if (!out.length || out.at(-1).day !== day) out.push({ day, rows: [] });
    out.at(-1).rows.push([time, x.text]);
  }
  return out.map(g => `${g.day ? `<h3 class="day">${esc(g.day)}</h3>` : ''}<ol class="days">${g.rows.map(([a, b]) => `<li><h3>${esc(a)}</h3><p class="soft">${esc(b)}</p></li>`).join('')}</ol>`).join('');
}
// The price for each group size, such as "2 to 3 people".
const tiers = a => [...a].sort((x, y) => x.people - y.people).map((g, i, all) => { const to = all[i + 1]?.people - 1; return `<li><b>${inr(g.price)}</b> each for ${to > g.people ? `${g.people} to ${to} people` : to === g.people ? plural(g.people, 'person', 'people') : `${g.people} or more people`}<span>${esc(g.note)}</span></li>`; }).join('');
const li = a => a.map(x => `<li>${esc(x)}</li>`).join('');

if (!t) {
  $('main').innerHTML = `<section class="band"><div class="wrap"><h1>We couldn't find that trip</h1><p class="soft" style="margin:16px 0 24px">It may have been renamed or taken down.</p><a class="btn red" href="index.html#trips">See all trips</a></div></section>`;
} else {
  document.title = t.name + ' · Taarova';
  document.querySelector('meta[name=description]').content = t.summary;
  const shut = t.bookable === false, more = c.trips.filter(x => x !== t).slice(0, 4);
  $('main').innerHTML = `
  <header class="top"><div class="wrap"><div><h1>${esc(t.name)}</h1>
    <p class="facts">${p ? `${plural(p.days, 'day')}${p.days > 1 ? ', ' + plural(p.days - 1, 'night') : ''}<br>${esc(p.walk)}<br>Best time: ${esc(p.season)}` : `${plural(t.nights, 'night')}${t.start_city ? `, starting in ${esc(t.start_city)}` : ''}<br>${esc(t.dates)}`}</p><p>${esc(t.summary)}</p></div><div class="pic">${pic(t, true)}</div></div></header>
  <div class="band"><div class="wrap detail"><div>
    ${t.itinerary.length ? `<section><h2>${p?.days === 1 ? 'Your day, hour by hour' : 'Day by day'}</h2>${days(t.itinerary)}${p ? '<p class="small">Times are a guide. The road and the weather can change them.</p>' : ''}</section>` : ''}
    <section class="cols">${t.includes.length ? `<div><h2>Included</h2><ul>${li(t.includes)}</ul></div>` : ''}${t.excludes.length ? `<div><h2>Not included</h2><ul class="soft">${li(t.excludes)}</ul></div>` : ''}</section>
    ${t.good_to_know ? `<section><h2>Good to know</h2><p class="soft">${esc(t.good_to_know)}</p></section>` : ''}
  </div><aside class="buy">${shut ? '<strong>Opens in season</strong><span>Read the plan now. We add dates and prices before the season starts.</span>' : p?.group_prices?.length ? `<h2>Price</h2><ul class="tierlist">${tiers(p.group_prices)}</ul><span class="small">Before GST. Your quote has the final price.</span>` : t.price == null ? '<strong>On request</strong>' : `<span class="soft">From</span><strong>${inr(t.price)}</strong><span class="soft">per ${esc(t.price_unit)}, plus GST</span>`}
    <a class="btn red" href="#enquire" id="ask">${shut ? 'Tell me when it opens' : 'Ask for dates'}</a>${upcoming(c).filter(g => isOpen(g) && g.details === (p ? 'plan:' : 'trip:') + t.slug).slice(0, 1).map(g => joinLine(g, 'index.html#next')).join('')}${p ? `<p class="small">Go with or without a local guide. A guide costs extra, and is free for groups of ${s.guide_free_from || 8} or more.</p>` : ''}<p class="small">An enquiry is free. You pay a deposit only after you agree to the quote. <a href="terms.html">Booking terms</a></p></aside></div></div>
  <section class="band sky" id="enquire"><div class="wrap"><div class="head"><h2>Ask about this trip</h2></div><div id="enquiry"></div></div></section>
  <section class="band" id="more"><div class="wrap"><div class="head"><h2>${p ? 'Longer trips' : 'Other trips'}</h2></div><div class="row">${more.map(x => `<a class="trip" href="${tripUrl(x)}"><div class="pic">${pic(x)}</div><div><h3>${esc(x.name)}</h3><p class="soft">${plural(x.nights, 'night')}</p><p class="price">${priceText(x)}</p></div></a>`).join('')}</div></div></section>`;
  // Scroll without changing the address, which holds the trip's name.
  $('ask').onclick = e => { e.preventDefault(); $('enquire').scrollIntoView(); };
  enquiryForm($('enquiry'), { items: [...(p ? c.plans.filter(x => x.bookable !== false).map(planName) : []), ...c.trips.map(x => x.name)], selected: p ? planName(p) : t.name, settings: s, user });
}
footer(s, { places: names(c.destinations), item: t?.name });
