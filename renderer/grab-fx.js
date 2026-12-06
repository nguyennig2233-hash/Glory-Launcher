// Túm cổ áo bạn bè: bấm giữ avatar rồi kéo lên là nhấc nhân vật 3D (skin thật) lên, đung đưa theo chuột.
// Thả tay -> rơi xuống đất, ngồi chóng mặt ~3 giây, phát sáng rồi biến mất. Nhân vật dựng bằng CSS 3D nên mỗi người một skin riêng.
(() => {
  'use strict';
  const U = 5, G = 2600, TAU = Math.PI * 2, DIZZY = 3.0;
  const tr = (k, v) => (typeof I18N !== 'undefined' ? I18N.tr(k, v) : k);
  const div = (cls) => { const d = document.createElement('div'); if (cls) d.className = cls; return d; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

  // ---- Skin ----
  const SKINS = new Map();
  const loadImg = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  function plainSkin(c) {                                         // dự phòng khi không tải được skin
    const x = c.getContext('2d'), f = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    f('#c69c6d', 0, 0, 32, 16); f('#5b3a1e', 8, 0, 16, 8); f('#5b3a1e', 0, 8, 32, 3); f('#fff', 10, 12, 2, 2); f('#fff', 14, 12, 2, 2); f('#3b3b8f', 12, 12, 1, 2); f('#3b3b8f', 16, 12, 1, 2);
    f('#00a8a8', 16, 16, 24, 16); f('#c69c6d', 40, 16, 16, 16); f('#c69c6d', 32, 48, 16, 16); f('#00a8a8', 40, 16, 16, 5); f('#00a8a8', 32, 48, 16, 5);
    f('#3c3e8e', 0, 16, 16, 16); f('#3c3e8e', 16, 48, 16, 16); f('#6b6b6b', 0, 28, 16, 4); f('#6b6b6b', 16, 60, 16, 4);
  }
  function loadSkin(name, id, sk) {
    const key = name + ':' + (sk || ''); if (SKINS.has(key)) return SKINS.get(key);
    const p = (async () => {
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false;
      let ok = false, lastSlim = null;
      try {
        const r = await window.glory.socialSkin(name, id, !!sk); if (typeof r.slim === 'boolean') lastSlim = r.slim; const url = URL.createObjectURL(new Blob([r.data], { type: 'image/png' })), im = await loadImg(url);
        x.drawImage(im, 0, 0); ok = im.width >= 64;
        if (im.height === 32) for (const [sx, sy, dx, dy] of [[0, 16, 16, 48], [40, 16, 32, 48]]) { x.save(); x.translate(dx + 16, dy); x.scale(-1, 1); x.drawImage(c, sx, sy, 16, 16, 0, 0, 16, 16); x.restore(); }
        URL.revokeObjectURL(url);
      } catch {}
      if (!ok) { x.clearRect(0, 0, 64, 64); plainSkin(c); }
      let slim = false; try { const d = x.getImageData(54, 20, 2, 12).data; slim = true; for (let i = 3; i < d.length; i += 4) if (d[i]) { slim = false; break; } } catch {}
      if (typeof lastSlim === 'boolean') slim = lastSlim;
      return { url: c.toDataURL('image/png'), slim };
    })();
    SKINS.set(key, p); if (SKINS.size > 24) SKINS.delete(SKINS.keys().next().value); return p;
  }

  // ---- Hộp có texture của skin ----
  const rectOf = (uv, w, h, d, f) => { const [u, v] = uv; return { front: [u + d, v + d, w, h], back: [u + 2 * d + w, v + d, w, h], right: [u, v + d, d, h], left: [u + d + w, v + d, d, h], top: [u + d, v, w, d], bottom: [u + d + w, v, w, d] }[f]; };
  function cube(w, h, d, uv, g, url) {
    const W = (w + 2 * g) * U, H = (h + 2 * g) * U, D = (d + 2 * g) * U, root = div('gb-cube');
    const T = { front: [W, H, `translateZ(${D / 2}px)`], back: [W, H, `rotateY(180deg) translateZ(${D / 2}px)`], right: [D, H, `rotateY(-90deg) translateZ(${W / 2}px)`], left: [D, H, `rotateY(90deg) translateZ(${W / 2}px)`], top: [W, D, `rotateX(90deg) translateZ(${H / 2}px)`], bottom: [W, D, `rotateX(-90deg) translateZ(${H / 2}px)`] };
    for (const f of Object.keys(T)) {
      const [fw, fh, tf] = T[f], r = rectOf(uv, w, h, d, f), sx = fw / r[2], sy = fh / r[3], e = div('gb-f gb-' + f);
      e.style.width = fw + 'px'; e.style.height = fh + 'px'; e.style.left = -fw / 2 + 'px'; e.style.top = -fh / 2 + 'px'; e.style.transform = tf;
      e.style.backgroundImage = `url(${url})`; e.style.backgroundSize = 64 * sx + 'px ' + 64 * sy + 'px'; e.style.backgroundPosition = `${-r[0] * sx}px ${-r[1] * sy}px`;
      root.append(e);
    }
    return root;
  }
  function joint(x, y, ...kids) { const j = div('gb-j'); j.style.left = x + 'px'; j.style.top = y + 'px'; j.append(...kids); return j; }
  const placed = (c, y) => { c.style.transform = `translate3d(0,${y}px,0)`; return c; };
  function build(sk) {
    const aw = sk.slim ? 3 : 4, u = sk.url, R = {};
    const part = (w, h, d, uv, ov, gO, cy) => { const a = div('gb-cube'); a.style.transform = `translate3d(0,${cy}px,0)`; a.append(cube(w, h, d, uv, 0, u), cube(w, h, d, ov, gO, u)); return a; };
    R.head = joint(0, 0, part(8, 8, 8, [0, 0], [32, 0], 0.5, -4 * U));
    R.rarm = joint(-(4 + aw / 2) * U, 0, part(aw, 12, 4, [40, 16], [40, 32], 0.25, 6 * U));
    R.larm = joint((4 + aw / 2) * U, 0, part(aw, 12, 4, [32, 48], [48, 48], 0.25, 6 * U));
    R.rleg = joint(-2 * U, 12 * U, part(4, 12, 4, [0, 16], [0, 32], 0.25, 6 * U));
    R.lleg = joint(2 * U, 12 * U, part(4, 12, 4, [16, 48], [0, 48], 0.25, 6 * U));
    R.body = joint(0, 0, part(8, 12, 4, [16, 16], [16, 32], 0.25, 6 * U), R.head, R.rarm, R.larm, R.rleg, R.lleg);
    return R;
  }

  // ---- Lò xo ----
  class Sp { constructor(v = 0) { this.v = v; this.w = 0; } to(t, k, d, dt) { const n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n; for (let i = 0; i < n; i++) { this.w += (k * (t - this.v) - d * this.w) * h; this.v += this.w * h; } return this.v; } }

  let cur = null, gone = new Set();
  window.GloryGrab = { gone: (id) => gone.has(id), active: () => !!cur, state: () => (cur ? cur.ph : ''), skin: loadSkin };

  async function run(info, P) {
    const sk = await loadSkin(info.name, info.id, info.sk); if (!sk) return;
    const layer = div('gb-layer'), wrap = div('gb-wrap'), stage = div('gb-stage'), shadow = div('gb-shadow'), bubble = div('gb-bubble'), stars = div('gb-stars');
    const rig = build(sk); stage.append(rig.body); wrap.append(stage); layer.append(shadow, wrap, bubble);
    for (let i = 0; i < 4; i++) { const s = div('gb-star'); s.textContent = i % 2 ? '✦' : '★'; stars.append(s); }
    rig.head.append(stars); stars.style.transform = `translate3d(0,${-8 * U - 6}px,0)`;
    document.body.append(layer); document.body.classList.add('gb-grabbing');
    const S = { th: new Sp(0), psi: new Sp(0), phi: new Sp(0), ra: [new Sp(0.3), new Sp()], la: [new Sp(-0.3), new Sp()], rl: [new Sp(), new Sp()], ll: [new Sp(), new Sp()], hd: [new Sp(0.2), new Sp(), new Sp()], bx: new Sp(), sit: 0 };
    const o = { x: 0, y: 0 }, sm = { x: P.x, y: P.y };                                                   // tâm xoay trong hệ nhân vật (gốc = cổ áo)
    const st = { ph: 'hang', t0: performance.now(), x: P.x, y: P.y, vx: 0, vy: 0, w: 0, th: 0, lx: P.x, ly: P.y, pvx: 0, t: 0, landed: 0, bounced: 0, say: 0, floor: 0 };
    cur = st; info.els.forEach((e) => e.classList.add('zl-gone'));
    let last = performance.now(), idle = 0;
    const say = (txt, ms) => { bubble.textContent = txt; bubble.classList.add('on'); clearTimeout(st.sayT); st.sayT = setTimeout(() => bubble.classList.remove('on'), ms || 1600); };
    const lines = () => [tr('zl.grab.h1'), tr('zl.grab.h2'), tr('zl.grab.h3'), tr('zl.grab.h4')];
    say(lines()[0], 1400);

    function loop(now) {
      if (cur !== st) return;
      const dt = Math.min(1 / 20, Math.max(0.001, (now - last) / 1000)); last = now; st.t += dt; const t = st.t, ph = st.ph, age = (now - st.t0) / 1000;
      if (ph === 'hang') {
        const kf = 1 - Math.exp(-dt * 36); sm.x += (P.x - sm.x) * kf; sm.y += (P.y - sm.y) * kf;   // điểm treo bám chuột mượt, không giật theo nhịp sự kiện chuột
        const nvx = (sm.x - st.lx) / dt, nvy = (sm.y - st.ly) / dt; st.lx = sm.x; st.ly = sm.y;
        const kv = 1 - Math.exp(-dt * 16); st.vx = lerp(st.vx, nvx, kv); st.vy = lerp(st.vy, nvy, kv); st.x = sm.x; st.y = sm.y;
        st.ax = lerp(st.ax || 0, clamp((st.vx - st.pvx) / dt, -6000, 6000), 1 - Math.exp(-dt * 20)); st.pvx = st.vx;
        const L = 95, n = 10, h = dt / n;
        for (let i = 0; i < n; i++) { const a = -(G / L) * Math.sin(st.th) - 1.3 * st.w + (st.ax / L) * Math.cos(st.th) * 1.1; st.w += a * h; st.th += st.w * h; }
        st.th = clamp(st.th, -2.6, 2.6);
        const sp = clamp(Math.hypot(st.vx, st.vy) / 1400, 0, 1) + clamp(Math.abs(st.w) / 6, 0, 1) * 0.6, act = clamp(0.3 + sp, 0, 1.4);
        S.psi.to(Math.sin(t * 1.3) * 0.5 + st.vx * 0.0004, 30, 4, dt); S.phi.to(clamp(-st.vy * 0.0003, -0.6, 0.6), 60, 8, dt);
        S.ra[0].to(0.3 + 0.9 * sp + Math.sin(t * 11) * 0.25 * act, 70, 7, dt); S.la[0].to(-(0.3 + 0.9 * sp) + Math.sin(t * 11 + 2) * 0.25 * act, 70, 7, dt);
        S.ra[1].to(Math.sin(t * 7) * 0.3 * act, 60, 7, dt); S.la[1].to(Math.sin(t * 7 + 1.5) * 0.3 * act, 60, 7, dt);
        S.rl[0].to(0.15 + Math.sin(t * 9) * 0.5 * act, 80, 8, dt); S.ll[0].to(0.15 + Math.sin(t * 9 + 2.6) * 0.5 * act, 80, 8, dt);
        S.rl[1].to(0.08 + 0.3 * sp, 60, 8, dt); S.ll[1].to(-0.08 - 0.3 * sp, 60, 8, dt);
        S.hd[0].to(0.28 + Math.sin(t * 5) * 0.08, 50, 7, dt); S.hd[2].to(-st.th * 0.35 + Math.sin(t * 7) * 0.1 * sp, 50, 7, dt); S.hd[1].to(Math.sin(t * 3) * 0.4 * act, 40, 6, dt);
        S.bx.to(0, 50, 8, dt);
        if (st.t - st.say > 1.5 && sp > 0.35) { st.say = st.t; say(lines()[(Math.random() * 4) | 0], 1200); }
      } else {
        // ---- không còn bị túm: rơi / ngồi / sáng / biến mất ----
        if (ph === 'fall' || ph === 'sit') {
          st.vy += G * dt; st.vx *= 1 - 1.4 * dt; st.x += st.vx * dt; st.y += st.vy * dt;
          if (st.x < 70) { st.x = 70; st.vx = Math.abs(st.vx) * 0.4; } else if (st.x > innerWidth - 70) { st.x = innerWidth - 70; st.vx = -Math.abs(st.vx) * 0.4; } st.th += st.w * dt; st.w *= 1 - 0.8 * dt;
          const reach = lerp(18 * U, 8.5 * U, S.sit);                           // từ tâm thân tới điểm thấp nhất
          if (st.y + reach >= st.floor) {
            st.y = st.floor - reach;
            if (!st.landed) { st.landed = t; st.ph = 'sit'; st.t0 = now; st.sitStart = t; st.w = 0; say(tr('zl.grab.land'), 1500); st.impact = Math.abs(st.vy); flash(layer); }
            if (st.vy > 260 && st.bounced < 1) { st.vy = -st.vy * 0.28; st.bounced++; } else st.vy = 0;
          }
          if (st.landed) {
            const s = t - st.sitStart; S.sit = ease(s / 0.45);
            st.th = lerp(st.th, Math.sin(t * 2.2) * 0.13 * ease(s / 0.8), Math.min(1, dt * 9)); st.w = 0;
            S.psi.to(0.55 + Math.sin(t * 1.7) * 0.15, 30, 5, dt); S.phi.to(0, 40, 8, dt);
            S.rl[0].to(1.35 * S.sit, 90, 10, dt); S.ll[0].to(1.35 * S.sit, 90, 10, dt); S.rl[1].to(0.28 * S.sit, 70, 9, dt); S.ll[1].to(-0.28 * S.sit, 70, 9, dt);
            S.ra[0].to(0.35 * S.sit, 70, 9, dt); S.la[0].to(-0.35 * S.sit, 70, 9, dt); S.ra[1].to(0.9 * S.sit, 70, 9, dt); S.la[1].to(0.9 * S.sit, 70, 9, dt);
            const dz = t * 4.6; S.hd[0].to(0.5 + Math.cos(dz) * 0.25, 60, 7, dt); S.hd[2].to(Math.sin(dz) * 0.5, 60, 7, dt); S.hd[1].to(Math.sin(dz * 0.5) * 0.5, 40, 6, dt); S.bx.to(0.2, 60, 8, dt);
            if (s > 0.5 && st.t - st.say > 1.6 && s < DIZZY - 0.4) { st.say = st.t; say(tr('zl.grab.dz'), 1300); }
            stars.style.opacity = s > 0.2 ? 1 : 0; const ang = t * 5.2; [...stars.children].forEach((e, i) => { const a = ang + (i * TAU) / 4; e.style.transform = `translate3d(${Math.cos(a) * 46}px,${Math.sin(t * 6 + i) * 4}px,${Math.sin(a) * 46}px) rotateY(${-a - S.psi.v + Math.PI / 2}rad)`; });
            if (s >= DIZZY) { st.ph = 'glow'; st.t0 = now; stars.style.opacity = 0; bubble.classList.remove('on'); burst(layer, 'ring'); }
          } else {                                                          // đang rơi: vung tay chân loạn xạ
            S.ra[0].to(2.2 + Math.sin(t * 14) * 0.5, 40, 6, dt); S.la[0].to(-2.2 + Math.sin(t * 14 + 1) * 0.5, 40, 6, dt); S.rl[0].to(Math.sin(t * 13) * 0.6, 60, 7, dt); S.ll[0].to(Math.sin(t * 13 + 2) * 0.6, 60, 7, dt);
            S.psi.to(st.vx * 0.001, 30, 5, dt); S.phi.to(0.2, 30, 6, dt); S.hd[2].to(-st.th * 0.2, 40, 7, dt);
          }
        } else if (ph === 'glow') {
          const g = clamp(age / 1.15, 0, 1); wrap.style.filter = `brightness(${1 + 2.4 * g}) saturate(${1 - 0.6 * g}) drop-shadow(0 0 ${10 + 36 * g}px rgba(255,200,64,${0.5 + 0.5 * g}))`;
          wrap.style.transform = `scale(${1 + 0.1 * Math.sin(g * Math.PI * 3)})`; wrap.style.transformOrigin = `${st.x}px ${st.y}px`;
          S.psi.to(0.55 + t * 0.4, 20, 5, dt); st.th = lerp(st.th, Math.sin(t * 2.2) * 0.13, Math.min(1, dt * 9));
          if (g >= 1) { st.ph = 'vanish'; st.t0 = now; burst(layer, 'pop'); }
        } else if (ph === 'vanish') {
          const g = clamp(age / 0.7, 0, 1); wrap.style.filter = `brightness(${3.4 + 3 * g}) saturate(0.4) drop-shadow(0 0 ${46 + 30 * g}px rgba(255,220,120,1))`;
          wrap.style.opacity = String(1 - ease(g)); wrap.style.transform = `translateY(${-30 * ease(g)}px) scale(${1 + 0.35 * ease(g)})`; wrap.style.transformOrigin = `${st.x}px ${st.y}px`;
          shadow.style.opacity = String(0.5 * (1 - g));
          if (g >= 1) return finish(layer, info);
        }
        if (ph === 'fall' && !st.landed) { /* đã xử lý ở trên */ }
      }
      apply(); requestAnimationFrame(loop);
    }
    function apply() {
      const cx = st.x, cy = st.y, a = st.ph === 'hang' ? [0, 0] : [0, 6 * U];
      o.x = a[0]; o.y = a[1];
      stage.style.transform = `translate3d(${cx}px,${cy}px,0) perspective(1100px) rotateY(${S.psi.v}rad) rotateX(${S.phi.v}rad) rotateZ(${st.th}rad) translate3d(${-o.x}px,${-o.y}px,0)`;
      rig.body.style.transform = `rotateX(${S.bx.v}rad)`;
      rig.rarm.style.transform = `rotateZ(${S.ra[0].v}rad) rotateX(${S.ra[1].v}rad)`; rig.larm.style.transform = `rotateZ(${S.la[0].v}rad) rotateX(${S.la[1].v}rad)`;
      rig.rleg.style.transform = `rotateZ(${S.rl[1].v}rad) rotateX(${S.rl[0].v}rad)`; rig.lleg.style.transform = `rotateZ(${S.ll[1].v}rad) rotateX(${S.ll[0].v}rad)`;
      rig.head.style.transform = `rotateX(${S.hd[0].v}rad) rotateY(${S.hd[1].v}rad) rotateZ(${S.hd[2].v}rad)`;
      const h = clamp((st.floor - st.y) / 400, 0, 1);                           // bóng trên sàn nhỏ/mờ dần khi nhân vật ở cao
      if (st.floor) { shadow.style.left = cx - 46 + 'px'; shadow.style.top = st.floor - 8 + 'px'; shadow.style.transform = `scale(${1 - 0.5 * h},${1 - 0.5 * h})`; shadow.style.opacity = String(st.ph === 'vanish' ? shadow.style.opacity : 0.55 * (1 - h)); }
      bubble.style.left = cx + 'px'; bubble.style.top = (st.ph === 'hang' ? cy - 10 * U - 56 : cy - 10 * U - 46) + 'px';
    }
    st.release = (vx, vy) => {
      if (st.ph !== 'hang') return;
      const c = Math.cos(st.th), s = Math.sin(st.th);                           // tâm xoay mới = giữa thân
      st.x = sm.x - s * 6 * U; st.y = sm.y + c * 6 * U; st.vx = clamp(vx * 0.6, -1100, 1100); st.vy = clamp(vy, -1400, 900); st.w = st.w * 0.7;
      st.floor = Math.max(innerHeight - 22, sm.y + 14 * U + 40); st.ph = 'fall'; st.t0 = performance.now(); document.body.classList.remove('gb-grabbing'); say(tr('zl.grab.fall'), 900);
    };
    st.abort = () => finish(layer, info, true);
    requestAnimationFrame(loop);
  }

  function flash(layer) { const e = div('gb-impact'); layer.append(e); setTimeout(() => e.remove(), 700); }
  function burst(layer, kind) {
    const st = cur; if (!st) return; const e = div('gb-burst ' + kind); e.style.left = st.x + 'px'; e.style.top = st.y - 2 * U + 'px'; layer.append(e);
    if (kind === 'pop') for (let i = 0; i < 18; i++) { const s = div('gb-spark'), a = (i / 18) * TAU + Math.random() * 0.3, r = 90 + Math.random() * 110; s.textContent = i % 3 ? '✦' : '✧'; s.style.left = st.x + 'px'; s.style.top = st.y - 2 * U + 'px'; s.style.setProperty('--dx', Math.cos(a) * r + 'px'); s.style.setProperty('--dy', Math.sin(a) * r - 40 + 'px'); s.style.animationDelay = Math.random() * 0.1 + 's'; layer.append(s); }
    setTimeout(() => e.remove(), 1400);
  }
  function finish(layer, info, quick) {
    if (cur && !quick) cur = null; else cur = null;
    document.body.classList.remove('gb-grabbing');
    const done = () => { layer.remove(); gone.delete(info.id); document.querySelectorAll('.zl-av[data-fid="' + CSS.escape(info.id) + '"]').forEach((e) => { e.classList.remove('zl-gone'); e.classList.remove('zl-back'); void e.offsetWidth; e.classList.add('zl-back'); setTimeout(() => e.classList.remove('zl-back'), 900); }); };
    if (quick) done(); else setTimeout(done, 250);
  }

  // ---- Nhận cử chỉ ----
  let down = null; const P = { x: 0, y: 0 };
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || cur || reduce()) return;
    const av = e.target.closest && e.target.closest('.zl-av[data-fname]'); if (!av || av.closest('.zl-dlg') || av.classList.contains('ghost')) return;
    down = { id: av.dataset.fid, name: av.dataset.fname, sk: av.dataset.sk || '', x: e.clientX, y: e.clientY }; P.x = e.clientX; P.y = e.clientY; loadSkin(down.name, down.id, down.sk);
  }, true);
  const clearDown = () => { down = null; };
  window.addEventListener('pointerup', clearDown, true); window.addEventListener('pointercancel', clearDown, true); window.addEventListener('blur', clearDown);
  document.addEventListener('dragstart', (e) => { if (e.target.closest && e.target.closest('.zl-av[data-fname]')) e.preventDefault(); }, true);   // ảnh avatar không bị trình duyệt kéo đi thay cử chỉ
  document.addEventListener('pointerover', (e) => { const av = e.target.closest && e.target.closest('.zl-av[data-fname]'); if (av && !av.classList.contains('ghost')) loadSkin(av.dataset.fname, av.dataset.fid, av.dataset.sk || ''); }, true);   // tải skin sẵn khi rê chuột vào
  window.addEventListener('pointermove', (e) => {
    P.x = e.clientX; P.y = e.clientY; if (!down) return;
    if (!(e.buttons & 1)) { down = null; return; }
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { const d = down; down = null; start(d); }   // kéo hướng nào ≥ 6 px cũng túm được
  }, true);
  const swallow = (e) => { e.stopPropagation(); e.preventDefault(); };
  function start(d) {
    gone.add(d.id); const els = [...document.querySelectorAll('.zl-av[data-fid="' + CSS.escape(d.id) + '"]')];
    const info = { ...d, els }; let released = false, hist = [];
    const rec = (e) => { P.x = e.clientX; P.y = e.clientY; const n = performance.now(); hist.push([n, e.clientX, e.clientY]); while (hist.length && n - hist[0][0] > 120) hist.shift(); };
    const up = () => {
      window.removeEventListener('pointermove', rec, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true);
      released = true; setTimeout(() => document.removeEventListener('click', swallow, true), 60);
      let vx = 0, vy = 0; if (hist.length > 1) { const a = hist[0], b = hist[hist.length - 1], dt = Math.max(0.016, (b[0] - a[0]) / 1000); vx = (b[1] - a[1]) / dt; vy = (b[2] - a[2]) / dt; }
      if (cur && cur.release) cur.release(vx, vy);
    };
    document.addEventListener('click', swallow, true); window.addEventListener('pointermove', rec, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
    document.body.classList.add('gb-grabbing');
    const sel = getSelection && getSelection(); if (sel) sel.removeAllRanges();
    run(info, P).then(() => { if (released && cur && cur.release) cur.release(0, 0); }).catch((e) => { console.error(e); gone.delete(d.id); els.forEach((x) => x.classList.remove('zl-gone')); document.body.classList.remove('gb-grabbing'); });
  }
})();
