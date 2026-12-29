-- 알림이 끊기지 않게: 폰이 알림 주소를 바꾸면 스스로 이어 붙인다.
-- 보내지 못한 주소는 바로 지우지 않고 gone 에 적어 둔다. 그래야 폰이 옛 주소를 대고 새 주소로 바꿀 수 있다
alter table private.push_subs add column gone timestamptz;

create or replace function private.push(ids_ uuid[], title_ text, body_ text, url_ text, ev_ text default null) returns void language plpgsql security definer set search_path='' as $$
declare j uuid; u text; begin
  select v into u from private.settings where k='push_url';
  if u is null or not exists(select 1 from private.push_subs where member_id=any(ids_) and gone is null) then return; end if;
  insert into private.push_out(ids,title,body,url,ev) values(ids_,left(title_,80),left(body_,200),url_,ev_) returning id into j;
  perform net.http_post(url:=u, body:=jsonb_build_object('id',j));
exception when others then raise warning 'push: %', sqlerrm; end $$;

create or replace function public.svc_push_take(j uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare r private.push_out; begin
  update private.push_out set done=now() where id=j and done is null and at>now()-interval '1 hour' returning * into r;
  if r.id is null then return null; end if;
  if r.ev is not null then insert into private.push_tok(member_id,event_id) select m.id,r.ev from public.members m join public.events e on e.id=r.ev where m.id=any(r.ids) on conflict do nothing; end if;
  return jsonb_build_object('title',r.title,'body',r.body,'url',r.url,'subs',coalesce((select jsonb_agg(jsonb_build_object('endpoint',s.endpoint,'p256dh',s.p256dh,'auth',s.auth,'k',t.k)) from private.push_subs s left join private.push_tok t on t.member_id=s.member_id and t.event_id=r.ev where s.member_id=any(r.ids) and s.gone is null),'[]')); end $$;

create or replace function public.svc_push_done(j uuid, ok int, no int, gone text[]) returns void language plpgsql security definer set search_path='' as $$
begin update private.push_out set sent=ok,bad=no where id=j;
  update private.push_subs s set gone=now() where s.endpoint=any(svc_push_done.gone) and s.gone is null;
  delete from private.push_subs s where s.gone<now()-interval '60 days'; end $$;

-- 돌려주는 값이 true 면 그 주소는 이미 죽은 것이라 폰이 새 주소를 받아 다시 불러야 한다.
-- old 가 null 이면 회원이 켜기를 누른 것이라 확인 알림을 보내고, 아니면 스스로 이어 붙인 것이라 조용히 바꾼다
drop function public.push_save(text,text,text); drop function private.push_save(text,text,text);
create function private.push_save(ep text, k text, a text, old text) returns boolean language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); fresh boolean:=not exists(select 1 from private.push_subs where endpoint=ep and member_id=m); begin
  if exists(select 1 from private.push_subs where endpoint=ep and gone is not null) then return true; end if;
  insert into private.push_subs(endpoint,member_id,p256dh,auth) values(ep,m,k,a) on conflict(endpoint) do update set member_id=m,p256dh=k,auth=a,at=now();
  delete from private.push_subs where member_id=m and endpoint=old and old<>ep;
  delete from private.push_subs where member_id=m and endpoint not in (select endpoint from private.push_subs where member_id=m order by gone is null desc,at desc limit 5);
  if fresh and old is null then perform private.push(array[m],'알림을 켰어요','팀이 나오거나 낼 돈이 생기면 여기로 알려 드릴게요.','./#home'); end if;
  return false; end $$;
create function public.push_save(ep text, k text, a text, old text default null) returns boolean language sql set search_path='' as $$ select private.push_save(ep,k,a,old) $$;

-- 앱이 닫혀 있을 때 폰이 부른다. 로그인 대신 옛 주소(그 폰과 서버만 아는 긴 값)를 가진 것으로 확인하고, 그 주소가 있던 회원의 새 주소로만 바꾼다
create function private.push_swap(old text, ep text, k text, a text) returns boolean language plpgsql security definer set search_path='' as $$
declare s private.push_subs; begin
  select x.* into s from private.push_subs x join public.members m on m.id=x.member_id and m.status='ok' where x.endpoint=old for update of x;
  if s.endpoint is null then return false; end if;
  if ep=old then return s.gone is not null; end if;
  if exists(select 1 from private.push_subs where endpoint=ep) then return false; end if;
  insert into private.push_subs(endpoint,member_id,p256dh,auth) values(ep,s.member_id,k,a); delete from private.push_subs where endpoint=old;
  return false; end $$;
create function public.push_swap(old text, ep text, k text, a text) returns boolean language sql security definer set search_path='' as $$ select private.push_swap(old,ep,k,a) $$;

revoke execute on function private.push, private.push_save, private.push_swap, public.push_save, public.push_swap, public.svc_push_take, public.svc_push_done from public, anon, authenticated;
grant execute on function private.push_save, public.push_save to authenticated;
grant execute on function public.push_swap to anon, authenticated;
grant execute on function public.svc_push_take, public.svc_push_done to service_role;
