-- 대회 일정과 신청 알림. 일정은 주최 측 발표를 옮겨 적은 것이고, 접수 시각은 meets 함수(서버)가 주최 측 홈페이지를 읽어 채운다
create table public.meets(
  id text primary key check (id ~ '^[jbp]\d{4}-\d\d-\d\d$'),
  host text not null check (host in ('j','b','p')), -- 진승, 브런스윅, 퍼펙트코리아
  day date not null, title text not null check (char_length(title) between 1 and 80),
  venues text not null default '' check (char_length(venues)<=300),
  pre_day date, pre_time time, open_day date, open_time time, close_day date, close_time time, -- 선접수, 접수, 마감. 시각이 비면 날짜만 아는 것
  live boolean not null default false, -- 주최 측 홈페이지에서 지금 접수 중으로 보임
  note text not null default '' check (char_length(note)<=300),
  told text[] not null default '{}'); -- 이미 보낸 알림 (pre, open)
alter table public.meets enable row level security;
create policy mt_sel on public.meets for select to authenticated using ((select private.my_id()) is not null);
revoke all on public.meets from anon, authenticated;
grant select(id,host,day,title,venues,pre_day,pre_time,open_day,open_time,close_day,close_time,live,note) on public.meets to authenticated;
grant all on public.meets to service_role;
alter publication supabase_realtime add table public.meets;

insert into public.meets(id,host,day,title,venues,pre_day,open_day) values
  ('j2027-01-24','j','2027-01-24','제84회 고객감사 페스티벌','',null,null),
  ('p2027-02-14','p','2027-02-14','퍼펙트코리아 투어 1차','화성 마인드, 용인 엑스핀, 동탄 청학, 천안 JK레인즈, 원주 볼링파크, 울산 문수',null,null),
  ('b2027-02-21','b','2027-02-21','제24회 브런스윅 챌린지컵 1차 지역예선','하남 미사540, 인천 더스트라이크, 영등포 정석, 수원 킹핀, 김해 볼러스앨리, 화성 마인드','2027-01-27','2027-02-03'),
  ('j2027-03-28','j','2027-03-28','제85회 고객감사 페스티벌','',null,null),
  ('j2027-04-10','j','2027-04-10','제6회 아마추어 볼링 챔피언십 1차 예선','',null,null),
  ('p2027-04-11','p','2027-04-11','퍼펙트코리아 투어 2차','화성 마인드, 동탄 빅볼, 인천 더스트라이크, 하남 미사540, 충남 내포 원즈웨이, 군산 AMF',null,null),
  ('j2027-04-17','j','2027-04-17','제6회 아마추어 볼링 챔피언십 1차 예선','',null,null),
  ('b2027-04-18','b','2027-04-18','제24회 브런스윅 챌린지컵 2차 지역예선','김포 피에스, 다산 룰루랄라, 용인 엑스핀, 영등포 정석, 광주 웰컴, 대구 에니원','2027-03-24','2027-03-31'),
  ('j2027-04-24','j','2027-04-24','제6회 아마추어 볼링 챔피언십 2차 및 최종 예선','',null,null),
  ('p2027-04-25','p','2027-04-25','레드클래식·골드클래식','수원 킹핀(레드), 동탄 청학(골드)',null,null),
  ('j2027-04-27','j','2027-04-27','제5회 시니어 아마추어 챔피언십','',null,null),
  ('j2027-05-23','j','2027-05-23','제86회 고객감사 페스티벌','',null,null),
  ('j2027-06-05','j','2027-06-05','제6회 아마추어 볼링 챔피언십 본선','',null,null),
  ('p2027-06-13','p','2027-06-13','퍼펙트코리아 투어 3차','용인 엑스핀, 안산 더킹볼, 남양주 룰루랄라, 동탄 청학, 수원 브래그, 계룡 볼원',null,null),
  ('b2027-06-20','b','2027-06-20','제24회 브런스윅 챌린지컵 3차 지역예선','인천 제이볼, 하남 미사540, 수원 킹핀, 인천 더스트라이크, 화성 마인드, 대전 JK레인즈','2027-05-26','2027-06-02'),
  ('p2027-07-04','p','2027-07-04','에보나이트·트랙컵','용인 엑스핀, 동탄 빅볼',null,null),
  ('j2027-07-25','j','2027-07-25','제87회 고객감사 페스티벌','',null,null),
  ('p2027-08-08','p','2027-08-08','퍼펙트코리아 투어 4차','인천 이삭, 고양 우리, 수원 브래그, 남양주 퍼렉스, 대구 에니원(연경), 군산 AMF',null,null),
  ('j2027-08-21','j','2027-08-21','제3회 아마추어 볼링 퀸스컵','',null,null),
  ('b2027-08-22','b','2027-08-22','제24회 브런스윅 챌린지컵 4차 지역예선','김포 피에스, 다산 룰루랄라, 용인 엑스핀, 인천 이삭, 광주 더원, 대구 에니원','2027-07-28','2027-08-04'),
  ('j2027-09-26','j','2027-09-26','제88회 고객감사 페스티벌','',null,null),
  ('p2027-10-10','p','2027-10-10','퍼펙트코리아 투어 5차','용인 엑스핀, 인천 이삭, 수원 킹핀, 춘천 챔프, 천안 JK레인즈, 광주 더원',null,null),
  ('b2027-10-17','b','2027-10-17','제24회 브런스윅 챌린지컵 5차 지역예선','김포 피에스, 하남 미사540, 용인 엑스핀, 수원 킹핀, 인천 이삭, 광주 탑볼링장','2027-09-29','2027-10-06'),
  ('j2027-10-26','j','2027-10-26','제6회 시니어 아마추어 챔피언십','',null,null),
  ('p2027-11-07','p','2027-11-07','레드클래식·골드클래식','수원 브래그(레드), 동탄 청학(골드)',null,null),
  ('j2027-11-28','j','2027-11-28','제89회 고객감사 페스티벌','',null,null),
  ('j2027-12-04','j','2027-12-04','제9회 고객감사 페스티벌 왕중왕전','',null,null),
  ('b2027-12-11','b','2027-12-11','제24회 브런스윅 챌린지컵 연말결승','화성 마인드 볼링센터',null,null),
  ('p2027-12-12','p','2027-12-12','2027 챔피언십','용인 엑스핀',null,null);

