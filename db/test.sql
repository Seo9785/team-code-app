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
 t.c('self rsvp not for 정기전','02',$q$select rsvp('evt1','yes')$q$,'forbidden'),t.c('member picks','02',format($q$select event_save('evt1','{"rsvp":{"%s":"yes"}}',array['rsvp'])$q$,:'m2'),'forbidden'),
 t.c('op picks','01',format($q$select event_save('evt1','{"rsvp":{"%s":"yes","%s":"yes","%s":"yes"}}',array['rsvp'])$q$,:'m1',:'m2',:'m3'),'ok'),t.c('pick bad value','01',format($q$select event_save('evt1','{"rsvp":{"%s":"no"}}',array['rsvp'])$q$,:'m2'),'bad'),t.c('pick bad key','01',$q$select event_save('evt1','{"rsvp":{"x":"yes"}}',array['rsvp'])$q$,'bad'),t.c('pick bad shape','01',$q$select event_save('evt1','{"rsvp":"yes"}',array['rsvp'])$q$,'bad'),
 t.c('op picks again','01',format($q$select event_save('evt1','{"rsvp":{"%s":"yes","%s":"yes"}}',array['rsvp'])$q$,:'m1',:'m2'),'ok'),
 t.c('rsvp stored','03',format($q$select data->'rsvp'->>'%s' from events$q$,:'m2'),'n=yes'),t.c('rsvp replaced','03',format($q$select data->'rsvp'?'%s' from events$q$,:'m3'),'n=false'),
 t.c('벙','02',$q$select event_save('bung','{"kind":"벙","date":"2099-01-01"}')$q$,'ok'),t.c('other edits 벙','03',$q$select event_save('bung','{"title":"x"}')$q$,'forbidden'),t.c('owner edits 벙','02',$q$select event_save('bung','{"title":"x"}')$q$,'ok'),t.c('벙 to 정기전','02',$q$select event_save('bung','{"kind":"정기전"}')$q$,'forbidden'),
 t.c('past','01',$q$select event_save('past','{"kind":"정기전","date":"2020-01-01"}')$q$,'ok'),t.c('past pick','01',format($q$select event_save('past','{"rsvp":{"%s":"yes"}}',array['rsvp'])$q$,:'m2'),'ok');
select t.c('players','01',format($q$select event_save('evt1','{"players":{"%s":{"team":0},"%s":{"team":1},"%s":{"team":0}}}')$q$,:'m1',:'m2',:'m3'),'ok'),
 t.c('scores merge a','01',format($q$select event_save('evt1','{"players":{"%s":{"s":{"g0":200}}}}')$q$,:'m2'),'ok'),t.c('scores merge b','01',format($q$select event_save('evt1','{"players":{"%s":{"s":{"g1":210}}}}')$q$,:'m2'),'ok'),
 t.c('merged','02',format($q$select data->'players'->'%s'->'s' from events where id='evt1'$q$,:'m2'),'n={"g0": 200, "g1": 210}'),
 t.c('member deal','02',$q$select card_deal('evt1')$q$,'forbidden'),t.c('op deal','01',$q$select card_deal('evt1')$q$,'ok'),
 t.c('own cards only','02','select count(*)||min(team)::text||max(team) from decks','n=511'),t.c('op cards','01','select count(*) from decks','n=10'),t.c('stranger cards','05','select count(*) from decks','n=0'),t.c('deck write','02',$q$update decks set st='out'$q$,'permission denied');
update public.decks set c=case when idx=0 then '반대손' else '방패' end;
select t.c('attack no target','02',$q$select card_use('evt1',0,0,3)$q$,'bad'),t.c('attack own','02',format($q$select card_use('evt1',0,0,3,'%s')$q$,:'m2'),'bad'),t.c('attack','02',format($q$select card_use('evt1',0,0,3,'%s')$q$,:'m3'),'ok'),
 t.c('one per frame','02',$q$select card_use('evt1',1,0,3)$q$,'one_card'),t.c('bad frame','02',$q$select card_use('evt1',1,0,5)$q$,'bad'),t.c('other cannot see','03','select count(*) from decks where team=1','n=0'),
 t.c('member show','03',$q$select card_show('evt1',1,0)$q$,'forbidden'),t.c('back','02',$q$select card_back('evt1',0)$q$,'ok'),t.c('reuse','02',format($q$select card_use('evt1',0,0,3,'%s')$q$,:'m3'),'ok'),t.c('show','01',$q$select card_show('evt1',1,0)$q$,'ok'),t.c('now visible','03','select count(*) from decks where team=1','n=1'),t.c('no back after show','02',$q$select card_back('evt1',0)$q$,'bad');
select t.c('bung players','02',format($q$select event_save('bung','{"players":{"%s":{},"%s":{},"%s":{}}}')$q$,:'m1',:'m2',:'m3'),'ok'),t.c('member 정기전 side','02',format($q$select side_add('evt1','side1','{"n":"a","amt":5000,"g":0,"d":"w1","p":{"%s":1}}')$q$,:'m2'),'forbidden');
select t.c('side','02',format($q$select side_add('bung','side1','{"n":"a","amt":5000,"g":0,"d":"w1","p":{"%s":1,"%s":1}}')$q$,:'m2',:'m3'),'ok'),t.c('side null d','02',format($q$select side_add('bung','side2','{"n":"a","amt":5000,"p":{"%s":1}}')$q$,:'m2'),'bad'),t.c('side nonplayer','02',$q$select side_add('bung','side3','{"amt":5000,"d":"w1","p":{"zz":1}}')$q$,'bad'),
 t.c('side off other','03',$q$select side_off('bung','side1')$q$,'forbidden'),t.c('side off own','02',$q$select side_off('bung','side1')$q$,'ok'),
 t.c('paid own','02',format($q$select paid_set('evt1','%s','%s',5000)$q$,:'m2',:'m3'),'ok'),t.c('paid others','02',format($q$select paid_set('evt1','%s','%s',5000)$q$,:'m1',:'m3'),'forbidden');
select t.c('br add','01',$q$select side_add('evt1','brik','{"n":"b","amt":2000,"g":0,"d":"auto","t":"br","p":{}}')$q$,'ok'),t.c('br join','02',format($q$select side_act('evt1','brik','join','%s')$q$,:'m2'),'ok'),
 t.c('join for other','02',format($q$select side_act('evt1','brik','join','%s')$q$,:'m3'),'forbidden'),t.c('member confirms fee','02',format($q$select side_act('evt1','brik','fee','%s')$q$,:'m2'),'forbidden'),t.c('member starts','02',$q$select side_act('evt1','brik','start')$q$,'forbidden'),
 t.c('fee 2','01',format($q$select side_act('evt1','brik','fee','%s')$q$,:'m2'),'ok'),t.c('start alone','01',$q$select side_act('evt1','brik','start')$q$,'bad'),t.c('paid leaves','02',format($q$select side_act('evt1','brik','leave','%s')$q$,:'m2'),'side_paid'),
 t.c('unpaid join','03',format($q$select side_act('evt1','brik','join','%s')$q$,:'m3'),'ok'),t.c('fee 1','01',format($q$select side_act('evt1','brik','fee','%s')$q$,:'m1'),'ok'),t.c('start','01',$q$select side_act('evt1','brik','start')$q$,'ok'),
 t.c('only paid drawn','02',$q$select jsonb_array_length(data->'sides'->'brik'->'draw') from events where id='evt1'$q$,'n=2'),t.c('late join','03',format($q$select side_act('evt1','brik','leave','%s')$q$,:'m3'),'side_closed'),
 t.c('pay no fee','02',$q$select pay_sent('evt1',true)$q$,'bad'),t.c('set fee','01',$q$select event_save('evt1','{"fee":15000}')$q$,'ok'),t.c('pay sent','02',$q$select pay_sent('evt1',true)$q$,'ok'),t.c('self confirm','02',format($q$select event_save('evt1','{"pay":{"%s":"ok"}}')$q$,:'m2'),'forbidden'),
 t.c('op confirm','01',format($q$select event_save('evt1','{"pay":{"%s":"ok"}}')$q$,:'m2'),'ok'),t.c('pay after ok','02',$q$select pay_sent('evt1',false)$q$,'bad'),t.c('stranger pay','05',$q$select pay_sent('evt1',true)$q$,'not_member'),t.c('no 회식','03',$q$select event_save('meal','{"kind":"회식","date":"2099-01-01"}')$q$,'bad'),t.c('no 회식 by op','01',$q$select event_save('meal','{"kind":"회식","date":"2099-01-01"}')$q$,'bad'),t.c('벙 to 회식','02',$q$select event_save('bung','{"kind":"회식"}')$q$,'bad'),t.c('other del 벙','03',$q$select event_del('bung')$q$,'forbidden');
select t.c('op tier table','01',$q$with x as (update club set th='[55,45,35,25,20,15,10,5,0,7]' returning 1) select count(*) from x$q$,'n=1'),t.c('member tier table','02',$q$with x as (update club set th=null returning 1) select count(*) from x$q$,'n=0'),t.c('bad tier table','01',$q$update club set th='[1]'$q$,'check constraint'),t.c('bad tier type','01',$q$update club set th='{}'$q$,'check constraint'),
 t.c('per game side','01',$q$select side_add('evt1','each','{"t":"fee","n":"게임당","amt":1000,"g":{"n":3},"hc":[55,45,35,25,20,15,10,5,0,7],"d":"auto","p":{}}')$q$,'ok'),t.c('per game kept','01',$q$select (data->'sides'->'each'->'g'->>'n')::int+jsonb_array_length(data->'sides'->'each'->'hc') from events where id='evt1'$q$,'n=13');
select t.c('hc add','02',format($q$select side_add('bung','hc01','{"n":"a","amt":5000,"g":"all","hc":false,"d":"w1","p":{"%s":1,"%s":1}}')$q$,:'m2',:'m3'),'ok'),
 t.c('hc other','03',$q$select side_hc('bung','hc01','true')$q$,'forbidden'),t.c('hc own','02',$q$select side_hc('bung','hc01','[55,45,35,25,20,15,10,5,0,7]')$q$,'ok'),t.c('hc kept','02',$q$select jsonb_array_length(data->'sides'->'hc01'->'hc')+(data->'sides'->'hc01'->>'amt')::int from events where id='bung'$q$,'n=5010'),
 t.c('hc bad short','02',$q$select side_hc('bung','hc01','[1,2]')$q$,'bad'),t.c('hc bad text','02',$q$select side_hc('bung','hc01','["<b>",45,35,25,20,15,10,5,0,7]')$q$,'bad'),t.c('hc bad object','02',$q$select side_hc('bung','hc01','{}')$q$,'bad'),t.c('hc null','02',$q$select side_hc('bung','hc01',null)$q$,'bad'),t.c('hc nobody','02',$q$select side_hc('bung','none1','true')$q$,'bad'),
 t.c('hc op','01',$q$select side_hc('bung','hc01','false')$q$,'ok'),t.c('hc member 정기전','02',$q$select side_hc('evt1','each','false')$q$,'forbidden'),t.c('hc wait','04',$q$select side_hc('bung','hc01','true')$q$,'forbidden'),t.c('hc off side','02',$q$select side_off('bung','hc01')$q$,'ok'),t.c('hc after off','02',$q$select side_hc('bung','hc01','true')$q$,'bad');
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
-- 폰 알림: 누구에게 무엇이 가는지. 보내는 곳은 시험용으로 바꿔 둔다
create schema if not exists net; create table net.q(b jsonb); create function net.http_post(url text, body jsonb) returns bigint language sql as $$ insert into net.q values(body) returning 1::bigint $$;
insert into private.settings values('push_url','http://x') on conflict do nothing;
insert into auth.users values('00000000-0000-0000-0000-000000000002'); update public.members set uid='00000000-0000-0000-0000-000000000002',status='ok' where id=:'m2';
create function t.ep(x text) returns text language sql as $$ select 'https://fcm.googleapis.com/fcm/send/'||x $$;
create function t.last() returns text language sql security definer as $$ select title||'|'||cardinality(ids) from private.push_out order by at desc, ctid desc limit 1 $$;
select t.c('push bad host','02',format($q$select push_save('https://evil.example/x','%s','%s')$q$,repeat('a',87),repeat('b',22)),'push_subs_endpoint_check'),
 t.c('push lookalike host','02',format($q$select push_save('https://fcm.googleapis.com.evil.example/x','%s','%s')$q$,repeat('a',87),repeat('b',22)),'push_subs_endpoint_check'),
 t.c('push not member','05',format($q$select push_save('%s','%s','%s')$q$,t.ep('9'),repeat('a',87),repeat('b',22)),'not_member'),t.c('push anon','anon','select push_key()','permission denied');
