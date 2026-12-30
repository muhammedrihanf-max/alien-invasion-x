// Renders all craft to PNG files. Usage: node art/render-fleet.mjs <output folder> [quality 0.1-1] [name filter]
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildModel, place, join, bounds } from './kit.mjs';
import { render, develop, bloom, png } from './tracer.mjs';
import { MATERIALS, SHIPS, ENEMIES, BOSSES, WRECKS, POD } from './fleet.mjs';

const [, , out = 'art/out', quality = '1', filter = ''] = process.argv, q = +quality;
mkdirSync(out, { recursive: true });
const PITCH = 0.32, BANKS = [-0.55, -0.28, 0, 0.28, 0.55];

// The size of the model on the picture, from all sides that are drawn
function frame(views) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { scene, bank = 0 } of views) for (let i = 0; i < scene.tris.length; i += 3) {
    const x0 = scene.tris[i], y0 = scene.tris[i + 1], z0 = scene.tris[i + 2], c = Math.cos(bank), s = Math.sin(bank);
    const x = x0 * c + z0 * s, z = -x0 * s + z0 * c, y = y0 * Math.cos(PITCH) + z * Math.sin(PITCH);
    b[0] = Math.min(b[0], x); b[2] = Math.max(b[2], x); b[1] = Math.min(b[1], y); b[3] = Math.max(b[3], y);
  }
  return b;
}
const sizes = {};
const EDGE = { rimColor: [1.1, 1.7, 2.7], sky: [0.28, 0.33, 0.46] }; // stronger edge light, so that dark hulls stand out from space
const wanted = (name) => !filter || new RegExp(filter).test(name);
// views: more pictures behind the banking ones, each { scene, bank }. All share one frame, so that nothing jumps.
async function shoot(name, scene, { height, banks = BANKS, spp, square, light, margin = 1.05, views = [] }) {
  if (!wanted(name)) return;
  const all = [...banks.map((bank) => ({ scene, bank })), ...views], b = frame(all), w = Math.max(-b[0], b[2]) * 2 * margin, h = (b[3] - b[1]) * margin, side = square ? Math.max(w, h) : 0;
  const H = Math.round(height * q), W = Math.round(H * (square ? 1 : w / h)), strip = new Uint8Array(W * all.length * H * 4);
  for (let i = 0; i < all.length; i++) {
    const rgba = develop(bloom(await render(all[i].scene, MATERIALS, { light, w: W, h: H, spp: Math.max(16, Math.round(spp * q)), ortho: side || h, pitch: PITCH, bank: all[i].bank || 0, center: [0, (b[1] + b[3]) / 2] }), W, H, H * 0.022, 0.55));
    for (let y = 0; y < H; y++) strip.set(rgba.subarray(y * W * 4, (y + 1) * W * 4), (y * W * all.length + i * W) * 4);
  }
  writeFileSync(`${out}/${name}.png`, png(strip, W * all.length, H));
  sizes[name] = [W, H];
  console.log(name, W, H, all.length + ' pictures', scene.tris.length / 9 + ' triangles', (h).toFixed(3) + ' model units high');
}

// Layers of a boss: square pictures around the middle of the model, `size` model units wide, side by side.
// flat: for a layer that turns in the game. It is seen from straight above and lit from there, so its light fits at every angle.
const FLAT = { key: [0, 0, 1], keyColor: [2.6, 2.6, 2.9], rim: [0, 0, 1], rimColor: [0.6, 0.8, 1.5], sky: [0.75, 0.8, 1.15], box: 0 };
async function shootLayer(name, scenes, { size, unit, spp = 160, flat }) {
  if (!wanted(name)) return;
  const S = Math.round(size * unit * q), strip = new Uint8Array(S * scenes.length * S * 4);
  for (let i = 0; i < scenes.length; i++) {
    const rgba = develop(bloom(await render(scenes[i], MATERIALS, { light: flat ? FLAT : EDGE, w: S, h: S, spp: Math.max(16, Math.round(spp * q)), ortho: size, pitch: flat ? 0 : PITCH, center: [0, 0] }), S, S, 11 * q, 0.55));
    for (let y = 0; y < S; y++) strip.set(rgba.subarray(y * S * 4, (y + 1) * S * 4), (y * S * scenes.length + i * S) * 4);
  }
  writeFileSync(`${out}/${name}.png`, png(strip, S * scenes.length, S));
  console.log(name, S, scenes.length + ' pictures');
}

