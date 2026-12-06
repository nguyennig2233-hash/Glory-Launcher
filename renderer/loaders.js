// Bộ nạp mở rộng: Iris (Fabric + Sodium + Iris), OptiFine, và danh sách Modpack (mỗi modpack = một bản/thư mục game riêng).
// Dùng như: const L = require('./loaders.js')({ ROOT, getJson, download, T, prog, cacheOf, cacheSet, instanceDir, cmp });
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const AdmZip = require('adm-zip');

const BMCL = 'https://bmclapi2.bangbang93.com';
const MR = 'https://api.modrinth.com/v2';
const PACK_KEY_RE = /^pack-[A-Za-z0-9_-]{1,60}$/;
const OF_FILE_RE = /^OptiFine_(.+?)_((?:HD_U|HD|ULTRA|LIGHT)(?:_[A-Z]+)?)_([A-Z]\d+(?:_pre\d+)?)\.jar$/i;

module.exports = function Loaders(ctx) {
  const { ROOT, getJson, download, T, prog, cacheOf, cacheSet, instanceDir, cmp } = ctx;
  const packsFile = () => path.join(ROOT(), 'packs.json');
  const ofDir = () => path.join(ROOT(), 'cache', 'optifine');

  // ---------- Danh mục: Iris + OptiFine ----------
  // Iris: các phiên bản Minecraft mà dự án Iris trên Modrinth có bản cho Fabric
  async function irisGames() { const p = await getJson(`${MR}/project/iris`, 12000); return (p.game_versions || []).filter((v) => typeof v === 'string'); }
  // So sánh bản OptiFine "I6" < "J1": chữ cái trước, rồi số; bản "pre" thấp hơn bản chính thức
  const ofRank = (p) => { const m = /^([A-Z])(\d+)(?:_pre(\d+))?$/i.exec(p || ''); return m ? m[1].toUpperCase().charCodeAt(0) * 1e6 + Number(m[2]) * 1e3 + (m[3] ? Number(m[3]) : 999) : 0; };
  const typeRank = (t) => (/^HD_U/i.test(t) ? 3 : /^HD/i.test(t) ? 2 : 1);
  // OptiFine: danh sách từ mirror BMCLAPI -> { "1.21.1": { type, patch } } (bản mới nhất của mỗi phiên bản Minecraft)
  async function ofCatalog() {
    const list = await getJson(`${BMCL}/optifine/versionList`, 15000), out = {};
    for (const x of Array.isArray(list) ? list : []) {
      if (!x || typeof x.mcversion !== 'string' || typeof x.type !== 'string' || typeof x.patch !== 'string') continue;
      if (!/^[0-9A-Za-z._-]{1,40}$/.test(x.mcversion + x.type + x.patch)) continue;
      const cur = out[x.mcversion], pre = /pre/i.test(x.patch);
      if (!cur || (cur.pre && !pre) || (cur.pre === pre && (typeRank(x.type) > typeRank(cur.type) || (typeRank(x.type) === typeRank(cur.type) && ofRank(x.patch) > ofRank(cur.patch))))) out[x.mcversion] = { type: x.type, patch: x.patch, pre };
    }
    for (const k of Object.keys(out)) delete out[k].pre;
    return out;
  }
  // File OptiFine người dùng tự đặt vào cache/optifine (tên gốc OptiFine_<mc>_<type>_<patch>.jar)
  function localOf() {
    const out = {};
    try { for (const n of fs.readdirSync(ofDir())) { const m = OF_FILE_RE.exec(n); if (m) { const cur = out[m[1]]; if (!cur || ofRank(m[3]) > ofRank(cur.patch)) out[m[1]] = { type: m[2], patch: m[3], file: path.join(ofDir(), n) }; } } } catch {}
    return out;
  }
  const importOptiFine = (file) => {
    const base = path.basename(String(file || '')), m = OF_FILE_RE.exec(base);
    if (!m) throw new Error('E:of_name');
    try { new AdmZip(file); } catch { throw new Error('E:of_zip'); }
    fs.mkdirSync(ofDir(), { recursive: true }); fs.copyFileSync(file, path.join(ofDir(), base));
    return { mc: m[1], type: m[2], patch: m[3] };
  };

  // ---------- Danh sách bản đã cài ----------
  function installed() {
    const out = { iris: [], optifine: [] };
    try {
      for (const n of fs.readdirSync(path.join(ROOT(), 'instances'))) { const m = /^(.+)-iris$/.exec(n); if (m && fs.readdirSync(path.join(ROOT(), 'instances', n, 'mods')).some((f) => /^iris__/i.test(f))) out.iris.push(m[1]); }
    } catch {}
    try { for (const n of fs.readdirSync(path.join(ROOT(), 'versions'))) { const m = /^(.+)-OptiFine_/i.exec(n); if (m && fs.existsSync(path.join(ROOT(), 'versions', n, `${n}.json`))) out.optifine.push(m[1]); } } catch {}
    return out;
  }

  // ---------- Iris: tải Iris + Sodium (+ mod bắt buộc đi kèm) từ Modrinth vào thư mục mods ----------
  const modIdOf = (jar) => { try { const e = new AdmZip(jar).getEntry('fabric.mod.json'); return e ? JSON.parse(e.getData().toString('utf8')).id : null; } catch { return null; } };
  async function ensureModrinth(dir, ver, loader, slugs, log, errKey) {
    fs.mkdirSync(dir, { recursive: true });
    const seen = new Set(), q = (extra) => `loaders=${encodeURIComponent(JSON.stringify([loader]))}&game_versions=${encodeURIComponent(JSON.stringify([ver]))}${extra || ''}`;
    const have = (slug) => {
      let names = []; try { names = fs.readdirSync(dir).filter((n) => /\.jar$/i.test(n)); } catch {}
      return names.some((n) => n.toLowerCase().startsWith(slug + '__') || n.toLowerCase().startsWith(slug + '-') || n.toLowerCase().startsWith(slug + '_') || modIdOf(path.join(dir, n)) === slug);
    };
    async function one(ref, depth, top) {
      if (seen.has(ref) || depth > 3 || seen.size > 12) return; seen.add(ref);
      let slug = ref;
      if (/^[A-Za-z0-9]{8}$/.test(ref) && !top) { try { slug = (await getJson(`${MR}/project/${ref}`, 12000)).slug || ref; } catch {} }   // phụ thuộc cho theo id
      if (have(slug)) return;
      const v = await getJson(`${MR}/project/${slug}/version?${q()}`, 15000);
      if (!Array.isArray(v) || !v.length) { if (top) throw new Error(T(errKey || 'err.noMod', { v: ver, m: slug })); log(`Modrinth: no ${loader} build of ${slug} for ${ver}`); return; }
      const x = v.find((y) => y.version_type === 'release') || v[0], f = (x.files || []).find((y) => y.primary) || (x.files || [])[0];
      if (!f || !/^https:\/\/cdn\.modrinth\.com\//.test(f.url) || !/\.jar$/i.test(f.filename)) throw new Error(`Modrinth: bad file for ${slug}`);
      const dest = path.join(dir, `${slug}__${f.filename.replace(/[^A-Za-z0-9._+()-]/g, '_')}`);
      log(T('m.dl', { slug })); await download(f.url, dest);
      const want = ((f.hashes || {}).sha1 || '').toLowerCase();
      if (want && crypto.createHash('sha1').update(fs.readFileSync(dest)).digest('hex') !== want) { try { fs.unlinkSync(dest); } catch {} throw new Error(`Modrinth: checksum mismatch ${slug}`); }
      for (const d of x.dependencies || []) if (d.dependency_type === 'required' && d.project_id) await one(d.project_id, depth + 1, false).catch((e) => log(`Modrinth dep ${d.project_id}: ${e.message}`));
    }
    for (const s of slugs) await one(s, 0, true);
  }
  const ensureIris = (ver, modsDir, log) => ensureModrinth(modsDir, ver, 'fabric', ['iris'], log, 'err.noIris');

  // ---------- OptiFine ----------
  // Cài kiểu các launcher bên thứ ba: tải installer, chạy optifine.Patcher để vá client, tự viết json phiên bản (không cần mở cửa sổ cài đặt của OptiFine)
  const runJava = (javaPath, args, log) => new Promise((ok, no) => {
    const p = spawn(javaPath, args, { windowsHide: true }); let tail = '';
    const feed = (d) => { tail = (tail + String(d)).slice(-1200); };
    p.stdout.on('data', feed); p.stderr.on('data', feed); p.on('error', no);
    p.on('close', (c) => (c === 0 ? ok() : no(new Error(`java exit ${c}: ${tail.slice(-300).trim()}`))));
  });
  async function ensureOptiFine(mc, javaPath, log) {
    const versions = path.join(ROOT(), 'versions');
    let info = (await ofCatalog().catch(() => ({})))[mc], loc = localOf()[mc], jar = '';
    if (loc && (!info || ofRank(loc.patch) >= ofRank(info.patch))) { info = loc; jar = loc.file; }
    if (!info) throw new Error(T('err.noOptifine', { v: mc }));
    const full = `${info.type}_${info.patch}`, id = `${mc}-OptiFine_${full}`, vdir = path.join(versions, id), jf = path.join(vdir, `${id}.json`);
    if (fs.existsSync(jf)) return id;                                                            // đã cài
    if (!jar) {
      jar = path.join(ofDir(), `OptiFine_${mc}_${full}.jar`);
      if (!fs.existsSync(jar) || !zipOk(jar)) {
        log(T('m.optifine', { v: `${mc} ${full}` }));
        try { await download(`${BMCL}/optifine/${mc}/${info.type}/${info.patch}`, jar, T('p.optifineDl', { v: `${mc} ${full}` }), 2); if (!zipOk(jar)) throw new Error('bad zip'); }
        catch (e) { try { fs.unlinkSync(jar); } catch {} throw new Error(T('err.optifineDl', { v: mc, e: e.message })); }
      }
    }
    const z = new AdmZip(jar), lwTxt = z.getEntry('launchwrapper-of.txt'), lw = lwTxt ? lwTxt.getData().toString('utf8').trim() : '2.3';
    if (!/^[0-9.]{1,12}$/.test(lw)) throw new Error(T('err.optifineBad', { v: mc }));
    const lwEntry = z.getEntry(`launchwrapper-of-${lw}.jar`);
    const libs = path.join(ROOT(), 'libraries'), ofName = `${mc}_${full}`, ofLib = path.join(libs, 'optifine', 'OptiFine', ofName, `OptiFine-${ofName}.jar`), lwLib = path.join(libs, 'optifine', 'launchwrapper-of', lw, `launchwrapper-of-${lw}.jar`);
    fs.mkdirSync(path.dirname(ofLib), { recursive: true });
    if (lwEntry) { fs.mkdirSync(path.dirname(lwLib), { recursive: true }); fs.writeFileSync(lwLib, lwEntry.getData()); }
    else if (!fs.existsSync(lwLib)) throw new Error(T('err.optifineBad', { v: mc }));
    const legacy = !!(/^\d+(\.\d+)*$/.test(mc) && cmp(mc, '1.13') < 0);
    if (legacy) fs.copyFileSync(jar, ofLib);                                                      // <= 1.12.2: chính file OptiFine là thư viện
    else {                                                                                        // >= 1.13: vá file client vanilla
      const base = path.join(versions, mc, `${mc}.jar`);
      if (!fs.existsSync(base)) throw new Error(T('err.optifineBase', { v: mc }));
      prog({ label: T('p.optifine'), done: 0, total: 0 });
      await runJava(javaPath, ['-cp', jar, 'optifine.Patcher', base, jar, ofLib], log).catch((e) => { try { fs.unlinkSync(ofLib); } catch {} throw new Error(T('err.optifinePatch', { e: e.message })); });
      if (!fs.existsSync(ofLib) || !fs.statSync(ofLib).size) throw new Error(T('err.optifinePatch', { e: 'no output' }));
    }
    const j = { id, inheritsFrom: mc, jar: mc, type: 'release', releaseTime: new Date().toISOString(), time: new Date().toISOString(), mainClass: 'net.minecraft.launchwrapper.Launch',
      libraries: [{ name: `optifine:OptiFine:${ofName}` }, { name: `optifine:launchwrapper-of:${lw}` }] };
    if (legacy) { try { const pj = JSON.parse(fs.readFileSync(path.join(versions, mc, `${mc}.json`), 'utf8')); j.minecraftArguments = `${pj.minecraftArguments || ''} --tweakClass optifine.OptiFineTweaker`.trim(); } catch { j.minecraftArguments = '--tweakClass optifine.OptiFineTweaker'; } }
    else j.arguments = { game: ['--tweakClass', 'optifine.OptiFineTweaker'] };
    fs.mkdirSync(vdir, { recursive: true }); fs.writeFileSync(jf, JSON.stringify(j, null, 2));
    return id;
  }
  function zipOk(f) { try { new AdmZip(f); return true; } catch { return false; } }

  // ---------- Modpack: mỗi pack có thư mục game riêng instances/<pack-...> ----------
  const readPacks = () => { try { const j = JSON.parse(fs.readFileSync(packsFile(), 'utf8')); return j && typeof j.packs === 'object' ? j : { packs: {} }; } catch { return { packs: {} }; } };
  const writePacks = (j) => { fs.mkdirSync(path.dirname(packsFile()), { recursive: true }); fs.writeFileSync(packsFile(), JSON.stringify(j, null, 1)); };
  const packKeyOk = (k) => typeof k === 'string' && PACK_KEY_RE.test(k);
  function listPacks() {
    const j = readPacks();
    return Object.values(j.packs).filter((p) => p && packKeyOk(p.key) && fs.existsSync(instanceDir(p.key))).sort((a, b) => (b.at || 0) - (a.at || 0))
      .map((p) => ({ key: p.key, name: p.name, mc: p.mc, loader: p.loader, version: p.version || '', icon: p.icon || '', at: p.at || 0 }));
  }
  const getPack = (key) => (packKeyOk(key) ? readPacks().packs[key] || null : null);
  function addPack(rec) {
    if (!packKeyOk(rec.key)) throw new Error('E:other');
    const j = readPacks(); j.packs[rec.key] = { key: rec.key, name: String(rec.name || rec.key).slice(0, 80), mc: String(rec.mc || ''), loader: rec.loader === 'forge' ? 'forge' : 'fabric', version: String(rec.version || '').slice(0, 60), icon: /^https:\/\//.test(rec.icon || '') ? rec.icon : '', at: Date.now() };
    writePacks(j); return j.packs[rec.key];
  }
  function removePack(key) {
    if (!packKeyOk(key)) throw new Error('E:other');
    const j = readPacks(); delete j.packs[key]; writePacks(j);
    const dir = instanceDir(key), root = path.resolve(ROOT(), 'instances') + path.sep;
    if (path.resolve(dir).startsWith(root)) fs.rmSync(dir, { recursive: true, force: true });
    return true;
  }
  // Khóa instance từ id dự án Modrinth / từ file .mrpack nhập tay
  const keyForProject = (id) => `pack-${String(id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40)}`;
  const keyForFile = (name, versionId) => `pack-local-${crypto.createHash('sha1').update(String(name || '') + String(versionId || '')).digest('hex').slice(0, 10)}`;
  // Đọc tên / phiên bản Minecraft / bộ nạp từ một file .mrpack
  function inspectPack(file) {
    let idx; try { const e = new AdmZip(file).getEntry('modrinth.index.json'); if (!e) throw 0; idx = JSON.parse(e.getData().toString('utf8')); } catch { throw new Error('E:packfile'); }
    const d = idx.dependencies || {}, loader = d['fabric-loader'] ? 'fabric' : d.forge ? 'forge' : d['quilt-loader'] ? 'quilt' : d.neoforge ? 'neoforge' : '';
    return { name: String(idx.name || 'Modpack'), versionId: String(idx.versionId || ''), mc: String(d.minecraft || ''), loader };
  }

  // ---------- Dữ liệu cho bảng chọn phiên bản: cache đĩa 6 giờ, lỗi mạng thì dùng bản cũ ----------
  const extraFile = () => path.join(ROOT(), 'cache', 'loaders.json');
  async function extras(force) {
    let disk = null; try { disk = JSON.parse(fs.readFileSync(extraFile(), 'utf8')); } catch {}
    let cur = disk && Array.isArray(disk.iris) && disk.of && typeof disk.of === 'object' ? disk : null;
    if (force || !cur || Date.now() - (cur.at || 0) > 6 * 3600e3) {
      const [i, o] = await Promise.allSettled([irisGames(), ofCatalog()]);
      const next = { iris: i.status === 'fulfilled' ? i.value : (cur && cur.iris) || [], of: o.status === 'fulfilled' ? o.value : (cur && cur.of) || {}, at: Date.now() };
      if (i.status === 'fulfilled' || o.status === 'fulfilled') { try { fs.mkdirSync(path.dirname(extraFile()), { recursive: true }); fs.writeFileSync(extraFile(), JSON.stringify(next)); } catch {} }
      cur = next;
    }
    const optifine = { ...cur.of };
    try { const l = localOf(); for (const k of Object.keys(l)) if (!optifine[k]) optifine[k] = { type: l[k].type, patch: l[k].patch }; } catch {}   // jar người dùng tự thêm
    return { iris: cur.iris, optifine };
  }

  return { extras, irisGames, ofCatalog, localOf, importOptiFine, installed, ensureIris, ensureOptiFine, ensureModrinth, listPacks, getPack, addPack, removePack, keyForProject, keyForFile, inspectPack, packKeyOk };
};
