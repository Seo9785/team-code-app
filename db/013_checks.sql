-- 저장할 때의 검사를 더 엄격하게 하고, 이미 명단에 있던 이름으로 온 가입 신청을 구분한다
-- prior: null 새 이름, same 적은 연락처가 명단과 같음, diff 다름, none 명단에 연락처가 없음
alter table public.members add column prior text check (prior in ('same','diff','none'));
grant update(prior) on public.members to authenticated;
-- 명단에 있던 사람의 신청을 거절해도 옛 기록은 지우지 못한다
drop policy m_del on public.members;
create policy m_del on public.members for delete to authenticated using ((select private.is_op()) and not (status='wait' and prior is not null));

create or replace function private.event_save(e text, p jsonb, rep text[]) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); o boolean:=private.is_op(); d jsonb; q jsonb; k text; mine boolean;
  basic text[]:=array['kind','title','place','date','time','memo','fee'];
  full_ text[]:=basic||array['games','teams','hw','players','ac','tp','minis','paid','card','plan','pay'];
begin
  if jsonb_typeof(p) is distinct from 'object' then raise exception 'bad'; end if;
  select data into d from public.events where id=e for update;
  mine:=coalesce(d->>'by'=m::text and d->>'kind' in ('벙','회식'),false);
  for k in select jsonb_object_keys(p) loop
    if not k=any(case when o or mine then full_ else basic end) then raise exception 'forbidden'; end if; end loop;
  if p?'date' and coalesce(p->>'date','') !~ '^\d{4}-\d\d-\d\d$' then raise exception 'bad'; end if;
  if p?'kind' and not coalesce(p->>'kind','')=any(array['정기전','벙','회식']) then raise exception 'bad'; end if;
  if p?'fee' and coalesce((p->>'fee')::int,-1) not between 0 and 1000000 then raise exception 'bad'; end if;
  if p?'games' and coalesce((p->>'games')::int,0) not between 1 and 10 then raise exception 'bad'; end if;
  if p?'teams' and coalesce((p->>'teams')::int,-1) not between 0 and 6 then raise exception 'bad'; end if;
  if p->'plan'?'games' and coalesce((p#>>'{plan,games}')::int,0) not between 1 and 10 then raise exception 'bad'; end if;
  if p?'players' and (jsonb_typeof(p->'players') is distinct from 'object' or exists(select 1 from jsonb_each(p->'players') x where jsonb_typeof(x.value)<>'object')) then raise exception 'bad'; end if;
  -- 사람이 적는 글 말고는 꺾쇠가 들어갈 일이 없다
  q:=p-array['title','place','memo','minis'];
  if q?'players' then q:=q||jsonb_build_object('players',(select coalesce(jsonb_object_agg(x.key,x.value-'n'),'{}') from jsonb_each(p->'players') x)); end if;
  if q::text ~ '[<>]' then raise exception 'bad'; end if;
  if d is null then
    if not p?&array['kind','date'] or (not o and p->>'kind' not in ('벙','회식')) then raise exception 'forbidden'; end if;
    insert into public.events(id,data) values(e, p||jsonb_build_object('by',m,'at',(extract(epoch from now())*1000)::bigint,'rsvp',jsonb_build_object(m::text,'yes')));
  else
    if not o and (not mine or coalesce(p->>'kind','벙') not in ('벙','회식')) then raise exception 'forbidden'; end if;
    -- 점수판을 통째로 고쳐도 그사이 다른 폰에서 적은 점수는 남긴다
    if 'players'=any(rep) and p?'players' and jsonb_typeof(d->'players')='object' then
      p:=p||jsonb_build_object('players',(select coalesce(jsonb_object_agg(x.key,case when d->'players'->x.key?'s' then x.value||jsonb_build_object('s',d->'players'->x.key->'s') else x.value end),'{}') from jsonb_each(p->'players') x)); end if;
    if rep is not null then foreach k in array rep loop if k=any(full_) then d:=d-k; end if; end loop; end if;
    update public.events set data=private.merge(d,p), updated_at=now() where id=e;
  end if;
end $$;

create or replace function private.side_add(e text, s text, p jsonb) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; n int; way text:=coalesce(p->>'d',''); t text:=p->>'t'; a jsonb; begin
  select data into d from public.events where id=e for update;
  if d->>'kind'='정기전' and not private.is_op() then raise exception 'forbidden'; end if;
  if d->'sides'->s->>'by'=m::text then return; end if; -- 답을 못 받아 다시 누른 저장
  if (p-'n')::text ~ '[<>]' or not coalesce(p->'g'='"all"' or (p->>'g' ~ '^\d$' and jsonb_typeof(p->'g')='number') or p->'g'->>'n' ~ '^[1-6]$',false) then raise exception 'bad'; end if;
  if d->'players' is null or d->'sides'?s or s !~ '^[a-z0-9]{4,40}$' or coalesce((p->>'amt')::int,0) not between 1 and (case way when 'pin' then 10000 else 10000000 end)
    or jsonb_typeof(p->'p') is distinct from 'object' or not way=any(array['w1','w2','w3','cu','pin','auto']) or (t is not null and (t not in ('fee','br') or way in ('cu','pin')))
    or (t is null and way='auto') or (t='br' and jsonb_typeof(p->'g') is distinct from 'number') then raise exception 'bad'; end if;
  select count(*) into n from jsonb_object_keys(p->'p');
  if exists(select 1 from jsonb_object_keys(p->'p') k where not d->'players'?k) then raise exception 'bad'; end if;
  if way='cu' then
    if jsonb_typeof(p->'a') is distinct from 'array' then raise exception 'bad'; end if;
    select jsonb_agg(v::bigint order by i) into a from jsonb_array_elements_text(p->'a') with ordinality x(v,i);
    if a is null or jsonb_array_length(a)>3 or exists(select 1 from jsonb_array_elements_text(a) v where v::bigint<0)
      or (select sum(v::bigint) from jsonb_array_elements_text(a) v)<>(p->>'amt')::bigint*n then raise exception 'bad'; end if;
  end if;
  update public.events set data=private.merge(d,jsonb_build_object('sides',jsonb_build_object(s,jsonb_build_object('n',left(p->>'n',20),'amt',(p->>'amt')::int,'g',p->'g','hc',p->'hc','d',way,'p',p->'p','by',m)
    ||case when a is null then '{}'::jsonb else jsonb_build_object('a',a) end||case when t is null then '{}'::jsonb else jsonb_build_object('t',t,'open',true,'fee',p->'p') end))),updated_at=now() where id=e; end $$;
