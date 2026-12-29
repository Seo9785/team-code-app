-- 2026-12-29 더한 것: 사이드와 토너먼트를 만들거나 시작한 뒤에도 핸디(없이, 기본, 티어 핸디 표)를 바꾼다
-- 만든 사람(정기전은 운영진만)이나 운영진만. 점수, 참가자, 뽑은 번호는 건드리지 않는다
create function private.side_hc(e text, s text, h jsonb) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; x jsonb; begin
  select data into d from public.events where id=e for update;
  x:=d->'sides'->s;
  if x is null or coalesce((x->>'off')::boolean,false) then raise exception 'bad'; end if;
  if not (private.is_op() or (x->>'by'=m::text and d->>'kind'<>'정기전')) then raise exception 'forbidden'; end if;
  if h is null or not (case jsonb_typeof(h) when 'boolean' then true
      when 'array' then jsonb_array_length(h)=10 and not exists(select 1 from jsonb_array_elements(h) v where v::text !~ '^\d{1,3}$')
      else false end) then raise exception 'bad'; end if;
  update public.events set data=jsonb_set(data,array['sides',s,'hc'],h),updated_at=now() where id=e; end $$;
create function public.side_hc(e text, s text, h jsonb) returns void language sql set search_path='' as $$ select private.side_hc(e,s,h) $$;
revoke all on function private.side_hc, public.side_hc from public, anon;
grant execute on function private.side_hc, public.side_hc to authenticated;
