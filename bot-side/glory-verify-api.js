// Glory bot: mã xác thực 6 ký tự cho launcher (hiệu lực 5 phút, dùng một lần) + lưu liên kết Discord <-> Glory vào MongoDB (tuỳ chọn).
//
// MongoDB: đặt biến môi trường MONGODB_URI trên Render (KHÔNG ghi link vào code). Có thêm MONGODB_DB nếu muốn đổi tên database (mặc định "glory").
// Không có MONGODB_URI, hoặc không kết nối được, hoặc chưa cài gói "mongodb" -> bot vẫn chạy bình thường, mã giữ trong bộ nhớ (mất khi bot khởi động lại).
// Cách gắn vào bot (Express + discord.js): xem hướng dẫn ở cuối file.
const crypto = require('crypto');

const TTL_MS = 5 * 60 * 1000;                                  // mỗi mã sống 5 phút
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';            // bỏ O/0, I/1 cho khỏi nhầm
const CODES = new Map();                                       // mã -> { discordId, discordTag, exp }
setInterval(() => { const t = Date.now(); for (const [c, v] of CODES) if (v.exp < t) CODES.delete(c); }, 60_000).unref();

// ---------- MongoDB (tuỳ chọn) ----------
let client = null, db = null, dbState = 'idle', dbReady = null;   // idle | connecting | ok | off
const note = (m, e) => console.warn('[glory-verify] ' + m + (e ? ': ' + String((e && e.message) || e).replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[uri]') : ''));   // không bao giờ in link kết nối
function connect() {
  if (dbReady) return dbReady;
  const uri = String(process.env.MONGODB_URI || '').trim();
  if (!uri) { dbState = 'off'; return (dbReady = Promise.resolve(null)); }
  dbState = 'connecting';
  dbReady = (async () => {
    let MongoClient; try { ({ MongoClient } = require('mongodb')); } catch { note('chưa cài gói "mongodb" (npm i mongodb): dùng bộ nhớ'); dbState = 'off'; return null; }
    try {
      client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000, maxPoolSize: 5 });
      await client.connect();
      db = client.db(process.env.MONGODB_DB || 'glory');
      await db.collection('glory_codes').createIndex({ exp: 1 }, { expireAfterSeconds: 0 });          // Mongo tự xoá mã hết hạn
      await db.collection('glory_codes').createIndex({ discordId: 1 });
      await db.collection('glory_links').createIndex({ discordId: 1, mcUsername: 1 }, { unique: true });
      dbState = 'ok'; console.log('[glory-verify] MongoDB đã kết nối'); return db;
    } catch (e) { note('không kết nối được MongoDB, dùng bộ nhớ', e); dbState = 'off'; try { if (client) await client.close(); } catch {} client = null; db = null; return null; }
  })();
  return dbReady;
}
const col = async (n) => { const d = await connect(); return d ? d.collection(n) : null; };
const bg = (p) => { Promise.resolve(p).catch((e) => note('ghi MongoDB lỗi', e)); };           // ghi nền: lỗi chỉ ghi log, không làm hỏng lệnh /verify

