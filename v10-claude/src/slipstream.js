// The slipstream. Every blade is traced edge by edge from the approved front artwork
// (front.webp, 855 x 1332) and continued past the edge of the pack to its needle point.
// In pack units it lands exactly on the print, which is where it starts.
import * as THREE from 'three/webgpu';
import { Fn, attribute, vec3, float, mix, smoothstep, dot, normalize, max, pow, positionWorld, cameraPosition, uniform, faceDirection, mx_noise_float, vec2, reflect } from 'three/tsl';
import { rig, studio } from './studio.js';

//  tone: 1 red, 0 silver.  layer: distance off the pack.  ridge: where the fold runs, 0..1 across
const TRACE = [
  { tone: 1, layer: 0, ridge: 0.3, a: [[-260, 1500], [-100, 1262], [47, 1106], [150, 1042], [250, 1018], [350, 994], [450, 964], [550, 903], [650, 815], [740, 690], [835, 525], [915, 340], [970, 110], [985, -160]], b: [[-260, 1500], [-85, 1300], [60, 1140], [165, 1062], [265, 1039], [380, 1023], [500, 996], [610, 949], [715, 864], [790, 750], [850, 610], [925, 405], [972, 150], [985, -160]] },
  { tone: 1, layer: 0.05, ridge: 0.45, a: [[365, 1025], [450, 1026], [550, 1018], [620, 1003], [680, 980], [730, 948], [775, 910], [880, 790], [1010, 590]], b: [[365, 1027], [450, 1040], [550, 1035], [620, 1017], [685, 991], [736, 958], [782, 919], [886, 796], [1010, 590]] },
  { tone: 1, layer: 0.04, ridge: 0.5, a: [[280, 1038], [400, 1040], [500, 1047], [580, 1061], [660, 1084], [730, 1114], [790, 1153], [850, 1212], [930, 1320], [1040, 1520]], b: [[280, 1039], [400, 1045], [500, 1056], [578, 1074], [653, 1100], [720, 1133], [776, 1174], [836, 1232], [920, 1335], [1040, 1520]] },
  { tone: 0, layer: 0.1, ridge: 0.42, a: [[380, 1046], [470, 1055], [550, 1071], [630, 1097], [700, 1131], [760, 1180], [812, 1243], [890, 1370], [980, 1580]], b: [[380, 1047], [465, 1061], [540, 1084], [610, 1113], [675, 1153], [735, 1202], [790, 1266], [872, 1392], [980, 1580]] },
  { tone: 0, layer: 0.12, ridge: 0.42, a: [[430, 1021], [520, 1009], [600, 984], [670, 944], [720, 899], [765, 844], [820, 766], [900, 625], [1000, 390]], b: [[430, 1022], [525, 1014], [606, 996], [681, 959], [737, 914], [782, 861], [835, 784], [910, 636], [1000, 390]] },
  { tone: 0, layer: 0.09, ridge: 0.5, a: [[-40, 1178], [50, 1096], [100, 1058], [150, 1034], [200, 1015], [300, 990], [400, 960], [470, 930], [560, 882]], b: [[-40, 1178], [54, 1103], [104, 1066], [155, 1044], [205, 1025], [302, 1000], [402, 968], [472, 934], [560, 882]] },
  { tone: 1, layer: 0.14, ridge: 0.5, a: [[330, 976], [420, 944], [500, 901], [560, 851], [610, 799], [665, 738]], b: [[330, 976], [423, 949], [504, 907], [564, 858], [613, 804], [665, 738]] },
  { tone: 1, layer: 0.08, ridge: 0.5, a: [[600, 846], [680, 755], [730, 680], [764, 610], [784, 566], [826, 460], [862, 330]], b: [[600, 846], [687, 760], [739, 686], [774, 617], [794, 573], [833, 464], [862, 330]] },
  { tone: 1, layer: 0.06, ridge: 0.5, a: [[118, 1096], [180, 1062], [240, 1047], [290, 1045], [345, 1052]], b: [[118, 1096], [186, 1077], [242, 1061], [292, 1053], [345, 1052]] },
  { tone: 1, layer: 0.03, ridge: 0.4, a: [[703, 25], [738, 75], [764, 130], [785, 185], [787, 240], [777, 295], [752, 345], [722, 395], [680, 460]], b: [[703, 25], [746, 70], [776, 125], [799, 180], [804, 240], [800, 300], [776, 360], [736, 408], [680, 460]] },
  { tone: 1, layer: 0.07, ridge: 0.45, a: [[806, 220], [796, 300], [786, 368], [769, 415], [739, 465], [699, 515], [640, 588]], b: [[806, 220], [804, 300], [797, 372], [783, 422], [753, 470], [709, 522], [640, 588]] },
  { tone: 0, layer: 0.13, ridge: 0.5, a: [[705, 28], [747, 74], [785, 134], [815, 186], [833, 245], [834, 300], [824, 365], [799, 435], [766, 492], [729, 553], [685, 638], [622, 730]], b: [[705, 28], [751, 70], [792, 130], [823, 181], [842, 241], [845, 300], [836, 371], [813, 442], [781, 502], [741, 562], [691, 642], [622, 730]] },
];
const KNOT = [(390 - 427.5) / 666, (666 - 1032) / 666];
const ROWS = 88, LUT = 160, DASHES = 30, DROWS = 14;

