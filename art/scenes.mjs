// Renders the actors of the story scenes with a real camera. The skies behind them come from space.py.
// Usage: node art/scenes.mjs <output folder> [quality 0.1-1] [name filter]
import { mkdirSync, writeFileSync } from 'node:fs';
import { craft, buildModel, place, join } from './kit.mjs';
import { render, develop, bloom, png } from './tracer.mjs';
import { MATERIALS, SHIPS, ENEMIES, BOSSES, PIP } from './fleet.mjs';

const [, , out = 'art/out', quality = '1', filter = ''] = process.argv, q = +quality;
mkdirSync(out, { recursive: true });

const mats = { ...MATERIALS,
  leaf: { ...MATERIALS.red, color: [0.05, 0.50, 0.28] }, // Mira's colours
  floor: { color: [0.16, 0.17, 0.20], metal: 0.6, rough: 0.28, panel: 0.9, grime: 0.8 },
  wall: { ...MATERIALS.concrete, light: null },
  lamp: { color: [1, 0.93, 0.8], glow: 9 },
  rope: { color: [0.45, 0.03, 0.05], metal: 0, rough: 0.7 },
  paper: { color: [0.93, 0.88, 0.74], metal: 0, rough: 0.8 },
  ink: { color: [0.05, 0.05, 0.07], metal: 0, rough: 0.8 },
  cloth: { color: [0.13, 0.14, 0.17], metal: 0, rough: 0.75 }
};
const cache = {};
// A finished model. swap changes its paint, for example { red: 'leaf' }
function get(parts, name, swap = {}) {
  const scene = cache[name] || (cache[name] = buildModel(parts, name));
  return { ...scene, names: scene.names.map((n) => swap[n] || n) };
}
const ship = (name, at) => place(get(SHIPS[name], name, at.swap), at);
const alien = (name, at) => place(get(ENEMIES[name], name, at.swap), at);
const FREE = { eye: 'mint', fire: 'mint' };
const DEAD = Object.fromEntries(['pioneer', 'red', 'blue', 'falcon', 'viper', 'hammer', 'oracle', 'ember', 'glacier', 'phantom', 'pearl', 'longbow', 'titan', 'empress', 'steel', 'gold'].map((n) => [n, 'wreck'])
  .concat(['plasma', 'mint', 'violet', 'fire', 'white', 'amber'].map((n) => [n, 'dark'])));
const MIRA = { red: 'leaf', blue: 'leaf', plasma: 'mint' };
let seed = 7;
const rand = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
const kinds = Object.keys(ENEMIES), fighters = Object.keys(SHIPS);

function crowd(count, near, far, swap, size = 0.3) { // ships in a ring, noses towards the middle
  return Array.from({ length: count }, (_, i) => {
    const a = i / count * Math.PI * 2 + rand(-0.1, 0.1), r = rand(near, far);
    return alien(kinds[Math.floor(rand(0, 10))], { swap, scale: size * rand(0.8, 1.25), turn: [rand(-40, 40), rand(-40, 40), a * 180 / Math.PI + 90 + rand(-35, 35)], at: [Math.cos(a) * r, Math.sin(a) * r, rand(-0.45, 0.35)] });
  });
}

