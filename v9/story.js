(() => {
  'use strict';

  const root = document.documentElement;
  const stage = document.getElementById('stage');
  const journey = document.getElementById('journey');
  const distance = document.getElementById('distance');
  const details = document.getElementById('details');
  const position = document.getElementById('position');
  const moment = document.getElementById('moment');
  const canvas = document.getElementById('world');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const captions = [...stage.querySelectorAll('[data-caption]')];

  // Caption changes fall inside the camera moves. The range can stop anywhere between them.
  const shots = [
    { id: 'pouch', name: 'The pouch', start: -.04, copyEnd: .136 },
    { id: 'flavour', name: 'The flavour', start: .18 },
    { id: 'scoop', name: 'The scoop', start: .38 },
    { id: 'mix', name: 'The pour', start: .56 },
    { id: 'return', name: 'The return', start: .81 },
  ];
  let lapLength = 0;
  let lapOffset = 0;
  let travel = Number.isFinite(history.state?.v9Travel) ? history.state.v9Travel : 0;
  let target = travel;
  let previousFrame = 0;
  let frame = 0;
  let lastShot = -1;
  let world;
  let loading;
  let failed = false;
  let contextLost = false;
  let modalTravel = null;
  let pendingTouchRebase = false;
  let touching = false;
  let rangeLap = null;

  const inStory = () => root.dataset.view === 'story';
  const wrap = value => value - Math.floor(value);
  const clamp01 = value => Math.max(0, Math.min(1, value));
  const ease = t => t * t * (3 - 2 * t);

  function draw() {
    const phase = wrap(travel);
    // Use the same unwrapped coordinate across the return-to-pouch interval.
    const local = phase >= .96 ? phase - 1 : phase;
    const shot = shots.findLastIndex(item => local >= item.start - 1e-9);
    const index = Math.max(0, shot);
    const start = shots[index].start;
    const end = shots[index].copyEnd ?? shots[index + 1]?.start ?? .96;
    const fade = ease(clamp01(Math.min((local - start) / .034, (end - local) / .028)));
    for (let i = 0; i < captions.length; i++) {
      captions[i].style.opacity = i === index ? fade.toFixed(4) : '0';
    }
    if (index !== lastShot) {
      captions.forEach((caption, i) => {
        caption.inert = i !== index;
        caption.setAttribute('aria-hidden', String(i !== index));
      });
      moment.textContent = shots[index].name;
      position.setAttribute('aria-valuetext', shots[index].name);
      stage.dataset.shot = shots[index].id;
      lastShot = index;
    }
    stage.dataset.travel = travel.toFixed(7);
    stage.dataset.phase = phase.toFixed(7);
    position.value = String(Math.round(phase * 1000));
    position.style.setProperty('--place', (phase * 100).toFixed(2) + '%');
    if (!contextLost) world?.render(travel);
  }

  function paint(now) {
    frame = 0;
    if (!inStory() || document.hidden) return;
    const dt = previousFrame ? Math.min(110, now - previousFrame) : 16;
    previousFrame = now;
    const delta = target - travel;
    travel = Math.abs(delta) < .000018 ? target : travel + delta * (1 - Math.exp(-dt / 43));
    draw();
    if (travel !== target) wake();
    else previousFrame = 0;
  }

  function wake() {
    if (!frame && inStory() && !document.hidden) frame = requestAnimationFrame(paint);
  }

  // Place the native scroll thumb in the middle copy while keeping its logical lap.
  function place(value) {
    lapOffset = Math.floor(value);
    journey.scrollTop = (1 + wrap(value)) * lapLength;
    target = lapOffset + journey.scrollTop / lapLength - 1;
  }

  function savePosition() {
    if (!inStory() || !lapLength || history.state?.v9Travel === target) return;
    history.replaceState({ ...history.state, v9Travel: target }, '');
  }

  function measure() {
    if (!inStory() || !journey.clientHeight) return;
    const next = Math.round(Math.max(3000, Math.min(6400, journey.clientHeight * 6)));
    if (next !== lapLength || distance.offsetHeight !== 3 * next + journey.clientHeight) {
      lapLength = next;
      distance.style.height = (3 * lapLength + journey.clientHeight) + 'px';
      journey.dataset.lapLength = String(lapLength);
      place(target);
    }
    wake();
  }

  function readScroll() {
    if (!inStory() || !lapLength || modalTravel !== null) return;
    const y = journey.scrollTop;
    target = lapOffset + y / lapLength - 1;
    // A matching point exists one lap away. Avoid interrupting a held finger unless
    // it reaches the edge of the buffer on a particularly long drag.
    if (y < .42 * lapLength || y > 2.58 * lapLength) {
      if (touching && y > .08 * lapLength && y < 2.92 * lapLength) pendingTouchRebase = true;
      else {
        pendingTouchRebase = false;
        const shift = y < lapLength ? 1 : -1;
        lapOffset -= shift;
        journey.scrollTop = y + shift * lapLength;
      }
    }
    wake();
  }

  function showReading(moveFocus = false) {
    cancelAnimationFrame(frame);
    frame = 0;
    previousFrame = 0;
    root.dataset.view = 'reading';
    window.scrollTo(0, 0);
    if (moveFocus) details.focus({ preventScroll: true });
  }

  async function showStory(moveFocus = false) {
    if (failed || !root.hasAttribute('data-can-explore')) {
      showReading(moveFocus);
      return;
    }
    const wasReading = !inStory();
    root.dataset.view = 'story';
    measure();
    if (wasReading) place(target);
    travel = target;
    draw();
    if (moveFocus) journey.focus({ preventScroll: true });
    if (!loading) {
      root.dataset.renderer = 'loading';
      loading = import('./world.js').then(module => module.createWorld(canvas)).then(created => {
        world = created;
        if (inStory()) draw();
        root.dataset.renderer = 'ready';
      }).catch(error => {
        console.error('WHEY studio could not initialize.', error);
        failed = true;
        root.removeAttribute('data-can-explore');
        root.dataset.renderer = 'fallback';
        showReading();
      });
    }
  }

  function followLocation(moveFocus = false) {
    if (location.hash === '#details' || (preference.matches && location.hash !== '#story')) showReading(moveFocus);
    else showStory(moveFocus);
  }

  journey.addEventListener('scroll', readScroll, { passive: true });
  journey.addEventListener('touchstart', () => { touching = true; }, { passive: true });
  function finishTouch() {
    touching = false;
    if (pendingTouchRebase) { pendingTouchRebase = false; readScroll(); }
  }
  journey.addEventListener('touchend', finishTouch, { passive: true });
  journey.addEventListener('touchcancel', finishTouch, { passive: true });
  position.addEventListener('pointerdown', () => { rangeLap = Math.floor(target); });
  position.addEventListener('keydown', () => { rangeLap ??= Math.floor(target); });
  position.addEventListener('change', () => { rangeLap = null; });
  position.addEventListener('blur', () => { rangeLap = null; });
  position.addEventListener('input', () => {
    const phase = Number(position.value) / 1000;
    place((rangeLap ?? Math.floor(travel)) + phase);
    travel = target;
    draw();
  });
  document.addEventListener('keydown', event => {
    if (!inStory() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest?.('input, button, a, dialog')) return;
    const page = journey.clientHeight * .85;
    const step = { ArrowDown: 70, ArrowUp: -70, PageDown: page, PageUp: -page, ' ': event.shiftKey ? -page : page }[event.key];
    if (step !== undefined) {
      event.preventDefault();
      journey.scrollBy(0, step);
    }
  });
  document.querySelector('.brand').addEventListener('click', event => {
    if (inStory()) {
      event.preventDefault();
      place(Math.round(target));
      travel = target;
      draw();
      journey.focus({ preventScroll: true });
    }
  });
  document.addEventListener('click', event => {
    if (inStory() && event.target.closest?.('[data-open-label]')) modalTravel = target;
  });
  document.addEventListener('close', event => {
    if (event.target.id === 'whey-label-reader' && modalTravel !== null) {
      if (inStory()) place(modalTravel);
      modalTravel = null;
      wake();
    }
  }, true);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    root.dataset.renderer = 'fallback';
    root.removeAttribute('data-can-explore');
    showReading();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    root.dataset.renderer = 'ready';
    root.setAttribute('data-can-explore', '');
  });
  window.addEventListener('resize', measure);
  window.addEventListener('pagehide', savePosition);
  journey.addEventListener('scrollend', savePosition);
  window.addEventListener('hashchange', () => followLocation(true));
  window.addEventListener('pageshow', measure);
  preference.addEventListener('change', () => {
    if (preference.matches) showReading();
    else followLocation();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; previousFrame = 0; }
    else wake();
  });
  if (location.protocol !== 'file:' && 'WebGL2RenderingContext' in window) root.setAttribute('data-can-explore', '');
  followLocation();
})();
