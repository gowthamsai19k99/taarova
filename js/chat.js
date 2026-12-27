// The green WhatsApp button opens this short chat first. It asks a few questions, writes the message,
// and lets the visitor change it. Nothing is sent from here: WhatsApp opens with the message ready to send.
import { esc, MONTHS, WHO } from './common.js?v=30';

const KEY = 'taarova-chat';
const UNSURE = 'Not sure yet';

// `ready` returns a finished message, for a trip page where the choices are already made.
export function chat(button, { wa, places = [], item = '', ready }) {
  const now = new Date();
  const months = [...Array(6)].map((_, i) => new Date(now.getFullYear(), now.getMonth() + i, 1)).map(d => `${MONTHS[d.getMonth()]} ${d.getFullYear()}`);
  const ASK = {
    place: ['Where would you like to go?', [...places, UNSURE], 'Or type a place'],
    trip: ['What kind of trip?', ['Cafés and slow days', 'Trek or camping', 'Sightseeing', 'Snow', 'Bike or road trip', 'Temple yatra', 'Film night', UNSURE], 'Or type what you’d like to do'],
    who: ['Who’s coming?', Object.values(WHO), 'Or type who’s coming'],
    people: ['How many people in total?', ['2', '3', '4', '5', '6', '8', '10'], 'Or type a number'],
    when: ['When would you like to travel?', [...months, UNSURE], 'Or type dates, like 12 to 15 May'],
    from: ['Where will you start from?', ['Delhi', 'Chandigarh', 'Haridwar', UNSURE], 'Or type your city']
  };
  const steps = Object.keys(ASK).filter(k => !(item && (k === 'place' || k === 'trip')));
  let a = {}, panel;
  try { a = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { /* storage is optional */ }
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(a)); } catch { /* optional */ } };
  const q = s => panel.querySelector(s);

  const close = () => { panel.hidden = true; button.hidden = false; button.setAttribute('aria-expanded', 'false'); button.focus(); };
  const focus = el => { el.focus({ preventScroll: true }); };

  function answer(k, v) {
    a[k] = v;
    // One person or a couple already tells us the number.
    if (k === 'who') { delete a.people; if (v === WHO.solo) a.people = '1'; if (v === WHO.couple) a.people = '2'; }
    save(); draw();
  }

  function draw() {
    const next = steps.find(k => !a[k]);
    if (!next) return review();
    const asked = steps.slice(0, steps.indexOf(next)).filter(k => !(k === 'people' && [WHO.solo, WHO.couple].includes(a.who)));
    const [text, options, hint] = ASK[next];
    q('.chat-body').innerHTML = `<p class="bot">Hi! Answer a few quick questions and we’ll write your WhatsApp message for you.${item ? ` You’re asking about <b>${esc(item)}</b>.` : ''}</p>
      ${asked.map(k => `<p class="bot">${esc(ASK[k][0])}</p><button type="button" class="me" data-redo="${k}" aria-label="${esc(a[k])}. Change this answer">${esc(a[k])}<span>Change</span></button>`).join('')}
      <p class="bot" id="chat-now" tabindex="-1">${esc(text)}</p>
      <div class="quick">${options.map(o => `<button type="button" data-say="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    q('.chat-foot').innerHTML = `<form class="type"><input aria-label="${esc(text)}" placeholder="${esc(hint)}" maxlength="80" autocomplete="off"${next === 'people' ? ' inputmode="numeric"' : ''}><button class="btn gold">Next</button></form>
      <button type="button" class="linkbtn" data-skip>Skip to the message</button>`;
    q('.type').onsubmit = e => { e.preventDefault(); const v = q('.type input').value.trim(); if (v) answer(next, v); else q('.type input').focus(); };
    q('.chat-body').onclick = e => {
      const b = e.target.closest('button');
      if (b?.dataset.say) answer(next, b.dataset.say);
      if (b?.dataset.redo) { delete a[b.dataset.redo]; if (b.dataset.redo === 'who') delete a.people; save(); draw(); }
    };
    q('[data-skip]').onclick = review;
    q('.chat-body').scrollTop = q('.chat-body').scrollHeight;
    if (!panel.hidden) focus(q('#chat-now'));
  }

  function review() {
    if (ready) {
      q('.chat-body').innerHTML = `<p class="bot" id="chat-now" tabindex="-1">Here is your message with the options you picked. Change anything you like.</p><label class="chat-text">Your message<textarea rows="13" maxlength="1200">${esc(ready())}</textarea></label>`;
      return finish(q('textarea'));
    }
    const group = { [WHO.solo]: 'solo', [WHO.couple]: 'couple', [WHO.friends]: 'friends', [WHO.family]: 'family' }[a.who] || a.who;
    const rows = [
      ...(item ? [] : [['Place', a.place], ['Kind of trip', a.trip]]),
      ['People', [a.people, group && (a.people ? `(${group})` : group)].filter(Boolean).join(' ')], ['Dates', a.when], ['Starting from', a.from]
    ].map(([k, v]) => [k, v || UNSURE]);
    q('.chat-body').onclick = null;
    q('.chat-body').innerHTML = `<p class="bot" id="chat-now" tabindex="-1">Check your message. You can change anything here.</p>
      <div class="chat-rows">${rows.map(([k, v]) => `<label>${k}<input data-row="${k}" value="${esc(v)}" maxlength="80"></label>`).join('')}</div>
      <label class="chat-text">Your message<textarea rows="8" maxlength="1200">${esc(`Hi No Signal Trips! ${item ? `I'd like to know more about ${item}.` : "I'd like to plan a trip."}\n${rows.map(r => r.join(': ')).join('\n')}`)}</textarea></label>`;
    const box = q('textarea');
    // Changing a box above updates only its own line, so anything typed in the message stays.
    q('.chat-rows').oninput = e => {
      const k = e.target.dataset.row, line = `${k}: ${e.target.value.trim() || UNSURE}`, lines = box.value.split('\n'), i = lines.findIndex(l => l.startsWith(k + ':'));
      if (i < 0) lines.push(line); else lines[i] = line;
      box.value = lines.join('\n');
    };
    finish(box);
  }

  function finish(box) {
    q('.chat-foot').innerHTML = `<a class="btn gold" id="chat-go" target="_blank" rel="noopener" href="https://wa.me/${wa}">Open in WhatsApp</a>
      <p class="small" role="status">WhatsApp opens with this message. Press send there.</p>
      ${ready ? '' : '<button type="button" class="linkbtn" data-again>Start again</button>'}`;
    q('#chat-go').onclick = e => {
      e.currentTarget.href = `https://wa.me/${wa}?text=${encodeURIComponent(box.value.trim())}`;
      q('.chat-foot .small').textContent = 'Your message is ready in WhatsApp. It reaches us when you press send there.';
    };
    if (!ready) q('[data-again]').onclick = () => { a = {}; save(); draw(); };
    q('.chat-body').scrollTop = 0;
    if (!panel.hidden) focus(q('#chat-now'));
  }

  button.onclick = () => {
    const first = !panel;
    if (first) {
      panel = document.createElement('section');
      panel.className = 'chat'; panel.id = 'chat';
      panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Write a WhatsApp message to No Signal Trips');
      panel.innerHTML = `<header><div><strong>Plan with No Signal Trips</strong><span>We reply on WhatsApp</span></div><button type="button" class="chat-x" aria-label="Close the chat"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4 4 16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></header><div class="chat-body"></div><div class="chat-foot"></div>`;
      button.after(panel);
      q('.chat-x').onclick = close;
      panel.onkeydown = e => { if (e.key === 'Escape') close(); };
    }
    panel.hidden = false; button.hidden = true; button.setAttribute('aria-expanded', 'true');
    if (ready) review(); else if (first) draw(); else focus(q('#chat-now'));
  };
}
