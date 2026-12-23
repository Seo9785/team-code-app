create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create table public.members(
  id uuid primary key default gen_random_uuid(),
  uid uuid unique references auth.users(id) on delete set null,
  n text not null unique check (char_length(btrim(n)) between 1 and 12 and n = btrim(n)),
  a numeric check (a between 0 and 300),
  w boolean not null default false,
  h numeric check (h between 0 and 300),
  op boolean not null default false,
  status text not null default 'ok' check (status in ('ok','wait')),
  created_at timestamptz not null default now());
create table public.events(
  id text primary key check (id ~ '^[a-z0-9]{4,40}$'),
  data jsonb not null check (jsonb_typeof(data)='object' and pg_column_size(data) < 200000),
  updated_at timestamptz not null default now());
create table public.decks(
  event_id text not null references public.events(id) on delete cascade,
  team int not null check (team between 0 and 3),
  idx int not null check (idx between 0 and 4),
  c text not null,
  st text not null default '' check (st in ('','in','out')),
  g int, fr int check (fr in (3,6,10)), target text,
  primary key(event_id, team, idx));
create table public.bills(
  id uuid primary key default gen_random_uuid(),
  t text not null check (char_length(t) between 1 and 40),
  amt int not null check (amt between 1 and 10000000),
  due date,
  created_at timestamptz not null default now());
create table public.bill_people(
  bill_id uuid not null references public.bills(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  st text not null default '' check (st in ('','sent','ok')),
  primary key(bill_id, member_id));
create index on public.bill_people(member_id);
create table public.club(
  id text primary key default 'main' check (id='main'),
  bank text not null default '', no text not null default '', who text not null default '',
  notice text not null default '' check (char_length(notice) <= 300));

-- 로그인용 비밀 값과 시도 횟수. 앱에서는 읽을 수 없다
create table private.settings(k text primary key, v text not null);
create table private.tries(k text primary key, n int not null default 0, at timestamptz not null default now());
alter table private.settings enable row level security;
alter table private.tries enable row level security;

create function private.my_id() returns uuid language sql stable security definer set search_path='' as
$$ select id from public.members where uid=(select auth.uid()) and status='ok' $$;
create function private.is_op() returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.members where uid=(select auth.uid()) and status='ok' and op) $$;
create function private.on_bill(b uuid) returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.bill_people where bill_id=b and member_id=private.my_id()) $$;
create function private.my_team(e text) returns int language sql stable security definer set search_path='' as
$$ select (data->'players'->(private.my_id()::text)->>'team')::int from public.events where id=e $$;

alter table public.members enable row level security;
alter table public.events enable row level security;
alter table public.decks enable row level security;
alter table public.bills enable row level security;
alter table public.bill_people enable row level security;
alter table public.club enable row level security;

create policy m_sel on public.members for select to authenticated using (uid=(select auth.uid()) or (status='ok' and (select private.my_id()) is not null) or (select private.is_op()));
create policy m_ins on public.members for insert to authenticated with check ((select private.is_op()));
create policy m_upd on public.members for update to authenticated using ((select private.is_op())) with check ((select private.is_op()));
create policy m_del on public.members for delete to authenticated using ((select private.is_op()));
create policy e_sel on public.events for select to authenticated using ((select private.my_id()) is not null);
create policy d_sel on public.decks for select to authenticated using ((select private.is_op()) or ((select private.my_id()) is not null and (st='out' or team=private.my_team(event_id))));
create policy b_sel on public.bills for select to authenticated using ((select private.is_op()) or private.on_bill(id));
create policy b_ins on public.bills for insert to authenticated with check ((select private.is_op()));
create policy b_del on public.bills for delete to authenticated using ((select private.is_op()));
create policy p_sel on public.bill_people for select to authenticated using ((select private.is_op()) or member_id=(select private.my_id()));
create policy p_ins on public.bill_people for insert to authenticated with check ((select private.is_op()));
create policy p_upd on public.bill_people for update to authenticated using ((select private.is_op())) with check ((select private.is_op()));
create policy c_sel on public.club for select to authenticated using ((select private.my_id()) is not null);
create policy c_ins on public.club for insert to authenticated with check ((select private.is_op()));
create policy c_upd on public.club for update to authenticated using ((select private.is_op())) with check ((select private.is_op()));

