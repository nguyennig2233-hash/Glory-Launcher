const $ = (s) => document.querySelector(s);
const tr = (k, v) => I18N.tr(k, v);
const clean = (e) => e.message.replace(/^Error invoking remote method '.*?': Error: /, '');
const pages = ['play', 'hub', 'stats', 'mods', 'tex', 'menu', 'shop', 'cosm', 'pose', 'accounts', 'skins', 'capes', 'friends', 'profile', 'shots', 'folders', 'settings'];
const langHooks = []; // các trang động đăng ký hàm vẽ lại khi đổi ngôn ngữ
const renderHooks = []; // chạy sau mỗi lần render() (trang Cài đặt, thẻ trang trí...)
let S = { accounts: [], selected: null, settings: { version: '1.21.5', language: 'en', ramGb: 3 }, versions: [], maxRam: 8 };
let busy = false;

function go(p) {
  const open = { capes: 'capesOpen', skins: 'skinOpen', friends: 'frOpen', profile: 'pfOpen', shots: 'shOpen', folders: 'foOpen', settings: 'setOpen', mods: 'modsOpen', tex: 'texOpen', menu: 'mnOpen', shop: 'shopOpen', cosm: 'cosmOpen', pose: 'poseOpen', hub: 'hubOpen', accounts: 'vipRefresh', stats: 'statsOpen', dev: 'devOpen' }[p];
  if (open && window[open]) setTimeout(window[open]);
  pages.forEach((x) => {
    $('#page-' + x).hidden = x !== p;
    const nb = document.querySelector(`[data-nav="${x}"]`); if (nb) nb.classList.toggle('on', x === p || (x === 'skins' && p === 'capes'));
  });
  if (window.navCat) window.navCat(p);   // đổi mục (Game / Account / System) theo trang đang mở
}
document.querySelectorAll('[data-nav]').forEach((b) => (b.onclick = () => go(b.dataset.nav)));
$('#btn-min').onclick = () => glory.minimize();
$('#btn-close').onclick = () => glory.close();

const head = (name) => `https://minotar.net/helm/${encodeURIComponent(name)}/48`;

function fillVersions(sel) {
  sel.replaceChildren();
  for (const v of S.versions) {
    const o = document.createElement('option');
    o.value = v.id; o.textContent = v.glory ? v.id : `${v.id} · ${tr('ver.noGlory')}`;
    sel.append(o);
  }
  sel.value = S.settings.version;
}

function render() {
  const cur = S.accounts.find((a) => a.id === S.selected);
  $('#who').textContent = cur ? cur.name : tr('acct.none');
  $('#who-type').textContent = cur ? (cur.type === 'microsoft' ? tr('ms.tag') : cur.social && cur.social.google ? tr('acc.google.tag') : tr('acc.offline')) : tr('acct.hint');
  if (cur) $('#head').src = head(cur.name); else $('#head').removeAttribute('src');
  $('#log-dot').classList.toggle('run', busy);
  $('#play').disabled = busy;
  $('#play').textContent = busy ? tr('play.running') : tr('play.go');

  // Danh sách tách 3 mục: Microsoft, Google (tài khoản offline đã xác minh bằng Google) và Offline
  const isG = (a) => a.type !== 'microsoft' && !!(a.social && a.social.google);
  const groups = { ms: S.accounts.filter((a) => a.type === 'microsoft'), g: S.accounts.filter(isG), off: S.accounts.filter((a) => a.type !== 'microsoft' && !isG(a)) };
  $('#acc-sec-ms').hidden = !groups.ms.length; $('#acc-sec-g').hidden = !groups.g.length;
  const fill = (list, cnt, arr) => {
    list.replaceChildren(); cnt.textContent = arr.length ? `(${arr.length})` : '';
    for (const a of arr) list.append(accItem(a));
  };
  function accItem(a) {
    const ms = a.type === 'microsoft', g = isG(a), on = a.id === S.selected;
    const li = document.createElement('li');
    li.className = 'acc-item' + (on ? ' on' : '') + (ms ? ' ms' : '') + (g ? ' gg' : '');
    const slot = document.createElement('div'); slot.className = 'slot';
    const img = document.createElement('img');
    img.src = head(a.name); img.width = 44; img.height = 44; img.alt = ''; slot.append(img);
    const meta = document.createElement('div'); meta.className = 'meta';
    const name = document.createElement('span'); name.className = 'name'; name.textContent = a.name;
    const tag = document.createElement('span'); tag.className = 'tag' + (ms ? ' ms' : g ? ' gg' : '');
    tag.textContent = ms ? tr('ms.tag') : g ? tr('acc.google.tag') : a.skin ? tr('acc.offlineSkin') : tr('acc.offline');
    meta.append(name, tag);
    if (!ms && a.fid) {                                             // ID kết bạn 12 số của tài khoản offline: bấm để chép
      const f = document.createElement('button'); f.className = 'fid'; f.textContent = 'ID ' + a.fid.replace(/(\d{4})(?=\d)/g, '$1-'); f.title = tr('acc.fid', { id: '' }).trim();
      f.onclick = async () => { try { await navigator.clipboard.writeText(a.fid); const o = f.textContent; f.textContent = '✔ ' + tr('hub.copied'); setTimeout(() => (f.textContent = o), 1300); } catch {} };
      meta.append(f);
    }
    const acts = document.createElement('div'); acts.className = 'acts';
    const use = document.createElement('button'); use.className = 'use'; use.textContent = on ? tr('acc.using') : tr('acc.use'); use.disabled = on;
    use.onclick = async () => { S = { ...S, ...(await glory.selectAccount(a.id)) }; render(); };
    const del = document.createElement('button'); del.className = 'del'; del.textContent = tr('acc.del');
    del.onclick = async () => { S = { ...S, ...(await glory.removeAccount(a.id)) }; render(); };
    acts.append(use, del);
    li.append(slot, meta, acts);
    return li;
  }
  fill($('#acc-list-ms'), $('#acc-count-ms'), groups.ms);
  fill($('#acc-list-g'), $('#acc-count-g'), groups.g);
  fill($('#acc-list'), $('#acc-count'), groups.off);

  const s = S.settings;
  $('#ram-chip').textContent = tr('ram.chip', { n: s.ramGb });

  // Phiên bản chơi + ngôn ngữ
  const v = S.versions.find((x) => x.id === s.version);
  $('#chip-ver').textContent = `${tr('ld.' + (s.loader || 'fabric'))} ${s.version}`;
  const ld = s.loader || 'fabric';
  $('#ver-btn').classList.toggle('warn', ld === 'fabric' && !!v && !v.glory);
  $('#ver-label').textContent = `${tr('ld.' + ld)} ${s.version}`;
  renderHooks.forEach((f) => f());
}

