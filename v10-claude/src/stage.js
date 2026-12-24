import * as THREE from 'three/webgpu';
import { createPouch } from './pouch.js';
import { createSlipstream } from './slipstream.js';
import { createHeadline } from './headline.js';
import { rig } from './studio.js';

const CAM = 10, FOV = 28, H = CAM * Math.tan((FOV * Math.PI) / 360); // half the visible height at z = 0

// The pack, one row per scene: x (fraction of the visible half-width), y, rx, ry, rz, size.
// It leaves the cocoa upwards and comes back from below, so row 2 has a second start. It leaves at an even pace, ahead of the red block.
const WIDE = [
  [0.53, -0.14, 0.04, -0.22, -0.1, 1.86],
  [0.42, 0.14, 0, 0.07, 0, 1.56],
  [0.42, 5.25, 0, 0.07, 0, 1.56],
  [-0.53, -0.16, 0.03, 3.42, 0.03, 1.74],
  [-0.53, -0.16, 0.0, 2.98, -0.02, 1.74],
  [0.48, -0.14, 0.05, 6.06, -0.05, 1.78],
];
const TALL = [
  [0.12, -0.24, 0.05, -0.24, -0.08, 1.06],
  [0, 0.96, 0, 0.06, 0, 1.06],
  [0, 4.7, 0, 0.06, 0, 1.06],
  [0, -0.1, 0.03, 3.4, 0.03, 1.22],
  [0, 4.6, 0, 2.98, 0, 1.22],
  [0, 0.98, 0.05, 6.0, 0.06, 1.08],
];
const FROM = { 2: [0, -4.3, 0, 2.6, 0, 1.5] };
export const LAST = WIDE.length - 1;
// On phones the pack takes whatever room the copy leaves: [centre, height] per scene, as fractions of the screen.
const fit = (boxes, W) => { for (const [i, [y, h]] of Object.entries(boxes)) { const size = Math.min(h * H, W * 1.03); TALL[i][5] = size; TALL[i][1] = (0.5 - y) * 2 * H + (i === '1' ? h * H - size : 0); } TALL[2][5] = TALL[1][5]; };

// Live slipstream, used only until the rendered frames exist: x, y, z, rx, ry, rz, size, bend, gap, speed lines.
const SWEEP = {
  wide: [[0.16, 0.7, -2.4, 0.04, 0, -0.04, 6, 0, 3.6, 1], [0.3, 0.72, -2.2, 0.04, -0.08, 0.04, 4.3, 0, 4, 1]],
  tall: [[0.1, 0.55, -2.4, 0.04, 0, -0.25, 3.3, 0, 3, 1], [-0.3, 1.5, -1.8, 0.04, -0.1, 0.28, 3.3, 0, 4, 0.8]],
};

const lerp = (a, b, t) => a + (b - a) * t;
// Eases into each pose without ever stopping dead, so the take keeps moving with the hand on the wheel.
const flow = (t) => 0.4 * t + 0.6 * t * t * (3 - 2 * t);

