// Giao diện siêu gọn (compact.js): nút ở thanh trên để đổi 3 mức mật độ (0 gốc · 1 gọn · 2 siêu gọn). Mặc định mức 2.
// Ngoài CSS còn thu nhỏ cả cửa sổ bằng zoom của Electron (glory.setZoom) nhân với "Cỡ giao diện" trong Cài đặt, nên nội dung nhiều hơn trên cùng một màn hình.
(() => {
  'use strict';
  if (!document.querySelector('link[href="compact.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'compact.css'; document.head.append(l); }
  const KEY = 'glDens', ZOOM = [1, 0.92, 0.82];
  const get = () => { try { const v = localStorage.getItem(KEY); return v == null ? 2 : Math.max(0, Math.min(2, +v | 0)); } catch { return 2; } };
  const base = () => { try { return ((S && S.settings && S.settings.uiScale) || 100) / 100; } catch { return 1; } };
  function apply(n) {
    document.body.classList.remove('dens-0', 'dens-1', 'dens-2'); document.body.classList.add('dens-' + n);
    try { if (window.glory && glory.setZoom) glory.setZoom(base() * ZOOM[n]); } catch {}
    const b = document.getElementById('btn-dens'); if (b) { const t = b.querySelector('b'); if (t) t.textContent = n; b.title = (typeof tr === 'function' ? tr('dens.tip') : 'Density') + ': ' + n + '/2'; }
  }
  function mount() {
    const right = document.querySelector('.tb-right'); if (!right || document.getElementById('btn-dens')) return;
    const b = document.createElement('button'); b.id = 'btn-dens'; b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/><path d="M9 3v6M15 9v6M9 15v6" stroke-width="1.5"/></svg><b></b>';
    b.onclick = () => { const n = (get() + 1) % 3; try { localStorage.setItem(KEY, String(n)); } catch {} apply(n); };
    right.prepend(b); apply(get());
  }
  const boot = () => { mount(); setTimeout(() => apply(get()), 1500); };   // áp lại sau khi Cài đặt nạp xong cỡ giao diện
  if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);
})();
