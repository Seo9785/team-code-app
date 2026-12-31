-- 2026-12-31 더한 것: 볼도감. 회원은 보기만 하고, 넣고 고치고 지우는 것은 운영진만 한다. 수입사 자료와 사진은 저장소에 두지 않고 DB와 비공개 보관함에만 둔다

-- 무게별 숫자 {"15":[RG,DIFF,ASY], ...}. 0 은 자료에 무게가 안 적힌 값이다. 모르는 값은 null
create function private.ball_sp(s jsonb) returns boolean language sql immutable set search_path='' as $$
  select jsonb_typeof(s)='object' and not exists(select 1 from jsonb_each(s) e where e.key !~ '^(0|1[0-6])$' or jsonb_typeof(e.value)<>'array' or jsonb_array_length(e.value) not between 1 and 3
    or exists(select 1 from jsonb_array_elements(case when jsonb_typeof(e.value)='array' then e.value else '[]' end) with ordinality v(x,i)
      where case jsonb_typeof(v.x) when 'null' then false when 'number' then not case when v.i=1 then (v.x::text)::numeric between 2.4 and 2.9 else (v.x::text)::numeric between 0 and 0.09 end else true end)) $$;
create table public.balls(
  id text primary key check (id ~ '^[a-z0-9]{1,40}$'),
  br text not null check (char_length(btrim(br)) between 1 and 20),
  en text not null default '' check (char_length(en)<=60), ko text not null check (char_length(btrim(ko)) between 1 and 40),
  al text not null default '' check (char_length(al)<=120),
  cv text not null default '' check (cv in ('','솔리드','펄','하이브리드','우레탄','폴리')),
  cover text not null default '' check (char_length(cover)<=80), core text not null default '' check (char_length(core)<=80),
  sym boolean, fin text not null default '' check (char_length(fin)<=120), yr int check (yr between 1960 and 2100),
  sp jsonb not null default '{}' check (private.ball_sp(sp)),
  src text not null default '' check (char_length(src)<=30), url text not null default '' check (url='' or (url ~ '^https://\S+$' and char_length(url)<=300)),
  pic text not null default '' check (pic ~ '^[a-z0-9]{0,40}$'), -- 비공개 보관함 balls 의 파일 이름 (.webp 앞). 사진을 바꾸면 이름도 바뀐다
  ord int not null default 0, at timestamptz not null default now(), by uuid references public.members(id) on delete set null);
alter table public.balls enable row level security;
create policy ba_sel on public.balls for select to authenticated using ((select private.my_id()) is not null);
revoke all on public.balls from anon, authenticated;
grant select on public.balls to authenticated;
grant all on public.balls to service_role;

-- 내 공에 도감 번호를 잇는다. 도감에서 공을 지워도 내 공은 남는다. 앞서 쓰던 gear_save 는 그대로 둔다
alter table public.gear add column ball text references public.balls(id) on delete set null;
create index gear_ball on public.gear(ball) where ball is not null;
create function private.gear_from(id_ uuid, ball_ text, lb_ int, main_ boolean) returns void language plpgsql security definer set search_path='' as $$
declare k text; begin
  perform private.guard();
  select left(btrim(ko),30) into k from public.balls where id=ball_;
  if k is null then raise exception 'no_ball'; end if;
  if exists(select 1 from public.gear where id=id_) then raise exception 'bad'; end if;
  perform private.gear_save(id_,k,lb_,'',main_);
  update public.gear set ball=ball_ where id=id_; end $$;
create function public.gear_from(id uuid, ball text, lb int, main boolean) returns void language sql set search_path='' as $$ select private.gear_from(id,ball,lb,main) $$;

-- 운영진이 도감을 채운다
create function private.ball_save(id_ text, p jsonb) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  if not private.is_op() then raise exception 'forbidden'; end if;
  if id_ is null or jsonb_typeof(p) is distinct from 'object' or coalesce(btrim(p->>'ko'),'')='' or coalesce(btrim(p->>'br'),'')='' then raise exception 'bad'; end if;
  if not exists(select 1 from public.balls where id=id_) and (select count(*) from public.balls)>=6000 then raise exception 'balls_full'; end if;
  insert into public.balls(id,br,en,ko,al,cv,cover,core,sym,fin,yr,sp,src,url,pic,ord,by)
    values(id_,btrim(p->>'br'),btrim(coalesce(p->>'en','')),btrim(p->>'ko'),btrim(coalesce(p->>'al','')),coalesce(p->>'cv',''),btrim(coalesce(p->>'cover','')),btrim(coalesce(p->>'core','')),(p->>'sym')::boolean,btrim(coalesce(p->>'fin','')),(p->>'yr')::int,
      coalesce(p->'sp','{}'),btrim(coalesce(p->>'src','')),btrim(coalesce(p->>'url','')),coalesce(p->>'pic',''),coalesce((select max(ord)+1 from public.balls),0),m)
    on conflict(id) do update set br=excluded.br,en=excluded.en,ko=excluded.ko,al=excluded.al,cv=excluded.cv,cover=excluded.cover,core=excluded.core,sym=excluded.sym,fin=excluded.fin,yr=excluded.yr,sp=excluded.sp,src=excluded.src,url=excluded.url,pic=excluded.pic,by=m,at=now(); end $$;
create function public.ball_save(id text, p jsonb) returns void language sql set search_path='' as $$ select private.ball_save(id,p) $$;
create function private.ball_del(id_ text) returns void language plpgsql security definer set search_path='' as $$
begin perform private.guard(); if not private.is_op() then raise exception 'forbidden'; end if; delete from public.balls where id=id_; end $$;
create function public.ball_del(id text) returns void language sql set search_path='' as $$ select private.ball_del(id) $$;

-- 공 사진 보관함. 로그인한 회원만 며칠짜리 주소를 받아 보고, 올리고 지우는 것은 운영진만. photos 보관함과 따로 둔다 (photo_left 가 모르는 파일을 지운다)
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('balls','balls',false,1048576,array['image/webp','image/jpeg']);
create policy balls_sel on storage.objects for select to authenticated using (bucket_id='balls' and (select private.my_id()) is not null);
create policy balls_ins on storage.objects for insert to authenticated with check (bucket_id='balls' and (select private.is_op()) and name ~ '^[a-z0-9]{1,40}\.webp$');
create policy balls_del on storage.objects for delete to authenticated using (bucket_id='balls' and (select private.is_op()));

revoke execute on function private.ball_sp, private.gear_from, private.ball_save, private.ball_del, public.gear_from, public.ball_save, public.ball_del from public, anon, authenticated;
grant execute on function private.gear_from, private.ball_save, private.ball_del, public.gear_from, public.ball_save, public.ball_del to authenticated;
