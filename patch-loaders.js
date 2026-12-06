// Thêm Iris + OptiFine vào bảng chọn phiên bản, và tab "Modpack": mỗi modpack cài từ trang Mod thành một bản riêng.
// Chạy:  node patch-loaders.js "<thư mục glory-launcher>"   (thư mục có main.js)
const fs = require('fs'), path = require('path');
const dir = process.argv[2], rd = dir && path.join(dir, 'renderer');
if (!dir || !fs.existsSync(path.join(dir, 'main.js')) || !fs.existsSync(rd)) { console.log('Dùng: node patch-loaders.js "<thư mục glory-launcher>"  (thư mục có main.js và thư mục renderer)'); process.exit(1); }
let ok = true;
const bak = (f) => { if (!fs.existsSync(f + '.bak9')) fs.copyFileSync(f, f + '.bak9'); };
const step = (name, fn) => { try { console.log('OK   ' + (fn() || name)); } catch (e) { ok = false; console.log('FAIL ' + name + ': ' + e.message); } };
const rdf = (f) => fs.readFileSync(f, 'utf8');
// edits: [tên, cũ, mới] — mỗi chuỗi cũ phải có đúng 1 chỗ (hoặc all=true). Có marker thì coi như đã vá.
function edit(file, marker, edits) {
  let s = rdf(file); const eol = s.includes('\r\n'); if (eol) s = s.replace(/\r\n/g, '\n');
  if (s.includes(marker)) return path.basename(file) + ' đã vá rồi';
  for (const [name, a, b, all] of edits) {
    const n = s.split(a).length - 1;
    if (n < 1 || (!all && n > 1)) throw new Error(path.basename(file) + ': không khớp "' + name + '" (' + n + ' chỗ). Gửi mình file ' + path.basename(file) + ' hiện tại');
    s = s.split(a).join(b);
  }
  bak(file); fs.writeFileSync(file, eol ? s.replace(/\n/g, '\r\n') : s); return path.basename(file) + ' đã vá';
}
const here = (f) => path.join(__dirname, f);

step('chép file mới', () => {
  fs.copyFileSync(here('loaders.js'), path.join(dir, 'loaders.js'));
  fs.copyFileSync(here('i18n-loaders.js'), path.join(rd, 'i18n-loaders.js'));
  return 'đã chép loaders.js, renderer/i18n-loaders.js';
});

