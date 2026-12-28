/* The map of Baba G City as plain numbers. No drawing here, so that the tests can check every place.
   x grows to the east, z grows to the south, one unit is one metre. Cars keep to the left. */
export const XS = [-214, -138, -62, 18, 98, 174], ZS = [-190, -114, -38, 38, 114, 190], ROAD = 7, WALK = 4, LANE = 3.3;
export const LAND = { x0: -262, x1: 190, z0: -206, z1: 206 }, PIER = { x0: -338, x1: -255, z0: -9, z1: 9 }, SAND = -236;
export const KIND = [ /* north to south, west to east */
  ['hotel', 'flats', 'office', 'power', 'dock'],
  ['hotel', 'market', 'office', 'office', 'garage'],
  ['hotel', 'park', 'plaza', 'office', 'flats'],
  ['hotel', 'shops', 'yard', 'stunt', 'flats'],
  ['hotel', 'flats', 'shops', 'flats', 'dock'],
];
export const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const blockOf = (c, r) => ({ c, r, kind: KIND[r][c], x0: XS[c] + ROAD, x1: XS[c + 1] - ROAD, z0: ZS[r] + ROAD, z1: ZS[r + 1] - ROAD });
export const BLOCKS = KIND.flatMap((row, r) => row.map((_, c) => blockOf(c, r)));

/* Places of the story. h: the direction in which somebody stands there (0 looks south, a quarter turn looks east). */
export const PLACE = {
  start: { x: -228, z: 34, h: 0 }, stall: { x: -226.4, z: 76, h: -Math.PI / 2, name: 'Baba G’s tea stall' }, rani: { x: -217, z: 85, h: Math.PI },
  chef: { x: -100, z: -48.5, h: 0, name: 'Night market' }, nina: { x: 27.2, z: -76, h: -Math.PI / 2, name: 'Numbers House' }, dj: { x: -204.8, z: -76, h: -Math.PI / 2, name: 'Parrot Radio' },
  layla: { x: -22, z: 47.4, h: Math.PI, name: 'Firewall House' }, stapler: { x: 109, z: -76, h: -Math.PI / 2, name: 'Sir Stapler’s garage' }, gate: { x: 58, z: -124, h: 0, name: 'Power station' }, panel: { x: 58, z: -143.4, h: Math.PI, name: 'Control room' },
  plaza: { x: -22, z: 29, h: Math.PI, name: 'Baba G Tower' }, race: { x: -217.3, z: 104, h: Math.PI, name: 'Beach Road' }, van: { x: 58, z: -34.7, h: Math.PI / 2 },
};
export const TOWER = { x: -22, z: 0, half: 6.5 }, STALL = { x: -231.5, z: 76 };
export const RACE = [[-214, 40], [-214, -38], [-214, -114], [-138, -114], [-62, -114], [18, -114], [18, -38], [98, -38], [174, -38], [174, 38], [174, 114], [98, 114], [18, 114], [-62, 114], [-138, 114], [-214, 114], [-214, 96]];
export const RAMPS = [{ x: 42, z: 62, a: 0 }, { x: 74, z: 90, a: Math.PI }, { x: -248, z: -70, a: Math.PI }, { x: 136, z: 136, a: 0 }, { x: -40, z: -201.5, a: Math.PI / 2 }].map((r, id) => ({ ...r, id, l: 9, w: 5.4, h: 2.7 }));
export const CUPS = [[-332, 0], [-300, 7], [-250, -150], [-245, 150], [-100, 0], [-122, -24], [-22, -27], [8, 27], [-48, 52], [2, 66], [58, -178], [30, -128], [184, -198], [184, 198], [108, 180], [-226, -200], [-22, 202], [80, 50], [163, -50], [-126, -100]];
/* three clues in the yard of Firewall House */
export const CLUES = [[-46, 72], [-4, 73], [-39, 53]];
/* the overtime machines on the square, for the quiet way in */
export const MACHINES = [[-47, -22], [3, -22], [-46, 20]];

