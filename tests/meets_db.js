// 대회 일정을 DB에서 읽는 부분 점검: 접수 시간·접수 중·마감·안내 글 표시, 접수 시작 알림 끄고 켜기, 알림을 누르면 신청 페이지 열기.
// 사용: bash db/local_run.sh <postgrest> "node tests/meets_db.js"
const{start,sql,ok,bad,srv}=require('./e2e_base.js');
const OWN=/^(맥스 드림 투어|HC컵|REV-X CUP|챔피언십컵)/,cards=async(p,all)=>(await cards0(p)).filter(x=>all||!OWN.test(x.t)),cards0=p=>p.evaluate(()=>[...document.querySelectorAll('main .mt')].map(o=>({t:o.querySelector('b').textContent,s:[...o.querySelectorAll('.soft')].map(x=>x.textContent),hot:o.classList.contains('warn'),u:o.querySelector('a')?.href||''})));
const at=(d,h=0)=>{const x=new Date(Date.now()+d*864e5+h*36e5+9*36e5).toISOString();return[x.slice(0,10),x.slice(11,16)]},md=s=>+s.slice(5,7)+'월 '+ +s.slice(8,10)+'일';
(async()=>{const{br,open}=await start(),A=await open();await A.click('[data-go=in]');await A.fill('[name=name]','운영');await A.fill('[name=pin]','111111');await A.click('form .go');await A.waitForSelector('nav button[aria-current]');await A.waitForTimeout(300);
  if(await A.locator('[data-u=skip]').count())await A.click('[data-u=skip]');
  ok('접수 날이 아니면 홈에 대회 카드 없음',!(await cards(A)).length);await A.tab('game');await A.ck('meets');let L=await cards(A);
  ok('DB의 대회 29개',L.length===29&&L[0].t==='제84회 고객감사 페스티벌',L.length);{const N=await cards(A,1);ok('DB에 없는 로드필드·MK 대회 39개는 앱에 적어 둔 것으로 함께 보임',N.length===68&&N.filter(x=>OWN.test(x.t)).length===39&&N.find(x=>x.t==='REV-X CUP').u==='https://www.lordfield.com/board/%EB%8C%80%ED%9A%8C%EC%A0%91%EC%88%98/3001/',N.length);ok('알림만 맡는 DB 줄(db/022)은 화면에 섞이지 않음',N.filter(x=>/금촌 MK|쌍문나이스락|^HC컵/.test(x.t)).length===3&&N.find(x=>/금촌 MK/.test(x.t)).u==='https://band.us/@geumchon',N.filter(x=>/금촌 MK|쌍문나이스락|^HC컵/.test(x.t)));ok('서버가 읽지 않는 주최는 따로 적음',(await A.tx()).includes('로드필드와 MK는 확인한 날까지 발표된 것만 있어요'))}ok('저절로 채워진다는 안내',(await A.tx()).includes('접수 날짜와 시간은 주최 측 홈페이지에 올라오면 저절로 채워져요'));
  ok('발표 전 24개',L.filter(x=>x.s.at(-1)==='접수일은 아직 발표 전이에요').length===24);
  // 접수 시각이 들어오면 보여 준다
  const[d1,t1]=at(3),[d2]=at(5);sql(`update public.meets set open_day='${d1}',open_time='13:00',close_day='${d2}',close_time='18:00',note='볼링장마다 접수 시작이 달라요: 용인 엑스핀 ${md(d1)} 12:00' where id='j2027-01-24'`);await A.sync();
  L=await cards(A);ok('대회 화면을 연 채로도 새 접수 시간이 보임',L.length===29);const c=()=>L.find(x=>x.t==='제84회 고객감사 페스티벌');
  ok('접수 시각과 마감, 안내 글',c().s.at(-2)===`접수 ${md(d1)} 13:00 · 마감 ${md(d2)} 18:00`&&c().s.at(-1).startsWith('볼링장마다 접수 시작이 달라요')&&!c().hot,c().s);
  // 지금 접수 중
  const[d0]=at(0);sql(`update public.meets set open_day='${at(-1)[0]}',live=true where id='j2027-01-24'`);await A.sync();L=await cards(A);ok('지금 접수 중이면 강조',c().s.at(-2)===`지금 접수 중이에요 · 마감 ${md(d2)} 18:00`&&c().hot,c().s);
  await A.ck('cancel');await A.tab('home');ok('어제 열린 접수는 홈에 올리지 않음',!(await cards(A)).length);
  sql(`update public.meets set open_day='${d0}' where id='j2027-01-24'`);await A.sync();L=await cards(A);ok('오늘 열린 접수는 홈에도',L.length===1&&L[0].hot&&L[0].u==='https://bowlingkorea.com/tournament/apply',L);await A.shot('meets_home');
  // 마감이 지나면
  sql(`update public.meets set close_day='${at(-1)[0]}',live=false where id='j2027-01-24'`);await A.sync();ok('마감 뒤에는 홈에서 내려감',!(await cards(A)).length);await A.tab('game');await A.ck('meets');L=await cards(A);ok('마감 뒤에는 끝났다고만 적음',c().s.at(-1)==='접수가 끝났어요'&&c().s.length===2&&!c().hot,c().s);
  // 접수 시작 알림 끄고 켜기
  const me=sql("select id from public.members where n='운영'"),nm=()=>sql(`select coalesce((select nomeet::text from public.member_info where member_id='${me}'),'none')`),card=()=>A.locator('.mm').innerText();
  ok('알림 카드: 받는 중',/접수 시작 알림\n접수가 시작될 즈음 폰으로 한 번 알려 드려요\n끄기/.test(await card())&&nm()!=='true',await card());await A.shot('meets_db');
  await A.click('.mm button');await A.waitForTimeout(500);ok('끄면 DB에 적히고 글이 바뀜',nm()==='true'&&/지금은 꺼져 있어요\n켜기/.test(await card())&&(await A.locator('#toast').innerText()).includes('접수 시작 알림을 껐어요'),[nm(),await card()]);
  ok('끈 뒤에도 대회 화면 그대로',(await cards(A)).length===29);await A.reload();await A.waitForSelector('nav button[aria-current]');await A.tab('game');await A.ck('meets');ok('다시 열어도 꺼진 채',/지금은 꺼져 있어요\n켜기/.test(await card()),await card());
  await A.click('.mm button');await A.waitForTimeout(500);ok('다시 켜면 DB도 바뀜',nm()==='false'&&/끄기/.test(await card()),[nm(),await card()]);
  const b=await A.locator('.mm button').boundingBox();ok('끄기 버튼이 누르기 충분한 크기',b.width>=44&&b.height>=44,b);ok('옆으로 넘침 없음',await A.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0);
  // 알림을 누르면 주최 측 신청 페이지가 열린다
  await A.ck('cancel');await A.tab('home');const sw=A.context().serviceWorkers()[0]||await A.context().waitForEvent('serviceworker');
  const tap=(u,mode)=>sw.evaluate(async([u,mode])=>{const o=[];self.clients.openWindow=async x=>{o.push(x);if(mode==='no'||!/^https:\/\/(bowlingkorea|brunswickkorea|www\.perfectkorea|www\.lordfield|band|www\.band|www\.mkmallkorea)\./.test(x)&&mode==='ext')throw new Error('no');return null};const r=await show(u);return{r,o}},[u,mode]);
  let r=await tap('./#go=https://bowlingkorea.com/tournament/apply','ext');await A.waitForTimeout(500);ok('진승 알림은 신청 페이지를 엶',r.r===true&&r.o.length===1&&r.o[0]==='https://bowlingkorea.com/tournament/apply',r);ok('앱은 대회 일정에 맞춰 둠',(await cards(A)).length===29);
  await A.ck('cancel');await A.tab('home');r=await tap('./#go=https://www.perfectkorea.com/championship/list.pk?mid=H7&mn=3&smn=7','ext');ok('퍼펙트코리아 주소는 물음표 뒤까지 그대로',r.o[0]==='https://www.perfectkorea.com/championship/list.pk?mid=H7&mn=3&smn=7',r);
  r=await tap('./#go=https://brunswickkorea.co.kr/contest/receive_contest.html','ext');ok('브런스윅 주소',r.o[0]==='https://brunswickkorea.co.kr/contest/receive_contest.html',r);
  for(const u of['https://www.lordfield.com/board/%EB%8C%80%ED%9A%8C%EC%A0%91%EC%88%98/3001/','https://band.us/@gunsanamfbowling','https://www.band.us/band/96493271','https://www.mkmallkorea.com/']){await A.ck('cancel');await A.tab('home');r=await tap('./#go='+u,'ext');ok('로드필드·MK 신청 주소도 열림 '+u.slice(8,26),r.r===true&&r.o[0]===u,r)}
  await A.ck('cancel');await A.tab('home');r=await tap('./#go=https://band.us.evil.example/x','ext');await A.waitForTimeout(500);ok('비슷한 이름의 다른 주소는 열지 않음',!r.o.some(x=>x.includes('evil')),r);
  await A.ck('cancel');await A.tab('home');r=await tap('./#go=https://bowlingkorea.com.evil.example/x','ext');await A.waitForTimeout(500);ok('다른 주소는 열지 않고 앱의 대회 일정으로',!r.o.some(x=>x.includes('evil'))&&(await cards(A)).length===29,r);
  await A.ck('cancel');await A.tab('home');r=await tap('./#go=javascript:alert(1)','ext');ok('주소가 아닌 것도 열지 않음',!r.o.some(x=>/javascript/.test(x)),r);
  await A.ck('cancel');await A.tab('home');r=await tap('./#go=https://bowlingkorea.com/tournament/apply','no');await A.waitForTimeout(500);ok('신청 페이지를 못 열면 앱의 대회 일정',(await cards(A)).length===29,r);
  // 앱을 #go= 주소로 열어도 대회 일정
  await A.ck('cancel');await A.tab('home');await A.evaluate(()=>{location.hash='go=https://bowlingkorea.com/tournament/apply'});await A.waitForTimeout(400);ok('#go= 주소로 열면 대회 일정',(await cards(A)).length===29);
  ok('화면 오류 없음',!A.er.length,A.er);await br.close();srv.close();console.log(bad()?`실패 ${bad()}`:'모두 통과');process.exit(bad()?1:0)})();
