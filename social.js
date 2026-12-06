// Phần "bạn bè" của launcher (chạy trong tiến trình chính): nói chuyện với máy chủ Glory Social,
// gửi trạng thái đang chơi, nhận danh sách bạn bè và xử lý nút "Vào chơi".
const os = require('os');
const crypto = require('crypto');
const Fid = require('./fid.js');
const Keys = require('./apikeys.js');
let ENet = null; try { ENet = require('electron').net; } catch {}
// Dùng bộ mạng của Chromium (cùng DNS / proxy / VPN với trình duyệt); không có thì dùng fetch của Node
const doFetch = (u, o) => (ENet && ENet.fetch ? ENet.fetch(u, o) : fetch(u, o));
let Google = null; try { Google = require('./google.js'); } catch {}
let Relay = null; try { Relay = require('./relay.js'); } catch {}      // chuyển tiếp LAN qua máy chủ (cần thư viện ws)

function init(ctx) {
  const { ipcMain, load, save, send, focusWin, startGame, VERSIONS, T, mcToken, myStats } = ctx;
  let snap = null, snapFor = null, err = '', game = null, lan = null, server = null, busy = false;

  const cfg = () => {
    const st = load(), acc = st.accounts.find((a) => a.id === st.selected) || null;
    return { st, acc, url: String(st.settings.socialUrl || Keys.socialUrl || '').trim().replace(/\/+$/, '') };
  };
  const authFor = () => { const { acc, url } = cfg(); return acc && acc.social && acc.social.url === url && url ? { url, token: acc.social.token } : null; };
  const relayHost = Relay ? Relay.Host({ getAuth: authFor, onState: () => sync() }) : null;
  const relayJoin = Relay ? Relay.Join({ getAuth: authFor }) : null;
  const localIps = () => Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);

  const hostOf = (u) => { try { return new URL(u).host; } catch { return '?'; } };
  async function api(method, p, body, auth = true) {
    const { acc, url } = cfg();
    if (!url) throw Object.assign(new Error('no_server'), { code: 'no_server' });
    const headers = { 'Content-Type': 'application/json' };
    if (auth && acc && acc.social && acc.social.token) headers.Authorization = 'Bearer ' + acc.social.token;
    const once = async (ms) => {
      const ctrl = new AbortController(), to = setTimeout(() => ctrl.abort(), ms);
      try {
        const r = await doFetch(url + p, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: ctrl.signal });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw Object.assign(new Error(String(j.error || 'http_' + r.status)), { code: String(j.error || 'http_' + r.status), status: r.status });
        return j;
      } catch (e) {
        if (e && typeof e.code === 'string' && e.status) throw e;
        // AbortError (DOMException code 20) = quá thời gian; máy chủ miễn phí ngủ đông có thể mất ~1 phút để thức dậy
        throw Object.assign(new Error('net'), { code: e && e.name === 'AbortError' ? 'timeout' : 'net', retry: true, detail: String((e && e.cause && (e.cause.code || e.cause.message)) || (e && e.message) || '').slice(0, 60) + ' @ ' + hostOf(url) });
      } finally { clearTimeout(to); }
    };
    // Chỉ thử lại những lệnh an toàn khi gửi lặp (không thử lại gửi tin nhắn / tín hiệu gọi để khỏi bị trùng)
    const safe = method === 'GET' || p.startsWith('/api/friends') || p.startsWith('/api/register') || p === '/api/sync';
    try { return await once(40000); }
    catch (e) {
      if (!(e.retry && safe)) throw e;
      // Máy chủ miễn phí đang ngủ: gọi /api/health liên tục cho tới khi nó thức (tối đa ~1 phút rưỡi) rồi mới thử lại
      for (let i = 0; i < 16; i++) { try { const r = await doFetch(url + '/api/health', { signal: AbortSignal.timeout(8000) }); if (r.ok) break; } catch {} await new Promise((r) => setTimeout(r, 5000)); }
      return once(40000);
    }
  }
  async function ensureAuth() {
    const { st, acc, url } = cfg();
    if (!acc) throw Object.assign(new Error('no_account'), { code: 'no_account' });
    if (!url) return false;
    if (acc.social && acc.social.url === url && (acc.type === 'microsoft' || acc.social.google)) return true;
    let j;
    if (acc.type === 'microsoft') {                    // Premium: máy chủ tự xác minh với Mojang, không ai giả được tên của bạn
      const tok = mcToken ? await mcToken(acc.id) : null;
      if (!tok) throw Object.assign(new Error('relogin'), { code: 'relogin' });
      j = await api('POST', '/api/register-premium', { mcToken: tok }, false);
    } else {
      throw Object.assign(new Error('need_google'), { code: 'need_google' });     // tài khoản offline phải liên kết Google mới dùng bạn bè (tên offline ai cũng đặt được)
    }
    acc.social = { url, id: j.id, token: j.token, premium: !!j.premium };
    save(st);
    return true;
  }
  const msg = (code) => {
    const k = 'soc.err.' + code;
    const s = T(k);
    return s === k ? T('soc.err.other', { c: code }) : s;
  };
  // Lỗi có mã (từ máy chủ/mạng) thì dịch; lỗi khác (vd game đang chạy, thiếu phiên bản) đã có sẵn nội dung nên giữ nguyên