-- 대회 신청 알림을 받지 않기. 내 정보를 아직 안 적은 회원도 끌 수 있게 따로 저장한다
alter table public.member_info add column nomeet boolean not null default false;
create function private.meet_mute(off boolean) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  insert into public.member_info(member_id,nomeet) values(m,coalesce(off,false)) on conflict(member_id) do update set nomeet=excluded.nomeet; end $$;
create function public.meet_mute(off boolean) returns void language sql set search_path='' as $$ select private.meet_mute(off) $$;

create function private.meet_url(h text) returns text language sql immutable set search_path='' as $$
  select case h when 'j' then 'https://bowlingkorea.com/tournament/apply' when 'b' then 'https://brunswickkorea.co.kr/contest/receive_contest.html'
    else 'https://www.perfectkorea.com/championship/list.pk?mid=H7&mn=3&smn=7' end $$;

-- 접수 알림: 대회마다 선접수와 접수에 한 번씩. 시각을 알면 10분 전에, 날짜만 알면 그날 아침 9시에 보낸다.
-- 늦게 안 접수는 시작 뒤 6시간(날짜만 알면 그날 밤 9시)이나 마감 전까지만 보내고, 그 뒤에는 보낸 것으로 친다
create function private.push_meets(nw timestamp default (now() at time zone 'Asia/Seoul')) returns void language plpgsql security definer set search_path='' as $$
declare r public.meets; kd text; d date; tm time; t0 timestamp; lim timestamp; lb text; ids uuid[]; begin
  select array_agg(m.id) into ids from public.members m left join public.member_info i on i.member_id=m.id where m.status='ok' and not coalesce(i.nomeet,false);
  for r in select * from public.meets where day>=nw::date and (pre_day is not null or open_day is not null) order by day, id loop
    foreach kd in array array['pre','open'] loop
      if kd='pre' then d:=r.pre_day; tm:=r.pre_time; lb:='선접수'; else d:=r.open_day; tm:=r.open_time; lb:='접수'; end if;
      continue when d is null or kd=any(r.told);
      t0:=d+coalesce(tm,time '09:00');
      continue when nw<t0-case when tm is null then interval '0' else interval '10 minutes' end;
      lim:=case when tm is null then d+time '21:00' else t0+interval '6 hours' end;
      if kd='open' and r.close_day is not null then lim:=least(lim,r.close_day+coalesce(r.close_time,time '23:59')); end if;
      if nw<lim and ids is not null then
        perform private.push(ids,
          case when tm is null then '오늘 대회 '||lb||'가 열려요' when nw<t0 then '곧 대회 '||lb||'가 시작돼요' else '대회 '||lb||'가 시작됐어요' end,
          r.title||' · '||case when tm is null then '시작 시각은 주최 측 안내를 확인해 주세요' else to_char(tm,'HH24:MI')||' 시작' end||' · 대회는 '||private.kday(r.day::text),
          './#go='||private.meet_url(r.host));
      end if;
      update public.meets set told=told||kd where id=r.id;
    end loop;
  end loop;
end $$;

