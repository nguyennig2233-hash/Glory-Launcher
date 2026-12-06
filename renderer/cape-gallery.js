// Thư viện Cape: xem / tìm / tải cape cộng đồng, tự vẽ cape ngay trong launcher, đăng lên thư viện, xem thử cape + elytra
(() => {
  'use strict';
  const page = $('#page-capes'); if (!page) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (txt, cls, fn) => { const b = el('button', cls, txt); b.type = 'button'; if (fn) b.onclick = fn; return b; };
  const acc = () => (S.accounts || []).find((a) => a.id === S.selected);
  const err = (e) => String((e && e.message) || e).replace(/^Error invoking remote method '.*?': (Error: )?/, '');
  let SO = null, tab = 'browse', msgT = 0;
  const say = (t, bad) => { const m = $('#cg-msg'); m.textContent = t || ''; m.className = 'cg-msg' + (bad ? ' bad' : ''); clearTimeout(msgT); if (t) msgT = setTimeout(() => (m.textContent = ''), 6000); };
  const canOnline = () => !!(SO && SO.connected && SO.me);

  // ---------- Vẽ cape / elytra từ một ảnh texture (64x32 hoặc 128x64) ----------
  const kOf = (src) => Math.max(1, Math.round((src.naturalWidth || src.width) / 64));
  function drawCape(cv, src) {
    const g = cv.getContext('2d'), k = kOf(src); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
    g.drawImage(src, k, k, 10 * k, 16 * k, 0, 0, cv.width, cv.height);
  }
  function drawWing(cv, src, flip) {
    const g = cv.getContext('2d'), k = kOf(src); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
    if (flip) { g.translate(cv.width, 0); g.scale(-1, 1); }
    g.drawImage(src, 36 * k, 2 * k, 10 * k, 20 * k, 0, 0, cv.width, cv.height);
  }
  // Khung trưng bày 3D nhẹ nhàng đung đưa: cape ở giữa-trái, hai cánh elytra ở bên phải
  function Showcase(scale = 1) {
    const root = el('div', 'cs'), stage = el('div', 'cs-stage');
    const mk = (w, h, label) => { const c = el('canvas'); c.width = w; c.height = h; const item = el('div', 'cs-item'); item.append(c); const box = el('div', 'cs-box'); box.append(item, el('span', 'cs-l', label)); return { c, box, item }; };
    const cape = mk(10 * 12 * scale, 16 * 12 * scale, tr('cg.cape')), wl = mk(10 * 8 * scale, 20 * 8 * scale, ''), wr = mk(10 * 8 * scale, 20 * 8 * scale, '');
    cape.item.classList.add('cs-cape'); wl.item.classList.add('cs-wl'); wr.item.classList.add('cs-wr');
    const ely = el('div', 'cs-box cs-ely'); const pair = el('div', 'cs-pair'); pair.append(wl.item, wr.item); ely.append(pair, el('span', 'cs-l', tr('cg.elytra')));
    stage.append(cape.box, ely); root.append(stage);
    return { el: root, set(src) { drawCape(cape.c, src); drawWing(wl.c, src, false); drawWing(wr.c, src, true); }, relabel() { cape.box.querySelector('.cs-l').textContent = tr('cg.cape'); ely.querySelector('.cs-l').textContent = tr('cg.elytra'); } };
  }
  const loadImg = (uri) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = uri; });
  async function thumb(uri) {                                          // ảnh nhỏ: cape + một cánh elytra cạnh nhau
    const box = el('div', 'cg-thumb'); const a = el('canvas'), b = el('canvas'); a.width = 60; a.height = 96; b.width = 40; b.height = 80; box.append(a, b);
    try { const im = await loadImg(uri); drawCape(a, im); drawWing(b, im, false); } catch {}
    return box;
  }

  // ---------- Khung tab ----------
  const bg = el('div', 'mx-bg'); bg.setAttribute('aria-hidden', 'true'); bg.append(el('i', 'mx-blob b1'), el('i', 'mx-blob b2'), el('i', 'mx-blob b3'));
  const cubes = el('div', 'mx-cubes'); for (let i = 0; i < 12; i++) { const c = el('i'); c.style.cssText = `--l:${Math.round(Math.random() * 96)}%;--s:${8 + Math.round(Math.random() * 16)}px;--d:${14 + Math.round(Math.random() * 16)}s;--dl:-${Math.round(Math.random() * 24)}s`; cubes.append(c); } bg.append(cubes);
  const head = el('div', 'card mx-hero cg-head'), hl = el('div', 'mx-hero-l'); const h2 = el('h2'), hint = el('p', 'mx-sub'); hl.append(h2, hint);
  const back = btn('', 'ghost', () => go('skins')); head.append(el('i', 'mx-sweep'), hl, back);
  const tabs = el('div', 'seg cg-tabs'); const tb = {};
  ['browse', 'fav', 'create', 'mine'].forEach((k) => { tb[k] = btn('', k === tab ? 'on' : '', () => setTab(k)); tabs.append(tb[k]); });
  const note = el('p', 'cg-note'), msg = el('p', 'cg-msg'); msg.id = 'cg-msg'; msg.setAttribute('aria-live', 'polite');
  const pBrowse = el('div', 'cg-pane'), pFav = el('div', 'cg-pane'), pCreate = el('div', 'cg-pane'), pMine = el('div', 'cg-pane');
  page.append(bg, head, tabs, note, msg, pBrowse, pFav, pCreate, pMine);

  // ---------- Like / Favourite / Report ----------
  const ico = { like: '♥', fav: '★', dl: '⬇', rep: '⚑' };
  const kfmt = (n) => { n = +n || 0; return n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n); };
  const staff = () => !!(SO && SO.me && SO.me.lvl >= 2);
  const REASONS = ['inappropriate', 'stolen', 'offensive', 'other'];
  async function react(c, kind) {
    const r = await (kind === 'like' ? glory.capesLike(c.id) : glory.capesFav(c.id));
    c.likes = r.likes; c.favs = r.favs; c.liked = r.liked; c.faved = r.faved; if (c._sync) c._sync.forEach((f) => f()); return r;
  }
  function statBtn(c, kind, onErr, after) {                          // nút ♥ / ★ kèm số, bấm để bật tắt
    const b = el('button', 'cg-st st-' + kind); b.type = 'button';
    const paint = () => { const on = kind === 'like' ? c.liked : c.faved; b.classList.toggle('on', !!on); b.textContent = ico[kind] + ' ' + kfmt(kind === 'like' ? c.likes : c.favs); b.title = tr(on ? 'cg.un.' + kind : 'cg.do.' + kind); b.setAttribute('aria-pressed', String(!!on)); };
    (c._sync ||= new Set()).add(paint); paint();
    if (kind === 'like' && c.mine) { b.disabled = true; b.title = tr('cg.ownLike'); }
    b.onclick = async (e) => { e.stopPropagation(); b.disabled = true; try { await react(c, kind); after && after(); } catch (x) { onErr(err(x)); } finally { if (!(kind === 'like' && c.mine)) b.disabled = false; } };
    return { el: b, off: () => c._sync && c._sync.delete(paint) };
  }
  // Cape nổi tiếng: favourite lưu ngay trên máy này (không cần mạng)
  const FF = {
    get() { try { return JSON.parse(localStorage.getItem('glory.cg.ff') || '[]'); } catch { return []; } },
    has(id) { return this.get().includes(id); },
    toggle(id) { const a = this.get(), i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else a.push(id); try { localStorage.setItem('glory.cg.ff', JSON.stringify(a)); } catch {} return i < 0; },
  };

  // ---------- Duyệt / Yêu thích / Của tôi ----------
  const SORTS = [['new', 'cg.s.new'], ['likes', 'cg.s.likes'], ['favs', 'cg.s.favs'], ['dl', 'cg.s.dl'], ['rep', 'cg.s.rep']];
  function Grid(opts) {
    const box = el('div'), bar = el('div', 'cg-bar'), chips = el('div', 'cg-chips'); let q = el('input'), cnt = el('span', 'mute'), sortV = 'new'; const chipB = {};
    q.type = 'search'; q.maxLength = 24; q.autocomplete = 'off';
    SORTS.forEach(([v, key]) => { const b = btn('', v === sortV ? 'on' : '', () => { sortV = v; Object.entries(chipB).forEach(([k2, x]) => x.classList.toggle('on', k2 === v)); load(true); }); b.dataset.k = key; b.dataset.v = v; chipB[v] = b; chips.append(b); });
    if (!opts.mine) bar.append(q, chips); bar.append(cnt);
    const grid = el('div', 'cg-grid'), empty = el('p', 'hint'), more = btn('', 'ghost cg-more');
    box.append(bar, grid, empty, more);
    let list = [], total = 0, loading = false, seq = 0, timer = 0;
    const say2 = (t) => say(t, true);
    async function load(reset) {
      if (loading && !reset) return; const my = ++seq; loading = true;
      if (reset) { list = []; grid.replaceChildren(); empty.textContent = tr('cg.loading'); empty.hidden = false; more.hidden = true; }
      try {
        const r = await glory.capesList({ q: q.value.trim(), sort: sortV, offset: list.length, mine: !!opts.mine, fav: !!opts.fav });
        if (my !== seq) return;
        total = r.total; const add = r.capes || []; const base = list.length; list = list.concat(add);
        for (let i = 0; i < add.length; i++) grid.append(await card(add[i], base + i));
        cnt.textContent = tr('cg.n', { n: total }); empty.hidden = list.length > 0; empty.textContent = tr(opts.mine ? 'cg.emptyMine' : opts.fav ? 'cg.emptyFav' : 'cg.empty'); more.hidden = list.length >= total;
      } catch (e) { if (my !== seq) return; empty.hidden = false; empty.textContent = err(e); more.hidden = true; }
      finally { if (my === seq) loading = false; }
    }
    async function card(c, idx) {
      const b = el('div', 'cg-card'); b.tabIndex = 0; b.setAttribute('role', 'button');
      b.append(await thumb(c.img));
      const info = el('div', 'cg-info'); info.append(el('b', '', c.name), el('span', 'cg-by', tr('cg.by', { n: c.by })));
      if (c.desc) info.append(el('span', 'cg-desc', c.desc));
      const row = el('div', 'cg-stats'), lk = statBtn(c, 'like', say2), fv = statBtn(c, 'fav', say2, () => {
        if (opts.fav && !c.faved) { b.remove(); list = list.filter((x) => x !== c); total = Math.max(0, total - 1); cnt.textContent = tr('cg.n', { n: total }); empty.hidden = list.length > 0; empty.textContent = tr('cg.emptyFav'); }
      });
      row.append(lk.el, fv.el, el('span', 'cg-st st-dl', ico.dl + ' ' + kfmt(c.dl))); info.append(row);
      if (staff() && c.rep) info.append(el('span', 'cg-repbadge', ico.rep + ' ' + tr('cg.nrep', { n: c.rep })));
      b.append(info); if (c.w >= 128) b.append(el('i', 'cg-hd', 'HD'));
      const val = { likes: c.likes, favs: c.favs, dl: c.dl, rep: c.rep || 0 }[sortV];
      if (!opts.mine && sortV !== 'new' && idx < 3 && val > 0) b.append(el('i', 'cg-rank r' + idx, '#' + (idx + 1)));
      b.onclick = () => openModal(c, () => load(true)); b.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === b) { e.preventDefault(); b.click(); } };
      return b;
    }
    q.oninput = () => { if (opts.onQuery) opts.onQuery(q.value.trim().toLowerCase()); clearTimeout(timer); timer = setTimeout(() => load(true), 300); };
    more.onclick = () => load(false);
    return { el: box, load, relabel() {
      q.placeholder = tr('cg.search'); more.textContent = tr('cg.more'); cnt.textContent = tr('cg.n', { n: total });
      chips.querySelectorAll('button').forEach((b) => { b.textContent = (b.dataset.v === 'rep' ? ico.rep + ' ' : b.dataset.v === 'likes' ? ico.like + ' ' : b.dataset.v === 'favs' ? ico.fav + ' ' : b.dataset.v === 'dl' ? ico.dl + ' ' : '') + tr(b.dataset.k); b.hidden = b.dataset.v === 'rep' && !staff(); });
    } };
  }
  // ---------- Cape nổi tiếng (có sẵn trong launcher, không cần mạng / đăng nhập) ----------
  function makeFeat(favOnly, onToggle) {
    const box = el('div', 'cg-feat'), h = el('h3', 'cg-sec'), sub = el('p', 'hint'), grid = el('div', 'cg-grid cg-featgrid');
    const L = () => (I18N.getLang && I18N.getLang()) || 'en', pick = (o) => (o && (o[L()] || o.en)) || '';
    const list = () => (window.FAMOUS_CAPES || []).map((f) => ({ feat: true, id: 'f:' + f.id, name: f.name, year: f.year, tag: f.tag, img: f.img, w: f.w, desc: pick(f.desc), how: pick(f.how) }));
    let filter = '';
    async function paint() {
      grid.replaceChildren();
      const items = list().filter((c) => (!favOnly || FF.has(c.id)) && (!filter || (c.name + ' ' + c.year + ' ' + c.desc).toLowerCase().includes(filter)));
      for (const c of items) {
        const b = el('div', 'cg-card cg-fcard'); b.tabIndex = 0; b.setAttribute('role', 'button'); b.append(await thumb(c.img));
        const info = el('div', 'cg-info'); info.append(el('b', '', c.name), el('span', 'cg-meta', c.year + ' · ' + tr('cg.tag.' + c.tag)), el('span', 'cg-desc', c.desc));
        const row = el('div', 'cg-stats'), st = el('button', 'cg-st st-fav'); st.type = 'button';
        const pt = () => { const on = FF.has(c.id); st.classList.toggle('on', on); st.textContent = ico.fav + ' ' + tr(on ? 'cg.saved1' : 'cg.save1'); st.setAttribute('aria-pressed', String(on)); }; pt();
        st.onclick = (e) => { e.stopPropagation(); FF.toggle(c.id); pt(); if (favOnly) { b.remove(); box.hidden = !grid.children.length; } if (onToggle) onToggle(); };
        row.append(st); info.append(row); b.append(info);
        b.append(el('i', 'cg-tag t-' + c.tag, tr('cg.tag.' + c.tag))); b.onclick = () => openModal(c); b.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === b) { e.preventDefault(); b.click(); } }; grid.append(b);
      }
      box.hidden = !list().length || (favOnly ? !items.length && !FF.get().length : !!filter && !items.length) || (favOnly && !items.length);
    }
    box.append(h, sub, grid);
    return { el: box, paint, filter(v) { filter = v; paint(); }, relabel() { h.textContent = tr(favOnly ? 'cg.feat.fav' : 'cg.feat'); sub.textContent = tr(favOnly ? 'cg.feat.favhint' : 'cg.feat.hint'); paint(); } };
  }
  let FeatFav = null; const Feat = makeFeat(false, () => FeatFav && FeatFav.paint()); FeatFav = makeFeat(true, () => Feat.paint());
  const gBrowse = Grid({ onQuery: (v) => Feat.filter(v) }), gFav = Grid({ fav: true, onQuery: (v) => FeatFav.filter(v) }), gMine = Grid({ mine: true });
  const comH = el('h3', 'cg-sec'), favH = el('h3', 'cg-sec');
  pBrowse.append(Feat.el, comH, gBrowse.el); pFav.append(FeatFav.el, favH, gFav.el); pMine.append(gMine.el);

  // ---------- Cửa sổ xem thử ----------
  const modal = el('div', 'cg-modal'); modal.hidden = true; let mOff = [];
  function openModal(c, after) {
    modal.replaceChildren(); const dlg = el('div', 'cg-dlg'); dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
    const sc = Showcase(1.1); dlg.append(sc.el);
    const side = el('div', 'cg-dside');
    const m2 = el('p', 'cg-msg'); m2.setAttribute('aria-live', 'polite'); const bad = (t) => { m2.textContent = t; m2.className = 'cg-msg bad'; };
    side.append(el('h3', '', c.name));
    if (c.feat) side.append((() => { const m = el('p', 'cg-meta'); m.append(el('i', 'cg-tag t-' + c.tag, tr('cg.tag.' + c.tag)), el('span', '', String(c.year))); return m; })());
    else side.append(el('p', 'cg-by', tr('cg.by', { n: c.by })));
    // số liệu + like / favourite
    const stats = el('div', 'cg-stats big');
    if (c.feat) {
      const st = el('button', 'cg-st st-fav'); st.type = 'button';
      const pt = () => { const on = FF.has(c.id); st.classList.toggle('on', on); st.textContent = ico.fav + ' ' + tr(on ? 'cg.saved1' : 'cg.save1'); }; pt();
      st.onclick = () => { FF.toggle(c.id); pt(); FeatFav.paint(); }; stats.append(st);
    } else {
      const lk = statBtn(c, 'like', bad), fv = statBtn(c, 'fav', bad, () => { m2.textContent = ''; }); mOff = [lk.off, fv.off];
      const dl = el('span', 'cg-st st-dl', ico.dl + ' ' + tr('cg.dl', { n: kfmt(c.dl) })); stats.append(lk.el, fv.el, dl);
      if (staff() && c.rep) stats.append(el('span', 'cg-repbadge', ico.rep + ' ' + tr('cg.nrep', { n: c.rep })));
    }
    side.append(stats);
    if (c.desc) side.append(el('p', 'cg-desc full', c.desc));
    if (c.how) side.append(el('h5', 'cg-how-h', tr('cg.how')), el('p', 'cg-how', c.how));
    if (c.feat) side.append(el('p', 'cg-fnote', tr('cg.feat.note')));
    const use = btn(tr('cg.use'), 'solid', async () => {
      const a = acc(); if (!a) { bad(tr('cg.needAcc')); return; }
      use.disabled = true; try { if (c.feat) await glory.capeApplyLocal(a.id, c.img.split(',')[1], c.name); else { await glory.capeApply(a.id, c.id); c.dl++; if (c._sync) c._sync.forEach((f) => f()); } if (window.capeRecent) window.capeRecent(c.name, c.img.split(',')[1]); m2.textContent = tr('cg.using'); m2.className = 'cg-msg ok'; } catch (e) { bad(err(e)); } finally { use.disabled = false; }
    });
    const act = el('div', 'cg-acts'); act.append(use);
    act.append(btn(tr('cg.dlpng'), 'ghost', () => { const l = document.createElement('a'); l.download = c.name.replace(/[^\w.-]+/g, '_') + '.png'; l.href = c.img; l.click(); }));
    if (!c.feat && (c.mine || staff())) act.append(btn(tr('cg.delete'), 'ghost danger', async () => {
      if (!confirm(tr('cg.delAsk', { n: c.name }))) return;
      try { await glory.capesDelete(c.id); close(); say(tr('cg.deleted')); after && after(); } catch (e) { bad(err(e)); }
    }));
    let rp = null;
    if (!c.feat && !c.mine) {                                         // báo cáo cape
      rp = el('div', 'cg-report'); rp.hidden = true; const sel = el('select'); REASONS.forEach((r) => { const o = el('option', '', tr('cg.why.' + r)); o.value = r; sel.append(o); });
      const send = btn(tr('cg.rep.send'), 'ghost danger', async () => {
        send.disabled = true; try { await glory.capesReport(c.id, sel.value); c.reported = true; rb.disabled = true; rb.textContent = ico.rep + ' ' + tr('cg.reported'); rp.hidden = true; m2.textContent = tr('cg.rep.ok'); m2.className = 'cg-msg ok'; } catch (e) { bad(err(e)); send.disabled = false; }
      });
      rp.append(el('p', 'hint', tr('cg.rep.hint')), sel, send);
      var rb = btn(ico.rep + ' ' + tr(c.reported ? 'cg.reported' : 'cg.report'), 'ghost cg-rbtn', () => { rp.hidden = !rp.hidden; }); if (c.reported) rb.disabled = true;
      act.append(rb);
    }
    act.append(btn(tr('cg.close'), 'ghost', close)); side.append(act); if (rp) side.append(rp); side.append(m2); dlg.append(side); modal.append(dlg); modal.hidden = false; document.addEventListener('keydown', esc);
    loadImg(c.img).then((im) => sc.set(im)).catch(() => {}); setTimeout(() => use.focus(), 30);
  }
  const close = () => { modal.hidden = true; modal.replaceChildren(); mOff.forEach((f) => f()); mOff = []; document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  modal.onclick = (e) => { if (e.target === modal) close(); };
  document.body.append(modal);

  // ---------- Trình vẽ cape ----------
  const Ed = (() => {
    let W = 64, H = 32, tool = 'pen', color = '#ffbe2e', brush = 1, sym = true, guides = true, drawing = false, last = null, stroke = null, pkLab = null;
    const tex = document.createElement('canvas'), tg = tex.getContext('2d', { willReadFrequently: true }); tex.width = W; tex.height = H;
    const view = el('canvas', 'cg-ed'), vg = view.getContext('2d'), over = el('canvas', 'cg-ov'), og = over.getContext('2d');
    const wrap = el('div', 'cg-edwrap'); wrap.append(view, over);
    const undo = [], redo = []; const pv = Showcase(1);
    const PAL = ['#ffffff', '#c9c9d1', '#6b6b75', '#1b1b1f', '#ff4d4d', '#ff8a3d', '#ffbe2e', '#ffe96b', '#3ddc84', '#1f9d55', '#4aedd9', '#4aa3ff', '#2a5bd7', '#b57bff', '#7a3df0', '#ff7ac6'];
    const k = () => W / 64, cell = () => view.width / W;
    function size(w) { W = w; H = w / 2; tex.width = W; tex.height = H; view.width = over.width = 768; view.height = over.height = 384; }
    // Khuôn cape + elytra chuẩn của Minecraft (kênh alpha của texture elytra.png chuẩn 64x32): chỗ nào có pixel thì tô trắng, chỗ trống để trong suốt
    const ELY_MASK = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAAAiElEQVR42u2YQQ6AIAwEt4b/f7meOBrBUAoycza2HbaJaJLk7q6BmJm1PvtWu+ddn3odPXxv47V+9KBPFCVTB89KwqVNiErqMgJaTjhCwjYJiAIBuzU8eg1IAAIQsM6u9n49kgAEIAABvxMw+1pcogpG3d5YgRMEzFwDErBqY1n/CAEAAADgFG573ywzWrA8uQAAAABJRU5ErkJggg==';
    let elyImg = new Image(), maskC = null;
    elyImg.onload = () => { maskC = null; if (!undo.length && !LAY.length) { base(); redraw(); } }; elyImg.src = ELY_MASK;
    const maskFor = () => { if (!elyImg.complete || !elyImg.naturalWidth) return null; if (!maskC || maskC.width !== W) { maskC = document.createElement('canvas'); maskC.width = W; maskC.height = H; const g = maskC.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(elyImg, 0, 0, W, H); } return maskC; };
    function base() {
      tg.clearRect(0, 0, W, H); const m = maskFor(); if (m) tg.drawImage(m, 0, 0);
    }
    const loadMask = () => {};
    // ---- lớp ảnh (không phá nền: gộp vào khi xem / lưu / đăng) ----
    const outC = document.createElement('canvas'), outG = outC.getContext('2d', { willReadFrequently: true });
    let layT = null; const LAY = []; let selL = null, elyAuto = true, lid = 1;
    const faceR = () => { const K = k(); return [0, 0, 12 * K, 17 * K]; };   // mặt ngoài + 3 viền (trên, trái, phải) để ảnh phủ kín
    const coverK = (l) => { const [, , fw, fh] = faceR(); return Math.max(fw / l.c.width, fh / l.c.height); };
    function shrink(src, dw, dh) {                                 // thu nhỏ từng bước 1/2 để ảnh 4K vẫn mịn khi xuống cỡ cape
      let c = src, w = src.width, h = src.height;
      while (w / 2 >= dw && h / 2 >= dh) { const n = document.createElement('canvas'); w = Math.max(1, Math.floor(w / 2)); h = Math.max(1, Math.floor(h / 2)); n.width = w; n.height = h; const g = n.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); c = n; }
      return c;
    }
    const layRect = (l) => { const [fx, fy, fw, fh] = faceR(), sc = coverK(l) * l.s / 100, w = l.c.width * sc, h = l.c.height * sc; return [fx + l.cx * fw - w / 2, fy + l.cy * fh - h / 2, w, h]; };
    function compose() {
      if (outC.width !== W || outC.height !== H) { outC.width = W; outC.height = H; }
      outG.clearRect(0, 0, W, H); outG.drawImage(tex, 0, 0);
      const vis = LAY.filter((l) => l.vis);
      if (vis.length) {                                          // ảnh phủ cả mặt cape lẫn 4 viền xung quanh, cắt theo khuôn chuẩn
        if (!layT || layT.width !== W || layT.height !== H) { layT = document.createElement('canvas'); layT.width = W; layT.height = H; }
        const t = layT.getContext('2d'); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, W, H); t.imageSmoothingEnabled = true; t.imageSmoothingQuality = 'high';
        for (const l of vis) { const [x, y, w, h] = layRect(l); t.globalAlpha = l.op / 100; t.drawImage(shrink(l.c, Math.ceil(w), Math.ceil(h)), x, y, w, h); }
        t.globalAlpha = 1; const m = maskFor(); const K = k();
        if (m) { t.globalCompositeOperation = 'destination-in'; t.drawImage(m, 0, 0); }
        outG.drawImage(layT, 0, 0, 12 * K, 17 * K, 0, 0, 12 * K, 17 * K);
        if (elyAuto) autoElytra(outG);
      }
      return outC;
    }
    function snap() { return tg.getImageData(0, 0, W, H); }
    function push() { undo.push(snap()); if (undo.length > 60) undo.shift(); redo.length = 0; }
    function render() {
      vg.imageSmoothingEnabled = false; vg.clearRect(0, 0, view.width, view.height);
      const c = cell(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { vg.fillStyle = (x + y) % 2 ? '#26262c' : '#1d1d22'; vg.fillRect(x * c, y * c, c, c); }
      const comp = compose(); vg.drawImage(comp, 0, 0, view.width, view.height);
      og.clearRect(0, 0, over.width, over.height);
      if (guides) {
        const K = k(), G = [[1, 1, 10, 16, 'cg.g.cape', '#ffbe2e'], [12, 1, 10, 16, 'cg.g.inner', '#7a7a85'], [36, 2, 10, 20, 'cg.g.wing', '#4aedd9']];
        og.lineWidth = 2; og.font = '700 11px system-ui,sans-serif'; og.textBaseline = 'top';
        G.forEach(([x, y, w, h, key, col]) => { og.strokeStyle = col; og.strokeRect(x * K * c + 1, y * K * c + 1, w * K * c - 2, h * K * c - 2); og.fillStyle = col; og.fillText(tr(key), x * K * c + 4, (y + h) * K * c + 4 > over.height - 14 ? y * K * c + 4 : (y + h) * K * c + 4); });
      }
      if (tool === 'move' && selL) { const l = LAY.find((x) => x.id === selL); if (l) { const [x, y, w, h] = layRect(l); og.save(); og.setLineDash([6, 4]); og.lineWidth = 2; og.strokeStyle = '#ffffff'; og.strokeRect(x * c, y * c, w * c, h * c); og.restore(); } }
      pv.set(comp);
    }
    let raf = 0; const redraw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
    const hex2 = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    function put(x, y, erase) {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      if (erase) tg.clearRect(x, y, 1, 1); else { tg.fillStyle = color; tg.clearRect(x, y, 1, 1); tg.fillRect(x, y, 1, 1); }
    }
    function mirrorOf(x, y) {                                      // điểm đối xứng trong vùng cape / cánh chứa điểm đó
      const K = k(); for (const [rx, ry, rw, rh] of [[1, 1, 10, 16], [12, 1, 10, 16], [36, 2, 10, 20], [24, 2, 10, 20]]) {
        if (x >= rx * K && x < (rx + rw) * K && y >= ry * K && y < (ry + rh) * K) return [rx * K + (rw * K - 1) - (x - rx * K), y];
      } return null;
    }
    function stamp(x, y, erase) {
      for (let dy = 0; dy < brush; dy++) for (let dx = 0; dx < brush; dx++) { put(x + dx, y + dy, erase); if (sym) { const m = mirrorOf(x + dx, y + dy); if (m) put(m[0], m[1], erase); } }
    }
    function line(a, b, erase) {
      let [x0, y0] = a; const [x1, y1] = b, dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (;;) { stamp(x0, y0, erase); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    }
    function fill(x, y) {
      const img = tg.getImageData(0, 0, W, H), d = img.data, i0 = (y * W + x) * 4, t = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]], c = [...hex2(color), 255];
      if (t.every((v, i) => v === c[i])) return;
      const same = (i) => d[i] === t[0] && d[i + 1] === t[1] && d[i + 2] === t[2] && d[i + 3] === t[3], st = [[x, y]];
      while (st.length) { const [px, py] = st.pop(); if (px < 0 || py < 0 || px >= W || py >= H) continue; const i = (py * W + px) * 4; if (!same(i)) continue; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; st.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]); }
      tg.putImageData(img, 0, 0);
    }
    function setColor(h) { color = h; colorIn.value = h; if (pkLab) pkLab.syncColor(); }
    function selectTool(id) { tool = id; redraw(); Object.entries(toolBtns).forEach(([k2, x]) => x.classList.toggle('on', k2 === id)); if (pkLab) pkLab.sync(id); }
    const regs = () => { const K = k(); return [[1, 1, 10, 16], [12, 1, 10, 16], [36, 2, 10, 20], [24, 2, 10, 20]].map((r) => r.map((v) => v * K)); };
    const newStroke = () => new PK.Stroke({ tool, ctx: tg, W, H, color, color2: PK.color2, size: brush, stamp: PK.stamp, regions: regs(), keepAlpha: true, mirror: sym ? (x, y) => { const m = mirrorOf(x, y); return m ? [m] : null; } : null });
    // --- thao tác nhanh riêng cho cape ---
    const WHS = [9, 11, 13, 15, 17, 18, 19, 20, 20, 20].map((v, c) => (c < 6 && c % 2 === 0 ? v - 1 : v));
    function cutWingsNow(g = tg) { const K = k(), m = maskFor(); if (m) { const rx = 22 * K, rw = 24 * K, rh = 22 * K, t = document.createElement('canvas'); t.width = rw; t.height = rh; const q = t.getContext('2d'); q.drawImage(g.canvas, rx, 0, rw, rh, 0, 0, rw, rh); q.globalCompositeOperation = 'destination-in'; q.drawImage(m, rx, 0, rw, rh, 0, 0, rw, rh); g.clearRect(rx, 0, rw, rh); g.drawImage(t, rx, 0); return; } for (let c = 0; c < 10; c++) { const cut = 20 - WHS[c]; if (cut > 0) { g.clearRect((36 + c) * K, (2 + WHS[c]) * K, K, cut * K); g.clearRect((24 + 9 - c) * K, (2 + WHS[c]) * K, K, cut * K); } } }
    function autoElytra(g = tg) {                                        // lấy hình cape làm cánh elytra: mặt ngoài -> cánh ngoài, mặt trong -> cánh trong (lật), rồi cắt theo hình cánh
      const K = k(), o = g.getImageData(K, K, 10 * K, 16 * K), inn = g.getImageData(12 * K, K, 10 * K, 16 * K);
      const mk = (src, flip) => { const out = g.createImageData(10 * K, 20 * K); for (let y = 0; y < 20 * K; y++) { const sy = Math.min(y, 16 * K - 1); for (let x = 0; x < 10 * K; x++) { const sx = flip ? 10 * K - 1 - x : x; for (let c = 0; c < 4; c++) out.data[(y * 10 * K + x) * 4 + c] = src.data[(sy * 10 * K + sx) * 4 + c]; } } return out; };
      g.clearRect(36 * K, 2 * K, 10 * K, 20 * K); g.clearRect(24 * K, 2 * K, 10 * K, 20 * K); g.putImageData(mk(o, false), 36 * K, 2 * K); g.putImageData(mk(inn, true), 24 * K, 2 * K); cutWingsNow(g);
    }
    function borderNow() { const K = k(); tg.fillStyle = color; [[1, 1, 10, 1], [1, 16, 10, 1], [1, 1, 1, 16], [10, 1, 1, 16]].forEach(([x, y, w, h]) => tg.fillRect(x * K, y * K, w * K, h * K)); }
    async function photoToFront(f) {                               // ảnh bất kỳ -> mặt ngoài cape (lấp đầy, thu nhỏ 2 bước cho mịn) -> tự làm elytra
      const bmp = await createImageBitmap(f), K = k(), pw = 10 * K, ph = 16 * K, mid = document.createElement('canvas'); mid.width = pw * 4; mid.height = ph * 4;
      const mg = mid.getContext('2d'); mg.imageSmoothingEnabled = true; mg.imageSmoothingQuality = 'high'; const s = Math.max(mid.width / bmp.width, mid.height / bmp.height); mg.drawImage(bmp, (mid.width - bmp.width * s) / 2, (mid.height - bmp.height * s) / 2, bmp.width * s, bmp.height * s);
      const fin = document.createElement('canvas'); fin.width = pw; fin.height = ph; const fg = fin.getContext('2d'); fg.imageSmoothingEnabled = true; fg.imageSmoothingQuality = 'high'; fg.drawImage(mid, 0, 0, pw, ph);
      push(); tg.clearRect(K, K, pw, ph); tg.drawImage(fin, K, K); autoElytra(); redraw();
    }
    const photoIn = el('input'); photoIn.type = 'file'; photoIn.accept = 'image/*'; photoIn.hidden = true; photoIn.onchange = () => { const f = photoIn.files[0]; photoIn.value = ''; if (f) photoToFront(f).catch(() => say(tr('cp.e.png'), true)); };
    const pos = (e) => { const r = view.getBoundingClientRect(); return [Math.max(0, Math.min(W - 1, Math.floor((e.clientX - r.left) / r.width * W))), Math.max(0, Math.min(H - 1, Math.floor((e.clientY - r.top) / r.height * H)))]; };
    view.addEventListener('pointerdown', (e) => {
      e.preventDefault(); const p = pos(e);
      if (tool === 'move') { const l = LAY.find((x) => x.id === selL); if (!l) return; view.setPointerCapture(e.pointerId); mv = { x: e.clientX, y: e.clientY, cx: l.cx, cy: l.cy, l }; return; }
      if (tool === 'pick') { const d = tg.getImageData(p[0], p[1], 1, 1).data; if (d[3]) setColor('#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('')); return; }
      push(); PK.addRecent(color);
      if (PK.isExt(tool)) { view.setPointerCapture(e.pointerId); drawing = true; stroke = newStroke(); stroke.down(p[0], p[1]); redraw(); return; }   // công cụ nâng cao (paint-kit)
      if (tool === 'fill') { fill(p[0], p[1]); redraw(); return; }
      view.setPointerCapture(e.pointerId); drawing = true; last = p; stamp(p[0], p[1], tool === 'eraser'); redraw();
    });
    let mv = null;
    view.addEventListener('pointermove', (e) => { if (mv) { const r = view.getBoundingClientRect(), [, , fw, fh] = faceR(); mv.l.cx = mv.cx + ((e.clientX - mv.x) / r.width * W) / fw; mv.l.cy = mv.cy + ((e.clientY - mv.y) / r.height * H) / fh; redraw(); return; } if (!drawing) return; const p = pos(e); if (stroke) { stroke.move(p[0], p[1], e.shiftKey); redraw(); return; } if (last && (p[0] !== last[0] || p[1] !== last[1])) { line(last, p, tool === 'eraser'); last = p; redraw(); } });
    const up = () => { drawing = false; last = null; stroke = null; mv = null; }; view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);

    view.addEventListener('wheel', (e) => { if (tool !== 'move') return; const l = LAY.find((x) => x.id === selL); if (!l) return; e.preventDefault(); l.s = Math.max(5, Math.min(600, Math.round(l.s * (e.deltaY < 0 ? 1.06 : 1 / 1.06)))); syncLay(); redraw(); }, { passive: false });
    // ---- giao diện điều khiển ----
    const colorIn = el('input'); colorIn.type = 'color'; colorIn.value = color; colorIn.oninput = () => setColor(colorIn.value);
    const toolBtns = {}; const tools = el('div', 'cg-tools');
    [['pen', '✏️'], ['eraser', '🧽'], ['fill', '🪣'], ['pick', '💧'], ['move', '🖼️']].forEach(([id, ic]) => { const b = btn(ic, 'tool' + (id === tool ? ' on' : ''), () => selectTool(id)); toolBtns[id] = b; tools.append(b); });
    const pal = el('div', 'cg-pal'); PAL.forEach((c) => { const b = el('button', 'cg-sw'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', c); b.onclick = () => { setColor(c); if (tool === 'eraser' || tool === 'pick') selectTool('pen'); }; pal.append(b); });
    const brushSel = el('select'); [1, 2, 3].forEach((n) => { const o = el('option', '', n + ' px'); o.value = n; brushSel.append(o); }); brushSel.onchange = () => (brush = +brushSel.value);
    const resSel = el('select'); [['64', '64 × 32'], ['128', '128 × 64 (HD)'], ['256', '256 × 128 (HD)'], ['512', '512 × 256 (HD)']].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; resSel.append(o); });
    resSel.onchange = () => { push(); resetTo(+resSel.value); };
    const symC = el('input'); symC.type = 'checkbox'; symC.checked = sym; symC.onchange = () => (sym = symC.checked);
    const guC = el('input'); guC.type = 'checkbox'; guC.checked = guides; guC.onchange = () => { guides = guC.checked; redraw(); };
    const lab = (inp, key) => { const l = el('label', 'cg-chk'); const s = el('bdi'); s.dataset.k = key; l.append(inp, s); return l; };
    const bUndo = btn('', 'ghost', () => { if (!undo.length) return; redo.push(snap()); tg.putImageData(undo.pop(), 0, 0); redraw(); });
    const bRedo = btn('', 'ghost', () => { if (!redo.length) return; undo.push(snap()); tg.putImageData(redo.pop(), 0, 0); redraw(); });
    const bClear = btn('', 'ghost', () => { push(); base(); LAY.length = 0; selL = null; paintLay(); redraw(); });
    const file = el('input'); file.type = 'file'; file.accept = 'image/png,image/webp,image/jpeg,image/gif,image/bmp'; file.hidden = true;
    const bImp = btn('', 'ghost', () => file.click());
    file.onchange = async () => {
      const f = file.files[0]; file.value = ''; if (!f) return;
      try {
        const bmp = await createImageBitmap(f), w = bmp.width, h = bmp.height;
        if (!(h * 2 === w && [64, 128, 256, 512].includes(w))) { say(tr('cp.e.size'), true); return; }
        push(); resetTo(w, false); tg.clearRect(0, 0, W, H); tg.drawImage(bmp, 0, 0); resSel.value = String(w); redraw();
      } catch { say(tr('cp.e.png'), true); }
    };
    const bExp = btn('', 'ghost', () => { const a = document.createElement('a'); a.download = (nameIn.value.trim() || 'cape') + '.png'; a.href = compose().toDataURL('image/png'); a.click(); });
    const nameIn = el('input'); nameIn.type = 'text'; nameIn.maxLength = 24; nameIn.autocomplete = 'off';
    const descIn = el('textarea'); descIn.maxLength = 120; descIn.rows = 3; const descCnt = el('span', 'cg-cnt', '0/120'); descIn.oninput = () => (descCnt.textContent = descIn.value.length + '/120');
    const bUp = btn('', 'solid', async () => {
      const n = nameIn.value.trim(); if (!n) { say(tr('cg.noname'), true); nameIn.focus(); return; }
      bUp.disabled = true; try { await glory.capesUpload(n, compose().toDataURL('image/png').split(',')[1], descIn.value.trim()); say(tr('cg.uploaded')); nameIn.value = ''; descIn.value = ''; descCnt.textContent = '0/120'; gMine.load(true); gBrowse.load(true); } catch (e) { say(err(e), true); } finally { bUp.disabled = false; }
    });
    const bUse = btn('', 'ghost', async () => { const a = acc(); if (!a) { say(tr('cg.needAcc'), true); return; } try { await glory.capeApplyLocal(a.id, compose().toDataURL('image/png').split(',')[1], nameIn.value.trim() || 'My cape'); say(tr('cg.saved')); } catch (e) { say(err(e), true); } });
    function resetTo(w) { size(w); base(); undo.length = redo.length = 0; redraw(); }
    resetTo(64);

    // ---- bảng lớp ảnh ----
    const layBox = el('div', 'cg-lay'), layHd = el('div', 'cg-layhd'), layH = el('b'), layList = el('div', 'cg-laylist'), layCtl = el('div', 'cg-layctl'), layTip = el('p', 'hint small');
    const layFile = el('input'); layFile.type = 'file'; layFile.accept = 'image/*'; layFile.hidden = true;
    const bAddL = btn('', 'solid', () => layFile.click());
    const elyC = el('input'); elyC.type = 'checkbox'; elyC.checked = elyAuto; elyC.onchange = () => { elyAuto = elyC.checked; redraw(); };
    const elyL = el('label', 'cg-chk'); const elyT = el('bdi'); elyL.append(elyC, elyT);
    layHd.append(layH, bAddL, layFile); layBox.append(layHd, layList, layCtl, elyL, layTip);
    const mkRange = (min, max, fn) => { const r = el('input'); r.type = 'range'; r.min = min; r.max = max; r.oninput = () => fn(+r.value); const v = el('em'); return { r, v }; };
    const rSize = mkRange(5, 600, (v) => { const l = curL(); if (l) { l.s = v; syncLay(); redraw(); } }), rOp = mkRange(0, 100, (v) => { const l = curL(); if (l) { l.op = v; syncLay(); redraw(); } });
    const curL = () => LAY.find((x) => x.id === selL);
    const lblS = el('span'), lblO = el('span'), rowS = el('label', 'cg-lr'), rowO = el('label', 'cg-lr');
    rowS.append(lblS, rSize.r, rSize.v); rowO.append(lblO, rOp.r, rOp.v);
    const bFill = btn('', 'ghost', () => { const l = curL(); if (l) { l.s = 100; l.cx = l.cy = 0.5; syncLay(); redraw(); } });
    const bFit = btn('', 'ghost', () => { const l = curL(); if (l) { const [, , fw, fh] = faceR(); l.s = Math.round(100 * Math.min(fw / l.c.width, fh / l.c.height) / coverK(l)); l.cx = l.cy = 0.5; syncLay(); redraw(); } });
    const bDelL = btn('', 'ghost', () => { const i = LAY.findIndex((x) => x.id === selL); if (i < 0) return; LAY.splice(i, 1); selL = LAY.length ? LAY[Math.min(i, LAY.length - 1)].id : null; paintLay(); redraw(); });
    const rowB = el('div', 'cg-row'); rowB.append(bFill, bFit, bDelL); layCtl.append(rowS, rowO, rowB);
    function syncLay() { const l = curL(); layCtl.hidden = !l; if (!l) return; rSize.r.value = l.s; rSize.v.textContent = l.s + '%'; rOp.r.value = l.op; rOp.v.textContent = l.op + '%'; }
    function moveL(id, d) { const i = LAY.findIndex((x) => x.id === id), j = i + d; if (i < 0 || j < 0 || j >= LAY.length) return; [LAY[i], LAY[j]] = [LAY[j], LAY[i]]; paintLay(); redraw(); }
    function paintLay() {
      layList.replaceChildren(); layBox.classList.toggle('empty', !LAY.length);
      [...LAY].reverse().forEach((l, ri) => {                      // trên cùng = lớp phía trước
        const row = el('div', 'cg-lr2' + (l.id === selL ? ' sel' : '')), th = el('canvas'); th.width = th.height = 32; const tg2 = th.getContext('2d'); const sc = Math.min(32 / l.c.width, 32 / l.c.height); tg2.drawImage(l.c, (32 - l.c.width * sc) / 2, (32 - l.c.height * sc) / 2, l.c.width * sc, l.c.height * sc);
        const nm = el('span', 'cg-ln', l.name); const eye = btn(l.vis ? '●' : '○', 'cg-ib', () => { l.vis = !l.vis; paintLay(); redraw(); }); eye.title = tr('cg.ly.vis');
        const up = btn('▲', 'cg-ib', () => moveL(l.id, 1)), dn = btn('▼', 'cg-ib', () => moveL(l.id, -1)); up.disabled = ri === 0; dn.disabled = ri === LAY.length - 1; up.title = tr('cg.ly.front'); dn.title = tr('cg.ly.back');
        row.append(th, nm, eye, up, dn); row.onclick = (e) => { if (e.target.closest('button')) return; selL = l.id; selectTool('move'); paintLay(); redraw(); }; layList.append(row);
      });
      syncLay();
    }
    async function addLayer(f) {
      let bmp; try { bmp = await createImageBitmap(f); } catch { say(tr('cp.e.png'), true); return; }
      const m = 2048, k2 = Math.min(1, m / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * k2)); c.height = Math.max(1, Math.round(bmp.height * k2));
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height); if (bmp.close) bmp.close();
      const l = { id: lid++, name: String(f.name || 'Image').replace(/\.[^.]+$/, '').slice(0, 18) || 'Image', c, cx: 0.5, cy: 0.5, s: 100, op: 100, vis: true };
      if (LAY.length >= 12) { say(tr('cg.ly.max'), true); return; }
      LAY.push(l); selL = l.id; selectTool('move'); paintLay(); redraw();
    }
    layFile.onchange = () => { const f = layFile.files[0]; layFile.value = ''; if (f) addLayer(f); };
    function relabelLay() {
      layH.textContent = tr('cg.ly.title'); bAddL.textContent = tr('cg.ly.add'); elyT.textContent = tr('cg.ly.ely'); layTip.textContent = tr('cg.ly.tip');
      lblS.textContent = tr('cg.ly.size'); lblO.textContent = tr('cg.ly.op'); bFill.textContent = tr('cg.ly.fill'); bFit.textContent = tr('cg.ly.fit'); bDelL.textContent = tr('cg.ly.del'); toolBtns.move.title = tr('cg.tool.move'); paintLay();
    }
    I18N.extend('en', { 'cg.tool.move': 'Move / resize image (drag, scroll)', 'cg.ly.title': 'Image layers', 'cg.ly.add': '+ Add image', 'cg.ly.ely': 'Copy to elytra', 'cg.ly.tip': 'Any size up to 4K. Pick the 🖼️ tool, drag the image on the cape to move it, scroll to resize.', 'cg.ly.size': 'Size', 'cg.ly.op': 'Opacity', 'cg.ly.fill': 'Fill cape', 'cg.ly.fit': 'Fit whole image', 'cg.ly.del': 'Remove', 'cg.ly.vis': 'Show / hide', 'cg.ly.front': 'Bring forward', 'cg.ly.back': 'Send backward', 'cg.ly.max': 'Up to 12 image layers.' });
    I18N.extend('vi', { 'cg.tool.move': 'Di chuyển / đổi cỡ ảnh (kéo, lăn chuột)', 'cg.ly.title': 'Lớp ảnh', 'cg.ly.add': '+ Thêm ảnh', 'cg.ly.ely': 'Chép sang elytra', 'cg.ly.tip': 'Ảnh cỡ nào cũng được, kể cả 4K. Chọn công cụ 🖼️, kéo ảnh trên cape để di chuyển, lăn chuột để phóng to / thu nhỏ.', 'cg.ly.size': 'Cỡ', 'cg.ly.op': 'Độ mờ', 'cg.ly.fill': 'Phủ kín cape', 'cg.ly.fit': 'Vừa cả ảnh', 'cg.ly.del': 'Xóa', 'cg.ly.vis': 'Hiện / ẩn', 'cg.ly.front': 'Đưa lên trước', 'cg.ly.back': 'Đưa ra sau', 'cg.ly.max': 'Tối đa 12 lớp ảnh.' });
    const left = el('div', 'cg-left'), right = el('div', 'cg-right');
    const row1 = el('div', 'cg-row'); row1.append(tools, colorIn, brushSel, resSel);
    const row2 = el('div', 'cg-row'); row2.append(lab(symC, 'cg.sym'), lab(guC, 'cg.guides'));
    const row3 = el('div', 'cg-row'); row3.append(bUndo, bRedo, bClear, bImp, bExp, file);
    const tip = el('p', 'hint small');
    const labHost = el('div', 'cg-lab'); left.append(wrap, row1, layBox, pal, labHost, row2, row3, tip, photoIn);
    I18N.extend('en', { 'pk.cp.elytra': 'Make elytra from cape', 'pk.cp.border': 'Add border (Color 1)', 'pk.cp.photo': 'Photo → cape (auto)' });
    I18N.extend('vi', { 'pk.cp.elytra': 'Tạo elytra từ cape', 'pk.cp.border': 'Thêm viền (Màu 1)', 'pk.cp.photo': 'Ảnh → cape (tự động)' });
    pkLab = PK.mountLab(labHost, {
      ctx: () => tg, W: () => W, H: () => H, push, redraw, setTool: selectTool, getColor: () => color, setColor,
      parts: () => [['cg.g.cape'], ['cg.g.inner'], ['cg.g.wing'], ['cg.g.wing2']].map(([key], i) => ({ name: tr(key), rect: regs()[i] })),
      extras: [{ label: () => tr('pk.cp.elytra'), fn: autoElytra }, { label: () => tr('pk.cp.border'), fn: borderNow }, { label: () => tr('pk.cp.photo'), raw: true, fn: () => photoIn.click() }],
    });
    pkLab.sync(tool);
    PK.bindKeys({
      active: () => !page.hidden && !pCreate.hidden, setTool: selectTool,
      size: (dv) => { brush = Math.max(1, Math.min(3, brush + dv)); brushSel.value = String(brush); },
      swap: () => { const a = color; setColor(PK.color2); PK.color2 = a; pkLab.syncColor(); },
      undo: () => bUndo.click(), redo: () => bRedo.click(),
    });
    const nameLab = el('label', 'cg-nm'); const nameT = el('span'); nameLab.append(nameT, nameIn);
    const descLab = el('label', 'cg-nm'); const descT = el('span'); descLab.append(descT, descIn, descCnt);
    const live = el('h4', 'mute'); const acts = el('div', 'cg-acts'); acts.append(bUp, bUse);
    right.append(live, pv.el, nameLab, descLab, acts);
    const root = el('div', 'cg-create'); root.append(left, right);
    return { el: root, loadMask, relabel() {
      toolBtns.pen.title = tr('cg.tool.pen'); toolBtns.eraser.title = tr('cg.tool.eraser'); toolBtns.fill.title = tr('cg.tool.fill'); toolBtns.pick.title = tr('cg.tool.pick'); colorIn.title = tr('cg.color'); brushSel.title = tr('cg.brush'); resSel.title = tr('cg.res');
      root.querySelectorAll('bdi[data-k]').forEach((b) => (b.textContent = tr(b.dataset.k)));
      bUndo.textContent = tr('cg.undo'); bRedo.textContent = tr('cg.redo'); bClear.textContent = tr('cg.clear'); bImp.textContent = tr('cg.import'); bExp.textContent = tr('cg.export');
      nameT.textContent = tr('cg.name'); descT.textContent = tr('cg.desc'); descIn.placeholder = tr('cg.desc.ph'); bUp.textContent = tr('cg.upload'); bUse.textContent = tr('cg.useLocal'); live.textContent = tr('cg.live'); tip.textContent = tr('cg.tip'); pv.relabel(); relabelLay(); render();
    }, gate(on) { bUp.disabled = !on; bUp.title = on ? '' : tr('cg.signin'); } };
  })();
  pCreate.append(Ed.el);

  // ---------- Điều khiển chung ----------
  function setTab(k) {
    tab = k; Object.entries(tb).forEach(([id, b]) => b.classList.toggle('on', id === k));
    pBrowse.hidden = k !== 'browse'; pFav.hidden = k !== 'fav'; pCreate.hidden = k !== 'create'; pMine.hidden = k !== 'mine';
    if (k === 'fav') FeatFav.paint();
    if (k === 'browse' && canOnline()) gBrowse.load(true); if (k === 'fav' && canOnline()) gFav.load(true); if (k === 'mine' && canOnline()) gMine.load(true);
    paintNote();
  }
  function paintNote() { const need = (tab !== 'create') && !(tab === 'fav' && !canOnline()) && !canOnline(); note.textContent = need ? tr('cg.signin') : ''; note.hidden = !need; Ed.gate(canOnline()); }
  function labels() {
    h2.textContent = tr('cg.title'); hint.textContent = tr('cg.hint'); back.textContent = tr('cg.back');
    tb.browse.textContent = tr('cg.t.browse'); tb.fav.textContent = ico.fav + ' ' + tr('cg.t.fav'); tb.create.textContent = tr('cg.t.create'); tb.mine.textContent = tr('cg.t.mine');
    comH.textContent = tr('cg.community'); favH.textContent = tr('cg.community.fav'); Feat.relabel(); FeatFav.relabel(); gBrowse.relabel(); gFav.relabel(); gMine.relabel(); Ed.relabel(); paintNote();
  }
  window.capesOpen = async () => { Ed.loadMask(); try { SO = await glory.socialState(); } catch {} labels(); setTab(tab); };
  langHooks.push(labels);
  if (glory.onSocial) glory.onSocial((v) => { const was = canOnline(); SO = v; if (!page.hidden && canOnline() && !was) setTab(tab); else paintNote(); });
  // Nút mở thư viện ngay trong khung cape của trang Skin
  const gb = $('#cpx-gal'); if (gb) gb.onclick = () => go('capes');
  glory.socialState().then((v) => { SO = v; labels(); }).catch(() => labels());
  setTab('browse'); labels();
})();
