/* The games on the main page, and the points of the small ones. The browser and the server use the same rules. */
import { count, deal, dice } from '../modes/games.js';
export const LIST = [
  { id: 'tower', name: 'Office Tower', line: 'Fight six office monsters with your brain, alone or with up to 8 colleagues.', learn: 'False emails, safe data, AI, office language' },
  { id: 'brawl', name: 'Monster Brawl', line: 'Choose your office tool, then shoot, jump and block. Six monsters, no questions.', how: 'Low things: jump. High things: block', learn: 'Good reflexes for Monday morning' },
  { id: 'run', name: 'Coffee Run', line: 'Run, jump, grab the coffee, and take the right door.', how: 'Arrows or swipe: left, right, up to jump', learn: 'Office language' },
  { id: 'toss', name: 'Paper Toss', line: 'The bin is far, the fan is strong, and the boss is not looking.', how: 'Press at the right moment', learn: 'Nothing. It is just very good for you' },
  { id: 'race', name: 'Chair Race', line: 'Type faster, roll faster. Three rivals want your chair.', how: 'Type the sentence', learn: 'Typing, and wise rules for work' },
  { id: 'inbox', name: 'Inbox Rush', line: 'Real email or trap? Into the tray, or into the shredder.', how: 'Left: shredder. Right: tray', learn: 'Seeing false emails' },
  { id: 'flower', name: 'Flower Memory', line: 'Baba G’s flower shows you colours. Can your head keep them?', how: 'Watch, then repeat', learn: 'Concentration' },
];
/* The big one has its own page. */
export const CITY = { id: 'city', name: 'Baba G City', line: 'An open 3D city with eight missions. Win back the seven letters of the guru who knows everything, and use his powers.', learn: 'False emails, safe data, good questions for an AI', href: '/city/' };
export const SMALL = ['brawl', 'run', 'toss', 'race', 'inbox', 'flower'], TOP = 600;
/* Chair Race */
const LINES = ['Never paste a password into a chat.', 'Read the email twice before you send it.', 'A short meeting is a gift to everybody.', 'Ask one clear question at a time.', 'Check the number before you share it.', 'The best tool is the one you use.', 'Take the names out before you ask AI.', 'If it sounds too good, call the sender.', 'Write it down, then go home on time.', 'A good example beats ten long rules.', 'Say thank you before you say please.', 'Drink water, stand up, look out the window.', 'Save your work before you try something new.', 'A quick answer is not always a good answer.', 'Nobody reads a report without a summary.', 'Turn the camera on and the phone off.', 'Open the source and find the sentence.', 'Your boss does not need gift cards.', 'Small steps finish big projects.', 'Tell the team before you change the plan.'];
export const linesOf = seed => { const r = dice('race' + seed), a = [...LINES], out = []; while (out.length < 4) out.push(a.splice(Math.floor(r() * a.length), 1)[0]); return out; };
export const signs = seed => linesOf(seed).join('').length; const FASTEST = 14; /* signs in a second: about 170 words in a minute */
/** When each rival arrives, in milliseconds. */
export const rivals = seed => { const r = dice('rival' + seed), n = signs(seed); return [24, 36, 52].map(w => Math.round(n / (w * 5 / 60) * 1000 * (.93 + r() * .14))); };
export function raceScore(seed, ms, wrong) { const n = signs(seed), wpm = Math.round(n / 5 / (ms / 60000)), place = 1 + rivals(seed).filter(t => t < ms).length, exact = Math.max(0, 1 - wrong / n); return { wpm, place, exact: Math.round(exact * 100), score: Math.min(TOP, Math.round(wpm * 3 * exact + [150, 90, 40, 0][place - 1])) }; }
/* Paper Toss: 45 seconds. throws: 1 for in, 0 for out */
export const TOSS = 45000; export const tossScore = t => { let s = 0, row = 0, hits = 0; for (const x of t) if (x) { row++; hits++; s += 10 + Math.min(20, (row - 1) * 4); } else row = 0; return { score: Math.min(TOP, s), hits }; };
/* Coffee Run */
export const runScore = r => ({ score: Math.min(TOP, r.cups * 4 + r.doors * 30 + Math.floor(r.metres / 12)) });
/* Monster Brawl: funny office tools, all homemade. dmg for one hit, gap in seconds */
export const GEAR = [
  { id: 'pistol', name: 'Rubber-band pistol', short: 'Pistol', line: 'Very fast, but light.', dmg: 5, gap: .34 },
  { id: 'chaku', name: 'Letter-opener chaku', short: 'Chaku', line: 'Strong. You run to the monster, so watch out.', dmg: 17, gap: 1 },
  { id: 'boomerang', name: 'Tape boomerang', short: 'Boomerang', line: 'Hits twice: on the way there and back.', dmg: 8, gap: 1.05 },
  { id: 'balloon', name: 'Water-balloon launcher', short: 'Balloon', line: 'Slow, but wet monsters get slow too.', dmg: 18, gap: 1.35 },
];
export const foeHp = n => 90 + n * 30;
export const brawlScore = r => ({ score: Math.min(TOP, r.kills * 70 + Math.min(120, r.dodges * 4) + (r.kills === 6 ? Math.round(r.hp * .6) : 0)) });
const int = (v, max) => Number.isFinite(+v) && +v >= 0 ? Math.min(max, Math.floor(+v)) : 0;
/** Counts a small game from what the browser says. ms: the time since the server dealt the game. null: not possible. */
export function judge(id, seed, d, ms) {
  if (id === 'inbox') { const c = count('trap', seed, d?.answers); return !c.played || c.fastest < 200 || c.time > ms + 4000 ? null : { score: Math.min(TOP, c.score) }; }
  if (id === 'flower') { const c = count('flower', seed, d?.answers); return !c.played && !d?.answers?.length || c.good && c.fastest < 90 || c.time > ms + 4000 ? null : { score: Math.min(TOP, c.score) }; }
  if (id === 'race') { const t = int(d?.ms, 36e5), w = int(d?.wrong, 999); return !t || t > ms + 3000 || signs(seed) / (t / 1000) > FASTEST ? null : raceScore(seed, t, w); }
  if (id === 'toss') { const t = Array.isArray(d?.throws) ? d.throws.slice(0, 60).map(x => x ? 1 : 0) : []; return !t.length || t.length > Math.min(ms, TOSS + 3000) / 1000 + 1 ? null : tossScore(t); }
  if (id === 'brawl') { const s = ms / 1000 + 3, r = { kills: int(d?.kills, 99), dodges: int(d?.dodges, 9999), hp: int(d?.hp, 100) }; let need = 0; for (let n = 1; n <= Math.min(6, r.kills); n++) need += foeHp(n) / 40; return !Number.isFinite(+d?.kills) || r.kills > 6 || need > s || r.dodges > s * 1.6 ? null : brawlScore(r); }
  if (id === 'run') { const s = ms / 1000 + 3, r = { cups: int(d?.cups, 9999), doors: int(d?.doors, 999), metres: int(d?.metres, 99999) }; return r.metres < 1 || r.metres > s * 21 || r.cups > s * 2.2 || r.doors > s / 9 + 1 ? null : runScore(r); }
  return null;
}
export { deal };
