-- 회원이 앱에서 보내는 의견. 쓴 사람과 운영진만 보고, 운영진이 확인했다고 표시한다
create table public.ideas(
  id uuid primary key default gen_random_uuid(), by uuid not null references public.members(id) on delete cascade,
  body text not null check (body=btrim(body) and char_length(body) between 1 and 300), done boolean not null default false, at timestamptz not null default now());
create index on public.ideas(by);
create index on public.ideas(at);
alter table public.ideas enable row level security;
create policy id_sel on public.ideas for select to authenticated using (by=(select private.my_id()) or (select private.is_op()));
create policy id_ins on public.ideas for insert to authenticated with check (by=(select private.my_id()));
create policy id_upd on public.ideas for update to authenticated using ((select private.is_op())) with check ((select private.is_op()));
create policy id_del on public.ideas for delete to authenticated using (by=(select private.my_id()) or (select private.is_op()));
revoke all on public.ideas from anon, authenticated;
grant select, delete, insert(by,body), update(done) on public.ideas to authenticated;
grant all on public.ideas to service_role;

create function private.idea_max() returns trigger language plpgsql security definer set search_path='' as $$
begin if (select count(*) from public.ideas i where i."by"=new."by" and not i.done)>=20 then raise exception 'idea_full'; end if; return new; end $$;
create trigger idea_max before insert on public.ideas for each row execute function private.idea_max();
create function private.on_idea() returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform private.push((select array_agg(id) from public.members where op and status='ok' and id<>new."by"),'앱 의견이 왔어요',(select n from public.members where id=new."by")||': '||new.body,'./#club'); return null;
exception when others then raise warning 'push: %', sqlerrm; return null; end $$;
create trigger push_idea after insert on public.ideas for each row execute function private.on_idea();
revoke execute on function private.idea_max, private.on_idea from public, anon, authenticated;
