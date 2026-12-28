/* What the browser remembers. Everything that comes back from the browser is checked first. */
import { CUPS } from './plan.js';
export const VERSION = 1, LAST = 8, SHOP = [
  { id: 'engine', name: 'Stronger engine', line: 'Every car is faster.', price: [80, 160], max: 2 }, { id: 'tyres', name: 'Better tyres', line: 'Corners are easier.', price: [70], max: 1 },
  { id: 'shoes', name: 'Running shoes', line: 'You run faster.', price: [50], max: 1 }, { id: 'flask', name: 'Strong tea flask', line: 'You spill half as much tea.', price: [60], max: 1 }, { id: 'gt', name: 'Mango GT', line: 'The fastest car in the city. It comes when you call.', price: [350], max: 1 },
];
export const COLORS = [['Mango', 0xffa21f], ['Red', 0xd8292f], ['Blue', 0x1c55c8], ['Green', 0x0f8a62], ['Pink', 0xf04e8c], ['Sky', 0x37b6e6]];
export const fresh = () => ({ v: VERSION, m: 0, coins: 0, up: {}, paint: 3, cups: [], jumps: {}, way: '', end: '', done: false, stats: { time: 0, metres: 0, crashes: 0, fares: 0, spilled: 0, learned: 0 }, best: {} });
const int = (v, a, b, d = a) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : d;
export function read(raw) {
  const s = fresh(); if (!raw || typeof raw !== 'object' || raw.v !== VERSION) return s; s.m = int(raw.m, 0, LAST); s.coins = int(raw.coins, 0, 999999); for (const x of SHOP) { const n = int(raw.up?.[x.id], 0, x.max); if (n) s.up[x.id] = n; } s.paint = int(raw.paint, 0, COLORS.length - 1, 3); if (Array.isArray(raw.cups)) s.cups = [...new Set(raw.cups)].filter(c => Number.isInteger(c) && c >= 0 && c < CUPS.length);
  for (let i = 0; i < 5; i++) { const j = raw.jumps?.[i]; if (Number.isFinite(j) && j > 0) s.jumps[i] = Math.min(j, 200); } s.way = ['quiet', 'loud'].includes(raw.way) ? raw.way : ''; s.end = ['free', 'plan', 'learn'].includes(raw.end) ? raw.end : ''; s.done = raw.done === true && s.m === LAST; for (const k in s.stats) s.stats[k] = Number.isFinite(raw.stats?.[k]) ? Math.max(0, raw.stats[k]) : 0; for (let i = 0; i < LAST; i++) { const b = raw.best?.[i]; if (Number.isFinite(b) && b > 0) s.best[i] = b; } return s;
}
export const priceOf = (s, x) => (s.up[x.id] || 0) >= x.max ? null : x.price[s.up[x.id] || 0];
export function buy(s, id) { const x = SHOP.find(q => q.id === id), p = x && priceOf(s, x); if (p == null || s.coins < p) return false; s.coins -= p; s.up[id] = (s.up[id] || 0) + 1; return true; }
