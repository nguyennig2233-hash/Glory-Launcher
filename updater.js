// Tự cập nhật qua GitHub Releases. Chỉ chủ dự án phát hành (tạo release); máy người dùng chỉ nhận thông báo và tự chọn Cập nhật / Để sau / Bỏ qua.
//  - Bản cài (NSIS): dùng electron-updater -> tải và cài đè bản mới, có kiểm tra sha512 trong latest.yml.
//  - Bản portable (đóng gói): tự tải file .exe mới từ GitHub Release ngay trong launcher rồi thay đè chính nó và mở lại (selfupdate.js), không phải ra web.
//  - Chạy từ mã nguồn / không thay đè được: hỏi GitHub API, nút "Cập nhật" mở trang tải.
const https = require('https');

const cmp = (a, b) => {                                              // so sánh semver đơn giản: 1.2.3 > 1.2.0, bỏ tiền tố v và hậu tố -beta
  const p = (v) => String(v || '').replace(/^v/i, '').split('-')[0].split('.').map((x) => parseInt(x, 10) || 0);
  const x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0) ? 1 : -1; }
  return 0;
};
// Ghi chú phát hành (HTML hoặc markdown) -> vài dòng chữ thuần; giao diện chỉ dùng textContent nên không thể chèn mã
function cleanNotes(raw, max = 12) {
  let s = Array.isArray(raw) ? raw.map((r) => (r && r.note) || '').join('\n') : String(raw || '');
  s = s.replace(/<\s*br\s*\/?>/gi, '\n').replace(/<\/(p|li|h\d|div|ul|ol)>/gi, '\n').replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  return s.split(/\r?\n/).map((l) => l.replace(/^\s*(#{1,6}|[-*•+]|\d+\.)\s*/, '').replace(/[*_`]/g, '').trim()).filter(Boolean).slice(0, max).map((l) => l.slice(0, 220));
}

// Ghi chú do scripts/make-notes.js tạo có hai phần "## en" và "## vi": tách ra để giao diện chọn đúng ngôn ngữ (ghi chú kiểu khác thì chỉ có một danh sách chung)
function notesByLang(raw) {
  const lines = cleanNotes(Array.isArray(raw) ? raw : String(raw || ''), 60), out = {}; let cur = null;
  for (const l of lines) { const m = /^(en|vi)$/i.exec(l); if (m) { cur = m[1].toLowerCase(); out[cur] = []; } else if (cur) out[cur].push(l); }
  return out.en || out.vi ? out : null;
}
// pickAsset: chọn file .exe của bản phát hành từ danh sách assets của GitHub API (bỏ file .blockmap), lấy luôn sha256 nếu GitHub có cung cấp
function pickAsset(assets) {
  const a = (Array.isArray(assets) ? assets : []).find((x) => x && /\.exe$/i.test(String(x.name || '')) && !/blockmap/i.test(String(x.name)));
  if (!a || !a.browser_download_url) return null;
  const m = /^sha256:([0-9a-f]{64})$/i.exec(String(a.digest || ''));
  return { name: String(a.name), url: String(a.browser_download_url), size: +a.size > 0 ? +a.size : 0, sha256: m ? m[1].toLowerCase() : '' };
}
function Updater({ autoUpdater, ipcMain, send, current, repo, mode, isGameRunning, store, open, beforeInstall = () => {}, log = () => {}, fetchJson, selfUpdate = null, timers = { setTimeout, setInterval } }) {
  // mode: 'auto' (electron-updater) | 'portable' (tự tải + thay đè file exe, cần selfUpdate) | 'manual' (GitHub API + mở trang tải) | 'off'
  if (mode === 'portable' && !selfUpdate) mode = 'manual';
  const configured = !!(repo && repo.owner && repo.repo && !/^YOUR_/i.test(repo.owner));
  const releasePage = configured ? `https://github.com/${repo.owner}/${repo.repo}/releases/latest` : '';
  const st = { phase: 'idle', mode: configured ? mode : 'off', current, info: null, pct: 0, speed: 0, transferred: 0, total: 0, error: '', detail: '', note: '', page: releasePage, checkedAt: 0 };
  let manualAsset = null, manualInfo = null, busy = false, autoInstall = false, staged = '', dl = null, lastEmit = 0;
  const portableOn = () => st.mode === 'portable' && !!selfUpdate;
  const emit = () => send('upd:event', { ...st });
  const set = (p) => { Object.assign(st, p); emit(); };

  const getJson = fetchJson || ((url) => new Promise((ok, no) => {
    const rq = https.get(url, { headers: { 'User-Agent': 'glory-launcher', Accept: 'application/vnd.github+json' }, timeout: 12000 }, (r) => {
      let b = ''; r.on('data', (c) => { b += c; if (b.length > 2e6) rq.destroy(); });
      r.on('end', () => (r.statusCode === 200 ? (() => { try { ok(JSON.parse(b)); } catch (e) { no(e); } })() : no(Object.assign(new Error('http_' + r.statusCode), { code: 'http_' + r.statusCode }))));
    });
    rq.on('timeout', () => rq.destroy(new Error('timeout'))); rq.on('error', no);
  }));
  const found = (version, notes, url, date, size, asset) => {
    const skipped = store.get().skipped === version, byLang = notesByLang(notes);
    manualInfo = { version, notes: byLang ? (byLang.en || byLang.vi) : cleanNotes(notes), notesLang: byLang, date: date || '', url: url || '', size: +size > 0 ? +size : 0 };
    manualAsset = asset || null;                                     // asset giữ riêng (không gửi sang giao diện)
    set({ phase: 'available', info: manualInfo, skipped, error: '', detail: '', pct: 0, speed: 0, transferred: 0, total: 0 });
  };
  const exeSize = (files) => { const f = Array.isArray(files) ? (files.find((x) => x && /\.exe$/i.test(String(x.url || ''))) || files[0]) : null; return f ? +f.size || 0 : 0; };

  async function check(silent) {
    if (busy || st.mode === 'off' || st.phase === 'downloading' || st.phase === 'ready' || st.phase === 'installing') { if (st.mode === 'off' && !silent) set({ phase: 'error', error: 'notconfigured' }); return; }
    busy = true; set({ phase: 'checking', error: '' });
    try {
      if (st.mode === 'auto') {
        const r = await autoUpdater.checkForUpdates();               // sự kiện update-available / not-available sẽ cập nhật state
        if (!r) set({ phase: 'none', checkedAt: Date.now() });
      } else {
        const j = await getJson(`https://api.github.com/repos/${repo.owner}/${repo.repo}/releases/latest`);
        if (j && !j.draft && !j.prerelease && cmp(j.tag_name, current) > 0) { const asset = pickAsset(j.assets); found(String(j.tag_name).replace(/^v/i, ''), j.body, j.html_url, j.published_at, asset ? asset.size : 0, asset); }
        else set({ phase: 'none', checkedAt: Date.now() });
      }
    } catch (e) {
      log('[update]', e.message);
      set({ phase: silent ? 'idle' : 'error', error: e.code || e.message || 'net', checkedAt: Date.now() });
    } finally { busy = false; }
  }

  if (autoUpdater && st.mode === 'auto') {
    autoUpdater.autoDownload = false;                                // chỉ tải khi người dùng bấm Cập nhật
    autoUpdater.autoInstallOnAppQuit = true;                         // tải xong mà chọn "cài khi thoát" thì cài lúc đóng launcher
    autoUpdater.allowPrerelease = false; autoUpdater.allowDowngrade = false;
    autoUpdater.on('update-available', (i) => { if (cmp(i.version, current) > 0) found(i.version, i.releaseNotes, releasePage, i.releaseDate, exeSize(i.files)); else set({ phase: 'none', checkedAt: Date.now() }); });
    autoUpdater.on('update-not-available', () => set({ phase: 'none', checkedAt: Date.now() }));
    autoUpdater.on('download-progress', (p) => set({ phase: 'downloading', pct: Math.round(p.percent || 0), speed: Math.round(p.bytesPerSecond || 0), transferred: +p.transferred || 0, total: +p.total || 0 }));
    autoUpdater.on('update-downloaded', () => { set({ phase: 'ready', pct: 100, speed: 0, transferred: st.total || st.transferred }); if (autoInstall) install(); });
    autoUpdater.on('error', (e) => { log('[update]', e && e.message); if (st.phase === 'downloading' || st.phase === 'installing') set({ phase: 'error', error: 'download', detail: String((e && e.message) || '').split('\n')[0].slice(0, 140) }); });
  }

  ipcMain.handle('upd:state', () => ({ ...st }));
  ipcMain.handle('upd:check', async () => { await check(false); return { ...st }; });
  // Cài đặt: tắt lặng lẽ launcher, chạy bộ cài ở chế độ im lặng rồi mở lại launcher bản mới (người dùng không phải bấm gì thêm)
  function install() {
    if (st.phase !== 'ready' && st.phase !== 'error') return { ok: false };
    if (portableOn() && !staged) return { ok: false };
    if (isGameRunning()) { set({ phase: 'ready', error: '', note: 'ingame' }); return { ok: false, error: 'ingame' }; }
    set({ phase: 'installing', error: '', note: '' });
    timers.setTimeout(() => {
      try { beforeInstall(); if (portableOn()) selfUpdate.apply(staged); else autoUpdater.quitAndInstall(true, true); }
      catch (e) { log('[update] install', e && e.message); set({ phase: 'error', error: 'install', detail: String((e && e.message) || '').slice(0, 140) }); }
    }, 1500);
    return { ok: true };
  }
  // Bản portable: tải file .exe mới ngay trong launcher (thanh tiến trình), tải xong tự cài (tắt launcher -> thay đè file cũ -> mở lại)
  async function downloadPortable() {
    const a = manualAsset;
    if (!a) { if (manualInfo.url) open(manualInfo.url); return { ...st }; }          // bản phát hành không có file .exe: mở trang để tải tay
    if (!selfUpdate.canStage()) { set({ phase: 'error', error: 'notwritable', detail: '' }); return { ...st }; }
    autoInstall = true; staged = ''; lastEmit = 0;
    set({ phase: 'downloading', pct: 0, speed: 0, transferred: 0, total: a.size, error: '', detail: '' });
    try {
      dl = selfUpdate.download(a.url, manualInfo.version, { size: a.size, sha256: a.sha256, onProgress: (p) => {
        const now = Date.now(); if (p.pct < 100 && now - lastEmit < 250) return; lastEmit = now;          // không gửi sự kiện cho từng gói dữ liệu nhỏ
        set({ phase: 'downloading', pct: p.pct, speed: p.speed, transferred: p.transferred, total: p.total || a.size });
      } });
      const r = await dl.promise; staged = r.file;
      set({ phase: 'ready', pct: 100, speed: 0, transferred: st.total || st.transferred });
      if (autoInstall) install();
    } catch (e) { log('[update] download', e && e.message); set({ phase: 'error', error: 'download', detail: String((e && e.code) || (e && e.message) || '').split('\n')[0].slice(0, 140) }); }
    finally { dl = null; }
    return { ...st };
  }
  ipcMain.handle('upd:download', async () => {
    if ((st.phase !== 'available' && st.phase !== 'error') || !manualInfo) return { ...st };
    if (portableOn()) return downloadPortable();
    if (st.mode !== 'auto') { if (manualInfo.url) open(manualInfo.url); return { ...st }; }
    autoInstall = true;
    set({ phase: 'downloading', pct: 0, speed: 0, transferred: 0, total: 0, error: '', detail: '' });
    try { await autoUpdater.downloadUpdate(); }
    catch (e) { log('[update] download', e && e.message); set({ phase: 'error', error: 'download', detail: String((e && e.message) || '').split('\n')[0].slice(0, 140) }); }
    return { ...st };
  });
  ipcMain.handle('upd:install', () => install());
  ipcMain.handle('upd:page', () => { if (st.page) open(st.page); return true; });
  ipcMain.handle('upd:later', () => { if (st.phase === 'available') set({ phase: 'idle', info: st.info, snoozed: true }); return { ...st }; });
  ipcMain.handle('upd:skip', () => { if (st.info) store.set({ skipped: st.info.version }); set({ phase: 'idle' }); return { ...st }; });

  const start = () => { if (st.mode === 'off') return; timers.setTimeout(() => check(true), 6000); timers.setInterval(() => check(true), 4 * 3600 * 1000); };
  return { check, start, state: () => ({ ...st }) };
}
module.exports = { Updater, cmp, cleanNotes, notesByLang, pickAsset };
