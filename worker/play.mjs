/* Sign-in, rounds, scores and the World Cup of Offices. */
import { NAMES, nameOf } from '../public/modes/games.js';
import { judge, SMALL } from '../public/play/list.js'; import { cleanName } from './names.mjs'; import { FLOORS, lookText, readLook, replay } from '../public/play/rules.js';
const enc = new TextEncoder(), b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const DAY = 864e5; export const dayOf = now => Math.floor(now / DAY), weekOf = now => Math.floor((now / DAY + 3) / 7); // weeks begin on Monday, UTC
export const land = request => { const c = request.cf?.country; return /^[A-Z]{2}$/.test(c || '') && !['XX', 'T1'].includes(c) ? c : ''; };
const sha = async s => b64(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const hmacKey = s => crypto.subtle.importKey('raw', enc.encode(s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const secret = env => { if (!env.SALT) throw new Error('SALT is missing'); return env.SALT; };
export async function seal(env, data) { const p = b64(enc.encode(JSON.stringify(data))); return p + '.' + b64(await crypto.subtle.sign('HMAC', await hmacKey('round|' + secret(env)), enc.encode(p))); }
export async function unseal(env, t) { const [p, s] = String(t || '').split('.'); if (!p || !s || t.length > 600) return null; try { return await crypto.subtle.verify('HMAC', await hmacKey('round|' + secret(env)), bytes(s), enc.encode(p)) ? JSON.parse(new TextDecoder().decode(bytes(p))) : null; } catch { return null; } }

/** Checks a Google sign-in: signature, sender, receiver and time. Returns Google's number for the person, nothing else. */
export async function checkGoogle(token, client, keys, now = Date.now()) {
  const [h, p, s] = String(token || '').split('.'); if (!client || !s || token.length > 5000) return null;
  try {
    const head = JSON.parse(new TextDecoder().decode(bytes(h))), c = JSON.parse(new TextDecoder().decode(bytes(p))), k = keys.find(k => k.kid === head.kid); if (head.alg !== 'RS256' || !k) return null;
    const key = await crypto.subtle.importKey('jwk', { kty: k.kty, n: k.n, e: k.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']); if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, bytes(s), enc.encode(`${h}.${p}`))) return null;
    return ['accounts.google.com', 'https://accounts.google.com'].includes(c.iss) && c.aud === client && c.exp * 1000 > now && c.iat * 1000 < now + 3e5 && /^\d{5,40}$/.test(c.sub) ? c.sub : null;
  } catch { return null; }
}
const COOKIE = '__Host-baba', cookie = (v, age) => `${COOKIE}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const cookieOf = request => (request.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-baba=([\w-]{20,80})/)?.[1];
export async function me(request, env, now = Date.now()) { const c = cookieOf(request); return c ? env.DB.prepare('SELECT p.* FROM sessions s JOIN players p ON p.id = s.player WHERE s.id = ? AND s.ends > ?').bind(await sha(c), now).first() : null; }
/** What players may know about themselves. */
export const mine = p => p && { name: p.name, country: p.country, streak: p.streak, look: p.look, floors: p.floors };
async function freshName(env) { for (let i = 0; i < 12; i++) { const n = nameOf(crypto.getRandomValues(new Uint32Array(1))[0] % NAMES) + (i > 3 ? ' ' + (2 + crypto.getRandomValues(new Uint16Array(1))[0] % 998) : ''); if (!await env.DB.prepare('SELECT 1 FROM players WHERE name = ?').bind(n).first()) return n; } throw new Error('no free name'); }
export const tally = (env, now, country, kind) => env.DB.prepare('INSERT INTO world (day, country, kind, n) VALUES (?, ?, ?, 1) ON CONFLICT (day, country, kind) DO UPDATE SET n = n + 1').bind(dayOf(now), country || '--', kind);
export const keep = (env, p, kind, score, now) => env.DB.prepare('INSERT INTO progress (player, kind, score, at) VALUES (?, ?, ?, ?)').bind(p.id, kind, score, now);

async function google(env) { const r = await fetch('https://www.googleapis.com/oauth2/v3/certs', { cf: { cacheTtl: 3600, cacheEverything: true }, signal: AbortSignal.timeout(8000) }); return (await r.json()).keys; }
export async function login(request, env, raw, json, now = Date.now(), keys = null) {
  const sub = await checkGoogle(raw.credential, env.GOOGLE_CLIENT_ID, keys || await google(env), now); if (!sub) return json({ error: 'Google did not open the door. Please try again.' }, 401);
  const id = await sha(`player|${secret(env)}|${sub}`); let p = await env.DB.prepare('SELECT * FROM players WHERE id = ?').bind(id).first(), fresh = !p;
  if (!p) { const l = readLook(raw.look); const own = cleanName(raw.name); p = { id, name: own && !await env.DB.prepare('SELECT 1 FROM players WHERE name = ? COLLATE NOCASE').bind(own).first() ? own : await freshName(env), country: land(request), streak: 0, look: l ? lookText(l) : '', floors: '000000' }; await env.DB.prepare('INSERT INTO players (id, name, country, look, created, seen) VALUES (?, ?, ?, ?, ?, ?)').bind(id, p.name, p.country, p.look, now, now).run(); }
  const t = b64(crypto.getRandomValues(new Uint8Array(32))); await env.DB.batch([env.DB.prepare('INSERT INTO sessions (id, player, ends) VALUES (?, ?, ?)').bind(await sha(t), id, now + 60 * DAY), env.DB.prepare('DELETE FROM sessions WHERE ends < ?').bind(now), env.DB.prepare('UPDATE players SET seen = ? WHERE id = ?').bind(now, id)]);
  const r = json({ me: mine(p), fresh }); r.headers.append('set-cookie', cookie(t, 60 * 86400)); return r;
}
/** Is this name all right? For guests, before others see it in a room. */
export const nameCheck = (raw, json) => { const n = cleanName(raw.name); return n ? json({ name: n }) : json({ error: 'Please choose another name: 2 to 18 letters, friendly words only.' }, 400); };
export async function account(request, env, raw, json, now = Date.now()) {
  const p = await me(request, env, now); if (!p) return json({ error: 'Please sign in first.' }, 401); const run = (q, ...v) => env.DB.prepare(q).bind(...v), out = async x => json({ me: mine(await run('SELECT * FROM players WHERE id = ?', p.id).first()), ...x });
  switch (raw.do) {
    case 'look': { const l = readLook(raw.look); if (!l) return json({ error: 'I do not know this hero.' }, 400); await run('UPDATE players SET look = ? WHERE id = ?', lookText(l), p.id).run(); return out(); }
    case 'name': { let n = raw.name == null ? await freshName(env) : cleanName(raw.name); if (!n) return json({ error: 'Please choose another name: 2 to 18 letters, friendly words only.' }, 400); if (n !== p.name && await run('SELECT 1 FROM players WHERE name = ? COLLATE NOCASE AND id <> ?', n, p.id).first()) return json({ error: `Somebody is already called ${n}. Add a second word.` }, 409); await run('UPDATE players SET name = ? WHERE id = ?', n, p.id).run(); return out(); }
    case 'logout': { await run('DELETE FROM sessions WHERE id = ?', await sha(cookieOf(request))).run(); const r = json({ me: null }); r.headers.append('set-cookie', cookie('', 0)); return r; }
    case 'delete': { await env.DB.batch(['sessions', 'best', 'progress'].map(t => run(`DELETE FROM ${t} WHERE player = ?`, p.id)).concat(run('DELETE FROM players WHERE id = ?', p.id))); const r = json({ me: null }); r.headers.append('set-cookie', cookie('', 0)); return r; }
    case 'mine': { const [b, g] = await env.DB.batch([run('SELECT game, MAX(score) AS top FROM best WHERE player = ? GROUP BY game ORDER BY game', p.id), run('SELECT kind, score, at FROM progress WHERE player = ? ORDER BY at DESC LIMIT 24', p.id)]); return out({ best: b.results, progress: g.results }); }
  }
  return json({ error: 'Nothing here.' }, 400);
}
/** A fight begins: the server deals the cards and writes down who fights with whom. */
export async function startRound(env, raw, json, now = Date.now()) {
  if (SMALL.includes(raw.game)) { const seed = b64(crypto.getRandomValues(new Uint8Array(12))); return json({ seed, round: await seal(env, { g: raw.game, s: seed, t: now }) }); }
  const f = raw.floor | 0, l = readLook(raw.look); if (!FLOORS[f - 1] || !l) return json({ error: 'I do not know this floor.' }, 400); const seed = b64(crypto.getRandomValues(new Uint8Array(12)));
  return json({ seed, round: await seal(env, { f, l: lookText(l), s: seed, t: now }) });
}
export async function endRound(request, env, raw, json, now = Date.now()) {
  const r = await unseal(env, raw.round); if (!r || !FLOORS[r.f - 1] && !SMALL.includes(r.g)) return json({ error: 'This game is not from me.' }, 400); if (now - r.t > 40 * 6e4) return json({ error: 'This game is too old.' }, 400);
  if (r.g) return endSmall(request, env, r, raw, json, now);
  const c = replay(r.f, readLook(r.l), r.s, raw.acts); if (!c.s.n) return json({ error: 'No answers, no points.' }, 400);
  /* nobody reads this fast, and nobody plays longer than the clock */
  if (c.fastest < 220 || c.time > now - r.t + 4000) return json({ error: 'My parrot does not believe this fight.' }, 400);
  if (!(await env.DB.prepare('INSERT OR IGNORE INTO rounds (id, at) VALUES (?, ?)').bind(r.s, now).run()).meta.changes) return json({ error: 'This fight was already counted.' }, 409);
  const p = await me(request, env, now), base = { score: c.score, stars: c.stars, win: c.s.win }; await env.DB.batch([tally(env, now, p?.country || land(request), 'game'), env.DB.prepare('DELETE FROM rounds WHERE at < ?').bind(now - DAY)]); if (!p) return json({ ...base, guest: true });
  return json({ ...base, ...await saveFight(env, p.id, r.f, c.score, c.stars, now) });
}
/** The small games: the points are counted from the facts, and impossible facts are refused. */
async function endSmall(request, env, r, raw, json, now) {
  const c = judge(r.g, r.s, raw.data, now - r.t); if (!c) return json({ error: 'My parrot does not believe this score.' }, 400); if (!(await env.DB.prepare('INSERT OR IGNORE INTO rounds (id, at) VALUES (?, ?)').bind(r.s, now).run()).meta.changes) return json({ error: 'This game was already counted.' }, 409);
  const p = await me(request, env, now); await env.DB.batch([tally(env, now, p?.country || land(request), 'game'), env.DB.prepare('DELETE FROM rounds WHERE at < ?').bind(now - DAY)]); if (!p) return json({ ...c, guest: true }); const s = await saveFight(env, p.id, r.g, c.score, 0, now), top = await env.DB.prepare('SELECT 1 + COUNT(*) AS n FROM best WHERE week = ?1 AND game = ?2 AND score > (SELECT score FROM best WHERE week = ?1 AND game = ?2 AND player = ?3)').bind(weekOf(now), r.g, p.id).first('n'); return json({ ...c, ...s, top });
}
/** Writes the best score of the week, the stars and the days in a row. floor: a number, or the id of a small game. */
export async function saveFight(env, id, floor, score, stars, now) {
  const p = await env.DB.prepare('SELECT * FROM players WHERE id = ?').bind(id).first(); if (!p) return null; const w = weekOf(now), d = dayOf(now), streak = p.last_day === d ? p.streak : p.last_day === d - 1 ? p.streak + 1 : 1, floors = [...p.floors].map((x, i) => i === floor - 1 ? Math.max(+x, stars) : x).join('');
  await env.DB.batch([env.DB.prepare('INSERT INTO best (week, game, player, score, at) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (week, game, player) DO UPDATE SET at = CASE WHEN ?4 > score THEN ?5 ELSE at END, score = MAX(score, ?4)').bind(w, typeof floor === 'number' ? 'f' + floor : floor, id, score, now), env.DB.prepare('UPDATE players SET streak = ?, last_day = ?, seen = ?, floors = ? WHERE id = ?').bind(streak, d, now, floors, id)]);
  const place = await env.DB.prepare('SELECT 1 + COUNT(*) AS n FROM (SELECT player, SUM(score) AS s FROM best WHERE week = ?1 GROUP BY player) WHERE s > (SELECT SUM(score) FROM best WHERE week = ?1 AND player = ?2)').bind(w, id).first('n'); return { place, streak, floors };
}
export const saveCrew = (env, name, size, floor, score, now) => env.DB.prepare('INSERT INTO crews (week, name, size, floor, score, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT (week, name) DO UPDATE SET size = CASE WHEN ?5 > score THEN ?3 ELSE size END, floor = CASE WHEN ?5 > score THEN ?4 ELSE floor END, score = MAX(score, ?5), at = ?6').bind(weekOf(now), name, size, floor, score, now).run();
/** What everybody may see: sums and invented names. */
export async function world(env, now = Date.now()) {
  const w = weekOf(now), d = dayOf(now), q = (s, ...v) => env.DB.prepare(s).bind(...v);
  const [places, sums, people, league, heroes, crews] = await env.DB.batch([
    q("SELECT country AS c, SUM(n) AS n FROM world WHERE day >= ? AND kind = 'visit' AND country <> '--' GROUP BY country ORDER BY n DESC LIMIT 250", d - 6),
    q('SELECT kind, SUM(n) AS n, SUM(CASE WHEN day = ? THEN n ELSE 0 END) AS today, COUNT(DISTINCT CASE WHEN country <> \'--\' THEN country END) AS places FROM world WHERE day >= ? GROUP BY kind', d, d - 6),
    q('SELECT COUNT(*) AS n FROM players'),
    /* for each country only the ten best players count, so a small country can win */
    q("SELECT country AS c, SUM(points) AS points, COUNT(*) AS players FROM (SELECT p.country, SUM(b.score) AS points, ROW_NUMBER() OVER (PARTITION BY p.country ORDER BY SUM(b.score) DESC) AS nr FROM best b JOIN players p ON p.id = b.player WHERE b.week = ? AND p.country <> '' GROUP BY p.id) WHERE nr <= 10 GROUP BY country ORDER BY points DESC LIMIT 10", w),
    q('SELECT p.name, p.country AS c, p.look, SUM(b.score) AS score FROM best b JOIN players p ON p.id = b.player WHERE b.week = ? GROUP BY p.id HAVING SUM(b.score) > 0 ORDER BY score DESC LIMIT 10', w),
    q('SELECT name, size, floor, score FROM crews WHERE week = ? ORDER BY score DESC LIMIT 5', w),
  ]);
  return { ends: (w + 1) * 7 * DAY - 3 * DAY, places: places.results, sums: Object.fromEntries(sums.results.map(s => [s.kind, { n: s.n, today: s.today, places: s.places }])), players: people.results[0].n, league: league.results, heroes: heroes.results, crews: crews.results };
}
