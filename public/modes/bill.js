import { button, copyButton, el, total } from './shared.js';
import { checkBill, verdict } from '/bill-logic.js';
const DO = { cancel: 'Cancel', pause: 'Pause', double: 'Double', keep: 'Keep' };
export default function (api) {
  const rows = api.get('.rows'), form = api.get('form'), cur = api.get('.cur'), first = rows.firstElementChild.cloneNode(true), fmt = n => `${cur.value}${n.toLocaleString('en', { maximumFractionDigits: n < 10 ? 2 : 0 })}`;
  function wire(r) { const s = r.querySelector('.tool'), o = r.querySelector('.own'); s.onchange = () => { o.hidden = s.value !== 'other'; if (!o.hidden) o.focus(); }; r.querySelector('.drop').onclick = () => { if (rows.children.length > 1) r.remove(); else { s.value = ''; r.querySelector('.cost').value = ''; o.hidden = true; } }; return r; }
  const add = (id, price, use) => { const r = wire(first.cloneNode(true)); if (id) { r.querySelector('.tool').value = id; r.querySelector('.cost').value = price; r.querySelector('.use').value = use; } rows.append(r); return r; };
  wire(rows.firstElementChild); api.get('.more-rows').onclick = () => { if (rows.children.length < 25) add().querySelector('.tool').focus(); };
  api.get('.example').onclick = () => { rows.replaceChildren(); add('chatgpt', 20, 'daily'); add('claude', 20, 'weekly'); add('cursor', 20, 'daily'); add('midjourney', 10, 'rare'); add('gamma', 10, 'never'); form.requestSubmit(); };
  const read = () => [...rows.children].map(r => { const s = r.querySelector('.tool'), o = s.selectedOptions[0]; return { name: s.value === 'other' ? r.querySelector('.own').value.trim() || 'Another tool' : o.textContent, group: o.dataset.group, price: s.value ? r.querySelector('.cost').value : 0, use: r.querySelector('.use').value }; });
  form.addEventListener('submit', e => {
    e.preventDefault(); const b = checkBill(read()); if (!b.list.length) { api.say('Choose a tool and write what you pay each month.', 'shock'); return; }
    const save = b.sure + b.maybe, p = [];
    p.push(total(fmt(save || b.year), save ? 'you can save in a year' : 'is what you pay in a year', `You pay ${fmt(b.month)} a month, ${fmt(b.year)} a year`, 'cash'));
    if (b.maybe) p.push(el('p', '', `${b.sure ? `${fmt(b.sure)} is money for tools you hardly open. ` : ''}${fmt(b.maybe)} depends on you: can one tool do both jobs?`));
    const ul = el('ul', 'receipt'); for (const i of [...b.list].sort((x, y) => 'cpdk'.indexOf(x.do[0]) - 'cpdk'.indexOf(y.do[0]) || y.price - x.price)) { const li = el('li', i.do), h = el('h3', 'story', i.name); h.append(el('span', 'price', DO[i.do])); li.append(h, el('p', '', i.why), el('p', 'miss', `${fmt(i.price)} a month${i.each ? `, about ${fmt(i.each)} each time you use it` : ''}`)); ul.append(li); } p.push(ul);
    p.push(el('p', 'miss', 'Before you cancel, download your chats and files. Some tools delete them.'));
    const acts = el('div', 'acts'); acts.append(button('Change my list', api.form, 'go'), copyButton('Copy the result', [`My AI bill: ${fmt(b.month)} a month, ${fmt(b.year)} a year`, save ? `Baba G says I can save ${fmt(save)} a year` : verdict(b), ...b.list.map(i => `- ${i.name}: ${DO[i.do].toLowerCase()}`), 'https://aibabag.com/bill/'].join('\n'))); p.push(acts);
    if (b.list.some(i => i.group === 'code')) { const l = el('p'), a = el('a', '', 'See what coding costs without a subscription'); a.href = '/bill/#coding'; l.append(a); p.push(l); }
    api.show(p, save / b.year > .3 ? 'shock' : 'happy', verdict(b));
  });
}
