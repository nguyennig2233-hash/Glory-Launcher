// Danh mục phiên bản (Mojang + Fabric + Forge), chọn Java đúng bản và cài Forge.
// Dùng như: const V = require('./versions.js')({ ROOT, getJson, download, T, cacheOf, cacheSet, prog, fallback });
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const AdmZip = require('adm-zip');

const TTL = 6 * 3600e3;
const MANIFESTS = ['https://piston-meta.mojang.com/mc/game/version_manifest_v2.json', 'https://launchermeta.mojang.com/mc/game/version_manifest_v2.json'];
const FABRIC_GAMES = 'https://meta.fabricmc.net/v2/versions/game';
const LEGACY_GAMES = 'https://meta.legacyfabric.net/v2/versions/game';   // Legacy Fabric: Fabric cho Minecraft 1.13.2 trở xuống (Fabric gốc chỉ từ 1.14)
const FORGE_PROMOS = 'https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json';
const FORGE_MAVEN = 'https://maven.minecraftforge.net/net/minecraftforge/forge';
const ID_RE = /^[0-9A-Za-z][0-9A-Za-z._-]{0,40}$/;
const QUICKPLAY_FROM = Date.parse('2023-04-05T00:00:00Z');   // từ 23w14a mới có --quickPlayMultiplayer

// So sánh "1.8.9" với "1.12": âm / 0 / dương. Không phải dạng số thì coi như rất mới
function cmp(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  if (pa.some(Number.isNaN) || pb.some(Number.isNaN)) return 1;
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d; }
  return 0;
}
// majorVersion trong json của Mojang -> bản JRE có thật trên Adoptium (8, 17, 21, ...)
const mapJava = (m) => (!m || m <= 8 ? 8 : m <= 17 ? 17 : m);
// Đoán Java khi chưa có json (mất mạng, chưa từng chạy)
function guessJava(ver) {
  const m = /^1\.(\d+)(?:\.(\d+))?/.exec(ver);
  if (!m) return 21;
  const minor = +m[1], patch = +(m[2] || 0);
  return minor > 20 || (minor === 20 && patch >= 5) ? 21 : minor >= 17 ? 17 : 8;
}

