// A small path tracer for the game's art. Sculta builds the shapes, this turns them into pictures:
// real light bounces, metal, glass, glowing engines and hull panels. No dependencies.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { deflateSync } from 'node:zlib';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

// --- Meshes ------------------------------------------------------------------

// Reads the triangles and material names of a .glb file
export function readGlb(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), jsonLength = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLength)));
  const bin = bytes.byteOffset + 20 + jsonLength + 8;
  const read = (index) => {
    const a = json.accessors[index], b = json.bufferViews[a.bufferView];
    const at = bin + (b.byteOffset || 0) + (a.byteOffset || 0), n = a.count * { SCALAR: 1, VEC3: 3 }[a.type];
    const T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType];
    return new T(bytes.buffer.slice(at, at + n * T.BYTES_PER_ELEMENT));
  };
  const tris = [], mats = [], names = [];
  const walk = (index, m) => {
    const node = json.nodes[index], local = nodeMatrix(node), w = multiply(m, local);
    if (node.mesh !== undefined) for (const p of json.meshes[node.mesh].primitives) {
      const pos = read(p.attributes.POSITION), idx = p.indices === undefined ? pos.map((_, i) => i).subarray(0, pos.length / 3) : read(p.indices);
      const name = json.materials?.[p.material]?.name ?? 'hull';
      let id = names.indexOf(name);
      if (id < 0) id = names.push(name) - 1;
      for (let i = 0; i < idx.length; i += 3) {
        for (let k = 0; k < 3; k++) {
          const v = idx[i + k] * 3, x = pos[v], y = pos[v + 1], z = pos[v + 2];
          tris.push(w[0] * x + w[4] * y + w[8] * z + w[12], w[1] * x + w[5] * y + w[9] * z + w[13], w[2] * x + w[6] * y + w[10] * z + w[14]);
        }
        mats.push(id);
      }
    }
    for (const c of node.children || []) walk(c, w);
  };
  // glTF has y up; the models have z up
  for (const root of json.scenes[json.scene || 0].nodes) walk(root, [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1]);
  return { tris, mats, names };
}
function nodeMatrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
}
function multiply(a, b) {
  const out = [];
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    out.push(a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]);
  }
  return out;
}

// Smooth normals across edges that are flatter than 40 degrees
function smoothNormals(tris) {
  const n = tris.length / 9, face = new Float64Array(n * 3), out = new Float64Array(n * 9), groups = new Map();
  for (let i = 0; i < n; i++) {
    const o = i * 9, ax = tris[o + 3] - tris[o], ay = tris[o + 4] - tris[o + 1], az = tris[o + 5] - tris[o + 2];
    const bx = tris[o + 6] - tris[o], by = tris[o + 7] - tris[o + 1], bz = tris[o + 8] - tris[o + 2];
    face[i * 3] = ay * bz - az * by; face[i * 3 + 1] = az * bx - ax * bz; face[i * 3 + 2] = ax * by - ay * bx;
    for (let k = 0; k < 3; k++) {
      const key = Math.round(tris[o + k * 3] * 2e4) + ',' + Math.round(tris[o + k * 3 + 1] * 2e4) + ',' + Math.round(tris[o + k * 3 + 2] * 2e4);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(i * 3 + k);
    }
  }
  const len = (i) => Math.hypot(face[i * 3], face[i * 3 + 1], face[i * 3 + 2]) || 1e-20;
  for (const group of groups.values()) for (const corner of group) {
    const f = Math.floor(corner / 3), lf = len(f);
    let x = 0, y = 0, z = 0;
    for (const other of group) {
      const g = Math.floor(other / 3), dot = (face[f * 3] * face[g * 3] + face[f * 3 + 1] * face[g * 3 + 1] + face[f * 3 + 2] * face[g * 3 + 2]) / lf / len(g);
      if (dot > 0.766) { x += face[g * 3]; y += face[g * 3 + 1]; z += face[g * 3 + 2]; }
    }
    const l = Math.hypot(x, y, z) || 1;
    out[corner * 3] = x / l; out[corner * 3 + 1] = y / l; out[corner * 3 + 2] = z / l;
  }
  return out;
}

