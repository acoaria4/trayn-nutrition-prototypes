(() => {
  'use strict';

  const scenes = [...document.querySelectorAll('.scene')];
  const rail = [...document.querySelectorAll('.chapter-rail a')];
  const chapters = scenes.map(scene => scene.id);
  const names = rail.map(link => link.textContent.trim());
  const stage = document.querySelector('.experience');
  const world = document.querySelector('.world');
  const canvas = world.querySelector('.material');
  const curtain = document.createElement('canvas');
  curtain.className = 'handoff';
  world.insertBefore(curtain, canvas.nextSibling);
  const curtainContext = curtain.getContext('2d');
  const pauseButton = document.querySelector('.pause');
  const previousButton = document.querySelector('.prev');
  const nextButton = document.querySelector('.next');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const ease = t => t * t * (3 - 2 * t);
  const chapterFromHash = () => chapters.indexOf(location.hash.slice(1));
  let current = Math.max(0, chapterFromHash());
  let progress = current;
  let transition = null;
  let ambientTime = 0;
  let lastFrame = 0;
  let frame = 0;
  let pauseOverride = null;
  let material;
  let lastLayout = -1;
  const paused = () => pauseOverride ?? motionPreference.matches;
  const isModalOpen = () => Boolean(document.querySelector('dialog[open]'));

  document.documentElement.classList.add('interactive');
  try { material = window.TraynMaterial?.create(canvas); }
  catch { canvas.hidden = true; }

  function controls() {
    scenes.forEach((scene, index) => {
      scene.toggleAttribute('data-current', index === current);
      scene.inert = index !== current;
      scene.setAttribute('aria-hidden', String(index !== current));
      if (index === current) rail[index].setAttribute('aria-current', 'step');
      else rail[index].removeAttribute('aria-current');
    });
    previousButton.disabled = current === 0;
    nextButton.textContent = current === scenes.length - 1 ? '↺' : '→';
    const nextLabel = current === scenes.length - 1 ? 'Replay from the beginning' : 'Next chapter';
    nextButton.setAttribute('aria-label', nextLabel);
    nextButton.title = nextLabel;
    const pauseLabel = paused() ? 'Play animation' : 'Pause animation';
    pauseButton.setAttribute('aria-label', pauseLabel);
    pauseButton.title = pauseLabel;
    pauseButton.setAttribute('aria-pressed', String(paused()));
    document.querySelector('.count').firstChild.nodeValue = String(current + 1).padStart(2, '0') + ' ';
    document.querySelector('.chapter-name').textContent = names[current];
    document.querySelector('#announcement').textContent = 'Chapter ' + (current + 1) + ' of ' + chapters.length + ', ' + names[current];
  }

  function draw(time) {
    frame = 0;
    if (document.hidden) return;
    const still = paused() || isModalOpen();
    if (lastFrame && !still) ambientTime += Math.min((time - lastFrame) / 1000, 0.06);
    lastFrame = time;
    let position = 1;
    if (transition) {
      position = still ? 1 : clamp((time - transition.start) / transition.duration, 0, 1);
      progress = transition.from + (current - transition.from) * ease(position);
      if (position >= 1) {
        transition = null;
        curtain.hidden = true;
      } else if (!curtain.hidden) {
        // A leaning cut reveals both material fields together as the camera moves.
        const cut = ease(position) * 152 - 26;
        curtain.style.clipPath = transition.direction > 0
          ? 'polygon(' + (cut + 24) + '% 0,100% 0,100% 100%,' + cut + '% 100%)'
          : 'polygon(0 0,' + (100 - cut) + '% 0,' + (76 - cut) + '% 100%,0 100%)';
      }
    }
    const quiet = Math.sin(ambientTime * .67);
    const layoutChanged = lastLayout !== progress || transition;
    if (layoutChanged || !still) {
      for (let i = 0; i < scenes.length; i++) {
        const scene = scenes[i];
        const delta = progress - i;
        const distance = Math.abs(delta);
        const visible = distance < .995;
        scene.toggleAttribute('data-visible', visible);
        if (!visible) continue;
        scene.toggleAttribute('data-changing', Boolean(transition) && distance > .015);
        scene.style.setProperty('--ink-edge', (100 * (1 - ease(clamp(distance / .50, 0, 1)))).toFixed(1) + '%');
        const alpha = 1 - ease(clamp((distance - .10) / .80, 0, 1));
        const scale = 1 + Math.max(0, delta) * .45 - Math.max(0, -delta) * .16;
        scene.style.setProperty('--visibility', alpha.toFixed(3));
        scene.style.setProperty('--sx', (-delta * 95).toFixed(2) + 'px');
        scene.style.setProperty('--sy', (delta * -38 + quiet * 3).toFixed(2) + 'px');
        scene.style.setProperty('--sr', (delta * (i === 2 ? -13 : 9) + quiet * .45).toFixed(2) + 'deg');
        scene.style.setProperty('--ss', scale.toFixed(3));
        scene.style.setProperty('--cy', (delta * -26).toFixed(1) + 'px');
        scene.style.setProperty('--copy-alpha', (1 - ease(clamp(distance / .48, 0, 1))).toFixed(3));
      }
      const foil = .06 + Math.max(0, 1 - progress, progress - 3) * .25;
      world.style.setProperty('--foil-opacity', foil.toFixed(2));
    }
    lastLayout = progress;
    material?.render(progress, ambientTime, still && ambientTime === 0);
    if (!still || transition) frame = requestAnimationFrame(draw);
  }

  function wake() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function go(index, historyMode = 'replace') {
    if (index < 0 || index >= chapters.length || index === current) return;
    if (stage.contains(document.activeElement)) stage.focus({preventScroll:true});
    const freeze = paused();
    if (!freeze && material && curtainContext && canvas.width) {
      curtain.width = canvas.width;
      curtain.height = canvas.height;
      curtainContext.drawImage(canvas, 0, 0);
      curtain.hidden = false;
    } else curtain.hidden = true;
    transition = {
      from: progress,
      start: performance.now(),
      duration: freeze ? 0 : 780 + Math.min(3, Math.abs(index - progress) - 1) * 155,
      direction: Math.sign(index - progress),
    };
    current = index;
    if (historyMode && location.hash !== '#' + chapters[index]) {
      const method = historyMode === 'push' ? 'pushState' : 'replaceState';
      history[method](null, '', '#' + chapters[index]);
    }
    controls();
    wake();
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    if (link.hash === '#experience') {
      event.preventDefault();
      stage.focus({preventScroll:true});
      return;
    }
    const index = chapters.indexOf(link.hash.slice(1));
    if (index < 0) return;
    event.preventDefault();
    go(index, 'push');
  });
  previousButton.addEventListener('click', () => go(current - 1, 'push'));
  nextButton.addEventListener('click', () => go((current + 1) % scenes.length, 'push'));
  pauseButton.addEventListener('click', () => {
    pauseOverride = !paused();
    controls();
    wake();
  });
  motionPreference.addEventListener('change', () => {
    pauseOverride = null;
    controls();
    wake();
  });
  window.addEventListener('hashchange', () => go(location.hash ? chapterFromHash() : 0, null));
  window.addEventListener('keydown', event => {
    if (isModalOpen() || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.defaultPrevented) return;
    const delta = {ArrowDown:1,ArrowRight:1,PageDown:1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1}[event.key];
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? chapters.length - 1 : delta ? current + delta : null;
    if (index !== null) {
      event.preventDefault();
      if (!event.repeat) go(index);
    }
  });

  // One trackpad gesture advances one chapter; its inertial tail stays in that chapter.
  let lastWheel = -Infinity;
  let wheelSum = 0;
  let wheelUsed = false;
  let lastDirection = 0;
  window.addEventListener('wheel', event => {
    if (isModalOpen() || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const now = performance.now();
    const direction = Math.sign(event.deltaY);
    if (now - lastWheel > 180 || direction !== lastDirection) {
      wheelSum = 0;
      wheelUsed = false;
    }
    lastWheel = now;
    lastDirection = direction;
    wheelSum += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    if (!wheelUsed && Math.abs(wheelSum) >= 35) {
      go(current + direction);
      wheelUsed = true;
    }
  }, {passive:true});

  let touch = null;
  stage.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? {x:event.touches[0].clientX,y:event.touches[0].clientY} : null;
  }, {passive:true});
  stage.addEventListener('touchcancel', () => { touch = null; });
  stage.addEventListener('touchend', event => {
    if (!touch || event.touches.length || isModalOpen()) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - touch.x;
    const dy = end.clientY - touch.y;
    touch = null;
    if (Math.abs(dy) > 35 && Math.abs(dy) > Math.abs(dx)) go(current - Math.sign(dy));
  }, {passive:true});
  document.addEventListener('close', wake, true);
  window.addEventListener('resize', wake);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
    } else wake();
  });
  window.addEventListener('pageshow', wake);
  controls();
  curtain.hidden = true;
  draw(performance.now());
})();
