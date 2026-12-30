// Building blocks for the 3D models. Every block becomes a line of Sculta script.
// Craft are modelled with the nose at +y, wings along x and the top at +z.
import { loadSculta } from 'sculta-3d';
import { readGlb } from './tracer.mjs';

const f = (v) => (Math.abs(v) < 1e-5 ? '0' : v.toFixed(4)), vec = (v) => '(' + v.map(f).join(',') + ')';

export class Parts {
  constructor() { this.lines = []; this.layer = 'body'; }
  add(mat, expr) { this.lines.push({ layer: this.layer, text: `p${this.lines.length} = ${expr} | mat("${mat}")` }); return this; }
  // Everything after this call belongs to a layer that can be rendered alone
  part(name) { this.layer = name; return this; }

  // A body along y. sections: [y, half width, half height, z, belly = 1 (height of the lower half)]
  hull(mat, sections, { n = 2.3, segs = 26, x = 0 } = {}) {
    const rows = sections.slice().sort((a, b) => a[0] - b[0]).map(([y, w, h, z = 0, belly = 1]) => {
      const pts = [];
      for (let i = 0; i < segs; i++) {
        const a = i / segs * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), up = Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * h;
        pts.push(vec([Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * w + x, -(up * (s < 0 ? belly : 1) + z)]));
      }
      return `(${f(y)},[${pts.reverse().join(',')}])`; // the turn onto the y axis flips z
    });
    return this.add(mat, `loft([${rows.join(',')}]) | rot(-90,0,0)`);
  }
  // A wing along x. stations: [x, front y, back y, z, thickness]
  wing(mat, stations) {
    const rows = stations.map(([x, front, back, z = 0, t = 0.06]) => {
      const c = front - back, pts = [[front, 0], [front - c * 0.12, 0.38], [front - c * 0.4, 0.5], [back + c * 0.12, 0.25], [back, 0], [back + c * 0.12, -0.2], [front - c * 0.4, -0.4], [front - c * 0.12, -0.3]];
      return `(${f(x)},[${pts.map(([y, k]) => vec([-(z + k * t), y])).reverse().join(',')}])`;
    });
    return this.add(mat, `loft([${rows.join(',')}]) | rot(0,90,0)`);
  }
  // A flat plate seen from above, with a chamfered edge
  plate(mat, pts, z0, z1, bevel = 0.02) {
    let area = 0;
    pts.forEach(([x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; area += x * v - u * y; });
    const list = (area < 0 ? pts.slice().reverse() : pts).map(vec).join(',');
    return this.add(mat, `extrude2d([${list}],${f(z0)},${f(z1)})` + (bevel ? ` | bevel(top_rim,${f(bevel)})` : ''));
  }
  // An upright fin: points are [y, z]
  fin(mat, pts, x, t = 0.04, lean = 0) {
    return this.add(mat, `extrude2d([${pts.map(vec).join(',')}],${f(-t / 2)},${f(t / 2)},plane="yz") | rot(0,${f(lean)},0) | move(${f(x)},0,0)`);
  }
  cyl(mat, r, len, at, axis = 'y', segs = 24) { return this.add(mat, `cyl(${f(r)},${f(len)},axis=${axis},segs=${segs}) | move(${at.map(f).join(',')})`); }
  box(mat, size, at, rot = [0, 0, 0], bevel = 0.02) {
    return this.add(mat, `box(${size.map(f).join(',')})` + (bevel ? ` | bevel(all,${f(Math.min(bevel, Math.min(...size) * 0.3))})` : '') + ` | rot(${rot.map(f).join(',')}) | move(${at.map(f).join(',')})`);
  }
  ball(mat, size, at, segs = 28) { return this.add(mat, `sphere(1,segs=${segs},rings=${segs >> 1}) | scale(${size.map(f).join(',')}) | move(${at.map(f).join(',')})`); }
  ring(mat, R, r, at, rot = [0, 0, 0], segs = 48) { return this.add(mat, `torus(${f(R)},${f(r)},segs=${segs}) | rot(${rot.map(f).join(',')}) | move(${at.map(f).join(',')})`); }
  // A turned part. profile: [radius, height] along the axis
  turn(mat, profile, at, rot = [0, 0, 0], segs = 28) { return this.add(mat, `revolve([${profile.map(vec).join(',')}],segs=${segs}) | rot(${rot.map(f).join(',')}) | move(${at.map(f).join(',')})`); }
  // An engine that points to -y
  engine(r, len, [x, y, z], { metal = 'dark', glow = 'plasma' } = {}) {
    this.turn(metal, [[0, 0], [r * 0.72, 0], [r, len * 0.22], [r, len * 0.62], [r * 0.82, len], [r * 0.7, len], [r * 0.74, len * 0.7], [0, len * 0.7]], [x, y, z], [90, 0, 0]);
    this.ring('steel', r * 0.99, r * 0.07, [x, y - len * 0.42, z], [90, 0, 0], 28);
    return this.ball(glow, [r * 0.66, r * 0.42, r * 0.66], [x, y - len * 0.74, z], 18);
  }
  // A curved horn, claw, leg or cable
  horn(mat, path, r, end = 0.08, segs = 12, sides = 12) {
    const e = end * r < 0.004 ? 0.004 / r : end;
    return this.add(mat, `sweep(circle2d(${f(r)},segs=${sides}), bezier([${path.map(vec).join(',')}],segs=${segs}), scale_end=${f(e)}, cap="flat")`);
  }
  gun(r, len, at, metal = 'steel') { // barrel towards +y, with a muzzle and a sleeve
    this.cyl(metal, r, len, [at[0], at[1] + len / 2, at[2]], 'y', 16);
    this.cyl('dark', r * 1.55, len * 0.36, [at[0], at[1] + len * 0.12, at[2]], 'y', 16);
    return this.cyl('dark', r * 1.35, len * 0.1, [at[0], at[1] + len * 0.96, at[2]], 'y', 16);
  }
}

