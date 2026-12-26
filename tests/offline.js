// 인터넷이 끊긴 채 적은 점수가 폰에 남았다가, 다시 이어지면 저절로 보내지는지 점검한다.
// 사용: bash db/local_run.sh <postgrest> "node tests/offline.js"
const{start,sql,ok,bad,srv}=require('./e2e_base.js');
(async()=>{const{br,open}=await start(),A=await open(),net=on=>A.context().setOffline(!on);
  await A.click('[data-go=in]');await A.fill('[name=name]','운영');await A.fill('[name=pin]','111111');await A.click('form .go');await A.waitForSelector('nav button[aria-current]');await A.waitForTimeout(300);
  await A.addLocatorHandler(A.locator('#guide'),()=>A.click('[data-u=skip]'));
  // 정기전을 만들고 참석자 셋으로 점수판을 연다
  await A.tab('game');await A.ck('evnew','정기전');await A.fill('#f-fee','');await A.fill('#f-title','끊김 시험');await A.fill('#f-date','2099-01-01');await A.ck('evsave');await A.waitForTimeout(300);
  await A.ck('att');for(const n of['가','나'])await A.locator('.chips [data-a=pick]',{hasText:n}).first().click();await A.ck('attsave');await A.waitForTimeout(600);
  await A.sync();await A.ck('setup');{const U=A.locator('.chips [data-a=pick][aria-pressed=false]');for(let i=0;i<5&&await U.count();i++)await U.first().click()}await A.fill('#f-lanes','5,6');await A.locator('[data-k=teams][data-v="2"]').click();await A.ck('start');await A.waitForTimeout(500);
  const ev=()=>JSON.parse(sql("select coalesce((select data::text from public.events where data->>'title'='끊김 시험'),'null')")),me=sql("select id from public.members where n='운영'"),KEY='tc-out-'+me;
  const kept=()=>A.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),KEY),st=()=>A.locator('#st').innerText(),toast=()=>A.locator('#toast').innerText(),cell=(p,g)=>A.locator(`#v input[data-p="${p}"][data-g="${g}"]`),game=async g=>{if(await A.locator(`#v [data-a="g"][data-v="${g}"]`).count())await A.ck('g',g)};
  const P=Object.keys(ev().players);ok('참석자 셋',P.length===3,P);
  const openEv=async()=>{await A.tab('game');await A.locator('#v [data-a=open]',{hasText:'끊김 시험'}).first().click();await A.waitForTimeout(200);if(!await A.locator('#v input[data-g="0"]').count())await A.ck('view','score')};
  const back=async()=>{await A.click('[data-go=re]');await A.waitForSelector('nav button[aria-current]');await A.waitForTimeout(1500)};
  const offReload=async()=>{await A.reload({timeout:20000,waitUntil:'domcontentloaded'});await A.waitForSelector('[data-go=re]',{timeout:15000})};
  ok('서비스 워커 등록',await A.evaluate(()=>navigator.serviceWorker.ready.then(r=>!!r.active)));

  // 1. 이어져 있을 때는 전처럼 저장되고 폰에 남기지 않는다
  await cell(P[0],0).fill('150');await A.waitForTimeout(1300);ok('이어져 있으면 바로 저장',ev().players[P[0]].s.g0==='150'&&await st()==='저장됨'&&!await kept(),[await st(),await kept()]);

  // 2. 끊긴 채 적으면 폰에 보관한다
  await net(false);await A.waitForTimeout(300);ok('끊김 띠',await A.locator('#off').isVisible());
  await cell(P[1],0).fill('161');await cell(P[2],0).fill('172');await A.waitForTimeout(1500);
  let k=await kept();ok('끊긴 채 적으면 폰에 보관',k&&Object.values(k.p)[0].players[P[1]].s.g0==='161'&&Object.values(k.p)[0].players[P[2]].s.g0==='172',JSON.stringify(k));
  ok('보관했다고 알림',(await toast()).includes('점수를 폰에 보관했어요')&&await st()==='보관 중',[await toast(),await st()]);ok('아직 서버에는 없음',!ev().players[P[1]].s?.g0);await A.shot('off_kept');
  await A.setViewportSize({width:320,height:640});await A.waitForTimeout(200);ok('좁은 폰에서도 옆으로 넘치지 않고 제목이 보임',await A.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=0&&document.querySelector('#nm').getBoundingClientRect().width>=40),await A.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.querySelector('#nm').getBoundingClientRect().width]));await A.shot('off_320');await A.setViewportSize({width:390,height:844});
  await A.waitForTimeout(6000);ok('같은 알림을 되풀이하지 않음',await A.locator('#toast').isHidden()||!(await toast()).includes('아직 저장하지 못했어요'),await toast());

  // 3. 끊긴 채 앱을 닫았다 열어도 남아 있고, 다시 이어지면 저절로 보낸다
  await offReload();ok('끊긴 채 다시 열면 보관 중이라고 안내',(await A.tx()).includes('적어 둔 점수는 이 폰에 보관돼 있고'),await A.tx());if(process.env.SHOT){await A.waitForTimeout(2600);await A.shot('off_gate')}ok('닫았다 열어도 폰에 남음',!!await kept());
  await net(true);await back();ok('다시 이어지면 저절로 보냄',ev().players[P[1]].s.g0==='161'&&ev().players[P[2]].s.g0==='172',JSON.stringify(ev().players));
  ok('보낸 뒤 알림과 정리',(await toast()).includes('보관해 둔 점수를 모두 보냈어요')&&!await kept()&&await st()==='저장됨',[await toast(),await kept(),await st()]);
  await openEv();ok('점수판에도 보임',await cell(P[1],0).inputValue()==='161'&&await cell(P[2],0).inputValue()==='172');

  // 4. 그사이 다른 사람이 고친 칸은 건드리지 않는다
  await game(1);await net(false);await A.waitForTimeout(300);await cell(P[0],1).fill('200');await cell(P[1],1).fill('210');await A.waitForTimeout(1500);await offReload();
  sql(`update public.events set data=jsonb_set(data,'{players,${P[0]},s,g1}','"123"') where data->>'title'='끊김 시험'`);
  await net(true);await back();ok('다른 사람이 고친 칸은 그대로, 나머지는 보냄',ev().players[P[0]].s.g1==='123'&&ev().players[P[1]].s.g1==='210',JSON.stringify(ev().players));
  ok('그대로 둔 칸을 알림',/다른 사람이 고친 1칸/.test(await toast())&&!await kept(),[await toast(),await kept()]);

  // 5. 앱을 닫지 않아도 다시 이어지면 바로 보낸다
  await openEv();await game(2);await net(false);await A.waitForTimeout(300);await cell(P[0],2).fill('188');await A.waitForTimeout(1500);ok('끊긴 동안 보관',!!await kept()&&await st()==='보관 중');
  await net(true);await A.waitForFunction(k=>!localStorage.getItem(k),KEY,{timeout:9000}).catch(()=>{});await A.waitForTimeout(400);
  ok('이어지자마자 보냄',ev().players[P[0]].s.g2==='188'&&!await kept()&&await st()==='저장됨',[ev().players[P[0]].s,await st()]);ok('모두 보냈다고 알림',(await toast()).includes('보관해 둔 점수를 모두 보냈어요'),await toast());

  // 6. 보내는 중에 답을 못 받고 닫혀도, 이미 들어간 값이면 다시 보내지 않고 조용히 정리한다
  await net(false);await A.waitForTimeout(300);await cell(P[1],2).fill('166');await A.waitForTimeout(1500);await offReload();
  sql(`update public.events set data=jsonb_set(data,'{players,${P[1]},s,g2}','"166"') where data->>'title'='끊김 시험'`);
  await net(true);await back();ok('이미 들어간 값은 조용히 정리',ev().players[P[1]].s.g2==='166'&&!await kept()&&!/다른 사람/.test(await A.locator('#toast').isHidden()?'':await toast()),[await kept()]);

  // 7. 7일이 지난 보관은 보내지 않고 버린다
  await openEv();await game(2);await net(false);await A.waitForTimeout(300);await cell(P[2],2).fill('199');await A.waitForTimeout(1500);
  await offReload();await A.evaluate(k=>{const o=JSON.parse(localStorage.getItem(k));o.t=Date.now()-8*864e5;localStorage.setItem(k,JSON.stringify(o))},KEY);
  await net(true);await back();ok('7일 지난 보관은 버림',!ev().players[P[2]].s?.g2&&!await kept(),[JSON.stringify(ev().players[P[2]]),await kept()]);

  // 8. 다른 회원의 보관은 건드리지 않는다
  await A.evaluate(()=>localStorage.setItem('tc-out-someone-else',JSON.stringify({t:Date.now(),p:{x:{players:{y:{s:{g0:'111'}}}}},b:{}})));await A.reload({timeout:20000});await A.waitForSelector('nav button[aria-current]');await A.waitForTimeout(800);
  ok('다른 회원이 보관한 것은 남겨 둠',await A.evaluate(()=>!!localStorage.getItem('tc-out-someone-else'))&&!await kept());await A.evaluate(()=>localStorage.removeItem('tc-out-someone-else'));

  // 9. 마감된 일정이면 이유를 알려 주고 지운다. 지워진 일정이면 조용히 지운다
  await openEv();await game(3);await net(false);await A.waitForTimeout(300);await cell(P[2],3).fill('201');await A.waitForTimeout(1500);await offReload();
  sql("delete from public.events where data->>'title'='끊김 시험'");await net(true);await back();ok('지워진 일정의 보관은 조용히 정리',!await kept()&&ev()===null);
  ok('화면 오류 없음',!A.er.length,A.er);
  await br.close();srv.close();console.log(bad()?`실패 ${bad()}`:'모두 통과');process.exit(bad()?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
