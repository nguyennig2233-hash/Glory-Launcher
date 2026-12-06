// Khóa trang theo rank (rank-gate.js). Rank do MÁY CHỦ quyết định (socialState().me.rank); file này chỉ che trang chưa đủ rank.
// Chủ/staff và chế độ BETA (server trả rank netherite) luôn mở full. Chưa đăng nhập Glory thì không khóa (chưa biết rank).
(() => {
  'use strict';
  const IDS = ['coal', 'copper', 'iron', 'silver', 'gold', 'diamond', 'netherite'], COL = ['#6b7280', '#d9824a', '#c9ced8', '#e6edf7', '#ffd24a', '#5be3ff', '#b07cff'];
  const PAGE_MIN = { play: 1, mods: 1, tex: 1, accounts: 1, skins: 1, capes: 1, cosm: 1, stats: 2, friends: 2, quest: 2, pose: 3, menu: 3, character: 5 };   // khớp ranks.js (server)
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let me = null, cur = '';
  const lv = () => (!me ? 99 : me.dev || me.lvl > 0 ? 99 : me.rank ? me.rank.lv : me.plan ? 5 : 0);
  async function load() { try { const so = await glory.socialState(); me = so && so.configured !== false ? so.me || null : null; } catch { me = null; } }
  function clear(page) { page.querySelectorAll(':scope > .rk-lock').forEach((n) => n.remove()); }
  function lock(page, need) {
    clear(page); const id = IDS[need - 1]; if (getComputedStyle(page).position === 'static') page.style.position = 'relative';
    const box = el('div', 'rk-lock'), card = el('div', 'rk-lc'); card.style.setProperty('--rc', COL[need - 1]);
    const head = el('div', 'rk-lh'); const bd = el('span', 'rk-lbadge'); if (window.rankImg) bd.append(window.rankImg(id, 26)); bd.append(document.createTextNode(tr('rk.n.' + id))); head.append(bd, el('h2', '', tr('rk.lock', { n: tr('rk.n.' + id) })), el('p', '', tr('rk.lockSub', { n: tr('rk.n.' + id) })));
    const ul = el('ul', 'rk-lp'); for (let i = 0; i < 8; i++) { const t = tr('rk.' + id + '.' + i); if (t === 'rk.' + id + '.' + i) break; ul.append(el('li', '', t)); }
    const lad = el('div', 'rk-ladder'); IDS.forEach((r, i) => { const s = el('span', 'rk-step' + (i + 1 === need ? ' need' : '') + (i + 1 <= lv() ? ' have' : ''), tr('rk.n.' + r)); s.style.setProperty('--rc', COL[i]); lad.append(s); });
    const go2 = el('button', 'solid rk-go', tr('rk.openShop')); go2.type = 'button'; go2.onclick = () => { if (window.__rkTab) window.__rkTab('premium'); go('shop'); };
    card.append(head, ul, lad, go2); box.append(card); page.append(box);
  }
  function apply(p) {
    cur = p; const page = document.getElementById('page-' + p); if (!page) return; const need = PAGE_MIN[p] || 0;
    if (need && lv() < need) lock(page, need); else clear(page);
  }
  async function boot() {
    await load();
    const _go = window.go; if (typeof _go !== 'function' || _go.__rk) return;
    window.go = function (p) { const r = _go.apply(this, arguments); apply(p); return r; }; window.go.__rk = true;
    const open = [...document.querySelectorAll('section[id^="page-"]')].find((s) => !s.hidden); if (open) apply(open.id.slice(5));
    if (glory.onSocial) glory.onSocial((v) => { me = v && v.me ? v.me : me; if (cur) apply(cur); });
  }
  window.rankCap = (k, def) => { if (!me || me.dev || me.lvl > 0) return def; const v = me.rank && me.rank.cap ? me.rank.cap[k] : 0; return typeof def === 'number' ? Math.min(def, v || 0) : !!v; };
  window.rankLevel = lv; window.rankGateRefresh = async () => { await load(); if (cur) apply(cur); };
  window.addEventListener('load', () => setTimeout(boot, 400));
})();