revoke all on all tables in schema public from anon, authenticated;
grant select, delete on public.members to authenticated;
grant insert(n,a,w,h,op), update(n,a,w,h,op,status) on public.members to authenticated;
grant select on public.events, public.decks to authenticated;
grant select, delete on public.bills to authenticated;
grant insert(id,t,amt,due) on public.bills to authenticated;
grant select, insert on public.bill_people to authenticated;
grant update(st) on public.bill_people to authenticated;
grant select, insert, update on public.club to authenticated;
grant all on all tables in schema public to service_role;

-- 운영진이 한 명도 없게 되는 일을 막는다
create function private.keep_op() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if old.op and old.status='ok' and (tg_op='DELETE' or not new.op or new.status<>'ok') then
    perform pg_advisory_xact_lock(77001);
    if not exists(select 1 from public.members where op and status='ok' and id<>old.id) then raise exception 'last_op'; end if;
  end if;
  return case when tg_op='DELETE' then old else new end;
end $$;
create trigger keep_op before update or delete on public.members for each row execute function private.keep_op();

create function private.merge(a jsonb, b jsonb) returns jsonb language sql immutable set search_path='' as $$
  select case when jsonb_typeof(a)='object' and jsonb_typeof(b)='object' then
    coalesce((select jsonb_object_agg(k, case when a?k and b?k then private.merge(a->k,b->k) when b?k then b->k else a->k end)
      from (select jsonb_object_keys(a) k union select jsonb_object_keys(b)) x),'{}'::jsonb) else b end $$;
create function private.guard() returns uuid language plpgsql stable security definer set search_path='' as $$
declare m uuid:=private.my_id(); begin if m is null then raise exception 'not_member'; end if; return m; end $$;

create function private.event_save(e text, p jsonb, rep text[]) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); o boolean:=private.is_op(); d jsonb; k text;
  basic text[]:=array['kind','title','place','date','time','memo'];
  full_ text[]:=basic||array['games','teams','hw','players','ac','tp','minis','paid','card','plan'];
begin
  if jsonb_typeof(p) is distinct from 'object' then raise exception 'bad'; end if;
  for k in select jsonb_object_keys(p) loop
    if not k=any(case when o then full_ else basic end) then raise exception 'forbidden'; end if; end loop;
  if p?'date' and (p->>'date') !~ '^\d{4}-\d\d-\d\d$' then raise exception 'bad'; end if;
  if p?'kind' and not (p->>'kind')=any(array['정기전','벙']) then raise exception 'bad'; end if;
  select data into d from public.events where id=e for update;
  if d is null then
    if not p?&array['kind','date'] or (not o and p->>'kind'<>'벙') then raise exception 'forbidden'; end if;
    insert into public.events(id,data) values(e, p||jsonb_build_object('by',m,'at',(extract(epoch from now())*1000)::bigint,'rsvp',jsonb_build_object(m::text,'yes')));
  else
    if not o and (d->>'by' is distinct from m::text or d->>'kind'<>'벙' or coalesce(p->>'kind','벙')<>'벙') then raise exception 'forbidden'; end if;
    if rep is not null then foreach k in array rep loop if k=any(full_) then d:=d-k; end if; end loop; end if;
    update public.events set data=private.merge(d,p), updated_at=now() where id=e;
  end if;
end $$;
create function private.event_del(e text) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  delete from public.events where id=e and (private.is_op() or (data->>'by'=m::text and data->>'kind'='벙'));
  if not found then raise exception 'forbidden'; end if; end $$;
