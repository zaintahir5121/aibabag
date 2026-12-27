import { hide, show } from './hide.js';
const $ = id => document.getElementById(id), guru = $('guru'), form = $('form'), cv = $('cv'), go = $('go'), out = $('out'), speech = $('speech'), hero = $('ask'), HELLO = speech.textContent, MAX = 9000;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const face = f => { guru.dataset.face = f; }, tell = (t, f = 'calm') => { speech.textContent = t; face(f); };
const LINK = /https?:\/\/\S+|\b(?:www\.)?linkedin\.com\/\S*/gi;

/** Reads the text of a PDF inside the browser. The file itself is never sent. */
async function pdfText(file) {
  const lib = await import('./vendor/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.mjs';
  const task = lib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }), doc = await task.promise; let t = '';
  for (let i = 1; i <= Math.min(doc.numPages, 12); i++) { const c = await (await doc.getPage(i)).getTextContent(); t += c.items.map(x => (x.str ?? '') + (x.hasEOL ? '\n' : '')).join('') + '\n'; }
  await task.destroy(); return t.replace(/^\s*Page \d+ of \d+\s*$/gm, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}
async function take(file) {
  if (!file) return; if (file.size > 8e6) return tell('This file is too heavy for my old back. Use one under 8 MB.', 'shock');
  tell('Let me put on my glasses.', 'think');
  try { const t = /\.pdf$/i.test(file.name) || file.type === 'application/pdf' ? await pdfText(file) : await file.text(); if (t.length < 200) return tell('I see a picture, but no words. Copy the text of your CV and paste it.', 'shock'); cv.value = t; $('fname').textContent = file.name; tell('I can read it. Now press the yellow button.', 'happy'); }
  catch (e) { console.warn(e); tell('I cannot open this file. Copy the text and paste it here.', 'shock'); }
}
$('file').onchange = e => { take(e.target.files[0]); e.target.value = ''; };
for (const n of ['dragover', 'dragleave', 'drop']) guru.addEventListener(n, e => { if (form.hidden) return; e.preventDefault(); $('drop').classList.toggle('over', n === 'dragover'); if (n === 'drop') take(e.dataTransfer.files[0]); });

