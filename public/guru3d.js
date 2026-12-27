/* Baba G in 3D, sculpted in code. One unit is 100 pixels of the drawing (800 x 430), so that he fits the page exactly. */
import * as T from './vendor/three.module.min.js';
const C = { skin: 0xb8733f, dark: 0x9c5a30, white: 0xffffff, ink: 0x16181d, robe: 0x7f1136, sun: 0xffc93c, red: 0xd8292f, pink: 0xf04e8c, blue: 0x1c3fa8, sky: 0x37b6e6, lime: 0x8fd032, leaf: 0x3f9d2f };
const FLOOR = -2.15, V = (x, y, z = 0) => new T.Vector3(x, y, z);
export const clay = (color, rough = .62, o = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...o });
/** Near the bottom the colour becomes exactly the page's colour, so that the figure and the text box are one. */
function melt(mat, css, from = .1, to = 1.15) {
  const c = new T.Color(css); c.convertLinearToSRGB(); mat.onBeforeCompile = s => { s.uniforms.uFlat = { value: c };
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vY;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvY = (modelMatrix * vec4(transformed, 1.)).y;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vY;\nuniform vec3 uFlat;\nvoid main() {').replace('#include <dithering_fragment>', `#include <dithering_fragment>\ngl_FragColor.rgb = mix(uFlat, gl_FragColor.rgb, smoothstep(${(FLOOR + from).toFixed(3)}, ${(FLOOR + to).toFixed(3)}, vY));`); }; return mat;
}
/** A soft tube that can be thick in the middle and thin at the end. */
export function strand(points, radius, seg = 28, round = 12, flat = 1) {
  const curve = new T.CatmullRomCurve3(points), f = curve.computeFrenetFrames(seg), pos = [], idx = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg, p = curve.getPointAt(t), r = Math.max(.001, radius(t)); for (let j = 0; j <= round; j++) { const a = j / round * Math.PI * 2, n = f.normals[i], b = f.binormals[i], c = Math.cos(a) * r, s = Math.sin(a) * r; pos.push(p.x + n.x * c + b.x * s, p.y + n.y * c + b.y * s, p.z + (n.z * c + b.z * s) * flat); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < round; j++) { const a = i * (round + 1) + j, b = a + round + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
/* small balls need fewer corners */
export const ball = (m, r, x, y, z, sx = 1, sy = 1, sz = 1, n = r < .13 ? 12 : r < .3 ? 18 : r < .6 ? 24 : 32) => { const o = mesh(new T.SphereGeometry(r, n, Math.round(n * .7)), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
const mid = (a, b = 1) => t => a * Math.pow(Math.sin(Math.PI * Math.min(1, .08 + t * .92)), b);

export function flower() {
  const g = new T.Group(), petal = (a, b, w) => { const s = new T.Shape(); s.moveTo(0, a); s.bezierCurveTo(w, a + (b - a) * .35, w * .9, b - .06, 0, b); s.bezierCurveTo(-w * .9, b - .06, -w, a + (b - a) * .35, 0, a); return s; }, m = {}, mat = c => m[c] ??= clay(c, .5);
  const ring = (n, a, b, w, colors, depth, z, off = 0) => { const r = new T.Group(), geo = new T.ExtrudeGeometry(petal(a, b, w), { depth, bevelEnabled: true, bevelSize: .025, bevelThickness: .04, bevelSegments: 1, curveSegments: 7 }), q = new T.Quaternion(), M = new T.Matrix4(); colors.forEach((c, k) => { const N = n / colors.length, i = new T.InstancedMesh(geo, mat(c), N); for (let j = 0; j < N; j++) { q.setFromAxisAngle(V(0, 0, 1), -(j * colors.length + k + off) * Math.PI * 2 / n); i.setMatrixAt(j, M.makeRotationFromQuaternion(q).setPosition(0, 0, z)); } r.add(i); }); return r; };
  const dots = (n, rad, r, colors, z) => { const o = new T.Group(); colors.forEach((c, k) => { const N = n / colors.length, i = new T.InstancedMesh(new T.SphereGeometry(r, 9, 6), mat(c), N), M = new T.Matrix4(); for (let j = 0; j < N; j++) { const a = (j * colors.length + k) * Math.PI * 2 / n; i.setMatrixAt(j, M.makeTranslation(Math.sin(a) * rad, Math.cos(a) * rad, z)); } o.add(i); }); return o; };
  const disc = (r, c, z, d = .14) => { const o = mesh(new T.CylinderGeometry(r, r, d, 72), mat(c), 0, 0, z); o.rotation.x = Math.PI / 2; return o; };
  const out = new T.Group(); out.add(ring(20, 2.75, 4.42, .5, [C.pink, C.red], .12, -.1), ring(20, 3.05, 4.1, .27, [C.white, C.sun], .1, .06), ring(20, 3.24, 3.84, .12, [C.blue, C.red], .08, .2));
  const inn = new T.Group(); inn.add(disc(3.28, C.blue, .06), dots(40, 3.1, .085, [C.white, C.sun], .16), ring(20, 2.32, 2.95, .29, [C.sky], .1, .1, .5), ring(20, 2.45, 2.83, .15, [C.white], .08, .22, .5));
  const core = new T.Group(); core.add(disc(2.46, C.sun, .24), mesh(new T.TorusGeometry(2.28, .05, 10, 90), mat(C.red), 0, 0, .33), dots(32, 2.07, .065, [C.red], .33)); g.add(out, inn, core); return { g, out, inn, core, dark: new T.Color(0) };
}
export function parrot() {
  const g = new T.Group(), lime = clay(C.lime, .55), body = new T.Group(); body.add(ball(lime, .5, 0, 0, 0, .8, 1.3, .8)); body.rotation.z = -.16;
  const tail = new T.Group(); [[C.blue, -.08, 1.45], [C.sky, .06, 1.2], [C.blue, .16, 1.32]].forEach(([c, x, l]) => tail.add(mesh(strand([V(x, -.35, -.1), V(x * 1.6 - .06, -.8, -.12), V(x * 2.2 - .14, -l, -.1)], t => .105 * (1 - t * .75), 14, 8, .5), clay(c, .5))));
  const wing = new T.Group(); wing.position.set(-.3, .28, .2); wing.add(ball(clay(C.leaf, .55), .42, -.02, -.38, .06, .62, 1.12, .42), ball(clay(C.sky, .5), .3, -.02, -.52, .17, .62, 1.05, .35), ball(clay(C.sun, .5), .18, -.02, -.6, .24, .62, 1, .35)); wing.rotation.z = -.12;
  const head = new T.Group(); head.position.set(.2, .74, .06); const eye = new T.Group(); eye.position.set(.1, .07, .34); eye.add(ball(clay(C.white, .3), .13, 0, 0, 0, 1, 1, .6, 20), ball(clay(C.ink, .15), .068, .02, 0, .07, 1, 1, .5, 16));
  head.add(ball(lime, .42, 0, 0, 0), eye, mesh(strand([V(.3, .12, .08), V(.62, .1, .08), V(.68, -.2, .08), V(.56, -.34, .08)], t => .19 * (1 - t * .86), 16, 12), clay(C.red, .3)), ball(clay(0xa51c22, .4), .11, .4, -.15, .08, 1.1, .8, 1, 16), mesh(strand([V(-.04, .36, 0), V(.04, .58, 0), V(.2, .62, 0)], t => .07 * (1 - t * .8), 10, 8), lime));
  const collar = mesh(new T.TorusGeometry(.33, .065, 10, 36), clay(C.pink, .45), .11, .42, .03); collar.rotation.set(1.35, .16, 0); const foot = clay(C.sun, .5); g.add(tail, body, wing, collar, head, mesh(new T.CapsuleGeometry(.04, .16, 4, 8), foot, -.04, -.68, .16), mesh(new T.CapsuleGeometry(.04, .16, 4, 8), foot, .14, -.66, .16)); return { g, head, wing, eye, tail };
}
export function man() {
  const g = new T.Group(), head = new T.Group(), skin = clay(C.skin, .58), dark = clay(C.dark, .6), hair = clay(0xf6f7f9, .85), black = new T.MeshPhysicalMaterial({ color: C.ink, roughness: .25, clearcoat: 1, clearcoatRoughness: .15 });
  /* shoulders */
  const s = new T.Shape(); s.moveTo(-4, FLOOR - .3); s.lineTo(-4, -1.57); s.bezierCurveTo(-4, -.95, -3.04, -.53, -1.6, -.41); s.lineTo(1.6, -.41); s.bezierCurveTo(3.04, -.53, 4, -.95, 4, -1.57); s.lineTo(4, FLOOR - .3); s.closePath();
  g.add(mesh(new T.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelSize: .001, bevelThickness: .22, bevelSegments: 6, curveSegments: 30 }), melt(clay(C.robe, .8), C.robe, 0, .9), 0, 0, -1.1)); g.children[0].scale.x = 1.0155;
  const beads = new T.InstancedMesh(new T.SphereGeometry(.055, 12, 10), clay(C.sun, .35), 34), B = new T.Matrix4(); let k = 0; for (const side of [-1, 1]) { const c = new T.CubicBezierCurve3(V(side * 1.75, -.52), V(side * 2.95, -.64), V(side * 3.84, -1.02), V(side * 3.86, -1.62)); for (let i = 0; i < 17; i++) { const p = c.getPointAt(i / 16); beads.setMatrixAt(k++, B.makeTranslation(p.x, p.y, -.34)); } } g.add(beads);
  /* beard: a soft base and thick strands that fall over the robe */
  const beard = melt(clay(0xffffff, .9), 0xffffff, .02, 1.25), base = new T.Shape(); base.moveTo(-1.34, .1); base.bezierCurveTo(-1.42, -.6, -2.05, -.9, -2.62, -1.2); base.bezierCurveTo(-3.14, -1.48, -3.6, -1.72, -3.6, FLOOR - .3); base.lineTo(3.6, FLOOR - .3); base.bezierCurveTo(3.6, -1.72, 3.14, -1.48, 2.62, -1.2); base.bezierCurveTo(2.05, -.9, 1.42, -.6, 1.34, .1); base.closePath();
  g.add(mesh(new T.ExtrudeGeometry(base, { depth: .35, bevelEnabled: true, bevelSize: .001, bevelThickness: .2, bevelSegments: 5, curveSegments: 24 }), beard, 0, 0, -.25));
  for (let i = 0; i < 17; i++) { const u = i / 16 * 2 - 1, a = Math.abs(u), d = Math.sign(u), sx = d * 1.28 * Math.pow(a, .8), ex = u * 3.22, y0 = -.02 - (1 - a) * .85, z = .62 - a * .5 + (i % 2) * .12; g.add(mesh(strand([V(sx, y0 + .25, z - .1), V(sx * 1.12 + u * .12, y0 - .35, z + .05), V(ex * .74, -1.2 - (1 - a) * .28, z), V(ex, FLOOR - .25, z - .16)], t => .2 + .16 * Math.sin(Math.PI * Math.min(1, t * 1.1)), 30, 12, .8), beard)); }
  /* head */
  const skull = new T.SphereGeometry(1.4, 56, 44), p = skull.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 1.4, w = y < 0 ? 1 + .05 * Math.sin(-y * Math.PI) : 1 - .04 * y * y; p.setX(i, p.getX(i) * w); p.setY(i, p.getY(i) * 1.13); p.setZ(i, p.getZ(i) * .92); } skull.computeVertexNormals(); head.add(mesh(skull, skin, 0, .4, 0));
  for (const side of [-1, 1]) {
    head.add(ball(dark, .34, side * 1.46, .02, -.1, .62, 1, .5), ball(skin, .22, side * 1.5, .02, .04, .5, .9, .4));
    [[1.4, 1.02, .3], [1.53, .8, .27], [1.5, .5, .24], [1.36, 1.25, .25], [1.56, 1.04, .2]].forEach(([x, y, r]) => head.add(ball(hair, r, side * x, y, -.05, .85, 1, .9, 24)));
  }
  const fold = clay(0xa3622f, .7); head.add(mesh(strand([V(-.58, 1.42, 1), V(0, 1.6, 1.02), V(.58, 1.42, 1)], mid(.028), 24, 8), fold), mesh(strand([V(-.46, 1.22, 1.13), V(0, 1.36, 1.17), V(.46, 1.22, 1.13)], mid(.026), 24, 8), fold));
  const eyes = [], lids = [], brows = [], lens = clay(0xffffff, .25);
  for (const side of [-1, 1]) {
    const x = side * .575; head.add(ball(lens, .37, x, .39, 1.06, 1, 1, .62, 36)); const e = new T.Group(); e.position.set(x, .39, 1.0); const pupil = ball(new T.MeshPhysicalMaterial({ color: C.ink, roughness: .1, clearcoat: 1 }), .135, 0, 0, .29, 1, 1, .42, 24); pupil.castShadow = false; const shine = ball(new T.MeshBasicMaterial({ color: 0xffffff }), .04, -.045, .055, .35, 1, 1, .5, 12); shine.castShadow = false; e.add(pupil, shine); head.add(e); eyes.push(e);
    const lid = mesh(new T.SphereGeometry(.392, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), skin, x, .39, 1.055); lid.scale.set(1, 1, .68); head.add(lid); lids.push(lid);
    head.add(mesh(new T.TorusGeometry(.425, .05, 14, 48), black, x, .39, 1.3), mesh(strand([V(side * .98, .47, 1.24), V(side * 1.3, .47, .8), V(side * 1.42, .36, .1)], () => .035, 14, 8), black));
    const b = new T.Group(); b.position.set(side * .62, .98, 1.16); b.add(mesh(strand([V(-side * .46, -.06, .1), V(-side * .12, .12, .14), V(side * .26, .1, .02), V(side * .56, -.12, -.2)], t => .055 + .125 * Math.sin(Math.PI * Math.min(1, .2 + t * .8)), 24, 14), hair)); head.add(b); brows.push(b);
    /* moustache */
    head.add(mesh(strand([V(side * .02, -.42, 1.36), V(side * .4, -.45, 1.42), V(side * .82, -.66, 1.2), V(side * 1.2, -.74, .92)], t => .05 + .23 * Math.sin(Math.PI * Math.min(1, .28 + t * .74)), 30, 16, .85), hair));
  }
  head.add(mesh(strand([V(-.17, .42, 1.32), V(0, .49, 1.36), V(.17, .42, 1.32)], () => .042, 14, 10), black));
  head.add(ball(dark, .27, 0, -.12, 1.4, 1, 1.02, .95), ball(dark, .15, -.2, -.2, 1.32), ball(dark, .15, .2, -.2, 1.32), mesh(strand([V(0, .36, 1.24), V(0, .1, 1.38), V(0, -.1, 1.42)], t => .13 + t * .08, 14, 14), dark));
  const mouth = ball(clay(0x6d2321, .6), .3, 0, -.83, 1.1, 1, .3, .55); g.add(mouth); g.add(head); return { g, head, eyes, lids, brows, mouth };
}
const FACE = { calm: { lid: -.5, brow: 0, tilt: 0, mouth: .22 }, think: { lid: -.14, brow: .1, tilt: .16, mouth: .12 }, shock: { lid: -1.25, brow: .3, tilt: .06, mouth: .95 }, happy: { lid: -.72, brow: .14, tilt: .1, mouth: .7 } };

export function mount(host) {
  const box = document.createElement('div'); box.className = 'g3d'; box.setAttribute('aria-hidden', 'true'); const touch = !matchMedia('(hover:hover)').matches;
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); r.setClearAlpha(0); r.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.75 : 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; box.append(r.domElement);
  /* the canvas shows x -200..1000 and y -330..430 of the drawing */
  const W = 12, H = 7.6, cy = (430 - 215) / -100 + H / 2, scene = new T.Scene(), cam = new T.PerspectiveCamera(2 * Math.atan(H / 2 / 26) * 180 / Math.PI, W / H, 1, 60); cam.position.set(0, cy, 26); cam.lookAt(0, cy, 0);
  const sky = new T.HemisphereLight(0xffffff, 0xc9a98a, 1.75); scene.add(sky); const key = new T.DirectionalLight(0xfff4e2, 2.5); key.position.set(-5, 7, 10); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -4, near: 1, far: 26 }); key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 5; const rim = new T.DirectionalLight(0xbfe6ff, 1.1); rim.position.set(7, 3, -2); scene.add(key, rim);
  /* the show: a warm light from the left and a cold one from the right, used in the game room and the interview */
  const show = [new T.PointLight(0xf04e8c, 0, 14, 1.2), new T.PointLight(0x37b6e6, 0, 14, 1.2)]; show[0].position.set(-4.4, 1.6, 3.4); show[1].position.set(4.4, 1.6, 3.4); scene.add(...show); const GLOW = [0xd8292f, 0xffc93c, 0x1c55e8, 0xf04e8c].map(c => new T.Color(c)), SUN = new T.Color(C.sun); let party = 0, talk = 0;
  /* the opening: dark room, the flower opens, he opens his eyes. Once for each visit. */
  let open = 1; try { if (!sessionStorage.getItem('babag-open')) { open = 0; sessionStorage.setItem('babag-open', '1'); } } catch { /* private mode */ }
  const F = flower(), M = man(), P = parrot(); F.g.position.set(0, .28, -2.2); P.g.position.set(3.05, .12, .3); P.g.scale.setScalar(.86); scene.add(F.g, M.g, P.g);
  const look = { x: 0, y: 0 }, now = { x: 0, y: 0 }, face = { ...FACE.calm }; let want = FACE[host.dataset.face] || FACE.calm, seen = true, raf = 0, last = 0, t = 0, spin = 0, blink = 2.5, moved = -9;
  if (!touch) addEventListener('pointermove', e => { const b = box.getBoundingClientRect(); look.x = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / 620)); look.y = Math.max(-1, Math.min(1, (e.clientY - b.top - b.height * .52) / 480)); moved = t; }, { passive: true });
  new MutationObserver(() => { want = FACE[host.dataset.face] || FACE.calm; }).observe(host, { attributes: true, attributeFilter: ['data-face'] });
  const size = () => { const w = box.clientWidth; if (w) { r.setSize(w, w * H / W, false); draw(0); } };
  const near = (a, b, k, d) => a + (b - a) * (1 - Math.exp(-k * d));
  function draw(d) {
    t += d; const think = host.dataset.face === 'think'; if (touch || t - moved > 6) { look.x = Math.sin(t * .45) * .42; look.y = Math.sin(t * .31) * .16 + (think ? -.4 : .06); }
    now.x = near(now.x, look.x, 5, d); now.y = near(now.y, look.y, 5, d); for (const k in face) face[k] = near(face[k], want[k], 7, d);
    M.head.rotation.set(now.y * .17, now.x * .36, think ? Math.sin(t * 1.6) * .05 : 0); M.head.position.y = Math.sin(t * 1.3) * .018;
    for (const e of M.eyes) e.rotation.set(now.y * .5, now.x * .6, 0); if ((blink -= d) < -.16) blink = 2.6 + Math.abs(Math.sin(t * 7.3)) * 3.4; const shut = blink < 0 ? Math.sin(-blink / .16 * Math.PI) : 0;
    for (const l of M.lids) l.rotation.x = face.lid + (.95 - face.lid) * shut; M.brows.forEach((b, i) => { b.position.y = .98 + face.brow; b.rotation.z = (i ? -1 : 1) * face.tilt * -.7; }); M.mouth.scale.y = host.dataset.talk ? .25 + .6 * Math.abs(Math.sin(t * 8.5) * Math.sin(t * 3.1 + 1)) : face.mouth;
    spin += d * (think ? .55 : .035); F.out.rotation.z = -spin; F.inn.rotation.z = spin * .7; F.g.rotation.set(now.y * -.05, now.x * -.09, 0);
    const st = host.dataset.stage; party = near(party, st === 'game' ? 1 : 0, 3, d); talk = near(talk, st === 'interview' ? 1 : 0, 3, d); show[0].intensity = party * (34 + Math.sin(t * 2.3) * 12); show[1].intensity = party * (34 + Math.cos(t * 1.9) * 12); const glow = host.dataset.glow; F.core.children[0].material.emissive.lerp(glow != null ? GLOW[glow] : F.dark, 1 - Math.exp(-16 * d)); F.core.children[0].material.color.lerp(glow != null ? GLOW[glow] : SUN, 1 - Math.exp(-16 * d));
    if (open < 1) open = Math.min(1, open + d / 2.5); const ease = (a, b) => { const x = Math.max(0, Math.min(1, (open - a) / (b - a))); return 1 - Math.pow(1 - x, 3); }, lit = .1 + .9 * ease(.05, .6); sky.intensity = 1.75 * lit * (1 - party * .3 - talk * .32); key.intensity = 2.5 * lit * (1 - party * .25); rim.intensity = 1.1 * lit + talk * 1.6; [[F.core, .05, .5], [F.inn, .14, .66], [F.out, .24, .9]].forEach(([g, a, b]) => g.scale.setScalar(Math.max(.02, ease(a, b)))); if (open < .72) for (const l of M.lids) l.rotation.x = .95; P.g.position.x = 3.05 + (1 - ease(.55, 1)) * 5;
    const hop = Math.max(0, Math.sin(t * 1.1) - .93) * 3; P.g.position.y = .12 + hop * .5; P.wing.rotation.z = -.12 - (hop + (think ? .25 : 0)) * Math.abs(Math.sin(t * 17)) * 2.4; P.head.rotation.set(0, Math.sin(t * .7) * .5 - .15, Math.sin(t * 1.9) * .07); P.eye.scale.y = Math.sin(t * .9) > .985 ? .12 : 1; P.tail.rotation.z = Math.sin(t * 1.4) * .05;
    r.render(scene, cam);
  }
  const tick = n => { raf = 0; if (!seen || document.hidden) return; const d = Math.max(0, Math.min(.05, (n - last) / 1000 || .016)); last = n; draw(d); raf = requestAnimationFrame(tick); }, wake = () => { if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  r.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); host.classList.remove('is3d'); seen = false; }, { once: true });
  host.prepend(box); size(); new ResizeObserver(size).observe(box); new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; wake(); }, { rootMargin: '80px' }).observe(box); document.addEventListener('visibilitychange', wake); requestAnimationFrame(() => host.classList.add('is3d')); wake();
  return { info: () => r.info.render, draw };
}
