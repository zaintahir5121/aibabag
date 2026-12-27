import { head, pick, PRICES, readPrices, SOURCES } from './feeds.mjs';
import { CARE, guruPrompt, inCrisis, inVoice, MAX_Q, newsAnswer, plainGuru, wantsNews, readGuru, readSimple, simplePrompt } from './guru.mjs';
import { judgePrompt, MAX_CV, readJudge, readWriting, writePrompt } from './career.mjs';
import { questionPrompt, readQuestions, readReport, readSetup, readTalk, reportPrompt } from './interview.mjs';
import { account, dayOf, endRound, keep, land, login, me, mine, nameCheck, startRound, tally, world } from './play.mjs';
import { isCode, makeCode, Room } from './room.mjs';
import { KINDS, MAX_TEXT, readWork, workPrompt } from './work.mjs';
import { answerText } from './text.mjs';
import { push } from './notify.mjs';
import { ago, feedXml, latestPage, mix, sinceText } from './view.mjs';

const BIG = '@cf/openai/gpt-oss-120b', SMALL = '@cf/google/gemma-4-26b-a4b-it';
const PER_PERSON = 30, CAREER_PER_PERSON = 5, TALKS_PER_PERSON = 8, BIG_PER_DAY = 40, ALL_PER_DAY = 200, SIMPLE_PER_DAY = 40;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const count = (env, day, who) => env.DB.prepare('INSERT INTO counts (day, who, n) VALUES (?, ?, 1) ON CONFLICT (day, who) DO UPDATE SET n = n + 1 RETURNING n').bind(day, who).first('n');
const today = now => new Date(now).toISOString().slice(0, 10);

