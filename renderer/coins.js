// Glory Coin: chip số dư ở thanh trên + trang Cửa hàng. Số dư và mọi giao dịch do máy chủ quyết định; trang này chỉ hiển thị và gửi yêu cầu.
(() => {
  'use strict';
  const page = $('#page-shop'), chip = $('#btn-coin'); if (!page || !chip) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (txt, cls, fn) => { const b = el('button', cls, txt); b.type = 'button'; if (fn) b.onclick = fn; return b; };
  const errTxt = (e) => { const m = /co_([a-z_]{3,20})/.exec(String((e && (e.code || e.message)) || e)); const t = m ? tr('sh.e.' + m[1]) : ''; return !t || t.startsWith('sh.e.') ? tr('sh.e.fail') : t; };
  let SO = null, shop = null, msgT = 0, busy = false;
  const coin = () => (SO && SO.me && SO.me.coin) || null;
  const say = (t, bad) => { const m = $('#sh-msg'); if (!m) return; m.textContent = t || ''; m.className = 'sh-msg' + (bad ? ' bad' : ''); clearTimeout(msgT); if (t) msgT = setTimeout(() => (m.textContent = ''), 6000); };

  function paintChip() {
    const c = coin(), configured = !!(SO && SO.configured);
    chip.hidden = !configured; if (!configured) return;
    chip.replaceChildren(); const i = window.gsIcon ? window.gsIcon('coin', 15) : el('i', '', '◈'); chip.append(i, el('span', '', c ? String(c.bal) : '0'));
    const sd = SO && SO.me && SO.me.shard; if (c && sd) { chip.append(el('span', 'sh-sep', '|'), (window.gsIcon ? window.gsIcon('shard', 15) : el('i', 'sh-sh', '◆')), el('span', '', String(sd.bal))); }
    chip.classList.toggle('off', !c); chip.title = c ? ((SO.me.shard) ? tr('sh2.chip', { c: c.bal, s: SO.me.shard.bal }) : tr('sh.chip', { n: c.bal })) : tr('sh.chipNo');
  }
  chip.onclick = () => go('shop');
  // Thông báo "chưa dùng được" dùng chung cho Shop và Cosmetic: nói đúng nguyên nhân (máy chủ cũ / chưa đăng nhập / tài khoản chưa xác minh) và có nút đăng nhập Google ngay tại chỗ
  window.gloryNeed = (so, again) => {
    const w = el('div', 'sh-need'), old = !!(so && so.me && !('coin' in so.me));
    w.append(el('p', 'hint', tr(old ? 'sh.oldSrv' : so && so.me ? 'sh.needV' : 'sh.need')));
    if (!old && glory.googleLogin && !(so && so.googleReady === false)) {
      const out = el('p', 'sh-msg bad'), b = btn(tr('sh.signG'), 'solid', async () => {
        b.disabled = true; out.textContent = '';
        try { const r = await glory.googleLogin('new'); if (r && r.needName) go('accounts'); else if (again) await again(); } catch (e) { out.textContent = String((e && e.message) || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''); }
        b.disabled = false;
      }); w.append(b, out);
    }
    return w;
  };

  async function loadShop() { try { shop = await glory.coinShop(); } catch { shop = null; } }
  function render() {
    if (window.shop2) return;   // trang Shop mới (shop2.js) tự vẽ
    page.replaceChildren(); const c = coin();
    const head = el('div'); head.append(el('h2', '', tr('sh.title')), el('p', 'hint', tr('sh.hint'))); page.append(head);
    if (!SO || !SO.configured) { page.append(el('p', 'hint', tr('sh.nosrv'))); return; }
    if (!c) { page.append(window.gloryNeed(SO, window.shopOpen)); return; }
    page.append(Object.assign(el('p', 'sh-msg'), { id: 'sh-msg' }));
    const top = el('div', 'sh-grid');
    const w = el('div', 'sh-card'); w.append(el('h3', '', tr('sh.balance')));
    const bal = el('div', 'sh-bal', String(c.bal)); bal.append(el('small', '', tr('sh.coin'))); w.append(bal, el('div', 'sh-sub', `${tr('sh.earned')}: ${c.earned} · ${tr('sh.spent')}: ${c.spent}`)); top.append(w);
    const sdv = SO.me.shard || { bal: 0, topped: 0, earned: 0, spent: 0 }, sc = el('div', 'sh-card shard'); sc.append(el('h3', '', tr('sh2.title')));
    const sb = el('div', 'sh-bal', String(sdv.bal)); sb.append(el('i', '', '◆')); const sa = el('div', 'sh-acts');
    sa.append(btn(tr('sh2.wallet'), 'solid', () => { window.__cmWallet = true; go('cosm'); }), btn(tr('sh2.market'), 'ghost', () => go('cosm')));
    sc.append(sb, el('div', 'sh-sub', tr('sh2.sub')), el('div', 'sh-sub', tr('sh2.stat', { t: sdv.topped, e: sdv.earned, s: sdv.spent })), sa); top.append(sc);
    const d = el('div', 'sh-card'); d.append(el('h3', '', tr('sh.daily')));
    const cl = btn(c.daily.claimed ? tr('sh.claimed') : tr('sh.claim', { n: c.daily.next }), 'solid', async () => { if (busy) return; busy = true; try { const r = await glory.coinDaily(); say(tr('sh.claimOk', { n: r.amount })); } catch (e) { say(errTxt(e), true); } busy = false; await loadShop(); render(); });
    cl.disabled = c.daily.claimed; d.append(cl, el('div', 'sh-sub', tr('sh.streak', { n: c.daily.streak }))); top.append(d);
    const p = el('div', 'sh-card'); p.append(el('h3', '', tr('sh.play'))); const bar = el('div', 'sh-bar'), fill = el('i'); fill.style.width = Math.round((c.play.today / c.play.cap) * 100) + '%'; bar.append(fill);
    p.append(bar, el('div', 'sh-sub', tr('sh.playInfo', { m: c.play.perCoinMin, cap: c.play.cap, n: c.play.today }))); top.append(p);
    const pv = el('div', 'sh-card'); pv.append(el('h3', '', tr('sh.preview'))); const row = el('div', 'sh-prev'), av = el('div', 'sh-av'), nm = el('div', 'sh-pn', (SO.me && (SO.me.name)) || tr('sh.you'));
    const items = (shop && shop.items) || [], val = (slot) => { const it = items.find((x) => x.id === c.equip[slot]); return it ? it.glyph || it.value : ''; };
    if (val('color')) nm.style.color = val('color'); if (val('badge')) nm.prepend(val('badge') + ' '); if (val('frame')) av.style.boxShadow = '0 0 0 3px ' + val('frame'); av.textContent = '☻'; row.append(av, nm); pv.append(row); top.append(pv);
    page.append(top); if (window.ecoPanel) window.ecoPanel(page);
    for (const kind of ['badge', 'color', 'frame']) {
      const list = items.filter((i) => i.kind === kind); if (!list.length) continue;
      const card = el('div', 'sh-card'); card.append(el('h3', '', tr('sh.k.' + kind))); const grid = el('div', 'sh-items');
      for (const it of list) {
        const own = c.owned.includes(it.id), on = c.equip[kind] === it.id, box = el('div', 'sh-item' + (on ? ' on' : '')), ico = el('div', 'sh-ico', it.glyph || '');
        if (kind === 'color') { ico.textContent = 'Aa'; ico.style.color = it.value; } if (kind === 'frame') { ico.textContent = '☻'; ico.style.boxShadow = '0 0 0 3px ' + it.value; }
        box.append(ico, el('b', '', tr('sh.i.' + it.id)));
        if (!own) { box.append(el('span', 'sh-price', `${it.price} ◈`)); const b = btn(tr('sh.buy'), 'solid', async () => { if (busy) return; busy = true; try { await glory.coinBuy(it.id); say(tr('sh.bought')); } catch (e) { say(errTxt(e), true); } busy = false; await loadShop(); render(); }); b.disabled = c.bal < it.price; box.append(b); }
        else box.append(btn(on ? tr('sh.unequip') : tr('sh.equip'), on ? 'ghost' : 'solid', async () => { try { await glory.coinEquip(kind, on ? '' : it.id); } catch (e) { say(errTxt(e), true); } await loadShop(); render(); }));
        grid.append(box);
      }
      card.append(grid); page.append(card);
    }
    const hl = el('div', 'sh-card'); hl.append(el('h3', '', tr('sh.history'))); const lg = el('div', 'sh-log');
    for (const x of c.log) { const r = el('div'); r.append(el('span', '', tr('sh.l.' + x.k) + (x.k === 'buy' ? ': ' + tr('sh.i.' + x.n) : x.k === 'daily' ? ' ' + x.n : '') + ' · ' + new Date(x.t).toLocaleDateString()), el('b', x.a > 0 ? 'pos' : 'neg', (x.a > 0 ? '+' : '') + x.a)); lg.append(r); }
    if (!c.log.length) lg.append(el('span', 'sh-sub', tr('sh.noLog'))); hl.append(lg); page.append(hl);
  }
  window.shopOpen = async () => { try { SO = await glory.socialState(); } catch {} paintChip(); if (coin()) await loadShop(); render(); };
  if (glory.onSocial) glory.onSocial((v) => { SO = v; paintChip(); if (!page.hidden && !busy) render(); });
  if (langHooks) langHooks.push(() => { paintChip(); if (!page.hidden) render(); });
  glory.socialState().then((v) => { SO = v; paintChip(); }).catch(() => {});
})();
