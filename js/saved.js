// Trips a visitor has saved. They stay on this phone, and move to the account when the visitor logs in.
import { sb, esc, getUser } from './common.js?v=23';

const KEY = 'taarova-saved';
let owner = null, trips = [], user = null;
try { const d = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(d?.trips)) { owner = d.owner || null; trips = d.trips; } } catch { /* storage is optional */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ owner, trips })); } catch { /* optional */ } };
const show = () => {
  document.querySelectorAll('[data-save]').forEach(b => {
    const on = trips.includes(b.dataset.save);
    b.setAttribute('aria-pressed', on);
    const t = b.querySelector('.sv-t'); if (t) t.textContent = on ? 'Saved' : 'Save';
  });
  document.dispatchEvent(new Event('taarova:saved'));
};

export const savedTrips = () => trips;
export const forget = () => { owner = null; trips = []; user = null; keep(); };
export const heart = (key, name, text) => `<button type="button" class="sv${text ? ' sv-w' : ''}" data-save="${esc(key)}" aria-pressed="${trips.includes(key)}" aria-label="Save ${esc(name)}"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500S3.500 15.500 3.500 9.300A4.700 4.700 0 0 1 12 6.600a4.700 4.700 0 0 1 8.500 2.700c0 6.200-8.500 11.200-8.500 11.200z"/></svg>${text ? `<span class="sv-t">${trips.includes(key) ? 'Saved' : 'Save'}</span>` : ''}</button>`;

// The account is the master copy. Trips saved before logging in are added to it once.
export const synced = (async () => {
  user = await getUser(10000);
  if (!user) { if (owner) { forget(); show(); } return; }
  const early = owner ? [] : trips;
  if (early.length) { const { error } = await sb.from('saved_trips').upsert(early.map(trip => ({ user_id: user.id, trip })), { onConflict: 'user_id,trip', ignoreDuplicates: true }); if (error) return; }
  const { data, error } = await sb.from('saved_trips').select('trip').eq('user_id', user.id).order('created_at', { ascending: false });
  if (error) return;
  owner = user.id; trips = data.map(x => x.trip); keep(); show();
})().catch(() => {});

document.addEventListener('click', async e => {
  const b = e.target.closest?.('[data-save]'); if (!b) return;
  const key = b.dataset.save, on = !trips.includes(key), before = trips;
  trips = on ? [key, ...trips] : trips.filter(x => x !== key); keep(); show();
  await synced;
  if (!user) return;
  const q = sb.from('saved_trips');
  const { error } = on ? await q.upsert({ user_id: user.id, trip: key }, { onConflict: 'user_id,trip', ignoreDuplicates: true }) : await q.delete().eq('user_id', user.id).eq('trip', key);
  if (error) { trips = before; keep(); show(); }
});
