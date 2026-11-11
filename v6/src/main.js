import { products, productOrder } from './products.js';

const root = document.documentElement;
root.classList.add('has-js');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const selectors = [...document.querySelectorAll('button[data-product]')];
const motionToggle = document.querySelector('#motion-toggle');
const storyMotionToggle = document.querySelector('#story-motion-toggle');
const status = document.querySelector('#active-product-status');
const title = document.querySelector('#active-product-title');
const description = document.querySelector('#active-product-description');
const action = document.querySelector('#active-product-action');
const announcement = document.querySelector('#selection-announcement');
const canvas = document.querySelector('#product-canvas');
const state = { selected: 'whey', userPaused: false, sceneReady: false, sceneError: null, storySceneReady: false, storySceneError: null, storyProduct: null, storyProgress: 0.5, storyComposition: null, storyVisible: false };
let scene = null;
let destroyed = false;
let sceneGeneration = 0;
let storyScene = null;
let storyCanvas = null;
let storyObserver = null;
let storyFactory = null;
let storyLoading = false;
let storyFrame = 0;
let storyTarget = null;
let storyRenderedTarget = null;
let storyRevealFrame = 0;
const storyHosts = [
  { element: document.querySelector('.whey-art'), id: 'whey', composition: 'single' },
  { element: document.querySelector('.yeast-art'), id: 'yeast', composition: 'single' },
  { element: document.querySelector('.radiance-art'), id: 'radiance', composition: 'single' },
  { element: document.querySelector('.closing-product-stage'), id: null, composition: 'closing' },
].filter(host => host.element);

Object.defineProperty(window, '__TRAYN_V6__', {
  configurable: true,
  get: () => Object.freeze({ selected: state.selected, paused: state.userPaused || reducedMotion.matches, sceneReady: state.sceneReady, sceneError: state.sceneError, storySceneReady: state.storySceneReady, storySceneError: state.storySceneError, storyProduct: state.storyProduct, storyProgress: state.storyProgress, storyComposition: state.storyComposition, storyVisible: state.storyVisible }),
});

function updateMotion() {
  const paused = state.userPaused || reducedMotion.matches;
  for (const control of [motionToggle, storyMotionToggle]) {
    control.setAttribute('aria-pressed', String(paused));
    control.querySelector('.motion-label').textContent = paused ? 'Movement paused' : 'Pause movement';
    control.disabled = reducedMotion.matches;
    control.title = reducedMotion.matches ? 'Movement follows your reduced-motion preference.' : paused ? 'Resume movement' : 'Pause movement';
    control.setAttribute('aria-label', paused ? 'Resume product movement' : 'Pause product movement');
  }
  root.classList.toggle('motion-paused', paused);
  scene?.setMotionPaused(paused);
  storyScene?.setMotionPaused(paused || !state.storyVisible);
  scheduleStoryUpdate();
}

function selectProduct(id, announce = true) {
  if (!products[id]) return;
  const product = products[id];
  const changed = state.selected !== id;
  state.selected = id;
  root.dataset.product = id;
  selectors.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.product === id)));
  status.textContent = product.status;
  title.textContent = product.title;
  description.textContent = product.description;
  action.href = product.href;
  action.replaceChildren(document.createTextNode(product.action));
  const arrow = document.createElement('span');
  arrow.className = 'link-icon';
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = id === 'whey' ? '↗' : '↓';
  action.append(arrow);
  action.setAttribute('aria-label', id === 'whey' ? 'Shop Belgian Chocolate WHEY at TRAYN Nutrition' : `Explore ${product.name}, in development`);
  const theme = getComputedStyle(root).getPropertyValue('--stage-bg').trim();
  if (theme) document.querySelector('meta[name="theme-color"]').content = theme;
  scene?.select(id);
  scheduleStoryUpdate();
  if (announce && changed) announcement.textContent = `${product.name} selected. ${product.status}.`;
  document.dispatchEvent(new CustomEvent('trayn:productchange', { detail: { id } }));
}

selectors.forEach((button, index) => {
  button.addEventListener('click', () => selectProduct(button.dataset.product));
  button.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let next = index;
    if (event.key === 'ArrowLeft') next = (index + productOrder.length - 1) % productOrder.length;
    if (event.key === 'ArrowRight') next = (index + 1) % productOrder.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = productOrder.length - 1;
    selectors[next].focus();
    selectProduct(selectors[next].dataset.product);
  });
});

document.querySelectorAll('[data-select-product]').forEach(button => {
  button.addEventListener('click', event => {
    event.preventDefault();
    selectProduct(button.dataset.selectProduct);
    document.querySelector('#range').scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start' });
    selectors.find(selector => selector.dataset.product === state.selected)?.focus({ preventScroll: true });
  });
});

function toggleUserMotion() {
  state.userPaused = !state.userPaused;
  updateMotion();
}
motionToggle.addEventListener('click', toggleUserMotion);
storyMotionToggle.addEventListener('click', toggleUserMotion);
reducedMotion.addEventListener('change', updateMotion);

