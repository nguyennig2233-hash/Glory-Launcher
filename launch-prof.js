// Hồ sơ khởi chạy ở thẻ "Launch settings" của trang chơi: lưu bộ cài đặt hiện tại (phiên bản, RAM, JVM, mod tối ưu...) và đổi nhanh.
(() => {
  const host = document.querySelector('aside.launch'), play = $('#play');
  if (!host || !play) return;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  let V = { list: [], active: null, dirty: false }, msg = '', timer = 0;

  const btn = el('button', 'pill prof-btn'); btn.type = 'button';
  const bl = el('span', 'pf2-lbl'), bc = el('span', 'pf2-car', '▾'); btn.append(bl, bc);
  const pop = el('div', 'pf2-pop'); pop.hidden = true;
  host.insertBefore(btn, play); document.body.append(pop);

  const cur = () => V.list.find((p) => p.id === V.active);
  function paintBtn() {
    const c = cur();
    bl.textContent = c ? tr('pf2.btn', { n: c.name + (V.dirty ? ' •' : '') }) : tr('pf2.none');
    btn.title = V.dirty ? tr('pf2.dirty') : '';
    btn.setAttribute('aria-expanded', String(!pop.hidden));
  }
  const err = (r) => tr('pf2.err.' + r.error);
  async function refresh() { try { V = await glory.profList(); } catch {} paintBtn(); if (!pop.hidden) draw(); }

  async function apply(id) {
    const r = await glory.profApply(id).catch(() => ({ error: 'not_found' }));
    if (r.error) { msg = err(r); draw(); return; }
    S = { ...S, ...r.st }; V = r.view; msg = '';
    applyLang(); render(); close();
  }
  async function saveNew(inp) {
    const r = await glory.profSave(inp.value, null).catch(() => ({ error: 'bad_name' }));
    if (r.error) { msg = err(r); draw(); return; }
    V = r; msg = ''; paintBtn(); draw();
  }
  async function update() { const c = cur(); if (!c) return; V = await glory.profSave('', c.id).catch(() => V); msg = ''; paintBtn(); draw(); }
  async function del(id) { V = await glory.profDelete(id).catch(() => V); msg = ''; paintBtn(); draw(); }

  function draw() {
    pop.replaceChildren();
    const list = el('ul', 'pf2-list');
    if (!V.list.length) list.append(el('li', 'pf2-empty', tr('pf2.empty')));
    for (const p of V.list) {
      const li = el('li', 'pf2-row' + (p.id === V.active ? ' on' : ''));
      const main = el('button', 'pf2-main'); main.type = 'button';
      const nm = el('b', '', p.name), meta = el('span', '', `${tr('ld.' + (p.loader || 'fabric'))} ${p.version} · ${tr('pf2.ram', { n: p.ram })}`);
      main.append(nm, meta); main.onclick = () => apply(p.id);
      const x = el('button', 'pf2-x', '×'); x.type = 'button'; x.title = tr('pf2.del'); x.setAttribute('aria-label', tr('pf2.del')); x.onclick = (e) => { e.stopPropagation(); del(p.id); };
      li.append(main, x); list.append(li);
    }
    pop.append(list);
    if (V.dirty && cur()) { const u = el('button', 'pf2-upd', tr('pf2.update', { n: cur().name })); u.type = 'button'; u.onclick = update; pop.append(u); }
    const row = el('div', 'pf2-new'), inp = el('input'); inp.type = 'text'; inp.maxLength = 24; inp.placeholder = tr('pf2.ph'); inp.autocomplete = 'off';
    const sv = el('button', 'pf2-save', tr('pf2.save')); sv.type = 'button'; sv.disabled = V.list.length >= 12;
    sv.onclick = () => saveNew(inp); inp.onkeydown = (e) => { if (e.key === 'Enter') saveNew(inp); };
    row.append(inp, sv); pop.append(row);
    if (msg) pop.append(el('p', 'pf2-err', msg));
    pop.append(el('p', 'pf2-hint', tr('pf2.hint')));
    if (!pop.hidden) place();
  }
  // Bảng nổi: đặt ngay dưới nút (hoặc phía trên nếu hết chỗ) và đè lên các thẻ khác, không làm xô bố cục thẻ Launch
  function place() {
    const r = btn.getBoundingClientRect();
    pop.style.left = Math.max(8, r.left) + 'px'; pop.style.width = r.width + 'px';
    const h = pop.offsetHeight, below = innerHeight - r.bottom - 10;
    if (h > below && r.top > below) { pop.style.top = ''; pop.style.bottom = (innerHeight - r.top + 6) + 'px'; }
    else { pop.style.bottom = ''; pop.style.top = (r.bottom + 6) + 'px'; }
  }
  function open() { pop.hidden = false; msg = ''; draw(); paintBtn(); place(); refresh(); }
  function close() { pop.hidden = true; paintBtn(); }
  btn.onclick = () => (pop.hidden ? open() : close());
  document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !pop.contains(e.target) && !btn.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) close(); });
  addEventListener('resize', () => { if (!pop.hidden) place(); });
  document.addEventListener('click', (e) => { if (!pop.hidden && e.target.closest && e.target.closest('.nav button, nav button')) close(); });

  renderHooks.push(() => { clearTimeout(timer); timer = setTimeout(refresh, 150); });
  langHooks.push(() => { paintBtn(); if (!pop.hidden) draw(); });
  paintBtn(); refresh();
})();
