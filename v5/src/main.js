import './journey.js';
const root = document.documentElement;
const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));
const navigation = document.querySelector('.mobile-nav');
navigation.addEventListener('toggle', () => navigation.querySelector('summary').setAttribute('aria-label', navigation.open ? 'Close navigation' : 'Open navigation'));
navigation.querySelectorAll('a:not([data-story-target])').forEach(link => link.addEventListener('click', () => {
  navigation.open = false;
  const target = document.querySelector(link.hash)?.querySelector('h2');
  if (target) requestAnimationFrame(() => { target.tabIndex = -1; target.focus({ preventScroll: true }); });
}));
addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.open) { navigation.open = false; navigation.querySelector('summary').focus(); }
});
document.addEventListener('click', event => { if (navigation.open && !navigation.contains(event.target)) navigation.open = false; });
document.querySelectorAll('a[href="#product-directions"]').forEach(link => link.addEventListener('click', () => { document.querySelector('#product-directions').open = true; }));
addEventListener('hashchange', () => { if (location.hash === '#product-directions') document.querySelector('#product-directions').open = true; });

const liquidButtons = [...document.querySelectorAll('[data-liquid]')];
function chooseLiquid(name) {
  liquidButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.liquid === name)));
  document.querySelector('#liquid-description').textContent = name === 'milk' ? 'Cold milk' : 'Cold water';
  document.querySelector('#mix-note').textContent = name === 'milk'
    ? 'Milk adds its own nutrients. The label values describe the powder, not the finished drink.'
    : 'Use the same powder serving with cold water. Label values describe the powder.';
  document.querySelector('#mix').dataset.liquid = name;
  dispatchEvent(new Event('trayn:layout'));
}
liquidButtons.forEach(button => button.addEventListener('click', () => chooseLiquid(button.dataset.liquid)));

const views = {
  front: { src: './assets/belgian-chocolate-wpc-front-retail.webp', label: 'Front of pack', alt: 'TRAYN Belgian Chocolate front of pack' },
  back: { src: './assets/belgian-chocolate-wpc-back-manufacturer-blank.webp', label: 'Back of pack', alt: 'TRAYN Belgian Chocolate back of pack' },
  label: { src: './assets/belgian-chocolate-wpc-label-manufacturer-blank.webp', label: 'Product label', alt: 'TRAYN Belgian Chocolate full product label' }
};
const image = document.querySelector('#pack-image');
const imageLink = document.querySelector('#pack-zoom-link');
const viewButtons = [...document.querySelectorAll('[data-view]')];
const dialog = document.querySelector('#pack-dialog');
const dialogImage = document.querySelector('#dialog-image');
const imageStage = document.querySelector('#dialog-image-stage');
let selectedView = 'front';
let zoom = 1;
let returnFocus;
function setView(name) {
  const view = views[name];
  selectedView = name;
  image.src = view.src;
  image.alt = view.alt;
  image.classList.toggle('is-label', name === 'label');
  imageLink.href = view.src;
  imageLink.setAttribute('aria-label', `Open ${view.label.toLowerCase()} at full size`);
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
imageLink.addEventListener('click', event => {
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
dialog.addEventListener('close', () => { root.classList.remove('inspection-open'); returnFocus?.focus({ preventScroll: true }); });
chooseLiquid('water');
if(location.hash==='#product-directions')document.querySelector('#product-directions').open=true;


