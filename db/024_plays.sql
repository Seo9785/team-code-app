-- 같이하는 게임(포커, 빙고, 점수 맞히기, 비밀 미션, 짝꿍전, 보스전, 뽑기)과 실전 도구(프레임 기록, 라인 노트)
-- 카드와 뽑기, 미션은 서버가 뽑는다. 숨겨야 하는 것(맞히기 점수, 비밀 미션)은 play_own 에 두고 본인만 읽는다
create table public.plays(
  id text primary key check (id ~ '^[a-z0-9]{4,40}$'),
  event_id text not null references public.events(id) on delete cascade,
  kind text not null check (kind in ('poker','bingo','guess','mission','pair','boss','draw')),
  st text not null default 'open' check (st in ('open','lock','end')),
  data jsonb not null default '{}' check (jsonb_typeof(data)='object' and pg_column_size(data)<40000),
  by uuid references public.members(id) on delete set null,
  at timestamptz not null default now());
create index plays_event on public.plays(event_id);
create index plays_by on public.plays(by);
create table public.play_own(
  play_id text not null references public.plays(id) on delete cascade,
  pid text not null, v int not null, primary key(play_id,pid));
create table public.my_games(
  id uuid primary key, member_id uuid not null references public.members(id) on delete cascade,
  day date not null, place text not null default '' check (char_length(place)<=30),
  r jsonb not null check (jsonb_typeof(r)='array' and jsonb_array_length(r)=10 and pg_column_size(r)<2000),
  score int not null check (score between 0 and 300), at timestamptz not null default now());
create index my_games_member on public.my_games(member_id,day);
create table public.lane_notes(
  id uuid primary key, member_id uuid not null references public.members(id) on delete cascade,
  place text not null check (char_length(btrim(place)) between 1 and 30), ball text not null default '' check (char_length(ball)<=30),
  stand int check (stand between 1 and 39), aim int check (aim between 1 and 39),
  body text not null default '' check (char_length(body)<=200), day date not null, at timestamptz not null default now());
create index lane_notes_member on public.lane_notes(member_id);

alter table public.plays enable row level security;
alter table public.play_own enable row level security;
alter table public.my_games enable row level security;
alter table public.lane_notes enable row level security;
create policy pl_sel on public.plays for select to authenticated using ((select private.my_id()) is not null);
create policy po_sel on public.play_own for select to authenticated using (pid=(select private.my_id())::text);
create policy mg_own on public.my_games for select to authenticated using (member_id=(select private.my_id()));
create policy mg_del on public.my_games for delete to authenticated using (member_id=(select private.my_id()));
create policy ln_sel on public.lane_notes for select to authenticated using ((select private.my_id()) is not null);
create policy ln_del on public.lane_notes for delete to authenticated using (member_id=(select private.my_id()) or (select private.is_op()));
revoke all on public.plays, public.play_own, public.my_games, public.lane_notes from anon, authenticated;
grant select on public.plays, public.play_own to authenticated;
grant select, delete on public.my_games, public.lane_notes to authenticated;
grant all on public.plays, public.play_own, public.my_games, public.lane_notes to service_role;
alter publication supabase_realtime add table public.plays, public.lane_notes;

-- 게임을 열고 끝내는 사람은 운영진이나 그 벙을 만든 사람이다
create function private.is_host(d jsonb) returns boolean language sql stable security definer set search_path='' as
$$ select private.is_op() or coalesce(d->>'kind'='벙' and d->>'by'=private.my_id()::text,false) $$;