// ---------- main.js ----------
step('main.js', () => edit(path.join(dir, 'main.js'), 'effOf(', [
  ['LOADERS', "const LOADERS = ['fabric', 'forge', 'vanilla'];", "const LOADERS = ['fabric', 'forge', 'iris', 'optifine', 'vanilla', 'modpack'];\nlet L = null;                                            // loaders.js: Iris / OptiFine / Modpack\nlet packOv = null;                                       // đang cài modpack: tạm trỏ mọi thứ vào thư mục của modpack"],
  ['instKey', "const instKey = (ver, loader) => (loader === 'fabric' || !loader ? ver : `${ver}-${loader}`);",
`const instKey = (ver, loader) => (loader === 'fabric' || !loader ? ver : \`\${ver}-\${loader}\`);
// Bản đang chọn -> { sel: lựa chọn của người dùng, ver, loader: bộ nạp thật (fabric / forge / vanilla), key: thư mục game, pack }
function effOf(s) {
  const sel = LOADERS.includes(s.loader) ? s.loader : 'fabric', ver0 = ALLOWED.includes(s.version) ? s.version : DEFAULT_VERSION;
  if (sel === 'modpack') {
    const p = L && L.getPack(s.pack);
    return p ? { sel, ver: p.mc, loader: p.loader, key: p.key, pack: p } : { sel, ver: ver0, loader: 'fabric', key: ver0, pack: null, missing: true };
  }
  return { sel, ver: ver0, loader: sel === 'iris' ? 'fabric' : sel === 'optifine' ? 'vanilla' : sel, key: instKey(ver0, sel), pack: null };
}`],
  ['loaders init', "V = require('./versions.js')({ ROOT, getJson, download, T, cacheOf, cacheSet, prog, fallback: VERSIONS });",
`V = require('./versions.js')({ ROOT, getJson, download, T, cacheOf, cacheSet, prog, fallback: VERSIONS });
require('./renderer/i18n-loaders.js');
L = require('./loaders.js')({ ROOT, getJson, download, T, prog, cacheOf, cacheSet, instanceDir: (k) => path.join(ROOT(), 'instances', k), cmp: V.cmp });`],
  ['ensureMods', "async function ensureMods(ver, log) {\n  const dir = path.join(instanceDir(ver), 'mods');", "async function ensureMods(ver, log, key = ver) {\n  const dir = path.join(instanceDir(key), 'mods');"],
  ['PROF_KEYS', "const PROF_KEYS = ['version', 'loader', 'ramGb',", "const PROF_KEYS = ['version', 'loader', 'pack', 'ramGb',"],
  ['catalog', "  return { ...V.view(c), installed: V.installed(), glory };",
`  let ex = { iris: [], optifine: {} }; try { ex = await L.extras(!!force); } catch {}
  return { ...V.view(c), installed: { ...V.installed(), ...L.installed() }, glory, iris: ex.iris, optifine: ex.optifine, packs: L.listPacks() };
});
ipcMain.handle('packs:remove', (_e, key) => {                      // xóa một modpack: bản riêng + thư mục game của nó
  if (running || !L.packKeyOk(key)) return false;
  L.removePack(key);
  const st = load(); if (st.settings.pack === key) { st.settings.loader = 'fabric'; st.settings.pack = ''; save(st); }
  return true;
});
ipcMain.handle('optifine:import', async () => {                  // người dùng tự chọn file OptiFine_<mc>_<type>_<patch>.jar
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'OptiFine', extensions: ['jar'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  return L.importOptiFine(r.filePaths[0]);`],
  ['startGame vars', `  const want = opts.version || st.settings.version;
  const ver = ALLOWED.includes(want) ? want : DEFAULT_VERSION;
  const wantLoader = opts.loader || st.settings.loader;
  const loader = LOADERS.includes(wantLoader) ? wantLoader : 'fabric';
  const key = instKey(ver, loader);                       // thư mục game riêng của (phiên bản, bộ nạp)`,
`  const eff = effOf({ ...st.settings, ...(opts.version ? { version: opts.version } : {}), ...(opts.loader ? { loader: opts.loader } : {}), ...(opts.pack ? { pack: opts.pack } : {}) });
  if (eff.missing) throw new Error(T('err.noPack'));
  const { sel, ver, loader, key } = eff;                  // loader = bộ nạp thật; key = thư mục game riêng (Iris, OptiFine, từng modpack đều có thư mục riêng)`],
  ['launch label', "T('m.launching2', { v: ver, l: T('ld.' + loader) })", "T('m.launching2', { v: ver, l: eff.pack ? eff.pack.name : T('ld.' + sel) })"],
  ['branches', `    if (loader === 'fabric') {
      [custom] = await Promise.all([ensureFabric(ver, log).then(async (id) => { await ensureClientJar(ver, id, log); return id; }), ensureMods(ver, log), javaP]);
    } else if (loader === 'forge') {`,
`    if (sel === 'optifine') {                              // OptiFine: tải + vá một lần, rồi chạy qua launchwrapper
      await ensureClientJar(ver, ver, log);
      custom = await L.ensureOptiFine(ver, await javaP, log);
      await ensureClientJar(ver, custom, log);
    } else if (loader === 'fabric') {
      [custom] = await Promise.all([ensureFabric(ver, log).then(async (id) => { await ensureClientJar(ver, id, log); return id; }), sel === 'modpack' ? null : ensureMods(ver, log, key), javaP]);   // modpack: chỉ mod của chính nó
      if (sel === 'iris') await L.ensureIris(ver, path.join(instanceDir(key), 'mods'), log);
    } else if (loader === 'forge') {`],
  ['menu mod', "{ mod: loader === 'fabric' && !st.settings.safeMode", "{ mod: loader === 'fabric' && sel !== 'modpack' && !st.settings.safeMode"],
  ['curVer', "const curVer = () => { const s = load().settings; return instKey(ALLOWED.includes(s.version) ? s.version : DEFAULT_VERSION, LOADERS.includes(s.loader) ? s.loader : 'fabric'); };", "const curVer = () => effOf(load().settings).key;"],
  ['texVer', "ALLOWED.includes(v) ? v : s.version; return ALLOWED.includes(v) ? v : DEFAULT_VERSION; };", "ALLOWED.includes(v) ? v : effOf(s).ver; return ALLOWED.includes(v) ? v : DEFAULT_VERSION; };"],
  ['texKey', "const texKey = (ver) => { const s = load().settings; return instKey(ver, LOADERS.includes(s.loader) ? s.loader : 'fabric'); };", "const texKey = (ver) => { const e = effOf(load().settings); return e.pack ? e.key : instKey(ver, e.sel); };"],
  ['modCtx', `  const s = load().settings, ver = ALLOWED.includes(s.version) ? s.version : DEFAULT_VERSION, loader = LOADERS.includes(s.loader) ? s.loader : 'fabric';
  return { ver, loader, key: instKey(ver, loader) };`,
`  if (packOv) return packOv;
  const e = effOf(load().settings);
  return { ver: e.ver, loader: e.loader, key: e.key };`],
  ['hub hook', "const hub = ModHub({\n  current: modCtx,", `let packTarget = null;
// ModHub báo trước khi cài modpack (đã biết Minecraft + bộ nạp của pack): tạo thư mục riêng cho pack và trỏ việc cài vào đó
const packHook = (info) => {
  const loader = info.loader === 'forge' ? 'forge' : !info.loader || info.loader === 'fabric' ? 'fabric' : null;
  if (!loader || !info.mc) return null;                          // quilt / neoforge: ModHub tự báo E:packloader
  const m = /^modrinth:([A-Za-z0-9_-]{1,40})$/.exec(info.key || '');
  const key = m ? L.keyForProject(m[1]) : L.keyForFile(info.name, info.versionId);
  if (!L.packKeyOk(key)) return null;
  packTarget = { key, existed: fs.existsSync(instanceDir(key)), rec: { key, name: info.name, mc: info.mc, loader, version: info.version, icon: info.icon } };
  return (packOv = { ver: info.mc, loader, key });
};
const hub = ModHub({
  beforePack: packHook,
  current: modCtx,`],
  ['install wrappers', "ipcMain.handle('mods:install', modsWrap((src, id, o) => hub.install(src, id, o || {})));",
`// Cài modpack = tạo một bản riêng (thư mục game riêng, tên = tên modpack); lỗi thì dọn sạch phần vừa tạo
async function asPack(run) {
  const cur = modCtx();
  packTarget = null; packOv = { ver: cur.ver, loader: cur.loader === 'vanilla' ? 'fabric' : cur.loader, key: cur.key };
  try {
    const r = await run();
    if (packTarget) { const rec = L.addPack(packTarget.rec); if (win && !win.isDestroyed()) win.webContents.send('packs:changed', { key: rec.key, name: rec.name }); }
    return r;
  } catch (e) { if (packTarget && !packTarget.existed) { try { L.removePack(packTarget.key); } catch {} } throw e; }
  finally { packOv = null; packTarget = null; }
}
ipcMain.handle('mods:install', modsWrap((src, id, o) => ((o || {}).type === 'modpack' ? asPack(() => hub.install(src, id, o)) : hub.install(src, id, o || {}))));`],
  ['pack import', "  return hub.importPack(r.filePaths[0]);", "  return asPack(() => hub.importPack(r.filePaths[0]));"],
]));

