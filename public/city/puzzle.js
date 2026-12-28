/* The cable puzzle of the power station. Turn the pieces until the power reaches every lamp. A piece has four sides: 1 up, 2 right, 4 down, 8 left. */
import { seeded } from './plan.js';
export const SIZE = 5; const DIR = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
export const turned = (m, n) => { for (let i = 0; i < (n & 3); i++) m = (m << 1 | m >> 3) & 15; return m; };
/** Makes a net without circles, then turns the pieces. The first piece of the middle row is the generator. */
export function makePuzzle(seed) {
  const r = seeded(seed), cells = Array(SIZE * SIZE).fill(0), root = 2 * SIZE, seen = new Set([root]), open = [root];
  while (open.length) { const k = r() < .7 ? open.length - 1 : Math.floor(r() * open.length), c = open[k], x = c % SIZE, y = Math.floor(c / SIZE), ways = DIR.filter(([dx, dy]) => x + dx >= 0 && x + dx < SIZE && y + dy >= 0 && y + dy < SIZE && !seen.has(c + dx + dy * SIZE)); if (!ways.length) { open.splice(k, 1); continue; } const [dx, dy, a, b] = ways[Math.floor(r() * ways.length)], n = c + dx + dy * SIZE; cells[c] |= a; cells[n] |= b; seen.add(n); open.push(n); }
  const lamps = cells.flatMap((m, i) => i !== root && [1, 2, 4, 8].includes(m) ? [i] : []), turns = cells.map((m, i) => i === root ? 0 : 1 + Math.floor(r() * 3)); return { root, lamps, cells: cells.map((m, i) => turned(m, turns[i])), turns };
}
/** Which pieces have power now? */
export function lit(p) { const on = new Set([p.root]), open = [p.root]; while (open.length) { const c = open.pop(), x = c % SIZE, y = Math.floor(c / SIZE); for (const [dx, dy, a, b] of DIR) { const n = c + dx + dy * SIZE; if (!(p.cells[c] & a) || x + dx < 0 || x + dx >= SIZE || y + dy < 0 || y + dy >= SIZE || on.has(n) || !(p.cells[n] & b)) continue; on.add(n); open.push(n); } } return on; }
export const solved = p => { const on = lit(p); return p.lamps.every(l => on.has(l)); };
export const turn = (p, i) => { p.cells[i] = turned(p.cells[i], 1); };
