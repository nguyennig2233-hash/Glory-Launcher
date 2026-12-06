// Gắn class "calm" lên <html> khi cửa sổ launcher không nhìn thấy (thu nhỏ hoặc bị game che): CSS calm.css tắt hiệu ứng động.
(() => {
  const root = document.documentElement;
  const set = () => root.classList.toggle('calm', !!document.hidden);
  document.addEventListener('visibilitychange', set); set();
})();
