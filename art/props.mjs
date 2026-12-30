// Renders the small objects: coin, capsules, rocks, mine, sickle, shield orb, lava, portal, web anchor and treasure ship.
// Usage: node art/props.mjs <output folder> [quality 0.1-1] [name filter]. Pictures named icon_* are for the menus.
import { mkdirSync, writeFileSync } from 'node:fs';
import { craft, buildModel, place, bounds } from './kit.mjs';
import { render, develop, bloom, png } from './tracer.mjs';
import { MATERIALS } from './fleet.mjs';

const [, , out = 'art/out', quality = '1', filter = ''] = process.argv, q = +quality;
mkdirSync(out, { recursive: true });
const wanted = (name) => !filter || new RegExp(filter).test(name);

const M = {
  ...MATERIALS,
  rock:   { color: [0.42, 0.34, 0.30], metal: 0.05, rough: 0.92, grime: 0.7, panel: 0 },
  rock2:  { color: [0.30, 0.34, 0.42], metal: 0.12, rough: 0.85, grime: 0.7, panel: 0 },
  rock3:  { color: [0.46, 0.33, 0.21], metal: 0.05, rough: 0.92, grime: 0.8, panel: 0 },
  coin:   { color: [1.0, 0.50, 0.05], metal: 0.35, rough: 0.3 },
  shine:  { color: [1.0, 0.88, 0.45], metal: 0.25, rough: 0.28 },
  treasure: { color: [0.95, 0.62, 0.14], metal: 0.85, rough: 0.27, panel: 0.25 },
  bronze: { color: [0.55, 0.27, 0.09], metal: 0.8, rough: 0.35, panel: 0.3 },
  gem:    { color: [0.10, 0.90, 0.85], glow: 1.8 },
  amberlight: { color: [1.0, 0.58, 0.20], glow: 3.5 },
  edge:   { color: [1.0, 0.60, 0.72], glow: 2.6 },
  sign:   { color: [1, 1, 1], glow: 1.5 },
  c_power:  { color: [1.0, 0.50, 0.02], metal: 0.1, rough: 0.2 }, c_rapid: { color: [0.55, 0.85, 0.04], metal: 0.1, rough: 0.2 },
  c_shield: { color: [0.04, 0.42, 1.0], metal: 0.1, rough: 0.2 }, c_slow:  { color: [0.46, 0.20, 1.0], metal: 0.1, rough: 0.2 },
  c_nova:   { color: [0.02, 0.78, 0.74], metal: 0.1, rough: 0.2 }, c_life:  { color: [0.05, 0.75, 0.22], metal: 0.1, rough: 0.2 }
};
const BRIGHT = { rimColor: [1.1, 1.6, 2.4], sky: [0.75, 0.8, 0.95] }; // pickups must be seen at once
const LIGHT = { rimColor: [1.1, 1.6, 2.4], sky: [0.34, 0.38, 0.5] };
const HARD = { rimColor: [1.3, 1.9, 2.9], sky: [0.13, 0.15, 0.22] }; // deep shadows show the craters
const FLAT = { key: [0, 0, 1], keyColor: [2.6, 2.6, 2.9], rim: [0, 0, 1], rimColor: [0.6, 0.8, 1.5], sky: [0.75, 0.8, 1.15], box: 0 };

// Square pictures side by side. size: model units from edge to edge
async function shoot(name, scenes, { px, size, spp = 160, light = LIGHT, pitch = 0, glow = 0.5 }) {
  if (!wanted(name)) return;
  const S = Math.round(px * q), n = scenes.length, strip = new Uint8Array(S * n * S * 4);
  for (let i = 0; i < n; i++) {
    const rgba = develop(bloom(await render(scenes[i], M, { light, w: S, h: S, spp: Math.max(16, Math.round(spp * q)), ortho: size, pitch, center: [0, 0] }), S, S, S * 0.04, glow));
    for (let y = 0; y < S; y++) strip.set(rgba.subarray(y * S * 4, (y + 1) * S * 4), (y * S * n + i * S) * 4);
  }
  writeFileSync(`${out}/${name}.png`, png(strip, S * n, S));
  console.log(name, S, n + ' pictures', scenes[0].tris.length / 9 + ' triangles');
}
const steps = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i / n));
const cos = (d) => Math.cos(d * Math.PI / 180), sin = (d) => Math.sin(d * Math.PI / 180);
// Turns a scene around any axis
function spin(scene, [ax, ay, az], degrees) {
  const l = Math.hypot(ax, ay, az), x = ax / l, y = ay / l, z = az / l, c = cos(degrees), s = sin(degrees), k = 1 - c, t = scene.tris, r = new Array(t.length);
  for (let i = 0; i < t.length; i += 3) {
    const [u, v, w] = [t[i], t[i + 1], t[i + 2]], d = (x * u + y * v + z * w) * k;
    r[i] = u * c + (y * w - z * v) * s + x * d; r[i + 1] = v * c + (z * u - x * w) * s + y * d; r[i + 2] = w * c + (x * v - y * u) * s + z * d;
  }
  return { ...scene, tris: r };
}

