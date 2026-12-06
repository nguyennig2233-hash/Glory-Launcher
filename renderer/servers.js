// Tab "Server": server cộng tác (Admin đăng) ở trên cùng + server của bạn. Vào server bằng 1 nút.
(() => {
  'use strict';
  const hubBtn = document.querySelector('[data-nav="play"]') || document.querySelector('[data-nav="hub"]'), hubPage = document.getElementById('page-play') || document.getElementById('page-hub');
  if (!hubBtn || !hubPage || document.getElementById('page-servers') || typeof I18N === 'undefined') return;
  if (!document.querySelector('link[href="servers.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'servers.css'; document.head.append(l); }
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (txt, cls, fn) => { const b = el('button', cls, txt); b.type = 'button'; if (fn) b.onclick = fn; return b; };
  const tr = (k, v) => I18N.tr(k, v);
  const ADDR_RE = /^[A-Za-z0-9.\-]{1,100}(:\d{1,5})?$/;

  I18N.extend('en', {
    'sv2.custom': 'Customize', 'sv2.nav': 'Servers', 'sv2.title': 'Servers', 'sv2.sub': 'Pick a server and press Join. Partner servers are chosen by the Glory team.',
    'sv2.partner': 'Partner servers', 'sv2.partnerSub': 'Official partners of Glory PvP Client.', 'sv2.mine': 'Your servers', 'sv2.mineSub': 'Servers you added. Logo comes from the server itself; banner and name are yours to set (saved on this PC).',
    'sv2.all': 'All', 'sv2.pvp': 'PvP', 'sv2.smp': 'SMP', 'sv2.vanilla': 'Vanilla', 'sv2.other': 'Other', 'sv2.anyVer': 'Any version', 'sv2.search': 'Search servers…',
    'sv2.join': 'Join', 'sv2.copy': 'Copy IP', 'sv2.copied': 'Copied', 'sv2.edit': 'Edit', 'sv2.del': 'Delete', 'sv2.more': 'Details', 'sv2.less': 'Less', 'sv2.add': 'Add',
    'sv2.addPh': 'Server address, e.g. play.example.com', 'sv2.online': '{n} online', 'sv2.offline': 'Offline', 'sv2.checking': 'Checking…', 'sv2.versions': 'Versions',
    'sv2.empty': 'No partner servers yet.', 'sv2.emptyAdmin': 'Press “Post partner server” to add the first one.', 'sv2.emptyUser': 'Want your server here? Contact the Glory team on Discord.',
    'sv2.noMatch': 'No server matches this filter.', 'sv2.post': 'Post partner server', 'sv2.refresh': 'Refresh', 'sv2.loadErr': 'Could not load partner servers. Check your connection and refresh.',
    'sv2.noAcc': 'Sign in on the Accounts page to see partner servers.', 'sv2.nomine': 'No saved servers yet.', 'sv2.loading': 'Loading…',
    'sv2.ed.new': 'Post partner server', 'sv2.ed.edit': 'Edit partner server', 'sv2.ed.name': 'Server name', 'sv2.ed.ip': 'Server address (IP)', 'sv2.ed.short': 'Short line (shown on the card)', 'sv2.ed.desc': 'Description', 'sv2.ed.type': 'Server type',
    'sv2.ed.ver': 'Supported versions', 'sv2.ed.verPh': 'Type a version and press Enter', 'sv2.ed.logo': 'Logo', 'sv2.ed.banner': 'Banner', 'sv2.ed.pick': 'Choose image', 'sv2.ed.clear': 'Remove', 'sv2.ed.color': 'Accent colour',
    'sv2.ed.web': 'Website (https://…)', 'sv2.ed.discord': 'Discord invite (https://…)', 'sv2.ed.save': 'Save', 'sv2.ed.cancel': 'Cancel', 'sv2.ed.preview': 'Preview', 'sv2.ed.saved': 'Saved', 'sv2.ed.deleted': 'Deleted',
    'sv2.ed.logoHint': 'Square image, auto-resized to 128×128.', 'sv2.ed.bannerHint': 'Wide image, auto-resized to 960×300.', 'sv2.confirmDel': 'Delete “{n}” from partner servers?',
    'sv2.e.ps_name': 'Name needs at least 2 characters.', 'sv2.e.ps_ip': 'Address is not valid. Use letters, numbers, dots, dashes and optional :port.', 'sv2.e.ps_logo': 'Logo is invalid or too large.', 'sv2.e.ps_banner': 'Banner is invalid or too large.',
    'sv2.e.ps_link': 'Links must start with https://.', 'sv2.e.ps_full': 'Partner list is full (24).', 'sv2.e.ps_gone': 'This server no longer exists. Refresh the list.', 'sv2.e.need_admin': 'Only Admins can do this.', 'sv2.e.too_large': 'Images are too large. Choose smaller images.', 'sv2.e.other': 'Something went wrong. Try again.',
    'sv2.by': 'Partner', 'sv2.imgErr': 'Could not read this image.'
  });
  I18N.extend('vi', {
    'sv2.custom': 'Tùy chỉnh', 'sv2.nav': 'Server', 'sv2.title': 'Server', 'sv2.sub': 'Chọn server rồi bấm Vào server. Server cộng tác do đội Glory chọn.',
    'sv2.partner': 'Server cộng tác', 'sv2.partnerSub': 'Đối tác chính thức của Glory PvP Client.', 'sv2.mine': 'Server của bạn', 'sv2.mineSub': 'Server bạn đã thêm. Logo lấy tự động từ server; banner và tên bạn tự đặt qua nút Tùy chỉnh (lưu trên máy này).',
    'sv2.all': 'Tất cả', 'sv2.pvp': 'PvP', 'sv2.smp': 'SMP', 'sv2.vanilla': 'Vanilla', 'sv2.other': 'Khác', 'sv2.anyVer': 'Mọi phiên bản', 'sv2.search': 'Tìm server…',
    'sv2.join': 'Vào server', 'sv2.copy': 'Sao chép IP', 'sv2.copied': 'Đã chép', 'sv2.edit': 'Sửa', 'sv2.del': 'Xóa', 'sv2.more': 'Chi tiết', 'sv2.less': 'Thu gọn', 'sv2.add': 'Thêm',
    'sv2.addPh': 'Địa chỉ server, ví dụ play.example.com', 'sv2.online': '{n} đang chơi', 'sv2.offline': 'Đang tắt', 'sv2.checking': 'Đang kiểm tra…', 'sv2.versions': 'Phiên bản',
    'sv2.empty': 'Chưa có server cộng tác nào.', 'sv2.emptyAdmin': 'Bấm “Đăng server cộng tác” để thêm server đầu tiên.', 'sv2.emptyUser': 'Muốn server của bạn xuất hiện ở đây? Liên hệ đội Glory qua Discord.',
    'sv2.noMatch': 'Không có server nào khớp bộ lọc này.', 'sv2.post': 'Đăng server cộng tác', 'sv2.refresh': 'Làm mới', 'sv2.loadErr': 'Không tải được server cộng tác. Kiểm tra mạng rồi làm mới.',
    'sv2.noAcc': 'Hãy đăng nhập ở trang Tài khoản để xem server cộng tác.', 'sv2.nomine': 'Chưa có server nào được lưu.', 'sv2.loading': 'Đang tải…',
    'sv2.ed.new': 'Đăng server cộng tác', 'sv2.ed.edit': 'Sửa server cộng tác', 'sv2.ed.name': 'Tên server', 'sv2.ed.ip': 'Địa chỉ server (IP)', 'sv2.ed.short': 'Dòng giới thiệu ngắn (hiện trên thẻ)', 'sv2.ed.desc': 'Mô tả', 'sv2.ed.type': 'Kiểu server',
    'sv2.ed.ver': 'Phiên bản hỗ trợ', 'sv2.ed.verPh': 'Gõ phiên bản rồi bấm Enter', 'sv2.ed.logo': 'Logo', 'sv2.ed.banner': 'Banner', 'sv2.ed.pick': 'Chọn ảnh', 'sv2.ed.clear': 'Bỏ ảnh', 'sv2.ed.color': 'Màu nhấn',
    'sv2.ed.web': 'Website (https://…)', 'sv2.ed.discord': 'Link Discord (https://…)', 'sv2.ed.save': 'Lưu', 'sv2.ed.cancel': 'Hủy', 'sv2.ed.preview': 'Xem trước', 'sv2.ed.saved': 'Đã lưu', 'sv2.ed.deleted': 'Đã xóa',
    'sv2.ed.logoHint': 'Ảnh vuông, tự thu về 128×128.', 'sv2.ed.bannerHint': 'Ảnh ngang, tự thu về 960×300.', 'sv2.confirmDel': 'Xóa “{n}” khỏi server cộng tác?',
    'sv2.e.ps_name': 'Tên cần ít nhất 2 ký tự.', 'sv2.e.ps_ip': 'Địa chỉ không hợp lệ. Dùng chữ, số, dấu chấm, gạch ngang và :cổng (nếu có).', 'sv2.e.ps_logo': 'Logo không hợp lệ hoặc quá nặng.', 'sv2.e.ps_banner': 'Banner không hợp lệ hoặc quá nặng.',
    'sv2.e.ps_link': 'Link phải bắt đầu bằng https://.', 'sv2.e.ps_full': 'Danh sách đã đầy (24 server).', 'sv2.e.ps_gone': 'Server này không còn nữa. Hãy làm mới danh sách.', 'sv2.e.need_admin': 'Chỉ Admin mới làm được việc này.', 'sv2.e.too_large': 'Ảnh quá nặng. Hãy chọn ảnh nhỏ hơn.', 'sv2.e.other': 'Có lỗi xảy ra. Hãy thử lại.',
    'sv2.by': 'Cộng tác', 'sv2.imgErr': 'Không đọc được ảnh này.'
  });

  const page = el('section', 'pad sv2'); page.id = 'page-servers'; page.hidden = true; hubPage.parentNode.append(page);
  if (typeof pages !== 'undefined' && !pages.includes('servers')) pages.push('servers');
  const nb = hubBtn.cloneNode(true); nb.dataset.nav = 'servers'; nb.classList.remove('on'); nb.dataset.i18n = 'sv2.nav'; nb.textContent = ''; nb.onclick = () => go('servers'); hubBtn.after(nb);
  I18N.apply();
  const og = window.go; window.go = (p) => { og(p); if (p === 'servers') setTimeout(open); };

  const TYPES = ['pvp', 'smp', 'vanilla', 'other'], TCOL = { pvp: '#ff5a5f', smp: '#4ad8a0', vanilla: '#7aa7ff', other: '#b0b6c8' };
  let P = { servers: [], canEdit: false, loaded: false, err: '', noAcc: false }, F = { type: 'all', ver: '', q: '' };
  const status = new Map();
  const MK = 'glory.svmeta';   // tùy chỉnh riêng trên máy: { addr: { name, logo, banner } }
  const getMeta = () => { try { const m = JSON.parse(localStorage.getItem(MK)); return m && typeof m === 'object' ? m : {}; } catch { return {}; } };
  const setMeta = (m) => { try { localStorage.setItem(MK, JSON.stringify(m)); return true; } catch { return false; } };
  const hue = (s) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
  const errTxt = (e) => { const m = /(need_admin|ps_[a-z]+|too_large)/.exec(String((e && (e.code || e.message)) || e)); const k = 'sv2.e.' + (m ? m[1] : 'other'); const t = tr(k); return t === k ? tr('sv2.e.other') : t; };
  let toastT = 0; function toast(t) { let n = page.querySelector('.sv2-toast'); if (!n) { n = el('div', 'sv2-toast'); page.append(n); } n.textContent = t; n.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => n.classList.remove('on'), 2600); }
  function copy(text) {
    const done = () => toast(tr('sv2.copied'));
    try { if (navigator.clipboard && navigator.clipboard.writeText) return void navigator.clipboard.writeText(text).then(done, () => fb()); } catch {}
    fb(); function fb() { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.append(t); t.select(); try { document.execCommand('copy'); } catch {} t.remove(); done(); }
  }
  const mkInit = (name) => String(name || '?').trim().slice(0, 1).toUpperCase();

  async function ping(addr) {
    const c = status.get(addr); if (c && Date.now() - c.at < 45000) return c.v;
    const v = await (window.glory && glory.serversPing ? glory.serversPing(addr) : Promise.resolve(null)).catch(() => null);
    status.set(addr, { v, at: Date.now() }); return v;
  }
  function paintStatus(addr, dot, txt) {
    const c = status.get(addr), v = c && c.v;
    dot.className = 'sdot ' + (!c || !v ? '' : v.online ? 'up' : 'down');
    txt.textContent = !c ? tr('sv2.checking') : !v ? '' : v.online ? tr('sv2.online', { n: v.players }) : tr('sv2.offline');
  }
  const pingInto = (addr, dot, txt, logoBox) => { paintStatus(addr, dot, txt); ping(addr).then((v) => { if (!dot.isConnected) return; paintStatus(addr, dot, txt); if (logoBox && v && v.icon && !logoBox.dataset.has) { logoBox.dataset.has = '1'; logoBox.replaceChildren(Object.assign(new Image(), { src: v.icon, alt: '' })); } }); };

  // ---------- thẻ server cộng tác ----------
  function card(r, o) {
    o = o || {};
    const c = el('article', 'sv2-card'); const col = r.color || (o.own ? 'hsl(' + hue(r.ip) + ',62%,58%)' : TCOL[r.type] || TCOL.other); c.style.setProperty('--sc', col);
    const ban = el('div', 'sv2-ban'); if (r.banner) ban.style.backgroundImage = 'url("' + r.banner + '")';
    if (!o.own) ban.append(el('span', 'sv2-type', tr('sv2.' + (TYPES.includes(r.type) ? r.type : 'other'))));
    const logo = el('div', 'sv2-logo'); if (r.logo) { logo.append(Object.assign(new Image(), { src: r.logo, alt: '' })); logo.dataset.has = '1'; } else logo.textContent = mkInit(r.name);
    const body = el('div', 'sv2-body');
    const hd = el('div', 'sv2-hd'); const t = el('div', 'sv2-tt'); t.append(el('b', '', r.name || '—'), el('span', '', r.short || r.ip || ''));
    hd.append(logo, t); body.append(hd);
    const vs = el('div', 'sv2-vers'); (r.versions || []).forEach((v) => vs.append(el('i', '', v))); if (vs.children.length) body.append(vs);
    const st = el('div', 'sv2-st'), dot = el('i', 'sdot'), txt = el('span'); st.append(dot, txt, el('em', '', r.ip || '')); body.append(st);
    const more = el('div', 'sv2-more'); more.hidden = true; if (r.desc) more.append(el('p', '', r.desc)); if (r.web) more.append(el('p', 'lnk', r.web)); if (r.discord) more.append(el('p', 'lnk', r.discord));
    if (more.children.length) body.append(more);
    const act = el('div', 'sv2-act');
    const join = btn(tr('sv2.join'), 'solid sv2-join', () => { if (o.preview) return; if (typeof startPlay === 'function') startPlay(r.ip); }); act.append(join);
    act.append(btn(tr('sv2.copy'), 'ghost', () => copy(r.ip)));
    if (more.children.length) { const mb = btn(tr('sv2.more'), 'ghost', () => { more.hidden = !more.hidden; mb.textContent = more.hidden ? tr('sv2.more') : tr('sv2.less'); }); act.append(mb); }
    if (o.own && !o.preview) {
      const adm = el('div', 'sv2-adm'); ban.append(adm); adm.append(btn(tr('sv2.custom'), 'sv2-mini', () => editor(r, true)));
      if (o.removable) adm.append(btn('×', 'sv2-mini sv2-del', () => { try { localStorage.setItem('glory.servers', JSON.stringify(JSON.parse(localStorage.getItem('glory.servers') || '[]').filter((x) => x.addr !== r.ip))); } catch {} const m = getMeta(); delete m[r.ip]; setMeta(m); renderMine(); window.dispatchEvent(new Event('glory-servers')); }));
    }
    if (o.admin && !o.preview) { const adm = el('div', 'sv2-adm'); ban.append(adm); adm.append(btn(tr('sv2.edit'), 'sv2-mini', () => editor(r)), btn(tr('sv2.del'), 'sv2-mini sv2-del', async () => { if (!window.confirm(tr('sv2.confirmDel', { n: r.name }))) return; try { const x = await glory.serverPartnerDel(r.id); P.servers = x.servers || P.servers.filter((s) => s.id !== r.id); toast(tr('sv2.ed.deleted')); render(); } catch (e) { toast(errTxt(e)); } })); }
    body.append(act); c.append(ban, body);
    if (ADDR_RE.test(r.ip || '')) pingInto(r.ip, dot, txt, logo);
    return c;
  }

  // ---------- trang ----------
  function render() {
    page.replaceChildren();
    const head = el('div', 'sv2-head'), tt = el('div'); tt.append(el('h2', '', tr('sv2.title')), el('p', 'hint', tr('sv2.sub'))); head.append(tt);
    const q = el('input', 'sv2-q'); q.type = 'text'; q.placeholder = tr('sv2.search'); q.value = F.q; q.oninput = () => { F.q = q.value; renderList(); };
    head.append(q, btn(tr('sv2.refresh'), 'ghost', () => load(true))); page.append(head);

    const sec = el('section', 'sv2-sec sv2-partner'); const sh = el('div', 'sv2-sh'); const st = el('div'); st.append(el('h3', '', tr('sv2.partner')), el('p', '', tr('sv2.partnerSub'))); sh.append(st);
    if (P.canEdit) sh.append(btn('+ ' + tr('sv2.post'), 'solid', () => editor(null)));
    sec.append(sh); const fl = el('div', 'sv2-filter'); fl.id = 'sv2-fl'; sec.append(fl); const gr = el('div', 'sv2-grid'); gr.id = 'sv2-grid'; sec.append(gr); page.append(sec);

    const mine = el('section', 'sv2-sec sv2-mine'); const mh = el('div', 'sv2-sh'); const mt = el('div'); mt.append(el('h3', '', tr('sv2.mine')), el('p', '', tr('sv2.mineSub'))); mh.append(mt); mine.append(mh);
    const add = el('form', 'sv2-addrow'); const ai = el('input'); ai.type = 'text'; ai.placeholder = tr('sv2.addPh'); ai.autocomplete = 'off'; ai.maxLength = 106; const ab = btn(tr('sv2.add'), 'solid'); ab.type = 'submit'; add.append(ai, ab);
    add.onsubmit = (e) => { e.preventDefault(); const a = ai.value.trim(); if (!ADDR_RE.test(a) || !(window.gloryAddServer && window.gloryAddServer(a))) { ai.classList.add('bad'); setTimeout(() => ai.classList.remove('bad'), 700); return; } ai.value = ''; renderMine(); };
    mine.append(add); const ml = el('div', 'sv2-grid'); ml.id = 'sv2-ml'; mine.append(ml); page.append(mine);
    renderList(); renderMine();
  }
  function renderList() {
    const fl = page.querySelector('#sv2-fl'), gr = page.querySelector('#sv2-grid'); if (!fl || !gr) return;
    fl.replaceChildren(); gr.replaceChildren();
    const all = P.servers || [];
    ['all', ...TYPES].forEach((t) => { const n = t === 'all' ? all.length : all.filter((s) => s.type === t).length; if (t !== 'all' && !n && F.type !== t) return; const b = btn(tr('sv2.' + t) + ' ' + n, 'sv2-chip' + (F.type === t ? ' on' : ''), () => { F.type = t; renderList(); }); fl.append(b); });
    const vers = [...new Set(all.flatMap((s) => s.versions || []))].sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    if (vers.length) { const sel = el('select', 'sv2-ver'); sel.append(new Option(tr('sv2.anyVer'), '')); vers.forEach((v) => sel.append(new Option(v, v))); sel.value = vers.includes(F.ver) ? F.ver : ''; F.ver = sel.value; sel.onchange = () => { F.ver = sel.value; renderList(); }; fl.append(sel); }
    if (!P.loaded) { gr.append(el('p', 'sv2-empty', P.err || tr('sv2.loading'))); return; }
    if (!all.length) { const e = el('div', 'sv2-empty'); e.append(el('p', '', tr('sv2.empty')), el('p', 'dim', P.canEdit ? tr('sv2.emptyAdmin') : tr('sv2.emptyUser'))); gr.append(e); return; }
    const q = F.q.trim().toLowerCase();
    const rows = all.filter((s) => (F.type === 'all' || s.type === F.type) && (!F.ver || (s.versions || []).includes(F.ver)) && (!q || (s.name + ' ' + s.ip + ' ' + (s.short || '') + ' ' + (s.desc || '')).toLowerCase().includes(q)));
    if (!rows.length) { gr.append(el('p', 'sv2-empty', tr('sv2.noMatch'))); return; }
    rows.forEach((r) => gr.append(card(r, { admin: P.canEdit })));
  }
  function renderMine() {
    const gr = page.querySelector('#sv2-ml'); if (!gr) return; gr.replaceChildren();
    const list = window.gloryServerList ? window.gloryServerList() : []; let own = []; try { own = (JSON.parse(localStorage.getItem('glory.servers')) || []).map((x) => x.addr); } catch {}
    if (!list.length) { gr.append(el('p', 'sv2-empty', tr('sv2.nomine'))); return; }
    const meta = getMeta();
    list.forEach((s) => { const m = meta[s.addr] || {}; gr.append(card({ name: m.name || s.name, ip: s.addr, short: s.addr, logo: m.logo || '', banner: m.banner || '', versions: [], type: 'own' }, { own: true, removable: own.includes(s.addr) })); });
  }

  // ---------- trình đăng / sửa (chỉ Admin) ----------
  function fitImage(file, w, h, maxLen) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
      im.onload = () => {
        URL.revokeObjectURL(url);
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
        const s = Math.max(w / im.width, h / im.height), dw = im.width * s, dh = im.height * s; g.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
        let q = 0.9, out = cv.toDataURL('image/webp', q); while (out.length > maxLen && q > 0.35) { q -= 0.1; out = cv.toDataURL('image/webp', q); }
        out.length > maxLen ? rej(new Error('big')) : res(out);
      };
      im.src = url;
    });
  }
  function editor(rec, local) {
    if (document.querySelector('.sv2-bg')) return;
    const D = Object.assign({ id: '', name: '', ip: '', short: '', desc: '', type: 'pvp', versions: [], logo: '', banner: '', color: '', web: '', discord: '' }, rec ? JSON.parse(JSON.stringify(rec)) : {}); const LIM = local ? { logo: 20000, banner: 60000, bw: 480, bh: 150 } : { logo: 40000, banner: 210000, bw: 960, bh: 300 };
    const bg = el('div', 'sv2-bg'); bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true');
    const box = el('div', 'sv2-ed'), form = el('div', 'sv2-form'), side = el('div', 'sv2-side');
    form.append(el('h3', '', local ? tr('sv2.custom') : rec ? tr('sv2.ed.edit') : tr('sv2.ed.new')));
    const msg = el('p', 'sv2-msg'); msg.setAttribute('aria-live', 'polite');
    const refresh = () => { side.replaceChildren(el('h4', '', tr('sv2.ed.preview')), card(D, { preview: true, own: !!local })); };
    const field = (label, node) => { const l = el('label', 'sv2-f'); l.append(el('span', '', label), node); return l; };
    const inp = (key, max, ph) => { const i = el('input'); i.type = 'text'; i.maxLength = max; i.value = D[key] || ''; if (ph) i.placeholder = ph; i.autocomplete = 'off'; i.oninput = () => { D[key] = i.value; refresh(); }; return i; };
    const row2 = el('div', 'sv2-r2'); row2.append(field(tr('sv2.ed.name'), inp('name', 40)), field(tr('sv2.ed.ip'), inp('ip', 106, 'play.example.com')));
    if (local) { const ipf = row2.lastChild.querySelector('input'); ipf.disabled = true; }
    form.append(row2); const adv = el('div'); adv.hidden = !!local; form.append(adv); adv.append(field(tr('sv2.ed.short'), inp('short', 90)));
    const ta = el('textarea'); ta.maxLength = 600; ta.rows = 3; ta.value = D.desc; ta.oninput = () => { D.desc = ta.value; refresh(); }; adv.append(field(tr('sv2.ed.desc'), ta));
    const seg = el('div', 'sv2-seg'); const paintSeg = () => [...seg.children].forEach((b) => b.classList.toggle('on', b.dataset.t === D.type));
    TYPES.forEach((t) => { const b = btn(tr('sv2.' + t), '', () => { D.type = t; paintSeg(); refresh(); }); b.dataset.t = t; seg.append(b); }); paintSeg(); adv.append(field(tr('sv2.ed.type'), seg));
    const vw = el('div', 'sv2-vw'), chips = el('div', 'sv2-vchips'), vi = el('input'); vi.type = 'text'; vi.maxLength = 14; vi.placeholder = tr('sv2.ed.verPh');
    const drawV = () => { chips.replaceChildren(); D.versions.forEach((v) => { const c = btn(v + ' ×', 'sv2-vc', () => { D.versions = D.versions.filter((x) => x !== v); drawV(); refresh(); }); chips.append(c); }); };
    const addV = (v) => { v = String(v || '').trim(); if (!v || !/^[0-9A-Za-z.+\- ]{1,14}$/.test(v) || D.versions.includes(v) || D.versions.length >= 12) return; D.versions.push(v); drawV(); refresh(); };
    vi.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addV(vi.value); vi.value = ''; } };
    const quick = el('div', 'sv2-vq'); ['1.8.9', '1.12.2', '1.16.5', '1.20.1', '1.21.1'].forEach((v) => quick.append(btn('+ ' + v, 'ghost', () => addV(v))));
    vw.append(chips, vi, quick); drawV(); adv.append(field(tr('sv2.ed.ver'), vw));
    const imgField = (key, label, hint, w, h, max) => {
      const wrap = el('div', 'sv2-img'), pv = el('div', 'sv2-ipv' + (key === 'logo' ? ' sq' : '')), file = el('input'); file.type = 'file'; file.accept = 'image/png,image/jpeg,image/webp,image/gif'; file.hidden = true;
      const paint = () => { pv.replaceChildren(); if (D[key]) pv.style.backgroundImage = 'url("' + D[key] + '")'; else pv.style.backgroundImage = ''; };
      file.onchange = async () => { const f = file.files && file.files[0]; if (!f) return; try { D[key] = await fitImage(f, w, h, max); msg.textContent = ''; paint(); refresh(); } catch (e) { msg.textContent = tr(e && e.message === 'big' ? 'sv2.e.too_large' : 'sv2.imgErr'); } file.value = ''; };
      const bt = el('div', 'sv2-ib'); bt.append(btn(tr('sv2.ed.pick'), 'ghost', () => file.click()), btn(tr('sv2.ed.clear'), 'ghost', () => { D[key] = ''; paint(); refresh(); }), el('small', '', hint));
      wrap.append(pv, bt, file); paint(); return field(label, wrap);
    };
    const imgs = el('div', 'sv2-r2'); imgs.append(imgField('logo', tr('sv2.ed.logo'), tr('sv2.ed.logoHint'), 128, 128, LIM.logo), imgField('banner', tr('sv2.ed.banner'), tr('sv2.ed.bannerHint').replace('960×300', LIM.bw + '×' + LIM.bh), LIM.bw, LIM.bh, LIM.banner)); form.append(imgs);
    const ci = el('input'); ci.type = 'color'; ci.value = D.color || TCOL[D.type] || '#ffc23a'; ci.oninput = () => { D.color = ci.value; refresh(); }; const cc = el('div', 'sv2-col'); cc.append(ci, btn(tr('sv2.ed.clear'), 'ghost', () => { D.color = ''; ci.value = TCOL[D.type] || '#ffc23a'; refresh(); }));
    const r3 = el('div', 'sv2-r2'); r3.append(field(tr('sv2.ed.web'), inp('web', 150)), field(tr('sv2.ed.discord'), inp('discord', 150))); adv.append(r3, field(tr('sv2.ed.color'), cc)); form.append(msg);
    const close = () => bg.remove();
    const save = btn(tr('sv2.ed.save'), 'solid', async () => {
      msg.textContent = ''; save.disabled = true;
      if (local) { const m = getMeta(); m[D.ip] = { name: String(D.name || '').slice(0, 40), logo: D.logo, banner: D.banner }; if (!m[D.ip].name && !m[D.ip].logo && !m[D.ip].banner) delete m[D.ip]; if (!setMeta(m)) { msg.textContent = tr('sv2.e.too_large'); save.disabled = false; return; } close(); toast(tr('sv2.ed.saved')); renderMine(); return; }
      try { const x = await glory.serverPartnerSave(Object.assign({}, D)); P.servers = x.servers || P.servers; close(); toast(tr('sv2.ed.saved')); render(); }
      catch (e) { msg.textContent = errTxt(e); } save.disabled = false;
    });
    form.append(el('div', 'sv2-ft')); form.lastChild.append(btn(tr('sv2.ed.cancel'), 'ghost', close), save);
    box.append(form, side); bg.append(box); bg.onclick = (e) => { if (e.target === bg) close(); }; document.body.append(bg); refresh();
  }

  async function load(force) {
    if (!window.glory || !glory.serverPartners) { P.err = tr('sv2.loadErr'); P.loaded = false; render(); return; }
    if (force) { P.loaded = false; P.err = ''; render(); }
    try { const r = await glory.serverPartners(); P = { servers: (r && r.servers) || [], canEdit: !!(r && r.canEdit), loaded: true, err: '' }; }
    catch (e) { P = { servers: [], canEdit: false, loaded: false, err: tr('sv2.loadErr') }; }
    render();
  }
  let t0 = 0;
  function open() { render(); if (!P.loaded || Date.now() - t0 > 30000) { t0 = Date.now(); load(false); } }
  if (typeof langHooks !== 'undefined') langHooks.push(() => { if (!page.hidden) render(); });
  window.serversOpen = open;
})();