const fail = (e) => (e && e.code ? new Error(msg(e.code) + (e.detail ? ` [${e.detail}]` : '')) : e);

  function presence() {
    const { st } = cfg();
    const acc0 = st.accounts.find((a) => a.id === st.selected), mode = acc0 && acc0.profile && ['online', 'idle', 'dnd', 'invisible'].includes(acc0.profile.mode) ? acc0.profile.mode : 'online';
    if (!st.settings.shareActivity) return { status: 'online', mode };
    return {
      status: game ? 'playing' : 'online', mode, version: game ? game.version : '',
      server, lan: lan ? { port: lan, ips: localIps(), address: String(st.settings.lanAddress || '').trim(), relay: !!(relayHost && relayHost.ready()) } : null,
    };
  }
  const needGoogle = () => { const { acc, url } = cfg(); return !!(acc && url && acc.type !== 'microsoft' && !(acc.social && acc.social.google && acc.social.url === url)); };
  const view = () => {
    const { acc, url } = cfg();
    return {
      configured: !!url, needGoogle: needGoogle(), googleReady: !!Keys.googleClientId, google: !!(acc && acc.social && acc.social.google), gname: (acc && acc.social && acc.social.name) || '', account: acc ? acc.name : null, connected: !!snap && !err, error: err ? msg(err) : '',
      me: snap ? snap.me : null, news: snap ? snap.news || null : null, maint: err === 'maintenance' ? { on: true, msg: '' } : (snap && snap.maint) || null, friends: snap ? snap.friends : [], incoming: snap ? snap.incoming : [], outgoing: snap ? snap.outgoing : [],
      profile: (acc && acc.profile) || {}, premium: !!(acc && acc.type === 'microsoft'),
    };
  };
  // Nhớ trạng thái Glory Premium của tài khoản (để dùng được khi mất kết nối máy chủ, tối đa 30 ngày kể từ lần xác nhận gần nhất)
  function cacheVip() {
    const { st, acc } = cfg();
    if (!acc || !snap || !snap.me || snapFor !== acc.id) return;
    const p = snap.me.plan, next = p ? { until: p.until || null } : null, cur = acc.vip || null;
    if (!!cur !== !!next || (cur && next && cur.until !== next.until) || (next && Date.now() - cur.at > 36e5)) { acc.vip = next ? { ...next, at: Date.now() } : null; save(st); }
  }
  const vipFor = (accId) => {
    const a = load().accounts.find((x) => x.id === accId);
    if (!a) return false;
    if (snap && snapFor === a.id && snap.me) return !!snap.me.plan;
    const c = a.vip;
    return !!(c && Date.now() - c.at < 30 * 864e5 && (!c.until || c.until > Date.now()));
  };
  const push = () => { try { cacheVip(); } catch {} send('social:update', view()); };

  // Đưa skin tự chọn của tài khoản offline/Google lên máy chủ (chỉ khi đổi) để bạn bè thấy đúng skin
  let skinSent = '', skinBusy = false;
  async function syncSkin(acc) {
    if (skinBusy || !acc || acc.type === 'microsoft') return;
    let want = '', png = null;
    if (acc.skin && acc.skin.file) { try { png = require('fs').readFileSync(acc.skin.file); want = require('crypto').createHash('sha1').update(png).digest('hex').slice(0, 12); } catch {} }
    const key = acc.id + ':' + want + ':' + (acc.skin && acc.skin.model); if (key === skinSent) return;
    skinBusy = true;
    try { await api('POST', '/api/skin/set', png ? { png: png.toString('base64'), model: acc.skin.model } : { png: null }); skinSent = key; } catch {} finally { skinBusy = false; }
  }
  async function sync() {
    if (busy) return;
    busy = true;
    try {
      const { acc } = cfg();
      if (!acc || snapFor !== acc.id) { snap = null; snapFor = acc ? acc.id : null; }
      if (needGoogle()) { snap = null; err = ''; return; }
      if (await ensureAuth()) { syncSkin(acc).catch(() => {}); snap = await api('POST', '/api/sync', { presence: presence(), ...(acc.type !== 'microsoft' && Fid.valid(acc.fid) ? { fid: acc.fid } : {}), ...(cfg().st.settings.shareActivity && myStats ? { stats: myStats(acc) } : {}) }); err = ''; } else { snap = null; err = ''; }
    } catch (e) {
      err = e.code || 'net';
      if (e.status === 401) { const { st, acc } = cfg(); if (acc) { acc.social = null; save(st); } }
    } finally { busy = false; push(); }
  }
  const wrap = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { throw fail(e); } };
  const act = (p) => wrap(async (_e, id) => { await ensureAuth(); snap = await api('POST', p, Fid.valid(id) ? { fid: Fid.clean(id) } : typeof id === 'string' && id.length > 20 ? { id } : { name: id }); err = ''; push(); return view(); });

  // Đăng nhập Google (tài khoản offline): mở trình duyệt -> id_token -> máy chủ xác minh. Lần đầu phải đặt tên, tên này dùng để kết bạn.
  let gTok = null, gAt = 0;
  // mode 'new' (trang Tài khoản): tạo hẳn một tài khoản Google mới trong danh sách; mặc định: gắn Google vào tài khoản offline đang chọn
  async function googleRegister(name, mode) {
    const { st, acc, url } = cfg();
    if (!url) throw Object.assign(new Error('no_server'), { code: 'no_server' });
    if (mode !== 'new') {
      if (!acc) throw Object.assign(new Error('no_server'), { code: 'no_server' });
      if (acc.type === 'microsoft') throw Object.assign(new Error('bad_google'), { code: 'bad_google' });
    }
    if (!gTok || Date.now() - gAt > 50 * 60e3) throw Object.assign(new Error('google_expired'), { code: 'google_expired' });
    send('google:stage', 'server');
    const j = await api('POST', '/api/register-google', { idToken: gTok, ...(name != null ? { name } : {}) }, false);
    if (j.needName) return { needName: true };
    gTok = null;
    const soc = { url, id: j.id, token: j.token, premium: false, google: true, name: j.name };
    if (mode === 'new') {
      let a = st.accounts.find((x) => x.social && x.social.google && x.social.id === j.id);
      if (!a) { a = { id: crypto.randomUUID(), name: j.name, type: 'offline', fid: Fid.valid(j.fid) ? Fid.clean(j.fid) : Fid.newFid() }; st.accounts.push(a); }
      a.name = j.name; a.social = soc; st.selected = a.id; save(st);
    } else { acc.social = soc; save(st); }
    snap = null; err = ''; await sync(); return { ok: true, ...view(), state: load() };
  }
  ipcMain.handle('google:login', wrap(async (_e, mode) => {
    if (!Google) throw Object.assign(new Error('google_fail'), { code: 'google_fail' });
    send('google:stage', 'browser');
    try { gTok = await Google.login({ clientId: Keys.googleClientId, clientSecret: Keys.googleClientSecret }); gAt = Date.now(); }
    finally { if (focusWin) focusWin(); }          // sau khi quay lại từ trình duyệt, đưa cửa sổ launcher về trước để ô nhập nhận được bàn phím
    return googleRegister(null, mode);
  }));
  ipcMain.handle('google:name', wrap(async (_e, name, mode) => googleRegister(String(name || '').trim(), mode)));
  ipcMain.handle('google:cancel', () => { if (Google) Google.cancel(); gTok = null; return true; });
  ipcMain.handle('google:rename', wrap(async (_e, name) => { await ensureAuth(); snap = await api('POST', '/api/google/rename', { name: String(name || '').trim() }); err = ''; push(); return view(); }));
  ipcMain.handle('google:unlink', () => { const { st, acc } = cfg(); if (acc && acc.type !== 'microsoft') { acc.social = null; save(st); } snap = null; push(); return view(); });
  ipcMain.handle('social:state', () => view());
  ipcMain.handle('social:sync', async () => { await sync(); return view(); });
  ipcMain.handle('social:search', wrap(async (_e, q) => { await ensureAuth(); return (await api('GET', '/api/search?q=' + encodeURIComponent(String(q).slice(0, 16)))).users; }));
  ipcMain.handle('premium:redeem', wrap(async (_e, key) => {
    key = String(key || '').trim();
    if (!/^(GLR_[A-Za-z0-9]{10}@\d{3}|GLR-(COAL|COPPER|IRON|SILVER|GOLD|DIAMOND|NETHERITE)-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})$/.test(key)) throw Object.assign(new Error('bad_key'), { code: 'bad_key' });
    if (!cfg().url) throw Object.assign(new Error('no_server'), { code: 'no_server' });
    await ensureAuth(); snap = await api('POST', '/api/premium/redeem', { key }); err = ''; push(); return view();
  }));
  // Tin nhắn: lấy tin của một cuộc trò chuyện (after = mã tin cuối đã có, read = đánh dấu đã đọc) và gửi tin
  ipcMain.handle('social:msgs', wrap(async (_e, id, after, read) => { await ensureAuth(); return (await api('GET', `/api/msg/list?with=${encodeURIComponent(String(id).slice(0, 64))}&after=${Math.max(0, +after || 0)}${read ? '&read=1' : ''}`)).msgs; }));
  const mact = (path, extra) => wrap(async (_e, id, t, e) => { await ensureAuth(); return api('POST', path, { with: String(id || '').slice(0, 64), t: Math.floor(+t) || 0, ...(extra ? extra(e) : {}) }); });
  ipcMain.handle('social:recall', mact('/api/msg/recall'));
  ipcMain.handle('social:react', mact('/api/msg/react', (e) => ({ e: String(e || '').slice(0, 16) })));
  ipcMain.handle('social:mdel', mact('/api/msg/delete'));
  ipcMain.handle('social:mclear', wrap(async (_e, id) => { await ensureAuth(); return api('POST', '/api/msg/clear', { with: String(id || '').slice(0, 64) }); }));
  ipcMain.handle('social:send', wrap(async (_e, id, text, file) => {
    await ensureAuth(); const o = { to: String(id).slice(0, 64), text: String(text || '') };
    if (file && typeof file.f === 'string') { o.file = file.f.slice(0, 40); if (file.w > 0 && file.h > 0) { o.w = file.w | 0; o.h = file.h | 0; } }
    return (await api('POST', '/api/msg/send', o)).msg;
  }));
  ipcMain.handle('social:pin', mact('/api/msg/pin'));
  ipcMain.handle('social:forward', wrap(async (_e, id, t, to) => { await ensureAuth(); return api('POST', '/api/msg/forward', { with: String(id || '').slice(0, 64), t: Math.floor(+t) || 0, to: (Array.isArray(to) ? to : []).slice(0, 5).map((x) => String(x).slice(0, 64)) }); }));
  ipcMain.handle('social:cmeta', wrap(async (_e, id, m) => { await ensureAuth(); snap = await api('POST', '/api/chat/meta', { with: String(id || '').slice(0, 64), ...(m && m.pin != null ? { pin: m.pin ? 1 : 0 } : {}), ...(m && m.label != null ? { label: String(m.label).slice(0, 20) } : {}) }); push(); return view(); }));
  ipcMain.handle('social:labels', wrap(async (_e, list) => { await ensureAuth(); snap = await api('POST', '/api/chat/labels', { labels: (Array.isArray(list) ? list : []).slice(0, 6).map((l) => ({ id: l && l.id, n: String((l && l.n) || '').slice(0, 16), c: String((l && l.c) || '') })) }); push(); return view(); }));
  // Tệp đính kèm (≤100 MB): chọn tệp bằng hộp thoại hệ thống hoặc nhận dữ liệu dán/kéo thả; tải lên / tải xuống đi thẳng tới máy chủ
  const FMAX = 100 * 1024 * 1024, fs = require('fs'), pth = require('path');
  const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
  const sizeOf = (b, t) => {                                                   // kích thước ảnh để dựng khung trước khi tải xong
    try {
      if (t === 'image/png' && b.length > 24) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
      if (t === 'image/gif' && b.length > 10) return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
      if (t === 'image/jpeg') { let i = 2; while (i + 9 < b.length) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) }; i += 2 + b.readUInt16BE(i + 2); } }
    } catch {}
    return {};
  };
  ipcMain.handle('social:pick', wrap(async (_e, images) => {
    let dialog; try { dialog = require('electron').dialog; } catch {}
    if (!dialog) return [];
    const r = await dialog.showOpenDialog({ properties: ['openFile', 'multiSelections'], filters: images ? [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'] }] : [] });
    if (r.canceled) return [];
    return r.filePaths.slice(0, 10).map((f) => { let s = 0; try { s = fs.statSync(f).size; } catch {} return { path: f, name: pth.basename(f), size: s }; });
  }));
  ipcMain.handle('social:upload', wrap(async (_e, id, src) => {
    await ensureAuth(); const { acc, url } = cfg();
    if (!url || !acc || !acc.social) throw Object.assign(new Error('no_server'), { code: 'no_server' });
    let buf, name;
    if (src && typeof src.path === 'string') { const st = fs.statSync(src.path); if (!st.isFile()) throw Object.assign(new Error('x'), { code: 'bad_file' }); if (st.size > FMAX) throw Object.assign(new Error('x'), { code: 'file_too_big' }); buf = fs.readFileSync(src.path); name = pth.basename(src.path); }
    else if (src && src.data) { buf = Buffer.from(src.data); name = String(src.name || 'image.png'); if (buf.length > FMAX) throw Object.assign(new Error('x'), { code: 'file_too_big' }); }
    else throw Object.assign(new Error('x'), { code: 'bad_file' });
    if (!buf.length) throw Object.assign(new Error('x'), { code: 'bad_file' });
    const ext = (name.split('.').pop() || '').toLowerCase(), type = MIME[ext] || (src.type && /^[a-z]+\/[a-z0-9.+-]+$/i.test(src.type) ? String(src.type).toLowerCase() : 'application/octet-stream');
    const ctrl = new AbortController(), to = setTimeout(() => ctrl.abort(), 20 * 60_000);
    try {
      const r = await doFetch(`${url}/api/file/up?to=${encodeURIComponent(String(id).slice(0, 64))}&name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`, { method: 'POST', headers: { Authorization: 'Bearer ' + acc.social.token, 'Content-Type': 'application/octet-stream' }, body: buf, signal: ctrl.signal });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error('x'), { code: String(j.error || 'http_' + r.status), status: r.status });
      return { ...j.f, ...(j.f.k === 'img' ? sizeOf(buf, type) : {}) };
    } catch (e) { if (e && e.status) throw e; throw Object.assign(new Error('net'), { code: e && e.name === 'AbortError' ? 'timeout' : 'net' }); }
    finally { clearTimeout(to); }
  }));
  const fileGet = async (id) => {
    const { acc, url } = cfg(); if (!url || !acc || !acc.social) throw Object.assign(new Error('x'), { code: 'no_server' });
    const r = await doFetch(`${url}/api/file/get?id=${encodeURIComponent(String(id).slice(0, 40))}`, { headers: { Authorization: 'Bearer ' + acc.social.token } });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw Object.assign(new Error('x'), { code: String(j.error || 'http_' + r.status), status: r.status }); }
    return { buf: Buffer.from(await r.arrayBuffer()), type: r.headers.get('content-type') || '' };
  };
  ipcMain.handle('social:skin', wrap(async (_e, name, id, custom) => {         // skin của bạn bè: skin tự chọn (offline/Google) từ máy chủ, còn lại lấy từ minotar
    if (custom && typeof id === 'string') {
      try { await ensureAuth(); const j = await api('POST', '/api/skin/get', { id: id.slice(0, 64) }); return { data: Buffer.from(j.png, 'base64'), slim: j.model === 'slim' }; } catch {}
    }
    const n = String(name || ''); if (!/^[A-Za-z0-9_]{1,16}$/.test(n)) throw Object.assign(new Error('x'), { code: 'bad_name' });
    const r = await doFetch('https://minotar.net/skin/' + n); if (!r.ok) throw Object.assign(new Error('x'), { code: 'http_' + r.status });
    return { data: Buffer.from(await r.arrayBuffer()) };
  }));
  const imgCache = new Map();
  ipcMain.handle('social:fileImg', wrap(async (_e, id) => {                    // ảnh hiển thị trong khung chat (giữ tối đa 40 ảnh gần nhất trong bộ nhớ)
    if (imgCache.has(id)) return imgCache.get(id);
    const { buf, type } = await fileGet(id); const o = { data: buf, type: /^image\//.test(type) ? type : 'image/png' };
    imgCache.set(id, o); if (imgCache.size > 40) imgCache.delete(imgCache.keys().next().value); return o;
  }));
  ipcMain.handle('social:fileSave', wrap(async (_e, id, name) => {
    let dialog, shell; try { ({ dialog, shell } = require('electron')); } catch {}
    if (!dialog) return null;
    const safe = String(name || 'file').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 120) || 'file';
    const r = await dialog.showSaveDialog({ defaultPath: pth.join(require('electron').app.getPath('downloads'), safe) });
    if (r.canceled || !r.filePath) return null;
    const { buf } = await fileGet(id); fs.writeFileSync(r.filePath, buf);
    try { shell.showItemInFolder(r.filePath); } catch {}
    return r.filePath;
  }));
  ipcMain.handle('social:request', act('/api/friends/request'));
  ipcMain.handle('social:accept', act('/api/friends/accept'));
  ipcMain.handle('social:decline', act('/api/friends/decline'));
  ipcMain.handle('social:remove', act('/api/friends/remove'));
  ipcMain.handle('social:profile:save', wrap(async (_e, p) => {
    const { st, acc } = cfg();
    if (!acc) throw Object.assign(new Error('no_account'), { code: 'no_account' });
    acc.profile = p; save(st);                                   // luôn lưu trên máy
    if (!cfg().url) return { synced: false };
    await ensureAuth(); snap = await api('PUT', '/api/profile', p); err = ''; push();
    return { synced: true };
  }));
  // ---- Cape Gallery (cape cộng đồng) ----
  ipcMain.handle('capes:list', wrap(async (_e, o = {}) => { await ensureAuth(); const q = new URLSearchParams({ q: String(o.q || '').slice(0, 24), sort: ['new', 'likes', 'favs', 'dl', 'rep'].includes(o.sort) ? o.sort : 'new', offset: String(Math.max(0, o.offset | 0)) }); if (o.mine) q.set('mine', '1'); if (o.fav) q.set('fav', '1'); return api('GET', '/api/capes?' + q); }));
  ipcMain.handle('capes:upload', wrap(async (_e, name, b64, desc) => { await ensureAuth(); return api('POST', '/api/capes/upload', { name: String(name || '').slice(0, 24), desc: String(desc || '').slice(0, 120), img: 'data:image/png;base64,' + String(b64 || '') }); }));
  ipcMain.handle('capes:like', wrap(async (_e, id) => { await ensureAuth(); return api('POST', '/api/capes/like', { id: String(id || '').slice(0, 20) }); }));
  ipcMain.handle('capes:fav', wrap(async (_e, id) => { await ensureAuth(); return api('POST', '/api/capes/fav', { id: String(id || '').slice(0, 20) }); }));
  ipcMain.handle('capes:report', wrap(async (_e, id, why) => { await ensureAuth(); return api('POST', '/api/capes/report', { id: String(id || '').slice(0, 20), why: String(why || 'other').slice(0, 20) }); }));
  ipcMain.handle('capes:delete', wrap(async (_e, id) => { await ensureAuth(); return api('POST', '/api/capes/delete', { id: String(id || '').slice(0, 20) }); }));
  const probeTcp = (host, port, ms = 1500) => new Promise((res) => {
    const s = require('net').connect({ host, port }); let done = false;
    const end = (ok) => { if (done) return; done = true; try { s.destroy(); } catch {} res(ok); };
    s.setTimeout(ms, () => end(false)); s.on('connect', () => end(true)); s.on('error', () => end(false));
  });
  ipcMain.handle('social:join', wrap(async (_e, id) => {
    const f = snap && snap.friends.find((x) => x.id === id), p = f && f.presence;
    if (!p || p.status === 'offline') throw Object.assign(new Error('nojoin'), { code: 'nojoin' });
    let address = '';
    if (p.server) address = p.server.address;
    else if (p.lan) {
      const l = p.lan;
      // Ưu tiên: địa chỉ chủ tự đặt (VPN...) > cùng mạng LAN (có thử kết nối thật, vì "cùng IP công khai" chưa chắc là cùng nhà) > chuyển tiếp qua máy chủ Glory (không cần VPN) > IP công khai (cần mở cổng)
      if (l.address) address = l.address.includes(':') ? l.address : `${l.address}:${l.port}`;
      else {
        let host = '';
        if (l.sameNet && Array.isArray(l.ips) && l.ips.length) host = (await Promise.all(l.ips.slice(0, 4).map((ip) => probeTcp(ip, l.port).then((ok) => (ok ? ip : ''))))).find(Boolean) || '';
        if (host) address = `${host}:${l.port}`;
        else if (l.relay && relayJoin) { const port = await relayJoin.start(id); address = `127.0.0.1:${port}`; }
        else if (!l.sameNet && l.publicIp) address = `${l.publicIp}:${l.port}`;
      }
    }
    if (!address) throw Object.assign(new Error('nojoin'), { code: 'nojoin' });
    if (p.version && !VERSIONS.includes(p.version)) throw new Error(T('soc.err.version', { v: p.version }));
    await startGame({ version: p.version || undefined, quickPlay: address });
    return address;
  }));

  // Gọi thoại: giữ một yêu cầu "long-poll" tới máy chủ để nhận tín hiệu (lời mời gọi, SDP, ICE) gần như tức thì rồi chuyển cho giao diện
  const sigAfter = {}, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function callLoop() {
    let fails = 0;
    for (;;) {
      try {
        const { acc, url } = cfg();
        if (!acc || !url || !snap || !acc.social || acc.social.url !== url) { await sleep(2500); continue; }
        const id = acc.id, j = await api('GET', `/api/call/poll?after=${sigAfter[id] || 0}`);
        if (cfg().acc && cfg().acc.id !== id) continue;
        if (j.seq < (sigAfter[id] || 0)) { sigAfter[id] = 0; continue; }          // máy chủ khởi động lại: đánh số lại từ đầu
        for (const x of j.signals || []) if (x.s > (sigAfter[id] || 0)) { sigAfter[id] = x.s; if (x.type === 'bcast') { sync(); continue; } send('social:call', x); }   // lệnh phát từ Dev Tab: tải lại dữ liệu ngay
        fails = 0;
      } catch (e) {
        if (e.status === 401) { const { st, acc } = cfg(); if (acc) { acc.social = null; save(st); } }
        await sleep(Math.min(15000, 1500 * ++fails));
      }
    }
  }
  ipcMain.handle('call:signal', wrap(async (_e, to, callId, type, data) => { await ensureAuth(); await api('POST', '/api/call/signal', { to: String(to).slice(0, 64), callId: String(callId).slice(0, 40), type: String(type).slice(0, 12), data: data == null ? null : data }); return true; }));
  // Glory Coin: máy chủ giữ sổ cái; client chỉ xin thưởng ngày / mua / đeo và hiển thị (số dư luôn lấy từ máy chủ)
  const cwrap = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { throw new Error('co_' + String((e && e.code) || 'fail').replace(/[^a-z_]/g, '').slice(0, 20)); } };   // lỗi của Glory Coin: chỉ truyền mã để giao diện tự dịch
  const coinUp = (r) => { if (snap && snap.me && r && r.coin) { snap.me.coin = r.coin; push(); } return r; };
  const shardUp = (r) => { if (snap && snap.me && r && r.shard) { snap.me.shard = r.shard; push(); } return r; };   // Glory Shard: số dư luôn lấy từ máy chủ
  ipcMain.handle('coin:shop', cwrap(async () => { await ensureAuth(); return coinUp(await api('GET', '/api/shop')); }));
  ipcMain.handle('coin:daily', cwrap(async () => { await ensureAuth(); return coinUp(await api('POST', '/api/coin/daily', {})); }));
  ipcMain.handle('coin:buy', cwrap(async (_e, id) => { await ensureAuth(); return coinUp(await api('POST', '/api/shop/buy', { item: String(id || '').slice(0, 24) })); }));
  ipcMain.handle('coin:equip', cwrap(async (_e, slot, id) => { await ensureAuth(); return coinUp(await api('POST', '/api/shop/equip', { slot: String(slot || '').slice(0, 8), item: String(id || '').slice(0, 24) })); }));
  // Dev Tab (chỉ chủ dự án; máy chủ kiểm tra lại quyền): quản lý title
  // Chợ cosmetic 3D: danh sách / mô hình / đăng / mua / đeo. Mọi kiểm tra do máy chủ làm; ở đây chỉ chuyển tiếp và cắt độ dài.
  const kq = (o) => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => k + '=' + encodeURIComponent(String(v).slice(0, 40))).join('&');
  ipcMain.handle('cosm:list', cwrap(async (_e, q) => { await ensureAuth(); q = q || {}; return await api('GET', '/api/cosm?' + kq({ slot: q.slot, sort: q.sort, q: q.q, kind: q.kind, offset: q.offset | 0, saved: q.saved ? '1' : '', by: q.by })); }));
  ipcMain.handle('cosm:mine', cwrap(async () => { await ensureAuth(); return await api('GET', '/api/cosm/mine'); }));
  ipcMain.handle('cosm:item', cwrap(async (_e, id) => { await ensureAuth(); return await api('GET', '/api/cosm/item?' + kq({ id })); }));
  ipcMain.handle('cosm:upload', cwrap(async (_e, b) => { await ensureAuth(); b = b || {}; return shardUp(await api('POST', '/api/cosm/upload', { paid: b.paid === true, name: String(b.name || '').slice(0, 40), desc: String(b.desc || '').slice(0, 160), slot: String(b.slot || '').slice(0, 8), price: b.price, model: b.model, tex: String(b.tex || '').slice(0, 140000), fp: b.fp && typeof b.fp === 'object' ? b.fp : undefined, hd: b.hd === true, pv: typeof b.pv === 'string' ? b.pv.slice(0, 290000) : undefined, th: typeof b.th === 'string' ? b.th.slice(0, 45000) : undefined })); }));
  // Server cộng tác: ai cũng xem được; đăng/sửa/xóa chỉ Admin (máy chủ kiểm tra lại quyền)
  const IMGS = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]*$/;
  ipcMain.handle('srv:list', cwrap(async () => { await ensureAuth(); return api('GET', '/api/partners'); }));
  ipcMain.handle('srv:save', cwrap(async (_e, b) => { await ensureAuth(); b = b || {}; const im = (x, n) => (typeof x === 'string' && x.length <= n && IMGS.test(x) ? x : ''); return api('POST', '/api/partners/save', { id: String(b.id || '').slice(0, 16), name: String(b.name || '').slice(0, 40), ip: String(b.ip || '').slice(0, 106), type: String(b.type || '').slice(0, 10), versions: (Array.isArray(b.versions) ? b.versions : []).slice(0, 12).map((v) => String(v).slice(0, 14)), desc: String(b.desc || '').slice(0, 600), short: String(b.short || '').slice(0, 90), logo: im(b.logo, 40000), banner: im(b.banner, 220000), web: String(b.web || '').slice(0, 150), discord: String(b.discord || '').slice(0, 150), color: String(b.color || '').slice(0, 7) }); }));
  ipcMain.handle('srv:del', cwrap(async (_e, id) => { await ensureAuth(); return api('POST', '/api/partners/del', { id: String(id || '').slice(0, 16) }); }));
  ipcMain.handle('shop:info', cwrap(async () => { await ensureAuth(); return api('GET', '/api/gshop'); }));   // không push: tránh vòng lặp vẽ lại
  ipcMain.handle('shop:buy', cwrap(async (_e, id) => { await ensureAuth(); return shardUp(await api('POST', '/api/gshop/buy', { id: String(id || '').slice(0, 16) })); }));
  ipcMain.handle('shop:title', cwrap(async (_e, text, color, fx, img) => { await ensureAuth(); const f = fx && typeof fx === 'object' ? fx : {}; return api('POST', '/api/gshop/title', { text: String(text || '').slice(0, 20), color: String(color || '').slice(0, 9), fx: f, img: typeof img === 'string' ? img.slice(0, 17000) : '' }); })  /* fx: (body */);
  ipcMain.handle('eco:state', cwrap(async () => { await ensureAuth(); return api('GET', '/api/economy'); }));   // không push: tránh vòng lặp vẽ lại
  ipcMain.handle('quest:claim', cwrap(async (_e, id) => { await ensureAuth(); return coinUp(await api('POST', '/api/quest/claim', { id: String(id || '').slice(0, 24) })); }));
  ipcMain.handle('staff:stipend', cwrap(async () => { await ensureAuth(); return shardUp(await api('POST', '/api/staff/stipend', {})); }));
  ipcMain.handle('shard:redeem', cwrap(async (_e, code) => { await ensureAuth(); return shardUp(await api('POST', '/api/shard/redeem', { code: String(code || '').slice(0, 20) })); }));
  ipcMain.handle('cosm:react', cwrap(async (_e, id, kind, on) => { await ensureAuth(); return await api('POST', '/api/cosm/react', { id: String(id || '').slice(0, 16), kind: String(kind || '').slice(0, 8), on: on !== false }); }));
  ipcMain.handle('cosm:pv', cwrap(async (_e, id) => { await ensureAuth(); return await api('GET', '/api/cosm/pv?' + kq({ id })); }));
  ipcMain.handle('cosm:buy', cwrap(async (_e, id) => { await ensureAuth(); return shardUp(await api('POST', '/api/cosm/buy', { id: String(id || '').slice(0, 16) })); }));
  ipcMain.handle('cosm:equip', cwrap(async (_e, slot, id) => { await ensureAuth(); return await api('POST', '/api/cosm/equip', { slot: String(slot || '').slice(0, 8), id: String(id || '').slice(0, 16) }); }));
  ipcMain.handle('cosm:delete', cwrap(async (_e, id) => { await ensureAuth(); return shardUp(await api('POST', '/api/cosm/delete', { id: String(id || '').slice(0, 16) })); }));
  ipcMain.handle('dev:api', wrap(async (_e, op, d = {}) => {
    if (!['state', 'save', 'delete', 'order', 'grant', 'stats', 'users', 'ban', 'mute', 'announce', 'announce_clear', 'keys', 'keylist', 'coins', 'premium', 'role', 'online', 'health', 'audit', 'broadcast', 'maint', 'keydel', 'capes', 'capedel', 'capeunban', 'cosmq', 'cosmrev', 'cosmdel', 'shards', 'shardcode', 'shardstats', 'shardrevoke', 'ctitle'].includes(op)) throw new Error('bad_op');
    await ensureAuth();
    return shardUp(await api('POST', '/api/dev/' + op, d && typeof d === 'object' ? d : {}));
  }));
  // Phòng voice nhóm: tạo / mời / vào / rời / xem danh sách (máy chủ giữ danh sách, tiếng nói đi thẳng giữa các máy)
  ipcMain.handle('room:api', wrap(async (_e, op, d = {}) => {
    await ensureAuth();
    const room = String((d && d.room) || '').slice(0, 40);
    if (op === 'create') return api('POST', '/api/room/create', {});
    if (op === 'invite') return api('POST', '/api/room/invite', { room, to: String((d && d.to) || '').slice(0, 64) });
    if (op === 'join') return api('POST', '/api/room/join', { room });
    if (op === 'leave') return api('POST', '/api/room/leave', { room });
    if (op === 'state') return api('GET', '/api/room/state?room=' + encodeURIComponent(room));
    throw new Error('bad_op');
  }));
  ipcMain.handle('call:ice', async () => { try { await ensureAuth(); return (await api('GET', '/api/call/ice')).iceServers; } catch { return [{ urls: ['stun:stun.l.google.com:19302'] }]; } });
  setTimeout(callLoop, 3000);

  setInterval(sync, 8000).unref();
  setTimeout(sync, 1500);

  return {
    sync,
    vipFor,
    // cape tự chọn của Premium: gửi lên máy chủ để nhân viên duyệt (làm ngầm, lỗi mạng không ảnh hưởng người dùng)
    async capeShare(b64) { try { await ensureAuth(); await api('POST', '/api/cape/set', { img: 'data:image/png;base64,' + b64 }); } catch {} },
    async capeUnshare() { try { await ensureAuth(); await api('POST', '/api/cape/clear', {}); } catch {} },
    capeBanned: () => !!(snap && snap.me && snap.me.capeBan),
    meBrief: () => (snap && snap.me) || null,
    // Cosmetic đang đeo (đầy đủ mô hình + texture) để ghi cho mod trong game; trả null nếu chưa đăng nhập / mất mạng
    async cosmWorn() {
      try {
        await ensureAuth(); const mm = await api('GET', '/api/cosm/mine'), eq = { ...mm.equip, foot: (mm.foot && mm.foot.equip) || null }, items = [];
        for (const s of ['head', 'back', 'armR', 'armL', 'legR', 'legL', 'foot']) if (eq[s]) { try { items.push(await api('GET', '/api/cosm/item?id=' + encodeURIComponent(eq[s]))); } catch {} }
        return { equip: eq, items };
      } catch { return null; }
    },
    async capeGet(id) { await ensureAuth(); const r = await api('POST', '/api/capes/get', { id: String(id || '').slice(0, 20) }); return r.cape; },
    setGame(g) { game = g; if (!g) { server = null; lan = null; if (relayHost) relayHost.stop(); if (relayJoin) relayJoin.close(); } sync(); },
    // Đọc log của game để biết đang ở server nào / có mở LAN không
    track(line) {
      for (const l of String(line).split(/\r?\n/)) {
        let m;
        if ((m = /Connecting to ([^\s,]+), (\d+)/.exec(l)) && !/^(localhost|127\.)/.test(m[1])) { server = { address: m[2] === '25565' ? m[1] : `${m[1]}:${m[2]}`, kind: /^(localhost|127\.|10\.|192\.168\.)/.test(m[1]) ? 'lan' : 'public' }; lan = null; sync(); }
        else if (/Starting integrated minecraft server/.test(l)) { server = null; }
        else if ((m = /Started serving on (\d+)/.exec(l))) { lan = +m[1]; if (relayHost && cfg().st.settings.shareActivity) relayHost.start(lan); sync(); }
        else if (/Stopping singleplayer server as player logged out|Stopping server/.test(l)) { lan = null; server = null; if (relayHost) relayHost.stop(); sync(); }
      }
    },
  };
}
module.exports = { init };
