// 2026-12-27 더한 기능을 시험용 DB에 붙여 점검: 내 공과 장부가 DB에 적히고, 회원에게는 장부가 안 오고, 안 낸 돈 모음, 나갈 대회 이름 저장, 기록 카드 사진, 표가 없을 때 숨기기.
// 사용: bash db/local_run.sh <postgrest> "node tests/more2_db.js"
const{start,sql,ok,bad,srv}=require('./e2e_base.js'),fs=require('fs'),os=require('os'),path=require('path');
const id=n=>sql(`select id from public.members where n='${n}'`),toast=p=>p.locator('#toast').innerText(),into=async p=>{await p.waitForSelector('nav button[aria-current]');await p.waitForTimeout(300);if(await p.locator('[data-u=skip]').count())await p.click('[data-u=skip]')};
const gear=n=>sql(`select coalesce(string_agg(g.n||'/'||coalesce(g.lb::text,'-')||'/'||g.note||'/'||g.main,',' order by g.at),'') from public.gear g join public.members m on m.id=g.member_id where m.n='${n}'`),led=()=>sql("select coalesce(string_agg(l.day||'/'||l.io||'/'||l.t||'/'||l.amt||'/'||coalesce(m.n,'-'),',' order by l.at),'') from public.ledger l left join public.members m on m.id=l.by");
const mine=async p=>{await p.tab('rank');await p.click('#tabs [data-a=rv][data-v=me]');await p.waitForTimeout(250)},tx=(p,x)=>p.locator(x).first().innerText().then(t=>t.replace(/\n+/g,'|')),today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
(async()=>{const{br,open}=await start(),A=await open(),B=await open();
  await A.click('[data-go=in]');await A.fill('[name=name]','운영');await A.fill('[name=pin]','111111');await A.click('form .go');await into(A);
  await B.click('[data-go=up]');for(const[k,v]of Object.entries({name:'공회원',pin:'482913',phone:'01000003333',birth:'19940404'}))await B.fill(`[name=${k}]`,v);await B.selectOption('[name=w]','0');await B.click('form .go');await into(B);
  // 내 공: 회원이 적으면 DB에 적히고 다른 회원에게 보인다
  await mine(B);ok('처음에는 공이 없고 적어 보라는 안내',(await tx(B,'#gear'))==='마이볼백|0개'&&(await B.tx()).includes('쓰는 공을 넣어 보세요')&&gear('공회원')==='',await tx(B,'#gear'));
  ok('에버가 없는 회원에게는 기록 카드 사진 버튼이 없음',!await B.locator('#v [data-a=meimg]').count());
  const nw=async()=>{await mine(B);const g=B.locator('#v .bagc');if(await g.count()){await g.click()}else await B.ck('bgadd');await B.waitForTimeout(400);if(await B.locator('#bq').count()){await B.fill('#bq','없는공');await B.waitForTimeout(200)}await B.ck('gnew')},ed=async()=>{await mine(B);await B.click('#v .bagc');await B.waitForTimeout(300);await B.click('#v .mbl');await B.waitForTimeout(300);await B.locator('#v [data-a=gedit]').last().click();await B.waitForTimeout(300)};
  await nw();ok('첫 공은 주력으로 시작',(await tx(B,'#v .k-main .on'))==='주력으로 써요');await B.fill('#f-n','  보라 공  ');await B.click('#v [data-a=set][data-k=lb][data-v="15"]');await B.waitForTimeout(150);await B.fill('#f-t','오일 많은 날');await B.ck('gsave');await B.waitForTimeout(500);
  ok('저장하면 DB에 내 공으로 적힘 (앞뒤 빈칸은 지움)',gear('공회원')==='보라 공/15/오일 많은 날/true'&&(await toast(B)).includes('볼백에 공을 넣었어요.')&&(await tx(B,'#v .mbl')).startsWith('보라 공 주력|15파운드|오일 많은 날'),[gear('공회원'),await toast(B)]);await B.shot('gear_db');
  await nw();await B.fill('#f-n','스페어볼');await B.click('#v [data-a=set][data-k=main][data-v="1"]');await B.waitForTimeout(150);await B.ck('gsave');await B.waitForTimeout(500);ok('두 번째 공을 주력으로 하면 주력이 옮겨감',gear('공회원')==='보라 공/15/오일 많은 날/false,스페어볼/-//true',gear('공회원'));
  // 다른 회원의 공: 회원 명단에서 그 사람을 열면 쓰는 공이 보이고 고치기는 없다
  sql(`insert into public.gear(id,member_id,n,lb,note,main) values(gen_random_uuid(),'${id('운영')}','운영의 공',16,'',true)`);await B.sync();await B.tab('club');
  {const o=B.locator('#v [data-a=who]',{hasText:'운영'}),r=!await o.count()?'명단에 없음':(await o.first().click(),await B.waitForTimeout(400),[await tx(B,'#gear').catch(()=>''),await tx(B,'#v .bagc').catch(()=>''),await B.locator('#v [data-a=gedit],#v [data-a=gnew],#v [data-a=meimg]').count()]);
    ok('다른 회원을 열면 쓰는 공이 보이고 고치기는 없음',r[0]==='운영님의 볼백|1개'&&r[1].startsWith('주력은 운영의 공')&&r[2]===0,r)}
  await A.sync();await mine(A);ok('운영진 본인 화면에는 DB에 있는 내 공이 보임',(await tx(A,'#gear'))==='마이볼백|1개'&&(await tx(A,'#v .bagc')).startsWith('주력은 운영의 공'),[await tx(A,'#gear')]);await mine(B);
  await ed();await B.fill('#f-n','새 스페어볼');await B.ck('gsave');await B.waitForTimeout(500);ok('고치면 DB의 같은 줄이 바뀜',gear('공회원')==='보라 공/15/오일 많은 날/false,새 스페어볼/-//true',gear('공회원'));
  await B.route('**/rest/v1/gear*',r=>r.request().method()==='DELETE'?r.abort():r.continue());await ed();await B.ck('gdrop');await B.click('#sure .del');await B.waitForTimeout(700);
  ok('지우기가 실패하면 알리고 DB는 그대로',gear('공회원').includes('새 스페어볼')&&await B.locator('#v [data-a=gdrop]').count()===1,[gear('공회원'),await toast(B)]);await B.unroute('**/rest/v1/gear*');await B.waitForTimeout(4200);
  await B.ck('gdrop');await B.click('#sure .del');await B.waitForTimeout(700);ok('다시 누르면 지워짐',gear('공회원')==='보라 공/15/오일 많은 날/false'&&await B.locator('#v .mbl').count()===1,gear('공회원'));
  ok('남의 공은 화면을 거치지 않고도 못 지움',await(async()=>{const g=sql("select g.id from public.gear g join public.members m on m.id=g.member_id where m.n='공회원' limit 1"),r=await A.evaluate(async g=>{const tk=JSON.parse(localStorage.getItem('teamcode-login')||'{}').access_token,x=await fetch('/rest/v1/gear?id=eq.'+g,{method:'DELETE',headers:{apikey:'k',authorization:'Bearer '+tk,prefer:'return=representation'}});return x.status+' '+await x.text()},g);return r.replace(/\s/g,'')==='200[]'&&gear('공회원')!==''})());
  // 기록 카드 사진: 에버가 있는 본인만. 진짜 앱 파일에서 사진이 만들어지는지 본다
  await mine(A);{const T=fs.mkdtempSync(path.join(os.tmpdir(),'m2db-'));await A.waitForTimeout(600);const[d]=await Promise.all([A.waitForEvent('download'),A.click('#v [data-a=meimg]')]),f=path.join(T,'c.png');await d.saveAs(f);const z=fs.readFileSync(f);
    ok('기록 카드 사진: PNG 1080x1350',d.suggestedFilename()===`TeamCODE_record_${today()}.png`&&z.slice(1,4).toString()==='PNG'&&z.readUInt32BE(16)===1080&&z.readUInt32BE(20)===1350&&z.length>20000,[d.suggestedFilename(),z.length]);if(process.env.SHOT)fs.copyFileSync(f,process.env.SHOT+'/e_card_db.png')}
  // 장부: 운영진만 적고 본다
  await A.tab('bill');ok('장부 카드: 처음에는 적어 두라는 안내',(await tx(A,'#v .lgc'))==='클럽 돈 적어 두기|들어온 돈과 나간 돈을 적으면 남은 돈이 저절로 셈돼요|보기'&&led()==='',await tx(A,'#v .lgc'));
  await A.ck('ledger');ok('빈 장부 안내',(await A.tx()).includes('아직 적은 것이 없어요.')&&(await tx(A,'#lgb'))==='0원');
  await A.click('#v [data-a=lgnew][data-v=in]');await A.waitForTimeout(300);await A.fill('#f-t','이월금');await A.fill('#f-amt','500000');await A.ck('lgsave');await A.waitForTimeout(500);
  await A.click('#v [data-a=lgnew][data-v=out]');await A.waitForTimeout(300);await A.click('#v [data-a=lgt][data-v="레인비"]');await A.fill('#f-amt','120000');await A.ck('lgsave');await A.waitForTimeout(500);const td=today();
  ok('적으면 DB에 적은 사람과 함께 남음',led()===`${td}/in/이월금/500000/운영,${td}/out/레인비/120000/운영`&&(await tx(A,'#lgb'))==='380,000원'&&(await toast(A)).includes('장부에 적었어요.'),[led(),await tx(A,'#lgb')]);await A.shot('ledger_db');
  await A.locator('#v [data-a=lgedit]',{hasText:'레인비'}).click();await A.waitForTimeout(300);await A.fill('#f-amt','130000');await A.ck('lgsave');await A.waitForTimeout(500);ok('고치면 같은 줄이 바뀌고 남은 돈이 다시 셈됨',led()===`${td}/in/이월금/500000/운영,${td}/out/레인비/130000/운영`&&(await tx(A,'#lgb'))==='370,000원',[led(),await tx(A,'#lgb')]);
  await B.sync();await B.tab('bill');ok('회원 화면에는 장부가 없음',!await B.locator('#v [data-a=ledger],#v .owe').count()&&!(await B.tx()).includes('장부'));
  ok('회원은 화면을 거치지 않고도 장부를 못 읽고 못 적음',await(async()=>{const r=await B.evaluate(async()=>{const tk=JSON.parse(localStorage.getItem('teamcode-login')||'{}').access_token,h={apikey:'k',authorization:'Bearer '+tk,'content-type':'application/json'},a=await fetch('/rest/v1/ledger?select=id',{headers:h}),b=await fetch('/rest/v1/rpc/ledger_save',{method:'POST',headers:h,body:JSON.stringify({id:crypto.randomUUID(),day:'2026-12-01',io:'in',t:'몰래',amt:1})});return[a.status,(await a.text()).replace(/\s/g,''),b.status,await b.text()]});return r[0]===200&&r[1]==='[]'&&r[2]>=400&&r[3].includes('forbidden')&&!led().includes('몰래')})());
  await A.locator('#v [data-a=lgedit]',{hasText:'레인비'}).click();await A.waitForTimeout(300);await A.ck('lgdel');await A.click('#sure .yn button:last-child');await A.waitForTimeout(600);ok('지우면 DB에서도 빠짐',led()===`${td}/in/이월금/500000/운영`&&(await tx(A,'#lgb'))==='500,000원',led());
  await A.ck('cancel');
  // 안 낸 돈 모음: 걷는 돈을 만들면 아직 안 보낸 사람이 묶이고, 보냈다고 하면 빠진다
  await A.ck('bnew');await A.fill('#f-t','1월 회비');await A.fill('#f-amt','20000');await A.ck('all');await A.ck('bsave');await A.waitForTimeout(500);const n=+sql("select count(*) from public.bill_people p join public.bills b on b.id=p.bill_id where b.t='1월 회비'");
  ok('걷는 돈을 만들면 안 낸 돈 모음이 생김',n>=2&&(await tx(A,'#v .owe')).startsWith(`아직 안 들어온 돈 ${(n*20000).toLocaleString('en-US')}원|${n}명: `),[n,await tx(A,'#v .owe').catch(()=>'')]);await A.shot('owe_db');
  await B.sync();await B.tab('bill');await B.locator('#v [data-a=sent]').first().click();await B.waitForTimeout(600);await A.sync();
  ok('보냈다고 한 회원은 모음에서 빠짐',(await tx(A,'#v .owe')).startsWith(`아직 안 들어온 돈 ${((n-1)*20000).toLocaleString('en-US')}원|${n-1}명: `)&&!(await tx(A,'#v .owe')).includes('공회원'),await tx(A,'#v .owe'));
  // 나갈 대회: 대회 이름이 DB에 함께 적혀 전날 알림에 쓰인다
  await A.tab('game');await A.ck('meets');await A.locator('main .mt',{hasText:'REV-X CUP'}).first().locator('[data-a=mgo]').click();await A.waitForTimeout(600);
  ok('나갈래요를 누르면 대회 이름이 함께 적힘',/REV-X CUP/.test(sql(`select coalesce(string_agg(title,','),'') from public.meet_go where member_id='${id('운영')}'`))&&(await toast(A)).includes('나갈 대회로 표시했어요.'),[sql("select coalesce(string_agg(meet_id||':'||coalesce(title,'-'),','),'') from public.meet_go"),await toast(A)]);
  ok('안내 글에 전날 알림',(await A.tx()).includes('전날 저녁에 폰 알림으로 한 번 알려 드려요.'));await A.ck('cancel').catch(()=>{});
  // 표가 없거나 못 읽으면 숨긴다 (DB를 올리기 전의 앱이 깨지지 않게)
  sql('drop table public.gear cascade');sql('drop table public.ledger cascade');for(const p of[A,B]){await p.reload();await p.waitForSelector('nav button[aria-current]');await p.waitForTimeout(400)}
  await mine(B);ok('표가 없으면 내 공 칸이 없고 화면은 그대로',!await B.locator('#gear,#v [data-a=gnew]').count()&&(await B.tx()).length>20);
  await A.tab('bill');ok('표가 없으면 장부 카드가 없고 걷는 돈은 그대로',!await A.locator('#v [data-a=ledger]').count()&&await A.locator('#v [data-a=bnew]').count()===1&&(await A.tx()).includes('1월 회비'));
  await A.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('tc-news-'))localStorage.removeItem(k)});await A.tab('home');await A.reload();await A.waitForSelector('nav button[aria-current]');await A.waitForTimeout(400);
  ok('표가 없으면 새로 생긴 기능에서도 내 공과 장부를 뺌',await(async()=>{const o=A.locator('.news');if(!await o.count())return'소식 카드 없음';await A.click('.nwb');const t=await o.innerText();return t.includes('내 기록 카드')&&!t.includes('마이볼백')&&!t.includes('장부')})()===true);
  ok('화면 오류 없음',!A.er.length&&!B.er.length,[A.er,B.er]);await br.close();srv.close();console.log(bad()?`실패 ${bad()}`:'모두 통과');process.exit(bad()?1:0)})();
