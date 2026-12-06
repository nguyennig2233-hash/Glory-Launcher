// Trang Chỉ số: hồ sơ + hạng, số liệu của tài khoản đang chọn, top block / quái, bảng xếp hạng với bạn bè
(() => {
  const $ = (s) => document.querySelector(s);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const nf = new Intl.NumberFormat();
  let D = null, metric = 'blocks';
  const pretty = (id) => String(id).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const time = (m) => (m >= 60 ? tr('st.h', { h: Math.floor(m / 60), m: m % 60 }) : tr('st.m', { m }));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hạng theo số block đã đào (tên theo vật liệu cuốc)
  const RANKS = [[0, 'wood', '#b08a52'], [500, 'stone', '#9a9a9a'], [2500, 'iron', '#e6e6e6'], [10000, 'gold', '#ffd23a'], [30000, 'diamond', '#4aedd9'], [100000, 'netherite', '#8a6d8a']];
  function rankOf(n) { let i = 0; while (i + 1 < RANKS.length && n >= RANKS[i + 1][0]) i++; return i; }

  // Icon 16x16 sinh từ tên (cùng tên -> cùng hình): ô vuông có nhiễu, quái có thêm mắt
  const KNOWN = { stone: [125, 125, 125], deepslate: [76, 76, 86], dirt: [134, 96, 67], grass_block: [93, 155, 58], cobblestone: [133, 133, 133], cobbled_deepslate: [85, 85, 94], granite: [154, 107, 85], diorite: [190, 190, 192], andesite: [136, 136, 136], sand: [219, 207, 159], gravel: [131, 127, 126], netherrack: [122, 46, 46], oak_log: [107, 82, 48], spruce_log: [74, 51, 32], birch_log: [213, 210, 200], oak_planks: [184, 148, 95], sandstone: [216, 203, 155], obsidian: [20, 18, 30], tuff: [108, 109, 102], clay: [160, 166, 179], snow_block: [245, 250, 250], terracotta: [152, 94, 67], basalt: [75, 75, 80], blackstone: [42, 36, 41], end_stone: [219, 222, 158], coal_ore: [110, 110, 110], iron_ore: [135, 125, 120], gold_ore: [140, 135, 110], diamond_ore: [100, 130, 130], deepslate_diamond_ore: [70, 90, 95], deepslate_iron_ore: [85, 78, 78], deepslate_coal_ore: [64, 64, 70], copper_ore: [125, 125, 115] };
  const iconCache = {};
  function icon(id, mob) {
    const key = id + (mob ? '!' : ''); if (iconCache[key]) return iconCache[key];
    let h = 2166136261; for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    const rnd = () => ((h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296);
    const hue = (h >>> 8) % 360, c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
    const kn = !mob && KNOWN[id], base = mob ? [hue, 38, 36] : [hue, 28, 46];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (kn) { const d = Math.round((rnd() - 0.5) * 34); g.fillStyle = `rgb(${kn.map((v) => Math.max(0, Math.min(255, v + d))).join(',')})`; }
      else g.fillStyle = `hsl(${base[0]} ${base[1]}% ${base[2] + Math.round((rnd() - 0.5) * 16)}%)`;
      g.fillRect(x, y, 1, 1);
    }
    if (mob) { g.clearRect(0, 0, 16, 16); g.fillStyle = '#3a3d44'; g.fillRect(2, 2, 12, 12); g.fillStyle = '#8a8f99'; for (const [x, y, w, h] of [[6, 4, 4, 1], [10, 5, 1, 2], [8, 7, 2, 1], [7, 8, 1, 2], [7, 11, 1, 1]]) g.fillRect(x, y, w, h); }   // chưa có texture thật: dấu ? trung tính, không vẽ mặt giả
    return (iconCache[key] = c.toDataURL());
  }

  function countTo(node, to, fmt = (v) => nf.format(v)) {
    if (reduce || to < 2) { node.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = Math.min(1200, 400 + Math.log10(to + 1) * 180);
    const step = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); node.textContent = fmt(Math.round(to * e)); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  // Không lấy được icon thật -> báo rõ lý do ngay trên trang thay vì lặng lẽ dùng icon dự phòng
  async function iconNote() {
    const d = window.glory && glory.iconsDiag ? await glory.iconsDiag().catch(() => null) : null, m = $('#st-msg');
    if (!d || !m || d.ok) return;
    m.textContent = tr('st.noicons', { p: d.root + '/versions', n: d.jars.length }); m.hidden = false;
  }
  function bars(ul, list, mob) {
    ul.replaceChildren();
    if (!list.length) { ul.append(el('li', 'none', tr('st.none'))); return; }
    const real = [];
    const max = list[0].count;
    list.forEach((r) => {
      const li = el('li'), im = el('img', 'bi'), mid = el('div', 'mid'), bar = el('div', 'bar'), i = el('i'); im.src = icon(r.id, mob); im.alt = ''; bar.append(i);
      mid.append(el('span', '', pretty(r.id)), bar);
      li.append(im, mid, el('b', '', nf.format(r.count)));
      real.push([r.id, im]);
      ul.append(li); requestAnimationFrame(() => requestAnimationFrame(() => (i.style.width = Math.max(4, (r.count / max) * 100) + '%')));
    });
    // Thay icon dự phòng bằng icon thật của Minecraft (mặt quái / texture khối) nếu game đã được tải
    if (window.McIcon) McIcon.fetchMany(mob ? 'mob' : 'block', real.map((x) => x[0])).then((m) => real.forEach(([id, im]) => { if (m.has(id) && im.isConnected) { im.src = m.get(id); im.classList.add('real'); } if (!m.size) iconNote(); }));
  }
  function hero() {
    const box = $('#st-hero'); box.replaceChildren();
    const ri = rankOf(D.blocksMined), [from, key, col] = RANKS[ri], next = RANKS[ri + 1];
    box.style.setProperty('--rank', col);
    const av = el('img', 'sh-av'); av.alt = ''; av.src = `https://minotar.net/armor/bust/${encodeURIComponent(D.name)}/96`;
    const info = el('div', 'sh-info');
    const nm = el('b', 'sh-name', D.name); if (D.premium) nm.append(' ', el('i', 'prem', '✔'));
    const rk = el('span', 'sh-rank', tr('st.rank.' + key)); rk.style.color = col;
    info.append(nm, rk);
    const pct = next ? Math.min(100, ((D.blocksMined - from) / (next[0] - from)) * 100) : 100;
    const xp = el('div', 'sh-xp'), fill = el('i'); xp.append(fill);
    info.append(xp, el('span', 'sh-next', next ? tr('st.next', { n: nf.format(next[0] - D.blocksMined), r: tr('st.rank.' + next[1]) }) : tr('st.maxrank')));
    requestAnimationFrame(() => requestAnimationFrame(() => (fill.style.width = pct + '%')));
    const big = el('div', 'sh-big'); const t = el('b', '', '0'); big.append(t, el('span', '', tr('st.time'))); countTo(t, D.playMinutes, time);
    box.append(av, info, big);
  }

  const val = (s, m) => (m === 'blocks' ? s.blocksMined : m === 'dist' ? s.distanceBlocks : m === 'kills' ? s.kills : s.playMinutes) || 0;
  const fmtV = (v, m) => (m === 'time' ? time(v) : nf.format(v));
  const MEDAL = ['#ffd23a', '#d7dde4', '#cd8a4b'];

  async function leaderboard() {
    const ol = $('#st-lb-list'); ol.replaceChildren();
    let so = null; try { so = await glory.socialState(); } catch {}
    const rows = [];
    if (D && !D.error) rows.push({ name: D.name, me: true, premium: D.premium, s: { blocksMined: D.blocksMined, distanceBlocks: D.distanceBlocks, kills: D.mobKills + D.playerKills, playMinutes: D.playMinutes } });
    if (so && so.connected) for (const f of so.friends) if (f.stats) rows.push({ name: f.name, premium: f.premium, s: f.stats });
    $('#st-lb-empty').hidden = rows.length > 1;
    rows.sort((a, b) => val(b.s, metric) - val(a.s, metric));
    const max = Math.max(1, ...rows.map((r) => val(r.s, metric)));
    rows.forEach((r, i) => {
      const li = el('li', (r.me ? 'me ' : '') + (i < 3 ? 'top' : '')); li.style.animationDelay = i * 40 + 'ms';
      const rk = el('span', 'rk', i + 1); if (i < 3) rk.style.setProperty('--m', MEDAL[i]);
      const im = el('img'); im.alt = ''; im.src = `https://minotar.net/helm/${encodeURIComponent(r.name)}/40`;
      const mid = el('div', 'mid'), nm = el('span', 'nm', r.me ? `${r.name} (${tr('st.you')})` : r.name); if (r.premium) nm.append(' ', el('i', 'prem', '✔'));
      const bar = el('div', 'bar'), f = el('i'); bar.append(f); mid.append(nm, bar);
      li.append(rk, im, mid, el('em', '', fmtV(val(r.s, metric), metric)));
      ol.append(li); requestAnimationFrame(() => requestAnimationFrame(() => (f.style.width = Math.max(3, (val(r.s, metric) / max) * 100) + '%')));
    });
  }

  const TILES = [['blocks', 'diamond-ore'], ['dist', 'grass-side'], ['mobs', 'cobble'], ['pk', 'planks'], ['deaths', 'heart']];
  async function load() {
    $('#st-refresh').disabled = true;
    try { D = await glory.statsGet(); } catch { D = { error: 'x' }; }
    $('#st-refresh').disabled = false;
    if (D.error) { $('#st-main').hidden = true; $('#st-msg').hidden = false; $('#st-msg').textContent = tr('st.noacc'); return; }
    $('#st-msg').hidden = true; $('#st-main').hidden = false;
    $('#st-hint').textContent = tr('st.hint', { n: D.name }) + ' ' + tr('st.note') + ' ' + tr('st.worlds', { n: D.worlds });
    hero();
    const vals = { blocks: D.blocksMined, dist: D.distanceBlocks, mobs: D.mobKills, pk: D.playerKills, deaths: D.deaths, time: D.playMinutes };
    const box = $('#st-tiles'); box.replaceChildren();
    TILES.forEach(([k, tex], i) => {
      const c = el('div', 'st-tile'); c.style.animationDelay = i * 60 + 'ms';
      const ic = el('i', 'st-ic'); ic.dataset.t = tex;
      const b = el('b', '', '0'); c.append(ic, b, el('span', '', tr('st.' + k))); box.append(c);
      countTo(b, vals[k]);
    });
    bars($('#st-top-blocks'), D.topBlocks, false); bars($('#st-top-mobs'), D.topMobs, true);
    leaderboard();
  }
  document.querySelectorAll('#st-metric button').forEach((b) => (b.onclick = () => {
    metric = b.dataset.m; document.querySelectorAll('#st-metric button').forEach((x) => x.classList.toggle('on', x === b)); leaderboard();
  }));
  $('#st-refresh').onclick = load;
  window.statsOpen = load;
  langHooks.push(() => { if (!$('#page-stats').hidden) load(); });
})();
