// One number drives the whole story: `beat`, 0 up to 7, where 7 is 0 again. Every world is a pure
// function of beat plus a slow idle clock, so any point can be held and going back plays in reverse.
import { ss, clamp01, mix } from './glsl.js';
import { createLabel } from './label.js';
import { createScroll } from './scroll.js';
import { createDial } from './dial.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, live = root.classList.contains('live');

const label = createLabel($('.p4'));
$('#open-art').addEventListener('click', () => { const img = $('#art-img'); img.src ||= img.dataset.src; $('#art').showModal(); });

$('#open-coa').addEventListener('click', () => $('#coa').showModal());

// Links to a sheet of the label open that sheet, in every mode.
const openSheet = (hash) => label.open(hash.slice(1));
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a) openSheet(a.hash); });
openSheet(location.hash);

const still = (why) => { root.className = ''; if (why) console.warn('TRAYN: showing the still version.', why); };
if (live) start().catch(still);

async function start() {
  const THREE = await import('three');
  const canvas = $('#stage'), stage = $('.stage'), panels = $$('.panel');
  const small = matchMedia('(max-width: 759px), (pointer: coarse)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); } catch (e) { return still(e); }
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true;

  const load = async (name) => { const i = new Image(); i.src = new URL(`../assets/${name}`, import.meta.url); await i.decode(); return i; };
  const [front, back, foil, sweep, markImage] = await Promise.all(['front.webp', 'back.webp', 'foil.webp', 'sweep.webp', 'mark-height.webp'].map(load));
  await document.fonts.load('800 100px Barlow');
  const [{ packWorld }, { chainWorld }, { barWorld }, { zeroWorld }, { createCut }] = await Promise.all(['world-pack', 'world-chain', 'world-bar', 'world-zero', 'cut'].map((f) => import(`./${f}.js`)));
  const pack = await packWorld({ images: { front, back, foil, sweep }, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), small });
  const chain = chainWorld({ small }), bar = barWorld({ small, markImage }), zero = zeroWorld({ small, pouch: pack.pouch }), cut = createCut();
  const worlds = [pack, chain, bar, zero];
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
    worlds.forEach((o) => o.resize(w, h, dpr)); cut.u.aspect.value = w / h; drawTitle(w, h, dpr);
    const buyCopy = $('.p5 .eyebrow'), was = buyCopy.style.transform; buyCopy.style.transform = 'none';
    pack.setRoom((buyCopy.getBoundingClientRect().top - stage.getBoundingClientRect().top) / h); buyCopy.style.transform = was;
  }
  addEventListener('resize', () => resize());

  // Each panel is centred on its own stop: it arrives over the last quarter of a beat and leaves over the next.
  const N = panels.length, scroll = createScroll({ stops: N, element: stage, busy: () => !!$('dialog[open]') });
  const dial = createDial($('.dial'), scroll), away = (b, i) => scroll.wrap(b - i + N / 2) - N / 2;
  const view = (d) => { const inn = ss(-0.27, -0.03, d), out = ss(0.16, 0.40, d); return { o: inn * (1 - out), y: (1 - inn) * 46 - out * 70, r: ss(-0.2, -0.03, d) }; };
  function text(b) {
    panels.forEach((p, i) => {
      const { o, y, r } = view(away(b, i)), on = o > 0.004;
      if (on !== p.classList.contains('on')) p.classList.toggle('on', on);
      if (!on) return;
      p.style.setProperty('--o', o.toFixed(3)); p.style.setProperty('--y', y.toFixed(1)); p.style.setProperty('--r', r.toFixed(3));
    });
  }
  const stopOf = (el) => panels.indexOf(el?.closest('.panel'));
  // Links travel the short way round the loop. Tabbing to something off screen brings its stop in.
  const follow = (hash) => { const i = hash.length > 1 ? stopOf(document.getElementById(hash.slice(1))) : -1; if (i >= 0) scroll.visit(i); return i; };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const i = follow(a.hash); if (i < 0) return; e.preventDefault(); history.replaceState(null, '', i ? a.hash : location.pathname + location.search);
    if (a.classList.contains('skip')) $('[role=tab][aria-selected=true]').focus({ preventScroll: true });
  });
  addEventListener('hashchange', () => { openSheet(location.hash); follow(location.hash); });
  panels.forEach((p, i) => p.addEventListener('focusin', (e) => { if (Math.abs(away(beat, i)) > 0.2 && e.target.matches(':focus-visible')) scroll.visit(i); }));

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  stage.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { pointer.tx = (e.clientX / W) * 2 - 1; pointer.ty = 1 - (e.clientY / H) * 2; } });

  // Four cuts a lap. From Label round to the opening again is one unbroken shot of the pack.
  const CUTS = [0.34, 1.36, 2.36, 3.36], LEN = 0.48;
  const local = (b, i) => { const from = CUTS[i - 1]; return b < i ? (b - from) / (i - from) : 1 + (b - i) / (CUTS[i] + LEN - i); };
  function pose(i, b, time, intro) { if (i) worlds[i].update({ time, local: local(b, i), pointer }); else pack.update({ time, q: b > 3 ? b - N : b, pointer, intro }); }
  function render(b, time, intro) {
    let k = CUTS.findIndex((c) => b < c + LEN); if (k < 0) k = 0;
    const t = b < CUTS[3] + LEN ? clamp01((b - CUTS[k]) / LEN) : 0, next = (k + 1) % 4;
    pose(k, b, time, intro); renderer.setRenderTarget(A); renderer.render(worlds[k].scene, worlds[k].camera);
    if (t > 0) { pose(next, b, time, intro); renderer.setRenderTarget(B); renderer.render(worlds[next].scene, worlds[next].camera); }
    cut.u.a.value = A.texture; cut.u.b.value = B.texture; cut.u.cut.value = t; cut.u.time.value = time;
    renderer.setRenderTarget(null); renderer.render(cut.scene, cut.camera);
  }

  let beat = 0, last = performance.now(), clock = 0, slow = 0, fast = 0, born = 0, running = true;
  resize(true); const first = stopOf(document.getElementById(location.hash.slice(1))); if (first > 0) scroll.jump(first); beat = scroll.wrap(scroll.pos);
  // Compile every shader before the first scroll, so no cut stutters while a program links.
  for (const b of [0, 1, 2, 3]) render(b, 0, 1);

  const query = new URLSearchParams(location.search), held = query.has('beat') ? Number(query.get('beat')) : null;
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = now - last, dt = Math.min(0.05, raw / 1000); last = now;
    if (document.hidden) return;
    clock += dt; born += dt;
    beat = held !== null ? scroll.wrap(held) : scroll.wrap(scroll.tick(dt));
    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 4)); pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 4));
    const intro = held !== null ? 1 : 1 - (1 - clamp01(born / 1.7)) ** 3;
    // The solid headline behind the pack moves and fades with the outline in front of it.
    const h = view(away(beat, 0)); pack.title.uniforms.shift.value = (-h.y * 1.6) / H; pack.title.uniforms.fade.value = h.o;
    render(beat, clock, intro); text(beat); dial(held !== null ? held : scroll.pos);
    stage.dataset.beat = beat.toFixed(3);
    // A machine that cannot keep up gets fewer pixels, not fewer frames.
    if (raw < 200 && born > 2) { slow = raw > 24 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 30 && quality > 0.55 && !query.has('beat')) { quality -= 0.15; slow = 0; resize(true); } }
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); still('graphics context lost'); });
  root.classList.remove('wait'); requestAnimationFrame((t) => { last = t; frame(t); });
}
