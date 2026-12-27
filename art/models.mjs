// Renders the pickup, asteroid and treasure ship models to transparent PNGs in www/images/.
// Run from the project folder: node art/models.mjs
import { writeFileSync } from 'node:fs';
import { loadSculta } from 'sculta-3d';

// A metal ring with a coloured core; the raised symbol differs per pickup, so colour is not the only cue
const capsule = (rgb, symbol) => `
ring = torus(1.0, 0.17, segs=48) | mat("rim", color=(0.80, 0.85, 0.92), metallic=0.8, roughness=0.25)
core = cyl(0.94, 0.30, segs=48) | bevel(top_rim, 0.08, segs=3) | mat("core", color=(${rgb}), metallic=0.1, roughness=0.35, emissive=(${rgb}))
sign = ${symbol} | mat("sign", color=(1, 1, 1), metallic=0, roughness=0.5, emissive=(0.9, 0.9, 0.9))
`;
const flat = (points) => `extrude2d([${points}], 0.1, 0.34)`;

const models = {
  power: [96, capsule('0.95, 0.62, 0.05', flat('(-0.5,-0.05),(0,0.55),(0.5,-0.05),(0.2,-0.05),(0.2,-0.5),(-0.2,-0.5),(-0.2,-0.05)'))],
  rapid: [96, capsule('0.62, 0.80, 0.08', flat('(0.12,0.62),(-0.42,-0.08),(-0.05,-0.08),(-0.14,-0.62),(0.42,0.12),(0.06,0.12)'))],
  shield: [96, capsule('0.05, 0.50, 0.95', flat('(-0.45,0.42),(0,0.56),(0.45,0.42),(0.42,-0.1),(0,-0.58),(-0.42,-0.1)'))],
  slow: [96, capsule('0.45, 0.25, 0.92', 'union([box(0.14, 0.52, 0.24, at=(0, 0.2, 0.22)), box(0.44, 0.14, 0.24, at=(0.15, 0, 0.22))])')],
  nova: [96, capsule('0.05, 0.68, 0.66', flat(Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 ? 0.26 : 0.64, a = i * Math.PI / 8;
    return `(${(r * Math.cos(a)).toFixed(3)},${(r * Math.sin(a)).toFixed(3)})`;
  }).join(',')))],
  life: [96, capsule('0.10, 0.70, 0.28', 'union([box(0.9, 0.28, 0.24, at=(0, 0, 0.22)), box(0.28, 0.9, 0.24, at=(0, 0, 0.22))])')],
  coin: [64, `
disc = cyl(1.0, 0.24, segs=48) | bevel(top_rim, 0.07, segs=3) | mat("gold", color=(1.0, 0.72, 0.12), metallic=0.5, roughness=0.3, emissive=(0.35, 0.22, 0.0))
rim = torus(0.80, 0.09, segs=48) | move(0, 0, 0.12) | mat("gold2", color=(1.0, 0.86, 0.35), metallic=0.5, roughness=0.25, emissive=(0.4, 0.28, 0.02))
star = extrude2d([${Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 0.24 : 0.56, a = Math.PI / 2 + i * Math.PI / 5;
    return `(${(r * Math.cos(a)).toFixed(3)},${(r * Math.sin(a)).toFixed(3)})`;
  }).join(',')}], 0.05, 0.22) | mat("gold3", color=(1.0, 0.95, 0.65), metallic=0.3, roughness=0.3, emissive=(0.5, 0.42, 0.1))
`],
  treasure: [160, `
hull = sphere(1.0, segs=40, rings=20) | scale(0.62, 1.0, 0.35) | mat("gold", color=(0.95, 0.66, 0.12), metallic=0.6, roughness=0.3, emissive=(0.2, 0.12, 0))
wingL = extrude2d([(-0.4,0.35),(-1.25,0.75),(-1.15,0.1),(-0.4,-0.45)], -0.08, 0.08) | mat("bronze", color=(0.70, 0.36, 0.10), metallic=0.6, roughness=0.4)
wingR = extrude2d([(0.4,0.35),(0.4,-0.45),(1.15,0.1),(1.25,0.75)], -0.08, 0.08) | mat("bronze", color=(0.70, 0.36, 0.10), metallic=0.6, roughness=0.4)
band = box(1.24, 0.14, 0.30, at=(0, 0.2, 0.18)) | mat("trim", color=(1, 0.92, 0.6), metallic=0.5, roughness=0.3)
gem = icosphere(0.30, subdiv=0) | move(0, -0.28, 0.34) | mat("gem", color=(0.1, 0.9, 0.85), metallic=0.1, roughness=0.15, emissive=(0.05, 0.6, 0.55))
podL = cyl(0.17, 0.75, axis=y) | move(-0.72, 0.42, 0.06) | mat("steel", color=(0.62, 0.68, 0.78), metallic=0.8, roughness=0.3)
podR = cyl(0.17, 0.75, axis=y) | move(0.72, 0.42, 0.06) | mat("steel", color=(0.62, 0.68, 0.78), metallic=0.8, roughness=0.3)
`]
};

// Three different rocks. Two craters each and never three: three read as a face.
[[1, 0.92, 1.05], [1.12, 0.85, 0.9], [0.9, 1.1, 0.95]].forEach(([sx, sy, sz], n) => {
  const crater = (a, d, r) => `sphere(${r}, segs=16, rings=8, at=(${(d * Math.cos(a)).toFixed(2)}, ${(d * Math.sin(a)).toFixed(2)}, 0.86))`;
  models['asteroid_' + (n + 1)] = [128, `
rock = icosphere(1.0, subdiv=2) | scale(${sx}, ${sy}, ${sz}) | cut(union([${crater(n * 2 + 0.6, 0.3, 0.42)}, ${crater(n * 2 + 2.2, 0.62, 0.2)}])) | flat() | mat("rock", color=(0.50, 0.43, 0.38), metallic=0.05, roughness=0.9)
`];
});

const engine = await loadSculta();
for (const [name, [size, code]] of Object.entries(models)) {
  const session = engine.createSession();
  const seen = session.eval(code, { strict: true });
  if (seen?.ok === false) throw new Error(name + ': ' + JSON.stringify(seen).slice(0, 600));
  const png = session.exportViewPngBytes({ view: 'top', size, scene: true, transparent: true, labels: false });
  writeFileSync(new URL(`../www/images/${name}.png`, import.meta.url), png);
  session.free();
  console.log(name, png.length);
}
