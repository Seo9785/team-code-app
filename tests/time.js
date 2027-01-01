// 시간을 위아래로 밀어 고르는 칸 점검: 펴기, 손가락으로 밀기, 눌러 고르기, 글자판, 비우기, 5분 단위가 아닌 옛 시간, 저장된 값, 폭 390·320, 동작 줄이기.
// 사용: node tests/time.js [그림 폴더]
const{chromium}=require('playwright'),fs=require('fs'),O=process.argv[2],K='teamcode-preview-12';let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g).slice(0,400))};
const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname+'/preview.html','utf8').replace('/* 로그인 */','window.T_={get S(){return S}};'))}).listen(8197);
(async()=>{const b=await chromium.launch();
for(const[w,h,still]of[[390,844,false],[320,640,true]]){console.log(`--- ${w}x${h}${still?' 동작 줄이기':''}`);
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,isMobile:true,reducedMotion:still?'reduce':'no-preference',timezoneId:'Asia/Seoul',locale:'ko-KR'}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
  await p.addInitScript(()=>{for(let i=1;i<13;i++){localStorage.setItem('tc-guide-m'+i,'1');localStorage.setItem('tc-news-m'+i,'2099-01-01')}});await p.goto('http://localhost:8197/');await p.waitForSelector('#splash',{state:'detached'});
  const cdp=await c.newCDPSession(p),nap=t=>p.waitForTimeout(t),shot=async n=>{if(O)await p.screenshot({path:`${O}/time_${w}_${n}.png`})},V=()=>p.evaluate(()=>T_.S.f.time),txt=()=>p.innerText('#tmt'),D=()=>p.evaluate(K=>JSON.parse(localStorage.getItem(K)).events,K);
  const drag=async(k,n)=>{const q=await p.locator(`[data-w=${k}]`).boundingBox(),x=q.x+q.width/2,y=q.y+q.height/2,t=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});await t('touchStart',y);const d=-n*48-Math.sign(n)*15;for(let j=1;j<=12;j++){await t('touchMove',y+d*j/12);await nap(16)}await nap(120);await t('touchEnd');await nap(700)};
  const mid=()=>p.evaluate(()=>[...document.querySelectorAll('.wl')].every(w=>{const a=w.getBoundingClientRect(),o=w.querySelector('.on').getBoundingClientRect();return Math.abs(a.top+a.height/2-o.top-o.height/2)<2}));
  await p.click('nav [data-v=game]');await p.click('#v [data-a=evnew][data-v="벙"]');await nap(300);
  ok('시계 창이 뜨는 칸이 없음',!await p.locator('input[type=time]').count());ok('처음 값',await txt()==='오후 7:00',await txt());ok('처음에는 접혀 있음',await p.locator('#tmw').isHidden());
  {const g=await p.evaluate(()=>['f-date','f-time'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return[r.top,r.height,r.width]}));ok('날짜 칸과 높이·너비가 같음',g[0].every((v,i)=>Math.abs(v-g[1][i])<1),g)}await shot('closed');
  await p.fill('#f-title','밀기 시험');await p.click('#f-time');await nap(600);ok('누르면 펴지고 7시가 가운데',await mid()&&await V()==='19:00',await V());await shot('open');
  ok('메뉴에 안 가리고 옆으로 안 넘침',await p.evaluate(()=>document.querySelector('#tmw').getBoundingClientRect().bottom<=document.querySelector('nav').getBoundingClientRect().top&&document.documentElement.scrollWidth<=innerWidth));
  const y0=await p.evaluate(()=>scrollY);await drag('h',1);ok('시를 밀면 8시',await V()==='20:00'&&await mid(),await V());await drag('m',6);ok('분을 밀면 30분',await V()==='20:30'&&await mid(),await V());ok('칸에 바로 보임',await txt()==='오후 8:30');
  await drag('p',-1);ok('오전으로 밀기',await V()==='08:30',await V());await drag('p',1);ok('다시 오후',await V()==='20:30',await V());ok('화면은 안 움직임',await p.evaluate(()=>scrollY)===y0);await shot('moved');
  await p.locator('[data-w=h]').focus();for(let i=0;i<4;i++)await p.keyboard.press('ArrowDown');await nap(200);ok('오후 12시는 낮 12시',await V()==='12:30',await V());await drag('p',-1);ok('오전 12시는 0시',await V()==='00:30',await V());await drag('p',1);
  await p.keyboard.press('Home');await nap(200);ok('글자판으로 처음 값',await V()==='13:30',await V());await p.locator('[data-w=h]>div',{hasText:/^2시$/}).click();await nap(700);ok('보이는 값을 눌러도 골라짐',await V()==='14:30'&&await mid(),await V());
  ok('적던 이름이 남음',await p.inputValue('#f-title')==='밀기 시험');await p.click('#tmw [data-a=tmo]');await nap(200);ok('접기',await p.locator('#tmw').isHidden()&&await txt()==='오후 2:30');
  await p.fill('#f-place','시험장');await p.fill('#f-date','2099-01-01');await p.click('[data-a=evsave]');await nap(500);const e=Object.entries(await D()).find(x=>x[1].title==='밀기 시험');ok('저장된 시간',e?.[1].time==='14:30'&&!('tw'in e[1]),e);
  // 5분 단위가 아닌 옛 시간, 비우기
  await p.evaluate(([K,id])=>{const d=JSON.parse(localStorage.getItem(K));d.events[id].time='18:47';localStorage.setItem(K,JSON.stringify(d));sessionStorage.clear()},[K,e[0]]);await p.goto('http://localhost:8197/');await p.waitForSelector('#splash',{state:'detached'});
  await p.click('nav [data-v=game]');await p.click(`#v [data-a=open][data-v="${e[0]}"]`);await nap(300);await p.click('[data-a=evedit]');await nap(300);await p.click('#f-time');await nap(600);ok('47분도 그대로 보임',await txt()==='오후 6:47'&&await V()==='18:47'&&await mid(),await txt());
  await p.click('[data-a=tmx]');await nap(200);ok('비우기',await V()===''&&await txt()==='시간 고르기'&&await p.locator('#tmw').isHidden());await p.click('#f-time');await nap(500);ok('비운 뒤 다시 펴면 7시부터',await V()==='19:00'&&await mid());
  await p.click('.k-kind [data-v="정기전"]');await nap(400);ok('종류를 바꿔도 펴진 채 그대로',await mid()&&await V()==='19:00');await p.click('[data-a=tmx]');await p.click('[data-a=evsave]');await nap(400);ok('빈 시간도 저장됨',(await D())[e[0]].time==='');await c.close()}
await b.close();s.close();console.log(bad?`문제 ${bad}개`:'모두 통과');process.exit(bad?1:0)})();
