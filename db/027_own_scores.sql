-- 정기전과 벙 점수는 회원이 자기 것만 적는다 (016의 팀장 규칙을 대신함). 운영진은 모두, 벙을 만든 사람은 자기 벙 점수를 event_save 로 적는다
-- 게스트는 회원이 아니라서 운영진이나 벙을 만든 사람이 적는다
create or replace function private.score_set(e text, s jsonb) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; i text; k text; v text; begin
  select data into d from public.events where id=e for update;
  if d is null or coalesce(d->>'kind','') not in ('정기전','벙') or jsonb_typeof(d->'players') is distinct from 'object' then raise exception 'forbidden'; end if;
  if jsonb_typeof(s) is distinct from 'object' then raise exception 'bad'; end if;
  for i in select jsonb_object_keys(s) loop
    if i<>m::text or not d->'players'?i then raise exception 'forbidden'; end if;
    if jsonb_typeof(s->i)<>'object' then raise exception 'bad'; end if;
    for k,v in select * from jsonb_each_text(s->i) loop
      if k!~'^g[0-9]$' or substr(k,2)::int>=(d->>'games')::int or coalesce(v,'')!~'^[0-9]{0,3}$' then raise exception 'bad'; end if;
    end loop;
  end loop;
  if (d->>'date')::date not between private.today()::date-1 and private.today()::date then raise exception 'closed'; end if;
  if s='{}'::jsonb then return; end if;
  update public.events set data=private.merge(d,jsonb_build_object('players',jsonb_build_object(m::text,jsonb_build_object('s',s->(m::text))))), updated_at=now() where id=e; end $$;
