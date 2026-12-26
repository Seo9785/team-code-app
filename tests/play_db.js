// 같이하는 게임을 시험용 DB에 붙여 여러 사람이 함께 쓰는 상황 점검. 사용: bash db/local_run.sh <postgrest> "node tests/play_db.js"
const{start,sql,ok,bad,srv}=require('./e2e_base.js');
(async()=>{const{br,open}=await start(),into=async(n,pin,join)=>{const p=await open();await p.click(join?'[data-go=join]':'[data-go=in]').catch(()=>{});await p.fill('[name=name]',n);await p.fill('[name=pin]',pin);
    await p.click('form .go');await p.waitForSelector('nav button[aria-current]');await p.waitForTimeout(300);if(await p.locator('[data-u=skip]').count())await p.click('[data-u=skip]');return p};
  const pins=require('./e2e_base.js').pins;['가','나'].forEach((n,i)=>{const u='00000000-0000-0000-0000-00000000000'+(i+2);sql(`update public.members set uid='${u}' where n='${n}'`);pins[u]='222222'});
  const id=n=>sql(`select id from public.members where n='${n}'`),[o,g,n]=['운영','가','나'].map(id),day=sql('select private.today()'),P=(x,a,t)=>`"${id(x)}":{"n":"${x}","a":${a},"o":${t},"team":${t},"s":{}}`;
  sql(`insert into public.events(id,data) values('today1','{"kind":"정기전","title":"시험 정기전","date":"${day}","time":"19:00","place":"볼링장","games":2,"teams":2,"players":{${P('운영',180,0)},${P('가',150,1)},${P('나',120,1)},"gg":{"n":"손님","guest":1,"a":100,"o":3,"team":0,"s":{}}}}')`);
  const [A,B,C]=await Promise.all([into('운영','111111'),into('가','222222'),into('나','222222')]);const all=[A,B,C],go=p=>p.ck('popen'),val=q=>sql(`select ${q} from public.plays order by at desc limit 1`);
  await Promise.all(all.map(go));ok('회원에게는 시작 버튼이 없음',await A.locator('[data-a=pnew]').count()===1&&await B.locator('[data-a=pnew]').count()===0);
  const st=async(k,...x)=>{await A.ck('pnew');await A.ck('pkind',k);for(const q of x){await A.click(q);await A.waitForTimeout(150)}await A.ck('psub');await A.waitForTimeout(500);await Promise.all([B,C].map(p=>p.sync()))},tap=async(p,s)=>{await p.locator(s).first().click();await p.waitForTimeout(500)};
  // 같은 순간에 눌러도 서로의 카드가 지워지지 않음
  await st('poker');ok('다른 사람 폰에도 나옴',(await B.tx()).includes('1게임 스트라이크 포커'));await Promise.all([B,C].map(p=>tap(p,'[data-a=pact].go')));await tap(A,'[data-a=pact].go');
  ok('세 사람이 함께 눌러도 모두 남음',val(`(select string_agg(jsonb_array_length(value->0)::text,',') from jsonb_each(data->'hands'))`)==='2,2,2',val('data'));
  await tap(B,'[data-a=pact].go');ok('바로 또 누르면 기다리라고 함',(await B.locator('#toast').innerText()).includes('다음 공을 던진 뒤'),await B.locator('#toast').innerText());
  await A.sync();ok('서로의 카드가 보임',(await A.tx()).includes('가')&&await A.locator('.pr').count()===2);await A.shot('play_poker');await tap(A,'[data-a=pend_]');await tap(A,'[data-a=pend_]');await B.sync();ok('끝나면 회원 화면도 끝',await B.locator('details.pc_').count()===1&&!(await B.locator('[data-a=pact]').count()));
  // 빙고
  await st('bingo','[data-k=lines][data-v="1"]');const cell=(p,t,i)=>p.locator(`[data-a=pact][data-v$="|mark||${t}-${i}"]`);ok('우리 팀 칸만 누를 수 있음',await cell(B,1,0).count()===1&&await cell(B,0,0).count()===0);
  await Promise.all([cell(B,1,0).click(),cell(C,1,1).click()]);await B.waitForTimeout(500);await cell(B,1,2).click();await B.waitForTimeout(500);ok('같은 팀이 함께 눌러 한 줄 완성',val(`data->'win'->>'1'`)==='1',val('data'));await A.sync();ok('운영진 화면에 우승',(await A.tx()).includes('B팀 우승'));
  // 맞히기
  await st('guess');await B.fill('#gsv','155');await tap(B,'[data-a=pguess]');await C.fill('#gsv','100');await C.sync();ok('적는 사이 새로 읽어도 적던 숫자가 남음',await C.inputValue('#gsv')==='100');await tap(C,'[data-a=pguess]');await A.sync();
  ok('누가 적었는지만 보이고 점수는 안 보임',(await A.tx()).includes('2명이 적었어요')&&!/155|100점/.test(await A.locator('.pc_').first().innerText()),await A.locator('.pc_').first().innerText());ok('내 점수는 다시 열어도 보임',await(async()=>{await B.reload();await B.waitForSelector('nav button[aria-current]');await B.waitForTimeout(500);await B.tab('home');await go(B);return(await B.tx()).includes('155점으로 적었어요')})());
  await tap(A,'[data-v$="|lock"]');await tap(A,'[data-v$="|lock"]');sql(`update public.events set data=jsonb_set(jsonb_set(data,'{players,${g},s,g0}','"150"'),'{players,${n},s,g0}','"101"') where id='today1'`);await B.sync();ok('점수가 들어오면 결과',(await B.tx()).includes('나, 1점 차이'),await B.tx());
  // 미션, 보스, 뽑기
  await st('mission');await tap(B,'[data-a=pmis]');const mB=await B.locator('.ask b').first().innerText();ok('내 미션이 보임',mB.length>5&&!mB.includes('비밀 미션'),mB);await tap(B,'[data-v*="|say||ok"]');await tap(A,'[data-a=pend_]');await tap(A,'[data-a=pend_]');await C.sync();ok('끝나면 모두의 미션이 보임',(await C.tx()).includes('성공 가'));
  await st('boss');ok('보스전이 보임',(await B.tx()).includes('보스전, 핀 장군'));await st('draw').catch(()=>{});await A.fill('#f-t','커피');await A.ck('psub');await A.waitForTimeout(500);await B.sync();ok('뽑기 결과가 모두 같음',(await A.locator('.big').innerText())===(await B.locator('.big').innerText()));
  // 끊긴 인터넷
  await A.route('**/rpc/play_new',r=>r.abort());await A.ck('pnew');await A.ck('pkind','boss');await A.ck('psub');await A.waitForTimeout(400);ok('못 보내면 알리고 화면을 그대로 둠',(await A.locator('#toast').innerText()).includes('저장하지 못했어요')&&await A.locator('[data-a=psub]').count()===1);await A.unroute('**/rpc/play_new');await A.ck('psub');await A.waitForTimeout(400);ok('다시 누르면 됨',await A.locator('[data-a=psub]').count()===0);
  // 프레임과 노트
  await B.tab('home');await B.ck('frame');for(let i=0;i<12;i++)await tap(B,'[data-a=fball].go');await tap(B,'[data-a=fsave]');ok('프레임 기록이 DB에 저장됨',sql('select score||n from public.my_games join public.members m on m.id=member_id')==='300가'&&(await B.tx()).includes('최고 300'),await B.tx());
  await B.ck('cancel');await B.ck('lane');await B.fill('#f-s','20');await tap(B,'[data-a=lsave]');await C.tab('home');await C.sync();ok('다른 회원에게 노트가 보임',(await C.locator('.dc').innerText()).includes('라인 노트 1'));await C.ck('lane');ok('내용',(await C.tx()).includes('20보드에 서서')&&await C.locator('[data-a=ldel]').count()===0);
  // 표가 없을 때
  sql('drop table public.play_own,public.plays,public.my_games,public.lane_notes cascade');await C.reload();await C.waitForSelector('nav button[aria-current]');await C.waitForTimeout(400);await C.tab('home');ok('표가 없으면 숨김',!(await C.locator('.dc').count())&&!(await C.tx()).includes('같이하는 게임'));
  ok('화면 오류 없음',all.every(p=>!p.er.length),all.map(p=>p.er));await br.close();srv.close();console.log(bad()?`실패 ${bad()}`:'모두 통과');process.exit(bad()?1:0)})().catch(e=>{console.log('중단',e.message.slice(0,900));process.exit(1)});
