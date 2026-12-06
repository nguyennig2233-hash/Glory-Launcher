(() => {
  const kits = { crystal: ['Crystal', 'Crystal'], sword: ['Sword', 'Kiếm'], axe: ['Axe', 'Rìu'], mace: ['Mace', 'Mace'], pot: ['Pot', 'Pot'], nethpot: ['NethPot', 'NethPot'], smp: ['SMP', 'SMP'], uhc: ['UHC', 'UHC'], beast: ['Beast', 'Beast'], elytra: ['Elytra', 'Elytra'] };
  const ranks = { rookie: ['Rookie', 'Tân binh'], fighter: ['Fighter', 'Chiến binh'], veteran: ['Veteran', 'Cựu binh'], elite: ['Elite', 'Tinh nhuệ'], master: ['Master', 'Bậc thầy'], legend: ['Legend', 'Huyền thoại'] };
  const mk = (i) => { const o = {}; for (const k in kits) o['pvp.kit.' + k] = kits[k][i]; for (const r in ranks) o['pvp.rank.' + r] = ranks[r][i]; return o; };
  I18N.extend('en', { ...mk(0), 'pf.tab.pvp': 'PvP', 'pvp.hint': 'Show your PvP level on your profile. Ranks are self-declared: HT1 is the highest tier, LT5 the lowest.', 'pvp.rankT': 'Combat rank', 'pvp.mainT': 'Main kit', 'pvp.kitsT': 'Kits and tiers', 'pvp.none': 'None', 'pvp.unranked': 'Unranked', 'pvp.mainEmpty': 'Pick a tier for a kit first.' });
  I18N.extend('vi', { ...mk(1), 'pf.tab.pvp': 'PvP', 'pvp.hint': 'Hiện trình PvP của bạn trên hồ sơ. Bậc do bạn tự khai: HT1 là cao nhất, LT5 thấp nhất.', 'pvp.rankT': 'Hạng chiến đấu', 'pvp.mainT': 'Kit chính', 'pvp.kitsT': 'Kit và bậc', 'pvp.none': 'Không', 'pvp.unranked': 'Chưa xếp hạng', 'pvp.mainEmpty': 'Hãy chọn bậc cho một kit trước.' });
})();
