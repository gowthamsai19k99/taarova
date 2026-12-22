import { names, sb, $, esc, inr, STATUS, loadContent, getUser, isAdmin, shell, footer } from './common.js?v=17';

shell(null);
const content = await loadContent();
const settings = content.site_settings[0] || {};
footer(settings, { places: names(content.destinations) });
// New accounts need working email, so the owner switches them on in admin once that is set up.
const canJoin = settings.accounts_open === true;
const main = $('main');
const here = new URL('account.html', location.href).href;
let recovering = false;

const field = (id, label, attrs) => `<label>${label}<input id="${id}" ${attrs}></label>`;
const VIEWS = {
  login: { title: 'Log in', button: 'Log in', fields: field('a-email', 'Email', 'type="email" required autocomplete="email"') + field('a-pass', 'Password', 'type="password" required autocomplete="current-password"'), links: [['signup', 'Create an account'], ['forgot', 'Forgot your password?']] },
  signup: { title: 'Create an account', button: 'Create account', fields: field('a-name', 'Full name', 'required maxlength="100" autocomplete="name"') + field('a-phone', 'Phone number', 'type="tel" maxlength="20" autocomplete="tel"') + field('a-email', 'Email', 'type="email" required autocomplete="email"') + field('a-pass', 'Password (at least 8 characters)', 'type="password" required minlength="8" autocomplete="new-password"'), links: [['login', 'I already have an account']] },
  forgot: { title: 'Reset your password', button: 'Email me a link', fields: field('a-email', 'Email', 'type="email" required autocomplete="email"'), links: [['login', 'Back to log in']] },
  reset: { title: 'Choose a new password', button: 'Save password', fields: field('a-pass', 'New password (at least 8 characters)', 'type="password" required minlength="8" autocomplete="new-password"'), links: [] }
};

function auth(view, message = '') {
  const v = VIEWS[view];
  main.innerHTML = `<section class="band"><div class="narrow"><div class="head"><div><h1>${v.title}</h1>${view === 'login' ? '<p class="soft">See your enquiries, quotes and trips.</p>' : ''}</div></div>
    <form class="form" id="auth">${v.fields}<button class="btn red">${v.button}</button><p class="msg" id="a-msg" role="status">${esc(message)}</p></form>
    ${canJoin ? '' : '<p class="small" style="margin-top:16px">New accounts aren\'t open yet. You don\'t need one to <a href="index.html#enquire">send an enquiry</a>.</p>'}
    ${v.links.filter(() => canJoin).map(([k, l]) => `<button class="linkbtn" data-view="${k}">${l}</button>`).join('<br>')}</div></section>`;
  main.querySelectorAll('[data-view]').forEach(b => { b.onclick = () => auth(b.dataset.view); });
  $('auth').onsubmit = async e => {
    e.preventDefault();
    const btn = e.target.querySelector('.btn'), say = t => { $('a-msg').textContent = t; };
    const email = $('a-email')?.value.trim(), password = $('a-pass')?.value;
    btn.disabled = true; say('One moment…');
    let error;
    if (view === 'login') ({ error } = await sb.auth.signInWithPassword({ email, password }));
    if (view === 'signup') {
      const r = await sb.auth.signUp({ email, password, options: { emailRedirectTo: here, data: { full_name: $('a-name').value.trim(), phone: $('a-phone').value.trim() } } });
      error = r.error;
      if (!error && !r.data.session) return auth('login', 'Check your email and open the link to confirm your account. Then log in here.');
    }
    if (view === 'forgot') {
      ({ error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: here }));
      if (!error) return auth('login', 'If that email has an account, a reset link is on its way.');
    }
    if (view === 'reset') { ({ error } = await sb.auth.updateUser({ password })); if (!error) recovering = false; }
    if (error) { btn.disabled = false; return say(error.message); }
    home();
  };
}

async function home() {
  const user = await getUser(15000);
  shell(user);
  if (!user) return auth('login');
  const [p, q, admin] = await Promise.all([
    sb.from('profiles').select('full_name,phone').eq('id', user.id).maybeSingle(),
    sb.from('enquiries').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
    isAdmin()
  ]);
  const me = p.data || { full_name: '', phone: '' };
  main.innerHTML = `<section class="band"><div class="wrap"><div class="head"><div><h1>${me.full_name ? 'Hello, ' + esc(me.full_name.split(' ')[0]) : 'My trips'}</h1><p class="soft">${esc(user.email)}</p></div>
      <div class="actions">${admin ? '<a class="btn white" href="admin.html">Admin area</a>' : ''}<button class="btn line" id="out">Log out</button></div></div></div></section>
    <section class="band"><div class="wrap"><div class="head"><h2>My enquiries and trips</h2></div><div class="list">${q.error ? '<p class="empty">We couldn\'t load your trips. Refresh the page to try again.</p>' : q.data.map(x => `<article class="item"><div class="grow"><h3>${esc(x.item)}</h3>
      <p class="small">${x.travellers} ${x.travellers === 1 ? 'traveller' : 'travellers'}, ${esc(x.travel_month || 'dates open')}. Sent ${new Date(x.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>${x.reply ? `<p style="margin-top:8px">${esc(x.reply)}</p>` : ''}</div>
      ${x.quoted_price != null ? `<div><span class="small">Your quote</span><h3>${inr(x.quoted_price)}</h3></div>` : ''}<span class="state ${x.status}">${STATUS[x.status]}</span></article>`).join('') || '<p class="empty">You haven\'t sent an enquiry yet. <a href="index.html#trips">See the trips</a></p>'}</div></div></section>
    <section class="band"><div class="wrap"><div class="head"><h2>My details</h2></div><form class="form" id="me">
      ${field('m-name', 'Full name', `maxlength="100" autocomplete="name" value="${esc(me.full_name)}"`)}${field('m-phone', 'Phone number', `type="tel" maxlength="20" autocomplete="tel" value="${esc(me.phone)}"`)}
      <div class="full actions"><button class="btn red">Save details</button><p id="m-msg" role="status"></p></div></form></div></section>`;
  $('out').onclick = async () => { await sb.auth.signOut(); home(); };
  $('me').onsubmit = async e => {
    e.preventDefault();
    const { error } = await sb.from('profiles').update({ full_name: $('m-name').value.trim(), phone: $('m-phone').value.trim() }).eq('id', user.id);
    $('m-msg').textContent = error ? 'Not saved: ' + error.message : 'Saved.';
  };
}

if (!sb) main.innerHTML = '<section class="band"><div class="wrap"><h1>Log in is unavailable</h1><p class="soft">Check your connection and refresh the page.</p></div></section>';
else {
  sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') { recovering = true; setTimeout(() => auth('reset')); } });
  const problem = new URLSearchParams(location.hash.slice(1)).get('error_description');
  await getUser(15000);
  setTimeout(() => { if (!recovering) problem ? auth('login', problem) : home(); }, 50);
}