document.querySelectorAll('.mobile-menu a').forEach(link => link.addEventListener('click', () => { link.closest('details').open = false; }));

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') document.querySelectorAll('.mobile-menu[open]').forEach(menu => { menu.open = false; menu.querySelector('summary').focus(); });
});

const packViews = Object.freeze({
  front: { src: './assets/products/whey-protein.webp', alt: 'WHEY front of pack' },
  back: { src: './assets/products/whey-back.webp', alt: 'WHEY back of pack, manufacturer area blank' },
  label: { src: './assets/products/whey-label.webp', alt: 'Readable WHEY label, manufacturer area blank' },
});
const packImage = document.querySelector('#pack-image');
const packOpen = document.querySelector('#pack-open');
document.querySelectorAll('[data-pack-view]').forEach(button => {
  button.addEventListener('click', () => {
    const view = packViews[button.dataset.packView];
    if (!view) return;
    packImage.src = view.src;
    packImage.alt = view.alt;
    packOpen.href = view.src;
    packOpen.setAttribute('aria-label', `Open ${view.alt} at full size`);
    document.querySelectorAll('[data-pack-view]').forEach(control => control.setAttribute('aria-pressed', String(control === button)));
  });
});

document.querySelectorAll('img[data-fallback-src]').forEach(img => {
  const recover = () => {
    if (img.dataset.fallbackUsed) return;
    img.dataset.fallbackUsed = 'true';
    img.src = img.dataset.fallbackSrc;
  };
  img.addEventListener('error', recover);
  if (img.complete && !img.naturalWidth) recover();
});

updateMotion();
selectProduct('whey', false);

function clearStoryReady() {
  storyHosts.forEach(host => host.element.classList.remove('story-scene-ready'));
}

function failStoryScene(error) {
  const firstFailure = !state.storySceneError;
  state.storySceneReady = false;
  state.storySceneError = error?.message || String(error || 'The chapter scene is unavailable.');
  clearStoryReady();
  storyMotionToggle.hidden = true;
  const failedController = storyScene;
  storyScene = null;
  storyRenderedTarget = null;
  storyLoading = false;
  failedController?.destroy();
  storyCanvas?.remove();
  if (firstFailure) console.warn('The chapter scene is unavailable; product images remain available.', error);
}

function positionStoryControl(rect) {
  const visibleTop = Math.max(0, rect.top);
  const visibleBottom = Math.min(window.innerHeight, rect.bottom);
  const show = state.storySceneReady && state.storyVisible && !state.storySceneError && !reducedMotion.matches && visibleBottom - visibleTop >= 112 && rect.width >= 180;
  storyMotionToggle.hidden = !show;
  if (!show) return;
  const left = Math.max(12, Math.min(rect.right - 168, window.innerWidth - 168));
  const top = Math.max(12, rect.top + 12);
  storyMotionToggle.style.setProperty('--story-control-x', `${Math.round(left)}px`);
  storyMotionToggle.style.setProperty('--story-control-y', `${Math.round(top)}px`);
}

function scheduleStoryUpdate() {
  if (destroyed || !storyFactory || storyFrame) return;
  storyFrame = requestAnimationFrame(updateStoryScene);
}

function updateStoryScene() {
  storyFrame = 0;
  if (destroyed || !storyFactory) return;
  const viewportHeight = window.innerHeight;
  const viewportWidth = window.innerWidth;
  let closest = null;
  let distance = Infinity;
  for (const host of storyHosts) {
    const rect = host.element.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= viewportHeight || rect.right <= 0 || rect.left >= viewportWidth || !rect.width || !rect.height) continue;
    const hostDistance = Math.abs(rect.top + rect.height / 2 - viewportHeight / 2);
    if (hostDistance < distance) { closest = { host, rect }; distance = hostDistance; }
  }

  state.storyVisible = Boolean(closest) && !document.hidden;
  if (!state.storyVisible) {
    clearStoryReady();
    storyTarget = null;
    storyRenderedTarget = null;
    storyScene?.setMotionPaused(true);
    storyMotionToggle.hidden = true;
    return;
  }

  const { host, rect } = closest;
  positionStoryControl(rect);
  if (state.storySceneError) {
    clearStoryReady();
    storyMotionToggle.hidden = true;
    return;
  }
  const id = host.id || state.selected;
  const targetChanged = storyTarget !== host || state.storyProduct !== id;
  if (targetChanged) {
    clearStoryReady();
    storyTarget = host;
    state.storyProduct = id;
    state.storyComposition = host.composition;
    if (storyCanvas) host.element.append(storyCanvas);
    if (storyScene) {
      try {
        storyScene.setComposition(host.composition);
        storyScene.select(id);
      } catch (error) { failStoryScene(error); return; }
    }
  }
  state.storyProgress = Math.min(1, Math.max(0, (viewportHeight - rect.top) / (viewportHeight + rect.height)));

  if (!storyScene && !storyLoading && !state.storySceneError) {
    startStoryScene(sceneGeneration);
  }
  if (!storyScene) return;
  try {
    storyScene.setStoryProgress(state.storyProgress);
    storyScene.setMotionPaused(state.userPaused || reducedMotion.matches);
  } catch (error) { failStoryScene(error); return; }
  if (state.storySceneReady && storyRenderedTarget !== host) {
    if (storyRevealFrame) cancelAnimationFrame(storyRevealFrame);
    storyRevealFrame = requestAnimationFrame(() => {
      storyRevealFrame = 0;
      if (destroyed || !state.storyVisible || storyTarget !== host || !state.storySceneReady) return;
      clearStoryReady();
      host.element.classList.add('story-scene-ready');
      storyRenderedTarget = host;
      positionStoryControl(host.element.getBoundingClientRect());
    });
  }
}

