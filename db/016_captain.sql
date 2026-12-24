-- 정기전 점수는 그 게임 그 팀의 팀장이 적는다. 운영진은 언제나 고칠 수 있다
-- 팀장: 운영진이 고른 사람(data.cap.g0.팀), 없으면 가입한 회원 가운데 에버가 가장 높은 사람. 하루 같은 팀이면 g0만 쓴다
create function private.cap_of(d jsonb, t int, g int) returns text language sql stable security definer set search_path='' as $$
  with r as (select exists(select 1 from jsonb_each(d->'players') x where x.value?'t') v),
  p as (select x.key k,x.value v from jsonb_each(d->'players') x where not coalesce((x.value->>'guest')::boolean,false)
    and coalesce(x.value->'t'->>('g'||g),x.value->>'team')=t::text)
  select coalesce((select k from p where k=d#>>array['cap',case when (select v from r) then 'g'||g else 'g0' end,t::text]),
    (select p.k from p left join public.members m on m.id::text=p.k order by (m.uid is not null) desc,coalesce(nullif(p.v->>'a','')::numeric,0) desc,coalesce((p.v->>'o')::int,0),p.k collate "C" limit 1)) $$;

create function private.score_set(e text, s jsonb) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; i text; k text; v text; t int; begin
  select data into d from public.events where id=e for update;
  if d is null or d->>'kind'<>'정기전' or d->'players' is null or coalesce((d->>'teams')::int,0)=0 then raise exception 'forbidden'; end if;
  if (d->>'date')::date not between private.today()::date-1 and private.today()::date then raise exception 'closed'; end if;
  if jsonb_typeof(s) is distinct from 'object' then raise exception 'bad'; end if;
  for i in select jsonb_object_keys(s) loop
    if not d->'players'?i then raise exception 'forbidden'; end if;
    if jsonb_typeof(s->i)<>'object' then raise exception 'bad'; end if;
    for k,v in select * from jsonb_each_text(s->i) loop
      if k!~'^g[0-9]$' or substr(k,2)::int>=(d->>'games')::int or coalesce(v,'')!~'^[0-9]{0,3}$' then raise exception 'bad'; end if;
      t:=coalesce(d#>>array['players',i,'t',k],d#>>array['players',i,'team'])::int;
      if private.cap_of(d,t,substr(k,2)::int) is distinct from m::text then raise exception 'forbidden'; end if;
    end loop;
    d:=private.merge(d,jsonb_build_object('players',jsonb_build_object(i,jsonb_build_object('s',s->i))));
  end loop;
  update public.events set data=d, updated_at=now() where id=e; end $$;
create function public.score_set(e text, s jsonb) returns void language sql security invoker set search_path='' as $$ select private.score_set(e,s) $$;
revoke execute on function private.cap_of, private.score_set, public.score_set from public, anon, authenticated;
grant execute on function private.score_set, public.score_set to authenticated;

-- 운영진이 팀장(cap)을 고를 수 있게 한다. 나머지는 013과 같다
create or replace function private.event_save(e text, p jsonb, rep text[]) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); o boolean:=private.is_op(); d jsonb; q jsonb; k text; mine boolean;
  basic text[]:=array['kind','title','place','date','time','memo','fee'];
  full_ text[]:=basic||array['games','teams','hw','players','ac','tp','minis','paid','card','plan','pay','cap'];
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
