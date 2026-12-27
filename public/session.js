/* Who is here. Google's script is loaded only when somebody wants to sign in. */
import { el, post, store } from './modes/shared.js';
let data = { me: null, client: '', country: '' }; const ears = new Set(), tell = () => { document.querySelectorAll('[data-me]').forEach(b => { b.textContent = data.me ? data.me.name : 'Sign in'; }); ears.forEach(f => f(data.me)); };
export const ready = post('/api/hello', {}).then(r => { if (!r.error) { data = r; tell(); } return data; });
export const who = () => data.me, onMe = f => { ears.add(f); return () => ears.delete(f); };
export async function account(body) { const r = await post('/api/account', body); if ('me' in r) { data.me = r.me; tell(); } return r; }
let script; const loadGoogle = () => script ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = () => { script = null; no(new Error('Google is not reachable')); }; document.head.append(s); });
/** A box with Google's own button. done(true) for a new player. */
export function signIn(text, done) {
  const box = el('div', 'signin'); box.append(el('p', '', text)); const slot = el('div', 'gslot', 'One moment.'), small = el('p', 'miss', 'We keep no email, no real name and no picture. Others see only your player name.'); box.append(slot, small);
  ready.then(async d => { if (!d.client) { slot.textContent = 'Sign-in opens soon. You can play as a guest.'; return; } try { await loadGoogle(); slot.textContent = ''; window.google.accounts.id.initialize({ client_id: d.client, callback: async c => { slot.textContent = 'Opening the door.'; const r = await post('/api/login', { credential: c.credential, look: store.get('look', ''), name: store.get('name', '') }); if (r.error) { slot.textContent = r.error; return; } data.me = r.me; tell(); done?.(r.fresh); } }); window.google.accounts.id.renderButton(slot, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', width: Math.min(320, box.clientWidth || 300) }); } catch { slot.textContent = 'Google does not answer. Perhaps your office blocks it. You can play as a guest.'; } });
  return box;
}
