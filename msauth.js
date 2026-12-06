// Đăng nhập Microsoft -> Xbox Live -> XSTS -> Minecraft (Device Code Flow, không cần WebView, không lưu mật khẩu).
// Không phụ thuộc Electron: fetch / mã hoá được truyền vào nên test được với server giả.
const fs = require('fs');
const path = require('path');

const URLS = {
  devicecode: 'https://login.microsoftonline.com/consumers/oauth2/v2.0/devicecode',
  token: 'https://login.microsoftonline.com/consumers/oauth2/v2.0/token',
  xbl: 'https://user.auth.xboxlive.com/user/authenticate',
  xsts: 'https://xsts.auth.xboxlive.com/xsts/authorize',
  mc: 'https://api.minecraftservices.com/authentication/login_with_xbox',
  profile: 'https://api.minecraftservices.com/minecraft/profile',
};
const SCOPE = 'XboxLive.signin offline_access';
const XERR = { 2148916233: 'noxbox', 2148916235: 'region', 2148916236: 'adult', 2148916237: 'adult', 2148916238: 'child' };

class AuthError extends Error { constructor(code, msg) { super(msg || code); this.code = code; } }

module.exports = function MsAuth({ clientId, fetch: f = fetch, urls = URLS, vaultFile, seal, unseal, now = () => Date.now(), sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const post = async (url, body, { form = false, headers = {} } = {}) => {
    const r = await f(url, {
      method: 'POST', signal: AbortSignal.timeout(20000),
      headers: { Accept: 'application/json', 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json', ...headers },
      body: form ? new URLSearchParams(body).toString() : JSON.stringify(body),
    });
    let j = {}; try { j = await r.json(); } catch {}
    return { ok: r.ok, status: r.status, j };
  };

  // ---- Kho lưu phiên: mã hoá bằng safeStorage (DPAPI / Keychain), file riêng, không nằm trong launcher.json ----
  const readVault = () => { try { return JSON.parse(fs.readFileSync(vaultFile, 'utf8')); } catch { return {}; } };
  const writeVault = (v) => { fs.mkdirSync(path.dirname(vaultFile), { recursive: true }); fs.writeFileSync(vaultFile, JSON.stringify(v), { mode: 0o600 }); };
  const canStore = () => { try { return !!seal && seal('x') != null; } catch { return false; } };
  function putSession(id, s) {
    if (!canStore()) return false;
    const v = readVault(); v[id] = seal(JSON.stringify(s)); writeVault(v); return true;
  }
  function getSession(id) {
    try { const e = readVault()[id]; return e ? JSON.parse(unseal(e)) : null; } catch { return null; }
  }
  function dropSession(id) { const v = readVault(); if (id in v) { delete v[id]; writeVault(v); } }

  // ---- Các bước chuỗi xác thực ----
  async function xboxChain(msAccess) {
    let r = await post(urls.xbl, { Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: `d=${msAccess}` }, RelyingParty: 'http://auth.xboxlive.com', TokenType: 'JWT' });
    if (!r.ok || !r.j.Token) throw new AuthError('xbl', `Xbox Live ${r.status}`);
    const xbl = r.j.Token;
    r = await post(urls.xsts, { Properties: { SandboxId: 'RETAIL', UserTokens: [xbl] }, RelyingParty: 'rp://api.minecraftservices.com/', TokenType: 'JWT' });
    if (!r.ok || !r.j.Token) throw new AuthError(XERR[r.j.XErr] || 'xsts', `XSTS ${r.status} ${r.j.XErr || ''}`);
    const uhs = r.j.DisplayClaims && r.j.DisplayClaims.xui && r.j.DisplayClaims.xui[0] && r.j.DisplayClaims.xui[0].uhs;
    if (!uhs) throw new AuthError('xsts', 'XSTS: thiếu uhs');
    r = await post(urls.mc, { identityToken: `XBL3.0 x=${uhs};${r.j.Token}` });
    if (!r.ok || !r.j.access_token) throw new AuthError('mc', `Minecraft ${r.status}`);
    const mc = { token: r.j.access_token, exp: now() + (Number(r.j.expires_in) || 86400) * 1000 };
    const pr = await f(urls.profile, { headers: { Authorization: `Bearer ${mc.token}` }, signal: AbortSignal.timeout(20000) });
    if (pr.status === 404) throw new AuthError('nogame', 'Tài khoản chưa sở hữu Minecraft Java');
    if (!pr.ok) throw new AuthError('profile', `Profile ${pr.status}`);
    const p = await pr.json();
    if (!p.id || !p.name) throw new AuthError('nogame', 'Không có profile Minecraft');
    return { mc, profile: { id: p.id, name: p.name, skins: p.skins || [], capes: p.capes || [] } };
  }

  // Bước 1: xin mã. Trả về { userCode, uri, expiresIn, wait() } — wait() thăm dò tới khi người dùng duyệt xong.
  async function begin() {
    if (!clientId) throw new AuthError('noclient', 'Chưa cấu hình MS_CLIENT_ID trong apikeys.js');
    const r = await post(urls.devicecode, { client_id: clientId, scope: SCOPE }, { form: true });
    if (!r.ok || !r.j.device_code) throw new AuthError('devicecode', `Device code ${r.status} ${r.j.error || ''}`);
    const d = r.j, deadline = now() + (d.expires_in || 900) * 1000;
    let cancelled = false;
    return {
      userCode: d.user_code, uri: d.verification_uri || 'https://www.microsoft.com/link', expiresIn: d.expires_in || 900,
      cancel() { cancelled = true; },
      async wait() {
        let every = Math.max(1, d.interval || 5) * 1000;
        while (now() < deadline) {
          await sleep(every);
          if (cancelled) throw new AuthError('cancelled', 'Đã huỷ');
          const t = await post(urls.token, { grant_type: 'urn:ietf:params:oauth:grant-type:device_code', client_id: clientId, device_code: d.device_code }, { form: true });
          if (t.ok && t.j.access_token) return finish(t.j);
          const e = t.j.error;
          if (e === 'authorization_pending') continue;
          if (e === 'slow_down') { every += 5000; continue; }
          if (e === 'authorization_declined' || e === 'access_denied') throw new AuthError('declined', 'Bạn đã từ chối đăng nhập');
          if (e === 'expired_token') break;
          throw new AuthError('token', `Token ${t.status} ${e || ''}`);
        }
        throw new AuthError('expired', 'Mã đã hết hạn');
      },
    };
  }

  async function finish(t) {
    const { mc, profile } = await xboxChain(t.access_token);
    return { profile, mc, refresh: t.refresh_token || null };
  }

  // Lấy Minecraft token còn hạn cho tài khoản đã lưu; tự làm mới bằng refresh_token. null nếu phải đăng nhập lại.
  async function session(id) {
    const s = getSession(id);
    if (!s) return null;
    if (s.mc && s.mc.token && s.mc.exp - now() > 5 * 60 * 1000) return { token: s.mc.token, profile: s.profile };
    if (!s.refresh) return null;
    const t = await post(urls.token, { grant_type: 'refresh_token', client_id: clientId, refresh_token: s.refresh, scope: SCOPE }, { form: true });
    if (!t.ok || !t.j.access_token) {
      if (t.j.error === 'invalid_grant') { dropSession(id); return null; }          // refresh token hết hạn / bị thu hồi
      throw new AuthError('network', `Làm mới phiên lỗi ${t.status}`);               // lỗi mạng tạm thời: giữ nguyên phiên
    }
    const r = await finish(t.j);
    putSession(id, { profile: r.profile, mc: r.mc, refresh: r.refresh || s.refresh });
    return { token: r.mc.token, profile: r.profile };
  }

  return { begin, session, putSession, getSession, dropSession, canStore, XERR };
};
module.exports.AuthError = AuthError;
