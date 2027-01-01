-- 2027-01-01 더한 것: 레이아웃 시뮬레이터. 내 PAP와 투구 숫자는 본인만 읽는 표에 한 줄로 둔다. 레이아웃은 이미 있는 gear.lay 에 저장한다
create table public.my_throw(
  member_id uuid primary key references public.members(id) on delete cascade,
  lefty boolean not null default false,
  px numeric(5,3) not null check (px between 0.5 and 6.75), py numeric(5,3) not null check (py between -4 and 4),
  span numeric(5,3) not null check (span between 2 and 7),
  kmh int not null check (kmh between 10 and 50), rpm int not null check (rpm between 50 and 800),
  rot int not null check (rot between 0 and 90), tilt int not null check (tilt between 0 and 60),
  at timestamptz not null default now());
alter table public.my_throw enable row level security;
create policy mt_sel on public.my_throw for select to authenticated using (member_id=(select private.my_id()));
revoke all on public.my_throw from anon, authenticated;
grant select on public.my_throw to authenticated;
grant all on public.my_throw to service_role;

create function private.my_throw_save(p jsonb) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  if jsonb_typeof(p) is distinct from 'object' then raise exception 'bad'; end if;
  insert into public.my_throw(member_id,lefty,px,py,span,kmh,rpm,rot,tilt)
    values(m,coalesce((p->>'left')::boolean,false),(p->>'x')::numeric,(p->>'y')::numeric,(p->>'span')::numeric,(p->>'kmh')::int,(p->>'rpm')::int,(p->>'rot')::int,(p->>'tilt')::int)
    on conflict(member_id) do update set lefty=excluded.lefty,px=excluded.px,py=excluded.py,span=excluded.span,kmh=excluded.kmh,rpm=excluded.rpm,rot=excluded.rot,tilt=excluded.tilt,at=now(); end $$;
create function public.my_throw_save(p jsonb) returns void language sql set search_path='' as $$ select private.my_throw_save(p) $$;
revoke execute on function private.my_throw_save, public.my_throw_save from public, anon, authenticated;
grant execute on function private.my_throw_save, public.my_throw_save to authenticated;
