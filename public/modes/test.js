import { bars, button, copyButton, el, store, title, total } from './shared.js';
import { deal, grade, result } from './quiz-data.js';
export default function (api) {
  const best = store.get('test', null); if (best !== null) api.get('.last').textContent = `Your last score: ${best} of 100`;
  api.get('.go').onclick = () => { const quiz = deal(), done = []; api.wide(); ask();
    function ask() {
      const i = done.length, x = quiz[i], box = el('div', 'quiz'), opts = el('div', 'opts4'), after = el('div', 'after'); after.setAttribute('role', 'status'); api.say(x.q, 'calm'); box.append(el('p', 'step', `Question ${i + 1} of ${quiz.length}`));
      x.options.forEach((t, k) => opts.append(button(t, () => { const ok = k === x.right; done.push({ ...x, ok }); [...opts.children].forEach((b, n) => { b.disabled = true; if (n === x.right) b.classList.add('yes'); else if (n === k) b.classList.add('no'); }); api.face(ok ? 'happy' : 'shock'); const next = button(done.length === quiz.length ? 'Show my score' : 'Next question', () => done.length === quiz.length ? end() : ask(), 'go'); after.append(el('h3', '', ok ? 'Right.' : 'Not this one.'), el('p', '', x.why), next); next.focus({ preventScroll: true }); after.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 'opt')));
      box.append(opts, after); api.panel.replaceChildren(box); if (i) api.top();
    }
    function end() {
      const r = result(done), [name, joke] = grade(r.score); store.set('test', r.score); const p = [total(r.score, name, 'out of 100, for AI at work'), el('p', 'joke', joke), title('Your five skills'), bars(r.areas)];
      if (r.weak.length) { const ul = el('ul', 'picks'); r.weak.forEach(a => { const li = el('li'), l = el('a', '', a.name), h = el('h3', 'story'); l.href = a.link; h.append(l); li.append(h, el('p', '', 'A lesson of two minutes. Then try again.')); ul.append(li); }); p.push(title('Learn this next'), ul); } else p.push(el('p', 'advice-text', 'Everything right. Now help a colleague who is afraid of AI. That is the real test.'));
      const a = el('div', 'acts'); a.append(button('Try ten new questions', api.restart, 'go'), copyButton('Copy my result', `My AI skills at work: ${r.score} of 100 (${name}).\n${r.areas.map(x => `${x.name}: ${x.got} of ${x.max}`).join('\n')}\nTest yourself: https://aibabag.com/test/`)); const m = el('p', 'miss', 'The questions are written by a person, and the score is counted by a program, not by an AI.'); p.push(a, m); api.show(p, r.score >= 50 ? 'happy' : 'calm', 'I have counted.');
    } };
}
