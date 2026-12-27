-- 2026-12-27 더한 것: 운영진이 입금 확인을 누르면 장부에 들어온 돈으로 저절로 적는다. 확인을 취소하면 그 사람 몫만 뺀다
-- 저절로 적는 줄은 걷는 돈(b:번호)이나 정기전(e:번호)마다, 확인한 날마다 한 줄이다
-- who 에 누구 몫이 얼마인지 적어 두어서, 취소하면 그만큼만 빼고 아무도 안 남으면 줄을 지운다
alter table public.ledger add column src text check (src ~ '^[be]:.{1,60}$'), add column who jsonb;
create unique index ledger_src_day on public.ledger(src, day) where src is not null;

create function private.ledger_auto(src_ text, t_ text, mem text, amt_ int, on_ boolean) returns void language plpgsql security definer set search_path='' as $$
declare r record; w jsonb; begin
  -- 같은 사람이 두 번 들어가지 않게 먼저 뺀다
  for r in select id, who from public.ledger where src=src_ and who ? mem for update loop
    w:=r.who - mem;
    if w='{}'::jsonb then delete from public.ledger where id=r.id;
    else update public.ledger set who=w, amt=(select sum(x.value::int) from jsonb_each_text(w) x) where id=r.id; end if;
  end loop;
  if not coalesce(on_,false) or coalesce(amt_,0)<=0 then return; end if;
  insert into public.ledger as l(id,day,io,t,amt,by,src,who)
    values(gen_random_uuid(),(now() at time zone 'Asia/Seoul')::date,'in',coalesce(nullif(left(btrim(coalesce(t_,'')),40),''),'입금 확인'),amt_,private.my_id(),src_,jsonb_build_object(mem,amt_))
    on conflict (src,day) where src is not null do update set who=l.who||excluded.who, amt=(select sum(x.value::int) from jsonb_each_text(l.who||excluded.who) x), t=excluded.t;
end $$;

-- 장부에 적다가 잘못돼도 입금 확인은 그대로 되게 한다 (경고만 남긴다)
create function private.ledger_bill() returns trigger language plpgsql security definer set search_path='' as $$
declare b record; begin
  begin
    select t, amt into b from public.bills where id=new.bill_id;
    perform private.ledger_auto('b:'||new.bill_id, b.t, new.member_id::text, b.amt, new.st='ok');
  exception when others then raise warning 'ledger_bill: %', sqlerrm; end;
  return null; end $$;
create trigger ledger_bill_ins after insert on public.bill_people for each row when (new.st='ok') execute function private.ledger_bill();
create trigger ledger_bill_upd after update of st on public.bill_people for each row when ((old.st='ok')<>(new.st='ok')) execute function private.ledger_bill();

-- 정기전 참가비. 참가비가 0원이거나 정기전이 아니면 적지 않는다. 점수만 바뀔 때는 돌지 않는다
create function private.ledger_event() returns trigger language plpgsql security definer set search_path='' as $$
declare k text; o jsonb; n jsonb; fee int; t_ text; begin
  begin
    o:=case when jsonb_typeof(old.data->'pay')='object' then old.data->'pay' else '{}'::jsonb end;
    n:=case when jsonb_typeof(new.data->'pay')='object' then new.data->'pay' else '{}'::jsonb end;
    fee:=case when new.data->>'kind'='정기전' then coalesce(nullif(new.data->>'fee','')::int,0) else 0 end;
    t_:=left(coalesce(nullif(btrim(new.data->>'title'),''),new.data->>'kind','일정'),26)||' 참가비'||coalesce(' '||to_char((new.data->>'date')::date,'FMMM/FMDD'),'');
    for k in select jsonb_object_keys(o||n) loop
      if (coalesce(o->>k,'')='ok')<>(coalesce(n->>k,'')='ok') then perform private.ledger_auto('e:'||new.id, t_, k, fee, coalesce(n->>k,'')='ok'); end if;
    end loop;
  exception when others then raise warning 'ledger_event: %', sqlerrm; end;
  return null; end $$;
create trigger ledger_event after update on public.events for each row when (old.data->'pay' is distinct from new.data->'pay') execute function private.ledger_event();

-- 저절로 적힌 줄은 금액이 입금 확인을 따라가므로 손으로 고치지 못한다. 지우는 것은 된다 (운영진, db/026 의 lg_del)
create or replace function private.ledger_save(id_ uuid, day_ date, io_ text, t_ text, amt_ int) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  if not private.is_op() then raise exception 'forbidden'; end if;
  if id_ is null or day_ is null or coalesce(btrim(t_),'')='' or amt_ is null then raise exception 'bad'; end if;
  if exists(select 1 from public.ledger where id=id_ and src is not null) then raise exception 'ledger_auto'; end if;
  if not exists(select 1 from public.ledger where id=id_) and (select count(*) from public.ledger)>=3000 then raise exception 'ledger_full'; end if;
  insert into public.ledger(id,day,io,t,amt,by) values(id_,day_,io_,btrim(t_),amt_,m)
    on conflict(id) do update set day=excluded.day, io=excluded.io, t=excluded.t, amt=excluded.amt; end $$;

revoke execute on function private.ledger_auto, private.ledger_bill, private.ledger_event from public, anon, authenticated;
