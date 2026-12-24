-- 가입하면 운영진 승인 없이 바로 쓴다. 운영진은 알림과 "새로 가입한 회원" 목록으로 알고, 모르는 사람은 내보낸다
-- 명단에 있던 이름을 다른 연락처로 쓰거나 운영진 이름을 쓰면 전처럼 운영진 확인을 기다린다 (club-login 함수가 정한다)
alter table public.members add column joined timestamptz;
create or replace function private.on_wait() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.uid is not null and (tg_op='INSERT' or old.uid is null) then
    if new.status='wait' then
      perform private.push((select array_agg(id) from public.members where op and status='ok'),'가입 확인이 필요해요',new.n||'님이 운영진 확인을 기다려요. 메뉴에서 확인해 주세요.','./#club');
    else
      perform private.push((select array_agg(id) from public.members where op and status='ok' and id<>new.id),'새 회원이 가입했어요',new.n||'님이 가입했어요. 모르는 사람이면 메뉴에서 내보내 주세요.','./#club');
    end if;
  end if; return null;
exception when others then raise warning 'push: %', sqlerrm; return null; end $$;
