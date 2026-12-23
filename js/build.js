import { esc, plural } from './common.js?v=21';

// "Make your own trip" for one place: days, things to do and people, then `send` fills the enquiry form.
export function builder(root, place, send) {
  const st = { days: 2, picks: [], people: 2 };
  const id = 'b-' + place.slug, length = n => n === 5 ? '5 days or more' : plural(n, 'day');
  root.innerHTML = `<div class="build"><h3>Make your own ${esc(place.name)} trip</h3>
    <div class="build-asks">
      <fieldset><legend>How many days?</legend><div class="chips">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-days="${n}">${n === 5 ? '5 or more' : n}</button>`).join('')}</div></fieldset>
      <div class="build-n"><label for="${id}">How many people?</label><input id="${id}" type="number" min="1" max="60" value="2" inputmode="numeric"></div>
      <fieldset class="full"><legend>What would you like to do?</legend><div class="chips">${place.activities.map((a, i) => `<button type="button" data-do="${i}">${esc(a)}</button>`).join('')}</div></fieldset>
    </div>
    <div class="build-end"><p role="status"></p><a class="btn gold" href="#enquire">Ask for this trip</a></div></div>`;
  const chosen = () => place.activities.filter((_, i) => st.picks.includes(i)).join(', ');
  function draw() {
    root.querySelectorAll('[data-days]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.days === st.days));
    root.querySelectorAll('[data-do]').forEach(b => b.setAttribute('aria-pressed', st.picks.includes(+b.dataset.do)));
    root.querySelector('[role=status]').innerHTML = `<b>${length(st.days)} for ${plural(st.people, 'person', 'people')}.</b> ${chosen() ? esc(chosen()) + '.' : 'Choose what you like, or leave it to us.'}`;
  }
  root.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.days) st.days = +b.dataset.days;
    else { const i = +b.dataset.do; st.picks = st.picks.includes(i) ? st.picks.filter(x => x !== i) : [...st.picks, i]; }
    draw();
  };
  const n = root.querySelector('input');
  n.oninput = () => { const v = Math.round(+n.value); if (v >= 1 && v <= 60) { st.people = v; draw(); } };
  n.onchange = () => { n.value = st.people; };
  root.querySelector('a').onclick = () => send({ item: 'Custom trip', people: st.people, party: st.people === 1 ? 'solo' : undefined, note: `My plan: ${length(st.days)} in ${place.name}. ${chosen() || 'Please suggest what to do'}` });
  draw();
}
