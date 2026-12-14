import './commerce.js';
import './product-gallery.js';
import { initializeInteractions } from './motion/interactions.js';
import { requestMotionRefresh, setMotionRefresh } from './motion/refresh.js';

const motionSrc = document.currentScript.dataset.motionSrc;
const desktop = matchMedia('(min-width: 900px) and (pointer: fine)');
const motionOff = new URLSearchParams(location.search).get('motion') === 'off' || window.Shopify?.designMode;
const header=document.querySelector('.study-header');
if(header) {
 let height;
 const measure=()=>{const next=header.offsetHeight;if(next===height)return;height=next;document.documentElement.style.setProperty('--header-height',`${next}px`);requestMotionRefresh();};
 new ResizeObserver(measure).observe(header);measure();
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

initializeInteractions();
let motionModule;
let activeMotion;
let suspended = false;
const enabled = () => desktop.matches && !reduced.matches && !motionOff && !suspended;
const restoreAnchor = () => {
  if (!location.hash) return;
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  activeMotion?.refreshNow();
  document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' });
};

async function syncMotion() {
  document.documentElement.classList.toggle('native-storefront', !desktop.matches);
  document.documentElement.classList.toggle('native-motion-off', Boolean(motionOff));
  if (!enabled()) {
    setMotionRefresh(undefined);
    activeMotion?.destroy();
    activeMotion = undefined;
    return;
  }
  if (activeMotion || !motionSrc) return;
  let module;
  try {
    motionModule ??= import(motionSrc);
    module = await motionModule;
  } catch (error) {
    motionModule = undefined;
    console.warn('Desktop motion could not load.', error);
    return;
  }
  if (!enabled() || activeMotion) return;
  activeMotion = module.startDesktopMotion(header);
  setMotionRefresh(activeMotion.requestRefresh);
  if (location.hash) restoreAnchor();
  else requestMotionRefresh();
}

desktop.addEventListener('change', syncMotion);
reduced.addEventListener('change', syncMotion);
window.addEventListener('pagehide', () => { suspended = true; syncMotion(); });
window.addEventListener('pageshow', event => { if (event.persisted) { suspended = false; syncMotion(); } });
window.addEventListener('hashchange', restoreAnchor);
document.fonts.ready.then(() => { if (location.hash) restoreAnchor(); else requestMotionRefresh(); });
document.addEventListener('shopify:section:load', () => { initializeInteractions(); requestMotionRefresh(); });
syncMotion();
