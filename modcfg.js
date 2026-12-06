// Cài đặt mod Glory ngay trong launcher: đọc / ghi config/glorypvp/profiles/default.json và glory/menu.properties của instance.
// Mod đang chạy sẽ tự nạp lại khi file đổi (GloryConfig.poll), nên chỉnh xong là có hiệu lực, không cần mở menu trong game.
const fs = require('fs');
const path = require('path');

const BG_EXT = /\.(png|jpe?g|gif|mp4|m4v|mov|webm|mkv)$/i;
const IMG_EXT = /\.(png|jpe?g|gif)$/i;
const MAX_FILE = 300 * 1024 * 1024;
const ACCENTS = 9;

module.exports = ({ ipcMain, dialog, getWin, gameDir }) => {
  let manifest = null;
  const man = () => {
    if (manifest) return manifest;
    const map = new Map();
    try { for (const m of JSON.parse(fs.readFileSync(path.join(__dirname, 'renderer', 'mod-manifest.json'), 'utf8')).mods || []) if (!map.has(m.n)) map.set(m.n, m); } catch {}
    return (manifest = map);
  };
  const profFile = () => path.join(gameDir(), 'config', 'glorypvp', 'profiles', 'default.json');
  const bgDir = () => path.join(gameDir(), 'glory', 'backgrounds');
  const propFile = () => path.join(gameDir(), 'glory', 'menu.properties');
  const writeAtomic = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); const t = file + '.tmp' + process.pid; fs.writeFileSync(t, text); fs.renameSync(t, file); };
  const readJson = () => { try { const j = JSON.parse(fs.readFileSync(profFile(), 'utf8')); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch { return {}; } };
  const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };

  // ---- module settings ----
  ipcMain.handle('modcfg:manifest', () => ({ mods: [...man().values()] }));
  ipcMain.handle('modcfg:get', () => {
    const j = readJson(), out = {};
    for (const [n] of man()) { const o = j[n]; if (o && typeof o === 'object') out[n] = { enabled: typeof o.enabled === 'boolean' ? o.enabled : undefined, value: typeof o.value === 'number' ? o.value : undefined, index: Number.isInteger(o.index) ? o.index : undefined }; }
    return { values: out, exists: fs.existsSync(profFile()) };
  });
  ipcMain.handle('modcfg:set', (_e, patch) => {
    if (!patch || typeof patch !== 'object') return { error: 'bad' };
    const j = readJson(), M = man(); let n = 0;
    for (const [name, p] of Object.entries(patch)) {
      const m = M.get(name); if (!m || !p || typeof p !== 'object') continue;
      const o = j[name] && typeof j[name] === 'object' ? j[name] : {};
      if (typeof p.enabled === 'boolean') o.enabled = p.enabled;
      if (m.v != null && p.value != null) o.value = num(p.value, m.min, m.max, m.v);
      if (m.o && p.index != null) o.index = Math.max(0, Math.min(m.o.length - 1, Math.trunc(Number(p.index)) || 0));
      j[name] = o; n++;
    }
    if (n) writeAtomic(profFile(), JSON.stringify(j, null, 2));
    return { ok: true, n };
  });
  ipcMain.handle('modcfg:reset', (_e, names) => {          // quay về mặc định: xóa key khỏi file, mod giữ mặc định của nó
    const j = readJson(), M = man();
    for (const n of Array.isArray(names) ? names : []) if (M.has(n)) delete j[n];
    writeAtomic(profFile(), JSON.stringify(j, null, 2)); return { ok: true };
  });

  // ---- animated menu background ----
  const esc = (s) => String(s).replace(/[\\:=#! ]/g, (c) => '\\' + c).replace(/[^\x20-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  const unesc = (s) => s.replace(/\\u([0-9a-fA-F]{4})/g, (_m, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\(.)/g, '$1');
  const readProps = () => {
    const d = { bg: '', dim: 35, speed: 100, vol: 50, accent: 0, glow: true };
    try {
      for (const line of fs.readFileSync(propFile(), 'utf8').split(/\r?\n/)) {
        const m = /^([A-Za-z]+)=(.*)$/.exec(line); if (!m) continue;
        const v = unesc(m[2]);
        if (m[1] === 'bg') d.bg = v; else if (m[1] === 'glow') d.glow = v !== 'false'; else if (m[1] in d) d[m[1]] = num(v, 0, 1000, d[m[1]]);
      }
    } catch {}
    return d;
  };
  const clampProps = (p) => ({ bg: String(p.bg || ''), dim: num(p.dim, 0, 90, 35), speed: num(p.speed, 25, 200, 100), vol: num(p.vol, 0, 100, 50), accent: Math.round(num(p.accent, 0, ACCENTS - 1, 0)), glow: p.glow !== false });
  const writeProps = (p) => writeAtomic(propFile(), ['# Glory menu look', `bg=${esc(p.bg)}`, `dim=${p.dim}`, `speed=${p.speed}`, `vol=${p.vol}`, `accent=${p.accent}`, `glow=${p.glow}`, ''].join('\n'));
  const kind = (n) => (/\.gif$/i.test(n) ? 'gif' : /\.(mp4|m4v|mov|webm|mkv)$/i.test(n) ? 'video' : 'image');
  const list = () => {
    try { return fs.readdirSync(bgDir(), { withFileTypes: true }).filter((e) => e.isFile() && BG_EXT.test(e.name)).map((e) => ({ name: e.name, kind: kind(e.name), size: fs.statSync(path.join(bgDir(), e.name)).size })).sort((a, b) => a.name.localeCompare(b.name)); } catch { return []; }
  };
  const safeName = (n) => { const b = path.basename(String(n || '')); return b && b === n && BG_EXT.test(b) && !/[\\/]/.test(b) ? b : null; };

  ipcMain.handle('modcfg:bgGet', () => ({ ...readProps(), files: list() }));
  ipcMain.handle('modcfg:bgSet', (_e, p) => {
    const cur = readProps(), nx = clampProps({ ...cur, ...(p || {}) });
    if (nx.bg && !safeName(nx.bg)) nx.bg = '';
    if (nx.bg && !fs.existsSync(path.join(bgDir(), nx.bg))) nx.bg = '';
    writeProps(nx); return { ...nx, files: list() };
  });
  ipcMain.handle('modcfg:bgAdd', async () => {
    const r = await dialog.showOpenDialog(getWin(), { properties: ['openFile', 'multiSelections'], filters: [{ name: 'Image / GIF / Video', extensions: ['png', 'jpg', 'jpeg', 'gif', 'mp4', 'm4v', 'mov', 'webm', 'mkv'] }] });
    if (r.canceled || !r.filePaths.length) return { canceled: true };
    fs.mkdirSync(bgDir(), { recursive: true });
    let last = '', big = 0;
    for (const src of r.filePaths.slice(0, 12)) {
      if (!BG_EXT.test(src)) continue;
      let st; try { st = fs.statSync(src); } catch { continue; }
      if (!st.isFile()) continue;
      if (st.size > MAX_FILE) { big++; continue; }
      let base = path.basename(src).replace(/[^A-Za-z0-9._-]/g, '_'); if (base.length > 80) base = base.slice(-80);
      let name = base, i = 1; const ext = path.extname(base), stem = path.basename(base, ext);
      while (fs.existsSync(path.join(bgDir(), name))) name = `${stem}-${i++}${ext}`;
      fs.copyFileSync(src, path.join(bgDir(), name)); last = name;
    }
    if (last) writeProps(clampProps({ ...readProps(), bg: last }));
    return { added: last, tooBig: big, ...readProps(), files: list() };
  });
  ipcMain.handle('modcfg:bgDel', (_e, name) => {
    const n = safeName(name); if (!n) return { error: 'bad' };
    try { fs.unlinkSync(path.join(bgDir(), n)); } catch {}
    const p = readProps(); if (p.bg === n) { p.bg = ''; writeProps(clampProps(p)); }
    return { ...readProps(), files: list() };
  });
  ipcMain.handle('modcfg:bgThumb', (_e, name) => {          // ảnh xem trước (ảnh / GIF nhỏ hơn 4 MB); video không có
    const n = safeName(name); if (!n || !IMG_EXT.test(n)) return null;
    try { const f = path.join(bgDir(), n), st = fs.statSync(f); if (st.size > 4 * 1024 * 1024) return null; const mime = /\.png$/i.test(n) ? 'image/png' : /\.gif$/i.test(n) ? 'image/gif' : 'image/jpeg'; return `data:${mime};base64,${fs.readFileSync(f).toString('base64')}`; } catch { return null; }
  });
  ipcMain.handle('modcfg:openFolder', async () => { const { shell } = require('electron'); fs.mkdirSync(bgDir(), { recursive: true }); return shell.openPath(bgDir()); });
};
