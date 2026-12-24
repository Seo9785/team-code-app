-- 폰 알림. 보낼 일이 생기면 private.push_out 에 적고, push 함수(서버)가 번호를 받아 한 번만 보낸다
create table private.push_subs(
  endpoint text primary key check (char_length(endpoint)<1000 and endpoint ~ '^https://([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)/'),
  member_id uuid not null references public.members(id) on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,40}$'),
  at timestamptz not null default now());
create index on private.push_subs(member_id);
create table private.push_out(
  id uuid primary key default gen_random_uuid(), ids uuid[] not null, title text not null, body text not null, url text not null,
  at timestamptz not null default now(), done timestamptz, sent int, bad int);
alter table private.push_subs enable row level security;
alter table private.push_out enable row level security;

-- 알림이 잘못되어도 저장은 그대로 되어야 해서 오류를 삼킨다
create function private.push(ids_ uuid[], title_ text, body_ text, url_ text) returns void language plpgsql security definer set search_path='' as $$
declare j uuid; u text; begin
  select v into u from private.settings where k='push_url';
  if u is null or not exists(select 1 from private.push_subs where member_id=any(ids_)) then return; end if;
  insert into private.push_out(ids,title,body,url) values(ids_,left(title_,80),left(body_,200),url_) returning id into j;
  perform net.http_post(url:=u, body:=jsonb_build_object('id',j));
exception when others then raise warning 'push: %', sqlerrm; end $$;
create function private.kday(d text) returns text language sql stable set search_path='' as
$$ select to_char(d::date,'FMMM"월 "FMDD"일 "')||(array['일','월','화','수','목','금','토'])[extract(dow from d::date)::int+1]||'요일' $$;
create function private.ev_line(d jsonb) returns text language sql stable set search_path='' as
$$ select concat_ws(' · ', nullif(d->>'title',''), private.kday(d->>'date')||coalesce(' '||nullif(d->>'time',''),''), nullif(d->>'place','')) $$;
create function private.ev_yes(d jsonb) returns uuid[] language sql stable set search_path='' as
$$ select coalesce(array_agg(m.id),'{}') from public.members m where m.status='ok' and d->'rsvp'->>m.id::text='yes' and m.id is distinct from private.my_id() $$;

create function private.on_event() returns trigger language plpgsql security definer set search_path='' as $$
declare d jsonb:=case when tg_op='DELETE' then old.data else new.data end; k text:=d->>'kind'; e text:=case when tg_op='DELETE' then old.id else new.id end; begin
  if d->>'date' < private.today() then return null; end if;
  if tg_op='INSERT' then
    perform private.push((select array_agg(id) from public.members where status='ok' and id is distinct from private.my_id()),'새 '||k||'이 올라왔어요',private.ev_line(d),'./#ev='||e);
  elsif tg_op='DELETE' then
    perform private.push(private.ev_yes(d),k||'이 취소됐어요',private.ev_line(d),'./#game');
  elsif old.data->'players' is null and d->'players' is not null then
    perform private.push((select array_agg(id) from public.members where status='ok' and d->'players'?id::text and id is distinct from private.my_id()),
      case when coalesce((d->>'teams')::int,0)>0 then '팀이 나왔어요' else '점수판이 열렸어요' end,private.ev_line(d),'./#ev='||e);
  elsif (old.data->>'date',old.data->>'time',old.data->>'place') is distinct from (d->>'date',d->>'time',d->>'place') then
    perform private.push(private.ev_yes(d),k||' 일정이 바뀌었어요',private.ev_line(d),'./#ev='||e);
  end if; return null;
exception when others then raise warning 'push: %', sqlerrm; return null; end $$;
create trigger push_event after insert or update or delete on public.events for each row execute function private.on_event();

create function private.on_bill_people() returns trigger language plpgsql security definer set search_path='' as $$
declare r record; begin
  for r in select b.t,b.amt,b.due,array_agg(x.member_id) ids from neu x join public.bills b on b.id=x.bill_id where x.st='' and x.member_id is distinct from private.my_id() group by b.id loop
    perform private.push(r.ids,'낼 돈이 생겼어요',r.t||' '||to_char(r.amt,'FM999,999,999')||'원'||coalesce(' · '||private.kday(r.due::text)||'까지',''),'./#bill'); end loop; return null;
exception when others then raise warning 'push: %', sqlerrm; return null; end $$;
create trigger push_bill after insert on public.bill_people referencing new table as neu for each statement execute function private.on_bill_people();

create function private.on_wait() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.status='wait' and new.uid is not null and (tg_op='INSERT' or old.uid is null) then
    perform private.push((select array_agg(id) from public.members where op and status='ok'),'가입 신청이 왔어요',new.n||'님이 승인을 기다려요.','./#club'); end if; return null;
exception when others then raise warning 'push: %', sqlerrm; return null; end $$;
create trigger push_wait after insert or update of uid on public.members for each row execute function private.on_wait();