const room = craft((m, s) => {
  m.box('floor', [16, 22, 0.2], [0, 2, -0.62], [0, 0, 0], 0);
  m.box('wall', [16, 0.3, 9], [0, 7.5, 3.6], [0, 0, 0], 0);
  m.box('wall', [16, 22, 0.3], [0, 2, 7], [0, 0, 0], 0);
  m.turn('steel', [[2.1, 0], [2.1, 0.1], [2.0, 0.16], [0.01, 0.16]], [0, 0, -0.52], [0, 0, 0], 64);
  m.ring('plasma', 2.12, 0.02, [0, 0, -0.44]);
  m.cyl('lamp', 0.5, 0.06, [0, -0.2, 5.6], 'z', 24); m.turn('dark', [[0.55, 0], [0.7, -0.35], [0.76, -0.35], [0.6, 0.1], [0.01, 0.2]], [0, -0.2, 5.7], [0, 0, 0], 32);
  // The sign in front of the rope
  m.cyl('steel', 0.035, 0.6, [0, -3.0, -0.3], 'z', 12); m.box('dark', [1.36, 0.05, 0.66], [0, -3.0, 0.16], [-14, 0, 0], 0.02); m.box('paper', [1.28, 0.03, 0.58], [0, -3.035, 0.15], [-14, 0, 0], 0.01);
  ['PLEASE', 'DO NOT TOUCH'].forEach((text, i) => m.add('ink', `text3d("${text}",height=${i ? 0.12 : 0.17},depth=0.02) | rot(76,0,0) | move(0,${-3.055 - i * 0.055},${0.27 - i * 0.22})`));
  s.box('wall', [0.3, 22, 9], [6.2, 2, 3.6], [0, 0, 0], 0);
  [-1, 2.2, 5.4].forEach((y) => { s.box('steel', [0.35, 0.5, 8], [5.9, y, 3.3], [0, 0, 0], 0.05); s.box('amber', [0.06, 0.14, 1.6], [5.7, y, 2.6], [0, 0, 0], 0); });
  s.box('lamp', [0.05, 4, 0.05], [5.9, 2, 5.6], [0, 0, 0], 0);
  const posts = [0.35, 1.05, 1.75, 2.45].map((a) => [Math.sin(a) * 2.6, -Math.cos(a) * 2.6]);
  posts.forEach(([x, y]) => { s.cyl('gold', 0.035, 0.85, [x, y, -0.1], 'z', 14); s.ball('gold', [0.07, 0.07, 0.07], [x, y, 0.36], 16); s.turn('gold', [[0.2, 0], [0.18, 0.04], [0.01, 0.06]], [x, y, -0.52]); });
  for (let i = 0; i < 3; i++) { const [a, b] = posts[i], [c, d] = posts[i + 1]; s.horn('rope', [[a, b, 0.28], [a + (c - a) * 0.3, b + (d - b) * 0.3, -0.08], [a + (c - a) * 0.7, b + (d - b) * 0.7, -0.08], [c, d, 0.28]], 0.035, 1, 14, 10); }
});
const cockpit = craft((m, s) => { // the empty seat
  m.box('cloth', [1.0, 0.22, 1.5], [0, 0.35, 0.35], [-10, 0, 0], 0.1); m.box('cloth', [0.72, 0.2, 0.4], [0, 0.5, 1.28], [-10, 0, 0], 0.09);
  m.box('cloth', [1.0, 0.95, 0.24], [0, -0.1, -0.38], [6, 0, 0], 0.1); m.box('leaf', [0.12, 0.24, 1.4], [0, 0.33, 0.36], [-10, 0, 0], 0.02);
  m.ball('pearl', [0.33, 0.36, 0.33], [0, -0.12, 0.02], 40); m.ball('screen', [0.29, 0.28, 0.21], [0, -0.23, 0.02], 36); m.box('leaf', [0.09, 0.5, 0.05], [0, -0.05, 0.33], [0, 0, 0], 0.01);
  m.box('dark', [4.4, 0.3, 0.9], [0, 1.35, -0.7], [-14, 0, 0], 0.05);
  s.box('dark', [0.22, 1.1, 0.16], [0.62, -0.1, -0.12], [0, 0, 0], 0.05); s.box('dark', [0.7, 2.6, 0.7], [1.55, -0.3, -0.62], [0, -12, 0], 0.08);
  s.horn('steel', [[2.2, 1.6, -0.4], [2.1, 1.3, 1.2], [1.5, 1.1, 2.4], [0, 1.0, 2.8]], 0.13, 1, 16, 14);
  [[1.35, 0.3, 'plasma'], [1.62, 0.3, 'mint'], [1.35, -0.1, 'fire'], [1.62, -0.1, 'plasma'], [1.48, -0.55, 'mint']].forEach(([x, y, c]) => s.box(c, [0.13, 0.13, 0.05], [x, y, -0.26 + (x - 1.5) * 0.2], [0, -12, 0], 0.01));
  s.box('plasma', [0.7, 0.02, 0.26], [0.85, 1.12, -0.5], [-14, 0, 0], 0);
});

const heroLight = { key: [-0.6, -0.5, 0.75], keyColor: [2.6, 2.4, 2.1], rim: [0.8, 0.75, 0.3], rimColor: [1.0, 1.9, 3.2] };
const redLight = { key: [0.2, -0.7, 0.9], keyColor: [1.5, 1.4, 1.5], rim: [-0.75, 0.6, 0.35], rimColor: [3.0, 0.75, 0.6] };