select t.c('push on '||x,x,format($q$select push_save('%s','%s','%s')$q$,t.ep(x),repeat('a',87),repeat('b',22)),'ok') from unnest(array['01','02','03']) x;
select t.c('push hello','svc','select t.last()','n=알림을 켰어요|1');
select t.c('push subs hidden','02','select count(*) from private.push_subs','permission denied'),t.c('push direct','02',$q$select private.push('{}','a','b','c')$q$,'permission denied'),t.c('push take member','02',$q$select svc_push_take(gen_random_uuid())$q$,'permission denied');
do $$ begin perform pg_sleep(.01); end $$;
select t.c('push ev new','01',$q$select event_save('evtp','{"kind":"정기전","title":"시험","date":"2099-01-01","time":"19:00","place":"볼링장"}')$q$,'ok');select t.c('push ev new silent','svc','select t.last()','n=알림을 켰어요|1');
select t.c('push yes gone','anon','select push_yes(gen_random_uuid())','permission denied'),t.c('push yes gone member','02','select push_yes(gen_random_uuid())','permission denied'),t.c('push tok hidden','02','select count(*) from private.push_tok','permission denied');
select t.c('push ev move','01',$q$select event_save('evtp','{"time":"20:00"}')$q$,'ok');select t.c('push ev move silent','svc','select t.last()','n=알림을 켰어요|1');
-- 참석자를 넣어도 참가비가 없으면 조용하다. 참가비가 생기면 참석자에게, 그 뒤로는 새로 들어온 참석자에게만 알린다
select t.c('push pick','01',format($q$select event_save('evtp','{"rsvp":{"%s":"yes","%s":"yes"}}',array['rsvp'])$q$,:'m1',:'m2'),'ok');select t.c('push pick silent','svc','select t.last()','n=알림을 켰어요|1');
select t.c('push fee','01',$q$select event_save('evtp','{"fee":20000}')$q$,'ok');select t.c('push fee who','svc','select t.last()','n=참가비를 보내 주세요|1');
select t.c('push fee more','01',format($q$select event_save('evtp','{"rsvp":{"%s":"yes","%s":"yes","%s":"yes"}}',array['rsvp'])$q$,:'m1',:'m2',:'m3'),'ok');
do $$ declare r private.push_out; begin select * into r from private.push_out order by at desc,ctid desc limit 1; if r.title='참가비를 보내 주세요' and r.ids=array['10000000-0000-0000-0000-000000000003'::uuid] and r.body='20,000원 · 시험 · 1월 1일 목요일 20:00 · 볼링장' and r.url='./#pay=evtp' and r.ev is null then raise notice 'PASS push fee newcomer'; else raise notice 'FAIL push fee newcomer % % % %',r.title,r.ids,r.body,r.url; end if; end $$;
select t.c('push fee same','01',format($q$select event_save('evtp','{"rsvp":{"%s":"yes","%s":"yes","%s":"yes"}}',array['rsvp'])$q$,:'m1',:'m2',:'m3'),'ok');select t.c('push pay sent','02',$q$select pay_sent('evtp',true)$q$,'ok');
do $$ begin if (select count(*) from private.push_out where title='참가비를 보내 주세요')=2 then raise notice 'PASS push fee once'; else raise notice 'FAIL push fee once %',(select count(*) from private.push_out where title='참가비를 보내 주세요'); end if; end $$;
select t.c('push ev team','01',format($q$select event_save('evtp','{"games":3,"teams":2,"players":{"%s":{"n":"가"},"%s":{"n":"나"},"qx":{"n":"손님","guest":true}}}')$q$,:'m2',:'m3'),'ok');select t.c('push ev team who','svc','select t.last()','n=팀이 나왔어요|2');
select t.c('push score','01',format($q$select event_save('evtp','{"players":{"%s":{"s":{"g0":"200"}}}}')$q$,:'m2'),'ok');select t.c('push score silent','svc','select t.last()','n=팀이 나왔어요|2');
select t.c('push past ev','01',$q$select event_save('evto','{"kind":"벙","date":"2020-01-01"}')$q$,'ok');select t.c('push past silent','svc','select t.last()','n=팀이 나왔어요|2');
-- 점수판과 참석자를 한 번에 넣으면 팀 알림 하나에 참가비 말을 붙인다. 이미 보낸 사람과 참가비 없는 벙은 팀만 알린다
delete from private.push_out;select t.c('push both new','01',$q$select event_save('evtq','{"kind":"정기전","title":"묶음","date":"2099-01-02","fee":10000}')$q$,'ok');
select t.c('push both','01',format($q$select event_save('evtq','{"games":3,"teams":2,"players":{"%s":{"n":"가"},"%s":{"n":"나"}},"rsvp":{"%s":"yes","%s":"yes"}}',array['players','rsvp'])$q$,:'m2',:'m3',:'m2',:'m3'),'ok');
do $$ declare n int:=(select count(*) from private.push_out); r private.push_out; begin select * into r from private.push_out limit 1; if n=1 and r.title='팀이 나왔어요' and cardinality(r.ids)=2 and r.body='참가비 10,000원도 보내 주세요. 묶음 · 1월 2일 금요일' and r.url='./#pay=evtq' then raise notice 'PASS push both one'; else raise notice 'FAIL push both one % % % %',n,r.title,r.body,r.url; end if; end $$;
select t.c('push bung new','02',$q$select event_save('evtb','{"kind":"벙","date":"2099-01-03","fee":5000}')$q$,'ok');select t.c('push bung team','02',format($q$select event_save('evtb','{"games":2,"teams":0,"players":{"%s":{"n":"가"},"%s":{"n":"나"}},"rsvp":{"%s":"yes","%s":"yes"}}',array['players','rsvp'])$q$,:'m2',:'m3',:'m2',:'m3'),'ok');
do $$ declare r private.push_out; begin select * into r from private.push_out order by at desc,ctid desc limit 1; if (select count(*) from private.push_out)=2 and r.title='점수판이 열렸어요' and r.ids=array['10000000-0000-0000-0000-000000000003'::uuid] and r.url='./#ev=evtb' then raise notice 'PASS push bung team only'; else raise notice 'FAIL push bung team only % % %',r.title,r.ids,r.url; end if; end $$;
select t.c('push both del','01',$q$select event_del('evtq')$q$,'ok'),t.c('push bung del','02',$q$select event_del('evtb')$q$,'ok');select set_config('request.jwt.claim.sub','',false);
insert into public.bills(id,t,amt,due) values('20000000-0000-0000-0000-000000000009','이달 회비',20000,(now() at time zone 'Asia/Seoul')::date+1);
insert into public.bill_people values('20000000-0000-0000-0000-000000000009',:'m2'),('20000000-0000-0000-0000-000000000009',:'m3');select t.c('push bill','svc','select t.last()','n=낼 돈이 생겼어요|2');
update public.events set data=data||jsonb_build_object('date',to_char((now() at time zone 'Asia/Seoul')::date+1,'YYYY-MM-DD')) where id='evtp';
select set_config('request.jwt.claim.sub','',false);truncate private.push_out; select private.push_daily();
select t.c('push daily',null,null,'x') where false;
do $$ begin if (select string_agg(title||cardinality(ids),',' order by title) from private.push_out)='내일까지 내 주세요2,참가비를 아직 안 보냈어요2' and (select bool_or(body like '20,000원 · 시험%' and url='./#pay=evtp') from private.push_out) then raise notice 'PASS push daily'; else raise notice 'FAIL push daily %',(select string_agg(title||cardinality(ids)||body,',') from private.push_out); end if; end $$;
do $$ declare j uuid:=(select id from private.push_out where title like '참가비%'); a jsonb; b jsonb; begin a:=public.svc_push_take(j); b:=public.svc_push_take(j); if jsonb_array_length(a->'subs')=2 and b is null and not exists(select 1 from jsonb_array_elements(a->'subs') s where s->>'k' is not null) then raise notice 'PASS push once'; else raise notice 'FAIL push once % %',a,b; end if;
 perform public.svc_push_done(j,1,1,array[t.ep('03')]); if (select count(*) from private.push_subs where gone is null)=2 then raise notice 'PASS push gone'; else raise notice 'FAIL push gone'; end if; end $$;
-- 알림 주소가 바뀌어도 이어진다: 죽은 주소는 알려 주고, 옛 주소를 댄 폰만 새 주소로 바꾸고, 스스로 이은 것은 확인 알림을 보내지 않는다
truncate private.push_out;
create function t.cn(q text) returns bigint language plpgsql security definer as $$ declare n bigint; begin execute q into n; return n; end $$;
create function t.sw(o text,e text) returns text language sql as $$ select format($q$select push_swap('%s','%s','%s','%s')::int$q$,t.ep(o),t.ep(e),repeat('a',87),repeat('b',22)) $$;
create function t.sv(e text,o text) returns text language sql as $$ select format($q$select push_save('%s','%s','%s',%L)::int$q$,t.ep(e),repeat('a',87),repeat('b',22),t.ep(o)) $$;
select t.c('keep dead save','03',t.sv('03','03'),'n=1'),t.c('keep dead swap','anon',t.sw('03','03'),'n=1'),t.c('keep live swap','anon',t.sw('02','02'),'n=0'),t.c('keep unknown','anon',t.sw('zz','evil'),'n=0');
select t.c('keep unknown none','svc',$q$select t.cn($z$select count(*) from private.push_subs where endpoint like '%/evil'$z$)$q$,'n=0');
select t.c('keep swap','anon',t.sw('03','03n'),'n=0');select t.c('keep swap who','svc',$q$select t.cn($z$select count(*) from private.push_subs s join public.members m on m.id=s.member_id where s.endpoint like '%/03n' and s.gone is null and m.uid='00000000-0000-0000-0000-000000000003'$z$)$q$,'n=1'),t.c('keep swap old','svc',$q$select t.cn($z$select count(*) from private.push_subs where endpoint like '%/03'$z$)$q$,'n=0');
select t.c('keep steal','anon',t.sw('03n','02'),'n=0'),t.c('keep host','anon',$q$select push_swap('https://fcm.googleapis.com/fcm/send/03n','https://evil.example/x',repeat('a',87),repeat('b',22))$q$,'push_subs_endpoint_check');
select t.c('keep steal none','svc',$q$select t.cn($z$select count(*) from private.push_subs where endpoint like '%/03n' or endpoint like '%/02'$z$)$q$,'n=2');
select t.c('keep save','02',t.sv('02n','02'),'n=0');select t.c('keep save one','svc',$q$select t.cn($z$select count(*) from private.push_subs where endpoint like '%/02%'$z$)$q$,'n=1'),t.c('keep quiet','svc',$q$select t.cn('select count(*) from private.push_out')$q$,'n=0');
select t.c('keep private','anon',$q$select private.push_swap('a','b','c','d')$q$,'permission denied'),t.c('keep save anon','anon',t.sv('q','q'),'permission denied');
-- 직접 보내는 일정 알림은 이제 부를 수 없다
truncate private.push_out;
select t.c('ping gone','01',$q$select event_ping('evtp')$q$,'permission denied'),t.c('nudge gone','01',$q$select event_nudge('evtp')$q$,'permission denied'),t.c('ping anon','anon',$q$select event_ping('evtp')$q$,'permission denied'),t.c('ping table','02','select * from private.pings','permission denied');
select t.c('push del','01',$q$select event_del('evtp')$q$,'ok');
do $$ begin if (select count(*) from private.push_out)=0 then raise notice 'PASS push del silent'; else raise notice 'FAIL push del silent %',(select string_agg(title,',') from private.push_out); end if; end $$;
select t.c('push off','02',format($q$select push_off('%s')$q$,t.ep('02')),'ok');
-- 벙 점수를 에버에 넣는 승인
insert into public.events values('evbn',jsonb_build_object('kind','벙','date',private.today(),'by',:'m2','games',2,'teams',0,'players',jsonb_build_object(:'m3',jsonb_build_object('n','x','s','{"g0":"111","g1":"113"}'::jsonb))));create table t.av as select private.avg_of(:'m3') v;
select t.c('ever maker','02',$q$select event_ever('evbn','ok')$q$,'forbidden'),t.c('ever anon','anon',$q$select event_ever('evbn','ok')$q$,'permission denied'),t.c('ever by save','02',$q$select event_save('evbn','{"ever":"ok"}')$q$,'forbidden'),t.c('ever bad','01',$q$select event_ever('evbn','x')$q$,'bad'),t.c('ever none','01',$q$select event_ever('nope','ok')$q$,'closed');
select t.c('ever op','01',$q$select event_ever('evbn','ok')$q$,'ok');
do $$ begin if (select data->>'ever' from public.events where id='evbn')='ok' and private.avg_of('10000000-0000-0000-0000-000000000003') is distinct from (select v from t.av) then raise notice 'PASS ever counts'; else raise notice 'FAIL ever counts % %',(select v from t.av),private.avg_of('10000000-0000-0000-0000-000000000003'); end if; end $$;
select t.c('ever title keeps','02',$q$select event_save('evbn','{"memo":"y"}')$q$,'ok');select t.c('ever still','svc',$q$select data->>'ever' from public.events where id='evbn'$q$,'n=ok');
select t.c('ever op edits','01',format($q$select event_save('evbn','{"players":{"%s":{"s":{"g0":"120"}}}}')$q$,:'m3'),'ok');select t.c('ever still 2','svc',$q$select data->>'ever' from public.events where id='evbn'$q$,'n=ok');
select t.c('ever maker edits','02',format($q$select event_save('evbn','{"players":{"%s":{"s":{"g0":"300"}}}}')$q$,:'m3'),'ok');select t.c('ever asks again','svc',$q$select coalesce(data->>'ever','-') from public.events where id='evbn'$q$,'n=-');
do $$ begin if private.avg_of('10000000-0000-0000-0000-000000000003') is not distinct from (select v from t.av) then raise notice 'PASS ever undone'; else raise notice 'FAIL ever undone'; end if; end $$;drop table t.av;delete from public.events where id='evbn';
-- 정기전과 벙 점수는 회원이 자기 것만 적는다
insert into public.events values('evcp',jsonb_build_object('kind','정기전','date',private.today(),'by',:'m1','games',2,'teams',2,'cap',jsonb_build_object('g0',jsonb_build_object('0',:'m2')),'players',jsonb_build_object(
 :'m2','{"n":"a","a":180,"o":0,"t":{"g0":0,"g1":1}}'::jsonb,:'m3','{"n":"b","a":150,"o":1,"t":{"g0":0,"g1":0},"s":{"g1":"111"}}'::jsonb,'g1x','{"n":"c","a":250,"o":2,"guest":true,"t":{"g0":1,"g1":0}}'::jsonb)));
