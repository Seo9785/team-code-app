// 옆으로 밀어 넘기기 점검: 아래 메뉴, 위쪽 탭, 고르는 줄, 끝 칸, 빼 둔 화면(점수·적는 화면), 위아래 스크롤, 옆으로 스크롤되는 곳, 화면 가장자리, 동작 줄이기.
// 사용: node tests/swipe.js [그림 폴더]
const{chromium}=require('playwright'),fs=require('fs'),O=process.argv[2];let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g).slice(0,600))};
const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname+'/preview.html'))}).listen(8191);
const run=async(b,w,h,still,me)=>{console.log(`--- ${w}x${h}${still?' 동작 줄이기':''}${me?' 회원':' 운영진'}`);
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,isMobile:true,reducedMotion:still?'reduce':'no-preference',timezoneId:'Asia/Seoul'}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
  await p.clock.setFixedTime(new Date('2026-12-26T10:00:00+09:00'));await p.addInitScript(()=>{for(let i=1;i<13;i++)localStorage.setItem('tc-guide-m'+i,'1')});await p.goto('http://localhost:8191/');await p.waitForSelector('#splash',{state:'detached'});if(me)await p.selectOption('#who',me);
  const cdp=await c.newCDPSession(p),nap=t=>p.waitForTimeout(t),touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  // 진짜 손가락처럼 누르고, 조금씩 움직이고, 뗀다
  const drag=async(x0,y0,dx,dy,ms=160,up=true)=>{const k=Math.max(4,Math.round(ms/16));await touch('touchStart',x0,y0);for(let j=1;j<=k;j++){await touch('touchMove',x0+dx*j/k,y0+dy*j/k);await nap(16)}if(up){await touch('touchEnd');await nap(450)}};
  const left=(y=h*.6)=>drag(w*.8,y,-w*.5,6),right=(y=h*.6)=>drag(w*.2,y,w*.5,-6);
  const st=()=>p.evaluate(()=>{const q=x=>document.querySelector(x),tx=o=>o?o.textContent.replace(/\d+$/,'').trim():'';return{nav:tx(q('nav button[aria-current]')),tabs:q('#tabs').hidden?'':tx(q('#tabs button.on')),seg:[...document.querySelectorAll('#v .seg:not(.mk):not(.tg) button.on')].map(tx).join(','),h2:tx(q('#v h2')),tf:q('#v').style.transform,y:Math.round(scrollY),ov:document.documentElement.scrollWidth-innerWidth}});
  const is=async(n,want)=>{const g=await st();ok(n,Object.entries(want).every(([k,v])=>(k==='seg'?g.seg.split(',')[0]:g[k])===v)&&g.tf===''&&g.ov<=0,g);return g};
  const tap=async x=>{await p.click(x);await nap(350)},shot=async t=>{if(O)await p.screenshot({path:`${O}/swipe_${w}${still?'s':''}_${t}.png`})};
  return{p,nap,drag,left,right,st,is,tap,shot,touch,w,h,close:()=>c.close()}};
