// Group trips with fixed dates: the list on the homepage, the registration form and the reminder.
import { sb, $, esc, inr, pic, plural, getUser, fillIn } from './common.js?v=30';

const day = (d, o) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', o);
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const until = d => Math.round((new Date(d + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 864e5);
export const shortDay = d => day(d, { day: 'numeric', month: 'long' });
export const span = d => {
  const full = { day: 'numeric', month: 'long', year: 'numeric' };
  if (d.starts_on === d.ends_on) return day(d.starts_on, full);
  const month = d.starts_on.slice(0, 7) === d.ends_on.slice(0, 7), year = d.starts_on.slice(0, 4) === d.ends_on.slice(0, 4);
  return `${day(d.starts_on, month ? { day: 'numeric' } : year ? { day: 'numeric', month: 'long' } : full)} to ${day(d.ends_on, full)}`;
};
export const booked = d => d.booked_direct + d.booked_site;
export const left = d => Math.max(0, d.seats - booked(d));
export const isOpen = d => d.registration_open && d.register_by >= today() && left(d) > 0;
// Trips that have not started yet, soonest first.
export const upcoming = c => (c.departures || []).filter(d => d.published !== false && d.starts_on >= today()).sort((a, b) => a.starts_on.localeCompare(b.starts_on));
const places = d => left(d) <= 3 ? `Only ${plural(left(d), 'place')} left` : `${left(d)} places left`;
const closing = d => { const n = until(d.register_by); return n === 0 ? 'Registration closes today' : n === 1 ? 'Registration closes tomorrow' : n <= 7 ? `Registration closes in ${n} days` : `Register by ${shortDay(d.register_by)}`; };
export const joinLine = (d, url = '#next') => `<a class="gt-join" href="${url}"><strong>Next group: ${esc(span(d))}</strong><span>${booked(d)} of ${d.seats} places booked. ${places(d)}.</span></a>`;
// One mark for each place, filled when it is booked.
const marks = d => d.seats > 30 ? '' : `<span class="gt-seats" aria-hidden="true">${Array.from({ length: d.seats }, (_, i) => `<i${i < booked(d) ? ' class="on"' : ''}></i>`).join('')}</span>`;

const button = d => isOpen(d) ? `<button type="button" class="btn gold" data-reg="${esc(d.id)}">Register</button>` : `<b>${left(d) ? 'Registration closed' : 'Full'}</b>`;
// One line for each date, with its own places and button.
export const batches = list => `<ul class="gt-dates">${list.map(d => `<li><div><strong>${esc(span(d))}</strong>${marks(d)}<span>${booked(d)} of ${d.seats} places booked${isOpen(d) ? `. ${places(d)}. ${closing(d)}` : ''}</span><span>${d.price == null ? 'Price on request' : `${inr(d.price)} per person`}${d.meet ? `. Starts from ${esc(d.meet)}` : ''}</span></div>${button(d)}</li>`).join('')}</ul>`;
export const wire = (root, list, s) => root.addEventListener('click', e => { const b = e.target.closest('[data-reg]'); if (b) register(list.find(d => d.id === b.dataset.reg), s); });

export function groupTrips(c, s) {
  const list = upcoming(c), box = $('next');
  box.hidden = !list.length;
  if (!list.length) return list;
  // Dates that share an itinerary are one trip, and the soonest one leads.
  const trips = Object.values(list.reduce((all, d) => { (all[d.details || d.id] ||= []).push(d); return all; }, {}));
  $('next-list').innerHTML = trips.map(([d, ...later]) => {
    const open = isOpen(d), [kind, slug] = d.details.split(':');
    const page = slug && c[kind + 's']?.some(x => x.slug === slug) ? `trip.html?${kind}=${encodeURIComponent(slug)}` : '';
    return `<article class="gt"><div class="gt-pic">${pic(d)}</div><div class="gt-txt"><p class="gt-date">${esc(span(d))}</p><h3>${esc(d.name)}</h3>${d.summary ? `<p class="soft">${esc(d.summary)}</p>` : ''}
      ${d.meet ? `<p>Starts from ${esc(d.meet)}</p>` : ''}${page ? `<a class="more" href="${page}">View the full itinerary</a>` : ''}</div>
      <div class="gt-box">${marks(d)}<p><strong>${booked(d)} of ${d.seats} places booked</strong>${open ? `<br>${places(d)}` : ''}</p>
      <p class="price">${d.price == null ? 'Price on request' : `<b>${inr(d.price)}</b> per person`}</p>
      ${open ? `<button type="button" class="btn gold" data-reg="${esc(d.id)}">Register</button><p class="small">${closing(d)}</p>` : `<p><b>${left(d) ? 'Registration is closed' : 'This group is full'}</b></p><a class="btn line" href="#enquire" data-item="Custom trip" data-note="Tell me about the next group for: ${esc(d.name)}">Ask about the next one</a>`}</div>${later.length ? `<div class="gt-later"><h4>More dates</h4>${batches(later)}</div>` : ''}</article>`;
  }).join('');
  const start = e => { const b = e.target.closest('[data-reg]'); if (b) register(list.find(d => d.id === b.dataset.reg), s); };
  $('next-list').onclick = start;

  // The reminder slides in once the visitor has scrolled past the list. Closing it keeps it closed for this visit.
  const next = list.find(d => d.popup && isOpen(d)), KEY = 'taarova-reminder';
  let shut = false;
  try { shut = !!sessionStorage.getItem(KEY); } catch { /* storage is optional */ }
  if (next && !shut) {
    const el = document.createElement('aside');
    el.className = 'gt-pop'; el.hidden = true; el.setAttribute('aria-label', 'Next group trip');
    el.innerHTML = `<div class="gt-pop-pic">${pic(next, true)}</div><div><strong>${esc(next.name)}</strong><p>${esc(span(next))}</p><p>${booked(next)} of ${next.seats} places booked</p><button type="button" class="btn gold" data-reg="${esc(next.id)}">Register</button></div><button type="button" class="chat-x" aria-label="Close"><svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 2l12 12M14 2 2 14"/></svg></button>`;
    document.body.append(el);
    const look = () => { if (box.getBoundingClientRect().bottom < 0) { el.hidden = false; removeEventListener('scroll', look); } };
    const close = () => { el.remove(); removeEventListener('scroll', look); try { sessionStorage.setItem(KEY, '1'); } catch { /* optional */ } };
    addEventListener('scroll', look, { passive: true });
    el.onclick = e => { if (e.target.closest('.chat-x')) close(); else if (e.target.closest('[data-reg]')) { start(e); close(); } };
  }
  return list;
}

export function register(d, s) {
  const box = document.createElement('dialog'), most = Math.min(20, left(d));
  box.setAttribute('aria-label', 'Register for ' + d.name);
  box.innerHTML = `<form class="form" id="reg"><div class="full"><h2>Register</h2><p style="margin-top:10px"><b>${esc(d.name)}</b><br>${esc(span(d))}. ${places(d)}.</p></div>
    <label>Your name<input id="r-name" required maxlength="100" autocomplete="name"></label>
    <label>Phone or WhatsApp number<input id="r-phone" required type="tel" inputmode="tel" autocomplete="tel" pattern="[0-9+ \\(\\)\\-]{8,20}" title="A phone number with at least 8 digits"></label>
    <label>How many people?<input id="r-people" type="number" min="1" max="${most}" value="1" required></label>
    <label>Anything we should know?<input id="r-notes" maxlength="500" placeholder="Food, health, where you start"></label>
    <label class="trap" aria-hidden="true">Leave this empty<input id="r-website" tabindex="-1" autocomplete="off"></label>
    <div class="full actions"><button class="btn gold" id="r-send">Register</button><button type="button" class="btn line" id="r-close">Close</button></div>
    <p class="full small">Nothing to pay now. We contact you to confirm your place. Your name and number are seen only by our team. <a href="privacy.html">Privacy</a></p>
    <p class="full msg" id="r-msg" role="status"></p></form>`;
  document.body.append(box);
  box.onclose = () => box.remove();
  $('r-close').onclick = () => box.close();
  fillIn($('r-name'), $('r-phone')).catch(() => {});
  $('reg').onsubmit = async e => {
    e.preventDefault();
    if ($('r-website').value) return;
    const v = i => $('r-' + i).value.trim(), say = t => { $('r-msg').innerHTML = t; };
    const digits = v('phone').replace(/\D/g, '').length;
    if (!v('name')) { say('Type your name.'); return $('r-name').focus(); }
    if (digits < 8 || digits > 15) { say('Check your phone number. It needs 8 to 15 digits.'); return $('r-phone').focus(); }
    const row = { departure_id: d.id, name: v('name'), phone: v('phone'), people: +v('people'), notes: v('notes') };
    const wa = /^[0-9]{8,15}$/.test(s.whatsapp || '') ? s.whatsapp : '';
    const text = `Hi No Signal Trips! I'm ${row.name}. I want to join: ${d.name}, ${span(d)}, ${plural(row.people, 'person', 'people')}.${row.notes ? '\n' + row.notes : ''}`;
    const btn = wa ? ` <a class="btn white" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(text)}">Send on WhatsApp</a>` : '';
    $('r-send').disabled = true; say('Sending…');
    const now = await getUser(10000);
    if (now) row.user_id = now.id;
    let error;
    try { error = sb ? (await sb.from('registrations').insert(row)).error : { message: 'offline' }; } catch (x) { error = x; }
    if (!$('r-send')) return;
    if (error) {
      $('r-send').disabled = false;
      const m = error.message;
      return say(`<b>You are not registered yet.</b> ${/closed/.test(m) ? 'Registration for this trip has closed.' : /places/.test(m) ? 'There are not enough places left for your group.' : /Too many/.test(m) ? 'Too many people are registering. Try again in an hour.' : 'Check your connection and try again.'}${btn}`);
    }
    $('r-send').remove();
    say(`<b>We have your registration.</b> We'll contact you on ${esc(row.phone)} to confirm your place.${now ? ' You can follow it in <a href="account.html">My trips</a>.' : ''}${btn}`);
  };
  box.showModal();
}
