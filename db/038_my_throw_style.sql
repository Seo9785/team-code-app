-- 2027-01-02 더한 것: 내 투구에 투구 스타일(스트로커, 트위너, 크랭커, 아대, 덤리스, 투핸드). 엄지 구멍이 있는지는 앱이 스타일을 보고 nothumb 에 함께 적는다.
-- 옛 화면은 nt 만 보내므로 그때는 스타일을 비운다 (엄지를 안 쓰면 앱이 덤리스로 보여 준다)
alter table public.my_throw add column style text check (style in ('stroker','tweener','cranker','brace','thumbless','twohand'));

create or replace function private.my_throw_save(p jsonb) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); x public.my_throw; begin
  if jsonb_typeof(p) is distinct from 'object' then raise exception 'bad'; end if;
  insert into public.my_throw(member_id) values(m) on conflict(member_id) do nothing;
  select * into x from public.my_throw where member_id=m for update;
  if p?'left' then x.lefty:=coalesce((p->>'left')::boolean,false); end if;
  if p?'nt' then x.nothumb:=coalesce((p->>'nt')::boolean,false); x.style:=null; end if;
  if p?'st' then x.style:=p->>'st'; end if;
  if p?'x' then x.px:=(p->>'x')::numeric; end if;
  if p?'y' then x.py:=(p->>'y')::numeric; end if;
  if p?'span' then x.span:=(p->>'span')::numeric; end if;
  if p?'kmh' then x.kmh:=(p->>'kmh')::numeric; end if;
  if p?'rpm' then x.rpm:=(p->>'rpm')::int; end if;
  if p?'rot' then x.rot:=(p->>'rot')::int; end if;
  if p?'tilt' then x.tilt:=(p->>'tilt')::int; end if;
  if p?'yrs' then x.yrs:=(p->>'yrs')::int; end if;
  if p?'lb' then x.lb:=(p->>'lb')::int; end if;
  update public.my_throw set lefty=x.lefty,nothumb=x.nothumb,style=x.style,px=x.px,py=x.py,span=x.span,kmh=x.kmh,rpm=x.rpm,rot=x.rot,tilt=x.tilt,yrs=x.yrs,lb=x.lb,at=now() where member_id=m; end $$;
