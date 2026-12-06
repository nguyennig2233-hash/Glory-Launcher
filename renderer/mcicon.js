// Icon thật của Minecraft (khối / mặt quái / thư mục) lấy từ client jar qua main; cắt bằng canvas, nhớ trong bộ nhớ.
(() => {
  const cache = new Map();                                      // 'kind:id' -> dataURL | null
  const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  async function crop(r) {
    const im = await load(r.src); if (!im) return null;
    const c = document.createElement('canvas'), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    if (r.face && r.face.parts) {                                    // mặt ghép từ nhiều mảnh (Slime)
      const f = r.face, k = im.width / f.ref[0];
      c.width = f.size[0] * 4; c.height = f.size[1] * 4;                // 4x để giữ chi tiết mắt/miệng 1px khi ghép
      for (const [u, v, w, h, dx, dy] of f.parts) g.drawImage(im, u * k, v * k, w * k, h * k, dx * 4, dy * 4, w * 4, h * 4);
      return c.toDataURL();
    }
    let sx = 0, sy = 0, sw = im.width, sh = im.width;               // khối/vật phẩm: ô vuông trên cùng (bỏ khung hoạt ảnh phía dưới)
    if (r.face) { const [u, v, w, h, rw] = r.face, k = im.width / rw; sx = u * k; sy = v * k; sw = w * k; sh = h * k; }
    else if (im.height < im.width) sh = im.height;
    c.width = Math.max(1, Math.round(sw)); c.height = Math.max(1, Math.round(sh));
    g.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return c.toDataURL();
  }
  // Tải một nhóm id; trả về Map id -> dataURL (chỉ những id có thật trong game)
  async function fetchMany(kind, ids) {
    const need = [...new Set(ids)].filter((id) => !cache.has(kind + ':' + id));
    if (need.length && window.glory && glory.iconsGet) {
      let res = {}; try { res = (await glory.iconsGet(kind, need)) || {}; } catch {}
      const any = Object.keys(res).length > 0;                    // trả rỗng hoàn toàn = chưa thấy game: đừng nhớ là "không có", lần sau thử lại
      for (const id of need) { if (res[id]) cache.set(kind + ':' + id, await crop(res[id])); else if (any) cache.set(kind + ':' + id, null); }
    }
    const m = new Map(); for (const id of ids) { const u = cache.get(kind + ':' + id); if (u) m.set(id, u); }
    return m;
  }
  window.McIcon = { fetchMany, forget: () => cache.clear() };
})();
