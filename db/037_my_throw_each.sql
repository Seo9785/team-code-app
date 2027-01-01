-- 2027-01-01 더한 것: 내 투구를 한 칸씩 따로 적는다. 모르는 칸은 비워 두고, 보낸 칸만 바꾼다. 엄지 안 쓰는 투구, 구력, 기본 볼 무게를 더하고 구속은 소수까지 받는다
alter table public.my_throw
  add column nothumb boolean not null default false,
  add column yrs int check (yrs between 0 and 80),
  add column lb int check (lb between 6 and 16),
  alter column px drop not null, alter column py drop not null, alter column span drop not null,
  alter column kmh type numeric(4,1), alter column kmh drop not null, alter column rpm drop not null,
  alter column rot drop not null, alter column tilt drop not null,
  add constraint my_throw_pap_check check ((px is null)=(py is null));

create or replace function private.my_throw_save(p jsonb) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); x public.my_throw; begin
  if jsonb_typeof(p) is distinct from 'object' then raise exception 'bad'; end if;
  insert into public.my_throw(member_id) values(m) on conflict(member_id) do nothing;
  select * into x from public.my_throw where member_id=m for update;
  if p?'left' then x.lefty:=coalesce((p->>'left')::boolean,false); end if;
  if p?'nt' then x.nothumb:=coalesce((p->>'nt')::boolean,false); end if;
  if p?'x' then x.px:=(p->>'x')::numeric; end if;
  if p?'y' then x.py:=(p->>'y')::numeric; end if;
  if p?'span' then x.span:=(p->>'span')::numeric; end if;
  if p?'kmh' then x.kmh:=(p->>'kmh')::numeric; end if;
  if p?'rpm' then x.rpm:=(p->>'rpm')::int; end if;
  if p?'rot' then x.rot:=(p->>'rot')::int; end if;
  if p?'tilt' then x.tilt:=(p->>'tilt')::int; end if;
  if p?'yrs' then x.yrs:=(p->>'yrs')::int; end if;
  if p?'lb' then x.lb:=(p->>'lb')::int; end if;
  update public.my_throw set lefty=x.lefty,nothumb=x.nothumb,px=x.px,py=x.py,span=x.span,kmh=x.kmh,rpm=x.rpm,rot=x.rot,tilt=x.tilt,yrs=x.yrs,lb=x.lb,at=now() where member_id=m; end $$;
