// 폰 알림 보내기. DB가 적어 둔 알림의 번호만 받아 한 번 보낸다. 번호를 모르면 아무것도 할 수 없고, 답에는 내용을 넣지 않는다
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { newKeys, seal, vapid } from './webpush.ts';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const rpc = async (f: string, a = {}) => { const r = await db.rpc(f, a); if (r.error) throw new Error(f + ': ' + r.error.message); return r.data };
const SITE = 'https://seo9785.github.io/team-code-app/';
let prv = '';
Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') return new Response('no', { status: 405 });
    if (!prv) { prv = await rpc('svc_vapid') ?? ''; if (!prv) { const k = await newKeys(); prv = await rpc('svc_vapid', { prv: k.prv, pub: k.pub }) } }
    const id = String((await req.json().catch(() => ({}))).id ?? '');
    if (!/^[0-9a-f-]{36}$/.test(id)) return new Response('ok');
    const p = await rpc('svc_push_take', { j: id });
    if (!p) return new Response('ok');
    const text = (k?: string) => JSON.stringify({ title: p.title, body: p.body, url: p.url, k }), gone: string[] = []; let ok = 0, no = 0;
    await Promise.all(p.subs.map(async (s: { endpoint: string; p256dh: string; auth: string; k?: string }) => {
      try {
        const r = await fetch(s.endpoint, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(15000), headers: { authorization: await vapid(s.endpoint, prv, SITE), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '86400', urgency: 'high' }, body: await seal(text(s.k ?? undefined), s.p256dh, s.auth) });
        if (r.ok) ok++; else { no++; if (r.status === 404 || r.status === 410) gone.push(s.endpoint); else console.error('push', new URL(s.endpoint).host, r.status, (await r.text()).slice(0, 200)) }
      } catch (e) { no++; console.error('push', e instanceof Error ? e.message : e) }
    }));
    await rpc('svc_push_done', { j: id, ok, no, gone });
    return new Response('ok');
  } catch (e) { console.error(e instanceof Error ? e.message : e); return new Response('error', { status: 500 }) }
});