create function private.play_new(e text, id_ text, kind_ text, o jsonb) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); d jsonb; q jsonb:='{}'; g int; n int; k text; w jsonb; b int[]; begin
  select data into d from public.events where id=e for update;
  if d is null or jsonb_typeof(d->'players') is distinct from 'object' then raise exception 'bad'; end if;
  if not private.is_host(d) then raise exception 'forbidden'; end if;
  if (select count(*) from public.plays where event_id=e)>=30 then raise exception 'play_full'; end if;
  if jsonb_typeof(o) is distinct from 'object' then raise exception 'bad'; end if;
  if kind_ in ('poker','bingo','guess') or kind_='pair' and coalesce(o->>'g','')<>'all' then
    if coalesce(o->>'g','')!~'^[0-9]$' or (o->>'g')::int>=(d->>'games')::int then raise exception 'bad'; end if;
    g:=(o->>'g')::int; q:=jsonb_build_object('g',g); end if;
  if kind_='poker' then q:=q||jsonb_build_object('sp',coalesce(o->>'sp','')='1','hands','{}'::jsonb,'at','{}'::jsonb);
  elsif kind_='bingo' then
    n:=coalesce((d->>'teams')::int,0); if n<2 or coalesce(o->>'lines','')!~'^[123]$' then raise exception 'bad'; end if;
    -- 팀마다 같은 미션 아홉 개를 자리만 바꿔 받는다
    select array_agg(x) into b from (select x from generate_series(0,27) x order by random() limit 9) y;
    select jsonb_object_agg(t::text,(select jsonb_agg(x order by random()) from unnest(b) x where t>=0)) into w from generate_series(0,n-1) t;
    q:=q||jsonb_build_object('lines',(o->>'lines')::int,'b',w,'m','{}'::jsonb,'win','{}'::jsonb);
  elsif kind_='guess' then q:=q||'{"in":{}}';
  elsif kind_='mission' then q:='{"ok":{}}';
  elsif kind_='boss' then if coalesce(o->>'lv','')!~'^(97|100|103)$' then raise exception 'bad'; end if; q:=jsonb_build_object('lv',(o->>'lv')::int);
  elsif kind_='pair' then
    if o->>'g'='all' then q:='{"g":"all"}'; end if;
    if jsonb_typeof(o->'p') is distinct from 'array' or jsonb_array_length(o->'p')<2 or exists(select 1 from jsonb_array_elements(o->'p') x where jsonb_typeof(x)<>'array') then raise exception 'bad'; end if;
    if exists(select 1 from jsonb_array_elements(o->'p') x where jsonb_array_length(x) not between 2 and 3)
      or (select count(*)<>count(distinct y) or bool_or(not d->'players'?y) from jsonb_array_elements(o->'p') x, jsonb_array_elements_text(x) y) then raise exception 'bad'; end if;
    q:=q||jsonb_build_object('p',o->'p');
  elsif kind_='draw' then
    if jsonb_typeof(o->'from') is distinct from 'array' or coalesce(o->>'n','')!~'^[0-9]{1,2}$' or char_length(coalesce(o->>'t','')) not between 1 and 30 then raise exception 'bad'; end if;
    n:=(o->>'n')::int; if n<1 or n>=(select count(distinct x) from jsonb_array_elements_text(o->'from') x) or exists(select 1 from jsonb_array_elements_text(o->'from') x where not d->'players'?x) then raise exception 'bad'; end if;
    q:=jsonb_build_object('t',o->>'t','n',n,'of',(select count(distinct x) from jsonb_array_elements_text(o->'from') x),
      'out',(select jsonb_agg(x) from (select x from (select distinct x from jsonb_array_elements_text(o->'from') x) z order by gen_random_uuid() limit n) y));
  else raise exception 'bad'; end if;
  insert into public.plays(id,event_id,kind,st,data,by) values(id_,e,kind_,case when kind_='draw' then 'end' else 'open' end,q,m);
  if kind_='mission' then
    -- 미션 24개를 섞어 회원에게 한 장씩. 게스트는 앱에서 볼 수 없어서 뺀다
    insert into public.play_own(play_id,pid,v) select id_,p.k,mi.v from
      (select x.key k,row_number() over(order by random()) r from jsonb_each(d->'players') x join public.members mm on mm.id::text=x.key and mm.status='ok') p
      join (select x v,row_number() over(order by random()) r from generate_series(0,23) x) mi on (p.r-1)%24=mi.r-1;
    if not found then raise exception 'bad'; end if;
    update public.plays set data=data||jsonb_build_object('n',(select count(*) from public.play_own where play_id=id_)) where id=id_; end if;
  if d->>'date'=private.today() and kind_ in ('poker','bingo','guess','mission') then
    perform private.push((select array_agg(x.id) from public.members x where x.status='ok' and x.id<>m and d->'players'?x.id::text),
      case kind_ when 'poker' then '스트라이크 포커를 시작했어요' when 'bingo' then '팀 빙고를 시작했어요' when 'guess' then (g+1)||'게임 내 점수를 맞혀 보세요' else '비밀 미션이 도착했어요' end,
      case kind_ when 'guess' then '게임이 시작되기 전에 앱에서 적어 주세요.' else '앱의 일정에서 확인해 주세요.' end,'./#play='||e); end if;
