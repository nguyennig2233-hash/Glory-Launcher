// Cài đặt của launcher: giá trị mặc định, kiểm tra / làm sạch dữ liệu, và các preset JVM.
// Dùng chung cho main.js (require) và giao diện (thẻ <script>, biến toàn cục GloryCfg), giống i18n.js.
const GloryCfg = (() => {

// Mod tối ưu tải từ Modrinth. fabric-api bắt buộc nên không cho tắt.
const OPT_MODS = ['fabric-api', 'ferrite-core', 'immediatelyfast', 'entityculling', 'modernfix'];
const LOCKED_MODS = ['fabric-api'];

const JVM_PRESETS = {
  // Mặc định cũ của Glory
  balanced: ['-XX:+UseG1GC', '-XX:MaxGCPauseMillis=50', '-XX:+UnlockExperimentalVMOptions', '-XX:G1NewSizePercent=30', '-XX:G1ReservePercent=20', '-XX:+DisableExplicitGC'],
  // Gần với bộ cờ "Aikar": ít khựng khi dọn rác, hợp RAM >= 4 GB
  latency: ['-XX:+UseG1GC', '-XX:+ParallelRefProcEnabled', '-XX:MaxGCPauseMillis=200', '-XX:+UnlockExperimentalVMOptions', '-XX:+DisableExplicitGC',
    '-XX:G1NewSizePercent=30', '-XX:G1MaxNewSizePercent=40', '-XX:G1HeapRegionSize=8M', '-XX:G1ReservePercent=20', '-XX:G1HeapWastePercent=5',
    '-XX:G1MixedGCCountTarget=4', '-XX:InitiatingHeapOccupancyPercent=15', '-XX:G1MixedGCLiveThresholdPercent=90', '-XX:G1RSetUpdatingPauseTimePercent=5',
    '-XX:SurvivorRatio=32', '-XX:+PerfDisableSharedMem', '-XX:MaxTenuringThreshold=1'],
  // ZGC thế hệ (Java 21+): độ trễ rất thấp, tốn thêm chút RAM
  zgc: ['-XX:+UseZGC', '-XX:+ZGenerational', '-XX:+DisableExplicitGC'],
  // Không thêm cờ nào, dùng mặc định của Java
  minimal: [],
};

const ACCENT_DEFAULT = '#ffbe2e';
const DEFAULTS = {
  ramGb: 3, ramMinGb: 1, javaPath: '', minimizeOnLaunch: true, version: '1.21.5', loader: 'fabric', language: 'en',
  socialUrl: '', shareActivity: true, lanAddress: '', ignoreGpuCheck: false, safeMode: false,
  // --- mới ---
  uiMode: 'normal',            // 'normal' | 'advanced'
  jvmPreset: 'balanced',
  extraJvm: '',
  winW: 0, winH: 0, fullscreen: false,   // 0 = để game tự chọn
  autoJoin: '',                // địa chỉ server tự vào mỗi lần bấm Chơi
  downloadThreads: 24,
  downloadSource: 'auto',
  optMods: Object.fromEntries(OPT_MODS.map((m) => [m, true])),
  logLines: 400,
  accent: ACCENT_DEFAULT, fx: true, glow: true, reduceMotion: false, uiScale: 100,
  bgKind: 'default', bgFile: '', bgDim: 35, bgZoom: 100, bgX: 50, bgY: 50, bgFit: 'cover', bgVol: 0, bgAudio: 'bg', bgMusic: '', bgColor: 'off', bgColorHex: ACCENT_DEFAULT, texPack: '', menuOn: false,   // nền menu tuỳ chọn + màu theo nền
};

const ADDR_RE = /^[A-Za-z0-9.\-]{1,100}(:\d{1,5})?$/;
const clampInt = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const BG_FILE_RE = /^bg-[0-9a-z]{6,24}\.(png|jpe?g|webp|gif|mp4|webm)$/i;
const MU_FILE_RE = /^mu-[0-9a-z]{6,24}\.(mp3|ogg|wav|m4a|flac)$/i;     // nhạc riêng (Premium) nằm cùng thư mục nền
const ANY_BG_RE = /^(bg-[0-9a-z]{6,24}\.(png|jpe?g|webp|gif|mp4|webm)|mu-[0-9a-z]{6,24}\.(mp3|ogg|wav|m4a|flac))$/i;

// Tách chuỗi cờ JVM tự gõ. Chỉ nhận token bắt đầu bằng "-"; bỏ các cờ làm hỏng việc khởi động
// (RAM do thanh trượt quản lý, classpath / jar do launcher quản lý).
const BLOCKED = /^(-Xmx|-Xms|-cp$|-classpath$|--class-path|-jar$|-p$|--module-path|--add-modules$|-version$|--version$)/;
function parseArgs(str) {
  const out = [], dropped = [];
  const re = /"([^"]*)"|(\S+)/g;
  let m;
  while ((m = re.exec(String(str || '').slice(0, 2000)))) {
    const tok = m[1] !== undefined ? m[1] : m[2];
    if (!tok) continue;
    if (!tok.startsWith('-') || /[\u0000-\u001f]/.test(tok) || tok.length > 200 || BLOCKED.test(tok)) { dropped.push(tok.slice(0, 60)); continue; }
    if (out.length >= 40) { dropped.push(tok.slice(0, 60)); continue; }
    out.push(tok);
  }
  return { args: out, dropped };
}

