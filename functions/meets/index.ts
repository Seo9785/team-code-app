// 대회 접수 일정 읽기. DB가 준 열쇠가 맞을 때만 주최 측 홈페이지를 읽고, 일정표의 대회와 맞는 것만 DB에 알린다. 답에는 내용을 넣지 않는다
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { read } from './read.ts';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const rpc = async (f: string, a = {}) => { const r = await db.rpc(f, a); if (r.error) throw new Error(f + ': ' + r.error.message); return r.data };
Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') return new Response('no', { status: 405 });
    const k = String((await req.json().catch(() => ({}))).k ?? '');
    if (!/^[0-9a-f-]{36}$/.test(k)) return new Response('ok');
    const p = await rpc('svc_meets_begin', { key_: k });
    if (!p) return new Response('ok');
    const r = await read(p);
    if (r.missed.length) console.error('meets unreadable', r.missed.join());
    const n = await rpc('svc_meets_apply', { key_: k, rows_: r.rows });
    if (n) console.log('meets changed', n);
    return new Response('ok');
  } catch (e) { console.error(e instanceof Error ? e.message : e); return new Response('error', { status: 500 }) }
});