create function private.rsvp(e text, v text) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  if v is null or v not in ('','yes','no') then raise exception 'bad'; end if;
  update public.events set data=private.merge(data,jsonb_build_object('rsvp',jsonb_build_object(m::text,v))),updated_at=now()
    where id=e and data->>'date' >= to_char(now() at time zone 'Asia/Seoul','YYYY-MM-DD');
  if not found then raise exception 'closed'; end if; end $$;
create function private.side_add(e text, s text, p jsonb) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; begin
  select data into d from public.events where id=e for update;
  if d->'players' is null or d->'sides'?s or s !~ '^[a-z0-9]{4,40}$' or coalesce((p->>'amt')::int,0) not between 1 and 10000000
    or jsonb_typeof(p->'p') is distinct from 'object' or not coalesce(p->>'d','')=any(array['w1','w2','w3']) then raise exception 'bad'; end if;
  if exists(select 1 from jsonb_object_keys(p->'p') k where not d->'players'?k) then raise exception 'bad'; end if;
  update public.events set data=private.merge(d,jsonb_build_object('sides',jsonb_build_object(s,jsonb_build_object('n',left(p->>'n',20),'amt',(p->>'amt')::int,'g',p->'g','hc',p->'hc','d',p->'d','p',p->'p','by',m)))),updated_at=now() where id=e; end $$;
create function private.side_off(e text, s text) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  update public.events set data=jsonb_set(data,array['sides',s,'off'],'true'),updated_at=now() where id=e and data->'sides'?s and (private.is_op() or data->'sides'->s->>'by'=m::text);
  if not found then raise exception 'forbidden'; end if; end $$;
create function private.paid_set(e text, a text, b text, amt int) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  if not private.is_op() and m::text not in (a,b) then raise exception 'forbidden'; end if;
  update public.events set data=private.merge(data,jsonb_build_object('paid',jsonb_build_object(a||'_'||b,amt))),updated_at=now() where id=e and data->'players'?a and data->'players'?b;
  if not found then raise exception 'bad'; end if; end $$;
create function private.card_deal(e text) returns void language plpgsql security definer set search_path='' as $$
declare t int; begin
  perform private.guard(); if not private.is_op() then raise exception 'forbidden'; end if;
  select (data->>'teams')::int into t from public.events where id=e for update;
  if t is null or t not between 2 and 4 then raise exception 'bad'; end if;
  delete from public.decks where event_id=e;
  insert into public.decks(event_id,team,idx,c) select e,(r-1)/5,(r-1)%5,c from (select c,row_number() over(order by gen_random_uuid()) r
    from unnest(array['반대손','스탠스','스텝 금지','하우스볼','투구 방해','방패','반사','교체','9핀 인정','리와인드']) c, generate_series(1,2)) x where r<=t*5;
  update public.events set data=private.merge(data,'{"card":{"bonus":50}}'),updated_at=now() where id=e; end $$;
create function private.card_use(e text, i int, g_ int, f_ int, to_ text) returns void language plpgsql security definer set search_path='' as $$
declare t int; d jsonb; k text; atk boolean; begin
  perform private.guard(); t:=private.my_team(e);
  select data into d from public.events where id=e for update;
  select c into k from public.decks where event_id=e and team=t and idx=i and st='';
  if k is null or coalesce(f_,0) not in (3,6,10) or coalesce(g_,-1) not between 0 and (d->>'games')::int-1 then raise exception 'bad'; end if;
  atk:=k=any(array['반대손','스탠스','스텝 금지','하우스볼','투구 방해']);
  if atk and (not d->'players'?coalesce(to_,'') or (d->'players'->to_->>'team')::int=t) then raise exception 'bad'; end if;
  if exists(select 1 from public.decks where event_id=e and team=t and st<>'' and g=g_ and fr=f_) then raise exception 'one_card'; end if;
  update public.decks set st='in',g=g_,fr=f_,target=case when atk then to_ end where event_id=e and team=t and idx=i;
  update public.events set updated_at=now() where id=e; end $$;
