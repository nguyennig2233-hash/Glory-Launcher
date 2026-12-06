// Glory Economy (launcher): nhiệm vụ ngày/tuần, cột mốc, luật tiền tệ ở trang Cửa hàng; thẻ thu nhập staff ở Dev Tab. Dữ liệu và luật lấy từ máy chủ.
(() => {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (txt, cls, fn) => { const b = el('button', cls, txt); b.type = 'button'; if (fn) b.onclick = fn; return b; };
  const errTxt = (e) => { const m = String((e && e.message) || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''); const k = 'q.e.' + m.replace(/^co_/, ''); const t = tr(k); return t === k ? tr('q.e.fail') : t; };

  function questRow(q, say, again) {
    const r = el('div', 'eco-row' + (q.claimed ? ' claimed' : q.done ? ' ready' : '')), l = el('div', 'eco-l'); l.append(el('b', '', tr('q.' + q.id)));
    const bar = el('div', 'eco-bar'), fill = el('i'); fill.style.width = Math.round((q.have / q.need) * 100) + '%'; bar.append(fill);
    l.append(bar, el('small', '', q.have + ' / ' + q.need + (q.kind === 'play' || q.kind === 'playtotal' ? ' ' + tr('q.min') : '')));
    const b = btn(q.claimed ? tr('q.claimed') : tr('q.claim', { n: q.reward }), q.done && !q.claimed ? 'solid' : 'ghost', async () => { b.disabled = true; try { const z = await glory.questClaim(q.id); say(tr('q.ok', { n: z.amount })); } catch (e) { say(errTxt(e), true); } again(); });
    b.disabled = !q.done || q.claimed; r.append(l, b); return r;
  }
  function rules(R) {
    const c = R.cosmetic, s = R.staff, L = [
      tr('r.coin', { m: R.coin.maxBal }), tr('r.shard', { m: R.shard.maxBal }), tr('r.cosm', { a: c.minPrice, b: c.maxPrice, f: c.fee, p: c.authorPct, s: c.systemPct }),
      tr('r.refund', { f: c.fee }), tr('r.final'), tr('r.bonus', { t: R.creatorBonus.map((x) => x.sales + ' → ' + x.coin).join(', ') }), tr('r.quest'), tr('r.staff', { r: s.reviewShard, c: s.reviewDayCap, n: s.stipendMinReviews }), tr('r.abuse'),
    ];
    const ul = el('ul', 'eco-rules'); L.forEach((x) => ul.append(el('li', '', x))); return ul;
  }
  window.ecoPanel = (page, refresh) => {
    const box = el('div', 'eco-wrap'); page.append(box);
    const msg = el('p', 'sh-msg'), say = (t, bad) => { msg.textContent = t || ''; msg.className = 'sh-msg' + (bad ? ' bad' : ''); };
    const again = () => { fill(); };
    async function fill() {
      let z; try { z = await glory.economy(); } catch { return; }
      box.replaceChildren(msg);
      for (const [key, list] of [['q.daily', z.quests.daily], ['q.weekly', z.quests.weekly], ['q.mile', z.quests.milestones]]) {
        const card = el('div', 'sh-card'); card.append(el('h3', '', tr(key))); list.forEach((q) => card.append(questRow(q, say, again))); box.append(card);
      }
      const rc = el('div', 'sh-card'); rc.append(el('h3', '', tr('r.title')), rules(z.rules)); box.append(rc);
    }
    fill();
  };
  window.ecoStaffCard = async (card, say) => {
    let z; try { z = await glory.economy(); } catch { return; } const s = z.staff; if (!s) return; card.replaceChildren(el('h3', '', tr('st.title')), el('p', 'hint', tr('st.hint', { r: s.reviewShard, c: s.dayCap, n: s.need })));
    card.append(el('p', '', tr('st.today', { a: s.today, b: s.dayCap })), el('p', '', tr('st.week', { a: s.reviews, b: s.need })));
    if (s.stipend) { const b = btn(s.claimed ? tr('st.claimed') : tr('st.claim', { n: s.stipend }), s.ready ? 'solid' : 'ghost', async () => { b.disabled = true; try { const r = await glory.staffStipend(); say(tr('st.ok', { n: r.amount })); } catch (e) { say(errTxt(e), true); } window.ecoStaffCard(card, say); }); b.disabled = !s.ready; card.append(b); }
  };
})();
