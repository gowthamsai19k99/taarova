// Admin only. Finds people worth a friendly nudge and writes the WhatsApp message. Nothing is sent from here:
// each button opens WhatsApp with the message ready, and the owner presses send.
import { sb, esc, plural } from './common.js?v=25';
import { upcoming, isOpen, left, span, shortDay } from './groups.js?v=25';

const DAY = 864e5;
const KINDS = {
  seats: ['Last places', 'Saved a trip whose group has 3 places or fewer left', '{name}, सिर्फ {left} left for {trip}, {dates}! 🏔️\nAa rahe ho ya seat kisi aur ko de dein? 😄\n{link}'],
  closing: ['Registration closing', 'Saved a trip whose registration closes within 3 days', '{name}, registration for {trip} closes on {closes}. ⏰\nBaad mein mat bolna ki bataya nahi! 😄\n{link}'],
  saved: ['Saved but not booked', 'Saved a trip 3 days ago or more and never asked about it', 'अरे यार {name}, अभी भी ट्रिप पे नहीं गए? चल हमारे साथ आ! 🏔️\n{trip} is still waiting in your saved list.\n{link}'],
  quote: ['Quote not answered', 'Has a quote from you, sent an enquiry 2 days ago or more', 'Hi {name}! Did you get time to look at your quote for {trip}? Tell me what you want to change and I will fix it.']
};
const STOP = '\n\nReply STOP and we won\'t send these again.';
const number = p => { const n = (p || '').replace(/\D/g, ''); return n.length === 10 ? '91' + n : n.replace(/^0+/, ''); };

