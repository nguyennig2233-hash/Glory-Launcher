// Ghi cosmetic đang đeo vào instance để mod Glory Cosmetics đọc: config/glory-cosmetics/{manifest.json, models/<id>.json, tex/<id>.png}
// Định dạng mô hình xem renderer/cosmodel.js và mod-src/glory-cosmetics/SPEC.md. Chỉ ghi khi có dữ liệu mới từ máy chủ; mất mạng thì giữ bản cũ.
'use strict';
const fs = require('fs'), path = require('path');

// Dấu chân đang đeo -> config/glorypvp/footprint/{footprint.json, layer0..4.png (hoặc footprint.png kiểu cũ)} cho mod Glory PvP Client. Không đeo thì xóa file.
function footprintSync(instDir, data) {
  const dir = path.join(instDir, 'config', 'glorypvp', 'footprint'), jf = path.join(dir, 'footprint.json'), pf = path.join(dir, 'footprint.png');
  try {
    const it = (data.items || []).find((i) => i && i.slot === 'foot' && data.equip && data.equip.foot === i.id);
    const dec = (u) => (typeof u === 'string' ? Buffer.from(u.replace(/^data:image\/png;base64,/, ''), 'base64') : null);
    const okPng = (b) => b && b.length >= 40 && b.readUInt32BE(0) === 0x89504e47;
    const all = [jf, pf, ...Array.from({ length: 12 }, (_, i) => path.join(dir, 'layer' + i + '.png'))];
    if (it && it.fp && Array.isArray(it.fp.layers) && it.fp.layers.length) {
      const imgs = it.fp.layers.slice(0, 12).map((l) => dec(l.img));
      if (imgs.every(okPng)) {
        fs.mkdirSync(dir, { recursive: true });
        for (const f of all) if (fs.existsSync(f)) fs.unlinkSync(f);
        imgs.forEach((b, i) => fs.writeFileSync(path.join(dir, 'layer' + i + '.png'), b));
        fs.writeFileSync(jf, JSON.stringify({ id: it.id, ...it.fp, layers: it.fp.layers.slice(0, 12).map(({ img, ...r }) => r) }));
        return;
      }
    }
    const png = it ? dec(it.tex) : null;
    if (it && it.fp && okPng(png)) { fs.mkdirSync(dir, { recursive: true }); for (const f of all) if (fs.existsSync(f)) fs.unlinkSync(f); fs.writeFileSync(pf, png); fs.writeFileSync(jf, JSON.stringify({ id: it.id, ...it.fp })); }
    else for (const f of all) if (fs.existsSync(f)) fs.unlinkSync(f);
  } catch {}
}

function sync(instDir, data, log) {
  const dir = path.join(instDir, 'config', 'glory-cosmetics');
  if (!data) return false;
  const items = (data.items || []).filter((i) => i && /^[a-f0-9]{6,16}$/.test(i.id) && i.model && typeof i.tex === 'string');
  fs.mkdirSync(path.join(dir, 'models'), { recursive: true }); fs.mkdirSync(path.join(dir, 'tex'), { recursive: true });
  const keep = new Set(), man = { v: 1, equip: {}, items: {} };
  for (const i of items) {
    if (i.slot === 'foot') continue;
    const png = Buffer.from(i.tex.replace(/^data:image\/png;base64,/, ''), 'base64'); if (png.length < 40 || png.readUInt32BE(0) !== 0x89504e47) continue;
    fs.writeFileSync(path.join(dir, 'models', i.id + '.json'), JSON.stringify({ ...i.model, slot: i.slot }));
    fs.writeFileSync(path.join(dir, 'tex', i.id + '.png'), png); keep.add(i.id); man.items[i.id] = { slot: i.slot, name: i.name };
  }
  for (const s of ['head', 'back', 'armR', 'armL', 'legR', 'legL']) if (data.equip && keep.has(data.equip[s])) man.equip[s] = data.equip[s];
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(man, null, 1));
  for (const [sub, ext] of [['models', '.json'], ['tex', '.png']]) for (const f of fs.readdirSync(path.join(dir, sub))) if (f.endsWith(ext) && !keep.has(f.slice(0, -ext.length))) { try { fs.unlinkSync(path.join(dir, sub, f)); } catch {} }
  footprintSync(instDir, data);
  if (log) log(`Cosmetics: ${Object.keys(man.equip).length} worn`);
  return true;
}

// ---- Jar mod vẽ cosmetic trong game --------------------------------------------------------------------------------------------------
// Mỗi dòng game có một jar dựng sẵn (GitHub Actions "Build Glory Cosmetics") đặt ở resources/cosmetics/glory-cosmetics-<mc>-<số>.jar.
// Một jar chạy được cho cả một khoảng phiên bản (cùng cách vẽ). Bảng này PHẢI khớp `mcdep` trong mod-src/.../mcX_Y_Z/build.gradle (có test kiểm tra).
const RANGES = [
  ['1.16', '1.16.5', '1.16.5'], ['1.17', '1.17.1', '1.17.1'], ['1.18', '1.18.2', '1.18.2'], ['1.19', '1.19.2', '1.19.2'], ['1.19.3', '1.19.4', '1.19.4'],
  ['1.20', '1.20.1', '1.20.1'], ['1.20.2', '1.20.4', '1.20.4'], ['1.20.5', '1.20.6', '1.20.6'], ['1.21', '1.21.1', '1.21.1'],
  ['1.21.2', '1.21.3', '1.21.3'], ['1.21.4', '1.21.4', '1.21.4'], ['1.21.5', '1.21.5', '1.21.5'],
];
// Mod Glory Menu (menu chính + hình nền): chỉ từ 1.20 (cần DrawContext). Khớp mcdep của mod-src/glory-menu/mcX_Y_Z/build.gradle.
const MENU_RANGES = [['1.20', '1.20.1', '1.20.1'], ['1.20.2', '1.20.4', '1.20.4'], ['1.20.5', '1.20.6', '1.20.6'], ['1.21', '1.21.1', '1.21.1'], ['1.21.2', '1.21.4', '1.21.4'], ['1.21.5', '1.21.5', '1.21.5']];
const num = (v) => { const m = /^(\d+)\.(\d+)(?:\.(\d+))?$/.exec(String(v || '')); return m ? [+m[1], +m[2], +(m[3] || 0)] : null; };
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
/** Jar nào dùng cho phiên bản `ver` (vd "1.21", "1.20.4")? kind: 'cosmetics' (mặc định) hoặc 'menu'. Trả về tên project (vd "1.21.1") hoặc null nếu chưa hỗ trợ. */
function targetFor(ver, kind) {
  const v = num(ver); if (!v) return null;
  for (const [lo, hi, t] of (kind === 'menu' ? MENU_RANGES : RANGES)) if (cmp(v, num(lo)) >= 0 && cmp(v, num(hi)) <= 0) return t;
  return null;
}
/** Đường dẫn jar trong thư mục `dir` cho phiên bản `ver`, hoặc null (phiên bản chưa hỗ trợ, hoặc chưa có jar dựng sẵn). */
function jarFor(ver, dir, kind) {
  const k = kind === 'menu' ? 'menu' : 'cosmetics', t = targetFor(ver, k); if (!t || !fs.existsSync(dir)) return null;
  const re = new RegExp('^glory-' + k + '-' + t.replace(/\./g, '\\.') + '-[\\d.]+\\.jar$');
  const hit = fs.readdirSync(dir).filter((n) => re.test(n)).sort().pop();
  return hit ? path.join(dir, hit) : null;
}
module.exports = { sync, RANGES, MENU_RANGES, targetFor, jarFor };
