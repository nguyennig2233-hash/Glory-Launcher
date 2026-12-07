const { app, BrowserWindow, ipcMain, shell, dialog, clipboard, nativeImage, safeStorage, globalShortcut, screen, protocol, net } = require('electron');
const { pathToFileURL } = require('url');
// glorybg:// phát ảnh / video nền do người dùng chọn (có hỗ trợ tua) và cho phép lấy màu từ khung hình
protocol.registerSchemesAsPrivileged([{ scheme: 'glorybg', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);
// Chế độ cài đặt / gỡ cài đặt (file Setup, hoặc exe đã cài chạy với --uninstall): chạy giao diện riêng rồi dừng, không khởi động launcher
const SETUP_MODE = require('./setup/mode.js').detect(process.argv, process.env);
if (SETUP_MODE) { require('./setup/main.js')(SETUP_MODE, require('electron')); return; }
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { Client, Authenticator } = require('minecraft-launcher-core');
const AdmZip = require('adm-zip');
const I18N = require('./renderer/i18n.js');
const McPing = require('./mcping.js');
const Social = require('./social.js');

// Tự chữa "màn hình trắng": nếu cửa sổ giao diện hoặc tiến trình đồ họa (GPU) bị sập, ghi nhật ký vào crash.log và tự tải lại giao diện;
// nếu do GPU/driver thì lần mở sau tự tắt tăng tốc phần cứng (tạo file gpu-off.flag trong thư mục dữ liệu; xóa file đó để bật lại).
const dataDir = () => { try { return app.getPath('userData'); } catch { return ''; } };
const crashLog = (line) => { try { const d = dataDir(); if (d) fs.appendFileSync(path.join(d, 'crash.log'), `[${new Date().toISOString()}] v${app.getVersion()} ${process.platform} ${process.arch} electron ${process.versions.electron} - ${line}\n`); } catch {} };
const gpuFlag = () => path.join(dataDir(), 'gpu-off.flag');
try { if (fs.existsSync(gpuFlag())) app.disableHardwareAcceleration(); } catch {}
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');   // video nền có tiếng tự phát được khi người dùng đã chỉnh âm lượng
process.on('uncaughtException', (e) => crashLog('uncaught ' + (e && e.stack || e)));
process.on('unhandledRejection', (e) => crashLog('rejection ' + (e && e.stack || e)));
app.on('child-process-gone', (_e, d) => {
  crashLog(`child-process-gone type=${d.type} reason=${d.reason} code=${d.exitCode}`);
  if (d.type === 'GPU' && d.reason !== 'clean-exit') { try { fs.writeFileSync(gpuFlag(), 'GPU crashed; hardware acceleration disabled on next start. Delete this file to re-enable.\n'); } catch {} }
});
const Cfg = require('./renderer/settings-core.js');
const SkinPack = require('./skin-pack.js');
const TexPackF = require('./texpack.js');
const MenuF = require('./menu.js');
const Cape = require('./cape.js');
const MsAuth = require('./msauth.js');
const McProfile = require('./mcprofile.js');
const Stats = require('./stats.js');
const McIcons = require('./mcicons.js');
const Fid = require('./fid.js');
const Updater = require('./updater.js');
const SelfUpdate = require('./selfupdate.js');
require('./renderer/i18n-ver.js');
require('./renderer/i18n-ms.js');
require('./renderer/i18n-dev2.js');
require('./renderer/i18n-dev3.js');
require('./renderer/i18n-cg.js');
require('./renderer/i18n-cg2.js');
const { OPT_MODS, ADDR_RE } = Cfg;
let social = null;

// ---- Cấu hình ----------------------------------------------------------
// Các phiên bản Minecraft (Fabric) launcher cho chọn. Jar Glory đặt ở resources/mods/<phiên bản>/*.jar
const VERSIONS = ['1.21.5', '1.21.4', '1.21.1', '1.20.4', '1.20.1'];
const DEFAULT_VERSION = '1.21.5';
const LANGS = ['en', 'vi'];
const LOADERS = ['fabric', 'forge', 'vanilla'];
// Thư mục game theo (phiên bản, bộ nạp): Fabric giữ tên cũ (<phiên bản>) để không mất dữ liệu đã có
const instKey = (ver, loader) => (loader === 'fabric' || !loader ? ver : `${ver}-${loader}`);
// Phiên bản hợp lệ = có trong danh mục Mojang (hoặc danh sách mặc định khi chưa có danh mục)
const ALLOWED = { includes: (v) => (V ? V.known(v) : VERSIONS.includes(v)) };
let V = null;
// Mod tối ưu (OPT_MODS), cờ JVM (JVM_PRESETS) và mặc định cài đặt nằm trong settings.js
// -------------------------------------------------------------------------

let win;
const ROOT = () => path.join(app.getPath('appData'), '.glory');
const DB = () => path.join(ROOT(), 'launcher.json');
const DEFAULTS = { accounts: [], selected: null, settings: { ...Cfg.DEFAULTS, version: DEFAULT_VERSION } };

function load() {
  try {
    const j = JSON.parse(fs.readFileSync(DB(), 'utf8')), st = { ...DEFAULTS, ...j, settings: { ...DEFAULTS.settings, ...(j.settings || {}) } };
    let dirty = false;                                             // tài khoản offline cũ chưa có ID kết bạn -> cấp một lần rồi lưu
    for (const a of st.accounts || []) if (a.type === 'offline' && !Fid.valid(a.fid)) { a.fid = Fid.newFid(); dirty = true; }
    if (dirty) try { fs.writeFileSync(DB(), JSON.stringify(st, null, 2)); } catch {}
    return st;
  }
  catch { return JSON.parse(JSON.stringify(DEFAULTS)); }
}
const T = (k, v) => I18N.tr(k, v, load().settings.language);
function save(st) { fs.mkdirSync(ROOT(), { recursive: true }); fs.writeFileSync(DB(), JSON.stringify(st, null, 2)); }

async function getJson(url, ms = 7000) {
  const r = await fetch(url, { headers: { 'User-Agent': 'GloryLauncher/0.2' }, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}
// Nơi gửi tiến độ lên giao diện; startGame gán lại cho mỗi lần chạy
let progressSink = () => {};
const prog = (o) => progressSink(o);
// Tải file theo luồng: ghi thẳng ra file .part (không giữ cả file trong RAM), thử lại tối đa 3 lần, xong mới đổi tên
async function download(url, dest, label, tries = 3) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const part = dest + '.part';
  for (let i = 1; ; i++) {
    try {
      // Chỉ giới hạn thời gian chờ kết nối; tải dở dang thì không bị cắt
      const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 15000);
      const r = await fetch(url, { headers: { 'User-Agent': 'GloryLauncher/0.2' }, signal: ctrl.signal }).finally(() => clearTimeout(timer));
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      const total = Number(r.headers.get('content-length')) || 0;
      let done = 0, lastSent = 0;
      if (label) prog({ label, done: 0, total, bytes: true });
      const out = fs.createWriteStream(part);
      const reader = r.body.getReader();
      try {
        // Quá 30 giây không nhận thêm byte nào thì coi là đứng, hủy để thử lại
        const read = () => new Promise((ok, no) => {
          const t = setTimeout(() => { reader.cancel().catch(() => {}); no(new Error('download stalled')); }, 30000);
          reader.read().then((v) => { clearTimeout(t); ok(v); }, (e) => { clearTimeout(t); no(e); });
        });
        for (;;) {
          const { value, done: end } = await read();
          if (end) break;
          if (!out.write(value)) await new Promise((ok) => out.once('drain', ok));
          done += value.length;
          const now = Date.now();
          if (label && now - lastSent > 120) { lastSent = now; prog({ label, done, total, bytes: true }); }
        }
        await new Promise((ok, no) => { out.once('error', no); out.end(ok); });
      } catch (e) { out.destroy(); throw e; }
      if (label) prog({ label, done, total: total || done, bytes: true });
      fs.renameSync(part, dest);
      return;
    } catch (e) {
      try { fs.unlinkSync(part); } catch {}
      if (i >= tries) throw e;
      await new Promise((ok) => setTimeout(ok, 500 * i));
    }
  }
}
// Chạy nhiều việc cùng lúc (tối đa `limit`), một việc lỗi không làm hỏng các việc khác
async function pool(items, limit, fn) {
  const q = [...items];
  await Promise.all(Array.from({ length: Math.min(limit, q.length) }, async () => { while (q.length) await fn(q.shift()); }));
}

// Jar tải dở dang (thiếu phần cuối) làm Fabric báo "zip END header not found": kiểm tra chữ ký cuối file zip, hỏng thì xóa để tải lại
function zipOk(file) {
  try {
    const fd = fs.openSync(file, 'r');
    try {
      const size = fs.fstatSync(fd).size;
      if (size < 22) return false;
      const len = Math.min(size, 65557), buf = Buffer.alloc(len);
      fs.readSync(fd, buf, 0, len, size - len);
      return buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06])) >= 0;
    } finally { fs.closeSync(fd); }
  } catch { return false; }
}
function purgeBrokenJars(log) {
  const walk = (d) => {
    let es; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of es) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.part')) { try { fs.unlinkSync(p); } catch {} }
      else if (e.name.endsWith('.jar') && !zipOk(p)) { try { fs.unlinkSync(p); log(`Removed broken file: ${e.name}`); } catch {} }
    }
  };
  walk(path.join(ROOT(), 'versions')); walk(path.join(ROOT(), 'libraries'));
}

// MCLC với bản Fabric (custom) lưu jar Minecraft vanilla thành versions/<custom>/<custom>.jar nên đây chính là file hay bị đứng/cắt dở.
// Tải sẵn ở đây: có tiến độ, tự thử lại, phát hiện đứng, kiểm tra sha1, và có mirror dự phòng khi máy chủ Mojang chậm
async function ensureClientJar(ver, custom, log) {
  const jar = path.join(ROOT(), 'versions', custom, `${custom}.jar`);
  const sha = (f) => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex');
  try {
    const c = ((await V.vanillaJson(ver)).downloads || {}).client; if (!c) return;
    if (fs.existsSync(jar) && sha(jar) === c.sha1) return;
    log(`Downloading Minecraft ${ver} (${(c.size / 1048576).toFixed(1)} MB)`);
    for (const url of [c.url, `https://bmclapi2.bangbang93.com/version/${ver}/client`]) {   // mirror chỉ dùng khi nguồn chính lỗi; sha1 vẫn phải khớp
      try {
        await download(url, jar, `Minecraft ${ver}`);
        if (sha(jar) === c.sha1) return;
        fs.unlinkSync(jar); log(`Checksum mismatch from ${new URL(url).host}`);
      } catch (err) { log(`Download failed from ${new URL(url).host}: ${err.message}`); }
    }
  } catch (e) { log(`Client jar prefetch skipped: ${e.message}`); }   // lỗi thì để MCLC tự tải
}

// Mỗi nhóm phiên bản cần một Java khác nhau (<=1.16: Java 8, 1.17-1.20.4: Java 17, 1.20.5+: Java 21); tải đúng bản cần dùng
async function ensureJava(settings, log, major = 21) {
  if (settings.javaPath) return settings.javaPath;
  // Hỗ trợ Windows, Linux, macOS: tải đúng bản Java (JRE) của Adoptium cho hệ đang chạy
  const plat = process.platform, osName = plat === 'win32' ? 'windows' : plat === 'darwin' ? 'mac' : plat === 'linux' ? 'linux' : '';
  if (!osName) return 'java';
  const arch = process.arch === 'arm64' ? 'aarch64' : process.arch === 'x64' ? 'x64' : '';
  if (!arch) return 'java';                                        // CPU lạ: dùng Java có sẵn trong máy
  const binRel = (n) => (plat === 'win32' ? path.join(n, 'bin', 'java.exe') : plat === 'darwin' ? path.join(n, 'Contents', 'Home', 'bin', 'java') : path.join(n, 'bin', 'java'));
  const base = path.join(ROOT(), 'runtime'), dir = path.join(base, `j${major}`);
  const find = () => {
    for (const d of major === 21 ? [dir, base] : [dir]) {   // Java 21 cài từ bản launcher cũ nằm thẳng trong runtime/
      if (!fs.existsSync(d)) continue;
      const n = fs.readdirSync(d).find((x) => fs.existsSync(path.join(d, binRel(x))));
      if (n) return path.join(d, binRel(n));
    }
    return null;
  };
  let j = find();
  if (j) return j;
  log(T('m.javaN', { n: major }));
  const zip = path.join(ROOT(), `java${major}.${plat === 'win32' ? 'zip' : 'tar.gz'}`);
  await download(`https://api.adoptium.net/v3/binary/latest/${major}/ga/${osName}/${arch}/jre/hotspot/normal/eclipse`, zip, T('p.javaN', { n: major }));
  prog({ label: T('p.extract'), done: 0, total: 0 });
  if (plat === 'win32') {
    // Giải nén bất đồng bộ (không đóng băng giao diện), không giữ quyền gốc trong file zip
    await new Promise((ok, no) => new AdmZip(zip).extractAllToAsync(dir, true, false, (e) => (e ? no(e) : ok())));
  } else {
    fs.mkdirSync(dir, { recursive: true });
    await new Promise((ok, no) => execFile('tar', ['-xzf', zip, '-C', dir], { timeout: 180000 }, (e) => (e ? no(new Error('tar: ' + e.message)) : ok())));
  }
  fs.unlinkSync(zip);
  j = find();
  if (j && plat !== 'win32') { try { fs.chmodSync(j, 0o755); } catch {} }
  return j;
}

