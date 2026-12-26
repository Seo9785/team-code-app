-- 초대 링크로 들어온 사람만 가입한다. 링크에 든 값은 private.settings 의 invite 에만 두고, 운영진만 보거나 새로 만든다
-- 값이 맞는지는 club-login 함수가 가입 때 확인한다. 이미 가입한 회원의 로그인은 그대로다
insert into private.settings(k,v) values('invite',replace(gen_random_uuid()::text,'-','')) on conflict(k) do nothing;

-- 운영진이 초대 링크에 넣을 값을 받는다. fresh 면 새로 만들어서 옛 링크로는 더 가입할 수 없게 한다
create function private.invite_link(fresh boolean) returns text language plpgsql security definer set search_path='' as $$
declare t_ text; begin
  if not private.is_op() then raise exception 'forbidden'; end if;
  if fresh then update private.settings set v=replace(gen_random_uuid()::text,'-','') where k='invite' returning v into t_;
  else select s.v into t_ from private.settings s where s.k='invite'; end if;
  if t_ is null then
    insert into private.settings(k,v) values('invite',replace(gen_random_uuid()::text,'-','')) on conflict(k) do update set v=excluded.v returning v into t_;
  end if;
  return t_; end $$;
create function public.invite_link(fresh boolean default false) returns text language sql set search_path='' as $$ select private.invite_link(fresh) $$;

revoke execute on function private.invite_link, public.invite_link from public, anon, authenticated;
grant execute on function private.invite_link, public.invite_link to authenticated;
