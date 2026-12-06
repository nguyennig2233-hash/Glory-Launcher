// Chỉ dùng giao diện Modern: ép chế độ Modern ngay từ khi mở, chặn chuyển về Legacy.
(() => {
  try { localStorage.setItem('glory.layout', 'stage'); } catch {}
  window.addEventListener('load', () => {
    const orig = window.stageSet; if (typeof orig !== 'function') return;
    window.stageSet = () => orig('stage');
    try { orig('stage'); } catch {}
  });
})();
