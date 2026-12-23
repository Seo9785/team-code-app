\set ON_ERROR_STOP 1
set client_min_messages=notice;
create schema t; grant usage on schema t to public;
-- u: member alias, q: sql, want: 'ok' / error fragment / 'n=<value>'
create function t.c(label text, u text, q text, want text) returns void language plpgsql as $$
declare r text; s text; begin
  s:=case u when 'anon' then '' when 'svc' then '' else (select id::text from auth.users where id=('00000000-0000-0000-0000-0000000000'||u)::uuid) end;
  perform set_config('request.jwt.claim.sub',s,false);
  begin
    execute 'set local role '||case u when 'anon' then 'anon' when 'svc' then 'service_role' else 'authenticated' end;
    if want like 'n=%' then execute q into r; r:='n='||coalesce(r,'null'); else execute q; r:='ok'; end if;
  exception when others then r:=sqlerrm; end;
  reset role;
  if (want in ('ok') or want like 'n=%') and r=want or want not in ('ok') and want not like 'n=%' and r like '%'||want||'%' then raise notice 'PASS %',label;
  else raise notice 'FAIL % : got [%] want [%]',label,r,want; end if; end $$;
insert into auth.users select ('00000000-0000-0000-0000-0000000000'||x)::uuid from unnest(array['01','02','03','04','05']) x;
insert into public.members(id,uid,n,a,op,status) select ('10000000-0000-0000-0000-0000000000'||x)::uuid,('00000000-0000-0000-0000-0000000000'||x)::uuid,nm,150,x='01',case x when '04' then 'wait' else 'ok' end
 from (values('01','운영'),('02','가'),('03','나'),('04','대기')) v(x,nm);
\set m1 '10000000-0000-0000-0000-000000000001'
\set m2 '10000000-0000-0000-0000-000000000002'
\set m3 '10000000-0000-0000-0000-000000000003'
select t.c('anon members','anon','select count(*) from members','permission denied'),t.c('anon events','anon','select count(*) from events','permission denied'),
 t.c('anon rpc','anon',$q$select rsvp('aaaa','yes')$q$,'permission denied'),t.c('anon secret','anon',$q$select svc_setting('owner')$q$,'permission denied'),
 t.c('stranger sees 0','05','select count(*) from members','n=0'),t.c('stranger club','05','select count(*) from club','n=0'),t.c('stranger rpc','05',$q$select event_save('aaaa','{"kind":"벙","date":"2099-01-01"}')$q$,'not_member'),
 t.c('wait sees self','04','select count(*) from members','n=1'),t.c('wait club','04','select count(*) from club','n=0'),t.c('wait rpc','04','select avg_set(200)','not_member'),
 t.c('member secret','02',$q$select svc_setting('owner')$q$,'permission denied'),t.c('member settings','02','select * from private.settings','permission denied'),t.c('svc secret','svc',$q$select count(svc_setting('owner'))$q$,'n=1'),
 t.c('member sees roster','02','select count(*) from members','n=3'),t.c('op sees waiters','01','select count(*) from members','n=4');
select t.c('member self promote','02','with x as (update members set op=true returning 1) select count(*) from x','n=0'),
 t.c('member insert member','02',$q$insert into members(n) values('x')$q$,'row-level security'),t.c('member del','02','with x as (delete from members returning 1) select count(*) from x','n=0'),
 t.c('member club write','02',$q$with x as (update club set bank='x' returning 1) select count(*) from x$q$,'n=0'),t.c('op club write','01',$q$with x as (update club set bank='x' returning 1) select count(*) from x$q$,'n=1'),
 t.c('op uid change','01','update members set uid=null','permission denied'),t.c('avg self','02','select avg_set(181)','ok'),t.c('avg range','02','select avg_set(301)','check constraint'),
 t.c('op approve','01',$q$with x as (update members set status='ok' where n='대기' returning 1) select count(*) from x$q$,'n=1'),
 t.c('last op demote','01',$q$update members set op=false where n='운영'$q$,'last_op'),t.c('last op delete','01',$q$delete from members where n='운영'$q$,'last_op'),
 t.c('op adds member','01',$q$insert into members(n,a) values('새회원',160)$q$,'ok'),t.c('op deletes member','01',$q$delete from members where n='새회원'$q$,'ok');
