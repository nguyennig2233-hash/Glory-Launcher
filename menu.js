// Thiết kế menu chính (kiểu FancyMenu + CustomMainMenu): nhiều bộ cục (preset) ở ROOT/menu/layouts/<id>.json, mục lục ROOT/menu/index.json, ảnh dùng chung ở ROOT/menu/images/mi-xxxx.png.
// Trước khi vào game, sync() chép layout vào <game>/config/glory-menu/layout.json (mod Glory đọc file này) và đóng gói ảnh thành resource pack
// GloryMenu.zip (assets/glory/textures/menu/...) để game tự nạp ảnh. Xuất / nhập .zip để dùng trên máy khác.
'use strict';
const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

const PACK = 'GloryMenu.zip', WALL = 'GloryWall.zip';
const VANILLA = ['menu.singleplayer', 'menu.multiplayer', 'menu.online', 'menu.options', 'menu.quit', 'narrator.button.language', 'narrator.button.accessibility'];
const ACTIONS = ['none', 'singleplayer', 'multiplayer', 'options', 'quit', 'url', 'server'];
const AX = ['left', 'center', 'right'], AY = ['top', 'middle', 'bottom'], ALIGN = ['left', 'center', 'right'];
const IMG_RE = /^mi-[a-z0-9]{6,12}\.png$/, ID_RE = /^[a-z0-9]{3,12}$/, PID_RE = /^m[a-z0-9]{5,12}$/, COLOR_RE = /^#[0-9a-fA-F]{6}$/, SRV_RE = /^[a-z0-9._\-]{1,100}(:\d{1,5})?$/i;
const MAX_EL = 60, MAX_IMG = 40, MAX_PRESETS = 20, MAX_IMG_BYTES = 6 * 1048576, MAX_W = 2048, MAX_H = 8192, MAX_ZIP = 120 * 1048576;

const num = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d; };
const str = (v, n, d = '') => String(v == null ? d : v).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
const isPng = (b) => b && b.length > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
const dims = (b) => (isPng(b) ? { w: b.readUInt32BE(16), h: b.readUInt32BE(20) } : null);
const urlOk = (u) => /^https?:\/\/[^\s]{3,280}$/i.test(u);
const rid = (p) => p + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 6);

