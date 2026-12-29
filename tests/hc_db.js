// 핸디 바꾸기를 시험용 DB에 붙여 점검: 운영진이 누르면 DB의 핸디만 바뀌고 점수는 그대로다.
// 사용: bash db/local_run.sh <postgrest> "node tests/hc_db.js"
const{start,sql,ok,bad,srv}=require('./e2e_base.js');const id=n=>sql(`select id from public.members where n='${n}'`);
(async()=>{const{br,open}=await start(),A=await open();await A.click('[data-go=in]');await A.fill('[name=name]','운영');await A.fill('[name=pin]','111111');await A.click('form .go');await A.waitForSelector('nav button[aria-current]');await A.waitForTimeout(300);if(await A.locator('[data-u=skip]').count())await A.click('[data-u=skip]');
  const a=id('가'),b=id('나'),pl=`jsonb_build_object('${a}','{"n":"가","a":185,"h":0,"o":0,"s":{"g0":"190"}}'::jsonb,'${b}','{"n":"나","a":150,"h":0,"o":1,"s":{"g0":"180"}}'::jsonb)`;
  sql(`insert into public.events(id,data) values('evhc',jsonb_build_object('kind','벙','title','핸디 벙','date','2099-03-03','time','19:00','place','시험','by','${a}','games',2,'teams',0,'rsvp','{}'::jsonb,'players',${pl},'sides',jsonb_build_object('hhhh',jsonb_build_object('n','총핀','amt',1000,'g','all','hc',false,'d','w1','by','${a}','p',jsonb_build_object('${a}',1,'${b}',1)))))`);
  const was=sql(`select data->'players' from public.events where id='evhc'`),hc=()=>sql(`select data->'sides'->'hhhh'->>'hc' from public.events where id='evhc'`);
  await A.sync();await A.tab('game');await A.locator('#v [data-a=open]',{hasText:'핸디 벙'}).first().click();await A.waitForTimeout(350);await A.locator('#tabs [data-v=side]').click();await A.waitForTimeout(350);
  await A.locator('summary',{hasText:'핸디 바꾸기'}).click();await A.locator('.k-hc button',{hasText:'티어 핸디'}).click();await A.waitForTimeout(800);
  ok('DB에 티어 핸디 표가 적힘',JSON.parse(hc()).length===10,hc());ok('점수는 그대로',sql(`select data->'players' from public.events where id='evhc'`)===was);ok('화면 순위도 바뀜',(await A.tx()).includes('1등 나'),await A.tx());
  await A.locator('#toast button').click();await A.waitForTimeout(800);ok('되돌리기도 DB에 적힘',hc()==='false',hc());
  await br.close();srv.close();process.exit(bad()?1:0)})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
