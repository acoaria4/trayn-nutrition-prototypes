import { clamp, lerp, smooth, sampleStream } from './journey-motion.js';

const random = value => {
  const n = Math.sin(value * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
};

// Fit the complete upward-facing billboard before rendering. This keeps fire
// and ember motion in open space without punching rectangular holes in pixels.
function fitPlume(x, y, desiredWidth, desiredHeight, boxes, width, height, boundary) {
  const top = Math.min(78, height * .16), padding = 7;
  if (y <= top + 9 || y > Math.min(height + 100, boundary - 3)) return null;
  let best = null;
  for (const scale of [1, .82, .64, .46, .30]) {
    const half = Math.min(desiredWidth * scale, x - 3, width - x - 3);
    if (half < 3.5) continue;
    let tall = Math.min(desiredHeight, y - top);
    for (const [left, upper, right, lower] of boxes) {
      if (x + half <= left - padding || x - half >= right + padding) continue;
      if (y <= upper - padding) continue;
      if (y < lower + padding) { tall = 0; break; }
      tall = Math.min(tall, y - lower - padding);
    }
    if (tall < 12) continue;
    // Prefer substantial buoyant height over a wide, flattened fragment.
    const score = half * tall * (.55 + .45 * Math.min(1, tall / desiredHeight));
    if (!best || score > best.score) best = {width:half, height:tall, score};
  }
  return best;
}

export function buildFireEmitters(state, width, height, obstacles = [], boundary = Infinity) {
  if (!state || state.reach <= .00001 || state.fireOpacity <= .001 || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return [];
  const phone = state.phone ?? width < 700, rows = 190;
  const samples = Array.from({length:rows + 1}, (_, i) => ({...sampleStream(state, i / rows), t:i / rows, length:0}));
  for (let i = 1; i < samples.length; i++) {
    samples[i].length = samples[i - 1].length + Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y);
  }
  const total = samples.at(-1).length;
  if (!Number.isFinite(total) || total < 1) return [];
  const boxes = obstacles.filter(box => box?.weight > .025 && box.rect?.length === 4 && box.rect.every(Number.isFinite) && box.rect[2] > box.rect[0] && box.rect[3] > box.rect[1]).map(box => box.rect);
  const clusters = Math.min(phone ? 4 : 5, Math.max(3, Math.round(total / (phone ? 150 : 220)) + 1));
  const limit = phone ? 18 : 28, locations = [];
  for (let cluster = 0; cluster < clusters; cluster++) {
    const centre = cluster === 0 ? 0 : total * Math.min(.95, (cluster / (clusters - 1)) * .91 + (random(cluster + 2.7) - .5) * .055);
    const count = cluster === 0 ? 5 : 2 + Math.floor(random(cluster + 9.2) * (phone ? 3 : 4));
    const span = cluster === 0 ? (phone ? 50 : 80) : phone ? 12 + random(cluster + 4.1) * 11 : 20 + random(cluster + 4.1) * 17;
    for (let member = 0; member < count; member++) {
      const spread = cluster === 0 ? member / (count - 1) * span : (member / (count - 1) - .5) * span * 2;
      locations.push({distance:clamp(centre + spread + (member ? (random(cluster * 11 + member + 3.8) - .5) * span * .3 : 0), 0, total * .985), seed:random(cluster * 13 + member + .71)});
    }
  }
  // The finite pool is clustered, not an evenly spaced necklace around a loop.
  // Dropping the smallest overflow clusters preserves deliberate gaps.
  locations.sort((a, b) => a.distance - b.distance);
  if (locations.length > limit) {
    const selected = Array.from({length:limit}, (_, i) => locations[Math.round(i * (locations.length - 1) / (limit - 1))]);
    locations.splice(0, locations.length, ...selected);
  }
  const result = [];
  let at = 1;
  for (const location of locations) {
    while (at < samples.length - 1 && samples[at].length < location.distance) at++;
    const a = samples[at - 1], b = samples[at], f = clamp((location.distance - a.length) / Math.max(.00001, b.length - a.length));
    const point = sampleStream(state, lerp(a.t, b.t, f));
    if (![point.x, point.y, point.u, point.halfWidth].every(Number.isFinite)) continue;
    const ignition = location.distance > 15 && location.distance < (phone ? 60 : 100);
    const grow = ignition ? 1 : smooth(.006, .11, point.u), taper = Math.max(ignition ? .85 : 0, Math.sqrt(clamp(point.halfWidth / Math.max(1, state.fireWidth))));
    const source = location.distance < .0001;
    const desiredWidth = Math.max(source ? (phone ? 4.5 : 6) : 0, (phone ? 20 + location.seed * 16 : 42 + location.seed * 36) * (.34 + .66 * grow) * Math.max(.4, taper));
    const desiredHeight = Math.max(source ? (phone ? 20 : 26) : 0, (phone ? 70 + random(location.seed * 19 + 2.3) * 55 : 140 + random(location.seed * 19 + 2.3) * 90) * (.32 + .68 * grow) * Math.max(.4, taper));
    const fitted = fitPlume(point.x, point.y, desiredWidth, desiredHeight, boxes, width, height, boundary);
    if (fitted) result.push({x:point.x, y:point.y, width:fitted.width, height:fitted.height, seed:location.seed, u:point.u});
  }
  return result;
}