// Gộp bản vá `p` vào cài đặt hiện có `cur`; giá trị sai kiểu / ngoài khoảng bị bỏ hoặc kẹp lại
function normalize(p, cur, { versions = [], langs = ['en', 'vi'] } = {}) {
  const s = { ...DEFAULTS, ...cur };
  p = p || {};
  const bool = (k) => { if (typeof p[k] === 'boolean') s[k] = p[k]; };
  const str = (k, max) => { if (typeof p[k] === 'string') s[k] = p[k].trim().slice(0, max); };

  if (p.ramGb != null) s.ramGb = clampInt(p.ramGb, 1, 32, s.ramGb);
  if (p.ramMinGb != null) s.ramMinGb = clampInt(p.ramMinGb, 1, 32, s.ramMinGb);
  if (s.ramMinGb > s.ramGb) s.ramMinGb = s.ramGb;
  if (typeof p.javaPath === 'string') s.javaPath = p.javaPath.trim().replace(/^"(.*)"$/, '$1').slice(0, 400);
  bool('minimizeOnLaunch'); bool('shareActivity'); bool('ignoreGpuCheck'); bool('safeMode'); bool('fullscreen');
  bool('fx'); bool('glow'); bool('reduceMotion');
  if (versions.includes(p.version)) s.version = p.version;
  if (p.loader === 'fabric' || p.loader === 'forge' || p.loader === 'vanilla') s.loader = p.loader;
  if (langs.includes(p.language)) s.language = p.language;
  str('socialUrl', 200); str('lanAddress', 80);
  if (p.uiMode === 'normal' || p.uiMode === 'advanced') s.uiMode = p.uiMode;
  if (p.jvmPreset in JVM_PRESETS) s.jvmPreset = p.jvmPreset;
  if (typeof p.extraJvm === 'string') s.extraJvm = p.extraJvm.slice(0, 2000);
  if (p.winW != null) { const n = clampInt(p.winW, 0, 7680, 0); s.winW = n && n < 320 ? 320 : n; }
  if (p.winH != null) { const n = clampInt(p.winH, 0, 4320, 0); s.winH = n && n < 240 ? 240 : n; }
  if (typeof p.autoJoin === 'string') { const a = p.autoJoin.trim(); s.autoJoin = a === '' || ADDR_RE.test(a) ? a : s.autoJoin; }
  if (['auto', 'mojang', 'bmcl'].includes(p.downloadSource)) s.downloadSource = p.downloadSource;
  if (p.downloadThreads != null) s.downloadThreads = clampInt(p.downloadThreads, 2, 32, s.downloadThreads);
  if (p.logLines != null) s.logLines = clampInt(p.logLines, 100, 2000, s.logLines);
  if (p.uiScale != null) s.uiScale = clampInt(p.uiScale, 85, 115, s.uiScale);
  if (typeof p.accent === 'string' && HEX_RE.test(p.accent)) s.accent = p.accent.toLowerCase();
  // Nền menu: ảnh hoặc video do người dùng chọn (file nằm trong .glory/bg), màu giao diện theo nền
  if (['default', 'image', 'video'].includes(p.bgKind)) s.bgKind = p.bgKind;
  if (typeof p.bgFile === 'string' && (p.bgFile === '' || BG_FILE_RE.test(p.bgFile))) s.bgFile = p.bgFile;
  if (p.bgDim !== undefined) s.bgDim = clampInt(p.bgDim, 0, 80, 35);
  if (p.bgFit !== undefined) s.bgFit = ['cover', 'contain', 'stretch'].includes(p.bgFit) ? p.bgFit : 'cover';
  if (typeof p.texPack === 'string' && (p.texPack === '' || /^p[a-z0-9]{6,20}$/.test(p.texPack))) s.texPack = p.texPack;
  if (typeof p.menuOn === 'boolean') s.menuOn = p.menuOn;
  if (p.bgAudio !== undefined) s.bgAudio = p.bgAudio === 'custom' ? 'custom' : 'bg';
  if (typeof p.bgMusic === 'string' && (p.bgMusic === '' || MU_FILE_RE.test(p.bgMusic))) s.bgMusic = p.bgMusic;
  if (p.bgVol !== undefined) s.bgVol = clampInt(p.bgVol, 0, 100, 0);
  if (p.bgZoom !== undefined) s.bgZoom = clampInt(p.bgZoom, 100, 300, 100);
  if (p.bgX !== undefined) s.bgX = clampInt(p.bgX, 0, 100, 50);
  if (p.bgY !== undefined) s.bgY = clampInt(p.bgY, 0, 100, 50);
  if (['off', 'auto', 'custom'].includes(p.bgColor)) s.bgColor = p.bgColor;
  if (typeof p.bgColorHex === 'string' && HEX_RE.test(p.bgColorHex)) s.bgColorHex = p.bgColorHex.toLowerCase();
  if (s.bgKind !== 'default') {
    const v = /\.(mp4|webm)$/i.test(s.bgFile || '');
    if (!s.bgFile || (s.bgKind === 'video') !== v) { s.bgKind = 'default'; s.bgFile = ''; }
  }
  if (p.optMods && typeof p.optMods === 'object') {
    s.optMods = { ...DEFAULTS.optMods, ...(cur && cur.optMods) };
    for (const m of OPT_MODS) if (typeof p.optMods[m] === 'boolean') s.optMods[m] = p.optMods[m];
  }
  for (const m of LOCKED_MODS) s.optMods[m] = true;
  // Dọn khóa lạ trong optMods
  s.optMods = Object.fromEntries(OPT_MODS.map((m) => [m, s.optMods[m] !== false]));
  return s;
}

// Cờ JVM cuối cùng: preset + cờ tự gõ + cờ phụ thuộc cài đặt khác
function jvmArgs(s, major = 21) {
  let preset = JVM_PRESETS[s.jvmPreset] || JVM_PRESETS.balanced;
  // Bản Minecraft cũ chạy Java 8/17: bỏ cờ chưa có ở bản Java đó (ZGC cần Java 15+, ZGenerational cần Java 21+)
  if (major < 15 && preset.includes('-XX:+UseZGC')) preset = JVM_PRESETS.balanced;
  if (major < 21) preset = preset.filter((a) => a !== '-XX:+ZGenerational');
  return [...preset, ...parseArgs(s.extraJvm).args];
}

return { OPT_MODS, LOCKED_MODS, JVM_PRESETS, DEFAULTS, ADDR_RE, BG_FILE_RE, MU_FILE_RE, ANY_BG_RE, parseArgs, normalize, jvmArgs, ACCENT_DEFAULT };
})();
if (typeof module !== 'undefined') module.exports = GloryCfg;
