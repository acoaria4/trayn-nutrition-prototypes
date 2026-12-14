// Native radios and CSS handle selection even without JavaScript. Keep the last
// loaded image behind the new one until its responsive source is ready to paint.
function initializeGalleries(root) {
  for (const gallery of root.querySelectorAll('.retail-gallery')) {
    if (gallery.dataset.galleryReady) continue;
    gallery.dataset.galleryReady = 'true';
    const status = gallery.querySelector('.retail-media-status');
    const panelFor = radio => radio.closest('label').nextElementSibling;
    let current = gallery.querySelector('.retail-media-control:checked');
    let pending;

    gallery.addEventListener('change', async event => {
      const radio = event.target;
      if (!radio.matches('.retail-media-control:checked')) return;
      pending?.();
      status.textContent = '';
      if (radio === current) return;
      const image = panelFor(radio).querySelector('a > img');
      if (!image) {
        current = radio;
        return;
      }

      const link = image.parentElement;
      const previous = panelFor(current).querySelector('a > img');
      if (previous?.naturalWidth) {
        link.style.backgroundImage = `url(${JSON.stringify(previous.currentSrc)})`;
        link.setAttribute('aria-busy', 'true');
      }
      const clear = () => {
        link.style.removeProperty('background-image');
        link.removeAttribute('aria-busy');
        pending = undefined;
      };
      pending = clear;
      image.loading = 'eager';
      try {
        await image.decode();
      } catch {
        if (pending !== clear) return;
        if (!image.naturalWidth) {
          clear();
          current.checked = true;
          if (document.activeElement === radio) current.focus({ preventScroll: true });
          status.textContent = status.dataset.error;
          return;
        }
      }
      // A second arrow press may have selected another image while decoding.
      if (pending !== clear) return;
      current = radio;
      clear();
    });
  }
}

initializeGalleries(document);
document.addEventListener('shopify:section:load', event => initializeGalleries(event.target));

// Leave the reader in place when a disclosure already fits. For longer ones
// put its summary below the header, keeping keyboard focus and native toggling.
document.addEventListener('toggle', event => {
  const details = event.target;
  if (!details.matches('.retail-product-detail[open]')) return;
  const bar = document.querySelector('[data-mobile-purchase]:not([hidden])');
  if (!bar?.offsetHeight) return;
  const summary = details.querySelector('summary');
  const headerBottom = document.querySelector('.study-header')?.getBoundingClientRect().bottom || 0;
  const bottom = bar.getBoundingClientRect().top;
  const bounds = summary.getBoundingClientRect();
  if (bounds.bottom <= headerBottom || bounds.top >= bottom) return;
  if (bounds.top < headerBottom || details.getBoundingClientRect().bottom > bottom) {
    summary.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
}, true);
