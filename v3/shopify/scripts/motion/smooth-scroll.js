import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function initializeSmoothScroll() {
  const root = document.documentElement;
  const scroll = new Lenis({
    autoRaf: false,
    smoothWheel: true,
    syncTouch: false,
    lerp: 0.18,
    wheelMultiplier: 1,
    anchors: false,
    prevent: node => node.matches("dialog, [data-lenis-prevent], input, select, textarea"),
  });
  let wheelTime = 0;
  let deferredMs = 0;
  const tick = (_time, elapsedMs) => {
    // Keep the per-frame limit after a slow paint, but let subsequent frames
    // recover elapsed time. Never carry idle or background time into a wheel gesture.
    const moving = scroll.isScrolling === "smooth" && !document.hidden;
    const pending = elapsedMs + (moving ? deferredMs : 0);
    const step = Math.min(pending, 1000 / 30);
    deferredMs = moving ? Math.min(pending - step, 200) : 0;
    wheelTime += step;
    scroll.raf(wheelTime);
  };
  scroll.on("scroll", ScrollTrigger.update);
  gsap.ticker.lagSmoothing(0);
  gsap.ticker.add(tick);
  const resize = () => scroll.resize();
  ScrollTrigger.addEventListener("refresh", resize);
  const lock = () => {
    if (document.hidden || ["hidden", "clip"].includes(root.style.overflow)) scroll.stop();
    else scroll.start();
  };
  const observer = new MutationObserver(lock);
  observer.observe(root, { attributes: true, attributeFilter: ["style"] });
  const events = new AbortController();
  const options = { signal: events.signal };
  document.addEventListener("visibilitychange", lock, options);
  document.addEventListener("keydown", event => {
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " ", "Escape"].includes(event.key)) scroll.reset();
  }, { ...options, capture: true });
  document.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    if (link?.hash && link.origin === location.origin && link.pathname === location.pathname) scroll.reset();
  }, { ...options, capture: true });
  window.addEventListener("hashchange", () => scroll.reset(), options);
  lock();
  return () => {
    events.abort();
    observer.disconnect();
    ScrollTrigger.removeEventListener("refresh", resize);
    gsap.ticker.remove(tick);
    scroll.destroy();
  };
}