// --- Coin and capsules: both sides look the same, so half a turn is a whole loop -------------------
const star = (n, a, b, from = 90) => steps(n * 2, (i) => [(i % 2 ? b : a) * cos(from + i * 180 / n), (i % 2 ? b : a) * sin(from + i * 180 / n)]);
const coin = buildModel(craft((m) => {
  m.turn('coin', [[0.004, -0.10], [0.80, -0.10], [0.82, -0.17], [0.95, -0.17], [1.0, -0.12], [1.0, 0.12], [0.95, 0.17], [0.82, 0.17], [0.80, 0.10], [0.004, 0.10]], [0, 0, 0], [0, 0, 0], 48);
  m.plate('shine', star(5, 0.6, 0.27), -0.17, 0.17, 0.03);
}), 'coin');
await shoot('coin', steps(8, (i, t) => place(coin, { turn: [0, t * 180, 0] })), { px: 40, size: 2.3, spp: 260, light: BRIGHT });
await shoot('icon_coin', [place(coin, { turn: [0, 24, 0] })], { px: 96, size: 2.25, spp: 260, light: BRIGHT });

const SIGNS = {
  power: (m) => m.plate('sign', [[-0.5, -0.05], [0, 0.55], [0.5, -0.05], [0.2, -0.05], [0.2, -0.5], [-0.2, -0.5], [-0.2, -0.05]], -0.3, 0.3),
  rapid: (m) => m.plate('sign', [[0.12, 0.62], [-0.42, -0.08], [-0.05, -0.08], [-0.14, -0.62], [0.42, 0.12], [0.06, 0.12]], -0.3, 0.3),
  shield: (m) => m.plate('sign', [[-0.45, 0.42], [0, 0.56], [0.45, 0.42], [0.42, -0.1], [0, -0.58], [-0.42, -0.1]], -0.3, 0.3),
  slow: (m) => m.box('sign', [0.14, 0.56, 0.6], [0, 0.2, 0]).box('sign', [0.46, 0.14, 0.6], [0.16, 0, 0]),
  nova: (m) => m.plate('sign', star(8, 0.64, 0.26, 0), -0.3, 0.3),
  life: (m) => m.box('sign', [0.92, 0.28, 0.6], [0, 0, 0]).box('sign', [0.28, 0.92, 0.58], [0, 0, 0])
};
for (const [name, sign] of Object.entries(SIGNS)) {
  if (!wanted(name) && !wanted('icon_' + name)) continue;
  const scene = buildModel(craft((m) => {
    m.turn('c_' + name, [[0.004, -0.3], [0.4, -0.27], [0.75, -0.17], [0.88, -0.05], [0.88, 0.05], [0.75, 0.17], [0.4, 0.27], [0.004, 0.3]], [0, 0, 0], [0, 0, 0], 44);
    m.ring('steel', 0.98, 0.15, [0, 0, 0], [0, 0, 0], 48);
    for (const a of [45, 135, 225, 315]) m.box('dark', [0.2, 0.3, 0.42], [0.98 * cos(a), 0.98 * sin(a), 0], [0, 0, a], 0.04);
    sign(m);
  }), name);
  // It sways instead of turning round, so the sign can be read at any time. The game plays the pictures forwards and backwards
  await shoot(name, steps(8, (i) => place(scene, { turn: [10, -42 + i * 12, 0] })), { px: 64, size: 2.5, spp: 200, light: BRIGHT });
  if (/power|nova/.test(name)) await shoot('icon_' + name, [place(scene, { turn: [10, -18, 0] })], { px: 128, size: 2.45, spp: 200, light: BRIGHT });
}