-- meets 함수(서버)만 쓰는 것. 열쇠가 맞고 직전 읽기에서 4분이 지났을 때만 읽을 곳과 대회 목록을 준다.
-- 진승은 대회를 접수 한두 시간 전에 올리기도 해서 매번 읽고, 다른 두 곳은 한 시간에 한 번과 접수 날에만 읽는다
create function public.svc_meets_begin(key_ text, nw timestamp default (now() at time zone 'Asia/Seoul')) returns jsonb language plpgsql security definer set search_path='' as $$
declare last_ timestamptz; begin
  if key_ is null or key_ is distinct from (select s.v from private.settings s where s.k='meets_key') then return null; end if;
  select s.v::timestamptz into last_ from private.settings s where s.k='meets_run';
  if last_>now()-interval '4 minutes' then return null; end if;
  insert into private.settings as s values('meets_run',now()::text) on conflict on constraint settings_pkey do update set v=excluded.v;
  return jsonb_build_object('now',to_char(nw,'YYYY-MM-DD HH24:MI'),
    'hosts',(select coalesce(jsonb_agg(h),'[]') from unnest(array['j','b','p']) h where h='j' or extract(minute from nw)<10 or exists(select 1 from public.meets m where m.host=h and nw::date in (m.pre_day,m.open_day))),
    'meets',(select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'host',m.host,'day',m.day,'title',m.title) order by m.day,m.id),'[]') from public.meets m where m.day>=nw::date));
end $$;
-- 읽어 온 것을 적는다. 값이 달라진 대회만 고치고, 접수 날이 대회 날보다 늦거나 넉 달 넘게 이르면 잘못 맞춘 것으로 보고 버린다
create function public.svc_meets_apply(key_ text, rows_ jsonb) returns int language plpgsql security definer set search_path='' as $$
declare x jsonb; o public.meets; w public.meets; n int:=0; begin
  if key_ is null or key_ is distinct from (select s.v from private.settings s where s.k='meets_key') then return null; end if;
  for x in select * from jsonb_array_elements(case when jsonb_typeof(rows_)='array' then rows_ else '[]' end) loop
    begin
      select * into o from public.meets where id=x->>'id'; continue when not found; w:=o;
      if x->>'pre_day' is not null then w.pre_day:=(x->>'pre_day')::date; w.pre_time:=(x->>'pre_time')::time; end if;
      if x->>'open_day' is not null then w.open_day:=(x->>'open_day')::date; w.open_time:=(x->>'open_time')::time; end if;
      if x->>'close_day' is not null then w.close_day:=(x->>'close_day')::date; w.close_time:=(x->>'close_time')::time; end if;
      if x->>'live' is not null then w.live:=(x->>'live')::boolean; end if;
      if x->>'note' is not null then w.note:=left(x->>'note',300); end if;
      continue when w.pre_day>o.day or w.pre_day<o.day-120 or w.open_day>o.day or w.open_day<o.day-120;
      if w is distinct from o then
        update public.meets set pre_day=w.pre_day,pre_time=w.pre_time,open_day=w.open_day,open_time=w.open_time,close_day=w.close_day,close_time=w.close_time,live=w.live,note=w.note where id=o.id;
        n:=n+1; end if;
    exception when others then raise warning 'meets %: %', x->>'id', sqlerrm; end;
  end loop;
  if n>0 then perform private.push_meets(); end if;
  return n; end $$;

-- 5분마다: 알림 보낼 때가 된 접수를 보내고, 낮(8시~23시)에는 10분마다 주최 측 홈페이지를 읽게 한다
create function private.meets_tick(nw timestamp default (now() at time zone 'Asia/Seoul')) returns void language plpgsql security definer set search_path='' as $$
declare u_ text; key_ text; begin
  perform private.push_meets(nw);
  if extract(hour from nw) between 8 and 22 and extract(minute from nw)::int%10<5 then
    select s.v into u_ from private.settings s where s.k='meets_url';
    select s.v into key_ from private.settings s where s.k='meets_key';
    if u_ is not null and key_ is not null then perform net.http_post(url:=u_, body:=jsonb_build_object('k',key_), timeout_milliseconds:=30000); end if;
  end if;
  if extract(hour from nw)=4 and extract(minute from nw)<5 and to_regclass('cron.job_run_details') is not null then
    execute 'delete from cron.job_run_details where end_time<now()-interval ''7 days'''; end if;
exception when others then raise warning 'meets: %', sqlerrm; end $$;

revoke execute on function private.meet_mute, private.meet_url, private.push_meets, private.meets_tick from public, anon, authenticated;
grant execute on function private.meet_mute to authenticated;
revoke execute on function public.meet_mute, public.svc_meets_begin, public.svc_meets_apply from public, anon, authenticated;
grant execute on function public.meet_mute to authenticated;
grant execute on function public.svc_meets_begin, public.svc_meets_apply to service_role;

-- 시험용 DB에는 없는 기능이라 있을 때만 켠다
do $$ begin
  if exists(select 1 from pg_extension where extname='pg_cron') then
    insert into private.settings values('meets_url','https://qowqslcjtbfknkhqmjzb.supabase.co/functions/v1/meets'),('meets_key',gen_random_uuid()::text) on conflict do nothing;
    perform cron.schedule('meets-tick','*/5 * * * *','select private.meets_tick()');
  end if; end $$;
