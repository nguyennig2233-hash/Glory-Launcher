// Trang trí phần Cape: cape mini bay lên ở banner, thẻ nghiêng 3D + đèn pha theo con trỏ
(() => {
  'use strict';
  const page = document.getElementById('page-capes'); if (!page) return;
  const head = page.querySelector('.cg-head');
  if (head && !head.querySelector('.cd-fx')) { const fx = document.createElement('div'); fx.className = 'cd-fx'; fx.setAttribute('aria-hidden', 'true'); for (let i = 0; i < 6; i++) fx.append(document.createElement('i')); head.prepend(fx); }
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let cur = null;
  const reset = (c) => { if (!c) return; c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); };
  page.addEventListener('pointermove', (e) => {
    const c = e.target.closest && e.target.closest('.cg-card');
    if (cur && cur !== c) reset(cur); cur = c; if (!c) return;
    const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
    c.style.setProperty('--ry', ((x / r.width) - .5) * 9 + 'deg'); c.style.setProperty('--rx', -((y / r.height) - .5) * 9 + 'deg');
  });
  page.addEventListener('pointerleave', () => { reset(cur); cur = null; });
})();
