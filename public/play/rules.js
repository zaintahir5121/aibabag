/* The rules of the Office Tower. The browser plays with this file and the server counts the same fight again with it. */
import { deal, dice, GAMES } from '../modes/games.js';
export const HEROES = [
  { id: 'coffee', name: 'Captain Coffee', role: 'Keeps the office awake', power: 'double', pname: 'Double shot', line: 'Your next hit is twice as strong.' },
  { id: 'sheet', name: 'Nina Numbers', role: 'Sees every wrong cell', power: 'half', pname: 'Filter', line: 'Removes a wrong answer.' },
  { id: 'staple', name: 'Sir Stapler', role: 'Knight of the paper', power: 'combo', pname: 'Rapid fire', line: 'Your next three hits are stronger.' },
  { id: 'wall', name: 'Layla Firewall', role: 'Nothing gets past her', power: 'shield', pname: 'Firewall', line: 'Blocks the next attack.' },
  { id: 'dj', name: 'DJ Deadline', role: 'Finds time that is not there', power: 'time', pname: 'Slow motion', line: 'Twice the time for one question.' },
  { id: 'chef', name: 'Chef Idea', role: 'Cooks plans from nothing', power: 'heal', pname: 'Hot soup', line: 'Gives you 30 health.' },
];
export const FLOORS = [
  { n: 1, foe: 'Meeting Monster', topic: 'Office language', deck: 'speak', hp: 100, hit: 16, says: 'This could have been an email. But no.', bye: 'Meeting closed. Finally.' },
  { n: 2, foe: 'Phish Shark', topic: 'False emails and tricks', deck: 'trap', hp: 115, hit: 18, says: 'You won a prize! Just click me.', bye: 'Reported, blocked, deleted.' },
  { n: 3, foe: 'Leaky Octopus', topic: 'What you may paste into AI', deck: 'paste', hp: 130, hit: 18, says: 'Give me your secrets. I have eight arms.', bye: 'The secrets stay in the office.' },
  { n: 4, foe: 'Robot Know-All', topic: 'Working well with AI', deck: 'brain', hp: 135, hit: 20, says: 'I am 100 percent sure. I am always sure.', bye: 'It was sure. It was wrong.' },
  { n: 5, foe: 'Jetlag Dragon', topic: 'The world of business', deck: 'world', hp: 150, hit: 20, says: 'Your call is at 3 in the morning.', bye: 'Good night, dragon.' },
  { n: 6, foe: 'The Deadline', topic: 'Everything together', deck: 'all', hp: 190, hit: 22, says: 'I was yesterday.', bye: 'Done before lunch. A legend.' },
];
export const SKINS = 5, COATS = 6, CHARGE = 3, HP = 100;
/** A hero as a short text, for example "coffee-2-4". */
export const readLook = s => { const [h, a, b] = String(s || '').split('-'), hero = HEROES.find(x => x.id === h); return hero ? { hero: h, skin: Math.min(SKINS - 1, Math.max(0, a | 0)), coat: Math.min(COATS - 1, Math.max(0, b | 0)) } : null; };
export const lookText = l => `${l.hero}-${l.skin}-${l.coat}`;
const DECKS = ['speak', 'trap', 'paste', 'brain', 'world'];
const cardsOf = (g, seed) => deal(g, seed).map(c => ({ q: c.q, o: GAMES[g].two || c.o, right: c.right, why: c.why, ask: GAMES[g].ask, game: g }));
export function deckOf(floor, seed) { const f = FLOORS[floor - 1]; if (f.deck !== 'all') return cardsOf(f.deck, seed); const d = DECKS.map(g => cardsOf(g, seed)), r = dice('mix' + seed), out = []; for (let i = 0; i < 40; i++) { const k = d[(i + Math.floor(r() * 2)) % d.length]; if (k.length) out.push(k.shift()); } return out; }
const TIME = { speak: [11000, 6500], trap: [10000, 6000], paste: [8000, 4500], brain: [26000, 16000], world: [11000, 6500] };
export const clock = (card, i, slow) => { const [a, b] = TIME[card.game]; return Math.max(b, Math.round(a * Math.pow(.97, i))) * (slow ? 2 : 1); };
export const begin = (floor, look) => ({ floor, hero: look.hero, hp: HP, foe: FLOORS[floor - 1].hp, max: FLOORS[floor - 1].hp, streak: 0, charge: 0, shield: false, times: 1, boost: 0, helped: false, dealt: 0, right: 0, n: 0, over: false, win: false });
/** The power is used before the answer. */
export function usePower(s) { if (s.over || s.charge < CHARGE) return null; s.charge = 0; const p = HEROES.find(h => h.id === s.hero).power; if (p === 'heal') s.hp = Math.min(HP, s.hp + 30); if (p === 'shield') s.shield = true; if (p === 'double') s.times = 2; if (p === 'combo') s.boost = 3; return p; }
/** One answer. Returns what happened, for the animation. choice -1: too slow. */
export function answer(s, card, choice, ms, slow) {
  const max = clock(card, s.n, slow), ok = choice === card.right && ms <= max + 400, e = { ok, dmg: 0, hurt: 0, blocked: false, help: false, crit: false }; s.n++;
  if (ok) { e.dmg = Math.round((12 + 6 * Math.max(0, 1 - ms / max) + Math.min(6, s.streak * 1.5) + (s.boost ? 7 : 0)) * s.times); e.crit = s.times > 1 || s.boost > 0 || ms < max * .22; s.times = 1; if (s.boost) s.boost--; s.streak++; s.right++; s.charge = Math.min(CHARGE, s.charge + 1); s.dealt += Math.min(e.dmg, s.foe); s.foe = Math.max(0, s.foe - e.dmg); }
  else { s.streak = 0; if (s.shield) { s.shield = false; e.blocked = true; } else { e.hurt = FLOORS[s.floor - 1].hit; s.hp = Math.max(0, s.hp - e.hurt); } if (!s.helped && s.hp <= 34) { s.helped = e.help = true; s.hp += 20; const d = 8; /* the parrot helps once */ s.dealt += Math.min(d, s.foe); s.foe = Math.max(0, s.foe - d); } }
  if (s.foe <= 0) { s.over = s.win = true; } else if (s.hp <= 0) s.over = true; return e;
}
export const scoreOf = s => s.dealt + (s.win ? 50 + Math.min(HP, s.hp) + s.floor * 20 : 0), starsOf = s => !s.win ? 0 : s.hp >= 70 ? 3 : s.hp >= 35 ? 2 : 1;
/** Counts a whole fight. acts: [[choice, milliseconds, power used 0 or 1]] */
export function replay(floor, look, seed, acts) { const deck = deckOf(floor, seed), s = begin(floor, look); let time = 0, fastest = 9999; for (const a of (Array.isArray(acts) ? acts : []).slice(0, 60)) { if (s.over || s.n >= deck.length) break; const ms = Math.max(0, Number(a?.[1]) || 0), p = a?.[2] ? usePower(s) : null; time += ms; fastest = Math.min(fastest, ms); answer(s, deck[s.n], a?.[0], ms, p === 'time'); } return { s, score: scoreOf(s), stars: starsOf(s), time, fastest }; }