function buildTree(tris) {
  const n = tris.length / 9, order = Uint32Array.from({ length: n }, (_, i) => i), c = new Float64Array(n * 3), lo = new Float64Array(n * 3), hi = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) {
    const p = tris[i * 9 + a], q = tris[i * 9 + 3 + a], r = tris[i * 9 + 6 + a];
    lo[i * 3 + a] = Math.min(p, q, r); hi[i * 3 + a] = Math.max(p, q, r); c[i * 3 + a] = (p + q + r) / 3;
  }
  const box = [], info = []; // info: [left or first, count] ; count 0 = inner node
  const make = (from, to) => {
    const id = info.length / 2;
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], cb = b.slice();
    for (let i = from; i < to; i++) for (let a = 0; a < 3; a++) {
      const t = order[i] * 3 + a;
      b[a] = Math.min(b[a], lo[t]); b[a + 3] = Math.max(b[a + 3], hi[t]);
      cb[a] = Math.min(cb[a], c[t]); cb[a + 3] = Math.max(cb[a + 3], c[t]);
    }
    box.push(...b);
    info.push(from, to - from);
    if (to - from <= 3) return id;
    // Surface area heuristic with 12 bins
    let best = Infinity, axis = -1, split = 0;
    for (let a = 0; a < 3; a++) {
      const size = cb[a + 3] - cb[a];
      if (size < 1e-9) continue;
      const bins = Array.from({ length: 12 }, () => [0, Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
      for (let i = from; i < to; i++) {
        const t = order[i] * 3, bin = bins[Math.min(11, Math.floor((c[t + a] - cb[a]) / size * 12))];
        bin[0]++;
        for (let k = 0; k < 3; k++) { bin[1 + k] = Math.min(bin[1 + k], lo[t + k]); bin[4 + k] = Math.max(bin[4 + k], hi[t + k]); }
      }
      const sweep = (list) => {
        const acc = [0, Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], res = [];
        for (const bin of list) {
          acc[0] += bin[0];
          for (let k = 1; k < 4; k++) { acc[k] = Math.min(acc[k], bin[k]); acc[k + 3] = Math.max(acc[k + 3], bin[k + 3]); }
          const x = acc[4] - acc[1], y = acc[5] - acc[2], z = acc[6] - acc[3];
          res.push(acc[0] ? acc[0] * (x * y + y * z + z * x) : 0);
        }
        return res;
      };
      const left = sweep(bins), right = sweep(bins.slice().reverse()).reverse();
      for (let s = 1; s < 12; s++) if (left[s - 1] + right[s] < best && left[s - 1] && right[s]) { best = left[s - 1] + right[s]; axis = a; split = cb[a] + size * s / 12; }
    }
    if (axis < 0) return id;
    let mid = from;
    for (let i = from; i < to; i++) if (c[order[i] * 3 + axis] < split) { const t = order[i]; order[i] = order[mid]; order[mid++] = t; }
    if (mid === from || mid === to) mid = (from + to) >> 1;
    info[id * 2 + 1] = 0;
    make(from, mid); // the left child always follows its parent
    info[id * 2] = make(mid, to);
    return id;
  };
  make(0, n);
  return { order, box: Float64Array.from(box), info: Uint32Array.from(info) };
}

// --- Rendering ---------------------------------------------------------------

/**
 * scene: { tris, mats, names }, materials: { name: {...} }
 * view: { w, h, spp, eye?, target?, fov?, ortho?, bank?, pitch?, light?, exposure? }
 * With ortho = the height of the picture in model units, the camera looks straight down, tilted by pitch.
 */
export async function render(scene, materials, view) {
  const tree = buildTree(scene.tris), rows = view.h, chunk = Math.max(1, Math.ceil(rows / 64)), jobs = [];
  for (let y = 0; y < rows; y += chunk) jobs.push([y, Math.min(rows, y + chunk)]);
  const share = (a) => { const b = new Float64Array(new SharedArrayBuffer(a.length * 8)); b.set(a); return b; };
  const data = {
    tris: share(scene.tris), normals: share(smoothNormals(scene.tris)), box: share(tree.box), info: tree.info, order: tree.order,
    mats: Uint16Array.from(scene.mats), materials: scene.names.map((n) => {
      const m = materials[n] || materials[n.replace(/_\d+$/, '')];
      if (!m) throw new Error('Unknown material ' + n);
      return m;
    }), view,
    out: new Float32Array(new SharedArrayBuffer(view.w * view.h * 16))
  };
  await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, () => new Promise((resolve, reject) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: data });
    const next = () => { const job = jobs.shift(); if (job) w.postMessage(job); else { w.terminate(); resolve(); } };
    w.on('message', next);
    w.on('error', reject);
    next();
  })));
  return data.out; // linear light, premultiplied, 4 floats per pixel
}

