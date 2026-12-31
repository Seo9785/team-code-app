-- 2027-01-01 더한 것: 마이볼백. 내 공(gear)에 보관, 레이아웃, 내 공 사진을 더하고, 구매일과 표면 이력은 본인만 읽는 표에 따로 둔다
-- 점수(events.data)와 score_set 은 건드리지 않는다. 게임에 쓴 공은 일정, 회원, 게임 번호로 잇는 표에만 적는다
alter table public.gear
  add column off boolean not null default false,
  add column lay numeric[] check (lay is null or (array_ndims(lay)=1 and array_length(lay,1)=3 and array_position(lay,null) is null and lay[1] between 0 and 90 and lay[2] between 0 and 6.75 and lay[3] between 0 and 90)),
  add column pic uuid, -- 비공개 보관함 gear 의 <회원>/<pic>.jpg. 비어 있으면 도감 사진을 쓴다
  add constraint gear_main_off check (not (main and off));

-- 공은 보관한 것까지 30개. 앞서 쓰던 화면도 그대로 되게 gear_save 의 모양은 바꾸지 않는다
create or replace function private.gear_save(id_ uuid, n_ text, lb_ int, note_ text, main_ boolean) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); o uuid; begin
  if id_ is null or coalesce(btrim(n_),'')='' then raise exception 'bad'; end if;
  perform pg_advisory_xact_lock(hashtext('gear'||m::text));
  select member_id into o from public.gear where id=id_;
  if o is not null and o<>m then raise exception 'forbidden'; end if;
  if o is null and (select count(*) from public.gear where member_id=m)>=30 then raise exception 'gear_full'; end if;
  if coalesce(main_,false) then update public.gear set main=false where member_id=m and main and id<>id_; end if;
  insert into public.gear(id,member_id,n,lb,note,main) values(id_,m,btrim(n_),lb_,coalesce(btrim(note_),''),coalesce(main_,false))
    on conflict(id) do update set n=excluded.n, lb=excluded.lb, note=excluded.note, main=excluded.main, off=public.gear.off and not excluded.main; end $$;

