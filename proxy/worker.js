// Proxy CurseForge cho Glory Launcher, chạy trên Cloudflare Workers (miễn phí). Giữ API key CurseForge ở phía máy chủ nên không nằm trong app.
// Chỉ cho phép đúng các đường dẫn launcher cần, chặn mọi thứ khác; không bao giờ trả key về cho client.
// Cài đặt: xem proxy/README.md. Biến bí mật đặt trong Cloudflare:  CF_KEY = <key CurseForge>   và (tùy chọn)  MR_KEY = <token Modrinth>
// Đường dẫn /cf/... đi CurseForge, /mr/... đi Modrinth.
const UPSTREAM = 'https://api.curseforge.com/v1';
const OK = [
  ['GET', /^\/categories$/],
  ['GET', /^\/games\/432$/],
  ['GET', /^\/mods\/search$/],
  ['GET', /^\/mods\/\d{1,10}$/],
  ['GET', /^\/mods\/\d{1,10}\/files$/],
  ['GET', /^\/mods\/\d{1,10}\/files\/\d{1,12}$/],
  ['GET', /^\/mods\/\d{1,10}\/files\/\d{1,12}\/download-url$/],
  ['POST', /^\/mods$/],
  ['POST', /^\/mods\/files$/],
];
const MR_UP = 'https://api.modrinth.com/v2';
const MR_OK = [
  ['GET', /^\/tag\/category$/],
  ['GET', /^\/search$/],
  ['GET', /^\/project\/[A-Za-z0-9_-]{1,64}$/],
  ['GET', /^\/project\/[A-Za-z0-9_-]{1,64}\/version$/],
  ['POST', /^\/version_files\/update$/],
];
const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', ...extra } });

// Giới hạn tốc độ theo IP (tốt nhất có thể trong bộ nhớ của worker; muốn chặt hơn hãy bật Rate Limiting trong Cloudflare)
const hits = new Map();
function limited(ip) {
  const now = Date.now(), win = 60_000, max = 120;
  const a = (hits.get(ip) || []).filter((t) => now - t < win); a.push(now); hits.set(ip, a);
  if (hits.size > 5000) hits.delete(hits.keys().next().value);
  return a.length > max;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/health') return json({ ok: true });
    const mr = url.pathname.startsWith('/mr/');
    if (!mr && !env.CF_KEY) return json({ error: 'not_configured' }, 500);
    const m = req.method, path = url.pathname.replace(/^\/(cf|mr)/, '') || '/';
    if (!(mr ? MR_OK : OK).some(([mm, re]) => mm === m && re.test(path))) return json({ error: 'forbidden_path' }, 403);
    if (limited(req.headers.get('CF-Connecting-IP') || 'x')) return json({ error: 'rate_limited' }, 429, { 'Retry-After': '30' });

    let body;
    if (m === 'POST') { body = await req.text(); if (body.length > 100_000) return json({ error: 'too_large' }, 413); }

    // Cache các GET trong 60 giây để tiết kiệm hạn mức của CurseForge
    const cache = caches.default, key = new Request(url.toString(), { method: 'GET' });
    if (m === 'GET') { const hit = await cache.match(key); if (hit) return hit; }

    const r = await fetch((mr ? MR_UP : UPSTREAM) + path + url.search, {
      method: m, body,
      headers: { ...(mr ? (env.MR_KEY ? { Authorization: env.MR_KEY } : {}) : { 'x-api-key': env.CF_KEY }), Accept: 'application/json', ...(m === 'POST' ? { 'Content-Type': 'application/json' } : {}), 'User-Agent': 'GloryPvPClient-proxy' },
    });
    const out = new Response(r.body, { status: r.status, headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/json', 'Cache-Control': 'public, max-age=60' } });
    if (m === 'GET' && r.ok) ctx.waitUntil(cache.put(key, out.clone()));
    return out;
  },
};