const alien = (parts, name, options) => place(buildModel(parts, name, options), { turn: [0, 0, 180] });
// Pictures after the five banking ones: charge in three steps, then each cannon kicks. Then the same ten for the damaged ship.
const heavy = (pose) => alien(ENEMIES.enemy_heavy, 'enemy_heavy', { pose });
const heavyActs = (broken) => [{ charge: 0.35, broken }, { charge: 0.7, broken }, { charge: 1, broken }, { charge: 0.6, right: 1, broken }, { charge: 0.25, left: 1, broken }].map((pose) => ({ scene: heavy(pose) }));
// A freed ship: its red lights are green. Always the last picture of a sheet.
const freed = (scene) => ({ scene: { ...scene, names: scene.names.map((n) => (n === 'eye' || n === 'fire' ? 'mint' : n)) } });
// The other enemies: charge in three steps, the shot, freed
const acts = (name) => [{ charge: 0.35 }, { charge: 0.7 }, { charge: 1 }, ...(name === 'enemy_spinner' ? [] : [{ fire: 1 }])].map((pose) => ({ scene: alien(ENEMIES[name], name, { pose }) }));
const viewsOf = (name) => [
  ...(name === 'enemy_heavy' ? [...heavyActs(false), ...BANKS.map((bank) => ({ scene: heavy({ broken: true }), bank })), ...heavyActs(true)] : acts(name)),
  freed(alien(ENEMIES[name], name))
];
// Ships: nine banking pictures, three steps that open for Overdrive. The Pioneer also slides one gun back, left and right
const BANKS9 = [-0.55, -0.4125, -0.275, -0.1375, 0, 0.1375, 0.275, 0.4125, 0.55];
const shipActs = (name, parts) => [{ open: 0.33 }, { open: 0.67 }, { open: 1 }, ...(name === 'ship' ? [{ left: 1 }, { right: 1 }] : [])].map((pose) => ({ scene: buildModel(parts, name, { pose }) }));
for (const [name, parts] of Object.entries(SHIPS)) await shoot(name, buildModel(parts, name), { height: 208, spp: 200, square: true, banks: BANKS9, views: wanted(name) ? shipActs(name, parts) : [] });
if (wanted('pod')) await shootLayer('pod', [buildModel(POD, 'pod')], { size: 1.1, unit: 60 });
for (const [name, parts] of Object.entries(ENEMIES)) await shoot(name, alien(parts, name), { height: 184, spp: 180, light: EDGE, banks: name === 'enemy_spinner' ? [0] : BANKS, views: wanted(name) ? viewsOf(name) : [] });
if (wanted('wreck')) await shootLayer('wreck', WRECKS.map((piece, i) => buildModel(piece, 'wreck ' + i)), { size: 1.1, unit: 87, light: EDGE });
// Button, the first freed ship: a bee with green lights that flies beside the player
{
  const bee = buildModel(ENEMIES.enemy_bee, 'button');
  await shoot('button', { ...bee, names: bee.names.map((n) => (n === 'eye' || n === 'fire' ? 'mint' : n)) }, { height: 128, spp: 180, light: EDGE });
}
for (const [name, parts] of Object.entries(BOSSES)) {
  let scene = alien(parts, name);
  if (name === 'boss_10') scene = hiveMind(scene);
  await shoot(name, scene, { height: 520, spp: 160, banks: [0], light: EDGE, margin: 1.06 });
}

