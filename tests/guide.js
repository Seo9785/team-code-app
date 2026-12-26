// 사용 설명을 손가락으로 밀어 넘기는지 점검: 밀기, 버튼, 끝 장, 자주 묻는 것, 작은 화면, 동작 줄이기. 사용: node tests/guide.js [그림 폴더]
const{chromium}=require('playwright'),fs=require('fs'),O=process.argv[2];let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g).slice(0,500))};
const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname+'/preview.html'))}).listen(8167);
const run=async(b,w,h,still,me)=>{console.log(`--- ${w}x${h}${still?' 동작 줄이기':''}${me?' 회원':' 운영진'}`);
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,isMobile:true,reducedMotion:still?'reduce':'no-preference',timezoneId:'Asia/Seoul'}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
  await p.addInitScript(()=>{for(let i=1;i<13;i++)localStorage.setItem('tc-guide-m'+i,'1')});await p.goto('http://localhost:8167/');await p.waitForSelector('#splash',{state:'detached'});
  const cdp=await c.newCDPSession(p),nap=t=>p.waitForTimeout(t),touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]}),shot=async t=>{if(O)await p.screenshot({path:`${O}/guide_${w}${still?'s':''}_${t}.png`})};
  // 진짜 손가락처럼 누르고, 조금씩 움직이고, 뗀다
  const drag=async(x0,y0,dx,dy,ms=160,up=true)=>{const k=Math.max(4,Math.round(ms/16));await touch('touchStart',x0,y0);for(let j=1;j<=k;j++){await touch('touchMove',x0+dx*j/k,y0+dy*j/k);await nap(16)}if(up){await touch('touchEnd');await nap(800)}},swipe=(dx,ms)=>drag(dx<0?w*.85:w*.15,h*.45,dx,0,ms);
  const st=()=>p.evaluate(()=>{const d=document.getElementById('guide');if(!d)return null;const B=d.querySelector('.gp'),G=[...B.children],cur=G.filter(o=>!o.inert),q=x=>d.querySelector(x);
    return{n:q('.row .soft span').textContent,cur:cur.length,at:G.indexOf(cur[0]),h:cur[0]?.querySelector('h2')?.textContent,x:Math.round(cur[0].getBoundingClientRect().left-B.getBoundingClientRect().left),dot:[...d.querySelectorAll('.dots i')].findIndex(o=>o.classList.contains('on')),dots:d.querySelectorAll('.dots .on').length,prev:!q('[data-u=prev]').hidden,go:q('.gb .go').textContent+'/'+q('.gb .go').dataset.u,skip:!q('[data-u=skip]').hidden,faq:q('[data-u=faq]').style.visibility!=='hidden',foc:(document.activeElement?.textContent||'').slice(0,12),sr:q('.vh').textContent,
      ov:[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight,cur[0].scrollHeight-cur[0].clientHeight,document.documentElement.scrollWidth-innerWidth]}});
  if(me){await p.selectOption('#who',me);await nap(150)}
  await p.click('header [data-a=guide]');await nap(500);let a=await st();const N=+a.n.split('/ ')[1];
  ok(me?'회원은 7장':'운영진은 8장',N===(me?7:8)&&await p.locator('#guide .gs').count()===N,N);
  ok('열면 1장이고 다음에 초점',a.n==='1 / '+N&&a.at===0&&a.cur===1&&a.dot===0&&a.dots===1&&!a.prev&&a.go==='다음/next'&&a.skip&&a.faq&&a.foc==='다음'&&a.x===0,a);
  ok('화면 읽기에 몇 장째인지와 글',a.sr.startsWith(`${N}장 가운데 1장. 참석은 소모임에서 눌러요. 정기전 참석은`),a.sr);ok('넘치지 않음',a.ov.every(v=>v<=1),a.ov);await shot('1');
  await swipe(-140);a=await st();ok('왼쪽으로 밀면 2장',a.n==='2 / '+N&&a.at===1&&a.cur===1&&a.dot===1&&a.dots===1&&a.prev&&a.x===0&&a.h==='참가비는 토스로 보내요'&&a.sr.includes('2장. 참가비는'),a);
  await swipe(140);a=await st();ok('오른쪽으로 밀면 1장',a.n==='1 / '+N&&a.at===0&&!a.prev&&a.x===0,a);
  await swipe(160);a=await st();ok('첫 장에서 더 밀어도 1장',a.at===0&&a.x===0,a);
  await swipe(-40,400);a=await st();ok('조금만 밀면 제자리',a.at===0&&a.x===0,a);
  await swipe(-w*.7,60);a=await st();ok('세게 밀어도 한 장만',a.at===1&&a.x===0,a);
  await p.tap('[data-u=next]');if(!still){const m=await st();ok('다음을 누르면 글이 먼저 바뀜',m.at===2&&m.n==='3 / '+N,m)}await nap(700);a=await st();ok('다음 버튼',a.at===2&&a.x===0&&a.foc==='다음',a);
  await p.tap('[data-u=next]');await p.tap('[data-u=next]');await nap(900);a=await st();ok('다음을 빠르게 두 번',a.at===4&&a.x===0,a);
  await p.tap('[data-u=prev]');await nap(700);a=await st();ok('이전 버튼',a.at===3&&a.x===0&&a.foc==='다음',a);
  await drag(w*.8,h*.4,-w*.4,0,130,false);await nap(120);await shot('drag');{const m=await p.evaluate(()=>{const B=document.querySelector('#guide .gp');return B.scrollLeft%B.clientWidth});ok('옆 장이 손가락을 따라 들어옴',m>w*.2&&m<w*.5,m)}await touch('touchEnd');await nap(800);a=await st();ok('덜 밀고 떼면 제자리',a.at===3&&a.x===0,a);
  await drag(w/2,h*.3,6,h*.25,160);a=await st();ok('위아래로 밀면 안 넘어감',a.at===3&&a.x===0,a);
  await p.tap('[data-u=faq]');await nap(900);a=await st();ok('자주 묻는 것 보기는 마지막 장',a.n===`${N} / ${N}`&&a.at===N-1&&a.x===0&&a.go==='시작하기/done'&&!a.skip&&!a.faq&&a.dot===N-1&&a.h==='자주 묻는 것',a);await shot('faq');
  await swipe(-200);a=await st();ok('마지막 장에서 더 밀어도 마지막',a.at===N-1&&a.x===0,a);
  // 질문은 손가락으로 눌러 펼친다. 글로 한꺼번에 펼쳤다 접으면 시험용 브라우저가 바로 다음 밀기 한 번을 놓칠 때가 있다 (다시 밀면 넘어간다)
  {const sum=p.locator('#guide .gs:not([inert]) summary');for(const k of[0,1,2,3]){await sum.nth(k).tap();await nap(80)}ok('질문을 누르면 펼쳐짐',await p.locator('#guide details[open]').count()===4);await nap(200);await drag(w/2,h*.6,0,-220,200);const t=await p.evaluate(()=>document.querySelector('#guide .gq').scrollTop);a=await st();ok('자주 묻는 것은 위아래로 넘김',t>50&&a.at===N-1&&a.x===0,[t,a])}
  await swipe(220);a=await st();ok('마지막 장에서 오른쪽으로 밀면 앞 장',a.at===N-2&&a.x===0&&a.go==='다음/next'&&a.skip&&a.faq,a);
  await p.evaluate(()=>document.querySelector('#guide .gp').scrollLeft=0);await nap(300);const over=[];for(let k=0;k<N;k++){a=await st();if(a.at!==k||a.x||!a.ov.every(v=>v<=1))over.push([k+1,a.at,a.x,a.ov]);if(k<N-1)await swipe(-150)}ok('밀어서 끝까지, 장마다 넘치지 않음',!over.length&&a.at===N-1,over);
  await p.tap('#guide .gb .go');await nap(300);ok('시작하기로 닫힘',!await p.locator('#guide').count()&&await p.evaluate(()=>!document.querySelector('dialog[open]')&&document.documentElement.scrollWidth<=innerWidth+1));
  await p.evaluate(()=>{const o=document.createElement('button');o.dataset.a='guide';o.dataset.v='faq';o.id='tfaq';document.getElementById('v').append(o);o.click()});await nap(400);a=await st();ok('티어 점수표 보기는 마지막 장에서 열림',a.at===N-1&&a.x===0&&a.n===`${N} / ${N}`&&await p.locator('#guide .gq details[open]').count()===1,a);
  await p.keyboard.press('Escape');await nap(300);ok('닫기',!await p.locator('#guide').count());
  {const e=bad;await p.click('header [data-a=guide]');await nap(300);await p.tap('[data-u=next]');await p.tap('[data-u=skip]');await nap(500);ok('넘기자마자 닫아도 오류 없음',bad===e&&!await p.locator('#guide').count())}await c.close()};
(async()=>{const b=await chromium.launch();await run(b,360,780,false);await run(b,375,647,false,'m4');await run(b,390,844,true);
  // 폰을 돌려 너비가 바뀌어도 보던 장에 머문다
  {const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'}),p=await c.newPage();await p.addInitScript(()=>{for(let i=1;i<13;i++)localStorage.setItem('tc-guide-m'+i,'1')});await p.goto('http://localhost:8167/');await p.waitForSelector('#splash',{state:'detached'});await p.click('header [data-a=guide]');for(let k=0;k<3;k++)await p.click('[data-u=next]');await p.waitForTimeout(300);await p.setViewportSize({width:844,height:390});await p.waitForTimeout(500);
    const a=await p.evaluate(()=>{const d=document.getElementById('guide'),B=d.querySelector('.gp'),g=d.querySelector('.gs:not([inert])');return[d.querySelector('.row .soft span').textContent,Math.round(g.getBoundingClientRect().left-B.getBoundingClientRect().left),d.scrollWidth-d.clientWidth]});ok('너비가 바뀌어도 보던 장',a[0].startsWith('4 / ')&&a[1]===0&&a[2]<=1,a);await c.close()}
  console.log('failures',bad);await b.close();s.close();process.exit(bad?1:0)})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