end $$;

create function private.play_act(id_ text, act text, who text, v text) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); p public.plays; d jsonb; q jsonb; h boolean; w text:=coalesce(who,m::text); t text; c int; n int; ln int; b boolean[]; k jsonb; begin
  select * into p from public.plays where id=id_;
  if p.id is null then raise exception 'bad'; end if;
  select data into d from public.events where id=p.event_id; h:=private.is_host(d);
  select * into p from public.plays where id=id_ for update; if p.id is null then raise exception 'bad'; end if; q:=p.data;
  if act='del' then if not h then raise exception 'forbidden'; end if; delete from public.plays where id=id_; return; end if;
  if act='end' then if not h then raise exception 'forbidden'; end if;
    if p.kind='mission' then q:=q||jsonb_build_object('v',(select coalesce(jsonb_object_agg(pid,o.v),'{}') from public.play_own o where play_id=id_)); end if;
    if p.kind='guess' and p.st='open' then raise exception 'bad'; end if;
    update public.plays set st='end',data=q where id=id_; return; end if;
  if p.st<>'open' then raise exception 'play_closed'; end if;
  if act='lock' then if not h then raise exception 'forbidden'; end if;
    if p.kind<>'guess' or q->'in'='{}'::jsonb then raise exception 'bad'; end if;
    update public.plays set st='lock',data=q||jsonb_build_object('v',(select jsonb_object_agg(pid,o.v) from public.play_own o where play_id=id_)) where id=id_; return; end if;
  if w<>m::text and not h then raise exception 'forbidden'; end if;
  if not coalesce(d->'players'?w,false) and not (h and p.kind='bingo') then raise exception 'not_player'; end if;
  if p.kind='poker' and act in ('strike','spare') then
    if act='spare' and not (q->>'sp')::boolean then raise exception 'bad'; end if;
    k:=coalesce(q->'hands'->w,'[]'); select count(*) into c from jsonb_array_elements(k) x, jsonb_array_elements(x) y;
    if c>=7 then raise exception 'hand_full'; end if;
    if w=m::text and coalesce((q->'at'->>w)::numeric,0)>extract(epoch from clock_timestamp())-8 then raise exception 'wait_card'; end if;
    n:=least(case act when 'strike' then 2 else 1 end,7-c);
    k:=k||jsonb_build_array((select jsonb_agg(x) from (select x from generate_series(0,51) x where not exists(select 1 from jsonb_array_elements(k) y where y@>to_jsonb(x)) order by gen_random_uuid() limit n) z));
    q:=jsonb_set(jsonb_set(q,array['hands',w],k),array['at',w],to_jsonb(floor(extract(epoch from clock_timestamp()))));
  elsif p.kind='poker' and act='undo' then
    -- 마음에 안 드는 카드를 물리고 다시 뽑을 수 없게, 잘못 받은 카드는 연 사람만 뺀다
    if not h then raise exception 'forbidden'; end if;
    if jsonb_array_length(coalesce(q->'hands'->w,'[]'))=0 then raise exception 'bad'; end if;
    q:=jsonb_set(q,array['hands',w],(q->'hands'->w)-(-1));
  elsif p.kind='bingo' and act='mark' then
    t:=coalesce(v,''); if t!~'^[0-5]-[0-8]$' then raise exception 'bad'; end if; c:=substr(t,3)::int; t:=substr(t,1,1);
    if not q->'b'?t then raise exception 'bad'; end if;
    if not h and coalesce(d#>>array['players',w,'t','g'||(q->>'g')],d#>>array['players',w,'team']) is distinct from t then raise exception 'forbidden'; end if;
    k:=coalesce(q->'m'->t,'[]'); if k@>to_jsonb(c) then select coalesce(jsonb_agg(x),'[]') into k from jsonb_array_elements(k) x where x<>to_jsonb(c); else k:=k||to_jsonb(c); end if;
    q:=jsonb_set(q,array['m',t],k);
    select array_agg(k@>to_jsonb(x) order by x) into b from generate_series(0,8) x;
    ln:=(b[1] and b[2] and b[3])::int+(b[4] and b[5] and b[6])::int+(b[7] and b[8] and b[9])::int+(b[1] and b[4] and b[7])::int+(b[2] and b[5] and b[8])::int+(b[3] and b[6] and b[9])::int+(b[1] and b[5] and b[9])::int+(b[3] and b[5] and b[7])::int;
    if ln<(q->>'lines')::int then q:=q#-array['win',t]; elsif not q->'win'?t then
      q:=jsonb_set(q,array['win',t],to_jsonb(1+coalesce((select max(x.value::int) from jsonb_each_text(q->'win') x),0))); end if;
  elsif p.kind='guess' and act='guess' then
    if coalesce(v,'')!~'^[0-9]{1,3}$' or v::int>300 then raise exception 'bad'; end if;
    if coalesce(d#>>array['players',w,'s','g'||(q->>'g')],'')<>'' then raise exception 'late_guess'; end if;
    insert into public.play_own as o(play_id,pid,v) values(id_,w,play_act.v::int) on conflict(play_id,pid) do update set v=excluded.v;
    q:=jsonb_set(q,array['in',w],'1');
  elsif p.kind='mission' and act='say' then
    if coalesce(v,'?') not in ('','ok','x') then raise exception 'bad'; end if;
    if not exists(select 1 from public.play_own where play_id=id_ and pid=w) then raise exception 'not_player'; end if;
    q:=case when v='' then q#-array['ok',w] else jsonb_set(q,array['ok',w],to_jsonb(v)) end;
  else raise exception 'bad'; end if;
  update public.plays set data=q where id=id_; end $$;

create function private.my_game_save(id_ uuid, day_ date, place_ text, r_ jsonb, score_ int) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  if (select count(*) from public.my_games where member_id=m)>=1000 then raise exception 'log_full'; end if;
  -- 프레임마다 던진 뒤 남은 핀(0에서 1023)을 한 개에서 세 개까지만 받는다
  if jsonb_typeof(r_) is distinct from 'array' or exists(select 1 from jsonb_array_elements(r_) x where jsonb_typeof(x)<>'array') then raise exception 'bad'; end if;
  if exists(select 1 from jsonb_array_elements(r_) x where jsonb_array_length(x) not between 1 and 3) or exists(select 1 from jsonb_array_elements(r_) x, jsonb_array_elements(x) y where y::text!~'^[0-9]{1,4}$' or y::text::int>1023) then raise exception 'bad'; end if;
  insert into public.my_games(id,member_id,day,place,r,score) values(id_,m,day_,left(coalesce(btrim(place_),''),30),r_,score_) on conflict(id) do nothing; end $$;
create function private.lane_save(id_ uuid, place_ text, ball_ text, stand_ int, aim_ int, body_ text) returns void language plpgsql security definer set search_path='' as $$
declare m uuid:=private.guard(); begin
  if (select count(*) from public.lane_notes where member_id=m)>=200 then raise exception 'note_full'; end if;
  insert into public.lane_notes(id,member_id,place,ball,stand,aim,body,day) values(id_,m,btrim(place_),coalesce(btrim(ball_),''),stand_,aim_,coalesce(btrim(body_),''),private.today()::date) on conflict(id) do nothing; end $$;

create function public.play_new(e text, id text, kind text, o jsonb default '{}') returns void language sql set search_path='' as $$ select private.play_new(e,id,kind,o) $$;
create function public.play_act(id text, act text, who text default null, v text default null) returns void language sql set search_path='' as $$ select private.play_act(id,act,who,v) $$;
create function public.my_game_save(id uuid, day date, place text, r jsonb, score int) returns void language sql set search_path='' as $$ select private.my_game_save(id,day,place,r,score) $$;
create function public.lane_save(id uuid, place text, ball text, stand int, aim int, body text) returns void language sql set search_path='' as $$ select private.lane_save(id,place,ball,stand,aim,body) $$;
revoke execute on function private.is_host, private.play_new, private.play_act, private.my_game_save, private.lane_save, public.play_new, public.play_act, public.my_game_save, public.lane_save from public, anon, authenticated;
grant execute on function private.play_new, private.play_act, private.my_game_save, private.lane_save, public.play_new, public.play_act, public.my_game_save, public.lane_save to authenticated;
