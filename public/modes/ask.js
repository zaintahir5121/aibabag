import { button, copyButton, el, hide, list, show, title } from './shared.js';
const PRICE = { free: 'Free', plan: 'Free to start', paid: 'Paid', check: 'See price on site' }, WAIT = ['Let me look in my big book.', 'I knew a man with this problem.', 'Tea first. Then the answer.', 'I am asking my beard.'];
export default function (api) {
  const form = api.get('form'), q = api.get('#q'), go = api.get('.go');
  form.addEventListener('submit', async e => { e.preventDefault(); const asked = q.value.trim(); if (go.disabled) return; if (asked.length < 4) { q.focus(); return; } const safe = hide(asked), r = await api.ask('/api/ask', { text: safe.text }, WAIT, go); if (r) answer(show(r, safe.map), asked); });
  q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) { e.preventDefault(); form.requestSubmit(); } });
  api.get('.ex').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !go.disabled) { q.value = b.textContent; form.requestSubmit(); } });
  const u = new URLSearchParams(location.search).get('q'); if (u) { q.value = u.slice(0, 300); q.focus(); q.setSelectionRange(q.value.length, q.value.length); history.replaceState(null, '', location.pathname); }
  function answer(r, asked) {
    const p = [el('p', 'asked', asked), el('p', 'advice-text', r.say)];
    if (r.tools.length) p.push(title(r.tools.length > 1 ? 'Begin with the first one' : 'Use this one'), list(r.tools, 'picks', (t, i) => { const li = el('li', i ? '' : 'first'), h = el('h3'), a = el('a', '', t.name); a.href = `/tools/${t.id}/`; h.append(a, el('span', 'price ' + t.price, PRICE[t.price])); li.append(h, el('p', '', t.why || t.what)); return li; }));
    if (r.news?.length) p.push(list(r.news, 'picks', n => { const li = el('li'), h = el('h3', 'story'), a = el('a', '', n.title); if (/^https:/.test(n.url)) { a.href = n.url; a.target = '_blank'; a.rel = 'noopener nofollow'; } h.append(a); li.append(h); if (n.simple) li.append(el('p', '', n.simple)); li.append(el('p', 'miss', n.source)); return li; }));
    if (r.steps.length) { const ol = el('ol', 'steps'); r.steps.forEach(s => ol.append(el('li', '', s))); p.push(title('Do this today'), ol); }
    if (r.prompt) { const b = el('div', 'prompt'); b.append(el('p', '', r.prompt), copyButton('Copy this text', r.prompt)); p.push(title('Type this'), b); } if (r.careful) p.push(title('Be careful'), el('p', '', r.careful));
    const a = el('div', 'acts'); a.append(button('Ask something else', api.restart, 'go')); if (!r.care) a.append(copyButton('Copy it all', [`${asked}\n`, r.say, ...r.tools.map((t, i) => `${i + 1}. ${t.name}: ${t.why}`), ...(r.news || []).map(n => `- ${n.title} ${n.url}`), ...r.steps.map(s => '- ' + s), r.prompt && `\n${r.prompt}`, r.careful && `\nBe careful: ${r.careful}`, '\nFrom Baba G, https://aibabag.com'].filter(Boolean).join('\n'))); p.push(a);
    api.show(p, r.care ? 'calm' : 'happy', r.care ? 'Sit with me for a moment.' : r.remark || 'Here is my advice.');
  }
}
