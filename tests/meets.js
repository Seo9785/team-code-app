// 대회 일정 점검: 일정 탭의 들어가는 칸, 대회 29개와 신청 버튼, 주최별 보기, 접수 날 강조, 지난 대회, 뒤로 가기. 사용: node tests/meets.js [그림 폴더]
const{chromium}=require('playwright'),fs=require('fs'),O=process.argv[2];let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g).slice(0,500))};
const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname+'/preview.html'))}).listen(8182);
const HOST=['https://bowlingkorea.com/','https://brunswickkorea.co.kr/','https://www.perfectkorea.com/'];
const open=async(b,w,h,at,me)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,isMobile:true,timezoneId:'Asia/Seoul'}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
  await p.clock.setFixedTime(new Date(at+'+09:00'));await p.addInitScript(()=>{for(let i=1;i<13;i++)localStorage.setItem('tc-guide-m'+i,'1')});await p.goto('http://localhost:8182/');await p.waitForSelector('#splash',{state:'detached'});
  if(me)await p.selectOption('#who',me);return p};
const cards=p=>p.evaluate(()=>[...document.querySelectorAll('main .mt')].map(o=>{const a=o.querySelector('a');return{t:o.querySelector('b').textContent,s:[...o.querySelectorAll('.soft')].map(x=>x.textContent),hot:o.classList.contains('warn'),u:a?.href||'',tg:a?.target||'',rel:a?.rel||'',al:a?.getAttribute('aria-label')||'',aw:a?Math.round(a.getBoundingClientRect().width):0,ah:a?Math.round(a.getBoundingClientRect().height):0}}));
const ov=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),h2=p=>p.evaluate(()=>[...document.querySelectorAll('main h2')].map(o=>o.textContent));
(async()=>{const b=await chromium.launch();
  for(const[w,h,me]of[[360,780,''],[320,568,'m4']]){console.log(`--- ${w}x${h}${me?' 회원':' 운영진'}, 2026-12-26`);
    const p=await open(b,w,h,'2026-12-26T10:00:00',me);ok('접수 날이 아니면 홈에 대회 카드 없음',!(await cards(p)).length);
    await p.click('nav button[data-v=game]');const e=await p.locator('[data-a=meets]').innerText();
    ok('일정 탭에 대회 일정 칸',(await h2(p)).includes('대회 일정')&&/앞으로 열릴 대회 29개/.test(e),e);ok('다음 대회와 다음 접수',/다음 대회 1월 24일 제84회 고객감사 페스티벌/.test(e)&&/다음 접수 1월 27일 제24회 브런스윅 챌린지컵 1차 지역예선 선접수/.test(e),e);
    ok('일정 탭 옆으로 넘침 없음',await ov(p)<=0);if(O)await p.screenshot({path:`${O}/meets_${w}_list.png`,fullPage:true});
    await p.click('[data-a=meets]');let L=await cards(p);
    ok('대회 29개',L.length===29,L.length);ok('신청 버튼 29개가 주최 측 주소로 새 창에서 열림',L.every(x=>HOST.some(u=>x.u.startsWith(u))&&x.tg==='_blank'&&/noopener/.test(x.rel)),L.filter(x=>!HOST.some(u=>x.u.startsWith(u))));
    ok('신청 버튼이 누르기 충분한 크기이고 이름이 읽힘',L.every(x=>x.aw>=44&&x.ah>=44&&x.al===x.t+' 신청 페이지 열기'),L.map(x=>[x.aw,x.ah]).slice(0,3));
    ok('달마다 묶임',JSON.stringify(await h2(p))===JSON.stringify(['대회 일정',...Array.from({length:12},(_,i)=>`2027년 ${i+1}월`)]),await h2(p));
    const D=L.map(x=>{const m=x.s[0].match(/^(\d+)월 (\d+)일/);return m[1]*100+ +m[2]});ok('날짜 순서',D.every((v,i)=>!i||D[i-1]<=v)&&/^1월 24일 \(일\) · D-29 · 진승$/.test(L[0].s[0])&&/^12월 12일 \(일\) · D-351 · 퍼펙트코리아$/.test(L[28].s[0]),[L[0].s,L[28].s]);
    const br=L.find(x=>x.t==='제24회 브런스윅 챌린지컵 1차 지역예선');ok('발표된 접수일을 보여 줌',br.s.at(-1)==='선접수 1월 27일 · 접수 2월 3일'&&/하남 미사540/.test(br.s[1]),br.s);
    ok('발표 전인 대회는 발표 전이라고 적음',L.filter(x=>x.s.at(-1)==='접수일은 아직 발표 전이에요').length===24,L.filter(x=>x.s.at(-1)==='접수일은 아직 발표 전이에요').length);ok('오늘 접수가 아니면 강조 없음',!L.some(x=>x.hot));
    ok('대회 화면 옆으로 넘침 없음',await ov(p)<=0,await ov(p));if(O)await p.screenshot({path:`${O}/meets_${w}_all.png`});
    for(const[i,n,k]of[[2,'진승',14],[3,'브런스윅',6],[4,'퍼펙트코리아',9],[1,'전체',29]]){await p.click(`.seg.k-h button:nth-child(${i})`);L=await cards(p);ok(`${n} ${k}개`,L.length===k&&(n==='전체'||L.every(x=>x.s[0].endsWith(n)))&&await p.locator('.seg.k-h .on').innerText()===n,L.length);if(O&&i===3)await p.screenshot({path:`${O}/meets_${w}_b.png`})}
    {const c=()=>p.locator('.mm').innerText(),bx=await p.locator('.mm button').boundingBox();ok('접수 시작 알림 카드',/^접수 시작 알림\n접수가 시작될 즈음 폰으로 한 번 알려 드려요\n끄기$/.test(await c())&&bx.width>=44&&bx.height>=44,await c());
      await p.click('.mm button');await p.waitForTimeout(300);ok('끄면 글과 버튼이 바뀜',/지금은 꺼져 있어요\n켜기$/.test(await c())&&(await cards(p)).length===29,await c());if(O)await p.screenshot({path:`${O}/meets_${w}_off.png`});
      await p.click('.mm button');await p.waitForTimeout(300);ok('다시 켜짐',/한 번 알려 드려요\n끄기$/.test(await c()),await c());ok('알림 카드가 있어도 옆으로 넘침 없음',await ov(p)<=0)}
    await p.click('[data-a=cancel]');ok('닫기를 누르면 일정 목록',await p.locator('[data-a=meets]').count()===1&&!(await cards(p)).length);
    await p.click('[data-a=meets]');await p.goBack();await p.waitForTimeout(300);ok('뒤로 가기로도 닫힘',await p.locator('[data-a=meets]').count()===1&&!(await cards(p)).length);
    await p.evaluate(()=>{location.hash='meets'});await p.waitForTimeout(300);ok('#meets 주소로 바로 열림',(await cards(p)).length===29);await p.context().close()}
  {console.log('--- 390x844 회원, 접수 날 2027-01-27');const p=await open(b,390,844,'2027-01-27T09:00:00','m4');let L=await cards(p);
    ok('접수 날에는 홈 맨 위에 그 대회 카드',L.length===1&&L[0].hot&&L[0].t==='제24회 브런스윅 챌린지컵 1차 지역예선'&&L[0].s.at(-1)==='오늘 선접수 시작 · 접수 2월 3일'&&L[0].u.startsWith(HOST[1]),L);
    ok('홈 옆으로 넘침 없음',await ov(p)<=0);if(O)await p.screenshot({path:`${O}/meets_390_home.png`});
    await p.click('nav button[data-v=game]');await p.click('[data-a=meets]');L=await cards(p);ok('지난 대회 1개는 아래로, 신청 버튼 없음',L.length===29&&L.filter(x=>x.u).length===28&&(await h2(p)).at(-1)==='지난 대회'&&L.at(-1).t==='제84회 고객감사 페스티벌'&&L.at(-1).s.length===1,[L.at(-1),await h2(p)]);
    ok('목록에서도 접수 날 대회만 강조',L.filter(x=>x.hot).length===1);await p.context().close()}
  {console.log('--- 360x780 운영진, 다음 날 2027-01-28');const p=await open(b,360,780,'2027-01-28T09:00:00','');ok('다음 날에는 홈 카드가 사라짐',!(await cards(p)).length);
    await p.click('nav button[data-v=game]');const e=await p.locator('[data-a=meets]').innerText();ok('다음 접수가 일반 접수로 바뀜',/앞으로 열릴 대회 28개/.test(e)&&/다음 대회 2월 14일 퍼펙트코리아 투어 1차/.test(e)&&/다음 접수 2월 3일 제24회 브런스윅 챌린지컵 1차 지역예선\n/.test(e),e);await p.context().close()}
  await b.close();s.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0)})();
