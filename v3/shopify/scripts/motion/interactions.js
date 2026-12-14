import { requestMotionRefresh } from "./refresh.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const motionOff = new URLSearchParams(location.search).get("motion") === "off";
const ease = "cubic-bezier(0.23, 1, 0.32, 1)";
const modified = (event) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

function navigation() {
  const menu = document.querySelector(".site-menu");
  if (!menu || menu.dataset.bound) return;
  menu.dataset.bound = "true";
  menu.querySelectorAll("a").forEach((link) =>
    link.addEventListener("click", () => {
      menu.open = false;
    }),
  );
  menu.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!menu.contains(event.target)) menu.open = false;
  });
  const links = [...document.querySelectorAll(".desktop-navigation a")];
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      links.forEach((link) => {
        if (link.hash === `#${visible.target.id}`)
          link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    },
    { rootMargin: "-15% 0px -45% 0px", threshold: [0, 0.2, 0.5] },
  );
  links.forEach((link) => {
    if (!link.hash || link.pathname !== location.pathname) return;
    const target = document.getElementById(link.hash.slice(1));
    if (target) observer.observe(target);
  });
}

function tabs() {
  const root = document.querySelector("[data-label-tabs]");
  if (!root || root.dataset.bound) return;
  root.dataset.bound = "true";
  const list = root.querySelector(".label-tabs");
  const links = [...root.querySelectorAll("[data-label-tab]")];
  const panels = [...root.querySelectorAll("[data-label-panel]")];
  const indicator = root.querySelector(".tab-indicator");
  const basisControls = root.querySelector("[data-basis-controls]");
  root.dataset.nutritionBasis = "serving";
  basisControls.hidden = false;
  basisControls.addEventListener("change", (event) => {
    if (!event.target.matches('input[name="nutrition-basis"]')) return;
    root.dataset.nutritionBasis = event.target.value;
    requestMotionRefresh();
  });
  let selected = 0;
  const position = () => {
    const tab = links[selected];
    indicator.style.transform = `translateX(${tab.offsetLeft}px) scaleX(${tab.offsetWidth})`;
  };
  root.dataset.enhanced = "true";
  list.setAttribute("role", "tablist");
  links.forEach((link, index) => {
    link.id = `${panels[index].id}-tab`;
    link.setAttribute("role", "tab");
    link.setAttribute("aria-controls", panels[index].id);
    panels[index].setAttribute("role", "tabpanel");
    panels[index].setAttribute("aria-labelledby", link.id);
    panels[index].tabIndex = 0;
  });
  const activate = (index, instant = false) => {
    selected = index;
    root.classList.toggle("is-instant", instant || reduce.matches || motionOff);
    links.forEach((link, i) => {
      link.setAttribute("aria-selected", String(i === index));
      link.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    position();
    requestMotionRefresh();
  };
  links.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      if (modified(event)) return;
      event.preventDefault();
      activate(index, event.detail === 0);
    });
    link.addEventListener("keydown", (event) => {
      const target = {
        ArrowRight: (index + 1) % links.length,
        ArrowLeft: (index + links.length - 1) % links.length,
        Home: 0,
        End: links.length - 1,
      }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      activate(target, true);
      links[target].focus({ preventScroll: true });
    });
  });
  const hash = () => {
    const index = panels.findIndex((panel) => `#${panel.id}` === location.hash);
    if (index >= 0) activate(index, true);
  };
  activate(0, true);
  hash();
  // Unhide the panel before the browser follows the fragment, even when
  // the URL already says #label-nutrition and another tab has been chosen.
  document.querySelectorAll('#packaging a[href="#label-nutrition"]').forEach((link) =>
    link.addEventListener("click", (event) => {
      if (!modified(event)) activate(0, true);
    }),
  );
  window.addEventListener("hashchange", hash);
  new ResizeObserver(position).observe(list);
  document.fonts.ready.then(position);
}

function questions() {
  const rows = [...document.querySelectorAll(".faq-list details")];
  rows.forEach((details) => {
    if (details.dataset.bound) return;
    details.dataset.bound = "true";
    const summary = details.querySelector("summary");
    const answer = details.querySelector(".faq-answer");
    let animation;
    let desired = details.open;
    details.dataset.expanded = String(desired);
    const finish = () => {
      animation?.cancel();
      animation = undefined;
      details.open = desired;
      details.style.overflow = "";
      answer.inert = false;
      requestMotionRefresh();
    };
    summary.addEventListener("click", (event) => {
      const instant = event.detail === 0 || reduce.matches || motionOff;
      details.classList.toggle("is-instant", instant);
      if (instant) {
        if (animation) finish();
        return;
      }
      event.preventDefault();
      const from = details.getBoundingClientRect().height;
      if (!animation) desired = details.open;
      animation?.cancel();
      desired = !desired;
      details.dataset.expanded = String(desired);
      details.open = true;
      answer.inert = !desired;
      const to = desired
        ? details.getBoundingClientRect().height
        : summary.getBoundingClientRect().height + 1;
      details.style.overflow = "hidden";
      animation = details.animate(
        [{ height: `${from}px` }, { height: `${to}px` }],
        { duration: 200, easing: ease },
      );
      animation.onfinish = finish;
    });
    details.addEventListener("toggle", () => {
      if (!animation) {
        desired = details.open;
        details.dataset.expanded = String(desired);
        requestMotionRefresh();
      }
    });
    reduce.addEventListener("change", () => {
      if (reduce.matches && animation) finish();
    });
    window.addEventListener("pagehide", () => {
      if (animation) finish();
    });
  });
}