// Film curve and sRGB. Gives straight alpha bytes.
export function develop(linear, exposure = 1) {
  const out = new Uint8Array(linear.length), aces = (x) => Math.min(1, Math.max(0, x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14)));
  for (let i = 0; i < linear.length; i += 4) {
    const a = linear[i + 3];
    for (let k = 0; k < 3; k++) out[i + k] = a > 0 ? Math.round(255 * Math.pow(aces(linear[i + k] / a * exposure), 1 / 2.2)) : 0;
    out[i + 3] = Math.round(Math.min(1, a) * 255);
  }
  return out;
}

// Light that spills over the edges of glowing parts. Works on the traced picture and adds soft alpha.
export function bloom(linear, w, h, radius, strength = 0.5, threshold = 1.3) {
  let src = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h; i++) {
    const r = linear[i * 4], g = linear[i * 4 + 1], b = linear[i * 4 + 2], top = Math.max(r, g, b), low = Math.min(r, g, b), k = top > threshold && low < top * 0.75 ? Math.min(3, top - threshold) / top : 0;
    src[i * 3] = r * k; src[i * 3 + 1] = g * k; src[i * 3 + 2] = b * k;
  }
  const n = Math.ceil(radius * 2.5), kernel = Array.from({ length: n * 2 + 1 }, (_, i) => Math.exp(-((i - n) ** 2) / (2 * radius * radius))), sum = kernel.reduce((a, b) => a + b);
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const dst = new Float32Array(src.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let i = -n; i <= n; i++) {
      const X = x + i * dx, Y = y + i * dy;
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const k = kernel[i + n] / sum, a = (y * w + x) * 3, b = (Y * w + X) * 3;
      dst[a] += src[b] * k; dst[a + 1] += src[b + 1] * k; dst[a + 2] += src[b + 2] * k;
    }
    src = dst;
  }
  const out = Float32Array.from(linear);
  for (let i = 0; i < w * h; i++) {
    for (let k = 0; k < 3; k++) out[i * 4 + k] += src[i * 3 + k] * strength;
    out[i * 4 + 3] = Math.max(linear[i * 4 + 3], Math.min(1, Math.max(src[i * 3], src[i * 3 + 1], src[i * 3 + 2]) * strength * 0.9));
  }
  return out;
}