create function private.card_back(e text, i int) returns void language plpgsql security definer set search_path='' as $$
begin perform private.guard();
  update public.decks set st='',g=null,fr=null,target=null where event_id=e and team=private.my_team(e) and idx=i and st='in';
  if not found then raise exception 'bad'; end if; update public.events set updated_at=now() where id=e; end $$;
create function private.card_show(e text, t int, i int) returns void language plpgsql security definer set search_path='' as $$
begin perform private.guard(); if not private.is_op() then raise exception 'forbidden'; end if;
  update public.decks set st='out' where event_id=e and team=t and idx=i and st='in';
  if not found then raise exception 'bad'; end if; update public.events set updated_at=now() where id=e; end $$;
create function private.avg_set(v numeric) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin update public.members set a=v where id=m; end $$;
create function private.bill_sent(b uuid, v boolean) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  update public.bill_people set st=case when v then 'sent' else '' end where bill_id=b and member_id=m and st<>'ok';
  if not found then raise exception 'bad'; end if; end $$;

-- 앱이 부르는 이름. 권한 검사는 위의 private 함수가 한다
create function public.event_save(e text, p jsonb, rep text[] default null) returns void language sql set search_path='' as $$ select private.event_save(e,p,rep) $$;
create function public.event_del(e text) returns void language sql set search_path='' as $$ select private.event_del(e) $$;
create function public.rsvp(e text, v text) returns void language sql set search_path='' as $$ select private.rsvp(e,v) $$;
create function public.side_add(e text, s text, p jsonb) returns void language sql set search_path='' as $$ select private.side_add(e,s,p) $$;
create function public.side_off(e text, s text) returns void language sql set search_path='' as $$ select private.side_off(e,s) $$;
create function public.paid_set(e text, a text, b text, amt int) returns void language sql set search_path='' as $$ select private.paid_set(e,a,b,amt) $$;
create function public.card_deal(e text) returns void language sql set search_path='' as $$ select private.card_deal(e) $$;
create function public.card_use(e text, i int, g int, fr int, target text default null) returns void language sql set search_path='' as $$ select private.card_use(e,i,g,fr,target) $$;
create function public.card_back(e text, i int) returns void language sql set search_path='' as $$ select private.card_back(e,i) $$;
create function public.card_show(e text, t int, i int) returns void language sql set search_path='' as $$ select private.card_show(e,t,i) $$;
create function public.avg_set(v numeric) returns void language sql set search_path='' as $$ select private.avg_set(v) $$;
create function public.bill_sent(b uuid, v boolean) returns void language sql set search_path='' as $$ select private.bill_sent(b,v) $$;

-- 로그인 함수(서버)만 쓰는 것
create function public.svc_setting(k_ text) returns text language sql stable security definer set search_path='' as $$ select v from private.settings where k=k_ $$;
create function public.svc_try(k_ text, max_ int) returns boolean language plpgsql security definer set search_path='' as $$
declare c int; begin
  insert into private.tries as t(k,n,at) values(k_,1,now()) on conflict(k) do update set n=case when t.at<now()-interval '15 minutes' then 1 else t.n+1 end, at=case when t.at<now()-interval '15 minutes' then now() else t.at end returning n into c;
  return c<=max_; end $$;
create function public.svc_clear(k_ text) returns void language sql security definer set search_path='' as $$ delete from private.tries where k=k_ $$;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;
grant execute on function public.event_save, public.event_del, public.rsvp, public.side_add, public.side_off, public.paid_set, public.card_deal, public.card_use, public.card_back, public.card_show, public.avg_set, public.bill_sent to authenticated;
grant execute on function public.svc_setting, public.svc_try, public.svc_clear to service_role;

alter publication supabase_realtime add table public.members, public.events, public.decks, public.bills, public.bill_people, public.club;
insert into public.club default values;
insert into private.settings values
  ('pepper', encode(extensions.gen_random_bytes(32),'hex')),
  ('code', upper(substr(encode(extensions.gen_random_bytes(8),'hex'),1,8))),
  ('owner', upper(substr(encode(extensions.gen_random_bytes(8),'hex'),1,12)));
