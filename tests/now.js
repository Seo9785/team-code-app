// 총핀 현황 점검: 점수가 다 들어오기 전의 순위. 사용: python3 build.py preview && node tests/now.js [그림 폴더]
const{chromium}=require('playwright'),fs=require('fs'),O=process.argv[2],K='teamcode-preview-12';let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g))};
const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname+'/preview.html','utf8').replace('let nwAt={};','window.T_={e:()=>E.e5,render};let nwAt={};'))}).listen(8147);
(async()=>{const b=await chromium.launch();
for(const W of[390,320]){const p=await(await b.newContext({viewport:{width:W,height:844},deviceScaleFactor:2,reducedMotion:W===320?'reduce':'no-preference'})).newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});await p.addInitScript(()=>localStorage.setItem('tc-guide-m1','1'));
const card=async n=>(await p.locator('#v .card',{has:p.locator('h3',{hasText:n})}).first().innerText()).replace(/\s+/g,' '),shot=async n=>{if(O)await p.screenshot({path:`${O}/now_${W}_${n}.png`,fullPage:true})};
// 여섯 명, 3게임 벙. S 는 사람마다 적은 점수
const put=async(S,x={})=>{await p.evaluate(([k,S,x])=>{const d=JSON.parse(localStorage.getItem(k)),e=d.events.e5,I=['m1','m2','m3','m4','m5','m6'];e.kind=x.kind||'벙';e.games=3;e.teams=0;e.players=Object.fromEntries(I.map((i,o)=>[i,{n:d.members[i].n,a:d.members[i].a,w:!!d.members[i].w,h:0,o,s:Object.fromEntries((S[o]||[]).map((v,g)=>['g'+g,v===''?'':String(v)]))}]));
  const o={amt:1000,g:'all',hc:false,p:Object.fromEntries(I.map(i=>[i,1])),by:'m1'};e.sides={a:{...o,n:'가바리',d:'w1'},b:{...o,n:'나핀내기',d:'pin',amt:100,p:{m1:1,m2:1,m3:1}},c:{...o,t:'fee',n:'다개인',d:'auto',hc:[55,45,35,25,20,15,10,5,0,7],fee:o.p,open:false},d:{...o,t:'fee',n:'라모집',d:'auto',fee:{m1:1,m2:1},open:true},f:{...o,n:'마한게임',d:'w1',g:0}};localStorage.setItem(k,JSON.stringify(d))},[K,S,x]);
  await p.reload();await p.waitForSelector('#splash',{state:'detached'});await p.click('nav [data-v=game]');await p.click('#v [data-a=open][data-v=e5]');await p.click('#tabs [data-a=view][data-v=side]');await p.waitForTimeout(700)};
await p.goto('http://localhost:8147/');await p.waitForSelector('#splash',{state:'detached'});await p.click('nav [data-v=bill]');await p.locator('.card [data-a=sent]').first().click();await p.waitForTimeout(700);
await put([]);let t=await card('가바리');ok(W+' 점수가 없으면 전처럼 이름만',t.includes('점수가 다 들어오면 계산해요')&&!t.includes('현황'),t);
await put([[180],[],[200]]);t=await card('가바리');ok(W+' 1게임 중에는 순위 없이 점수만',t.includes('1게임 치는 중')&&!/\d등 /.test(t.split('치는 중')[1])&&t.includes('기다리는 사람: 이도윤, 최지우, 정민재, 한소라.'),t);
await put([[180,150],[190,200],[200,170,250],[160,160],[170,180],[150,150]]);t=await card('가바리');await shot('mid');
ok(W+' 모두 적은 2게임까지만 더함',t.includes('2게임까지 현황')&&/1등 이도윤 1게임 190, 2게임 200 이대로 끝나면 6,000원 390/.test(t)&&/2등 박서준 1게임 200, 2게임 170 \/ 3게임 250 \(아직 안 더함\) 370 1등과 20핀/.test(t),t);
ok(W+' 내 순위와 바로 위 차이',t.includes('지금 4등이에요. 바로 위 정민재님과 20핀 차이예요.'),t);
t=await card('나핀내기');ok(W+' 핀 내기는 이대로 끝나면 오갈 돈',t.includes('+8,000원')&&t.includes('+2,000원')&&t.includes('-10,000원'),t);
ok(W+' 정산표는 다 끝난 것만 (한 게임 내기)',(await p.locator('#v .li').count())===5,await p.locator('#v .li').count());
t=await card('다개인');ok(W+' 핸디는 친 게임만큼만',/핸디 \+\d+/.test(t)&&t.includes('2게임까지 현황'),t);
t=await card('라모집');ok(W+' 모집 중에도 보임',t.includes('현황')&&t.includes('아직 참가를 받고 있어서'),t);
ok(W+' 가로로 넘치지 않음',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
// 보는 중에 순위가 바뀌면 줄이 미끄러짐
if(W===390){const m=await p.evaluate(()=>{T_.e().players.m6.s.g1='299';T_.render();return document.getAnimations().filter(a=>a.effect.target?.dataset?.nw).length});ok('순위가 바뀐 줄이 움직임',m>0,m)}
await put([[180,150,200],[190,200,200],[200,170,250],[160,160,200],[170,180,200],[150,150,200]]);t=await card('가바리');ok(W+' 다 들어오면 전과 같은 결과',!t.includes('현황')&&t.includes('모인 돈 6,000원')&&t.includes('1등 박서준 620점 6,000원 받음'),t);await shot('end');
await p.close()}
console.log('failures',bad);await b.close();s.close();process.exit(bad?1:0)})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
