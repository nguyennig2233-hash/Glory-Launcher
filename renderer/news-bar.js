// Thanh thông báo của chủ dự án: hiện trên đầu launcher, người dùng bấm × để tắt (nhớ theo mã thông báo)
(() => {
  const bar = document.createElement('div'); bar.className = 'nb'; bar.hidden = true;
  const ic = document.createElement('i'); ic.textContent = '📢'; const tx = document.createElement('span'), x = document.createElement('button'); x.textContent = '×';
  bar.append(ic, tx, x); document.body.append(bar);
  let cur = null;
  const seen = () => { try { return localStorage.getItem('glory.news.seen'); } catch { return null; } };
  let mt = null;
  const show = (n) => {
    if (mt) { tx.textContent = (mt.msg ? mt.msg + ' · ' : '') + tr('soc.err.maintenance'); ic.textContent = '🛠'; bar.classList.add('nb-mt'); bar.hidden = false; document.body.classList.add('has-nb'); return; }
    ic.textContent = '📢'; bar.classList.remove('nb-mt'); cur = n && n.id ? n : null; if (!cur || seen() === cur.id) { bar.hidden = true; document.body.classList.remove('has-nb'); return; } tx.textContent = cur.text; bar.hidden = false; document.body.classList.add('has-nb'); };
  x.title = 'Close'; x.onclick = () => { if (cur) { try { localStorage.setItem('glory.news.seen', cur.id); } catch {} } bar.hidden = true; document.body.classList.remove('has-nb'); };
  langHooks.push(() => { x.title = tr('nb.close'); });
  const upd = (v) => { mt = v && v.maint && v.maint.on ? v.maint : null; show(v && v.news); };
  glory.socialState().then(upd).catch(() => {});
  glory.onSocial(upd);
})();
