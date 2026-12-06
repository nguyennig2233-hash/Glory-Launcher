// Locks the Shop and Cosmetic pages (black screen + padlock + message). To unlock a page later, remove its id from LOCKED.
(() => {
  'use strict';
  const LOCKED = [];   // đã mở khóa Shop + Cosmetic. Muốn khóa lại: ['shop', 'cosm']
  const TXT = {
    vi: ['Đang hoàn thiện', 'Tính năng này đang được hoàn thiện nên bạn chưa có quyền truy cập.'],
    en: ['Coming soon', 'This feature is still being finished, so you do not have access yet.'],
  };
  const lang = () => { try { const l = (typeof S !== 'undefined' && S.settings && S.settings.language) || document.documentElement.lang || 'en'; return /^vi/i.test(l) ? 'vi' : 'en'; } catch (e) { return 'en'; } };
  const NS = 'http://www.w3.org/2000/svg';
  const icon = () => {
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24');
    const r = document.createElementNS(NS, 'rect'); r.setAttribute('x', '5'); r.setAttribute('y', '11'); r.setAttribute('width', '14'); r.setAttribute('height', '10'); r.setAttribute('rx', '2');
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M8 11V8a4 4 0 0 1 8 0v3');
    const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', '12'); c.setAttribute('cy', '16'); c.setAttribute('r', '1.2');
    s.append(r, p, c); return s;
  };
  const paint = (id) => {
    const sec = document.getElementById('page-' + id); if (!sec) return;
    let box = sec.querySelector(':scope > .gl-lock');
    if (!box) {
      box = document.createElement('div'); box.className = 'gl-lock';
      const ic = document.createElement('div'); ic.className = 'gl-lock-ico'; ic.append(icon());
      const t = document.createElement('div'); t.className = 'gl-lock-t';
      const s = document.createElement('div'); s.className = 'gl-lock-s';
      box.append(ic, t, s); sec.prepend(box);
    }
    const x = TXT[lang()]; box.querySelector('.gl-lock-t').textContent = x[0]; box.querySelector('.gl-lock-s').textContent = x[1];
  };
  const run = () => LOCKED.forEach(paint);
  // the pages' own scripts must not load anything while locked
  const noop = async () => {};
  if (LOCKED.includes('shop')) window.shopOpen = noop;
  if (LOCKED.includes('cosm')) window.cosmOpen = noop;
  run();
  LOCKED.forEach((id) => { const sec = document.getElementById('page-' + id); if (sec) new MutationObserver(() => { if (!sec.querySelector(':scope > .gl-lock')) run(); }).observe(sec, { childList: true }); });
  if (typeof langHooks !== 'undefined' && Array.isArray(langHooks)) langHooks.push(run);
  if (typeof renderHooks !== 'undefined' && Array.isArray(renderHooks)) renderHooks.push(run);
  setTimeout(run, 1500);
})();
