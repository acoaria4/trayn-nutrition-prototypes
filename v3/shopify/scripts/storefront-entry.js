import './commerce.js';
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
document.querySelectorAll('[data-study-back]').forEach(image=>image.hidden=false);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('[data-study-view]').forEach(link=>link.addEventListener('click',event=> {
 if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey) return;
 event.preventDefault();const back=link.dataset.studyView==='back';
 document.body.classList.toggle('is-instant',reduced.matches||event.detail===0);
 document.body.dataset.packView=back?'back':'front';
 document.querySelectorAll('[data-study-front]').forEach(image=>image.setAttribute('aria-hidden',String(back)));
 document.querySelectorAll('[data-study-back]').forEach(image=>image.setAttribute('aria-hidden',String(!back)));
 document.querySelectorAll('[data-study-view]').forEach(control=>control.setAttribute('aria-current',String(control===link)));
 document.querySelectorAll('[data-study-inspect]').forEach(control=>control.href=link.href);
}));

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
