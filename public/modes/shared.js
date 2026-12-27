export { hide, show } from '/hide.js';
export const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
export const button = (text, f, c = 'btn') => { const b = el('button', c, text); b.type = 'button'; b.onclick = f; return b; };
export const copyButton = (text, value) => { const b = button(text, async () => { try { await navigator.clipboard.writeText(value); b.textContent = 'Copied'; } catch { b.textContent = 'Select it and copy'; } setTimeout(() => { b.textContent = text; }, 2000); }); return b; };
export const list = (items, c, f) => { const u = el('ul', c); items.forEach((x, i) => u.append(f(x, i))); return u; };
export const title = t => el('h2', '', t);
export const bars = rows => list(rows, 'bars', x => { const li = el('li'), d = el('div'), i = el('i'); d.append(el('span', '', x.name), el('span', '', `${x.got} of ${x.max}`)); i.style.setProperty('--n', x.max ? x.got / x.max * 100 : 0); li.append(d, i); if (x.why) li.append(el('p', '', x.why)); return li; });
export const total = (n, name, small, c = '') => { const d = el('div', 'total'), l = el('span', '', name); l.append(el('small', '', small)); d.append(el('b', c, n), l); return d; };
export async function post(url, body) { try { const x = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return await x.json(); } catch { return { error: 'I cannot hear you. Check the internet and try again.' }; } }
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('babag-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('babag-' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
