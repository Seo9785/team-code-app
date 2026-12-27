-- 2026-12-27 벙은 회원이 스스로 참석하기를 누른다. 정기전 참석은 그대로 소모임에서 받고 운영진이 넣는다
-- db/018 에서 막았던 rsvp 함수를 벙에만 쓰도록 바꿔서 다시 연다. 참석을 취소하면 이름을 지운다
create or replace function private.rsvp(e text, v text) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; begin
  if v is null or v not in ('','yes') then raise exception 'bad'; end if;
  select data into d from public.events where id=e for update;
  if d is null or d->>'kind' is distinct from '벙' then raise exception 'forbidden'; end if;
  if d->>'date' < private.today() then raise exception 'closed'; end if;
  update public.events set data=case when v='yes' then private.merge(d,jsonb_build_object('rsvp',jsonb_build_object(m::text,'yes'))) else d #- array['rsvp',m::text] end, updated_at=now() where id=e;
end $$;
revoke execute on function private.rsvp, public.rsvp from public, anon;
grant execute on function private.rsvp, public.rsvp to authenticated;
