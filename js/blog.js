import { sb, names, $, esc, pic, loadContent, getUser, shell, footer, longDay, postCard } from './common.js?v=30';

shell(null);
const [c, user] = await Promise.all([loadContent(), getUser()]);
shell(user);
const slug = new URLSearchParams(location.search).get('post');

// Posts are plain text. "## " starts a heading, "- " a list line, and [words](address) makes a link.
const line = t => esc(t).replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+|(?:index|trip|blog)\.html[^\s)]*)\)/g, '<a href="$2">$1</a>');
function render(body) {
  let out = '', list = [], para = [];
  const flush = () => { if (para.length) out += `<p>${para.map(line).join('<br>')}</p>`; if (list.length) out += `<ul>${list.map(x => `<li>${line(x)}</li>`).join('')}</ul>`; para = []; list = []; };
  for (const l of body.split(/\r?\n/).map(x => x.trim())) {
    if (!l) flush();
    else if (l.startsWith('## ')) { flush(); out += `<h2>${line(l.slice(3))}</h2>`; }
    else if (l.startsWith('- ')) { if (para.length) flush(); list.push(l.slice(2)); }
    else { if (list.length) flush(); para.push(l); }
  }
  flush();
  return out;
}

if (slug) {
  // The visitor's own login is used here, so an admin can also read a draft. The database hides drafts from everyone else.
  let post = null, failed = !sb;
  if (sb) try { const r = await sb.from('posts').select('*').eq('slug', slug).maybeSingle(); post = r.data; failed = !!r.error; } catch { failed = true; }
  if (!post) $('main').innerHTML = `<section class="band"><div class="wrap"><h1>${failed ? "We can't load this post" : "We couldn't find that post"}</h1><p class="soft" style="margin:16px 0 24px">${failed ? 'Check your connection and refresh the page.' : 'It may have been renamed or taken down.'}</p><a class="btn red" href="blog.html">See all posts</a></div></section>`;
  else {
    document.title = post.name + ' · No Signal Trips';
    document.querySelector('meta[name=description]').content = post.summary;
    const more = (c.posts || []).filter(x => x.slug !== slug).slice(0, 3);
    $('main').innerHTML = `<article class="band post"><div class="wrap prose">${post.published ? '' : '<p class="draft">Draft. Only admins can see this. Tick "Show on the website" in Admin to publish it.</p>'}
      <h1>${esc(post.name)}</h1><p class="big">${esc(post.summary)}</p><p class="small">${esc(longDay(post.published_on))}</p></div>
      <div class="wrap post-pic">${pic(post, true)}</div><div class="wrap prose">${render(post.body)}</div></article>
      <section class="band sky"><div class="wrap"><div class="head"><h2>Plan your trip</h2><p>Tell us where and when, and we send you dates and a quote.</p></div><a class="btn gold" href="index.html#trips">Choose a trip</a></div></section>
      ${more.length ? `<section class="band"><div class="wrap"><div class="head"><h2>Read next</h2></div><div class="row three">${more.map(postCard).join('')}</div></div></section>` : ''}`;
  }
} else {
  $('main').innerHTML = `<section class="band"><div class="wrap"><div class="head"><h1>Blog</h1><p class="soft">Practical notes for your trip.</p></div>${c.posts?.length ? `<div class="row three">${c.posts.map(postCard).join('')}</div>` : '<p>No posts yet. <a href="index.html">Go to the homepage</a></p>'}</div></section>`;
}
footer(c.site_settings[0], { places: names(c.destinations) });
