-- 2026-12-30 더한 것: 회원이 점수판에서 자기 올커버를 직접 표시한다. 점수와 같은 규칙(본인 것만, 그날과 다음 날까지, 점수를 적은 게임만)
-- 운영진과 벙을 만든 사람은 전처럼 event_save 로 모두 표시한다
create function private.cover_set(e text, g int, v boolean) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; k text:='g'||g; begin
  select data into d from public.events where id=e for update;
  if d is null or coalesce(d->>'kind','') not in ('정기전','벙') or d->'players'?m::text is not true then raise exception 'forbidden'; end if;
  if g is null or v is null or g<0 or g>=(d->>'games')::int then raise exception 'bad'; end if;
  if (d->>'date')::date not between private.today()::date-1 and private.today()::date then raise exception 'closed'; end if;
  if v and coalesce(d->'players'->(m::text)->'s'->>k,'')='' then raise exception 'bad'; end if;
  update public.events set data=private.merge(d,jsonb_build_object('ac',jsonb_build_object(m::text,jsonb_build_object(k,case when v then 1 else 0 end)))),updated_at=now() where id=e; end $$;
create function public.cover_set(e text, g int, v boolean) returns void language sql set search_path='' as $$ select private.cover_set(e,g,v) $$;
revoke all on function private.cover_set, public.cover_set from public, anon;
grant execute on function private.cover_set, public.cover_set to authenticated;