const copyButton = (text, value) => { const b = el('button', 'btn', text); b.type = 'button'; b.onclick = async () => { try { await navigator.clipboard.writeText(value); b.textContent = 'Copied'; } catch { b.textContent = 'Select it and copy'; } setTimeout(() => { b.textContent = text; }, 2000); }; return b; };
const h = t => el('h2', '', t), box = (t, label) => { const d = el('div', 'prompt'); d.append(el('p', '', t), copyButton(label, t)); return d; };
function report(r) {
  const p = [], add = (title, ...n) => p.push(h(title), ...n), ul = (items, c, f) => { const u = el('ul', c); items.forEach((x, i) => u.append(f(x, i))); return u; };
  const total = el('div', 'total'), lab = el('span', '', r.level); lab.append(el('small', '', 'out of 100, for the profile')); total.append(el('b', '', r.score), lab); p.push(total);
  if (r.remark) p.push(el('p', 'joke', r.remark)); p.push(el('p', 'advice-text', r.hello));
  add('Where the points come from', ul(r.parts, 'bars', x => { const li = el('li'), d = el('div'), i = el('i'); d.append(el('span', '', x.name), el('span', '', `${x.got} of ${x.max}`)); i.style.setProperty('--n', x.got / x.max * 100); li.append(d, i, el('p', '', x.why)); return li; }));
  if (r.strengths.length) add('What is already good', ul(r.strengths, 'dots', x => el('li', '', x)));
  add('Jobs that fit you', ul(r.jobs, 'picks', (x, i) => { const li = el('li', i ? '' : 'first'), t = el('h3', '', x.title); t.append(el('span', 'price plan', `${x.fit}% fit`)); li.append(t, el('p', '', x.why)); if (x.missing.length) li.append(el('p', 'miss', `Still missing: ${x.missing.join(', ')}`)); return li; }));
  if (r.countries.length) add('Countries to look at', ul(r.countries, 'picks', x => { const li = el('li'); li.append(el('h3', '', x.name), el('p', '', x.why)); return li; }), el('p', 'miss', 'Visa rules change. Check the official immigration site of the country before you plan.'));
  if (r.add.length) add('Add these to your CV now', el('p', '', 'You already have these skills. Your profile proves it, but it does not say it.'), ul(r.add, 'picks', x => { const li = el('li'); li.append(el('h3', 'story', x.skill), el('p', 'quote', `Because you wrote: “${x.proof}”`)); return li; }));
  if (r.learn.length) add('Learn these next', el('p', '', 'Learn them first, then add them. Never the other way round.'), ul(r.learn, 'picks', x => { const li = el('li'), t = el('p', '', x.why); li.append(el('h3', 'story', x.skill), t); if (x.where) { const a = el('a', '', x.where.name); a.href = `/tools/${x.where.id}/`; t.append(' Begin at ', a, '.'); } return li; }));
  if (r.headline) add('A better headline', box(r.headline, 'Copy the headline')); if (r.about) add('A better summary', box(r.about, 'Copy the summary'), el('p', 'miss', 'Read it slowly. Every sentence must be true, because it is your name on the CV.'));
  if (r.fixes.length) { add('Lines to make stronger'); r.fixes.forEach(x => { const d = el('div', 'fix'); d.append(el('p', 'was', x.before), el('p', 'now', x.after)); p.push(d); }); p.push(el('p', 'miss', 'Fill in each [number] with a true one. If you do not know it, leave it out.')); }
  if (r.plan.length) { const ol = el('ol', 'steps'); r.plan.forEach(x => ol.append(el('li', '', x))); add('Your next four weeks', ol); }
  if (r.half) p.push(el('p', 'advice-text', 'My hand got tired before I could write the better words for your CV. Press “Check again” in a minute.'));
  const text = [`Baba G career report: ${r.score} of 100 (${r.level})`, '', r.hello, '', ...r.parts.map(x => `${x.name}: ${x.got} of ${x.max}. ${x.why}`), '', 'JOBS', ...r.jobs.map(x => `- ${x.title} (${x.fit}% fit): ${x.why}${x.missing.length ? ` Missing: ${x.missing.join(', ')}` : ''}`), '', 'COUNTRIES', ...r.countries.map(x => `- ${x.name}: ${x.why}`), '', 'ADD NOW', ...r.add.map(x => `- ${x.skill}`), '', 'LEARN', ...r.learn.map(x => `- ${x.skill}: ${x.why}`), '', 'HEADLINE', r.headline, '', 'SUMMARY', r.about, '', 'STRONGER LINES', ...r.fixes.map(x => `- ${x.after}`), '', 'FOUR WEEKS', ...r.plan.map((x, i) => `${i + 1}. ${x}`), '', 'https://aibabag.com/career/'].join('\n');
  const acts = el('div', 'acts'), pr = el('button', 'go', 'Save as PDF'), again = el('button', 'btn', 'Check again'); pr.type = again.type = 'button'; pr.onclick = () => print(); again.onclick = () => { out.hidden = true; form.hidden = false; hero.classList.remove('on'); tell(HELLO); hero.scrollIntoView({ block: 'start', behavior: 'instant' }); };
  acts.append(pr, copyButton('Copy the report', text), again); p.push(acts); out.replaceChildren(...p); form.hidden = true; out.hidden = false; hero.classList.add('on'); face('happy'); out.focus({ preventScroll: true }); (innerWidth < 900 ? out : guru).scrollIntoView({ block: 'start', behavior: 'instant' });
}
const WAIT = ['I am reading every line. Even the small ones.', 'Interesting. Very interesting.', 'My beard is counting your points.', 'Looking at the map of the world.', 'Writing your report by hand.', 'Good work takes a moment.']; let busy = false;
form.addEventListener('submit', async e => {
  e.preventDefault(); if (busy) return; const raw = cv.value.trim(), rest = raw.replace(LINK, '').trim();
  if (rest.length < 200) { tell(LINK.test(raw) ? 'LinkedIn does not open its door to me with only a link. Save your profile as PDF and choose the file.' : 'I need a little more. Paste your experience, education and skills.', 'shock'); LINK.lastIndex = 0; return; }
  busy = true; go.disabled = true; let i = 0; tell(WAIT[0], 'think'); const t = setInterval(() => { speech.textContent = WAIT[++i % WAIT.length]; }, 3400), safe = hide(rest); let r;
  try { const x = await fetch('/api/career', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: safe.text.slice(0, MAX), wish: $('wish').value }) }); r = await x.json(); } catch { r = { error: 'I cannot hear you. Check the internet and try again.' }; }
  clearInterval(t); busy = false; go.disabled = false; if (r.error) return tell(r.error, 'shock'); report(show(r, safe.map));
});
