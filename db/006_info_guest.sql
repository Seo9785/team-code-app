-- 회원의 전화번호와 생년월일. 운영진과 본인만 볼 수 있다
create table public.member_info(
  member_id uuid primary key references public.members(id) on delete cascade,
  phone text not null default '' check (phone ~ '^(01[0-9]{8,9})?$'),
  birth date check (birth between '1920-01-01' and '2100-01-01'));
alter table public.member_info enable row level security;
create policy i_sel on public.member_info for select to authenticated using ((select private.is_op()) or member_id=(select private.my_id()));
create policy i_ins on public.member_info for insert to authenticated with check ((select private.is_op()) or member_id=(select private.my_id()));
create policy i_upd on public.member_info for update to authenticated using ((select private.is_op()) or member_id=(select private.my_id())) with check ((select private.is_op()) or member_id=(select private.my_id()));
revoke all on public.member_info from anon, authenticated;
grant select, insert, update on public.member_info to authenticated;
grant all on public.member_info to service_role;
alter publication supabase_realtime add table public.member_info;

-- 이름을 다른 색으로 보일 회원. 화면에는 바꾸는 곳이 없다
alter table public.members add column tint text check (tint in ('purple'));

-- 게스트 초대. 링크를 아는 사람만 그 일정에 들어온다. 게스트는 표를 직접 읽지 못하고 아래 함수로 그 일정만 본다
create table private.invites(event_id text primary key references public.events(id) on delete cascade, token text not null unique);
create table private.guests(id text primary key, secret text not null unique, event_id text not null references public.events(id) on delete cascade, created_at timestamptz not null default now());
create index on private.guests(event_id);
create function private.today() returns text language sql stable set search_path='' as $$ select to_char(now() at time zone 'Asia/Seoul','YYYY-MM-DD') $$;
create function private.hosts(d jsonb) returns boolean language sql stable security definer set search_path='' as $$ select private.is_op() or coalesce(d->>'by'=private.my_id()::text and d->>'kind'<>'정기전',false) $$;
create function private.guest_link(e text, fresh boolean) returns text language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; r text; begin
  select data into d from public.events where id=e for update;
  if d is null or d->>'kind'='회식' or d->>'date'<private.today() then raise exception 'bad'; end if;
  if not private.hosts(d) then raise exception 'forbidden'; end if;
  if fresh then delete from private.invites where event_id=e; end if;
  insert into private.invites values(e,replace(gen_random_uuid()::text,'-','')) on conflict do nothing;
  select token into r from private.invites where event_id=e; return r; end $$;
create function private.guest_del(e text, g text) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; begin
  select data into d from public.events where id=e for update;
  if not coalesce(private.hosts(d),false) then raise exception 'forbidden'; end if;
  delete from private.guests where id=g and event_id=e;
  update public.events set data=data#-array['guests',g],updated_at=now() where id=e; end $$;
create function public.guest_link(e text, fresh boolean default false) returns text language sql set search_path='' as $$ select private.guest_link(e,fresh) $$;
create function public.guest_del(e text, g text) returns void language sql set search_path='' as $$ select private.guest_del(e,g) $$;

-- 여기부터는 로그인하지 않은 게스트가 부른다. 링크(tok)나 게스트 열쇠(k)가 맞아야만 답한다
create function public.guest_peek(tok text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r jsonb; begin
  select jsonb_build_object('kind',x.data->'kind','title',x.data->'title','date',x.data->'date','time',x.data->'time','place',x.data->'place') into r
    from private.invites i join public.events x on x.id=i.event_id where i.token=tok and x.data->>'date'>=private.today();
  if r is null then raise exception 'guest_link'; end if; return r; end $$;
create function public.guest_join(tok text, n text, a numeric, w boolean) returns text language plpgsql security definer set search_path='' as $$
declare e text; d jsonb; g text:='q'||substr(replace(gen_random_uuid()::text,'-',''),1,12); s text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); begin
  n:=btrim(coalesce(n,''));
  if char_length(n) not between 1 and 12 or (a is not null and a not between 0 and 300) then raise exception 'guest_input'; end if;
  select x.id,x.data into e,d from private.invites i join public.events x on x.id=i.event_id where i.token=tok and x.data->>'date'>=private.today() for update of x;
  if e is null then raise exception 'guest_link'; end if;
  if (select count(*) from jsonb_object_keys(coalesce(d->'guests','{}')))>=30 then raise exception 'guest_full'; end if;
  if exists(select 1 from jsonb_each(coalesce(d->'guests','{}')) v where v.value->>'n'=n) then raise exception 'guest_name'; end if;
  insert into private.guests(id,secret,event_id) values(g,s,e);
  update public.events set data=private.merge(data,jsonb_build_object('guests',jsonb_build_object(g,jsonb_build_object('n',n,'a',coalesce(a,0),'w',coalesce(w,false))))),updated_at=now() where id=e;
  return s; end $$;
