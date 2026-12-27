// One number drives the whole story: `beat`, 0 up to 7, where 7 is 0 again. Every world is a pure
// function of beat plus a slow idle clock, so any point can be held and going back plays in reverse.
import { ss, clamp01, mix } from './glsl.js';
import { createLabel } from './label.js';
import { createScroll } from './scroll.js';
import { createDial } from './dial.js';
import { picture } from './picture.js';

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
  const canvas = $('#stage'), stage = $('.stage'), panels = $$('.panel');
  // The opening is its own loading screen. The page already shows its headline as an outline; --load fills it as the
  // parts of the first picture arrive. Everything the opening does not show is fetched and prepared after it has begun.
  let parts = 0; const got = (p) => p.then((v) => { root.style.setProperty('--load', (++parts / 6).toFixed(3)); return v; });
  const fonts = got(document.fonts.load('800 100px Barlow')), code = got(Promise.all([import('three'), import('./world-pack.js'), import('./cut.js')]));
  const pictures = Promise.all(['front.webp', 'foil.webp', 'sweep.webp'].map((n) => got(picture(n))));
  const later = pictures.then(() => ({ back: picture('back.webp'), mark: picture('mark-height.webp') })); later.then((l) => Promise.all([l.back, l.mark])).catch(() => {});
  // Draw every panel once under a cover: a browser's first drawing of outlined type is slow, and would land mid-swipe.
  const warmed = fonts.then(async () => { root.classList.add('warm'); for (let i = 0; i < 3; i++) await new Promise((r) => { requestAnimationFrame(r); setTimeout(r, 120); }); root.classList.remove('warm'); });

  const [THREE, { packWorld }, { createCut }] = await code;
  const small = matchMedia('(max-width: 759px), (pointer: coarse)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); } catch (e) { return still(e); }
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true;

  const [front, foil, sweep] = await pictures; await fonts;
  const pack = packWorld({ images: { front, foil, sweep }, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), small }), cut = createCut();
  const worlds = [pack, null, null, null];
  const make = [null,
    async () => (await import('./world-chain.js')).chainWorld({ small }),
    async () => (await import('./world-bar.js')).barWorld({ small, markImage: await (await later).mark }),
    async () => (await import('./world-nought.js')).noughtWorld({ small, sweep })];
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

  // On an upright screen each picture takes the room its copy leaves above it. offsetTop ignores the arrival motion.
  const top = (p) => [...p.children].find((e) => e.offsetHeight && getComputedStyle(e).position !== 'absolute').offsetTop / H;
  const fit = (i) => {
    worlds[i].resize(W, H, renderer.getPixelRatio());
    worlds[i].setRoom(i ? top(panels[i]) : { buy: top(panels[5]), contact: top(panels[6]), from: (h1.offsetTop + h1.offsetHeight) / H, to: $('.intro').offsetTop / H });
  };
  let W = 0, H = 0, quality = 1;
  function resize(force) {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!force && w === W && h === H) return;
    W = w; H = h; const dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75) * quality;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    A.setSize(Math.round(w * dpr), Math.round(h * dpr)); B.setSize(A.width, A.height);
    worlds.forEach((o, i) => o && fit(i)); cut.u.aspect.value = w / h; drawTitle(w, h, dpr);
  }
  addEventListener('resize', () => resize());

  // A finger moving across turns the pack, which swings back to its front when left alone. On the label it changes the sheet.
  const spin = { at: 0, to: 0, held: false, wait: 0 }, touch = { x: 0 }, tilt = { x: 0, y: 0, g: null, b: 0 }; let sheets = false, swiped = 0;
  // Each panel is centred on its own stop: it arrives over the last quarter of a beat and leaves over the next.
  const N = panels.length, scroll = createScroll({ stops: N, element: stage, busy: () => !!$('dialog[open]'), turn: {
    start(el) { sheets = !!el?.closest?.('.p4'); spin.held = !sheets; swiped = 0; },
    move(d) { swiped += d; if (!sheets) { spin.to += d * 3.6; touch.x = Math.max(-1, Math.min(1, touch.x + d * 2)); } },
    end(v) { if (sheets) { if (Math.abs(swiped + v * 120) > 0.16) label.step(swiped < 0 ? 1 : -1); } else { spin.to += Math.max(-1.6, Math.min(1.6, v * 420)); spin.held = false; spin.wait = 0.7; } touch.x = 0; sheets = false; },
  } });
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

  const pointer = { x: 0, y: 0, tx: 0, ty: 0, spin: 0 };
  // Tilting the phone moves the light, where the browser gives the reading without a permission box.
  if (small && window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission) addEventListener('deviceorientation', (e) => {
    if (e.gamma === null) return; if (tilt.g === null) { tilt.g = e.gamma; tilt.b = e.beta; }
    tilt.g += (e.gamma - tilt.g) * 0.01; tilt.b += (e.beta - tilt.b) * 0.01; // however the phone is held becomes level
    const lim = (v) => Math.max(-0.8, Math.min(0.8, v / 22)); tilt.x = lim(e.gamma - tilt.g); tilt.y = lim(tilt.b - e.beta);
  });
  stage.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { pointer.tx = (e.clientX / W) * 2 - 1; pointer.ty = 1 - (e.clientY / H) * 2; } });

  // Four cuts a lap. From Label round to the opening again is one unbroken shot of the pack.
  const CUTS = [0.34, 1.36, 2.36, 3.36], LEN = 0.48;
  const local = (b, i) => { const from = CUTS[i - 1]; return b < i ? (b - from) / (i - from) : 1 + (b - i) / (CUTS[i] + LEN - i); };
  function pose(i, b, time, intro) { if (i) worlds[i].update({ time, local: local(b, i), pointer }); else pack.update({ time, q: b > 3 ? b - N : b, pointer, intro }); }
  // Which world a beat shows, which one is cutting in, and how far.
  function shot(b) { let k = CUTS.findIndex((c) => b < c + LEN); if (k < 0) k = 0; return { k, next: (k + 1) % 4, t: b < CUTS[3] + LEN ? clamp01((b - CUTS[k]) / LEN) : 0 }; }
  function render(b, time, intro) {
    const { k, next, t } = shot(b);
    pose(k, b, time, intro); renderer.setRenderTarget(A); renderer.render(worlds[k].scene, worlds[k].camera);
    if (t > 0) { pose(next, b, time, intro); renderer.setRenderTarget(B); renderer.render(worlds[next].scene, worlds[next].camera); }
    cut.u.a.value = A.texture; cut.u.b.value = B.texture; cut.u.cut.value = t; cut.u.time.value = time;
    renderer.setRenderTarget(null); renderer.render(cut.scene, cut.camera);
  }

  let beat = 0, last = performance.now(), clock = 0, slow = 0, fast = 0, born = 0, running = true;
  resize(true); const first = stopOf(document.getElementById(location.hash.slice(1))); if (first > 0) scroll.jump(first); beat = scroll.wrap(scroll.pos);
  // Each world is made, its shaders compiled off the main thread and drawn once unseen, so no cut stutters. BACK is the printed back.
  const BACK = 4, done = new Set(), jobs = [];
  const compile = (scene, camera, into) => { renderer.setRenderTarget(into); const p = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); return p; };
  const rest = () => new Promise((r) => setTimeout(r, 40)); // let a few frames through between two pieces of work
  const prepare = (n) => (jobs[n] ??= (async () => {
    if (n === BACK) { const map = pack.pouch.setBack(await (await later).back); await rest(); renderer.initTexture(map); }
    else {
      if (n) { worlds[n] = await make[n](); fit(n); await rest(); }
      await compile(worlds[n].scene, worlds[n].camera, A); if (!n) await compile(cut.scene, cut.camera, null);
      pose(n, n, 0, 1); renderer.setRenderTarget(B); renderer.render(worlds[n].scene, worlds[n].camera); renderer.setRenderTarget(null);
    }
    done.add(n); await rest();
  })());
  const needs = (b) => { const { k, next, t } = shot(b); return [k, ...(t > 0 ? [next] : []), ...(b > 2.8 && b < 5.1 ? [BACK] : [])]; };

  const query = new URLSearchParams(location.search), held = query.has('beat') ? Number(query.get('beat')) : null;
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = now - last, dt = Math.min(0.05, raw / 1000); last = now;
    if (document.hidden) return;
    clock += dt; born += dt;
    // Someone quicker than the preparation waits at the edge of the cut, and goes on by themselves.
    const from = scroll.pos; if (held === null) { scroll.tick(dt); if (done.size < 5 && !needs(scroll.wrap(scroll.pos)).every((n) => done.has(n))) scroll.pin(from); }
    beat = scroll.wrap(held ?? scroll.pos);
    if (!spin.held && (spin.wait -= dt) < 0) spin.to = Math.round(spin.to / (Math.PI * 2)) * Math.PI * 2;
    spin.at += (spin.to - spin.at) * (1 - Math.exp(-dt * (spin.held || spin.wait > 0 ? 14 : 3.2)));
    if (!spin.held && spin.wait < 0 && Math.abs(spin.at - spin.to) < 0.001) spin.at = spin.to = 0;
    pointer.spin = spin.at;
    pointer.x += (pointer.tx + touch.x + tilt.x - pointer.x) * (1 - Math.exp(-dt * 4)); pointer.y += (pointer.ty + tilt.y - pointer.y) * (1 - Math.exp(-dt * 4));
    const intro = held !== null ? 1 : 1 - (1 - clamp01(born / 1.7)) ** 3;
    // The solid headline behind the pack moves and fades with the outline in front of it.
    const h = view(away(beat, 0)); pack.title.uniforms.shift.value = (-h.y * 1.6) / H; pack.title.uniforms.fade.value = h.o;
    render(beat, clock, intro); text(beat); dial(held !== null ? held : scroll.pos);
    stage.dataset.beat = beat.toFixed(3);
    // A machine that cannot keep up gets fewer pixels, not fewer frames.
    if (raw < 200 && born > 2 && done.size === 5) { slow = raw > 24 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 30 && quality > 0.55 && !query.has('beat')) { quality -= 0.15; slow = 0; resize(true); } }
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); still('graphics context lost'); });
  const order = [0, 1, 2, BACK, 3];
  if (held !== null) for (const n of order) await prepare(n); else for (const n of new Set([0, ...needs(beat)])) await prepare(n);
  await warmed; root.style.setProperty('--load', 1); text(beat); dial(scroll.pos); root.classList.remove('wait');
  requestAnimationFrame((t) => { last = t; frame(t); });
  for (const n of order) await prepare(n); // the rest, in the order they are met
}
