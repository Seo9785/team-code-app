-- 앱에 적어 둔 대회(로드필드, MK)도 접수 시작 알림을 보낼 수 있게 한다.
-- 이런 줄(own)은 알림만 맡는다. 화면은 앱의 목록이 보여 주므로 회원에게는 안 보이고, 주최 측 홈페이지 읽기에도 섞이지 않는다.
-- 접수 날을 고치려면 site-src/app.js 의 MEETS 와 여기 줄을 함께 고친다
alter table public.meets drop constraint meets_id_check, drop constraint meets_host_check;
alter table public.meets
  add constraint meets_id_check check (id ~ '^[jbprm]\d{4}-\d\d-\d\d[a-z]?$'), -- 같은 날 여러 대회는 끝에 글자를 붙인다
  add constraint meets_host_check check (host in ('j','b','p','r','m')), -- 로드필드, MK
  add column own boolean not null default false,
  add column url text constraint meets_url_check check (url ~ '^https://[a-z0-9.-]+/\S*$' and char_length(url)<=200); -- 알림을 누르면 열 신청 페이지. 비면 주최 측 공통 페이지
alter policy mt_sel on public.meets using (not own and (select private.my_id()) is not null);

create or replace function private.push_meets(nw timestamp default (now() at time zone 'Asia/Seoul')) returns void language plpgsql security definer set search_path='' as $$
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
          './#go='||coalesce(r.url,private.meet_url(r.host)));
      end if;
      update public.meets set told=told||kd where id=r.id;
    end loop;
  end loop;
end $$;

create or replace function public.svc_meets_begin(key_ text, nw timestamp default (now() at time zone 'Asia/Seoul')) returns jsonb language plpgsql security definer set search_path='' as $$
declare last_ timestamptz; begin
  if key_ is null or key_ is distinct from (select s.v from private.settings s where s.k='meets_key') then return null; end if;
  select s.v::timestamptz into last_ from private.settings s where s.k='meets_run';
  if last_>now()-interval '4 minutes' then return null; end if;
  insert into private.settings as s values('meets_run',now()::text) on conflict on constraint settings_pkey do update set v=excluded.v;
  return jsonb_build_object('now',to_char(nw,'YYYY-MM-DD HH24:MI'),
    'hosts',(select coalesce(jsonb_agg(h),'[]') from unnest(array['j','b','p']) h where h='j' or extract(minute from nw)<10 or exists(select 1 from public.meets m where m.host=h and not m.own and nw::date in (m.pre_day,m.open_day))),
    'meets',(select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'host',m.host,'day',m.day,'title',m.title) order by m.day,m.id),'[]') from public.meets m where m.day>=nw::date and not m.own));
end $$;
create or replace function public.svc_meets_apply(key_ text, rows_ jsonb) returns int language plpgsql security definer set search_path='' as $$
declare x jsonb; o public.meets; w public.meets; n int:=0; begin
  if key_ is null or key_ is distinct from (select s.v from private.settings s where s.k='meets_key') then return null; end if;
  for x in select * from jsonb_array_elements(case when jsonb_typeof(rows_)='array' then rows_ else '[]' end) loop
    begin
      select * into o from public.meets where id=x->>'id' and not own; continue when not found; w:=o;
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

-- 2026-12-26 사용자가 고른 것: 새로 넣은 MK 대회 가운데 수도권 대회만 알린다 (id 는 앱의 목록과 같다)
insert into public.meets(id,host,day,title,venues,open_day,open_time,close_day,own,url) values
  ('m2027-01-16','m','2027-01-16','HC컵 (1/16~1/17)','화성 마인드','2027-01-06','14:00',null,true,'https://www.mkmallkorea.com/'),
  ('m2027-01-23a','m','2027-01-23','맥스 드림 투어 선발전 (금촌 MK)','','2027-01-02',null,null,true,'https://band.us/@geumchon'),
  ('m2027-01-23b','m','2027-01-23','맥스 드림 투어 선발전 (서울 쌍문나이스락)','','2027-01-02',null,'2027-01-18',true,'https://band.us/@ssangmunbowling812');
