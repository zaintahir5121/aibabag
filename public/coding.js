import { compare } from './bill-logic.js';
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const usd = n => n < .005 ? 'less than $0.01' : `$${n.toLocaleString('en', { minimumFractionDigits: n < 10 ? 2 : 0, maximumFractionDigits: n < 10 ? 2 : 0 })}`;
/* coding: subscription or pay for use */
let models = []; const list = $('models'), PRE = { light: [5, 2, 0], normal: [10, 8, 1], heavy: [15, 15, 6] };
function coding() {
  if (!models.length) return; const r = compare(models, { ask: $('n-ask').value, change: $('n-change').value, job: $('n-job').value }, $('pay').value), max = Math.max(...r.rows.map(x => x.month), r.pay, .01);
  $('answer').textContent = !r.rows.some(x => x.month) ? 'Write how much you code with AI.' : !r.pay ? 'Write what you pay now, and I will compare.' : r.cheaper === 0 ? 'Keep your subscription. For your work it is cheaper than every model here.' : r.cheaper === r.rows.length ? 'Paying for use is cheaper for you with every model here.' : `Paying for use is cheaper with ${r.cheaper} of ${r.rows.length} models. For the others, your subscription is the better deal.`;
  list.replaceChildren(...r.rows.map(x => { const li = el('li', r.pay && x.month < r.pay ? 'win' : ''), d = el('div'), i = el('i'); d.append(el('span', '', x.name), el('b', '', usd(x.month))); i.style.setProperty('--n', Math.max(.6, x.month / max * 100)); li.append(d, i); return li; }));
}
document.querySelectorAll('[data-pre]').forEach(b => { b.onclick = () => { [$('n-ask').value, $('n-change').value, $('n-job').value] = PRE[b.dataset.pre]; document.querySelectorAll('[data-pre]').forEach(x => x.setAttribute('aria-pressed', x === b)); coding(); }; });
for (const id of ['n-ask', 'n-change', 'n-job', 'pay']) $(id).addEventListener('input', () => { if (id !== 'pay') document.querySelectorAll('[data-pre]').forEach(x => x.setAttribute('aria-pressed', false)); coding(); });
(async () => { try { const r = await (await fetch('/api/prices')).json(); models = r.models; if (!models.length) throw 0; $('when').textContent = `Prices from OpenRouter, ${r.when}.`; coding(); } catch { $('answer').textContent = 'The price list has not arrived yet. Please come back in a few hours.'; } })();
