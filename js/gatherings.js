import { $, esc, sb, names, loadContent, getUser, shell, footer, clip, playClips } from './common.js?v=30';
import { song } from './peaks.js?v=30';

// The ideas on this page. To add another, add a line here. When real events exist, load them from the
// database by `key` and show them inside the matching idea. An idea shows a photo (`image`) or a video (`video`,
// with a still picture of the same name next to it). `from` names the place when it was not filmed in the Himalayas.
const IDEAS = [
  { key: 'sessions', name: 'Mountain Sessions', video: 'img/clip-snow-evening.mp4', alt: 'A bonfire, coloured lights on the snow and mountain peaks at dusk',
    text: 'Intimate mountain music experiences featuring DJs, live musicians, acoustic performances and ambient sound journeys.' },
  { key: 'visual', name: 'Visual Experiences', video: 'img/clip-fire-dance.mp4', alt: 'A performer spinning fire in front of a crowd at night', from: 'Street performer, Seoul',
    text: 'Unusual performances, immersive light installations, visual artists and theatrical experiences.' },
  { key: 'table', name: 'The Social Table', image: 'img/gather-table.jpg', alt: 'A shared table of food on a terrace above a mountain valley',
    text: 'Curated dinners, food experiences and opportunities to meet interesting people through shared experiences.' },
  { key: 'creative', name: 'Creative Gatherings', video: 'img/clip-crystal-artist.mp4', alt: 'A masked artist balancing a crystal ball among bamboo', from: 'Crystal ball artist, Kyoto',
    text: 'Storytelling, interactive activities, artistic workshops, collaborative experiences and meaningful group activities.' }
];

// The menu is clear over the opening and turns white once the visitor scrolls or opens it.
const paint = () => {
  const over = scrollY < 40 && !$('menu').classList.contains('open');
  $('nav').classList.toggle('over', over);
  $('nav').querySelector('.logo img').src = `img/${over ? 'logo-white' : 'logo'}.svg`;
};
const menu = user => { shell(user); paint(); new MutationObserver(paint).observe($('menu'), { attributes: true, attributeFilter: ['class'] }); };
menu(null);
addEventListener('scroll', paint, { passive: true });

$('song').innerHTML = song();
new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { $('song').classList.add('seen'); o.disconnect(); } }, { threshold: .5 }).observe($('song'));

$('idea-grid').innerHTML = IDEAS.map(x => `<article class="gx-idea">
  <div class="gx-pic">${x.video ? clip(x.video, x.alt) : `<img src="${x.image}" alt="${esc(x.alt)}" loading="lazy">`}${x.from ? `<span class="gx-from">${esc(x.from)}</span>` : ''}</div>
  <h3>${esc(x.name)}</h3><p>${esc(x.text)}</p>
  <button type="button" data-like="${x.key}" aria-pressed="false" aria-label="I like this idea: ${esc(x.name)}">I like this idea</button></article>`).join('');
playClips($('idea-grid'));
$('g-ideas').innerHTML = IDEAS.map(x => `<label><input type="checkbox" value="${x.key}"><span>${esc(x.name)}</span></label>`).join('');

// Liking an idea ticks it in the form, and the other way round.
const box = key => $('g-ideas').querySelector(`[value="${key}"]`);
const show = key => {
  const on = box(key).checked, b = $('idea-grid').querySelector(`[data-like="${key}"]`);
  b.setAttribute('aria-pressed', on); b.textContent = on ? 'Added to your list' : 'I like this idea';
};
$('idea-grid').onclick = e => { const key = e.target.closest('[data-like]')?.dataset.like; if (key) { box(key).checked = !box(key).checked; show(key); } };
$('g-ideas').onchange = e => show(e.target.value);

let wa = '';
$('hear-form').onsubmit = async e => {
  e.preventDefault();
  if ($('g-website').value) return;
  const name = $('g-name').value.trim(), phone = $('g-phone').value.trim(), digits = phone.replace(/\D/g, '').length, say = $('g-msg');
  if (!name) { say.textContent = 'Type your name.'; $('g-name').focus(); return; }
  if (digits < 8 || digits > 15) { say.textContent = 'Check your phone number. It needs 8 to 15 digits.'; $('g-phone').focus(); return; }
  const liked = IDEAS.filter(x => box(x.key).checked).map(x => x.name).join(', ');
  $('g-send').disabled = true; say.textContent = 'Sending…';
  let error;
  try {
    const now = await getUser(10000);
    error = sb ? (await sb.from('enquiries').insert({ user_id: now?.id || null, name, phone, item: 'No Signal Gatherings: tell me when it opens', party: 'Interest list, not a trip', travellers: 1, travel_month: 'No date yet', start_city: '', notes: liked ? `Likes: ${liked}` : '' })).error : { message: 'offline' };
  } catch (x) { error = x; }
  $('g-send').disabled = false;
  if (error) {
    const text = `Hi No Signal Trips! I'm ${name}. Please tell me when No Signal Gatherings opens.${liked ? ` I like: ${liked}.` : ''}`;
    say.innerHTML = `<b>That didn't go through.</b> ${/Too many/.test(error.message) ? 'Too many messages came in. Try again in an hour.' : 'Check your connection and try again.'}${wa ? ` Or <a target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(text)}">send it on WhatsApp</a>.` : ''}`;
    return;
  }
  e.target.reset(); IDEAS.forEach(x => show(x.key));
  say.innerHTML = `<b>You're on the list, ${esc(name)}.</b> We'll write to you on ${esc(phone)} when there is something to share.`;
};

const [c, user] = await Promise.all([loadContent(), getUser()]);
const s = c.site_settings[0] || {};
wa = /^[0-9]{8,15}$/.test(s.whatsapp || '') ? s.whatsapp : '';
menu(user);
footer(s, { places: names(c.destinations) });
