// 주최 측 홈페이지에서 읽은 것을 일정표의 대회에 맞춘다. 날짜와 대회 종류가 맞는 것만 쓰고, 애매하면 버린다
export type Meet = { id: string; host: string; day: string; title: string };
export type Row = { id: string; pre_day?: string; pre_time?: string | null; open_day?: string; open_time?: string | null; close_day?: string; close_time?: string | null; live?: boolean; note?: string };
export type Jin = { ct_id?: number; ct_title?: string; ct_start_date?: string; ct_app_start_time?: string; ct_app_end_time?: string };
export type Pk = { title: string; badge: string; place: string; pre: string; open: string };

// '2027-01-12 13:00:00' 을 날짜와 시각으로. 자정 정각은 시각을 정하지 않은 것으로 본다
export const at = (s: unknown): [string, string | null] | null => {
  const m = String(s ?? '').trim().match(/^(\d{4}-\d\d-\d\d)(?:[ T](\d\d:\d\d))?/);
  return m ? [m[1], m[2] && m[2] !== '00:00' ? m[2] : null] : null;
};
const key = (a: [string, string | null] | null) => a ? a[0] + ' ' + (a[1] ?? '00:00') : '';
const days = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
const span = (s: string) => { const [a, b] = String(s ?? '').split('~'); return [at(a), at(b)] as const };
// 지금이 접수 기간 안인지. 끝을 모르면 시작한 날 하루만 열린 것으로 본다
const within = (now: string, a: [string, string | null] | null, b: [string, string | null] | null) =>
  !!a && now >= key(a) && (b ? now <= (b[1] ? key(b) : b[0] + ' 23:59') : now.slice(0, 10) === a[0]);
const mine = (meets: Meet[], h: string) => meets.filter((m) => m.host === h);

// 진승: 대회 목록에서 대회 날이 같은 것. 같은 날이 여럿이면 이름이 가장 비슷한 것
export function jinRows(meets: Meet[], list: Jin[], now: string): Row[] {
  const real = list.filter((c) => c && c.ct_id && c.ct_start_date && !/테스트|test/i.test(c.ct_title ?? ''));
  return mine(meets, 'j').map((m) => {
    const words = m.title.split(/\s+/).filter((w) => w.length > 1), hit = (c: Jin) => words.filter((w) => (c.ct_title ?? '').includes(w)).length;
    const c = real.filter((x) => x.ct_start_date === m.day).sort((x, y) => hit(y) - hit(x) || x.ct_id! - y.ct_id!)[0];
    const a = at(c?.ct_app_start_time), b = at(c?.ct_app_end_time);
    if (!c || !a) return { id: m.id, live: false };
    return { id: m.id, open_day: a[0], open_time: a[1], ...(b ? { close_day: b[0], close_time: b[1] } : {}), live: within(now, a, b) };
  });
}

// 브런스윅: 날짜만 맞춘다. 접수 시각은 홈페이지에 없고, 지금 접수 중인지만 알 수 있다
export function brRows(meets: Meet[], items: { contestDate?: string; isReceiveOpen?: boolean }[]): Row[] {
  return mine(meets, 'b').map((m) => ({ id: m.id, live: items.some((x) => x && x.contestDate === m.day && x.isReceiveOpen === true) }));
}

// 퍼펙트코리아: 접수 목록 표에서 줄을 꺼낸다
export function pkParse(html: string): Pk[] {
  const txt = (s: string) => s.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(), out: Pk[] = [];
  for (const tr of html.match(/<tr[^>]*fnViewDetail[\s\S]*?<\/tr>/g) ?? []) {
    const td = tr.match(/<td[^>]*>[\s\S]*?<\/td>/g) ?? [];
    if (td.length < 5) continue;
    const badge = txt(td[1].match(/<span[^>]*badge[^>]*>[\s\S]*?<\/span>/)?.[0] ?? '');
    out.push({ badge, title: txt(td[1].replace(/<span[^>]*badge[^>]*>[\s\S]*?<\/span>/, '')), place: txt(td[2]), pre: txt(td[3]), open: txt(td[4]) });
  }
  return out;
}
const kind = (t: string) => /챔피언십/.test(t) ? 'c' : /클래식/.test(t) ? 'k' : /트랙|에보나이트/.test(t) ? 't' : /투어/.test(t) && !/주니어|아듀/.test(t) ? 'r' : '';
const kd = (a: [string, string | null]) => `${+a[0].slice(5, 7)}월 ${+a[0].slice(8)}일${a[1] ? ' ' + a[1] : ''}`;
// 대회 종류가 같고, 접수 마감이 대회 날보다 0~35일 앞인 줄만 그 대회의 것으로 본다. 투어는 이름에 적힌 달도 맞아야 한다
export function pkRows(meets: Meet[], list: Pk[], now: string): Row[] {
  return mine(meets, 'p').map((m) => {
    const k = kind(m.title), mon = +m.day.slice(5, 7);
    const L = list.map((x) => ({ x, pre: span(x.pre), open: span(x.open) })).filter(({ x, open }) => {
      const end = open[1] ?? open[0], gap = end ? days(end[0], m.day) : -1, mm = x.title.match(/(\d+)월/);
      return !!k && kind(x.title) === k && gap >= 0 && gap <= 35 && (k !== 'r' || !mm || +mm[1] === mon);
    });
    if (!L.length) return { id: m.id, live: false };
    const asc = (p: [string, string | null], q: [string, string | null]) => key(p).localeCompare(key(q)), some = (a: ([string, string | null] | null)[]) => a.filter((v): v is [string, string | null] => !!v).sort(asc);
    const open = some(L.map((r) => r.open[0]))[0], close = some(L.map((r) => r.open[1])).pop(), p0 = some(L.map((r) => r.pre[0]))[0], pre = p0 && open && key(p0) === key(open) ? undefined : p0; // 선접수와 접수가 같은 때면 접수 하나로 본다
    const starts = [...new Set(L.map((r) => key(r.open[0])))];
    const note = starts.length > 1 ? ('볼링장마다 접수 시작이 달라요: ' + L.filter((r) => r.open[0]).sort((p, q) => key(p.open[0]).localeCompare(key(q.open[0]))).map((r) => `${r.x.place.replace(/\s*볼링(장|센터)/, '')} ${kd(r.open[0]!)}`).join(', ')).slice(0, 300) : '';
    return { id: m.id, ...(pre ? { pre_day: pre[0], pre_time: pre[1] } : {}), ...(open ? { open_day: open[0], open_time: open[1] } : {}), ...(close ? { close_day: close[0], close_time: close[1] } : {}),
      live: L.some((r) => /접수\s*중/.test(r.x.badge) || within(now, r.pre[0], r.pre[1]) || within(now, r.open[0], r.open[1])), note };
  });
}
