/* One fight for up to eight colleagues. Only rules here: no network and no clock, so it can be tested. The server holds the match, and the right answer leaves the server only after everybody has answered. */
import { CHARGE, clock, deckOf, FLOORS, HEROES, HP, readLook } from './rules.js';
export const SEATS = 8, SHOUTS = ['Nice one!', 'Help me!', 'Too easy.', 'Tea after this?'];
const powerOf = p => HEROES.find(h => h.id === readLook(p.look).hero).power;
export class Match {
  constructor() { this.players = new Map(); this.phase = 'lobby'; this.floor = 1; this.host = null; this.n = 0; }
  here() { return [...this.players.values()].filter(p => !p.away); }
  add(id, name, look) {
    const old = this.players.get(id); if (old) { old.away = false; if (this.phase === 'lobby' || this.phase === 'end') old.look = look; old.name = name; this.host ??= id; return old; }
    if (this.here().length >= SEATS) return null; for (const [k, p] of this.players) if (p.away && this.players.size >= SEATS) { this.players.delete(k); break; }
    const p = { id, name, look, away: false, ...this.fresh() }; this.players.set(id, p); this.host ??= id; return p;
  }
  fresh() { return { hp: HP, down: false, charge: 0, streak: 0, times: 1, boost: 0, dealt: 0, right: 0, pick: null }; }
  leave(id) { const p = this.players.get(id); if (!p) return; if (this.phase === 'lobby' || this.phase === 'end') this.players.delete(id); else p.away = true; if (this.host === id) this.host = this.here()[0]?.id ?? null; }
  start(seed) { const k = this.here(); if (!k.length || !['lobby', 'end'].includes(this.phase)) return false; for (const [id, p] of this.players) if (p.away) this.players.delete(id); else Object.assign(p, this.fresh()); this.deck = deckOf(this.floor, seed); this.n = 0; this.wall = false; this.max = this.foe = Math.round(FLOORS[this.floor - 1].hp * (.45 + .6 * k.length)); this.phase = 'wait'; return true; }
  /** The next question, without the right answer. */
  ask(now) { const c = this.deck[this.n]; if (!c || this.phase !== 'wait') return null; for (const p of this.players.values()) p.pick = null; this.phase = 'ask'; this.from = now; this.ms = clock(c, this.n) + (this.here().length > 1 ? 1500 : 0); return { n: this.n, q: c.q, o: c.o, ask: c.ask, ms: this.ms }; }
  /** A full power. In a team, soup, wall and slow motion are for everybody. */
  power(id) {
    const p = this.players.get(id); if (this.phase !== 'ask' || !p || p.down || p.pick || p.charge < CHARGE) return null; p.charge = 0; const w = powerOf(p), c = this.deck[this.n], e = { id, power: w };
    if (w === 'double') p.times = 2; if (w === 'combo') p.boost = 3; if (w === 'shield') this.wall = true; if (w === 'time') { this.ms += 7000; e.more = 7000; } if (w === 'heal') for (const x of this.here()) if (!x.down) x.hp = Math.min(HP, x.hp + 25); if (w === 'half') e.secret = c.o.findIndex((_, i) => i !== c.right); return e;
  }
  pick(id, choice, now) { const p = this.players.get(id); if (this.phase !== 'ask' || !p || p.pick || !Number.isInteger(choice) || choice < 0 || choice >= this.deck[this.n].o.length || now - this.from > this.ms + 700) return false; p.pick = { choice, ms: now - this.from }; return true; }
  ready() { return this.phase === 'ask' && this.here().every(p => p.pick); }
  /** Everybody has answered, or the time is over. */
  resolve() {
    if (this.phase !== 'ask') return null; const c = this.deck[this.n], hit = FLOORS[this.floor - 1].hit, list = []; let used = false;
    for (const p of this.here()) {
      const ok = p.pick?.choice === c.right, e = { id: p.id, ok, choice: p.pick?.choice ?? -1, dmg: 0, hurt: 0, blocked: false, up: false, crit: false };
      if (p.down) { if (ok) { p.down = false; p.hp = 35; e.up = true; } }
      else if (ok) { e.dmg = Math.round((12 + 6 * Math.max(0, 1 - p.pick.ms / this.ms) + Math.min(6, p.streak * 1.5) + (p.boost ? 7 : 0)) * p.times); e.crit = p.times > 1 || p.boost > 0 || p.pick.ms < this.ms * .2; p.times = 1; if (p.boost) p.boost--; p.streak++; p.right++; p.charge = Math.min(CHARGE, p.charge + 1); const d = Math.min(e.dmg, this.foe); p.dealt += d; this.foe -= d; }
      else { p.streak = 0; if (this.wall) { e.blocked = used = true; } else { e.hurt = hit; p.hp = Math.max(0, p.hp - hit); if (!p.hp) p.down = true; } }
      list.push({ ...e, hp: p.hp, down: p.down, charge: p.charge });
    }
    if (used) this.wall = false; this.n++; const here = this.here(), win = this.foe <= 0, lost = !win && (here.every(p => p.down) || this.n >= this.deck.length); this.phase = win || lost ? 'end' : 'wait'; this.win = win; return { right: c.right, why: c.why, list, foe: this.foe, over: win || lost, win };
  }
  score(p) { return p.dealt + (this.win ? 50 + p.hp + this.floor * 20 : 0); }
  stars() { const h = this.here(); if (!this.win || !h.length) return 0; const a = h.reduce((x, p) => x + p.hp, 0) / h.length; return a >= 65 ? 3 : a >= 30 ? 2 : 1; }
  look() { return { phase: this.phase, floor: this.floor, host: this.host, foe: this.foe, max: this.max, players: this.here().map(p => ({ id: p.id, name: p.name, look: p.look, hp: p.hp, down: p.down, charge: p.charge, picked: !!p.pick })) }; }
}