// --- Rocks ------------------------------------------------------------------------------------------
function rock(seed, mat, stretch) {
  let state = seed; const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const g = (1 + Math.sqrt(5)) / 2, unit = (v) => { const l = Math.hypot(...v); return v.map((a) => a / l); };
  const V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(unit);
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map((f) => f.map((i) => V[i]));
  for (let k = 0; k < 4; k++) F = F.flatMap(([a, b, c]) => { const m = (p, r) => unit(p.map((v, i) => v + r[i])), ab = m(a, b), bc = m(b, c), ca = m(c, a); return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]; });
  const dir = () => unit([random() * 2 - 1, random() * 2 - 1, random() * 2 - 1]);
  const lumps = steps(26, (i) => ({ d: dir(), a: (i < 7 ? 0.055 : 0.016) * (random() * 2 - 1), f: i < 7 ? 1.1 : 5, p: random() * 6 }));
  const cuts = steps(9, () => ({ d: dir(), at: 0.80 + random() * 0.12 })), holes = steps(12, (i) => ({ d: dir(), r: i < 2 ? 0.4 + random() * 0.15 : 0.12 + random() * 0.1 }));
  const move = (v) => {
    let r = 1;
    for (const l of lumps) r += l.a * Math.sin((v[0] * l.d[0] + v[1] * l.d[1] + v[2] * l.d[2]) * l.f * 2 + l.p);
    for (const c of cuts) { const h = (v[0] * c.d[0] + v[1] * c.d[1] + v[2] * c.d[2]) * r; if (h > c.at) r *= (c.at + (h - c.at) * 0.25) / h; } // broken sides
    for (const h of holes) { const d = Math.acos(Math.min(1, v[0] * h.d[0] + v[1] * h.d[1] + v[2] * h.d[2])) / h.r; if (d < 1.35) r += h.r * (d < 1 ? 0.72 * d * d - 0.6 : 0.12 * (1 - (d - 1) / 0.35)); } // craters with a rim
    return v.map((a, i) => a * r * stretch[i]);
  };
  const tris = F.flatMap((f) => f.flatMap(move));
  return { tris, mats: F.map(() => 0), names: [mat] };
}
const rocks = [[7001, 'rock', [1, 0.9, 1], [1, 0.35, 0.3]], [7019, 'rock2', [1.02, 0.84, 0.9], [-0.3, 1, 0.4]], [7043, 'rock3', [0.9, 1.02, 0.95], [0.8, -0.7, 0.35]]];
for (const [n, [seed, mat, stretch, axis]] of rocks.entries()) {
  const scene = rock(seed, mat, stretch), b = bounds(scene), size = 2 * Math.max(...b.map(Math.abs)) * 1.06;
  await shoot('asteroid_' + (n + 1), steps(24, (i, t) => spin(scene, axis, t * 360)), { px: [92, 76, 108][n], size, spp: 110, light: HARD });
  if (n === 2) await shoot('icon_asteroid', [spin(scene, axis, 40)], { px: 128, size, spp: 200, light: HARD });
}
{ // a lump of lava
  const scene = rock(7103, 'molten', [1, 0.9, 1]);
  await shoot('lava', steps(8, (i, t) => spin(scene, [1, 0.6, 0.2], t * 360)), { px: 92, size: 2.5, spp: 200, glow: 0.8 });
}

// --- Things that hurt -------------------------------------------------------------------------------
const mine = (lit) => buildModel(craft((m) => {
  m.ball('chitin', [0.62, 0.62, 0.62], [0, 0, 0], 30);
  m.ring('steel', 0.63, 0.07, [0, 0, 0], [0, 0, 0], 40);
  m.ring('dark', 0.63, 0.06, [0, 0, 0], [70, 0, 30], 40);
  m.ball(lit ? 'edge' : 'eye', [lit ? 0.3 : 0.2, lit ? 0.3 : 0.2, 0.2], [0.05, 0.1, 0.52], 20);
  for (let i = 0; i < 8; i++) { // spikes around, with a light at the tip
    const a = i * 45 + 12, d = [cos(a), sin(a)];
    m.horn('steel', [[d[0] * 0.55, d[1] * 0.55, 0], [d[0] * 0.75, d[1] * 0.75, 0.02], [d[0] * 0.98, d[1] * 0.98, 0.03]], 0.12, 0.2, 4);
    m.ball(lit ? 'edge' : 'eye', lit ? [0.12, 0.12, 0.12] : [0.07, 0.07, 0.07], [d[0] * 1.0, d[1] * 1.0, 0.03], 12);
  }
  for (const a of [80, 200, 320]) m.horn('steel', [[cos(a) * 0.36, sin(a) * 0.36, 0.4], [cos(a) * 0.46, sin(a) * 0.46, 0.55], [cos(a) * 0.55, sin(a) * 0.55, 0.75]], 0.09, 0.15, 4);
}), 'mine');
if (wanted('mine')) await shoot('mine', [mine(false), mine(true)], { px: 64, size: 2.6, spp: 220, glow: 0.8 });

