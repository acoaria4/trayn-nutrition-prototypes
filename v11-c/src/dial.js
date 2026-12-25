// The scroll control. The ring holds still and the stops roll through it on an endless drum, because the
// page is a loop. The red arc is the lap: it closes as you come round, then opens again from its tail.
// Drag it to scrub, press a stop to go there. On an upright phone the drum lies along the bottom edge.
import { clamp01, ss } from './glsl.js';

export function createDial(nav, scroll) {
  const items = [...nav.querySelectorAll('a')], arc = nav.querySelector('.arc'), N = items.length;
  const flat = matchMedia('(max-aspect-ratio: 95/100)');
  let gap = 34, now = -1, start = null, turned = 0;
  const size = () => { gap = items[0]?.[flat.matches ? 'offsetWidth' : 'offsetHeight'] || 34; }; size(); addEventListener('resize', size);
  nav.addEventListener('pointerdown', (e) => { if (e.button) return; start = { y: flat.matches ? e.clientX : e.clientY, id: e.pointerId, moved: false }; turned = 0; });
  nav.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return; const at = flat.matches ? e.clientX : e.clientY, d = start.y - at;
    if (!start.moved) { if (Math.abs(d) < 5) return; start.moved = true; start.y = at; nav.setPointerCapture(e.pointerId); nav.classList.add('held'); scroll.hold(); return; }
    // The drum follows the hand: pull it up and the next stop comes in.
    scroll.drag(d / gap); start.y = at; turned = 1;
  });
  const end = (e) => { if (!start || e.pointerId !== start.id) return; if (start.moved) { scroll.release(); nav.classList.remove('held'); } start = null; };
  nav.addEventListener('pointerup', end); nav.addEventListener('pointercancel', end);
  nav.addEventListener('dragstart', (e) => e.preventDefault());
  nav.addEventListener('click', (e) => { if (turned) { e.preventDefault(); e.stopPropagation(); turned = 0; } }, true);
  return (pos) => {
    const at = scroll.wrap(pos), near = Math.round(at) % N;
    items.forEach((el, i) => {
      const d = scroll.wrap(i - at + N / 2) - N / 2, a = Math.abs(d), hit = 1 - ss(0, 0.5, a);
      // On the drum: spacing closes and dots shrink towards the far side.
      const s = (Math.sin(d * 0.36) / 0.36 * gap).toFixed(2); el.style.transform = flat.matches ? `translate3d(${s}px,0,0)` : `translate3d(0,${s}px,0)`;
      el.style.setProperty('--hit', hit.toFixed(3)); el.style.setProperty('--fade', (1 - (flat.matches ? ss(2.05, 2.7, a) : ss(2.1, 3.45, a))).toFixed(3));
    });
    const lap = at / N, tail = clamp01(at - (N - 1)), len = lap * (1 - tail); // the tail runs in on the last leg
    arc.style.strokeDasharray = `${(len * 100).toFixed(2)} 100`; arc.style.strokeDashoffset = (-tail * lap * 100).toFixed(2);
    arc.style.opacity = len < 0.004 ? 0 : 1;
    if (near !== now) { now = near; items.forEach((el, i) => (i === near ? el.setAttribute('aria-current', 'step') : el.removeAttribute('aria-current'))); }
  };
}
