// One number drives the whole story: `beat`, 0 to 5, read from the page's own scroll position.
// Every world is a pure function of beat plus a slow idle clock, so any point is a valid place to
// stop and scrolling back plays everything in reverse.
import { ss, clamp01, mix } from './glsl.js';
import { AMINOS, KINDS } from './aminos.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, live = root.classList.contains('live');

// Label reader and per-serving switch: these work in every mode.
$$('[name=per]').forEach((i) => i.addEventListener('change', () => { $('.tables').dataset.per = i.value; }));
$('#open-art').addEventListener('click', () => { const img = $('#art-img'); img.src ||= img.dataset.src; $('#art').showModal(); });

let active = 0, touched = false;
const readout = $('#amino'), tags = $('.tags');
const tagEls = AMINOS.map((a) => { const s = document.createElement('span'); s.textContent = a.name; tags.append(s); return s; });
function choose(i) {
  active = (i + AMINOS.length) % AMINOS.length; const a = AMINOS[active];
  $('.name', readout).textContent = a.name; $('.kind', readout).textContent = KINDS[a.kind]; $('strong', readout).textContent = `${a.grams.toFixed(2)}\u00a0g`;
  tagEls.forEach((t, k) => t.classList.toggle('active', k === active));
}
choose(0);
$$('[data-step]').forEach((b) => b.addEventListener('click', () => choose(active + Number(b.dataset.step))));

const still = (why) => { root.className = ''; if (why) console.warn('TRAYN: showing the still version.', why); };
if (live) start().catch(still);

