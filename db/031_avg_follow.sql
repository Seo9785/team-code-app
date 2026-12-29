-- 2026-12-30 더한 것: 회원 에버를 고치면, 오늘이나 앞으로의 일정 가운데 아직 아무도 점수를 안 적은 점수판의 에버도 따라 바꾼다
-- 이미 친 점수로 에버가 계산되는 회원(정기전이나 승인된 벙에 점수가 있음)은 적은 에버를 쓰지 않으므로 그대로 둔다
create function private.avg_follow() returns trigger language plpgsql security definer set search_path='' as $$
declare i text:=new.id::text; begin
  if exists(select 1 from public.events e, jsonb_each_text(case when jsonb_typeof(e.data->'players'->i->'s')='object' then e.data->'players'->i->'s' else '{}' end) s
    where (e.data->>'kind'='정기전' or e.data->>'kind'='벙' and e.data->>'ever'='ok') and s.value<>'') then return null; end if;
  update public.events e set data=jsonb_set(e.data,array['players',i,'a'],to_jsonb(coalesce(new.a,0))),updated_at=now()
    where e.data->'players'?i and e.data->>'date'>=private.today()
      and not exists(select 1 from jsonb_each(e.data->'players') p, jsonb_each_text(case when jsonb_typeof(p.value->'s')='object' then p.value->'s' else '{}' end) s where s.value<>'');
  return null; end $$;
revoke all on function private.avg_follow from public, anon, authenticated;
create trigger avg_follow after update of a on public.members for each row when (old.a is distinct from new.a) execute function private.avg_follow();
