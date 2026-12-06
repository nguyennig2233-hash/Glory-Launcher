// Khung xem cosmetic 3D (WebGL riêng, không thư viện): hình nộm người chơi + các món đang đeo, xoay bằng chuột, và chụp ảnh nhỏ cho thẻ trong chợ.
// Toạ độ mô hình theo quy ước của renderer/cosmodel.js (khối Blockbench 16x16x16), đổi sang toạ độ người chơi: x_w = 8 - x, z_w = 8 - z, y_w = y + độ cao ô.
(function (root) {
  'use strict';
  // Điểm neo của từng vị trí đeo trong toạ độ người chơi (nhân vật quay mặt về +z, tay phải ở phía -x): giữa đáy của bộ phận đó
  const ANCHOR = { head: [0, 24, 0], back: [0, 12, 0], armR: [-6, 12, 0], armL: [6, 12, 0], legR: [-2, 0, 0], legL: [2, 0, 0] };
  const FOCUS = { head: [0, 31, 0, 78], back: [0, 17, 0, 104], armR: [-6, 12, 0, 84], armL: [6, 12, 0, 84], legR: [-2, 4, 0, 76], legL: [2, 4, 0, 76] };   // tâm nhìn và khoảng cách camera khi chụp ảnh nhỏ
  const SHADE = { up: 1, down: 0.5, north: 0.8, south: 0.8, east: 0.6, west: 0.6 };
  // Đỉnh của từng mặt (thứ tự khớp với UV: trái-trên, trái-dưới, phải-dưới, phải-trên), giống bảng của Minecraft
  const FV = {
    down: [[0, 0, 1], [0, 0, 0], [1, 0, 0], [1, 0, 1]], up: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]],
    north: [[1, 1, 0], [1, 0, 0], [0, 0, 0], [0, 1, 0]], south: [[0, 1, 1], [0, 0, 1], [1, 0, 1], [1, 1, 1]],
    west: [[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1]], east: [[1, 1, 1], [1, 0, 1], [1, 0, 0], [1, 1, 0]],
  };
  const D2R = Math.PI / 180;

  // ---- ma trận 4x4 (cột trước, như WebGL) ----
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = (2 * f * n) / (n - f); return o; };
  const look = (e, c) => {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = zz, xz = -zx; l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;                  // x = up(0,1,0) × z
    const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    const o = new Float32Array(16); o[0] = xx; o[1] = yx; o[2] = zx; o[4] = 0; o[5] = yy; o[6] = zy; o[8] = xz; o[9] = yz; o[10] = zz; o[15] = 1;
    o[4] = 0; o[12] = -(xx * e[0] + xz * e[2]); o[13] = -(yx * e[0] + yy * e[1] + yz * e[2]); o[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); return o;
  };

  // ---- hình học ----
  function pushQuad(out, v, uv, sh) { for (const i of [0, 1, 2, 0, 2, 3]) out.push(v[i][0], v[i][1], v[i][2], uv[i][0], uv[i][1], sh); }
  function boxGeo(out, a, b, color) {                                      // hộp màu đơn cho hình nộm / bệ đứng (ô UV 0,0 của ảnh trắng)
    for (const n of Object.keys(FV)) { const q = FV[n].map((p) => [p[0] ? b[0] : a[0], p[1] ? b[1] : a[1], p[2] ? b[2] : a[2]]); pushQuad(out, q, [[0, 0], [0, 0], [0, 0], [0, 0]], SHADE[n] * color); }
  }
  function modelGeo(model, slot, P) {
    const out = [], W = model.w || 64, H = model.h || 64, an = ANCHOR[slot] || ANCHOR.head, sp = SLOT_PART[slot];
    for (const e of model.els) {
      for (const n of Object.keys(FV)) {
        const q = e.fc[n]; if (!q) continue;
        const v = FV[n].map((p) => { const l = CosModel.xform([p[0] ? e.t[0] : e.f[0], p[1] ? e.t[1] : e.f[1], p[2] ? e.t[2] : e.f[2]], e, model.tf); const w = [an[0] - l[0], an[1] + l[1], an[2] - l[2]]; return sp && P ? rotP(sp, w, P) : w; });
        const u1 = q[0] / W, v1 = q[1] / H, u2 = q[2] / W, v2 = q[3] / H, k = ((q[4] || 0) / 90) | 0, cor = [[u1, v1], [u1, v2], [u2, v2], [u2, v1]];
        pushQuad(out, v, [0, 1, 2, 3].map((i) => cor[(i + k) % 4]), SHADE[n]);
      }
    }
    return new Float32Array(out);
  }
  // Người chơi có skin: dùng lại hộp và UV của Skin3D (cùng hệ toạ độ), cả lớp ngoài. Skin cũ 64x32: tay/chân trái dùng ảnh của bên phải.
  const SK_SH = { front: 0.9, back: 0.74, right: 0.8, left: 0.8, top: 1, bottom: 0.55 };

  // ---- tư thế tự do + giáp + vật cầm tay (texture lấy thẳng từ Minecraft, không vẽ) ----
  // P = { head, body, rarm, larm, rleg, lleg }, mỗi bộ phận là [ax, ay, az] độ, xoay lần lượt quanh trục x, y, z tại khớp của nó.
  // x: gập ra trước (+ với đầu/thân, âm với tay/chân đưa ra trước); y: xoay trái/phải; z: nghiêng / xoè ra. Thân kéo theo đầu và hai tay.
  const PIV = { head: [0, 24, 0], body: [0, 12, 0], rarm: [-6, 24, 0], larm: [6, 24, 0], rleg: [-2, 12, 0], lleg: [2, 12, 0] };
  const SLOT_PART = { head: 'head', back: 'body', armR: 'rarm', armL: 'larm', legR: 'rleg', legL: 'lleg' };
  const UPPER = { head: 1, body: 1, rarm: 1, larm: 1 };
  function rot3(pt, pv, a) {
    let x = pt[0] - pv[0], y = pt[1] - pv[1], z = pt[2] - pv[2], c, s, t;
    if (a[0]) { c = Math.cos(a[0] * D2R); s = Math.sin(a[0] * D2R); t = y * c - z * s; z = y * s + z * c; y = t; }
    if (a[1]) { c = Math.cos(a[1] * D2R); s = Math.sin(a[1] * D2R); t = x * c + z * s; z = -x * s + z * c; x = t; }
    if (a[2]) { c = Math.cos(a[2] * D2R); s = Math.sin(a[2] * D2R); t = x * c - y * s; y = x * s + y * c; x = t; }
    return [pv[0] + x, pv[1] + y, pv[2] + z];
  }
  function rotP(part, pt, P) {
    if (!P) return pt; let q = pt;
    if (part !== 'body' && P[part] && PIV[part]) q = rot3(q, PIV[part], P[part]);
    if (UPPER[part] && P.body) q = rot3(q, PIV.body, P.body);
    return q;
  }
  const OLD_UV = { head: [0, 0], body: [16, 16], rarm: [40, 16], larm: [40, 16], rleg: [0, 16], lleg: [0, 16] };
  // mảnh giáp -> [bộ phận, độ phồng]; mũ/áo/giày dùng ảnh layer 1, quần dùng layer 2 (đúng như game)
  const PIECES = { head: [['head', 1]], chest: [['body', 1], ['rarm', 1], ['larm', 1]], legs: [['body', 0.5], ['rleg', 0.5], ['lleg', 0.5]], feet: [['rleg', 1], ['lleg', 1]] };
  function armorGeo(piece, slim, texH, P) {
    const out = [], H = texH || 32, pm = {}; for (const p of Skin3D.parts(slim)) pm[p.n] = p;
    for (const [name, g] of PIECES[piece]) {
      const p = pm[name], bb = { part: name, m: p.p.map((v) => v - g), sz: p.s.map((v) => v + 2 * g), s: p.s, uv: OLD_UV[name] };
      for (const f of Skin3D.FACES) {
        const [x, y, w, h] = Skin3D.rect(bb, f), x1 = x / 64, y1 = y / H, x2 = (x + w) / 64, y2 = (y + h) / H;
        pushQuad(out, [Skin3D.corner(bb, f, 0, 0), Skin3D.corner(bb, f, 0, 1), Skin3D.corner(bb, f, 1, 1), Skin3D.corner(bb, f, 1, 0)].map((pt) => rotP(name, pt, P)), [[x1, y1], [x1, y2], [x2, y2], [x2, y1]], SK_SH[f]);
      }
    }
    return new Float32Array(out);
  }
  // chỉnh món cầm tay quanh bàn tay: roll (z) -> tilt (x) -> turn (y), rồi dời tiến/lên; tay trái lật dấu xoay/roll
  const HT0 = { rx: 0, ry: 46, rz: 0, s: 100, dz: 0, dy: 0 };
  const xform = (p, H, right, T) => {
    const sg = right ? 1 : -1, d = Math.PI / 180; let x = p[0] - H[0], y = p[1] - H[1], z = p[2] - H[2], c, s, t;
    if (T.rz) { c = Math.cos(sg * T.rz * d); s = Math.sin(sg * T.rz * d); t = x * c - y * s; y = x * s + y * c; x = t; }
    if (T.rx) { c = Math.cos(T.rx * d); s = Math.sin(T.rx * d); t = y * c - z * s; z = y * s + z * c; y = t; }
    if (T.ry) { c = Math.cos(sg * T.ry * d); s = Math.sin(sg * T.ry * d); t = x * c + z * s; z = -x * s + z * c; x = t; }
    return [H[0] + x, H[1] + y + T.dy, H[2] + z + T.dz];
  };
  // vật cầm tay: mỗi điểm ảnh không trong suốt thành một khối dày 1 điểm, giống cách game vẽ item; cầm ở bàn tay (bên phải = -x)
  function heldGeo(mask, hand, P, tt) {
    const T = { ...HT0, ...(tt || {}) }, { w, h, a } = mask, out = [], right = hand !== 'l', part = right ? 'rarm' : 'larm', H = [right ? -6 : 6, 10.4, 1.4], sz = (13.6 / w) * (T.s / 100), gx = (w * 3) / 16, gy = (h * 12) / 16;
    const ux = [0, 1, 2, 3].map(() => 0);
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
      if (a[v * w + u] < 40) continue;
      const z = H[2] + (u - gx) * sz, y = H[1] - (v - gy) * sz, uv = [(u + 0.5) / w, (v + 0.5) / h];
      const A = [H[0] - 0.5, y - sz, z], B = [H[0] + 0.5, y, z + sz];
      for (const n of Object.keys(FV)) { const q = FV[n].map((p) => rotP(part, xform([p[0] ? B[0] : A[0], p[1] ? B[1] : A[1], p[2] ? B[2] : A[2]], H, right, T), P)); pushQuad(out, q, [uv, uv, uv, uv], SHADE[n]); }
    }
    return new Float32Array(out);
  }
  function skinGeo(slim, tall, P) {
    const out = [], H = tall ? 64 : 32;
    const rot = (b, pt) => rotP(b.part, pt, P);
    for (const b of Skin3D.boxes(slim)) {
      let uv = b.uv; if (!tall) { if (b.layer && b.part !== 'head') continue; if (b.part === 'larm') uv = [40, 16]; if (b.part === 'lleg') uv = [0, 16]; }
      const bb = { ...b, uv };
      for (const f of Skin3D.FACES) {
        const [x, y, w, h] = Skin3D.rect(bb, f), x1 = x / 64, y1 = y / H, x2 = (x + w) / 64, y2 = (y + h) / H;
        pushQuad(out, [Skin3D.corner(bb, f, 0, 0), Skin3D.corner(bb, f, 0, 1), Skin3D.corner(bb, f, 1, 1), Skin3D.corner(bb, f, 1, 0)].map((pt) => rot(bb, pt)), [[x1, y1], [x1, y2], [x2, y2], [x2, y1]], SK_SH[f]);
      }
    }
    return new Float32Array(out);
  }
  const MAN = (() => {                                                     // hình nộm: bệ tròn + 6 khối, màu đá phấn để món đồ nổi bật
    const out = [], R = 11, N = 18;
    const Z = [[0, 0], [0, 0], [0, 0], [0, 0]];
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, x0 = Math.sin(a0) * R, z0 = Math.cos(a0) * R, x1 = Math.sin(a1) * R, z1 = Math.cos(a1) * R;
      pushQuad(out, [[0, 0, 0], [x0, 0, z0], [x1, 0, z1], [x1, 0, z1]], Z, 0.34);                      // mặt trên của bệ (tam giác quạt)
      pushQuad(out, [[x0, -1.2, z0], [x0, 0, z0], [x1, 0, z1], [x1, -1.2, z1]], Z, 0.22 + 0.1 * Math.abs(Math.sin(a0)));   // thành bệ
    }
    const ped = new Float32Array(out); out.length = 0;
    const part = (a, b, c) => boxGeo(out, a, b, c);
    part([-4, 24, -4], [4, 32, 4], 0.9); part([-4, 12, -2], [4, 24, 2], 0.8); part([-8, 12, -2], [-4, 24, 2], 0.74); part([4, 12, -2], [8, 24, 2], 0.74); part([-4, 0, -2], [0, 12, 2], 0.68); part([0, 0, -2], [4, 12, 2], 0.68);
    return { ped, body: new Float32Array(out) };
  })();

  const VS = 'attribute vec3 p;attribute vec2 t;attribute float s;uniform mat4 m;varying vec2 vt;varying float vs;void main(){vt=t;vs=s;gl_Position=m*vec4(p,1.0);}';
  const FS = 'precision mediump float;varying vec2 vt;varying float vs;uniform sampler2D tx;uniform vec3 tint;void main(){vec4 c=texture2D(tx,vt);if(c.a<0.1)discard;gl_FragColor=vec4(c.rgb*tint*vs,1.0);}';

  const SKIN = { src: null, slim: false };   // skin dùng chung cho mọi khung xem (đặt bằng Cosm3D.setSkin)
  function View(canvas, opt) {
    opt = opt || {}; const gl = canvas.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: !!opt.snap, premultipliedAlpha: false });
    if (!gl) throw new Error('no_webgl');
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const loc = { p: gl.getAttribLocation(pr, 'p'), t: gl.getAttribLocation(pr, 't'), s: gl.getAttribLocation(pr, 's'), m: gl.getUniformLocation(pr, 'm'), tint: gl.getUniformLocation(pr, 'tint'), tx: gl.getUniformLocation(pr, 'tx') };
    gl.enable(gl.DEPTH_TEST); gl.uniform1i(loc.tx, 0);
    const mkTex = (img) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const white = (() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; })();
    const buf = (arr) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return { b, n: arr.length / 6 }; };
    const ped = buf(MAN.ped), grey = buf(MAN.body); let skinBuf = null, skinTex = null, items = [], yaw = opt.yaw == null ? 0.6 : opt.yaw, pitch = opt.pitch == null ? 0.16 : opt.pitch, zoom = 1, raf = 0, last = 0, drag = null, dead = false, focus = [0, 22, 0, 118], spin = opt.spin !== false, bg = opt.bg || [0, 0, 0, 0];
    let LK = { P: null, gear: { pieces: {}, held: {}, skipHead: false } }, skinArgs = null, gearDraws = [];
    const PP = () => LK.P || (opt.pose ? {} : null);
    const draw = (b, tex, tint) => { gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform3fv(loc.tint, tint); gl.bindBuffer(gl.ARRAY_BUFFER, b.b); gl.vertexAttribPointer(loc.p, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(loc.t, 2, gl.FLOAT, false, 24, 12); gl.vertexAttribPointer(loc.s, 1, gl.FLOAT, false, 24, 20); gl.enableVertexAttribArray(loc.p); gl.enableVertexAttribArray(loc.t); gl.enableVertexAttribArray(loc.s); gl.drawArrays(gl.TRIANGLES, 0, b.n); };
    let frameCb = null;
    function frame() {
      const w = canvas.clientWidth | 0, h = canvas.clientHeight | 0; if (!w || !h) return; const dpr = Math.min(2, root.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(bg[0], bg[1], bg[2], bg[3]); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const d = focus[3] * zoom, e = [focus[0] + Math.sin(yaw) * Math.cos(pitch) * d, focus[1] + Math.sin(pitch) * d, focus[2] + Math.cos(yaw) * Math.cos(pitch) * d];
      gl.uniformMatrix4fv(loc.m, false, mul(persp(0.5, w / h, 1, 400), look(e, focus)));
      if (!opt.bare) { if (!opt.noPed) draw(ped, white, [0.82, 0.84, 0.9]); if (skinBuf && skinTex) draw(skinBuf, skinTex, [1, 1, 1]); else draw(grey, white, [0.82, 0.84, 0.9]); for (const g of gearDraws) draw(g.b, g.tex, g.tint); }
      for (const it of items) if (it.tex && it.geo) draw(it.geo, it.tex, [1, 1, 1]);
      if (frameCb) try { frameCb(); } catch {}
    }
    // opt.idle: chỉ vẽ lại khi có gì đổi (camera, skin, giáp, vật phẩm, kích thước) hoặc mỗi 2 giây cho chắc — nhân vật đứng yên thì GPU/CPU gần như không tốn
    const ids = new WeakMap(); let idn = 0, lastSig = '', lastDraw = 0;
    const oid = (o) => (!o ? 0 : typeof o !== 'object' && typeof o !== 'function' ? o : ids.get(o) || (ids.set(o, ++idn), idn));
    const sigOf = () => [canvas.clientWidth, canvas.clientHeight, yaw, pitch, zoom, focus.join(), oid(skinBuf), oid(skinTex), oid(gearDraws), gearDraws.length, items.length, bg.join()].concat(gearDraws.map((g) => oid(g.b) + ':' + oid(g.tex)), items.map((i) => oid(i.tex) + ':' + oid(i.geo))).join('|');
    function loop(ts) {
      if (dead) return; if (spin && !drag) yaw += (ts - (last || ts)) * 0.00042; last = ts;
      if (opt.idle && !spin) { const s = sigOf(); if (s !== lastSig || ts - lastDraw > 2000) { lastSig = s; lastDraw = ts; frame(); } } else frame();
      raf = requestAnimationFrame(loop);
    }
    let tool = null;   // khi có: kéo chuột trên khung gọi tool(dx, dy, e, cam) thay vì xoay camera
    const cam = () => ({ yaw, pitch, ppx: (2 * focus[3] * zoom * Math.tan(0.25)) / Math.max(1, canvas.clientHeight) });
    const down = (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch, lx: e.clientX, ly: e.clientY }; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); canvas.classList.add('grab'); };
    const move = (e) => {
      if (!drag) return;
      if (tool) { const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly; drag.lx = e.clientX; drag.ly = e.clientY; if (dx || dy) tool(dx, dy, e, cam()); return; }
      yaw = drag.yaw - (e.clientX - drag.x) * 0.01; pitch = Math.max(-0.5, Math.min(0.9, drag.pitch + (e.clientY - drag.y) * 0.006)); if (!raf) frame();
    };
    const up = () => { drag = null; canvas.classList.remove('grab'); };
    const wheel = (e) => { e.preventDefault(); zoom = Math.max(0.45, Math.min(1.4, zoom * (e.deltaY > 0 ? 1.08 : 0.92))); if (!raf) frame(); };
    if (!opt.snap) { canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', wheel, { passive: false }); }
    const texCache = new Map(), texSize = new Map();
    const texFor = (src) => new Promise((ok) => { if (texCache.has(src)) return ok(texCache.get(src)); const im = new Image(); im.onload = () => { const t = mkTex(im); texCache.set(src, t); texSize.set(src, [im.width, im.height]); ok(t); }; im.onerror = () => ok(null); im.src = src; });
    const masks = new Map();
    const maskOf = (src) => new Promise((ok) => { if (masks.has(src)) return ok(masks.get(src)); const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height).data, a = new Uint8Array(im.width * im.height); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; const m = { w: im.width, h: im.height, a }; masks.set(src, m); ok(m); }; im.onerror = () => ok(null); im.src = src; });
    function regen() {
      const P = PP();
      if (skinBuf && skinArgs) { gl.deleteBuffer(skinBuf.b); skinBuf = buf(skinGeo(skinArgs[0], skinArgs[1], P)); }
      for (const o of items) if (o.model) { if (o.geo) gl.deleteBuffer(o.geo.b); o.geo = buf(modelGeo(o.model, o.slot, P)); }
      for (const g of gearDraws) gl.deleteBuffer(g.b.b); gearDraws = []; const gr = LK.gear, slim = !!(skinArgs && skinArgs[0]);
      for (const [k, p] of Object.entries(gr.pieces)) { if (k === 'head' && gr.skipHead) continue; gearDraws.push({ b: buf(armorGeo(k, slim, p.h, P)), tex: p.tex, tint: p.tint }); }
      for (const [k, p] of Object.entries(gr.held)) { const g = heldGeo(p.mask, k, P, p.t); if (g.length) gearDraws.push({ b: buf(g), tex: p.tex, tint: [1, 1, 1] }); }
      if (!raf) frame();
    }
    const self = {
      // items: [{ slot, model, tex(dataURL) }]; trả về khi texture đã sẵn sàng
      async set(list) {
        const next = []; for (const i of list || []) { if (!i || !i.model || !i.tex) continue; const tex = await texFor(i.tex); if (dead) return; next.push({ tex, model: i.model, slot: i.slot, geo: tex ? buf(modelGeo(i.model, i.slot, PP())) : null }); }
        for (const o of items) if (o.geo) gl.deleteBuffer(o.geo.b); items = next; if (!raf) frame();
      },
      // Skin của người dùng cho hình nộm (data-URL PNG 64x64 hoặc 64x32); null = hình nộm xám
      async setSkin(src, slim) {
        if (!src) { skinBuf = skinTex = null; if (!raf) frame(); return; }
        const t = await texFor(src); if (dead || !t) return; const im = texSize.get(src) || [64, 64];
        if (skinBuf) gl.deleteBuffer(skinBuf.b); skinArgs = [!!slim, im[1] >= 64]; skinBuf = buf(skinGeo(skinArgs[0], skinArgs[1], PP())); skinTex = t; if (!raf) frame();
      },
      setFocus(slot) { focus = slot && FOCUS[slot] ? FOCUS[slot].slice() : [0, 22, 0, 118]; },
      // đổi tư thế (P = { head, body, rarm, larm, rleg, lleg } hoặc null); mọi hình học phụ thuộc tư thế được dựng lại
      onFrame(fn) { frameCb = typeof fn === 'function' ? fn : null; },
      // toạ độ điểm 3D (đơn vị khối) trên khung vẽ, tính bằng px CSS; null nếu nằm sau camera
      project(pt) {
        const w = canvas.clientWidth | 0, h = canvas.clientHeight | 0; if (!w || !h) return null;
        const d = focus[3] * zoom, e = [focus[0] + Math.sin(yaw) * Math.cos(pitch) * d, focus[1] + Math.sin(pitch) * d, focus[2] + Math.cos(yaw) * Math.cos(pitch) * d];
        const m = mul(persp(0.5, w / h, 1, 400), look(e, focus)), x = m[0] * pt[0] + m[4] * pt[1] + m[8] * pt[2] + m[12], y = m[1] * pt[0] + m[5] * pt[1] + m[9] * pt[2] + m[13], q = m[3] * pt[0] + m[7] * pt[1] + m[11] * pt[2] + m[15];
        return q <= 0 ? null : [(x / q * 0.5 + 0.5) * w, (1 - (y / q * 0.5 + 0.5)) * h];
      },
      setPose(P) { LK.P = P || null; regen(); },
      setHeldT(ht) { let ch = false; for (const k of ['r', 'l']) if (LK.gear.held[k] && ht && ht[k]) { LK.gear.held[k].t = ht[k]; ch = true; } if (ch) regen(); },
      // giáp + vật cầm tay: g = { pieces: { head|chest|legs|feet: { src, tint? } }, held: { r|l: { src } }, skipHead }; src = data-URL ảnh lấy từ Minecraft
      async setGear(g) {
        const out = { pieces: {}, held: {}, skipHead: !!(g && g.skipHead) };
        for (const k of Object.keys(PIECES)) { const p = g && g.pieces && g.pieces[k]; if (!p || !p.src) continue; const tex = await texFor(p.src); if (dead) return; if (tex) out.pieces[k] = { tex, src: p.src, h: (texSize.get(p.src) || [64, 32])[1], tint: p.tint || [1, 1, 1] }; }
        for (const k of ['r', 'l']) { const p = g && g.held && g.held[k]; if (!p || !p.src) continue; const tex = await texFor(p.src); if (dead) return; const im = await maskOf(p.src); if (tex && im) out.held[k] = { tex, mask: im, t: p.t || null }; }
        LK.gear = out; regen();
      },
      focusAt(f) { focus = f.slice(); if (!raf) frame(); }, setYaw(y) { yaw = y; }, spin(v) { spin = !!v; },
      setTool(fn) { tool = typeof fn === 'function' ? fn : null; canvas.classList.toggle('tool', !!tool); },
      start() { if (!raf && !dead) raf = requestAnimationFrame(loop); }, stop() { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; },
      draw: frame, canvas,
      destroy() { dead = true; this.stop(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('wheel', wheel); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    };
    if (SKIN.src) self.setSkin(SKIN.src, SKIN.slim);
    return self;
  }

  // Ảnh nhỏ cho thẻ chợ: một khung WebGL dùng chung, chụp xong trả về data-URL và lưu tạm theo id
  let snapView = null, snapSkin = null; const snapCache = new Map(), queue = [];
  let busy = false;
  async function pump() {
    if (busy) return; busy = true;
    while (queue.length) {
      const j = queue.shift();
      try {
        if (!snapView) { const c = document.createElement('canvas'); c.width = 220; c.height = 220; c.style.cssText = 'position:fixed;left:-9999px;width:220px;height:220px'; document.body.append(c); snapView = View(c, { snap: true, spin: false, yaw: 0.62, bg: [0, 0, 0, 0] }); snapView.stop(); }
        if (snapSkin !== SKIN.src) { snapSkin = SKIN.src; await snapView.setSkin(SKIN.src, SKIN.slim); }
        snapView.setFocus(j.slot); snapView.setYaw(0.62); await snapView.set([j]); snapView.draw();
        const url = snapView.canvas.toDataURL('image/png'); snapCache.set(j.id, url); j.ok(url);
      } catch { j.ok(''); }
    }
    busy = false;
  }
  function snapshot(id, slot, model, tex) { if (snapCache.has(id)) return Promise.resolve(snapCache.get(id)); return new Promise((ok) => { queue.push({ id, slot, model, tex, ok }); pump(); }); }

  // Đổi skin: ảnh nhỏ đã chụp với skin cũ bị bỏ để chụp lại
  function setSkin(src, slim) { if (SKIN.src === (src || null) && SKIN.slim === !!slim) return; SKIN.src = src || null; SKIN.slim = !!slim; snapCache.clear(); }
  root.Cosm3D = { View, snapshot, setSkin, ANCHOR, modelGeo };
})(typeof self !== 'undefined' ? self : this);
