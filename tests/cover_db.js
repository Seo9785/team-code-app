// 회원이 자기 올커버를 누르면 시험용 DB에 적히는지 점검. 사용: bash db/local_run.sh <postgrest> "node tests/cover_db.js"
const{start,sql,ok,bad,srv}=require('./e2e_base.js');const id=n=>sql(`select id from public.members where n='${n}'`);
(async()=>{const{br,open}=await start(),into=async p=>{await p.waitForSelector('nav button[aria-current]');await p.waitForTimeout(300);if(await p.locator('[data-u=skip]').count())await p.click('[data-u=skip]')},B=await open(),A=await open();
  await A.click('[data-go=in]');await A.fill('[name=name]','운영');await A.fill('[name=pin]','111111');await A.click('form .go');await into(A);
  await B.click('[data-go=up]');for(const[k,v]of Object.entries({name:'올커회원',pin:'482913',phone:'01000004444',birth:'19930303'}))await B.fill(`[name=${k}]`,v);await B.selectOption('[name=w]','0');await B.click('form .go');await into(B);
  const a=id('가'),m=id('올커회원');sql(`insert into public.events(id,data) values('evcv',jsonb_build_object('kind','정기전','title','올커 일정','date',private.today(),'time','19:00','games',2,'players',jsonb_build_object('${a}','{"n":"가","a":180,"s":{"g0":"190"}}'::jsonb,'${m}','{"n":"올커회원","a":150,"s":{}}'::jsonb)))`);
  const go=async p=>{await p.sync();await p.tab('game');await p.locator('#v [data-a=open]',{hasText:'올커 일정'}).first().click();await p.waitForTimeout(350);await p.locator('#tabs [data-v=score]').click();await p.waitForTimeout(350)},ac=i=>sql(`select coalesce(data->'ac'->'${i}'->>'g0','-') from public.events where id='evcv'`);
  await go(B);await B.fill(`#s-${m}-0`,'201');await B.click(`#a-${m}-0`);await B.waitForTimeout(1200);ok('방금 적은 점수와 올커버가 함께 DB에 적힘',ac(m)==='1'&&sql(`select data->'players'->'${m}'->'s'->>'g0' from public.events where id='evcv'`)==='201',[ac(m),await B.locator('#toast').innerText()]);
  await B.click(`#a-${m}-0`);await B.waitForTimeout(900);ok('다시 누르면 지워짐',ac(m)==='0',ac(m));
  await go(A);await A.click(`#a-${a}-0`);await A.waitForTimeout(900);ok('운영진은 다른 회원 것도 표시',ac(a)==='1',ac(a));
  await B.sync();await B.waitForTimeout(300);ok('회원 화면에 다른 사람 표시가 보임',await B.locator(`span#a-${a}-0`).isVisible());
  await br.close();srv.close();process.exit(bad()?1:0)})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
