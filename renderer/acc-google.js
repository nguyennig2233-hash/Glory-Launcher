// Trang Tài khoản: nút đăng nhập Google, bảng đặt tên (không được trùng), tài khoản Google vào mục riêng
(() => {
  const btn = $('#g-login'), msg = $('#g-msg'), modal = $('#g-modal'), inp = $('#g-name'), ok = $('#g-ok'), er = $('#g-err');
  let busy = false, stage = 'browser', cancelBtn = null;
  const note = (t, cls) => { msg.hidden = !t; msg.textContent = t || ''; msg.className = 'hint' + (cls ? ' ' + cls : ''); };
  function paint() {
    $('#g-btn-t').textContent = busy ? tr(stage === 'server' ? 'fg.server' : 'fg.wait') : tr('fg.btn');
    btn.disabled = busy;
    if (busy && !cancelBtn) {
      cancelBtn = document.createElement('button'); cancelBtn.className = 'ghost'; cancelBtn.textContent = tr('gacc.cancel');
      cancelBtn.onclick = () => { glory.googleCancel(); closeModal(); };
      btn.after(cancelBtn);
    } else if (!busy && cancelBtn) { cancelBtn.remove(); cancelBtn = null; }
  }
  glory.onGoogleStage && glory.onGoogleStage((v) => { stage = v; if (busy) paint(); });
  const av = $('#g-av'), cnt = $('#g-cnt'), dlg = modal.querySelector('.g-dlg');
  function live() {
    const v = inp.value;
    cnt.textContent = v.length + '/16';
    const len = v.length >= 3 && v.length <= 16, chars = v.length > 0 && /^[A-Za-z0-9_]+$/.test(v);
    modal.querySelector('[data-r=len]').classList.toggle('ok', len);
    modal.querySelector('[data-r=chars]').classList.toggle('ok', chars);
    modal.querySelector('[data-r=uniq]').classList.toggle('ok', len && chars && !er.textContent.length);
    av.src = head(len && chars ? v : 'Steve');
    ok.disabled = !(len && chars);
  }
  inp.addEventListener('input', () => { er.hidden = true; er.textContent = ''; live(); });
  const focusInput = () => { inp.focus(); inp.select(); };
  function openModal() {
    er.hidden = true; er.textContent = ''; inp.value = ''; modal.hidden = false; live(); dlg.classList.remove('pop'); void dlg.offsetWidth; dlg.classList.add('pop');
    setTimeout(focusInput, 30); setTimeout(focusInput, 250);     // lấy lại bàn phím sau khi quay lại từ trình duyệt
  }
  function closeModal() { modal.hidden = true; }
  function done(r) {
    if (r && r.state) S = { ...S, ...r.state };
    const a = S.accounts.find((x) => x.id === S.selected);
    note(tr('gacc.ok', { n: a ? a.name : '' }), 'ok');
    render();
  }
  btn.onclick = async () => {
    if (busy) return;
    busy = true; stage = 'browser'; note(''); paint();
    try {
      const r = await glory.googleLogin('new');
      if (r && r.needName) openModal(); else if (r && r.ok) done(r);
    } catch (e) { note(clean(e), 'bad'); }
    busy = false; paint();
  };
  async function submit() {
    const name = inp.value.trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) { er.textContent = tr('gacc.badname'); er.hidden = false; return; }
    ok.disabled = true; er.hidden = true; busy = true; stage = 'server'; paint();
    try { const r = await glory.googleName(name, 'new'); if (r && r.ok) { closeModal(); done(r); } }
    catch (e) {
      const t = clean(e); er.textContent = t; er.hidden = false;
      if (/expired|Đăng nhập lại|hết hạn/i.test(t)) { closeModal(); note(t, 'bad'); }
      else { setTimeout(focusInput, 30); modal.querySelector('[data-r=uniq]').classList.remove('ok'); dlg.classList.remove('shake'); void dlg.offsetWidth; dlg.classList.add('shake'); }
    }
    ok.disabled = false; busy = false; paint(); live();
  }
  ok.onclick = submit;
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); else if (e.key === 'Escape') $('#g-cancel').click(); });
  $('#g-cancel').onclick = () => { glory.googleCancel(); closeModal(); busy = false; paint(); };
  langHooks.push(paint);
  paint();
})();
