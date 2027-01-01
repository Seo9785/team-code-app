// 대회 나갈래요를 시험용 DB에 붙여 점검: 누르면 DB에 적히고, 다른 회원의 표시가 보이고, 지우기, 한도, 실패, 표가 없을 때 숨기기.
// 사용: bash db/local_run.sh <postgrest> "node tests/go_db.js"
const{start,sql,ok,bad,srv}=require('./e2e_base.js');
const st=p=>p.evaluate(()=>[...document.querySelectorAll('main .mt')].map(o=>{const b=o.querySelector('[data-a=mgo]');return{t:o.querySelector('b').textContent,g:o.querySelector('.mg')?.textContent||'',b:b?b.textContent:'',on:!!b?.classList.contains('on'),dis:!!b?.disabled}}));
const rows=()=>sql("select coalesce(string_agg(g.meet_id||':'||m.n,',' order by g.meet_id,g.at),'') from public.meet_go g join public.members m on m.id=g.member_id");
const tap=async(p,t)=>{await p.locator('main .mt',{hasText:t}).first().locator('[data-a=mgo]').click();await p.waitForTimeout(600)},toast=p=>p.locator('#toast').innerText(),J='제84회 고객감사 페스티벌',R='REV-X CUP';
(async()=>{const{br,open}=await start(),A=await open();await A.click('[data-go=in]');await A.fill('[name=name]','운영');await A.fill('[name=pin]','111111');await A.click('form .go');await A.waitForSelector('nav button[aria-current]');await A.waitForTimeout(300);
  if(await A.locator('[data-u=skip]').count())await A.click('[data-u=skip]');
  const id=n=>sql(`select id from public.members where n='${n}'`),me=id('운영');
  await A.tab('game');ok('표시한 대회가 없으면 일정 탭에 내가 나갈 대회 줄이 없음',!(await A.locator('[data-a=meets]').innerText()).includes('내가 나갈 대회'));await A.ck('meets');let L=await st(A);const up=L.filter(x=>x.b).length;
  ok('대회 68개, 앞으로 열릴 대회마다 나갈래요',L.length===68&&up>=55&&L.filter(x=>x.b).every(x=>x.b==='나갈래요'&&!x.on)&&!L.some(x=>x.g)&&!(await A.locator('.mgc').count())&&rows()==='',[L.length,up,rows()]);
  ok('안내 글',(await A.tx()).includes('나갈래요를 누르면 같이 나가는 회원끼리 서로 보이고, 전날 저녁에 폰 알림으로 한 번 알려 드려요. 신청이 되는 것은 아니에요.'));
  // 누르면 DB에 적힌다. DB에 있는 대회와 앱에만 적은 대회 모두
  await tap(A,J);const t1=await toast(A);await tap(A,R);L=await st(A);const c=t=>L.find(x=>x.t===t);
  ok('누르면 DB에 내 줄이 생김 (DB에 있는 대회와 앱에만 적은 대회)',/^j2027-01-24:운영,r\d{4}-\d\d-\d\d[a-z]?:운영$/.test(rows()),rows());
  ok('화면: 나가요, 내 이름, 알림',c(J).on&&c(J).b==='나가요'&&c(J).g==='나가는 회원 1명: 운영'&&c(R).on&&t1.includes('나갈 대회로 표시했어요. 신청은 신청 버튼으로 따로 해 주세요.'),[c(J),c(R),t1]);
  ok('내가 나갈 대회 카드',/^내가 나갈 대회 2개\n다음은 .+\n모아 보기$/.test(await A.locator('.mgc').innerText()),await A.locator('.mgc').innerText());await A.shot('go_db');
  // 다른 회원의 표시가 보인다. 가입이 끝나지 않은 사람은 세지 않는다
  sql(`insert into public.meet_go(meet_id,member_id,at) values('j2027-01-24','${id('가')}',now()+interval '1 minute'),('j2027-01-24','${id('나')}',now()+interval '2 minutes')`);
  sql("insert into public.members(n,status) values('아직대기','wait')");sql(`insert into public.meet_go(meet_id,member_id,at) values('j2027-01-24','${id('아직대기')}',now()+interval '3 minutes')`);
  await A.sync();L=await st(A);ok('다른 회원이 표시하면 표시한 차례로 이름이 보임',c(J).g==='나가는 회원 3명: 운영, 가, 나'&&c(J).on,c(J));
  await A.reload();await A.waitForSelector('nav button[aria-current]');await A.tab('game');ok('일정 탭에 내가 나갈 대회 2개',(await A.locator('[data-a=meets]').innerText()).includes('내가 나갈 대회 2개'));await A.ck('meets');L=await st(A);ok('다시 열어도 그대로',c(J).on&&c(R).on&&c(J).g==='나가는 회원 3명: 운영, 가, 나',[c(J),c(R)]);
  await A.click('.mgc button');await A.waitForTimeout(300);L=await st(A);ok('모아 보기',L.length===2&&L.every(x=>x.on),L.map(x=>x.t));await A.click('.mgc button');await A.waitForTimeout(300);
  // 지우기
  await tap(A,J);L=await st(A);ok('한 번 더 누르면 내 줄만 지워짐',!rows().includes('j2027-01-24:운영')&&rows().includes('j2027-01-24:가,j2027-01-24:나')&&!c(J).on&&c(J).b==='나갈래요'&&c(J).g==='나가는 회원 2명: 가, 나'&&(await toast(A)).includes('나갈 대회 표시를 지웠어요.'),[rows(),c(J)]);
  // 보내지 못하면
  await A.route('**/rest/v1/rpc/meet_go_set',r=>r.abort());const r0=rows();await tap(A,J);L=await st(A);
  ok('인터넷이 끊겨 못 보내면 그대로 두고 알림',rows()===r0&&!c(J).on&&!c(J).dis&&(await toast(A)).includes('바꾸지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'),[c(J),await toast(A)]);await A.unroute('**/rest/v1/rpc/meet_go_set');
  await tap(A,J);L=await st(A);ok('다시 누르면 됨',c(J).on&&rows().includes('j2027-01-24:운영'),c(J));
  // 한도
  sql(`insert into public.meet_go(meet_id,member_id) select 'b'||to_char(date '2099-03-01'+g,'YYYY-MM-DD'),'${me}' from generate_series(1,58) g`);
  await tap(A,'맥스 드림 투어 THE FINAL');L=await st(A);ok('60개를 넘기면 안 된다고 알림',(await toast(A)).includes('나갈 대회는 60개까지 표시할 수 있어요.')&&!L.find(x=>x.t.startsWith('맥스 드림 투어 THE FINAL')).on,await toast(A));
  sql(`delete from public.meet_go where meet_id like 'b2099%'`);
  ok('버튼 크기와 옆으로 넘침',await A.evaluate(()=>[...document.querySelectorAll('main .mt .ab>*')].every(o=>{const r=o.getBoundingClientRect();return r.width>=44&&r.height>=44})&&document.documentElement.scrollWidth<=innerWidth));
  // 새로 생긴 기능 안내에도 나옴
  await A.ck('cancel');await A.tab('home');await A.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('tc-news-'))localStorage.removeItem(k)});await A.reload();await A.waitForSelector('nav button[aria-current]');await A.waitForTimeout(400);
  await A.click('.nwb');ok('홈의 새로 생긴 기능에 대회 나갈래요',(await A.locator('.news').innerText()).includes('대회 나갈래요'),await A.locator('.news').innerText().catch(()=>'없음'));
  // 표가 없는 DB(옛 DB)에서는 기능을 숨기고 대회 일정은 그대로
  sql('drop function public.meet_go_set(text,boolean,text); drop function private.meet_go_set(text,boolean,text); drop table public.meet_go');
  await A.reload();await A.waitForSelector('nav button[aria-current]');await A.waitForTimeout(400);await A.click('.nwb');ok('표가 없으면 새로 생긴 기능에서도 뺌',await A.locator('.news').count()===1&&!(await A.locator('.news').innerText()).includes('나갈래요'));
  await A.tab('game');ok('표가 없으면 일정 탭 줄도 없음',!(await A.locator('[data-a=meets]').innerText()).includes('내가 나갈 대회'));await A.ck('meets');L=await st(A);
  ok('표가 없으면 나갈래요를 숨기고 대회 68개와 신청 버튼은 그대로',L.length===68&&!L.some(x=>x.b||x.g)&&!(await A.locator('.mgc').count())&&await A.locator('main .mt a.go2').count()>=50&&!(await A.tx()).includes('나갈래요'),[L.length,L.filter(x=>x.b).length]);
  ok('화면 오류 없음',!A.er.length,A.er);await br.close();srv.close();console.log(bad()?`실패 ${bad()}`:'모두 통과');process.exit(bad()?1:0)})();