export async function createStage(canvas, images, { still, forceWebGL, onLost }) {
  const renderer = new THREE.WebGPURenderer({ canvas, alpha: true, antialias: true, forceWebGL });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x000000, 0);
  await renderer.init();
  const plainLost = renderer.onDeviceLost?.bind(renderer);
  renderer.onDeviceLost = (info) => { plainLost?.(info); onLost(); };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.z = CAM;

  const gpu = !!renderer.backend.isWebGPUBackend;
  const pouch = await createPouch(...images);
  const sweep = createSlipstream(), headline = createHeadline();
  scene.add(sweep.group, headline.group, pouch.group);

  let W = 1, tall = false, ratio = Math.min(devicePixelRatio || 1, 2);
  let was = '';
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, now = `${w}x${h}x${ratio}`;
    if (now === was) return; was = now; // reallocating the swap chain is a visible hitch
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    W = H * camera.aspect; tall = camera.aspect < 0.95;
  };
  resize();

  const ptr = new THREE.Vector2(), ptrTo = new THREE.Vector2();
  let intro = 0, time = 0, lag = 0, slow = 0, frames = 0;

  function pose(at) {
    const T = tall ? TALL : WIDE, i = Math.min(LAST - 1, Math.max(0, Math.floor(at))), e = i === 1 ? at - i : flow(at - i), A = FROM[i] ?? T[i];
    return A.map((v, n) => lerp(v, T[i + 1][n], e));
  }

  // at: position in the take (0..5). past: screens scrolled beyond the last scene. Returns where the pack stands.
  function frame(at, dt, velocity, past, scrolled, page, rendered) {
    const rise = past * 2 * H; // once the page scrolls beyond the last pose, the pack travels with it
    if (!still) time += dt;
    intro = still ? 1 : Math.min(1, intro + dt / 2.2);
    ptr.lerp(ptrTo, still ? 0 : 1 - Math.exp(-dt * 5));
    lag += (Math.max(-1, Math.min(1, velocity)) - lag) * (1 - Math.exp(-dt * 6));
    rig.value.set(ptr.x * 0.42 + Math.sin(time * 0.22) * 0.1, ptr.y * 0.3);

    const [px, py, rx, ry, rz, size] = pose(at), ramp = (a, b) => { const t = Math.min(1, Math.max(0, (at - a) / (b - a))); return t * t * (3 - 2 * t); };
    const free = 1 - ramp(0.6, 0.95) * (1 - ramp(2, 2.2)); // standing in cocoa, it does not float
    const y = py + Math.sin(time * 0.8) * 0.035 * free + rise;
    pouch.group.position.set(px * W, y, 0);
    pouch.group.rotation.set(rx + (lag * 0.12 - ptr.y * 0.09) * free, ry + ptr.x * (0.06 + 0.1 * free), rz);
    pouch.group.scale.setScalar(size);
    pouch.group.visible = Math.abs(y) < H + size;

    const end = at > 2.5, drawn = rendered ? 0 : end ? ramp(LAST - 0.6, LAST - 0.1) : 1 - ramp(0.3, 0.6), g = sweep.group;
    g.visible = drawn > 0.01 && past < 1.4;
    if (g.visible) {
      const c = [...SWEEP[tall ? 'tall' : 'wide'][end ? 1 : 0]];
      if (intro < 1) { // the print itself comes off the pack
        const k = 1 - (1 - Math.min(1, intro * 1.6)) ** 3, home = [px, py, 0.34, rx, ry, rz, size, 0.5, 0.6, 0];
        for (let n = 0; n < c.length; n++) c[n] = lerp(home[n], c[n], k);
      }
      g.position.set(c[0] * W, c[1] + rise * ((CAM - c[2]) / CAM), c[2]); g.rotation.set(c[3] - ptr.y * 0.05, c[4] + ptr.x * 0.09, c[5]); g.scale.setScalar(c[6]);
      sweep.update({ time, draw: Math.min(1, intro * 1.25) * drawn, bend: c[7], gap: c[8] / c[6], whip: lag, rush: c[9] });
    }

    // Headline: takes its place and size from the page's own <h1>, scrolls with it, and stands behind the pack.
    headline.group.visible = scrolled < 1.1 && !!page.lines;
    if (headline.group.visible) {
      const vw = canvas.clientWidth, h = canvas.clientHeight, Z = -0.9, u = ((2 * H) / h) * ((CAM - Z) / CAM);
      page.lines.forEach(([name, x, y, fs], n) => {
        const t = Math.min(1, Math.max(0, (intro - 0.1 - n * 0.09) / 0.34)), slide = (1 - t) ** 4 * (n ? 1 : -1) * vw * 0.9, w = headline.words[name];
        w.stretch(0); w.mesh.position.set((x + slide - vw / 2) * u, (h / 2 - y + scrolled * page.vh) * u, Z); w.mesh.scale.set(fs * u, fs * u, 1);
      });
    }

    if (past < 1.6) renderer.render(scene, camera);

    // If the machine cannot keep up, give up resolution before smoothness.
    if (dt > 0.024) slow++; if (++frames === 90) { if (slow > 55 && ratio > 1.25) { ratio = Math.max(1.25, ratio - 0.35); resize(); } frames = slow = 0; }
    return { x: 0.5 + px / 2, y: 0.5 - y / (2 * H), h: size / H }; // centre and height, as fractions of the screen
  }

  // Build every pipeline up front. Otherwise the first use compiles mid-scroll and the page stutters.
  async function warm() {
    const all = [pouch.group, sweep.group, headline.group]; all.forEach((o) => { o.visible = true; });
    sweep.update({ time: 0, draw: 1, bend: 0, gap: 1, whip: 0, rush: 1 }); Object.values(headline.words).forEach((w) => w.stretch(0));
    await renderer.compileAsync(scene, camera);
    renderer.render(scene, camera);
  }

  return {
    fit: (boxes) => fit(boxes, W), warm, skipIntro: () => { intro = 1; },
    frame, resize, gpu, 
    pointer: (x, y) => ptrTo.set(x, y),
    get intro() { return intro; },
    rest: (i) => 0.5 - (tall ? TALL : WIDE)[i][1] / (2 * H),
    get seat() { const [x, y, , , , s] = (tall ? TALL : WIDE)[1]; return { x: 0.5 + x / 2, y: 0.5 - y / (2 * H), h: s / H }; },
    room: (r, g, b) => pouch.glow.value.setRGB(r, g, b),
  };
}
