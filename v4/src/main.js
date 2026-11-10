const root = document.documentElement;
const header = document.querySelector('.site-header');
const hero = document.querySelector('.hero');
const inside = document.querySelector('.inside');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const desktopMotion = matchMedia('(min-width: 900px) and (min-height: 650px)');
root.classList.add('enhanced');

let frame = 0;
let geometry = {};
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function measure() {
  root.classList.toggle('motion-ready', desktopMotion.matches && !reducedMotion.matches);
  geometry.heroStart = hero.offsetTop;
  geometry.heroDistance = Math.max(1, hero.offsetHeight - innerHeight);
  geometry.insideStart = inside.offsetTop;
  geometry.insideEnd = inside.offsetTop + inside.offsetHeight;
  update();
}

function update() {
  frame = 0;
  const y = scrollY;
  const progress = desktopMotion.matches && !reducedMotion.matches
    ? clamp((y - geometry.heroStart) / geometry.heroDistance, 0, 1) : 0;
  hero.style.setProperty('--hero-progress', progress.toFixed(4));
  header.classList.toggle('scrolled', y > 20);
  header.classList.toggle('header-light', y + 45 >= geometry.insideStart && y + 45 < geometry.insideEnd);
}

addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(update); }, { passive: true });
addEventListener('resize', measure, { passive: true });
addEventListener('load', measure, { once: true });
reducedMotion.addEventListener('change', measure);
desktopMotion.addEventListener('change', measure);
document.fonts.ready.then(measure);
new ResizeObserver(measure).observe(inside);
measure();

const navigation = document.querySelector('.mobile-nav');
navigation.addEventListener('toggle', () => {
  navigation.querySelector('summary').setAttribute('aria-label', navigation.open ? 'Close navigation' : 'Open navigation');
});
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  navigation.open = false;
  const destination = document.querySelector(link.hash);
  if (destination) {
    const focusTarget = destination.querySelector('h2') || destination;
    requestAnimationFrame(() => {
      focusTarget.tabIndex = -1;
      focusTarget.focus({ preventScroll: true });
    });
  }
}));
addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.open) {
    navigation.open = false;
    navigation.querySelector('summary').focus();
  }
});
document.addEventListener('click', event => {
  if (navigation.open && !navigation.contains(event.target)) navigation.open = false;
});

const directions = document.querySelector('#product-directions');
function revealDirections() {
  if (location.hash === '#product-directions') directions.open = true;
}
document.querySelectorAll('a[href="#product-directions"]').forEach(link => link.addEventListener('click', () => {
  directions.open = true;
}));
addEventListener('hashchange', revealDirections);
revealDirections();

const views = {
  front: { src: './assets/belgian-chocolate-wpc-front-retail.webp', label: 'Front of pack', alt: 'TRAYN Belgian Chocolate front of pack' },
  back: { src: './assets/belgian-chocolate-wpc-back-manufacturer-blank.webp', label: 'Back of pack', alt: 'TRAYN Belgian Chocolate back of pack' },
  label: { src: './assets/belgian-chocolate-wpc-label-manufacturer-blank.webp', label: 'Product label', alt: 'TRAYN Belgian Chocolate full product label' }
};
let selectedView = 'front';
let zoom = 1;
let returnFocus;
const packImage = document.querySelector('#pack-image');
const packLink = document.querySelector('#pack-zoom-link');
const dialog = document.querySelector('#pack-dialog');
const dialogImage = document.querySelector('#dialog-image');
const imageStage = document.querySelector('#dialog-image-stage');
const viewButtons = [...document.querySelectorAll('[data-view]')];

function setView(name) {
  const view = views[name];
  if (!view) return;
  selectedView = name;
  packImage.src = view.src;
  packImage.alt = view.alt;
  packImage.classList.toggle('is-label', name === 'label');
  packLink.href = view.src;
  packLink.setAttribute('aria-label', `Open ${view.label.toLowerCase()} at full size`);
  document.querySelector('#view-label').textContent = view.label;
  viewButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === name)));
}
viewButtons.forEach(button => {
  button.addEventListener('click', () => setView(button.dataset.view));
  button.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const current = viewButtons.indexOf(button);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (current + (event.key === 'ArrowRight' ? 1 : -1) + 3) % 3;
    viewButtons[next].focus();
    setView(viewButtons[next].dataset.view);
  });
});

function setZoom(value) {
  zoom = clamp(value, 1, 3);
  dialogImage.style.height = `${zoom * 100}%`;
  dialogImage.style.maxWidth = 'none';
  document.querySelector('#zoom-level').textContent = `${Math.round(zoom * 100)}%`;
  document.querySelector('#zoom-out').disabled = zoom === 1;
  document.querySelector('#zoom-in').disabled = zoom === 3;
}

packLink.addEventListener('click', event => {
  if (!dialog.showModal) return;
  event.preventDefault();
  returnFocus = document.activeElement;
  const view = views[selectedView];
  document.querySelector('#dialog-title').textContent = view.label;
  dialogImage.src = view.src;
  dialogImage.alt = view.alt;
  setZoom(1);
  dialog.showModal();
  root.classList.add('inspection-open');
  imageStage.scrollTo(0, 0);
  dialog.querySelector('.dialog-close').focus();
});
document.querySelector('#zoom-in').addEventListener('click', () => setZoom(zoom + 0.5));
document.querySelector('#zoom-out').addEventListener('click', () => setZoom(zoom - 0.5));
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  root.classList.remove('inspection-open');
  returnFocus?.focus({ preventScroll: true });
});

// Entries establish hierarchy; product data and inspection controls stay visible.
if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const entries = document.querySelectorAll('.flavour-heading, .flavour-caption, .inside-intro, .ritual-content > h2, .choose-copy, .questions > h2');
  const observer = new IntersectionObserver(records => records.forEach(record => {
    if (record.isIntersecting) {
      record.target.classList.add('is-visible');
      observer.unobserve(record.target);
    }
  }), { threshold: 0.12 });
  entries.forEach(element => { element.classList.add('reveal-ready'); observer.observe(element); });
}