async function start() {
  const THREE = await import('three');
  const canvas = $('#stage'), stage = $('.stage'), journey = $('.journey');
  const small = matchMedia('(max-width: 759px), (pointer: coarse)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); } catch (e) { return still(e); }
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true;

  const load = async (name) => { const i = new Image(); i.src = new URL(`../assets/${name}`, import.meta.url); await i.decode(); return i; };
  const [front, back, foil, sweep] = await Promise.all(['front.webp', 'back.webp', 'foil.webp', 'sweep.webp'].map(load));
  await document.fonts.load('800 100px Barlow');
  const [{ packWorld }, { chainWorld }, { cocoaWorld }, { mixWorld }, { createCut }] = await Promise.all(
    ['world-pack', 'world-chain', 'world-cocoa', 'world-mix', 'cut'].map((f) => import(`./${f}.js`)));
  const pack = await packWorld({ images: { front, back, foil, sweep }, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), small });
  const chain = chainWorld({ small }), cocoa = cocoaWorld({ small }), mixed = mixWorld(), cut = createCut();
  const worlds = [pack, chain, cocoa, mixed];
  const target = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 2 : 4 });
  const A = target(), B = target();

  // The solid headline behind the pack is drawn from the real <h1>, so the two always line up.
  const h1 = $('.p0 .big'), paint = document.createElement('canvas');
  const titleMap = new THREE.CanvasTexture(paint); titleMap.colorSpace = THREE.SRGBColorSpace; titleMap.generateMipmaps = false; titleMap.minFilter = THREE.LinearFilter;
  function drawTitle(w, h, dpr) {
    paint.width = Math.round(w * dpr); paint.height = Math.round(h * dpr);
    const c = paint.getContext('2d'); c.scale(dpr, dpr);
    const old = h1.style.transform; h1.style.transform = 'none';
    const box = stage.getBoundingClientRect(), css = getComputedStyle(h1), size = parseFloat(css.fontSize);
    c.font = `800 ${size}px Barlow`; c.letterSpacing = css.letterSpacing; c.textBaseline = 'alphabetic';
    for (const line of $$('.ln', h1)) {
      const node = line.firstChild, mark = document.createElement('i'); mark.style.cssText = 'display:inline-block;width:0;height:0'; line.append(mark);
      const base = mark.getBoundingClientRect().bottom - box.top; mark.remove(); // an empty inline-block sits on the baseline
      c.fillStyle = line.classList.contains('red') ? '#f82030' : '#f5f4f0';
      for (const word of node.data.matchAll(/\S+/g)) { // word by word, because the pack stands in the gap
        const at = document.createRange(); at.setStart(node, word.index); at.setEnd(node, word.index + 1);
        c.fillText(word[0].toUpperCase(), at.getBoundingClientRect().left - box.left, base);
      }
    }
    h1.style.transform = old; titleMap.dispose(); titleMap.needsUpdate = true; pack.title.uniforms.map.value = titleMap;
  }

  let W = 0, H = 0, quality = 1;
  function resize(force) {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!force && w === W && h === H) return;
    W = w; H = h; const dpr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75) * quality;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    A.setSize(Math.round(w * dpr), Math.round(h * dpr)); B.setSize(A.width, A.height);
    worlds.forEach((o) => o.resize(w, h, dpr)); cut.u.aspect.value = w / h; drawTitle(w, h, dpr); measure();
    const buyCopy = $('.p5 .eyebrow'), was = buyCopy.style.transform; buyCopy.style.transform = 'none';
    pack.setRoom((buyCopy.getBoundingClientRect().top - stage.getBoundingClientRect().top) / h); buyCopy.style.transform = was;
  }
  let topY = 0, seg = 1;
  function measure() { topY = journey.getBoundingClientRect().top + scrollY; seg = (journey.offsetHeight - H) / 5; }
  addEventListener('resize', () => resize());

  // Text windows: [arrive from, arrive by, leave from, leave by]
  const windows = [[-2, -1, 0.10, 0.40], [0.74, 1, 1.20, 1.42], [1.62, 1.94, 2.20, 2.42], [2.78, 3, 3.20, 3.42], [3.78, 4, 4.20, 4.42], [4.72, 4.96, 9, 10]];
  const panels = $$('.panel'), rail = $$('.rail a');
  function text(b) {
    panels.forEach((p, i) => {
      const [a, z, c, d] = windows[i], inn = ss(a, z, b), out = ss(c, d, b), o = inn * (1 - out), on = o > 0.004;
      if (on !== p.classList.contains('on')) p.classList.toggle('on', on);
      if (!on) return;
      p.style.setProperty('--o', o.toFixed(3)); p.style.setProperty('--y', ((1 - inn) * 46 - out * 70).toFixed(1));
      p.style.setProperty('--r', ss(a + (z - a) * 0.3, z - 0.01, b).toFixed(3));
    });
    const now = Math.min(5, Math.max(0, Math.round(b)));
    rail.forEach((r, i) => (i === now ? r.setAttribute('aria-current', 'step') : r.removeAttribute('aria-current')));
  }
  // Tabbing to something in a hidden panel brings its scene on screen.
  panels.forEach((p, i) => p.addEventListener('focusin', () => { if (Math.abs(beat - i) > 0.2 && p.contains(document.activeElement) && document.activeElement.matches(':focus-visible')) scrollTo(0, topY + seg * i); }));

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const nearest = (x, y, reach) => { let best = -1, bd = 1e9; chain.screen.forEach((s, i) => { const d = Math.hypot(s.x - x, s.y - y) - s.r; if (d < reach && d + s.depth * 3 < bd) { bd = d + s.depth * 3; best = i; } }); return best; };
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.tx = (e.clientX / W) * 2 - 1; pointer.ty = 1 - (e.clientY / H) * 2;
    if (beat > 1.7 && beat < 2.4) { const i = nearest(e.clientX, e.clientY, 14); canvas.style.cursor = i < 0 ? '' : 'pointer'; if (i >= 0 && i !== active) choose(i); }
  });
  stage.addEventListener('click', (e) => { if (beat > 1.7 && beat < 2.4 && !e.target.closest('a,button')) { const i = nearest(e.clientX, e.clientY, 30); if (i >= 0) choose(i); } });

  function tagPositions(b) {
    const o = ss(1.75, 2, b) * (1 - ss(2.18, 2.36, b)); tags.style.opacity = o; if (!o) return;
    const depths = chain.screen.map((s) => s.depth), near = Math.min(...depths), far = Math.max(...depths);
    chain.screen.forEach((s, i) => {
      const f = 1 - (s.depth - near) / (far - near), right = s.x < W * 0.86;
      tagEls[i].style.opacity = i === active ? 1 : ss(0.55, 0.9, f) * 0.85;
      tagEls[i].style.transform = `translate3d(${(s.x + (right ? s.r + 9 : -s.r - 9)).toFixed(1)}px,${s.y.toFixed(1)}px,0) translate(${right ? '0' : '-100%'},-50%)`;
    });
  }

  // Which worlds are on screen, and how far the cut between them has travelled.
  const CUTS = [0.34, 2.36, 3.36, 4.36], LEN = 0.48;
  const local = (b, from, rest) => (b < rest ? (b - from) / (rest - from) : 1 + (b - rest) / (from + 1 + LEN - rest));
  function pose(i, b, time, intro) {
    if (i === 0) pack.update({ time, out: ss(0.08, 0.86, b), buy: 0, ending: false, pointer, intro });
    if (i === 1) chain.update({ time, local: b < 1 ? (b - 0.34) / 0.66 : b, pointer, active: b > 1.6 ? active : -1 });
    if (i === 2) cocoa.update({ time, local: local(b, 2.36, 3), pointer });
    if (i === 3) mixed.update({ time, local: local(b, 3.36, 4), pointer });
    if (i === 4) pack.update({ time, out: 0, buy: clamp01((b - 4.4) / 0.58), ending: true, pointer, intro: 1 });
  }
  const world = (i) => worlds[i % 4];
  function render(b, time, intro) {
    let k = CUTS.findIndex((c) => b < c + LEN); if (k < 0) k = 4;
    const t = k < 4 ? clamp01((b - CUTS[k]) / LEN) : 0;
    pose(k, b, time, intro); renderer.setRenderTarget(A); renderer.render(world(k).scene, world(k).camera);
    if (t > 0) { pose(k + 1, b, time, intro); renderer.setRenderTarget(B); renderer.render(world(k + 1).scene, world(k + 1).camera); }
    cut.u.a.value = A.texture; cut.u.b.value = B.texture; cut.u.cut.value = t; cut.u.time.value = time;
    renderer.setRenderTarget(null); renderer.render(cut.scene, cut.camera);
  }

  let beat = 0, last = performance.now(), clock = 0, slow = 0, fast = 0, born = 0, running = true;
  const read = () => Math.min(5, Math.max(0, (scrollY - topY) / seg));
  resize(true); beat = read();
  // Compile every shader before the first scroll, so no cut stutters while a program links.
  for (const b of [0, 1.5, 3, 4]) render(b, 0, 1);

  const query = new URLSearchParams(location.search), held = query.has('beat') ? Number(query.get('beat')) : null;
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = now - last, dt = Math.min(0.05, raw / 1000); last = now;
    root.classList.toggle('past', scrollY > topY + seg * 5 + H * 0.6);
    if (document.hidden || scrollY > topY + seg * 5 + H + 60) return;
    clock += dt; born += dt;
    beat += (read() - beat) * (1 - Math.exp(-dt * 9)); if (Math.abs(read() - beat) < 0.0004) beat = read();
    if (held !== null) beat = held;
    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 4)); pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 4));
    const intro = held !== null ? 1 : 1 - (1 - clamp01(born / 1.7)) ** 3;
    pack.title.uniforms.shift.value = (ss(0.10, 0.40, beat) * 70 * 1.6) / H; pack.title.uniforms.fade.value = 1 - ss(0.16, 0.44, beat);
    render(beat, clock, intro); text(beat); tagPositions(beat);
    stage.dataset.beat = beat.toFixed(3);
    // A machine that cannot keep up gets fewer pixels, not fewer frames.
    if (raw < 200 && born > 2) { slow = raw > 24 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 30 && quality > 0.55 && !query.has('beat')) { quality -= 0.15; slow = 0; resize(true); } }
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); still('graphics context lost'); });
  root.classList.remove('wait'); requestAnimationFrame((t) => { last = t; frame(t); });
}
