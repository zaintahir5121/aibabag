import { button, copyButton, el, list, store, title, total } from './shared.js';
import { CARDS, LIVES, points, rank, speed } from './game-data.js';
export default function (api) {
  const card = api.get('.gcard'), text = api.get('.gtext'), bar = api.get('.gbar'), info = api.get('.ginfo'), lives = api.get('.glives'), yes = api.get('.gyes'), no = api.get('.gno'), go = api.get('.go'), play = api.get('.gplay'), intro = api.get('.gintro');
  let deck, n, score, streak, left, best = store.get('game', 0), missed, open = false, until = 0, lock = false; api.get('.gbest').textContent = best ? `Your best: ${best}` : '';
  const shuffle = a => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const tea = () => { lives.setAttribute('aria-label', `${left} cups of tea left`); [...lives.children].forEach((c, i) => c.classList.toggle('gone', i >= left)); }, head = () => { info.textContent = `${score} points${streak > 2 ? `, ${streak} in a row` : ''}`; };
  function next() { if (!api.alive()) return; if (!left || n >= deck.length) return end(); lock = false; text.textContent = deck[n][0]; card.className = 'gcard in'; const ms = speed(n); until = performance.now() + ms; bar.getAnimations().forEach(a => a.cancel()); bar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, fill: 'forwards' }); requestAnimationFrame(watch); }
  function watch() { if (!api.alive() || !open || lock) return; if (document.hidden) { until += 16; } else if (performance.now() > until) return choose(null); requestAnimationFrame(watch); }
  function choose(v) {
    if (!open || lock) return; lock = true; const c = deck[n++], ok = v !== null && v === !!c[1]; bar.getAnimations().forEach(a => a.pause());
    if (ok) { streak++; score += points(streak); api.say(streak % 5 === 0 ? `${streak} in a row. Who are you?` : c[2], 'happy'); } else { streak = 0; left--; missed.push(c); api.say(v === null ? `Too slow. ${c[2]}` : c[2], 'shock'); } card.className = 'gcard ' + (v === false ? 'left' : 'right') + (ok ? ' ok' : ' bad'); head(); tea(); setTimeout(next, ok ? 620 : 1700);
  }
  function begin() { deck = shuffle(CARDS); n = score = streak = 0; left = LIVES; missed = []; open = true; intro.hidden = true; play.hidden = false; head(); tea(); api.say('Fast now. Is it safe for a public AI?', 'calm'); next(); }
  function end() {
    open = false; const record = score > best; if (record) { best = score; store.set('game', score); } const [name, joke] = rank(score), p = [total(score, name, record ? 'A new best score' : `Your best is ${best}`, 'cash'), el('p', 'joke', joke)];
    if (missed.length) p.push(title('Remember these'), list(missed, 'picks', c => { const li = el('li'); li.append(el('h3', 'story', c[0]), el('p', '', `${c[1] ? 'This one is fine.' : 'Stop.'} ${c[2]}`)); return li; })); else p.push(el('p', 'advice-text', 'No mistakes. Your company can sleep well.'));
    const a = el('div', 'acts'); a.append(button('Play again', api.restart, 'go'), copyButton('Challenge a colleague', `I have ${score} points in “Paste or stop?” with Baba G. Can you keep the company secrets better? https://aibabag.com/#game`)); p.push(a); api.show(p, score >= 120 ? 'happy' : 'shock', 'The tea is finished.');
  }
  go.onclick = begin; yes.onclick = () => choose(true); no.onclick = () => choose(false);
  const key = e => { if (!api.alive()) return removeEventListener('keydown', key); if (!open || e.target.closest?.('input,textarea')) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); choose(e.key === 'ArrowRight'); } }; addEventListener('keydown', key);
  let x0 = null; card.addEventListener('pointerdown', e => { x0 = e.clientX; }); card.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 45) choose(e.clientX > x0); x0 = null; });
}
