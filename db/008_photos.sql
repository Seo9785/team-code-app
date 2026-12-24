-- 사진첩과 프로필 사진. 파일은 비공개 보관함(photos)에 두고, 회원만 며칠짜리 주소를 받아서 본다
alter table public.members add column face uuid;
create table public.photos(
  id uuid primary key, event_id text not null references public.events(id) on delete cascade,
  by uuid references public.members(id) on delete set null,
  w int not null check (w between 1 and 20000), h int not null check (h between 1 and 20000),
  at timestamptz not null default now());
create index on public.photos(event_id, at);
create index on public.photos(by);
alter table public.photos enable row level security;
create policy ph_sel on public.photos for select to authenticated using ((select private.my_id()) is not null);
create policy ph_ins on public.photos for insert to authenticated with check (by=(select private.my_id()));
create policy ph_del on public.photos for delete to authenticated using (by=(select private.my_id()) or (select private.is_op()));
revoke all on public.photos from anon, authenticated;
grant select, delete, insert(id,event_id,by,w,h) on public.photos to authenticated;
grant all on public.photos to service_role;
alter publication supabase_realtime add table public.photos;

-- 한 일정에 500장까지
create function private.photo_max() returns trigger language plpgsql security definer set search_path='' as $$
begin if (select count(*) from public.photos where event_id=new.event_id)>=500 then raise exception 'photo_full'; end if; return new; end $$;
create trigger photo_max before insert on public.photos for each row execute function private.photo_max();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('photos','photos',false,26214400,array['image/jpeg']);
-- album/<일정>/<사진>.jpg, face/<회원>/<사진>.jpg. 작은 그림은 이름 끝에 _s
create function private.photo_put(n text) returns boolean language sql stable security definer set search_path='' as
$$ select private.my_id() is not null and case
  when n ~ '^album/[a-z0-9]{4,40}/[0-9a-f-]{36}(_s)?\.jpg$' then exists(select 1 from public.events where id=split_part(n,'/',2))
  when n ~ '^face/[0-9a-f-]{36}/[0-9a-f-]{36}(_s)?\.jpg$' then split_part(n,'/',2)=private.my_id()::text else false end $$;
create policy photos_sel on storage.objects for select to authenticated using (bucket_id='photos' and (select private.my_id()) is not null);
create policy photos_ins on storage.objects for insert to authenticated with check (bucket_id='photos' and private.photo_put(name));
create policy photos_del on storage.objects for delete to authenticated using (bucket_id='photos' and (select private.my_id()) is not null and (owner_id=(select auth.uid())::text or (select private.is_op())));

create function private.face_set(v uuid, who uuid) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  if who is not null and who<>m and (v is not null or not private.is_op()) then raise exception 'forbidden'; end if;
  update public.members set face=v where id=coalesce(who,m); end $$;
create function public.face_set(v uuid, who uuid default null) returns void language sql set search_path='' as $$ select private.face_set(v,who) $$;

-- 일정마다 몇 장인지와 맨 앞에 보일 사진
create function public.photo_days() returns table(e text, n bigint, c uuid) language sql stable set search_path='' as
$$ select event_id, count(*), (array_agg(id order by at desc))[1] from public.photos group by event_id $$;

-- 일정이나 회원을 지우고 남은 파일. 운영진이 앱을 열 때 앱이 조용히 지운다
create function private.photo_left() returns setof text language plpgsql stable security definer set search_path='' as $$
begin if not private.is_op() then raise exception 'forbidden'; end if;
  return query select o.name from storage.objects o where o.bucket_id='photos' and o.created_at<now()-interval '1 hour'
    and not exists(select 1 from public.photos p where o.name in ('album/'||p.event_id||'/'||p.id||'.jpg','album/'||p.event_id||'/'||p.id||'_s.jpg'))
    and not exists(select 1 from public.members m where m.face is not null and o.name in ('face/'||m.id||'/'||m.face||'.jpg','face/'||m.id||'/'||m.face||'_s.jpg')) limit 200; end $$;
create function public.photo_left() returns setof text language sql stable set search_path='' as $$ select private.photo_left() $$;

revoke execute on function private.photo_max, private.photo_put, private.face_set, private.photo_left, public.face_set, public.photo_days, public.photo_left from public, anon, authenticated;
grant execute on function private.photo_put, private.face_set, private.photo_left, public.face_set, public.photo_days, public.photo_left to authenticated;