function applyLang() {
  I18N.setLang(S.settings.language);
  I18N.apply();
  if (window.skinRedraw) skinRedraw();
  langHooks.forEach((f) => f());
}
// Lưu ngay một phần cài đặt (giữ nguyên các giá trị đã lưu khác)
async function saveSet(patch) {
  S = { ...S, ...(await glory.saveSettings({ ...S.settings, ...patch })) };
  applyLang(); render();
}

$('#acc-add').onclick = async () => {
  const err = $('#acc-error'); err.hidden = true;
  try {
    S = { ...S, ...(await glory.addAccount($('#acc-name').value.trim())) };
    $('#acc-name').value = '';
    render();
  } catch (e) { err.textContent = clean(e); err.hidden = false; }
};
$('#acc-name').addEventListener('keydown', (e) => e.key === 'Enter' && $('#acc-add').click());

// ---- Đăng nhập Microsoft ----
{
  const flow = $('#ms-flow'), msg = $('#ms-msg'), btn = $('#ms-login');
  let cur = null;
  const note = (t, bad) => { msg.textContent = t; msg.hidden = !t; msg.className = 'hint' + (bad ? ' error' : ''); };
  const stop = () => { flow.hidden = true; btn.disabled = false; cur = null; };
  btn.onclick = async () => {
    note(''); btn.disabled = true;
    try {
      const r = await glory.msBegin();
      if (r.error) { btn.disabled = false; note(r.error === 'noclient' ? tr('ms.noclient') : tr('ms.e.other', { m: r.message }), true); return; }
      cur = r; $('#ms-code').textContent = r.userCode; flow.hidden = false;
    } catch (e) { btn.disabled = false; note(tr('ms.e.other', { m: clean(e) }), true); }
  };
  $('#ms-cancel').onclick = () => { glory.msCancel(); stop(); };
  $('#ms-open').onclick = () => cur && glory.msOpen();
  $('#ms-copy').onclick = async () => { if (!cur) return; try { await navigator.clipboard.writeText(cur.userCode); $('#ms-copy').textContent = tr('ms.copied'); setTimeout(() => ($('#ms-copy').textContent = tr('ms.copy')), 1500); } catch {} };
  glory.onMsDone(({ state, stored }) => { stop(); S = { ...S, ...state }; render(); const a = S.accounts.find((x) => x.id === S.selected); note(stored ? tr('ms.ok', { n: a ? a.name : '' }) : tr('ms.nostore'), !stored); });
  glory.onMsError(({ code, message }) => {
    stop();
    const k = { declined: 1, expired: 1, cancelled: 1, nogame: 1, noxbox: 1, child: 1, region: 1, adult: 1 };
    note(k[code] ? tr('ms.e.' + code) : tr('ms.e.other', { m: message }), true);
  });
}

