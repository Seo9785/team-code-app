-- 2027-01-01 바꾼 것: 볼백 한도를 30개에서 50개로 (내 공 사진은 60장 그대로)
create or replace function private.gear_save(id_ uuid, n_ text, lb_ int, note_ text, main_ boolean) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); o uuid; begin
  if id_ is null or coalesce(btrim(n_),'')='' then raise exception 'bad'; end if;
  perform pg_advisory_xact_lock(hashtext('gear'||m::text));
  select member_id into o from public.gear where id=id_;
  if o is not null and o<>m then raise exception 'forbidden'; end if;
  if o is null and (select count(*) from public.gear where member_id=m)>=50 then raise exception 'gear_full'; end if;
  if coalesce(main_,false) then update public.gear set main=false where member_id=m and main and id<>id_; end if;
  insert into public.gear(id,member_id,n,lb,note,main) values(id_,m,btrim(n_),lb_,coalesce(btrim(note_),''),coalesce(main_,false))
    on conflict(id) do update set n=excluded.n, lb=excluded.lb, note=excluded.note, main=excluded.main, off=public.gear.off and not excluded.main; end $$;