module.exports = function Versions(ctx) {
  const { ROOT, getJson, download, T, cacheOf, cacheSet, prog, fallback = [] } = ctx;
  const cacheFile = () => path.join(ROOT(), 'cache', 'catalog.json');
  let mem = null, failedAt = 0;
  const readDisk = () => { try { return JSON.parse(fs.readFileSync(cacheFile(), 'utf8')); } catch { return null; } };
  const peek = () => mem || (mem = readDisk());

  // Danh mục: lấy từ mạng mỗi 6 giờ, lỗi mạng thì dùng bản đã lưu; từng nguồn lỗi riêng thì giữ phần cũ của nguồn đó
  async function catalog(force = false) {
    const disk = peek();
    if (!force && disk && Date.now() - disk.at < TTL) return disk;
    if (!force && disk && Date.now() - failedAt < 60000) return disk;     // vừa thất bại: đừng thử lại liên tục
    const out = { at: Date.now(), versions: disk ? disk.versions : [], latest: disk ? disk.latest : {}, fabric: disk ? disk.fabric : [], legacy: disk ? disk.legacy || [] : [], forge: disk ? disk.forge : {}, offline: false };
    let ok = 0;
    const get = async (urls, fn) => { for (const u of [].concat(urls)) { try { fn(await getJson(u, 12000)); ok++; return; } catch {} } };
    await Promise.all([
      get(MANIFESTS, (m) => { out.latest = m.latest; out.versions = m.versions.map((v) => ({ id: v.id, type: v.type, time: v.releaseTime, url: v.url })); }),
      get(FABRIC_GAMES, (g) => { out.fabric = g.map((x) => x.version); }),
      get(LEGACY_GAMES, (g) => { out.legacy = g.map((x) => x.version); }),
      get(FORGE_PROMOS, (p) => { const f = {}; for (const [k, v] of Object.entries(p.promos || {})) { const m = /^(.+)-(latest|recommended)$/.exec(k); if (m) (f[m[1]] ||= {})[m[2]] = v; } out.forge = f; }),
    ]);
    if (!ok) { failedAt = Date.now(); if (disk) { disk.offline = true; return disk; } return null; }
    fs.mkdirSync(path.dirname(cacheFile()), { recursive: true });
    fs.writeFileSync(cacheFile(), JSON.stringify(out));
    return (mem = out);
  }
  const entry = (c, ver) => (c ? c.versions.find((v) => v.id === ver) : null);
  const known = (v) => { if (typeof v !== 'string' || !ID_RE.test(v)) return false; const c = peek(); return !c || !c.versions.length || !!entry(c, v) || fallback.includes(v); };

  // json vanilla của một phiên bản (đã có trong versions/ thì đọc luôn, chưa có thì lấy theo danh mục và nhớ lại)
  async function vanillaJson(ver) {
    for (const f of [path.join(ROOT(), 'versions', ver, `${ver}.json`), path.join(ROOT(), 'cache', 'vjson', `${ver}.json`)]) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch {} }
    const e = entry(await catalog(), ver);
    if (!e) throw new Error(`unknown version ${ver}`);
    const j = await getJson(e.url, 15000);
    const f = path.join(ROOT(), 'cache', 'vjson', `${ver}.json`);
    fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(j));
    return j;
  }
  async function javaMajor(ver) { try { return mapJava((await vanillaJson(ver)).javaVersion?.majorVersion); } catch { return guessJava(ver); } }
  async function typeOf(ver) { const e = entry(peek() || await catalog().catch(() => null), ver); return e ? e.type : 'release'; }

  // Vào thẳng server: 1.20+ dùng quickPlay, bản cũ dùng --server/--port
  async function quickArgs(ver, addr) {
    if (!addr) return [];
    const e = entry(peek() || await catalog().catch(() => null), ver), t = e ? Date.parse(e.time) : Infinity;
    if (t >= QUICKPLAY_FROM) return ['--quickPlayMultiplayer', addr];
    const [host, port] = addr.split(':');
    return ['--server', host, ...(port ? ['--port', port] : [])];
  }

  // Bộ nạp Fabric dùng cho một bản: 'fabric' (1.14+), 'legacy' (Legacy Fabric, 1.13.2 trở xuống) hoặc null
  const fabricKind = (c, ver) => (!c ? null : (c.fabric || []).includes(ver) ? 'fabric' : (c.legacy || []).includes(ver) ? 'legacy' : null);

  // ---- Forge ----
  function forgeFor(c, mc) {
    const f = c && c.forge && c.forge[mc];
    if (!f || (/^\d+(\.\d+)*$/.test(mc) && cmp(mc, '1.6.1') < 0)) return null;     // installer cũ hơn 1.6.1 khác kiểu, không hỗ trợ
    return { ...f, fv: f.recommended || f.latest };
  }
  async function forgeInstaller(mc, fv, log) {
    const file = path.join(ROOT(), 'cache', 'forge', `forge-${mc}-${fv}-installer.jar`);
    if (fs.existsSync(file) && zipOk(file)) return file;
    // Một số bản cũ có hậu tố phiên bản Minecraft trong tên (vd 1.7.10-10.13.4.1614-1.7.10)
    const names = [`${mc}-${fv}`, `${mc}-${fv}-${mc}`, `${mc}-${fv}-${/^\d+\.\d+$/.test(mc) ? mc + '.0' : mc}`];
    let last;
    for (const n of [...new Set(names)]) {
      try { await download(`${FORGE_MAVEN}/${n}/forge-${n}-installer.jar`, file, T('p.forgeDl', { v: n }), 1); if (zipOk(file)) return file; fs.unlinkSync(file); }
      catch (e) { last = e; }
    }
    throw last || new Error('forge installer');
  }
  function zipOk(f) { try { new AdmZip(f); return true; } catch { return false; } }
  // Forge <= 1.12.2: install_profile.json có versionInfo -> chỉ cần ghi json và bung file universal vào libraries/, không cần chạy Java
  function installLegacyForge(jar) {
    const z = new AdmZip(jar), e = z.getEntry('install_profile.json');
    if (!e) throw new Error('install_profile.json missing');
    const prof = JSON.parse(e.getData().toString('utf8'));
    if (!prof.versionInfo) return null;
    const vi = prof.versionInfo, id = vi.id, vdir = path.join(ROOT(), 'versions', id);
    fs.mkdirSync(vdir, { recursive: true });
    fs.writeFileSync(path.join(vdir, `${id}.json`), JSON.stringify(vi, null, 2));
    const inst = prof.install || {};
    if (inst.path && inst.filePath) {
      const [g, a, v, cls] = String(inst.path).split(':');
      const dest = path.join(ROOT(), 'libraries', ...g.split('.'), a, v, `${a}-${v}${cls ? '-' + cls : ''}.jar`);
      const fe = z.getEntry(inst.filePath);
      if (!fe) throw new Error(`${inst.filePath} missing in installer`);
      fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, fe.getData());
    }
    return id;
  }
  // Forge >= 1.13: chạy chính installer của Forge bằng Java (nó tự tải thư viện và chạy processors)
  function runInstaller(javaPath, jar, log) {
    return new Promise((ok, no) => {
      const lp = path.join(ROOT(), 'launcher_profiles.json');
      if (!fs.existsSync(lp)) fs.writeFileSync(lp, JSON.stringify({ profiles: {}, selectedProfile: 'glory', launcherVersion: { name: 'glory', format: 21 } }));
      prog({ label: T('p.forge'), done: 0, total: 0 });
      const p = spawn(javaPath, ['-jar', jar, '--installClient', ROOT()], { cwd: ROOT(), windowsHide: true });
      let tail = '';
      const feed = (d) => { for (const l of String(d).split(/\r?\n/)) { if (!l.trim()) continue; tail = (tail + '\n' + l).slice(-1500); if (/error|fail|exception|warn|success|done|finish|install/i.test(l)) log(l.trim().slice(0, 200)); } };
      p.stdout.on('data', feed); p.stderr.on('data', feed);
      p.on('error', no);
      p.on('close', (c) => (c === 0 ? ok() : no(new Error(`Forge installer exit ${c}\n${tail.slice(-400)}`))));
    });
  }
  // Json của Forge 1.17+ dùng ${library_directory} / ${classpath_separator}: điền sẵn để không phụ thuộc launcher biết các biến này
  function patchForgeJson(id) {
    const f = path.join(ROOT(), 'versions', id, `${id}.json`);
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    const jvm = j.arguments && j.arguments.jvm;
    if (!Array.isArray(jvm)) return false;
    const lib = path.join(ROOT(), 'libraries');
    const fix = (s) => (typeof s === 'string' ? s.replace(/\$\{library_directory\}/g, lib).replace(/\$\{classpath_separator\}/g, path.delimiter).replace(/\$\{version_name\}/g, id) : s);
    const next = jvm.map(fix);
    if (JSON.stringify(next) === JSON.stringify(jvm)) return false;
    j.arguments.jvm = next; fs.writeFileSync(f, JSON.stringify(j, null, 2));
    return true;
  }
  async function ensureForge(mc, javaPath, log) {
    const versions = path.join(ROOT(), 'versions');
    const hit = (cacheOf().forgeInst || {})[mc];
    if (hit && fs.existsSync(path.join(versions, hit.id, `${hit.id}.json`))) { patchForgeJson(hit.id); return hit.id; }
    const f = forgeFor(await catalog(), mc);
    if (!f) throw new Error(T('err.noForge', { v: mc }));
    log(T('m.forge', { v: `${mc}-${f.fv}` }));
    const jar = await forgeInstaller(mc, f.fv, log);
    const before = new Set(fs.existsSync(versions) ? fs.readdirSync(versions) : []);
    let id = installLegacyForge(jar);
    if (!id) {
      await runInstaller(javaPath, jar, log);
      const esc = mc.replace(/\./g, '\\.');
      const now = fs.readdirSync(versions).filter((n) => fs.existsSync(path.join(versions, n, `${n}.json`)));
      id = now.find((n) => !before.has(n) && /forge/i.test(n)) || now.find((n) => new RegExp(`^${esc}-forge`, 'i').test(n) && n.includes(f.fv));
    }
    if (!id) throw new Error(T('err.forgeFail'));
    patchForgeJson(id);
    cacheSet((c) => { (c.forgeInst ||= {})[mc] = { id, fv: f.fv }; });
    return id;
  }

  // Phiên bản nào đã cài trên máy (để đánh dấu trong thư viện)
  function installed() {
    const out = { vanilla: [], fabric: [], forge: [] };
    const vdir = path.join(ROOT(), 'versions');
    let names = []; try { names = fs.readdirSync(vdir); } catch {}
    for (const n of names) {
      let m;
      if ((m = /^fabric-loader-[^-]+-(.+)$/.exec(n))) out.fabric.push(m[1]);
      else if (/forge/i.test(n) && fs.existsSync(path.join(vdir, n, `${n}.json`))) { const mc = n.split(/-[Ff]orge/)[0]; if (mc) out.forge.push(mc); }
      else if (fs.existsSync(path.join(vdir, n, `${n}.jar`))) out.vanilla.push(n);
    }
    return out;
  }
  // Dữ liệu gửi cho giao diện (bỏ url nội bộ)
  const view = (c) => ({ at: c.at, offline: !!c.offline, latest: c.latest || {}, fabric: [...new Set([...(c.fabric || []), ...(c.legacy || [])])], legacy: c.legacy || [], forge: c.forge || {}, versions: c.versions.map(({ id, type, time }) => ({ id, type, time })) });

  return { fabricKind, catalog, view, entry, known, peek, vanillaJson, javaMajor, typeOf, quickArgs, forgeFor, ensureForge, patchForgeJson, installLegacyForge, installed, ID_RE, cmp, mapJava, guessJava };
};
