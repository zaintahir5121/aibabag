import { button, copyButton, el, hide, show, store } from './shared.js';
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
export default function (api) {
  const text = api.get('#text'), go = api.get('.go'), tabs = [...api.panel.querySelectorAll('[data-job]')], tones = api.get('.tones'); let job = 'email';
  const pick = k => { job = JOBS[k] ? k : 'email'; const j = JOBS[job]; tabs.forEach(b => b.setAttribute('aria-pressed', b.dataset.job === job)); api.get('.label').textContent = j.label; go.textContent = j.go; text.placeholder = j.hint; tones.hidden = !j.tones; api.say(j.hello, 'calm'); store.set('job', job); };
  tabs.forEach(b => { b.onclick = () => { if (!go.disabled) pick(b.dataset.job); }; }); api.get('.example').onclick = () => { text.value = JOBS[job].sample; text.focus({ preventScroll: true }); };
  text.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) api.get('form').requestSubmit(); }); pick(store.get('job', 'email'));
  api.get('form').addEventListener('submit', async e => { e.preventDefault(); if (go.disabled) return; if (text.value.trim().length < 10) { api.say('I am old, not a mind reader. Write a little more.', 'shock'); text.focus(); return; } const safe = hide(text.value.trim()), r = await api.ask('/api/work', { kind: job, text: safe.text, tone: api.get('[name=tone]:checked').value, lang: api.get('.lang').value }, WAIT, go); if (r) render(show(r, safe.map), safe.map.length); });
  function render(r, hidden) {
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
    const acts = el('div', 'acts'); acts.append(copyButton('Copy it', copy), button('Change my text', api.form), button('Something new', api.restart)); parts.push(acts); if (hidden) parts.push(el('p', 'miss', `${hidden} private ${hidden === 1 ? 'detail' : 'details'} stayed in your browser.`));
    api.show(parts, r.serious ? 'calm' : r.anger >= 7 ? 'shock' : 'happy', r.serious ? 'No jokes for this one. I kept it simple. Take care of yourself first.' : r.remark || 'Here. Much better.');
  }
}
