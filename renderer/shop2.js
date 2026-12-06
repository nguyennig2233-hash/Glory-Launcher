// Glory Shop (trang Cửa hàng mới): Premium key, thuê title tùy chỉnh, Coin Boost, gói Shard, trang trí bằng Coin, kho đồ.
// Máy chủ quyết định giá và số dư; trang này chỉ hiển thị và gửi yêu cầu.
(() => {
  'use strict';
  const page = $('#page-shop'); if (!page) return;
  for (const f of ['rank-icons.js', 'i18n-rank.js', 'rank-gate.js', 'compact.js', 'easy.js', 'servers.js', 'modcfg.js']) { if (!document.querySelector('script[src="' + f + '"]')) { const sc = document.createElement('script'); sc.src = f; document.head.append(sc); } }   // nạp động: không cần sửa index.html
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (txt, cls, fn) => { const b = el('button', cls, txt); b.type = 'button'; if (fn) b.onclick = fn; return b; };
  const errTxt = (e) => { const m = /co_([a-z_]{3,20})/.exec(String((e && (e.code || e.message)) || e)); const k = m ? 'shop.e.' + m[1] : '', t = m ? tr(k) : ''; if (t && t !== k) return t; const k2 = m ? 'sh.e.' + m[1] : '', t2 = m ? tr(k2) : ''; return t2 && t2 !== k2 ? t2 : tr('shop.e.fail'); };
  const fmt = (n) => Number(n || 0).toLocaleString('vi-VN');
  let SO = null, INFO = null, DECOR = null, tab = 'all', busy = false, modal = null, toastT = 0;
  const me = () => (SO && SO.me) || null, coin = () => (me() && me().coin) || null, shard = () => (me() && me().shard) || { bal: 0, topped: 0, earned: 0, spent: 0 };


  // ---------- bộ icon vẽ tay (SVG), thay emoji ----------
  const GRAD = '<svg class="gs-defs" width="0" height="0" aria-hidden="true"><defs>'
    + '<linearGradient id="gsGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffd24a"/><stop offset="1" stop-color="#e08a00"/></linearGradient>'
    + '<linearGradient id="gsGold2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb703"/><stop offset="1" stop-color="#b86b00"/></linearGradient>'
    + '<linearGradient id="gsPink" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb3e6"/><stop offset=".5" stop-color="#ff6ec7"/><stop offset="1" stop-color="#b8329a"/></linearGradient>'
    + '<linearGradient id="gsGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaffb8"/><stop offset=".5" stop-color="#9dff4a"/><stop offset="1" stop-color="#39b01f"/></linearGradient>'
    + '<linearGradient id="gsCyanL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6fbff"/><stop offset="1" stop-color="#7fe6ff"/></linearGradient>'
    + '<linearGradient id="gsCyanD" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4ec8ee"/><stop offset="1" stop-color="#1a7ea6"/></linearGradient>'
    + '<linearGradient id="gsPurple" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9b8ff"/><stop offset="1" stop-color="#7a4bd6"/></linearGradient>'
    + '<linearGradient id="gsOrange" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc58a"/><stop offset="1" stop-color="#e0662a"/></linearGradient>'
    + '</defs></svg>';
  const PATHS = {
    crown: '<path d="M7 47 3 19l17 13L32 10l12 22 17-13-4 28z" fill="url(#gsGold)" stroke="#a45f00" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 51h46v7H9z" fill="url(#gsGold2)" stroke="#a45f00" stroke-width="1.6" stroke-linejoin="round"/><circle cx="3" cy="19" r="3.4" fill="#fff6c9" stroke="#a45f00" stroke-width="1.2"/><circle cx="32" cy="10" r="3.8" fill="#fff6c9" stroke="#a45f00" stroke-width="1.2"/><circle cx="61" cy="19" r="3.4" fill="#fff6c9" stroke="#a45f00" stroke-width="1.2"/><path d="M32 33l5 6-5 6-5-6z" fill="#7fe6ff" stroke="#17728f" stroke-width="1.3" stroke-linejoin="round"/><path d="M18 36l3 4-3 4-3-4zM46 36l3 4-3 4-3-4z" fill="#ff6ec7" stroke="#9c2a80" stroke-width="1" stroke-linejoin="round"/>',
    tag: '<path d="M6 8h27l25 25-25 25L6 33z" fill="url(#gsPink)" stroke="#8c2a74" stroke-width="1.8" stroke-linejoin="round"/><circle cx="18" cy="20" r="4.6" fill="#1a0f19" stroke="#8c2a74" stroke-width="1.2"/><path d="M30 30l10 10M36 24l12 12" stroke="#fff" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round"/><path d="M50 8l1.8 4.2L56 14l-4.2 1.8L50 20l-1.8-4.2L44 14l4.2-1.8z" fill="#fff"/>',
    bolt: '<path d="M37 3 11 36h16l-4 25 28-36H35z" fill="url(#gsGreen)" stroke="#2a7d14" stroke-width="1.8" stroke-linejoin="round"/><path d="M36 9 19 31h10" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.2" stroke-linecap="round"/>',
    shard: '<path d="M32 3 53 22 32 61 11 22z" fill="url(#gsCyanD)" stroke="#16627f" stroke-width="1.8" stroke-linejoin="round"/><path d="M32 3 53 22H11z" fill="url(#gsCyanL)" stroke="#16627f" stroke-width="1.8" stroke-linejoin="round"/><path d="M32 22v39M22 22 32 3l10 19" fill="none" stroke="#16627f" stroke-width="1.4" stroke-linejoin="round"/><path d="M32 22 53 22 32 61z" fill="#7fe6ff" fill-opacity=".55"/>',
    coin: '<circle cx="32" cy="32" r="28" fill="url(#gsGold)" stroke="#a45f00" stroke-width="2"/><circle cx="32" cy="32" r="20.5" fill="none" stroke="#c77a00" stroke-width="2.4"/><path d="M32 17l4.6 10.6L48 29l-8.4 7.6L42 48l-10-6-10 6 2.4-11.4L16 29l11.4-1.4z" fill="#fff6c9" stroke="#c77a00" stroke-width="1.4" stroke-linejoin="round"/>',
    palette: '<path d="M32 4C16 4 4 16 4 31c0 13 10 22 21 22 6 0 7-3 5-7-2-3 0-7 5-7h9c9 0 16-5 16-13C60 15 48 4 32 4z" fill="url(#gsPurple)" stroke="#4a2a8a" stroke-width="1.8" stroke-linejoin="round"/><circle cx="18" cy="30" r="4" fill="#ffd24a"/><circle cx="27" cy="17" r="4" fill="#ff6ec7"/><circle cx="41" cy="17" r="4" fill="#7fe6ff"/><circle cx="50" cy="29" r="4" fill="#9dff4a"/>',
    bag: '<path d="M16 24a16 16 0 0132 0v30a5 5 0 01-5 5H21a5 5 0 01-5-5z" fill="url(#gsOrange)" stroke="#8a3a10" stroke-width="1.8" stroke-linejoin="round"/><path d="M24 24c0-6 3.4-10 8-10s8 4 8 10" fill="none" stroke="#8a3a10" stroke-width="2.4" stroke-linecap="round"/><rect x="22" y="36" width="20" height="14" rx="3" fill="#ffe1c2" stroke="#8a3a10" stroke-width="1.6"/><path d="M32 36v14" stroke="#8a3a10" stroke-width="1.4"/><path d="M16 30c-6 0-9 3-9 8v8M48 30c6 0 9 3 9 8v8" fill="none" stroke="#8a3a10" stroke-width="2.4" stroke-linecap="round"/>',
    all: '<path d="M32 3l7 21 21 8-21 8-7 21-7-21-21-8 21-8z" fill="url(#gsGold)" stroke="#a45f00" stroke-width="1.8" stroke-linejoin="round"/><path d="M52 6l1.6 4.4L58 12l-4.4 1.6L52 18l-1.6-4.4L46 12l4.4-1.6z" fill="#fff"/>',
    user: '<circle cx="32" cy="22" r="11" fill="#cfd3e0"/><path d="M10 58c2-13 11-19 22-19s20 6 22 19z" fill="#cfd3e0"/>',
  };
  const NSV = 'http://www.w3.org/2000/svg';
  function gsIcon(name, size) {
    if (!document.querySelector('.gs-defs')) { const h = document.createElement('div'); h.className = 'gs-defsw'; h.innerHTML = GRAD; document.body.append(h); }
    const svg = document.createElementNS(NSV, 'svg'); svg.setAttribute('viewBox', '0 0 64 64'); svg.setAttribute('width', size || 20); svg.setAttribute('height', size || 20); svg.setAttribute('class', 'gs-ic gs-ic-' + name); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = PATHS[name] || ''; return svg;
  }
  window.gsIcon = gsIcon;
  { const chipFix = () => { const c = document.getElementById('btn-coin'); if (!c) return; c.querySelectorAll('i').forEach(i => { const g = i.textContent; if (g === '◈' || g === '◆') i.replaceWith(gsIcon(g === '◈' ? 'coin' : 'shard', 15)); }); };
    const c0 = document.getElementById('btn-coin'); if (c0) { chipFix(); new MutationObserver(chipFix).observe(c0, { childList: true }); } }
  const toast = (t, bad) => { let d = document.querySelector('.gs-toast'); if (!d) { d = el('div', 'gs-toast'); document.body.append(d); } d.textContent = t; d.className = 'gs-toast show' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(() => d.classList.remove('show'), 3200); };
  const close = () => { if (modal) { modal.remove(); modal = null; } };
  function dialog(title, bodyNodes, actions) {
    close(); const bg = el('div', 'gs-modal'), box = el('div', 'gs-dlg'); bg.onclick = (e) => { if (e.target === bg) close(); };
    box.append(el('h3', '', title), ...bodyNodes); const ac = el('div', 'gs-dlg-acts'); actions.forEach((a) => ac.append(a)); box.append(ac); bg.append(box); document.body.append(bg); modal = bg; return box;
  }
  const load = async () => { try { SO = await glory.socialState(); } catch {} try { INFO = await glory.shopInfo(); } catch { INFO = null; } try { DECOR = await glory.coinShop(); } catch { DECOR = null; } };

  // ---------- thẻ sản phẩm ----------
  const ART = { premium: ['crown', 'a-prem'], title: ['tag', 'a-title'], boost: ['bolt', 'a-boost'], pack: ['shard', 'a-pack'] };
  function product(o) {
    const c = el('div', 'gs-card' + (o.hot ? ' hot' : '')), art = el('div', 'gs-art ' + ART[o.kind][1]); { const gl = el('span', 'gs-glyph'); gl.append(gsIcon(ART[o.kind][0], 68)); art.append(gl); }
    if (o.best) art.append(el('em', 'gs-ribbon best', tr('shop.best'))); else if (o.hot) art.append(el('em', 'gs-ribbon', tr('shop.hot')));
    const b = el('div', 'gs-body'); b.append(el('b', 'gs-name', o.name), el('p', 'gs-desc', o.desc));
    const f = el('div', 'gs-foot'), pr = el('div', 'gs-price ' + (o.cur || '')), ps = el('strong', '', o.price); if (o.pi) ps.prepend(gsIcon(o.pi, 18)); pr.append(ps); if (o.sub) pr.append(el('small', '', o.sub));
    f.append(pr, o.button); c.append(art, b, f); return c;
  }
  function confirmBuy(it, name) {
    const left = shard().bal - it.shard, ok = btn(tr('shop.confirm'), 'solid', async () => {
      if (busy) return; busy = true; ok.disabled = true;
      try { const r = await glory.shopBuy(it.id); close(); await load(); busy = false; render();
        if (r && r.key) showKey(r.key, it.days); else if (it.kind === 'title') { tab = 'title'; render(); toast(tr('shop.titleOk')); } else toast(tr('shop.ok'));
      } catch (e) { busy = false; ok.disabled = false; toast(errTxt(e), true); }
    });
    dialog(it.rank ? tr('rk.confirm', { n: name }) : tr('shop.cTitle'), [el('p', 'gs-p', it.life ? tr('rk.confirmLife', { n: name }) : it.rank ? tr('rk.confirmBody', { n: name, d: it.days }) : tr('shop.cBody', { n: name })), el('div', 'gs-sum', tr('shop.cPrice', { p: fmt(it.shard) })), el('div', 'gs-sum dim', tr('shop.cLeft', { b: fmt(left) }))], [btn(tr('shop.cancel'), 'ghost', close), ok]);
  }
  function showKey(code, days) {
    const out = el('div', 'gs-key', code);
    const cp = btn(tr('shop.copy'), 'ghost', async () => { try { await navigator.clipboard.writeText(code); cp.textContent = tr('shop.copied'); } catch { cp.textContent = tr('shop.copyFail'); } setTimeout(() => (cp.textContent = tr('shop.copy')), 1500); });
    const use = btn(tr('shop.useNow'), 'solid', async () => { use.disabled = true; try { await glory.premiumRedeem(code); toast(tr('shop.used')); close(); await load(); render(); } catch (e) { use.disabled = false; toast(errTxt(e), true); } });
    dialog(tr('shop.keyTitle'), [el('p', 'gs-p', (days ? tr('shop.keyBody', { d: days }) : tr('shop.keyBodyLife'))), out, el('p', 'gs-p dim', tr('shop.keyNote'))], [cp, use, btn(tr('shop.later'), 'ghost', close)]);
  }
  function shardHelp() {
    const steps = el('ol', 'gs-steps'); ['shop.pk1', 'shop.pk2', 'shop.pk3', 'shop.pk4'].forEach((k) => steps.append(el('li', '', tr(k))));
    dialog(tr('shop.packTitle'), [steps], [btn(tr('shop.close'), 'ghost', close), btn(tr('shop.haveCode'), 'solid', () => { close(); go('quest'); })]);
  }

  // ---------- các nhóm ----------
  function sec(title, sub, grid) { const s = el('section', 'gs-sec'), h = el('div', 'gs-sh'); h.append(el('h2', '', title), el('p', '', sub)); s.append(h, grid); return s; }
  function itemBtn(it, name) { const need = it.shard - shard().bal, b = btn(need > 0 ? tr('shop.lack', { n: fmt(need) }) : tr('shop.buy'), need > 0 ? 'ghost' : 'solid', () => (need > 0 ? (tab = 'pack', render()) : confirmBuy(it, name))); return b; }
  const premName = (d) => (d ? tr('shop.n.premium', { d }) : tr('shop.n.premiumLife'));
  const bestOf = (kind) => { const l = (INFO.items || []).filter((x) => x.kind === kind && x.days); return l.length > 1 ? l.reduce((a, b) => (b.shard / b.days < a.shard / a.days ? b : a)).id : ''; };
  // ---------- Rank: Coal → Netherite ----------
  const myRank = () => (me() && me().rank) || null;
  const vnd = (n) => Number(n).toLocaleString('vi-VN') + 'đ';
  const rankLine = (pl) => { const r = myRank(); if (r && r.beta) return tr('rk.beta'); if (!r || !r.lv) return tr('rk.none'); return tr('rk.activeTill', { n: tr('rk.n.' + r.id), d: r.until ? new Date(r.until).toLocaleDateString() : tr('vip.life') }); };
  function rankKeyHelp(r) { dialog(tr('rk.getKey'), [el('p', 'gs-p', tr('rk.getKeyHelp', { n: tr('rk.n.' + r.id) }))], [btn(tr('shop.close'), 'ghost', close)]); }
  const PER = {};   // rank id -> chỉ số gói đang chọn
  const perLabel = (r, p) => (p.d >= 364 ? tr('rk.p.year') : r.id === 'coal' ? tr('rk.p.weeks', { n: p.d / 7 }) : tr('rk.p.months', { n: p.d / 30 }));
  const RKOPEN = {};
  function rankCard(r, i, list) {
    const mine = myRank(), lvMe = mine && !mine.beta ? mine.lv : 0, name = tr('rk.n.' + r.id), same = mine && !mine.beta && mine.id === r.id;
    const c = el('div', 'rk-card' + (same ? ' cur' : '') + (r.id === 'netherite' ? ' top' : '')); c.style.setProperty('--rc', r.color);
    if (r.id === 'gold') c.append(el('em', 'rk-tag', tr('rk.featured'))); else if (r.id === 'netherite') c.append(el('em', 'rk-tag', tr('rk.best')));
    const h = el('div', 'rk-ch'), t = el('div'); t.append(el('h3', '', name), el('small', '', tr('rk.tag.' + r.id))); h.append(window.rankImg ? window.rankImg(r.id, 40) : el('i', 'rk-gem'), t);
    const per = r.periods || [], pi = Math.min(PER[r.id] || 0, per.length - 1), p = per[pi] || { d: r.days, vnd: r.vnd, shard: r.shard }, it = (INFO.items || []).find((x) => x.id === 'rank_' + r.id + '_' + p.d);
    const seg = el('div', 'rk-per'); per.forEach((q, k) => { const b = btn(perLabel(r, q), k === pi ? 'on' : '', () => { PER[r.id] = k; render(); }); seg.append(b); });
    const pr = el('div', 'rk-price'); pr.append(el('strong', '', vnd(p.vnd)), el('small', '', perLabel(r, p)));
    const sh = el('div', 'rk-sh'); sh.append(gsIcon('shard', 15), document.createTextNode(fmt(p.shard)));
    const chips = el('div', 'rk-chips'); [r.cap.fp ? tr('rk.layers', { n: r.cap.fp }) : tr('rk.tpl'), r.cap.friends ? tr('rk.friends', { n: r.cap.friends }) : '', r.cap.fpCube ? tr('rk.c.cube') : '', r.cap.publish ? tr('rk.c.publish') : '', r.cap.menuVideo ? tr('rk.c.mp4') : ''].filter(Boolean).forEach((x) => chips.append(el('span', '', x)));
    const ul = el('ul', 'rk-pl'); const allP = []; for (let k = 0; k < 10; k++) { const key = 'rk.' + r.id + '.' + k, v = tr(key); if (v === key) break; allP.push(v); }
    const isOpen = !!RKOPEN[r.id]; (isOpen ? allP : allP.slice(0, 3)).forEach((v) => ul.append(el('li', '', v)));
    const more = allP.length > 3 ? btn(isOpen ? tr('rk.less') : tr('rk.more', { n: allP.length - 3 }), 'rk-more', () => { RKOPEN[r.id] = !isOpen; render(); }) : null;
    const act = el('div', 'rk-act'), lifeIt = (INFO.items || []).find((x) => x.id === 'rank_' + r.id + '_life');
    if (same && mine.life) act.append(Object.assign(btn(tr('rk.lifeOn'), 'ghost'), { disabled: true }));
    else if (lvMe > r.lv) act.append(Object.assign(btn(tr('rk.lower'), 'ghost'), { disabled: true }));
    else {
      const need = it ? it.shard - shard().bal : 0, label = same ? tr('rk.extend') : lvMe ? tr('rk.upgrade') : tr('rk.buyShard');
      act.append(btn(need > 0 ? tr('rk.lack', { n: fmt(need) }) : label, need > 0 ? 'ghost' : 'solid', () => (need > 0 ? (tab = 'pack', render()) : confirmBuy(it, name))), btn(tr('rk.getKey'), 'ghost', () => rankKeyHelp(r)));
      if (same && mine.yr && mine.yr[r.id] && lifeIt) { const ln = lifeIt.shard - shard().bal; act.append(btn(ln > 0 ? tr('rk.lifeLack', { n: fmt(ln) }) : tr('rk.lifeBtn', { p: fmt(lifeIt.shard) }), ln > 0 ? 'ghost' : 'solid rk-life', () => (ln > 0 ? (tab = 'pack', render()) : confirmBuy(lifeIt, name)))); }
    }
    c.append(h, seg, pr, sh, chips); if (isOpen) c.append(i ? el('p', 'rk-inc', tr('rk.includes', { n: tr('rk.n.' + list[i - 1].id) })) : el('p', 'rk-inc', tr('rk.first'))); c.append(ul); if (more) c.append(more); if (isOpen) c.append(el('p', 'rk-lifehint', tr('rk.lifeHint'))); c.append(act); return c;
  }
  function premiumSec() {
    const s = el('section', 'gs-sec'), h = el('div', 'gs-sh'); h.append(el('h2', '', tr('rk.title')), el('p', '', tr('rk.sub'))); s.append(h);
    const st = el('div', 'rk-status'), mine = myRank(); if (mine && mine.lv && !mine.beta) st.style.setProperty('--rc', (INFO.ranks.find((x) => x.id === mine.id) || {}).color || '#888');
    st.append(el('span', '', tr('rk.cur') + ':'), el('b', '', mine && mine.lv && !mine.beta ? tr('rk.n.' + mine.id) : mine && mine.beta ? 'BETA' : tr('rk.none')), el('span', 'dim', rankLine())); s.append(st);
    if (me() && !me().ms && !(mine && mine.beta)) { const w = el('div', 'rk-ms'); w.append(el('span', '', tr('rk.msNeed')), btn(tr('rk.msBtn'), 'solid', () => { go('accounts'); })); s.append(w); }
    const g = el('div', 'rk-grid'); const list = INFO.ranks || []; list.forEach((r, i) => g.append(rankCard(r, i, list))); s.append(g); return s;
  }
  const GRADS = [['#ff9a3d', '#ff2e63', ''], ['#4ad8ff', '#7a4bd6', ''], ['#ffd24a', '#ff7a3d', '#ff2e63'], ['#9dff4a', '#1fd1a5', ''], ['#ff6ec7', '#7a4bd6', '#4ad8ff'], ['#fff3b0', '#ffd24a', '#e08a00'], ['#c9c9d6', '#ffffff', '#7fe6ff'], ['#ff5c5c', '#ffd24a', '']];
  function titleEditor() {
    const t = INFO.title, box = el('div', 'gs-edit'), o = (t && t.fx) || {};
    const S = { fill: o.fill || 'solid', c1: o.c1 || (t && t.color) || INFO.colors[0], c2: o.c2 || '#ff6ec7', c3: o.c3 || '', ang: o.ang == null ? 90 : o.ang, glow: o.glow || 0, anim: o.anim || 'none', frame: o.frame || 'pill', font: o.font || 'sans', bold: o.bold !== false, italic: !!o.italic, icon: o.icon || '', img: (t && t.img) || '' };
    const pv = el('div', 'gs-tfp'), nm = el('b', '', me() ? me().name : '');
    const inp = el('input'); inp.maxLength = 16; inp.placeholder = tr('shop.tPh'); inp.value = (t && t.text) || '';
    const paint = () => { pv.replaceChildren(nm, window.glTitleChip({ name: inp.value.trim() || tr('shop.tPv'), color: S.c1, img: S.img, fx: { ...S } })); };
    const row = (lab, ...n) => { const r = el('div', 'gs-tfr'); r.append(el('label', '', tr(lab)), ...n); return r; };
    const refresh = [];
    const seg = (key, opts, tk) => { const w = el('div', 'gs-seg'); const sync = () => w.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.v === String(S[key]))); opts.forEach(([v, lk]) => { const b = el('button', '', tr(lk)); b.type = 'button'; b.dataset.v = String(v); b.onclick = () => { S[key] = v; sync(); paint(); refresh.forEach((f) => f()); }; w.append(b); }); sync(); refresh.push(sync); return w; };
    const colorIn = (key, lab) => { const l = el('label'), i = el('input'); i.type = 'color'; i.value = S[key] || '#ffffff'; i.oninput = () => { S[key] = i.value; paint(); }; refresh.push(() => { i.value = S[key] || '#ffffff'; }); l.append(i, el('span', '', tr(lab))); return l; };
    const sw = el('div', 'gs-sw'); INFO.colors.forEach((c) => { const b = el('button', 'gs-swb'); b.type = 'button'; b.style.background = c; b.onclick = () => { S.c1 = c; refresh.forEach((f) => f()); paint(); }; sw.append(b); });
    const gp = el('div', 'gs-gp'); GRADS.forEach((g) => { const b = el('button', 'gs-gpb'); b.type = 'button'; b.style.background = 'linear-gradient(90deg,' + g.filter(Boolean).join(',') + ')'; b.onclick = () => { S.fill = 'gradient'; [S.c1, S.c2, S.c3] = g; fillSync(); refresh.forEach((f) => f()); paint(); }; gp.append(b); });
    const colors = el('div', 'gs-cols'); const c3w = el('label'), c3i = el('input'); c3i.type = 'color'; c3i.value = S.c3 || '#ffffff'; c3i.oninput = () => { S.c3 = c3i.value; paint(); }; const c3x = el('button', 'gs-ghost', '×'); c3x.type = 'button'; c3x.onclick = () => { S.c3 = ''; paint(); }; refresh.push(() => { c3i.value = S.c3 || '#ffffff'; }); c3w.append(c3i, el('span', '', tr('shop.tf.c3')), c3x);
    colors.append(colorIn('c1', 'shop.tf.c1'), colorIn('c2', 'shop.tf.c2'), c3w);
    const fillSeg = seg('fill', [['solid', 'shop.tf.solid'], ['gradient', 'shop.tf.grad'], ['rainbow', 'shop.tf.rainbow']]); const fillSync = () => fillSeg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.v === S.fill));
    const ang = el('input'); ang.type = 'range'; ang.min = 0; ang.max = 360; ang.step = 15; ang.value = S.ang; ang.oninput = () => { S.ang = +ang.value; paint(); };
    const icg = el('div', 'gs-icg'); const none = el('button', 'gs-icb', '∅'); none.type = 'button'; const icbs = [[ '', none ]]; icg.append(none);
    (window.glTitleIcons || []).filter((n) => !INFO.icons || INFO.icons.includes(n)).forEach((n) => { const b = el('button', 'gs-icb'); b.type = 'button'; b.append(window.glTitleIcon(n, 20)); icbs.push([n, b]); icg.append(b); });
    const icSync = () => icbs.forEach(([n, b]) => b.classList.toggle('on', S.icon === n)); icbs.forEach(([n, b]) => { b.onclick = () => { S.icon = n; icSync(); paint(); }; }); icSync();
    const imgW = el('div', 'gs-imgr'), file = el('input'); file.type = 'file'; file.accept = 'image/png,image/jpeg,image/webp,image/gif'; file.hidden = true;
    const imgPrev = () => { imgW.replaceChildren(); const pick = btn(tr('shop.tf.imgPick'), 'ghost', () => file.click()); imgW.append(pick); if (S.img) { const im = el('img'); im.src = S.img; im.alt = ''; imgW.append(im, btn(tr('shop.tf.imgDel'), 'ghost', () => { S.img = ''; imgPrev(); paint(); })); } imgW.append(file); };
    file.onchange = async () => { const f = file.files && file.files[0]; file.value = ''; if (!f) return; try { S.img = await toPng(f); imgPrev(); paint(); } catch { toast(tr('shop.e.bad_image'), true); } };
    imgPrev();
    inp.oninput = paint; paint();
    const reset = btn(tr('shop.tf.reset'), 'ghost', () => { Object.assign(S, { fill: 'solid', c1: INFO.colors[0], c2: '#ff6ec7', c3: '', ang: 90, glow: 0, anim: 'none', frame: 'pill', font: 'sans', bold: true, italic: false, icon: '', img: '' }); ang.value = 90; icSync(); imgPrev(); refresh.forEach((f) => f()); paint(); });
    const save = btn(tr('shop.tSave'), 'solid', async () => { save.disabled = true; try { await glory.shopTitle(inp.value.trim(), S.c1, { ...S, img: undefined }, S.img); toast(tr('shop.tSaved')); await load(); render(); } catch (e) { toast(errTxt(e), true); } save.disabled = false; });
    const acts = el('div', 'gs-tfa'); acts.append(save, reset);
    const body = el('div', 'gs-tf'); body.append(
      pv, inp,
      row('shop.tf.fill', fillSeg), row('shop.tf.colors', colors, sw), row('shop.tf.presets', gp), row('shop.tf.angle', ang),
      row('shop.tf.glow', seg('glow', [[0, 'shop.tf.g0'], [1, 'shop.tf.g1'], [2, 'shop.tf.g2'], [3, 'shop.tf.g3']])),
      row('shop.tf.anim', seg('anim', [['none', 'shop.tf.a0'], ['shine', 'shop.tf.a1'], ['flow', 'shop.tf.a2'], ['pulse', 'shop.tf.a3'], ['blink', 'shop.tf.a4']])),
      row('shop.tf.frame', seg('frame', [['none', 'shop.tf.f0'], ['pill', 'shop.tf.f1'], ['outline', 'shop.tf.f2'], ['neon', 'shop.tf.f3'], ['plate', 'shop.tf.f4']])),
      row('shop.tf.font', seg('font', [['sans', 'shop.tf.o0'], ['serif', 'shop.tf.o1'], ['mono', 'shop.tf.o2'], ['wide', 'shop.tf.o3']])),
      row('shop.tf.style', seg('bold', [[true, 'shop.tf.bold'], [false, 'shop.tf.regular']]), seg('italic', [[false, 'shop.tf.upright'], [true, 'shop.tf.italic']])),
      row('shop.tf.icon', icg), row('shop.tf.img', imgW, el('p', 'gs-p dim', tr('shop.tf.imgHint'))));
    box.append(el('h3', '', tr('shop.tEdit')), el('p', 'gs-p dim', tr('shop.tUntil', { d: new Date(t.until).toLocaleDateString() })), body, el('p', 'gs-p dim', tr('shop.tRules')), acts); return box;
  }
  // Ảnh bất kỳ → PNG ≤ 32x32 (≤ 12KB) bằng canvas; server kiểm tra lại.
  function toPng(f) {
    return new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onerror = () => { URL.revokeObjectURL(u); no(new Error('img')); };
      im.onload = () => { URL.revokeObjectURL(u); for (const n of [32, 24, 16]) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); const k = Math.min(n / im.width, n / im.height); const w = im.width * k, h = im.height * k; x.drawImage(im, (n - w) / 2, (n - h) / 2, w, h); const d = c.toDataURL('image/png'); if (d.length < 15000) return ok(d); } no(new Error('big')); };
      im.src = u; });
  }
  function titleSec() {
    const g = el('div', 'gs-grid'); for (const it of (INFO.items || []).filter((x) => x.kind === 'title')) {
      const name = tr('shop.n.title', { d: it.days }); g.append(product({ kind: 'title', name, desc: tr('shop.d.title'), price: fmt(it.shard), pi: 'shard', cur: 'sd', sub: tr('shop.perDay', { n: Math.round(it.shard / it.days) }), best: it.id === bestOf('title'), button: itemBtn(it, name) }));
    } const s = sec(tr('shop.s.title'), tr('shop.s.titleSub'), g); if (INFO.title) s.append(titleEditor()); return s;
  }
  function boostSec() {
    const g = el('div', 'gs-grid'); for (const it of (INFO.items || []).filter((x) => x.kind === 'boost')) {
      const name = tr('shop.n.boost', { d: it.days }); g.append(product({ kind: 'boost', name, desc: tr('shop.d.boost'), price: fmt(it.shard), pi: 'shard', cur: 'sd', sub: tr('shop.perDay', { n: Math.round(it.shard / it.days) }), best: it.id === bestOf('boost'), button: itemBtn(it, name) }));
    } return sec(tr('shop.s.boost'), tr('shop.s.boostSub'), g);
  }
  function packSec() {
    const g = el('div', 'gs-grid'); for (const p of (INFO.packs || [])) {
      g.append(product({ kind: 'pack', glyph: '◆', name: tr('shop.n.pack', { n: fmt(p.shard) }), desc: p.bonus ? tr('shop.d.packBonus', { b: fmt(p.bonus) }) : tr('shop.d.pack'), price: '$' + Number(p.usd).toFixed(2), cur: 'vnd', sub: tr('shop.getTotal', { n: fmt(p.shard + p.bonus) }), hot: p.hot, button: btn(tr('shop.how'), 'solid', shardHelp) }));
    } const s = sec(tr('shop.s.pack'), tr('shop.s.packSub'), g); const note = el('div', 'gs-note'); note.append(el('span', '', tr('shop.packNote')), btn(tr('shop.haveCode'), 'ghost', () => go('quest'))); s.append(note); return s;
  }
  function decorSec() {
    const c = coin(), items = (DECOR && DECOR.items) || []; if (!c) return el('div');
    const s = el('div'); const pv = el('div', 'gs-prev'), av = el('div', 'gs-av', '☻'), nm = el('b', '', (me() && me().name) || tr('sh.you'));
    const val = (slot) => { const it = items.find((x) => x.id === c.equip[slot]); return it ? it.glyph || it.value : ''; };
    if (val('color')) nm.style.color = val('color'); if (val('badge')) nm.prepend(val('badge') + ' '); if (val('frame')) av.style.boxShadow = '0 0 0 3px ' + val('frame');
    pv.append(av, nm); s.append(el('div', 'gs-sh', ''));
    s.firstChild.append(el('h2', '', tr('shop.s.decor')), el('p', '', tr('shop.s.decorSub'))); s.append(pv);
    for (const kind of ['badge', 'color', 'frame']) {
      const list = items.filter((i) => i.kind === kind); if (!list.length) continue; const g = el('div', 'gs-mini');
      for (const it of list) {
        const own = c.owned.includes(it.id), on = c.equip[kind] === it.id, box = el('div', 'gs-m' + (on ? ' on' : '')), ico = el('div', 'gs-mi', it.glyph || '');
        if (kind === 'color') { ico.textContent = 'Aa'; ico.style.color = it.value; } if (kind === 'frame') { ico.textContent = '☻'; ico.style.boxShadow = '0 0 0 3px ' + it.value; }
        box.append(ico, el('b', '', tr('sh.i.' + it.id)));
        if (!own) { { const mp = el('span', 'gs-mp', fmt(it.price)); mp.prepend(gsIcon('coin', 15)); box.append(mp); } const b = btn(tr('shop.buy'), 'solid', async () => { if (busy) return; busy = true; try { await glory.coinBuy(it.id); toast(tr('sh.bought')); } catch (e) { toast(errTxt(e), true); } busy = false; await load(); render(); }); b.disabled = c.bal < it.price; box.append(b); }
        else box.append(btn(on ? tr('sh.unequip') : tr('sh.equip'), on ? 'ghost' : 'solid', async () => { try { await glory.coinEquip(kind, on ? '' : it.id); } catch (e) { toast(errTxt(e), true); } await load(); render(); }));
        g.append(box);
      } const h = el('h4', 'gs-kh', tr('sh.k.' + kind)); s.append(h, g);
    } return s;
  }
  function invSec() {
    const s = el('div'); const h = el('div', 'gs-sh'); h.append(el('h2', '', tr('shop.s.inv')), el('p', '', tr('shop.s.invSub'))); s.append(h);
    const keys = INFO.keys || [], kc = el('div', 'gs-inv'); kc.append(el('h3', '', tr('shop.keysH')));
    if (!keys.length) kc.append(el('p', 'gs-p dim', tr('shop.noKeys')));
    keys.forEach((k) => { const r = el('div', 'gs-row'); r.append(el('code', '', k.code), el('span', 'dim', (k.rank ? tr('rk.n.' + k.rank) + ' · ' + k.days + 'd' : premName(k.days)) + ' · ' + new Date(k.at).toLocaleDateString()));
      if (k.used) r.append(el('em', 'gs-used', tr('shop.keyUsed'))); else { r.append(btn(tr('shop.copy'), 'ghost', async (e) => { try { await navigator.clipboard.writeText(k.code); e.target.textContent = tr('shop.copied'); } catch {} }), btn(tr('shop.useNow'), 'solid', async (e) => { e.target.disabled = true; try { await glory.premiumRedeem(k.code); toast(tr('shop.used')); await load(); render(); } catch (er) { e.target.disabled = false; toast(errTxt(er), true); } })); }
      kc.append(r); }); s.append(kc);
    const st = el('div', 'gs-inv'); st.append(el('h3', '', tr('shop.activeH')));
    const until = (ts) => new Date(ts).toLocaleDateString();
    st.append(el('p', 'gs-p', INFO.boost ? tr('shop.boostOn', { d: until(INFO.boost) }) : tr('shop.boostOff')), el('p', 'gs-p', INFO.title ? tr('shop.titleOn', { t: INFO.title.text || '—', d: until(INFO.title.until) }) : tr('shop.titleOff')));
    const pl = me() && me().plan; st.append(el('p', 'gs-p', rankLine(pl))); s.append(st);
    if (INFO.title) s.append(titleEditor()); return s;
  }

  // ---------- khung trang ----------
  const TABS = [['all', 'shop.t.all', 'all'], ['premium', 'rk.title', 'crown'], ['title', 'shop.t.title', 'tag'], ['boost', 'shop.t.boost', 'bolt'], ['pack', 'shop.t.pack', 'shard'], ['decor', 'shop.t.decor', 'palette'], ['inv', 'shop.t.inv', 'bag']];
  function render() {
    if (modal) return; page.replaceChildren(); const wrap = el('div', 'gs');
    if (!SO || !SO.configured) { wrap.append(el('p', 'hint', tr('sh.nosrv'))); page.append(wrap); return; }
    if (!coin()) { wrap.append(window.gloryNeed(SO, window.shopOpen)); page.append(wrap); return; }
    const top = el('div', 'gs-top'); top.append(el('h1', '', tr('shop.title')), el('p', '', tr('shop.tag'))); wrap.append(top);
    const hero = el('div', 'gs-hero' + (tab === 'all' ? '' : ' slim')), it = (INFO && (INFO.items.find((x) => x.id === 'rank_gold_30') || INFO.items[0])) || null;
    if (it) {
      const sp = el('div', 'gs-spot'), txt = el('div', 'gs-spt'), nm = it.rank ? tr('rk.n.' + it.rank) : premName(it.days);
      txt.append(el('span', 'gs-kick', tr('shop.featured')), el('h2', '', nm), el('p', '', it.rank ? tr('rk.' + it.rank + '.3') : it.days ? tr('shop.d.premium') : tr('shop.d.premiumLife')));
      const row = el('div', 'gs-sprow'), pr = el('div', 'gs-price sd'); const sps = el('strong', '', fmt(it.shard)); sps.prepend(gsIcon('shard', 22)); pr.append(sps, el('small', '', it.days ? tr('shop.perDay', { n: Math.round(it.shard / it.days) }) : tr('shop.oneTime'))); row.append(pr, itemBtn(it, nm)); txt.append(row);
      const ar = el('div', 'gs-sart'); ar.append(it.rank && window.rankImg ? window.rankImg(it.rank, 150) : gsIcon('crown', 150)); sp.append(txt, ar); hero.append(sp);
    }
    const wl = el('aside', 'gs-wallet'); wl.append(el('h3', '', tr('shop.wallet')));
    const mk = (cls, g, v, lab) => { const r = el('div', 'gs-bal ' + cls), ii = el('i'); ii.append(gsIcon(g, 24)); r.append(ii, el('b', '', fmt(v)), el('small', '', lab)); return r; };
    wl.append(mk('coin', 'coin', coin().bal, tr('shop.coin')), mk('shard', 'shard', shard().bal, tr('shop.shard')), btn(tr('shop.redeem'), 'solid', () => go('quest')));
    if (INFO) { const st = el('ul', 'gs-stat'), pl = me() && me().plan, ud = (ts) => new Date(ts).toLocaleDateString();
      [[!!pl, rankLine(pl)], [!!INFO.boost, INFO.boost ? tr('shop.boostOn', { d: ud(INFO.boost) }) : tr('shop.boostOff')], [!!INFO.title, INFO.title ? tr('shop.titleOn', { t: INFO.title.text || '—', d: ud(INFO.title.until) }) : tr('shop.titleOff')]].forEach(([on, t]) => st.append(el('li', on ? 'on' : '', t))); wl.append(st); }
    hero.append(wl); wrap.append(hero);
    const nav = el('nav', 'gs-tabs'); TABS.forEach(([id, k, g]) => { const b = btn('', id === tab ? 'on' : '', () => { tab = id; render(); }); const gi = el('i'); gi.append(gsIcon(g, 18)); b.append(gi, el('span', '', tr(k))); nav.append(b); }); wrap.append(nav);
    if (!INFO && tab !== 'decor') wrap.append(el('p', 'hint', tr('shop.oldSrv')));
    else if (tab === 'decor') wrap.append(decorSec());
    else if (tab === 'inv') wrap.append(invSec());
    else { const m = { premium: premiumSec, title: titleSec, boost: boostSec, pack: packSec }; if (tab === 'all') ['premium', 'title', 'boost', 'pack'].forEach((k) => wrap.append(m[k]())); else wrap.append(m[tab]()); }
    page.append(wrap);
  }
  window.__rkTab = (t) => { tab = t; };
  window.shop2 = true;
  const open = async () => { await load(); render(); };
  window.addEventListener('load', () => { window.shopOpen = open; });
  window.shopOpen = open;
  if (glory.onSocial) glory.onSocial((v) => { SO = v; if (!page.hidden && !busy) render(); });
  if (langHooks) langHooks.push(() => { if (!page.hidden) render(); });
})();
