/* The World Cup of Offices: only sums and invented names. The globe is loaded when it comes near the screen. */
import { el } from './modes/shared.js'; import { GAMES } from './modes/games.js';
const $ = id => document.getElementById(id), num = n => Number(n || 0).toLocaleString('en'), names = new Intl.DisplayNames(['en'], { type: 'region' }), land = c => { try { return names.of(c); } catch { return c; } }; let globe, last;
function talks() { if (!last) return; const s = k => last.sums[k] || { n: 0, places: 0 };
  document.querySelectorAll('[data-talks]').forEach(e => { const t = s('interview'); e.textContent = t.n ? `${num(t.n)} ${t.n === 1 ? 'interview' : 'interviews'} practised this week, from ${num(t.places)} ${t.places === 1 ? 'country' : 'countries'}.` : 'Be the first to practise this week.'; });
}
async function load() {
  let w; try { const r = await fetch('/api/world'); if (!r.ok) throw 0; w = await r.json(); } catch { return; } last = w; const s = k => w.sums[k] || { n: 0, today: 0, places: 0 };
  const set = (id, n) => { const e = $(id); if (e) e.textContent = num(n); }; set('w-people', s('visit').n); set('w-places', w.places.length); set('w-games', s('game').n); set('w-talks', s('interview').n); set('w-players', w.players);
  talks();
  const d = Math.max(0, Math.ceil((w.ends - Date.now()) / 36e5)); if ($('w-ends')) $('w-ends').textContent = d > 48 ? `${Math.ceil(d / 24)} days left` : `${d} hours left`;
  const L = $('league'); if (L) L.replaceChildren(...(w.league.length ? w.league.map((c, i) => { const li = el('li'); li.append(el('i', '', i + 1), el('span', '', land(c.c)), el('b', '', num(c.points))); return li; }) : [el('li', 'none', 'No country has points yet this week. The first one leads.')]));
  const T = $('tops'); if (T) T.replaceChildren(...Object.entries(w.top).map(([g, top]) => { const d = el('div'), h = el('h4', '', GAMES[g].name), ol = el('ol'); top.slice(0, 3).forEach(p => { const li = el('li'), n = el('span', '', p.name); if (p.c) n.append(el('small', '', land(p.c))); li.append(n, el('b', '', num(p.score))); ol.append(li); }); if (!top.length) ol.append(el('li', 'none', 'This chair is free.')); d.append(h, ol); return d; })); globe?.set(w.places);
}
const stage = $('globe'); if (stage) { new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); const slow = matchMedia('(prefers-reduced-motion:reduce)').matches; import('./globe.js').then(m => { globe = m.mount(stage, { slow, name: land }); if (last) globe.set(last.places); }).catch(e => console.warn('No globe', e)); }, { rootMargin: '400px' }).observe(stage); }
document.addEventListener('panel', talks); load(); document.addEventListener('world', () => setTimeout(load, 400)); setInterval(() => { if (!document.hidden) load(); }, 90000);
