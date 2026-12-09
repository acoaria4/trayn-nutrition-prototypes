(() => {
  const root = document.documentElement;
  root.classList.add('js-ready');
  const story = document.querySelector('.product-story');
  const stage = story.querySelector('.studio-stage');
  const pack = stage.querySelector('.stage-pack');
  const canvas = pack.querySelector('canvas');
  const front = pack.querySelector('img');
  const back = pack.querySelector('.fallback-back');
  const field = stage.querySelector('.stage-flavour');
  const shadow = stage.querySelector('.stage-shadow');
  const room = stage.querySelector('.studio-set');
  const heroCopy = story.querySelector('.hero-copy');
  const heroFoot = story.querySelector('.scene-foot');
  const flavourCopy = story.querySelector('.flavour-copy');
  const buy = document.querySelector('.buy-scene');
  const buyDisplay = buy.querySelector('.buy-display');
  const motion = document.querySelector('#motion-toggle');
  const header = document.querySelector('.site-header');
  const menu = document.querySelector('#mobile-nav');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 650px)');
  const chapters = ['product', 'flavour', 'scoop', 'mix', 'buy'].map((id) =>
    document.getElementById(id),
  );
  const chapterLinks = header.querySelectorAll('nav a[href^="#"]');
  let paused = false;
  try {
    paused = sessionStorage.getItem('trayn-v8-paused') === 'true';
  } catch {}
  let sceneHeight = 1,
    sceneWidth = 1,
    storyTop = 0,
    storyBottom = 0,
    buyTop = 0;
  let chapterTops = [],
    frame = 0,
    model = null,
    loadingModel = false,
    visibleChapter = '';
  let lastRender = '';

  // Scroll distance in screen heights, frame centre (x/y), size, yaw, pitch and roll.
  // The first gesture holds the front. The continuous turn reveals the real back at nutrition.
  const widePath = [
    [0, 0.5, 0.5, 1, -13, -5, 7],
    [0.58, 0.5, 0.49, 1.035, -6, -3, 6],
    [1.12, 0.54, 0.48, 1.13, 12, 0, 1],
    [1.68, 0.65, 0.49, 1.22, 33, 5, -7],
    [2.4, 0.72, 0.51, 1.08, 13, 2, -5],
    [2.92, 0.735, 0.5, 1.1, -7, -3, -3],
    [3.43, 0.71, 0.49, 1.03, -69, 0, 2],
    [3.95, 0.71, 0.5, 1.07, -151, 3, 4],
    [4.55, 0.72, 0.5, 1.12, -171, 0, 1],
  ];
  const phonePath = [
    [0, 0.5, 0.53, 1, -12, -4, 5],
    [0.57, 0.5, 0.52, 1.055, -2, -2, 4],
    [1.08, 0.51, 0.46, 1.11, 19, 2, -1],
    [1.62, 0.54, 0.36, 0.91, 33, 4, -6],
    [2.4, 0.51, 0.32, 0.79, 13, 1, -4],
    [2.92, 0.52, 0.32, 0.8, -8, -2, -2],
    [3.43, 0.52, 0.31, 0.78, -70, 0, 2],
    [3.95, 0.51, 0.32, 0.78, -151, 3, 3],
    [4.55, 0.5, 0.32, 0.82, -171, 0, 1],
  ];

  function clamp(value, min = 0, max = 1) {
    return Math.min(max, Math.max(min, value));
  }
  function smooth(start, end, value) {
    const p = clamp((value - start) / (end - start));
    return p * p * (3 - 2 * p);
  }
  function cameraAt(path, distance) {
    const nextIndex = path.findIndex((stop) => stop[0] >= distance);
    if (nextIndex < 1) return path[nextIndex < 0 ? path.length - 1 : 0];
    const a = path[nextIndex - 1],
      b = path[nextIndex];
    const t = clamp((distance - a[0]) / (b[0] - a[0]));
    // Preserve a little travel through each pose so a slow scroll stays continuous.
    const blend = 0.4 * t + 0.6 * t * t * (3 - 2 * t);
    return a.map((from, i) => from + (b[i] - from) * blend);
  }
  function renderStudio(distance) {
    const phone = narrow.matches;
    const [, x, y, size, yaw, pitch, roll] = cameraAt(
      phone ? phonePath : widePath,
      distance,
    );
    const px = (x - 0.5) * sceneWidth,
      py = (y - 0.5) * sceneHeight;
    pack.style.transform =
      'translate(-50%,-50%) translate3d(' +
      px +
      'px,' +
      py +
      'px,0) rotate(' +
      roll +
      'deg) scale(' +
      size +
      ')';

    if (model && canvas.dataset.ready) {
      const poseKey = [yaw, pitch, sceneWidth, sceneHeight].join('/');
      if (lastRender !== poseKey) {
        model.render({ yaw, pitch, roll: 0 });
        lastRender = poseKey;
      }
    }
    if (!canvas.dataset.ready) {
      const turned = Math.abs(yaw) > 90;
      back.hidden = !turned;
      front.style.visibility = turned ? 'hidden' : '';
      (turned ? back : front).style.transform =
        'perspective(800px) rotateY(' +
        clamp(turned ? yaw + 180 : yaw, -76, 76) +
        'deg) rotateX(' +
        pitch +
        'deg)';
    }
    // The light blooms from the printed stripe, then opens into a reading surface.
    // It stays physically behind the foil through every step of the turn.
    const bloom = smooth(phone ? 0.48 : 0.64, phone ? 2.12 : 2.3, distance);
    const lightX = (0.505 - 0.16 * bloom) * sceneWidth;
    const lightY = (phone ? 0.53 + 0.11 * bloom : 0.51) * sceneHeight;
    // Keep the ceiling and floor in frame around the desktop reading light.
    const lightWidth = 0.008 + bloom * (phone ? 1.83 : 1.22);
    const lightHeight = 0.008 + bloom * (phone ? 1.83 : 0.98);
    field.style.opacity = smooth(0.48, 0.83, distance);
    field.style.transform =
      'translate(-50%,-50%) translate(' +
      (lightX - sceneWidth / 2) +
      'px,' +
      (lightY - sceneHeight / 2) +
      'px) scale(' +
      lightWidth +
      ',' +
      lightHeight +
      ')';
    room.style.transform =
      'scale(' +
      (1.01 + smooth(0, 2.2, distance) * 0.08) +
      ') translateX(' +
      -1.3 * bloom +
      '%)';
    shadow.style.left = x * 100 + '%';
    shadow.style.top = y * 100 + '%';
    shadow.style.transform =
      'translate(-50%, calc(var(--pack-width) * ' +
      0.71 * size +
      ')) scaleX(' +
      (0.95 - 0.2 * bloom) +
      ')';
    shadow.style.opacity = 0.7 - 0.45 * bloom;

    const opening = smooth(0.53, 1.2, distance);
    heroCopy.style.opacity = 1 - opening;
    heroCopy.style.transform =
      'translateY(' +
      -opening * 4 +
      'svh) scale(' +
      (1 + opening * 0.035) +
      ')';
    heroFoot.style.opacity = 1 - smooth(0.3, 0.7, distance);
    heroFoot.classList.toggle('passed', distance >= 0.7);
    flavourCopy.style.opacity =
      smooth(1.48, 2.04, distance) * (1 - smooth(2.9, 3.07, distance));
  }

  function paint() {
    frame = 0;
    const y = window.scrollY;
    header.classList.toggle('header-fixed', y > 64 || menu.open);
    const current = chapters.reduce(
      (id, chapter, i) =>
        y + innerHeight * 0.42 >= chapterTops[i] ? chapter.id : id,
      'product',
    );
    if (current !== visibleChapter) {
      visibleChapter = current;
      chapterLinks.forEach((link) => {
        if (link.hash === '#' + current)
          link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    const inProduct = y <= storyBottom - innerHeight;
    const inPurchase =
      y + innerHeight * 0.55 > buyTop &&
      y < buyTop + buy.offsetHeight - innerHeight * 0.4;
    motion.hidden = reduced.matches || !(inProduct || inPurchase);
    stage.classList.toggle(
      'suspended',
      !document.hidden && y >= storyTop && y < storyTop + sceneHeight * 1.15,
    );
    if (!root.classList.contains('motion-active')) return;
    if (y < storyBottom && y + innerHeight > storyTop)
      renderStudio(Math.max(0, (y - storyTop) / sceneHeight));
    if (y + innerHeight > buyTop) {
      const approach = smooth(-0.78, 0.6, (y - buyTop) / sceneHeight);
      buyDisplay.style.transform =
        'scale(' +
        (0.7 + 0.37 * approach) +
        ') translateY(' +
        3 * (1 - approach) +
        '%)';
    }
  }

  function requestPaint() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function measure() {
    const rect = story.getBoundingClientRect();
    storyTop = rect.top + window.scrollY;
    storyBottom = rect.bottom + window.scrollY;
    chapterTops = chapters.map(
      (section) => section.getBoundingClientRect().top + window.scrollY,
    );
    buyTop = chapterTops[4];
    sceneHeight = stage.offsetHeight || innerHeight;
    sceneWidth = story.clientWidth;
    requestPaint();
  }

  async function loadModel() {
    if (model || loadingModel || !window.createTraynPouch) return;
    loadingModel = true;
    try {
      model = await window.createTraynPouch(canvas, front);
    } finally {
      loadingModel = false;
      lastRender = '';
      requestPaint();
    }
  }
  canvas.addEventListener('pouchlost', () => {
    model = null;
    lastRender = '';
    requestPaint();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (root.classList.contains('motion-active')) loadModel();
  });
  function setMotion(preservePosition = false) {
    const active = !reduced.matches && !paused;
    const oldY = window.scrollY;
    const index = chapterTops.findLastIndex((top) => top <= oldY + 1);
    const extent = index >= 0 ? chapters[index].offsetHeight : 1;
    const part = index >= 0 ? clamp((oldY - chapterTops[index]) / extent) : 0;
    root.classList.toggle('motion-active', active);
    if (!active) {
      for (const node of [heroCopy, heroFoot, flavourCopy, buyDisplay])
        node.removeAttribute('style');
      heroFoot.classList.remove('passed');
    }
    motion.setAttribute('aria-pressed', String(!active));
    motion.title = active ? 'Pause motion' : 'Play motion';
    motion.setAttribute('aria-label', motion.title);
    measure();
    if (preservePosition && index >= 0 && oldY > 1) {
      window.scrollTo({
        top: chapterTops[index] + chapters[index].offsetHeight * part,
        behavior: 'instant',
      });
    }
    if (active) loadModel();
  }

  motion.addEventListener('click', () => {
    paused = !paused;
    try {
      sessionStorage.setItem('trayn-v8-paused', String(paused));
    } catch {}
    setMotion(true);
  });
  reduced.addEventListener('change', () => setMotion(true));
  narrow.addEventListener('change', () => {
    menu.open = false;
    measure();
  });
  window.addEventListener('scroll', requestPaint, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('pageshow', measure);
  document.addEventListener('visibilitychange', requestPaint);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(story);

  menu.addEventListener('toggle', requestPaint);
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) menu.open = false;
  });
  document.addEventListener('pointerdown', (event) => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });

  const choice = document.querySelector('.liquid-choice');
  const directions = document.querySelector('.mix-directions');
  function chooseLiquid(selected) {
    choice.querySelectorAll('button').forEach((button) => {
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.liquid === selected),
      );
    });
    directions.textContent =
      'Mix one heaped scoop (approx. 33 g) with 200 ml cold ' +
      selected +
      '. Stir or shake until well mixed.';
  }
  choice.addEventListener('click', (event) => {
    const button = event.target.closest('[data-liquid]');
    if (button) chooseLiquid(button.dataset.liquid);
  });
  chooseLiquid('water');
  choice.hidden = false;
  setMotion();
})();