select t.c('member makes 정기전','02',$q$select event_save('evt1','{"kind":"정기전","date":"2099-01-01"}')$q$,'forbidden'),
 t.c('op makes 정기전','01',$q$select event_save('evt1','{"kind":"정기전","date":"2099-01-01","games":3,"teams":2}')$q$,'ok'),
 t.c('member scores','02',$q$select event_save('evt1','{"players":{"x":{"s":{"g0":300}}}}')$q$,'forbidden'),
 t.c('member title','02',$q$select event_save('evt1','{"title":"x"}')$q$,'forbidden'),t.c('member direct update','02',$q$update events set data='{}'$q$,'permission denied'),t.c('member del event','02',$q$select event_del('evt1')$q$,'forbidden'),
 t.c('rsvp','02',$q$select rsvp('evt1','yes')$q$,'ok'),t.c('rsvp bad','02',$q$select rsvp('evt1','zz')$q$,'bad'),
 t.c('rsvp stored','03',format($q$select data->'rsvp'->>'%s' from events$q$,:'m2'),'n=yes'),
 t.c('벙','02',$q$select event_save('bung','{"kind":"벙","date":"2099-01-01"}')$q$,'ok'),t.c('other edits 벙','03',$q$select event_save('bung','{"title":"x"}')$q$,'forbidden'),t.c('owner edits 벙','02',$q$select event_save('bung','{"title":"x"}')$q$,'ok'),t.c('벙 to 정기전','02',$q$select event_save('bung','{"kind":"정기전"}')$q$,'forbidden'),
 t.c('past','01',$q$select event_save('past','{"kind":"정기전","date":"2020-01-01"}')$q$,'ok'),t.c('past rsvp','02',$q$select rsvp('past','yes')$q$,'closed');
select t.c('players','01',format($q$select event_save('evt1','{"players":{"%s":{"team":0},"%s":{"team":1},"%s":{"team":0}}}')$q$,:'m1',:'m2',:'m3'),'ok'),
 t.c('scores merge a','01',format($q$select event_save('evt1','{"players":{"%s":{"s":{"g0":200}}}}')$q$,:'m2'),'ok'),t.c('scores merge b','01',format($q$select event_save('evt1','{"players":{"%s":{"s":{"g1":210}}}}')$q$,:'m2'),'ok'),
 t.c('merged','02',format($q$select data->'players'->'%s'->'s' from events where id='evt1'$q$,:'m2'),'n={"g0": 200, "g1": 210}'),
 t.c('member deal','02',$q$select card_deal('evt1')$q$,'forbidden'),t.c('op deal','01',$q$select card_deal('evt1')$q$,'ok'),
 t.c('own cards only','02','select count(*)||min(team)::text||max(team) from decks','n=511'),t.c('op cards','01','select count(*) from decks','n=10'),t.c('stranger cards','05','select count(*) from decks','n=0'),t.c('deck write','02',$q$update decks set st='out'$q$,'permission denied');
update public.decks set c=case when idx=0 then '반대손' else '방패' end;
select t.c('attack no target','02',$q$select card_use('evt1',0,0,3)$q$,'bad'),t.c('attack own','02',format($q$select card_use('evt1',0,0,3,'%s')$q$,:'m2'),'bad'),t.c('attack','02',format($q$select card_use('evt1',0,0,3,'%s')$q$,:'m3'),'ok'),
 t.c('one per frame','02',$q$select card_use('evt1',1,0,3)$q$,'one_card'),t.c('bad frame','02',$q$select card_use('evt1',1,0,5)$q$,'bad'),t.c('other cannot see','03','select count(*) from decks where team=1','n=0'),
 t.c('member show','03',$q$select card_show('evt1',1,0)$q$,'forbidden'),t.c('back','02',$q$select card_back('evt1',0)$q$,'ok'),t.c('reuse','02',format($q$select card_use('evt1',0,0,3,'%s')$q$,:'m3'),'ok'),t.c('show','01',$q$select card_show('evt1',1,0)$q$,'ok'),t.c('now visible','03','select count(*) from decks where team=1','n=1'),t.c('no back after show','02',$q$select card_back('evt1',0)$q$,'bad');
