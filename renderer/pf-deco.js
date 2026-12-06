// Trang Hồ sơ: các khối vuông bay lên ở nền (giống trang Mods)
(() => {
  const box = document.querySelector('#pf-cubes'); if (!box) return;
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('i');
    c.style.cssText = `--l:${Math.round(Math.random() * 96)}%;--s:${8 + Math.round(Math.random() * 16)}px;--d:${14 + Math.round(Math.random() * 16)}s;--dl:-${Math.round(Math.random() * 24)}s`;
    box.append(c);
  }
})();