if (wanted('sickle')) {
  const arc = (r, x, y, from, to, n = 18) => steps(n + 1, (i) => [x + r * cos(from + (to - from) * i / n), y + r * sin(from + (to - from) * i / n)]);
  const blade = [...arc(1, 0, 0, -20, 200), ...arc(0.86, 0, -0.3, 180, 0)], rim = arc(0.99, 0, 0, -14, 194, 14).map(([x, y]) => [x, y, 0]);
  const scene = buildModel(craft((m) => {
    m.plate('steel', blade, -0.06, 0.06, 0.03);
    for (let i = 0; i < rim.length - 1; i++) { const [a, b] = [rim[i], rim[i + 1]]; m.box('edge', [Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.1, 0.12, 0.1], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI], 0); }
    m.turn('dark', [[0.004, -0.14], [0.18, -0.14], [0.2, 0], [0.18, 0.14], [0.004, 0.14]], [0, 0.72, 0], [0, 0, 0], 20);
    m.ball('eye', [0.1, 0.1, 0.08], [0, 0.72, 0.13], 16);
  }), 'sickle');
  await shoot('sickle', steps(8, (i, t) => spin(place(scene, { at: [0, -0.2, 0], turn: [14, 0, 0] }), [0, 0, 1], -t * 360)), { px: 80, size: 2.7, spp: 200, glow: 0.7 });
}
if (wanted('orb')) {
  const scene = buildModel(craft((m) => {
    m.ball('rust', [0.72, 0.72, 0.72], [0, 0, 0], 32);
    for (let i = 0; i < 4; i++) { // four equal sides, so a quarter turn is a whole loop
      const a = i * 90, d = [cos(a), sin(a)];
      m.turn('steel', [[0.3, 0], [0.3, 0.1], [0.2, 0.16], [0.18, 0.06], [0.004, 0.06]], [d[0] * 0.66, 0, d[1] * 0.66], [0, 90 - a, 0], 18);
      m.ball('amberlight', [0.17, 0.17, 0.17], [d[0] * 0.7, 0, d[1] * 0.7], 16);
      const c = [cos(a + 45), sin(a + 45)];
      m.horn('iron', [[c[0] * 0.42, 0.62, c[1] * 0.42], [c[0] * 0.95, 0.35, c[1] * 0.95], [c[0] * 0.95, -0.35, c[1] * 0.95], [c[0] * 0.42, -0.62, c[1] * 0.42]], 0.09, 1, 12);
    }
    m.ball('amberlight', [0.16, 0.1, 0.16], [0, 0.72, 0], 16).ball('amberlight', [0.16, 0.1, 0.16], [0, -0.72, 0], 16);
  }), 'orb');
  await shoot('orb', steps(8, (i, t) => place(place(scene, { turn: [0, t * 90, 0] }), { turn: [24, 0, 16] })), { px: 56, size: 2.3, spp: 240 });
}
const portal = (light) => buildModel(craft((m) => {
  m.ring('obsidian', 0.86, 0.13, [0, 0, 0], [0, 0, 0], 56);
  m.ring(light, 0.74, 0.035, [0, 0, 0.08], [0, 0, 0], 56);
  for (let i = 0; i < 6; i++) {
    const a = i * 60, p = (r, b, z) => [r * cos(a + b), r * sin(a + b), z];
    m.horn('blade', [p(0.82, -10, 0.05), p(1.08, 0, 0.12), p(1.12, 18, 0.05), p(0.98, 34, 0)], 0.1, 0.1, 10);
    m.ball(light, [0.06, 0.06, 0.05], p(0.9, 0, 0.13), 12);
  }
}), 'portal');
if (wanted('portal')) await shoot('portal', [portal('violet'), portal('eye')], { px: 104, size: 2.5, spp: 220, light: FLAT, glow: 0.6 }); // it turns in the game
if (wanted('anchor')) await shoot('anchor', [buildModel(craft((m) => {
  m.ball('web', [0.36, 0.36, 0.3], [0, 0, 0.05], 24).ball('edge', [0.12, 0.12, 0.08], [0, 0, 0.33], 14);
  for (let i = 0; i < 8; i++) { const a = i * 45, p = (r, z) => [r * cos(a), r * sin(a), z]; m.horn('chitin', [p(0.25, 0.1), p(0.6, 0.35), p(0.95, 0)], 0.09, 0.15, 8); }
}), 'anchor')], { px: 48, size: 2.1, spp: 220 });

