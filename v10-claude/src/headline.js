// The opening headline as solid geometry, cut from Barlow Condensed ExtraBold (tools/headline-outlines.py),
// so it can stand between the slipstream and the pack.
import * as THREE from 'three/webgpu';
import { Fn, mix, normalize, reflect, positionWorld, normalWorld, cameraPosition, uniform, step } from 'three/tsl';
import { studio } from './studio.js';
import type from './type.json';

const area = (c) => c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const DEPTH = 0.06;

export function createHeadline() {
  const group = new THREE.Group();
  // Flat brand colour on the face, exactly as on traynnutrition.com. Only the cut edge is shaded.
  const paint = (r, g, b) => {
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), c = uniform(new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace));
    m.colorNode = Fn(() => {
      const n = normalize(normalWorld), v = normalize(cameraPosition.sub(positionWorld));
      return mix(c.mul(studio(reflect(v.negate(), n)).mul(0.22).add(0.06)), c, step(0.5, n.z));
    })();
    return m;
  };
  const INK = { fuel: paint(245, 244, 240), potential: paint(248, 32, 48) };

  const words = {};
  for (const [name, { w, g }] of Object.entries(type)) {
    const idx = [], base = [], refs = []; // refs: [set][vertex] -> x, y
    const sets = g.map(() => []);
    let count = 0;
    g[0].forEach((_, gi) => {
      const lastSet = g[g.length - 1][gi];
      const contours = lastSet.map((c, ci) => ({ ci, c: c.slice(0, -1), a: area(c) })); // last point repeats the first
      const sign = Math.sign(contours.reduce((s, x) => (Math.abs(x.a) > Math.abs(s) ? x.a : s), 0));
      const outers = contours.filter((x) => Math.sign(x.a) === sign), holes = contours.filter((x) => Math.sign(x.a) !== sign);
      for (const o of outers) {
        const mine = outers.length === 1 ? holes : holes.filter((h) => { const xs = o.c.map((p) => p[0]), ys = o.c.map((p) => p[1]), q = h.c[0]; return q[0] > Math.min(...xs) && q[0] < Math.max(...xs) && q[1] > Math.min(...ys) && q[1] < Math.max(...ys); });
        const V = (c) => c.map((p) => new THREE.Vector2(...p));
        const tris = THREE.ShapeUtils.triangulateShape(V(o.c), mine.map((h) => V(h.c)));
        const all = [o, ...mine], flat = all.flatMap((x) => x.c.map((_, k) => [x.ci, k]));
        const start = count;
        for (const [ci, k] of flat) { g.forEach((set, s) => sets[s].push(set[gi][ci][k])); base.push([0, 0, 1]); count++; }
        for (const t of tris) { const [a, b, c] = t.map((i) => g[g.length - 1][gi][flat[i][0]][flat[i][1]]); const cw = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) < 0; idx.push(start + t[0], start + t[cw ? 2 : 1], start + t[cw ? 1 : 2]); }
        for (const x of all) { // side walls
          const n = x.c.length;
          for (let k = 0; k < n; k++) {
            const k2 = (k + 1) % n, s0 = count;
            for (const [kk, z] of [[k, 0], [k2, 0], [k, 1], [k2, 1]]) { g.forEach((set, s) => sets[s].push(set[gi][x.ci][kk])); base.push([k, k2, -z, s0, sign]); count++; }
            idx.push(s0, s0 + 1, s0 + 2, s0 + 1, s0 + 3, s0 + 2);
          }
        }
      }
    });
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, INK[name]); mesh.frustumCulled = false; group.add(mesh);
    let shown = -1;
    words[name] = {
      mesh, widths: w,
      width: (s) => w.length === 1 ? w[0] : s <= 1 ? w[0] + (w[1] - w[0]) * s : w[1] + (w[2] - w[1]) * (s - 1), // s: 0..2 over the masters
      stretch(s) {
        if (Math.abs(s - shown) < 1e-4) return; shown = s;
        const a = sets[Math.min(sets.length - 1, Math.max(0, Math.floor(s)))], b = sets[Math.min(sets.length - 1, Math.floor(s) + 1)], f = s - Math.floor(s);
        for (let i = 0; i < count; i++) { pos[i * 3] = a[i][0] + (b[i][0] - a[i][0]) * f; pos[i * 3 + 1] = a[i][1] + (b[i][1] - a[i][1]) * f; pos[i * 3 + 2] = base[i].length === 3 ? 0 : base[i][2] * DEPTH; }
        for (let i = 0; i < count; i++) {
          const q = base[i]; if (q.length === 3) { nor[i * 3 + 2] = 1; continue; }
          const s0 = q[3], dx = pos[s0 * 3 + 3] - pos[s0 * 3], dy = pos[s0 * 3 + 4] - pos[s0 * 3 + 1], L = Math.hypot(dx, dy) || 1;
          nor[i * 3] = (dy / L) * q[4]; nor[i * 3 + 1] = (-dx / L) * q[4]; nor[i * 3 + 2] = 0;
        }
        geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
      },
    };
  }
  return { group, words };
}
