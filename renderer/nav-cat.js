// Điều hướng theo mục: Game (Play, Character, Stats, Mods) · Account (Accounts, Skins, Friends, Profile) · System (Dev Tab, Folders, Screenshots, Settings)
(() => {
  'use strict';
  I18N.extend('en', { 'cat.game': 'Game', 'cat.account': 'Account', 'cat.system': 'System' });
  I18N.extend('vi', { 'cat.game': 'Game', 'cat.account': 'Tài khoản', 'cat.system': 'Hệ thống' });
  const CAT = { play: 'game', servers: 'game', hub: 'game', stats: 'game', mods: 'game', modcfg: 'game', tex: 'game', menu: 'game', shop: 'account', cosm: 'account', pose: 'account', accounts: 'account', skins: 'account', capes: 'account', friends: 'account', profile: 'account', dev: 'system', folders: 'system', shots: 'system', settings: 'system' };
  const cats = [...document.querySelectorAll('.topnav [data-cat]')], groups = [...document.querySelectorAll('.sub-grp')];
  const last = { game: 'play', account: 'accounts', system: null };       // trang đã mở gần nhất của từng mục
  window.navCat = (p) => {
    const c = CAT[p]; if (!c) return; last[c] = p === 'capes' ? 'skins' : p;
    cats.forEach((b) => b.classList.toggle('on', b.dataset.cat === c));
    groups.forEach((g) => (g.hidden = g.dataset.group !== c));
  };
  cats.forEach((b) => (b.onclick = () => {
    const c = b.dataset.cat, vis = (x) => document.querySelector(`.sub-grp[data-group="${c}"] [data-nav="${x}"]`);
    let t = last[c]; if (!t || !vis(t) || vis(t).hidden) { const f = [...document.querySelectorAll(`.sub-grp[data-group="${c}"] [data-nav]`)].find((x) => !x.hidden); t = f && f.dataset.nav; }
    if (t) go(t);
  }));
  const fr = document.getElementById('fr-badge'), acc = cats.find((b) => b.dataset.cat === 'account');   // chấm đỏ ở mục Account khi có lời mời kết bạn
  if (fr && acc) { const sync = () => acc.classList.toggle('dot', !fr.hidden); new MutationObserver(sync).observe(fr, { attributes: true, attributeFilter: ['hidden'] }); sync(); }
  I18N.apply(document.querySelector('.topbar')); I18N.apply(document.querySelector('#subnav'));
})();