// ---------- modhub.js ----------
step('modhub.js', () => edit(path.join(dir, 'modhub.js'), 'beforePack', [
  ['ctxNow', "if ((type === 'mod' || type === 'modpack') && (!c.loader || c.loader === 'vanilla')) throw err('vanilla');", "if (type === 'mod' && (!c.loader || c.loader === 'vanilla')) throw err('vanilla');   // modpack: tự tạo bản riêng nên không cần bộ nạp đang chọn"],
  ['facets', "const facets = [[`project_type:${T.mr}`], [`versions:${c.ver}`]];\n      if (type === 'mod' || type === 'modpack') facets.push([`categories:${c.loader}`]);",
             "const facets = type === 'modpack' ? [['project_type:modpack'], ['categories:fabric', 'categories:forge']] : [[`project_type:${T.mr}`], [`versions:${c.ver}`]];   // modpack: mọi phiên bản Minecraft, Fabric hoặc Forge\n      if (type === 'mod') facets.push([`categories:${c.loader}`]);"],
  ['version query', "qs({ loaders: type === 'mod' || type === 'modpack' ? JSON.stringify([c.loader]) : '', game_versions: JSON.stringify([c.ver]) })", "qs(type === 'modpack' ? {} : { loaders: type === 'mod' ? JSON.stringify([c.loader]) : '', game_versions: JSON.stringify([c.ver]) })", true],
  ['versions filter', "return v.map((x) => { const f = x.files.find((y) => y.primary) || x.files[0] || {}; return {", "return v.filter((x) => type !== 'modpack' || packLoaderOk(x)).map((x) => { const f = x.files.find((y) => y.primary) || x.files[0] || {}; return {"],
  ['pick', "const x = fileId ? v.find((y) => y.id === String(fileId)) : v.find((y) => y.version_type === 'release') || v[0];", "const vv = type === 'modpack' ? v.filter(packLoaderOk) : v, x = fileId ? vv.find((y) => y.id === String(fileId)) : vv.find((y) => y.version_type === 'release') || vv[0];"],
  ['helper', "const typeOf = (t) => (TYPES[t] ? t : 'mod');", "const typeOf = (t) => (TYPES[t] ? t : 'mod');\nconst packLoaderOk = (x) => (x.loaders || []).some((l) => l === 'fabric' || l === 'forge');"],
  ['mrpack c', "const c = ctxNow('modpack'); let zip, idx;", "let c = ctxNow('modpack'); let zip, idx;"],
  ['mrpack hook', "    if (dep.minecraft && dep.minecraft !== c.ver) throw err('packver', dep.minecraft);\n    const need = dep['fabric-loader'] ? 'fabric' : dep.forge ? 'forge' : dep['quilt-loader'] ? 'quilt' : dep.neoforge ? 'neoforge' : '';\n",
   "    const need = dep['fabric-loader'] ? 'fabric' : dep.forge ? 'forge' : dep['quilt-loader'] ? 'quilt' : dep.neoforge ? 'neoforge' : '';\n    if (ctx.beforePack) c = ctx.beforePack({ name: meta.name || idx.name || 'Modpack', mc: dep.minecraft || '', loader: need, key: meta.key || '', versionId: meta.versionId || idx.versionId || '', version: meta.version || idx.versionId || '', icon: meta.icon || '' }) || c;   // main.js tạo thư mục riêng cho pack\n    if (dep.minecraft && dep.minecraft !== c.ver) throw err('packver', dep.minecraft);\n"],
]));

