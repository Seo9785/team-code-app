-- 새 일정 알림에 붙는 '참석하기' 버튼. 알림마다 그 사람, 그 일정에만 쓰는 번호를 함께 보낸다
alter table private.push_out add column ev text;
create table private.push_tok(k uuid primary key default gen_random_uuid(), member_id uuid not null references public.members(id) on delete cascade, event_id text not null references public.events(id) on delete cascade, unique(member_id,event_id));
create index on private.push_tok(event_id);
alter table private.push_tok enable row level security;
drop function private.push(uuid[],text,text,text);
create function private.push(ids_ uuid[], title_ text, body_ text, url_ text, ev_ text default null) returns void language plpgsql security definer set search_path='' as $$
declare j uuid; u text; begin
  select v into u from private.settings where k='push_url';
  if u is null or not exists(select 1 from private.push_subs where member_id=any(ids_)) then return; end if;
  insert into private.push_out(ids,title,body,url,ev) values(ids_,left(title_,80),left(body_,200),url_,ev_) returning id into j;
  perform net.http_post(url:=u, body:=jsonb_build_object('id',j));
exception when others then raise warning 'push: %', sqlerrm; end $$;
create or replace function private.on_event() returns trigger language plpgsql security definer set search_path='' as $$
declare d jsonb:=case when tg_op='DELETE' then old.data else new.data end; k text:=d->>'kind'; e text:=case when tg_op='DELETE' then old.id else new.id end; begin
  if d->>'date' < private.today() then return null; end if;
  if tg_op='INSERT' then
    perform private.push((select array_agg(id) from public.members where status='ok' and id is distinct from private.my_id()),'새 '||k||'이 올라왔어요',private.ev_line(d),'./#ev='||e,e);
  elsif tg_op='DELETE' then
    perform private.push(private.ev_yes(d),k||'이 취소됐어요',private.ev_line(d),'./#game');
  elsif old.data->'players' is null and d->'players' is not null then
    perform private.push((select array_agg(id) from public.members where status='ok' and d->'players'?id::text and id is distinct from private.my_id()),
      case when coalesce((d->>'teams')::int,0)>0 then '팀이 나왔어요' else '점수판이 열렸어요' end,private.ev_line(d),'./#ev='||e);
  elsif (old.data->>'date',old.data->>'time',old.data->>'place') is distinct from (d->>'date',d->>'time',d->>'place') then
    perform private.push(private.ev_yes(d),k||' 일정이 바뀌었어요',private.ev_line(d),'./#ev='||e);
  end if; return null;
exception when others then raise warning 'push: %', sqlerrm; return null; end $$;
create or replace function public.svc_push_take(j uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare r private.push_out; begin
  update private.push_out set done=now() where id=j and done is null and at>now()-interval '1 hour' returning * into r;
  if r.id is null then return null; end if;
  if r.ev is not null then insert into private.push_tok(member_id,event_id) select m.id,r.ev from public.members m join public.events e on e.id=r.ev where m.id=any(r.ids) on conflict do nothing; end if;
  return jsonb_build_object('title',r.title,'body',r.body,'url',r.url,'subs',coalesce((select jsonb_agg(jsonb_build_object('endpoint',s.endpoint,'p256dh',s.p256dh,'auth',s.auth,'k',t.k)) from private.push_subs s left join private.push_tok t on t.member_id=s.member_id and t.event_id=r.ev where s.member_id=any(r.ids)),'[]')); end $$;
-- 번호를 가진 폰만 부를 수 있다. 하는 일은 그 사람을 그 일정에 참석으로 바꾸는 것뿐이다
create function public.push_yes(k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare t private.push_tok; d jsonb; begin
  select x.* into t from private.push_tok x join public.members m on m.id=x.member_id and m.status='ok' where x.k=push_yes.k;
  if t.k is null then raise exception 'closed'; end if;
  update public.events set data=private.merge(data,jsonb_build_object('rsvp',jsonb_build_object(t.member_id::text,'yes'))),updated_at=now() where id=t.event_id and data->>'date'>=private.today() returning data into d;
  if d is null then raise exception 'closed'; end if;
  return jsonb_build_object('line',private.ev_line(d),'fee',case when d->>'kind'='정기전' and coalesce(d->'pay'->>t.member_id::text,'')='' then coalesce(nullif(d->>'fee','')::int,0) else 0 end); end $$;
revoke execute on function private.push, private.on_event, public.svc_push_take, public.push_yes from public, anon, authenticated;
grant execute on function public.svc_push_take to service_role;
grant execute on function public.push_yes to anon, authenticated;
