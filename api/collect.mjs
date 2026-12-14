// 화면 행동 통계 받기(Vercel 함수, 주소 /api/collect) — shared/page.js 10)이 보낸 기록을 수파베이스 ux_events 표에 덧붙인다.
// 같은 사이트에서 온 것만, 항목·길이·숫자 범위를 걸러서 넣는다. 접속 주소(IP)·브라우저 정보는 저장하지 않는다.
// 수파베이스 주소·키·비밀 값은 Vercel 환경 변수(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, VOICE_FN_SECRET)에만 — 코드에 넣지 않는다.
// 표에는 사이트 열쇠로 바로 넣을 수 없고(2026-12-01 — 검사를 건너뛴 가짜 기록·용량 채우기 막기), 이 받는 곳만 비밀 값으로
// ux_collect 함수를 불러 넣는다(docs/supabase/tools-db.sql). 이 PC의 방문 현황(scripts/traffic.mjs)이 ux_export 함수로 받아 간다.
const KINDS = new Set(['view', 'time', 'scroll', 'section', 'click']);
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : null);
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
const id = (v) => (typeof v === 'string' && /^[\w-]{6,40}$/.test(v) ? v : null);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const host = req.headers.host || '';
  const from = req.headers.origin || req.headers.referer || '';
  let sameSite = false;
  try { sameSite = new URL(from).host === host; } catch {}
  if (!sameSite || /bot|crawl|spider|slurp|headless|preview/i.test(req.headers['user-agent'] || '')) return res.status(204).end();

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  if (!Array.isArray(body)) return res.status(400).end();

  const rows = [];
  for (const e of body.slice(0, 40)) {
    if (!e || !KINDS.has(e.kind) || !id(e.sid) || !id(e.pv)) continue;
    const path = str(e.path, 200);
    if (!path || !path.startsWith('/')) continue;
    rows.push({
      sid: e.sid, pv: e.pv, path, kind: e.kind,
      site: host.toLowerCase().replace(/:\d+$/, '').replace(/^www\./, '').slice(0, 60), // 받은 사이트 주소 — 여러 사이트가 한 표에 넣어서(2026-12-14)
      dev: e.dev === 'mobile' ? 'mobile' : 'pc',
      vw: num(e.vw, 0, 10000),
      label: str(e.label, 80),
      ref: str(e.ref, 120),
      x: num(e.x, -5000, 5000),
      y: e.y == null ? null : Math.round(num(e.y, 0, 100000)),
      ms: e.ms == null ? null : Math.round(num(e.ms, 0, 86400000)),
    });
  }
  if (!rows.length) return res.status(204).end();

  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_PUBLISHABLE_KEY, secret = process.env.VOICE_FN_SECRET;
  if (!url || !key || !secret) return res.status(503).end();
  try {
    const r = await fetch(`${url}/rest/v1/rpc/ux_collect`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_secret: secret, p_rows: rows }),
      signal: AbortSignal.timeout(8000),
    });
    return res.status(r.ok ? 204 : 502).end();
  } catch {
    return res.status(502).end();
  }
}