export async function reminders(box, alive) {
  const get = t => sb.from(t).select('*').limit(1000);
  const T = ['profiles', 'saved_trips', 'enquiries', 'registrations', 'departures', 'reminders', 'reminder_texts', 'plans', 'trips'];
  const all = await Promise.all(T.map(get));
  if (!alive()) return;
  const bad = all.find(x => x.error);
  if (bad) { box.innerHTML = `<p class="empty">Something went wrong: ${esc(bad.error.message)}</p>`; return; }
  const [people, saved, asked, signed, dates, sent, texts, plans, trips] = all.map(x => x.data);
  const find = key => { const [kind, slug] = key.split(':'), x = (kind === 'plan' ? plans : trips).find(y => y.slug === slug && y.published); return x && { trip: x.name, link: new URL(`trip.html?${kind}=${encodeURIComponent(slug)}`, location.href).href }; };
  const body = k => texts.find(x => x.kind === k)?.body || KINDS[k][2];
  const now = Date.now(), old = (x, n) => now - Date.parse(x.created_at) >= n * DAY;
  // One message a week for each person, whatever the reason.
  const rested = (key, id) => !sent.some(x => x[key] === id && !old(x, 7));
  const open = upcoming({ departures: dates }).filter(isOpen);

  const out = [];
  for (const p of people.filter(x => x.offers_ok && number(x.phone).length >= 10 && rested('user_id', x.id))) {
    const mine = saved.filter(x => x.user_id === p.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).filter(x => find(x.trip));
    const joined = signed.filter(x => x.user_id === p.id && x.status !== 'cancelled').map(x => x.departure_id);
    // Someone who has already written to us is waiting for a reply, not a nudge.
    const talking = joined.length || asked.some(x => x.user_id === p.id && ['new', 'quoted', 'confirmed'].includes(x.status));
    const groups = open.filter(d => !joined.includes(d.id) && mine.some(x => x.trip === d.details));
    const d = groups.find(x => left(x) <= 3) || groups.find(x => (Date.parse(x.register_by + 'T00:00:00+05:30') - now) / DAY <= 3);
    const late = mine.find(x => old(x, 3));
    const kind = d ? left(d) <= 3 ? 'seats' : 'closing' : late && !talking ? 'saved' : '';
    if (kind) out.push({ kind, user_id: p.id, name: p.full_name, phone: p.phone, d, ...find(d ? d.details : late.trip) });
  }
  for (const x of asked.filter(x => x.status === 'quoted' && old(x, 2) && rested('enquiry_id', x.id) && !(x.user_id && (!rested('user_id', x.user_id) || out.some(y => y.user_id === x.user_id))))) out.push({ kind: 'quote', enquiry_id: x.id, user_id: x.user_id, name: x.name, phone: x.phone, trip: x.item, link: '' });

  const write = x => body(x.kind).replace(/\{(\w+)\}/g, (all_, k) => ({ name: (x.name || '').split(' ')[0] || 'Hi', trip: x.trip, dates: x.d ? span(x.d) : '', left: x.d ? plural(left(x.d), 'place') : '', closes: x.d ? shortDay(x.d.register_by) : '', link: x.link }[k] ?? all_)).trim() + (x.kind === 'quote' ? '' : STOP);
  const yes = people.filter(x => x.offers_ok).length;
  box.innerHTML = `<p class="soft rm-top">${plural(out.length, 'person', 'people')} to message today. ${plural(yes, 'traveller')} said yes to offers. Nothing is sent by itself: the button opens WhatsApp with the message, and you press send. Each person gets one message a week at most.</p>
    <div class="list">${out.map((x, i) => `<article class="item rm" data-i="${i}"><div class="grow"><h3>${esc(x.name || 'Traveller')}</h3><p class="small">${KINDS[x.kind][0]}. ${KINDS[x.kind][1]}.</p></div><label class="rm-msg"><span class="vh">Message to ${esc(x.name)}</span><textarea>${esc(write(x))}</textarea></label>
      <div class="actions"><button type="button" class="btn white" data-go>Open in WhatsApp</button>${x.kind === 'quote' ? '' : '<button type="button" class="linkbtn" data-stop>They asked to stop</button>'}<p role="status"></p></div></article>`).join('') || '<p class="empty">Nobody needs a reminder today. People appear here after they save a trip and say yes to offers, or when a quote gets no answer.</p>'}</div>
    <form class="form rm-text"><h2 class="full">Your messages</h2><p class="full small">Words in brackets are filled in for you: {name}, {trip}, {link}, and for group trips {dates}, {left}, {closes}. "Reply STOP" is always added to offers.</p>
      ${Object.entries(KINDS).map(([k, [l]]) => `<label class="full">${l}<textarea name="${k}" required maxlength="1000">${esc(body(k))}</textarea></label>`).join('')}<div class="full actions"><button class="btn red">Save messages</button><p role="status"></p></div></form>`;
  box.querySelector('.list').onclick = async e => {
    const el = e.target.closest('.rm'); if (!el) return;
    const x = out[el.dataset.i], say = t => { el.querySelector('[role=status]').textContent = t; };
    if ('go' in e.target.dataset) {
      window.open(`https://wa.me/${number(x.phone)}?text=${encodeURIComponent(el.querySelector('textarea').value)}`, '_blank', 'noopener');
      const { error } = await sb.from('reminders').insert({ kind: x.kind, user_id: x.user_id || null, enquiry_id: x.enquiry_id || null });
      say(error ? 'Opened, but not noted here. ' + error.message : 'Opened in WhatsApp. This person is left alone for a week.');
    }
    if ('stop' in e.target.dataset) {
      const r = await sb.from('profiles').update({ offers_ok: false }).eq('id', x.user_id).select('id');
      r.error || !r.data.length ? say('Not saved. ' + (r.error?.message || '')) : el.remove();
    }
  };
  box.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const { error } = await sb.from('reminder_texts').upsert(Object.keys(KINDS).map(kind => ({ kind, body: e.target.elements[kind].value.trim() })), { onConflict: 'kind' });
    if (error) { e.target.querySelector('[role=status]').textContent = 'Not saved. ' + error.message; return; }
    if (alive()) { await reminders(box, alive); box.querySelector('.rm-text [role=status]').textContent = 'Saved.'; }
  };
}
