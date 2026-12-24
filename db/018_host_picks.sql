-- 참석은 소모임에서 받는다. 앱에서는 운영진이나 벙을 만든 사람이 참석자를 골라 넣는다 (rsvp 를 통째로 바꿔 넣는다)
-- 회식은 새로 만들 수 없다. 일정 알림(새 일정, 바뀜, 취소, 하루 전, 직접 보내기)은 보내지 않고 팀과 돈에 관한 알림만 남긴다
-- 표와 옛 기록은 지우지 않는다. 쓰지 않게 된 함수는 부를 수 없게만 한다
create or replace function private.event_save(e text, p jsonb, rep text[]) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); o boolean:=private.is_op(); d jsonb; q jsonb; k text; mine boolean;
  basic text[]:=array['kind','title','place','date','time','memo','fee'];
  full_ text[]:=basic||array['games','teams','hw','players','ac','tp','minis','paid','card','plan','pay','cap','rsvp'];
begin
  if jsonb_typeof(p) is distinct from 'object' then raise exception 'bad'; end if;
  select data into d from public.events where id=e for update;
  mine:=coalesce(d->>'by'=m::text and d->>'kind'='벙',false);
  for k in select jsonb_object_keys(p) loop
    if not k=any(case when o or mine then full_ else basic end) then raise exception 'forbidden'; end if; end loop;
  if p?'date' and coalesce(p->>'date','') !~ '^\d{4}-\d\d-\d\d$' then raise exception 'bad'; end if;
  if p?'kind' and not coalesce(p->>'kind','')=any(array['정기전','벙']) then raise exception 'bad'; end if;
  if p?'fee' and coalesce((p->>'fee')::int,-1) not between 0 and 1000000 then raise exception 'bad'; end if;
  if p?'games' and coalesce((p->>'games')::int,0) not between 1 and 10 then raise exception 'bad'; end if;
  if p?'teams' and coalesce((p->>'teams')::int,-1) not between 0 and 6 then raise exception 'bad'; end if;
  if p->'plan'?'games' and coalesce((p#>>'{plan,games}')::int,0) not between 1 and 10 then raise exception 'bad'; end if;
  if p?'players' and (jsonb_typeof(p->'players') is distinct from 'object' or exists(select 1 from jsonb_each(p->'players') x where jsonb_typeof(x.value)<>'object')) then raise exception 'bad'; end if;
  -- 참석자는 회원 번호마다 yes 만 적는다
  if p?'rsvp' and (jsonb_typeof(p->'rsvp') is distinct from 'object' or exists(select 1 from jsonb_each(p->'rsvp') x
      where x.value is distinct from '"yes"'::jsonb or x.key !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$')) then raise exception 'bad'; end if;
  -- 사람이 적는 글 말고는 꺾쇠가 들어갈 일이 없다
  q:=p-array['title','place','memo','minis'];
  if q?'players' then q:=q||jsonb_build_object('players',(select coalesce(jsonb_object_agg(x.key,x.value-'n'),'{}') from jsonb_each(p->'players') x)); end if;
  if q::text ~ '[<>]' then raise exception 'bad'; end if;
  if d is null then
    if not p?&array['kind','date'] or (not o and p->>'kind'<>'벙') then raise exception 'forbidden'; end if;
    insert into public.events(id,data) values(e, p||jsonb_build_object('by',m,'at',(extract(epoch from now())*1000)::bigint,'rsvp',jsonb_build_object(m::text,'yes')));
  else
    if not o and (not mine or coalesce(p->>'kind','벙')<>'벙') then raise exception 'forbidden'; end if;
    -- 점수판을 통째로 고쳐도 그사이 다른 폰에서 적은 점수는 남긴다
    if 'players'=any(rep) and p?'players' and jsonb_typeof(d->'players')='object' then
      p:=p||jsonb_build_object('players',(select coalesce(jsonb_object_agg(x.key,case when d->'players'->x.key?'s' then x.value||jsonb_build_object('s',d->'players'->x.key->'s') else x.value end),'{}') from jsonb_each(p->'players') x)); end if;
    if rep is not null then foreach k in array rep loop if k=any(full_) then d:=d-k; end if; end loop; end if;
    update public.events set data=private.merge(d,p), updated_at=now() where id=e;
  end if;
end $$;

-- 일정이 바뀔 때 보내는 알림: 점수판이 처음 열릴 때(팀), 참가비를 낼 사람이 새로 생길 때
create or replace function private.on_event() returns trigger language plpgsql security definer set search_path='' as $$
declare d jsonb; o jsonb; e text; me uuid:=private.my_id(); fee int; was int; pay_ uuid[]; t text; begin
  if tg_op<>'UPDATE' then return null; end if;
  d:=new.data; o:=old.data; e:=new.id;
  if d->>'date' < private.today() then return null; end if;
  fee:=case when d->>'kind'='정기전' then coalesce((d->>'fee')::int,0) else 0 end;
  was:=case when o->>'kind'='정기전' then coalesce((o->>'fee')::int,0) else 0 end;
  -- 참가비가 있는 정기전의 참석자로 새로 들어간 회원. 참가비가 새로 생겼으면 참석자 모두
  if fee>0 then
    select array_agg(x.id) into pay_ from public.members x where x.status='ok' and x.id is distinct from me and d->'rsvp'->>x.id::text='yes'
      and coalesce(d->'pay'->>x.id::text,'')='' and (was=0 or o->'rsvp'->>x.id::text is distinct from 'yes');
  end if;
  if o->'players' is null and d->'players' is not null then
    t:=case when coalesce((d->>'teams')::int,0)>0 then '팀이 나왔어요' else '점수판이 열렸어요' end;
    perform private.push((select array_agg(x.id) from public.members x where x.status='ok' and x.id is distinct from me and d->'players'?x.id::text and not x.id=any(coalesce(pay_,'{}'))),t,private.ev_line(d),'./#ev='||e);
    -- 팀과 참가비가 함께 생겼으면 알림 하나로 묶는다
    perform private.push((select array_agg(x) from unnest(pay_) x where d->'players'?x::text),t,'참가비 '||to_char(fee,'FM999,999,999')||'원도 보내 주세요. '||private.ev_line(d),'./#pay='||e);
    pay_:=(select array_agg(x) from unnest(pay_) x where not d->'players'?x::text);
  end if;
  if pay_ is not null then perform private.push(pay_,'참가비를 보내 주세요',to_char(fee,'FM999,999,999')||'원 · '||private.ev_line(d),'./#pay='||e); end if;
  return null;
exception when others then raise warning 'push: %', sqlerrm; return null; end $$;

-- 날마다 저녁 7시(한국 시간): 내일 정기전의 참가비를 안 보낸 참석자, 내일까지 낼 돈, 분기가 끝난 다음 날 결산
create or replace function private.push_daily() returns void language plpgsql security definer set search_path='' as $$
declare tmr text:=to_char((now() at time zone 'Asia/Seoul')::date+1,'YYYY-MM-DD'); d0 date:=(now() at time zone 'Asia/Seoul')::date; r record; begin
  for r in select id,data d from public.events where data->>'date'=tmr and data->>'kind'='정기전' and coalesce((data->>'fee')::int,0)>0 loop
    perform private.push((select array_agg(x) from unnest(private.ev_yes(r.d)) x where coalesce(r.d->'pay'->>x::text,'')=''),'참가비를 아직 안 보냈어요',to_char((r.d->>'fee')::int,'FM999,999,999')||'원 · '||private.ev_line(r.d),'./#pay='||r.id);
  end loop;
  for r in select b.t,b.amt,array_agg(p.member_id) ids from public.bills b join public.bill_people p on p.bill_id=b.id where b.due::text=tmr and p.st='' group by b.id loop
    perform private.push(r.ids,'내일까지 내 주세요',r.t||' '||to_char(r.amt,'FM999,999,999')||'원','./#bill'); end loop;
  if extract(day from d0)=1 and extract(month from d0) in (1,4,7,10) and exists(select 1 from public.events where data->>'kind'='정기전' and data->'players' is not null
      and data->>'date' between to_char(d0-interval '3 months','YYYY-MM-DD') and to_char(d0-1,'YYYY-MM-DD')) then
    perform private.push((select array_agg(id) from public.members where status='ok'),extract(quarter from d0-1)||'분기 결산이 나왔어요','MVP와 성장왕을 확인해 보세요.','./#season'); end if;
  delete from private.push_out where at<now()-interval '14 days';
end $$;

create or replace function private.push_save(ep text, k text, a text) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); fresh boolean:=not exists(select 1 from private.push_subs where endpoint=ep and member_id=m); begin
  insert into private.push_subs(endpoint,member_id,p256dh,auth) values(ep,m,k,a) on conflict(endpoint) do update set member_id=m,p256dh=k,auth=a,at=now();
  delete from private.push_subs where member_id=m and endpoint not in (select endpoint from private.push_subs where member_id=m order by at desc limit 5);
  if fresh then perform private.push(array[m],'알림을 켰어요','팀이 나오거나 낼 돈이 생기면 여기로 알려 드릴게요.','./#home'); end if; end $$;

-- 회원이 스스로 누르는 참석, 알림 안의 참석하기, 직접 보내는 일정 알림은 이제 쓰지 않는다
revoke execute on function private.rsvp, public.rsvp, public.push_yes, private.event_ping, public.event_ping, private.event_nudge, public.event_nudge from public, anon, authenticated;