const solid = [], add = (x0, x1, z0, z1, h, o) => { const b = { x0, x1, z0, z1, h, ...o }; solid.push(b); return b; };
export const buildings = [], stalls = [], boxes = [], walls = [], trees = [], palms = [], tanks = [];
const FACE = { 0: [0, -1], 1: [1, 0], 2: [0, 1], 3: [-1, 0] };
function house(r, x0, x1, z0, z1, h, style, faces) { const b = add(x0, x1, z0, z1, h, { style, faces, seed: r() }); buildings.push(b); return b; }
(function lay() {
  for (const b of BLOCKS) {
    const r = seeded(b.c * 31 + b.r * 7 + 5), i = { x0: b.x0 + WALK + .6, x1: b.x1 - WALK - .6, z0: b.z0 + WALK + .6, z1: b.z1 - WALK - .6 }, w = i.x1 - i.x0, d = i.z1 - i.z0;
    if (['hotel', 'flats', 'office', 'shops'].includes(b.kind)) {
      const n = b.kind === 'office' ? 2 : 3, m = b.kind === 'office' ? 2 : 3, cut = (len, k) => { const a = [0]; for (let j = 1; j < k; j++) a.push(len * (j / k + (r() - .5) * .12)); a.push(len); return a; }, cx = cut(w, n), cz = cut(d, m), high = { hotel: [13, 30], flats: [11, 25], office: [34, 74], shops: [7, 14] }[b.kind];
      for (let a = 0; a < n; a++) for (let c = 0; c < m; c++) {
        if (n === 3 && a === 1 && c === 1) continue; const gap = r() < .3 ? 1.6 : .15, faces = [c === 0 && 0, a === n - 1 && 1, c === m - 1 && 2, a === 0 && 3].filter(f => f !== false);
        house(r, i.x0 + cx[a] + (a ? gap : 0), i.x0 + cx[a + 1], i.z0 + cz[c] + (c ? gap : 0), i.z0 + cz[c + 1], high[0] + r() * r() * (high[1] - high[0]) + r() * 3, { hotel: 0, flats: 2, office: r() < .5 ? 1 : 3, shops: 2 }[b.kind], faces);
      }
    } else if (b.kind === 'market') {
      for (let a = 0; a < 5; a++) for (let c = 0; c < 4; c++) { const x = b.x0 + 9 + a * 11, z = b.z0 + 9 + c * 12.4; if (a === 2 && c === 3) continue; stalls.push({ x, z, k: a * 4 + c }); add(x - 2.2, x + 2.2, z - 1.4, z + 1.4, 3); }
      stalls.push({ x: -100, z: -54, k: 99 }); add(-103, -97, -55.6, -52.2, 3.4);
    } else if (b.kind === 'park') {
      for (let k = 0; k < 34; k++) { const x = b.x0 + 6 + r() * (b.x1 - b.x0 - 12), z = b.z0 + 6 + r() * (b.z1 - b.z0 - 12); if (Math.hypot(x + 100, z) < 15 || Math.abs(x + 100) < 3.4 || Math.abs(z) < 3.4 || CUPS.some(c => Math.hypot(c[0] - x, c[1] - z) < 3) || trees.some(t => Math.hypot(t.x - x, t.z - z) < 4)) continue; trees.push({ x, z, s: .8 + r() * .7 }); add(x - .35, x + .35, z - .35, z + .35, 6); }
    } else if (b.kind === 'plaza') {
      add(TOWER.x - TOWER.half, TOWER.x + TOWER.half, TOWER.z - TOWER.half, TOWER.z + TOWER.half, 78);
    } else if (b.kind === 'yard') {
      house(r, b.x0 + 5, b.x1 - 5, 80, b.z1 - 5, 17, 3, [0, 2]); const z = 49.6; for (const [x0, x1, z0, z1] of [[b.x0 + 5, -29, z, z + .7], [-15, b.x1 - 5, z, z + .7], [b.x0 + 5, b.x0 + 5.7, z, 80], [b.x1 - 5.7, b.x1 - 5, z, 80]]) { walls.push(add(x0, x1, z0, z1, 2.2)); }
      for (const [x, z1] of [[-40, 62], [-22, 66], [-6, 61]]) { boxes.push({ x, z: z1, w: 5, d: 2.4, h: .9, plant: 1 }); add(x - 2.5, x + 2.5, z1 - 1.2, z1 + 1.2, .9); }
    } else if (b.kind === 'stunt') {
      house(r, b.x0 + 5, b.x0 + 17, b.z1 - 14, b.z1 - 5, 6, 2, [2]);
    } else if (b.kind === 'garage') {
      house(r, 124, b.x1 - 5, b.z0 + 5, b.z1 - 5, 9, 2, [3, 1]);
    } else if (b.kind === 'power') {
      for (const [x, z] of [[38, -164], [78, -164]]) { tanks.push({ x, z, r: 9, h: 24 }); add(x - 7.6, x + 7.6, z - 7.6, z + 7.6, 24); } house(r, 51, 65, -156, -145.4, 5, 3, []);
      for (const [x0, x1, z0, z1] of [[b.x0 + 4.4, 51, b.z1 - 5, b.z1 - 4.6], [65, b.x1 - 4.4, b.z1 - 5, b.z1 - 4.6]]) walls.push(add(x0, x1, z0, z1, 2.4, { fence: 1 }));
    } else if (b.kind === 'dock') {
      for (let a = 0; a < 3; a++) for (let c = 0; c < 5; c++) { const x = b.x0 + 13 + a * 18, z = b.z0 + 9 + c * 11, n = Math.floor(r() * 3.4); if (!n || RAMPS.some(p => Math.hypot(p.x - x, p.z - z) < 13) || Math.abs(x - 136) < 5 && b.r === 4) continue; boxes.push({ x, z, w: 11, d: 4.4, h: n * 3, stack: n, seed: r() }); add(x - 5.5, x + 5.5, z - 2.2, z + 2.2, n * 3); }
    }
  }
  add(STALL.x - 2.1, STALL.x + 2.1, STALL.z - 3.2, STALL.z + 3.2, 4); /* the tea stall */
  const r = seeded(77); for (let z = -196; z <= 196; z += 13) { if (Math.abs(z) < 13 || Math.abs(z - 76) < 9 || Math.abs(z - 34) < 4) continue; palms.push({ x: -234 + (r() - .5), z: z + (r() - .5) * 4, s: .85 + r() * .4, a: r() * 6 }); if (r() < .6) palms.push({ x: -243 - r() * 10, z: z + r() * 8, s: .8 + r() * .4, a: r() * 6 }); }
  for (let z = -170; z <= 170; z += 19) palms.push({ x: 185, z, s: .9 + r() * .3, a: r() * 6 });
  for (const [x, z] of [[-51, -27], [-51, 27], [7, -27], [-36, -27], [-8, -27]]) palms.push({ x, z, s: 1, a: r() * 6 });
})();
export { solid };

