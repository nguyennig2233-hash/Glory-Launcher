// Trang Nhân vật: skin 3D, avatar và cape của tài khoản Microsoft (dữ liệu lấy từ main qua glory.hubGet)
(() => {
  const $ = (s) => document.querySelector(s);
  const c3 = $('#hub-3d');
  const s3 = typeof Skin3D !== 'undefined' ? Skin3D.create(c3) : null;
  let data = null, loading = false, yawAuto = true, drag = null;

  const img = (b64) => new Promise((res) => { if (!b64) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = 'data:image/png;base64,' + b64; });
  const px = (cv) => { cv.getContext('2d').imageSmoothingEnabled = false; return cv.getContext('2d'); };

  // Cắt mặt đầu (lớp trong + mũ) từ ảnh skin
  function headCanvas(im, cv) {
    const g = px(cv); g.clearRect(0, 0, cv.width, cv.height);
    if (!im) return;
    g.drawImage(im, 8, 8, 8, 8, 0, 0, cv.width, cv.height);
    if (im.height >= 16) g.drawImage(im, 40, 8, 8, 8, 0, 0, cv.width, cv.height);
  }
  // Mặt sau của cape = vùng (1,1) 10x16 trên ảnh cape 64x32 (hoặc 22x17)
  function capeCanvas(im, cv) {
    const g = px(cv); g.clearRect(0, 0, cv.width, cv.height);
    if (!im) return;
    const k = im.width / 64;
    g.drawImage(im, 1 * k, 1 * k, 10 * k, 16 * k, 0, 0, cv.width, cv.height);
  }

  function note(text, bad) { const n = $('#hub-note'); n.textContent = text || ''; n.hidden = !text; n.classList.toggle('bad', !!bad); }
  function empty(msgKey, withBtn) {
    $('#hub-main').hidden = true; $('#hub-empty').hidden = false;
    $('#hub-empty-msg').textContent = tr(msgKey); $('#hub-empty-btn').hidden = !withBtn;
  }

  async function paint() {
    $('#hub-empty').hidden = true; $('#hub-main').hidden = false;
    $('#hub-name').textContent = data.name;
    $('#hub-uuid').textContent = data.id;
    $('#hub-model').textContent = tr(data.skin && data.skin.variant === 'slim' ? 'hub.slim' : 'hub.classic');
    $('#hub-time').textContent = tr('hub.updated', { t: new Date(data.at || Date.now()).toLocaleTimeString() });
    const skinIm = data.skin ? await img(data.skin.png) : null;
    headCanvas(skinIm, $('#hub-face'));
    if (s3 && skinIm) {
      const t = document.createElement('canvas'); t.width = 64; t.height = 64;
      const g = t.getContext('2d'); g.drawImage(skinIm, 0, 0);
      if (skinIm.height === 32) {                      // skin cũ 64x32: ghép chân / tay trái từ chân / tay phải để mô hình không bị rỗng
        const flip = (sx, sy, w, h, dx, dy) => { g.save(); g.translate(dx + w, dy); g.scale(-1, 1); g.drawImage(skinIm, sx, sy, w, h, 0, 0, w, h); g.restore(); };
        flip(0, 20, 4, 12, 16, 52); flip(4, 16, 4, 4, 20, 48); flip(8, 16, 4, 4, 24, 48); flip(8, 20, 4, 12, 24, 52); flip(12, 20, 4, 12, 28, 52);
        flip(44, 20, 4, 12, 36, 52); flip(48, 16, 4, 4, 40, 48); flip(48, 20, 4, 12, 40, 52); flip(52, 20, 4, 12, 44, 52);
      }
      s3.setModel(data.skin.variant === 'slim'); s3.showOuter(true); s3.setTexture(t);
    }
    // Danh sách cape
    const box = $('#hub-capes'); box.replaceChildren();
    const worn = data.capes.find((c) => c.active);
    const add = (alias, im, active, idv, i) => {
      const card = document.createElement('div'); card.className = 'cape-card' + (active ? ' on' : ''); card.style.animationDelay = i * 50 + 'ms';
      const cv = document.createElement('canvas'); cv.width = 50; cv.height = 80; capeCanvas(im, cv);
      const b = document.createElement('b'); b.textContent = alias;
      const bt = document.createElement('button'); bt.textContent = active ? tr('hub.wearing') : tr('hub.wear'); bt.disabled = active;
      bt.onclick = () => setCape(idv, bt);
      card.append(cv, b, bt); box.append(card);
    };
    $('#hub-nocapes').hidden = data.capes.length > 0;
    if (data.capes.length) add(tr('hub.nocape'), null, !worn, null, 0);
    const ims = await Promise.all(data.capes.map((c) => img(c.png)));
    data.capes.forEach((c, i) => add(c.alias, ims[i], c.active, c.id, i + 1));
    // Avatar thật ở trang chủ
    if (skinIm) { const h = document.createElement('canvas'); h.width = h.height = 48; headCanvas(skinIm, h); window.__hubHead = { id: data.id, url: h.toDataURL() }; applyHead(); }
  }
  function applyHead() {
    const cur = S.accounts.find((a) => a.id === S.selected), h = window.__hubHead;
    if (cur && cur.type === 'microsoft' && h && h.id === cur.uuid) $('#head').src = h.url;
  }

  async function setCape(id, btn) {
    btn.disabled = true;
    const r = await glory.hubCape(id);
    if (r.error) { note(r.error === 'fail' ? tr('hub.fail', { m: r.message }) : tr('hub.' + r.error), true); btn.disabled = false; return; }
    data = r; note(''); paint();
  }

  async function load(force) {
    if (loading) return; loading = true;
    note(tr('hub.loading')); $('#hub-refresh').disabled = true;
    try {
      const r = await glory.hubGet();
      if (r.error === 'offline') { note(''); empty('hub.offline', true); }
      else if (r.error) { note(''); empty('hub.' + r.error, r.error === 'relogin'); }
      else { data = r; note(r.stale ? tr('hub.stale') : '', false); await paint(); }
    } catch (e) { note(tr('hub.network'), true); }
    loading = false; $('#hub-refresh').disabled = false;
  }

  // 3D: xoay bằng chuột, tự xoay chậm khi chưa chạm
  if (s3) {
    c3.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; yawAuto = false; c3.setPointerCapture(e.pointerId); });
    c3.addEventListener('pointermove', (e) => { if (!drag) return; s3.orbit(e.clientX - drag.x, e.clientY - drag.y); drag = { x: e.clientX, y: e.clientY }; });
    c3.addEventListener('pointerup', () => { drag = null; });
    c3.addEventListener('wheel', (e) => { e.preventDefault(); s3.zoom(e.deltaY); }, { passive: false });
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setInterval(() => { if (yawAuto && !reduce && !$('#page-hub').hidden && !document.hidden) s3.orbit(-2, 0); }, 40);
  }
  $('#hub-refresh').onclick = () => load(true);
  $('#hub-empty-btn').onclick = () => go('accounts');
  $('#hub-skins').onclick = () => go('skins');
  $('#hub-copy').onclick = async () => { try { await navigator.clipboard.writeText($('#hub-uuid').textContent); $('#hub-copy').textContent = tr('hub.copied'); setTimeout(() => ($('#hub-copy').textContent = tr('hub.copy')), 1400); } catch {} };
  window.hubOpen = () => { yawAuto = true; load(); };
  renderHooks.push(applyHead);
  langHooks.push(() => { if (data && !$('#page-hub').hidden) paint(); });
})();
