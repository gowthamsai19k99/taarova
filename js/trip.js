import { names, $, esc, inr, pic, priceText, tripUrl, plural, loadContent, getUser, shell, footer, enquiryForm } from './common.js?v=12';

shell(null);
const [c, user] = await Promise.all([loadContent(), getUser()]);
shell(user);
const s = c.site_settings[0] || {};
let slug = new URLSearchParams(location.search).get('trip');
if (!slug) try { slug = decodeURIComponent(location.hash.slice(1)); } catch { /* damaged link */ }
const t = c.trips.find(x => x.slug === slug);
const li = a => a.map(x => `<li>${esc(x)}</li>`).join('');

if (!t) {
  $('main').innerHTML = `<section class="band"><div class="wrap"><h1>We couldn't find that trip</h1><p class="soft" style="margin:16px 0 24px">It may have been renamed or taken down.</p><a class="btn red" href="index.html#trips">See all trips</a></div></section>`;
} else {
  document.title = t.name + ' · Taarova';
  document.querySelector('meta[name=description]').content = t.summary;
  const shut = t.bookable === false, more = c.trips.filter(x => x !== t).slice(0, 4);
  $('main').innerHTML = `
  <header class="top"><div class="wrap"><div><h1>${esc(t.name)}</h1>
    <p class="facts">${plural(t.nights, 'night')}${t.start_city ? `, starting in ${esc(t.start_city)}` : ''}<br>${esc(t.dates)}</p><p>${esc(t.summary)}</p></div><div class="pic">${pic(t, true)}</div></div></header>
  <div class="band"><div class="wrap detail"><div>
    ${t.itinerary.length ? `<section><h2>Day by day</h2><ol class="days">${t.itinerary.map(d => `<li><h3>${esc(d.title)}</h3><p class="soft">${esc(d.text)}</p></li>`).join('')}</ol></section>` : ''}
    <section class="cols">${t.includes.length ? `<div><h2>Included</h2><ul>${li(t.includes)}</ul></div>` : ''}${t.excludes.length ? `<div><h2>Not included</h2><ul class="soft">${li(t.excludes)}</ul></div>` : ''}</section>
    ${t.good_to_know ? `<section><h2>Good to know</h2><p class="soft">${esc(t.good_to_know)}</p></section>` : ''}
  </div><aside class="buy">${shut ? '<strong>Opens in season</strong><span>Read the plan now. We add dates and prices before the season starts.</span>' : t.price == null ? '<strong>On request</strong>' : `<span class="soft">From</span><strong>${inr(t.price)}</strong><span class="soft">per ${esc(t.price_unit)}, plus GST</span>`}
    <a class="btn red" href="#enquire" id="ask">${shut ? 'Tell me when it opens' : 'Ask for dates'}</a><p class="small">An enquiry is free. You pay a deposit only after you agree to the quote. <a href="terms.html">Booking terms</a></p></aside></div></div>
  <section class="band sky" id="enquire"><div class="wrap"><div class="head"><h2>Ask about this trip</h2></div><div id="enquiry"></div></div></section>
  <section class="band" id="more"><div class="wrap"><div class="head"><h2>Other trips</h2></div><div class="row">${more.map(x => `<a class="trip" href="${tripUrl(x)}"><div class="pic">${pic(x)}</div><div><h3>${esc(x.name)}</h3><p class="soft">${plural(x.nights, 'night')}</p><p class="price">${priceText(x)}</p></div></a>`).join('')}</div></div></section>`;
  // Scroll without changing the address, which holds the trip's name.
  $('ask').onclick = e => { e.preventDefault(); $('enquire').scrollIntoView(); };
  enquiryForm($('enquiry'), { items: c.trips.map(x => x.name), selected: t.name, settings: s, user });
}
footer(s, { places: names(c.destinations), item: t?.name });
