// 주최 측 홈페이지 세 곳을 읽는다. 읽지 못한 곳은 null 로 두고 건너뛴다
import { brRows, type Jin, jinRows, type Meet, pkParse, pkRows, type Row } from './parse.ts';
export type Plan = { now: string; hosts: string[]; meets: Meet[] };
const UA = 'Mozilla/5.0 (compatible; schedule-check/1.0)';
// 안 되면 조금 쉬었다 다시 해 본다
const get = async (u: string, tries = 1, h: Record<string, string> = {}) => {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(u, { headers: { 'user-agent': UA, accept: 'application/json, text/html;q=0.9', ...h }, signal: AbortSignal.timeout(10000) }); if (r.ok) return r; await r.body?.cancel() } catch (_) { /* 다시 */ }
    if (i < tries - 1) await new Promise((y) => setTimeout(y, 700 * (i + 1)));
  }
  return null;
};
// 진승: 홈페이지의 대회 목록이 쓰는 주소. 아직 끝나지 않은 대회와 접수 시각이 나온다
async function jin(p: Plan): Promise<Row[] | null> {
  const j = await (await get('https://bowlingkorea.com/api/v1/home/contest/list?page=0&size=20', 2))?.json().catch(() => null), L = j?.datas?.content;
  if (!Array.isArray(L)) return null;
  const rows = jinRows(p.meets, L as Jin[], p.now);
  // 목록에 대회가 있는데 일정표와 하나도 안 맞으면 기록해 둔다. 주최 측이 날짜를 바꿨거나 목록 모양이 달라진 것일 수 있다
  if (L.length && !rows.some((r) => r.open_day)) console.warn('meets jin unmatched', (L as Jin[]).map((c) => c?.ct_start_date).join());
  return rows;
}
async function brunswick(p: Plan): Promise<Row[] | null> {
  const j = await (await get('https://roundh1.mycafe24.com/api/contest/controller/ajax.contest_list?page=1&perPage=50', 3, { referer: 'https://brunswickkorea.co.kr/' }))?.json().catch(() => null);
  return Array.isArray(j?.data?.items) ? brRows(p.meets, j.data.items) : null;
}
async function perfect(p: Plan): Promise<Row[] | null> {
  const t = await (await get('https://www.perfectkorea.com/championship/list.pk?mid=H7&mn=3&smn=7', 2))?.text().catch(() => null);
  return t && /선접수일정/.test(t) ? pkRows(p.meets, pkParse(t), p.now) : null;
}
export async function read(p: Plan): Promise<{ rows: Row[]; missed: string[] }> {
  const on = (h: string) => p.hosts.includes(h);
  const [j, b, f] = await Promise.all([on('j') ? jin(p) : null, on('b') ? brunswick(p) : null, on('p') ? perfect(p) : null]);
  return { rows: [...(j ?? []), ...(b ?? []), ...(f ?? [])], missed: [['j', j], ['b', b], ['p', f]].filter(([h, v]) => on(h as string) && !v).map(([h]) => h as string) };
}
