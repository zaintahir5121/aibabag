import { button, copyButton, el, hide, list, show, title, total } from './shared.js';
const VOICE = { en: 'en-US', ms: 'ms-MY', ur: 'ur-PK', hi: 'hi-IN', ar: 'ar-SA', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', pt: 'pt-BR', id: 'id-ID', zh: 'zh-CN' };
export default function (api) {
  const form = api.get('form'), go = api.get('.go'), hidden = []; let set;
  const safe = t => { const h = hide(t); h.map.forEach(m => { if (!hidden.some(x => x[0] === m[0])) hidden.push(m); }); return h.text; };
  const quiet = () => { try { speechSynthesis.cancel(); } catch { /* no voice */ } delete document.getElementById('guru').dataset.talk; };
  const speak = t => { quiet(); const u = new SpeechSynthesisUtterance(t); u.lang = VOICE[set.lang]; u.rate = .95; const g = document.getElementById('guru'); u.onstart = () => { if (api.alive()) g.dataset.talk = '1'; }; u.onend = u.onerror = () => { delete g.dataset.talk; }; speechSynthesis.speak(u); };
  form.addEventListener('submit', async e => {
    e.preventDefault(); set = { job: form.job.value.trim(), level: form.level.value, lang: form.lang.value, about: safe(form.about.value.trim()).slice(0, 3000) }; if (set.job.length < 2) { api.say('Which job? Write its name first.', 'shock'); form.job.focus(); return; }
    const r = await api.ask('/api/interview', set, ['I am putting on my good jacket.', 'Let me think about this job.', 'Sit straight. We begin soon.'], go); if (r) run(r.questions);
  });
  function run(qs) {
    const talk = qs.map(x => ({ q: x.q, a: '' })); api.wide(); ask(0);
    function ask(i) {
      quiet(); const x = qs[i], box = el('div', 'quiz'), ta = el('textarea', 'say-it'), n = el('p', 'miss'), row = el('div', 'acts'), last = i === qs.length - 1; api.say(x.q, 'calm'); ta.rows = 6; ta.maxLength = 1500; ta.value = talk[i].a; ta.setAttribute('aria-label', 'Your answer'); ta.placeholder = 'Answer as you would speak. Two or three minutes in real life are 100 to 150 words.'; const cnt = () => { const w = ta.value.trim().split(/\s+/).filter(Boolean).length; n.textContent = w ? `${w} ${w === 1 ? 'word' : 'words'}` : 'You can also use the microphone on your keyboard.'; }; ta.oninput = () => { talk[i].a = ta.value; cnt(); }; cnt();
      const next = button(last ? 'Finish the interview' : 'Next question', () => { talk[i].a = ta.value.trim(); if (last) report(next); else ask(i + 1); }, 'go'); row.append(next); if ('speechSynthesis' in window) row.append(button('Read it to me', () => speak(x.q))); if (i) row.append(button('Back', () => ask(i - 1)));
      const tip = el('details', 'tipbox'); tip.append(el('summary', '', 'Give me a small tip'), el('p', '', x.tip || 'Tell one real example: the situation, what you did, and the result.')); box.append(el('p', 'step', `Question ${i + 1} of ${qs.length}`), ta, n, tip, row); api.panel.replaceChildren(box); if (i) api.top(); if (innerWidth >= 900) ta.focus({ preventScroll: true });
    }
    async function report(b) {
      quiet(); if (!talk.some(t => t.a.length > 9)) { api.say('You said nothing. Answer at least one question.', 'shock'); return; }
      let r = await api.ask('/api/interview', { ...set, step: 'report', talk: talk.map(t => ({ q: t.q, a: safe(t.a) })) }, ['Thank you. Please wait outside.', 'I am reading my notes.', 'Hm. Interesting.', 'I am writing better answers for you.'], b); if (!r) return; r = show(r, hidden);
      const p = [total(r.score, r.level, 'out of 100, for this practice'), el('p', 'advice-text', r.hello), title('Your answers'), list(r.answers, 'talks', (a, i) => { const li = el('li'), h = el('h3', 'story', `${i + 1}. ${a.q}`), d = el('details'); h.append(el('span', 'price ' + (a.score >= 7 ? 'free' : 'plan'), `${a.score} of 10`)); li.append(h); if (a.good) { const g = el('p'); g.append(el('b', '', 'Good: '), a.good); li.append(g); } const m = el('p'); m.append(el('b', '', 'Change this: '), a.improve); d.append(el('summary', '', a.example ? 'Show me an example answer' : 'Show me your answer, but stronger'), el('p', '', a.better)); if (a.example) d.append(el('p', 'true-story', 'This is only an example. Put your own true story in it.')); li.append(m, d); return li; }), title('Practise this'), list(r.work_on, 'dots', x => el('li', '', x))];
      if (r.ask_them.length) p.push(title('Ask them at the end'), list(r.ask_them, 'dots', x => el('li', '', x))); p.push(el('p', 'miss', 'Fill in each [bracket] with something true. Never learn an answer by heart. Tell it like a story.'));
      const a = el('div', 'acts'); a.append(button('Practise again', api.restart, 'go'), copyButton('Copy the report', [`Interview practice: ${set.job}, ${r.score} of 100`, '', r.hello, '', ...r.answers.map((x, i) => `${i + 1}. ${x.q}\n   ${x.score} of 10. ${x.improve}\n   Stronger: ${x.better}`), '', 'Practise:', ...r.work_on.map(x => '- ' + x), '', 'https://aibabag.com/interview/'].join('\n'))); p.push(a); api.show(p, r.score >= 50 ? 'happy' : 'calm', 'Come in. Here is what I think.');
    }
  }
}
