-- 사이드에 핀 내기(pin)와 등수별 금액(cu)을 더하고, 벙을 만든 사람도 그 벙의 점수판을 쓸 수 있게 한다
create or replace function private.event_save(e text, p jsonb, rep text[]) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); o boolean:=private.is_op(); d jsonb; k text; mine boolean;
  basic text[]:=array['kind','title','place','date','time','memo'];
  full_ text[]:=basic||array['games','teams','hw','players','ac','tp','minis','paid','card','plan'];
begin
  if jsonb_typeof(p) is distinct from 'object' then raise exception 'bad'; end if;
  select data into d from public.events where id=e for update;
  mine:=coalesce(d->>'by'=m::text and d->>'kind'='벙',false);
  for k in select jsonb_object_keys(p) loop
    if not k=any(case when o or mine then full_ else basic end) then raise exception 'forbidden'; end if; end loop;
  if p?'date' and (p->>'date') !~ '^\d{4}-\d\d-\d\d$' then raise exception 'bad'; end if;
  if p?'kind' and not (p->>'kind')=any(array['정기전','벙']) then raise exception 'bad'; end if;
  if d is null then
    if not p?&array['kind','date'] or (not o and p->>'kind'<>'벙') then raise exception 'forbidden'; end if;
    insert into public.events(id,data) values(e, p||jsonb_build_object('by',m,'at',(extract(epoch from now())*1000)::bigint,'rsvp',jsonb_build_object(m::text,'yes')));
  else
    if not o and (not mine or coalesce(p->>'kind','벙')<>'벙') then raise exception 'forbidden'; end if;
    if rep is not null then foreach k in array rep loop if k=any(full_) then d:=d-k; end if; end loop; end if;
    update public.events set data=private.merge(d,p), updated_at=now() where id=e;
  end if;
end $$;
create or replace function private.side_add(e text, s text, p jsonb) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; n int; way text:=coalesce(p->>'d',''); a jsonb; begin
  select data into d from public.events where id=e for update;
  if d->'players' is null or d->'sides'?s or s !~ '^[a-z0-9]{4,40}$' or coalesce((p->>'amt')::int,0) not between 1 and (case way when 'pin' then 10000 else 10000000 end)
    or jsonb_typeof(p->'p') is distinct from 'object' or not way=any(array['w1','w2','w3','cu','pin']) then raise exception 'bad'; end if;
  select count(*) into n from jsonb_object_keys(p->'p');
  if exists(select 1 from jsonb_object_keys(p->'p') k where not d->'players'?k) then raise exception 'bad'; end if;
  if way='cu' then
    if jsonb_typeof(p->'a') is distinct from 'array' then raise exception 'bad'; end if;
    select jsonb_agg(v::bigint order by i) into a from jsonb_array_elements_text(p->'a') with ordinality x(v,i);
    if a is null or jsonb_array_length(a)>3 or exists(select 1 from jsonb_array_elements_text(a) v where v::bigint<0)
      or (select sum(v::bigint) from jsonb_array_elements_text(a) v)<>(p->>'amt')::bigint*n then raise exception 'bad'; end if;
  end if;
  update public.events set data=private.merge(d,jsonb_build_object('sides',jsonb_build_object(s,jsonb_build_object('n',left(p->>'n',20),'amt',(p->>'amt')::int,'g',p->'g','hc',p->'hc','d',way,'p',p->'p','by',m)||case when a is null then '{}'::jsonb else jsonb_build_object('a',a) end))),updated_at=now() where id=e; end $$;
