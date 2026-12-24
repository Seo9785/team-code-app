-- 새 일정 알림은 만든 사람에게도 보낸다. 잘 나갔는지 바로 알 수 있다
create or replace function private.on_event() returns trigger language plpgsql security definer set search_path='' as $$
declare d jsonb:=case when tg_op='DELETE' then old.data else new.data end; k text:=d->>'kind'; e text:=case when tg_op='DELETE' then old.id else new.id end; begin
  if d->>'date' < private.today() then return null; end if;
  if tg_op='INSERT' then
    perform private.push((select array_agg(id) from public.members where status='ok'),'새 '||k||'이 올라왔어요',private.ev_line(d),'./#ev='||e,e);
  elsif tg_op='DELETE' then
    perform private.push(private.ev_yes(d),k||'이 취소됐어요',private.ev_line(d),'./#game');
  elsif old.data->'players' is null and d->'players' is not null then
    perform private.push((select array_agg(id) from public.members where status='ok' and d->'players'?id::text and id is distinct from private.my_id()),
      case when coalesce((d->>'teams')::int,0)>0 then '팀이 나왔어요' else '점수판이 열렸어요' end,private.ev_line(d),'./#ev='||e);
  elsif (old.data->>'date',old.data->>'time',old.data->>'place') is distinct from (d->>'date',d->>'time',d->>'place') then
    perform private.push(private.ev_yes(d),k||' 일정이 바뀌었어요',private.ev_line(d),'./#ev='||e);
  end if; return null;
exception when others then raise warning 'push: %', sqlerrm; return null; end $$;

-- 만든 사람과 운영진이 일정 알림을 직접 보낸다. 한 일정에 10분에 한 번, 알림을 켠 회원 수를 돌려준다
create table private.pings(event_id text primary key references public.events(id) on delete cascade, at timestamptz not null default now());
alter table private.pings enable row level security;
create function private.event_ping(e text) returns int language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; ok_ uuid[]; yes_ uuid[]; begin
  select data into d from public.events where id=e;
  if d is null then raise exception 'closed'; end if;
  if not (private.is_op() or coalesce(d->>'by'=m::text,false)) then raise exception 'forbidden'; end if;
  if coalesce(d->>'date','')<private.today() then raise exception 'closed'; end if;
  select array_agg(x.id) into ok_ from public.members x where x.status='ok' and exists(select 1 from private.push_subs s where s.member_id=x.id);
  if ok_ is null then return 0; end if;
  insert into private.pings as p values(e) on conflict(event_id) do update set at=now() where p.at<now()-interval '10 minutes';
  if not found then raise exception 'ping_wait'; end if;
  select array_agg(i) into yes_ from unnest(ok_) i where d->'rsvp'->>i::text='yes';
  perform private.push(array(select i from unnest(ok_) i where not i=any(coalesce(yes_,'{}'))),d->>'kind'||' 참석을 눌러 주세요',private.ev_line(d),'./#ev='||e,e);
  if yes_ is not null then perform private.push(yes_,d->>'kind'||' 일정을 확인해 주세요',private.ev_line(d),'./#ev='||e); end if;
  return cardinality(ok_); end $$;
create function public.event_ping(e text) returns int language sql security invoker set search_path='' as $$ select private.event_ping(e) $$;
revoke all on private.pings from public, anon, authenticated;
revoke execute on function private.event_ping, public.event_ping from public, anon, authenticated;
grant execute on function private.event_ping, public.event_ping to authenticated;