(async()=>{const b=await chromium.launch();
  {const{p,nap,drag,left,right,st,is,tap,shot,touch,w,h,close}=await run(b,390,844,false,'');let g;
    // 아래 메뉴, 위쪽 탭, 고르는 줄을 차례로 지난다
    await is('처음은 홈',{nav:'홈'});await left();await is('홈에서 왼쪽으로 밀면 일정',{nav:'일정'});await left();await is('일정에서 밀면 회비',{nav:'회비'});
    await left();await is('회비에서 밀면 기록의 내 기록',{nav:'기록',tabs:'내 기록'});await left();await is('내 기록에서 밀면 랭킹의 에버',{nav:'기록',tabs:'랭킹',seg:'에버'});
    for(const n of['상승','참석','하이','올커버']){await left();await is(`랭킹 고르는 줄이 ${n}`,{tabs:'랭킹',seg:n})}await shot('rank');
    await left();await is('끝 칸에서는 더 넘어가지 않음',{nav:'기록',tabs:'랭킹',seg:'올커버'});
    for(const n of['하이','참석','상승','에버']){await right();await is(`오른쪽으로 밀면 ${n}`,{tabs:'랭킹',seg:n})}
    await right();await is('첫 칸에서 오른쪽은 바깥 탭인 내 기록',{nav:'기록',tabs:'내 기록'});await right();await is('내 기록에서 오른쪽은 회비',{nav:'회비'});
    await right();await is('회비에서 오른쪽은 일정',{nav:'일정'});await right();await is('일정에서 오른쪽은 홈',{nav:'홈'});await right();await is('홈에서 오른쪽은 그대로',{nav:'홈'});
    ok('옆으로 밀 때 당겨서 새로고침은 안 나옴',await p.evaluate(()=>document.getElementById('ptr').hidden));
    // 위아래로 내릴 때, 조금만 밀 때, 가장자리에서 밀 때는 넘어가지 않는다
    await tap('nav button[data-v=game]');await drag(w*.5,h*.7,0,-h*.4,200);g=await st();ok('위로 밀면 스크롤만 됨',g.nav==='일정'&&g.y>0&&g.tf==='',g);
    await drag(w*.6,h*.4,-70,180,200);g=await st();ok('비스듬히 아래로 밀어도 안 넘어감',g.nav==='일정'&&g.tf==='',g);await p.evaluate(()=>scrollTo(0,0));await nap(250);
    await drag(w*.8,h*.6,-28,0,200);await is('조금만 밀면 그대로',{nav:'일정'});await drag(w*.8,h*.6,-50,0,420);await is('천천히 조금 밀어도 그대로',{nav:'일정'});
    await drag(8,h*.6,w*.6,0);await is('화면 왼쪽 가장자리에서 시작하면 안 넘어감',{nav:'일정'});await drag(w-8,h*.6,-w*.6,0);await is('오른쪽 가장자리에서 시작해도 안 넘어감',{nav:'일정'});
    await drag(w*.8,h*.6,-120,0,200,false);g=await st();{const v=parseFloat(g.tf.slice(11));ok('미는 동안 화면이 손가락을 따라 조금 끌려옴',/^translateX\(-[\d.]+px\)$/.test(g.tf)&&v<=-30&&v>=-56,g)}await shot('drag');await touch('touchEnd');await nap(450);await is('손을 떼면 회비로 넘어가고 제자리',{nav:'회비'});
    await drag(w*.8,h*.6,-120,0,200,false);await drag(w*.8-120,h*.6,90,0,200,false).catch(()=>{});await touch('touchEnd');await nap(450);
    await tap('nav button[data-v=home]');await drag(w*.8,h*.6,150,0,200,false);g=await st();{const v=parseFloat(g.tf.slice(11));ok('넘어갈 곳이 없으면 훨씬 덜 끌려옴',v>0&&v<=14,g)}await touch('touchEnd');await nap(450);await is('놓으면 제자리',{nav:'홈'});
    // 홈의 일정 카드처럼 옆으로 스크롤되는 곳은 그 안만 움직인다
    await drag(w*.8,260,-w*.6,0,200);g=await p.evaluate(()=>document.getElementById('sw').scrollLeft);ok('홈의 일정 카드는 카드만 넘어감',g>50&&(await st()).nav==='홈',g);
    // 맨 위에서 아래로 당기는 새로고침은 그대로
    await p.evaluate(()=>scrollTo(0,0));await drag(w*.5,h*.5,4,180,300,false);ok('아래로 당기면 새로고침 표시',!(await p.evaluate(()=>document.getElementById('ptr').hidden))&&(await st()).tf==='');await touch('touchEnd');await nap(900);await is('새로고침 뒤에도 홈',{nav:'홈'});
    // 일정 안: 게임 번호, 탭. 점수 적는 화면은 뺀다
    await tap('nav button[data-v=game]');await tap('#v [data-a=open][data-v=e1]');await is('일정 안의 참석, 1게임',{nav:'일정',tabs:'참석',seg:'1게임'});
    for(const n of['2게임','3게임','4게임']){await left();await is(`팀 보기가 ${n}`,{tabs:'참석',seg:n})}await right();await is('오른쪽으로 밀면 3게임',{tabs:'참석',seg:'3게임'});await left();
    await left();await is('마지막 게임 다음은 점수 탭',{nav:'일정',tabs:'점수'});await shot('score');
    await left();await is('점수 화면에서는 왼쪽으로 밀어도 그대로',{tabs:'점수'});await right();await is('점수 화면에서는 오른쪽으로 밀어도 그대로',{tabs:'점수'});
    await drag(w*.8,h*.6,-120,0,200,false);g=await st();ok('점수 화면은 끌려오지도 않음',g.tf===''&&g.tabs==='점수',g);await touch('touchEnd');await nap(300);
    await tap('#tabs [data-v=result]');await right();await is('순위에서 오른쪽은 점수',{tabs:'점수'});await tap('#tabs [data-v=result]');
    await left();await is('순위에서 왼쪽은 게임의 사이드와 브리킷',{tabs:'게임',seg:'사이드와 브리킷'});await left();await is('다음은 미니게임',{tabs:'게임',seg:'미니게임'});await left();await is('일정 안의 끝에서는 그대로',{tabs:'게임',seg:'미니게임'});
    await right();await is('오른쪽은 사이드와 브리킷',{tabs:'게임',seg:'사이드와 브리킷'});await right();await is('그다음은 순위',{tabs:'순위'});
    await tap('#tabs [data-v=join]');await tap('#v .seg [data-a=g][data-v="0"]');await right();await is('일정 안의 첫 칸에서는 아래 메뉴로 넘어가지 않음',{nav:'일정',tabs:'참석',seg:'1게임'});ok('일정 안에 그대로 있음',!(await p.evaluate(()=>document.getElementById('bk').hidden)));
    // 적는 화면은 뺀다
    await p.evaluate(()=>scrollTo(0,0));await nap(300);await tap('#bk');await tap('#v [data-a=evnew][data-v="정기전"]');g=await p.evaluate(()=>document.querySelector('#v h2').textContent);await left();await right();ok('일정 만들기 화면에서는 안 넘어감',await p.evaluate(()=>document.querySelector('#v h2').textContent)===g&&(await st()).tf===''&&await p.locator('#f-title').count()===1,g);
    await drag(w*.8,h*.75,-120,0,200,false);ok('적는 화면은 끌려오지도 않음',(await st()).tf==='');await touch('touchEnd');await nap(300);await tap('#v [data-a=cancel]');
    // 대회 일정의 주최 고르기
    await tap('#v [data-a=meets]');await is('대회 일정은 전체부터',{seg:'전체'});for(const n of['진승','브런스윅','퍼펙트코리아','로드필드','MK']){await left();await is(`주최가 ${n}`,{seg:n})}await left();await is('MK 다음은 없음',{seg:'MK'});await right();await is('오른쪽은 로드필드',{seg:'로드필드'});
    ok('주최를 밀어 바꿔도 대회 화면 그대로',await p.locator('main .mt').count()===28&&await p.evaluate(()=>document.querySelector('#v h2').textContent)==='대회 일정');await tap('#v [data-a=cancel]');
    // 사람 화면, 메뉴, 사용 설명
    await tap('nav button[data-v=rank]');await tap('#tabs [data-v=rank]');await tap('#v [data-a=who]');g=await p.evaluate(()=>document.querySelector('#v .who .ct')?.textContent);await left();await right();ok('사람 화면에서는 안 넘어감',!!g&&await p.evaluate(()=>document.querySelector('#v .who .ct')?.textContent)===g&&(await st()).tf==='',g);
    await tap('header [data-a=tab][data-v=club]');g=await p.evaluate(()=>document.querySelector('#v').innerText.slice(0,40));await left();await right();ok('메뉴 화면에서는 안 넘어감',await p.evaluate(()=>document.querySelector('#v').innerText.slice(0,40))===g&&(await st()).nav==='',g);
    await tap('nav button[data-v=game]');await tap('header [data-a=guide]');await p.waitForSelector('#guide[open]');await left(h*.45);await left(h*.45);ok('사용 설명을 밀 때 뒤의 화면은 그대로',await p.evaluate(()=>document.querySelector('#guide .row .soft span').textContent!=='1 / 7'&&document.querySelector('nav button[aria-current]').dataset.v==='game'));
    await close()}
  {const{p,nap,drag,left,right,st,is,tap,touch,w,h,close}=await run(b,390,844,true,'');
    await drag(w*.8,h*.6,-120,0,200,false);ok('동작 줄이기: 미는 동안 화면이 끌려오지 않음',(await st()).tf==='');await touch('touchEnd');await nap(300);await is('동작 줄이기: 그래도 일정으로 넘어감',{nav:'일정'});await right();await is('동작 줄이기: 홈으로 돌아옴',{nav:'홈'});await close()}
  for(const[w,h]of[[360,780],[320,568]]){const{p,nap,drag,left,right,st,is,tap,shot,close}=await run(b,w,h,false,'m4');const y=h*.86;let g;
    // 작은 폰은 첫 화면의 대부분이 옆으로 넘기는 일정 카드라서, 그 아래에서 민다
    await left(y);await is('일정',{nav:'일정'});await left(y);await is('회비',{nav:'회비'});await left(y);await is('내 기록',{nav:'기록',tabs:'내 기록'});await left(y);await is('랭킹',{tabs:'랭킹',seg:'에버'});await shot('rank');await right(y);await right(y);await right(y);await is('다시 일정',{nav:'일정'});
    await tap('#v [data-a=open][data-v=e1]');await is('회원도 일정 안에서 팀 보기',{tabs:'참석',seg:'1게임'});
    // 게임 번호 줄이 화면에 보일 때만 게임이 넘어가고, 안 보이면 위쪽 탭이 넘어간다
    await p.evaluate(()=>document.querySelector('#v .seg').scrollIntoView({block:'center'}));await nap(300);await left(y);g=await st();ok('게임 번호가 보이면 2게임으로',g.tabs==='참석'&&g.seg==='2게임'&&g.tf==='',g);
    await p.evaluate(()=>scrollTo(0,0));await nap(300);await left(y);await is('게임 번호가 안 보이면 다음 탭(점수)',{tabs:'점수'});
    // 내용이 짧아 빈 곳에서 밀어도 넘어간다
    await tap('#tabs [data-v=result]');g=await p.evaluate(([x,y])=>document.elementFromPoint(x,y).tagName,[w*.8,y]);await left(y);await is(`순위의 빈 곳(${g})에서 밀어도 게임 탭`,{tabs:'게임'});await right(y);await is('다시 순위',{tabs:'순위'});
    await drag(w*.8,h-20,-w*.5,0);await is('아래 메뉴 위에서 밀면 그대로',{tabs:'순위'});await drag(w*.8,90,-w*.5,0);await is('위쪽 머리에서 밀면 그대로',{tabs:'순위'});await close()}
  await b.close();s.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0)})();
