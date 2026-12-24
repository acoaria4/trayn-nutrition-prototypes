// Plays pre-rendered frame sequences on one canvas behind the 3D stage, scrubbed by scroll or by time.
// Frames stay compressed in memory; only a small window around the current one is decoded, off the main thread.
const WINDOW = 7;

export function createFilm(canvas) {
  const ctx = canvas.getContext('2d'), clips = {};
  let W = 0, H = 0, dirty = true, shown = '';

  function add(name, { path, frames, width, height }) {
    clips[name] = { path, frames, width, height, blobs: new Array(frames), bitmaps: new Map(), busy: new Set(), loading: false, last: null };
  }
  // Coarse to fine, so scrubbing works before everything has arrived.
  async function load(name) {
    const c = clips[name]; if (!c || c.loading) return; c.loading = true;
    const order = []; for (const step of [8, 4, 2, 1]) for (let i = 0; i < c.frames; i += step) if (!order.includes(i)) order.push(i);
    const next = async () => { for (let i; (i = order.shift()) !== undefined;) { try { const r = await fetch(`${c.path}/${String(i).padStart(3, '0')}.webp`); if (r.ok) { c.blobs[i] = await r.blob(); dirty = true; } } catch { /* the nearest loaded frame is used */ } } };
    await Promise.all(Array.from({ length: 6 }, next));
  }
  function decode(c, i) {
    if (!c.blobs[i] || c.bitmaps.has(i) || c.busy.has(i)) return;
    c.busy.add(i); createImageBitmap(c.blobs[i]).then((b) => { c.busy.delete(i); c.bitmaps.set(i, b); dirty = true; }, () => c.busy.delete(i));
  }
  function pick(c, at) {
    const f = Math.min(c.frames - 1, Math.max(0, Math.round(at)));
    decode(c, f); for (let k = 1; k <= WINDOW; k++) { if (f + k < c.frames) decode(c, f + k); if (f - k >= 0 && k < 4) decode(c, f - k); }
    for (const [i, b] of c.bitmaps) if (Math.abs(i - f) > WINDOW + 2) { if (b !== c.last) b.close(); c.bitmaps.delete(i); }
    for (let k = 0; k < c.frames; k++) for (const i of [f - k, f + k]) { const b = c.bitmaps.get(i); if (b) { if (c.last && c.last !== b && ![...c.bitmaps.values()].includes(c.last)) c.last.close(); c.last = b; return b; } if (k && c.blobs[i] && !c.last) { decode(c, i); } if (k > WINDOW + 2) return c.last; }
    return c.last;
  }

  return {
    add, load, has: (n) => !!clips[n], ready: (n) => !!clips[n]?.blobs.some(Boolean),
    // layers: [{ clip, frame, alpha, x, y, h }], x and y the centre in CSS px, h the drawn height
    draw(layers) {
      const on = layers.filter((l) => l.alpha > 0.004 && clips[l.clip]);
      const key = on.map((l) => [l.clip, Math.round(l.frame), l.alpha.toFixed(3), l.x | 0, l.y | 0, l.h | 0].join()).join('|');
      if (key === shown && !dirty) return; shown = key; dirty = false;
      canvas.style.visibility = on.length ? 'visible' : 'hidden'; ctx.clearRect(0, 0, canvas.width, canvas.height);
      const s = canvas.width / W;
      for (const l of on) { const c = clips[l.clip], b = pick(c, l.frame); if (!b) continue; const h = l.h * s, w = (h * c.width) / c.height; ctx.globalAlpha = l.alpha; ctx.drawImage(b, l.x * s - w / 2, l.y * s - h / 2, w, h);
if (l.fade) { const [y0, y1] = l.fade.map((v) => v * s), g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = g; ctx.fillRect(0, y0, canvas.width, canvas.height - y0); ctx.globalCompositeOperation = 'source-over'; } // keeps the copy below clear
      }
    },
    resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (w === W && h === H) return; W = w; H = h; const r = Math.min(devicePixelRatio || 1, 1.5); canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); dirty = true; },
  };
}
