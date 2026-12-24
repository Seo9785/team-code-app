-- 응원과 한마디. 일정 결과나 사진 한 장에 남긴다. body 가 비어 있으면 응원이고, 한 곳에 한 사람이 한 번만
alter table public.photos add constraint photos_id_event unique(id,event_id);
create table public.says(
  id uuid primary key default gen_random_uuid(), event_id text not null references public.events(id) on delete cascade,
  photo_id uuid, by uuid not null references public.members(id) on delete cascade,
  body text check (body=btrim(body) and char_length(body) between 1 and 60), at timestamptz not null default now(),
  foreign key(photo_id,event_id) references public.photos(id,event_id) on delete cascade);
create index on public.says(event_id, at);
create index on public.says(photo_id, event_id);
create index on public.says(by);
create unique index says_once on public.says(event_id, photo_id, by) nulls not distinct where body is null;
alter table public.says enable row level security;
create policy sy_sel on public.says for select to authenticated using ((select private.my_id()) is not null);
create policy sy_ins on public.says for insert to authenticated with check (by=(select private.my_id()));
create policy sy_del on public.says for delete to authenticated using (by=(select private.my_id()) or (body is not null and (select private.is_op())));
revoke all on public.says from anon, authenticated;
grant select, delete, insert(event_id,photo_id,by,body) on public.says to authenticated;
grant all on public.says to service_role;
alter publication supabase_realtime add table public.says;

-- 한 일정에 한 사람이 한마디 100개까지
create function private.say_max() returns trigger language plpgsql security definer set search_path='' as $$
begin if new.body is not null and (select count(*) from public.says s where s.event_id=new.event_id and s."by"=new."by" and s.body is not null)>=100 then raise exception 'say_full'; end if; return new; end $$;
create trigger say_max before insert on public.says for each row execute function private.say_max();
revoke execute on function private.say_max from public, anon, authenticated;