// --- The treasure ship: five banking pictures, then the hatch open -----------------------------------
const treasure = craft((m, s, { open = 0 }) => {
  m.hull('treasure', [[-0.85, 0.3, 0.22], [-0.35, 0.56, 0.38], [0.25, 0.54, 0.36], [0.7, 0.28, 0.22], [0.92, 0.08, 0.08]], { n: 2.6 });
  m.ball('gem', [0.17, 0.13, 0.1], [0, 0.62, 0.17], 20);
  m.ring('shine', 0.34, 0.05, [0, -0.08, 0.35], [0, 0, 0], 40);
  if (open) {
    m.cyl('hole', 0.31, 0.02, [0, -0.08, 0.37], 'z', 28);
    for (let i = 0; i < 6; i++) m.cyl('shine', 0.11, 0.05, [0.17 * cos(i * 60), -0.08 + 0.17 * sin(i * 60), 0.42], 'z', 16);
    s.plate('bronze', [[0.36, 0.2], [0.64, 0.14], [0.64, -0.3], [0.36, -0.36]], 0.42, 0.47, 0.01);
  } else {
    m.turn('bronze', [[0.31, 0], [0.24, 0.08], [0.004, 0.11]], [0, -0.08, 0.36], [0, 0, 0], 28);
    m.plate('shine', star(5, 0.17, 0.08).map(([x, y]) => [x, y - 0.08]), 0.44, 0.5, 0.01);
  }
  s.box('shine', [0.05, 1.1, 0.04], [0.42, -0.05, 0.33], [0, 0, -4], 0.01);
  s.wing('bronze', [[0.42, 0.3, -0.5, 0.02, 0.16], [0.8, 0.1, -0.5, 0.0, 0.1], [1.15, -0.25, -0.62, 0.05, 0.04]]);
  s.wing('treasure', [[0.48, 0.36, 0.16, 0.04, 0.12], [0.84, 0.16, 0.0, 0.03, 0.08], [1.17, -0.2, -0.3, 0.06, 0.04]]);
  s.engine(0.16, 0.44, [0.3, -0.7, 0.02], { glow: 'gem' }); s.engine(0.1, 0.36, [0.72, -0.4, 0.02], { glow: 'gem' });
});
if (wanted('treasure')) {
  const at = (pose, bank) => place(place(buildModel(treasure, 'treasure', { pose }), { turn: [0, 0, 180] }), { turn: [0, bank, 0] });
  const views = [...[-28, -14, 0, 14, 28].map((bank) => at({}, bank)), at({ open: 1 }, 0)];
  await shoot('treasure', views, { px: 132, size: 2.55, spp: 200, pitch: 0.32 });
  await shoot('icon_treasure', [views[2]], { px: 144, size: 2.5, spp: 200, pitch: 0.32 });
}

// --- The stabbing leg of Arachnis: a piece that repeats, and the tip that points down -----------------
if (wanted('leg')) {
  const piece = (tip) => buildModel(craft((m, s) => {
    if (tip) m.hull('chitin', [[-1.15, 0.02, 0.02], [-0.5, 0.13, 0.12], [0.25, 0.26, 0.2], [0.8, 0.3, 0.24], [1.2, 0.2, 0.18]]).ball('edge', [0.05, 0.3, 0.05], [0, -0.62, 0.12], 12);
    else m.hull('chitin', [[-1.3, 0.2, 0.18], [-0.95, 0.31, 0.25], [0, 0.25, 0.2], [0.95, 0.31, 0.25], [1.3, 0.2, 0.18]]);
    const y = tip ? 0.8 : 0;
    m.ring('steel', tip ? 0.27 : 0.22, 0.06, [0, y, 0], [90, 0, 0], 28);
    for (const h of tip ? [0.35, -0.1] : [0.6, -0.55]) s.horn('steel', [[0.2, h, 0], [0.36, h - 0.05, 0.03], [0.46, h - 0.24, 0.02]], 0.06, 0.15, 5);
  }), 'leg');
  await shoot('leg', [piece(false), piece(true)], { px: 96, size: 2.4, spp: 220, light: { ...LIGHT, rimColor: [1.6, 2.0, 3.2] } });
}
