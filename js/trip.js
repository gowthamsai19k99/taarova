import { $, esc, inr, pic, priceText, tripUrl, plural, loadContent, getUser, shell, footer, enquiryForm } from './common.js';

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
  const more = c.trips.filter(x => x !== t).slice(0, 4);
  $('main').innerHTML = `
  <header class="cover">${pic(t, true)}<div class="shade"></div><div class="in"><div class="wrap"><h1>${esc(t.name)}</h1>
    <div class="facts"><span>${plural(t.nights, 'night')}</span>${t.start_city ? `<span>Starts in ${esc(t.start_city)}</span>` : ''}<span>${esc(t.dates)}</span></div></div></div></header>
  <div class="band"><div class="wrap detail"><div>
    <section><p style="font-size:19px">${esc(t.summary)}</p></section>
    ${t.itinerary.length ? `<section><h2>Day by day</h2><ol class="days">${t.itinerary.map(d => `<li><h3>${esc(d.title)}</h3><p class="soft">${esc(d.text)}</p></li>`).join('')}</ol></section>` : ''}
    <section class="cols">${t.includes.length ? `<div><h2>Included</h2><ul>${li(t.includes)}</ul></div>` : ''}${t.excludes.length ? `<div><h2>Not included</h2><ul class="soft">${li(t.excludes)}</ul></div>` : ''}</section>
    ${t.good_to_know ? `<section><h2>Good to know</h2><p class="soft">${esc(t.good_to_know)}</p></section>` : ''}
  </div><aside class="buy">${t.price == null ? '<strong>On request</strong>' : `<span class="soft">From</span><strong>${inr(t.price)}</strong><span class="soft">per ${esc(t.price_unit)}, plus GST</span>`}
    <a class="btn red" href="#enquire" id="ask">Ask for dates</a><p class="small">An enquiry is free. You pay a deposit only after you agree to the quote. <a href="terms.html">Booking terms</a></p></aside></div></div>
  <section class="band deep" id="enquire"><div class="wrap"><div class="head"><h2>Ask about this trip</h2></div><div id="enquiry"></div></div></section>
  <section class="band" style="padding-top:clamp(36px,5vw,64px)"><div class="wrap"><div class="head"><h2>Other trips</h2></div><div class="row">${more.map(x => `<a class="trip" href="${tripUrl(x)}"><div class="pic">${pic(x)}<span class="nights">${plural(x.nights, 'night')}</span></div><h3>${esc(x.name)}</h3><p class="small">${priceText(x)}</p></a>`).join('')}</div></div></section>`;
  // Scroll without changing the address, which holds the trip's name.
  $('ask').onclick = e => { e.preventDefault(); $('enquire').scrollIntoView(); };
  enquiryForm($('enquiry'), { items: c.trips.map(x => x.name), selected: t.name, settings: s, user });
}
footer(s);