function packaging() {
  const pack = document.getElementById("packaging");
  if (!pack || pack.dataset.bound) return;
  const controls = [...pack.querySelectorAll("[data-study-view]")];
  const back = pack.querySelector('[data-study-view="back"]');
  const frontImage = pack.querySelector("[data-study-front]");
  const backImage = pack.querySelector("[data-study-back]");
  const inspect = pack.querySelector("[data-study-inspect]");
  if (!back || !frontImage || !backImage || !inspect) return;
  pack.dataset.bound = "true";
  const select = (link, instant) => {
    const showBack = link === back;
    document.body.classList.toggle("is-instant", instant || reduce.matches || motionOff);
    document.body.dataset.packView = link.dataset.studyView;
    frontImage.setAttribute("aria-hidden", String(showBack));
    backImage.setAttribute("aria-hidden", String(!showBack));
    controls.forEach((item) => item.setAttribute("aria-current", String(item === link)));
    inspect.href = link.href;
  };
  if (document.body.dataset.packView !== "back") select(back, true);
  frontImage.hidden = false;
  controls.forEach((link) => link.addEventListener("click", (event) => {
    if (modified(event)) return;
    event.preventDefault();
    select(link, event.detail === 0);
  }));
  // A fragment visit always shows the label, including repeated visits after
  // choosing Front. Keep ordinary fragment history and browser focus handling.
  const showLabel = () => {
    if (pack.isConnected && document.body.dataset.packView !== "back") select(back, true);
  };
  document.querySelectorAll('a[href="#packaging"]').forEach((link) =>
    link.addEventListener("click", (event) => {
      if (!modified(event)) showLabel();
    }),
  );
  window.addEventListener("hashchange", () => {
    if (location.hash === "#packaging") showLabel();
  });
}