/* finding what is near: squares of 16 metres */
const CELL = 16, grid = new Map(), key = (a, b) => a * 1000 + b; for (const s of solid) for (let a = Math.floor(s.x0 / CELL); a <= Math.floor(s.x1 / CELL); a++) for (let b = Math.floor(s.z0 / CELL); b <= Math.floor(s.z1 / CELL); b++) { const k = key(a, b); grid.get(k)?.push(s) ?? grid.set(k, [s]); }
const near = (x, z, r) => { const out = new Set(); for (let a = Math.floor((x - r) / CELL); a <= Math.floor((x + r) / CELL); a++) for (let b = Math.floor((z - r) / CELL); b <= Math.floor((z + r) / CELL); b++) for (const s of grid.get(key(a, b)) || []) out.add(s); return out; };
/** Pushes a circle out of the houses. null: it touches nothing. */
export function push(x, z, r, y = 0) {
  let hit = null; for (let turn = 0; turn < 2; turn++) for (const s of near(x, z, r)) {
    if (y > s.h - .1) continue; const cx = Math.max(s.x0, Math.min(s.x1, x)), cz = Math.max(s.z0, Math.min(s.z1, z)); let dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d >= r) continue;
    if (d < 1e-6) { const l = x - s.x0, k = s.x1 - x, u = z - s.z0, v = s.z1 - z, m = Math.min(l, k, u, v); dx = m === l ? -1 : m === k ? 1 : 0; dz = dx ? 0 : m === u ? -1 : 1; x += dx * (m + r); z += dz * (m + r); d = 1; } else { x = cx + dx / d * r; z = cz + dz / d * r; }
    hit = { x, z, nx: dx / d, nz: dz / d };
  } return hit;
}
/** How far one can see from a to b, 1 is all the way. Used by the camera. */
export function sight(ax, ay, az, bx, by, bz, r = .3) { const dx = bx - ax, dy = by - ay, dz = bz - az, n = Math.ceil(Math.hypot(dx, dz) / .5); for (let i = 1; i <= n; i++) { const k = i / n, x = ax + dx * k, y = ay + dy * k, z = az + dz * k; for (const s of near(x, z, r)) if (y < s.h && x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r) return (i - 1) / n; } return 1; }
export const onPier = (x, z) => x > PIER.x0 && x < PIER.x1 + 25 && z > PIER.z0 && z < PIER.z1, onLand = (x, z) => x > LAND.x0 && x < LAND.x1 && z > LAND.z0 && z < LAND.z1 || onPier(x, z);
export const rampAt = (x, z) => { for (const p of RAMPS) { const dx = x - p.x, dz = z - p.z, u = dx * Math.sin(p.a) + dz * Math.cos(p.a), v = dx * Math.cos(p.a) - dz * Math.sin(p.a); if (Math.abs(u) <= p.l / 2 && Math.abs(v) <= p.w / 2) return { p, h: (u / p.l + .5) * p.h }; } return null; };
export const onRoad = (x, z) => x < XS[5] + ROAD && z > ZS[0] - ROAD && z < ZS[5] + ROAD && x > XS[0] - ROAD && (XS.some(r => Math.abs(x - r) < ROAD) || ZS.some(r => Math.abs(z - r) < ROAD));
export function ground(x, z) { if (!onLand(x, z)) return -4; const r = rampAt(x, z), b = onPier(x, z) ? .16 : onRoad(x, z) ? 0 : x < SAND ? .16 - Math.max(0, Math.min(1, (SAND - x - 14) / 12)) * .5 : .16; return r ? b + r.h : b; }