select t.c('bung players','02',format($q$select event_save('bung','{"players":{"%s":{},"%s":{},"%s":{}}}')$q$,:'m1',:'m2',:'m3'),'ok'),t.c('member 정기전 side','02',format($q$select side_add('evt1','side1','{"n":"a","amt":5000,"g":"g0","d":"w1","p":{"%s":1}}')$q$,:'m2'),'forbidden');
select t.c('side','02',format($q$select side_add('bung','side1','{"n":"a","amt":5000,"g":"g0","d":"w1","p":{"%s":1,"%s":1}}')$q$,:'m2',:'m3'),'ok'),t.c('side null d','02',format($q$select side_add('bung','side2','{"n":"a","amt":5000,"p":{"%s":1}}')$q$,:'m2'),'bad'),t.c('side nonplayer','02',$q$select side_add('bung','side3','{"amt":5000,"d":"w1","p":{"zz":1}}')$q$,'bad'),
 t.c('side off other','03',$q$select side_off('bung','side1')$q$,'forbidden'),t.c('side off own','02',$q$select side_off('bung','side1')$q$,'ok'),
 t.c('paid own','02',format($q$select paid_set('evt1','%s','%s',5000)$q$,:'m2',:'m3'),'ok'),t.c('paid others','02',format($q$select paid_set('evt1','%s','%s',5000)$q$,:'m1',:'m3'),'forbidden');
select t.c('br add','01',$q$select side_add('evt1','brik','{"n":"b","amt":2000,"g":0,"d":"auto","t":"br","p":{}}')$q$,'ok'),t.c('br join','02',format($q$select side_act('evt1','brik','join','%s')$q$,:'m2'),'ok'),
 t.c('join for other','02',format($q$select side_act('evt1','brik','join','%s')$q$,:'m3'),'forbidden'),t.c('member confirms fee','02',format($q$select side_act('evt1','brik','fee','%s')$q$,:'m2'),'forbidden'),t.c('member starts','02',$q$select side_act('evt1','brik','start')$q$,'forbidden'),
 t.c('fee 2','01',format($q$select side_act('evt1','brik','fee','%s')$q$,:'m2'),'ok'),t.c('start alone','01',$q$select side_act('evt1','brik','start')$q$,'bad'),t.c('paid leaves','02',format($q$select side_act('evt1','brik','leave','%s')$q$,:'m2'),'side_paid'),
 t.c('unpaid join','03',format($q$select side_act('evt1','brik','join','%s')$q$,:'m3'),'ok'),t.c('fee 1','01',format($q$select side_act('evt1','brik','fee','%s')$q$,:'m1'),'ok'),t.c('start','01',$q$select side_act('evt1','brik','start')$q$,'ok'),
 t.c('only paid drawn','02',$q$select jsonb_array_length(data->'sides'->'brik'->'draw') from events where id='evt1'$q$,'n=2'),t.c('late join','03',format($q$select side_act('evt1','brik','leave','%s')$q$,:'m3'),'side_closed'),
 t.c('pay no fee','02',$q$select pay_sent('evt1',true)$q$,'bad'),t.c('set fee','01',$q$select event_save('evt1','{"fee":15000}')$q$,'ok'),t.c('pay sent','02',$q$select pay_sent('evt1',true)$q$,'ok'),t.c('self confirm','02',format($q$select event_save('evt1','{"pay":{"%s":"ok"}}')$q$,:'m2'),'forbidden'),
 t.c('op confirm','01',format($q$select event_save('evt1','{"pay":{"%s":"ok"}}')$q$,:'m2'),'ok'),t.c('pay after ok','02',$q$select pay_sent('evt1',false)$q$,'bad'),t.c('stranger pay','05',$q$select pay_sent('evt1',true)$q$,'not_member'),t.c('member 회식','03',$q$select event_save('meal','{"kind":"회식","date":"2099-01-01"}')$q$,'ok'),t.c('other del 회식','02',$q$select event_del('meal')$q$,'forbidden');