create table public.gear_own(
  gear_id uuid primary key references public.gear(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  buy date not null check (buy between '1980-01-01' and '2100-01-01'));
create index gear_own_member on public.gear_own(member_id);
create table public.gear_surf(
  id uuid primary key, gear_id uuid not null references public.gear(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  day date not null check (day between '1980-01-01' and '2100-01-01'), kind text not null check (kind in ('샌딩','폴리싱')),
  grit int check (grit between 100 and 10000), at timestamptz not null default now());
create index gear_surf_member on public.gear_surf(member_id); create index gear_surf_gear on public.gear_surf(gear_id);
create table public.game_balls(
  event_id text not null references public.events(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  g int not null check (g between 0 and 9), gear_id uuid not null references public.gear(id) on delete cascade,
  primary key(event_id,member_id,g));
create index game_balls_member on public.game_balls(member_id); create index game_balls_gear on public.game_balls(gear_id);
alter table public.gear_own enable row level security; alter table public.gear_surf enable row level security; alter table public.game_balls enable row level security;
create policy go_sel on public.gear_own for select to authenticated using (member_id=(select private.my_id()));
create policy gs_sel on public.gear_surf for select to authenticated using (member_id=(select private.my_id()));
create policy gs_del on public.gear_surf for delete to authenticated using (member_id=(select private.my_id()));
create policy gb_sel on public.game_balls for select to authenticated using ((select private.my_id()) is not null);
revoke all on public.gear_own, public.gear_surf, public.game_balls from anon, authenticated;
grant select on public.gear_own, public.game_balls to authenticated;
grant select, delete on public.gear_surf to authenticated;
grant all on public.gear_own, public.gear_surf, public.game_balls to service_role;

-- 이미 있는 내 공에서 보낸 칸만 바꾼다. n, lb, t, main, off, lay, ball, pic, buy
create function private.gear_edit(id_ uuid, p jsonb) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); x public.gear; begin
  if jsonb_typeof(p) is distinct from 'object' then raise exception 'bad'; end if;
  perform pg_advisory_xact_lock(hashtext('gear'||m::text));
  select * into x from public.gear where id=id_ for update;
  if x.id is null then raise exception 'bad'; end if;
  if x.member_id<>m then raise exception 'forbidden'; end if;
  if p?'n' then x.n:=btrim(p->>'n'); if coalesce(x.n,'')='' then raise exception 'bad'; end if; end if;
  if p?'lb' then x.lb:=(p->>'lb')::int; end if;
  if p?'t' then x.note:=coalesce(btrim(p->>'t'),''); end if;
  if p?'off' then x.off:=coalesce((p->>'off')::boolean,false); if x.off then x.main:=false; end if; end if;
  if p?'main' then x.main:=coalesce((p->>'main')::boolean,false); if x.main then x.off:=false; update public.gear set main=false where member_id=m and main and id<>id_; end if; end if;
  if p?'lay' then x.lay:=case when jsonb_typeof(p->'lay')='array' then array(select v::numeric from jsonb_array_elements_text(p->'lay') with ordinality a(v,i) order by i) end; end if;
  if p?'ball' then x.ball:=p->>'ball'; if x.ball is not null and not exists(select 1 from public.balls where id=x.ball) then raise exception 'no_ball'; end if; end if;
  if p?'pic' then x.pic:=(p->>'pic')::uuid; end if;
  update public.gear set n=x.n,lb=x.lb,note=x.note,main=x.main,off=x.off,lay=x.lay,ball=x.ball,pic=x.pic where id=id_;
  if p?'buy' then
    if coalesce(p->>'buy','')='' then delete from public.gear_own where gear_id=id_;
    else insert into public.gear_own values(id_,m,(p->>'buy')::date) on conflict(gear_id) do update set buy=excluded.buy; end if;
  end if; end $$;
create function public.gear_edit(id uuid, p jsonb) returns void language sql set search_path='' as $$ select private.gear_edit(id,p) $$;

create function private.gear_surf_add(id_ uuid, gear_ uuid, day_ date, kind_ text, grit_ int) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  if not exists(select 1 from public.gear where id=gear_ and member_id=m) then raise exception 'forbidden'; end if;
  if (select count(*) from public.gear_surf where gear_id=gear_)>=200 then raise exception 'surf_full'; end if;
  if id_ is null or day_ is null or day_>private.today()::date or kind_='샌딩' and grit_ is null then raise exception 'bad'; end if;
  insert into public.gear_surf(id,gear_id,member_id,day,kind,grit) values(id_,gear_,m,day_,kind_,grit_); end $$;
create function public.gear_surf_add(id uuid, gear uuid, day date, kind text, grit int) returns void language sql set search_path='' as $$ select private.gear_surf_add(id,gear,day,kind,grit) $$;

-- 게임에 쓴 공. b 는 {"g0":"공 번호","g1":""}. 빈 값이면 지운다. 점수판에 있는 본인 것만, 자기 공만. 점수는 바꾸지 않는다
create function private.game_ball_set(e text, b jsonb) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; k text; v text; begin
  select data into d from public.events where id=e;
  if d is null or coalesce(d->>'kind','') not in ('정기전','벙') or not coalesce(d->'players'?m::text,false) then raise exception 'not_player'; end if;
  if jsonb_typeof(b) is distinct from 'object' then raise exception 'bad'; end if;
  for k,v in select * from jsonb_each_text(b) loop
    if k!~'^g[0-9]$' or substr(k,2)::int>=(d->>'games')::int then raise exception 'bad'; end if;
    if coalesce(v,'')='' then delete from public.game_balls where event_id=e and member_id=m and g=substr(k,2)::int; continue; end if;
    if not exists(select 1 from public.gear where id=v::uuid and member_id=m) then raise exception 'forbidden'; end if;
    insert into public.game_balls values(e,m,substr(k,2)::int,v::uuid) on conflict(event_id,member_id,g) do update set gear_id=excluded.gear_id;
  end loop; end $$;
create function public.game_ball_set(e text, b jsonb) returns void language sql set search_path='' as $$ select private.game_ball_set(e,b) $$;

-- 내 공 사진. 회원만 보고, 본인만 올리고 지운다. photos 보관함과 따로 둔다 (photo_left 가 모르는 파일을 지운다)
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('gear','gear',false,2097152,array['image/jpeg']);
create function private.gear_pic_put(n text) returns boolean language sql stable security definer set search_path='' as
$$ select private.my_id() is not null and n ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$' and split_part(n,'/',1)=private.my_id()::text
  and (select count(*) from storage.objects where bucket_id='gear' and name like private.my_id()::text||'/%')<60 $$;
create policy gearpic_sel on storage.objects for select to authenticated using (bucket_id='gear' and (select private.my_id()) is not null);
create policy gearpic_ins on storage.objects for insert to authenticated with check (bucket_id='gear' and private.gear_pic_put(name));
create policy gearpic_del on storage.objects for delete to authenticated using (bucket_id='gear' and (split_part(name,'/',1)=(select private.my_id())::text or (select private.is_op())));

revoke execute on function private.gear_edit, private.gear_surf_add, private.game_ball_set, private.gear_pic_put, public.gear_edit, public.gear_surf_add, public.game_ball_set from public, anon, authenticated;
grant execute on function private.gear_edit, private.gear_surf_add, private.game_ball_set, private.gear_pic_put, public.gear_edit, public.gear_surf_add, public.game_ball_set to authenticated;
