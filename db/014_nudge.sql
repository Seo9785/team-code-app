-- 아직 참석을 안 누른 회원에게만 보내는 알림. 쉬는 시간 10분은 모두에게 보내기와 함께 센다
create function private.event_nudge(e text) returns int language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; to_ uuid[]; begin
  select data into d from public.events where id=e;
  if d is null then raise exception 'closed'; end if;
  if not (private.is_op() or coalesce(d->>'by'=m::text,false)) then raise exception 'forbidden'; end if;
  if coalesce(d->>'date','')<private.today() then raise exception 'closed'; end if;
  select array_agg(x.id) into to_ from public.members x where x.status='ok' and x.id<>m and d->'rsvp'->>x.id::text is distinct from 'yes' and exists(select 1 from private.push_subs s where s.member_id=x.id);
  if to_ is null then return 0; end if;
  insert into private.pings as p values(e) on conflict(event_id) do update set at=now() where p.at<now()-interval '10 minutes';
  if not found then raise exception 'ping_wait'; end if;
  perform private.push(to_,d->>'kind'||' 참석을 눌러 주세요',private.ev_line(d),'./#ev='||e,e);
  return cardinality(to_); end $$;
create function public.event_nudge(e text) returns int language sql security invoker set search_path='' as $$ select private.event_nudge(e) $$;
revoke execute on function private.event_nudge, public.event_nudge from public, anon, authenticated;
grant execute on function private.event_nudge, public.event_nudge to authenticated;
