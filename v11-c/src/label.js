// The label as tabs, one screen each. Without JavaScript every sheet is simply shown.
export function createLabel(root) {
  const tabs = [...root.querySelectorAll('[role=tab]')], box = root.querySelector('.tables');
  const pick = (tab, focus) => {
    tabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; document.getElementById(t.getAttribute('aria-controls')).hidden = !on; });
    box.dataset.sheet = tab.getAttribute('aria-controls'); box.scrollTop = 0; if (focus) tab.focus();
  };
  root.classList.add('tabbed');
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => { const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); pick(tabs[(to + tabs.length) % tabs.length], true); });
  });
  root.querySelectorAll('[name=per]').forEach((i) => i.addEventListener('change', () => { box.dataset.per = i.value; }));
  pick(tabs[0]);
  return { step(d) { const i = tabs.findIndex((x) => x.getAttribute('aria-selected') === 'true'); pick(tabs[(i + d + tabs.length) % tabs.length]); }, open(id) { const t = tabs.find((x) => x.getAttribute('aria-controls') === id); if (t) pick(t); return !!t; } };
}