create function private.avg_of(m uuid) returns numeric language sql stable security definer set search_path='' as $$
  select coalesce((select round(avg(s.value::numeric),1) from public.events e,jsonb_each_text(e.data->'players'->(m::text)->'s') s
    where e.data->>'kind'='정기전' and s.value~'^[0-9]{1,3}$' and s.value::int<=300 and substr(s.key,2)::int<(e.data->>'games')::int),(select a from public.members where id=m),0) $$;
create function public.guest_view(k text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare g private.guests; d jsonb; names jsonb; av jsonb; begin
  select * into g from private.guests where secret=k;
  select data into d from public.events where id=g.event_id and data->>'date'>=to_char((now() at time zone 'Asia/Seoul')-interval '7 days','YYYY-MM-DD');
  if d is null then raise exception 'guest_gone'; end if;
  select coalesce(jsonb_object_agg(m.id,m.n),'{}'),coalesce(jsonb_object_agg(m.id,private.avg_of(m.id)),'{}') into names,av from public.members m where d->'rsvp'->>m.id::text='yes' or m.id::text=d->>'by';
  return jsonb_build_object('me',g.id,'id',g.event_id,'names',names,'avg',av,'tint',(select coalesce(jsonb_agg(m.n),'[]') from public.members m where m.tint is not null and (names?m.id::text or coalesce(d->'players','{}')?m.id::text)),'data',(d-'pay'-'minis')||jsonb_build_object('rsvp',coalesce((select jsonb_object_agg(key,value) from jsonb_each(d->'rsvp') where value='"yes"'),'{}'))); end $$;
create function public.guest_side(k text, s text, act text) returns void language plpgsql security definer set search_path='' as $$
declare g private.guests; d jsonb; x jsonb; begin
  select * into g from private.guests where secret=k;
  select data into d from public.events where id=g.event_id for update;
  if d is null then raise exception 'guest_gone'; end if;
  x:=d->'sides'->s;
  if x is null or x->>'t' is null or coalesce((x->>'off')::boolean,false) or act not in ('join','leave') or act is null then raise exception 'bad'; end if;
  if not (x->>'open')::boolean then raise exception 'side_closed'; end if;
  if d->'players'?g.id is not true then raise exception 'not_player'; end if;
  if act='leave' and coalesce(x->'fee','{}')?g.id then raise exception 'side_paid'; end if;
  x:=case act when 'join' then jsonb_set(x,array['p',g.id],'1') else x#-array['p',g.id] end;
  update public.events set data=jsonb_set(data,array['sides',s],x),updated_at=now() where id=g.event_id; end $$;
create function public.guest_leave(k text) returns void language plpgsql security definer set search_path='' as $$
declare g private.guests; begin
  delete from private.guests where secret=k returning * into g;
  if g.id is null then raise exception 'guest_gone'; end if;
  update public.events set data=data#-array['guests',g.id],updated_at=now() where id=g.event_id; end $$;

revoke execute on function private.today, private.avg_of, private.hosts, private.guest_link, private.guest_del, public.guest_link, public.guest_del, public.guest_peek, public.guest_join, public.guest_view, public.guest_side, public.guest_leave from public, anon, authenticated;
grant execute on function private.guest_link, private.guest_del, public.guest_link, public.guest_del to authenticated;
grant execute on function public.guest_peek, public.guest_join, public.guest_view, public.guest_side, public.guest_leave to anon, authenticated;
