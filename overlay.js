// Bảng nhỏ nổi trên game khi launcher đang thu nhỏ:
//  - cuộc gọi 1-1: tên, thời gian, trạng thái mic, phím tắt
//  - phòng voice nhóm: danh sách người trong phòng, viền sáng quanh người đang nói (chỉ đổi class, không vẽ lại toàn bộ nên rất nhẹ)
(() => {
  const $ = (id) => document.getElementById(id);
  let d = null, t = 0, rows = [];
  const fmt = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const paint = () => { if (d && d.t0 && !d.room) $('sb').textContent = fmt(Date.now() - d.t0); };
  function paintRoom(list, hint) {
    const ul = $('rm-l');
    while (rows.length < list.length) {
      const li = document.createElement('li'), im = document.createElement('img'), nm = document.createElement('b'), mc = document.createElement('i');
      im.alt = ''; li.append(im, nm, mc); ul.append(li); rows.push({ li, im, nm, mc, av: null });
    }
    while (rows.length > list.length) rows.pop().li.remove();
    list.forEach((m, i) => {
      const r = rows[i];
      if (r.av !== m.avatar) { r.av = m.avatar; r.im.src = m.avatar || ''; }
      if (r.nm.textContent !== m.name) r.nm.textContent = m.name;
      r.li.className = (m.speaking ? 'sp ' : '') + (m.muted ? 'mu' : '');
    });
    if ($('rm-h').textContent !== hint) $('rm-h').textContent = hint;
  }
  window.ov.on((x) => {
    d = x; clearInterval(t);
    const room = !!(x && x.room);
    $('ov').hidden = !x || room; $('rm').hidden = !room;
    if (!x) return;
    if (room) { paintRoom(x.room, x.hint || ''); return; }
    $('ov').className = 'ov ' + (x.ring ? 'ring' : x.t0 ? 'live' : '');
    $('av').src = x.avatar || ''; $('nm').textContent = x.name || ''; $('sb').textContent = x.sub || ''; $('hint').textContent = x.hint || '';
    $('mic').hidden = !x.t0; $('mic').className = 'mic' + (x.muted ? ' off' : '');
    if (x.t0) { paint(); t = setInterval(paint, 1000); }
  });
})();