// Bộ nhớ đệm các lần kiểm tra mạng, để những lần chạy sau không phải hỏi lại
const DAY = 864e5;
const cacheOf = () => load().cache || {};
function cacheSet(fn) { const st = load(); st.cache = st.cache || {}; fn(st.cache); save(st); }
V = require('./versions.js')({ ROOT, getJson, download, T, cacheOf, cacheSet, prog, fallback: VERSIONS });
const ensureForge = (mc, javaPath, log) => V.ensureForge(mc, javaPath, log);

async function ensureFabric(ver, log) {
  const versions = path.join(ROOT(), 'versions');
  const hit = (cacheOf().fabric || {})[ver];
  // Đã cài và kiểm tra trong 12 giờ qua: dùng luôn, không gọi mạng
  if (hit && Date.now() - hit.at < DAY / 2 && fs.existsSync(path.join(versions, hit.id, `${hit.id}.json`))) return hit.id;
  prog({ label: T('p.fabric'), done: 0, total: 0 });
  try {
    const list = await getJson(`https://meta.fabricmc.net/v2/versions/loader/${ver}`);
    const loader = list.find((l) => l.loader.stable).loader.version;
    const id = `fabric-loader-${loader}-${ver}`;
    const file = path.join(versions, id, `${id}.json`);
    if (!fs.existsSync(file)) {
      log(T('m.fabric', { v: loader }));
      const prof = await getJson(`https://meta.fabricmc.net/v2/versions/loader/${ver}/${loader}/profile/json`);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(prof));
    }
    cacheSet((c) => { (c.fabric ||= {})[ver] = { id, at: Date.now() }; });
    return id;
  } catch (err) {
    // Không có mạng: dùng bản Fabric đã cài trước đó
    const old = fs.existsSync(versions) && fs.readdirSync(versions).filter((n) => n.startsWith('fabric-loader-') && n.endsWith(`-${ver}`)).pop();
    if (old) return old;
    throw err;
  }
}

// Mỗi phiên bản có thư mục game riêng (mods, saves, options) để mod không lẫn giữa các bản
const instanceDir = (ver) => path.join(ROOT(), 'instances', ver);
const modsBase = () => (app.isPackaged ? path.join(process.resourcesPath, 'mods') : path.join(__dirname, 'resources', 'mods'));
const jarsIn = (d) => (fs.existsSync(d) ? fs.readdirSync(d).filter((n) => n.endsWith('.jar')).map((n) => path.join(d, n)) : []);
// Jar Glory của một phiên bản; thư mục cũ resources/mods/*.jar vẫn dùng cho phiên bản mặc định
const isGlory = (p) => /glory/i.test(path.basename(p));
const hasGlory = (ver) => gloryJars(ver).some(isGlory);
// File tên dạng "<slug>-1.2.3.jar" hoặc "<slug>__x.jar" thì coi là mod <slug>
const isSlug = (name, slug) => { const n = name.toLowerCase(); return n.startsWith(slug + '-') || n.startsWith(slug + '_'); };
function modIdOf(jar) {
  try { const e = new AdmZip(jar).getEntry('fabric.mod.json'); return e ? JSON.parse(e.getData().toString('utf8')).id : null; } catch { return null; }
}
const cosBase = () => (app.isPackaged ? path.join(process.resourcesPath, 'cosmetics') : path.join(__dirname, 'resources', 'cosmetics'));
const gloryJars = (ver) => { const v = jarsIn(path.join(modsBase(), ver)); return v.length || ver !== DEFAULT_VERSION ? v : jarsIn(modsBase()); };

async function ensureMods(ver, log) {
  const dir = path.join(instanceDir(ver), 'mods');
  fs.mkdirSync(dir, { recursive: true });
  const safe = !!load().settings.safeMode;                  // chế độ máy yếu: không nạp mod Glory (và Sodium... nằm trong đó)
  let jars = gloryJars(ver);
  if (safe) { jars = jars.filter((j) => !isGlory(j)); try { for (const n of fs.readdirSync(dir)) if (/glory/i.test(n) && n.endsWith('.jar') && !n.includes('__')) fs.unlinkSync(path.join(dir, n)); } catch {} log(T('m.safe')); }
  else if (!jars.some(isGlory)) log(T('m.noGlory', { v: ver }));
  for (const j of jars) {                                   // chỉ chép khi khác kích thước hoặc mới hơn
    const d = path.join(dir, path.basename(j));
    let same = false;
    try { const x = fs.statSync(j), y = fs.statSync(d); same = x.size === y.size && y.mtimeMs >= x.mtimeMs; } catch {}
    if (!same) fs.copyFileSync(j, d);
  }
  // Mod Glory Cosmetics và Glory Menu: jar dựng sẵn theo dòng game, chép vào instance nếu phiên bản này được hỗ trợ (bỏ khi bật chế độ máy yếu); jar cũ khác bản thì xóa
  const gm = [];
  for (const kind of ['cosmetics', 'menu']) {
    try {
      const cj = safe ? null : require('./cosmetics.js').jarFor(ver, cosBase(), kind), nm = cj ? path.basename(cj) : null;
      for (const n of fs.readdirSync(dir)) if (n.startsWith(`glory-${kind}-`) && n.endsWith('.jar') && n !== nm) try { fs.unlinkSync(path.join(dir, n)); } catch {}
      if (cj) { gm.push(nm); const d = path.join(dir, nm); let same = false; try { same = fs.statSync(cj).size === fs.statSync(d).size; } catch {} if (!same) fs.copyFileSync(cj, d); }
    } catch (e) { log(`Mod ${kind}: ${e.message}`); }
  }
  // Mod đóng gói sẵn thay thế bản cũ: xóa bản trùng (tên khác nhưng cùng mod) để Fabric không báo "duplicate mod"
  const bundled = new Set(jars.map((j) => path.basename(j)));
  for (const n of gm) bundled.add(n);
  let names = fs.readdirSync(dir);
  for (const slug of OPT_MODS) {
    if (![...bundled].some((n) => isSlug(n, slug))) continue;
    for (const n of names) if (n.startsWith(`${slug}__`)) try { fs.unlinkSync(path.join(dir, n)); } catch {}
  }
  const extras = fs.readdirSync(dir).filter((n) => n.endsWith('.jar') && !bundled.has(n) && !n.includes('__'));
  if (extras.length && jars.length) {                       // thường không có; chỉ đọc jar khi thật sự có file lạ
    const ids = new Set(jars.map(modIdOf).filter(Boolean));
    for (const n of extras) { const id = modIdOf(path.join(dir, n)); if (id && ids.has(id)) try { fs.unlinkSync(path.join(dir, n)); } catch {} }
  }
  // Mod tối ưu FPS: bỏ qua mod đã có, và mod đã biết là chưa có bản cho phiên bản này (nhớ 7 ngày)
  names = fs.readdirSync(dir);
  const want = OPT_MODS.filter((slug) => load().settings.optMods[slug] !== false);
  for (const slug of OPT_MODS) {                            // mod bị tắt trong Cài đặt: gỡ bản launcher đã tải trước đó
    if (want.includes(slug)) continue;
    for (const n of names) if (n.startsWith(`${slug}__`)) { try { fs.unlinkSync(path.join(dir, n)); log(T('m.modOff', { slug })); } catch {} }
  }
  names = fs.readdirSync(dir);
  const have = new Set(want.filter((slug) => names.some((n) => n.startsWith(`${slug}__`) || isSlug(n, slug))));
  const miss = cacheOf().miss || {};
  const todo = want.filter((slug) => !have.has(slug) && !(miss[`${ver}:${slug}`] && Date.now() - miss[`${ver}:${slug}`] < 7 * DAY));
  if (!todo.length) return;                                 // không cần chạm tới mạng
  let done = 0;
  const report = () => prog({ label: T('p.mods', { n: done, t: todo.length }), done, total: todo.length });
  report();
  const one = async (slug) => {
    try {
      const q = `loaders=${encodeURIComponent('["fabric"]')}&game_versions=${encodeURIComponent(`["${ver}"]`)}`;
      const v = await getJson(`https://api.modrinth.com/v2/project/${slug}/version?${q}`);
      if (!v.length) { cacheSet((c) => { (c.miss ||= {})[`${ver}:${slug}`] = Date.now(); }); log(T('m.skip', { slug, v: ver })); return; }
      const f = v[0].files.find((x) => x.primary) || v[0].files[0];
      log(T('m.dl', { slug }));
      await download(f.url, path.join(dir, `${slug}__${f.filename}`));
    } catch (e) { log(T('m.dlFail', { slug, err: e.message })); }
    finally { done++; report(); }
  };
  await pool(todo, 8, one);                                 // tải song song tối đa 8 mod một lúc
}

// Skin tự vẽ trong game: tự cài CustomSkinLoader (Modrinth) khi tài khoản có skin; không có bản phù hợp thì dùng resource pack dự phòng
async function ensureSkinMod(ver, loader, key, log) {
  if (loader !== 'fabric' && loader !== 'forge') return false;
  const dir = path.join(instanceDir(key), 'mods');
  fs.mkdirSync(dir, { recursive: true });
  if (fs.readdirSync(dir).some((n) => /customskinloader/i.test(n) && n.endsWith('.jar'))) return true;
  const mk = `${key}:customskinloader`, miss = cacheOf().miss || {};
  if (miss[mk] && Date.now() - miss[mk] < 7 * DAY) return false;
  try {
    const q = `loaders=${encodeURIComponent(JSON.stringify([loader]))}&game_versions=${encodeURIComponent(JSON.stringify([ver]))}`;
    const v = await getJson(`https://api.modrinth.com/v2/project/customskinloader/version?${q}`);
    if (!v.length) { cacheSet((c) => { (c.miss ||= {})[mk] = Date.now(); }); log(`CustomSkinLoader has no ${loader} build for ${ver}, using the skin resource pack instead`); return false; }
    const f = v[0].files.find((x) => x.primary) || v[0].files[0];
    log('Downloading CustomSkinLoader (shows your skin in game)');
    await download(f.url, path.join(dir, `customskinloader__${f.filename}`));
    return true;
  } catch (e) { log(`CustomSkinLoader download failed (${e.message}), using the skin resource pack instead`); return false; }
}

