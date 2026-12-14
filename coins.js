'use strict';
/* 沒有冒險版遊戲的網站（單字術-影音互動）也能賺金幣：
   - 看影片學單字答對時（cnnread.js 呼叫 Game.earn），和冒險版同樣的規則：同一個字＋題型每天只算一次
   - 賺到的記在「<存檔版本>:coinx」= { d: { 裝置: { 日期: 金幣 } } }，跟著代號同步（sync.js 取大的合併，不會少算）
   - 冒險版打開時（game.js credit）把還沒算進去的加到冒險版的金幣，在商店、靈魚池都能用
   - 上方的 💰 顯示：冒險版的金幣＋還沒算進去的 */
(function () {
  if (typeof window.Game !== 'undefined') return;   // 冒險版自己有 Game
  const sc = document.querySelector('script[data-ver]');
  const VER = (sc && sc.dataset.ver) || 'jhvocab';
  const KEY = VER + ':coinx', RPG = 'jhvocab-game:rpg', DAY = 'coinx-day', DEV = 'coinx-dev';
  const SHOP = (window.SITE && window.SITE.shop) || '';
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const parse = s => { try { return JSON.parse(s); } catch (e) { return null; } };
  const fmt = n => Math.round(n).toLocaleString('en-US');
  let dev = localStorage.getItem(DEV);
  if (!dev) { dev = Math.random().toString(36).slice(2, 10); localStorage.setItem(DEV, dev); }

  const ledger = () => parse(localStorage.getItem(KEY)) || { d: {} };
  function total(x) {
    let t = 0;
    for (const days of Object.values((x || ledger()).d || {})) for (const n of Object.values(days || {})) t += +n || 0;
    return t;
  }
  function balance() {
    const g = parse(localStorage.getItem(RPG)) || {};
    return (g.coins || 0) + Math.max(0, total() - (g.ext || 0));
  }
  function earn(k, n) {
    if (!k || !(n > 0)) return 0;
    const t = today();
    let day = parse(localStorage.getItem(DAY));
    if (!day || day.d !== t) day = { d: t, k: {} };   // 只留今天的
    if (day.k[k]) return 0;
    day.k[k] = 1;
    localStorage.setItem(DAY, JSON.stringify(day));
    const x = ledger();
    x.d = x.d || {};
    const m = x.d[dev] = x.d[dev] || {};
    m[t] = (m[t] || 0) + n;
    localStorage.setItem(KEY, JSON.stringify(x));
    hud(true);
    float(n);
    return n;
  }

  const st = document.createElement('style');
  st.textContent = `#coinHud { font-weight:800; color:#8a5a00; background:#fff4d6; border:2px solid #f1c04a; border-radius:10px; padding:3px 10px; font-size:16px; white-space:nowrap; text-decoration:none; }
  #coinHud.bump { animation: cx-bump .45s ease-out; }
  @keyframes cx-bump { 0% { transform:scale(1); } 40% { transform:scale(1.25); } 100% { transform:scale(1); } }
  .cx-float { position:fixed; z-index:9999; font-weight:800; color:#c98a00; pointer-events:none; animation: cx-up 1s ease-out forwards; }
  @keyframes cx-up { from { opacity:1; transform:translateY(0); } to { opacity:0; transform:translateY(-40px); } }
  @media (max-width: 600px) { #coinHud { font-size:14px; padding:2px 7px; } }`;
  document.head.appendChild(st);

  function hud(bump) {
    let el = document.getElementById('coinHud');
    if (!el) {
      const bar = document.getElementById('topbar'); if (!bar) return;
      el = document.createElement('a'); el.id = 'coinHud';
      const RET = '?ret=' + encodeURIComponent(location.origin + location.pathname + '#cnr');   // 冒險版按返回時回到這裡
      if (SHOP) { el.href = SHOP + RET + '#mine'; el.title = '我的角色和靈魚池（金幣和冒險版共用，可以到商店買東西）'; }
      bar.insertBefore(el, document.getElementById('hdGrowth'));
      if (SHOP) {   // 🐠 直接到冒險版的靈魚池（2026-12-14 使用者）
        const fb = document.createElement('a'); fb.id = 'hdTank'; fb.className = 'tank-hud'; fb.textContent = '🐠';
        fb.href = SHOP + RET + '#tank'; fb.title = '我的靈魚池（冒險版）'; fb.setAttribute('aria-label', '我的靈魚池');
        // 我的角色：用自己角色的縮圖（冒險版存檔裡的 avs，跟著代號同步）；沒有就用 🧍；有境界就加一圈光（2026-12-14 使用者）
        const cb = document.createElement('a'); cb.id = 'hdChar'; cb.className = 'tank-hud char-hud';
        cb.href = SHOP + RET + '#char'; cb.title = '我的角色（冒險版）'; cb.setAttribute('aria-label', '我的角色');
        el.after(cb); cb.after(fb);
      }
    }
    el.textContent = `💰 ${fmt(balance())}`;
    const cb = document.getElementById('hdChar');
    if (cb) {
      const g = parse(localStorage.getItem(RPG)) || {};
      const svg = typeof g.avs === 'string' && /^<svg[^>]*>(<rect [^>]*\/>)+<\/svg>$/.test(g.avs) ? g.avs : '';   // 只收方塊圖（安全）
      // 還沒玩過冒險版（新玩家）：先畫預設的小人物（跟冒險版剛開始的樣子一樣），之後換裝就會跟著變
      const DEFAV = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="2 0 16 20" shape-rendering="crispEdges"><rect x="6" y="2" width="8" height="8" fill="#f1c27d"/><rect x="6" y="2" width="8" height="2" fill="#3b2a1a"/><rect x="6" y="4" width="1" height="2" fill="#3b2a1a"/><rect x="13" y="4" width="1" height="2" fill="#3b2a1a"/><rect x="8" y="6" width="1" height="1" fill="#1d2433"/><rect x="11" y="6" width="1" height="1" fill="#1d2433"/><rect x="9" y="8" width="2" height="1" fill="#9b5b4b"/><rect x="6" y="10" width="8" height="8" fill="#3fa7d6"/><rect x="4" y="10" width="2" height="7" fill="#3fa7d6"/><rect x="14" y="10" width="2" height="7" fill="#3fa7d6"/><rect x="4" y="17" width="2" height="2" fill="#f1c27d"/><rect x="14" y="17" width="2" height="2" fill="#f1c27d"/><rect x="6" y="18" width="4" height="8" fill="#3b4a8a"/><rect x="10" y="18" width="4" height="8" fill="#33407a"/></svg>';
      const pic = svg || DEFAV;
      if (cb.dataset.s !== pic) { cb.dataset.s = pic; cb.innerHTML = pic; }
      let ri = 0; try { ri = window.Growth && Growth.ri ? Growth.ri() : 0; } catch (e) { /* */ }
      const AC = ['', '#63e6be', '#ffd43b', '#b197fc', '#f783ac', '#ff8787', '#ffa94d', '#ffe066', '#ffffff'][ri] || '';
      cb.style.boxShadow = AC ? `0 0 0 2px ${AC}, 0 0 8px ${AC}` : '';
    }
    if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
  function float(n) {
    const el = document.getElementById('coinHud'); if (!el) return;
    const r = el.getBoundingClientRect(), f = document.createElement('div');
    f.className = 'cx-float'; f.textContent = '+' + n;
    f.style.left = r.left + 'px'; f.style.top = (r.bottom + 4) + 'px';
    document.body.appendChild(f); setTimeout(() => f.remove(), 1100);
  }
  hud();
  window.addEventListener('storage', e => { if (e.key === KEY || e.key === RPG) hud(); });
  window.Game = { earn, coins: balance, hud };
})();
