import { hide, show } from './hide.js';
import { DAYS } from './daily-office.js';
const $ = id => document.getElementById(id), judge = $('judge'), speech = $('speech'), out = $('out'), text = $('text'), go = $('go');
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const face = f => { judge.dataset.face = f; };

const JOBS = {
  email: { label: 'What you want to say', go: 'Calm it down', hint: 'Write it as angry as you like. Nobody will see this one.', tones: true, hello: 'Tell me what you want to send. I will tell you what you should send.',
    sample: 'Hi Daniel,\n\nThis is the THIRD time I am asking for the sales report. Do you even read your emails?? Because of you I looked stupid in front of the client yesterday. If I don\'t have it by Thursday 2pm I am going straight to your manager.\n\nMaya' },
  notes: { label: 'Your messy notes', go: 'Find the tasks', hint: 'Paste notes or a transcript. Any order, any spelling.', hello: 'Give me the notes. I will find who promised what.',
    sample: 'mon meeting website\n- launch moved to 15 march, everyone ok\n- sara will ask legal about the cookie text before fri\n- photos?? nobody knows who has them\n- ben: fix the slow contact page, next week\n- maybe a video, discuss later\n- raj sends new prices to sara by wed' },
  explain: { label: 'The message nobody understands', go: 'Explain it simply', hint: 'Paste a policy, a long email or a strange announcement.', hello: 'Show me the long message. I have read worse ones.',
    sample: 'Dear colleagues, further to the harmonisation of our expense framework, all reimbursement submissions pertaining to the current cycle must be lodged via the new portal no later than 28 February. Submissions lacking itemised receipts will be returned unprocessed. Mileage claims are temporarily exempt and should continue to be routed through your line manager until further notice.' },
  no: { label: 'What they want from you', go: 'Say no for me', hint: 'Paste the request. He will be polite, so that you do not have to be.', tones: true, hello: 'Who wants what from you now? I will close the door softly.',
    sample: 'Hey! Quick one, could you also take over the newsletter this month? It should not take long, and you are so good at writing. We need it by Friday. Thanks a million!!' },
};
const WAIT = ['Reading it with one eye closed.', 'Counting the exclamation marks.', 'Making tea first. One moment.', 'Asking my beard for advice.', 'I had a boss like this in 1984.'];
let job = 'email', busy = false;

function pick(k) {
  job = k; const j = JOBS[k];
  document.querySelectorAll('[data-job]').forEach(b => b.setAttribute('aria-selected', b.dataset.job === k));
  $('label').textContent = j.label; go.textContent = j.go; text.placeholder = j.hint; $('tones').hidden = !j.tones;
  out.replaceChildren(); speech.textContent = j.hello; face('calm');
  try { localStorage.setItem('babag-job', k); } catch { /* private mode */ }
}
document.querySelectorAll('[data-job]').forEach(b => b.addEventListener('click', () => { if (!busy) pick(b.dataset.job); }));
document.querySelector('.jobs').addEventListener('keydown', e => { const k = Object.keys(JOBS), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d || busy) return; const n = k[(k.indexOf(job) + d + k.length) % k.length]; pick(n); document.querySelector(`[data-job=${n}]`).focus(); });
$('example').onclick = () => { text.value = JOBS[job].sample; text.focus({ preventScroll: true }); face('shock'); setTimeout(() => { if (!busy) face('calm'); }, 1000); };
text.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('form').requestSubmit(); });

$('form').addEventListener('submit', async e => {
  e.preventDefault(); if (busy) return;
  if (text.value.trim().length < 10) { speech.textContent = 'I am old, not a mind reader. Write a little more.'; face('angry'); text.focus(); return; }
  busy = true; go.disabled = true; out.replaceChildren(); face('think');
  let i = Math.floor(Math.random() * WAIT.length); speech.textContent = WAIT[i]; const timer = setInterval(() => { speech.textContent = WAIT[++i % WAIT.length]; }, 2600);
  if (innerWidth <= 900) judge.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const safe = hide(text.value.trim()); let r;
  try { const x = await fetch('/api/work', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: job, text: safe.text, tone: document.querySelector('[name=tone]:checked').value, lang: $('lang').value }) }); r = await x.json(); } catch { r = { error: 'I cannot hear you. Check the internet and try again.' }; }
  clearInterval(timer); busy = false; go.disabled = false;
  if (r.error) { speech.textContent = r.error; face('shock'); return; }
  render(show(r, safe.map), safe.map.length);
});

