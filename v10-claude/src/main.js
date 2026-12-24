import Lenis from 'lenis';

const $ = (s) => document.querySelector(s);
const root = document.documentElement, params = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- label ---------- */
for (const r of document.querySelectorAll('[name=per]')) r.addEventListener('change', () => { $('.tables').dataset.per = r.value; });
const art = $('#art');
$('#open-art').addEventListener('click', () => { const i = $('#art-img'); i.src ||= i.dataset.src; art.showModal(); });
art.addEventListener('click', (e) => { if (e.target === art) art.close(); });

/* ---------- the take ---------- */
// Rooms the page moves through, one per scene: hero, cocoa, the pack leaving, label, tables, buy.
const ROOMS = ['foil', 'cocoa', 'black', 'black', 'black', 'black'];
const GLOW = { foil: [1, 0.92, 0.9], cocoa: [1, 0.8, 0.66], black: [0.86, 0.86, 0.88] };
// The cocoa still, as fractions of the full Blender frame: where the pack stands in it and how tall it is there.
const HEAP = { x: 0.5456, base: 0.757, pack: 0.741, foot: 0.235, top: 0.62, aspect: 2800 / 1350 };

async function start() {
  const canvas = $('#stage'), front = new Image(), back = new Image();
  front.src = './assets/front.webp'; back.src = './assets/back.webp';
  const [{ createStage, LAST }, { createFilm }] = await Promise.all([import('./stage.js'), import('./film.js')]);
  const still = reduced.matches;
  const stage = await createStage(canvas, [front, back], { still, forceWebGL: params.has('webgl'), onLost: () => root.classList.remove('has-3d') });
  // Rendered in Blender (see tools/). If a shot is missing, the live blades play instead.
  const film = createFilm($('#film')); let shots = {};
  if (!params.has('live')) try { const r = await fetch('./assets/film/manifest.json'); if (r.ok) shots = await r.json(); } catch { /* fall back */ }
  for (const [n, v] of Object.entries(shots)) film.add(n, { path: `./assets/film/${n}`, ...v });
  let marks = [], lines = null, vh = 1, vw = 1, tall = false, floor = [0, 0];
  const cast = (n) => tall ? `${n}-tall` : n;
  const measure = () => {
    vh = innerHeight; vw = root.clientWidth; tall = vw < vh * 0.95; lines = [...document.querySelectorAll('.hero h1 span')].map((e) => {
      const b = e.getBoundingClientRect(), fs = parseFloat(getComputedStyle(e).fontSize); // Barlow Condensed: ascent 1.0, descent 0.2
      return [e.dataset.word, b.left, b.top + scrollY + (b.height - 1.2 * fs) / 2 + fs, fs];
    }); stage.resize(); film.resize();
    if (tall) { // measured from the copy, so nothing sits on the text on any phone
      const bar = $('.bar').offsetHeight + 6, free = (s) => { const c = $(s), p = getComputedStyle(c.parentElement); return vh - parseFloat(p.paddingBottom) - c.offsetHeight; };
      const h1 = $('.hero h1'), a = h1.offsetTop + h1.offsetHeight + 2, b = $('.hero .lead').offsetTop, box = (t, u) => [(t + u) / 2 / vh, (u - t) / vh];
      const f = free('#flavour .copy') - bar, ph = f / (1 + HEAP.foot / HEAP.pack); floor = [b, free('.buy .copy')];
      stage.fit({ 0: box(a, b), 1: box(bar, bar + ph), 5: box(bar, free('.buy .copy')) });
    }
    marks = [...document.querySelectorAll('[data-key]')].map((m) => [m.getBoundingClientRect().top + scrollY - vh / 2, +m.dataset.key]);
    marks[0][0] = Math.min(marks[0][0], 0);
  };
  // The wheel, the page and the 3D take share one clock. Touch keeps its native scrolling.
  const lenis = still || params.has('manual') ? null : new Lenis({ autoRaf: false, lerp: 0.105, wheelMultiplier: 0.95, anchors: true });
  measure();
  const position = (y) => {
    if (y <= marks[0][0]) return marks[0][1];
    for (let i = 1; i < marks.length; i++) if (y < marks[i][0]) { const [a, ka] = marks[i - 1], [b, kb] = marks[i]; return lerp(ka, kb, (y - a) / (b - a)); }
    return marks.at(-1)[1];
  };
  let at = position(scrollY), lastY = scrollY, roomKey = '', live = false;
  if (at < 0.6 && shots[cast('hero')]) { film.load(cast('hero')); await new Promise((ok) => { const t = setInterval(() => { if (film.ready(cast('hero'))) { clearInterval(t); ok(); } }, 30); setTimeout(() => { clearInterval(t); ok(); }, 3000); }); }
  await stage.warm();
  root.classList.add('has-3d');
  root.dataset.renderer = stage.gpu ? 'webgpu' : 'webgl2';
  document.fonts.ready.then(measure);
  new ResizeObserver(measure).observe(document.body); addEventListener('resize', measure);

  const rooms = Object.fromEntries([...document.querySelectorAll('.room')].map((r) => [r.dataset.room, r])), heaps = document.querySelectorAll('.heap');
  const heroCopy = document.querySelectorAll('.hero > :is(.lead, .soft, .go)'); let heapOn = null, copyOn = '1';

  function tick(dt, y) {
    const target = position(y);
    at = still ? target : at + (target - at) * (1 - Math.exp(-dt * 11));
    if (Math.abs(target - at) > 1.6) at = target - Math.sign(target - at) * 1.6; // long jumps skip ahead
    const velocity = ((y - lastY) / vh) / Math.max(dt, 0.001) * 0.35; lastY = y;

    const i = Math.min(ROOMS.length - 2, Math.floor(at)), m = ss(0.15, 0.7, at - i), a = ROOMS[i], b = ROOMS[i + 1];
    // Each room is its own painted layer; only opacity changes, so nothing repaints while you scroll.
    const key = a === b ? a : `${a}${b}${m.toFixed(3)}`;
    if (key !== roomKey) { roomKey = key; for (const [n, el] of Object.entries(rooms)) { const o = n === a ? 1 : n === b ? m : 0; el.style.opacity = o; el.style.zIndex = n === b && a !== b ? -2 : -3; el.style.visibility = o ? 'visible' : 'hidden'; } }
    stage.room(...GLOW[a].map((v, n) => lerp(v, GLOW[b][n], m)));

    // On phones the hero copy would slide over the pack, so it is gone before it gets there.
    const c = tall ? (1 - ss(0.01, 0.1, y / vh)).toFixed(3) : '1';
    if (c !== copyOn) { copyOn = c; heroCopy.forEach((e) => { e.style.opacity = c; e.style.visibility = +c ? '' : 'hidden'; }); }

    const past = Math.max(0, (y - marks.at(-1)[0]) / vh), has = !!shots[cast('hero')] && !!shots[cast('buy')];
    const pack = stage.frame(at, dt, velocity, past, y / vh, { vh, lines }, has);

    // The cocoa: rises to meet the pack, then leaves with it. One picture behind the pack, one in front of its foot.
    const on = at > 0.28 && at < 1.98; if (on !== heapOn) { heapOn = on; heaps.forEach((h) => { h.style.visibility = on ? 'visible' : 'hidden'; }); }
    if (on) {
      const seat = at < 1 ? stage.seat : pack, h = (seat.h / HEAP.pack) * vh, lift = (1 - ss(0.3, 0.92, at)) * vh * 0.62;
      const w = h * HEAP.aspect, x = seat.x * vw - HEAP.x * w, top = (seat.y + seat.h / 2) * vh - HEAP.base * h + HEAP.top * h + lift;
      heaps.forEach((e) => { e.style.transform = `translate3d(${x.toFixed(1)}px,${top.toFixed(1)}px,0) scale(${(w / e.naturalWidth || 0).toFixed(4)})`; });
    }

    /* film layers */
    const layers = [], S = shots;
    const cover = (n) => { const { width, height } = S[n]; return Math.max(vh, (vw * height) / width); }, cx = tall ? vw / 2 : vw / 2 + (vw / vh - 16 / 9) * vh * 0.08;
    if (has && at > 2.2) film.load(cast('buy')); if (has && at < 1) film.load(cast('hero'));
    if (has) {
      const n = cast('hero'), s = S[n], t = still ? 1 : Math.min(1, stage.intro * 66 / (s.attack + 8));
      layers.push({ clip: n, frame: t * (s.attack + 8) + clamp(at / 0.62) * (s.frames - s.attack - 9), alpha: 1 - ss(0.4, 0.66, at), x: cx, y: vh / 2 + (tall ? (stage.rest(0) - 0.548) * vh : 0), h: cover(n), fade: tall && [floor[0] - 30, floor[0] + 50] });
      const k = cast('buy'); layers.push({ clip: k, frame: clamp((at - LAST + 0.6) / 0.6) * (S[k].frames - 1), alpha: at > LAST - 0.6 ? 1 : 0, x: cx, y: vh / 2 - past * vh + (tall ? (stage.rest(LAST) - 0.303) * vh : 0), h: cover(k), fade: tall && [floor[1] - 30 - past * vh, floor[1] + 50 - past * vh] });
    }
    film.draw(layers);
  }

  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') stage.pointer((e.clientX / vw) * 2 - 1, 1 - (e.clientY / vh) * 2); }, { passive: true });
  /* loop: continuous normally; with reduced motion, only when something changed */
  let last = performance.now();
  if (params.has('manual')) { stage.skipIntro(); window.__trayn = { tick, measure, stage, setAt: (y) => { at = position(y); } }; return; }
  if (still) {
    let queued = false; const draw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; tick(0.016, scrollY); }); } };
    addEventListener('scroll', () => { draw(); setTimeout(draw, 120); }, { passive: true }); addEventListener('resize', draw); document.addEventListener('change', () => { draw(); setTimeout(draw, 50); }); draw(); setTimeout(draw, 400); setTimeout(draw, 1500); return;
  }
  const loop = (t) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; lenis.raf(t); tick(dt, scrollY); if (live) requestAnimationFrame(loop); };
  const wake = () => { const on = document.visibilityState === 'visible'; if (on && !live) { live = true; last = performance.now(); requestAnimationFrame(loop); } else live = on && live; };
  document.addEventListener('visibilitychange', wake); wake();
}

// Phones: a slim bar with the price and Shop, whenever neither page button is on screen.
if ('IntersectionObserver' in window) {
  const seen = new Set(), bar = $('.buybar');
  const io = new IntersectionObserver((es) => { es.forEach((e) => seen[e.isIntersecting ? 'add' : 'delete'](e.target)); const on = seen.size === 0; bar.classList.toggle('on', on); bar.inert = !on; });
  document.querySelectorAll('.hero, .buy, footer').forEach((e) => io.observe(e));
}

// Headlines drive up once when they arrive.
if (!reduced.matches && 'IntersectionObserver' in window) {
  root.classList.add('drive');
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -18% 0px' });
  document.querySelectorAll('h2.lines').forEach((h) => seen.observe(h));
}

start().catch((e) => { console.error('The page is running without its 3D stage.', e); root.classList.remove('has-3d'); });
