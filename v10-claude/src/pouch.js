// The pouch: a real mesh whose outline is measured from the approved pack photographs.
// The artwork keeps its own studio lighting. Only the silver lettering and the foil edges
// pick up live reflections, so the print is never re-lit or darkened.
import * as THREE from 'three/webgpu';
import {
  Fn, texture, uv, float, vec3, mix, smoothstep, max, min, dot, normalize, reflect,
  positionWorld, normalWorld, cameraPosition, faceDirection, uniform, pow,
} from 'three/tsl';
import { studio } from './studio.js';

const COLS = 48, ROWS = 80;
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function measure(img) {
  const c = document.createElement('canvas');
  c.width = 420; c.height = Math.round((420 * img.naturalHeight) / img.naturalWidth);
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  const edges = [];
  for (let y = 0; y < c.height; y++) {
    let l = c.width, r = -1;
    for (let i = 0; i < c.width; i++) if (d[(y * c.width + i) * 4 + 3] > 112) { l = Math.min(l, i); r = i; }
    if (r - l > 3) edges.push([l, r, y]);
  }
  const left = Math.min(...edges.map((e) => e[0])), right = Math.max(...edges.map((e) => e[1]));
  return { edges, left, right, top: edges[0][2], bottom: edges.at(-1)[2], w: c.width, h: c.height };
}

function face(p, dir, halfW) {
  const pos = [], uvs = [], idx = [];
  for (let r = 0; r <= ROWS; r++) {
    const t = 0.5 - 0.5 * Math.cos((Math.PI * r) / ROWS);
    const e = p.edges[Math.round(t * (p.edges.length - 1))];
    const seam = ss(0.09, 0.24, t) * (1 - ss(0.86, 1.02, t));
    const zip = 0.014 * Math.exp(-(((t - 0.105) / 0.012) ** 2));
    for (let c = 0; c <= COLS; c++) {
      const u = c / COLS, a = Math.abs(u * 2 - 1);
      const px = e[0] + (e[1] - e[0]) * (dir > 0 ? u : 1 - u);
      const shoulder = ss(0.012, 0.22, 1 - a);
      const crown = 0.07 + 0.14 * Math.max(0, 1 - a * a) ** 0.65;
      const crease = 0.013 * Math.exp(-(((a - 0.82) / 0.058) ** 2));
      // The gusset pushes the lower belly out, as a filled stand-up pouch does.
      const belly = 1 + 0.28 * Math.exp(-(((t - 0.72) / 0.2) ** 2));
      const z = 0.006 + zip * shoulder + seam * shoulder * (crown - crease) * belly;
      pos.push(dir * (((px - p.left) / (p.right - p.left)) * 2 - 1) * halfW, 1 - (2 * (e[2] - p.top)) / (p.bottom - p.top), dir * z);
      uvs.push((px + 0.5) / p.w, 1 - (e[2] + 0.5) / p.h);
    }
  }
  const n = COLS + 1;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const a = r * n + c, b = a + 1, d = a + n, e = d + 1;
    if (dir > 0) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function rim(front, back) {
  const n = COLS + 1, ring = [], pos = [], idx = [];
  for (let x = 0; x < COLS; x++) ring.push(x);
  for (let y = 0; y < ROWS; y++) ring.push(y * n + COLS);
  for (let x = COLS; x > 0; x--) ring.push(ROWS * n + x);
  for (let y = ROWS; y > 0; y--) ring.push(y * n);
  const fp = front.attributes.position, bp = back.attributes.position;
  for (const i of ring) {
    pos.push(fp.getX(i), fp.getY(i), fp.getZ(i), bp.getX(i), bp.getY(i), bp.getZ(i));
  }
  for (let i = 0; i < ring.length; i++) {
    const a = i * 2, b = ((i + 1) % ring.length) * 2;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export async function createPouch(frontImg, backImg) {
  await Promise.all([frontImg.decode(), backImg.decode()]);
  const mf = measure(frontImg), mb = measure(backImg);
  const halfW = (mf.right - mf.left) / (mf.bottom - mf.top);
  const tex = (img) => {
    const t = new THREE.Texture(img);
    t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true;
    return t;
  };
  const glow = uniform(new THREE.Color(1, 1, 1)); // tint of the room around the pack

  const printed = (map) => {
    const m = new THREE.MeshBasicNodeMaterial();
    m.colorNode = Fn(() => {
      const art = texture(map, uv());
      const n = normalize(normalWorld), v = normalize(cameraPosition.sub(positionWorld));
      const facing = max(dot(n, v), 0);
      const r = reflect(v.negate(), n);
      const hi = max(art.r, max(art.g, art.b)), lo = min(art.r, min(art.g, art.b));
      const metal = smoothstep(0.16, 0.5, hi).mul(smoothstep(0.35, 0.08, hi.sub(lo).div(hi.add(0.001))));
      const env = studio(r);
      const rimLight = pow(float(1).sub(facing), 3.5);
      const base = art.rgb.mul(mix(0.92, 1.0, facing));
      const lettering = art.rgb.mul(env.mul(0.75).add(0.62)).mul(metal);
      return base.mul(float(1).sub(metal)).add(lettering).add(glow.mul(rimLight).mul(env).mul(0.34));
    })();
    return m;
  };
  const edge = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  edge.colorNode = Fn(() => {
    const n = normalize(normalWorld).mul(faceDirection), v = normalize(cameraPosition.sub(positionWorld));
    return vec3(0.012).add(glow.mul(studio(reflect(v.negate(), n))).mul(0.06));
  })();

  const gf = face(mf, 1, halfW), gb = face(mb, -1, halfW);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(gf, printed(tex(frontImg))), new THREE.Mesh(gb, printed(tex(backImg))), new THREE.Mesh(rim(gf, gb), edge));
  return { group, halfW, glow };
}
