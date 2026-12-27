/* The live room behind a link. One small server object for each code; it sleeps when nobody is there. */
import { Match, SHOUTS } from '../public/play/match.js'; import { FLOORS, lookText, readLook } from '../public/play/rules.js'; import { NAMES, nameOf } from '../public/modes/games.js'; import { cleanName } from './names.mjs'; import { saveCrew, saveFight, tally } from './play.mjs';
const PAUSE = 3600, rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
export const isCode = c => /^[A-HJ-NP-Z2-9]{6}$/.test(c || ''); export const makeCode = () => { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.replace('L', ''); return Array.from({ length: 6 }, () => L[rnd(L.length)]).join(''); };
export class Room {
  constructor(state, env) { this.env = env; this.m = new Match(); this.socks = new Map(); this.keys = new Map(); this.who = new Map(); this.next = 1; this.timer = null; this.name = 'Team ' + nameOf(rnd(NAMES)); }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch { /* gone */ } } all(o) { const t = JSON.stringify(o); for (const ws of this.socks.values()) try { ws.send(t); } catch { /* gone */ } } state() { this.all({ t: 'room', team: this.name, ...this.m.look() }); }
  /** Two people with the same name in one room: the second one gets a number. */
  free(name, id) { const used = [...this.m.players.values()].filter(p => p.id !== id).map(p => p.name.toLowerCase()); let n = name; for (let i = 2; used.includes(n.toLowerCase()); i++) n = `${name} ${i}`; return n; }
  after(ms, f) { clearTimeout(this.timer); this.timer = setTimeout(() => { try { f(); } catch (e) { console.log(e.stack); } }, ms); }
  async fetch(request) {
    const u = new URL(request.url), key = u.searchParams.get('k') || '', look = readLook(u.searchParams.get('look')) || readLook('coffee-1-0'), known = JSON.parse(request.headers.get('x-player') || 'null'); if (!/^[\w-]{16,40}$/.test(key)) return new Response('No key', { status: 400 });
    const [client, ws] = Object.values(new WebSocketPair()); ws.accept(); let id = this.keys.get(key); if (!id) { id = 'p' + this.next++; }
    const p = this.m.add(id, this.free(cleanName(u.searchParams.get('name')) || known?.name || this.who.get(id)?.name || nameOf(rnd(NAMES)), id), lookText(look)); if (!p) { this.send(ws, { t: 'full' }); ws.close(4001, 'full'); return new Response(null, { status: 101, webSocket: client }); }
    this.keys.set(key, id); this.who.set(id, { name: p.name, player: known?.id || null, country: request.headers.get('x-country') || '' }); const old = this.socks.get(id); if (old) try { old.close(4002, 'again'); } catch { /* gone */ } this.socks.set(id, ws); this.send(ws, { t: 'you', id }); if (this.m.phase === 'ask' && this.card) this.send(ws, { t: 'q', ...this.card, ms: Math.max(500, this.m.ms - (Date.now() - this.m.from)) }); this.state();
    let count = 0, since = Date.now(); ws.addEventListener('message', e => { if (Date.now() - since > 1e4) { since = Date.now(); count = 0; } if (++count > 60 || typeof e.data !== 'string' || e.data.length > 200) return; let d; try { d = JSON.parse(e.data); } catch { return; } if (d && typeof d === 'object') this.hear(id, d, ws); });
    const bye = () => { if (this.socks.get(id) !== ws) return; this.socks.delete(id); this.m.leave(id); this.state(); if (!this.socks.size) { clearTimeout(this.timer); if (!['lobby', 'end'].includes(this.m.phase)) this.m.phase = 'end'; } else if (this.m.ready()) this.finish(); }; ws.addEventListener('close', bye); ws.addEventListener('error', bye);
    return new Response(null, { status: 101, webSocket: client });
  }
  hear(id, d, ws) {
    const m = this.m, free = ['lobby', 'end'].includes(m.phase);
    if (d.t === 'look' && free) { const l = readLook(d.look), p = m.players.get(id); if (l && p) { p.look = lookText(l); const n = cleanName(d.name); if (n) p.name = this.free(n, id); this.state(); } }
    else if (d.t === 'floor' && id === m.host && free && FLOORS[d.floor - 1]) { m.floor = d.floor; m.phase = 'lobby'; this.state(); }
    else if (d.t === 'go' && id === m.host && m.start(crypto.randomUUID())) { this.state(); this.all({ t: 'start', floor: m.floor }); this.after(3400, () => this.ask()); }
    else if (d.t === 'power') { const e = m.power(id); if (!e) return; const { secret, ...open } = e; this.all({ t: 'power', ...open }); if (secret != null) this.send(ws, { t: 'hide', i: secret }); if (e.more) this.after(m.ms - (Date.now() - m.from) + 500, () => this.finish()); this.state(); }
    else if (d.t === 'a' && m.pick(id, d.i, Date.now())) { this.all({ t: 'picked', id }); if (m.ready()) this.finish(); }
    else if (d.t === 'say' && SHOUTS[d.i]) this.all({ t: 'say', id, i: d.i });
  }
  ask() { this.card = this.m.ask(Date.now()); if (!this.card) return; this.all({ t: 'q', ...this.card }); this.after(this.card.ms + 500, () => this.finish()); }
  finish() { clearTimeout(this.timer); const r = this.m.resolve(); if (!r) return; this.all({ t: 'r', ...r }); if (r.over) this.after(1200, () => this.end()); else this.after(PAUSE, () => this.ask()); }
  async end() {
    const m = this.m, now = Date.now(), stars = m.stars(), list = m.here().map(p => ({ id: p.id, name: p.name, score: m.score(p), right: p.right })).sort((a, b) => b.score - a.score), total = list.reduce((a, p) => a + p.score, 0); this.all({ t: 'end', win: m.win, stars, list, total, team: this.name }); this.state();
    try { for (const p of list) { const w = this.who.get(p.id); if (w?.player) { const s = await saveFight(this.env, w.player, m.floor, p.score, stars, now); const ws = this.socks.get(p.id); if (s && ws) this.send(ws, { t: 'saved', ...s }); } await tally(this.env, now, w?.country, 'game').run(); } if (list.length > 1) await saveCrew(this.env, this.name, list.length, m.floor, total, now); } catch (e) { console.log('not saved', e.message); }
  }
}
