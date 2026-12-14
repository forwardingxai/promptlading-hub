// promptlading.com 허브 방문·화면 행동 통계 (마이포워더 도구 shared/page.js 6)·10), 브리핑 /briefing/assets/stats.js 와 같은 방식)
// - promptlading.com에서만 동작. 로컬·미리보기·자동 점검 브라우저는 제외. ?stat=off 로 이 기기 제외, ?stat=on 으로 되돌림
//   (브리핑과 같은 저장 이름 pl:nostat 을 써서, 한 번 빼면 허브·브리핑 모두에서 빠짐)
// - Vercel Web Analytics(같은 도메인 /_vercel/insights) + 화면 행동 기록(같은 도메인 /api/collect → 수파베이스)
// - 쿠키 없음, 탭 단위 번호(sessionStorage)만. 입력 칸 내용·IP는 보내지 않음
(() => {
  if (location.hostname !== 'promptlading.com' || navigator.webdriver) return;
  try {
    const q = new URLSearchParams(location.search).get('stat');
    if (q === 'off') localStorage.setItem('pl:nostat', '1');
    if (q === 'on') localStorage.removeItem('pl:nostat');
    if (localStorage.getItem('pl:nostat')) return;
  } catch {}
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  document.head.appendChild(Object.assign(document.createElement('script'), { src: '/_vercel/insights/script.js', defer: true }));

  const rid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`).slice(0, 36);
  let sid;
  try { sid = sessionStorage.getItem('pl:sid') || rid(); sessionStorage.setItem('pl:sid', sid); } catch { sid = rid(); }
  const pv = rid();
  const clean = (p) => (p || '/').replace(/\.html$/, '').replace(/\/index$/, '/') || '/';
  const path = clean(location.pathname);
  const dev = () => (innerWidth < 768 ? 'mobile' : 'pc');
  const queue = [];
  const push = (e) => queue.push({ sid, pv, path, dev: dev(), vw: innerWidth, ...e });
  const send = () => {
    while (queue.length) {
      const body = JSON.stringify(queue.splice(0, 40));
      const ok = navigator.sendBeacon && navigator.sendBeacon('/api/collect', new Blob([body], { type: 'application/json' }));
      if (!ok) fetch('/api/collect', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
    }
  };
  const hostOrPath = (href) => {
    try {
      const u = new URL(href, location.href);
      if (u.host !== location.host) return u.host;
      return clean(u.pathname) === path && u.hash ? u.hash.slice(0, 60) : clean(u.pathname);
    } catch { return ''; }
  };
  // 유입 꼬리표(UTM)는 view 기록의 label에 "source/medium/campaign"으로 남긴다
  let utm = '';
  try { const p = new URLSearchParams(location.search); utm = ['utm_source', 'utm_medium', 'utm_campaign'].map((k) => p.get(k) || '').join('/'); if (utm === '//') utm = ''; } catch {}
  push({ kind: 'view', ref: document.referrer ? hostOrPath(document.referrer) : '', label: utm.slice(0, 80) || null });
  setTimeout(send, 1500);

  let last = Date.now(), active = 0, depth = 0;
  for (const ev of ['scroll', 'pointermove', 'pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => { last = Date.now(); }, { passive: true });
  const sections = new Map(), seen = new Set(), secMs = new Map();
  const nameOf = (el) => (el.dataset.trackSection || el.querySelector('h1,h2,h3')?.textContent || el.id || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const io = 'IntersectionObserver' in window && new IntersectionObserver((list) => {
    for (const en of list) {
      const enough = en.intersectionRect.height >= Math.min(innerHeight, en.boundingClientRect.height) * 0.5;
      if (en.isIntersecting && enough) seen.add(en.target); else seen.delete(en.target);
    }
  }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
  addEventListener('load', () => {
    for (const el of document.querySelectorAll('[data-track-section]')) {
      if (sections.size >= 30) break;
      const n = nameOf(el); if (n) { sections.set(el, n); io && io.observe(el); }
    }
  });
  setInterval(() => {
    const doc = document.documentElement;
    depth = Math.max(depth, Math.min(100, Math.round(((scrollY + innerHeight) / Math.max(1, doc.scrollHeight)) * 100)));
    if (document.visibilityState !== 'visible' || Date.now() - last > 30000) return;
    active += 1000;
    for (const el of seen) { const n = sections.get(el); secMs.set(n, (secMs.get(n) || 0) + 1000); }
  }, 1000);

  const CLICKABLE = 'a,button,summary,[role=button],[role=tab],[data-track]';
  const flush = () => {
    push({ kind: 'time', ms: active });
    push({ kind: 'scroll', y: depth });
    for (const [label, ms] of secMs) if (ms >= 1000) push({ kind: 'section', label, ms });
    send();
  };
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest && ev.target.closest(CLICKABLE);
    if (!t) return;
    const label = (t.dataset.track || t.getAttribute('aria-label') || t.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) || t.tagName.toLowerCase();
    const mouse = ev.detail > 0;
    const x = !mouse ? null : dev() === 'pc' ? Math.round(ev.pageX - innerWidth / 2) : Math.round((ev.pageX / innerWidth) * 1000) / 1000;
    const ref = t.href ? hostOrPath(t.href) : '';
    push({ kind: 'click', label, x, y: mouse ? Math.round(ev.pageY) : null, ref });
    if (ref && !ref.startsWith('#') && !(t.target && t.target !== '_self')) flush(); else send();
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  addEventListener('pagehide', flush);
  setInterval(() => { if (queue.length) send(); }, 20000);
})();