module.exports = ({ ROOT }) => {
  const dir = () => path.join(ROOT(), 'menu'), imgDir = () => path.join(dir(), 'images'), layDir = () => path.join(dir(), 'layouts'), indexFile = () => path.join(dir(), 'index.json');
  const images = () => { try { return fs.readdirSync(imgDir()).filter((n) => IMG_RE.test(n)); } catch { return []; } };
  const imgInfo = (f) => { try { const d = dims(fs.readFileSync(path.join(imgDir(), f))); return d ? { file: f, w: d.w, h: d.h } : null; } catch { return null; } };
  const list = () => images().map(imgInfo).filter(Boolean);

  const geo = (e, d) => ({ ax: AX.includes(e.ax) ? e.ax : d.ax, ay: AY.includes(e.ay) ? e.ay : d.ay, x: num(e.x, -4000, 4000, d.x), y: num(e.y, -4000, 4000, d.y), w: num(e.w, 1, 2000, d.w), h: num(e.h, 1, 2000, d.h) });
  const common = (e) => ({ name: str(e.name, 24), visible: e.visible !== false, locked: !!e.locked, opacity: num(e.opacity, 0, 100, 100), fade: num(e.fade, 0, 5000, 0), delay: num(e.delay, 0, 10000, 0) });
  const act = (e) => {
    let action = ACTIONS.includes(e.action) ? e.action : 'none', value = '';
    if (action === 'url') value = urlOk(String(e.value || '')) ? String(e.value).slice(0, 300) : '';
    else if (action === 'server') value = SRV_RE.test(String(e.value || '')) ? String(e.value) : '';
    if ((action === 'url' || action === 'server') && !value) action = 'none';
    return { action, value, tooltip: str(e.tooltip, 120) };
  };

  // Làm sạch layout nhận từ giao diện / file nhập: chỉ giữ trường hợp lệ, chặn giá trị lạ. Nút gốc dùng độ lệch (dx, dy) so với vị trí gốc của game nên đúng ở mọi cỡ cửa sổ.
  function sanitize(raw) {
    const L = raw && typeof raw === 'object' ? raw : {}, T = L.title && typeof L.title === 'object' ? L.title : {}, have = new Set(images());
    const vanilla = {};
    for (const k of VANILLA) {
      const v = T.vanilla && T.vanilla[k]; if (!v || typeof v !== 'object') continue;
      vanilla[k] = { hide: !!v.hide, dx: num(v.dx, -4000, 4000, 0), dy: num(v.dy, -4000, 4000, 0), w: num(v.w, 0, 2000, 0), h: num(v.h, 0, 2000, 0), label: str(v.label, 60) };
    }
    const els = [], seen = new Set();
    for (const e of Array.isArray(T.elements) ? T.elements.slice(0, MAX_EL) : []) {
      if (!e || typeof e !== 'object') continue;
      let id = str(e.id, 12).toLowerCase(); if (!ID_RE.test(id) || seen.has(id)) id = 'e' + Math.random().toString(36).slice(2, 8); seen.add(id);
      const c = common(e);
      if (e.type === 'button') {
        els.push({ id, type: 'button', ...c, label: str(e.label, 60, 'Button'), ...act(e), ...geo(e, { ax: 'center', ay: 'top', x: -100, y: 200, w: 200, h: 20 }) });
      } else if (e.type === 'text') {
        els.push({ id, type: 'text', ...c, text: str(e.text, 200, 'Text'), color: COLOR_RE.test(e.color) ? e.color.toLowerCase() : '#ffffff', shadow: e.shadow !== false, size: num(e.size, 1, 8, 1), align: ALIGN.includes(e.align) ? e.align : 'left', ...geo(e, { ax: 'center', ay: 'top', x: -50, y: 20, w: 100, h: 10 }) });
      } else if (e.type === 'image') {
        const f = String(e.file || ''); if (!IMG_RE.test(f) || !have.has(f)) continue; const info = imgInfo(f); if (!info) continue;
        let frames = num(e.frames, 1, 120, 1); if (info.h % frames) frames = 1;
        const fh = info.h / frames;
        els.push({ id, type: 'image', ...c, file: f, iw: info.w, ih: info.h, frames, fps: num(e.fps, 1, 60, 10), hover: num(e.hover, 100, 140, 100), ...act(e), ...geo(e, { ax: 'center', ay: 'top', x: -32, y: 20, w: Math.min(info.w, 128), h: Math.min(Math.round(fh), 128) }) });
      }
    }
    return { version: 2, name: str(L.name, 40), title: { vanilla, elements: els } };
  }
  const empty = () => ({ version: 2, name: '', title: { vanilla: {}, elements: [] } });
  const isEmpty = (L) => !L.title.elements.length && !Object.keys(L.title.vanilla).length;

  // ---- nhiều bộ cục (preset) ----
  const readIdx = () => { try { const j = JSON.parse(fs.readFileSync(indexFile(), 'utf8')); return { active: String(j.active || ''), presets: (Array.isArray(j.presets) ? j.presets : []).filter((p) => p && PID_RE.test(p.id)).map((p) => ({ id: p.id, name: str(p.name, 40, 'Menu') })) }; } catch { return { active: '', presets: [] }; } };
  const writeIdx = (x) => { fs.mkdirSync(dir(), { recursive: true }); fs.writeFileSync(indexFile(), JSON.stringify(x)); };
  const layFile = (id) => path.join(layDir(), id + '.json');
  const readLay = (id) => { try { return sanitize(JSON.parse(fs.readFileSync(layFile(id), 'utf8'))); } catch { return empty(); } };
  const writeLay = (id, L) => { fs.mkdirSync(layDir(), { recursive: true }); fs.writeFileSync(layFile(id), JSON.stringify(L)); };
  function index() {
    let x = readIdx();
    if (!x.presets.length) {                                           // lần đầu (hoặc nâng cấp từ bản 1.0.8 chỉ có layout.json)
      const id = rid('m'); let L = empty(); try { const old = path.join(dir(), 'layout.json'); if (fs.existsSync(old)) L = migrate(JSON.parse(fs.readFileSync(old, 'utf8'))); } catch {}
      writeLay(id, L); x = { active: id, presets: [{ id, name: 'Menu 1' }] }; writeIdx(x);
    }
    if (!x.presets.some((p) => p.id === x.active)) { x.active = x.presets[0].id; writeIdx(x); }
    return x;
  }
  // bản 1.0.8: nút gốc có x,y tuyệt đối -> đổi sang độ lệch so với vị trí gốc
  const V0 = { 'menu.singleplayer': [-100, 108], 'menu.multiplayer': [-100, 132], 'menu.online': [-100, 156], 'menu.options': [-100, 184], 'menu.quit': [2, 184] };
  function migrate(o) {
    try { const v = o.title && o.title.vanilla; if (v && o.version !== 2) for (const k of Object.keys(v)) { const b = V0[k]; if (!b || !v[k].moved) { delete v[k].moved; if (!v[k].moved) v[k] = { hide: !!v[k].hide }; continue; } v[k] = { hide: !!v[k].hide, dx: (v[k].x || 0) - b[0], dy: (v[k].y || 0) - b[1], w: v[k].w, h: v[k].h }; } } catch {}
    return sanitize(o);
  }
  const state = () => { const x = index(); return { active: x.active, presets: x.presets, layout: readLay(x.active), images: list() }; };
  function load() { return readLay(index().active); }
  function save(raw) { const x = index(), L = sanitize(raw); writeLay(x.active, L); return L; }
  function select(id) { const x = index(); if (!x.presets.some((p) => p.id === id)) throw new Error('mn_preset'); x.active = id; writeIdx(x); return state(); }
  function createPreset(name, raw) {
    const x = index(); if (x.presets.length >= MAX_PRESETS) throw new Error('mn_pmax');
    const id = rid('m'); writeLay(id, raw ? sanitize(raw) : empty()); x.presets.push({ id, name: str(name, 40, 'Menu ' + (x.presets.length + 1)) }); x.active = id; writeIdx(x); return state();
  }
  function renamePreset(id, name) { const x = index(), p = x.presets.find((q) => q.id === id); if (!p) throw new Error('mn_preset'); p.name = str(name, 40, p.name); writeIdx(x); return state(); }
  function removePreset(id) {
    const x = index(); if (!x.presets.some((p) => p.id === id)) throw new Error('mn_preset');
    try { fs.unlinkSync(layFile(id)); } catch {} x.presets = x.presets.filter((p) => p.id !== id);
    if (!x.presets.length) { writeIdx({ active: '', presets: [] }); return state(); }
    if (x.active === id) x.active = x.presets[0].id; writeIdx(x); return state();
  }

  function putImage(buf) {
    if (!isPng(buf) || buf.length > MAX_IMG_BYTES) throw new Error('mn_png');
    const d = dims(buf); if (!d.w || !d.h || d.w > MAX_W || d.h > MAX_H) throw new Error('mn_png');
    if (images().length >= MAX_IMG) throw new Error('mn_max');
    const file = 'mi-' + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 6) + '.png';
    fs.mkdirSync(imgDir(), { recursive: true }); fs.writeFileSync(path.join(imgDir(), file), buf); return { file, w: d.w, h: d.h };
  }
  function delImage(file) {
    if (!IMG_RE.test(file)) throw new Error('mn_file'); try { fs.unlinkSync(path.join(imgDir(), file)); } catch {}
    for (const p of index().presets) { const L = readLay(p.id); const n = L.title.elements.length; L.title.elements = L.title.elements.filter((e) => e.file !== file); if (L.title.elements.length !== n) writeLay(p.id, L); }
    return state();
  }
  function imageData(file) { if (!IMG_RE.test(file)) throw new Error('mn_file'); return fs.readFileSync(path.join(imgDir(), file)).toString('base64'); }

  function exportTo(file) {
    const x = index(), L = load(), zip = new AdmZip(); if (isEmpty(L)) throw new Error('mn_empty');
    L.name = (x.presets.find((p) => p.id === x.active) || {}).name || '';
    zip.addFile('glory-menu/layout.json', Buffer.from(JSON.stringify(L, null, 2)));
    for (const e of L.title.elements) if (e.type === 'image') { try { zip.addFile('glory-menu/images/' + e.file, fs.readFileSync(path.join(imgDir(), e.file))); } catch {} }
    zip.writeZip(file); return L.title.elements.length;
  }
  function importFrom(file) {
    if (fs.statSync(file).size > MAX_ZIP) throw new Error('mn_big');
    const zip = new AdmZip(file); let layout = null; const imgs = [];
    for (const e of zip.getEntries()) {
      if (e.isDirectory) continue; const n = e.entryName.replace(/\\/g, '/');
      if (n === 'glory-menu/layout.json') { try { layout = JSON.parse(e.getData().toString('utf8')); } catch {} }
      else { const m = /^glory-menu\/images\/(mi-[a-z0-9]{6,12}\.png)$/.exec(n); if (m && e.header.size <= MAX_IMG_BYTES) imgs.push([m[1], e]); }
    }
    if (!layout) throw new Error('mn_noimport');
    fs.mkdirSync(imgDir(), { recursive: true }); let added = 0;
    for (const [f, e] of imgs) { const b = e.getData(), d = dims(b); if (!d || d.w > MAX_W || d.h > MAX_H) continue; if (!fs.existsSync(path.join(imgDir(), f)) && images().length >= MAX_IMG) continue; fs.writeFileSync(path.join(imgDir(), f), b); added++; }
    const L = migrate(layout), s = createPreset(str(layout.name, 40, 'Imported'), L); return { elements: L.title.elements.length, images: added, state: s };
  }

  // ---- hình nền (ảnh hoặc ảnh động) ----
  // ROOT/menu/bg/: bg.json + f0.png, f1.png, ... (mod Glory Menu đọc đúng thư mục này sau khi chép vào config/glory-menu/bg).
  const bgDir = () => path.join(dir(), 'bg');
  const BG_CAP = 100 * 1048576, BG_MAX_FRAMES = 120, BG_FRAME_BYTES = 6 * 1048576;
  const FITS = ['cover', 'contain', 'stretch'];
  const bgMeta = () => { try { const m = JSON.parse(fs.readFileSync(path.join(bgDir(), 'bg.json'), 'utf8')); return m && Array.isArray(m.delays) && m.delays.length ? m : null; } catch { return null; } };
  const bgInfo = (m) => (m ? { has: true, on: !!m.on, w: m.w, h: m.h, n: m.delays.length, ms: m.delays.reduce((a, b) => a + b, 0), fit: m.fit, dim: m.dim, speed: m.speed, mb: Math.round((m.w * m.h * 4 * m.delays.length) / 1048576), delays: m.delays } : { has: false, on: false });
  const bgState = () => bgInfo(bgMeta());
  let stage = null;
  function bgBegin(meta) {
    const w = num(meta && meta.w, 0, 4096, 0), h = num(meta && meta.h, 0, 4096, 0), d = Array.isArray(meta && meta.delays) ? meta.delays.slice(0, BG_MAX_FRAMES).map((v) => num(v, 20, 10000, 100)) : [];
    if (w < 16 || h < 16 || !d.length || w * h * 4 * d.length > BG_CAP) throw new Error('mn_bgbig');
    const tmp = bgDir() + '.tmp'; fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
    stage = { tmp, w, h, delays: d, next: 0, fit: FITS.includes(meta.fit) ? meta.fit : 'cover', dim: num(meta.dim, 0, 90, 0), speed: num(meta.speed, 10, 500, 100) };
    return { n: d.length };
  }
  function bgFrame(i, buf) {
    if (!stage || i !== stage.next || i >= stage.delays.length) throw new Error('mn_bgseq');
    if (!isPng(buf) || buf.length > BG_FRAME_BYTES) throw new Error('mn_png');
    const d = dims(buf); if (d.w !== stage.w || d.h !== stage.h) throw new Error('mn_png');
    fs.writeFileSync(path.join(stage.tmp, 'f' + i + '.png'), buf); stage.next++; return stage.next;
  }
  function bgEnd() {
    if (!stage || stage.next !== stage.delays.length) throw new Error('mn_bgseq');
    const st = stage; stage = null;
    fs.writeFileSync(path.join(st.tmp, 'bg.json'), JSON.stringify({ on: true, w: st.w, h: st.h, fit: st.fit, dim: st.dim, speed: st.speed, delays: st.delays }));
    fs.rmSync(bgDir(), { recursive: true, force: true }); fs.renameSync(st.tmp, bgDir()); return bgState();
  }
  function bgCfg(c) {
    const m = bgMeta(); if (!m) throw new Error('mn_nobg'); c = c && typeof c === 'object' ? c : {};
    if ('on' in c) m.on = !!c.on; if (FITS.includes(c.fit)) m.fit = c.fit; if ('dim' in c) m.dim = num(c.dim, 0, 90, m.dim || 0); if ('speed' in c) m.speed = num(c.speed, 10, 500, m.speed || 100);
    fs.writeFileSync(path.join(bgDir(), 'bg.json'), JSON.stringify(m)); return bgInfo(m);
  }
  function bgClear() { stage = null; fs.rmSync(bgDir(), { recursive: true, force: true }); fs.rmSync(bgDir() + '.tmp', { recursive: true, force: true }); return bgState(); }
  function bgFrameData(i) { const m = bgMeta(); if (!m || !Number.isInteger(i) || i < 0 || i >= m.delays.length) throw new Error('mn_file'); return fs.readFileSync(path.join(bgDir(), 'f' + i + '.png')).toString('base64'); }

  // PNG trong suốt 16x16: gói GloryWall.zip dùng nó thay 6 mặt panorama để hình nền (mod vẽ phía sau) lộ ra
  const crcT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const t = Buffer.from(type, 'ascii'), len = Buffer.alloc(4), crc = Buffer.alloc(4); len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, crc]); };
  function clearPng() {
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(16, 0); ihdr.writeUInt32BE(16, 4); ihdr[8] = 8; ihdr[9] = 6;
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', require('zlib').deflateSync(Buffer.alloc(16 * (1 + 64)))), chunk('IEND', Buffer.alloc(0))]);
  }
  function wallPack(file) {
    const zip = new AdmZip(); zip.addFile('pack.mcmeta', Buffer.from(JSON.stringify({ pack: { pack_format: 55, description: 'Glory menu wallpaper', supported_formats: { min_inclusive: 15, max_inclusive: 99 } } })));
    const png = clearPng(); for (let i = 0; i < 6; i++) zip.addFile(`assets/minecraft/textures/gui/title/background/panorama_${i}.png`, png);
    fs.mkdirSync(path.dirname(file), { recursive: true }); zip.writeZip(file);
  }

  // ---- đưa vào game ----
  // top = true: đặt cuối danh sách (độ ưu tiên cao nhất) để thắng cả pack texture của người dùng
  function setPack(optFile, packFile, on, top) {
    let txt = ''; try { txt = fs.readFileSync(optFile, 'utf8'); } catch { if (!on) return; }
    const mm = /^resourcePacks:(.*)$/m.exec(txt); let arr = ['vanilla'];
    if (mm) { try { const j = JSON.parse(mm[1]); if (Array.isArray(j)) arr = j; } catch {} }
    const id = 'file/' + packFile, had = arr.includes(id); if (had === on && !(on && top && arr[arr.length - 1] !== id)) return;
    arr = arr.filter((x) => x !== id); if (on) { if (top) arr.push(id); else arr.splice(Math.min(1, arr.length), 0, id); }   // không top: ngay sau "vanilla", các pack texture khác nằm trên và thắng
    const line = 'resourcePacks:' + JSON.stringify(arr);
    txt = mm ? txt.replace(mm[0], line) : (txt && !txt.endsWith('\n') ? txt + '\n' : txt) + line + '\n';
    fs.mkdirSync(path.dirname(optFile), { recursive: true }); fs.writeFileSync(optFile, txt);
  }
  // opt.mod === false: phiên bản / bộ nạp này không có mod Glory Menu thì không bật gì cả (nếu không panorama sẽ bị làm trong suốt mà không có hình nền)
  function sync(on, instDir, log, opt) {
    const cfgDir = path.join(instDir, 'config', 'glory-menu'), cfg = path.join(cfgDir, 'layout.json'), zipF = path.join(instDir, 'resourcepacks', PACK), wallF = path.join(instDir, 'resourcepacks', WALL), opts = path.join(instDir, 'options.txt');
    const modOk = !(opt && opt.mod === false), say = (m) => { if (log) log(m); };
    const rm = (f) => { try { fs.rmSync(f, { recursive: true, force: true }); } catch {} };
    let any = false;
    try {
      const L = load(), useLay = on && modOk && !isEmpty(L);
      if (!useLay) { rm(cfg); rm(zipF); try { setPack(opts, PACK, false); } catch {} }
      else {
        fs.mkdirSync(cfgDir, { recursive: true }); fs.writeFileSync(cfg, JSON.stringify(L));
        const used = [...new Set(L.title.elements.filter((e) => e.type === 'image').map((e) => e.file))];
        if (used.length) {
          const zip = new AdmZip(); zip.addFile('pack.mcmeta', Buffer.from(JSON.stringify({ pack: { pack_format: 55, description: 'Glory menu images', supported_formats: { min_inclusive: 15, max_inclusive: 99 } } })));
          for (const f of used) { try { zip.addFile('assets/glory/textures/menu/' + f, fs.readFileSync(path.join(imgDir(), f))); } catch {} }
          fs.mkdirSync(path.dirname(zipF), { recursive: true }); zip.writeZip(zipF); setPack(opts, PACK, true);
        } else { rm(zipF); setPack(opts, PACK, false); }
        say(`Menu layout: ${L.title.elements.length} elements, ${used.length} images`); any = true;
      }
    } catch (e) { say(`Menu layout: ${e.message}`); }
    try {
      const m = bgMeta(), dst = path.join(cfgDir, 'bg'), useWall = modOk && m && m.on && m.delays.every((_, i) => fs.existsSync(path.join(bgDir(), 'f' + i + '.png')));
      if (!useWall) { rm(dst); rm(wallF); setPack(opts, WALL, false); if (m && m.on && !modOk) say('Menu wallpaper: this game version has no Glory Menu mod, so the wallpaper is off'); }
      else {
        fs.mkdirSync(dst, { recursive: true });
        const keep = new Set(['bg.json']); for (let i = 0; i < m.delays.length; i++) keep.add('f' + i + '.png');
        for (const n of fs.readdirSync(dst)) if (!keep.has(n)) rm(path.join(dst, n));
        for (const n of keep) { if (n === 'bg.json') continue; const a = path.join(bgDir(), n), b = path.join(dst, n); let same = false; try { same = fs.statSync(a).size === fs.statSync(b).size; } catch {} if (!same) fs.copyFileSync(a, b); }
        fs.copyFileSync(path.join(bgDir(), 'bg.json'), path.join(dst, 'bg.json'));   // bg.json ghi sau cùng: mod nạp lại khi file này đổi
        if (!fs.existsSync(wallF)) wallPack(wallF);
        setPack(opts, WALL, true, true); say(`Menu wallpaper: ${m.delays.length} frame(s) ${m.w}x${m.h}`); any = true;
      }
    } catch (e) { say(`Menu wallpaper: ${e.message}`); }
    return any;
  }
  return { bgState, bgBegin, bgFrame, bgEnd, bgCfg, bgClear, bgFrameData, sanitize, state, load, save, empty, list, select, createPreset, renamePreset, removePreset, putImage, delImage, imageData, exportTo, importFrom, sync, VANILLA, ACTIONS };
};