// The other bosses in layers. Each picture is cut to its layer; the printed numbers place it in the game (see the boss parts in game.js)
async function shootPart(name, views, { height, flat, spp = 160, pad = 0.05 }) {
  if (!wanted(name)) return;
  const boxes = views.map((scene) => { const b = flat ? bounds(scene) : null; return flat ? [b[0], b[1], b[3], b[4]] : frame([{ scene }]); });
  const w = Math.max(...boxes.map((b) => b[2] - b[0])) + pad * 2, h = Math.max(...boxes.map((b) => b[3] - b[1])) + pad * 2;
  const H = Math.round(h * height * q), W = Math.round(w * height * q), strip = new Uint8Array(W * views.length * H * 4), at = [];
  for (let i = 0; i < views.length; i++) {
    const b = boxes[i], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, scene = place(views[i], { at: [-cx, 0, 0] });
    const rgba = develop(bloom(await render(scene, MATERIALS, { light: flat ? FLAT : EDGE, w: W, h: H, spp: Math.max(16, Math.round(spp * q)), ortho: h, pitch: flat ? 0 : PITCH, center: [0, cy] }), W, H, 11 * q, 0.55));
    for (let y = 0; y < H; y++) strip.set(rgba.subarray(y * W * 4, (y + 1) * W * 4), (y * W * views.length + i * W) * 4);
    at.push([cx, cy]);
  }
  writeFileSync(`${out}/${name}.png`, png(strip, W * views.length, H));
  console.log('PART', JSON.stringify({ name, W, H, w: +w.toFixed(4), h: +h.toFixed(4), at: at.map((a) => a.map((v) => +v.toFixed(4))) }));
}
{
  const unit = 170, get = (boss, only, options = {}) => alien(BOSSES[boss], `${boss} ${only}`, { only, ...options });
  const pair = (boss, only) => [get(boss, only, { half: 1, pose: { open: 0 } }), get(boss, only, { half: -1, pose: { open: 0 } })]; // left and right on the screen
  const poses = (boss, only, list) => list.map((pose) => get(boss, only, { pose })), jaws = [{ jaw: 0 }, { jaw: 0.5 }, { jaw: 1 }], states = [{}, { broken: true }];
  const parts = {
    boss_1_body: () => poses('boss_1', 'body', states), boss_1_pod: () => pair('boss_1', 'pod'), boss_1_lid: () => pair('boss_1', 'lid'),
    boss_2_tail: () => [get('boss_2', 'tail')], boss_2_wing: () => pair('boss_2', 'wing'), boss_2_body: () => poses('boss_2', 'body', states), boss_2_head: () => poses('boss_2', 'head', jaws),
    boss_3_blade: () => pair('boss_3', 'blade'), boss_3_body: () => poses('boss_3', 'body', states), boss_3_skull: () => poses('boss_3', 'skull', jaws),
    boss_4_star: () => poses('boss_4', 'star', [{ heat: 0 }, { heat: 1 }, { heat: 2 }]), boss_4_cage: () => [get('boss_4', 'cage')], boss_4_halo: () => [get('boss_4', 'halo')], boss_4_gun: () => [get('boss_4', 'gun')]
  };
  // Bosses 30 to 50. The last picture of a body is the freed one: green lights
  const free = (scene) => freed(scene).scene, bodies = (boss, only) => [...poses(boss, only, states), free(get(boss, only))];
  const legs = (a, b) => join(get('boss_7', a, { half: 1 }), get('boss_7', b, { half: -1 }));
  Object.assign(parts, {
    boss_6_tail: () => [get('boss_6', 'tail')], boss_6_fin: () => pair('boss_6', 'fin'), boss_6_body: () => bodies('boss_6', 'body'), boss_6_trident: () => [get('boss_6', 'trident')],
    boss_7_legs: () => [legs('leg0', 'leg1'), legs('leg1', 'leg0')], boss_7_body: () => bodies('boss_7', 'body'), boss_7_abdomen: () => bodies('boss_7', 'abdomen'),
    boss_8_body: () => bodies('boss_8', 'body'), boss_8_spikes: () => [get('boss_8', 'spikes')], boss_8_jaw: () => pair('boss_8', 'jaw'),
    boss_9_body: () => bodies('boss_9', 'body'), boss_9_crown: () => poses('boss_9', 'crown', [{}, { points: false }]), boss_9_wing: () => pair('boss_9', 'wing'),
    boss_10_arms: () => [get('boss_10', 'arms')], boss_10_body: () => [get('boss_10', 'body'), free(get('boss_10', 'body'))], boss_10_iris: () => [get('boss_10', 'iris'), free(get('boss_10', 'iris'))],
    boss_10_crowd: () => [hiveMind(null), free(hiveMind(null))]
  });
  for (const [name, views] of Object.entries(parts)) if (wanted(name)) await shootPart(name, views(), { height: unit, flat: /cage|halo|crown/.test(name), pad: name === 'boss_10_iris' ? 0.16 : 0.05 });
  // How the whole picture lies around the model: the parts are placed against it
  for (const name of Object.keys(BOSSES)) if (name !== 'boss_5' && wanted(name)) { const b = frame([{ scene: name === 'boss_10' ? hiveMind(alien(BOSSES[name], name)) : alien(BOSSES[name], name) }]); console.log('WHOLE', JSON.stringify({ name, h: +((b[3] - b[1]) * 1.06).toFixed(4), cy: +((b[1] + b[3]) / 2).toFixed(4) })); }
}