/* ways through the grid of roads */
export function snap(x, z) { let best = null; const cz = Math.max(ZS[0], Math.min(ZS[5], z)), cx = Math.max(XS[0], Math.min(XS[5], x)); XS.forEach((r, i) => { const d = Math.hypot(x - r, z - cz); if (!best || d < best.d) { let j = ZS.findIndex(q => q >= cz); j = Math.max(1, j); best = { d, x: r, z: cz, along: 'z', ends: [[i, j - 1], [i, j]] }; } }); ZS.forEach((r, j) => { const d = Math.hypot(z - r, x - cx); if (d < best.d) { let i = XS.findIndex(q => q >= cx); i = Math.max(1, i); best = { d, x: cx, z: r, along: 'x', ends: [[i - 1, j], [i, j]] }; } }); return best; }
/** The shortest way on the roads, as a list of points. */
export function route(ax, az, bx, bz) {
  const a = snap(ax, az), b = snap(bx, bz); if (a.along === b.along && String(a.ends) === String(b.ends)) return [[a.x, a.z], [b.x, b.z], [bx, bz]]; let best = null;
  for (const p of a.ends) for (const q of b.ends) { const d = Math.abs(XS[p[0]] - a.x) + Math.abs(ZS[p[1]] - a.z) + Math.abs(XS[p[0]] - XS[q[0]]) + Math.abs(ZS[p[1]] - ZS[q[1]]) + Math.abs(XS[q[0]] - b.x) + Math.abs(ZS[q[1]] - b.z); if (!best || d < best.d - .01) best = { d, p, q }; }
  const out = [[a.x, a.z]]; let [i, j] = best.p; const [ti, tj] = best.q, put = () => out.push([XS[i], ZS[j]]); put(); const goZ = () => { while (j !== tj) { j += Math.sign(tj - j); put(); } }, goX = () => { while (i !== ti) { i += Math.sign(ti - i); put(); } }; if (a.along === 'z') { goZ(); goX(); } else { goX(); goZ(); }
  out.push([b.x, b.z], [bx, bz]); return out.filter((p, k) => !k || Math.hypot(p[0] - out[k - 1][0], p[1] - out[k - 1][1]) > .5);
}
export const length = r => r.reduce((s, p, i) => i ? s + Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) : 0, 0);
/** Traffic lights: may somebody drive along this axis over this crossing now? */
export const green = (i, j, alongX, t) => { const k = (t + (i * 5 + j * 3)) % 18; return alongX ? k < 7.4 : k > 9 && k < 16.4; };
