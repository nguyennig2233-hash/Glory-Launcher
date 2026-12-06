// Custom → Pose: chỉnh dáng đứng tự do (đầu, thân, tay, chân), mặc giáp và cầm vật phẩm. Texture lấy thẳng từ Minecraft.
(() => {
  'use strict';
  const page = document.getElementById('page-pose'); if (!page || !window.GloryLook) return;
  const $ = (s, r = page) => r.querySelector(s), $$ = (s, r = page) => [...r.querySelectorAll(s)];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const tr = (k, v) => I18N.tr(k, v), GL = window.GloryLook;

  I18N.extend('en', {
    'nav.pose': 'Pose', 'pz.view': 'View', 'pz.front': 'Front', 'pz.q': '3/4', 'pz.side': 'Side', 'pz.back': 'Back', 'pz.rv': 'Reset view', 'pz.drag': 'Drag to rotate · scroll to zoom',
    'pz.presets': 'Pose presets', 'pz.custom': 'Custom pose', 'pz.limbs': 'Free pose', 'pz.mirror': 'Mirror left / right', 'pz.reset': 'Reset', 'pz.armor': 'Armor', 'pz.all': 'All pieces', 'pz.none': 'None',
    'pz.held': 'Item in hand', 'pz.main': 'Main hand', 'pz.off': 'Off hand', 'pz.saved': 'Saved poses', 'pz.name': 'Name this pose', 'pz.save': 'Save', 'pz.nosaved': 'Nothing saved yet. Shape a pose, name it and press Save.', 'pz.apply': 'Apply', 'pz.del': 'Delete',
    'pz.head': 'Head', 'pz.body': 'Torso', 'pz.rarm': 'Right arm', 'pz.larm': 'Left arm', 'pz.rleg': 'Right leg', 'pz.lleg': 'Left leg',
    'pz.adj': 'Adjust item', 'pz.i.tilt': 'Tilt', 'pz.i.turn': 'Turn', 'pz.i.roll': 'Roll', 'pz.i.size': 'Size', 'pz.i.fwd': 'Forward', 'pz.i.up': 'Up', 'pz.pick': 'Pick an item first', 'pz.partrs': 'Reset this part',
    'pz.nod': 'Nod', 'pz.turn': 'Turn', 'pz.tilt': 'Tilt', 'pz.lean': 'Lean', 'pz.twist': 'Twist', 'pz.swing': 'Swing', 'pz.side2': 'Side',
    'pz.helmet': 'Helmet', 'pz.chest': 'Chestplate', 'pz.legs': 'Leggings', 'pz.feet': 'Boots', 'pz.src': 'Textures from Minecraft {v}', 'pz.nojar': 'Minecraft files for this version are not ready yet, so armor and items cannot load. Pick a version in Play and launch once, or retry.', 'pz.retry': 'Retry',
    'pz.p.stand': 'Stand', 'pz.p.relaxed': 'Relaxed', 'pz.p.hero': 'Hero', 'pz.p.tpose': 'T-pose', 'pz.p.fight': 'Fight', 'pz.p.walk': 'Walk', 'pz.p.run': 'Run', 'pz.p.wave': 'Wave', 'pz.p.cheer': 'Cheer',
    'pz.m.leather': 'Leather', 'pz.m.chainmail': 'Chainmail', 'pz.m.iron': 'Iron', 'pz.m.golden': 'Gold', 'pz.m.diamond': 'Diamond', 'pz.m.netherite': 'Netherite', 'pz.note': 'Shown in the launcher only: it does not change what you wear in game.',
  });
  I18N.extend('vi', {
    'nav.pose': 'Tư thế', 'pz.view': 'Góc nhìn', 'pz.front': 'Trước', 'pz.q': '3/4', 'pz.side': 'Bên', 'pz.back': 'Sau', 'pz.rv': 'Đặt lại góc', 'pz.drag': 'Kéo để xoay · cuộn để phóng to',
    'pz.presets': 'Dáng có sẵn', 'pz.custom': 'Dáng tự chỉnh', 'pz.limbs': 'Chỉnh dáng tự do', 'pz.mirror': 'Đối xứng trái / phải', 'pz.reset': 'Đặt lại', 'pz.armor': 'Giáp', 'pz.all': 'Cả bộ', 'pz.none': 'Không',
    'pz.held': 'Vật cầm tay', 'pz.main': 'Tay chính', 'pz.off': 'Tay phụ', 'pz.saved': 'Dáng đã lưu', 'pz.name': 'Đặt tên cho dáng', 'pz.save': 'Lưu', 'pz.nosaved': 'Chưa lưu dáng nào. Chỉnh một dáng, đặt tên rồi bấm Lưu.', 'pz.apply': 'Dùng', 'pz.del': 'Xóa',
    'pz.head': 'Đầu', 'pz.body': 'Thân', 'pz.rarm': 'Tay phải', 'pz.larm': 'Tay trái', 'pz.rleg': 'Chân phải', 'pz.lleg': 'Chân trái',
    'pz.adj': 'Chỉnh vật cầm', 'pz.i.tilt': 'Ngả', 'pz.i.turn': 'Xoay', 'pz.i.roll': 'Lăn', 'pz.i.size': 'Cỡ', 'pz.i.fwd': 'Tiến', 'pz.i.up': 'Lên', 'pz.pick': 'Chọn một vật trước', 'pz.partrs': 'Đặt lại bộ phận này',
    'pz.nod': 'Gật', 'pz.turn': 'Xoay', 'pz.tilt': 'Nghiêng', 'pz.lean': 'Cúi', 'pz.twist': 'Vặn', 'pz.swing': 'Vung', 'pz.side2': 'Dang',
    'pz.helmet': 'Mũ', 'pz.chest': 'Áo giáp', 'pz.legs': 'Quần', 'pz.feet': 'Giày', 'pz.src': 'Texture từ Minecraft {v}', 'pz.nojar': 'Chưa có file Minecraft của phiên bản này nên chưa nạp được giáp và vật phẩm. Chọn phiên bản ở trang Chơi và chạy game một lần, hoặc thử lại.', 'pz.retry': 'Thử lại',
    'pz.p.stand': 'Đứng', 'pz.p.relaxed': 'Thoải mái', 'pz.p.hero': 'Anh hùng', 'pz.p.tpose': 'Chữ T', 'pz.p.fight': 'Chiến đấu', 'pz.p.walk': 'Bước đi', 'pz.p.run': 'Chạy', 'pz.p.wave': 'Vẫy tay', 'pz.p.cheer': 'Reo hò',
    'pz.m.leather': 'Da', 'pz.m.chainmail': 'Xích', 'pz.m.iron': 'Sắt', 'pz.m.golden': 'Vàng', 'pz.m.diamond': 'Kim cương', 'pz.m.netherite': 'Netherite', 'pz.note': 'Chỉ hiện trong launcher: không đổi đồ bạn mặc trong game.',
  });

  // [phần, nhãn trục, chỉ số trục, nhỏ nhất, lớn nhất]
  const SLIDERS = {
    head: [['pz.nod', 0, -60, 60], ['pz.turn', 1, -90, 90], ['pz.tilt', 2, -45, 45]],
    body: [['pz.lean', 0, -45, 60], ['pz.twist', 1, -90, 90], ['pz.tilt', 2, -35, 35]],
    rarm: [['pz.swing', 0, -180, 180], ['pz.side2', 2, -180, 30], ['pz.twist', 1, -180, 180]], larm: [['pz.swing', 0, -180, 180], ['pz.side2', 2, -30, 180], ['pz.twist', 1, -180, 180]],
    rleg: [['pz.swing', 0, -90, 90], ['pz.side2', 2, -60, 20], ['pz.twist', 1, -90, 90]], lleg: [['pz.swing', 0, -90, 90], ['pz.side2', 2, -20, 60], ['pz.twist', 1, -90, 90]],
  };
  const MIRROR = { rarm: 'larm', larm: 'rarm', rleg: 'lleg', lleg: 'rleg' };
  const PRESET_ORDER = ['stand', 'relaxed', 'hero', 'tpose', 'fight', 'walk', 'run', 'wave', 'cheer'];

  // ---------- hình que cho thẻ dáng có sẵn ----------
  function stick(P) {
    const r = (v, a) => { let [x, y, z] = v, c, s, t; if (a[0]) { c = Math.cos(a[0] * Math.PI / 180); s = Math.sin(a[0] * Math.PI / 180); t = y * c - z * s; z = y * s + z * c; y = t; } if (a[1]) { c = Math.cos(a[1] * Math.PI / 180); s = Math.sin(a[1] * Math.PI / 180); t = x * c + z * s; z = -x * s + z * c; x = t; } if (a[2]) { c = Math.cos(a[2] * Math.PI / 180); s = Math.sin(a[2] * Math.PI / 180); t = x * c - y * s; y = x * s + y * c; x = t; } return [x, y, z]; };
    const limb = (x0, y0, len, a) => { const v = r([0, -1, 0], a); return `M${x0} ${y0}L${(x0 + v[0] * len).toFixed(1)} ${(y0 - v[1] * len).toFixed(1)}`; };
    const hx = 24 + (P.head[2] ? -Math.sin(P.head[2] * Math.PI / 180) * 3 : 0);
    return `<svg viewBox="0 0 48 62" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><circle cx="${hx.toFixed(1)}" cy="9" r="5.2" fill="currentColor" stroke="none"/><path d="M24 16V34"/><path d="${limb(24, 17, 15, P.rarm)}"/><path d="${limb(24, 17, 15, P.larm)}"/><path d="${limb(22, 34, 18, P.rleg)}"/><path d="${limb(26, 34, 18, P.lleg)}"/></svg>`;
  }

  // ---------- dựng khung ----------
  let built = false, view = null, avail = null, handTab = 'r', fail = '', gearSig = '';
  function build() {
    if (built) return; built = true;
    page.innerHTML = `
      <div class="pz">
        <section class="pz-view"><canvas id="pz-cv"></canvas>
          <div class="pz-chip" id="pz-chip"></div><div class="pz-note" id="pz-vnote"></div>
          <div class="pz-vt"><span id="pz-vl"></span><button type="button" data-y="0"></button><button type="button" data-y="0.55" class="on"></button><button type="button" data-y="1.5708"></button><button type="button" data-y="3.1416"></button><button type="button" class="pz-rv" id="pz-rv"></button></div></section>
        <div class="pz-col">
          <section class="pz-card"><h3 id="pz-h-pre"></h3><div class="pz-pre" id="pz-pre"></div></section>
          <section class="pz-card pz-grow"><h3 id="pz-h-held"></h3><div class="pz-tabs" id="pz-tabs"><button type="button" data-h="r"></button><button type="button" data-h="l"></button><button type="button" class="pz-x" id="pz-hnone"></button></div><div class="pz-items" id="pz-items"></div><div class="pz-adj" id="pz-adj"><div class="pz-ah"><b id="pz-adjt"></b><button type="button" class="pz-mini" id="pz-adjr"></button></div><div class="pz-ag" id="pz-ag"></div></div></section>
        </div>
        <div class="pz-col">
          <section class="pz-card"><div class="pz-hd"><h3 id="pz-h-limb"></h3><label class="pz-sw"><input type="checkbox" id="pz-mir"><i></i><span id="pz-mt"></span></label><button type="button" class="pz-mini" id="pz-rs"></button></div><div class="pz-limbs" id="pz-limbs"></div></section>
          <section class="pz-card"><h3 id="pz-h-arm"></h3><div class="pz-armor" id="pz-armor"></div></section>
          <section class="pz-card pz-grow"><h3 id="pz-h-sav"></h3><div class="pz-svin"><input type="text" id="pz-nm" maxlength="30" autocomplete="off" spellcheck="false"><button type="button" class="pz-go" id="pz-sv"></button></div><ul class="pz-svl" id="pz-svl"></ul></section>
        </div>
      </div>`;
    // thanh trượt
    const L = $('#pz-limbs');
    for (const part of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) {
      const g = el('div', 'pz-lg'); g.dataset.p = part; const gh = el('div', 'pz-gh'), pr = el('button', 'pz-pr', '↺'); pr.type = 'button'; pr.onclick = () => { const z = GL.PRESETS.stand[part]; GL.setMany([0, 1, 2].map((i) => [part, i, z[i]])); }; gh.append(el('b', ''), pr); g.append(gh); g.pr = pr;
      SLIDERS[part].forEach(([lab, i, lo, hi]) => {
        const row = el('label', 'pz-sl'), name = el('span'), rg = el('input'), num = el('input', 'pz-num');
        rg.type = 'range'; rg.min = lo; rg.max = hi; rg.step = 1; num.type = 'number'; num.min = lo; num.max = hi; num.step = 1; rg.dataset.p = num.dataset.p = part; rg.dataset.i = num.dataset.i = i; name.dataset.k = lab;
        const put = (v) => { v = Math.max(lo, Math.min(hi, Math.round(Number(v) || 0))); const ch = [[part, i, v]]; if (GL.get().mirror && MIRROR[part]) ch.push([MIRROR[part], i, i === 0 ? v : -v]); GL.setMany(ch); };
        rg.oninput = () => put(rg.value); num.onchange = () => put(num.value); row.append(name, rg, num); g.append(row);
      });
      L.append(g);
    }
    const AG = $('#pz-ag');
    for (const [k, lab, lo, hi] of [['rx', 'pz.i.tilt', -180, 180], ['ry', 'pz.i.turn', -180, 180], ['rz', 'pz.i.roll', -180, 180], ['s', 'pz.i.size', 40, 200], ['dz', 'pz.i.fwd', -8, 8], ['dy', 'pz.i.up', -8, 8]]) {
      const row = el('label', 'pz-sl'), name = el('span'), rg = el('input'), num = el('input', 'pz-num'); name.dataset.k = lab;
      rg.type = 'range'; num.type = 'number'; rg.min = num.min = lo; rg.max = num.max = hi; rg.step = num.step = (k === 'dz' || k === 'dy') ? 0.5 : 1; rg.dataset.k = num.dataset.k = k;
      const put = (v) => GL.setHeldT(handTab, k, Number(v) || 0); rg.oninput = () => put(rg.value); num.onchange = () => put(num.value); row.append(name, rg, num); AG.append(row);
    }
    $('#pz-adjr').onclick = () => GL.resetHeldT(handTab);
    $('#pz-mir').onchange = (e) => GL.set({ mirror: e.target.checked });
    $('#pz-rs').onclick = () => { GL.setPose(GL.PRESETS.stand, 'stand'); };
    $$('.pz-vt button[data-y]').forEach((b) => (b.onclick = () => { if (view) { view.setYaw(parseFloat(b.dataset.y)); view.draw(); } $$('.pz-vt button[data-y]').forEach((x) => x.classList.toggle('on', x === b)); }));
    $('#pz-rv').onclick = () => { if (view) { view.focusAt([0, 16, 0, 118]); view.setYaw(0.55); view.draw(); } $$('.pz-vt button[data-y]').forEach((x) => x.classList.toggle('on', x.dataset.y === '0.55')); };
    $$('#pz-tabs [data-h]').forEach((b) => (b.onclick = () => { handTab = b.dataset.h; paintHeld(); }));
    $('#pz-hnone').onclick = () => GL.setHeld(handTab, '');
    $('#pz-sv').onclick = saveCur; $('#pz-nm').addEventListener('keydown', (e) => e.key === 'Enter' && saveCur());
    paintStatic(); paintAll();
  }
  function saveCur() { const n = $('#pz-nm'), v = n.value.trim(); if (!v) { n.classList.add('bad'); setTimeout(() => n.classList.remove('bad'), 700); return; } GL.saveAs(v); n.value = ''; }

  // ---------- chữ theo ngôn ngữ ----------
  function paintStatic() {
    if (!built) return;
    $('#pz-vl').textContent = tr('pz.view');
    $$('.pz-vt button[data-y]').forEach((b, i) => (b.textContent = tr(['pz.front', 'pz.q', 'pz.side', 'pz.back'][i]))); $('#pz-rv').textContent = tr('pz.rv');
    $('#pz-vnote').textContent = tr('pz.drag');
    $('#pz-h-pre').textContent = tr('pz.presets'); $('#pz-h-held').textContent = tr('pz.held'); $('#pz-h-limb').textContent = tr('pz.limbs'); $('#pz-mt').textContent = tr('pz.mirror'); $('#pz-rs').textContent = tr('pz.reset');
    $('#pz-h-arm').textContent = tr('pz.armor'); $('#pz-h-sav').textContent = tr('pz.saved');
    $$('#pz-tabs [data-h]').forEach((b) => (b.textContent = tr(b.dataset.h === 'r' ? 'pz.main' : 'pz.off'))); $('#pz-hnone').textContent = '✕ ' + tr('pz.none');
    $('#pz-nm').placeholder = tr('pz.name'); $('#pz-adjr').textContent = tr('pz.reset'); $$('.pz-pr').forEach((b) => (b.title = tr('pz.partrs'))); $('#pz-sv').textContent = tr('pz.save');
    $$('.pz-lg').forEach((g) => ($('.pz-gh b', g).textContent = tr('pz.' + g.dataset.p)));
    $$('.pz-sl span').forEach((s) => (s.textContent = tr(s.dataset.k)));
  }

  // ---------- giá trị thay đổi ----------
  function paintPose() {
    const st = GL.get(); $('#pz-mir').checked = st.mirror;
    $$('.pz-lg input').forEach((inp) => { const v = st.pose[inp.dataset.p][+inp.dataset.i]; if (document.activeElement !== inp) inp.value = v; });
    $$('#pz-pre button').forEach((b) => b.classList.toggle('on', b.dataset.k === st.preset));
    $('#pz-chip').textContent = ''; paintChip();
  }
  function paintChip() { const c = $('#pz-chip'), st = GL.get(); c.textContent = (st.preset ? tr('pz.p.' + st.preset) : tr('pz.custom')) + (avail ? ' · ' + tr('pz.src', { v: avail.ver }) : ''); }
  function paintPresets() {
    const box = $('#pz-pre'); box.replaceChildren();
    for (const k of PRESET_ORDER) { const b = el('button', 'pz-pc'); b.type = 'button'; b.dataset.k = k; b.innerHTML = `<i>${stick(GL.PRESETS[k])}</i><span></span>`; $('span', b).textContent = tr('pz.p.' + k); b.onclick = () => GL.setPose(GL.PRESETS[k], k); box.append(b); }
  }
  const pretty = (n) => n.replace(/_standby$/, '').replace(/_/g, ' ');
  function paintHeld() {
    const st = GL.get(); $$('#pz-tabs [data-h]').forEach((b) => b.classList.toggle('on', b.dataset.h === handTab));
    const box = $('#pz-items'); box.replaceChildren();
    if (!avail) { box.append(failBox()); return; }
    for (const n of avail.held) {
      const b = el('button', 'pz-it' + (st.held[handTab] === n ? ' on' : '')); b.type = 'button'; b.title = pretty(n); b.dataset.n = n;
      if (icons[n]) { const im = new Image(); im.alt = ''; im.src = icons[n]; b.append(im); } else b.textContent = n[0].toUpperCase();
      b.onclick = () => GL.setHeld(handTab, st.held[handTab] === n ? '' : n); box.append(b);
    }
    for (const b of $$('#pz-tabs [data-h]')) b.classList.toggle('has', !!st.held[b.dataset.h]);
    paintAdj();
  }
  function paintAdj() {
    const st = GL.get(), t = st.ht[handTab], has = !!st.held[handTab], box = $('#pz-adj');
    box.classList.toggle('off', !has); $('#pz-adjt').textContent = tr('pz.adj') + ' · ' + tr(handTab === 'r' ? 'pz.main' : 'pz.off'); box.title = has ? '' : tr('pz.pick');
    $$('#pz-ag input').forEach((i) => { if (document.activeElement !== i) i.value = t[i.dataset.k]; });
  }
  function failBox() { const d = el('div', 'pz-fail'); d.append(el('p', '', tr('pz.nojar'))); const r = el('button', 'pz-go', tr('pz.retry')); r.type = 'button'; r.onclick = () => load(true); d.append(r); return d; }
  function paintArmor() {
    const box = $('#pz-armor'); box.replaceChildren(); const st = GL.get();
    if (!avail) { box.append(failBox()); return; }
    const mats = GL.ARMOR_MATS.filter((m) => avail.armor[m]);
    const row = (label, piece) => {
      const r = el('div', 'pz-ar'); r.append(el('span', '', label));
      const bs = el('div', 'pz-ab'); const none = el('button', 'pz-am pz-none', '✕'); none.type = 'button'; none.title = tr('pz.none');
      const cur = piece ? st.armor[piece] : (GL.PIECES.every((p) => st.armor[p] === st.armor.chest) ? st.armor.chest : '__mix');
      none.classList.toggle('on', cur === ''); none.onclick = () => GL.PIECES.filter((p) => !piece || p === piece).forEach((p) => GL.setArmor(p, ''));
      bs.append(none);
      for (const m of mats) { const b = el('button', 'pz-am'); b.type = 'button'; b.title = tr('pz.m.' + m); const n = m + '_' + GL.PIECE_ITEM[piece || 'chest']; if (icons[n]) { const im = new Image(); im.alt = ''; im.src = icons[n]; b.append(im); } else b.textContent = m[0].toUpperCase(); b.classList.toggle('on', cur === m); b.onclick = () => GL.PIECES.filter((p) => !piece || p === piece).forEach((p) => GL.setArmor(p, m)); bs.append(b); }
      r.append(bs); box.append(r);
    };
    row(tr('pz.all'), ''); row(tr('pz.helmet'), 'head'); row(tr('pz.chest'), 'chest'); row(tr('pz.legs'), 'legs'); row(tr('pz.feet'), 'feet');
    box.append(el('p', 'pz-fn', tr('pz.note')));
  }
  function paintSaved() {
    const ul = $('#pz-svl'); ul.replaceChildren(); const list = GL.saved();
    if (!list.length) { ul.append(el('li', 'pz-empty', tr('pz.nosaved'))); return; }
    for (const it of list) {
      const li = el('li'), ic = el('i'); ic.innerHTML = stick(it.pose); const nm = el('b', '', it.name), ap = el('button', 'pz-mini', tr('pz.apply')), dl = el('button', 'pz-mini pz-del', '✕');
      ap.type = dl.type = 'button'; dl.title = tr('pz.del'); ap.onclick = () => GL.setPose(it.pose, ''); dl.onclick = () => GL.remove(it.name); li.append(ic, nm, ap, dl); ul.append(li);
    }
  }
  function paintAll() { if (!built) return; paintPresets(); paintPose(); paintHeld(); paintArmor(); paintSaved(); }

  // ---------- texture từ Minecraft + khung 3D ----------
  let icons = {};
  async function load(force) {
    try {
      avail = await GL.available();
      const names = [...avail.held]; for (const m of GL.ARMOR_MATS) for (const p of Object.values(GL.PIECE_ITEM)) names.push(m + '_' + p);
      icons = await GL.icons(names); fail = '';
    } catch (e) { avail = null; icons = {}; fail = String((e && e.message) || e); }
    paintHeld(); paintArmor(); paintChip(); if (view) GL.sync(view);
  }
  function ensureView() {
    if (view || !window.Cosm3D) return;
    try { view = Cosm3D.View($('#pz-cv'), { spin: false, idle: true, bg: [0, 0, 0, 0], noPed: true, pose: true, yaw: 0.55, pitch: 0.05 }); view.focusAt([0, 16, 0, 118]); view.start(); GL.sync(view); } catch { view = null; }
  }
  window.addEventListener('glory-look', () => {
    if (!built) return; paintPose(); paintSaved();
    const st = GL.get(), sig = JSON.stringify([st.armor, st.held]);
    if (view) { if (sig !== gearSig) { gearSig = sig; GL.sync(view); } else { view.setPose(st.pose); if (view.setHeldT) view.setHeldT(st.ht); } }
    paintArmor(); paintHeld(); paintAdj();
  });
  if (typeof langHooks !== 'undefined') langHooks.push(() => { paintStatic(); paintAll(); });
  try { I18N.apply(document.querySelector('#subnav')); } catch {}
  window.poseOpen = () => { build(); gearSig = JSON.stringify([GL.get().armor, GL.get().held]); ensureView(); if (view) { view.start(); GL.sync(view); } load(); paintAll(); };
  new MutationObserver(() => { if (page.hidden && view) view.stop(); }).observe(page, { attributes: true, attributeFilter: ['hidden'] });
})();
