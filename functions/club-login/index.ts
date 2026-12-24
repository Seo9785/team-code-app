import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
const url = Deno.env.get('SUPABASE_URL')!;
const key = (many: string, one: string) => { try { return JSON.parse(Deno.env.get(many)!)['default'] } catch { return Deno.env.get(one)! } };
const secret = key('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'), pub = key('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY');
const opt = { auth: { persistSession: false, autoRefreshToken: false } };
const db = createClient(url, secret, opt);
const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' };
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: H });
const setting = async (k: string) => { const r = await db.rpc('svc_setting', { k_: k }); if (r.error || !r.data) throw new Error('setting'); return r.data as string };
const allow = async (k: string, m: number) => { const r = await db.rpc('svc_try', { k_: k, max_: m }); if (r.error) throw r.error; return r.data as boolean };
const mail = (id: string) => `${id}@member.teamcode.invalid`;
async function pw(id: string, pin: string) {
  const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(await setting('pepper')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, e.encode(id + ':' + pin)))].map(x => x.toString(16).padStart(2, '0')).join('');
}
async function session(id: string, pin: string) {
  const r = await createClient(url, pub, opt).auth.signInWithPassword({ email: mail(id), password: await pw(id, pin) });
  return r.data?.session ? { access_token: r.data.session.access_token, refresh_token: r.data.session.refresh_token } : null;
}
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: H });
  try {
    const b = await req.json(), name = String(b.name ?? '').trim(), pin = String(b.pin ?? '');
    const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'none';
    if (b.do === 'reset') { // 운영진이 번호를 잊은 회원의 로그인을 지운다. 다시 가입하면 승인을 또 받는다
      const u = await db.auth.getUser((req.headers.get('authorization') ?? '').replace(/^Bearer /i, ''));
      if (!u.data.user) return out({ error: 'forbidden' }, 403);
      const me = await db.from('members').select('id').eq('uid', u.data.user.id).eq('op', true).eq('status', 'ok').maybeSingle();
      const m = await db.from('members').select('id,uid').eq('id', String(b.id)).maybeSingle();
      if (!me.data || !m.data || m.data.id === me.data.id) return out({ error: 'forbidden' }, 403);
      if (m.data.uid) { const d = await db.auth.admin.deleteUser(m.data.uid); if (d.error) throw d.error }
      return out({ ok: true });
    }
    if (!name || name.length > 12 || !/^\d{6}$/.test(pin)) return out({ error: 'input' }, 400);
    if (!await allow('ip:' + ip, 40)) return out({ error: 'slow' }, 429);
    const nk = 'n:' + name, found = await db.from('members').select('id,uid,status,prior').eq('n', name).maybeSingle();
    if (found.error) throw found.error;
    if (b.do === 'login') {
      if (!await allow(nk, 6)) return out({ error: 'slow' }, 429);
      const s = found.data?.uid ? await session(found.data.id, pin) : null;
      if (!s) return out({ error: 'wrong' }, 401);
      await db.rpc('svc_clear', { k_: nk });
      return out(s);
    }
    if (b.do === 'join') {
      const code = String(b.code ?? '').trim().toUpperCase();
      let owner = false;
      if (code !== await setting('code')) {
        owner = code === await setting('owner');
        if (owner) { const c = await db.from('members').select('id', { count: 'exact', head: true }).eq('op', true).eq('status', 'ok').not('uid', 'is', null); owner = !c.error && c.count === 0 }
        if (!owner) { if (!await allow('code:' + ip, 8)) return out({ error: 'slow' }, 429); return out({ error: 'code' }, 401) }
      }
      if (found.data?.uid) return out({ error: 'taken' }, 409);
      const phone = String(b.phone ?? '').replace(/\D/g, ''), birth = String(b.birth ?? ''), bd = new Date(birth + 'T00:00:00Z');
      if (phone && !/^01\d{8,9}$/.test(phone)) return out({ error: 'phone' }, 400);
      if (birth && (!/^\d{4}-\d\d-\d\d$/.test(birth) || isNaN(+bd) || bd.toISOString().slice(0, 10) !== birth || birth < '1920-01-01' || +bd > Date.now())) return out({ error: 'birth' }, 400);
      if (/^(\d)\1{5}$/.test(pin) || pin === '123456' || pin === '654321' || (birth && pin === birth.slice(2).replace(/-/g, ''))) return out({ error: 'pin' }, 400);
      // 명단에 있던 이름이면 옛 연락처를 지키고, 적은 것과 같은지만 운영진에게 알린다
      const was = !!found.data && (found.data.status === 'ok' || !!found.data.prior);
      const old = was ? await db.from('member_info').select('phone,birth').eq('member_id', found.data!.id).maybeSingle() : null;
      if (old?.error) throw old.error;
      const o = old?.data, prior = !was || owner ? null : !(o?.phone || o?.birth) ? 'none' : (!o.phone || o.phone === phone) && (!o.birth || o.birth === birth) ? 'same' : 'diff';
      let id = found.data?.id, made = false;
      if (!id) { const r = await db.from('members').insert({ n: name, status: 'wait' }).select('id').single(); if (r.error) return out({ error: 'taken' }, 409); id = r.data.id; made = true }
      const u = await db.auth.admin.createUser({ email: mail(id!), password: await pw(id!, pin), email_confirm: true });
      if (u.error) { if (made) await db.from('members').delete().eq('id', id!); throw u.error }
      const r = await db.from('members').update({ uid: u.data.user.id, status: owner ? 'ok' : 'wait', prior, ...(typeof b.w === 'boolean' && (!was || prior === 'none') ? { w: b.w } : {}), ...(owner ? { op: true } : {}) }).eq('id', id!).is('uid', null).select('id');
      if (r.error || !r.data.length) { await db.auth.admin.deleteUser(u.data.user.id); return out({ error: 'taken' }, 409) }
      if (phone || birth) { const i = await db.from('member_info').upsert({ member_id: id, phone: o?.phone || phone, birth: o?.birth || birth || null }); if (i.error) console.error('info', i.error.message) }
      return out(await session(id!, pin) ?? { error: 'server' });
    }
    return out({ error: 'input' }, 400);
  } catch (e) { console.error(e instanceof Error ? e.message : e); return out({ error: 'server' }, 500) }
});