// ---- Glory Premium (key) ----
{
  const state = $('#vip-state'), msg = $('#vip-msg'), go = $('#vip-go'), key = $('#vip-key');
  const KEY_RE = /^(GLR_[A-Za-z0-9]{10}@\d{3}|GLR-(COAL|COPPER|IRON|SILVER|GOLD|DIAMOND|NETHERITE)-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})$/;
  const note = (k, cls, v) => { msg.textContent = tr(k, v); msg.className = 'hint ' + (cls || ''); };
  async function refresh() {
    let so = null; try { so = await glory.socialState(); } catch {}
    const plan = so && so.me && so.me.plan;
    state.classList.toggle('on', !!plan);
    state.textContent = plan ? tr('vip.on') + (plan.rank ? ' · ' + tr('rk.n.' + plan.rank) : '') + ' · ' + (plan.until ? tr('vip.until', { d: new Date(plan.until).toLocaleDateString() }) : tr('vip.life')) : tr('vip.free');
  }
  go.onclick = async () => {
    const k = key.value.trim();
    if (!KEY_RE.test(k)) { note('soc.err.bad_key', 'bad'); return; }
    go.disabled = true; note('vip.busy');
    try { await glory.premiumRedeem(k); key.value = ''; note('vip.ok', 'good'); await refresh(); }
    catch (e) { msg.className = 'hint bad'; msg.textContent = clean(e); }
    go.disabled = false;
  };
  key.addEventListener('keydown', (e) => e.key === 'Enter' && go.click());
  renderHooks.push(() => { if (!$('#page-accounts').hidden) refresh(); });
  window.vipRefresh = refresh;
  glory.onSocial && glory.onSocial(() => { if (!$('#page-accounts').hidden) refresh(); });
}

const log = $('#log');
function addLog(m) {
  for (let t of String(m).split(/\r?\n/)) {
    t = t.trimEnd();
    if (!t) continue;
    const d = document.createElement('div');
    d.className = 'ln' + (/error|exception|fatal|lỗi/i.test(t) ? ' err' : /warn|cảnh báo/i.test(t) ? ' warn' : '');
    const ts = new Date().toTimeString().slice(0, 8);
    const tm = document.createElement('time'); tm.textContent = ts;
    d.append(tm, document.createTextNode(t));
    d.dataset.t = `${ts} ${t}`;
    log.append(d);
  }
  while (log.children.length > ((S.settings && S.settings.logLines) || 400)) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}
$('#log-clear').onclick = () => log.replaceChildren();
$('#log-copy').onclick = async () => {
  const b = $('#log-copy');
  try { await navigator.clipboard.writeText([...log.children].map((d) => d.dataset.t).join('\n')); b.textContent = tr('log.copied'); }
  catch { b.textContent = tr('log.copyfail'); }
  setTimeout(() => (b.textContent = tr('log.copy')), 1400);
};
glory.onLog(addLog);
const mb = (n) => (n / 1048576).toFixed(1) + ' MB';
function showProgress(p) {
  const box = $('#progress');
  if (p.hide) { box.hidden = true; return; }
  const known = p.total > 0, pct = known ? Math.min(100, (p.done / p.total) * 100) : 0;
  box.hidden = false; box.classList.toggle('ind', !known);
  $('#pg-label').textContent = p.label || '';
  $('#pg-pct').textContent = known ? `${p.bytes ? mb(p.done) + ' / ' + mb(p.total) : p.done + ' / ' + p.total} · ${pct.toFixed(0)}%` : '';
  $('#pg-fill').style.width = known ? pct + '%' : '';
}
glory.onProgress(showProgress);
glory.onClose((code) => { busy = false; $('#progress').hidden = true; addLog(tr('log.closed', { c: code })); render(); });

async function startPlay(addr) {
  if (busy) return;
  if (!S.selected) { go('accounts'); return; }
  busy = true; log.replaceChildren(); render();
  showProgress({ label: tr('p.start'), done: 0, total: 0 }); // hiện thanh ngay, không chờ tín hiệu đầu tiên
  try { await glory.launch(addr); }
  catch (e) { busy = false; $('#progress').hidden = true; addLog(tr('log.error', { m: clean(e) })); render(); }
}
$('#play').onclick = () => startPlay();
$('#lp-acc').onclick = () => go('accounts');

I18N.apply(); // tiếng Anh mặc định, tránh nháy trống trong lúc chờ trạng thái
render();
glory.state().then((st) => { S = st; applyLang(); render(); });
