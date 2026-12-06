// Mô hình 3D để vẽ skin trực tiếp. Phần toán (hộp, UV, bắn tia chọn ô) tách riêng để test được bằng Node.
const Skin3D = (() => {
  const T = [0, 16, 0]; // điểm camera nhìn vào (giữa người)
  // Mỗi bộ phận: uv gốc lớp trong / lớp ngoài, kích thước w,h,d, góc nhỏ nhất p, độ phình g của lớp ngoài.
  // Nhân vật quay mặt về +z, tay phải của nhân vật ở phía -x.
  const parts = (slim) => {
    const aw = slim ? 3 : 4;
    return [
      { n: 'head', uv: [0, 0], ov: [32, 0], s: [8, 8, 8], p: [-4, 24, -4], g: 0.5 },
      { n: 'body', uv: [16, 16], ov: [16, 32], s: [8, 12, 4], p: [-4, 12, -2], g: 0.25 },
      { n: 'rarm', uv: [40, 16], ov: [40, 32], s: [aw, 12, 4], p: [-4 - aw, 12, -2], g: 0.25 },
      { n: 'larm', uv: [32, 48], ov: [48, 48], s: [aw, 12, 4], p: [4, 12, -2], g: 0.25 },
      { n: 'rleg', uv: [0, 16], ov: [0, 32], s: [4, 12, 4], p: [-4, 0, -2], g: 0.25 },
      { n: 'lleg', uv: [16, 48], ov: [0, 48], s: [4, 12, 4], p: [0, 0, -2], g: 0.25 },
    ];
  };
  const FACES = ['front', 'back', 'right', 'left', 'top', 'bottom'];
  const SHADE = { front: 0.88, back: 0.72, right: 0.8, left: 0.8, top: 1, bottom: 0.55 };
  const NORMAL = { front: [0, 0, 1], back: [0, 0, -1], right: [-1, 0, 0], left: [1, 0, 0], top: [0, 1, 0], bottom: [0, -1, 0] };

  function boxes(slim) {
    const out = [];
    for (const p of parts(slim)) for (let layer = 0; layer < 2; layer++) {
      const g = layer ? p.g : 0;
      out.push({ part: p.n, layer, m: p.p.map((v) => v - g), sz: p.s.map((v) => v + 2 * g), s: p.s, uv: layer ? p.ov : p.uv });
    }
    return out;
  }
  // Vùng ảnh (x,y,w,h) của một mặt trên tấm skin 64x64
  function rect(b, f) {
    const [u, v] = b.uv, [w, h, d] = b.s;
    switch (f) {
      case 'front': return [u + d, v + d, w, h];
      case 'back': return [u + 2 * d + w, v + d, w, h];
      case 'right': return [u, v + d, d, h];
      case 'left': return [u + d + w, v + d, d, h];
      case 'top': return [u + d, v, w, d];
      default: return [u + d + w, v, w, d];
    }
  }
  // (a,b) trong [0,1]: a chạy theo chiều ngang của ảnh, b chạy từ trên xuống dưới -> tọa độ 3D
  function corner(b, f, a, c) {
    const [x, y, z] = b.m, [W, H, D] = b.sz;
    switch (f) {
      case 'front': return [x + a * W, y + (1 - c) * H, z + D];
      case 'back': return [x + (1 - a) * W, y + (1 - c) * H, z];
      case 'right': return [x, y + (1 - c) * H, z + a * D];
      case 'left': return [x + W, y + (1 - c) * H, z + (1 - a) * D];
      case 'top': return [x + a * W, y + H, z + c * D];
      default: return [x + a * W, y, z + (1 - c) * D];
    }
  }
  // Ngược lại: điểm 3D trên mặt -> (a,b)
  function uvAt(b, f, P) {
    const [x, y, z] = b.m, [W, H, D] = b.sz;
    switch (f) {
      case 'front': return [(P[0] - x) / W, 1 - (P[1] - y) / H];
      case 'back': return [1 - (P[0] - x) / W, 1 - (P[1] - y) / H];
      case 'right': return [(P[2] - z) / D, 1 - (P[1] - y) / H];
      case 'left': return [1 - (P[2] - z) / D, 1 - (P[1] - y) / H];
      case 'top': return [(P[0] - x) / W, (P[2] - z) / D];
      default: return [(P[0] - x) / W, 1 - (P[2] - z) / D];
    }
  }
  function rayBox(o, d, b) {
    let t0 = -Infinity, t1 = Infinity, ax = -1, sg = 0;
    for (let i = 0; i < 3; i++) {
      const lo = b.m[i], hi = b.m[i] + b.sz[i];
      if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo || o[i] > hi) return null; continue; }
      let n = (lo - o[i]) / d[i], f = (hi - o[i]) / d[i], s = -1;
      if (n > f) { [n, f] = [f, n]; s = 1; }
      if (n > t0) { t0 = n; ax = i; sg = s; }
      if (f < t1) t1 = f;
      if (t0 > t1) return null;
    }
    if (t1 < 0 || ax < 0) return null;
    return t0 < 0 ? null : { t: t0, ax, sg };
  }
  const faceOf = (ax, sg) => (ax === 0 ? (sg < 0 ? 'right' : 'left') : ax === 1 ? (sg < 0 ? 'bottom' : 'top') : sg < 0 ? 'back' : 'front');
  // layer: 0 = lớp thân, 1 = lớp ngoài. Trả về ô (tx,ty) trên tấm skin hoặc null
  function pick(slim, layer, o, d) {
    let best = null;
    for (const b of boxes(slim)) {
      if (b.layer !== layer) continue;
      const h = rayBox(o, d, b);
      if (!h || (best && h.t >= best.t)) continue;
      const face = faceOf(h.ax, h.sg), P = [o[0] + d[0] * h.t, o[1] + d[1] * h.t, o[2] + d[2] * h.t];
      const [a, c] = uvAt(b, face, P), [rx, ry, rw, rh] = rect(b, face);
      const cl = (v, n) => Math.min(n - 1, Math.max(0, Math.floor(v * n)));
      best = { t: h.t, part: b.part, layer, face, box: b, x: rx + cl(a, rw), y: ry + cl(c, rh) };
    }
    return best;
  }

  // ---- Camera ----
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const FOV = (35 * Math.PI) / 180;
  function eyeOf(c) { const k = Math.cos(c.pitch); return [T[0] + c.dist * Math.sin(c.yaw) * k, T[1] + c.dist * Math.sin(c.pitch), T[2] + c.dist * Math.cos(c.yaw) * k]; }
  function basis(c) { const e = eyeOf(c), f = norm(sub(T, e)), s = norm(cross(f, [0, 1, 0])), u = cross(s, f); return { e, f, s, u }; }
  function rayAt(c, asp, nx, ny) {
    const { e, f, s, u } = basis(c), th = Math.tan(FOV / 2);
    return { o: e, d: norm([0, 1, 2].map((i) => f[i] + nx * th * asp * s[i] + ny * th * u[i])) };
  }
  function mvp(c, asp) {
    const { e, f, s, u } = basis(c);
    const view = [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s, e), -dot(u, e), dot(f, e), 1];
    const t = 1 / Math.tan(FOV / 2), n = 1, fa = 400;
    const pr = [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, (2 * fa * n) / (n - fa), 0];
    const o = new Array(16);
    for (let c2 = 0; c2 < 4; c2++) for (let r = 0; r < 4; r++) { let sum = 0; for (let k = 0; k < 4; k++) sum += pr[k * 4 + r] * view[c2 * 4 + k]; o[c2 * 4 + r] = sum; }
    return o;
  }

  // ---- WebGL ----
  function create(canvas) {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
    if (!gl) return null;
    const VS = 'attribute vec3 aPos;attribute vec2 aUV;attribute float aShade;uniform mat4 uMVP;varying vec2 vUV;varying float vShade;void main(){vUV=aUV;vShade=aShade;gl_Position=uMVP*vec4(aPos,1.0);}';
    const FS = 'precision mediump float;varying vec2 vUV;varying float vShade;uniform sampler2D uTex;uniform float uFlat;uniform float uBase;uniform vec4 uColor;void main(){if(uFlat>0.5){gl_FragColor=uColor;return;}vec4 c=texture2D(uTex,vUV);if(c.a<0.5){if(uBase>0.5){c=vec4(0.2,0.2,0.23,1.0);}else{discard;}}gl_FragColor=vec4(c.rgb*vShade,1.0);}';
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    const loc = (n) => gl.getUniformLocation(prog, n), at = (n) => gl.getAttribLocation(prog, n);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const buf = gl.createBuffer(), hbuf = gl.createBuffer();

    const st = { yaw: 0.6, pitch: 0.18, dist: 72, slim: false, showOuter: true, src: null, grid: false, dirty: true, hover: null, raf: 0, count: 0, baseVerts: 0 };
    function build() {
      const base = [], outer = [];
      for (const b of boxes(st.slim)) for (const f of FACES) {
        const [rx, ry, rw, rh] = rect(b, f), out = b.layer ? outer : base;
        const v = (a, c) => { const p = corner(b, f, a, c); out.push(p[0], p[1], p[2], (rx + a * rw) / 64, (ry + c * rh) / 64, SHADE[f]); };
        v(0, 0); v(1, 0); v(1, 1); v(0, 0); v(1, 1); v(0, 1);
      }
      st.baseVerts = base.length / 6; st.count = (base.length + outer.length) / 6;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...base, ...outer]), gl.STATIC_DRAW);
    }
    function attrs(b) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      for (const [n, sz, off] of [['aPos', 3, 0], ['aUV', 2, 12], ['aShade', 1, 20]]) { const l = at(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, sz, gl.FLOAT, false, 24, off); }
    }
    function draw() {
      st.raf = 0;
      const dpr = window.devicePixelRatio || 1, w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      if (st.src) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        if (st.dirty) {                                             // chỉ nạp lại texture khi ảnh đổi (không nạp mỗi lần xoay)
          st.dirty = false; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, st.src);
          // Ảnh có lưới (512x512) dùng mipmap để đường lưới không bị đứt nét khi thu nhỏ; ảnh thường giữ NEAREST cho pixel sắc
          if (st.grid) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
          else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        }
      }
      gl.uniformMatrix4fv(loc('uMVP'), false, new Float32Array(mvp(st, w / h)));
      gl.uniform1f(loc('uFlat'), 0); attrs(buf);
      gl.uniform1f(loc('uBase'), 1); gl.drawArrays(gl.TRIANGLES, 0, st.baseVerts);
      if (st.showOuter) { gl.uniform1f(loc('uBase'), 0); gl.drawArrays(gl.TRIANGLES, st.baseVerts, st.count - st.baseVerts); }
      if (st.hover) {
        const hv = st.hover, [rx, ry, rw, rh] = rect(hv.box, hv.face), n = NORMAL[hv.face];
        const a0 = (hv.x - rx) / rw, a1 = (hv.x + 1 - rx) / rw, b0 = (hv.y - ry) / rh, b1 = (hv.y + 1 - ry) / rh, v = [];
        for (const [a, c] of [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]) { const p = corner(hv.box, hv.face, a, c); v.push(p[0] + n[0] * 0.04, p[1] + n[1] * 0.04, p[2] + n[2] * 0.04, 0, 0, 1); }
        gl.bindBuffer(gl.ARRAY_BUFFER, hbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); attrs(hbuf);
        gl.uniform1f(loc('uFlat'), 1); gl.uniform4f(loc('uColor'), 1, 0.75, 0.18, 1); gl.drawArrays(gl.LINE_LOOP, 0, 4);
      }
    }
    const queue = () => { if (!st.raf) st.raf = requestAnimationFrame(draw); };
    build(); queue();
    return {
      setTexture(c, grid) { st.src = c; st.grid = !!grid; st.dirty = true; queue(); },
      setModel(slim) { if (slim !== st.slim) { st.slim = slim; build(); } queue(); },
      showOuter(v) { st.showOuter = v; queue(); },
      setHover(h) { st.hover = h; queue(); },
      orbit(dx, dy) { st.yaw -= dx * 0.01; st.pitch = Math.max(-1.3, Math.min(1.3, st.pitch + dy * 0.01)); queue(); },
      zoom(dir) { st.dist = Math.max(35, Math.min(140, st.dist * (dir > 0 ? 1.1 : 0.9))); queue(); },
      reset() { st.yaw = 0.6; st.pitch = 0.18; st.dist = 72; queue(); },
      pick(cx, cy, layer) {
        const r = canvas.getBoundingClientRect(), nx = ((cx - r.left) / r.width) * 2 - 1, ny = 1 - ((cy - r.top) / r.height) * 2;
        const { o, d } = rayAt(st, r.width / r.height, nx, ny);
        return pick(st.slim, layer, o, d);
      },
      redraw: queue,
    };
  }
  return { create, parts, boxes, rect, corner, pick, rayAt, FACES, NORMAL };
})();
if (typeof module !== 'undefined') module.exports = Skin3D;
