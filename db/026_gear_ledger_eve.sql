-- 2026-12-27 더한 것: 내 공, 운영진 장부, 나갈 대회 전날 알림

-- 1. 내 공. 회원마다 여덟 개까지 적고 회원끼리 서로 본다. 주력 공은 한 사람에 하나만 둔다
create table public.gear(
  id uuid primary key, member_id uuid not null references public.members(id) on delete cascade,
  n text not null check (char_length(btrim(n)) between 1 and 30),
  lb int check (lb between 6 and 16), -- 무게(파운드). 모르면 비워 둔다
  note text not null default '' check (char_length(note)<=60),
  main boolean not null default false, at timestamptz not null default now());
create index gear_member on public.gear(member_id);
alter table public.gear enable row level security;
create policy gr_sel on public.gear for select to authenticated using ((select private.my_id()) is not null);
create policy gr_del on public.gear for delete to authenticated using (member_id=(select private.my_id()));
revoke all on public.gear from anon, authenticated;
grant select, delete on public.gear to authenticated;
grant all on public.gear to service_role;
alter publication supabase_realtime add table public.gear;

-- 적고 고치기는 본인 것만, 이 함수로만 한다
create function private.gear_save(id_ uuid, n_ text, lb_ int, note_ text, main_ boolean) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); o uuid; begin
  if id_ is null or coalesce(btrim(n_),'')='' then raise exception 'bad'; end if;
  select member_id into o from public.gear where id=id_;
  if o is not null and o<>m then raise exception 'forbidden'; end if;
  if o is null and (select count(*) from public.gear where member_id=m)>=8 then raise exception 'gear_full'; end if;
  if coalesce(main_,false) then update public.gear set main=false where member_id=m and main and id<>id_; end if;
  insert into public.gear(id,member_id,n,lb,note,main) values(id_,m,btrim(n_),lb_,coalesce(btrim(note_),''),coalesce(main_,false))
    on conflict(id) do update set n=excluded.n, lb=excluded.lb, note=excluded.note, main=excluded.main; end $$;
create function public.gear_save(id uuid, n text, lb int, note text, main boolean) returns void language sql set search_path='' as $$ select private.gear_save(id,n,lb,note,main) $$;

-- 2. 장부. 클럽 돈이 들어오고 나간 것을 운영진이 적는다. 운영진만 읽고 쓴다
create table public.ledger(
  id uuid primary key, day date not null check (day between date '2020-01-01' and date '2100-01-01'),
  io text not null check (io in ('in','out')), -- 들어온 돈, 나간 돈
  t text not null check (char_length(btrim(t)) between 1 and 40),
  amt int not null check (amt between 1 and 100000000),
  by uuid references public.members(id) on delete set null, at timestamptz not null default now());
create index ledger_day on public.ledger(day);
alter table public.ledger enable row level security;
create policy lg_sel on public.ledger for select to authenticated using ((select private.is_op()));
create policy lg_del on public.ledger for delete to authenticated using ((select private.is_op()));
revoke all on public.ledger from anon, authenticated;
grant select, delete on public.ledger to authenticated;
grant all on public.ledger to service_role;
alter publication supabase_realtime add table public.ledger;

create function private.ledger_save(id_ uuid, day_ date, io_ text, t_ text, amt_ int) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  if not private.is_op() then raise exception 'forbidden'; end if;
  if id_ is null or day_ is null or coalesce(btrim(t_),'')='' or amt_ is null then raise exception 'bad'; end if;
  if not exists(select 1 from public.ledger where id=id_) and (select count(*) from public.ledger)>=3000 then raise exception 'ledger_full'; end if;
  insert into public.ledger(id,day,io,t,amt,by) values(id_,day_,io_,btrim(t_),amt_,m)
    on conflict(id) do update set day=excluded.day, io=excluded.io, t=excluded.t, amt=excluded.amt; end $$;
create function public.ledger_save(id uuid, day date, io text, t text, amt int) returns void language sql set search_path='' as $$ select private.ledger_save(id,day,io,t,amt) $$;