export function png(rgba, w, h) {
  const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const chunk = (type, body) => {
    const b = Buffer.alloc(body.length + 12);
    b.writeUInt32BE(body.length, 0); b.write(type, 4, 'latin1'); Buffer.from(body).copy(b, 8);
    let c = 0xffffffff;
    for (let i = 4; i < b.length - 4; i++) c = table[(c ^ b[i]) & 255] ^ (c >>> 8);
    b.writeUInt32BE((c ^ 0xffffffff) >>> 0, b.length - 4);
    return b;
  };
  const head = Buffer.alloc(13), raw = Buffer.alloc((w * 4 + 1) * h);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// --- Worker ------------------------------------------------------------------

if (!isMainThread && workerData?.tris) {
  const { tris, normals, box, info, order, mats, view, out } = workerData;
  const lin = (c) => c.map((v) => Math.pow(v, 2.2));
  const M = workerData.materials.map((m) => ({ metal: 0, rough: 0.5, panel: 0, grime: 0, glow: 0, ...m, color: lin(m.color), light: m.light ? lin(m.light) : null, trim: m.trim ? lin(m.trim) : null }));
  const { w: W, h: H, spp } = view, norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  let seed = 1;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (x, y, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647 / 3 | 0); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z);
    const mix = (a, b, t) => a + (b - a) * t, at = (i, j, k) => hash(X + i, Y + j, Z + k);
    return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v), mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v), w);
  };
  const fbm = (x, y, z) => noise(x, y, z) * 0.53 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.27 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.13 + noise(x * 8.7, y * 8.7, z * 8.7) * 0.07;

  // The camera and the lights turn; the model stays, so its tree is built once
  const spin = view.bank || 0, cs = Math.cos(spin), sn = Math.sin(spin), roll = view.ortho ? ([x, y, z]) => [x * cs - z * sn, y, x * sn + z * cs] : (v) => v;
  let eye, forward, right, up;
  if (view.ortho) {
    const p = view.pitch ?? 0.3;
    forward = roll([0, Math.sin(p), -Math.cos(p)]); right = roll([1, 0, 0]); up = roll([0, Math.cos(p), Math.sin(p)]);
    eye = forward.map((f, i) => -f * 50 + right[i] * (view.center?.[0] || 0) + up[i] * (view.center?.[1] || 0));
  } else {
    eye = view.eye; forward = norm(view.target.map((t, i) => t - eye[i]));
    right = norm(cross(forward, view.up || [0, 0, 1])); up = cross(right, forward);
  }
  const L = { key: [-0.55, 0.5, 0.95], keyColor: [2.7, 2.55, 2.3], rim: [0.9, -0.25, 0.35], rimColor: [0.5, 0.95, 1.7], sky: [0.20, 0.26, 0.40], ground: [0.05, 0.05, 0.08], box: 1, ...view.light };
  const key = norm(roll(norm(L.key))), rim = norm(roll(norm(L.rim))), top = roll([0, 0, 1]), north = roll([0, 1, 0]), east = roll([1, 0, 0]);

  // What a ray sees when it leaves the model: a dark studio with light panels, so that metal has something to reflect
  const sky = (d, c) => {
    const z = d[0] * top[0] + d[1] * top[1] + d[2] * top[2], y = d[0] * north[0] + d[1] * north[1] + d[2] * north[2], x = d[0] * east[0] + d[1] * east[1] + d[2] * east[2];
    const t = z * 0.5 + 0.5;
    for (let k = 0; k < 3; k++) c[k] = L.ground[k] + (L.sky[k] - L.ground[k]) * t;
    if (z > 0.05 && L.box) {
      const u = x / z, v = y / z;
      if (u > -1.7 && u < -0.5 && v > -0.6 && v < 1.6) { c[0] += 2.4 * L.box; c[1] += 2.3 * L.box; c[2] += 2.1 * L.box; }
      if (u > 0.9 && u < 1.25 && v > -2 && v < 2) { c[0] += 0.7 * L.box; c[1] += 1.4 * L.box; c[2] += 2.6 * L.box; }
      if (v < -1.1 && v > -1.5 && u > -1 && u < 1) { c[0] += 1.1 * L.box; c[1] += 1.2 * L.box; c[2] += 1.5 * L.box; }
    }
  };

  const stack = new Uint32Array(128), hit = { t: 0, i: -1, u: 0, v: 0 };
  const trace = (ox, oy, oz, dx, dy, dz, max, any) => {
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    let sp = 0, node = 0, best = max;
    hit.i = -1;
    for (;;) {
      const b = node * 6;
      let t1 = (box[b] - ox) * ix, t2 = (box[b + 3] - ox) * ix, lo = Math.min(t1, t2), hi = Math.max(t1, t2);
      t1 = (box[b + 1] - oy) * iy; t2 = (box[b + 4] - oy) * iy; lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2));
      t1 = (box[b + 2] - oz) * iz; t2 = (box[b + 5] - oz) * iz; lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2));
      if (hi >= lo && hi > 0 && lo < best) {
        const count = info[node * 2 + 1];
        if (!count) { stack[sp++] = info[node * 2]; node++; continue; }
        for (let k = 0, at = info[node * 2]; k < count; k++) {
          const i = order[at + k], o = i * 9;
          const ax = tris[o], ay = tris[o + 1], az = tris[o + 2], ex = tris[o + 3] - ax, ey = tris[o + 4] - ay, ez = tris[o + 5] - az, fx = tris[o + 6] - ax, fy = tris[o + 7] - ay, fz = tris[o + 8] - az;
          const px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz;
          if (det > -1e-14 && det < 1e-14) continue;
          const inv = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * inv;
          if (u < 0 || u > 1) continue;
          const qx = ty * ez - tz * ey, qy = tz * ex - tx * ez, qz = tx * ey - ty * ex, v = (dx * qx + dy * qy + dz * qz) * inv;
          if (v < 0 || u + v > 1) continue;
          const t = (fx * qx + fy * qy + fz * qz) * inv;
          if (t > 1e-5 && t < best) { best = t; hit.t = t; hit.i = i; hit.u = u; hit.v = v; if (any) return true; }
        }
      }
      if (!sp) break;
      node = stack[--sp];
    }
    return hit.i >= 0;
  };

  const N = [0, 0, 0], C = [0, 0, 0], E = [0, 0, 0], S = { rough: 0.5, metal: 0 };
  // Hull panels: grooves, a slightly different tone per plate, small lights and dirt
  const surface = (m, x, y, z) => {
    let tone = 1;
    C[0] = m.color[0]; C[1] = m.color[1]; C[2] = m.color[2];
    E[0] = E[1] = E[2] = 0;
    S.rough = m.rough; S.metal = m.metal;
    if (m.glow) { E[0] = C[0] * m.glow; E[1] = C[1] * m.glow; E[2] = C[2] * m.glow; return; }
    const mx = Math.abs(x);
    if (m.panel) {
      const ax = Math.abs(N[0]), ay = Math.abs(N[1]), az = Math.abs(N[2]);
      let u, v, U, V;
      if (az >= ax && az >= ay) { u = mx; v = y; U = 0; V = 1; } else if (ax >= ay) { u = z; v = y; U = 2; V = 1; } else { u = mx; v = z; U = 0; V = 2; }
      const flip = U === 0 && x < 0 ? -1 : 1;
      for (let level = 0; level < 2; level++) {
        const s = level ? m.panel * 0.37 : m.panel;
        if (!level) v += s * 0.42 * Math.sin(v / s * 2.3 + 1); // plates of different lengths, not bricks
        const row = Math.floor(v / s), wide = s * (0.9 + 2.2 * hash(row, 7, level)), shift = hash(row, 3, level) * wide;
        const col = Math.floor((u + shift) / wide), id = hash(row, col, 11 + level);
        if (level && id < 0.55) break; // only some plates have small plates
        const du = u + shift - col * wide, dv = v - row * s, eu = Math.min(du, wide - du), ev = Math.min(dv, s - dv), gap = m.panel * (level ? 0.014 : 0.026);
        tone *= 0.86 + 0.24 * hash(row, col, 5 + level);
        S.rough = Math.min(1, Math.max(0.05, S.rough + (id - 0.5) * 0.22));
        if (!level && m.trim && hash(row, col, 23) < (m.trimAmount || 0.12)) { C[0] = m.trim[0]; C[1] = m.trim[1]; C[2] = m.trim[2]; }
        if (eu < gap || ev < gap) {
          tone *= 0.45;
          if (eu < ev) N[U] += (du < wide / 2 ? 0.55 : -0.55) * flip; else N[V] += dv < s / 2 ? 0.55 : -0.55;
          break;
        }
        if (m.light && level && id > 1 - (m.lights || 0.05) && ev > s * 0.3 && eu > s * 0.25 && du < s * 0.95) { E[0] = m.light[0] * 5; E[1] = m.light[1] * 5; E[2] = m.light[2] * 5; }
      }
    }
    if (m.grime) {
      const d = fbm(mx * 3.1 / (m.panel || 0.3) * 0.3, y * 1.2 / (m.panel || 0.3) * 0.3, z * 3 + 9);
      tone *= 1 - m.grime * Math.max(0, d - 0.35) * 1.9;
      S.rough = Math.min(1, S.rough + m.grime * (d - 0.4) * 0.5);
    }
    if (m.lava) { // cracks that glow
      const q = m.lava, a = fbm(x * q, y * q, z * q), crack = 1 - Math.min(1, Math.abs(a - 0.5) * 17);
      tone *= 0.6 + fbm(x * q * 3, y * q * 3, z * q * 3) * 0.8;
      if (crack > 0) { const g = crack * crack * 7; E[0] = m.light[0] * g; E[1] = m.light[1] * g; E[2] = m.light[2] * g; }
      N[0] += (noise(x * q * 5, y * q * 5, z * q * 5) - 0.5) * 0.7; N[1] += (noise(x * q * 5 + 9, y * q * 5, z * q * 5) - 0.5) * 0.7;
    }
    if (m.ridge) { // organic plates
      const r = Math.sin(y * m.ridge + noise(mx * 6, y * 6, z * 6) * 2.4);
      tone *= 0.72 + 0.34 * r; N[1] += 0.33 * Math.cos(y * m.ridge + noise(mx * 6, y * 6, z * 6) * 2.4);
    }
    C[0] *= tone; C[1] *= tone; C[2] *= tone;
  };

  const lightAt = (dir, color, spread, px, py, pz, vx, vy, vz, acc, tp, max = 1e9) => {
    // A soft light: a random point on a small disc in the sky
    let lx = dir[0] + (rnd() - 0.5) * spread, ly = dir[1] + (rnd() - 0.5) * spread, lz = dir[2] + (rnd() - 0.5) * spread;
    const l = Math.hypot(lx, ly, lz); lx /= l; ly /= l; lz /= l;
    const nl = N[0] * lx + N[1] * ly + N[2] * lz;
    if (nl <= 0) return;
    const nx = N[0], ny = N[1], nz = N[2];
    if (trace(px, py, pz, lx, ly, lz, max, true)) return;
    let hx = lx + vx, hy = ly + vy, hz = lz + vz; const hl = Math.hypot(hx, hy, hz) || 1; hx /= hl; hy /= hl; hz /= hl;
    const nh = Math.max(0, nx * hx + ny * hy + nz * hz), nv = Math.max(0.05, nx * vx + ny * vy + nz * vz), vh = Math.max(0, vx * hx + vy * hy + vz * hz);
    const a = Math.max(0.06, S.rough * S.rough), a2 = a * a, dd = nh * nh * (a2 - 1) + 1, D = a2 / (Math.PI * dd * dd), k = a / 2, G = 1 / ((nl * (1 - k) + k) * (nv * (1 - k) + k)), F5 = Math.pow(1 - vh, 5);
    for (let c = 0; c < 3; c++) {
      const f0 = 0.04 + (C[c] - 0.04) * S.metal, F = f0 + (1 - f0) * F5;
      acc[c] += tp[c] * color[c] * nl * ((1 - F) * (1 - S.metal) * C[c] / Math.PI * 1.6 + Math.min(12, D * G * F / 4));
    }
  };

  const c3 = [0, 0, 0], tp = [1, 1, 1], acc = [0, 0, 0];
  const path = (ox, oy, oz, dx, dy, dz) => {
    acc[0] = acc[1] = acc[2] = 0; tp[0] = tp[1] = tp[2] = 1;
    for (let bounce = 0; bounce < 5; bounce++) {
      if (!trace(ox, oy, oz, dx, dy, dz, 1e9, false)) {
        if (!bounce) return false;
        sky([dx, dy, dz], c3);
        for (let c = 0; c < 3; c++) acc[c] += tp[c] * Math.min(6, c3[c]);
        return true;
      }
      const i = hit.i, q = i * 9, u = hit.u, v = hit.v, w = 1 - u - v, m = M[mats[i]];
      const px = ox + dx * hit.t, py = oy + dy * hit.t, pz = oz + dz * hit.t;
      N[0] = normals[q] * w + normals[q + 3] * u + normals[q + 6] * v; N[1] = normals[q + 1] * w + normals[q + 4] * u + normals[q + 7] * v; N[2] = normals[q + 2] * w + normals[q + 5] * u + normals[q + 8] * v;
      surface(m, px, py, pz);
      let nl = Math.hypot(N[0], N[1], N[2]) || 1; N[0] /= nl; N[1] /= nl; N[2] /= nl;
      let facing = N[0] * dx + N[1] * dy + N[2] * dz;
      if (facing > 0) { N[0] = -N[0]; N[1] = -N[1]; N[2] = -N[2]; facing = -facing; }
      const lim = bounce ? 4 : 60;
      for (let c = 0; c < 3; c++) acc[c] += tp[c] * Math.min(lim, E[c]);
      if (m.glow) return true;
      const nx = N[0], ny = N[1], nz = N[2], sx = px + nx * 1e-3, sy = py + ny * 1e-3, sz = pz + nz * 1e-3;
      lightAt(key, L.keyColor, 0.22, sx, sy, sz, -dx, -dy, -dz, acc, tp);
      N[0] = nx; N[1] = ny; N[2] = nz;
      for (const spot of L.spots || []) { // lamps inside a room: { at, color, size, cone }
        const lx = spot.at[0] + (rnd() - 0.5) * spot.size - sx, ly = spot.at[1] + (rnd() - 0.5) * spot.size - sy, lz = spot.at[2] - sz, d = Math.hypot(lx, ly, lz);
        const cone = spot.cone ? Math.min(1, Math.max(0, (lz / d - spot.cone) / 0.06)) : 1;
        if (cone > 0) lightAt([lx / d, ly / d, lz / d], spot.color.map((c) => c * cone / (d * d)), 0, sx, sy, sz, -dx, -dy, -dz, acc, tp, d * 0.97);
        N[0] = nx; N[1] = ny; N[2] = nz;
      }
      lightAt(rim, L.rimColor, 0.3, sx, sy, sz, -dx, -dy, -dz, acc, tp);
      // Next direction: mirror-like or scattered
      const f = 0.04 + 0.96 * Math.pow(1 - Math.min(1, -facing), 5), shine = S.metal + (1 - S.metal) * Math.min(0.9, f + 0.08);
      const z1 = rnd() * 2 - 1, an = rnd() * 6.283185, r1 = Math.sqrt(1 - z1 * z1), bx = r1 * Math.cos(an), by = r1 * Math.sin(an);
      if (rnd() < shine) {
        const k = S.rough * S.rough;
        dx = dx - 2 * facing * nx + bx * k; dy = dy - 2 * facing * ny + by * k; dz = dz - 2 * facing * nz + z1 * k;
        for (let c = 0; c < 3; c++) tp[c] *= (S.metal * C[c] + (1 - S.metal) * f) / shine;
        if (dx * nx + dy * ny + dz * nz <= 0) return true;
      } else {
        dx = nx + bx; dy = ny + by; dz = nz + z1;
        for (let c = 0; c < 3; c++) tp[c] *= (1 - S.metal) * C[c] / (1 - shine);
      }
      const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
      ox = sx; oy = sy; oz = sz;
      const strongest = Math.max(tp[0], tp[1], tp[2]);
      if (bounce > 1) { if (rnd() > strongest) return true; tp[0] /= Math.min(1, strongest); tp[1] /= Math.min(1, strongest); tp[2] /= Math.min(1, strongest); }
    }
    return true;
  };

  parentPort.on('message', ([y0, y1]) => {
    const scale = view.ortho ? view.ortho / H : 2 * Math.tan((view.fov || 40) * Math.PI / 360) / H;
    for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) {
      seed = y * 73856093 ^ x * 19349663;
      let r = 0, g = 0, b = 0, a = 0;
      for (let s = 0; s < spp; s++) {
        const sx = (x + rnd() - W / 2) * scale, sy = (H / 2 - y - rnd()) * scale;
        let ok;
        if (view.ortho) ok = path(eye[0] + right[0] * sx + up[0] * sy, eye[1] + right[1] * sx + up[1] * sy, eye[2] + right[2] * sx + up[2] * sy, forward[0], forward[1], forward[2]);
        else {
          const dx = forward[0] + right[0] * sx + up[0] * sy, dy = forward[1] + right[1] * sx + up[1] * sy, dz = forward[2] + right[2] * sx + up[2] * sy, l = Math.hypot(dx, dy, dz);
          ok = path(eye[0], eye[1], eye[2], dx / l, dy / l, dz / l);
        }
        if (ok) { r += Math.min(14, acc[0]); g += Math.min(14, acc[1]); b += Math.min(14, acc[2]); a++; }
      }
      const o = (y * W + x) * 4;
      out[o] = r / spp; out[o + 1] = g / spp; out[o + 2] = b / spp; out[o + 3] = a / spp;
    }
    parentPort.postMessage(0);
  });
}