// The Void in layers (see fleet.mjs). boss_5 itself stays as one picture for the menus.
{
  const unit = 160, layer = (only, pose) => alien(BOSSES.boss_5, 'boss_5 ' + only, { only, pose }), steps = [0, 0.33, 0.67, 1];
  if (wanted('boss_5_ring')) await shootLayer('boss_5_ring', steps.map((open) => layer('ring', { open })), { size: 3.5, unit, flat: true });
  if (wanted('boss_5_door')) await shootLayer('boss_5_door', steps.map((open) => layer('door', { open })), { size: 1.8, unit });
  if (wanted('boss_5_body')) await shootLayer('boss_5_body', [layer('body', {}), layer('body', { broken: true })], { size: 2.16, unit });
}

// The home screen: each ship seen from behind while it turns from side to side. 24 views in a 6 x 4 grid.
for (const [name, parts] of Object.entries(SHIPS)) {
  const file = 'turn_' + name, S = Math.round(256 * q), sheet = new Uint8Array(S * 6 * S * 4 * 4);
  if (filter && !new RegExp(filter).test(file)) continue;
  const model = buildModel(parts, name);
  for (let i = 0; i < 24; i++) {
    const swing = i / 23 * 2 - 1, rgba = develop(bloom(await render(place(model, { turn: [0, -swing * 16, swing * 38] }), MATERIALS, {
      w: S, h: S, spp: Math.max(16, Math.round(110 * q)), ortho: 2.75, pitch: 0.88, center: [0, 0.03], light: { rimColor: [0.8, 1.4, 2.4] }
    }), S, S, S * 0.02, 0.6));
    for (let y = 0; y < S; y++) sheet.set(rgba.subarray(y * S * 4, (y + 1) * S * 4), ((Math.floor(i / 6) * S + y) * S * 6 + (i % 6) * S) * 4);
  }
  writeFileSync(`${out}/${file}.png`, png(sheet, S * 6, S * 4));
  console.log(file);
}
// The Hive Mind is a crowd: captured ships of every kind, holding on to each other
export function hiveMind(core) {
  const kinds = Object.entries(ENEMIES), list = core ? [core] : [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + 0.19, r = 0.98 + (i % 3) * 0.17;
    list.push(place(buildModel(kinds[(i * 3) % 10][1], 'hive ' + i), {
      scale: 0.3, turn: [(i * 37) % 50 - 25, (i * 53) % 50 - 25, a * 180 / Math.PI + 90 + (i * 71) % 60 - 30], at: [Math.cos(a) * r, Math.sin(a) * r, 0.02 + (i % 2) * 0.14]
    }));
  }
  return join(...list);
}
