// 벙 참석하기를 시험용 DB에 붙여 점검: 회원이 누르면 DB에 적히고, 취소하면 내 줄만 빠지고, 정기전에는 버튼이 없고, 실패하면 알리고, 만든 사람이 고르는 사이에 들어온 참석은 지워지지 않는다.
// 사용: bash db/local_run.sh <postgrest> "node tests/bung_db.js"
const{start,sql,ok,bad,srv}=require('./e2e_base.js');
const id=n=>sql(`select id from public.members where n='${n}'`),rs=e=>sql(`select coalesce(string_agg(m.n,',' order by m.n),'') from public.events x cross join lateral jsonb_each_text(coalesce(x.data->'rsvp','{}'::jsonb)) r join public.members m on m.id::text=r.key where x.id='${e}' and r.value='yes'`);
const toast=p=>p.locator('#toast').innerText(),into=async p=>{await p.waitForSelector('nav button[aria-current]');await p.waitForTimeout(300);if(await p.locator('[data-u=skip]').count())await p.click('[data-u=skip]')};
const openEv=async(p,t)=>{await p.tab('game');await p.locator('#v [data-a=open]',{hasText:t}).first().click();await p.waitForTimeout(350)};
(async()=>{const{br,open}=await start(),A=await open(),B=await open();
  await A.click('[data-go=in]');await A.fill('[name=name]','운영');await A.fill('[name=pin]','111111');await A.click('form .go');await into(A);
  await B.click('[data-go=up]');for(const[k,v]of Object.entries({name:'벙회원',pin:'482913',phone:'01000004444',birth:'19930303'}))await B.fill(`[name=${k}]`,v);await B.selectOption('[name=w]','0');await B.click('form .go');await into(B);
  const ga=id('가'),na=id('나'),me=id('벙회원');
  sql(`insert into public.events(id,data) values('evbg',jsonb_build_object('kind','벙','title','시험 벙','date','2099-03-03','time','19:00','place','시험볼링장','by','${ga}','games',3,'rsvp',jsonb_build_object('${ga}','yes'))),('evrg',jsonb_build_object('kind','정기전','title','시험 정기전','date','2099-03-04','time','19:00','games',3)),('evold',jsonb_build_object('kind','벙','title','지난 벙','date','2020-01-01','by','${ga}','rsvp',jsonb_build_object('${ga}','yes')))`);
  await B.sync();await B.tab('home');
  // 홈 카드에서 누른다
  ok('회원 홈: 벙 카드에 참석하기, 정기전 카드에는 없음',await B.locator('#sw [data-a=bung][data-e=evbg]').count()===1&&!await B.locator('#sw [data-a=bung][data-e=evrg]').count(),await B.locator('#sw').innerText());
  await B.locator('#sw [data-a=bung][data-e=evbg]').scrollIntoViewIfNeeded();await B.click('#sw [data-a=bung][data-e=evbg]');await B.waitForTimeout(700);
  ok('누르면 DB의 참석자에 내 줄이 생김',rs('evbg')==='가,벙회원'&&(await toast(B)).includes('참석자 명단에 들어갔어요.'),[rs('evbg'),await toast(B)]);
  ok('홈 카드가 참석 명단에 있어요로 바뀜',!await B.locator('#sw [data-a=bung][data-e=evbg]').count()&&(await B.locator('#sw').innerText()).includes('참석 명단에 있어요'));await B.shot('bung_db_home');
  // 일정의 참석 화면에서 취소: 두 번 눌러야 되고 내 줄만 빠진다
  await openEv(B,'시험 벙');let t=await B.tx();
  ok('참석 화면: 참석하기로 했어요, 참석 취소, 회원에게는 참석자 고르기 없음',t.includes('참석하기로 했어요')&&(await B.locator('#v [data-a=bung]').innerText())==='참석 취소'&&!await B.locator('#v [data-a=att],#v [data-a=setup]').count(),t.slice(0,300));await B.shot('bung_db_in');
  await B.click('#v [data-a=bung]');await B.waitForTimeout(400);ok('참석 취소 한 번은 다시 묻기만 함',rs('evbg')==='가,벙회원'&&(await B.locator('#v [data-a=bung]').innerText())==='한 번 더 누르면 취소돼요',[rs('evbg')]);
  await B.click('#v [data-a=bung]');await B.waitForTimeout(700);ok('두 번째에 내 줄만 빠짐',rs('evbg')==='가'&&(await toast(B)).includes('참석을 취소했어요.')&&(await B.locator('#v .go[data-a=bung]').innerText())==='참석하기',[rs('evbg'),await toast(B)]);
  // 보내기가 실패하면 알리고 DB는 그대로
  await B.route('**/rest/v1/rpc/rsvp',r=>r.abort());await B.click('#v [data-a=bung]');await B.waitForTimeout(900);
  ok('실패하면 알리고 DB는 그대로',rs('evbg')==='가'&&/못|다시|실패|끊/.test(await toast(B))&&(await B.locator('#v .go[data-a=bung]').innerText())==='참석하기',[rs('evbg'),await toast(B)]);
  await B.unroute('**/rest/v1/rpc/rsvp');await B.waitForTimeout(4200);await B.click('#v [data-a=bung]');await B.waitForTimeout(700);ok('다시 누르면 들어감',rs('evbg')==='가,벙회원',[rs('evbg'),await toast(B)]);
  // 정기전과 지난 벙에는 버튼이 없다
  await openEv(B,'시험 정기전');t=await B.tx();ok('정기전 참석 화면에는 참석하기가 없고 소모임 안내',!await B.locator('#v [data-a=bung]').count()&&t.includes('참석은 소모임에서 눌러 주세요'),t.slice(0,300));
  ok('정기전은 화면을 거치지 않고 불러도 거절',(await B.evaluate(async()=>{const tk=JSON.parse(localStorage.getItem('teamcode-login')||'{}').access_token;if(!tk)return'no token';const r=await fetch('/rest/v1/rpc/rsvp',{method:'POST',headers:{'content-type':'application/json',apikey:'k',...(tk?{authorization:'Bearer '+tk}:{})},body:JSON.stringify({e:'evrg',v:'yes'})});return r.status+' '+await r.text()})).includes('forbidden')&&rs('evrg')==='',rs('evrg'));
  // 운영진: 새로 읽으면 회원이 누른 참석이 보이고, 운영진도 스스로 누를 수 있다
  await A.sync();await openEv(A,'시험 벙');t=await A.tx();
  ok('운영진 화면에 회원이 누른 참석이 보임 (2명)',t.includes('참석자가 2명 모였어요')&&await A.locator('#v [data-a=att]').count()===1&&(await A.locator('#v .go[data-a=bung]').innerText())==='참석하기',t.slice(0,400));await A.shot('bung_db_op');
  await A.click('#v .go[data-a=bung]');await A.waitForTimeout(700);ok('운영진도 눌러서 들어감',rs('evbg')==='가,벙회원,운영',rs('evbg'));
  // 운영진이 참석자 고르기를 여는 사이에 다른 회원이 들어와도, 운영진이 바꾼 사람만 바뀐다
  await A.click('#v [data-a=att]');await A.waitForTimeout(300);
  sql(`update public.events set data=jsonb_set(data,'{rsvp,${na}}','"yes"') where id='evbg'`);await A.sync();
  await A.click(`#v [data-a=pick][data-v="${ga}"]`);await A.waitForTimeout(150);await A.click('#v [data-a=attsave]');await A.waitForTimeout(800);
  ok('고르는 사이에 들어온 참석은 남고, 운영진이 뺀 사람만 빠짐',rs('evbg')==='나,벙회원,운영',rs('evbg'));
  // 지난 벙
  await B.sync();await B.tab('game');ok('지난 벙에는 참석하기가 없음',await(async()=>{const o=B.locator('#v [data-a=open]',{hasText:'지난 벙'});if(!await o.count())return true;await o.first().click();await B.waitForTimeout(350);return!await B.locator('#v [data-a=bung]').count()})());
  ok('화면 오류 없음',!A.er.length&&!B.er.length,[A.er,B.er]);await br.close();srv.close();console.log(bad()?`실패 ${bad()}`:'모두 통과');process.exit(bad()?1:0)})();