const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function table(pts) {
  const out = new Float32Array((LUT + 1) * 2), n = pts.length - 1;
  for (let i = 0; i <= LUT; i++) {
    const x = Math.min(0.99999, i / LUT) * n, k = Math.floor(x), f = x - k, g = (j) => pts[Math.min(n, Math.max(0, j))];
    for (const c of [0, 1]) { const v = cr(g(k - 1)[c], g(k)[c], g(k + 1)[c], g(k + 2)[c], f); out[i * 2 + c] = c ? (666 - v) / 666 : (v - 427.5) / 666; }
  }
  return out;
}

export function createSlipstream() {
  const blades = TRACE.map((b, n) => ({ ...b, n, A: table(b.a), B: table(b.b) }));
  const verts = blades.length * (ROWS + 1) * 4 + DASHES * (DROWS + 1) * 2;
  const pos = new Float32Array(verts * 3), nor = new Float32Array(verts * 3), info = new Float32Array(verts * 4), idx = [];
  let k = 0;
  for (const b of blades) for (let i = 0; i <= ROWS; i++) for (let j = 0; j < 4; j++, k++) {
    info.set([i / ROWS, j === 0 ? 0 : j === 3 ? 1 : b.ridge, b.tone, j < 2 ? 0 : 1], k * 4);
    if (i < ROWS && (j === 0 || j === 2)) idx.push(k, k + 4, k + 1, k + 1, k + 4, k + 5);
  }
  const dash0 = k;
  for (let d = 0; d < DASHES; d++) for (let i = 0; i <= DROWS; i++) for (let j = 0; j < 2; j++, k++) {
    info.set([i / DROWS, j, d % 3 ? 1 : 0, 2], k * 4);
    if (i < DROWS && j === 0) idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  const geo = new THREE.BufferGeometry();
  const dyn = (a) => new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', dyn(pos)); geo.setAttribute('normal', dyn(nor)); geo.setAttribute('info', new THREE.BufferAttribute(info, 4)); geo.setIndex(idx);

  const silver = uniform(0);
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const q = attribute('info', 'vec4'), t = q.x, v = q.y, facet = q.w;
    const n = normalize(attribute('normal', 'vec3')).mul(faceDirection), eye = normalize(cameraPosition.sub(positionWorld));
    const l = normalize(vec3(rig.x.sub(0.45), rig.y.add(0.8), 0.7));
    const env = studio(reflect(eye.negate(), n));
    const diff = smoothstep(-0.1, 0.95, dot(n, l));
    const grain = mx_noise_float(vec2(t.mul(7), v.mul(34).add(q.z.mul(9)))).mul(0.5).add(0.5);
    const rim = smoothstep(0.035, 0.0, v).max(smoothstep(0.965, 1.0, v));
    const lower = smoothstep(0.5, 1.5, facet); // 0 upper facet, 1 lower facet
    // The print: a dark core that runs along the fold, saturated scarlet toward both cutting edges.
    const heat = mix(smoothstep(1, 0.1, v.mul(3.2)), smoothstep(0.38, 1, v), lower).mul(0.75).add(diff.mul(0.42)).add(grain.mul(0.16)).sub(0.08);
    const red = mix(vec3(0.075, 0, 0.002), vec3(0.9, 0.004, 0.012), smoothstep(0.02, 0.78, heat)).add(vec3(0.8, 0.09, 0.07).mul(smoothstep(0.75, 1.5, env)).mul(0.5)).add(vec3(1, 0.2, 0.16).mul(rim).mul(0.55));
    const steel = vec3(0.95, 0.97, 1).mul(smoothstep(0.06, 1.15, env.mul(0.8).add(diff.mul(0.5)).sub(lower.mul(0.16))).mul(0.95).add(0.025)).mul(grain.mul(0.3).add(0.8)).add(rim.mul(0.45));
    return mix(steel, red, q.z.mul(silver.oneMinus()));
  })();
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false;
  const group = new THREE.Group(); group.add(mesh);
  const P = new Float32Array(12);

  // draw: 0..1 blades shoot out of the knot. bend: wraps the fan around a vertical axis. gap: spread between layers.
  // whip: signed scroll speed, throws the tips. rush: density of the speed lines.
  function update({ time, draw, bend, gap, whip, rush }) {
    const place = (x, y, z, o) => {
      const dx = x - KNOT[0], dy = y - KNOT[1], far = dx * dx + dy * dy, d = Math.sqrt(far);
      const flex = Math.sin(d * 3.1 - time * 2.6 + z * 9) * 0.02 * d + whip * far * 0.16;
      const a = flex, c = Math.cos(a), s = Math.sin(a), X = KNOT[0] + dx * c - dy * s, Y = KNOT[1] + dx * s + dy * c;
      let Z = z * gap + Math.sin(d * 2.3 - time * 1.9) * 0.03 * d;
      if (Math.abs(bend) > 0.001) { const R = 1 / bend, th = X / R; P[o] = (R + Z) * Math.sin(th); P[o + 1] = Y; P[o + 2] = (R + Z) * Math.cos(th) - R; } else { P[o] = X; P[o + 1] = Y; P[o + 2] = Z; }
    };
    let k = 0;
    for (const b of blades) {
      const g = Math.min(1, Math.max(0, draw * 1.7 - b.n * 0.055)), grow = 1 - (1 - g) ** 4; // fast out of the knot, hard stop
      const first = k;
      for (let i = 0; i <= ROWS; i++) {
        const x = (i / ROWS) * grow * LUT, i0 = Math.min(LUT - 1, Math.floor(x)), f = x - i0;
        let ax = b.A[i0 * 2] + (b.A[i0 * 2 + 2] - b.A[i0 * 2]) * f, ay = b.A[i0 * 2 + 1] + (b.A[i0 * 2 + 3] - b.A[i0 * 2 + 1]) * f;
        let bx = b.B[i0 * 2] + (b.B[i0 * 2 + 2] - b.B[i0 * 2]) * f, by = b.B[i0 * 2 + 1] + (b.B[i0 * 2 + 3] - b.B[i0 * 2 + 1]) * f;
        if (grow < 1) { const s = 1 - Math.max(0, (i / ROWS - 0.7) / 0.3) ** 2, mx = (ax + bx) / 2, my = (ay + by) / 2; ax = mx + (ax - mx) * s; ay = my + (ay - my) * s; bx = mx + (bx - mx) * s; by = my + (by - my) * s; }
        const w = Math.hypot(ax - bx, ay - by), rx = ax + (bx - ax) * b.ridge, ry = ay + (by - ay) * b.ridge;
        place(ax, ay, b.layer, 0); place(rx, ry, b.layer + (w * 0.24) / Math.max(gap, 0.3), 3); place(bx, by, b.layer, 6);
        pos.set([P[0], P[1], P[2], P[3], P[4], P[5], P[3], P[4], P[5], P[6], P[7], P[8]], k * 3); k += 4;
      }
      for (let i = 0; i <= ROWS; i++) for (const s of [0, 2]) { // one hard normal per facet
        const r = first + i * 4 + s, r2 = first + Math.min(ROWS, i + 1) * 4 + s, r1 = first + Math.max(0, i - 1) * 4 + s, mid = i < 3 ? first + 3 * 4 + s : i > ROWS - 3 ? first + (ROWS - 3) * 4 + s : r;
        const ux = pos[mid * 3 + 3] - pos[mid * 3], uy = pos[mid * 3 + 4] - pos[mid * 3 + 1], uz = pos[mid * 3 + 5] - pos[mid * 3 + 2];
        const vx = pos[r2 * 3] - pos[r1 * 3], vy = pos[r2 * 3 + 1] - pos[r1 * 3 + 1], vz = pos[r2 * 3 + 2] - pos[r1 * 3 + 2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
        nor[r * 3] = nor[r * 3 + 3] = nx; nor[r * 3 + 1] = nor[r * 3 + 4] = ny; nor[r * 3 + 2] = nor[r * 3 + 5] = nz;
      }
    }
    // Speed lines: needles running the same routes, fast.
    for (let d = 0; d < DASHES; d++) {
      const b = blades[[0, 4, 3, 0, 2, 1][d % 6]], h = (d * 0.618034) % 1, h2 = (d * 0.7548777) % 1;
      const head = ((time * (0.55 + h * 0.6) + h2) % 1.35), len = 0.1 + h * 0.16, off = (h2 - 0.5) * 0.5, w = (0.0022 + h * 0.004) * rush * Math.min(1, draw * 2);
      for (let i = 0; i <= DROWS; i++) {
        const u = i / DROWS, t = Math.min(1, Math.max(0, head - len * (1 - u))), x = t * LUT, i0 = Math.min(LUT - 1, Math.floor(x)), f = x - i0;
        const px = b.A[i0 * 2] + (b.A[i0 * 2 + 2] - b.A[i0 * 2]) * f, py = b.A[i0 * 2 + 1] + (b.A[i0 * 2 + 3] - b.A[i0 * 2 + 1]) * f;
        const tx = b.A[i0 * 2 + 2] - b.A[i0 * 2], ty = b.A[i0 * 2 + 3] - b.A[i0 * 2 + 1], L = Math.hypot(tx, ty) || 1, hw = w * Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.02)) * (head >= 1.2 ? 0 : 1);
        for (const s of [-1, 1]) {
          place(px - (ty / L) * (off * (0.3 + t) + s * hw), py + (tx / L) * (off * (0.3 + t) + s * hw), 0.08 + h * 0.2, 0);
          pos.set([P[0], P[1], P[2]], k * 3); nor.set([0.1, 0.5, 0.85], k * 3); k++;
        }
      }
    }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
  }
  return { group, update, silver, dash0 };
}
