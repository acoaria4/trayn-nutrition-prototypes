// The page never scrolls. Wheel, touch, keys, links and the dial all move one unwrapped number, `pos`:
// 1 is one stop, N stops make a lap, and it may run on for ever in either direction.
// A critically damped spring follows the goal, so scrubbing, settling and travelling share one motion.
// A finger moving across the screen is handed to `turn`, which turns what is in view.
export function createScroll({ stops, element, busy = () => false, turn = null }) {
  const N = stops, wrap = (v) => ((v % N) + N) % N;
  let pos = 0, goal = 0, vel = 0, stiff = 9, want = 9, idle = 1e9, settled = true, dir = 1, held = false;
  // Wherever the visitor stops, the nearest composed view comes to rest. A clear push goes on to the next one.
  const settle = () => { goal = dir > 0 ? Math.ceil(goal - 0.09) : Math.floor(goal + 0.09); want = 3.6; settled = true; };
  const push = (d) => { if (settled && Math.abs(goal - pos) < 1.05) goal = pos; settled = false; goal += d; if (d) dir = Math.sign(d); want = 9; idle = 0; };
  const go = (to) => { goal = to; settled = true; want = Math.abs(to - pos) > 1.2 ? 2.3 : 3.6; };
  const step = (d) => go(Math.round(settled ? goal : pos) + d);
  // The short way round.
  const visit = (i) => { const d = wrap(i - pos + N / 2) - N / 2; go(Math.round(pos + d)); };

  const roomy = (el, dy) => { for (el = el?.closest?.('[data-scroll]'); el; el = el.parentElement?.closest('[data-scroll]')) if (el.scrollHeight > el.clientHeight + 1 && (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0)) return true; return false; };
  addEventListener('wheel', (e) => {
    if (busy() || e.ctrlKey) return; if (roomy(e.target, e.deltaY)) return; e.preventDefault();
    const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1);
    push(Math.max(-0.45, Math.min(0.45, d / 780)));
  }, { passive: false });

  let ty = 0, tx = 0, tt = 0, speed = 0, axis = 0, inner = null;
  element.addEventListener('touchstart', (e) => { if (e.touches.length > 1) { axis = -1; return; } if (axis === 2) turn.end(0); ty = e.touches[0].clientY; tx = e.touches[0].clientX; tt = e.timeStamp; speed = 0; axis = held || e.target.closest('.dial') ? -1 : 0; inner = e.target; }, { passive: true });
  element.addEventListener('touchmove', (e) => {
    if (axis < 0 || busy() || e.touches.length > 1) return; const y = e.touches[0].clientY, dy = ty - y;
    const x = e.touches[0].clientX, dx = x - tx;
    if (axis === 2) { if (e.cancelable) e.preventDefault(); const d = dx / innerWidth, dt = Math.max(1, e.timeStamp - tt); speed = speed * 0.6 + (d / dt) * 0.4; turn.move(d); tx = x; tt = e.timeStamp; return; }
    if (!axis) {
      if (Math.abs(dy) < 7 && Math.abs(dx) < 9) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.3) { axis = turn ? 2 : -1; if (turn) turn.start(inner); tx = x; tt = e.timeStamp; return; }
      if (roomy(inner, dy)) { axis = -1; return; } axis = 1; ty = y; tt = e.timeStamp; return;
    }
    if (e.cancelable) e.preventDefault();
    const d = dy / (innerHeight * 0.62), dt = Math.max(1, e.timeStamp - tt); speed = speed * 0.6 + (d / dt) * 0.4; push(d); idle = -1e9; ty = y; tt = e.timeStamp;
  }, { passive: false });
  const lift = (e) => { if (axis === 2) turn.end(e.timeStamp - tt < 90 ? speed : 0); if (axis === 1) { if (e.timeStamp - tt < 90) goal += Math.max(-0.7, Math.min(0.7, speed * 210)); settle(); } axis = 0; };
  element.addEventListener('touchend', lift); element.addEventListener('touchcancel', lift);

  addEventListener('keydown', (e) => {
    if (busy() || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, [role=tab]')) return;
    const press = e.target.closest?.('a, button'), k = e.key;
    if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !press && !e.shiftKey)) step(1);
    else if (k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && !press)) step(-1);
    else if (k === 'Home') visit(0); else if (k === 'End') visit(N - 1); else return;
    e.preventDefault();
  });

  return {
    N, wrap, visit, step, get pos() { return pos; }, get moving() { return Math.abs(goal - pos) > 0.002 || Math.abs(vel) > 0.004; },
    jump(v) { pos = goal = v; vel = 0; settled = true; },
    // Wait here, but remember where the visitor was going.
    pin(v) { pos = v; vel = 0; },
    // The dial takes hold, drags, and lets go.
    hold() { held = true; goal = pos; settled = false; }, drag(d) { push(d); idle = -1e9; }, release() { held = false; goal = Math.round(goal); want = 3.6; settled = true; },
    tick(dt) {
      idle += dt; if (!settled && idle > 0.17) settle();
      stiff += (want - stiff) * (1 - Math.exp(-dt * 8));
      const x = pos - goal, k = Math.exp(-stiff * dt), c = vel + stiff * x; pos = goal + (x + c * dt) * k; vel = (vel - stiff * c * dt) * k;
      if (Math.abs(pos - goal) < 0.0003 && Math.abs(vel) < 0.001) { pos = goal; vel = 0; }
      // Keep the numbers small on a very long visit.
      if (Math.abs(pos) > N * 40) { const s = Math.round(pos / N) * N; pos -= s; goal -= s; }
      return pos;
    },
  };
}
