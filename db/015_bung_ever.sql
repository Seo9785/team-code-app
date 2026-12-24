-- 벙 점수도 운영진이 승인하면 에버에 넣는다. events.data.ever: 없음 아직, ok 넣음, no 넣지 않음
create function private.event_ever(e text, v text) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; begin
  if not private.is_op() then raise exception 'forbidden'; end if;
  if v is null or v not in ('ok','no') then raise exception 'bad'; end if;
  select data into d from public.events where id=e for update;
  if d is null or d->>'kind'<>'벙' or d->'players' is null or coalesce(d->>'date','')>private.today() then raise exception 'closed'; end if;
  update public.events set data=data||jsonb_build_object('ever',v), updated_at=now() where id=e; end $$;
create function public.event_ever(e text, v text) returns void language sql security invoker set search_path='' as $$ select private.event_ever(e,v) $$;
revoke execute on function private.event_ever, public.event_ever from public, anon, authenticated;
grant execute on function private.event_ever, public.event_ever to authenticated;

-- 승인한 뒤에 운영진이 아닌 사람이 점수나 게임 수를 고치면 다시 승인을 받는다
create function private.ever_reset() returns trigger language plpgsql set search_path='' as $$
begin
  if old.data?'ever' and (new.data->>'kind'<>'벙' or not private.is_op() and (new.data->'players',new.data->'games') is distinct from (old.data->'players',old.data->'games')) then new.data:=new.data-'ever'; end if;
  return new; end $$;
revoke execute on function private.ever_reset from public, anon, authenticated;
create trigger ever_reset before update on public.events for each row execute function private.ever_reset();

create or replace function private.avg_of(m uuid) returns numeric language sql stable security definer set search_path='' as $$
  select coalesce((select round(avg(s.value::numeric),1) from public.events e,jsonb_each_text(e.data->'players'->(m::text)->'s') s
    where (e.data->>'kind'='정기전' or e.data->>'kind'='벙' and e.data->>'ever'='ok') and s.value~'^[0-9]{1,3}$' and s.value::int<=300 and substr(s.key,2)::int<(e.data->>'games')::int),(select a from public.members where id=m),0) $$;