function render(r, hidden) {
  speech.textContent = r.serious ? 'No jokes for this one. I kept it simple. Take care of yourself first.' : r.remark || 'Here. Much better.'; face(r.serious ? 'calm' : r.anger >= 7 ? 'shock' : 'happy');
  const parts = []; let copy = '';
  const paper = (h, node) => { const d = el('div', 'paper'); if (h) d.append(el('h3', '', h)); d.append(node); parts.push(d); };
  const ul = (items, f) => { const u = el('ul'); items.forEach(x => { const li = el('li'); f(li, x); u.append(li); }); return u; };
  const plain = (li, x) => li.append(x);
  if (r.reply) {
    if (r.anger != null) { const h = el('p', 'heat', `Your anger: ${r.anger} out of 10`), i = el('i'); i.style.setProperty('--n', r.anger); h.append(i); parts.push(h); }
    paper(r.subject, el('p', 'reply', r.reply)); copy = r.reply;
  } else if (r.tasks) {
    if (r.tasks.length) paper('Who does what', ul(r.tasks, (li, t) => li.append(el('b', '', t.what), el('small', '', [t.who || 'No name yet', t.when || 'no date yet'].join(', ')))));
    if (r.decisions.length) paper('Decided', ul(r.decisions, plain)); if (r.questions.length) paper('Still open', ul(r.questions, plain));
    copy = [r.tasks.length && 'Tasks\n' + r.tasks.map(t => `- ${t.what} (${t.who || 'no name yet'}, ${t.when || 'no date yet'})`).join('\n'), r.decisions.length && 'Decided\n' + r.decisions.map(x => '- ' + x).join('\n'), r.questions.length && 'Still open\n' + r.questions.map(x => '- ' + x).join('\n')].filter(Boolean).join('\n\n');
  } else {
    paper('What it says', el('p', '', r.plain)); if (r.todo.length) paper('What you must do' + (r.by ? ` by ${r.by}` : ''), ul(r.todo, plain)); if (r.careful) paper('Easy to miss', el('p', '', r.careful));
    copy = [r.plain, ...r.todo.map(x => '- ' + x), r.careful].filter(Boolean).join('\n');
  }
  const b = el('button', 'go', 'Copy it'); b.type = 'button'; b.onclick = async () => { try { await navigator.clipboard.writeText(copy); b.textContent = 'Copied'; } catch { b.textContent = 'Select it and copy'; } setTimeout(() => { b.textContent = 'Copy it'; }, 2000); };
  const acts = el('div', 'acts'); acts.append(b); if (hidden) acts.append(el('small', '', `${hidden} private ${hidden === 1 ? 'detail' : 'details'} stayed in your browser`)); parts.push(acts);
  out.replaceChildren(...parts); out.focus({ preventScroll: true });
  if (innerWidth <= 900) requestAnimationFrame(() => scrollTo({ top: judge.getBoundingClientRect().top + scrollY - 8, behavior: 'instant' }));
}

/* the daily question */
const d0 = new Date(), today = Math.floor(Date.UTC(d0.getFullYear(), d0.getMonth(), d0.getDate()) / 864e5), item = DAYS[Math.max(0, today - 20814) % DAYS.length];
let save = { streak: 0, last: 0, pick: -1 }; try { save = { ...save, ...JSON.parse(localStorage.getItem('babag-day') || '{}') }; } catch { /* private mode */ }
const days = () => save.last >= today - 1 ? save.streak : 0;
function daily(p, fresh) {
  [...$('choices').children].forEach((b, i) => { b.disabled = true; if (i === item.right) b.classList.add('yes'); else if (i === p) b.classList.add('no'); });
  $('learn').replaceChildren(el('h3', '', item.joke), el('p', '', item.learn)); $('learn').hidden = false; if (fresh) $('learn').focus({ preventScroll: true });
}
const showStreak = () => { const s = days(); $('streak').textContent = s ? `${s} ${s === 1 ? 'day' : 'days'} in a row. ${save.last === today ? 'A new question comes tomorrow.' : 'Answer today to keep it.'}` : 'One question a day. One minute. One thing you can use at work.'; };
$('q').textContent = item.q;
item.a.forEach((t, i) => { const b = el('button', '', t); b.type = 'button'; b.onclick = () => { save = { streak: days() + 1, last: today, pick: i }; try { localStorage.setItem('babag-day', JSON.stringify(save)); } catch { /* private mode */ } daily(i, true); showStreak(); }; $('choices').append(b); });
if (save.last === today) daily(save.pick, false);
showStreak();
let first = 'email'; try { first = localStorage.getItem('babag-job') || first; } catch { /* private mode */ }
pick(JOBS[first] ? first : 'email');
