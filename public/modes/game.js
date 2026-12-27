import { button, copyButton, el, list, post, store, title, total } from './shared.js';
import { COLORS, count, deal, GAMES, gameOfDay, IDS, limit, LIVES, points, rank } from './games.js';
import { onMe, signIn, who } from '/session.js';
const guru = document.getElementById('guru'), W = ms => new Promise(r => setTimeout(r, ms)), WAITING = { round: null };
const flag = c => { try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(c); } catch { return c; } };
/** A guest's score waits here. It is saved when the guest signs in, or counted as a guest's round when the page goes on. */
const flush = () => { const p = WAITING.round; WAITING.round = null; if (p) fetch('/api/score', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(p) }).catch(() => {}); }; addEventListener('pagehide', flush);
export default function (api) {
  guru.dataset.stage = 'game'; const today = gameOfDay(Date.now()), room = api.get('.room'), tpl = room.innerHTML; let live = 0;
  const key = e => { if (!api.alive()) { removeEventListener('keydown', key); return; } keys?.(e); }; let keys = null; addEventListener('keydown', key);
  lobby();
  function lobby() {
    flush(); keys = null; live++; room.replaceChildren(); const grid = el('div', 'gamelist');
    for (const id of IDS) { const b = button('', () => play(id), 'gtile g-' + id), best = store.get('best-' + id, 0); b.append(el('b', '', GAMES[id].name), el('span', '', GAMES[id].line), el('small', '', best ? `Your best: ${best}` : id === today ? 'Today’s game' : 'Not played yet')); if (id === today) b.classList.add('today'); grid.append(b); }
    const any = button('Surprise me', () => play(IDS[Math.floor(Math.random() * IDS.length)]), 'go'); room.append(any, grid); if (!who()) room.append(el('p', 'note', 'Play as a guest, or sign in to win points for your country and your team.'));
  }
  async function play(id) {
    flush(); const my = ++live, on = () => api.alive() && my === live; api.say('Shuffling.', 'think'); const g = GAMES[id]; let r = await post('/api/round', { game: id }); if (!on()) return; const offline = !!r.error; if (offline) r = { seed: String(Math.random()) };
    const deck = deal(id, r.seed), answers = [], missed = []; let lives = LIVES, streak = 0, score = 0;
    const box = el('div', 'gplay'), top = el('div', 'ghead'), info = el('span', 'ginfo', '0 points'), cups = el('span', 'glives'); cups.setAttribute('role', 'img'); cups.innerHTML = tpl; const tea = () => { cups.setAttribute('aria-label', `${lives} cups of tea left`); [...cups.children].forEach((c, i) => c.classList.toggle('gone', i >= lives)); }; top.append(info, cups); box.append(top); room.replaceChildren(box); api.top();
    if (g.memory) flower(); else cards();
    function cards() {
      const time = el('div', 'gtime'), bar = el('i', 'gbar'), card = el('div', 'gcard'), text = el('p', 'gtext'), opts = el('div', g.two ? 'gbtns' : 'gopts'); time.append(bar); text.setAttribute('aria-live', 'assertive'); card.append(text); box.append(time, card, opts); tea(); let n = 0, t0 = 0, lock = true, x0 = null;
      const next = () => { if (!on()) return; if (!lives || n >= deck.length) return end(); const c = deck[n], ms = limit(id, n); lock = false; text.textContent = c.q; card.className = 'gcard in'; api.say(g.ask, 'calm'); opts.replaceChildren(...(g.two || c.o).map((o, i) => button(o, () => choose(i), g.two ? (i ? 'gyes' : 'gno') : 'opt'))); t0 = performance.now(); bar.getAnimations().forEach(a => a.cancel()); bar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, fill: 'forwards' }); requestAnimationFrame(watch); };
      const watch = () => { if (!on() || lock) return; if (performance.now() - t0 > limit(id, n)) return choose(-1); requestAnimationFrame(watch); };
      const choose = i => {
        if (lock || !on()) return; lock = true; const c = deck[n], max = limit(id, n), ms = Math.round(performance.now() - t0), ok = i === c.right; answers.push([i, ms]); n++; bar.getAnimations().forEach(a => a.pause()); if (!g.two) [...opts.children].forEach((b, k) => { b.disabled = true; if (k === c.right) b.classList.add('yes'); else if (k === i) b.classList.add('no'); });
        if (ok) { streak++; score += points(streak, 1 - ms / max); api.say(streak % 5 === 0 ? `${streak} in a row. Who are you?` : c.why, 'happy'); } else { streak = 0; lives--; missed.push(c); api.say(i < 0 ? `Too slow. ${c.why}` : c.why, 'shock'); }
        card.className = `gcard ${g.two ? (i === 0 ? 'left' : 'right') : ''} ${ok ? 'ok' : 'bad'}`; info.textContent = `${score} points${streak > 2 ? `, ${streak} in a row` : ''}`; tea(); setTimeout(next, ok ? 950 + (id === 'brain' ? 900 : 0) : Math.min(3400, 1500 + c.why.length * 14));
      };
      keys = e => { if (g.two && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); choose(e.key === 'ArrowRight' ? 1 : 0); } else if (!g.two && /^[1-4]$/.test(e.key) && +e.key <= opts.children.length) choose(+e.key - 1); };
      if (g.two) { card.onpointerdown = e => { x0 = e.clientX; }; card.onpointerup = e => { if (x0 !== null && Math.abs(e.clientX - x0) > 45) choose(e.clientX > x0 ? 1 : 0); x0 = null; }; } next();
    }
    async function flower() {
      cups.remove(); const pads = el('div', 'pads'); let press = null; COLORS.forEach((c, i) => { const b = button(c, () => press?.(i), 'pad p' + i); pads.append(b); }); box.append(pads); const light = async (i, ms) => { pads.children[i].classList.add('lit'); guru.dataset.glow = i; await W(ms); pads.children[i].classList.remove('lit'); delete guru.dataset.glow; }; keys = e => { if (/^[1-4]$/.test(e.key)) press?.(+e.key - 1); };
      for (let n = 0; n < deck.length; n++) {
        api.say(n ? `Watch: ${n + 1} colours.` : 'Watch the flower, then repeat.', 'calm'); pads.classList.add('wait'); await W(650); for (let i = 0; i <= n; i++) { if (!on()) return; await light(deck[i], Math.max(230, 520 - n * 22)); await W(110); }
        if (!on()) return; pads.classList.remove('wait'); api.say('Now you.', 'calm'); const t0 = performance.now(), mine = []; const ok = await new Promise(done => { press = i => { mine.push(i); light(i, 150); if (i !== deck[mine.length - 1]) done(false); else if (mine.length === n + 1) done(true); }; const t = setInterval(() => { if (!on() || performance.now() - t0 > 6000 + n * 1500) { clearInterval(t); done(false); } }, 200); }); press = null; if (!on()) return; answers.push([mine, Math.round(performance.now() - t0)]); if (!ok) { api.say('The flower is laughing.', 'shock'); await W(1100); if (on()) end(); return; } score += 10 + n * 2; info.textContent = `${score} points`; guru.dataset.face = 'happy'; await W(380);
      } end();
    }
    async function end() {
      keys = null; const mine = count(id, r.seed, answers).score, best = store.get('best-' + id, 0), record = mine > best; if (record) store.set('best-' + id, mine); const body = { round: r.round, answers }, save = el('div', 'saved'), [name, joke] = rank(mine), p = [total(mine, name, record ? 'A new personal best' : `Your best is ${best}`, 'cash'), el('p', 'joke', joke), save];
      const place = async () => { save.replaceChildren(el('p', '', 'Counting again on my side.')); const s = await post('/api/score', body); save.replaceChildren(el('p', 'place', s.error || (s.guest ? 'Counted.' : `Place ${s.place} in the world this week.${s.streak > 1 ? ` ${s.streak} days in a row.` : ''}`))); document.dispatchEvent(new Event('world')); };
      if (offline) save.append(el('p', 'miss', 'You are offline, so this score stays on your device.')); else if (who()) place(); else { WAITING.round = body; save.append(signIn('Save this score and play for your country:', () => { WAITING.round = null; place(); })); }
      if (missed.length) p.push(title('Remember these'), list(missed, 'picks', c => { const li = el('li'); li.append(el('h3', 'story', c.q), el('p', '', c.o ? `${c.o[c.right]}. ${c.why.startsWith('It means') ? '' : c.why}` : `${g.two[c.right]}. ${c.why}`)); return li; }));
      const a = el('div', 'acts'); a.append(button('Play again', () => { api.form(); play(id); }, 'go'), button('Another game', () => { api.form(); lobby(); }), copyButton('Challenge a colleague', `I have ${mine} points in “${g.name}” with Baba G. Can you beat me? https://aibabag.com/games/`)); p.push(a); api.show(p, mine >= 120 ? 'happy' : 'calm', record ? 'A new best score. I am proud.' : 'The tea is finished.');
    }
  }
}
export { flag };