-- 3. 나갈 대회 전날 알림. 나갈래요를 누를 때 앱이 대회 이름을 함께 적어 둔다 (앱에만 있는 대회는 DB가 이름을 모른다)
alter table public.meet_go add column title text check (char_length(title)<=80), add column told boolean not null default false;
drop function public.meet_go_set(text,boolean);
drop function private.meet_go_set(text,boolean);
create function private.meet_go_set(mid text, yes boolean, title_ text default null) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d date; begin
  if mid is null or mid !~ '^[jbprm]\d{4}-\d\d-\d\d[a-z]?$' then raise exception 'bad_meet'; end if;
  if not coalesce(yes,false) then delete from public.meet_go where meet_id=mid and member_id=m; return; end if;
  begin d:=substr(mid,2,10)::date; exception when others then raise exception 'bad_meet'; end;
  if d < (now() at time zone 'Asia/Seoul')::date then raise exception 'closed'; end if;
  if (select count(*) from public.meet_go g where g.member_id=m) >= 60 then raise exception 'go_full'; end if;
  insert into public.meet_go(meet_id,member_id,title) values(mid,m,nullif(left(btrim(regexp_replace(coalesce(title_,''),'[[:cntrl:]]',' ','g')),80),'')) on conflict do nothing; end $$;
create function public.meet_go_set(mid text, yes boolean, title text default null) returns void language sql set search_path='' as $$ select private.meet_go_set(mid,yes,title) $$;

-- 대회 전날 저녁에 나가기로 한 회원에게 한 번 알린다. 같이 나가는 회원 이름을 다섯 명까지 붙인다
create function private.push_meet_eve(d date default ((now() at time zone 'Asia/Seoul')::date+1)) returns void language plpgsql security definer set search_path='' as $$
declare r record; o text; n int; begin
  for r in select g.meet_id, g.member_id, coalesce(g.title,(select t.title from public.meets t where t.id=g.meet_id)) t
      from public.meet_go g join public.members b on b.id=g.member_id and b.status='ok'
      where substr(g.meet_id,2,10)=to_char(d,'YYYY-MM-DD') and not g.told order by g.meet_id, g.at loop
    select string_agg(x.n,', ' order by x.at), count(*) into o, n from (select b.n, g.at from public.meet_go g join public.members b on b.id=g.member_id and b.status='ok'
      where g.meet_id=r.meet_id and g.member_id<>r.member_id order by g.at limit 5) x;
    perform private.push(array[r.member_id],'내일은 대회 날이에요',coalesce(r.t,'나가기로 표시한 대회')||case when n>0 then ' · 같이 나가는 회원 '||o else '' end,'./#meets');
    update public.meet_go set told=true where meet_id=r.meet_id and member_id=r.member_id;
  end loop; end $$;

-- 날마다 저녁 7시(한국 시간)에 도는 알림에 대회 전날 알림을 더한다. 나머지는 db/018 과 같다
create or replace function private.push_daily() returns void language plpgsql security definer set search_path='' as $$
declare tmr text:=to_char((now() at time zone 'Asia/Seoul')::date+1,'YYYY-MM-DD'); d0 date:=(now() at time zone 'Asia/Seoul')::date; r record; begin
  for r in select id,data d from public.events where data->>'date'=tmr and data->>'kind'='정기전' and coalesce((data->>'fee')::int,0)>0 loop
    perform private.push((select array_agg(x) from unnest(private.ev_yes(r.d)) x where coalesce(r.d->'pay'->>x::text,'')=''),'참가비를 아직 안 보냈어요',to_char((r.d->>'fee')::int,'FM999,999,999')||'원 · '||private.ev_line(r.d),'./#pay='||r.id);
  end loop;
  for r in select b.t,b.amt,array_agg(p.member_id) ids from public.bills b join public.bill_people p on p.bill_id=b.id where b.due::text=tmr and p.st='' group by b.id loop
    perform private.push(r.ids,'내일까지 내 주세요',r.t||' '||to_char(r.amt,'FM999,999,999')||'원','./#bill'); end loop;
  if extract(day from d0)=1 and extract(month from d0) in (1,4,7,10) and exists(select 1 from public.events where data->>'kind'='정기전' and data->'players' is not null
      and data->>'date' between to_char(d0-interval '3 months','YYYY-MM-DD') and to_char(d0-1,'YYYY-MM-DD')) then
    perform private.push((select array_agg(id) from public.members where status='ok'),extract(quarter from d0-1)||'분기 결산이 나왔어요','MVP와 성장왕을 확인해 보세요.','./#season'); end if;
  begin perform private.push_meet_eve(); exception when others then raise warning 'push_meet_eve: %', sqlerrm; end;
  delete from private.push_out where at<now()-interval '14 days';
end $$;

revoke execute on function private.gear_save, public.gear_save, private.ledger_save, public.ledger_save, private.meet_go_set, public.meet_go_set, private.push_meet_eve from public, anon, authenticated;
grant execute on function private.gear_save, public.gear_save, private.ledger_save, public.ledger_save, private.meet_go_set, public.meet_go_set to authenticated;