-- 날마다 저녁 7시(한국 시간): 내일 일정, 내일까지 낼 돈, 분기가 끝난 다음 날 결산
create function private.push_daily() returns void language plpgsql security definer set search_path='' as $$
declare tmr text:=to_char((now() at time zone 'Asia/Seoul')::date+1,'YYYY-MM-DD'); d0 date:=(now() at time zone 'Asia/Seoul')::date; r record; begin
  for r in select id,data d from public.events where data->>'date'=tmr loop
    perform private.push((select array_agg(x) from unnest(private.ev_yes(r.d)) x where not (coalesce((r.d->>'fee')::int,0)>0 and coalesce(r.d->'pay'->>x::text,'')='')),'내일 '||(r.d->>'kind')||'이 있어요',private.ev_line(r.d),'./#ev='||r.id);
    perform private.push((select array_agg(x) from unnest(private.ev_yes(r.d)) x where coalesce((r.d->>'fee')::int,0)>0 and coalesce(r.d->'pay'->>x::text,'')=''),'내일 '||(r.d->>'kind')||'이 있어요','참가비를 아직 안 보냈어요. '||private.ev_line(r.d),'./#ev='||r.id);
  end loop;
  for r in select b.t,b.amt,array_agg(p.member_id) ids from public.bills b join public.bill_people p on p.bill_id=b.id where b.due::text=tmr and p.st='' group by b.id loop
    perform private.push(r.ids,'내일까지 내 주세요',r.t||' '||to_char(r.amt,'FM999,999,999')||'원','./#bill'); end loop;
  if extract(day from d0)=1 and extract(month from d0) in (1,4,7,10) and exists(select 1 from public.events where data->>'kind'='정기전' and data->'players' is not null
      and data->>'date' between to_char(d0-interval '3 months','YYYY-MM-DD') and to_char(d0-1,'YYYY-MM-DD')) then
    perform private.push((select array_agg(id) from public.members where status='ok'),extract(quarter from d0-1)||'분기 결산이 나왔어요','MVP와 성장왕을 확인해 보세요.','./#season'); end if;
  delete from private.push_out where at<now()-interval '14 days';
end $$;

create function private.push_save(ep text, k text, a text) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); fresh boolean:=not exists(select 1 from private.push_subs where endpoint=ep and member_id=m); begin
  insert into private.push_subs(endpoint,member_id,p256dh,auth) values(ep,m,k,a) on conflict(endpoint) do update set member_id=m,p256dh=k,auth=a,at=now();
  delete from private.push_subs where member_id=m and endpoint not in (select endpoint from private.push_subs where member_id=m order by at desc limit 5);
  if fresh then perform private.push(array[m],'알림을 켰어요','새 일정, 팀, 회비가 나오면 여기로 알려 드릴게요.','./#home'); end if; end $$;
create function private.push_off(ep text) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin delete from private.push_subs where endpoint=ep and member_id=m; end $$;
create function private.push_key() returns text language plpgsql stable security definer set search_path='' as $$
begin perform private.guard(); return (select v from private.settings where k='vapid_pub'); end $$;
create function public.push_save(ep text, k text, a text) returns void language sql set search_path='' as $$ select private.push_save(ep,k,a) $$;
create function public.push_off(ep text) returns void language sql set search_path='' as $$ select private.push_off(ep) $$;
create function public.push_key() returns text language sql stable set search_path='' as $$ select private.push_key() $$;

-- push 함수(서버)만 쓰는 것
create function public.svc_push_take(j uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare r private.push_out; begin
  update private.push_out set done=now() where id=j and done is null and at>now()-interval '1 hour' returning * into r;
  if r.id is null then return null; end if;
  return jsonb_build_object('title',r.title,'body',r.body,'url',r.url,'subs',coalesce((select jsonb_agg(jsonb_build_object('endpoint',s.endpoint,'p256dh',s.p256dh,'auth',s.auth)) from private.push_subs s where s.member_id=any(r.ids)),'[]')); end $$;
create function public.svc_push_done(j uuid, ok int, no int, gone text[]) returns void language plpgsql security definer set search_path='' as $$
begin update private.push_out set sent=ok,bad=no where id=j; delete from private.push_subs where endpoint=any(gone); end $$;
create function public.svc_vapid(prv text default null, pub text default null) returns text language plpgsql security definer set search_path='' as $$
begin
  if prv is not null and not exists(select 1 from private.settings where k='vapid') then
    insert into private.settings values('vapid',prv),('vapid_pub',pub) on conflict do nothing; end if;
  return (select v from private.settings where k='vapid'); end $$;

revoke execute on function private.push, private.kday, private.ev_line, private.ev_yes, private.on_event, private.on_bill_people, private.on_wait, private.push_daily, private.push_save, private.push_off, private.push_key from public, anon, authenticated;
grant execute on function private.push_save, private.push_off, private.push_key to authenticated;
revoke execute on function public.push_save, public.push_off, public.push_key, public.svc_push_take, public.svc_push_done, public.svc_vapid from public, anon, authenticated;
grant execute on function public.push_save, public.push_off, public.push_key to authenticated;
grant execute on function public.svc_push_take, public.svc_push_done, public.svc_vapid to service_role;

-- 시험용 DB에는 없는 기능이라 있을 때만 켠다
do $$ begin
  if exists(select 1 from pg_available_extensions where name='pg_net') then
    create extension if not exists pg_net; create extension if not exists pg_cron;
    insert into private.settings values('push_url','https://qowqslcjtbfknkhqmjzb.supabase.co/functions/v1/push') on conflict do nothing;
    perform cron.schedule('push-daily','0 10 * * *','select private.push_daily()');
  end if; end $$;
