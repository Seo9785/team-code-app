// 입금 확인을 누르면 장부에 저절로 적히는지 시험용 DB에 붙여 점검 (db/028): 걷는 돈, 정기전 참가비, 취소, 되돌리기, 저절로 적힌 줄은 못 고침.
// 사용: bash db/local_run.sh <postgrest> "node tests/lgauto_db.js"
const{start,sql,ok,bad,srv}=require('./e2e_base.js');
const id=n=>sql(`select id from public.members where n='${n}'`),toast=p=>p.locator('#toast span').first().innerText(),into=async p=>{await p.waitForSelector('nav button[aria-current]');await p.waitForTimeout(300);if(await p.locator('[data-u=skip]').count())await p.click('[data-u=skip]')};
const auto=()=>sql("select coalesce(string_agg(l.src||'/'||l.t||'/'||l.amt||'/'||l.io||'/'||l.day||'/'||(select count(*) from jsonb_object_keys(l.who))||'/'||coalesce(m.n,'-'),',' order by l.src,l.day),'') from public.ledger l left join public.members m on m.id=l.by where l.src is not null");
const tx=(p,x)=>p.locator(x).first().innerText().then(t=>t.replace(/\n+/g,'|')),today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'}),md=d=>`${+d.slice(5,7)}월 ${+d.slice(8)}일`;
(async()=>{const{br,open}=await start(),A=await open(),B=await open(),td=today();
  await A.click('[data-go=in]');await A.fill('[name=name]','운영');await A.fill('[name=pin]','111111');await A.click('form .go');await into(A);
  await B.click('[data-go=up]');for(const[k,v]of Object.entries({name:'돈회원',pin:'482913',phone:'01000004444',birth:'19950505'}))await B.fill(`[name=${k}]`,v);await B.selectOption('[name=w]','0');await B.click('form .go');await into(B);
  const mb=id('돈회원'),ga=id('가');
  // 걷는 돈: 회원이 송금 완료를 눌러도 장부에는 안 적히고, 운영진이 입금 확인을 눌러야 적힌다
  await A.sync();await A.tab('bill');await A.ck('bnew');await A.fill('#f-t','1월 회비');await A.fill('#f-amt','20000');await A.ck('all');await A.ck('bsave');await A.waitForTimeout(500);const bid=sql("select id from public.bills where t='1월 회비'"),src='b:'+bid;
  ok('걷는 돈을 만들기만 해서는 장부에 안 적힘',bid.length===36&&auto()===''&&(await tx(A,'#v .lgc')).startsWith('클럽 돈 적어 두기|'),[bid,auto()]);
  await B.sync();await B.tab('bill');await B.locator('#v [data-a=sent]').first().click();await B.waitForTimeout(600);ok('회원의 송금 완료는 장부에 안 적힘',auto()===''&&sql(`select st from public.bill_people where bill_id='${bid}' and member_id='${mb}'`)==='sent',auto());
  await A.sync();if(!await A.locator(`#v details[data-id="${bid}"][open]`).count())await A.click(`#v details[data-id="${bid}"] summary`);await A.waitForTimeout(200);
  await A.click(`#v [data-a=ok][data-v="${bid}|${mb}"]`);await A.waitForTimeout(900);
  ok('입금 확인을 누르면 DB 장부에 들어온 돈으로 한 줄 (적은 사람은 확인한 운영진)',auto()===`${src}/1월 회비/20000/in/${td}/1/운영`&&sql(`select who->>'${mb}' from public.ledger where src='${src}'`)==='20000',auto());
  ok('알림에 장부에도 적었다고 나오고, 장부 카드가 새로 고침 없이 바뀜',(await toast(A)).endsWith('입금을 확인했어요. 장부에도 적었어요.')&&(await tx(A,'#v .lgc')).startsWith('남은 돈 20,000원|'),[await toast(A),await tx(A,'#v .lgc')]);
  await A.click(`#v [data-a=ok][data-v="${bid}|${ga}"]`);await A.waitForTimeout(900);ok('한 사람 더 확인하면 같은 줄이 40,000원',auto()===`${src}/1월 회비/40000/in/${td}/2/운영`&&(await tx(A,'#v .lgc')).startsWith('남은 돈 40,000원|'),[auto(),await tx(A,'#v .lgc')]);
  // 장부 화면: 자동 표시, 누르면 누가 냈는지, 고칠 수 없음
  await A.ck('ledger');ok('장부에 자동 표시와 몇 명인지',(await tx(A,'#v .ldg .man'))===`1월 회비 자동|${md(td)} · 입금 확인 2명|+40,000원`&&(await tx(A,'#lgb'))==='40,000원',await tx(A,'#v .ldg .man'));await A.shot('lgauto_db');
  await A.locator('#v [data-a=lgedit]',{hasText:'1월 회비'}).click();await A.waitForTimeout(300);
  {const t=await A.tx(),w=(await tx(A,'#lgw')).replace(/\s+/g,' ').split(', ').sort().join();ok('누르면 누가 냈는지 보이고 고치는 칸은 없음',(await tx(A,'#v h2'))==='저절로 적힌 줄'&&w==='가,돈회원'&&!await A.locator('#f-amt,#f-t,#v [data-a=lgsave]').count()&&t.includes(`${md(td)}에 입금 확인한 2명`),[w,t])}
  ok('화면을 거치지 않고도 저절로 적힌 줄은 못 고침',await(async()=>{const lid=sql(`select id from public.ledger where src='${src}'`),r=await A.evaluate(async i=>{const tk=JSON.parse(localStorage.getItem('teamcode-login')||'{}').access_token,h={apikey:'k',authorization:'Bearer '+tk,'content-type':'application/json'},a=await fetch('/rest/v1/rpc/ledger_save',{method:'POST',headers:h,body:JSON.stringify({id:i,day:'2026-12-01',io:'in',t:'고침',amt:1})}),b=await fetch('/rest/v1/ledger?id=eq.'+i,{method:'PATCH',headers:{...h,prefer:'return=representation'},body:JSON.stringify({amt:1})});return[a.status,await a.text(),b.status]},lid);return r[0]>=400&&r[1].includes('ledger_auto')&&r[2]>=400&&auto()===`${src}/1월 회비/40000/in/${td}/2/운영`})());
  ok('회원은 저절로 적힌 줄도 못 읽음',await B.evaluate(async()=>{const tk=JSON.parse(localStorage.getItem('teamcode-login')||'{}').access_token,a=await fetch('/rest/v1/ledger?select=id,src,who',{headers:{apikey:'k',authorization:'Bearer '+tk}});return a.status+(await a.text()).replace(/\s/g,'')})==='200[]');
  await A.ck('cancel');await A.ck('cancel');
  // 확인 취소와 되돌리기
  if(!await A.locator(`#v details[data-id="${bid}"][open]`).count())await A.click(`#v details[data-id="${bid}"] summary`);await A.waitForTimeout(200);
  await A.click(`#v [data-a=ok][data-v="${bid}|${ga}"]`);await A.waitForTimeout(900);ok('확인을 취소하면 그 사람 몫만 빠짐',auto()===`${src}/1월 회비/20000/in/${td}/1/운영`&&(await toast(A)).endsWith('확인을 취소했어요.')&&(await tx(A,'#v .lgc')).startsWith('남은 돈 20,000원|'),[auto(),await toast(A)]);
  await A.click('#toast button');await A.waitForTimeout(900);ok('되돌리기를 누르면 다시 들어감',auto()===`${src}/1월 회비/40000/in/${td}/2/운영`,auto());
  await A.click(`#v [data-a=ok][data-v="${bid}|${ga}"]`);await A.waitForTimeout(700);await A.click(`#v [data-a=ok][data-v="${bid}|${mb}"]`);await A.waitForTimeout(900);
  ok('모두 취소하면 줄이 없어지고 장부 카드도 처음으로',auto()===''&&(await tx(A,'#v .lgc')).startsWith('클럽 돈 적어 두기|')&&sql(`select st from public.bill_people where bill_id='${bid}' and member_id='${mb}'`)==='',[auto(),await tx(A,'#v .lgc')]);
  // 저절로 적힌 줄을 지워도 입금 확인은 그대로
  await A.click(`#v [data-a=ok][data-v="${bid}|${ga}"]`);await A.waitForTimeout(900);await A.ck('ledger');await A.locator('#v [data-a=lgedit]',{hasText:'1월 회비'}).click();await A.waitForTimeout(300);await A.ck('lgdel');await A.click('#sure .yn button:last-child');await A.waitForTimeout(700);
  ok('줄을 지우면 장부에서만 빠지고 입금 확인은 그대로',auto()===''&&sql(`select st from public.bill_people where bill_id='${bid}' and member_id='${ga}'`)==='ok'&&(await tx(A,'#lgb'))==='0원',[auto(),await tx(A,'#lgb').catch(()=>'')]);await A.ck('cancel');
  // 정기전 참가비
  sql(`insert into public.events(id,data) values('evfee',jsonb_build_object('kind','정기전','title','시험 정기전','date','2099-03-04','time','19:00','games',3,'fee',15000,'rsvp',jsonb_build_object('${ga}','yes','${mb}','yes')))`);
  await B.sync();await A.sync();await A.tab('game');await A.ck('open','evfee');await A.waitForTimeout(300);if(!await A.locator('#v details[data-pay=evfee][open]').count())await A.click('#v details[data-pay=evfee] summary');await A.waitForTimeout(200);
  await A.click(`#v [data-a=eok][data-v="evfee|${mb}"]`);await A.waitForTimeout(900);ok('참가비 확인: 일정 이름과 날짜로 한 줄',auto()===`e:evfee/시험 정기전 참가비 3/4/15000/in/${td}/1/운영`&&(await toast(A)).endsWith('입금을 확인했어요. 장부에도 적었어요.'),[auto(),await toast(A)]);
  await A.click(`#v [data-a=eok][data-v="evfee|${ga}"]`);await A.waitForTimeout(900);ok('참가비 한 사람 더: 같은 줄 30,000원',auto()===`e:evfee/시험 정기전 참가비 3/4/30000/in/${td}/2/운영`,auto());
  await A.click('#toast button');await A.waitForTimeout(900);ok('되돌리기: 15,000원으로',auto()===`e:evfee/시험 정기전 참가비 3/4/15000/in/${td}/1/운영`,auto());
  await A.click(`#v [data-a=eok][data-v="evfee|${mb}"]`);await A.waitForTimeout(900);ok('참가비 확인을 모두 취소하면 줄이 없어짐',auto()==='',auto());
  ok('화면 오류 없음',!A.er.length&&!B.er.length,[A.er,B.er]);await br.close();srv.close();console.log(bad()?`실패 ${bad()}`:'모두 통과');process.exit(bad()?1:0)})();
