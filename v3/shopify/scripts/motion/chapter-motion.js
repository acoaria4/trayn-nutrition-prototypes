import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function initializeChapterMotion({ header }) {
  const poster = document.querySelector(".mindset-poster");
  const chapter = poster.parentElement;
  const art = document.querySelector(".packaging-art");
  const packaging = document.querySelector(".chapter-packaging");
  const usableHeight = () => innerHeight - header.offsetHeight;
  const posterOffset = () => {
    // Keep the invitation to inspect the label in view while the type settles.
    const centered = Math.max(16, (usableHeight() - chapter.offsetHeight) / 2);
    return Math.round(header.offsetHeight + centered);
  };
  const hold = ScrollTrigger.create({
    trigger: chapter,
    start: () => `top top+=${posterOffset()}`,
    end: "+=320",
    pin: chapter,
    pinSpacing: true,
    refreshPriority: 5,
    invalidateOnRefresh: true,
  });
  const entryDistance = () => Math.round(Math.min(200, usableHeight() * 0.3));
  // The headline is centered. Its untransformed left inset is also the
  // right-hand clearance for the full stop, even mid-scroll on resize.
  const firstWord = poster.querySelector(".mindset-get");
  const travel = () => Math.min(280, Math.max(0, firstWord.offsetLeft) * 0.55);
  const type = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: chapter,
      start: () => hold.start - entryDistance(),
      end: () => hold.end,
      refreshPriority: 4,
      onRefresh: (self) => {
        poster.dataset.motionStart = String(self.start);
        poster.dataset.motionEnd = String(self.end);
        poster.dataset.holdStart = String(hold.start);
        poster.dataset.holdEnd = String(hold.end);
      },
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        poster.dataset.motionProgress = self.progress.toFixed(3);
        poster.querySelectorAll(".mindset-word").forEach(word => {
          word.dataset.motionProgress = self.progress.toFixed(3);
        });
      },
    },
  });
  type
    .fromTo(".mindset-get",
      { x: () => -travel() },
      { x: 0, duration: 1 }, 0,
    )
    .fromTo(".mindset-built",
      { x: travel },
      { x: 0, duration: 1 }, 0,
    );
  const brand = chapter.querySelector(".mindset-brand");
  if (brand && CSS.supports("mask-image", 'url("trayn-logo-256.webp")')) {
    type
      .fromTo(brand, { autoAlpha: 0, x: 0, y: 8 },
        { autoAlpha: 0.16, x: 0, y: 0, duration: 0.18 }, 0.56)
      .to(brand, { autoAlpha: 0, duration: 0.12 }, 0.88);
  }

  const reveal = gsap.fromTo(
    ".packaging-reveal",
    { scale: 3.2 },
    {
      scale: 1,
      ease: "none",
      scrollTrigger: {
        trigger: art,
        start: "top 95%",
        end: () => `top top+=${header.offsetHeight + 40}`,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          art.dataset.revealProgress = self.progress.toFixed(3);
        },
      },
    },
  );
  // Give an inspection decision priority over decorative scroll motion.
  // No layout or scroll position changes: only the existing zoom settles.
  const settle = (event) => {
    if (!event.target.closest("[data-study-view], [data-study-inspect], [data-study-read]"))
      return;
    reveal.progress(1);
    reveal.scrollTrigger.disable(false);
    art.dataset.revealProgress = "1";
  };
  packaging.addEventListener("focusin", settle);
  packaging.addEventListener("pointerdown", settle);
  return () => {
    packaging.removeEventListener("focusin", settle);
    packaging.removeEventListener("pointerdown", settle);
    poster.removeAttribute("data-motion-progress");
    ["motionStart", "motionEnd", "holdStart", "holdEnd"].forEach(key => delete poster.dataset[key]);
    poster.querySelectorAll(".mindset-word").forEach(word => word.removeAttribute("data-motion-progress"));
    art.removeAttribute("data-reveal-progress");
  };
}
