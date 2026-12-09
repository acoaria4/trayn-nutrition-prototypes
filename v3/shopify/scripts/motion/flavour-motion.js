import { gsap } from "gsap";

export function initializeFlavourMotion() {
  const section = document.querySelector(".purchase-section--flavour");
  const stage = section?.querySelector(".purchase-art-stage");
  if (!stage) return;
  gsap.fromTo(stage, { y: 18 }, {
    y: -18,
    ease: "none",
    scrollTrigger: {
      trigger: section,
      start: "top bottom",
      end: "bottom top",
      scrub: true,
      onToggle: self => { stage.style.willChange = self.isActive ? "transform" : ""; },
    },
  });
  return () => { stage.style.willChange = ""; };
}