// Gọi trong lệnh /verify: trả { code, expiresAt } NGAY (đồng bộ). Mỗi người chỉ có 1 mã còn hiệu lực (mã mới thay mã cũ).
function createCode(user) {
  for (const [c, v] of CODES) if (v.discordId === user.id) CODES.delete(c);
  let code; do { code = Array.from(crypto.randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join(''); } while (CODES.has(code));
  const expiresAt = Date.now() + TTL_MS, discordTag = user.tag || user.username;
  CODES.set(code, { discordId: user.id, discordTag, exp: expiresAt });
  bg((async () => {
    const c = await col('glory_codes'); if (!c) return;
    await c.deleteMany({ discordId: user.id });
    await c.insertOne({ _id: code, discordId: user.id, discordTag, exp: new Date(expiresAt) });
  })());
  return { code, expiresAt };
}

// Lấy mã + dùng một lần: trong bộ nhớ trước, không có thì hỏi MongoDB (để mã còn dùng được sau khi bot khởi động lại / chạy nhiều bản)
async function takeCode(code) {
  const mem = CODES.get(code);
  if (mem) {
    CODES.delete(code);
    bg((async () => { const c = await col('glory_codes'); if (c) await c.deleteOne({ _id: code }); })());
    return mem.exp < Date.now() ? { expired: true } : { entry: mem };
  }
  const c = await col('glory_codes'); if (!c) return null;
  let r; try { r = await c.findOneAndDelete({ _id: code }); } catch (e) { note('đọc MongoDB lỗi', e); return null; }
  const doc = r && (r.value !== undefined ? r.value : r);
  if (!doc || !doc.discordId) return null;
  const exp = +new Date(doc.exp);
  return exp < Date.now() ? { expired: true } : { entry: { discordId: doc.discordId, discordTag: doc.discordTag, exp } };
}

// Lịch sử liên kết: mỗi cặp (Discord, tên Minecraft) một dòng
async function saveLink(entry, info) {
  const c = await col('glory_links'); if (!c) return false;
  info = info || {}; const mc = String(info.mcUsername || '').slice(0, 32), now = new Date();
  await c.updateOne({ discordId: entry.discordId, mcUsername: mc },
    { $set: { discordTag: entry.discordTag, accountType: String(info.accountType || '').slice(0, 20), hasGloryKey: !!info.hasGloryKey, roleTitle: String(info.roleTitle || '').slice(0, 60), lastAt: now }, $setOnInsert: { firstAt: now } }, { upsert: true });
  return true;
}
// Dùng trong bot: danh sách tài khoản Glory đã liên kết với một người Discord ([] nếu chưa dùng MongoDB)
async function getLinks(discordId) {
  const c = await col('glory_links'); if (!c) return [];
  return c.find({ discordId: String(discordId) }).sort({ lastAt: -1 }).limit(20).toArray();
}
async function isLinked(discordId) { return (await getLinks(discordId)).length > 0; }
const storage = () => dbState;                                  // 'ok' = đang dùng MongoDB, 'off' = bộ nhớ

// Chống dò mã: tối đa 10 lần thử mỗi phút cho mỗi địa chỉ IP
const tries = new Map();
setInterval(() => tries.clear(), 60_000).unref();

// Gắn vào app Express của bot. onLinked(entry, body) chạy khi liên kết thành công (gán role, lưu DB...).
function attach(app, { onLinked } = {}) {
  connect();                                                    // kết nối sớm để lệnh đầu tiên không phải chờ
  app.post('/api/client/verify', require('express').json({ limit: '10kb' }), async (req, res) => {
    const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.ip, n = (tries.get(ip) || 0) + 1; tries.set(ip, n);
    if (n > 10) return res.status(429).json({ error: 'rate_limited' });
    const code = String((req.body && req.body.code) || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) return res.status(400).json({ error: 'bad_code' });
    const t = await takeCode(code);                             // dùng một lần
    if (!t) return res.status(404).json({ error: 'invalid_code' });
    if (t.expired) return res.status(410).json({ error: 'expired' });
    const e = t.entry;
    try { await saveLink(e, req.body || {}); } catch (err) { note('lưu liên kết lỗi', err); }
    try { if (onLinked) await onLinked(e, req.body || {}); } catch (err) { console.error('onLinked', err); }
    res.json({ ok: true, discordId: e.discordId, discordTag: e.discordTag });
  });
}
async function close() { try { if (client) await client.close(); } catch {} }
module.exports = { createCode, attach, getLinks, isLinked, storage, close, TTL_MS, _takeCode: takeCode };

/* ===== CÁCH GẮN VÀO BOT =====
0) (Chỉ khi muốn dùng MongoDB) trong thư mục bot chạy:  npm i mongodb
   Rồi trên Render -> dịch vụ bot -> Environment, thêm biến  MONGODB_URI  (dán link Atlas vào đó) và Save.
   Trên Atlas: Network Access phải cho phép Render (thêm 0.0.0.0/0 nếu chưa) và user có quyền đọc/ghi.
1) Lưu file này cạnh file chính của bot, rồi trong file chính:
     const { createCode, attach, getLinks } = require('./glory-verify-api');
     attach(app, { onLinked: async (entry, info) => {
       // entry.discordId / entry.discordTag ; info.mcUsername, info.accountType, info.hasGloryKey, info.roleTitle
       // chỗ này: gán role... (lịch sử liên kết đã tự lưu vào MongoDB, không cần tự ghi)
     }});
2) Trong lệnh /verify, thay đoạn tạo mã cũ bằng (vẫn đồng bộ, không cần await):
     const { code, expiresAt } = createCode(interaction.user);
     // đưa mã vào embed, ví dụ:  `${code}`  và dòng "Hết hạn <t:${Math.floor(expiresAt/1000)}:R>"
     // nên trả lời kiểu ephemeral (chỉ người gõ lệnh thấy): interaction.reply({ embeds:[embed], ephemeral:true })
3) Deploy lại bot trên Render. Xem log: thấy "[glory-verify] MongoDB đã kết nối" là đang lưu vào MongoDB.
   Kiểm tra: gõ /verify, lấy mã, rồi gọi thử
     curl -X POST https://glory-bot-1.onrender.com/api/client/verify -H "Content-Type: application/json" -d '{"code":"MÃ_VỪA_LẤY"}'
   -> {"ok":true,"discordId":"...","discordTag":"..."}  (gọi lần 2 sẽ báo 404 vì mã dùng một lần)
4) (Tuỳ chọn) xem ai đã liên kết:  const links = await getLinks(interaction.user.id);   // mỗi phần tử có mcUsername, accountType, hasGloryKey, firstAt, lastAt
*/
