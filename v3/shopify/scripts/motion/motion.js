import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
const DESKTOP_HERO_DISTANCE = 2040;
const motionOff = new URLSearchParams(location.search).get("motion") === "off";

export function initializeFullPageMotion({ header }) {
  const story = document.querySelector(".hero-story");
  const scene = story.querySelector(".hero-scene");
  const opening = story.querySelector(".hero-opening");
  const shopLink = story.querySelector(".hero-scroll");
  const flavour = story.querySelector(".hero-flavour");
  let media;
  const restore = () => {
    document.body.classList.remove("has-hero-motion");
    story.classList.remove("is-hero-active");
    [opening, shopLink, flavour].forEach((el) => {
      el.inert = false;
      el.removeAttribute("aria-hidden");
    });
  };
  const setup = () => {
    media?.revert();
    restore();
    media = gsap.matchMedia();
    media.add(
      {
        motion: "(prefers-reduced-motion: no-preference)",
        room: "(min-height: 520px), (max-width: 899px) and (orientation: portrait)",
        desktop: "(min-width: 900px)",
      },
      (context) => {
        if (!context.conditions.motion || motionOff) return;
        const desktop = context.conditions.desktop;
        if (context.conditions.room) {
          document.body.classList.add("has-hero-motion");
          gsap.set(flavour, { autoAlpha: 0 });
          flavour.inert = true;
          flavour.setAttribute("aria-hidden", "true");
          const timeline = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: story,
              start: () => `top top+=${header.offsetHeight}`,
              end: () => `+=${desktop ? DESKTOP_HERO_DISTANCE : story.offsetHeight - scene.offsetHeight}`,
              pin: desktop ? scene.parentElement : false,
              refreshPriority: 10,
              scrub: true,
              invalidateOnRefresh: true,
              onToggle: (self) => {
                if (!desktop) story.classList.toggle("is-hero-active", self.isActive);
              },
              onRefresh: (self) => {
                story.dataset.scrollStart = String(self.start);
                story.dataset.scrollEnd = String(self.end);
                story.dataset.scrollDistance = String(self.end - self.start);
              },
              onUpdate: (self) => {
                story.dataset.heroProgress = self.progress.toFixed(3);
                const hideOpening = self.progress > (desktop ? 0.32 : 0.26);
                const hideFlavour = self.progress < (desktop ? 0.61 : 0.65);
                if (opening.inert !== hideOpening) {
                  opening.inert = hideOpening;
                  shopLink.inert = hideOpening;
                  opening.setAttribute("aria-hidden", String(hideOpening));
                }
                if (flavour.inert !== hideFlavour) {
                  flavour.inert = hideFlavour;
                  flavour.setAttribute("aria-hidden", String(hideFlavour));
                }
              },
            },
          });
          const product = story.querySelector(".hero-product");
          if (desktop) {
            timeline.to(product, {
              x: () => -scene.clientWidth * 0.48,
              y: 0,
              rotation: -7,
              scale: 0.96,
              ease: "sine.inOut",
              duration: 0.45,
            }, 0.06);
          } else {
            // Lift the front label into a close-up, then leave room for the flavour copy.
            timeline
              .to(product, {
                x: () => -scene.clientWidth * 0.06,
                y: () => -product.offsetHeight * 0.30,
                rotation: 0,
                scale: 1.23,
                duration: 0.40,
                ease: "sine.inOut",
              }, 0)
              .to(product, {
                x: () => -scene.clientWidth * 0.14,
                y: () => product.offsetHeight * 0.035,
                rotation: -6,
                scale: 0.88,
                duration: 0.47,
                ease: "sine.inOut",
              }, 0.40);
          }
          timeline
            .to(".hero-foil", { scale: 1.1, xPercent: -4, duration: 1 }, 0)
            .to(
              ".hero-stream",
              {
                xPercent: desktop ? -24 : -6,
                yPercent: 18,
                ...(desktop ? {} : {
                  y: () => scene.clientHeight * 0.27 - scene.querySelector(".hero-stream").clientHeight * 0.18,
                }),
                rotation: -6,
                ease: "sine.inOut",
                duration: 0.8,
              },
              0.05,
            )
            .to(
              [opening, shopLink],
              { autoAlpha: 0, x: desktop ? -45 : 0, y: desktop ? 0 : -20, ease: "sine.inOut", duration: 0.2 },
              desktop ? 0.15 : 0.09,
            )
            // Light arrives after the first movement; no idle spotlight on load.
            .to(".hero-light", { opacity: 0.7, duration: 0.08 }, 0.49)
            .fromTo(
              ".hero-light",
              { xPercent: -120 },
              { xPercent: 120, duration: 0.27 },
              0.49,
            )
            .to(".hero-light", { opacity: 0, duration: 0.08 }, 0.76)
            .fromTo(flavour,
              { x: desktop ? 0 : 18 },
              { x: 0, autoAlpha: 1, ease: "sine.inOut", duration: desktop ? 0.18 : 0.26 },
              desktop ? 0.45 : 0.46,
            )
            .fromTo(
              ".hero-bottom i",
              { scaleX: 0 },
              { scaleX: 1, duration: 1 },
              0,
            );

        }
        return restore;
      },
    );
  };
  setup();
  window.addEventListener("pagehide", () => {
    media?.revert();
    restore();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) setup();
  });
}