// mid: parts on the centre line. side: parts of the right half; the left half is their mirror image.
// pose: numbers that move parts of the model, such as { charge: 0.5 }. Without a pose it stands still.
export const craft = (build) => (pose = {}) => {
  const mid = new Parts(), side = new Parts();
  build(mid, side, pose);
  return { mid, side };
};

const engine = await loadSculta();
function mesh(parts, label, only) {
  const lines = parts.lines.filter((line) => !only || line.layer === only).map((line) => line.text);
  if (!lines.length) return { tris: [], mats: [], names: [] };
  const session = engine.createSession();
  try {
    for (const line of lines) {
      const seen = session.eval(line, { strict: false });
      if (seen?.ok === false) throw new Error(`${label}: ${seen.text || JSON.stringify(seen)}\n  ${line.slice(0, 300)}`);
    }
    return readGlb(session.exportSceneBytes('glb'));
  } finally { session.free(); }
}

// only: the name of one layer, or nothing for the whole model. half: 1 or -1 for one of the two mirrored sides
export function buildModel(model, label = 'model', { pose, only, half } = {}) {
  const { mid, side } = model(pose), a = mesh(mid, label, only), b = mesh(side, label, only), scene = { tris: a.tris, mats: a.mats, names: a.names };
  const add = (sign) => {
    for (let i = 0; i < b.tris.length; i += 9) {
      const t = b.tris;
      if (sign > 0) for (let k = 0; k < 9; k++) scene.tris.push(t[i + k]);
      else scene.tris.push(-t[i], t[i + 1], t[i + 2], -t[i + 6], t[i + 7], t[i + 8], -t[i + 3], t[i + 4], t[i + 5]);
      const name = b.names[b.mats[i / 9]];
      let id = scene.names.indexOf(name);
      if (id < 0) id = scene.names.push(name) - 1;
      scene.mats.push(id);
    }
  };
  if (half !== -1) add(1);
  if (half !== 1) add(-1);
  return scene;
}

// Moves a finished model. order: scale, turn around z, x, y (degrees), then move
export function place(scene, { scale = 1, turn = [0, 0, 0], at = [0, 0, 0] } = {}) {
  const [tx, ty, tz] = turn.map((d) => d * Math.PI / 180), out = new Array(scene.tris.length);
  const rot = (a, b, t) => [a * Math.cos(t) - b * Math.sin(t), a * Math.sin(t) + b * Math.cos(t)];
  for (let i = 0; i < out.length; i += 3) {
    let x = scene.tris[i] * scale, y = scene.tris[i + 1] * scale, z = scene.tris[i + 2] * scale;
    [x, y] = rot(x, y, tz); [y, z] = rot(y, z, tx); [z, x] = rot(z, x, ty);
    out[i] = x + at[0]; out[i + 1] = y + at[1]; out[i + 2] = z + at[2];
  }
  return { tris: out, mats: scene.mats, names: scene.names };
}
export function join(...scenes) {
  const out = { tris: [], mats: [], names: [] };
  for (const s of scenes) {
    const map = s.names.map((n) => { const i = out.names.indexOf(n); return i < 0 ? out.names.push(n) - 1 : i; });
    for (const v of s.tris) out.tris.push(v);
    for (const m of s.mats) out.mats.push(map[m]);
  }
  return out;
}
export function bounds(scene) {
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  scene.tris.forEach((v, i) => { const a = i % 3; b[a] = Math.min(b[a], v); b[a + 3] = Math.max(b[a + 3], v); });
  return b;
}