// ---------- preload.js ----------
step('preload.js', () => edit(path.join(dir, 'preload.js'), 'packsRemove', [
  ['api', "  versionsCatalog: (force) => ipcRenderer.invoke('versions:catalog', force),", "  versionsCatalog: (force) => ipcRenderer.invoke('versions:catalog', force),\n  packsRemove: (k) => ipcRenderer.invoke('packs:remove', k), optifineImport: () => ipcRenderer.invoke('optifine:import'), onPacks: (fn) => on('packs:changed', fn),"],
]));

// ---------- renderer ----------
step('settings-core.js', () => edit(path.join(rd, 'settings-core.js'), 'optifine', [
  ['default', "version: '1.21.5', loader: 'fabric', language: 'en',", "version: '1.21.5', loader: 'fabric', pack: '', language: 'en',"],
  ['normalize', "  if (p.loader === 'fabric' || p.loader === 'forge' || p.loader === 'vanilla') s.loader = p.loader;",
   "  if (['fabric', 'forge', 'iris', 'optifine', 'vanilla', 'modpack'].includes(p.loader)) s.loader = p.loader;\n  if (p.pack === '' || (typeof p.pack === 'string' && /^pack-[A-Za-z0-9_-]{1,60}$/.test(p.pack))) s.pack = p.pack;"],
]));
step('versions-ui.js', () => {
  const f = path.join(rd, 'versions-ui.js'), s = rdf(f);
  if (s.includes("'modpack'")) return 'versions-ui.js đã vá rồi';
  if (!s.includes('vl-loader') || !s.includes('versionsCatalog')) throw new Error('versions-ui.js khác bản mình đã xem. Gửi mình file này');
  bak(f); fs.copyFileSync(here('versions-ui.js'), f); return 'versions-ui.js đã thay bằng bản có Iris / OptiFine / Modpack (bản cũ lưu .bak9)';
});
step('versions.css', () => { const f = path.join(rd, 'versions.css'), s = rdf(f); if (s.includes('patch-loaders')) return 'versions.css đã vá rồi'; bak(f); fs.writeFileSync(f, s.replace(/\s*$/, '\n') + rdf(here('loaders.css'))); return 'versions.css đã thêm kiểu cho tab mới'; });
step('index.html', () => {
  const f = path.join(rd, 'index.html'); let t = rdf(f); const eol = t.includes('\r\n'); if (eol) t = t.replace(/\r\n/g, '\n');
  if (t.includes('i18n-loaders.js') && t.includes('data-l="modpack"')) return 'index.html đã vá rồi';
  const re = /<div class="seg" id="vl-loader"[^>]*>[\s\S]*?<\/div>\n(\s*)<\/div>/;
  if (!re.test(t) || !t.includes('<script src="i18n-ver.js"></script>')) throw new Error('index.html: không thấy khối #vl-loader / i18n-ver.js. Gửi mình file index.html');
  const snip = rdf(here('index-snippet.txt')).replace(/\n$/, '');
  t = t.replace(re, () => snip).replace('<script src="i18n-ver.js"></script>', () => '<script src="i18n-ver.js"></script>\n<script src="i18n-loaders.js"></script>');
  bak(f); fs.writeFileSync(f, eol ? t.replace(/\n/g, '\r\n') : t); return 'index.html đã thêm 3 tab mới + script ngôn ngữ';
});
console.log(ok ? '\nXONG. Khởi động lại launcher.' : '\nCó bước lỗi (xem FAIL ở trên). Các file đã vá xong vẫn giữ nguyên; file lỗi chưa bị đổi.');
process.exit(ok ? 0 : 1);
