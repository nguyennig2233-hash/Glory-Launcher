// Nền menu tuỳ chọn: ảnh (mọi người) hoặc video mp4/webm (Glory Premium) + giao diện đổi màu theo nền
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const scene = $('#page-play'); if (!scene) return;
  const url = (f) => (window.GLORY_BG_URL ? window.GLORY_BG_URL(f) : 'glorybg://f/' + encodeURIComponent(f));
  const errMsg = (e) => { const m = String((e && e.message) || e); const k = (/(bg_[a-z_]+)/.exec(m) || [])[1]; return k ? tr('bg.e.' + k.slice(3)) : m.replace(/^Error invoking remote method '.*?': (Error: )?/, ''); };
  let cur = null, vip = null, vipAt = 0, shown = '', video = null;

  // ---------- Quyền Premium (video) ----------
  async function refreshVip() { try { vip = !!(await glory.bgState()).vip; } catch { vip = false; } vipAt = Date.now(); return vip; }
  const canVideo = () => vip === true;

  // ---------- Lớp nền ----------
  const layer = el('div', 'bg-layer'); layer.hidden = true; layer.setAttribute('aria-hidden', 'true');
  const pic = el('i', 'bg-pic'); const dim = el('i', 'bg-dim'); layer.append(pic, dim); scene.prepend(layer);
  const shouldPlay = () => !scene.hidden && !document.hidden && !(cur && cur.reduceMotion);
  function sync() {
    if (!video) return;
    if (!shouldPlay()) { video.pause(); return; }
    const v = video, p = v.play();
    if (p && p.catch) p.catch(() => { if (!v.muted) { v.muted = true; v.play().catch(() => {}); } });   // có tiếng mà bị chặn tự phát: phát câm thay vì đứng hình
  }
  // ---------- Nhạc nền riêng (Premium) ----------
  let music = null, musicFile = '';
  const sceneOn = () => !scene.hidden && !document.hidden;
  function syncMusic() { if (!music) return; if (sceneOn()) { const p = music.play(); if (p && p.catch) p.catch(() => {}); } else music.pause(); }
  function applyAudio(s) {
    const vol = Math.max(0, Math.min(100, s.bgVol == null ? 0 : s.bgVol)) / 100;
    if (s.bgAudio === 'custom' && s.bgMusic && vip === null) refreshVip().then(() => cur && applyAudio(cur));
    const want = s.bgAudio === 'custom' && s.bgMusic && canVideo() ? s.bgMusic : '';
    if (!want) { if (music) { music.pause(); music.removeAttribute('src'); try { music.load(); } catch {} music = null; musicFile = ''; } return; }
    if (!music) { music = new Audio(); music.loop = true; music.preload = 'auto'; musicFile = ''; music.onerror = () => note(tr('bg.e.music'), true); }
    if (musicFile !== want) { musicFile = want; music.src = url(want); }
    music.volume = vol; music.muted = vol === 0; syncMusic();
  }
  // Canh video: nếu đáng ra đang phát mà bị dừng / không nhích thêm ~4 giây (hết clip mà không lặp được, bị hệ thống tạm dừng...) thì tự phát lại, cần thì tải lại từ đầu
  let lastT = -1, stuck = 0;
  setInterval(() => {
    const v = video; if (!v || !shouldPlay()) { stuck = 0; return; }
    if (v.currentTime === lastT && v.readyState > 0) { if (++stuck >= 2) { stuck = 0; try { v.load(); } catch {} } } else stuck = 0;
    lastT = v.currentTime;
    if (v.paused || v.ended) v.play().catch(() => {});
  }, 2000);
  new MutationObserver(() => { sync(); syncMusic(); }).observe(scene, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', () => { sync(); syncMusic(); });

  // Vị trí + phóng to ảnh/video nền (để lộ đúng phần muốn xem, ví dụ mặt nhân vật)
  function place(s) {
    const x = s.bgX == null ? 50 : s.bgX, y = s.bgY == null ? 50 : s.bgY, z = (s.bgZoom == null ? 100 : s.bgZoom) / 100;
    for (const e of [pic, video]) { if (!e) continue; e.style.transformOrigin = x + '% ' + y + '%'; e.style.transform = z === 1 ? '' : 'scale(' + z + ')'; }
    pic.style.backgroundPosition = x + '% ' + y + '%'; if (video) video.style.objectPosition = x + '% ' + y + '%';
    const fit = s.bgFit || 'cover';
    pic.style.backgroundSize = fit === 'contain' ? 'contain' : fit === 'stretch' ? '100% 100%' : 'cover';
    if (video) {
      video.style.objectFit = fit === 'contain' ? 'contain' : fit === 'stretch' ? 'fill' : 'cover';
      const vol = Math.max(0, Math.min(100, s.bgVol == null ? 0 : s.bgVol)); video.volume = vol / 100; video.muted = vol === 0 || s.bgAudio === 'custom';
    }
  }
  function render(s) {
    cur = s; applyAudio(s); paintVolBtn();
    let kind = s.bgKind, file = s.bgFile;
    if (kind === 'video' && vip === null) { refreshVip().then(() => render(cur)); kind = 'default'; }
    else if (kind === 'video' && !canVideo()) kind = 'default';
    if (kind === 'default' || !file) { layer.hidden = true; scene.classList.remove('has-bg'); if (video) { video.pause(); video.removeAttribute('src'); video.remove(); video = null; } pic.style.backgroundImage = ''; shown = ''; paintCard(); return; }
    dim.style.opacity = String((s.bgDim == null ? 35 : s.bgDim) / 100);
    place(s);
    const key = kind + '|' + file;
    if (key !== shown) {
      shown = key; if (video) { video.pause(); video.removeAttribute('src'); video.remove(); video = null; } pic.style.backgroundImage = '';
      if (kind === 'image') pic.style.backgroundImage = `url("${url(file)}")`;
      else {
        video = document.createElement('video'); video.className = 'bg-video'; video.muted = true; video.loop = true; video.playsInline = true; video.autoplay = true; video.preload = 'auto'; video.crossOrigin = 'anonymous'; video.setAttribute('aria-hidden', 'true');
        video.onerror = () => { layer.hidden = true; scene.classList.remove('has-bg'); note(tr('bg.e.play'), true); };
        video.src = url(file); layer.prepend(video); place(s);
      }
    }
    layer.hidden = false; scene.classList.add('has-bg'); sync(); paintCard();
  }

  // ---------- Màu theo nền ----------
  const AUTO_KEY = 'glory.bg.auto'; let autoMap = {};
  try { autoMap = JSON.parse(localStorage.getItem(AUTO_KEY) || '{}') || {}; } catch {}
  const saveAuto = () => { try { const k = Object.keys(autoMap); if (k.length > 12) k.slice(0, k.length - 12).forEach((x) => delete autoMap[x]); localStorage.setItem(AUTO_KEY, JSON.stringify(autoMap)); } catch {} };
  const pending = new Set();
  function sample(src) {                                           // vẽ nguồn (ảnh / khung hình) thu nhỏ rồi tính màu chủ đạo
    const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d', { willReadFrequently: true });
    const w = src.naturalWidth || src.videoWidth, h = src.naturalHeight || src.videoHeight, sc = Math.max(64 / w, 36 / h);
    g.drawImage(src, (64 - w * sc) / 2, (36 - h * sc) / 2, w * sc, h * sc);
    return BgColor.dominant(g.getImageData(0, 0, 64, 36).data);
  }
  async function computeAuto(kind, file) {
    const key = kind + '|' + file; if (pending.has(key)) return; pending.add(key);
    let hex = null;
    try {
      if (kind === 'image') {
        const im = new Image(); im.crossOrigin = 'anonymous'; im.src = url(file); await im.decode();
        try { hex = sample(im); } catch { hex = await glory.bgColor(file); }
      } else {
        const v = document.createElement('video'); v.muted = true; v.crossOrigin = 'anonymous'; v.preload = 'auto'; v.src = url(file);
        await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; setTimeout(no, 15000); });
        v.currentTime = Math.min((v.duration || 0) * 0.3, 3); await new Promise((ok) => { v.onseeked = ok; setTimeout(ok, 3000); });
        hex = sample(v); v.removeAttribute('src'); v.load();
      }
    } catch {}
    pending.delete(key);
    autoMap[key] = hex || ''; saveAuto();
    window.dispatchEvent(new Event('glory-bg-color'));
  }
  window.bgEffAccent = (s) => {
    if (!s || !s.bgColor || s.bgColor === 'off') return null;
    if (s.bgColor === 'custom') return s.bgColorHex || null;
    if (!s.bgFile || s.bgKind === 'default') return null;
    if (s.bgKind === 'video' && !canVideo()) return null;
    const key = s.bgKind + '|' + s.bgFile;
    if (key in autoMap) return autoMap[key] || null;
    computeAuto(s.bgKind, s.bgFile); return null;
  };
  // ---------- Nút âm lượng nhanh trên trang Chơi ----------
  const vbtn = el('button', 'bgv-btn'); vbtn.type = 'button'; vbtn.hidden = true; vbtn.setAttribute('aria-expanded', 'false');
  const vpop = el('div', 'bgv-pop'); vpop.hidden = true;
  const vmute = el('button', 'bgv-mute'); vmute.type = 'button';
  const vrange = el('input', 'bgv-range'); vrange.type = 'range'; vrange.min = 0; vrange.max = 100; vrange.step = 5;
  const vnum = el('b', 'bgv-num'); vpop.append(vmute, vrange, vnum); scene.append(vbtn, vpop);
  const curVol = () => Math.max(0, Math.min(100, ((cur || (typeof S !== 'undefined' && S.settings)) || {}).bgVol || 0));
  const hasSound = (s) => !!s && ((s.bgAudio === 'custom' && !!s.bgMusic && canVideo()) || (s.bgAudio !== 'custom' && s.bgKind === 'video' && !!s.bgFile && canVideo()));
  function paintVolBtn() {
    const s = cur || (typeof S !== 'undefined' && S.settings), v = curVol();
    vbtn.hidden = !hasSound(s); if (vbtn.hidden) vpop.hidden = true;
    vbtn.textContent = v === 0 ? '🔇' : v < 50 ? '🔉' : '🔊'; vbtn.title = tr('bg.volQuick'); vmute.textContent = v === 0 ? '🔇' : '🔊'; vmute.title = tr(v === 0 ? 'bg.unmute' : 'bg.mute');
    if (document.activeElement !== vrange) vrange.value = v; vnum.textContent = v + '%';
  }
  let vSaveT = 0;
  const setVol = (v, now) => {
    v = Math.max(0, Math.min(100, Math.round(v))); vnum.textContent = v + '%'; vrange.value = v; vbtn.textContent = v === 0 ? '🔇' : v < 50 ? '🔉' : '🔊'; vmute.textContent = v === 0 ? '🔇' : '🔊';
    const base = (typeof S !== 'undefined' && S.settings) || cur; if (base) render({ ...base, bgVol: v });          // nghe thay đổi ngay
    if (window.glorySetDraft) window.glorySetDraft({ bgVol: v });                                                  // giữ bản nháp trang Cài đặt khớp, tránh bị coi là thay đổi chưa lưu / bị ghi đè
    clearTimeout(vSaveT); const go = () => { if (typeof saveSet === 'function') saveSet({ bgVol: v }).catch(() => {}); }; if (now) go(); else vSaveT = setTimeout(go, 400);
  };
  vbtn.onclick = () => { vpop.hidden = !vpop.hidden; vbtn.setAttribute('aria-expanded', String(!vpop.hidden)); if (!vpop.hidden) paintVolBtn(); };
  vrange.addEventListener('input', () => setVol(+vrange.value, false)); vrange.addEventListener('change', () => setVol(+vrange.value, true));
  vmute.onclick = () => { const v = curVol(); if (v > 0) { try { localStorage.setItem('glory.bg.prevvol', String(v)); } catch {} setVol(0, true); } else { let p = 50; try { p = +localStorage.getItem('glory.bg.prevvol') || 50; } catch {} setVol(p, true); } };
  document.addEventListener('pointerdown', (e) => { if (!vpop.hidden && !vpop.contains(e.target) && e.target !== vbtn) { vpop.hidden = true; vbtn.setAttribute('aria-expanded', 'false'); } });
  if (typeof langHooks !== 'undefined') langHooks.push(paintVolBtn);

  window.bgApply = render;

  // ---------- Thẻ trong Cài đặt ----------
  const cards = [];
  function build() {
    const c = el('div', 'sc bgc');
    c.innerHTML = `
      <div class="sc-h"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 15l5-5 4 4 3-3 6 6"/></svg><h3 data-i18n="bg.title"></h3><span class="sc-tag bgc-tag" hidden></span></div>
      <p class="sc-d" data-i18n="bg.hint"></p>
      <div class="bgc-row"><div class="bgc-prev"><i class="bgc-ico"></i><span class="bgc-name"></span></div>
        <div class="bgc-btns"><button type="button" class="ghost" data-bg="default"></button><button type="button" class="ghost" data-bg="image"></button><button type="button" class="ghost bgc-vid" data-bg="video"></button></div></div>
      <div class="bgc-namerow" hidden><label><span data-i18n="bg.nameLabel"></span><input type="text" class="bgc-nameinp" maxlength="40" autocomplete="off" spellcheck="false"></label><button type="button" class="ghost bgc-namesave" data-i18n="bg.nameSave"></button></div>
      <p class="sc-d small bgc-note" aria-live="polite"></p>
      <div class="bgc-lib" hidden><div class="fld"><span data-i18n="bg.lib"></span></div><div class="bgc-grid"></div></div>
      <label class="fld pt"><span><bdi data-i18n="bg.dim"></bdi> <b data-out="bgDim"></b>%</span><input type="range" data-k="bgDim" min="0" max="80" step="5"></label>
      <div class="bgc-fit"><div class="fld"><span data-i18n="bg.fit"></span><div class="choice" data-k="bgFit"><button type="button" data-v="cover" data-i18n="bg.fit.cover"></button><button type="button" data-v="contain" data-i18n="bg.fit.contain"></button><button type="button" data-v="stretch" data-i18n="bg.fit.stretch"></button></div></div>
      <label class="fld pt"><span><bdi data-i18n="bg.zoom"></bdi> <b data-out="bgZoom"></b>%</span><input type="range" data-k="bgZoom" min="100" max="300" step="5"></label>
      <label class="fld pt"><span><bdi data-i18n="bg.x"></bdi> <b data-out="bgX"></b>%</span><input type="range" data-k="bgX" min="0" max="100" step="1"></label>
      <label class="fld pt"><span><bdi data-i18n="bg.y"></bdi> <b data-out="bgY"></b>%</span><input type="range" data-k="bgY" min="0" max="100" step="1"></label>
      <button type="button" class="ghost bgc-fitreset" data-i18n="bg.fitreset"></button></div>
      <div class="bgc-aud"><div class="fld"><span data-i18n="bg.sound"></span><div class="choice" data-k="bgAudio"><button type="button" data-v="bg" data-i18n="bg.snd.bg"></button><button type="button" data-v="custom" data-i18n="bg.snd.custom"></button></div></div>
        <p class="sc-d small bgc-sndnote"></p>
        <div class="bgc-music" hidden><div class="bgc-mlist"></div><div class="bgc-mbtns"><button type="button" class="ghost bgc-addmusic" data-i18n="bg.addMusic"></button><span class="sc-tag warn bgc-mtag" hidden></span></div></div>
        <label class="fld pt bgc-volrow"><span><bdi data-i18n="bg.vol"></bdi> <b data-out="bgVol"></b>%</span><input type="range" data-k="bgVol" min="0" max="100" step="5"></label><p class="sc-d small bgc-volhint" data-i18n="bg.volHint"></p></div>
      <div class="fld"><span data-i18n="bg.color"></span><div class="choice" data-k="bgColor"><button type="button" data-v="off" data-i18n="bg.c.off"></button><button type="button" data-v="auto" data-i18n="bg.c.auto"></button><button type="button" data-v="custom" data-i18n="bg.c.custom"></button></div></div>
      <label class="fld bgc-pick"><span data-i18n="bg.c.pick"></span><span class="colorrow"><input type="color" data-k="bgColorHex"><code data-out="bgColorHex"></code></span></label>
      <p class="sc-d small bgc-colnote"></p>`;
    c.querySelector('[data-bg=default]').textContent = tr('bg.default'); c.querySelector('[data-bg=image]').textContent = tr('bg.image'); c.querySelector('[data-bg=video]').textContent = tr('bg.video');
    c.addEventListener('click', async (e) => {
      if (e.target.closest('.bgc-namesave')) { commitName(); return; }
      if (e.target.closest('.bgc-addmusic')) {
        await refreshVip(); if (!canVideo()) { note(tr('bg.e.vipmusic'), true); paintCard(); return; }
        const bt = e.target.closest('.bgc-addmusic'); bt.disabled = true;
        try { const r = await glory.bgMusicPick(); if (r) { window.glorySetDraft({ bgAudio: 'custom', bgMusic: r.file }); note(tr('bg.saveHint')); await loadLib(); startName(r.file); } }
        catch (x) { note(errMsg(x), true); } finally { bt.disabled = false; }
        return;
      }
      const mrow = e.target.closest('.bgc-m');
      if (mrow) {
        const f = mrow.dataset.file, it = LIB.find((x) => x.file === f); if (!it) return;
        if (e.target.closest('.bgc-ren')) { startName(f); return; }
        if (e.target.closest('.bgc-del')) { if (!e.target.closest('.bgc-del').disabled) removeBg(it); return; }
        await refreshVip(); if (!canVideo()) { note(tr('bg.e.vipmusic'), true); paintCard(); return; }
        window.glorySetDraft({ bgAudio: 'custom', bgMusic: it.file }); note(tr('bg.saveHint')); return;
      }
      const tile = e.target.closest('.bgc-t');
      if (tile) {
        const f = tile.dataset.file, it = LIB.find((x) => x.file === f); if (!it) return;
        if (e.target.closest('.bgc-ren')) { startName(f); return; }
        if (e.target.closest('.bgc-del')) { if (!e.target.closest('.bgc-del').disabled) removeBg(it); return; }
        if (it.kind === 'video') { await refreshVip(); if (!canVideo()) { note(tr('bg.e.vip'), true); paintCard(); return; } }
        window.glorySetDraft({ bgKind: it.kind, bgFile: it.file }); note(tr('bg.saveHint')); return;
      }
      if (e.target.closest('.bgc-fitreset')) { window.glorySetDraft({ bgZoom: 100, bgX: 50, bgY: 50 }); return; }
      const b = e.target.closest('[data-bg]'); if (!b) return; const k = b.dataset.bg;
      if (k === 'default') { window.glorySetDraft({ bgKind: 'default', bgFile: '' }); return note(tr('bg.saveHint')); }
      if (k === 'video') { await refreshVip(); if (!canVideo()) { note(tr('bg.e.vip'), true); paintCard(); return; } }
      b.disabled = true;
      try { const r = await glory.bgPick(k); if (r) { window.glorySetDraft({ bgKind: r.kind, bgFile: r.file }); note(tr('bg.saveHint')); await loadLib(); startName(r.file); } }
      catch (x) { note(errMsg(x), true); } finally { b.disabled = false; }
    });
    const inp = $('.bgc-nameinp', c);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); commitName(); } else if (e.key === 'Escape') { e.stopPropagation(); endName(); } });
    cards.push(c); renderLib(); return c;
  }
  // ---------- Thư viện nền đã dùng + đặt tên ----------
  let LIB = [], editing = '';
  const fmtSize = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  const libName = (it) => it.name || tr(it.kind === 'video' ? 'bg.cur.video' : it.kind === 'audio' ? 'bg.cur.audio' : 'bg.cur.image');
  async function loadLib() { try { LIB = await glory.bgList(); } catch { LIB = []; } renderLib(); paintCard(); }
  function startName(file) {
    const it = LIB.find((x) => x.file === file); if (!it) return; editing = file;
    cards.forEach((c) => { const row = $('.bgc-namerow', c), inp = $('.bgc-nameinp', c); row.hidden = false; inp.value = it.name; inp.placeholder = libName({ ...it, name: '' }); });
    const c0 = cards.find((c) => c.offsetParent) || cards[0]; if (c0) { const i = $('.bgc-nameinp', c0); i.focus(); i.select(); }
  }
  function endName() { editing = ''; cards.forEach((c) => { $('.bgc-namerow', c).hidden = true; }); }
  async function commitName() {
    const f = editing; if (!f) return;
    const c = cards.find((x) => x.offsetParent && !$('.bgc-namerow', x).hidden) || cards[0], val = $('.bgc-nameinp', c).value;
    try { await glory.bgRename(f, val); note(tr('bg.nameSaved')); } catch (x) { note(errMsg(x), true); }
    endName(); await loadLib();
  }
  async function removeBg(it) {
    if (!window.confirm(tr('bg.delq', { n: libName(it) }))) return;
    try { await glory.bgRemove(it.file); if (editing === it.file) endName(); } catch (x) { note(errMsg(x), true); }
    await loadLib();
  }
  function renderLib() {
    cards.forEach((c) => {
      const vis = LIB.filter((x) => x.kind !== 'audio'), box = $('.bgc-lib', c), grid = $('.bgc-grid', c); box.hidden = vis.length === 0; grid.replaceChildren();
      for (const it of vis) {
        const t = el('div', 'bgc-t'); t.dataset.file = it.file; t.setAttribute('role', 'button'); t.tabIndex = 0; t.title = `${libName(it)} · ${fmtSize(it.size)}`;
        const th = el('div', 'bgc-th');
        if (it.kind === 'image') th.style.backgroundImage = `url("${url(it.file)}")`;
        else { const v = document.createElement('video'); v.muted = true; v.preload = 'metadata'; v.src = url(it.file) + '#t=0.3'; th.append(v, el('i', 'bgc-play', '▶')); }
        const nm = el('span', 'bgc-tn', libName(it)), sz = el('small', 'bgc-ts', fmtSize(it.size));
        const ren = el('button', 'bgc-ren', '✎'); ren.type = 'button'; ren.title = tr('bg.rename');
        const del = el('button', 'bgc-del', '🗑'); del.type = 'button'; del.title = tr('bg.delete');
        t.append(th, nm, sz, ren, del); grid.append(t);
      }
    });
    renderMusic(); paintLibState();
  }
  function renderMusic() {
    cards.forEach((c) => {
      const list = $('.bgc-mlist', c); list.replaceChildren();
      for (const it of LIB.filter((x) => x.kind === 'audio')) {
        const r = el('div', 'bgc-m'); r.dataset.file = it.file; r.setAttribute('role', 'button'); r.tabIndex = 0; r.title = `${libName(it)} · ${fmtSize(it.size)}`;
        const ic = el('i', 'bgc-mi', '♪'), nm = el('span', 'bgc-mn', libName(it)), sz = el('small', 'bgc-ms', fmtSize(it.size));
        const ren = el('button', 'bgc-ren', '✎'); ren.type = 'button'; ren.title = tr('bg.rename');
        const del = el('button', 'bgc-del', '🗑'); del.type = 'button'; del.title = tr('bg.delete');
        r.append(ic, nm, sz, ren, del); list.append(r);
      }
    });
  }
  function paintLibState() {
    const d = window.glorySettingsDraft ? window.glorySettingsDraft() : cur; if (!d) return;
    cards.forEach((c) => $$('.bgc-m', c).forEach((r) => {
      const savedM = (typeof S !== 'undefined' && S.settings && S.settings.bgMusic) || '';
      r.classList.toggle('on', d.bgAudio === 'custom' && d.bgMusic === r.dataset.file); r.classList.toggle('locked', vip === false);
      const del = $('.bgc-del', r); if (del) { del.disabled = !!savedM && savedM === r.dataset.file; del.title = del.disabled ? tr('bg.inuse') : tr('bg.delete'); }
    }));
    cards.forEach((c) => $$('.bgc-t', c).forEach((t) => {
      const it = LIB.find((x) => x.file === t.dataset.file), on = it && it.file === d.bgFile;
      t.classList.toggle('on', !!on); t.classList.toggle('locked', !!it && it.kind === 'video' && vip === false);
      const del = $('.bgc-del', t); if (del) { const saved = (typeof S !== 'undefined' && S.settings && S.settings.bgFile) || ''; del.disabled = !!saved && saved === t.dataset.file; del.title = del.disabled ? tr('bg.inuse') : tr('bg.delete'); }
    }));
  }
  function note(t, bad) { cards.forEach((c) => { const n = $('.bgc-note', c); n.textContent = t || ''; n.classList.toggle('bad', !!bad); }); }
  function paintCard() {
    const d = window.glorySettingsDraft ? window.glorySettingsDraft() : cur; if (!d) return;
    paintLibState();
    cards.forEach((c) => {
      const name = $('.bgc-name', c), ico = $('.bgc-ico', c), prev = $('.bgc-prev', c), tag = $('.bgc-tag', c), vb = $('.bgc-vid', c);
      const locked = d.bgKind === 'video' && vip === false;
      const li = d.bgFile ? LIB.find((x) => x.file === d.bgFile) : null;
      name.textContent = d.bgKind === 'default' || !d.bgFile ? tr('bg.cur.default') : li ? `${libName(li)} · ${fmtSize(li.size)}` : tr(d.bgKind === 'video' ? 'bg.cur.video' : 'bg.cur.image');
      const custom = d.bgAudio === 'custom', hasVid = d.bgKind === 'video' && !!d.bgFile;
      $('.bgc-music', c).hidden = !custom; $('.bgc-volrow', c).hidden = $('.bgc-volhint', c).hidden = !(custom ? !!d.bgMusic : hasVid);
      $('.bgc-sndnote', c).textContent = custom ? (vip === false ? tr('bg.e.vipmusic') : d.bgMusic ? '' : tr('bg.snd.pick')) : hasVid ? tr('bg.snd.bgVideo') : tr('bg.snd.noSound');
      const mt = $('.bgc-mtag', c); mt.hidden = vip !== false; mt.textContent = tr('bg.premiumOnly2');
      prev.dataset.kind = d.bgKind; ico.style.backgroundImage = d.bgKind === 'image' && d.bgFile ? `url("${url(d.bgFile)}")` : '';
      $$('[data-bg]', c).forEach((b) => b.classList.toggle('on', b.dataset.bg === d.bgKind));
      tag.hidden = !(vip === false || locked); tag.textContent = tr('bg.premiumOnly'); tag.className = 'sc-tag warn bgc-tag';
      vb.classList.toggle('locked', vip === false); vb.title = vip === false ? tr('bg.e.vip') : '';
      $('.bgc-pick', c).hidden = d.bgColor !== 'custom'; $('.bgc-fit', c).hidden = d.bgKind === 'default' || !d.bgFile;
      const cn = $('.bgc-colnote', c);
      if (d.bgColor === 'auto') { const eff = window.bgEffAccent(d); cn.textContent = d.bgKind === 'default' || !d.bgFile ? tr('bg.autoNone') : eff ? tr('bg.autoIs', { c: eff }) : (d.bgKind + '|' + d.bgFile) in autoMap ? tr('bg.autoFail') : tr('bg.autoWait'); cn.hidden = false; }
      else if (d.bgColor === 'custom') { cn.textContent = tr('bg.c.hint'); cn.hidden = false; } else cn.hidden = true;
      if (locked && !$('.bgc-note', c).textContent) { const n = $('.bgc-note', c); n.textContent = tr('bg.locked'); n.classList.add('bad'); }
    });
  }
  function mount() {
    const first = $('[data-accents]'); const host = first && first.closest('.sc');
    if (host && !host.nextElementSibling?.classList.contains('bgc')) host.after(build());
    const adv = $('.tab[data-panel="look"]'); if (adv) adv.append(build());
    if (typeof I18N !== 'undefined') cards.forEach((c) => I18N.apply(c));
    paintCard(); loadLib();
  }
  window.addEventListener('glory-draft', paintCard);
  window.addEventListener('glory-bg-color', paintCard);
  if (glory.onSocial) glory.onSocial(() => { const was = vip; refreshVip().then(() => { if (was !== vip && cur) render(cur); paintCard(); }); });
  refreshVip().then(() => { if (cur) render(cur); paintCard(); });
  if (typeof langHooks !== 'undefined') langHooks.push(() => { cards.forEach((c) => { $('[data-bg=default]', c).textContent = tr('bg.default'); $('[data-bg=image]', c).textContent = tr('bg.image'); $('[data-bg=video]', c).textContent = tr('bg.video'); }); paintCard(); });
  mount();
  // Cài đặt có thể đã về trước khi file này nạp xong (lúc đó chưa có bgApply): áp nền + màu ngay bây giờ
  if (typeof S !== 'undefined' && S.settings && S.settings.bgKind) { render(S.settings); window.dispatchEvent(new Event('glory-bg-color')); }
})();
