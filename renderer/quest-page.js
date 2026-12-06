// Trang "Nhiệm vụ" riêng: nhập mã Shard, thưởng đăng nhập, thời gian chơi, nhiệm vụ ngày/tuần, cột mốc, luật tiền tệ.
(() => {
  'use strict';
  const shopBtn = document.querySelector('[data-nav="shop"]'), shopPage = $('#page-shop'); if (!shopBtn || !shopPage) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (txt, cls, fn) => { const b = el('button', cls, txt); b.type = 'button'; if (fn) b.onclick = fn; return b; };
  const NS = 'http://www.w3.org/2000/svg', fmt = (n) => Number(n || 0).toLocaleString('vi-VN');
  const errCode = (e) => { const m = /co_([a-z_]{3,20})/.exec(String((e && (e.code || e.message)) || e)); return m ? m[1] : ''; };

  const page = el('section', 'pad qp'); page.id = 'page-quest'; page.hidden = true; shopPage.parentNode.append(page);
  if (typeof pages !== 'undefined' && !pages.includes('quest')) pages.push('quest');

  // nút điều hướng: nhân bản nút Shop
  const nb = shopBtn.cloneNode(true); nb.dataset.nav = 'quest'; nb.removeAttribute('id');
  if (nb.hasAttribute('data-i18n')) nb.dataset.i18n = 'quest.nav';
  const lab = nb.querySelector('[data-i18n]'); if (lab) lab.dataset.i18n = 'quest.nav'; else if (!nb.hasAttribute('data-i18n')) { [...nb.childNodes].filter((n) => n.nodeType === 3).forEach((n) => n.remove()); const sp = el('span', ''); sp.dataset.i18n = 'quest.nav'; nb.append(sp); }
  const mkIcon = (src) => { const n = document.createElementNS(NS, 'svg'); if (src) [...src.attributes].forEach((a) => n.setAttribute(a.name, a.value)); else { n.setAttribute('width', '18'); n.setAttribute('height', '18'); n.setAttribute('fill', 'none'); n.setAttribute('stroke', 'currentColor'); n.setAttribute('stroke-width', '2'); n.setAttribute('stroke-linecap', 'round'); n.setAttribute('stroke-linejoin', 'round'); }
    n.setAttribute('viewBox', '0 0 24 24'); const p1 = document.createElementNS(NS, 'path'); p1.setAttribute('d', 'M9 11l2 2 4-4'); const r = document.createElementNS(NS, 'rect'); r.setAttribute('x', '4'); r.setAttribute('y', '4'); r.setAttribute('width', '16'); r.setAttribute('height', '16'); r.setAttribute('rx', '3'); n.append(r, p1); return n; };
  const ic = nb.querySelector('svg'); if (ic) ic.replaceWith(mkIcon(ic));
  else { let css = false; try { css = getComputedStyle(shopBtn, '::before').content !== 'none' || getComputedStyle(shopBtn, '::after').content !== 'none'; } catch (e) {} if (css) nb.prepend(mkIcon(null)); }   // icon của Shop nằm trong CSS: tự vẽ icon riêng
  // thanh icon dọc (stage.js) tự tạo icon theo data-nav và không có icon cho 'quest': thay chấm bằng icon danh sách nhiệm vụ
  const QD = 'M9 11l2 2 4-4M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1z';
  const fixRail = () => document.querySelectorAll('.stg-rb[data-p="quest"] svg').forEach((sv) => { const p = sv.querySelector('path'); if (p && p.getAttribute('d') !== QD) { sv.querySelectorAll('path,circle,rect,line').forEach((x, i) => { if (i) x.remove(); }); p.setAttribute('d', QD); } });
  new MutationObserver(fixRail).observe(document.body, { childList: true, subtree: true }); fixRail();
  nb.onclick = () => go('quest'); shopBtn.after(nb);
  if (typeof I18N !== 'undefined') I18N.apply();

  // chuyển go('quest') thành mở trang + tải dữ liệu
  if (window.navCat) { const on = window.navCat; window.navCat = (p) => on(p === 'quest' ? 'shop' : p); }   // trang Nhiệm vụ nằm cùng mục với Shop
  const og = window.go; window.go = (p) => { og(p); if (p === 'quest') setTimeout(window.questOpen); };

  let SO = null, busy = false, toastT = 0;
  const me = () => (SO && SO.me) || null, coin = () => (me() && me().coin) || null, shard = () => (me() && me().shard) || { bal: 0 };
  let note = null; const paint = () => { const m = page.querySelector('.qp-msg'); if (m) { m.textContent = note ? note.t : ''; m.className = 'qp-msg' + (note && note.bad ? ' bad' : ''); } };
  const say = (t, bad) => { note = t ? { t, bad } : null; paint(); clearTimeout(toastT); if (t) toastT = setTimeout(() => { note = null; paint(); }, 5000); };

  function redeemCard() {
    const c = el('div', 'qp-card qp-redeem'); c.append(el('h3', '', tr('quest.redeem')), el('p', 'qp-sub', tr('quest.redeemHint')));
    const row = el('div', 'qp-row'), inp = el('input'); inp.placeholder = 'GSH-XXXX-XXXX-XXXX'; inp.maxLength = 20; inp.autocomplete = 'off'; inp.spellcheck = false;
    inp.oninput = () => { const p = inp.selectionStart; inp.value = inp.value.toUpperCase(); inp.setSelectionRange(p, p); };
    const pst = btn(tr('quest.paste'), 'ghost', async () => { try { inp.value = (await navigator.clipboard.readText()).trim().toUpperCase(); } catch {} });
    const go1 = btn(tr('quest.redeemBtn'), 'solid', async () => {
      const code = inp.value.trim(); if (!/^GSH-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) { say(tr('w.e.bad_code'), true); return; }
      go1.disabled = true; try { const r = await glory.shardRedeem(code); inp.value = ''; say(tr('quest.redeemOk', { n: fmt((r && r.amount) || (r && r.value) || 0) })); await refresh(); }
      catch (e) { const k = 'w.e.' + errCode(e), t = tr(k); say(t === k ? tr('w.e.fail') : t, true); } go1.disabled = false;
    });
    inp.addEventListener('keydown', (e) => e.key === 'Enter' && go1.click()); row.append(inp, pst, go1);
    const bal = el('div', 'qp-bal'), bi = el('i'); bi.append(window.gsIcon ? window.gsIcon('shard', 30) : document.createTextNode('◆')); bal.append(bi, el('b', '', fmt(shard().bal)), el('small', '', tr('quest.shardBal')));
    c.append(row, bal, el('p', 'qp-sub', tr('quest.redeemWhere')), btn(tr('quest.toShop'), 'ghost', () => go('shop'))); return c;
  }
  function dailyCard() {
    const c = coin(); const d = el('div', 'qp-card'); d.append(el('h3', '', tr('sh.daily')));
    const cl = btn(c.daily.claimed ? tr('sh.claimed') : tr('sh.claim', { n: c.daily.next }), 'solid', async () => { if (busy) return; busy = true; try { const r = await glory.coinDaily(); say(tr('sh.claimOk', { n: r.amount })); } catch (e) { say(tr('sh.e.' + errCode(e)), true); } busy = false; await refresh(); });
    cl.disabled = c.daily.claimed; d.append(cl, el('div', 'qp-sub', tr('sh.streak', { n: c.daily.streak }))); return d;
  }
  function playCard() {
    const c = coin(); const p = el('div', 'qp-card'); p.append(el('h3', '', tr('sh.play'))); const bar = el('div', 'qp-bar'), fill = el('i'); fill.style.width = Math.min(100, Math.round((c.play.today / c.play.cap) * 100)) + '%'; bar.append(fill);
    p.append(bar, el('div', 'qp-sub', tr('sh.playInfo', { m: c.play.perCoinMin, cap: c.play.cap, n: c.play.today }))); if (c.play.boost) p.append(el('div', 'qp-boost', tr('quest.boost'))); return p;
  }
  function render() {
    page.replaceChildren(); const h = el('div', 'qp-head'); h.append(el('h2', '', tr('quest.title')), el('p', 'hint', tr('quest.sub'))); page.append(h);
    if (!SO || !SO.configured) { page.append(el('p', 'hint', tr('sh.nosrv'))); return; }
    if (!coin()) { page.append(window.gloryNeed(SO, window.questOpen)); return; }
    page.append(Object.assign(el('p', 'qp-msg'), {}));
    const g = el('div', 'qp-grid'); g.append(redeemCard(), dailyCard(), playCard()); page.append(g);
    const host = el('div', 'qp-eco'); page.append(host); if (window.ecoPanel) window.ecoPanel(host); paint();
  }
  async function refresh() { try { SO = await glory.socialState(); } catch {} render(); }
  window.questOpen = refresh;
  if (glory.onSocial) glory.onSocial((v) => { SO = v; if (!page.hidden && !busy && !document.activeElement.closest('.qp-row')) render(); });
  if (typeof langHooks !== 'undefined') langHooks.push(() => { if (!page.hidden) render(); });
})();
