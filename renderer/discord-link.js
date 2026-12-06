// Liên kết Discord bằng mã xác thực 6 ký tự: gõ /verify trong Discord -> bot tạo mã (5 phút, dùng một lần) -> nhập mã vào đây
(() => {
  'use strict';
  const box = $('#dcl-box'); if (!box) return;
  I18N.extend('en', {
    'dcl.title': 'Link Discord', 'dcl.sub': 'Type /verify in our Discord, then enter the 6-character code here', 'dcl.code': 'Code, e.g. K7M2QX', 'dcl.paste': 'Paste', 'dcl.btn': 'Link Discord',
    'dcl.waking': 'Contacting the Glory bot… the first try can take up to a minute while it wakes up.', 'dcl.ok': 'Linked as {t}. Use /account in Discord to see your info.', 'dcl.linked': 'Linked: {t}',
    'dcl.privacy': 'The code is valid for 5 minutes and works once. Sends the code, your Minecraft name, account type (Microsoft / Crack), Glory Key status and role to the bot.',
    'dcl.e.code': 'The code is 6 letters or digits. Type /verify in the Glory Discord to get one.', 'dcl.e.code_bad': 'That code is not valid. Check it, or type /verify again for a new one.', 'dcl.e.expired': 'This code expired (codes last 5 minutes). Type /verify again for a new one.',
    'dcl.e.rate': 'Too many tries. Wait a minute and try again.', 'dcl.e.net': 'Could not reach the Glory bot. Check your internet and try again.', 'dcl.e.http': 'The bot answered with an error ({c}). Try again later.', 'dcl.e.other': 'Could not link Discord. Try again.',
    'dcl.e.empty': 'The clipboard has no 6-character code.',
  });
  I18N.extend('vi', {
    'dcl.title': 'Liên kết Discord', 'dcl.sub': 'Gõ /verify trong Discord của Glory, rồi nhập mã 6 ký tự vào đây', 'dcl.code': 'Mã, ví dụ K7M2QX', 'dcl.paste': 'Dán', 'dcl.btn': 'Link Discord',
    'dcl.waking': 'Đang liên hệ bot Glory… lần đầu có thể mất tới một phút vì bot đang thức dậy.', 'dcl.ok': 'Đã liên kết với {t}. Dùng /account trong Discord để xem thông tin.', 'dcl.linked': 'Đã liên kết: {t}',
    'dcl.privacy': 'Mã có hiệu lực 5 phút và chỉ dùng được một lần. Sẽ gửi cho bot: mã, tên nhân vật Minecraft, loại tài khoản (Microsoft / Crack), trạng thái Glory Key và chức vụ.',
    'dcl.e.code': 'Mã gồm 6 chữ cái hoặc chữ số. Gõ /verify trong Discord của Glory để lấy mã.', 'dcl.e.code_bad': 'Mã này không hợp lệ. Kiểm tra lại, hoặc gõ /verify lần nữa để lấy mã mới.', 'dcl.e.expired': 'Mã đã hết hạn (mã chỉ sống 5 phút). Gõ /verify lần nữa để lấy mã mới.',
    'dcl.e.rate': 'Bạn thử quá nhiều lần. Đợi một phút rồi thử lại.', 'dcl.e.net': 'Không kết nối được bot Glory. Kiểm tra mạng rồi thử lại.', 'dcl.e.http': 'Bot trả về lỗi ({c}). Thử lại sau.', 'dcl.e.other': 'Không liên kết được Discord. Hãy thử lại.',
    'dcl.e.empty': 'Bộ nhớ tạm không có mã 6 ký tự.',
  });
  I18N.apply(box);   // chữ của thẻ này được thêm sau lúc trang dịch xong, nên dịch lại ngay
  const acc = () => (S.accounts || []).find((a) => a.id === S.selected);
  const input = $('#dcl-code'), CODE = /^[A-Z0-9]{6}$/;
  const msg = (t, bad) => { const m = $('#dcl-msg'); m.textContent = t || ''; m.classList.toggle('bad', !!bad); };
  const errText = (e) => {
    const s = String((e && e.message) || e), h = s.match(/dc_http_(\d+)/);
    if (h) return tr('dcl.e.http', { c: h[1] });
    const k = ['code_bad', 'expired', 'rate', 'code', 'net'].find((x) => s.includes('dc_' + x)); return tr('dcl.e.' + (k || 'other'));
  };
  const clean = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  input.addEventListener('input', () => { const c = clean(input.value); if (c !== input.value) input.value = c; });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#dcl-btn').click(); });
  $('#dcl-paste').onclick = async () => {
    try { const t = clean(await navigator.clipboard.readText()); if (t.length === 6) { input.value = t; msg(''); input.focus(); } else msg(tr('dcl.e.empty'), true); } catch { msg(tr('dcl.e.empty'), true); }
  };
  async function refresh() {
    const a = acc(); box.hidden = !a; if (!a) return;
    try { const d = await glory.discordState(a.id); if (d) msg(tr('dcl.linked', { t: d.tag })); else msg(''); } catch {}
  }
  $('#dcl-btn').onclick = async () => {
    const a = acc(); if (!a) return; const code = clean(input.value);
    if (!CODE.test(code)) { msg(tr('dcl.e.code'), true); input.focus(); return; }
    const b = $('#dcl-btn'); b.disabled = true; msg(tr('dcl.waking'));
    try { const d = await glory.discordLink(a.id, { code }); input.value = ''; msg(tr('dcl.ok', { t: d.tag })); } catch (e) { msg(errText(e), true); } finally { b.disabled = false; }
  };
  const open = window.vipRefresh;
  window.vipRefresh = async (...a) => { const r = open ? await open(...a) : undefined; refresh(); return r; };
  langHooks.push(() => { const d = $('#dcl-msg'); if (!d.classList.contains('bad')) refresh(); });
  refresh();
})();
