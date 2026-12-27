import { bars, button, copyButton, el, hide, list, show, title, total } from './shared.js';
const MAX = 9000, LINK = /https?:\/\/\S+|\b(?:www\.)?linkedin\.com\/\S*/gi, WAIT = ['I am reading every line. Even the small ones.', 'Interesting. Very interesting.', 'My beard is counting your points.', 'Looking at the map of the world.', 'Writing your report by hand.', 'Good work takes a moment.'];
const box = (t, label) => { const d = el('div', 'prompt'); d.append(el('p', '', t), copyButton(label, t)); return d; };
/** Reads the text of a PDF inside the browser. The file itself is never sent. */
async function pdfText(file) {
  const lib = await import('/vendor/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.mjs';
  const task = lib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }), doc = await task.promise; let t = '';
  for (let i = 1; i <= Math.min(doc.numPages, 12); i++) { const c = await (await doc.getPage(i)).getTextContent(); t += c.items.map(x => (x.str ?? '') + (x.hasEOL ? '\n' : '')).join('') + '\n'; }
  await task.destroy(); return t.replace(/^\s*Page \d+ of \d+\s*$/gm, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}
export default function (api) {
  const cv = api.get('#cv'), go = api.get('.go'), drop = api.get('.file'), name = api.get('.fname'), file = api.get('[type=file]');
  async function take(f) {
    if (!f) return; if (f.size > 8e6) return api.say('This file is too heavy for my old back. Use one under 8 MB.', 'shock'); api.say('Let me put on my glasses.', 'think');
    try { const t = /\.pdf$/i.test(f.name) || f.type === 'application/pdf' ? await pdfText(f) : await f.text(); if (t.length < 200) return api.say('I see a picture, but no words. Copy the text of your CV and paste it.', 'shock'); cv.value = t; name.textContent = f.name; api.say('I can read it. Now press the yellow button.', 'happy'); } catch (e) { console.warn(e); api.say('I cannot open this file. Copy the text and paste it here.', 'shock'); }
  }
  file.onchange = e => { take(e.target.files[0]); e.target.value = ''; }; for (const n of ['dragover', 'dragleave', 'drop']) api.panel.firstElementChild.addEventListener(n, e => { e.preventDefault(); drop.classList.toggle('over', n === 'dragover'); if (n === 'drop') take(e.dataTransfer.files[0]); });
  api.get('form').addEventListener('submit', async e => {
    e.preventDefault(); if (go.disabled) return; const raw = cv.value.trim(), rest = raw.replace(LINK, '').trim(); if (rest.length < 200) { api.say(rest.length < raw.length ? 'LinkedIn does not open its door to me with only a link. Save your profile as PDF and choose the file.' : 'I need a little more. Paste your experience, education and skills.', 'shock'); return; }
    const safe = hide(rest), r = await api.ask('/api/career', { text: safe.text.slice(0, MAX), wish: api.get('#wish').value }, WAIT, go); if (r) report(show(r, safe.map));
  });
  function report(r) {
    const p = [], add = (t, ...n) => p.push(title(t), ...n), ul = list;
    p.push(total(r.score, r.level, 'out of 100, for the profile'));
    p.push(el('p', 'advice-text', r.hello));
    add('Where the points come from', bars(r.parts));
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
    const acts = el('div', 'acts'); acts.append(button('Save as PDF', () => print(), 'go'), button('Practise the interview', () => { location.hash = 'interview'; }), copyButton('Copy the report', text), button('Check again', api.form)); p.push(acts); api.show(p, 'happy', r.remark || 'I have read all of it.');
  }
}
