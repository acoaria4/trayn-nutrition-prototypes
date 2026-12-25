// A rendered sequence scrubbed by scroll. Frames stay compressed in memory; only the few around the
// current one are decoded, off the main thread, and the two nearest are blended on the GPU.
import * as THREE from 'three';

export async function createFilm(base) {
  const info = await (await fetch(`${base}/film.json`)).json(), n = info.at.length;
  const blobs = new Array(n), bitmaps = new Map(), busy = new Set();
  const slot = () => { const t = new THREE.Texture(); Object.assign(t, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, flipY: false }); return { t, frame: -1 }; };
  const a = slot(), b = slot();
  const get = async (i) => { try { const r = await fetch(`${base}/${String(i).padStart(3, '0')}.webp`); if (r.ok) blobs[i] = await r.blob(); } catch { /* the nearest frame that did arrive stands in */ } };
  const decode = (i) => {
    if (!blobs[i] || bitmaps.has(i) || busy.has(i)) return; busy.add(i);
    createImageBitmap(blobs[i], { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then((m) => { busy.delete(i); bitmaps.set(i, m); }, () => busy.delete(i));
  };
  const show = (s, i) => { if (s.frame === i) return true; const m = bitmaps.get(i); if (!m) return false; if (s.t.image && (s.t.image.width !== m.width)) s.t.dispose(); s.t.image = m; s.t.needsUpdate = true; s.frame = i; return true; };
  let started = false;
  return {
    info, a: a.t, b: b.t, get ready() { return a.frame >= 0; },
    // Coarse to fine, so the shot can be scrubbed long before every frame is here.
    async load() {
      if (started) return; started = true; const order = [];
      for (const step of [12, 6, 3, 1]) for (let i = 0; i < n; i += step) if (!order.includes(i)) order.push(i);
      const next = async () => { for (let i; (i = order.shift()) !== undefined;) await get(i); };
      await Promise.all(Array.from({ length: 5 }, next));
    },
    // t: 0 to 1 through the shot. Returns the blend between the two textures and where the peak is.
    seek(t) {
      const x = Math.min(n - 1, Math.max(0, t * (n - 1)));
      const has = (i, d) => { for (; i >= 0 && i < n; i += d) if (blobs[i]) return i; return -1; };
      let lo = has(Math.floor(x), -1), hi = has(Math.min(n - 1, Math.floor(x) + 1), 1); if (lo < 0) lo = hi; if (hi < 0) hi = lo; if (lo < 0) return null;
      for (const i of [lo, hi]) decode(i);
      for (let k = 1; k <= 4; k++) { decode(lo - k); decode(hi + k); }
      for (const [i, m] of bitmaps) if (Math.abs(i - x) > 9 && i !== a.frame && i !== b.frame) { m.close(); bitmaps.delete(i); }
      // Keep whichever texture already holds a wanted frame, so each step uploads one image, not two.
      const [p, q] = b.frame === lo || a.frame === hi ? [b, a] : [a, b], okLo = show(p, lo), okHi = show(q, hi);
      const w = hi === lo ? 0 : (x - lo) / (hi - lo); let blend = okLo && okHi ? w : okLo ? 0 : okHi ? 1 : p.frame < 0 && q.frame >= 0 ? 1 : 0;
      if (p === b) blend = 1 - blend;
      const A = info.peak[lo], B = info.peak[hi]; return { blend, peak: A.map((v, i) => v + (B[i] - v) * w) };
    },
  };
}