select t.c('own score','02',format($q$select score_set('evcp','{"%s":{"g0":"200","g1":"180"}}')$q$,:'m2'),'ok'),t.c('own score 2','03',format($q$select score_set('evcp','{"%s":{"g0":"160"}}')$q$,:'m3'),'ok');
select t.c('own not mate','02',format($q$select score_set('evcp','{"%s":{"g0":"300"}}')$q$,:'m3'),'forbidden'),t.c('own not with mate','02',format($q$select score_set('evcp','{"%s":{"g0":"1"},"%s":{"g0":"1"}}')$q$,:'m2',:'m3'),'forbidden'),t.c('own not guest','02',$q$select score_set('evcp','{"g1x":{"g0":"150"}}')$q$,'forbidden');
select t.c('own no such','02',$q$select score_set('evcp','{"zz":{"g0":"150"}}')$q$,'forbidden'),t.c('own bad num','02',format($q$select score_set('evcp','{"%s":{"g0":"<b>"}}')$q$,:'m2'),'bad'),t.c('own bad game','02',format($q$select score_set('evcp','{"%s":{"g7":"1"}}')$q$,:'m2'),'bad'),t.c('own bad shape','02',format($q$select score_set('evcp','{"%s":"1"}')$q$,:'m2'),'bad'),t.c('own anon','anon',$q$select score_set('evcp','{}')$q$,'permission denied'),t.c('own no save','02',format($q$select event_save('evcp','{"players":{"%s":{"s":{"g0":"1"}}}}')$q$,:'m2'),'forbidden');
select t.c('op any score','01',format($q$select event_save('evcp','{"players":{"%s":{"s":{"g1":"170"}},"g1x":{"s":{"g0":"190"}}}}')$q$,:'m3'),'ok');
select t.c('own kept','svc',format($q$select concat(data#>>'{players,%s,s,g0}',data#>>'{players,%s,s,g1}',data#>>'{players,%s,s,g0}',data#>>'{players,%s,s,g1}',data#>>'{players,g1x,s,g0}',data#>>'{players,%s,n}') from public.events where id='evcp'$q$,:'m2',:'m2',:'m3',:'m3',:'m2'),'n=200180160170190a');
update public.events set data=data||jsonb_build_object('date',(private.today()::date-1)::text) where id='evcp';select t.c('own next day','02',format($q$select score_set('evcp','{"%s":{"g0":"201"}}')$q$,:'m2'),'ok');
update public.events set data=data||jsonb_build_object('date',(private.today()::date-2)::text) where id='evcp';select t.c('own past','02',format($q$select score_set('evcp','{"%s":{"g0":"160"}}')$q$,:'m2'),'closed');
update public.events set data=data||jsonb_build_object('date',(private.today()::date+1)::text) where id='evcp';select t.c('own early','02',format($q$select score_set('evcp','{"%s":{"g0":"160"}}')$q$,:'m2'),'closed');
update public.events set data=data||jsonb_build_object('kind','벙','teams',0,'by',:'m3','ever','ok','date',private.today()) where id='evcp';
select t.c('bung own','02',format($q$select score_set('evcp','{"%s":{"g0":"210"}}')$q$,:'m2'),'ok');select t.c('bung asks again','svc',$q$select coalesce(data->>'ever','-') from public.events where id='evcp'$q$,'n=-');
select t.c('bung not other','02',format($q$select score_set('evcp','{"%s":{"g0":"300"}}')$q$,:'m3'),'forbidden'),t.c('bung member save','02',format($q$select event_save('evcp','{"players":{"%s":{"s":{"g0":"1"}}}}')$q$,:'m3'),'forbidden'),t.c('bung maker any','03',format($q$select event_save('evcp','{"players":{"%s":{"s":{"g1":"199"}},"g1x":{"s":{"g0":"140"}}}}')$q$,:'m2'),'ok'),t.c('bung op any','01',format($q$select event_save('evcp','{"players":{"%s":{"s":{"g0":"133"}}}}')$q$,:'m3'),'ok');
update public.events set data=(data||'{"kind":"회식"}') where id='evcp';select t.c('own meal','02',format($q$select score_set('evcp','{"%s":{"g0":"1"}}')$q$,:'m2'),'forbidden');update public.events set data=(data||'{"kind":"벙"}')-'players' where id='evcp';select t.c('own no board','02',format($q$select score_set('evcp','{"%s":{"g0":"1"}}')$q$,:'m2'),'forbidden');
delete from public.events where id='evcp';
do $$ begin drop function net.http_post(text,jsonb); insert into public.events values('evtz','{"kind":"벙","date":"2099-01-01"}'); raise notice 'PASS push error keeps save'; exception when others then raise notice 'FAIL push error keeps save %',sqlerrm; end $$;
-- 사진: 누가 올리고 보고 지울 수 있는지
insert into public.events values('evph','{"kind":"정기전","date":"2026-01-01"}');
\set p1 '30000000-0000-0000-0000-000000000001'
update public.members set status='wait' where uid='00000000-0000-0000-0000-000000000004';
select t.c('ph up','02',format($q$insert into storage.objects(bucket_id,name) values('photos','album/evph/%s.jpg')$q$,:'p1'),'ok'),
 t.c('ph up no event','02',format($q$insert into storage.objects(bucket_id,name) values('photos','album/nope/%s.jpg')$q$,:'p1'),'row-level security'),
 t.c('ph up bad name','02',$q$insert into storage.objects(bucket_id,name) values('photos','album/evph/../../x.html')$q$,'row-level security'),
 t.c('ph up not member','05',format($q$insert into storage.objects(bucket_id,name) values('photos','album/evph/%s_s.jpg')$q$,:'p1'),'row-level security'),
 t.c('ph up waiting','04',format($q$insert into storage.objects(bucket_id,name) values('photos','album/evph/%s_s.jpg')$q$,:'p1'),'row-level security'),
 t.c('ph up anon','anon',$q$insert into storage.objects(bucket_id,name) values('photos','x')$q$,'permission denied'),
 t.c('ph file see','03','select count(*) from storage.objects','n=1'),t.c('ph file hidden','05','select count(*) from storage.objects','n=0');
select t.c('ph row','02',format($q$insert into photos(id,event_id,by,w,h) values('%s','evph','%s',4000,3000)$q$,:'p1',:'m2'),'ok'),
 t.c('ph row as other','03',format($q$insert into photos(id,event_id,by,w,h) values(gen_random_uuid(),'evph','%s',1,1)$q$,:'m2'),'row-level security'),
 t.c('ph row see','03','select count(*) from photos','n=1'),t.c('ph row hidden','05','select count(*) from photos','n=0'),t.c('ph row anon','anon','select count(*) from photos','permission denied'),
 t.c('ph days','03','select n from photo_days()','n=1'),t.c('ph no edit','02','update photos set w=1','permission denied');
select t.c('ph del other','03',$q$with d as (delete from photos returning 1) select count(*) from d$q$,'n=0'),t.c('ph file del other','03',$q$with d as (delete from storage.objects returning 1) select count(*) from d$q$,'n=0');
select t.c('face own','02',format($q$select face_set('%s')$q$,:'p1'),'ok'),t.c('face file own','02',format($q$insert into storage.objects(bucket_id,name) values('photos','face/%s/%s.jpg')$q$,:'m2',:'p1'),'ok'),
 t.c('face file other','03',format($q$insert into storage.objects(bucket_id,name) values('photos','face/%s/%s_s.jpg')$q$,:'m2',:'p1'),'row-level security'),
 t.c('face other','03',format($q$select face_set(null,'%s')$q$,:'m2'),'forbidden'),t.c('face op set other','01',format($q$select face_set('%s','%s')$q$,:'p1',:'m2'),'forbidden'),t.c('face not member','05','select face_set(null)','not_member');
update storage.objects set created_at=now()-interval '2 hours';
select t.c('left none','01','select count(*) from photo_left()','n=0'),t.c('left member','02','select photo_left()','forbidden');
select t.c('face op clear','01',format($q$select face_set(null,'%s')$q$,:'m2'),'ok'),t.c('left face','01','select count(*) from photo_left()','n=1');
delete from public.events where id='evph';
select t.c('ph gone with event','01','select count(*) from photos','n=0'),t.c('left all','01','select count(*) from photo_left()','n=2'),t.c('op file del','01',$q$with d as (delete from storage.objects returning 1) select count(*) from d$q$,'n=2');
-- 응원과 한마디
insert into public.events values('evsy','{"kind":"정기전","date":"2026-01-01"}'),('evsz','{"kind":"정기전","date":"2026-01-01"}');
insert into public.photos(id,event_id,w,h) values('30000000-0000-0000-0000-000000000009','evsy',1,1);
select t.c('say like','02',format($q$insert into says(event_id,by) values('evsy','%s')$q$,:'m2'),'ok'),
 t.c('say like twice','02',format($q$insert into says(event_id,by) values('evsy','%s')$q$,:'m2'),'says_once'),
 t.c('say like photo','02',format($q$insert into says(event_id,photo_id,by) values('evsy','30000000-0000-0000-0000-000000000009','%s')$q$,:'m2'),'ok'),
 t.c('say photo other event','02',format($q$insert into says(event_id,photo_id,by) values('evsz','30000000-0000-0000-0000-000000000009','%s')$q$,:'m2'),'foreign key'),
 t.c('say text','02',format($q$insert into says(event_id,by,body) values('evsy','%s','좋아요')$q$,:'m2'),'ok'),
 t.c('say blank','02',format($q$insert into says(event_id,by,body) values('evsy','%s','')$q$,:'m2'),'check constraint'),
 t.c('say long','02',format($q$insert into says(event_id,by,body) values('evsy','%s',repeat('가',61))$q$,:'m2'),'check constraint'),
 t.c('say as other','03',format($q$insert into says(event_id,by,body) values('evsy','%s','x')$q$,:'m2'),'row-level security'),
 t.c('say see','03','select count(*) from says','n=3'),t.c('say hidden','05','select count(*) from says','n=0'),t.c('say anon','anon','select count(*) from says','permission denied'),
 t.c('say no edit','02',$q$update says set body='x'$q$,'permission denied');
select t.c('say del other','03',$q$with d as (delete from says returning 1) select count(*) from d$q$,'n=0'),t.c('say del op','01',$q$with d as (delete from says returning 1) select count(*) from d$q$,'n=1'),t.c('say unlike','02',$q$with d as (delete from says where photo_id is null returning 1) select count(*) from d$q$,'n=1');
insert into public.says(event_id,by,body) select 'evsz',:'m2','x' from generate_series(1,100);
select t.c('say full','02',format($q$insert into says(event_id,by,body) values('evsz','%s','x')$q$,:'m2'),'say_full');
delete from public.photos where id='30000000-0000-0000-0000-000000000009';delete from public.events where id='evsz';
select t.c('say gone','02','select count(*) from says','n=0');delete from public.events where id='evsy';
-- 의견
select t.c('idea add','02',format($q$insert into ideas(by,body) values('%s','글씨가 작아요')$q$,:'m2'),'ok'),
 t.c('idea as other','03',format($q$insert into ideas(by,body) values('%s','x')$q$,:'m2'),'row-level security'),
 t.c('idea blank','02',format($q$insert into ideas(by,body) values('%s',' ')$q$,:'m2'),'check constraint'),
 t.c('idea set done','02',format($q$insert into ideas(by,body,done) values('%s','x',true)$q$,:'m2'),'permission denied'),
 t.c('idea own','02','select count(*) from ideas','n=1'),t.c('idea hidden','03','select count(*) from ideas','n=0'),t.c('idea op','01','select count(*) from ideas','n=1'),t.c('idea anon','anon','select 1 from ideas','permission denied'),
 t.c('idea done member','02',$q$with d as (update ideas set done=true returning 1) select count(*) from d$q$,'n=0'),t.c('idea done op','01',$q$with d as (update ideas set done=true returning 1) select count(*) from d$q$,'n=1'),
 t.c('idea edit','01',$q$update ideas set body='x'$q$,'permission denied'),t.c('idea del other','03',$q$with d as (delete from ideas returning 1) select count(*) from d$q$,'n=0');
insert into public.ideas(by,body) select :'m2','x' from generate_series(1,20);
select t.c('idea full','02',format($q$insert into ideas(by,body) values('%s','x')$q$,:'m2'),'idea_full');delete from public.ideas;
-- 저장할 때의 검사
select t.c('chk make','01',$q$select event_save('chk1','{"kind":"정기전","date":"2099-01-01","games":3,"teams":2}')$q$,'ok'),
 t.c('chk html lanes','01',$q$select event_save('chk1','{"plan":{"lanes":["<img>"]}}')$q$,'bad'),t.c('chk html title ok','01',$q$select event_save('chk1','{"title":"3<4"}')$q$,'ok'),
 t.c('chk null date','01',$q$select event_save('chk1','{"date":null}')$q$,'bad'),t.c('chk null kind','01',$q$select event_save('chk1','{"kind":null}')$q$,'bad'),
 t.c('chk games','01',$q$select event_save('chk1','{"games":999}')$q$,'bad'),t.c('chk plan games','01',$q$select event_save('chk1','{"plan":{"games":999}}')$q$,'bad'),t.c('chk teams','01',$q$select event_save('chk1','{"teams":7}')$q$,'bad'),
 t.c('chk plan auto','01',$q$select event_save('chk1','{"plan":{"games":4,"teams":"auto","rot":true,"lanes":[5,6]}}')$q$,'ok'),
 t.c('chk players','01',$q$select event_save('chk1','{"players":[1]}')$q$,'bad');
select t.c('chk name with bracket','01',format($q$select event_save('chk1','{"players":{"%s":{"n":"<3민수","team":0},"%s":{"n":"b","team":1}}}')$q$,:'m1',:'m2'),'ok'),
 t.c('chk html in player','01',format($q$select event_save('chk1','{"players":{"%s":{"team":"<b>"}}}')$q$,:'m1'),'bad'),
 t.c('chk score','01',format($q$select event_save('chk1','{"players":{"%s":{"s":{"g0":"222"}}}}')$q$,:'m2'),'ok'),
 t.c('chk stale setup','01',format($q$select event_save('chk1','{"players":{"%s":{"n":"b","team":0,"s":{}}}}',array['players'])$q$,:'m2'),'ok');
select t.c('chk score kept','01',$q$select count(*) from events where id='chk1' and jsonb_path_exists(data,'$.players.*.s.g0 ? (@=="222")') and (select count(*) from jsonb_object_keys(data->'players'))=1$q$,'n=1');
select t.c('chk side html','01',$q$select side_add('chk1','chks0','{"n":"x","amt":1000,"g":"<b>","d":"auto","t":"fee","p":{}}')$q$,'bad'),t.c('chk side g','01',$q$select side_add('chk1','chks0','{"n":"x","amt":1000,"g":12,"d":"auto","t":"fee","p":{}}')$q$,'bad'),
 t.c('chk side ok','01',$q$select side_add('chk1','chks1','{"n":"<x>","amt":1000,"g":"all","d":"auto","t":"fee","p":{}}')$q$,'ok'),t.c('chk side again','01',$q$select side_add('chk1','chks1','{"n":"y","amt":2000,"g":"all","d":"auto","t":"fee","p":{}}')$q$,'ok');
select t.c('chk side once','01',$q$select count(*) from events where id='chk1' and data#>>'{sides,chks1,amt}'='1000'$q$,'n=1');delete from public.events where id='chk1';
insert into public.members(n,a,status,prior) values('옛회원',170,'wait','diff');
select t.c('prior kept','01',$q$with d as (delete from members where n='옛회원' returning 1) select count(*) from d$q$,'n=0'),t.c('prior member set','02',$q$with d as (update members set prior=null where n='옛회원' returning 1) select count(*) from d$q$,'n=0'),
 t.c('prior back','01',$q$with d as (update members set status='ok',prior=null where n='옛회원' returning 1) select count(*) from d$q$,'n=1');
select t.c('prior then delete','01',$q$with d as (delete from members where n='옛회원' returning 1) select count(*) from d$q$,'n=1');
-- 가입: 바로 쓰는 회원도, 확인을 기다리는 회원도 운영진에게 알린다. 가입한 날은 회원이 못 고친다 (017)
delete from private.push_out;
create function net.http_post(url text, body jsonb) returns bigint language sql as $$ insert into net.q values(body) returning 1::bigint $$;
insert into private.push_subs(endpoint,member_id,p256dh,auth) select t.ep('join'||row_number() over()),id,repeat('a',87),repeat('b',22) from public.members where op and status='ok' on conflict do nothing;
insert into auth.users values('00000000-0000-0000-0000-0000000000a1'),('00000000-0000-0000-0000-0000000000a2');
insert into public.members(n,status) values('바로온','wait'),('확인중','wait');
update public.members set uid='00000000-0000-0000-0000-0000000000a1',status='ok',joined=now() where n='바로온';
do $$ declare g text:=(select title||'|'||body||'|'||cardinality(ids) from private.push_out order by at desc,ctid desc limit 1); begin if g='새 회원이 가입했어요|바로온님이 가입했어요. 모르는 사람이면 메뉴에서 내보내 주세요.|'||(select count(*) from public.members where op and status='ok') then raise notice 'PASS join push now'; else raise notice 'FAIL join push now %',g; end if; end $$;
update public.members set uid='00000000-0000-0000-0000-0000000000a2',prior='diff',joined=now() where n='확인중';
do $$ declare g text:=(select title||'|'||body||'|'||cardinality(ids) from private.push_out order by at desc,ctid desc limit 1); begin if g='가입 확인이 필요해요|확인중님이 운영진 확인을 기다려요. 메뉴에서 확인해 주세요.|'||(select count(*) from public.members where op and status='ok') then raise notice 'PASS join push hold'; else raise notice 'FAIL join push hold %',g; end if; end $$;
update public.members set a=160 where n='바로온';
do $$ begin if (select count(*) from private.push_out)=2 then raise notice 'PASS join push once'; else raise notice 'FAIL join push once %',(select count(*) from private.push_out); end if; end $$;
select t.c('joined not writable','01',$q$update members set joined=now() where n='바로온'$q$,'permission denied'),t.c('joined readable','02',$q$select count(*) from members where joined is not null and status='ok'$q$,'n=1');
delete from public.members where n in('바로온','확인중');delete from private.push_out;

-- 생일 축하: 회원에게는 오늘 생일인 사람만 보이고, 알리지 않기로 한 사람은 빠진다
insert into private.settings values('push_url','http://x') on conflict do nothing;
insert into private.push_subs(endpoint,member_id,p256dh,auth) select t.ep('bd'||x),('10000000-0000-0000-0000-00000000000'||x)::uuid,repeat('a',87),repeat('b',22) from generate_series(1,3) x on conflict do nothing;
delete from public.member_info;
insert into public.member_info(member_id,phone,birth,quiet) select v.m::uuid,v.p,make_date(1992,extract(month from d+v.k)::int,extract(day from d+v.k)::int),v.q
 from (select (now() at time zone 'Asia/Seoul')::date d) x,(values(:'m1','01011112222',0,true),(:'m2','01055556666',0,false),(:'m3','01033334444',3,false)) v(m,p,k,q);
select t.c('bday seen','03',$q$select array_to_string(bdays(),',')$q$,'n='||:'m2');
select t.c('bday wait','04','select bdays()','not_member');
select t.c('bday anon','anon','select bdays()','permission denied');
select t.c('bday quiet other','03',format($q$with x as (update member_info set quiet=true where member_id='%s' returning 1) select count(*) from x$q$,:'m2'),'n=0');
select t.c('bday quiet own','02','update member_info set quiet=true','ok');
select t.c('bday hidden','03',$q$select array_to_string(bdays(),',')$q$,'n=');
select t.c('bday unquiet','02','update member_info set quiet=false','ok');
select t.c('bday push direct','02','select private.push_bday()','permission denied');
select t.c('bday ids direct','02','select private.bday_ids(current_date,true)','permission denied');
select set_config('request.jwt.claim.sub','',false);truncate private.push_out; select private.push_bday();
do $$ declare m1 uuid:='10000000-0000-0000-0000-000000000001'; m2 uuid:='10000000-0000-0000-0000-000000000002'; m3 uuid:='10000000-0000-0000-0000-000000000003'; begin
  if (select count(*) from private.push_out)=3
    and exists(select 1 from private.push_out where ids=array[m1] and title='생일 축하해요, 운영 님' and body like '오늘은 가 님도 생일이에요. Team CODE%' and url='./#home')
    and exists(select 1 from private.push_out where ids=array[m2] and title='생일 축하해요, 가 님' and body='Team CODE가 함께 축하해요. 오늘도 스트라이크 많이 치세요.')
    and exists(select 1 from private.push_out where title='오늘은 가 님 생일이에요' and body='만나면 축하해 주세요.' and m3=any(ids) and not m1=any(ids) and not m2=any(ids))
  then raise notice 'PASS bday push'; else raise notice 'FAIL bday push %',(select string_agg(title||'/'||body||'/'||cardinality(ids),' ; ') from private.push_out); end if;
  update public.member_info set quiet=true where member_id=m2; truncate private.push_out; perform private.push_bday();
  if (select count(*) from private.push_out)=2 and not exists(select 1 from private.push_out where title like '오늘은%' or body like '오늘은%') then raise notice 'PASS bday push quiet';
  else raise notice 'FAIL bday push quiet %',(select string_agg(title||'/'||body,' ; ') from private.push_out); end if;
  update public.member_info set birth='1992-02-29',quiet=false where member_id=m3; update public.member_info set birth='1990-07-01';
  update public.member_info set birth='1992-02-29' where member_id=m3;
  if m3=any(private.bday_ids('2027-02-28',false)) and not m3=any(private.bday_ids('2028-02-28',false)) and m3=any(private.bday_ids('2028-02-29',false)) and not m3=any(private.bday_ids('2027-03-01',false))
  then raise notice 'PASS bday leap'; else raise notice 'FAIL bday leap'; end if;
  truncate private.push_out; perform private.push_bday();
  if (select count(*) from private.push_out)=0 or to_char((now() at time zone 'Asia/Seoul')::date,'MMDD') in ('0701','0228','0229') then raise notice 'PASS bday none'; else raise notice 'FAIL bday none'; end if;
end $$;
delete from private.push_out; delete from private.push_subs where endpoint like '%/bd_';

-- 대회 일정과 신청 알림
insert into private.settings values('meets_key','tkey'),('meets_url','http://m') on conflict do nothing;
create function net.http_post(url text, body jsonb, timeout_milliseconds int) returns bigint language sql as $$ insert into net.q values(body) returning 1::bigint $$;
insert into private.push_subs(endpoint,member_id,p256dh,auth) select t.ep('mt'||x),('10000000-0000-0000-0000-00000000000'||x)::uuid,repeat('a',87),repeat('b',22) from generate_series(1,3) x on conflict do nothing;
select t.c('meets seeded','02','select count(*) from meets','n=29');
select t.c('meets hosts','02',$q$select string_agg(host||n,',' order by host) from (select host,count(*) n from meets group by host) x$q$,'n=b6,j14,p9');
select t.c('meets known dates','02',$q$select count(*)||'/'||count(pre_day)||'/'||count(open_time) from meets where open_day is not null$q$,'n=5/5/0');
select t.c('meets wait hidden','04','select count(*) from meets','n=0');
select t.c('meets anon','anon','select count(*) from meets','permission denied');
select t.c('meets told hidden','02','select told from meets limit 1','permission denied');
select t.c('meets no write','01',$q$update meets set title='x'$q$,'permission denied');
select t.c('meets begin member','02',$q$select svc_meets_begin('tkey')$q$,'permission denied');
select t.c('meets apply member','01',$q$select svc_meets_apply('tkey','[]')$q$,'permission denied');
select t.c('meets push member','02','select private.push_meets()','permission denied');
select t.c('meets begin bad key','svc',$q$select svc_meets_begin('nope')$q$,'n=null');
select t.c('meets begin','svc',$q$select (x->>'hosts')||jsonb_array_length(x->'meets')||(x->>'now') from svc_meets_begin('tkey','2027-01-20 10:25') x$q$,'n=["j"]292027-01-20 10:25');
select t.c('meets begin throttled','svc',$q$select svc_meets_begin('tkey','2027-01-20 10:35')$q$,'n=null');
delete from private.settings where k='meets_run';
select t.c('meets begin hourly','svc',$q$select x->>'hosts' from svc_meets_begin('tkey','2027-01-20 10:05') x$q$,'n=["j", "b", "p"]');
delete from private.settings where k='meets_run';
select t.c('meets begin apply day','svc',$q$select (x->>'hosts')||jsonb_array_length(x->'meets') from svc_meets_begin('tkey','2027-01-27 10:25') x$q$,'n=["j", "b"]28');
select t.c('meets apply bad key','svc',$q$select svc_meets_apply('nope','[{"id":"j2027-01-24","live":true}]')$q$,'n=null');
select t.c('meets apply','svc',$q$select svc_meets_apply('tkey','[{"id":"j2027-01-24","open_day":"2027-01-12","open_time":"13:00","close_day":"2027-01-12","close_time":"17:00","live":false},{"id":"zzz","live":true},{"id":"p2027-02-14","open_day":"2027-13-45"},{"id":"j2027-03-28","open_day":"2027-04-02","open_time":"13:00"},{"id":"j2027-05-23","open_day":"2026-12-01"},{"id":"p2027-04-11","pre_day":"2027-03-15","pre_time":"12:00","open_day":"2027-03-29","open_time":null,"note":"볼링장마다 접수 날이 달라요","live":true}]')$q$,'n=2');
update public.meets set told='{}'; truncate private.push_out;
select t.c('meets applied','02',$q$select open_day||' '||open_time||' '||close_day||' '||close_time||' '||live from meets where id='j2027-01-24'$q$,'n=2027-01-12 13:00:00 2027-01-12 17:00:00 false');
select t.c('meets applied pre','02',$q$select pre_day||' '||pre_time||' '||open_day||' '||coalesce(open_time::text,'-')||' '||note||' '||live from meets where id='p2027-04-11'$q$,'n=2027-03-15 12:00:00 2027-03-29 - 볼링장마다 접수 날이 달라요 true');
select t.c('meets wrong dates dropped','02',$q$select count(*) from meets where id in ('p2027-02-14','j2027-03-28','j2027-05-23') and open_day is null$q$,'n=3');
select t.c('meets apply same','svc',$q$select svc_meets_apply('tkey','[{"id":"j2027-01-24","open_day":"2027-01-12","open_time":"13:00","live":false}]')$q$,'n=0');
update public.meets set told='{}'; truncate private.push_out;
do $$ declare n int; r private.push_out; ok int:=(select count(*) from public.members where status='ok'); begin
  perform private.push_meets('2027-01-12 12:49'); if (select count(*) from private.push_out)=0 then raise notice 'PASS meets not yet'; else raise notice 'FAIL meets not yet'; end if;
  perform private.push_meets('2027-01-12 12:50'); perform private.push_meets('2027-01-12 12:55'); select * into r from private.push_out;
  if (select count(*) from private.push_out)=1 and r.title='곧 대회 접수가 시작돼요' and r.body='제84회 고객감사 페스티벌 · 13:00 시작 · 대회는 1월 24일 일요일' and r.url='./#go=https://bowlingkorea.com/tournament/apply' and cardinality(r.ids)=ok
  then raise notice 'PASS meets ten minutes before, once'; else raise notice 'FAIL meets ten minutes before, once % % % %',(select count(*) from private.push_out),r.title,r.body,r.url; end if;
  update public.meets set told='{}'; truncate private.push_out; perform private.push_meets('2027-01-12 13:30'); select * into r from private.push_out;
  if (select count(*) from private.push_out)=1 and r.title='대회 접수가 시작됐어요' then raise notice 'PASS meets learned late'; else raise notice 'FAIL meets learned late %',r.title; end if;
  update public.meets set told='{}'; truncate private.push_out; perform private.push_meets('2027-01-12 17:01'); perform private.push_meets('2027-01-13 09:00');
  if (select count(*) from private.push_out)=0 and (select told from public.meets where id='j2027-01-24')='{open}' then raise notice 'PASS meets closed is silent'; else raise notice 'FAIL meets closed is silent'; end if;
  truncate private.push_out; perform private.push_meets('2027-01-27 08:59');
  if (select count(*) from private.push_out)=0 then raise notice 'PASS meets day only waits for 9'; else raise notice 'FAIL meets day only waits for 9'; end if;
  perform private.push_meets('2027-01-27 09:00'); perform private.push_meets('2027-01-27 09:05'); select * into r from private.push_out;
  if (select count(*) from private.push_out)=1 and r.title='오늘 대회 선접수가 열려요' and r.body='제24회 브런스윅 챌린지컵 1차 지역예선 · 시작 시각은 주최 측 안내를 확인해 주세요 · 대회는 2월 21일 일요일' and r.url='./#go=https://brunswickkorea.co.kr/contest/receive_contest.html'
  then raise notice 'PASS meets day only at 9'; else raise notice 'FAIL meets day only at 9 % %',r.title,r.body; end if;
  truncate private.push_out; perform private.push_meets('2027-02-03 10:00');
  if (select title from private.push_out)='오늘 대회 접수가 열려요' and (select told from public.meets where id='b2027-02-21')='{pre,open}' then raise notice 'PASS meets open after pre'; else raise notice 'FAIL meets open after pre'; end if;
  truncate private.push_out; perform private.push_meets('2027-03-15 11:55'); select * into r from private.push_out;
  if r.title='곧 대회 선접수가 시작돼요' and r.body like '퍼펙트코리아 투어 2차 · 12:00 시작%' and r.url='./#go=https://www.perfectkorea.com/championship/list.pk?mid=H7&mn=3&smn=7' then raise notice 'PASS meets pre timed'; else raise notice 'FAIL meets pre timed % %',r.title,r.url; end if;
  truncate private.push_out; perform private.push_meets('2027-03-24 21:30');
  if (select count(*) from private.push_out)=0 and (select told from public.meets where id='b2027-04-18')='{pre}' then raise notice 'PASS meets day only late is silent'; else raise notice 'FAIL meets day only late is silent'; end if;
  update public.meets set told='{}'; truncate private.push_out; perform private.push_meets('2027-12-31 10:00');
  if (select count(*) from private.push_out)=0 then raise notice 'PASS meets past tournaments silent'; else raise notice 'FAIL meets past tournaments silent'; end if;
  truncate net.q; perform private.meets_tick('2027-01-05 10:02'); perform private.meets_tick('2027-01-05 10:07'); perform private.meets_tick('2027-01-05 03:02'); perform private.meets_tick('2027-01-05 23:01');
  if (select count(*) from net.q)=1 and (select b->>'k' from net.q)='tkey' then raise notice 'PASS meets tick pokes every ten minutes by day'; else raise notice 'FAIL meets tick pokes %',(select count(*) from net.q); end if;
end $$;
select t.c('meets mute wait','04','select meet_mute(true)','not_member');
select t.c('meets mute anon','anon','select meet_mute(true)','permission denied');
delete from public.member_info where member_id=:'m3';
select t.c('meets mute','03','select meet_mute(true)','ok');
select t.c('meets mute saved','03',$q$select phone||'/'||coalesce(birth::text,'-')||'/'||nomeet from member_info$q$,'n=/-/true');
update public.meets set told='{}'; truncate private.push_out; select private.push_meets('2027-01-27 09:00');
do $$ declare r private.push_out; begin select * into r from private.push_out;
  if not '10000000-0000-0000-0000-000000000003'=any(r.ids) and '10000000-0000-0000-0000-000000000002'=any(r.ids) then raise notice 'PASS meets muted member skipped'; else raise notice 'FAIL meets muted member skipped'; end if; end $$;
select t.c('meets unmute','03','select meet_mute(false)','ok');
select t.c('meets unmute saved','03','select nomeet from member_info','n=false');
-- 앱에 적어 둔 대회의 알림 (db/022): 회원에게는 안 보이고, 주최 측 읽기에 안 섞이고, 알림은 그 대회의 신청 주소로 간다
select t.c('meets own hidden','02','select count(*) from meets','n=29');
select t.c('meets own hidden by host','02',$q$select count(*) from meets where host='m'$q$,'n=0');
select t.c('meets own hidden op','01',$q$select count(*) from meets where id like 'm%'$q$,'n=0');
select t.c('meets own column hidden','02','select own from meets limit 1','permission denied');
select t.c('meets url hidden','02','select url from meets limit 1','permission denied');
select t.c('meets own rows','svc',$q$select count(*)||'/'||count(url)||'/'||string_agg(id,',' order by id) from meets where own$q$,'n=3/3/m2027-01-16,m2027-01-23a,m2027-01-23b');
delete from private.settings where k='meets_run';
select t.c('meets begin skips own','svc',$q$select jsonb_array_length(x->'meets')||(x->>'hosts') from svc_meets_begin('tkey','2027-01-02 10:25') x$q$,'n=29["j"]');
select t.c('meets apply skips own','svc',$q$select svc_meets_apply('tkey','[{"id":"m2027-01-16","live":true},{"id":"m2027-01-23a","open_day":"2027-01-05"}]')$q$,'n=0');
select t.c('meets own untouched','svc',$q$select string_agg(open_day||'/'||live,',' order by id) from meets where own$q$,'n=2027-01-06/false,2027-01-02/false,2027-01-02/false');
select t.c('meets bad id','svc',$q$insert into meets(id,host,day,title) values('x2027-01-01','m','2027-01-01','x')$q$,'meets_id_check');
select t.c('meets bad id tail','svc',$q$insert into meets(id,host,day,title) values('m2027-01-01ab','m','2027-01-01','x')$q$,'meets_id_check');
select t.c('meets bad host','svc',$q$insert into meets(id,host,day,title) values('m2027-01-01','x','2027-01-01','x')$q$,'meets_host_check');
select t.c('meets bad url','svc',$q$update meets set url='http://www.mkmallkorea.com/' where id='m2027-01-16'$q$,'meets_url_check');
select t.c('meets bad url no slash','svc',$q$update meets set url='https://www.mkmallkorea.com' where id='m2027-01-16'$q$,'meets_url_check');
update public.meets set told='{}'; truncate private.push_out;
do $$ declare a private.push_out; b private.push_out; c private.push_out; ok int:=(select count(*) from public.members where status='ok'); begin
  perform private.push_meets('2027-01-02 08:59'); if (select count(*) from private.push_out)=0 then raise notice 'PASS meets own not yet'; else raise notice 'FAIL meets own not yet'; end if;
  perform private.push_meets('2027-01-02 09:00'); perform private.push_meets('2027-01-02 09:05');
  select * into a from private.push_out where body like '%금촌 MK%'; select * into b from private.push_out where body like '%쌍문나이스락%';
  if (select count(*) from private.push_out)=2 and a.title='오늘 대회 접수가 열려요' and a.body='맥스 드림 투어 선발전 (금촌 MK) · 시작 시각은 주최 측 안내를 확인해 주세요 · 대회는 1월 23일 토요일' and a.url='./#go=https://band.us/@geumchon'
    and b.title='오늘 대회 접수가 열려요' and b.url='./#go=https://band.us/@ssangmunbowling812' and cardinality(a.ids)=ok and cardinality(b.ids)=ok
  then raise notice 'PASS meets own day only at 9, own link, once'; else raise notice 'FAIL meets own day only at 9 % [%] [%] [%] [%]',(select count(*) from private.push_out),a.title,a.body,a.url,b.url; end if;
  perform private.push_meets('2027-01-06 13:49'); if (select count(*) from private.push_out)=2 then raise notice 'PASS meets own timed not yet'; else raise notice 'FAIL meets own timed not yet'; end if;
  perform private.push_meets('2027-01-06 13:50'); perform private.push_meets('2027-01-06 14:05'); select * into c from private.push_out where body like 'HC컵%';
  if (select count(*) from private.push_out)=3 and c.title='곧 대회 접수가 시작돼요' and c.body='HC컵 (1/16~1/17) · 14:00 시작 · 대회는 1월 16일 토요일' and c.url='./#go=https://www.mkmallkorea.com/'
  then raise notice 'PASS meets own timed ten minutes before, own link'; else raise notice 'FAIL meets own timed % [%] [%] [%]',(select count(*) from private.push_out),c.title,c.body,c.url; end if;
  if (select string_agg(array_to_string(told,'+'),',' order by id) from public.meets where own)='open,open,open' and not exists(select 1 from public.meets where not own and told<>'{}')
  then raise notice 'PASS meets own told once each'; else raise notice 'FAIL meets own told %',(select string_agg(id||array_to_string(told,'+'),',') from public.meets where told<>'{}'); end if;
end $$;
truncate private.push_out; update public.meets set told='{}'; delete from private.push_subs where endpoint like '%/mt_';

-- 초대 링크: 값은 운영진만 받고, 새로 만들면 옛 값이 바뀐다 (db/021)
select t.c('invite seeded','svc',$q$select svc_setting('invite') ~ '^[0-9a-f]{32}$'$q$,'n=true');
select t.c('invite anon','anon','select invite_link()','permission denied');
select t.c('invite member','02','select invite_link()','forbidden');
select t.c('invite member fresh','02','select invite_link(true)','forbidden');
select t.c('invite wait','04','select invite_link()','forbidden');
select t.c('invite member private','02','select private.invite_link(false)','forbidden');
select t.c('invite member setting','02',$q$select svc_setting('invite')$q$,'permission denied');
select t.c('invite op','01','select invite_link()','n='||(select v from private.settings where k='invite'));
select t.c('invite op twice same','01','select invite_link()=invite_link()','n=true');
do $$ declare a text; b text; begin
  select v into a from private.settings where k='invite';
  perform t.c('invite op fresh','01',$q$select invite_link(true) ~ '^[0-9a-f]{32}$'$q$,'n=true');
  select v into b from private.settings where k='invite';
  if a<>b then raise notice 'PASS invite fresh changes value'; else raise notice 'FAIL invite fresh changes value'; end if; end $$;
select t.c('invite op after fresh','01','select invite_link()','n='||(select v from private.settings where k='invite'));
delete from private.settings where k='invite';
select t.c('invite remade when missing','01',$q$select invite_link() ~ '^[0-9a-f]{32}$'$q$,'n=true');
select t.c('invite remade saved','svc',$q$select svc_setting('invite') ~ '^[0-9a-f]{32}$'$q$,'n=true');
-- 대회에 나가려는 회원 (db/023): 회원끼리만 보고, 본인 것만 함수로 표시하고 지운다
select t.c('go anon read','anon','select count(*) from meet_go','permission denied'),t.c('go anon set','anon',$q$select meet_go_set('m2099-01-16',true)$q$,'permission denied'),
 t.c('go stranger read','05','select count(*) from meet_go','n=0'),t.c('go stranger set','05',$q$select meet_go_set('m2099-01-16',true)$q$,'not_member'),
 t.c('go wait set','04',$q$select meet_go_set('m2099-01-16',true)$q$,'not_member');
select t.c('go set','02',$q$select meet_go_set('m2099-01-16',true)$q$,'ok');
select t.c('go set twice','02',$q$select meet_go_set('m2099-01-16',true)$q$,'ok');
select t.c('go saved once','02',$q$select count(*)||'/'||min(member_id::text) from meet_go where meet_id='m2099-01-16'$q$,'n=1/10000000-0000-0000-0000-000000000002');
select t.c('go other member','03',$q$select meet_go_set('m2099-01-16',true)$q$,'ok'),t.c('go app only meet','03',$q$select meet_go_set('r2099-02-13a',true)$q$,'ok');
select t.c('go members see each other','02','select count(*) from meet_go','n=3'),t.c('go wait sees none','04','select count(*) from meet_go','n=0');
select t.c('go direct insert','02',$q$insert into meet_go(meet_id,member_id) values('j2099-01-01','10000000-0000-0000-0000-000000000003')$q$,'permission denied'),
 t.c('go direct delete','02','delete from meet_go','permission denied'),t.c('go direct update','02',$q$update meet_go set meet_id='j2099-01-02'$q$,'permission denied');
select t.c('go bad id','02',$q$select meet_go_set('x2099-01-16',true)$q$,'bad_meet'),t.c('go bad id long','02',$q$select meet_go_set('m2099-01-16zz',true)$q$,'bad_meet'),
 t.c('go null id','02','select meet_go_set(null,true)','bad_meet'),t.c('go bad date','02',$q$select meet_go_set('j2099-13-45',true)$q$,'bad_meet'),
 t.c('go past meet','02',$q$select meet_go_set('j2020-01-01',true)$q$,'closed'),t.c('go today','02',$q$select meet_go_set('j'||to_char(now() at time zone 'Asia/Seoul','YYYY-MM-DD'),true)$q$,'ok');
select t.c('go unset only mine','02',$q$select meet_go_set('m2099-01-16',false)$q$,'ok');
select t.c('go unset left other','03',$q$select string_agg(member_id::text,',') from meet_go where meet_id='m2099-01-16'$q$,'n=10000000-0000-0000-0000-000000000003');
select t.c('go unset missing is quiet','02',$q$select meet_go_set('p2099-05-05',false)$q$,'ok'),t.c('go unset past allowed','02',$q$select meet_go_set('j2020-01-01',false)$q$,'ok');
insert into public.meet_go(meet_id,member_id) select 'b'||to_char(date '2099-03-01'+g,'YYYY-MM-DD'),'10000000-0000-0000-0000-000000000002' from generate_series(1,59) g;
select t.c('go limit','02',$q$select meet_go_set('p2099-09-09',true)$q$,'go_full');
select t.c('go limit is per member','03',$q$select meet_go_set('p2099-09-09',true)$q$,'ok'),t.c('go unset at limit','02',$q$select meet_go_set('b2099-03-02',false)$q$,'ok');
select t.c('go room again','02',$q$select meet_go_set('p2099-09-09',true)$q$,'ok');
do $$ begin
  if (select count(*) from pg_publication_tables where pubname='supabase_realtime' and tablename='meet_go')=1 then raise notice 'PASS go realtime'; else raise notice 'FAIL go realtime'; end if;
  if not has_function_privilege('anon','public.meet_go_set(text,boolean,text)','execute') and not has_function_privilege('anon','private.meet_go_set(text,boolean,text)','execute') and has_function_privilege('authenticated','public.meet_go_set(text,boolean,text)','execute')
    then raise notice 'PASS go grants'; else raise notice 'FAIL go grants'; end if;
  insert into public.members(id,n,a,status) values('10000000-0000-0000-0000-000000000009','지울사람',150,'ok'); insert into public.meet_go(meet_id,member_id) values('j2099-01-01','10000000-0000-0000-0000-000000000009');
  delete from public.members where id='10000000-0000-0000-0000-000000000009';
  if (select count(*) from public.meet_go where member_id='10000000-0000-0000-0000-000000000009')=0 then raise notice 'PASS go removed with member'; else raise notice 'FAIL go removed with member'; end if; end $$;

-- 벙은 회원이 스스로 참석을 누른다 (db/025). 정기전과 지난 벙은 안 되고, 자기 이름만 넣고 뺀다
select set_config('request.jwt.claim.sub','',false);
insert into public.events(id,data) values('bng1',format('{"kind":"벙","title":"번개","date":"2099-05-05","by":"%s","rsvp":{"%s":"yes"}}','10000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000003')::jsonb),
 ('bng0',format('{"kind":"벙","date":"2020-05-05","by":"%s","rsvp":{}}','10000000-0000-0000-0000-000000000003')::jsonb),('reg9','{"kind":"정기전","date":"2099-05-06","fee":20000,"rsvp":{}}'::jsonb);
select t.c('bung anon','anon',$q$select rsvp('bng1','yes')$q$,'permission denied'),t.c('bung stranger','05',$q$select rsvp('bng1','yes')$q$,'not_member'),t.c('bung waiting','04',$q$select rsvp('bng1','yes')$q$,'not_member');
select t.c('bung join','02',$q$select rsvp('bng1','yes')$q$,'ok'),t.c('bung join twice','02',$q$select rsvp('bng1','yes')$q$,'ok');
select t.c('bung joined','01',$q$select (select string_agg(k,',' order by k) from jsonb_object_keys(data->'rsvp') k)||'/'||(data->'rsvp'->>'10000000-0000-0000-0000-000000000002')||'/'||(data->>'title') from events where id='bng1'$q$,'n=10000000-0000-0000-0000-000000000002,10000000-0000-0000-0000-000000000003/yes/번개');
select t.c('bung op joins too','01',$q$select rsvp('bng1','yes')$q$,'ok'),t.c('bung count','02',$q$select count(*) from events e, jsonb_object_keys(e.data->'rsvp') k where e.id='bng1'$q$,'n=3');
select t.c('bung leave','02',$q$select rsvp('bng1','')$q$,'ok'),t.c('bung leave twice','02',$q$select rsvp('bng1','')$q$,'ok');
select t.c('bung left only me','01',$q$select (select string_agg(k,',' order by k) from jsonb_object_keys(data->'rsvp') k) from events where id='bng1'$q$,'n=10000000-0000-0000-0000-000000000001,10000000-0000-0000-0000-000000000003');
select t.c('bung bad value','02',$q$select rsvp('bng1','no')$q$,'bad'),t.c('bung null value','02',$q$select rsvp('bng1',null)$q$,'bad'),t.c('bung missing','02',$q$select rsvp('nope','yes')$q$,'forbidden'),
 t.c('bung past','02',$q$select rsvp('bng0','yes')$q$,'closed'),t.c('bung past leave','02',$q$select rsvp('bng0','')$q$,'closed'),t.c('bung not 정기전','02',$q$select rsvp('reg9','yes')$q$,'forbidden'),
 t.c('bung 정기전 untouched','01',$q$select data->>'rsvp' from events where id='reg9'$q$,'n={}');
select t.c('bung host still picks','03',format($q$select event_save('bng1','{"rsvp":{"%s":"yes","%s":"yes"}}',array['rsvp'])$q$,'10000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000003'),'ok'),
 t.c('bung member cannot pick others','02',format($q$select event_save('bng1','{"rsvp":{"%s":"yes"}}',array['rsvp'])$q$,'10000000-0000-0000-0000-000000000001'),'forbidden');
do $$ begin
  if not has_function_privilege('anon','public.rsvp(text,text)','execute') and not has_function_privilege('anon','private.rsvp(text,text)','execute') and has_function_privilege('authenticated','public.rsvp(text,text)','execute') and has_function_privilege('authenticated','private.rsvp(text,text)','execute')
    then raise notice 'PASS bung grants'; else raise notice 'FAIL bung grants'; end if; end $$;
delete from public.events where id in ('bng1','bng0','reg9');
-- 내 공 (db/025): 회원끼리 보고, 본인 것만 함수로 적고 고치고, 본인 것만 지운다
\set g1 'a0000000-0000-0000-0000-000000000001'
\set g2 'a0000000-0000-0000-0000-000000000002'
select t.c('gear anon read','anon','select count(*) from gear','permission denied'),t.c('gear anon save','anon',$q$select gear_save(gen_random_uuid(),'공',15,'',false)$q$,'permission denied'),
 t.c('gear stranger read','05','select count(*) from gear','n=0'),t.c('gear stranger save','05',$q$select gear_save(gen_random_uuid(),'공',15,'',false)$q$,'not_member'),
 t.c('gear wait save','04',$q$select gear_save(gen_random_uuid(),'공',15,'',false)$q$,'not_member');
select t.c('gear save','02',$q$select gear_save('a0000000-0000-0000-0000-000000000001','  하이퍼셀  ',15,' 주력 ',true)$q$,'ok');
select t.c('gear saved trimmed','03',$q$select n||'/'||lb||'/'||note||'/'||main||'/'||member_id from gear where id='a0000000-0000-0000-0000-000000000001'$q$,'n=하이퍼셀/15/주력/true/10000000-0000-0000-0000-000000000002');
select t.c('gear second main','02',$q$select gear_save('a0000000-0000-0000-0000-000000000002','스페어볼',null,null,true)$q$,'ok');
select t.c('gear one main','02',$q$select string_agg(n,',' order by n)||'/'||count(*) from gear where main$q$,'n=스페어볼/1'),t.c('gear no weight','02',$q$select coalesce(lb::text,'없음')||'/'||note from gear where id='a0000000-0000-0000-0000-000000000002'$q$,'n=없음/');
select t.c('gear edit own','02',$q$select gear_save('a0000000-0000-0000-0000-000000000001','하이퍼셀 퓨전',14,'',false)$q$,'ok');
select t.c('gear edited in place','03',$q$select count(*)||'/'||max(n)||'/'||min(lb) from gear$q$,'n=2/하이퍼셀 퓨전/14');
select t.c('gear edit others','03',$q$select gear_save('a0000000-0000-0000-0000-000000000001','남의 공',15,'',false)$q$,'forbidden'),t.c('gear main stays per member','03',$q$select gear_save('a0000000-0000-0000-0000-000000000003','내 공',15,'',true)$q$,'ok');
select t.c('gear mains','02',$q$select string_agg(n,',' order by n) from gear where main$q$,'n=내 공,스페어볼');
select t.c('gear blank name','02',$q$select gear_save(gen_random_uuid(),'   ',15,'',false)$q$,'bad'),t.c('gear null id','02',$q$select gear_save(null,'공',15,'',false)$q$,'bad'),
 t.c('gear long name','02',format($q$select gear_save(gen_random_uuid(),'%s',15,'',false)$q$,repeat('가',31)),'gear_n_check'),t.c('gear light','02',$q$select gear_save(gen_random_uuid(),'공',5,'',false)$q$,'gear_lb_check'),
 t.c('gear heavy','02',$q$select gear_save(gen_random_uuid(),'공',17,'',false)$q$,'gear_lb_check'),t.c('gear long note','02',format($q$select gear_save(gen_random_uuid(),'공',15,'%s',false)$q$,repeat('가',61)),'gear_note_check');
select t.c('gear direct insert','02',$q$insert into gear(id,member_id,n) values(gen_random_uuid(),'10000000-0000-0000-0000-000000000002','몰래')$q$,'permission denied'),t.c('gear direct update','02',$q$update gear set n='몰래'$q$,'permission denied');
select t.c('gear delete others','03',$q$with d as (delete from gear where id='a0000000-0000-0000-0000-000000000001' returning 1) select count(*) from d$q$,'n=0'),t.c('gear still there','02','select count(*) from gear','n=3');
select t.c('gear delete own','02',$q$with d as (delete from gear where id='a0000000-0000-0000-0000-000000000002' returning 1) select count(*) from d$q$,'n=1');
insert into public.gear(id,member_id,n) select gen_random_uuid(),'10000000-0000-0000-0000-000000000002','공'||g from generate_series(1,49) g;
select t.c('gear limit','02',$q$select gear_save(gen_random_uuid(),'아홉째',15,'',false)$q$,'gear_full'),t.c('gear edit at limit','02',$q$select gear_save('a0000000-0000-0000-0000-000000000001','하이퍼셀',15,'',true)$q$,'ok'),
 t.c('gear limit is per member','03',$q$select gear_save(gen_random_uuid(),'둘째',14,'',false)$q$,'ok');
-- 장부 (db/025): 운영진만 읽고, 함수로만 적고, 운영진만 지운다
delete from public.ledger; -- 앞의 입금 확인 점검이 저절로 적은 줄(db/028)을 치우고 시작한다
select t.c('ledger anon read','anon','select count(*) from ledger','permission denied'),t.c('ledger anon save','anon',$q$select ledger_save(gen_random_uuid(),'2099-01-02','out','레인비',50000)$q$,'permission denied'),
 t.c('ledger member save','02',$q$select ledger_save(gen_random_uuid(),'2099-01-02','out','레인비',50000)$q$,'forbidden'),t.c('ledger stranger save','05',$q$select ledger_save(gen_random_uuid(),'2099-01-02','out','레인비',50000)$q$,'not_member');
select t.c('ledger op save','01',$q$select ledger_save('b0000000-0000-0000-0000-000000000001','2099-01-02','out','  레인비  ',50000)$q$,'ok');
select t.c('ledger op read','01',$q$select t||'/'||amt||'/'||io||'/'||day||'/'||by from ledger$q$,'n=레인비/50000/out/2099-01-02/10000000-0000-0000-0000-000000000001'),
 t.c('ledger member sees none','02','select count(*) from ledger','n=0'),t.c('ledger stranger sees none','05','select count(*) from ledger','n=0');
select t.c('ledger op edit','01',$q$select ledger_save('b0000000-0000-0000-0000-000000000001','2099-01-03','in','회비',30000)$q$,'ok');
select t.c('ledger edited in place','01',$q$select count(*)||'/'||max(t)||'/'||max(amt)||'/'||max(io)||'/'||max(day) from ledger$q$,'n=1/회비/30000/in/2099-01-03');
select t.c('ledger bad io','01',$q$select ledger_save(gen_random_uuid(),'2099-01-02','x','레인비',1)$q$,'ledger_io_check'),t.c('ledger zero','01',$q$select ledger_save(gen_random_uuid(),'2099-01-02','out','레인비',0)$q$,'ledger_amt_check'),
 t.c('ledger minus','01',$q$select ledger_save(gen_random_uuid(),'2099-01-02','out','레인비',-5)$q$,'ledger_amt_check'),t.c('ledger blank','01',$q$select ledger_save(gen_random_uuid(),'2099-01-02','out','  ',1)$q$,'bad'),
 t.c('ledger no day','01',$q$select ledger_save(gen_random_uuid(),null,'out','레인비',1)$q$,'bad'),t.c('ledger old day','01',$q$select ledger_save(gen_random_uuid(),'1999-01-02','out','레인비',1)$q$,'ledger_day_check'),
 t.c('ledger long','01',format($q$select ledger_save(gen_random_uuid(),'2099-01-02','out','%s',1)$q$,repeat('가',41)),'ledger_t_check');
select t.c('ledger direct insert','01',$q$insert into ledger(id,day,io,t,amt) values(gen_random_uuid(),'2099-01-02','out','몰래',1)$q$,'permission denied'),t.c('ledger direct update','01','update ledger set amt=1','permission denied');
select t.c('ledger member delete','02',$q$with d as (delete from ledger returning 1) select count(*) from d$q$,'n=0'),t.c('ledger op delete','01',$q$with d as (delete from ledger returning 1) select count(*) from d$q$,'n=1');
select t.c('ledger writer leaves','01',$q$select ledger_save('b0000000-0000-0000-0000-000000000002','2099-02-02','out','상품',20000)$q$,'ok');
-- 입금 확인을 누르면 장부에 저절로 적힌다 (db/028). 걷는 돈이나 정기전마다, 확인한 날마다 한 줄. 취소하면 그 사람 몫만 빠진다
delete from public.ledger where t<>'상품';
insert into public.bills(id,t,amt) values('20000000-0000-0000-0000-0000000000a1','1월 회비',20000);
insert into public.bill_people values('20000000-0000-0000-0000-0000000000a1',:'m2'),('20000000-0000-0000-0000-0000000000a1',:'m3');
select t.c('auto member sent','02',$q$select bill_sent('20000000-0000-0000-0000-0000000000a1',true)$q$,'ok'),t.c('auto sent writes nothing','01','select count(*) from ledger where src is not null','n=0');
select t.c('auto member cannot confirm','02',$q$with x as (update bill_people set st='ok' where bill_id='20000000-0000-0000-0000-0000000000a1' returning 1) select count(*) from x$q$,'n=0'),t.c('auto still nothing','01','select count(*) from ledger where src is not null','n=0');
select t.c('auto op confirm','01',format($q$update bill_people set st='ok' where bill_id='20000000-0000-0000-0000-0000000000a1' and member_id='%s'$q$,:'m2'),'ok');
select t.c('auto line','01',format($q$select t||'/'||amt||'/'||io||'/'||(day=(now() at time zone 'Asia/Seoul')::date)||'/'||src||'/'||(who->>'%s')||'/'||by from ledger where src is not null$q$,:'m2'),'n=1월 회비/20000/in/true/b:20000000-0000-0000-0000-0000000000a1/20000/'||:'m1'),
 t.c('auto member sees none','02','select count(*) from ledger','n=0'),t.c('auto stranger sees none','05','select count(*) from ledger','n=0');
select t.c('auto second confirm','01',format($q$update bill_people set st='ok' where bill_id='20000000-0000-0000-0000-0000000000a1' and member_id='%s'$q$,:'m3'),'ok');
select t.c('auto same line grows','01',$q$select count(*)||'/'||max(amt)||'/'||(select count(*) from jsonb_object_keys((select who from ledger where src is not null))) from ledger where src is not null$q$,'n=1/40000/2');
select t.c('auto edit blocked','01',$q$select ledger_save((select id from ledger where src is not null),'2099-01-01','in','고침',1)$q$,'ledger_auto'),t.c('auto edit blocked kept','01','select max(amt) from ledger where src is not null','n=40000'),
 t.c('auto direct update','01','update ledger set amt=1 where src is not null','permission denied'),t.c('auto fn direct','01',$q$select private.ledger_auto('b:x','t','m',1,true)$q$,'permission denied'),t.c('auto fn anon','anon',$q$select private.ledger_auto('b:x','t','m',1,true)$q$,'permission denied');
select t.c('auto cancel one','01',format($q$update bill_people set st='' where bill_id='20000000-0000-0000-0000-0000000000a1' and member_id='%s'$q$,:'m2'),'ok');
select t.c('auto cancel takes share','01',format($q$select amt||'/'||(who ? '%s') from ledger where src is not null$q$,:'m2'),'n=20000/false');
select t.c('auto cancel to sent','01',format($q$update bill_people set st='sent' where bill_id='20000000-0000-0000-0000-0000000000a1' and member_id='%s'$q$,:'m3'),'ok'),t.c('auto empty line removed','01','select count(*) from ledger where src is not null','n=0');
-- 다른 날에 확인하면 줄이 따로 생기고, 취소하면 그 사람이 든 줄에서 빠진다
select t.c('auto day one','01',format($q$update bill_people set st='ok' where bill_id='20000000-0000-0000-0000-0000000000a1' and member_id='%s'$q$,:'m3'),'ok');
update public.ledger set day=day-1 where src is not null;
select t.c('auto day two','01',format($q$update bill_people set st='ok' where bill_id='20000000-0000-0000-0000-0000000000a1' and member_id='%s'$q$,:'m2'),'ok'),t.c('auto two lines','01','select count(*)||$$/$$||sum(amt) from ledger where src is not null','n=2/40000');
select t.c('auto cancel older','01',format($q$update bill_people set st='' where bill_id='20000000-0000-0000-0000-0000000000a1' and member_id='%s'$q$,:'m3'),'ok'),
 t.c('auto older line gone','01',$q$select count(*)||'/'||max(amt)||'/'||bool_and(day=(now() at time zone 'Asia/Seoul')::date) from ledger where src is not null$q$,'n=1/20000/true');
-- 줄을 지워도 입금 확인은 그대로이고, 그 뒤에 취소해도 탈이 없다
select t.c('auto op delete','01','with d as (delete from ledger where src is not null returning 1) select count(*) from d','n=1'),t.c('auto confirm kept','01',$q$select count(*) from bill_people where bill_id='20000000-0000-0000-0000-0000000000a1' and st='ok'$q$,'n=1');
select t.c('auto cancel after delete','01',format($q$update bill_people set st='' where bill_id='20000000-0000-0000-0000-0000000000a1' and member_id='%s'$q$,:'m2'),'ok'),t.c('auto nothing left','01','select count(*) from ledger where src is not null','n=0');
-- 장부에 적다가 잘못돼도 입금 확인은 된다
alter table public.ledger add constraint tmp_fail check (src is null or src not like 'b:%');
select t.c('auto failure does not block','01',format($q$update bill_people set st='ok' where bill_id='20000000-0000-0000-0000-0000000000a1' and member_id='%s'$q$,:'m2'),'ok'),
 t.c('auto failure confirm saved','01',$q$select count(*)||'/'||(select count(*) from ledger where src is not null) from bill_people where bill_id='20000000-0000-0000-0000-0000000000a1' and st='ok'$q$,'n=1/0');
alter table public.ledger drop constraint tmp_fail;
-- 정기전 참가비: 일정 이름과 날짜로 적는다. 참가비가 없거나 정기전이 아니면 안 적는다
select t.c('auto ev make','01',$q$select event_save('evfee1','{"kind":"정기전","date":"2099-05-05","fee":15000,"title":"  신년 정기전  "}')$q$,'ok');
select t.c('auto ev sent','02',$q$select pay_sent('evfee1',true)$q$,'ok'),t.c('auto ev sent writes nothing','01',$q$select count(*) from ledger where src like 'e:%'$q$,'n=0');
select t.c('auto ev confirm','01',format($q$select event_save('evfee1','{"pay":{"%s":"ok"}}')$q$,:'m2'),'ok');
select t.c('auto ev line','01',format($q$select t||'/'||amt||'/'||src||'/'||(who->>'%s')||'/'||by from ledger where src like 'e:%%'$q$,:'m2'),'n=신년 정기전 참가비 5/5/15000/e:evfee1/15000/'||:'m1');
select t.c('auto ev other save','01',$q$select event_save('evfee1','{"memo":"메모만 고침"}')$q$,'ok'),t.c('auto ev untouched','01',$q$select count(*)||'/'||max(amt) from ledger where src like 'e:%'$q$,'n=1/15000');
select t.c('auto ev second','01',format($q$select event_save('evfee1','{"pay":{"%s":"ok"}}')$q$,:'m3'),'ok'),t.c('auto ev grows','01',$q$select count(*)||'/'||max(amt) from ledger where src like 'e:%'$q$,'n=1/30000');
select t.c('auto ev cancel','01',format($q$select event_save('evfee1','{"pay":{"%s":""}}')$q$,:'m2'),'ok'),t.c('auto ev shrinks','01',$q$select count(*)||'/'||max(amt) from ledger where src like 'e:%'$q$,'n=1/15000');
select t.c('auto ev cancel last','01',format($q$select event_save('evfee1','{"pay":{"%s":"sent"}}')$q$,:'m3'),'ok'),t.c('auto ev line gone','01',$q$select count(*) from ledger where src like 'e:%'$q$,'n=0');
select t.c('auto ev free','01',$q$select event_save('evfee1','{"fee":0}')$q$,'ok'),t.c('auto ev free confirm','01',format($q$select event_save('evfee1','{"pay":{"%s":"ok"}}')$q$,:'m2'),'ok'),t.c('auto ev free writes nothing','01',$q$select count(*) from ledger where src like 'e:%'$q$,'n=0');
select t.c('auto bung make','02',$q$select event_save('bungfee1','{"kind":"벙","date":"2099-05-06","fee":5000}')$q$,'ok'),t.c('auto bung host confirm','02',format($q$select event_save('bungfee1','{"pay":{"%s":"ok"}}')$q$,:'m2'),'ok'),
 t.c('auto bung writes nothing','01',$q$select count(*) from ledger where src like 'e:%'$q$,'n=0');
delete from public.bill_people where bill_id='20000000-0000-0000-0000-0000000000a1'; delete from public.bills where id='20000000-0000-0000-0000-0000000000a1'; delete from public.events where id in ('evfee1','bungfee1'); delete from public.ledger where src is not null;
-- 나갈 대회 전날 알림 (db/025): 이름을 같이 적어 두고, 전날 한 번만 본인에게 간다
select t.c('go title','03',$q$select meet_go_set('r2099-06-06',true,E'  새해맞이\n오픈  ')$q$,'ok'),t.c('go title long','03',format($q$select meet_go_set('r2099-06-07',true,'%s')$q$,repeat('가',200)),'ok'),
 t.c('go no title','03',$q$select meet_go_set('r2099-06-08',true)$q$,'ok'),t.c('go blank title','03',$q$select meet_go_set('r2099-06-09',true,'   ')$q$,'ok');
select t.c('go title saved','03',$q$select title from meet_go where meet_id='r2099-06-06'$q$,'n=새해맞이 오픈'),t.c('go title cut','03',$q$select char_length(title) from meet_go where meet_id='r2099-06-07'$q$,'n=80'),
 t.c('go title empty','03',$q$select coalesce(max(title),'없음')||count(*) from meet_go where meet_id in ('r2099-06-08','r2099-06-09')$q$,'n=없음2'),
 t.c('go told hidden default','03',$q$select bool_or(told)::text from meet_go$q$,'n=false'),t.c('go told not writable','03',$q$update meet_go set told=true$q$,'permission denied'),
 t.c('eve direct','02','select private.push_meet_eve()','permission denied'),t.c('eve anon','anon','select private.push_meet_eve()','permission denied');
do $$ declare tm text:=to_char((now() at time zone 'Asia/Seoul')::date+1,'YYYY-MM-DD'); af text:=to_char((now() at time zone 'Asia/Seoul')::date+2,'YYYY-MM-DD');
  m2 uuid:='10000000-0000-0000-0000-000000000002'; m3 uuid:='10000000-0000-0000-0000-000000000003'; m1 uuid:='10000000-0000-0000-0000-000000000001'; r private.push_out; begin
  perform set_config('request.jwt.claim.sub','',false);
  delete from public.meet_go; truncate private.push_out; delete from private.push_subs;
  insert into private.push_subs(endpoint,member_id,p256dh,auth) select t.ep('eve'||right(x::text,1)),x,repeat('a',87),repeat('b',22) from unnest(array[m1,m2,m3]) x;
  insert into public.meets(id,host,day,title) values('j'||tm,'j',tm::date,'진승 오픈');
  insert into public.meet_go(meet_id,member_id,title,at) values('j'||tm,m2,null,now()-interval '3 minutes'),('j'||tm,m3,'앱이 적어 둔 이름',now()-interval '2 minutes'),
    ('r'||tm||'a',m2,'로드필드 주말리그',now()-interval '1 minute'),('b'||af,m2,'모레 대회',now()),('m'||tm,m1,null,now());
  perform private.push_meet_eve();
  if (select count(*) from private.push_out)=4 and (select bool_and(title='내일은 대회 날이에요' and url='./#meets' and cardinality(ids)=1) from private.push_out) then raise notice 'PASS eve one each'; else raise notice 'FAIL eve one each %',(select count(*) from private.push_out); end if;
  select * into r from private.push_out where ids=array[m2] and body like '진승%';
  if r.body='진승 오픈 · 같이 나가는 회원 나' then raise notice 'PASS eve title from meets and friend'; else raise notice 'FAIL eve title from meets and friend [%]',r.body; end if;
  select * into r from private.push_out where ids=array[m3];
  if r.body='앱이 적어 둔 이름 · 같이 나가는 회원 가' then raise notice 'PASS eve title from app'; else raise notice 'FAIL eve title from app [%]',r.body; end if;
  select * into r from private.push_out where ids=array[m2] and body like '로드필드%';
  if r.body='로드필드 주말리그' then raise notice 'PASS eve alone'; else raise notice 'FAIL eve alone [%]',r.body; end if;
  select * into r from private.push_out where ids=array[m1];
  if r.body='나가기로 표시한 대회' then raise notice 'PASS eve unknown title'; else raise notice 'FAIL eve unknown title [%]',r.body; end if;
  if (select count(*) from public.meet_go where told)=4 and not (select told from public.meet_go where meet_id='b'||af) then raise notice 'PASS eve marks told'; else raise notice 'FAIL eve marks told'; end if;
  perform private.push_meet_eve();
  if (select count(*) from private.push_out)=4 then raise notice 'PASS eve once'; else raise notice 'FAIL eve once %',(select count(*) from private.push_out); end if;
  perform private.push_meet_eve(af::date);
  if (select count(*) from private.push_out)=5 and (select body from private.push_out where body like '모레%')='모레 대회' then raise notice 'PASS eve next day later'; else raise notice 'FAIL eve next day later'; end if;
  update public.meet_go set told=false; truncate private.push_out; update public.members set status='wait' where id=m3;
  perform private.push_daily();
  if (select count(*) from private.push_out where title='내일은 대회 날이에요')=3 and (select body from private.push_out where ids=array[m2] and body like '진승%')='진승 오픈' then raise notice 'PASS eve rides daily and skips waiting'; else raise notice 'FAIL eve rides daily and skips waiting %',(select count(*) from private.push_out); end if;
  update public.members set status='ok' where id=m3;
end $$;
do $$ begin
  if (select count(*) from pg_publication_tables where pubname='supabase_realtime' and tablename in ('gear','ledger'))=2 then raise notice 'PASS gear ledger realtime'; else raise notice 'FAIL gear ledger realtime'; end if;
  if not has_function_privilege('anon','public.gear_save(uuid,text,int,text,boolean)','execute') and not has_function_privilege('anon','private.gear_save(uuid,text,int,text,boolean)','execute') and has_function_privilege('authenticated','public.gear_save(uuid,text,int,text,boolean)','execute')
    and not has_function_privilege('anon','public.ledger_save(uuid,date,text,text,int)','execute') and not has_function_privilege('anon','private.ledger_save(uuid,date,text,text,int)','execute') and has_function_privilege('authenticated','public.ledger_save(uuid,date,text,text,int)','execute')
    and not has_function_privilege('authenticated','private.push_meet_eve(date)','execute') and not has_function_privilege('anon','private.push_meet_eve(date)','execute')
    then raise notice 'PASS gear ledger grants'; else raise notice 'FAIL gear ledger grants'; end if;
  insert into public.members(id,n,a,status) values('10000000-0000-0000-0000-000000000009','지울사람',150,'ok'); insert into public.gear(id,member_id,n) values(gen_random_uuid(),'10000000-0000-0000-0000-000000000009','공');
  insert into public.ledger(id,day,io,t,amt,by) values(gen_random_uuid(),'2099-03-03','out','간식','9000','10000000-0000-0000-0000-000000000009');
  delete from public.members where id='10000000-0000-0000-0000-000000000009';
  if (select count(*) from public.gear where member_id='10000000-0000-0000-0000-000000000009')=0 and (select count(*) from public.ledger where t='간식' and by is null)=1 then raise notice 'PASS gear removed and ledger kept with member'; else raise notice 'FAIL gear removed and ledger kept with member'; end if; end $$;
do $$ declare m uuid:='10000000-0000-0000-0000-000000000031'; o uuid:='10000000-0000-0000-0000-000000000032'; a1 text; begin
  insert into public.members(id,n,a,status) values(m,'에버따라',185,'ok'),(o,'다른사람',150,'ok');
  insert into public.events(id,data) select x.id,jsonb_build_object('kind',x.k,'date',x.d,'games',2,'players',jsonb_build_object(m::text,jsonb_build_object('n','에버따라','a',200,'h',0,'s',x.s1),o::text,jsonb_build_object('n','다른사람','a',150,'h',0,'s',x.s2)),'sides','{"z":{"n":"총핀"}}'::jsonb)
    from (values('afnew','벙','2099-05-01','{}'::jsonb,'{"g0":""}'::jsonb),('afplay','벙','2099-05-02','{}','{"g0":"150"}'),('afold','벙','2020-05-01','{}','{}')) x(id,k,d,s1,s2);
  update public.members set a=190 where id=m;
  if (select data->'players'->m::text->>'a'='190' and data->'players'->o::text->>'a'='150' and data->'sides'->'z'->>'n'='총핀' from public.events where id='afnew') then raise notice 'PASS avg follows empty board'; else raise notice 'FAIL avg follows empty board'; end if;
  if (select count(*) from public.events where id in('afplay','afold') and data->'players'->m::text->>'a'='200')=2 then raise notice 'PASS avg keeps started and past boards'; else raise notice 'FAIL avg keeps started and past boards'; end if;
  insert into public.events(id,data) values('afreal',jsonb_build_object('kind','정기전','date','2020-06-01','games',2,'players',jsonb_build_object(m::text,'{"n":"에버따라","a":190,"s":{"g0":"170"}}'::jsonb)));
  update public.members set a=210 where id=m;
  if (select data->'players'->m::text->>'a' from public.events where id='afnew')='190' then raise notice 'PASS typed avg ignored when played'; else raise notice 'FAIL typed avg ignored when played'; end if;
  delete from public.events where id in('afnew','afplay','afold','afreal'); delete from public.members where id in(m,o);
end $$;
insert into public.events(id,data) select x.id,jsonb_build_object('kind','정기전','date',x.d,'games',2,'players',jsonb_build_object(:'m2'::text,'{"n":"가","s":{"g0":"190"}}'::jsonb,:'m3'::text,'{"n":"나","s":{"g0":"180"}}'::jsonb)) from (values('cvnow',private.today()),('cvold','2020-01-01'),('cvnext','2099-01-01')) x(id,d);
select t.c('cover own','02',$q$select cover_set('cvnow',0,true)$q$,'ok'),t.c('cover kept','03',format($q$select (data->'ac'->'%s'->>'g0')::int+(data->'players'->'%s'->'s'->>'g0')::int from events where id='cvnow'$q$,:'m2',:'m2'),'n=191'),t.c('cover off','02',$q$select cover_set('cvnow',0,false)$q$,'ok'),
 t.c('cover no score','02',$q$select cover_set('cvnow',1,true)$q$,'bad'),t.c('cover bad game','02',$q$select cover_set('cvnow',5,true)$q$,'bad'),t.c('cover null','02',$q$select cover_set('cvnow',null,true)$q$,'bad'),
 t.c('cover not on board','01',$q$select cover_set('cvnow',0,true)$q$,'forbidden'),t.c('cover past','02',$q$select cover_set('cvold',0,true)$q$,'closed'),t.c('cover future','02',$q$select cover_set('cvnext',0,true)$q$,'closed'),t.c('cover wait','04',$q$select cover_set('cvnow',0,true)$q$,'not_member'),
 t.c('cover by save','02',format($q$select event_save('cvnow','{"ac":{"%s":{"g0":1}}}')$q$,:'m3'),'forbidden');

-- 볼도감 (db/033)
select t.c('ball anon read','anon','select count(*) from balls','permission denied'),t.c('ball anon save','anon',$q$select ball_save('x1','{"ko":"공","br":"가"}')$q$,'permission denied'),
 t.c('ball stranger read','05','select count(*) from balls','n=0'),t.c('ball member save','02',$q$select ball_save('x1','{"ko":"공","br":"가"}')$q$,'forbidden'),t.c('ball member direct','02',$q$insert into balls(id,br,ko) values('x1','가','공')$q$,'permission denied');
select t.c('ball op save','01',$q$select ball_save('x1','{"ko":" 시험 공 ","en":"Test","br":"시험","cv":"펄","sym":false,"yr":2026,"sp":{"15":[2.48,0.05,0.017],"14":[2.5,null]},"url":"https://a.kr/1"}')$q$,'ok');
select t.c('ball member read','02',$q$select ko||'/'||br||'/'||sym||'/'||(sp->'15'->>1) from balls where id='x1'$q$,'n=시험 공/시험/false/0.05');
update balls set cpic='corea1' where id='x1';
do $$ begin update balls set cpic='../x' where id='x1'; raise notice 'FAIL ball core bad name'; exception when check_violation then raise notice 'PASS ball core bad name'; end $$;
select t.c('ball core member','02',$q$update balls set cpic='a' where id='x1'$q$,'permission denied');
select t.c('ball core op save','01',$q$select ball_save('x1','{"ko":" 시험 공 ","en":"Test","br":"시험","cv":"펄","sym":false,"yr":2026,"sp":{"15":[2.48,0.05,0.017],"14":[2.5,null]},"url":"https://a.kr/1"}')$q$,'ok');select t.c('ball core kept','02',$q$select cpic from balls where id='x1'$q$,'n=corea1');
select t.c('ball bad rg','01',$q$select ball_save('x2','{"ko":"공","br":"가","sp":{"15":[1.2]}}')$q$,'balls_sp_check'),t.c('ball bad weight','01',$q$select ball_save('x2','{"ko":"공","br":"가","sp":{"9":[2.5]}}')$q$,'balls_sp_check'),
 t.c('ball sp text','01',$q$select ball_save('x2','{"ko":"공","br":"가","sp":{"15":["<b>"]}}')$q$,'balls_sp_check'),t.c('ball bad url','01',$q$select ball_save('x2','{"ko":"공","br":"가","url":"javascript:alert(1)"}')$q$,'balls_url_check'),
 t.c('ball bad cover','01',$q$select ball_save('x2','{"ko":"공","br":"가","cv":"나무"}')$q$,'balls_cv_check'),t.c('ball no name','01',$q$select ball_save('x2','{"ko":" ","br":"가"}')$q$,'bad'),t.c('ball bad id','01',$q$select ball_save('X 2','{"ko":"공","br":"가"}')$q$,'balls_id_check');
delete from public.gear where member_id='10000000-0000-0000-0000-000000000002';
select t.c('gear from ball','02',$q$select gear_from('b0000000-0000-0000-0000-000000000001','x1',15,true)$q$,'ok'),t.c('gear from none','02',$q$select gear_from(gen_random_uuid(),'nope',15,false)$q$,'no_ball'),t.c('gear from stranger','05',$q$select gear_from(gen_random_uuid(),'x1',15,false)$q$,'not_member'),
 t.c('gear from taken id','03',$q$select gear_from('b0000000-0000-0000-0000-000000000001','x1',15,false)$q$,'bad');
select t.c('gear linked','03',$q$select n||'/'||lb||'/'||ball||'/'||main from gear where id='b0000000-0000-0000-0000-000000000001'$q$,'n=시험 공/15/x1/true');
select t.c('old gear_save keeps link','02',$q$select gear_save('b0000000-0000-0000-0000-000000000001','내 별명',14,'메모',true)$q$,'ok'),t.c('link kept','02',$q$select n||'/'||ball from gear where id='b0000000-0000-0000-0000-000000000001'$q$,'n=내 별명/x1');
select t.c('ball member del','02',$q$select ball_del('x1')$q$,'forbidden'),t.c('ball op del','01',$q$select ball_del('x1')$q$,'ok'),t.c('gear stays after ball del','02',$q$select n||'/'||coalesce(ball,'없음') from gear where id='b0000000-0000-0000-0000-000000000001'$q$,'n=내 별명/없음');
select t.c('ball pic up member','02',$q$insert into storage.objects(bucket_id,name) values('balls','x1.webp')$q$,'row-level security'),t.c('ball pic up op','01',$q$insert into storage.objects(bucket_id,name) values('balls','x1.webp')$q$,'ok'),
 t.c('ball pic bad name','01',$q$insert into storage.objects(bucket_id,name) values('balls','a/x1.html')$q$,'row-level security');
select t.c('ball pic see','02',$q$select count(*) from storage.objects where bucket_id='balls'$q$,'n=1'),t.c('ball pic stranger','05',$q$select count(*) from storage.objects where bucket_id='balls'$q$,'n=0'),t.c('ball pic del member','02',$q$with d as (delete from storage.objects where bucket_id='balls' returning 1) select count(*) from d$q$,'n=0');
-- 마이볼백 (034)
delete from public.gear where member_id in (:'m2',:'m3');delete from public.events where id in ('evgb','evgo');
insert into public.events values('evgb',jsonb_build_object('kind','정기전','date','2026-01-05','by',:'m1','games',3,'teams',0,'players',jsonb_build_object(:'m2',jsonb_build_object('n','가','s','{"g0":"200"}'::jsonb)))),('evgo',jsonb_build_object('kind','회식','date','2026-01-05','by',:'m1'));
select t.c('bag gear','02',$q$select gear_save('c0000000-0000-0000-0000-000000000001','하나',15,'',true)$q$,'ok'),t.c('bag gear 2','02',$q$select gear_save('c0000000-0000-0000-0000-000000000002','둘',14,'',false)$q$,'ok'),t.c('bag gear other','03',$q$select gear_save('c0000000-0000-0000-0000-000000000003','남',15,'',true)$q$,'ok');
select t.c('bag anon','anon',$q$select gear_edit('c0000000-0000-0000-0000-000000000001','{}')$q$,'permission denied'),t.c('bag stranger','05',$q$select gear_edit('c0000000-0000-0000-0000-000000000001','{}')$q$,'not_member'),t.c('bag others','03',$q$select gear_edit('c0000000-0000-0000-0000-000000000001','{"n":"x"}')$q$,'forbidden'),t.c('bag op others','01',$q$select gear_edit('c0000000-0000-0000-0000-000000000001','{"off":true}')$q$,'forbidden'),t.c('bag none','02',$q$select gear_edit(gen_random_uuid(),'{"n":"x"}')$q$,'bad');
select t.c('bag edit','02',$q$select gear_edit('c0000000-0000-0000-0000-000000000001','{"lay":[45,4.5,35],"buy":"2026-10-12","t":" 중간 "}')$q$,'ok');
select t.c('bag edited','03',$q$select n||'/'||lb||'/'||note||'/'||main||'/'||array_to_string(lay,'x') from gear where id='c0000000-0000-0000-0000-000000000001'$q$,'n=하나/15/중간/true/45x4.5x35');
select t.c('bag buy own','02',$q$select string_agg(buy::text,',') from gear_own$q$,'n=2026-10-12'),t.c('bag buy hidden','03',$q$select count(*) from gear_own$q$,'n=0'),t.c('bag buy hidden op','01',$q$select count(*) from gear_own$q$,'n=0');
select t.c('bag lay two','02',$q$select gear_edit('c0000000-0000-0000-0000-000000000001','{"lay":[45,4]}')$q$,'gear_lay_check'),t.c('bag lay big','02',$q$select gear_edit('c0000000-0000-0000-0000-000000000001','{"lay":[45,7,35]}')$q$,'gear_lay_check'),t.c('bag lay null','02',$q$select gear_edit('c0000000-0000-0000-0000-000000000001','{"lay":[45,null,35]}')$q$,'gear_lay_check'),t.c('bag name blank','02',$q$select gear_edit('c0000000-0000-0000-0000-000000000001','{"n":" "}')$q$,'bad'),t.c('bag no ball','02',$q$select gear_edit('c0000000-0000-0000-0000-000000000001','{"ball":"nope"}')$q$,'no_ball');
select t.c('bag clear','02',$q$select gear_edit('c0000000-0000-0000-0000-000000000001','{"lay":null,"buy":""}')$q$,'ok');select t.c('bag cleared','02',$q$select (select count(*) from gear_own)||'/'||coalesce(lay::text,'없음')||'/'||main from gear where id='c0000000-0000-0000-0000-000000000001'$q$,'n=0/없음/true');
select t.c('bag off','02',$q$select gear_edit('c0000000-0000-0000-0000-000000000001','{"off":true}')$q$,'ok');select t.c('bag off drops main','02',$q$select off||'/'||main from gear where id='c0000000-0000-0000-0000-000000000001'$q$,'n=true/false');
select t.c('bag old save on off','02',$q$select gear_save('c0000000-0000-0000-0000-000000000001','하나',15,'',true)$q$,'ok');select t.c('bag main brings back','02',$q$select off||'/'||main from gear where id='c0000000-0000-0000-0000-000000000001'$q$,'n=false/true');
select t.c('bag main moves','02',$q$select gear_edit('c0000000-0000-0000-0000-000000000002','{"main":true}')$q$,'ok');select t.c('bag one main','02',$q$select string_agg(n,',' order by n) from gear where main$q$,'n=남,둘');
select t.c('surf add','02',$q$select gear_surf_add('d0000000-0000-0000-0000-000000000001','c0000000-0000-0000-0000-000000000001','2026-01-02','샌딩',2000)$q$,'ok'),t.c('surf polish','02',$q$select gear_surf_add(gen_random_uuid(),'c0000000-0000-0000-0000-000000000001','2026-01-03','폴리싱',null)$q$,'ok'),t.c('surf no grit','02',$q$select gear_surf_add(gen_random_uuid(),'c0000000-0000-0000-0000-000000000001','2026-01-03','샌딩',null)$q$,'bad'),t.c('surf future','02',$q$select gear_surf_add(gen_random_uuid(),'c0000000-0000-0000-0000-000000000001','2099-01-03','샌딩',500)$q$,'bad'),t.c('surf kind','02',$q$select gear_surf_add(gen_random_uuid(),'c0000000-0000-0000-0000-000000000001','2026-01-03','굽기',500)$q$,'gear_surf_kind_check'),t.c('surf others','03',$q$select gear_surf_add(gen_random_uuid(),'c0000000-0000-0000-0000-000000000001','2026-01-03','샌딩',500)$q$,'forbidden'),t.c('surf direct','02',$q$insert into gear_surf(id,gear_id,member_id,day,kind) values(gen_random_uuid(),'c0000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','2026-01-01','샌딩')$q$,'permission denied');
select t.c('surf mine','02',$q$select count(*) from gear_surf$q$,'n=2'),t.c('surf hidden','03',$q$select count(*) from gear_surf$q$,'n=0'),t.c('surf del others','03',$q$with d as (delete from gear_surf returning 1) select count(*) from d$q$,'n=0'),t.c('surf del','02',$q$with d as (delete from gear_surf where id='d0000000-0000-0000-0000-000000000001' returning 1) select count(*) from d$q$,'n=1');
create table t.ev as select data from public.events where id='evgb';
select t.c('use set','02',$q$select game_ball_set('evgb','{"g0":"c0000000-0000-0000-0000-000000000001","g1":"c0000000-0000-0000-0000-000000000001"}')$q$,'ok'),t.c('use change','02',$q$select game_ball_set('evgb','{"g1":"c0000000-0000-0000-0000-000000000002"}')$q$,'ok');
select t.c('use read','03',$q$select string_agg(g||right(gear_id::text,1),',' order by g) from game_balls$q$,'n=01,12'),t.c('use stranger','05',$q$select count(*) from game_balls$q$,'n=0'),t.c('use anon','anon',$q$select game_ball_set('evgb','{}')$q$,'permission denied'),t.c('use not on board','03',$q$select game_ball_set('evgb','{"g0":"c0000000-0000-0000-0000-000000000003"}')$q$,'not_player'),t.c('use others ball','02',$q$select game_ball_set('evgb','{"g0":"c0000000-0000-0000-0000-000000000003"}')$q$,'forbidden'),t.c('use game over','02',$q$select game_ball_set('evgb','{"g3":"c0000000-0000-0000-0000-000000000001"}')$q$,'bad'),t.c('use no board','02',$q$select game_ball_set('evgo','{}')$q$,'not_player'),t.c('use none event','02',$q$select game_ball_set('nope','{}')$q$,'not_player'),t.c('use direct','02',$q$delete from game_balls$q$,'permission denied');
select t.c('use clear','02',$q$select game_ball_set('evgb','{"g0":""}')$q$,'ok');select t.c('use cleared','02',$q$select count(*) from game_balls$q$,'n=1');
do $$ begin if (select data from public.events where id='evgb')=(select data from t.ev) then raise notice 'PASS use leaves scores'; else raise notice 'FAIL use leaves scores'; end if; end $$;drop table t.ev;
select t.c('bag pic up','02',$q$insert into storage.objects(bucket_id,name) values('gear','10000000-0000-0000-0000-000000000002/d0000000-0000-0000-0000-000000000009.jpg')$q$,'ok'),t.c('bag pic others folder','03',$q$insert into storage.objects(bucket_id,name) values('gear','10000000-0000-0000-0000-000000000002/d0000000-0000-0000-0000-000000000008.jpg')$q$,'row-level security'),t.c('bag pic bad name','02',$q$insert into storage.objects(bucket_id,name) values('gear','10000000-0000-0000-0000-000000000002/x.html')$q$,'row-level security'),t.c('bag pic see','03',$q$select count(*) from storage.objects where bucket_id='gear'$q$,'n=1'),t.c('bag pic stranger','05',$q$select count(*) from storage.objects where bucket_id='gear'$q$,'n=0'),t.c('bag pic del others','03',$q$with d as (delete from storage.objects where bucket_id='gear' returning 1) select count(*) from d$q$,'n=0'),t.c('bag pic del','02',$q$with d as (delete from storage.objects where bucket_id='gear' returning 1) select count(*) from d$q$,'n=1');
select t.c('bag del ball','02',$q$with d as (delete from gear where member_id='10000000-0000-0000-0000-000000000002' returning 1) select count(*) from d$q$,'n=2');
do $$ begin if (select count(*) from public.game_balls)+(select count(*) from public.gear_surf)+(select count(*) from public.gear_own)=0 then raise notice 'PASS bag del cascades'; else raise notice 'FAIL bag del cascades'; end if;
  if (select count(*) from pg_publication_tables where pubname='supabase_realtime' and tablename in ('game_balls','gear_own','gear_surf'))=0 then raise notice 'PASS bag realtime'; else raise notice 'FAIL bag realtime'; end if; end $$;
-- 036 내 투구: 본인만 읽고, 함수로만 적는다
select t.c('throw anon','anon',$q$select my_throw_save('{"x":5,"y":0.5,"span":4.5,"kmh":27,"rpm":300,"rot":45,"tilt":13}')$q$,'permission denied'),t.c('throw stranger','05',$q$select my_throw_save('{"x":5,"y":0.5,"span":4.5,"kmh":27,"rpm":300,"rot":45,"tilt":13}')$q$,'not_member'),t.c('throw wait','04',$q$select my_throw_save('{"x":5,"y":0.5,"span":4.5,"kmh":27,"rpm":300,"rot":45,"tilt":13}')$q$,'not_member');
select t.c('throw save','02',$q$select my_throw_save('{"left":true,"x":5.125,"y":-0.25,"span":4.5,"kmh":27,"rpm":300,"rot":45,"tilt":13}')$q$,'ok');select t.c('throw again','02',$q$select my_throw_save('{"left":false,"x":4.875,"y":0.5,"span":4.25,"kmh":26,"rpm":320,"rot":50,"tilt":12}')$q$,'ok');
select t.c('throw own','02',$q$select string_agg(lefty||'/'||px||'/'||rpm,',') from my_throw$q$,'n=false/4.875/320'),t.c('throw hidden','03',$q$select count(*) from my_throw$q$,'n=0'),t.c('throw hidden op','01',$q$select count(*) from my_throw$q$,'n=0');
select t.c('throw big','02',$q$select my_throw_save('{"x":9,"y":0.5,"span":4.5,"kmh":27,"rpm":300,"rot":45,"tilt":13}')$q$,'my_throw_px_check'),t.c('throw array','02',$q$select my_throw_save('[1]')$q$,'bad'),t.c('throw direct','02',$q$insert into my_throw(member_id,px,py,span,kmh,rpm,rot,tilt) values('10000000-0000-0000-0000-000000000002',5,0,4,27,300,45,13)$q$,'permission denied'),t.c('throw direct upd','02',$q$update my_throw set rpm=100$q$,'permission denied');

-- 내 투구: 칸 하나씩, 비우기, 소수 구속, 엄지 안 씀
select t.c('throw one','03',$q$select my_throw_save('{"rpm":380}')$q$,'ok');select t.c('throw half','03',$q$select my_throw_save('{"kmh":27.5,"nt":true,"yrs":1}')$q$,'ok');select t.c('throw pap','03',$q$select my_throw_save('{"x":4.5,"y":0.25}')$q$,'ok');
select t.c('throw each','03',$q$select string_agg(lefty||'/'||nothumb||'/'||rpm||'/'||kmh||'/'||px||'/'||py||'/'||yrs||'/'||coalesce(rot::text,'-')||'/'||coalesce(lb::text,'-'),',') from my_throw$q$,'n=false/true/380/27.5/4.500/0.250/1/-/-');
select t.c('throw x only','03',$q$select my_throw_save('{"x":null}')$q$,'my_throw_pap_check'),t.c('throw lb','03',$q$select my_throw_save('{"lb":20}')$q$,'my_throw_lb_check');select t.c('throw clear','03',$q$select my_throw_save('{"x":null,"y":null,"rpm":null}')$q$,'ok');select t.c('throw cleared','03',$q$select string_agg(coalesce(px::text,'-')||'/'||coalesce(rpm::text,'-')||'/'||kmh,',') from my_throw$q$,'n=-/-/27.5');select t.c('throw others','02',$q$select string_agg(px||'/'||rpm,',') from my_throw$q$,'n=4.875/320');
-- 내 투구: 투구 스타일
select t.c('throw style','03',$q$select my_throw_save('{"left":false,"st":"twohand","nt":true}')$q$,'ok');select t.c('throw styled','03',$q$select string_agg(style||'/'||nothumb||'/'||kmh,',') from my_throw$q$,'n=twohand/true/27.5');select t.c('throw style bad','03',$q$select my_throw_save('{"st":"x"}')$q$,'my_throw_style_check');
select t.c('throw keeps style','03',$q$select my_throw_save('{"yrs":2}')$q$,'ok');select t.c('throw kept','03',$q$select string_agg(style||'/'||yrs,',') from my_throw$q$,'n=twohand/2');select t.c('throw old app','03',$q$select my_throw_save('{"left":false,"nt":false}')$q$,'ok');select t.c('throw old app style','03',$q$select string_agg(coalesce(style,'-')||'/'||nothumb,',') from my_throw$q$,'n=-/false');