async function ask(env, model, messages, temperature = 0.5, max_tokens = 3000) {
  return answerText(await env.AI.run(model, { messages, max_tokens, temperature, ...(model === BIG ? { reasoning_effort: 'low' } : { chat_template_kwargs: { enable_thinking: false } }) }));
}
async function answer(env, total, messages, read, temperature, max_tokens) {
  for (const model of total <= BIG_PER_DAY ? [BIG, SMALL] : [SMALL]) {
    try { const r = read(await ask(env, model, messages, temperature, max_tokens)); if (r) return r; console.log('unreadable answer from', model); } catch (e) { console.log('model failed', model, e.message); }
  }
  return null;
}
/** A scrambled code for one visitor and one day. It cannot be turned back into an address. */
async function person(request, env, day) { const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${day}|${env.SALT || ''}|${request.headers.get('cf-connecting-ip') || ''}`)); return 'w' + [...new Uint8Array(bytes)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join(''); }
/** Two calls for one interview: the questions, and the report at the end. */
async function interview(request, env, raw) {
  const s = readSetup(raw), talk = raw?.step === 'report' ? readTalk(raw) : null; if (!s) return json({ error: 'Which job? Write its name, for example “sales manager”.' }, 400); if (raw.step === 'report' && !talk) return json({ error: 'Answer at least one question, and I will tell you what I think.' }, 400);
  const day = today(Date.now()), who = 'i' + (await person(request, env, day)).slice(1); if (await count(env, day, who) > TALKS_PER_PERSON) return json({ error: 'We practised enough for today. Sleep well, and come back tomorrow.' }, 429);
  const total = await count(env, day, 'all'); if (total > ALL_PER_DAY) return json({ error: 'So many people practised today that my voice is gone. Please come back tomorrow.' }, 429);
  const r = talk ? await answer(env, total, reportPrompt(s, talk), t => readReport(t, s, talk), 0, 5000) : await answer(env, total, questionPrompt(s), readQuestions, .7, 2500);
  if (!r || r.not) await env.DB.prepare('UPDATE counts SET n = n - 1 WHERE day = ? AND who = ?').bind(day, who).run();
  else if (talk) { const p = await me(request, env); if (p) await keep(env, p, 'interview', r.score, Date.now()).run(); } else await tally(env, Date.now(), land(request), 'interview').run();
  return !r ? json({ error: 'I lost my notes. Please press the button once more.' }, 503) : r.not ? json({ error: 'I do not know this job. Write the name of an office job, for example “accountant”.' }, 400) : json(r);
}
/** The game room. A visitor counts once a day for the globe; the code for that is scrambled and deleted after three days. */
async function games(request, env, raw, name) {
  const now = Date.now(), day = today(now), who = (await person(request, env, day)).slice(1);
  if (name === 'hello') { const p = await me(request, env); if (await count(env, day, 'v' + who) === 1) await tally(env, now, land(request), 'visit').run(); return json({ me: mine(p), client: env.GOOGLE_CLIENT_ID || '', country: land(request) }); }
  if (name === 'room') return json({ code: makeCode() });
  if (await count(env, day, 'g' + who) > 600) return json({ error: 'Enough for today. Your eyes are red.' }, 429);
  return name === 'login' ? login(request, env, raw, json) : name === 'account' ? account(request, env, raw, json) : name === 'name' ? nameCheck(raw, json) : name === 'round' ? startRound(env, raw, json) : endRound(request, env, raw, json);
}
async function api(request, env, name) {
  if (request.method !== 'POST') return json({ error: 'Please use the page itself.' }, 405);
  let host = ''; try { host = new URL(request.headers.get('origin')).host; } catch { /* no origin */ }
  if (host !== new URL(request.url).host) return json({ error: 'Please use the page itself.' }, 403);
  const body = await request.text(); if (body.length > MAX_CV * 5) return json({ error: 'That is too long for my old eyes.' }, 413);
  let raw; try { raw = JSON.parse(body); } catch { return json({ error: 'That could not be read.' }, 400); }
  if (!raw || typeof raw !== 'object') return json({ error: 'That could not be read.' }, 400);
  if (['hello', 'login', 'account', 'round', 'score', 'room', 'name'].includes(name)) return games(request, env, raw, name);
  if (name === 'interview') return interview(request, env, raw);
  const text = typeof raw?.text === 'string' ? raw.text.replace(/\r/g, '').trim() : '', guru = name === 'ask', career = name === 'career', max = guru ? MAX_Q : career ? MAX_CV : MAX_TEXT;
  if (text.length < (guru ? 4 : career ? 200 : 10) || (!guru && !career && !KINDS.includes(raw.kind))) return json({ error: 'Please write a little more.' }, 400);
  if (text.length > max) return json({ error: `Please use at most ${max} characters.` }, 413);
  if (guru && inCrisis(text)) return json(CARE);
  if (guru && wantsNews(text)) return json(newsAnswer(mix(await items(env, `kind = 'news' AND simple <> '' AND at > ${Date.now() - 12 * 864e5}`, 'score DESC, at DESC', 40), 2, 6)));

  const day = today(Date.now()), who = await person(request, env, day);
  const mine = await count(env, day, who), total = mine > PER_PERSON ? Infinity : await count(env, day, 'all');
  if (mine > PER_PERSON || total > ALL_PER_DAY) return guru ? json(plainGuru(text)) : json({ error: 'So many questions today that my voice is gone. Please come back tomorrow.' }, 429);
  if (career) {
    if (await count(env, day, 'c' + who.slice(1)) > CAREER_PER_PERSON) return json({ error: 'I read five profiles for you today. Change something in your CV first, and come back tomorrow.' }, 429);
    const wish = typeof raw.wish === 'string' ? raw.wish.trim().slice(0, 120) : '';
    const [r, w] = await Promise.all([answer(env, total, judgePrompt(text, wish), t => readJudge(t, text), 0, 5000), answer(env, total, writePrompt(text), t => readWriting(t, text), 0.3, 5000)]);
    if (!r || r.not) await env.DB.prepare('UPDATE counts SET n = n - 1 WHERE day = ? AND who = ?').bind(day, 'c' + who.slice(1)).run(); // a report that failed does not count
    if (r && !r.not) { const p = await me(request, env), now = Date.now(); await env.DB.batch([tally(env, now, land(request), 'cv'), ...(p ? [keep(env, p, 'cv', r.score, now)] : [])]); }
    return !r ? json({ error: 'I lost my glasses while I was reading. Please try once more, or come back tomorrow.' }, 503) : r.not ? json({ error: 'This does not look like a profile or a CV. Paste your work experience, education and skills.' }, 400) : json({ ...r, ...(w || { add: [], learn: [], headline: '', about: '', fixes: [], plan: [], half: true }) });
  }
  if (!guru) { const r = await answer(env, total, workPrompt(raw.kind, text, { tone: String(raw.tone), lang: String(raw.lang) }), t => readWork(raw.kind, t, text)); return r ? json(r) : json({ error: 'I fell asleep in the meeting. Please ask me once more.' }, 503); }
  const news = await env.DB.prepare("SELECT title, source FROM items WHERE kind IN ('news','talk') ORDER BY at DESC LIMIT 12").all().catch(() => ({ results: [] }));
  return json(await answer(env, total, guruPrompt(text, news.results.map(n => `${n.title} (${n.source})`)), t => inVoice(readGuru(t, text))) || plainGuru(text));
}

/** One source for each run, so that every run is small. With 12 sources, the price list and a run every 10 minutes, each is read about every 2 hours. */
export async function collect(env, now, s) {
  let note = '', found = [];
  try {
    const r = await fetch(typeof s.url === 'function' ? s.url(now) : s.url, { headers: { 'user-agent': 'aibabag.com feed reader', accept: '*/*' }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    found = pick(s, await head(r, s.read.name === 'rss' ? 130000 : 600000), now);
  } catch (e) { note = String(e.message).slice(0, 120); }
  const sql = [env.DB.prepare('INSERT INTO runs (source, at, ok, fails, note) VALUES (?1, ?2, ?3, 1 - ?3, ?4) ON CONFLICT (source) DO UPDATE SET at = CASE WHEN ?3 = 1 THEN ?2 ELSE at END, ok = ?3, fails = CASE WHEN ?3 = 1 THEN 0 ELSE fails + 1 END, note = ?4 RETURNING fails').bind(s.id, now, note ? 0 : 1, note)];
  for (const i of found) sql.push(env.DB.prepare('INSERT INTO items (url, kind, source, title, about, maker, extra, score, at, seen) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (url) DO UPDATE SET score = CASE WHEN kind = \'news\' THEN score ELSE excluded.score END, extra = excluded.extra, seen = excluded.seen').bind(i.url, i.kind, s.name, i.title, i.about, i.by || '', i.extra || '', i.score, i.at, now));
  sql.push(env.DB.prepare('DELETE FROM items WHERE at < ? OR (kind IN (\'model\',\'project\') AND seen < ?)').bind(now - 75 * 864e5, now - 7 * 864e5), env.DB.prepare('DELETE FROM counts WHERE day < ?').bind(today(now - 3 * 864e5)), env.DB.prepare('DELETE FROM world WHERE day < ?').bind(dayOf(now) - 400));
  const done = await env.DB.batch(sql);
  /* a push alert when a source has been silent for about a day */
  if (done[0].results[0].fails === 12) await push(env.NTFY_TOPIC, 'Baba G: a news source is broken', `${s.name} did not answer 12 times (${note}). The site still works.`);
  return { source: s.id, found: found.length, note };
}
async function explain(env, now) {
  const { results } = await env.DB.prepare("SELECT url, source, title, about FROM items WHERE simple IS NULL AND kind IN ('news','paper') AND length(about) > 40 ORDER BY at DESC LIMIT 2").all();
  for (const i of results) {
    if (await count(env, today(now), 'simple') > SIMPLE_PER_DAY) return;
    let r; try { r = readSimple(await ask(env, SMALL, simplePrompt(i), 0.2, 300)); } catch (e) { console.log('no simple sentence', e.message); return; }
    await env.DB.prepare("UPDATE items SET simple = ?1, score = CASE WHEN kind = 'news' THEN ?2 ELSE score END WHERE url = ?3").bind(r.simple, r.score, i.url).run();
  }
}
async function prices(env, now) {
  try {
    const r = await fetch(PRICES.url, { headers: { 'user-agent': 'aibabag.com price reader' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const list = readPrices(await r.text()); if (list.length < 5) throw new Error('too few models'); // keep the old list
    await env.DB.prepare('INSERT INTO prices (id, at, data) VALUES (1, ?1, ?2) ON CONFLICT (id) DO UPDATE SET at = ?1, data = ?2').bind(now, JSON.stringify(list)).run(); return { source: PRICES.id, found: list.length };
  } catch (e) { return { source: PRICES.id, found: 0, note: String(e.message).slice(0, 120) }; }
}
const items = (env, where, order, n) => env.DB.prepare(`SELECT * FROM items WHERE ${where} ORDER BY ${order} LIMIT ${n}`).all().then(r => r.results);

export { Room };
export default {
  async fetch(request, env) {
    const url = new URL(request.url), p = url.pathname;
    if (/(^|\.)aibabag\.com$/.test(url.hostname) && (url.hostname !== 'aibabag.com' || url.protocol === 'http:')) { url.hostname = 'aibabag.com'; url.protocol = 'https:'; return Response.redirect(url.href, 301); }
    if (p === '/google801e48021e7a582a.html') return new Response('google-site-verification: google801e48021e7a582a.html', { headers: { 'content-type': 'text/html' } }); // proof for Google Search Console; keep it
    if (['/api/ask', '/api/work', '/api/career', '/api/interview', '/api/hello', '/api/login', '/api/account', '/api/round', '/api/score', '/api/room', '/api/name'].includes(p)) { try { return await api(request, env, p.slice(5)); } catch (e) { console.log(e.stack); return json({ error: 'I dropped my glasses. Please try again.' }, 500); } }
    /* the live room: the browser asks for a code, then everybody with the link opens the same room */
    const live = p.match(/^\/api\/room\/([A-Z2-9]{6})$/);
    if (live && isCode(live[1])) {
      if (request.headers.get('upgrade') !== 'websocket') return json({ error: 'Please use the page itself.' }, 426); let host = ''; try { host = new URL(request.headers.get('origin')).host; } catch { /* no origin */ } if (host !== url.host) return json({ error: 'Please use the page itself.' }, 403);
      const day = today(Date.now()); if (await count(env, day, 'r' + (await person(request, env, day)).slice(1)) > 400) return json({ error: 'Enough for today.' }, 429);
      const who = await me(request, env), h = new Headers(request.headers); h.delete('cookie'); h.delete('x-player'); if (who) h.set('x-player', JSON.stringify({ id: who.id, name: who.name })); h.set('x-country', who?.country || land(request)); return env.ROOM.get(env.ROOM.idFromName(live[1])).fetch(new Request(request, { headers: h }));
    }
    if (p === '/api/world' && request.method === 'GET') return new Response(JSON.stringify(await world(env)), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=60' } });
    if (p === '/api/prices' && request.method === 'GET') { const r = await env.DB.prepare('SELECT at, data FROM prices').first().catch(() => null); return new Response(JSON.stringify(r ? { when: ago(r.at, Date.now()), models: JSON.parse(r.data) } : { models: [] }), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=600' } }); }
    if (p.startsWith('/api/')) return json({ error: 'Nothing here.' }, 404);
    const now = Date.now();
    if (p === '/feed.xml') return new Response(feedXml(await items(env, "kind IN ('news','talk')", 'at DESC', 40)), { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=900' } });
    /* the invite link: the game page with its own words for chats and LinkedIn */
    const join = p.match(/^\/join\/([A-Za-z2-9]{6})\/?$/);
    if (join && isCode(join[1].toUpperCase())) { const g = await env.ASSETS.fetch(new Request(new URL('/', url), { headers: request.headers })), h = new Headers(g.headers); h.delete('etag'); h.set('cache-control', 'no-store'); h.set('x-robots-tag', 'noindex'); const T = 'Your colleague needs help against an office monster', D = 'Open the link, choose a hero and fight together. 3 minutes, no account.', set = (a, v) => ({ element(e) { e.setAttribute(a, v); } }); return new HTMLRewriter().on('title', { element(e) { e.setInnerContent(T); } }).on('meta[property="og:title"]', set('content', T)).on('meta[property="og:description"]', set('content', D)).on('meta[name=description]', set('content', D)).on('meta[property="og:url"]', set('content', url.origin + '/join/' + join[1].toUpperCase())).on('link[rel=canonical]', { element(e) { e.remove(); } }).transform(new Response(g.body, { status: 200, headers: h })); }
    const page = await env.ASSETS.fetch(request);
    if (p !== '/latest/' || page.status !== 200 || request.method !== 'GET') return page;
    /* the page that changes by itself; if the database is down, the page still works without news */
    const put = (id, f) => [id, { element(e) { e.setInnerContent(f, { html: true }); } }], w = new HTMLRewriter(); let parts = [];
    try {
      const last = await env.DB.prepare('SELECT MAX(at) AS t FROM runs WHERE ok = 1').first('t');
      { const [n, t, m, g, r] = await Promise.all([items(env, "kind = 'news'", 'at DESC', 60), items(env, "kind = 'talk'", 'at DESC', 15), items(env, "kind = 'model'", 'score DESC', 12), items(env, "kind = 'project'", 'score DESC', 12), items(env, "kind = 'paper'", 'at DESC', 8)]); parts = [put('#list', latestPage(n, t, m, g, r, now))]; }
      if (last) parts.push(put('#updated', sinceText(last, now)));
    } catch (e) { console.log('no news', e.message); }
    for (const [sel, h] of parts) w.on(sel, h);
    const out = w.transform(page), h = new Headers(out.headers); h.set('cache-control', 'public, max-age=120'); h.delete('etag');
    return new Response(out.body, { status: 200, headers: h });
  },
  async scheduled(event, env, ctx) {
    const now = event.scheduledTime || Date.now(), s = [...SOURCES, null][Math.floor(now / 6e5) % (SOURCES.length + 1)];
    console.log(JSON.stringify(s ? await collect(env, now, s) : await prices(env, now))); await explain(env, now);
  },
};
