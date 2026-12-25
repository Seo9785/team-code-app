-- 생일 축하. 회원들에게는 오늘 누가 생일인지만 알린다. 태어난 해와 다른 날의 생일은 전처럼 운영진과 본인만 본다
alter table public.member_info add column quiet boolean not null default false; -- 내 생일을 다른 회원에게 알리지 않기

-- 그날 생일인 회원. 2월 29일생은 윤년이 아닌 해에 2월 28일에 축하한다. shy 가 참이면 알리지 않기로 한 회원도 넣는다
create function private.bday_ids(d date, shy boolean) returns uuid[] language sql stable security definer set search_path='' as $$
  select coalesce(array_agg(m.id order by m.n),'{}') from public.members m join public.member_info i on i.member_id=m.id
  where m.status='ok' and (shy or not i.quiet) and (to_char(i.birth,'MMDD')=to_char(d,'MMDD')
    or to_char(i.birth,'MMDD')='0229' and to_char(d,'MMDD')='0228' and to_char(d+1,'MMDD')='0301') $$;
create function private.bdays() returns uuid[] language plpgsql stable security definer set search_path='' as $$
begin perform private.guard(); return private.bday_ids((now() at time zone 'Asia/Seoul')::date,false); end $$;
create function public.bdays() returns uuid[] language sql stable set search_path='' as $$ select private.bdays() $$;

-- 날마다 아침 9시(한국 시간): 생일인 회원에게 축하를 보내고, 다른 회원에게 누구 생일인지 알린다
create function private.push_bday() returns void language plpgsql security definer set search_path='' as $$
declare d date:=(now() at time zone 'Asia/Seoul')::date; every uuid[]:=private.bday_ids(d,true); told uuid[]:=private.bday_ids(d,false); r record; o text; begin
  for r in select m.id,m.n from public.members m where m.id=any(every) loop
    select string_agg(m.n,', ' order by m.n) into o from public.members m where m.id=any(told) and m.id<>r.id;
    perform private.push(array[r.id],'생일 축하해요, '||r.n||' 님',coalesce('오늘은 '||o||' 님도 생일이에요. ','')||'Team CODE가 함께 축하해요. 오늘도 스트라이크 많이 치세요.','./#home');
  end loop;
  if cardinality(told)=0 then return; end if;
  select string_agg(m.n,', ' order by m.n) into o from public.members m where m.id=any(told);
  perform private.push((select array_agg(m.id) from public.members m where m.status='ok' and not m.id=any(every)),'오늘은 '||o||' 님 생일이에요','만나면 축하해 주세요.','./#home');
end $$;

revoke execute on function private.bday_ids, private.bdays, private.push_bday from public, anon, authenticated;
grant execute on function private.bdays to authenticated;
revoke execute on function public.bdays from public, anon, authenticated;
grant execute on function public.bdays to authenticated;

-- 시험용 DB에는 없는 기능이라 있을 때만 켠다
do $$ begin
  if exists(select 1 from pg_extension where extname='pg_cron') then
    perform cron.schedule('push-bday','0 0 * * *','select private.push_bday()');
  end if; end $$;