select t.c('op tier table','01',$q$with x as (update club set th='[55,45,35,25,20,15,10,5,0,7]' returning 1) select count(*) from x$q$,'n=1'),t.c('member tier table','02',$q$with x as (update club set th=null returning 1) select count(*) from x$q$,'n=0'),t.c('bad tier table','01',$q$update club set th='[1]'$q$,'check constraint'),t.c('bad tier type','01',$q$update club set th='{}'$q$,'check constraint'),
 t.c('per game side','01',$q$select side_add('evt1','each','{"t":"fee","n":"게임당","amt":1000,"g":{"n":3},"hc":[55,45,35,25,20,15,10,5,0,7],"d":"auto","p":{}}')$q$,'ok'),t.c('per game kept','01',$q$select (data->'sides'->'each'->'g'->>'n')::int+jsonb_array_length(data->'sides'->'each'->'hc') from events where id='evt1'$q$,'n=13');
-- 회원 정보: 본인과 운영진만
insert into public.member_info values(:'m1','01011112222','1990-01-01'),(:'m3','01033334444','1991-01-01');
select t.c('info op','01','select count(*) from member_info','n=2'),t.c('info own only','03','select count(*) from member_info','n=1'),t.c('info none','02','select count(*) from member_info','n=0'),t.c('info wait','04','select count(*) from member_info','n=0'),t.c('info anon','anon','select count(*) from member_info','permission denied'),
 t.c('info own write','02',format($q$insert into member_info values('%s','01055556666','1992-02-29')$q$,:'m2'),'ok'),t.c('info other write','02',format($q$with x as (update member_info set phone='' where member_id='%s' returning 1) select count(*) from x$q$,:'m3'),'n=0'),
 t.c('info steal row','02',format($q$update member_info set member_id='%s'$q$,'10000000-0000-0000-0000-000000000004'),'row-level security'),t.c('info bad phone','02',$q$update member_info set phone='123'$q$,'check constraint'),t.c('info bad birth','02',$q$update member_info set birth='1800-01-01'$q$,'check constraint'),t.c('info op write','01',format($q$with x as (update member_info set phone='01099998888' where member_id='%s' returning 1) select count(*) from x$q$,:'m3'),'n=1');
-- 게스트 초대
create table t.g(k text,v text);grant all on t.g to public;
select t.c('link member','02',$q$select guest_link('evt1')$q$,'forbidden'),t.c('link anon','anon',$q$select guest_link('evt1')$q$,'permission denied'),t.c('link op','01',$q$insert into t.g select 'tok',guest_link('evt1')$q$,'ok'),t.c('link same','01',$q$select (guest_link('evt1')=(select v from t.g where k='tok'))::int$q$,'n=1'),
 t.c('guest wrong link','anon',$q$select guest_join('00','손',150,false)$q$,'guest_link'),t.c('guest peek','anon',$q$select (guest_peek((select v from t.g where k='tok')) ? 'memo')::int$q$,'n=0'),t.c('guest join','anon',$q$insert into t.g select 'sec',guest_join((select v from t.g where k='tok'),'손님하나',150,true)$q$,'ok'),
 t.c('guest same name','anon',$q$select guest_join((select v from t.g where k='tok'),'손님하나',150,true)$q$,'guest_name'),t.c('guest bad avg','anon',$q$select guest_join((select v from t.g where k='tok'),'둘',900,true)$q$,'guest_input'),t.c('guest stored','02',$q$select count(*) from events,jsonb_each(data->'guests') v where id='evt1' and v.value->>'n'='손님하나'$q$,'n=1'),
 t.c('guest tables','anon','select count(*) from events','permission denied'),t.c('guest private','anon','select count(*) from private.guests','permission denied'),t.c('guest private 2','01','select count(*) from private.guests','permission denied'),
 t.c('guest view','anon',$q$select ((guest_view((select v from t.g where k='sec'))->'data') ?| array['pay','minis'])::int$q$,'n=0'),t.c('guest view wrong','anon',$q$select guest_view('x')$q$,'guest_gone'),t.c('guest view null','anon',$q$select guest_view(null)$q$,'guest_gone'),
 t.c('guest side not player','anon',$q$select guest_side((select v from t.g where k='sec'),'each','join')$q$,'not_player');
