/* Sign-in, rounds, scores and the World Cup of Offices. */
import { count, GAMES, IDS, NAMES, nameOf } from '../public/modes/games.js';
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
const pub = p => p && { name: p.name, country: p.country, team: p.team, streak: p.streak };
async function freshName(env) { for (let i = 0; i < 12; i++) { const n = nameOf(crypto.getRandomValues(new Uint32Array(1))[0] % NAMES) + (i > 3 ? ' ' + (2 + crypto.getRandomValues(new Uint16Array(1))[0] % 998) : ''); if (!await env.DB.prepare('SELECT 1 FROM players WHERE name = ?').bind(n).first()) return n; } throw new Error('no free name'); }
export const tally = (env, now, country, kind) => env.DB.prepare('INSERT INTO world (day, country, kind, n) VALUES (?, ?, ?, 1) ON CONFLICT (day, country, kind) DO UPDATE SET n = n + 1').bind(dayOf(now), country || '--', kind);
export const keep = (env, p, kind, score, now) => env.DB.prepare('INSERT INTO progress (player, kind, score, at) VALUES (?, ?, ?, ?)').bind(p.id, kind, score, now);

async function google(env) { const r = await fetch('https://www.googleapis.com/oauth2/v3/certs', { cf: { cacheTtl: 3600, cacheEverything: true }, signal: AbortSignal.timeout(8000) }); return (await r.json()).keys; }
export async function login(request, env, raw, json, now = Date.now(), keys = null) {
  const sub = await checkGoogle(raw.credential, env.GOOGLE_CLIENT_ID, keys || await google(env), now); if (!sub) return json({ error: 'Google did not open the door. Please try again.' }, 401);
  const id = await sha(`player|${secret(env)}|${sub}`); let p = await env.DB.prepare('SELECT * FROM players WHERE id = ?').bind(id).first(), fresh = !p;
  if (!p) { p = { id, name: await freshName(env), country: land(request), team: null, streak: 0 }; await env.DB.prepare('INSERT INTO players (id, name, country, created, seen) VALUES (?, ?, ?, ?, ?)').bind(id, p.name, p.country, now, now).run(); }
  const t = b64(crypto.getRandomValues(new Uint8Array(32))); await env.DB.batch([env.DB.prepare('INSERT INTO sessions (id, player, ends) VALUES (?, ?, ?)').bind(await sha(t), id, now + 60 * DAY), env.DB.prepare('DELETE FROM sessions WHERE ends < ?').bind(now), env.DB.prepare('UPDATE players SET seen = ? WHERE id = ?').bind(now, id)]);
  const r = json({ me: pub(p), fresh }); r.headers.append('set-cookie', cookie(t, 60 * 86400)); return r;
}
export async function account(request, env, raw, json, now = Date.now()) {
  const p = await me(request, env, now); if (!p) return json({ error: 'Please sign in first.' }, 401); const run = (q, ...v) => env.DB.prepare(q).bind(...v), out = async x => json({ me: pub(await run('SELECT * FROM players WHERE id = ?', p.id).first()), ...x });
  switch (raw.do) {
    case 'name': await run('UPDATE players SET name = ? WHERE id = ?', await freshName(env), p.id).run(); return out();
    case 'logout': { await run('DELETE FROM sessions WHERE id = ?', await sha(cookieOf(request))).run(); const r = json({ me: null }); r.headers.append('set-cookie', cookie('', 0)); return r; }
    case 'delete': { await env.DB.batch(['sessions', 'best', 'progress'].map(t => run(`DELETE FROM ${t} WHERE player = ?`, p.id)).concat(run('DELETE FROM players WHERE id = ?', p.id))); const r = json({ me: null }); r.headers.append('set-cookie', cookie('', 0)); return r; }
    case 'team-new': { const L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', code = [...crypto.getRandomValues(new Uint8Array(7))].map(b => L[b % L.length]).join(''), name = 'Team ' + nameOf(crypto.getRandomValues(new Uint32Array(1))[0] % NAMES); await env.DB.batch([run('INSERT INTO teams (code, name, created) VALUES (?, ?, ?)', code, name, now), run('UPDATE players SET team = ? WHERE id = ?', code, p.id)]); return out(); }
    case 'team-join': { const code = String(raw.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7); if (!await run('SELECT 1 FROM teams WHERE code = ?', code).first()) return json({ error: 'I do not know this team code.' }, 404); if ((await run('SELECT COUNT(*) AS n FROM players WHERE team = ?', code).first('n')) >= 200) return json({ error: 'This team is full.' }, 409); await run('UPDATE players SET team = ? WHERE id = ?', code, p.id).run(); return out(); }
    case 'team-leave': await run('UPDATE players SET team = NULL WHERE id = ?', p.id).run(); return out();
    case 'mine': { const w = weekOf(now), [b, g, t, tm] = await env.DB.batch([run('SELECT game, MAX(score) AS top FROM best WHERE player = ? GROUP BY game', p.id), run('SELECT kind, score, at FROM progress WHERE player = ? ORDER BY at DESC LIMIT 24', p.id), run('SELECT p.name, p.country, COALESCE(SUM(b.score), 0) AS points FROM players p LEFT JOIN best b ON b.player = p.id AND b.week = ? WHERE p.team = ? AND p.team IS NOT NULL GROUP BY p.id ORDER BY points DESC LIMIT 20', w, p.team), run('SELECT name FROM teams WHERE code = ?', p.team)]); return out({ best: b.results, progress: g.results, team: t.results, teamName: tm.results[0]?.name || null }); }
  }
  return json({ error: 'Nothing here.' }, 400);
}
export async function startRound(env, raw, json, now = Date.now()) { if (!GAMES[raw.game]) return json({ error: 'I do not know this game.' }, 400); const seed = b64(crypto.getRandomValues(new Uint8Array(12))); return json({ seed, round: await seal(env, { g: raw.game, s: seed, t: now }) }); }
export async function endRound(request, env, raw, json, now = Date.now()) {
  const r = await unseal(env, raw.round); if (!r || !GAMES[r.g]) return json({ error: 'This round is not from me.' }, 400); if (now - r.t > 40 * 6e4) return json({ error: 'This round is too old.' }, 400);
  const c = count(r.g, r.s, raw.answers), quick = r.g === 'flower' ? 90 : 220; if (!c.played) return json({ error: 'No answers, no points.' }, 400);
  /* nobody reads this fast, and nobody plays longer than the clock */
  if (c.score && (c.fastest < quick || c.time > now - r.t + 4000)) return json({ error: 'My parrot does not believe this score.' }, 400);
  if (!(await env.DB.prepare('INSERT OR IGNORE INTO rounds (id, at) VALUES (?, ?)').bind(r.s, now).run()).meta.changes) return json({ error: 'This round was already counted.' }, 409);
  const p = await me(request, env, now), w = weekOf(now), d = dayOf(now), sql = [tally(env, now, p?.country || land(request), 'game'), env.DB.prepare('DELETE FROM rounds WHERE at < ?').bind(now - DAY)]; if (!p) { await env.DB.batch(sql); return json({ score: c.score, good: c.good, guest: true }); }
  const streak = p.last_day === d ? p.streak : p.last_day === d - 1 ? p.streak + 1 : 1;
  sql.push(env.DB.prepare('INSERT INTO best (week, game, player, score, at) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (week, game, player) DO UPDATE SET at = CASE WHEN ?4 > score THEN ?5 ELSE at END, score = MAX(score, ?4)').bind(w, r.g, p.id, c.score, now), env.DB.prepare('UPDATE players SET streak = ?, last_day = ?, seen = ? WHERE id = ?').bind(streak, d, now, p.id));
  await env.DB.batch(sql); const place = await env.DB.prepare('SELECT 1 + COUNT(*) AS n FROM best WHERE week = ? AND game = ? AND score > (SELECT score FROM best WHERE week = ? AND game = ? AND player = ?)').bind(w, r.g, w, r.g, p.id).first('n'); return json({ score: c.score, good: c.good, place, streak });
}
/** What everybody may see: sums and invented names. */
export async function world(env, now = Date.now()) {
  const w = weekOf(now), d = dayOf(now), from = d - 6, q = (s, ...v) => env.DB.prepare(s).bind(...v);
  const [places, sums, people, league, ...tops] = await env.DB.batch([
    q("SELECT country AS c, SUM(n) AS n FROM world WHERE day >= ? AND kind = 'visit' AND country <> '--' GROUP BY country ORDER BY n DESC LIMIT 250", from),
    q('SELECT kind, SUM(n) AS n, SUM(CASE WHEN day = ? THEN n ELSE 0 END) AS today, COUNT(DISTINCT CASE WHEN country <> \'--\' THEN country END) AS places FROM world WHERE day >= ? GROUP BY kind', d, from),
    q('SELECT COUNT(*) AS n FROM players'),
    /* for each country only the ten best players count, so a small country can win */
    q("SELECT country AS c, SUM(points) AS points, COUNT(*) AS players FROM (SELECT p.country, SUM(b.score) AS points, ROW_NUMBER() OVER (PARTITION BY p.country ORDER BY SUM(b.score) DESC) AS nr FROM best b JOIN players p ON p.id = b.player WHERE b.week = ? AND p.country <> '' GROUP BY p.id) WHERE nr <= 10 GROUP BY country ORDER BY points DESC LIMIT 10", w),
    ...IDS.map(g => q('SELECT p.name, p.country AS c, b.score FROM best b JOIN players p ON p.id = b.player WHERE b.week = ? AND b.game = ? AND b.score > 0 ORDER BY b.score DESC, b.at LIMIT 5', w, g)),
  ]);
  return { ends: (w + 1) * 7 * DAY - 3 * DAY, places: places.results, sums: Object.fromEntries(sums.results.map(s => [s.kind, { n: s.n, today: s.today, places: s.places }])), players: people.results[0].n, league: league.results, top: Object.fromEntries(IDS.map((g, i) => [g, tops[i].results])) };
}
