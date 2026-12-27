/* All games, in one place. The browser and the server use the same file: the server deals the round and counts the points again. */
import { CARDS } from './game-data.js'; import { SPEAK, TRAPS } from './cards-trap.js'; import { BANK } from './quiz-data.js'; import { ROWS } from './world-cards.js';
export const GAMES = {
  paste: { name: 'Paste or stop?', line: 'Is it safe for a public AI?', ask: 'Is it safe for a public AI?', two: ['Stop', 'Paste'], time: 5200, min: 2300, cards: CARDS.map(([q, ok, why]) => ({ q, right: ok, why })) },
  trap: { name: 'Real or trap?', line: 'Find the false emails and tricks', ask: 'Real, or a trap?', two: ['Trap', 'Real'], time: 7000, min: 3300, cards: TRAPS.map(([q, ok, why]) => ({ q, right: ok, why })) },
  speak: { name: 'Office language', line: 'What do they really mean?', ask: 'What does it really mean?', time: 9000, min: 4500, cards: SPEAK.map(([q, ...o]) => ({ q, o, right: 0, why: `It means: ${o[0].charAt(0).toLowerCase()}${o[0].slice(1)}.` })) },
  brain: { name: 'Beat the guru', line: 'Are you good with AI at work?', ask: 'What would a guru do?', time: 24000, min: 14000, cards: BANK.map(([, q, o, why]) => ({ q, o, right: 0, why })) },
  world: { name: 'World office', line: 'Capitals and currencies for meetings', ask: 'Your colleagues are everywhere. Where?', time: 9000, min: 4200, cards: null },
  flower: { name: 'Flower memory', line: 'Remember the colours of the flower', ask: 'Watch, then repeat.', memory: true },
};
export const IDS = Object.keys(GAMES), LIVES = 3, COLORS = ['Red', 'Yellow', 'Blue', 'Pink'];
/** Always the same numbers for the same seed. */
export function dice(seed) { let a = 0; for (const c of String(seed)) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mix = (a, r) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
function worldCards(r) { return mix(ROWS, r).slice(0, 44).map(([name, cap, cur, region], i) => { const near = mix(ROWS.filter(x => x[0] !== name && x[3] === region), r).concat(mix(ROWS.filter(x => x[0] !== name && x[3] !== region), r)); if (i % 2 && cur) { const o = [cur]; for (const n of near) if (n[2] && !o.includes(n[2]) && o.length < 3) o.push(n[2]); return { q: `You pay a supplier in ${name}. Which currency?`, o, right: 0, why: `${name} uses ${cur}.` }; } return { q: `The meeting is in the capital of ${name}. Where do you fly?`, o: [cap, near[0][1], near[1][1]], right: 0, why: `${cap} is the capital of ${name}.` }; }); }
/** The whole round for one seed. */
export function deal(id, seed) {
  const g = GAMES[id], r = dice(id + seed); if (g.memory) return Array.from({ length: 60 }, () => Math.floor(r() * 4));
  return mix(g.cards || worldCards(r), r).map(c => { if (!c.o) return { q: c.q, right: c.right, why: c.why }; const o = mix(c.o, r); return { q: c.q, o, right: o.indexOf(c.o[c.right]), why: c.why }; });
}
export const limit = (id, n) => { const g = GAMES[id]; return Math.max(g.min, Math.round(g.time * Math.pow(.965, n))); };
export const points = (streak, left) => 10 + Math.min(10, Math.floor(streak / 3) * 2) + Math.round(Math.max(0, Math.min(1, left)) * 5);
/** Counts a round. answers: [[choice or -1, milliseconds]]; for the flower: [[colours pressed in one turn], milliseconds]. */
export function count(id, seed, answers) {
  const deck = deal(id, seed); let score = 0, streak = 0, lives = LIVES, n = 0, good = 0, time = 0; const list = Array.isArray(answers) ? answers.slice(0, 80) : [];
  if (GAMES[id].memory) { for (const a of list) { const press = Array.isArray(a?.[0]) ? a[0] : []; time += Math.max(0, Number(a?.[1]) || 0); if (n >= deck.length || press.length !== n + 1 || press.some((p, i) => p !== deck[i])) break; n++; good++; score += 8 + n * 2; } return { score, good, played: n, time, fastest: good ? time / (good * (good + 1) / 2) : 9999 }; }
  let fastest = 9999; for (const a of list) { if (!lives || n >= deck.length) break; const ms = Math.max(0, Number(a?.[1]) || 0), max = limit(id, n), c = deck[n++]; time += ms; fastest = Math.min(fastest, ms); if (a?.[0] === c.right && ms <= max + 400) { streak++; good++; score += points(streak, 1 - ms / max); } else { streak = 0; lives--; } }
  return { score, good, played: n, time, fastest };
}
export const gameOfDay = now => IDS[Math.floor(now / 864e5) % IDS.length];
export const rank = s => s >= 500 ? ['Guru of the office', 'I need a second chair for you.'] : s >= 280 ? ['Very dangerous player', 'My beard is nervous.'] : s >= 120 ? ['Not bad at all', 'You drink good tea.'] : ['Warm-up round', 'The parrot also began like this.'];
/* Names come from here, so nobody can write a bad word and nobody shows a real name. */
const A = 'Brave Calm Clever Cosmic Curious Dancing Early Flying Friendly Funny Gentle Golden Happy Hidden Honest Humble Jolly Kind Lucky Magic Merry Mighty Noble Patient Polite Proud Quick Quiet Royal Shiny Silent Sleepy Smart Snowy Speedy Sunny Super Swift Tiny Wise'.split(' '), B = 'Mango Teapot Parrot Tiger Dolphin Coconut Falcon Panda Pepper Turtle Biscuit Comet Lantern Papaya Penguin Rocket Samosa Sparrow Stapler Sunflower Tractor Umbrella Violin Walnut Yak Zebra Camel Durian Eagle Fox Giraffe Hamster Koala Lemon Moon Noodle Octopus Pancake Rabbit Spoon'.split(' ');
export const NAMES = A.length * B.length; export const nameOf = n => `${A[n % A.length]} ${B[Math.floor(n / A.length) % B.length]}`;