async function startStoryScene(generation) {
  if (!storyFactory || !storyTarget || storyLoading || destroyed) return;
  storyLoading = true;
  if (!storyCanvas) {
    storyCanvas = document.createElement('canvas');
    storyCanvas.id = 'story-product-canvas';
    storyCanvas.className = 'story-product-canvas';
    storyCanvas.setAttribute('aria-hidden', 'true');
  }
  storyTarget.element.append(storyCanvas);
  try {
    const controller = await storyFactory({
      canvas: storyCanvas,
      composition: storyTarget.composition,
      onReady: () => {
        if (destroyed || generation !== sceneGeneration) return;
        state.storySceneReady = true;
        scheduleStoryUpdate();
      },
      onError: error => {
        if (destroyed || generation !== sceneGeneration) return;
        failStoryScene(error);
      },
    });
    if (destroyed || generation !== sceneGeneration) { controller?.destroy(); return; }
    if (state.storySceneError) { controller?.destroy(); return; }
    storyScene = controller;
    storyLoading = false;
    storyTarget = null;
    scheduleStoryUpdate();
  } catch (error) {
    if (destroyed || generation !== sceneGeneration) return;
    failStoryScene(error);
  }
}

function startStoryTracking(factory) {
  storyFactory = factory;
  storyObserver?.disconnect();
  if ('IntersectionObserver' in window) {
    storyObserver = new IntersectionObserver(scheduleStoryUpdate, { threshold: [0, 0.1, 0.5, 1] });
    storyHosts.forEach(host => storyObserver.observe(host.element));
  }
  window.addEventListener('scroll', scheduleStoryUpdate, { passive: true });
  window.addEventListener('resize', scheduleStoryUpdate, { passive: true });
  document.addEventListener('visibilitychange', scheduleStoryUpdate);
  scheduleStoryUpdate();
}

async function startScene() {
  const generation = ++sceneGeneration;
  try {
    const { createProductScene } = await import('./scene.js');
    if (destroyed || generation !== sceneGeneration) return;
    const controller = await createProductScene({
      canvas,
      onReady: () => {
        if (destroyed || generation !== sceneGeneration) return;
        state.sceneReady = true;
        root.classList.add('scene-ready');
      },
      onError: error => {
        if (destroyed || generation !== sceneGeneration) return;
        state.sceneError = error?.message || String(error || 'Product scene is unavailable');
        state.sceneReady = false;
        root.classList.remove('scene-ready');
      },
    });
    if (destroyed || generation !== sceneGeneration) { controller?.destroy(); return; }
    scene = controller;
    scene?.select(state.selected);
    startStoryTracking(createProductScene);
    updateMotion();
  } catch (error) {
    if (destroyed || generation !== sceneGeneration) return;
    state.sceneError = error?.message || String(error);
    state.sceneReady = false;
    root.classList.remove('scene-ready');
    console.warn('The product scene is unavailable; the product images remain available.', error);
  }
}

function destroy() {
  destroyed = true;
  sceneGeneration += 1;
  scene?.destroy();
  scene = null;
  storyScene?.destroy();
  storyScene = null;
  storyObserver?.disconnect();
  storyObserver = null;
  if (storyFrame) cancelAnimationFrame(storyFrame);
  if (storyRevealFrame) cancelAnimationFrame(storyRevealFrame);
  storyFrame = 0;
  storyRevealFrame = 0;
  storyCanvas?.remove();
  storyMotionToggle.hidden = true;
  storyCanvas = null;
  storyTarget = null;
  storyRenderedTarget = null;
  storyFactory = null;
  storyLoading = false;
  state.storySceneReady = false;
  state.storySceneError = null;
  state.storyVisible = false;
  state.storyProduct = null;
  state.storyComposition = null;
  clearStoryReady();
  window.removeEventListener('scroll', scheduleStoryUpdate);
  window.removeEventListener('resize', scheduleStoryUpdate);
  document.removeEventListener('visibilitychange', scheduleStoryUpdate);
  state.sceneReady = false;
  root.classList.remove('scene-ready');
  reducedMotion.removeEventListener('change', updateMotion);
}
window.addEventListener('pagehide', destroy);
window.addEventListener('pageshow', event => { if (event.persisted) { destroyed = false; reducedMotion.addEventListener('change', updateMotion); startScene(); } });
startScene();