// Màn hình chờ: hiện ngay khi bấm biểu tượng, launcher chính tải ngầm rồi hiện ra mờ dần (splash biến mất sau đó)
let splash = null;
function showSplash() {
  try {
    splash = new BrowserWindow({ width: 460, height: 290, frame: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false, show: false, center: true,
      backgroundColor: '#0b0b0d', title: 'Glory PvP Client', icon: path.join(__dirname, 'renderer', 'logo.png'), webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
    splash.once('ready-to-show', () => { try { splash.show(); } catch {} });
    splash.on('closed', () => { splash = null; });
    splash.loadFile(path.join(__dirname, 'renderer', 'splash.html'), { query: { v: app.getVersion() } }).catch(() => {});
  } catch { splash = null; }
}
const splashStep = (pct, key) => { try { if (splash && !splash.isDestroyed()) splash.webContents.executeJavaScript(`window.setProgress&&setProgress(${pct | 0},${JSON.stringify(key)})`).catch(() => {}); } catch {} };
function revealMain(t0) {
  const MIN = 1500;                                  // splash hiện tối thiểu 1,5 giây để không nhấp nháy
  setTimeout(() => {
    if (!win || win.isDestroyed()) { try { splash && splash.close(); } catch {} return; }
    splashStep(100, 'done');
    setTimeout(() => {
      if (!win || win.isDestroyed()) return;
      try { win.setOpacity(0); } catch {}
      win.show(); let o = 0;
      const iv = setInterval(() => {
        o = Math.min(1, o + 0.1);
        try { if (win && !win.isDestroyed()) win.setOpacity(o); } catch {}
        if (o >= 1) { clearInterval(iv); try { if (splash && !splash.isDestroyed()) splash.close(); } catch {} }
      }, 22);
    }, 280);
  }, Math.max(0, MIN - (Date.now() - t0)));
}

function createWindow() {
  const t0 = Date.now();
  win = new BrowserWindow({
    width: 1040, height: 640, minWidth: 960, minHeight: 560, frame: false, show: false,
    backgroundColor: '#0b0b0d', title: 'Glory PvP Client', icon: path.join(__dirname, 'renderer', 'logo.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  // Quyền của cửa sổ: chỉ cho dùng micro (gọi thoại, không camera) và ghi vào clipboard; mọi quyền khác (vị trí, thông báo...) bị từ chối
  const okPerm = (perm, d) => (perm === 'media' ? !!d && (!d.mediaTypes || d.mediaTypes.every((t) => t === 'audio')) : perm === 'clipboard-sanitized-write');
  win.webContents.session.setPermissionRequestHandler((wc, perm, cb, d) => cb(wc === win.webContents && okPerm(perm, d || {})));
  win.webContents.session.setPermissionCheckHandler((wc, perm, _o, d) => (!wc || wc === win.webContents) && okPerm(perm, d || {}));
  let reloads = [];
  win.webContents.on('render-process-gone', (_e, d) => {
    crashLog(`render-process-gone reason=${d.reason} code=${d.exitCode}`);
    if (d.reason === 'clean-exit') return;
    try { fs.writeFileSync(gpuFlag(), 'Renderer crashed; hardware acceleration disabled on next start. Delete this file to re-enable.\n'); } catch {}
    const now = Date.now(); reloads = reloads.filter((t) => now - t < 60000);
    if (reloads.length < 3 && win && !win.isDestroyed()) { reloads.push(now); setTimeout(() => { try { win.webContents.reload(); } catch {} }, 400); }
  });
  win.webContents.on('did-fail-load', (_e, code, desc, url, main) => { if (main) crashLog(`did-fail-load ${code} ${desc} ${url}`); });
  win.on('unresponsive', () => crashLog('window unresponsive'));
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  { let shown = false, painted = false, loaded = false;
    const go = () => { if (shown) return; shown = true; revealMain(t0); };
    win.webContents.once('did-start-loading', () => splashStep(35, 'ui'));
    win.webContents.once('dom-ready', () => splashStep(70, 'prep'));
    win.once('ready-to-show', () => { painted = true; if (loaded) go(); });
    win.webContents.once('did-finish-load', () => { loaded = true; splashStep(90, 'prep'); if (painted) go(); });
    win.webContents.once('did-fail-load', () => go());
    setTimeout(go, 20000);                           // lỡ có gì kẹt: vẫn hiện launcher, không để người dùng nhìn splash mãi
  }
  const tellFull = (v) => win && !win.isDestroyed() && win.webContents.send('win:fullstate', v);
  for (const ev of ['focus', 'blur', 'minimize', 'restore', 'show', 'hide']) win.on(ev, () => ovlPaint());
  win.on('enter-full-screen', () => tellFull(true));
  win.on('leave-full-screen', () => tellFull(false));
  // F11 bật/tắt toàn màn hình (chặn phím để menu mặc định không bật thêm lần nữa)
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { e.preventDefault(); win.setFullScreen(!win.isFullScreen()); }
  });
}

// Cuộc gọi khi đang chơi game: bảng nhỏ nổi trên game (không nhận chuột/bàn phím nên không làm mất focus game) + phím tắt toàn cục
let ovl = null, callInfo = null;
const HOTKEYS = { accept: 'CommandOrControl+Alt+A', hang: 'CommandOrControl+Alt+D', mute: 'CommandOrControl+Alt+M', deafen: 'CommandOrControl+Alt+S' };
const launcherSeen = () => !!win && !win.isDestroyed() && win.isVisible() && !win.isMinimized() && win.isFocused();
const OVL_SAFE_AV = (a) => (/^(https:\/\/minotar\.net\/|data:image\/)/.test(a || '') && String(a).length < 30000 ? a : '');
function ovlPaint() {
  const show = !!callInfo && !launcherSeen();
  if (!show) { if (ovl && !ovl.isDestroyed()) { ovl.webContents.send('ov:data', null); ovl.hide(); } return; }
  const room = !!callInfo.room;
  const W = room ? 236 : 340, H = room ? 18 + 44 * callInfo.room.length + 34 : 92;    // phòng voice: danh sách ở góc trên trái, cuộc gọi 1-1: hộp nhỏ giữa trên
  if (!ovl || ovl.isDestroyed()) {
    ovl = new BrowserWindow({ width: W, height: H, frame: false, transparent: true, resizable: false, movable: false, focusable: false, skipTaskbar: true, show: false, hasShadow: false, alwaysOnTop: true,
      webPreferences: { preload: path.join(__dirname, 'overlay-preload.js'), contextIsolation: true, nodeIntegration: false } });
    ovl.setAlwaysOnTop(true, 'screen-saver'); ovl.setIgnoreMouseEvents(true); ovl.setMenu(null);
    ovl.loadFile(path.join(__dirname, 'renderer', 'overlay.html')); ovl.webContents.once('did-finish-load', ovlPaint);
    return;
  }
  const wa = screen.getPrimaryDisplay().workArea, b = ovl.getBounds(), nx = room ? wa.x + 10 : Math.round(wa.x + (wa.width - W) / 2), ny = wa.y + (room ? 10 : 14);
  if (b.width !== W || b.height !== H || b.x !== nx || b.y !== ny) ovl.setBounds({ x: nx, y: ny, width: W, height: H });
  ovl.webContents.send('ov:data', callInfo); if (!ovl.isVisible()) ovl.showInactive();
}
function hotkeys(on) {
  globalShortcut.unregisterAll();
  if (!on) return;
  for (const [cmd, key] of Object.entries(HOTKEYS)) { try { globalShortcut.register(key, () => win && !win.isDestroyed() && win.webContents.send('call:cmd', cmd)); } catch {} }
}
ipcMain.on('call:state', (_e, d) => {
  const had = !!callInfo;
  const o = d && typeof d === 'object' ? d : null;
  callInfo = o ? { name: String(o.name || '').slice(0, 40), avatar: OVL_SAFE_AV(o.avatar), sub: String(o.sub || '').slice(0, 60), hint: String(o.hint || '').slice(0, 90), ring: !!o.ring, t0: +o.t0 || 0, muted: !!o.muted,
    room: Array.isArray(o.room) ? o.room.slice(0, 5).map((m) => ({ name: String((m && m.name) || '').slice(0, 24), avatar: OVL_SAFE_AV(m && m.avatar), speaking: !!(m && m.speaking), muted: !!(m && m.muted) })) : null } : null;
  if (callInfo && callInfo.room && !callInfo.room.length) callInfo.room = null;
  if (!!callInfo !== had) hotkeys(!!callInfo);
  // Chỉ khi đang trong cuộc gọi / phòng voice mới cho launcher chạy đủ nhịp lúc bị thu nhỏ (để đo giọng nói); bình thường để Chromium làm chậm cửa sổ ẩn, khỏi tranh CPU / GPU với game
  if (!!callInfo !== had) { try { win.webContents.setBackgroundThrottling(!callInfo); } catch {} }
  ovlPaint();
});
app.on('will-quit', () => globalShortcut.unregisterAll());
ipcMain.on('win:min', () => win.minimize());
ipcMain.on('win:close', () => win.close());
ipcMain.on('win:full', () => win.setFullScreen(!win.isFullScreen()));
ipcMain.handle('folder:open', () => { fs.mkdirSync(ROOT(), { recursive: true }); return shell.openPath(ROOT()); });

ipcMain.handle('state:get', () => ({
  ...load(), maxRam: Math.max(2, Math.floor(os.totalmem() / 2 ** 30)),
  versions: [...new Set([...VERSIONS, load().settings.version])].map((id) => ({ id, glory: hasGlory(id) })),
  optMods: OPT_MODS, lockedMods: Cfg.LOCKED_MODS, jvmPresets: Cfg.JVM_PRESETS, cpus: os.cpus().length,
}));

ipcMain.handle('account:add', (_e, name) => {
  if (!/^[A-Za-z0-9_]{3,16}$/.test(name || '')) throw new Error(T('err.name'));
  const st = load();
  if (st.accounts.some((a) => a.name.toLowerCase() === name.toLowerCase())) throw new Error(T('err.dup'));
  const acc = { id: crypto.randomUUID(), name, type: 'offline', fid: Fid.newFid() };
  st.accounts.push(acc); st.selected = acc.id; save(st);
  return load();
});
ipcMain.handle('account:select', (_e, id) => { const st = load(); st.selected = id; save(st); return st; });
ipcMain.handle('account:remove', (_e, id) => {
  const st = load();
  st.accounts = st.accounts.filter((a) => a.id !== id);
  try { msa().dropSession(id); } catch {}
  if (st.selected === id) st.selected = st.accounts[0]?.id ?? null;
  save(st); return st;
});

// ---- Đăng nhập Microsoft (Device Code Flow) -----------------------------
// Token chỉ lưu trong ROOT/auth.vault, đã mã hoá bằng safeStorage (DPAPI / Keychain); launcher.json chỉ giữ tên + UUID.
let _msa = null, msPending = null;
const msa = () => _msa || (_msa = MsAuth({
  clientId: require('./apikeys.js').msClientId,
  vaultFile: path.join(ROOT(), 'auth.vault'),
  seal: (t) => safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(t).toString('base64') : null,
  unseal: (t) => safeStorage.decryptString(Buffer.from(t, 'base64')),
}));
const msSend = (ch, d) => win && !win.isDestroyed() && win.webContents.send(ch, d);
ipcMain.handle('ms:begin', async () => {
  if (msPending) { msPending.cancel(); msPending = null; }
  try {
    const flow = await msa().begin(); msPending = flow;
    try { const u = new URL(flow.uri); if (u.protocol === 'https:' && /(^|\.)(microsoft\.com|live\.com)$/.test(u.hostname)) shell.openExternal(u.href); } catch {}
    flow.wait().then(async (r) => {
      if (msPending !== flow) return; msPending = null;
      const st = load();
      let acc = st.accounts.find((a) => a.type === 'microsoft' && a.uuid === r.profile.id);
      if (!acc) { acc = { id: crypto.randomUUID(), type: 'microsoft', uuid: r.profile.id }; st.accounts.push(acc); }
      acc.name = r.profile.name; st.selected = acc.id; save(st);
      const stored = msa().putSession(acc.id, { profile: r.profile, mc: r.mc, refresh: r.refresh });
      msSend('ms:done', { state: load(), stored });
    }).catch((e) => { if (msPending === flow) msPending = null; msSend('ms:error', { code: e.code || 'unknown', message: e.message }); });
    return { userCode: flow.userCode, uri: flow.uri, expiresIn: flow.expiresIn };
  } catch (e) { return { error: e.code || 'unknown', message: e.message }; }
});
ipcMain.handle('ms:open', () => { try { const u = new URL(msPending.uri); if (u.protocol === 'https:' && /(^|\.)(microsoft\.com|live\.com)$/.test(u.hostname)) shell.openExternal(u.href); } catch {} return true; });
ipcMain.handle('ms:cancel', () => { if (msPending) { msPending.cancel(); msPending = null; } return true; });

// ---- Hồ sơ nhân vật Premium (skin / cape) ------------------------------
let _prof = null;
const mcp = () => _prof || (_prof = McProfile({ cacheDir: path.join(ROOT(), 'profile-cache') }));
async function hubToken() {
  const st = load(), acc = st.accounts.find((a) => a.id === st.selected);
  if (!acc || acc.type !== 'microsoft') return { acc };
  try { const ses = await msa().session(acc.id); return ses ? { acc, token: ses.token } : { acc, error: 'relogin' }; }
  catch { return { acc, error: 'network' }; }
}
ipcMain.handle('hub:get', async () => {
  const { acc, token, error } = await hubToken();
  if (!acc || acc.type !== 'microsoft') return { error: 'offline' };
  if (error) { const c = await mcp().get('', acc.uuid); return c.name ? { ...c, stale: true, warn: error } : { error }; }
  return mcp().get(token, acc.uuid);
});
ipcMain.handle('hub:cape', async (_e, capeId) => {
  const { acc, token, error } = await hubToken();
  if (!token) return { error: error || 'offline' };
  if (capeId != null && !/^[0-9a-f-]{8,40}$/i.test(String(capeId))) return { error: 'bad' };
  try { await mcp().setCape(token, capeId || null); return await mcp().get(token, acc.uuid); } catch (e) { return { error: 'fail', message: e.message }; }
});

// ---- Bộ đếm chỉ số (đọc thống kê Minecraft ghi sẵn) --------------------
const accUuid = (acc) => (acc.type === 'microsoft' ? String(acc.uuid || '').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5') : SkinPack.offlineUuid(acc.name));
const mcIcons = McIcons.Icons(() => ROOT());
ipcMain.handle('icons:get', (_e, kind, ids) => ['block', 'mob', 'item', 'folder', 'tex'].includes(kind) ? mcIcons.get(kind, ids) : {});
ipcMain.handle('icons:diag', () => mcIcons.diag());
ipcMain.handle('stats:get', () => {
  const st = load(), acc = st.accounts.find((a) => a.id === st.selected);
  if (!acc) return { error: 'noacc' };
  return { name: acc.name, premium: acc.type === 'microsoft', ...Stats.collect(ROOT(), accUuid(acc)) };
});
ipcMain.handle('settings:save', (_e, patch) => {
  const st = load();
  st.settings = Cfg.normalize(patch, st.settings, { versions: ALLOWED, langs: LANGS });
  save(st); return st;
});

// ---- Hồ sơ khởi chạy: lưu / đổi nhanh giữa các bộ cài đặt (vd PvP, Bedwars, máy yếu) ----
const PROF_KEYS = ['version', 'loader', 'ramGb', 'ramMinGb', 'jvmPreset', 'extraJvm', 'autoJoin', 'optMods', 'winW', 'winH', 'fullscreen', 'minimizeOnLaunch'];
const PROF_MAX = 12;
const profSnap = (s) => Object.fromEntries(PROF_KEYS.filter((k) => k in s).map((k) => [k, JSON.parse(JSON.stringify(s[k]))]));
const profView = (st) => {
  const list = (st.profiles || []).map((p) => ({ id: p.id, name: p.name, version: p.s.version, loader: p.s.loader, ram: p.s.ramGb }));
  const cur = (st.profiles || []).find((p) => p.id === st.activeProfile);
  return { list, active: cur ? cur.id : null, dirty: !!cur && JSON.stringify(profSnap(st.settings)) !== JSON.stringify(profSnap(cur.s)) };
};
ipcMain.handle('prof:list', () => profView(load()));
ipcMain.handle('prof:save', (_e, name, id) => {
  const st = load(); st.profiles = Array.isArray(st.profiles) ? st.profiles : [];
  name = String(name || '').trim().slice(0, 24);
  let p = id ? st.profiles.find((x) => x.id === id) : null;
  if (!p) {
    if (!name) return { error: 'bad_name' };
    if (st.profiles.length >= PROF_MAX) return { error: 'too_many' };
    if (st.profiles.some((x) => x.name.toLowerCase() === name.toLowerCase())) return { error: 'name_taken' };
    p = { id: crypto.randomUUID(), name }; st.profiles.push(p);
  }
  p.s = profSnap(st.settings); st.activeProfile = p.id; save(st);
  return profView(st);
});
ipcMain.handle('prof:apply', (_e, id) => {
  const st = load(), p = (st.profiles || []).find((x) => x.id === id);
  if (!p) return { error: 'not_found' };
  st.settings = Cfg.normalize({ ...st.settings, ...p.s }, st.settings, { versions: ALLOWED, langs: LANGS });
  st.activeProfile = p.id; save(st);
  return { st, view: profView(st) };
});
ipcMain.handle('prof:delete', (_e, id) => {
  const st = load(); st.profiles = (st.profiles || []).filter((x) => x.id !== id);
  if (st.activeProfile === id) st.activeProfile = null;
  save(st); return profView(st);
});

// ---- Thư viện phiên bản: toàn bộ phiên bản Mojang + Fabric / Forge hỗ trợ ----
ipcMain.handle('versions:catalog', async (_e, force) => {
  const c = await V.catalog(!!force);
  if (!c) return null;
  let glory = [];
  try { glory = fs.readdirSync(modsBase(), { withFileTypes: true }).filter((d) => d.isDirectory() && hasGlory(d.name)).map((d) => d.name); } catch {}
  if (hasGlory(DEFAULT_VERSION) && !glory.includes(DEFAULT_VERSION)) glory.push(DEFAULT_VERSION);
  return { ...V.view(c), installed: V.installed(), glory };
});

// ---- Bảo trì, chẩn đoán, xuất / nhập cài đặt ----
const { execFile } = require('child_process');
function dirSize(dir, cap = 80000) {
  let size = 0, n = 0;
  const walk = (d) => {
    let es; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of es) {
      if (n++ > cap) return;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else if (e.isFile()) { try { size += fs.statSync(p).size; } catch {} }
    }
  };
  walk(dir);
  return size;
}
const instanceSubdirs = (sub) => {
  const base = path.join(ROOT(), 'instances');
  return fs.existsSync(base) ? fs.readdirSync(base).map((v) => path.join(base, v, sub)).filter((p) => fs.existsSync(p)) : [];
};
ipcMain.handle('maint:usage', () => {
  const r = ROOT(), sum = (ds) => ds.reduce((a, d) => a + dirSize(d), 0);
  return {
    root: r,
    instances: dirSize(path.join(r, 'instances')), assets: dirSize(path.join(r, 'assets')), libraries: dirSize(path.join(r, 'libraries')),
    runtime: dirSize(path.join(r, 'runtime')), versions: dirSize(path.join(r, 'versions')), skins: dirSize(path.join(r, 'skins')),
    logs: sum(instanceSubdirs('logs')) + sum(instanceSubdirs('crash-reports')), shots: sum(instanceSubdirs('screenshots')),
  };
});
// Dọn dẹp: chỉ những thứ an toàn để tải / tạo lại, không đụng tới world, tài khoản, skin
ipcMain.handle('maint:clear', (_e, key) => {
  let freed = 0, n = 0;
  const wipe = (d, keep) => {
    if (!fs.existsSync(d)) return;
    for (const n of fs.readdirSync(d)) {
      if (keep && keep(n)) continue;
      const p = path.join(d, n);
      try { freed += fs.statSync(p).isDirectory() ? dirSize(p) : fs.statSync(p).size; fs.rmSync(p, { recursive: true, force: true }); } catch {}
    }
  };
  if (key === 'logs') { instanceSubdirs('logs').forEach((d) => wipe(d, (n) => n === 'latest.log')); instanceSubdirs('crash-reports').forEach((d) => wipe(d)); }
  else if (key === 'cache') {
    const st = load(); st.cache = {}; save(st);
    for (const d of [ROOT(), path.join(ROOT(), 'versions')]) if (fs.existsSync(d)) for (const n of fs.readdirSync(d)) if (n.endsWith('.part')) try { fs.unlinkSync(path.join(d, n)); } catch {}
  } else if (key === 'mods') {                                  // xóa mod launcher tự tải để tải lại sạch (không đụng mod bạn tự thêm)
    for (const d of instanceSubdirs('mods')) for (const f of fs.readdirSync(d)) if (f.includes('__') && f.endsWith('.jar')) try { freed += fs.statSync(path.join(d, f)).size; fs.unlinkSync(path.join(d, f)); n++; } catch {}
    const st = load(); if (st.cache) delete st.cache.miss; save(st);
  } else return { ok: false, freed: 0, n: 0 };
  return { ok: true, freed, n };
});
ipcMain.handle('diag:get', () => {
  const st = load(), s = st.settings;
  return {
    launcher: app.getVersion(), electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node,
    os: `${os.type()} ${os.release()} (${process.platform}/${process.arch})`, cpu: `${(os.cpus()[0] || {}).model || '?'} x${os.cpus().length}`,
    ramTotal: os.totalmem(), ramFree: os.freemem(), root: ROOT(), version: curVer(), accounts: st.accounts.length,
    settings: { ramGb: s.ramGb, ramMinGb: s.ramMinGb, jvmPreset: s.jvmPreset, extraJvm: s.extraJvm, javaPath: s.javaPath || '(auto)', downloadThreads: s.downloadThreads, optMods: s.optMods },
  };
});
// Kiểm tra Java: chạy `java -version` (không qua shell)
ipcMain.handle('java:test', (_e, p) => new Promise((ok) => {
  let exe = String(p || '').trim().replace(/^"(.*)"$/, '$1');
  if (!exe) {
    const dir = path.join(ROOT(), 'runtime');
    const jx = process.platform === 'win32' ? 'java.exe' : 'java';
    const cand = (b) => (fs.existsSync(b) ? fs.readdirSync(b).map((n) => path.join(b, n, 'bin', jx)).find((p) => fs.existsSync(p)) : null);
    exe = cand(dir) || cand(path.join(dir, 'j21')) || 'java';
  }
  if (exe.length > 400) return ok({ ok: false, text: 'path too long' });
  execFile(exe, ['-version'], { timeout: 7000, windowsHide: true }, (err, so, se) => {
    const out = String(se || so || '').split(/\r?\n/).filter(Boolean)[0] || '';
    const m = /version "([^"]+)"/.exec(out);
    ok(err && !out ? { ok: false, text: err.code === 'ENOENT' ? 'not found' : String(err.message).slice(0, 120) } : { ok: true, text: m ? m[1] : out.slice(0, 120), major: m ? parseInt(m[1].replace(/^1\./, ''), 10) : 0 });
  });
}));
ipcMain.handle('settings:export', async () => {
  const r = await dialog.showSaveDialog(win, { defaultPath: 'glory-settings.json', filters: [{ name: 'JSON', extensions: ['json'] }] });
  if (r.canceled || !r.filePath) return false;
  const s = { ...load().settings }; delete s.socialUrl;          // địa chỉ server riêng tư không xuất
  fs.writeFileSync(r.filePath, JSON.stringify({ glorySettings: 1, settings: s }, null, 2));
  return true;
});
ipcMain.handle('settings:import', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  let j;
  try { if (fs.statSync(r.filePaths[0]).size > 200000) throw 0; j = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8')); } catch { throw new Error(T('err.import')); }
  if (!j || j.glorySettings !== 1 || typeof j.settings !== 'object') throw new Error(T('err.import'));
  const st = load(); delete j.settings.socialUrl;
  st.settings = Cfg.normalize(j.settings, st.settings, { versions: ALLOWED, langs: LANGS });
  save(st); return st;
});
ipcMain.handle('settings:reset', () => {
  const st = load(), keep = { language: st.settings.language, socialUrl: st.settings.socialUrl, version: st.settings.version, uiMode: st.settings.uiMode };
  st.settings = Cfg.normalize(keep, { ...Cfg.DEFAULTS, version: DEFAULT_VERSION }, { versions: ALLOWED, langs: LANGS });
  save(st); return st;
});

// ---- Skin ----
const skinDir = () => path.join(ROOT(), 'skins');
ipcMain.handle('skin:get', (_e, id) => {
  const a = load().accounts.find((x) => x.id === id);
  if (!a || !a.skin) return null;
  try { return { png: fs.readFileSync(a.skin.file).toString('base64'), model: a.skin.model }; } catch { return null; }
});
ipcMain.handle('skin:save', (_e, { id, png, model }) => {
  const st = load();
  const acc = st.accounts.find((a) => a.id === id);
  if (!acc) throw new Error(T('err.noacc'));
  const buf = Buffer.from(String(png), 'base64');
  if (buf.length > 256 * 1024 || buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error(T('err.skinInvalid'));
  if (buf.readUInt32BE(16) !== 64 || buf.readUInt32BE(20) !== 64) throw new Error(T('err.skin64'));
  fs.mkdirSync(skinDir(), { recursive: true });
  const file = path.join(skinDir(), `${acc.name}.png`);
  fs.writeFileSync(file, buf);
  // Cho mod CustomSkinLoader (nếu bạn cài): <game>/CustomSkinLoader/LocalSkin/skins/<tên>.png
  const csl = path.join(ROOT(), 'CustomSkinLoader', 'LocalSkin', 'skins');
  fs.mkdirSync(csl, { recursive: true });
  fs.writeFileSync(path.join(csl, `${acc.name}.png`), buf);
  acc.skin = { file, model: model === 'slim' ? 'slim' : 'classic' };
  save(st); return st;
});
ipcMain.handle('skin:clear', (_e, id) => {
  const st = load();
  const acc = st.accounts.find((a) => a.id === id);
  if (acc && acc.skin) {
    for (const f of [acc.skin.file, path.join(ROOT(), 'CustomSkinLoader', 'LocalSkin', 'skins', `${acc.name}.png`)]) { try { fs.unlinkSync(f); } catch {} }
    delete acc.skin; save(st);
  }
  return st;
});
// ---- Cape: cape Glory mặc định (tài khoản offline, bật/tắt được) và cape tự chọn (chỉ Glory Premium) ----
const DEFAULT_CAPE = path.join(__dirname, 'renderer', 'glory-cape.png');
const capeDir = () => path.join(ROOT(), 'capes');
const BETA_FREE_PREMIUM = true;   // BETA: ai cũng dùng được tính năng Premium. Ra bản chính thức thì đổi thành false
const vipOf = (acc) => !!acc && (BETA_FREE_PREMIUM || !!(social && social.vipFor(acc.id)));
const customCapeFile = (acc) => { const f = acc && acc.cape && acc.cape.file; return f && path.dirname(f) === capeDir() && fs.existsSync(f) ? f : null; };
const capeBanned = () => !!(social && social.capeBanned && social.capeBanned());          // cape tự chọn bị nhân viên gỡ: dùng cape mặc định
const capeVip = (acc) => vipOf(acc) || !!(acc && acc.cape && acc.cape.free);          // cape lấy từ Cape Gallery hoặc tự vẽ: không cần Premium
const capePlanOf = (acc) => Cape.plan({ acc, vip: capeVip(acc), defaultFile: DEFAULT_CAPE, customFile: capeBanned() ? null : customCapeFile(acc) });
function capeView(acc) {
  const pl = capePlanOf(acc);
  let preview = null; try { if (pl.file) preview = fs.readFileSync(pl.file).toString('base64'); } catch {}
  return { on: pl.on, src: pl.src, ms: pl.ms, kind: pl.kind, vip: vipOf(acc), hasCustom: !!customCapeFile(acc) && !capeBanned(), banned: capeBanned(), free: !!(acc.cape && acc.cape.free), name: (acc.cape && acc.cape.name) || '', preview };
}
const capeAcc = (st, id) => { const a = st.accounts.find((x) => x.id === id); if (!a) throw new Error(T('err.noacc')); return a; };
// ---- Liên kết Discord bằng mã xác thực 6 ký tự: người chơi gõ /verify trong Discord, bot tạo mã (hiệu lực 5 phút, dùng một lần);
// người chơi nhập mã vào launcher, launcher gửi mã + thông tin tài khoản tới bot, bot trả lại ID + tên Discord. Đổi địa chỉ bằng biến môi trường GLORY_DISCORD_API ----
const DISCORD_VERIFY_URL = process.env.GLORY_DISCORD_API || 'https://glory-bot-1.onrender.com/api/client/verify';
ipcMain.handle('discord:state', (_e, id) => { const a = capeAcc(load(), id); return a.discord || null; });
ipcMain.handle('discord:link', async (_e, id, o = {}) => {
  const st = load(), acc = capeAcc(st, id);
  const code = String(o.code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) throw new Error('dc_code');
  const me = social && social.meBrief ? social.meBrief() : null;
  const body = {
    code, mcUsername: acc.name,
    accountType: acc.type === 'microsoft' ? 'Microsoft Premium' : 'Crack',
    hasGloryKey: vipOf(acc),
    roleTitle: me && (me.owner || me.lvl >= 2) ? 'Administrator' : 'Member',
  };
  // Bot ở gói miễn phí của Render có thể đang "ngủ": lần gọi đầu có thể mất gần một phút
  let r; try { r = await fetch(DISCORD_VERIFY_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'GloryLauncher' }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000) }); } catch { throw new Error('dc_net'); }
  if (r.status === 404 || r.status === 400) throw new Error('dc_code_bad');
  if (r.status === 410) throw new Error('dc_expired');
  if (r.status === 429) throw new Error('dc_rate');
  if (!r.ok) throw new Error('dc_http_' + r.status);
  let j = {}; try { j = await r.json(); } catch {}
  const discordId = String(j.discordId || ''), discordTag = String(j.discordTag || '').slice(0, 40);
  if (!/^\d{17,20}$/.test(discordId)) throw new Error('dc_http_bad');
  acc.discord = { id: discordId, tag: discordTag || discordId, at: Date.now() }; save(st);
  return acc.discord;
});
ipcMain.handle('cape:state', (_e, id) => capeView(capeAcc(load(), id)));
ipcMain.handle('cape:set', (_e, id, o = {}) => {
  const st = load(), acc = capeAcc(st, id), c = { ...(acc.cape || {}) };
  if (typeof o.on === 'boolean') c.on = o.on;
  if (o.src === 'custom' || o.src === 'default') {
    if (o.src === 'custom' && capeBanned()) throw new Error('cape_banned');
    if (o.src === 'custom' && !capeVip(acc)) throw new Error('cape_vip');           // cape tự chọn là tính năng của Glory Premium
    c.src = o.src;
  }
  acc.cape = c; save(st); return capeView(acc);
});
ipcMain.handle('cape:upload', (_e, id, b64, name) => {
  const st = load(), acc = capeAcc(st, id);
  if (!vipOf(acc)) throw new Error('cape_vip');
  if (capeBanned()) throw new Error('cape_banned');
  const buf = Buffer.from(String(b64 || ''), 'base64'), r = Cape.inspect(buf);
  if (!r.ok) throw new Error('cape_' + r.error);
  fs.mkdirSync(capeDir(), { recursive: true });
  const file = path.join(capeDir(), `${String(acc.id).replace(/[^0-9a-f-]/gi, '')}.png`);
  fs.writeFileSync(file, buf);
  acc.cape = { ...(acc.cape || {}), file, src: 'custom', on: true, name: String(name || '').slice(0, 24) }; save(st);
  if (social && social.capeShare) social.capeShare(buf.toString('base64'));
  return capeView(acc);
});
// Lưu ảnh cape (từ Cape Gallery hoặc tự vẽ) cho tài khoản rồi dùng luôn; nếu đã có thư mục game của phiên bản đang chọn thì chép vào ngay
function capeUse(acc, buf, name) {
  if (capeBanned()) throw new Error('cape_banned');
  const r = Cape.inspect(buf); if (!r.ok) throw new Error('cape_' + r.error);
  fs.mkdirSync(capeDir(), { recursive: true });
  const file = path.join(capeDir(), `${String(acc.id).replace(/[^0-9a-f-]/gi, '')}.png`);
  fs.writeFileSync(file, buf);
  acc.cape = { ...(acc.cape || {}), file, src: 'custom', on: true, free: true, name: String(name || '').slice(0, 24) };
  try { const st0 = load(); const d = instanceDir(st0.settings.version); if (fs.existsSync(d)) Cape.syncLocal({ instDir: d, name: acc.name, file }); } catch {}
}
ipcMain.handle('cape:apply', async (_e, id, capeId) => {
  const st = load(), acc = capeAcc(st, id);
  if (!social || !social.capeGet) throw new Error('no_server');
  let c; try { c = await social.capeGet(capeId); } catch (e) { throw new Error(e && e.message || 'net'); }
  capeUse(acc, Buffer.from(String(c.img).replace(/^data:image\/png;base64,/, ''), 'base64'), c.name);
  save(st); return { ...capeView(acc), name: c.name };
});
ipcMain.handle('cape:applyLocal', (_e, id, b64, name) => {
  const st = load(), acc = capeAcc(st, id);
  capeUse(acc, Buffer.from(String(b64 || ''), 'base64'), name || 'My cape');
  save(st); return capeView(acc);
});
ipcMain.handle('cape:remove', (_e, id) => {
  const st = load(), acc = capeAcc(st, id), f = customCapeFile(acc);
  if (f) { try { fs.unlinkSync(f); } catch {} }
  if (acc.cape) { delete acc.cape.file; delete acc.cape.name; acc.cape.free = false; acc.cape.src = 'default'; }
  save(st); if (social && social.capeUnshare) social.capeUnshare();
  return capeView(acc);
});
// Skin mặc định của Minecraft (Steve / Alex): tải một lần từ minotar rồi lưu cache; offline thì trả null để giao diện tự vẽ
ipcMain.handle('skin:default', async (_e, slim) => {
  const name = slim ? 'MHF_Alex' : 'MHF_Steve', file = path.join(skinDir(), `_default_${name}.png`);
  try { return fs.readFileSync(file).toString('base64'); } catch {}
  try {
    let buf = null;
    for (const u of [`https://minotar.net/skin/${name}`, `https://mc-heads.net/skin/${name}`, `https://crafatar.com/skins/${slim ? '6ab4317889fd490597f60f67d9d76fd9' : 'c06f89064c8a49119c29ea1dbd1aab82'}`]) {   // several mirrors, first one that answers wins
      try { const r = await fetch(u, { headers: { 'User-Agent': 'GloryLauncher/0.2' }, signal: AbortSignal.timeout(8000) }); if (!r.ok) continue; const b = Buffer.from(await r.arrayBuffer()); if (b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') { buf = b; break; } } catch {}
    }
    if (!buf) return null;
    fs.mkdirSync(skinDir(), { recursive: true }); fs.writeFileSync(file, buf);
    return buf.toString('base64');
  } catch { return null; }
});
// Truyền skin vào game; mod Glory đọc 2 thuộc tính này để áp dụng cho người chơi
function skinArgs(acc) {
  if (!acc.skin || !fs.existsSync(acc.skin.file)) return [];
  return [`-Dglory.skin=${acc.skin.file}`, `-Dglory.skinModel=${acc.skin.model}`];
}

let running = false;
// Máy yếu: khi game chạy, hạ độ ưu tiên của launcher (và các tiến trình con của nó) để game được ưu tiên CPU; game xong thì trả lại
function prioLauncher(low, gamePid) {
  try {
    const P = os.constants.priority;
    for (const m of app.getAppMetrics()) { try { os.setPriority(m.pid, low ? P.PRIORITY_BELOW_NORMAL : P.PRIORITY_NORMAL); } catch {} }
    if (low && gamePid) { try { os.setPriority(gamePid, P.PRIORITY_ABOVE_NORMAL); } catch {} }
  } catch {}
}
async function startGame(opts = {}) {
  if (running) throw new Error(T('err.running'));
  const send = (ch, d) => win && !win.isDestroyed() && win.webContents.send(ch, d);
  const log = (m) => { send('game:log', m); if (social) social.track(m); };
  const st = load();
  const acc = st.accounts.find((a) => a.id === st.selected);
  if (!acc) throw new Error(T('err.addFirst'));
  const want = opts.version || st.settings.version;
  const ver = ALLOWED.includes(want) ? want : DEFAULT_VERSION;
  const wantLoader = opts.loader || st.settings.loader;
  const loader = LOADERS.includes(wantLoader) ? wantLoader : 'fabric';
  const key = instKey(ver, loader);                       // thư mục game riêng của (phiên bản, bộ nạp)
  running = true;
  progressSink = (o) => send('game:progress', o);
  if (social) social.setGame({ version: ver });
  let watch;
  try {
    const cat = await V.catalog().catch(() => null);     // có danh mục thì kiểm tra bộ nạp có hỗ trợ phiên bản này không
    if (cat && cat.versions.length) {
      if (loader === 'fabric' && cat.fabric.length && !cat.fabric.includes(ver)) throw new Error(T('err.noFabric', { v: ver }));
      if (loader === 'forge' && !V.forgeFor(cat, ver)) throw new Error(T('err.noForge', { v: ver }));
    }
    log(T('m.launching2', { v: ver, l: T('ld.' + loader) }));
    log(T('m.account', { n: acc.name }));
    const t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(1);
    const major = await V.javaMajor(ver);
    const javaP = ensureJava(st.settings, log, major);
    let custom;                                            // vanilla: không có; Fabric / Forge: id phiên bản đã cài
    if (loader === 'fabric') {
      [custom] = await Promise.all([ensureFabric(ver, log).then(async (id) => { await ensureClientJar(ver, id, log); return id; }), ensureMods(ver, log), javaP]);
    } else if (loader === 'forge') {
      custom = await ensureForge(ver, await javaP, log);
      await ensureClientJar(ver, custom, log);
    } else { await ensureClientJar(ver, ver, log); await javaP; }
    // Tải song song toàn bộ thư viện + assets của bản vanilla (nhanh hơn nhiều so với MCLC); lỗi thì MCLC tự tải bù
    try {
      const vj = await V.vanillaJson(ver);
      await Fast.prefetchVanilla({ root: ROOT(), vj, download, getJson, threads: Math.max(16, st.settings.downloadThreads || 24), source: st.settings.downloadSource, log, prog, label: T('p.game') });
    } catch (e) { log('Fast download skipped: ' + e.message); }
    const javaPath = await javaP;
    const vtype = await V.typeOf(ver);
    log(T('m.prepared', { s: secs() }));

    // Skin + cape: CustomSkinLoader đọc <game>/CustomSkinLoader/LocalSkin/{skins,capes}/<tên>.png; thiếu mod thì skin dùng resource pack GlorySkin
    const hasSkin = !!(acc.skin && fs.existsSync(acc.skin.file));
    const capePl = capePlanOf(acc);
    let sklMod = false;
    if (hasSkin || capePl.file) {
      if (hasSkin) {
        const d = path.join(instanceDir(key), 'CustomSkinLoader', 'LocalSkin', 'skins');
        fs.mkdirSync(d, { recursive: true });
        fs.copyFileSync(acc.skin.file, path.join(d, `${acc.name}.png`));
        log(T('m.skinOn', { model: acc.skin.model }));
      }
      sklMod = await ensureSkinMod(ver, loader, key, log);
    }
    try { Cape.syncLocal({ instDir: instanceDir(key), name: acc.name, file: capePl.file }); } catch (e) { log(`Cape: ${e.message}`); }
    if (hasSkin || capePl.file) { try { Cape.tune(instanceDir(key)); } catch {} }
    if (capePl.file) log(sklMod ? `Cape: ${capePl.kind} cape is on (shown through CustomSkinLoader)` : 'Cape: CustomSkinLoader is not available for this version, so the cape cannot be shown');
    try { TexPack().sync(st.settings.texPack, ver, key, log); } catch (e) { log(`Texture pack: ${e.message}`); }
    try { if (social && social.cosmWorn) { const w = await Promise.race([social.cosmWorn(), new Promise((r) => setTimeout(() => r(null), 4000))]); require('./cosmetics.js').sync(instanceDir(key), w, log); } } catch (e) { log(`Cosmetics: ${e.message}`); }
    try { Menu().sync(!!st.settings.menuOn, instanceDir(key), log, { mod: loader === 'fabric' && !st.settings.safeMode && !!require('./cosmetics.js').jarFor(ver, cosBase(), 'menu') }); } catch (e) { log(`Menu layout: ${e.message}`); }
    try { SkinPack.sync({ instDir: instanceDir(key), ver, name: acc.name, skinFile: acc.skin && acc.skin.file, enabled: hasSkin && !sklMod, log }); } catch (e) { log(`Skin pack: ${e.message}`); }

    purgeBrokenJars(log);
    try { await MenuVideo.convertAll(instanceDir(key), log, (label) => send('game:progress', { label })); } catch (e) { log('Menu video: ' + e.message); }   // mp4 wallpapers of the in-game menu
    const quick = opts.quickPlay || (st.settings.autoJoin && ADDR_RE.test(st.settings.autoJoin) ? st.settings.autoJoin : '');
    if (quick && !opts.quickPlay) log(T('m.autoJoin', { a: quick }));
    const launcher = new Client();
    launcher.on('progress', (p) => send('game:progress', { label: T('p.game'), done: p.task, total: p.total }));
    let lastAct = Date.now(), lastDl = 0, spawned = false;
    launcher.on('download-status', (d) => {                  // tiến độ từng file đang tải (client jar, libraries, assets)
      lastAct = Date.now();
      if (lastAct - lastDl < 120) return;
      lastDl = lastAct;
      send('game:progress', { label: `${T('p.game')}: ${String(d.name || '').slice(0, 48)}`, done: d.current, total: d.total, bytes: true });
    });
    launcher.on('download', (n) => { lastAct = Date.now(); log(`Downloaded ${n}`); });
    launcher.on('progress', () => { lastAct = Date.now(); });
    watch = setInterval(() => { if (!spawned && Date.now() - lastAct > 25000) { lastAct = Date.now(); log('Still waiting for the network... (no data for 25s)'); } }, 5000);
    launcher.on('debug', (m) => { lastAct = Date.now(); log(m); });
    launcher.on('data', log);
    launcher.on('close', (code) => { running = false; prioLauncher(false); if (social) social.setGame(null); send('game:close', code); if (win && !win.isDestroyed()) win.show(); });

    // getAuth() của MCLC trả về Promise -> phải await, nếu không name / accessToken / userProperties rỗng và 1.8.9 (minecraftArguments dạng chuỗi) mất luôn giá trị sau --username -> "Missing required option 'version'"
    let authorization;
    if (acc.type === 'microsoft') {
      // Tài khoản chính chủ: lấy Minecraft token còn hạn (tự làm mới bằng refresh token đã lưu)
      let ses = null;
      try { ses = await msa().session(acc.id); } catch (e) { throw new Error(T('ms.err.network')); }
      if (!ses) throw new Error(T('ms.err.relogin'));
      acc.name = ses.profile.name;
      authorization = { access_token: ses.token, client_token: crypto.randomBytes(16).toString('hex'), uuid: ses.profile.id, name: ses.profile.name, user_properties: '{}', meta: { type: 'msa', demo: false } };
    } else {
      const baseAuth = (await Authenticator.getAuth(acc.name)) || {};
      authorization = {
        ...baseAuth,
        access_token: baseAuth.access_token || crypto.randomBytes(16).toString('hex'),
        client_token: baseAuth.client_token || crypto.randomBytes(16).toString('hex'),
        user_properties: baseAuth.user_properties || '{}',
        meta: baseAuth.meta || { type: 'mojang', demo: false },
        name: acc.name,
        uuid: SkinPack.offlineUuid(acc.name),                    // tài khoản offline, UUID cố định giống server offline-mode
      };
    }
    { const freeGb = os.freemem() / 2 ** 30, totalGb = os.totalmem() / 2 ** 30, need = st.settings.ramGb;   // cảnh báo sớm: thiếu RAM trống là nguyên nhân hay gặp nhất khiến game "Not Responding"
      if (freeGb < need + 0.8) {
        const msg = T('m.lowram', { free: freeGb.toFixed(1), need, total: totalGb.toFixed(1) }); log(msg);
        if (!startGame.warned) { startGame.warned = true; try { dialog.showMessageBox(win && !win.isDestroyed() ? win : undefined, { type: 'warning', title: 'Glory PvP Client', message: msg, buttons: ['OK'] }).catch(() => {}); } catch {} }   // không chặn: game vẫn khởi động
      } }
    const proc = await launcher.launch({
      authorization,
      root: ROOT(),
      javaPath,
      version: { number: ver, type: vtype, ...(custom ? { custom } : {}) },
      overrides: { gameDirectory: instanceDir(key), maxSockets: st.settings.downloadThreads }, // mặc định chỉ 2 kết nối -> tải assets/libraries rất chậm
      timeout: 60000,
      memory: { max: `${st.settings.ramGb}G`, min: `${Math.min(st.settings.ramMinGb, st.settings.ramGb)}G` },
      customArgs: [...Cfg.jvmArgs(st.settings, major), '-Dlog4j2.formatMsgNoLookups=true', ...(st.settings.ignoreGpuCheck ? ['-Dsodium.checks.issue899=false'] : []), ...skinArgs(acc)],
      customLaunchArgs: await V.quickArgs(ver, quick),
      ...(st.settings.fullscreen || st.settings.winW || st.settings.winH
        ? { window: st.settings.fullscreen ? { fullscreen: true } : { ...(st.settings.winW ? { width: String(st.settings.winW) } : {}), ...(st.settings.winH ? { height: String(st.settings.winH) } : {}) } } : {}),
    });
    spawned = true; clearInterval(watch);
    if (!proc) throw new Error(T('err.launch'));
    prioLauncher(true, proc.pid);
    log(T('m.spawned', { s: secs() }));
    send('game:progress', { hide: true });
    if (st.settings.minimizeOnLaunch) win.minimize();
  } catch (e) {
    clearInterval(watch);
    running = false;
    if (social) social.setGame(null);
    throw e;
  }
}
ipcMain.handle('game:launch', (_e, addr) => startGame(typeof addr === 'string' && ADDR_RE.test(addr.trim()) ? { quickPlay: addr.trim() } : {}));
// Trạng thái server (online / số người) cho thẻ Servers; nhớ 45 giây để không gọi dồn
const pingCache = new Map();
ipcMain.handle('servers:ping', async (_e, addr) => {
  addr = String(addr || '').trim();
  if (!ADDR_RE.test(addr)) return null;
  const c = pingCache.get(addr);
  if (c && Date.now() - c.at < 45000) return c.v;
  try { const d = await McPing.ping(addr, 5000); if (d) { pingCache.set(addr, { at: Date.now(), v: d }); return d; } } catch {}
  try {
    const r = await fetch(`https://api.mcsrvstat.us/3/${addr}`, { headers: { 'User-Agent': 'GloryLauncher/0.4' }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    const j = await r.json();
    const v = { online: !!j.online, players: (j.players && j.players.online) || 0, max: (j.players && j.players.max) || 0, icon: '' };
    pingCache.set(addr, { at: Date.now(), v });
    return v;
  } catch { return null; }
});

// ---- Thư mục game ------------------------------------------------------
const FOLDERS = ['game', 'mods', 'resourcepacks', 'shaderpacks', 'saves', 'screenshots', 'config', 'logs'];
const ADD_EXT = { mods: ['jar'], resourcepacks: ['zip'], shaderpacks: ['zip'] };
const curVer = () => { const s = load().settings; return instKey(ALLOWED.includes(s.version) ? s.version : DEFAULT_VERSION, LOADERS.includes(s.loader) ? s.loader : 'fabric'); };
const folderPath = (key, ver) => (key === 'game' ? instanceDir(ver) : path.join(instanceDir(ver), key));
function dirStats(dir) {
  let size = 0, n = 0, count = 0;
  const walk = (d, depth) => {
    let es; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of es) {
      if (n++ > 20000) return;
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (depth < 4) walk(p, depth + 1); } else { try { size += fs.statSync(p).size; } catch {} }
    }
  };
  walk(dir, 0);
  try { count = fs.readdirSync(dir).length; } catch {}
  return { count, size };
}
ipcMain.handle('folders:list', () => {
  const ver = curVer();
  return { version: ver, items: FOLDERS.map((key) => { const p = folderPath(key, ver), ok = fs.existsSync(p); return { key, exists: ok, addable: !!ADD_EXT[key], ...(ok ? dirStats(p) : { count: 0, size: 0 }) }; }) };
});
ipcMain.handle('folders:open', (_e, key) => {
  if (!FOLDERS.includes(key)) return '';
  const p = folderPath(key, curVer()); fs.mkdirSync(p, { recursive: true });
  return shell.openPath(p);
});
// ---- Texture Studio: vẽ lại mọi texture / GUI của game, xuất - nhập resource pack .zip (texpack.js) ----
let _tex = null;
const TexPack = () => _tex || (_tex = TexPackF({
  ROOT, instanceDir, packFormat: SkinPack.packFormat, isVip: () => vipOf(selAccount()),
  ensureJar: async (ver) => { await ensureClientJar(ver, ver, () => {}); return path.join(ROOT(), 'versions', ver, `${ver}.jar`); },
}));
const texVer = (v) => { const s = load().settings; v = typeof v === 'string' && V && V.ID_RE.test(v) && ALLOWED.includes(v) ? v : s.version; return ALLOWED.includes(v) ? v : DEFAULT_VERSION; };
const texKey = (ver) => { const s = load().settings; return instKey(ver, LOADERS.includes(s.loader) ? s.loader : 'fabric'); };
const texErr = (e) => { throw new Error(/^tx_[a-z_]+$/.test(e && e.message) ? e.message : 'tx_fail'); };
const texSet = (patch) => { const st = load(); st.settings = Cfg.normalize(patch, st.settings, { versions: ALLOWED, langs: LANGS }); save(st); return st.settings; };
ipcMain.handle('tex:state', () => {
  const t = TexPack(), s = load().settings, ver = texVer();
  return { vip: vipOf(selAccount()), ver, limit: t.limit(), active: s.texPack || '', packs: t.list(), on: t.installed(texKey(ver)) };
});
ipcMain.handle('tex:create', (_e, name) => { try { return TexPack().create(name); } catch (e) { texErr(e); } });
ipcMain.handle('tex:rename', (_e, id, name) => { try { TexPack().rename(id, name); return true; } catch (e) { texErr(e); } });
ipcMain.handle('tex:remove', (_e, id) => { try { TexPack().remove(id); if (load().settings.texPack === id) texSet({ texPack: '' }); return true; } catch (e) { texErr(e); } });
ipcMain.handle('tex:activate', (_e, id) => { try { if (id && !TexPack().meta(id)) throw new Error('tx_pack'); texSet({ texPack: id || '' }); return true; } catch (e) { texErr(e); } });
ipcMain.handle('tex:catalog', async (_e, ver) => { try { const t = TexPack(); return await t.catalog(texVer(ver)); } catch (e) { texErr(e); } });
ipcMain.handle('tex:overrides', (_e, id) => { try { return TexPack().overrides(id); } catch (e) { texErr(e); } });
ipcMain.handle('tex:get', async (_e, id, ver, rels) => { try { return await TexPack().getMany(id || '', texVer(ver), rels); } catch (e) { texErr(e); } });
ipcMain.handle('tex:save', async (_e, id, ver, rel, b64) => {
  try { if (typeof b64 !== 'string' || b64.length > 12e6) throw new Error('tx_png'); return await TexPack().save(id, texVer(ver), rel, Buffer.from(b64, 'base64')); } catch (e) { texErr(e); }
});
ipcMain.handle('tex:reset', (_e, id, rel) => { try { TexPack().reset(id, rel); return true; } catch (e) { texErr(e); } });
ipcMain.handle('tex:export', async (_e, id, ver) => {
  try {
    const t = TexPack(), m = t.meta(id); if (!m) throw new Error('tx_pack');
    const r = await dialog.showSaveDialog(win, { defaultPath: `${t.fileSafe(m.name)}.zip`, filters: [{ name: 'Resource pack', extensions: ['zip'] }] });
    if (r.canceled || !r.filePath) return null;
    return { file: r.filePath, count: t.exportTo(id, texVer(ver), r.filePath) };
  } catch (e) { texErr(e); }
});
ipcMain.handle('tex:import', async () => {
  try {
    const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'Resource pack', extensions: ['zip'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    return TexPack().importFrom(r.filePaths[0], path.basename(r.filePaths[0], path.extname(r.filePaths[0])));
  } catch (e) { texErr(e); }
});
ipcMain.handle('tex:openFolder', () => { const k = texKey(texVer()), d = path.join(instanceDir(k), 'resourcepacks'); fs.mkdirSync(d, { recursive: true }); return shell.openPath(d); });

// ---- Thiết kế menu chính (menu.js): kéo thả nút / chữ / ảnh, ẩn - dời nút gốc; mod Glory đọc layout.json ----
let _menu = null;
const Menu = () => _menu || (_menu = MenuF({ ROOT }));
const mnErr = (e) => { throw new Error(/^mn_[a-z_]+$/.test(e && e.message) ? e.message : 'mn_fail'); };
ipcMain.handle('menu:state', () => { try { return { on: !!load().settings.menuOn, ...Menu().state() }; } catch (e) { mnErr(e); } });
ipcMain.handle('menu:save', (_e, L) => { try { return Menu().save(L); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:enable', (_e, on) => { try { texSet({ menuOn: !!on }); return !!on; } catch (e) { mnErr(e); } });
ipcMain.handle('menu:select', (_e, id) => { try { return Menu().select(String(id)); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:create', (_e, name, L) => { try { return Menu().createPreset(String(name || ''), L && typeof L === 'object' ? L : null); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:rename', (_e, id, name) => { try { return Menu().renamePreset(String(id), String(name || '')); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:remove', (_e, id) => { try { return Menu().removePreset(String(id)); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:addImage', (_e, b64) => { try { if (typeof b64 !== 'string' || b64.length > 8400000) throw new Error('mn_png'); return Menu().putImage(Buffer.from(b64, 'base64')); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:delImage', (_e, f) => { try { return Menu().delImage(String(f)); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:image', (_e, f) => { try { return Menu().imageData(String(f)); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:bgState', () => { try { return Menu().bgState(); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:bgBegin', (_e, meta) => { try { return Menu().bgBegin(meta); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:bgFrame', (_e, i, b64) => { try { if (typeof b64 !== 'string' || b64.length > 8400000) throw new Error('mn_png'); return Menu().bgFrame(Number(i), Buffer.from(b64, 'base64')); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:bgEnd', () => { try { return Menu().bgEnd(); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:bgCfg', (_e, c) => { try { return Menu().bgCfg(c); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:bgClear', () => { try { return Menu().bgClear(); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:bgFrameData', (_e, i) => { try { return Menu().bgFrameData(Number(i)); } catch (e) { mnErr(e); } });
ipcMain.handle('menu:export', async () => {
  try {
    const r = await dialog.showSaveDialog(win, { defaultPath: 'glory-menu.gmenu.zip', filters: [{ name: 'Glory menu', extensions: ['zip'] }] });
    if (r.canceled || !r.filePath) return null; return { file: r.filePath, count: Menu().exportTo(r.filePath) };
  } catch (e) { mnErr(e); }
});
ipcMain.handle('menu:import', async () => {
  try {
    const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'Glory menu', extensions: ['zip'] }] });
    if (r.canceled || !r.filePaths[0]) return null; return Menu().importFrom(r.filePaths[0]);
  } catch (e) { mnErr(e); }
});
// ---- Nền menu tuỳ chọn: ảnh (ai cũng dùng được) hoặc video mp4/webm (chỉ Glory Premium) ----
const bgDir = () => path.join(ROOT(), 'bg');
const BG_IMG = ['png', 'jpg', 'jpeg', 'webp', 'gif'], BG_VID = ['mp4', 'webm'], BG_AUD = ['mp3', 'ogg', 'wav', 'm4a', 'flac'];
const selAccount = () => { const st = load(); return st.accounts.find((a) => a.id === st.selected) || null; };
ipcMain.handle('bg:state', () => ({ vip: vipOf(selAccount()) }));
// Thư viện nền đã dùng: bg/library.json = [{ file, name, at }]; file nằm cùng thư mục, tên đặt tuỳ ý (tối đa 40 ký tự)
const BG_MAX_LIB = 24, BG_MAX_MUSIC = 12;
const bgLibFile = () => path.join(bgDir(), 'library.json');
const cleanBgName = (v, fb) => { const n = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40); return n || fb || ''; };
function bgLib() {                                                           // đọc thư viện, bỏ mục mất file, nhận thêm file nền cũ chưa có trong danh sách
  let lib = []; try { const j = JSON.parse(fs.readFileSync(bgLibFile(), 'utf8')); if (Array.isArray(j)) lib = j.filter((x) => x && Cfg.ANY_BG_RE.test(String(x.file || ''))); } catch {}
  let files = []; try { files = fs.readdirSync(bgDir()).filter((f) => Cfg.ANY_BG_RE.test(f)); } catch {}
  const have = new Set(files); lib = lib.filter((x) => have.has(x.file));
  for (const f of files) if (!lib.some((x) => x.file === f)) { let at = 0; try { at = fs.statSync(path.join(bgDir(), f)).mtimeMs; } catch {} lib.push({ file: f, name: '', at }); }
  return lib;
}
function bgLibSave(lib) { try { fs.mkdirSync(bgDir(), { recursive: true }); fs.writeFileSync(bgLibFile(), JSON.stringify(lib.map((x) => ({ file: x.file, name: x.name || '', at: x.at || 0 })))); } catch {} }
const bgItem = (x) => { let size = 0; try { size = fs.statSync(path.join(bgDir(), x.file)).size; } catch {} return { file: x.file, kind: /^mu-/i.test(x.file) ? 'audio' : /\.(mp4|webm)$/i.test(x.file) ? 'video' : 'image', name: x.name || '', size, at: x.at || 0 }; };
function bgPrune(lib, audio, keepNew) {                                     // quá giới hạn: bỏ mục cũ nhất cùng nhóm (không đụng file đang dùng / vừa thêm)
  const cs = load().settings, inUse = new Set([cs.bgFile, cs.bgMusic, keepNew]), isA = (x) => /^mu-/i.test(x.file), max = audio ? BG_MAX_MUSIC : BG_MAX_LIB;
  const group = () => lib.filter((x) => isA(x) === audio);
  while (group().length > max) {
    const g = group(); let vic = null; for (let k = g.length - 1; k >= 0; k--) if (!inUse.has(g[k].file)) { vic = g[k]; break; }
    if (!vic) break; lib.splice(lib.indexOf(vic), 1); try { fs.unlinkSync(path.join(bgDir(), vic.file)); } catch {}
  }
}
ipcMain.handle('bg:list', () => bgLib().sort((a, b) => (b.at || 0) - (a.at || 0)).map(bgItem));
ipcMain.handle('bg:rename', (_e, file, name) => {
  const lib = bgLib(), it = lib.find((x) => x.file === String(file || '')); if (!it) throw new Error('bg_missing');
  it.name = cleanBgName(name, ''); bgLibSave(lib); return bgItem(it);
});
ipcMain.handle('bg:remove', (_e, file) => {
  file = String(file || ''); if (!Cfg.ANY_BG_RE.test(file)) throw new Error('bg_missing');
  const cs = load().settings; if (cs.bgFile === file || cs.bgMusic === file) throw new Error('bg_inuse');
  try { fs.unlinkSync(path.join(bgDir(), file)); } catch {}
  bgLibSave(bgLib().filter((x) => x.file !== file)); return true;
});
ipcMain.handle('bg:pick', async (_e, kind) => {
  if (kind !== 'image' && kind !== 'video') throw new Error('bg_kind');
  if (kind === 'video' && !vipOf(selAccount())) throw new Error('bg_vip');
  const exts = kind === 'video' ? BG_VID : BG_IMG;
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: kind === 'video' ? 'Video' : 'Image', extensions: exts }] });
  if (r.canceled || !r.filePaths[0]) return null;
  const src = r.filePaths[0], ext = path.extname(src).slice(1).toLowerCase();
  if (!exts.includes(ext)) throw new Error('bg_type');
  let size = 0; try { size = fs.statSync(src).size; } catch { throw new Error('bg_read'); }
  if (size > (kind === 'video' ? 200 : 25) * 1048576) throw new Error(kind === 'video' ? 'bg_big_video' : 'bg_big_image');
  fs.mkdirSync(bgDir(), { recursive: true });
  const name = 'bg-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.' + ext;
  fs.copyFileSync(src, path.join(bgDir(), name));
  const lib = bgLib(), label = cleanBgName(path.basename(src, path.extname(src)), kind === 'video' ? 'Video' : 'Image');
  const it = lib.find((x) => x.file === name) || (lib.push({ file: name }), lib[lib.length - 1]); it.name = label; it.at = Date.now();
  lib.sort((a, b) => (b.at || 0) - (a.at || 0)); bgPrune(lib, false, name);
  bgLibSave(lib);
  return { kind, file: name, name: label, size };
});
// Nhạc riêng làm âm thanh nền (chỉ Glory Premium): mp3 / ogg / wav / m4a / flac, tối đa 30 MB, tối đa 12 bài
ipcMain.handle('bg:musicPick', async () => {
  if (!vipOf(selAccount())) throw new Error('bg_vipmusic');
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'Audio', extensions: BG_AUD }] });
  if (r.canceled || !r.filePaths[0]) return null;
  const src = r.filePaths[0], ext = path.extname(src).slice(1).toLowerCase();
  if (!BG_AUD.includes(ext)) throw new Error('bg_type');
  let size = 0; try { size = fs.statSync(src).size; } catch { throw new Error('bg_read'); }
  if (size > 30 * 1048576) throw new Error('bg_big_music');
  fs.mkdirSync(bgDir(), { recursive: true });
  const name = 'mu-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.' + ext;
  fs.copyFileSync(src, path.join(bgDir(), name));
  const lib = bgLib(), label = cleanBgName(path.basename(src, path.extname(src)), 'Music');
  const it = lib.find((x) => x.file === name) || (lib.push({ file: name }), lib[lib.length - 1]); it.name = label; it.at = Date.now();
  lib.sort((a, b) => (b.at || 0) - (a.at || 0)); bgPrune(lib, true, name); bgLibSave(lib);
  return { kind: 'audio', file: name, name: label, size };
});
// Màu chủ đạo của ảnh nền (dự phòng khi renderer không đọc được điểm ảnh)
ipcMain.handle('bg:color', (_e, file) => {
  if (!Cfg.BG_FILE_RE.test(String(file || ''))) return null;
  try {
    const img = nativeImage.createFromPath(path.join(bgDir(), file)); if (img.isEmpty()) return null;
    const sm = img.resize({ width: 64, quality: 'good' }), bm = sm.toBitmap(), d = new Uint8ClampedArray(bm.length);
    for (let i = 0; i + 3 < bm.length; i += 4) { d[i] = bm[i + 2]; d[i + 1] = bm[i + 1]; d[i + 2] = bm[i]; d[i + 3] = bm[i + 3]; }   // BGRA -> RGBA
    return require('./renderer/bg-color-core.js').dominant(d);
  } catch { return null; }
});
ipcMain.handle('folders:add', async (_e, key) => {
  if (!ADD_EXT[key]) return 0;
  const r = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'], filters: [{ name: key, extensions: ADD_EXT[key] }] });
  if (r.canceled) return 0;
  const dir = folderPath(key, curVer()); fs.mkdirSync(dir, { recursive: true });
  for (const f of r.filePaths) fs.copyFileSync(f, path.join(dir, path.basename(f)));
  return r.filePaths.length;
});

// ---- Kho mod (Modrinth + CurseForge) -----------------------------------
// API key nằm sẵn trong apikeys.js, người dùng không phải nhập. Logic ở modhub.js.
const Fast = require('./fastfetch.js'); const ModHub = require('./modhub.js');
const ApiKeys = require('./apikeys.js');
const MenuVideo = require('./menuvideo.js');
const modCtx = () => {
  const s = load().settings, ver = ALLOWED.includes(s.version) ? s.version : DEFAULT_VERSION, loader = LOADERS.includes(s.loader) ? s.loader : 'fabric';
  return { ver, loader, key: instKey(ver, loader) };
};
try { require('./modcfg.js')({ ipcMain, dialog, getWin: () => win, gameDir: () => instanceDir(modCtx().key) }); } catch (e) { console.error('modcfg:', e.message); }   // chỉnh setting mod + nền động trong launcher
const hub = ModHub({
  current: modCtx,
  modsDir: () => path.join(instanceDir(modCtx().key), 'mods'),
  dirFor: (t) => path.join(instanceDir(modCtx().key), { shader: 'shaderpacks', resourcepack: 'resourcepacks' }[t] || 'mods'),   // shader / resource pack nằm cạnh thư mục mods
  manifestFile: () => path.join(instanceDir(modCtx().key), 'glory-mods.json'),
  keys: () => ApiKeys, proxy: ApiKeys.proxy,
  download: (url, dest) => download(url, dest, null),
  managed: () => new Set(gloryJars(modCtx().ver).map((j) => path.basename(j))),
  emit: (p) => win && !win.isDestroyed() && win.webContents.send('mods:progress', p),
});
const modsWrap = (fn) => async (_e, ...a) => { try { return await fn(...a); } catch (e) { throw new Error(/^E:/.test(e.message) ? e.message : 'E:other'); } };
ipcMain.handle('mods:status', () => ({ modrinth: true, curseforge: !!(ApiKeys.curseforge || ApiKeys.proxy), modrinthKey: !!ApiKeys.modrinth }));   // chỉ có / không, không lộ key
ipcMain.handle('mods:search', modsWrap((o) => hub.search(o || {})));
ipcMain.handle('mods:versions', modsWrap((src, id, type) => hub.versions(src, id, type)));
ipcMain.handle('mods:categories', modsWrap((src, type) => hub.categories(src, type)));
ipcMain.handle('mods:install', modsWrap((src, id, o) => hub.install(src, id, o || {})));
ipcMain.handle('mods:list', modsWrap(() => hub.listAll()));
ipcMain.handle('mods:toggle', modsWrap((f, type) => hub.toggle(f, type)));
ipcMain.handle('mods:remove', modsWrap((f, type) => hub.remove(f, type)));
ipcMain.handle('mods:updates', modsWrap(() => hub.updates()));
ipcMain.handle('mods:packImport', modsWrap(async () => {          // import a .mrpack file
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'Modrinth modpack', extensions: ['mrpack'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  return hub.importPack(r.filePaths[0]);
}));
// Mở trang mod trong trình duyệt: chỉ https và đúng hai site này
ipcMain.handle('ext:open', (_e, url) => {
  try { const u = new URL(String(url)); if (u.protocol === 'https:' && /^(www\.)?(modrinth\.com|curseforge\.com|youtube\.com|twitch\.tv|github\.com|x\.com|tiktok\.com|instagram\.com|ko-fi\.com)$/.test(u.hostname)) return shell.openExternal(u.href); } catch {}
  return false;
});

// ---- Ảnh chụp màn hình -------------------------------------------------
const SHOT_EXT = /\.(png|jpe?g)$/i;
function shotPath(id) {
  const m = /^([0-9A-Za-z][0-9A-Za-z._-]{0,60})\/([^\/\\]+)$/.exec(id || '');
  if (!m || !SHOT_EXT.test(m[2])) return null;
  const p = path.resolve(instanceDir(m[1]), 'screenshots', m[2]);
  return p.startsWith(path.resolve(ROOT(), 'instances') + path.sep) ? p : null;
}
ipcMain.handle('shots:list', () => {
  const out = [], base = path.join(ROOT(), 'instances');
  if (!fs.existsSync(base)) return out;
  for (const ver of fs.readdirSync(base)) {
    const d = path.join(base, ver, 'screenshots');
    if (!fs.existsSync(d)) continue;
    for (const name of fs.readdirSync(d)) {
      if (!SHOT_EXT.test(name)) continue;
      try { const stt = fs.statSync(path.join(d, name)); out.push({ id: `${ver}/${name}`, ver, name, mtime: stt.mtimeMs, size: stt.size }); } catch {}
    }
  }
  return out.sort((a, b) => b.mtime - a.mtime).slice(0, 400);
});
ipcMain.handle('shots:thumb', (_e, id, width) => {
  const p = shotPath(id); if (!p || !fs.existsSync(p)) return null;
  const img = nativeImage.createFromPath(p); if (img.isEmpty()) return null;
  const w = Math.min(Math.max(100, Number(width) || 320), img.getSize().width);
  return 'data:image/jpeg;base64,' + img.resize({ width: w, quality: 'good' }).toJPEG(80).toString('base64');
});
ipcMain.handle('shots:copy', (_e, id) => { const p = shotPath(id); if (!p) return false; clipboard.writeImage(nativeImage.createFromPath(p)); return true; });
ipcMain.handle('shots:reveal', (_e, id) => { const p = shotPath(id); if (p) shell.showItemInFolder(p); });
ipcMain.handle('shots:delete', async (_e, id) => { const p = shotPath(id); if (!p) return false; await shell.trashItem(p); return true; });

// Chỉ cho chạy một launcher: hai bản cùng chạy làm bộ cài không thay được file khi cập nhật. Chạy bằng `npm start` (chưa đóng gói) thì không áp dụng.
if (app.isPackaged && !app.requestSingleInstanceLock()) app.exit(0);
app.on('second-instance', () => { try { if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } } catch {} });
app.whenReady().then(() => {
  try {
    protocol.handle('glorybg', async (req) => {
      try {
        const f = decodeURIComponent(new URL(req.url).pathname.replace(/^\/+/, ''));
        if (!Cfg.ANY_BG_RE.test(f)) return new Response('bad', { status: 400 });
        // Tự xử lý Range (net.fetch file:// không đảm bảo 206): thiếu Range thì video không lặp / tua được và đứng ở khung cuối
        return require('./bgserve.js').respond(path.join(bgDir(), f), f.split('.').pop(), req.headers.get('range'), req.method);
      } catch { return new Response('missing', { status: 404 }); }
    });
  } catch (e) { console.log('glorybg', e && e.message); }
  showSplash(); splashStep(10, 'start');
  createWindow();
  social = Social.init({ ipcMain, load, save, focusWin: () => { try { if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); win.webContents.focus(); } } catch {} }, send: (ch, d) => win && !win.isDestroyed() && win.webContents.send(ch, d), startGame, VERSIONS: ALLOWED, T,
    mcToken: async (id) => { try { const s = await msa().session(id); return s ? s.token : null; } catch { return null; } },
    myStats: (acc) => Stats.brief(Stats.collect(ROOT(), accUuid(acc))) });
});
// ---- Tự cập nhật (GitHub Releases) -------------------------------------
{
  const pkg = require('./package.json'), pub = ((pkg.build || {}).publish || [])[0] || { owner: 'nguyennig2233-hash', repo: 'Glory-Launcher' };   // bản đóng gói không còn mục build -> ghi sẵn repo
  const portable = !!process.env.PORTABLE_EXECUTABLE_FILE;                 // bản portable không tự cài đè được
  let au = null; if (app.isPackaged && !portable && process.platform === 'win32') { try { au = require('electron-updater').autoUpdater; } catch {} }   // Linux/macOS: không tự cài đè, chỉ báo có bản mới
  if (au) { const L = (k) => (m) => { try { const lf = path.join(app.getPath('userData'), 'updater.log'); let t = ''; try { t = fs.readFileSync(lf, 'utf8').slice(-20000); } catch {} fs.writeFileSync(lf, t + new Date().toISOString() + ` [${k}] ` + String((m && m.message) || m).slice(0, 400) + '\n'); } catch {} }; au.logger = { info: L('info'), warn: L('warn'), error: L('error'), debug() {} }; }
  const f = path.join(app.getPath('userData'), 'updater.json');
  const store = { get() { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } }, set(p) { try { fs.writeFileSync(f, JSON.stringify({ ...store.get(), ...p })); } catch {} } };
  // Bản portable: tự tải bản mới từ GitHub Release rồi thay đè chính file .exe đang chạy và mở lại (selfupdate.js)
  const exeFile = process.env.PORTABLE_EXECUTABLE_FILE || '';
  const selfUpdate = portable && exeFile && app.isPackaged && process.platform === 'win32' ? {
    canStage: () => !!SelfUpdate.stageDir(exeFile),
    download: (url, ver, o) => SelfUpdate.download(url, path.join(SelfUpdate.stageDir(exeFile), SelfUpdate.stagedName(ver)), o),
    apply: (file) => { SelfUpdate.applyReplace(file, exeFile); app.quit(); setTimeout(() => app.exit(0), 4000); },   // quit không thoát (cửa sổ phụ...) thì ép thoát để script thay được file
  } : null;
  if (selfUpdate) SelfUpdate.cleanup([path.dirname(exeFile), os.tmpdir()]);       // dọn file tải dở / dư của lần trước
  const fake = process.env.GLORY_FAKE_UPDATE;                               // thử giao diện: GLORY_FAKE_UPDATE=1.0.0 npm start
  const up = Updater.Updater({
    autoUpdater: au, ipcMain, send: (ch, d) => win && !win.isDestroyed() && win.webContents.send(ch, d), current: app.getVersion(), repo: { owner: pub.owner, repo: pub.repo },
    mode: au ? 'auto' : (app.isPackaged && portable ? 'portable' : (app.isPackaged || fake ? 'manual' : 'off')), selfUpdate, isGameRunning: () => running, store,
    open: (u) => { try { const x = new URL(u); if (x.protocol === 'https:' && x.hostname === 'github.com') shell.openExternal(x.href); } catch {} },
    beforeInstall: () => { try { globalShortcut.unregisterAll(); if (ovl && !ovl.isDestroyed()) ovl.destroy(); } catch {} },      // đóng cửa sổ phụ để bộ cài thay file được và launcher thoát hẳn
    log: (...a) => { console.log(...a); try { const lf = path.join(app.getPath('userData'), 'updater.log'); let t = ''; try { t = fs.readFileSync(lf, 'utf8').slice(-20000); } catch {} fs.writeFileSync(lf, t + new Date().toISOString() + ' ' + a.map((x) => (x && x.message) || String(x)).join(' ') + '\n'); } catch {} },
    fetchJson: fake ? async () => ({ tag_name: 'v' + fake, body: '## Có gì mới\n- Thử nghiệm giao diện cập nhật\n- Sửa lỗi nhỏ\n- Giao diện đẹp hơn', html_url: `https://github.com/${pub.owner}/${pub.repo}/releases/latest`, published_at: new Date().toISOString() }) : undefined,
  });
  app.whenReady().then(() => up.start());
}
app.on('window-all-closed', () => app.quit());
