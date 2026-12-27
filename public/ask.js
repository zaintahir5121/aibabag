import { hide, show } from './hide.js';
const $ = id => document.getElementById(id), guru = $('guru'), form = $('form'), q = $('q'), go = $('go'), out = $('out'), speech = $('speech'), hero = $('ask');
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const PRICE = { free: 'Free', plan: 'Free to start', paid: 'Paid', check: 'See price on site' }, HELLO = speech.textContent;
const WAIT = ['Let me look in my big book.', 'I knew a man with this problem.', 'Tea first. Then the answer.', 'I am asking my beard.'];
const face = f => { guru.dataset.face = f; };
const button = (text, value) => { const b = el('button', 'btn', text); b.type = 'button'; b.onclick = async () => { try { await navigator.clipboard.writeText(value); b.textContent = 'Copied'; } catch { b.textContent = 'Select it and copy'; } setTimeout(() => { b.textContent = text; }, 2000); }; return b; };
function answer(r, asked) {
  const parts = [el('p', 'asked', asked)]; if (r.remark) parts.push(el('p', 'joke', r.remark)); parts.push(el('p', 'advice-text', r.say));
  if (r.tools.length) { const ol = el('ol', 'picks'); r.tools.forEach((t, i) => { const li = el('li'), h = el('h3'), a = el('a', '', t.name); a.href = `/tools/${t.id}/`; h.append(a, el('span', 'price ' + t.price, PRICE[t.price])); li.append(h, el('p', '', t.why || t.what)); if (!i) li.className = 'first'; ol.append(li); }); parts.push(el('h2', '', r.tools.length > 1 ? 'Begin with the first one' : 'Use this one'), ol); }
  if (r.news?.length) { const ul = el('ul', 'picks'); r.news.forEach(n => { const li = el('li'), h = el('h3', 'story'), a = el('a', '', n.title); if (/^https:/.test(n.url)) { a.href = n.url; a.target = '_blank'; a.rel = 'noopener nofollow'; } h.append(a); li.append(el('p', 'from', n.source), h); if (n.simple) li.append(el('p', '', n.simple)); ul.append(li); }); parts.push(ul); }
  if (r.steps.length) { const ol = el('ol', 'steps'); r.steps.forEach(s => ol.append(el('li', '', s))); parts.push(el('h2', '', 'Do this today'), ol); }
  if (r.prompt) { const box = el('div', 'prompt'); box.append(el('p', '', r.prompt), button('Copy this text', r.prompt)); parts.push(el('h2', '', 'Type this'), box); }
  if (r.careful) parts.push(el('h2', '', 'Be careful'), el('p', '', r.careful));
  const acts = el('div', 'acts'), again = el('button', 'go', 'Ask something else'); again.type = 'button'; again.onclick = reset; acts.append(again);
  if (!r.care) acts.append(button('Copy it all', [`${asked}\n`, r.say, ...r.tools.map((t, i) => `${i + 1}. ${t.name}: ${t.why}`), ...(r.news || []).map(n => `- ${n.title} ${n.url}`), ...r.steps.map(s => '- ' + s), r.prompt && `\n${r.prompt}`, r.careful && `\nBe careful: ${r.careful}`, '\nFrom Baba G, https://aibabag.com'].filter(Boolean).join('\n')));
  parts.push(acts); out.replaceChildren(...parts); form.hidden = true; out.hidden = false; hero.classList.add('on'); face(r.care ? 'calm' : 'happy'); out.focus({ preventScroll: true });
  (innerWidth < 900 ? out : guru).scrollIntoView({ block: 'start', behavior: 'instant' });
}
function reset() { form.hidden = false; out.hidden = true; hero.classList.remove('on'); q.value = ''; speech.textContent = HELLO; face('calm'); hero.scrollIntoView({ block: 'start', behavior: 'instant' }); q.focus({ preventScroll: true }); }
let busy = false;
form.addEventListener('submit', async e => {
  e.preventDefault(); const asked = q.value.trim(); if (busy || asked.length < 4) { q.focus(); return; }
  busy = true; go.disabled = true; face('think'); let i = Math.floor(asked.length % WAIT.length); speech.textContent = WAIT[i]; const t = setInterval(() => { speech.textContent = WAIT[++i % WAIT.length]; }, 2600), safe = hide(asked); let r;
  try { const x = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: safe.text }) }); r = await x.json(); } catch { r = { error: 'I cannot hear you. Check the internet and try again.' }; }
  clearInterval(t); busy = false; go.disabled = false; if (r.error) { speech.textContent = r.error; face('shock'); return; }
  answer(show(r, safe.map), asked);
});
q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) { e.preventDefault(); form.requestSubmit(); } });
q.addEventListener('input', () => { if (speech.textContent !== HELLO && !busy) { speech.textContent = HELLO; face('calm'); } });
$('ex').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !busy) { q.value = b.textContent; form.requestSubmit(); guru.scrollIntoView({ block: 'nearest' }); } });
const from = new URLSearchParams(location.search).get('q'); if (from) { q.value = from.slice(0, 300); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
/* he looks at the pointer */
const pupils = guru.querySelector('.pupils'); if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) addEventListener('pointermove', e => { const b = guru.getBoundingClientRect(), x = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / 500)), y = Math.max(-1, Math.min(1, (e.clientY - b.top - b.width * .22) / 400)); pupils.style.transform = `translate(${x * 13}px,${y * 11}px)`; }, { passive: true });

/* the fortune cards: one a day opens first, the others are free to look at too */
const cards = document.getElementById('cards');
if (cards) { const all = [...cards.children], fronts = all.map(c => c.querySelector('.front')); cards.classList.add('ready'); fronts.forEach(f => { f.inert = true; });
  cards.addEventListener('click', e => { const b = e.target.closest('.back'); if (!b) return; const c = b.parentElement, f = c.querySelector('.front'); c.classList.add('open'); f.inert = false; b.inert = true; f.tabIndex = -1; f.focus({ preventScroll: true }); }); }
