import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { initializeFullPageMotion } from "./motion/motion.js";
import { initializeChapterMotion } from "./motion/chapter-motion.js";
import { initializeLowerMotion } from "./motion/lower-motion.js";
import { initializeSmoothScroll } from "./motion/smooth-scroll.js";
import { initializeFlavourMotion } from "./motion/flavour-motion.js";

gsap.registerPlugin(ScrollTrigger);
let disabled = false;

export function startDesktopMotion(header) {
  if (disabled) ScrollTrigger.enable();
  disabled = false;
  const heroMedia = gsap.matchMedia();
  if (header && document.querySelector(".hero-story")) {
    heroMedia.add("(min-height: 520px)", () => initializeFullPageMotion({ header }));
  }
  const chapters = gsap.context(context => {
    if (!header) return;
    if (document.querySelector(".mindset-poster") && document.querySelector(".packaging-art")) {
      context.add(() => initializeChapterMotion({ header }));
    }
    if (document.querySelector(".product-section") && document.querySelector(".contact-email")) {
      context.add(() => initializeLowerMotion({ header }));
    }
    context.add(initializeFlavourMotion);
  });
  const stopSmoothScroll = initializeSmoothScroll();
  let pending;
  ScrollTrigger.sort();
  return {
    refreshNow() { ScrollTrigger.refresh(); },
    requestRefresh() {
      if (pending) return;
      pending = requestAnimationFrame(() => { pending = undefined; ScrollTrigger.refresh(true); });
    },
    destroy() {
      cancelAnimationFrame(pending);
      stopSmoothScroll();
      heroMedia.revert();
      chapters.revert();
      ScrollTrigger.disable();
      gsap.ticker.sleep();
      disabled = true;
    },
  };
}
