import { names, $, esc, pic, loadContent, getUser, shell, footer, enquiryForm, album, longDay } from './common.js?v=26';
import { TOSH as x } from './stays.js?v=26';

shell(null);
const [c, user] = await Promise.all([loadContent(), getUser()]);
shell(user);
const s = c.site_settings[0] || {}, item = `Stay at ${x.name}`;
const shots = [...x.top, ...x.rooms, ...x.cafe];
const nth = a => shots.findIndex(b => b.image_url === a.image_url);
const grid = list => `<div class="sleep">${list.map(a => `<figure><button type="button" data-shot="${nth(a)}" aria-label="Open photo: ${esc(a.name)}">${pic(a)}</button><figcaption>${esc(a.name)}</figcaption></figure>`).join('')}</div>`;
$('shots').innerHTML = x.top.map((a, i) => `<button type="button" data-shot="${i}" aria-label="Open photo: ${esc(a.name)}">${pic(a, i === 0)}</button>`).join('') + `<button type="button" class="gal-all">View all ${shots.length} photos</button>`;
for (const k of ['rooms', 'cafe']) $(k + '-pics').innerHTML = grid(x[k]);
$('main').addEventListener('click', e => { const b = e.target.closest('[data-shot], .gal-all'); if (b) album(shots, x.name, +(b.dataset.shot || 0)); });

$('in').min = new Date().toLocaleDateString('en-CA');
const note = () => `${$('in').value ? `Arriving: ${longDay($('in').value)}` : 'Arriving: not sure yet'}\nNights: ${$('nights').value || 1}`;
enquiryForm($('enquiry'), { items: [item], selected: item, settings: s, user, brief: true, extra: note, act: 'Ask about this stay' });
footer(s, { places: names(c.destinations), item });
