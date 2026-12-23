-- 참가비 사이드(fee)와 브리킥(br): 회원이 참여를 누르고, 참가비를 현금으로 받은 운영진(벙이면 만든 사람)이 참여 완료를 눌러야 참가자가 된다
create or replace function private.side_add(e text, s text, p jsonb) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; n int; way text:=coalesce(p->>'d',''); t text:=p->>'t'; a jsonb; begin
  select data into d from public.events where id=e for update;
  if d->>'kind'='정기전' and not private.is_op() then raise exception 'forbidden'; end if;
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

create function private.side_act(e text, s text, act text, who text, val text) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; x jsonb; boss boolean; n int; r int; dr jsonb; begin
  select data into d from public.events where id=e for update;
  x:=d->'sides'->s;
  if x is null or x->>'t' is null or coalesce((x->>'off')::boolean,false) then raise exception 'bad'; end if;
  boss:=private.is_op() or (x->>'by'=m::text and d->>'kind'<>'정기전');
  if act in ('join','leave') then
    if not boss and who is distinct from m::text then raise exception 'forbidden'; end if;
    if not (x->>'open')::boolean then raise exception 'side_closed'; end if;
    if d->'players'?who is not true then raise exception 'not_player'; end if;
    if act='leave' and not boss and coalesce(x->'fee','{}')?who then raise exception 'side_paid'; end if;
    x:=case act when 'join' then jsonb_set(x,array['p',who],'1') else (x#-array['p',who])#-array['fee',who] end;
  elsif not boss then raise exception 'forbidden';
  elsif act='start' then
    select count(*) into n from jsonb_object_keys(coalesce(x->'fee','{}')) k where d->'players'?k;
    if not (x->>'open')::boolean or n<2 then raise exception 'bad'; end if;
    x:=x||'{"open":false}';
    if x->>'t'='br' then
      r:=ceil(log(2,n)-1e-9); if (x->>'g')::int+r>(d->>'games')::int then raise exception 'bad'; end if;
      select jsonb_agg(k order by gen_random_uuid()) into dr from jsonb_object_keys(coalesce(x->'fee','{}')) k where d->'players'?k;
      x:=x||jsonb_build_object('draw',dr,'win','{}'::jsonb);
    end if;
  elsif act='reopen' then x:=(x-'draw'-'win')||'{"open":true}';
  elsif act='win' then
    if val is null or val !~ '^\d-\d{1,2}$' or not coalesce(x->'draw','[]')?who then raise exception 'bad'; end if;
    x:=jsonb_set(x,array['win',val],to_jsonb(who));
  elsif act='fee' then
    if not (x->>'open')::boolean then raise exception 'side_closed'; end if;
    if d->'players'?who is not true then raise exception 'not_player'; end if;
    x:=jsonb_set(x,array['p',who],'1')||jsonb_build_object('fee',coalesce(x->'fee','{}')||jsonb_build_object(who,1));
  else raise exception 'bad'; end if;
  update public.events set data=jsonb_set(data,array['sides',s],x),updated_at=now() where id=e; end $$;
create function public.side_act(e text, s text, act text, who text default null, val text default null) returns void language sql set search_path='' as $$ select private.side_act(e,s,act,who,val) $$;
revoke all on function private.side_act, public.side_act from public, anon;
grant execute on function private.side_act, public.side_act to authenticated;