const SCENES = {
  // The Falcons and Hammers of Earth, all lights out
  fleet: { eye: [0.4, -7.2, 3.0], target: [0.1, 0.6, -0.2], fov: 44, h: 900, light: { key: [0.9, 0.5, 0.25], keyColor: [3.0, 3.4, 4.2], rim: [-0.9, 0.4, 0.4], rimColor: [1.2, 2.2, 4.0], sky: [0.14, 0.20, 0.32], box: 0.8 },
    build: () => join(...[[0, -2.6, 0, 1.15, 'fighter_9'], [-1.9, -0.4, 0.2, 1, 'fighter_1'], [2.0, 0.3, -0.3, 1, 'fighter_3'], [0.1, 2.2, 0.5, 0.95, 'fighter_8'], [-2.7, 3.4, -0.4, 0.9, 'fighter_10'], [2.9, 4.2, 0.4, 0.9, 'fighter_1'], [-0.7, 5.8, -0.3, 0.9, 'fighter_3'], [-4.4, 7, 0.4, 0.9, 'fighter_8'], [4.4, 8, -0.2, 0.9, 'fighter_9'], [1.4, 9, 0.6, 0.9, 'fighter_1']]
      .map(([x, y, z, scale, n]) => ship(n, { swap: DEAD, scale, at: [x, y, z], turn: [rand(-18, 18), rand(-28, 28), rand(-30, 30)] }))) },
  swarm: { eye: [0, -5.2, 1.0], target: [0, 0, 0.1], fov: 42, h: 980, light: redLight,
    build: () => join(place(get(BOSSES.boss_10, 'boss_10'), { turn: [84, 0, 0] }), ...Array.from({ length: 34 }, () => { const a = rand(0, 6.28), r = rand(1.2, 2.3); return alien(kinds[Math.floor(rand(0, 10))], { scale: rand(0.16, 0.34), at: [Math.cos(a) * r * 0.85, rand(-1.8, 1.4), Math.sin(a) * r * 1.15], turn: [rand(-15, 25), rand(-20, 20), 180 + rand(-25, 25)] }); })) },
  hangar: { eye: [1.0, -7.2, 1.9], target: [0.02, 0, 0.35], fov: 50, h: 1280, opaque: true, light: { key: [-0.05, -0.05, 1], keyColor: [0, 0, 0], rimColor: [0, 0, 0], sky: [0.02, 0.02, 0.03], ground: [0.02, 0.02, 0.03], box: 0, spots: [{ at: [0, -0.2, 5.3], color: [150, 135, 112], size: 0.8, cone: 0.88 }, { at: [1.5, -7.5, 3], color: [26, 28, 34], size: 1 }, { at: [0, 5.5, 5], color: [14, 34, 60], size: 1 }] }, spp: 300,
    build: () => join(buildModel(room, 'room'), ship('ship', { scale: 1.25, at: [0, 0, 0.05], turn: [0, 0, 152] })) },
  pip: { eye: [0.35, 3.3, 0.35], target: [0, 0, 0.02], fov: 40, h: 760, light: { key: [0.6, 0.8, 0.8], keyColor: [2.6, 2.4, 2.1], rim: [-0.8, -0.5, 0.4], rimColor: [0.9, 1.9, 3.2] }, build: () => get(PIP, 'pip') },
  launch: { eye: [-1.5, -3.5, 1.5], target: [0.05, 0.3, 0.05], fov: 40, h: 860, light: heroLight, build: () => ship('ship', { turn: [10, 16, -8] }) },
  wrecks: { eye: [0, -6, 2.2], target: [0, 0.5, 0], fov: 46, h: 960, light: { key: [0.85, -0.2, 0.55], keyColor: [6.5, 5.0, 3.4], rim: [-0.8, 0.5, 0.2], rimColor: [1.2, 1.7, 3.0], sky: [0.2, 0.22, 0.28], box: 1 }, exposure: 1.7,
    build: () => join(...Array.from({ length: 13 }, (_, i) => ship(fighters[1 + i * 3 % 10], { swap: DEAD, scale: rand(0.7, 1.15), at: [(i % 3 - 1) * 1.9 + rand(-0.5, 0.5), -0.6 + i * 0.8, rand(-1.5, 1.7)], turn: [rand(0, 360), rand(0, 360), rand(0, 360)] }))) },
  button: { eye: [0.75, 2.75, 1.0], target: [0, 0.12, 0.02], fov: 40, h: 760, light: { key: [0.4, 0.8, 0.9], keyColor: [2.6, 2.5, 2.2], rim: [-0.8, -0.6, 0.3], rimColor: [0.8, 2.6, 2.0] }, build: () => alien('enemy_bee', { swap: FREE, turn: [-48, 10, 0] }) },
  seat: { eye: [0.75, -3.9, 1.15], target: [0, 0.2, 0.35], fov: 47, h: 1000, light: { key: [-0.5, -0.6, 0.6], keyColor: [1.5, 1.7, 2.0], rim: [0.3, 0.9, 0.5], rimColor: [0.9, 3.0, 2.3], sky: [0.05, 0.08, 0.09], box: 0.35 }, exposure: 1.3, spp: 360, build: () => buildModel(cockpit, 'cockpit') },
  door: { eye: [0, -6.4, 0.2], target: [0, 0, -0.45], fov: 44, h: 1100, light: redLight,
    build: () => join(place(join(get(BOSSES.boss_10, 'boss_10'), ...crowd(40, 1.0, 1.75)), { turn: [82, 0, 0], scale: 1.2 }), ship('ship', { swap: MIRA, scale: 0.34, at: [0.15, -1.1, -0.72], turn: [10, 38, -30] }), ship('ship', { scale: 0.3, at: [-0.35, -3.2, -1.15], turn: [22, 0, -6] })) },
  free: { eye: [0, -6.0, 0.9], target: [0, 0, 0.05], fov: 46, h: 1000, light: { ...heroLight, rimColor: [0.7, 2.6, 2.0] },
    build: () => join(place(get(BOSSES.boss_10, 'boss_10', { eye: 'mint', violet: 'mint' }), { turn: [84, 0, 0], scale: 0.62, at: [0, 1.6, 0.15] }), ...Array.from({ length: 30 }, (_, i) => { const a = i / 30 * 6.28 + rand(-0.15, 0.15), r = rand(1.1, 2.6); return alien(kinds[Math.floor(rand(0, 10))], { swap: FREE, scale: rand(0.24, 0.42), at: [Math.cos(a) * r * 0.85, rand(-1.6, 1), Math.sin(a) * r * 1.2], turn: [rand(-30, 30), rand(-40, 40), a * 57.3 - 90 + rand(-60, 60)] }); })) },
  mira: { eye: [0.2, -5.6, 2.2], target: [0.0, 0.1, 0], fov: 46, h: 860, light: heroLight,
    build: () => join(ship('ship', { swap: MIRA, scale: 1.0, at: [0.75, 0.9, 0.3], turn: [6, -20, 14] }), ship('ship', { scale: 1.0, at: [-0.8, -0.35, -0.2], turn: [8, 18, -12] }), alien('enemy_bee', { swap: FREE, scale: 0.3, at: [0.35, -1.0, 0.5], turn: [0, 15, -10] })) },
  signal: { eye: [-0.5, -4.8, 1.8], target: [0.0, 0.5, 0.3], fov: 47, h: 860, light: heroLight,
    build: () => join(ship('ship', { at: [-0.45, -0.3, -0.2], turn: [8, 10, -14] }), alien('enemy_bee', { swap: FREE, scale: 0.36, at: [0.75, 0, 0.1], turn: [0, -10, -16] })) },
  home: { eye: [0, -5.4, 2.6], target: [0, 1.6, -0.1], fov: 46, h: 900, light: { ...heroLight, key: [0.35, 0.8, 0.45], keyColor: [3.4, 2.7, 1.9] },
    build: () => join(ship('ship', { at: [-0.55, -1.4, 0], turn: [6, 6, -4] }), ship('ship', { swap: MIRA, at: [1.05, -0.5, 0.1], turn: [6, -4, 4] }), ...Array.from({ length: 30 }, (_, i) => alien(kinds[i * 7 % 10], { swap: FREE, scale: rand(0.36, 0.5), at: [rand(-1, 1) * (1.7 + i * 0.14), 0.8 + i * 0.42, rand(-0.5, 1.2)], turn: [rand(-4, 10), rand(-14, 14), rand(-12, 12)] }))) }
};
// The swarm again, wide enough that nothing is cut off, for art/banner.html. Only drawn when asked for by name.
SCENES.banner = { ...SCENES.swarm, w: 1300, h: 1000, extra: true };
// The first sight of each boss: from the front and a little below
const POSE = { boss_1: [58, 0, 26], boss_2: [52, 0, 24], boss_3: [66, 0, 16], boss_4: [60, 0, 20], boss_5: [66, 0, 26], boss_6: [56, 0, 26], boss_7: [54, 0, 20], boss_8: [52, 0, 24], boss_9: [66, 0, 20], boss_10: [84, 0, 0] };
for (const [name, [tilt, , yaw]] of Object.entries(POSE)) {
  SCENES['face_' + name] = { eye: [0, -4.4, 0], target: [0, 0, 0], fov: 42, h: 800, light: { key: [-0.55, -0.7, 0.75], keyColor: [2.6, 2.4, 2.3], rim: [0.85, 0.45, 0.4], rimColor: [3.4, 0.9, 0.9] },
    build: () => place(name === 'boss_10' ? join(get(BOSSES[name], name), ...crowd(26, 1.0, 1.4)) : place(get(BOSSES[name], name), { turn: [0, 0, 180 + yaw] }), { turn: [tilt, 0, 0] }) };
}

for (const [name, s] of Object.entries(SCENES)) {
  seed = 7 + name.length * 131 + name.charCodeAt(name.length - 1);
  if (filter ? !new RegExp(filter).test(name) : s.extra) continue;
  const w = Math.round((s.w || 720) * q), h = Math.round(s.h * q);
  const light = await render(s.build(), mats, { w, h, spp: Math.max(16, Math.round((s.spp || 200) * q)), eye: s.eye, target: s.target, fov: s.fov, light: s.light });
  writeFileSync(`${out}/${name}.png`, png(develop(bloom(light, w, h, h * 0.014, 0.6), s.exposure || 1), w, h));
  console.log(name, w, h);
}
process.exit(0);
