import { gsap } from "gsap";

const DESKTOP_HERO_DISTANCE = 2040;

export function initializeFullPageMotion({ header }) {
  const story = document.querySelector(".hero-story");
  const scene = story.querySelector(".hero-scene");
  const opening = story.querySelector(".hero-opening");
  const shopLink = story.querySelector(".hero-scroll");
  const flavour = story.querySelector(".hero-flavour");
  document.body.classList.add("has-hero-motion");
  // Preserve the CSS centring on both axes, even at fractional viewport sizes.
  // Otherwise GSAP can read the vertical offset as pixels and tween it to zero.
  gsap.set(story.querySelector(".hero-product"), { xPercent: -50, yPercent: -50, x: 0, y: 0 });
  gsap.set(flavour, { autoAlpha: 0 });
  flavour.inert = true;
  flavour.setAttribute("aria-hidden", "true");
  const timeline = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: story,
      start: () => `top top+=${header.offsetHeight}`,
      end: `+=${DESKTOP_HERO_DISTANCE}`,
      pin: scene.parentElement,
      refreshPriority: 10,
      scrub: true,
      invalidateOnRefresh: true,
      onRefresh: self => {
        story.dataset.scrollStart = String(self.start);
        story.dataset.scrollEnd = String(self.end);
        story.dataset.scrollDistance = String(self.end - self.start);
      },
      onUpdate: self => {
        story.dataset.heroProgress = self.progress.toFixed(3);
        const hideOpening = self.progress > 0.32;
        const hideFlavour = self.progress < 0.61;
        if (opening.inert !== hideOpening) {
          opening.inert = shopLink.inert = hideOpening;
          opening.setAttribute("aria-hidden", String(hideOpening));
        }
        if (flavour.inert !== hideFlavour) {
          flavour.inert = hideFlavour;
          flavour.setAttribute("aria-hidden", String(hideFlavour));
        }
      },
    },
  });
  timeline
    .to(".hero-product", { x: () => -scene.clientWidth * 0.43, rotation: -7, scale: 0.79, ease: "sine.inOut", duration: 0.45 }, 0.06)
    .fromTo(".hero-cocoa", { opacity: 0, xPercent: -10, scale: 1.12 },
      { opacity: 1, xPercent: 0, scale: 1, ease: "power2.out", duration: 0.54 }, 0.28)
    .to(".hero-foil", { scale: 1.1, xPercent: -4, duration: 1 }, 0)
    .to(".hero-stream", { xPercent: -6, yPercent: 7, rotation: -7, ease: "sine.inOut", duration: 0.8 }, 0.05)
    .to([opening, shopLink], { autoAlpha: 0, x: -45, y: 0, ease: "sine.inOut", duration: 0.2 }, 0.15)
    .to(".hero-light", { opacity: 0.7, duration: 0.08 }, 0.49)
    .fromTo(".hero-light", { xPercent: -120 }, { xPercent: 120, duration: 0.27 }, 0.49)
    .to(".hero-light", { opacity: 0, duration: 0.08 }, 0.76)
    .fromTo(flavour, { x: 0 }, { x: 0, autoAlpha: 1, ease: "sine.inOut", duration: 0.18 }, 0.45)
    .fromTo(".hero-bottom i", { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
  return () => {
    document.body.classList.remove("has-hero-motion");
    for (const key of ["scrollStart", "scrollEnd", "scrollDistance", "heroProgress"]) delete story.dataset[key];
    for (const el of [opening, shopLink, flavour]) {
      el.inert = false;
      el.removeAttribute("aria-hidden");
    }
  };
}
