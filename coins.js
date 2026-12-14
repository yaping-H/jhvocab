'use strict';
/* 沒有冒險版遊戲的網站（單字術-影音互動）也能賺靈石：
   - 看影片學單字答對時（cnnread.js 呼叫 Game.earn），和冒險版同樣的規則：同一個字＋題型每天只算一次
   - 賺到的記在「<存檔版本>:coinx」= { d: { 裝置: { 日期: 靈石 } } }，跟著代號同步（sync.js 取大的合併，不會少算）
   - 冒險版打開時（game.js credit）把還沒算進去的加到冒險版的靈石，在商店、魚缸都能用
   - 上方的 💎 顯示：冒險版的靈石＋還沒算進去的 */
/* 靈石（取代金幣，2026-12-14 使用者）：存檔裡的數字照舊，只是顯示換算
   100 金幣 = 1 顆下品靈石；100 下品 = 1 中品；100 中品 = 1 上品；100 上品 = 1 極品 */
window.LS = window.LS || (() => {
  const G = [['極品', 1e8], ['上品', 1e6], ['中品', 1e4], ['下品', 100]];
  const parts = n => { let r = Math.max(0, Math.floor((+n || 0) / 100)) * 100; const o = [];
    for (const [k, v] of G) { const c = Math.floor(r / v); if (c) { o.push([k, c]); r -= c * v; } } return o; };
  // 最多顯示最高的兩級，例如「2 中品 94 下品」
  const full = n => { const p = parts(n).slice(0, 2); return p.length ? p.map(([k, c]) => `${c.toLocaleString('en-US')} ${k}`).join(' ') : '0 下品'; };
  const short = n => { const p = parts(n).slice(0, 2); return p.length ? p.map(([k, c]) => `${c}${k[0]}`).join(' ') : '0下'; };
  const all = n => { const p = parts(n); return p.length ? p.map(([k, c]) => `${c.toLocaleString('en-US')} 顆${k}靈石`).join('、') : '還沒有靈石'; };
  return { full, short, all };
})();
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
      if (SHOP) { el.href = SHOP + RET + '#mine';  }
      bar.insertBefore(el, document.getElementById('hdGrowth'));
      if (SHOP) {   // 🐠 直接到冒險版的魚缸（2026-12-14 使用者）
        const fb = document.createElement('a'); fb.id = 'hdTank'; fb.className = 'tank-hud'; fb.textContent = '🐠';
        fb.href = SHOP + RET + '#tank'; fb.title = '我的魚缸（冒險版）'; fb.setAttribute('aria-label', '我的魚缸');
        el.after(fb);
      }
    }
    el.textContent = `💎 ${LS.short(balance())}`; el.title = '我的靈石：' + LS.all(balance()) + '（點開看我的角色和魚缸）';
    if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
  function float(n) {
    const el = document.getElementById('coinHud'); if (!el) return;
    const r = el.getBoundingClientRect(), f = document.createElement('div');
    f.className = 'cx-float'; f.textContent = '+' + LS.full(n);
    f.style.left = r.left + 'px'; f.style.top = (r.bottom + 4) + 'px';
    document.body.appendChild(f); setTimeout(() => f.remove(), 1100);
  }
  hud();
  window.addEventListener('storage', e => { if (e.key === KEY || e.key === RPG) hud(); });
  window.Game = { earn, coins: balance, hud };
})();