function inspector() {
  const dialog = document.querySelector("#pack-inspector");
  if (!dialog || !document.querySelector('[data-study-view="front"]')) return;
  if (dialog.dataset.bound) return;
  dialog.dataset.bound = "true";
  const image = dialog.querySelector("[data-inspector-image]");
  const caption = dialog.querySelector("[data-inspector-caption]");
  const viewControls = [...dialog.querySelectorAll("[data-inspector-view]")];
  const zoom = dialog.querySelector(".zoom-toggle");
  const labelSource = dialog.querySelector("[data-inspector-label-image]");
  const views = {
    front: {
      src: document.querySelector('[data-study-view="front"]').href,
      alt: "TRAYN Belgian Chocolate 500 g front pack",
      caption: "Belgian Chocolate 500 g front pack.",
    },
    back: {
      src: document.querySelector('[data-study-view="back"]').href,
      alt: "TRAYN Belgian Chocolate 500 g back pack",
      caption:
        "Belgian Chocolate 500 g back pack. Open Back Label to read the product information.",
    },
    label: {
      src: labelSource.dataset.inspectorLabelImage,
      alt: "TRAYN Belgian Chocolate whey label with nutrition facts, ingredients, amino acids and directions",
      caption: "Choose a section to read it up close.",
    },
  };
  let opener;
  let oldOverflow;
  let scrollLocked = false;
  let entrance;
  const canvas = dialog.querySelector(".inspector-canvas");
  const regionButtons = [...dialog.querySelectorAll("[data-label-region]")];
  const marker = dialog.querySelector(".inspector-highlight");
  const position = dialog.querySelector(".inspector-position span");
  // Centre, top and reading width in the 2711 × 3600 label's own pixels.
  // Fit both amino acid tables together and all three direction illustrations.
  const regions = {
    nutrition: { x: 645, y: 1207, width: 862, wideX: 1110, wideY: 1145 },
    amino: { x: 1620, y: 1207, width: 1092, wideX: 1260, wideY: 1145 },
    directions: { x: 700, y: 2288, width: 1100, wideX: 1110, wideY: 2235 },
  };
  const rows = { energy: [1382, 1422], protein: [1422, 1470], carbohydrate: [1470, 1517] };
  let region = "nutrition";
  let row;
  const updatePosition = () => {
    if (!canvas.clientWidth || !dialog.matches('[data-view="label"].is-zoomed')) return;
    const left = Math.max(0, Math.min(canvas.scrollLeft, canvas.scrollWidth - canvas.clientWidth));
    position.style.width = `${100 * canvas.clientWidth / canvas.scrollWidth}%`;
    position.style.transform = `translateX(${100 * left / canvas.clientWidth}%)`;
  };
  const alignLabel = () => {
    if (!dialog.open || !dialog.matches('[data-view="label"].is-zoomed')) return;
    const target = regions[region];
    // A wide canvas can show all three tables without cutting through a column.
    const wide = canvas.clientWidth >= 730;
    const width = wide ? 2140 : target.width;
    const x = wide ? target.wideX : target.x;
    const y = wide ? target.wideY : target.y;
    dialog.style.setProperty("--label-scale", `${100 * 2711 / width}%`);
    const scale = image.clientWidth / 2711;
    const bounds = rows[row?.dataset.labelRow];
    marker.hidden = !bounds;
    if (bounds) {
      marker.style.left = `${222 * scale}px`;
      marker.style.top = `${bounds[0] * scale}px`;
      marker.style.width = `${846 * scale}px`;
      marker.style.height = `${(bounds[1] - bounds[0]) * scale}px`;
    }
    // In a short landscape viewport keep the selected row in view too.
    const top = Math.max(y * scale, bounds ? bounds[1] * scale + 6 - canvas.clientHeight : 0);
    canvas.scrollTo({ left: x * scale - canvas.clientWidth / 2, top, behavior: "instant" });
    updatePosition();
  };
  canvas.addEventListener("scroll", updatePosition, { passive: true });
  new ResizeObserver(alignLabel).observe(canvas);
  const setZoom = (expanded) => {
    dialog.classList.toggle("is-zoomed", expanded);
    zoom.setAttribute("aria-pressed", String(expanded));
    zoom.innerHTML = expanded
      ? 'Zoom Out <span aria-hidden="true">−</span>'
      : 'Zoom In <span aria-hidden="true">+</span>';
    const readLabel = expanded && dialog.dataset.view === "label";
    regionButtons.forEach(button => button.setAttribute("aria-pressed", String(
      readLabel && button.dataset.labelRegion === region,
    )));
    if (readLabel) {
      const title = row?.getAttribute("aria-label") || regionButtons.find(
        button => button.dataset.labelRegion === region,
      ).textContent;
      caption.textContent = `${title}. Swipe or scroll to pan.`;
      alignLabel();
    } else {
      caption.textContent = views[dialog.dataset.view].caption;
      marker.hidden = true;
      canvas.scrollTo({ left: 0, top: 0, behavior: "instant" });
    }
  };
  const select = (view, selectedRow) => {
    region = "nutrition";
    row = selectedRow;
    dialog.dataset.view = view;
    image.src = views[view].src;
    image.alt = views[view].alt;
    viewControls.forEach((control) =>
      control.setAttribute(
        "aria-pressed",
        String(control.dataset.inspectorView === view),
      ),
    );
    setZoom(view === "label" && dialog.open);
  };
  regionButtons.forEach(button => button.addEventListener("click", () => {
    region = button.dataset.labelRegion;
    row = undefined;
    setZoom(true);
  }));
  document.querySelectorAll("[data-study-inspect], [data-study-read], [data-label-row]").forEach((link) => {
    if (dialog.showModal) link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (modified(event) || !dialog.showModal) return;
      event.preventDefault();
      opener = link;
      select(link.hasAttribute("data-study-inspect") ? document.body.dataset.packView : "label",
        link.hasAttribute("data-label-row") ? link : undefined);
      entrance?.cancel();
      if (!dialog.open) {
        if (!scrollLocked) {
          oldOverflow = document.documentElement.style.overflow;
          document.documentElement.style.overflow = "hidden";
          scrollLocked = true;
        }
        dialog.showModal();
      }
      if (dialog.dataset.view === "label") setZoom(true);
      if (event.detail !== 0 && !reduce.matches && !motionOff)
        entrance = dialog.animate(
          [
            { opacity: 0, transform: "scale(0.97)" },
            { opacity: 1, transform: "scale(1)" },
          ],
          { duration: 200, easing: ease },
        );
    });
  });
  viewControls.forEach((control) =>
    control.addEventListener("click", () =>
      select(control.dataset.inspectorView),
    ),
  );
  zoom.addEventListener("click", () => setZoom(!dialog.classList.contains("is-zoomed")));
  dialog
    .querySelector(".inspector-close")
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    entrance?.cancel();
    document.documentElement.style.overflow = oldOverflow || "";
    scrollLocked = false;
    // A delayed close event should not move the keyboard away from a new target.
    if (document.activeElement === document.body || dialog.contains(document.activeElement))
      opener?.focus({ preventScroll: true });
    setZoom(false);
  });
}

export function initializeInteractions() {
  navigation();
  tabs();
  questions();
  packaging();
  inspector();
  document.querySelectorAll(".label-disclosure").forEach((details) => {
    if (details.dataset.bound) return;
    details.dataset.bound = "true";
    details.addEventListener("toggle", () =>
      requestMotionRefresh(),
    );
  });
}
