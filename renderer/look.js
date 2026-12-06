// Trạng thái "dáng đứng + giáp + vật cầm tay" dùng chung cho trang Pose và giao diện Stage.
// Texture giáp và item được lấy thẳng từ file jar Minecraft của phiên bản đang chọn (và gói texture đang bật), không vẽ lại.
(() => {
  'use strict';
  const KEY = 'glory.stage.look', SKEY = 'glory.pose.saved';
  const rd = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const PARTS = ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg'];
  const mk = (o) => { const p = {}; for (const k of PARTS) p[k] = (o && o[k] ? o[k] : [0, 0, 0]).slice(); return p; };
  // [x, y, z] độ. x: đầu/thân gập ra trước (+), tay/chân đưa ra trước (âm). y: xoay. z: nghiêng / xoè ra (tay phải âm, tay trái dương)
  const PRESETS = {
    stand: mk({ rarm: [0, 0, -5], larm: [0, 0, 5], rleg: [0, 0, -2.5], lleg: [0, 0, 2.5] }),
    relaxed: mk({ head: [0, 10, 3], rarm: [8, 0, -3], larm: [-6, 0, 3], rleg: [-4, 0, -1.5], lleg: [5, 0, 1.5], body: [0, -4, 0] }),
    hero: mk({ rarm: [0, 0, -38], larm: [0, 0, 38], rleg: [0, 0, -9], lleg: [0, 0, 9], head: [-4, 0, 0] }),
    tpose: mk({ rarm: [0, 0, -90], larm: [0, 0, 90] }),
    fight: mk({ rarm: [-72, 0, -8], larm: [-55, 0, 12], rleg: [-18, 0, -4], lleg: [16, 0, 4], body: [6, -18, 0], head: [-6, 12, 0] }),
    walk: mk({ rarm: [-28, 0, 0], larm: [28, 0, 0], rleg: [26, 0, 0], lleg: [-26, 0, 0] }),
    run: mk({ rarm: [-55, 0, -4], larm: [50, 0, 4], rleg: [48, 0, 0], lleg: [-40, 0, 0], body: [12, 0, 0], head: [-10, 0, 0] }),
    wave: mk({ rarm: [0, 0, -150], larm: [0, 0, 5], rleg: [0, 0, -3], lleg: [0, 0, 3], head: [0, -8, -4] }),
    cheer: mk({ rarm: [0, 0, -160], larm: [0, 0, 160], rleg: [0, 0, -8], lleg: [0, 0, 8], head: [-12, 0, 0] }),
  };
  const ARMOR_MATS = ['leather', 'chainmail', 'iron', 'golden', 'diamond', 'netherite'], PIECES = ['head', 'chest', 'legs', 'feet'];
  const PIECE_ITEM = { head: 'helmet', chest: 'chestplate', legs: 'leggings', feet: 'boots' };
  const TOOL_MATS = ['wooden', 'stone', 'iron', 'golden', 'diamond', 'netherite'], TOOLS = ['sword', 'pickaxe', 'axe', 'shovel', 'hoe'];
  const EXTRAS = ['bow', 'crossbow_standby', 'trident', 'mace', 'fishing_rod', 'stick', 'golden_apple', 'totem_of_undying', 'ender_pearl', 'blaze_rod'];
  const clampN = (v, d) => { v = Number(v); return Number.isFinite(v) ? Math.max(-180, Math.min(180, v)) : d; };
  const cleanPose = (p) => { const o = mk(PRESETS.stand); if (p && typeof p === 'object') for (const k of PARTS) if (Array.isArray(p[k])) o[k] = [0, 1, 2].map((i) => clampN(p[k][i], 0)); return o; };
  const HT0 = { rx: 0, ry: 46, rz: 0, s: 100, dz: 0, dy: 0 }, HTR = { rx: [-180, 180], ry: [-180, 180], rz: [-180, 180], s: [40, 200], dz: [-8, 8], dy: [-8, 8] };
  const cleanHT = (t) => { const o = { ...HT0 }; if (t && typeof t === 'object') for (const k of Object.keys(HT0)) { const v = Number(t[k]); if (Number.isFinite(v)) o[k] = Math.max(HTR[k][0], Math.min(HTR[k][1], v)); } return o; };
  const def = () => ({ pose: mk(PRESETS.stand), preset: 'stand', armor: { head: '', chest: '', legs: '', feet: '' }, held: { r: '', l: '' }, ht: { r: { ...HT0 }, l: { ...HT0 } }, mirror: false });
  const clean = (o) => {
    const d = def(); if (!o || typeof o !== 'object') return d;
    if (o.pose && typeof o.pose === 'object') d.pose = cleanPose(o.pose);
    d.preset = typeof o.preset === 'string' && PRESETS[o.preset] ? o.preset : (o.pose && typeof o.pose === 'object' ? '' : 'stand');
    for (const k of PIECES) d.armor[k] = ARMOR_MATS.includes(o.armor && o.armor[k]) ? o.armor[k] : '';
    for (const k of ['r', 'l']) d.held[k] = typeof (o.held && o.held[k]) === 'string' && /^[a-z0-9_]{1,40}$/.test(o.held[k]) ? o.held[k] : '';
    for (const k of ['r', 'l']) d.ht[k] = cleanHT(o.ht && o.ht[k]);
    d.mirror = o.mirror === true; return d;
  };
  let st = clean(rd(KEY));
  const emit = () => window.dispatchEvent(new Event('glory-look'));
  const save = () => { wr(KEY, st); emit(); };

  // ---------- nguồn texture: jar Minecraft (+ gói texture đang bật) ----------
  let ctxC = null, ctxAt = 0; const urlC = new Map();
  async function ctx() {
    if (ctxC && Date.now() - ctxAt < 30000) return ctxC;
    const ts = await glory.texState(), ver = ts && ts.ver, active = (ts && ts.active) || '';
    const cat = new Set(await glory.texCatalog(ver));
    const key = ver + '|' + active; if (!ctxC || ctxC.key !== key) urlC.clear();
    ctxC = { key, ver, active, cat, style: cat.has('textures/entity/equipment/humanoid/iron.png') ? 'new' : 'old' }; ctxAt = Date.now(); return ctxC;
  }
  const armorKey = (m) => (m === 'golden' ? 'gold' : m);
  const armorRel = (c, mat, layer) => (c.style === 'new' ? `textures/entity/equipment/${layer === 2 ? 'humanoid_leggings' : 'humanoid'}/${armorKey(mat)}.png` : `textures/models/armor/${armorKey(mat)}_layer_${layer}.png`);
  const itemRel = (n) => `textures/item/${n}.png`;
  async function fetchUrls(c, rels) {
    const need = [...new Set(rels)].filter((r) => !urlC.has(r) && c.cat.has(r));
    for (let i = 0; i < need.length; i += 60) { const got = await glory.texGet(c.active, c.ver, need.slice(i, i + 60)); for (const r of need.slice(i, i + 60)) if (got && got[r]) urlC.set(r, 'data:image/png;base64,' + got[r].png); }
    const o = {}; for (const r of rels) if (urlC.has(r)) o[r] = urlC.get(r); return o;
  }
  // danh sách có sẵn trong phiên bản hiện tại (để ẩn món không tồn tại, vd. Mace ở bản cũ)
  async function available() {
    const c = await ctx(), has = (n) => c.cat.has(itemRel(n));
    const armor = {}; for (const m of ARMOR_MATS) armor[m] = c.cat.has(armorRel(c, m, 1)) && c.cat.has(armorRel(c, m, 2));
    const held = []; for (const m of TOOL_MATS) for (const t of TOOLS) if (has(m + '_' + t)) held.push(m + '_' + t); for (const e of EXTRAS) if (has(e)) held.push(e);
    return { ver: c.ver, style: c.style, armor, held };
  }
  const icons = async (names) => { const c = await ctx(); const rels = names.map(itemRel), m = await fetchUrls(c, rels); const o = {}; names.forEach((n, i) => { if (m[rels[i]]) o[n] = m[rels[i]]; }); return o; };
  // gear cho Cosm3D.View.setGear
  async function gear(opt) {
    const c = await ctx(), pieces = {}, held = {}, want = [];
    for (const k of PIECES) { const m = st.armor[k]; if (m) { const rel = armorRel(c, m, k === 'legs' ? 2 : 1); want.push(rel); pieces[k] = { rel, tint: m === 'leather' ? [0.627, 0.396, 0.251] : [1, 1, 1] }; } }
    for (const h of ['r', 'l']) if (st.held[h]) { const rel = itemRel(st.held[h]); want.push(rel); held[h] = { rel, t: { ...st.ht[h] } }; }
    const urls = await fetchUrls(c, want), out = { pieces: {}, held: {}, skipHead: !!(opt && opt.skipHead) };
    for (const k of Object.keys(pieces)) if (urls[pieces[k].rel]) out.pieces[k] = { src: urls[pieces[k].rel], tint: pieces[k].tint };
    for (const h of Object.keys(held)) if (urls[held[h].rel]) out.held[h] = { src: urls[held[h].rel], t: held[h].t };
    return out;
  }

  // ---------- nhân vật: skin của tài khoản + cosmetic đang đeo, rồi dáng/giáp/vật cầm tay ----------
  const vs = new WeakMap(); let busy = Promise.resolve();
  async function loadChar(view) {
    const m = vs.get(view) || {}; vs.set(view, m);
    const acc = (typeof S !== 'undefined' && S.accounts || []).find((a) => a.id === S.selected), key = acc ? acc.id : '-';
    if (key !== m.skin) {
      m.skin = key; const r = acc && glory.skinGet ? await glory.skinGet(acc.id).catch(() => null) : null; let png = r && r.png; const slim = !!(r && r.model === 'slim');
      if (!png && glory.skinDefault) png = await glory.skinDefault(false).catch(() => null);
      const src = png ? 'data:image/png;base64,' + png : null; Cosm3D.setSkin(src, slim); await view.setSkin(src, slim);
    }
    let mine = null; try { mine = glory.cosmMine ? await glory.cosmMine() : null; } catch {}
    const eq = (mine && mine.equip) || {}, k = JSON.stringify(eq);
    if (k !== m.cos) {
      m.cos = k; const list = [];
      for (const s of ['head', 'back', 'armR', 'armL', 'legR', 'legL']) if (eq[s]) { try { const it = await glory.cosmItem(eq[s]); if (it && it.model && it.tex) list.push({ slot: it.slot || s, model: it.model, tex: it.tex }); } catch {} }
      await view.set(list);
    }
    m.head = !!eq.head;
  }
  // đồng bộ một khung xem với trạng thái hiện tại; trả về { error } nếu không đọc được texture từ Minecraft
  function sync(view) {
    const run = async () => {
      try { await loadChar(view); } catch {}
      view.setPose(st.pose); if (view.setHeldT) view.setHeldT(st.ht); let error = '';
      try { await view.setGear(await gear({ skipHead: (vs.get(view) || {}).head })); } catch (e) { error = String((e && e.message) || e); await view.setGear(null); }
      return { error };
    };
    busy = busy.then(run, run); return busy;
  }

  window.GloryLook = {
    PARTS, PRESETS, ARMOR_MATS, PIECES, PIECE_ITEM, TOOL_MATS, TOOLS, EXTRAS,
    get: () => st, set(patch) { st = clean({ ...st, ...patch }); save(); }, setPose(p, preset) { st.pose = cleanPose(p); st.preset = preset || ''; save(); },
    setAngle(part, i, v) { st.pose[part][i] = clampN(v, 0); st.preset = ''; save(); },
    setMany(list) { for (const [part, i, v] of list) if (st.pose[part]) st.pose[part][i] = clampN(v, 0); st.preset = ''; save(); },
    setArmor(piece, mat) { st.armor[piece] = ARMOR_MATS.includes(mat) ? mat : ''; save(); }, setHeld(hand, name) { st.held[hand] = name || ''; save(); },
    setHeldT(hand, key, v) { if (st.ht[hand] && key in HT0) { st.ht[hand] = cleanHT({ ...st.ht[hand], [key]: v }); save(); } }, resetHeldT(hand) { st.ht[hand] = { ...HT0 }; save(); }, HT0, HTR,
    // độ cao (đơn vị khối) để đặt tên trên đầu: cao hơn khi đội cosmetic mũ hoặc giáp mũ
    headTop: (view) => 34.5 + ((vs.get(view) || {}).head ? 5.5 : 0) + (st.armor.head && !(vs.get(view) || {}).head ? 1 : 0),
    reset() { st = def(); save(); },
    saved: () => { const a = rd(SKEY); return Array.isArray(a) ? a.filter((x) => x && typeof x.name === 'string').slice(0, 24).map((x) => ({ name: x.name.slice(0, 30), pose: cleanPose(x.pose) })) : []; },
    saveAs(name) { const a = window.GloryLook.saved().filter((x) => x.name !== name); a.unshift({ name: String(name).slice(0, 30), pose: cleanPose(st.pose) }); wr(SKEY, a.slice(0, 24)); emit(); },
    remove(name) { wr(SKEY, window.GloryLook.saved().filter((x) => x.name !== name)); emit(); },
    available, icons, sync, armorRel,
  };
})();
