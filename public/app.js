/* One page, one guru. Each choice puts another form into his beard; nothing else moves. */
import { post } from './modes/shared.js';
const $ = id => document.getElementById(id), guru = $('guru'), panel = $('panel'), out = $('out'), speech = $('speech'), hero = $('ask'), picks = [...document.querySelectorAll('[data-mode]')], HOME = document.body.dataset.start;
const HELLO = { ask: 'What do you want to do, my child?', email: 'Show me the text. I will make it better.', bill: 'Show me what you pay, my child.', interview: 'Sit down. Which job do you want?', cv: 'Show me your work, my child.', game: 'Which game? I hate losing.', me: 'Who is there?' };
let turn = 0, mode = '', stopWait = () => {};
const reduce = matchMedia('(prefers-reduced-motion:reduce)'), top = (e = guru) => { const r = (innerWidth < 900 ? speech : e).getBoundingClientRect(), y = scrollY + r.top - (innerWidth < 900 ? Math.min(170, innerHeight * .2) : 12); scrollTo({ top: Math.max(0, y), behavior: reduce.matches || Math.abs(y - scrollY) > innerHeight ? 'instant' : 'smooth' }); };
function start(m, o = {}) {
  delete guru.dataset.stage; delete guru.dataset.glow; if (m === 'interview') guru.dataset.stage = 'interview';
  if (!HELLO[m]) m = 'ask'; stopWait(); const my = ++turn; mode = m; panel.replaceChildren(document.getElementById('t-' + m).content.cloneNode(true)); document.dispatchEvent(new Event('panel')); panel.hidden = false; out.hidden = true; out.replaceChildren(); hero.classList.remove('on'); picks.forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  const api = {
    panel, out, get: s => panel.querySelector(s), alive: () => my === turn,
    say(t, f) { if (my !== turn) return; speech.textContent = t; if (f) guru.dataset.face = f; }, face(f) { if (my === turn) guru.dataset.face = f; },
    /* says something while the AI thinks, and gives the answer only if the visitor is still here */
    async ask(url, body, lines, go) { let i = 0; api.say(lines[0], 'think'); if (go) go.disabled = true; const t = setInterval(() => { speech.textContent = lines[++i % lines.length]; }, 3000); stopWait = () => clearInterval(t); const r = await post(url, body); clearInterval(t); if (go) go.disabled = false; if (my !== turn) return null; if (r.error) { api.say(r.error, 'shock'); return null; } return r; },
    wide() { hero.classList.add('on'); }, show(parts, f = 'happy', t) { if (my !== turn) return; out.replaceChildren(...parts); panel.hidden = true; out.hidden = false; hero.classList.add('on'); if (t != null) speech.textContent = t; guru.dataset.face = f; out.focus({ preventScroll: true }); requestAnimationFrame(() => top()); },
    form() { out.hidden = true; panel.hidden = false; hero.classList.remove('on'); api.say(HELLO[m], 'calm'); requestAnimationFrame(() => top()); }, restart: () => start(m, { move: true }), top,
  };
  api.say(HELLO[m], 'calm'); if (o.move) { requestAnimationFrame(() => top()); if (m !== HOME) history.replaceState(null, '', '#' + m); else history.replaceState(null, '', location.pathname); }
  import(`./modes/${m}.js`).then(x => { if (my === turn) { x.default(api); if (o.q) { panel.querySelector('#q').value = o.q; panel.querySelector('form').requestSubmit(); return; } if (o.move && innerWidth >= 900) panel.querySelector('textarea,input:not([type=file]),select')?.focus({ preventScroll: true }); } }).catch(e => { console.warn(e); api.say('Something is missing. Please load the page again.', 'shock'); });
}
document.addEventListener('click', e => { const w = e.target.closest('[data-q]'); if (w) { start('ask', { move: true, q: w.textContent }); return; } const b = e.target.closest('[data-mode]'); if (b) { e.preventDefault(); start(b.dataset.mode, { move: true }); } });
const hash = () => HELLO[location.hash.slice(1)] && location.hash.slice(1); addEventListener('hashchange', () => { if (hash() && hash() !== mode) start(hash(), { move: true }); });
start(hash() || HOME, { move: !!hash() });