update public.events set data=private.merge(data,jsonb_build_object('players',jsonb_build_object((select id from private.guests limit 1),'{"n":"손","s":{}}'::jsonb))) where id='evt1';
select t.c('guest side join','anon',$q$select guest_side((select v from t.g where k='sec'),'each','join')$q$,'ok'),t.c('guest not paid','01',$q$select count(*) from events,jsonb_object_keys(data->'sides'->'each'->'fee') where id='evt1'$q$,'n=0'),t.c('guest side start','anon',$q$select guest_side((select v from t.g where k='sec'),'each','start')$q$,'bad'),
 t.c('op takes cash','01',$q$select side_act('evt1','each','fee',(select k from events,jsonb_object_keys(data->'guests') k where id='evt1'))$q$,'ok'),t.c('guest leave paid','anon',$q$select guest_side((select v from t.g where k='sec'),'each','leave')$q$,'side_paid'),
 t.c('new link','01',$q$select (guest_link('evt1',true)=(select v from t.g where k='tok'))::int$q$,'n=0'),t.c('old link dead','anon',$q$select guest_peek((select v from t.g where k='tok'))$q$,'guest_link'),t.c('guest still in','anon',$q$select count(guest_view((select v from t.g where k='sec')))$q$,'n=1'),
 t.c('guest del member','02',$q$select guest_del('evt1','x')$q$,'forbidden'),t.c('guest leave','anon',$q$select guest_leave((select v from t.g where k='sec'))$q$,'ok'),t.c('guest gone','anon',$q$select guest_view((select v from t.g where k='sec'))$q$,'guest_gone');
insert into public.bills(id,t,amt) values('20000000-0000-0000-0000-000000000001','회비',30000),('20000000-0000-0000-0000-000000000002','벙',10000);
insert into public.bill_people values('20000000-0000-0000-0000-000000000001',:'m2'),('20000000-0000-0000-0000-000000000001',:'m3'),('20000000-0000-0000-0000-000000000002',:'m3');
select t.c('own bills','02','select count(*) from bills','n=1'),t.c('own bill rows','02','select count(*) from bill_people','n=1'),t.c('op bill rows','01','select count(*) from bill_people','n=3'),
 t.c('sent','02',$q$select bill_sent('20000000-0000-0000-0000-000000000001',true)$q$,'ok'),t.c('not mine','02',$q$select bill_sent('20000000-0000-0000-0000-000000000002',true)$q$,'bad'),
 t.c('self confirm','02',$q$with x as (update bill_people set st='ok' returning 1) select count(*) from x$q$,'n=0'),t.c('op confirm','01',$q$with x as (update bill_people set st='ok' where bill_id='20000000-0000-0000-0000-000000000001' returning 1) select count(*) from x$q$,'n=2'),t.c('cancel after ok','02',$q$select bill_sent('20000000-0000-0000-0000-000000000001',false)$q$,'bad'),
 t.c('member new bill','02',$q$insert into bills(t,amt) values('x',1)$q$,'row-level security'),t.c('op new bill','01',$q$insert into bills(id,t,amt,due) values('20000000-0000-0000-0000-000000000003','x',1,null)$q$,'ok'),t.c('op bill people','01',format($q$insert into bill_people(bill_id,member_id) values('20000000-0000-0000-0000-000000000003','%s')$q$,:'m2'),'ok');
select t.c('try '||i,'svc',$q$select svc_try('z',3)$q$,'n='||case when i<=3 then 'true' else 'false' end) from generate_series(1,4) i;
select t.c('login delete keeps member','svc','select count(*) from members','n=4');
delete from auth.users where id='00000000-0000-0000-0000-000000000002';
select t.c('uid cleared','01',$q$select count(*) from members where uid is null$q$,'n=1');
