-- 회식과 정기전 참가비(fee, pay)를 더한다. 벙과 회식은 회원 누구나 만들고, 만든 사람이 고칠 수 있다
create or replace function private.event_save(e text, p jsonb, rep text[]) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); o boolean:=private.is_op(); d jsonb; k text; mine boolean;
  basic text[]:=array['kind','title','place','date','time','memo','fee'];
  full_ text[]:=basic||array['games','teams','hw','players','ac','tp','minis','paid','card','plan','pay'];
begin
  if jsonb_typeof(p) is distinct from 'object' then raise exception 'bad'; end if;
  select data into d from public.events where id=e for update;
  mine:=coalesce(d->>'by'=m::text and d->>'kind' in ('벙','회식'),false);
  for k in select jsonb_object_keys(p) loop
    if not k=any(case when o or mine then full_ else basic end) then raise exception 'forbidden'; end if; end loop;
  if p?'date' and (p->>'date') !~ '^\d{4}-\d\d-\d\d$' then raise exception 'bad'; end if;
  if p?'kind' and not (p->>'kind')=any(array['정기전','벙','회식']) then raise exception 'bad'; end if;
  if p?'fee' and (p->>'fee')::int not between 0 and 1000000 then raise exception 'bad'; end if;
  if d is null then
    if not p?&array['kind','date'] or (not o and p->>'kind' not in ('벙','회식')) then raise exception 'forbidden'; end if;
    insert into public.events(id,data) values(e, p||jsonb_build_object('by',m,'at',(extract(epoch from now())*1000)::bigint,'rsvp',jsonb_build_object(m::text,'yes')));
  else
    if not o and (not mine or coalesce(p->>'kind','벙') not in ('벙','회식')) then raise exception 'forbidden'; end if;
    if rep is not null then foreach k in array rep loop if k=any(full_) then d:=d-k; end if; end loop; end if;
    update public.events set data=private.merge(d,p), updated_at=now() where id=e;
  end if;
end $$;
create or replace function private.event_del(e text) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  delete from public.events where id=e and (private.is_op() or (data->>'by'=m::text and data->>'kind' in ('벙','회식')));
  if not found then raise exception 'forbidden'; end if; end $$;
create function private.pay_sent(e text, v boolean) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  update public.events set data=private.merge(data,jsonb_build_object('pay',jsonb_build_object(m::text,case when v then 'sent' else '' end))),updated_at=now()
    where id=e and coalesce((data->>'fee')::int,0)>0 and coalesce(data->'pay'->>m::text,'')<>'ok';
  if not found then raise exception 'bad'; end if; end $$;
create function public.pay_sent(e text, v boolean) returns void language sql set search_path='' as $$ select private.pay_sent(e,v) $$;
revoke all on function private.pay_sent, public.pay_sent from public, anon;
grant execute on function private.pay_sent, public.pay_sent to authenticated;
