-- 대회에 나가려는 회원. 누가 같이 나가는지 회원끼리 보려고 둔다. 신청은 주최 측 페이지에서 따로 한다
-- 앱에만 적어 둔 대회(로드필드, MK)도 표시할 수 있게 meets 표를 참조하지 않고 id 모양만 확인한다
create table public.meet_go(
  meet_id text not null check (meet_id ~ '^[jbprm]\d{4}-\d\d-\d\d[a-z]?$'),
  member_id uuid not null references public.members(id) on delete cascade,
  at timestamptz not null default now(),
  primary key (meet_id, member_id));
create index meet_go_member on public.meet_go(member_id);
alter table public.meet_go enable row level security;
create policy mg_sel on public.meet_go for select to authenticated using ((select private.my_id()) is not null);
revoke all on public.meet_go from anon, authenticated;
grant select on public.meet_go to authenticated;
grant all on public.meet_go to service_role;
alter publication supabase_realtime add table public.meet_go;

-- 표시하고 지우기는 본인 것만, 이 함수로만 한다. 지난 대회는 새로 표시할 수 없고, 한 사람이 60개까지 표시한다
create function private.meet_go_set(mid text, yes boolean) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d date; begin
  if mid is null or mid !~ '^[jbprm]\d{4}-\d\d-\d\d[a-z]?$' then raise exception 'bad_meet'; end if;
  if not coalesce(yes,false) then delete from public.meet_go where meet_id=mid and member_id=m; return; end if;
  begin d:=substr(mid,2,10)::date; exception when others then raise exception 'bad_meet'; end;
  if d < (now() at time zone 'Asia/Seoul')::date then raise exception 'closed'; end if;
  if (select count(*) from public.meet_go g where g.member_id=m) >= 60 then raise exception 'go_full'; end if;
  insert into public.meet_go(meet_id,member_id) values(mid,m) on conflict do nothing; end $$;
create function public.meet_go_set(mid text, yes boolean) returns void language sql set search_path='' as $$ select private.meet_go_set(mid,yes) $$;
revoke execute on function private.meet_go_set, public.meet_go_set from public, anon, authenticated;
grant execute on function private.meet_go_set, public.meet_go_set to authenticated;
