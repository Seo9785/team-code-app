// 같이하는 게임과 실전 도구 점검 (미리보기 저장소). 사용: node tests/play.js [그림 폴더]
const{chromium}=require('playwright'),fs=require('fs'),O=process.argv[2];let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g)?.slice(0,700))};
const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname+'/preview.html'))}).listen(8187+ +(process.env.W||0)),K='teamcode-preview-12';
// 카드와 볼링 셈은 화면의 셈과 다른 방법으로 다시 셈해 견준다
const src=fs.readFileSync(__dirname+'/../site-src/play.js','utf8'),cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
const M=new Function(cut("const PN=['높은",'const pokerL=')+cut('const ALL=1023','const aimTx=')+cut('const frClean=','/* 쌓인 기록')+cut('function frStat','const pct=')+';return{best,cmpH,hand5,frEnd,rackOf,frAt,rollsOf,frSum,frFill,isSplit,frClean,frStat,bitN}')();
const c=(...a)=>a.map(x=>'23456789TJQKA'.indexOf(x[0])+13*'shdc'.indexOf(x[1])),v=(...a)=>M.best(c(...a)).v[0];
ok('패 이름 아홉 가지',[v('2s','4h','6d','8c','Ts'),v('2s','2h','6d','8c','Ts'),v('2s','2h','6d','6c','Ts'),v('2s','2h','2d','6c','Ts'),v('2s','3h','4d','5c','6s'),v('2s','4s','6s','8s','Ts'),v('2s','2h','2d','6c','6s'),v('2s','2h','2d','2c','6s'),v('2s','3s','4s','5s','6s')].join()==='0,1,2,3,4,5,6,7,8');
ok('A2345 는 가장 낮은 스트레이트, 10JQKA 가 가장 높음',M.best(c('As','2h','3d','4c','5s')).v.join()==='4,3'&&M.best(c('As','Kh','Qd','Jc','Ts')).v.join()==='4,12'&&v('Ks','Ah','2d','3c','4s')===0);
ok('일곱 장에서 가장 좋은 다섯 장',v('2s','2h','2d','6c','6s','6h','9c')===6&&M.best(c('2s','2h','2d','6c','6s','6h','9c')).v.join()==='6,4,0'&&v('2s','3s','4s','5s','6s','7h','8h')===8&&v('9h','9d','2s','2c','5s','5d','Ah')===2);
ok('카드가 적을 때',v('2s')===0&&v('2s','2h')===1&&v('2s','2h','2d')===3&&v('2s','2h','2d','2c')===7&&M.cmpH(M.best(c('As')).v,M.best(c('Ks','Qh')).v)>0);
{// 볼링 셈: 아무렇게나 던진 게임 3000판을 보통 방법(굴린 공 목록)으로 다시 셈한다
  const R=n=>Math.random()*n|0,sub=m=>{const x=Math.random();if(x<.35)return 0;let r=0;for(let b=1;b<=512;b<<=1)if(m&b&&Math.random()<.4)r|=b;return r};let e=0,fe=0,lim=0;
  for(let k=0;k<3000;k++){const G=Array.from({length:10},()=>[]);let i;const rolls=[];while((i=M.frAt(G))<10){const r=M.rackOf(G[i],i),m=sub(r);rolls.push(M.bitN(r)-M.bitN(m));G[i].push(m);
      if(k<300){const mx=M.frFill(G);if(mx>300||mx<Math.max(...M.frSum(G).map(x=>x??0)))lim++}}
    let t=0,q=0;for(let f=0;f<10;f++){if(rolls[q]===10){t+=10+rolls[q+1]+rolls[q+2];q++}else if(rolls[q]+rolls[q+1]===10){t+=10+rolls[q+2];q+=2}else{t+=rolls[q]+rolls[q+1];q+=2}}
    if(t!==M.frSum(G)[9]||M.frFill(G)!==t)e++;if(rolls.join()!==M.rollsOf(G).join())fe++}
  ok('프레임 점수가 보통 셈과 같음 (3000판)',!e&&!fe,[e,fe]);ok('최고 가능 점수가 300 이하이고 지금 점수보다 작지 않음',!lim,lim)}
{const E=Array.from({length:10},()=>[]),X=n=>Array.from({length:10},(_,i)=>i<n?[0]:[]);ok('최고 가능 점수: 시작 300, 첫 공 9개 뒤 290, 오픈 하나 뒤 279',M.frFill(E)===300&&M.frFill([[512],...E.slice(1)])===290&&M.frFill([[512,512],...E.slice(1)])===279,[M.frFill([[512],...E.slice(1)]),M.frFill([[512,512],...E.slice(1)])]);
  ok('계속 9개 스페어는 190',M.frFill(E,1)===190,M.frFill(E,1));ok('퍼펙트 300',M.frSum([...X(9).slice(0,9),[0,0,0]])[9]===300)}
const P=(...a)=>a.reduce((m,x)=>m|1<<x-1,0);ok('스플릿 가리기',[P(7,10),P(4,6),P(2,7),P(5,7),P(2,4,10),P(3,10),P(4,9)].every(M.isSplit)&&![P(1,7,10),P(10),P(2,4),P(3,6,10),P(2,4,5),P(2,8),P(6,9,10),P(4,7,8)].some(M.isSplit),[P(7,10),P(4,6),P(2,7),P(5,7),P(2,4,10),P(3,10),P(4,9)].map(M.isSplit));
{const g={r:[[0],[512,0],[576,64],[0],[0],[0],[0],[0],[0],[512,0,0]],s:1},o=M.frStat([g]);ok('기록 셈: 스트라이크율, 스페어, 스플릿',o.st===8&&o.sc===11&&o.sp===2&&o.sn===2&&o.lp===0&&o.ln===1&&o.cl===0&&o.m[512].join()==='2,2',o)}
const open=async(b,w,h,o={})=>{const x=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:O?2:1,hasTouch:true,isMobile:true,timezoneId:'Asia/Seoul'}),p=await x.newPage();p.setDefaultTimeout(4000);p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
  await p.addInitScript(()=>{for(let i=1;i<13;i++){localStorage.setItem('tc-guide-m'+i,'1');localStorage.setItem('tc-news-m'+i,'2026-12-27b')}});await p.goto('http://localhost:'+(8187+ +(process.env.W||0))+'/');await p.waitForSelector('#splash',{state:'detached'});
  p.tap=async x=>{await p.locator(x).first().click();await p.waitForTimeout(280)};p.me=async m=>{await p.selectOption('#who',m);await p.waitForTimeout(300)};p.t=()=>p.locator('#v').innerText();p.data=async()=>JSON.parse(await p.evaluate(K=>localStorage.getItem(K),K));
  p.home=()=>p.tap('nav button[data-v=home]');p.put=async f=>{const d=await p.data();f(d);await p.evaluate(([K,d])=>localStorage.setItem(K,d),[K,JSON.stringify(d)]);await p.reload();await p.waitForSelector('#splash',{state:'detached'});await p.home()};
  p.chk=async n=>{const q=await p.evaluate(()=>({ov:document.documentElement.scrollWidth-innerWidth,small:[...document.querySelectorAll('#v button,#v summary')].filter(o=>o.offsetParent).map(o=>{const r=o.getBoundingClientRect();return[Math.round(r.width),Math.round(r.height),o.innerText.slice(0,12)]}).filter(r=>(r[1]<44||r[0]<44)&&!/^\dG$/.test(r[2])&&r[2]),cut:[...document.querySelectorAll('#v .bg>*,#v .yn button,#v .dk button,#v .pd button')].filter(o=>o.offsetParent&&(o.scrollWidth>o.clientWidth+1||o.scrollHeight>o.clientHeight+2)).map(o=>o.innerText.slice(0,20))}));ok(`${w} ${n}: 넘침, 작은 버튼, 잘린 글`,q.ov<=0&&!q.small.length&&!q.cut.length,q);if(O){await p.waitForTimeout(500);await p.screenshot({path:`${O}/play_${w}_${n}.png`,fullPage:true})}};return p};
(async()=>{const b=await chromium.launch();
  for(const[w,h]of[[390,844],[320,568]].filter(x=>!process.env.W||+process.env.W===x[0])){console.log('---',w);const p=await open(b,w,h);await p.tap('nav button[data-v=game]');
    // 오늘 열린 정기전을 하나 만든다: 지난 정기전을 오늘로 옮기고 3, 4게임 점수를 비운다
    await p.tap('[data-a=meets]');await p.tap('main .mt [data-a=mgo]');
    await p.put(d=>{const D=new Date(Date.now()+9*36e5).toISOString().slice(0,10);d.events.e3.date=D;d.events.e3.title='오늘 정기전';for(const q of Object.values(d.events.e3.players))for(const g of['g2','g3'])delete q.s[g]});
    ok('홈에 오늘 카드',(await p.t()).includes('오늘 오늘 정기전')&&await p.locator('.dc').count()===1,await p.t());await p.chk('home');
    await p.tap('.dc [data-a=popen]');ok('카드에서 게임 화면으로',(await p.t()).includes('같이하는 게임')&&await p.locator('[data-a=pnew]').count()===1);
    const start=async(k,...x)=>{await p.tap('[data-a=pnew]');await p.tap(`[data-a=pkind][data-v=${k}]`);for(const q of x)await p.tap(q)},sub=()=>p.tap('[data-a=psub]'),A=async(a,v)=>p.tap(`[data-a=pact][data-v$="|${a}|${v}"]`);
    await p.tap('[data-a=pnew]');await p.chk('kinds');await p.tap('[data-a=cancel]');
    // 포커
    await start('poker');ok('다음에 칠 게임이 골라져 있음',(await p.locator('.k-g .on').innerText())==='3게임');await p.chk('poker_new');await sub();ok('포커 시작',(await p.t()).includes('3게임 스트라이크 포커'),await p.t());
    await p.tap('[data-a=pact].go');let d=await p.data(),pl=()=>Object.values(d.plays).sort((a,b)=>b.at-a.at)[0];ok('스트라이크는 두 장',pl().d.hands.m1.flat().length===2);ok('받은 카드 알림',/카드를 받았어요/.test(await p.locator('#toast').innerText()));
    for(let i=0;i<3;i++)await p.tap('[data-a=pact].go');d=await p.data();ok('일곱 장까지, 겹치지 않음',pl().d.hands.m1.flat().length===7&&new Set(pl().d.hands.m1.flat()).size===7&&(await p.t()).includes('일곱 장을 다 모았어요'));
    await p.tap('details.fee summary');await A('strike','m3');ok('대신 누른 뒤에도 펼친 채로',await p.locator('details.fee[open]').count()===1);await A('spare','m3');d=await p.data();ok('운영진이 대신',pl().d.hands.m3.flat().length===3);await A('undo','m3');d=await p.data();ok('잘못 받은 카드 빼기',pl().d.hands.m3.flat().length===2);await p.chk('poker');
    await p.me('m4');await p.tap('nav button[data-v=home]');await p.tap('.dc [data-a=popen]');ok('회원은 내 버튼만',await p.locator('[data-a=pnew],[data-a=pend_],[data-a=pdel],details.fee').count()===0&&await p.locator('[data-a=pact]').count()===2);
    await p.me('m1');await p.tap('nav button[data-v=home]');await p.tap('.dc [data-a=popen]');await p.tap('[data-a=pend_]');await p.tap('[data-a=pend_]');ok('끝내면 이긴 사람',await p.locator('details.pc_').count()===1&&/3게임 스트라이크 포커\n.+, .+/.test(await p.locator('details.pc_').innerText()),await p.locator('details.pc_').innerText());
    // 빙고
    await start('bingo','[data-k=lines][data-v="1"]');await p.chk('bingo_new');await sub();await p.chk('bingo');for(const i of[0,1,2])await A('mark','|0-'+i);ok('한 줄을 채우면 우승',(await p.t()).includes('A팀 우승')||/팀 우승/.test(await p.t()),await p.t());await A('mark','|0-1');ok('지우면 취소',!/팀 우승/.test(await p.t()));
    // 맞히기
    await start('guess');await sub();await p.fill('#gsv','999');await p.tap('[data-a=pguess]');ok('300 넘으면 안 됨',(await p.locator('#toast').innerText()).includes('300점까지'));await p.fill('#gsv','180');await p.tap('[data-a=pguess]');ok('적음',(await p.t()).includes('180점으로 적었어요'),await p.t());await p.chk('guess');
    await p.me('m2');await p.tap('nav button[data-v=home]');ok('홈에서 알려 줌',(await p.t()).includes('점수 맞히기에 아직 안 적었어요'),await p.t());await p.tap('.dc [data-a=popen]');ok('다른 사람 점수는 안 보임',!(await p.t()).includes('180점'));await p.fill('#gsv','200');await p.tap('[data-a=pguess]');await p.me('m1');await p.tap('nav button[data-v=home]');await p.tap('.dc [data-a=popen]');
    await p.tap('[data-v$="|lock"]');await p.tap('[data-v$="|lock"]');ok('마감하면 공개',(await p.t()).includes('180점이라고 했고 아직 안 쳤어요')&&(await p.t()).includes('200점이라고'),await p.t());
    await p.put(d=>{const P=d.events.e3.players;P.m1.s.g2='170';P.m2.s.g2='201'});await p.tap('.dc [data-a=popen]');ok('점수가 들어오면 저절로 결과',(await p.t()).includes('이도윤, 1점 차이'),await p.t());
    // 미션
    await start('mission');await sub();ok('미션은 가려져 있음',(await p.t()).includes('내 비밀 미션이 있어요'));await p.tap('[data-a=pmis]');await p.chk('mission');await p.tap('[data-v*="|say||ok"]');ok('해냈어요',(await p.t()).includes('1명이 해냈고'));await p.tap('[data-a=pend_]');await p.tap('[data-a=pend_]');ok('끝내면 공개',(await p.t()).includes('성공 김하늘'),await p.t());
    // 짝, 보스, 뽑기
    await start('pair');await p.chk('pair_new');await sub();d=await p.data();{const q=pl().d.p,E=d.events.e3,tot=I=>I.reduce((s,i)=>s+[0,1,2,3].reduce((a,g)=>a+(E.players[i].s['g'+g]?+E.players[i].s['g'+g]+(+E.players[i].h||0):0),0),0),want=Math.max(...q.map(tot));ok('짝 네 팀, 합계',q.length===4&&new Set(q.flat()).size===8&&(await p.t()).includes('1등 ')&&(await p.t()).includes(String(want)),[q,want])}
    await start('boss');await p.chk('boss_new');await sub();d=await p.data();{const E=d.events.e3,hp=Object.values(E.players).reduce((s,x)=>s+x.a,0)*4,hit=Object.values(E.players).reduce((s,x)=>s+Object.values(x.s).reduce((a,b)=>a+(+b||0),0),0);ok('보스 체력',(await p.t()).includes(`남은 체력 ${(hp-hit).toLocaleString()}`),[hp,hit])}
    await start('draw');await sub();ok('무엇을 뽑는지 물음',(await p.locator('#toast').innerText()).includes('무엇을 뽑는지'));await p.fill('#f-t','커피 살 사람 <b>');await p.chk('draw_new');await sub();ok('뽑기 결과',/커피 살 사람 <b>[\s\S]*8명 가운데 1명을 뽑았어요/.test(await p.t()),await p.t());await p.chk('all');
    await p.tap('[data-a=pdel]');await p.tap('[data-a=pdel]');ok('지우기',!(await p.t()).includes('커피 살 사람'));
    await p.tap('#tabs [data-a=view][data-v=result], [data-a=view][data-v=result]');ok('순위 화면에 결과',(await p.t()).includes('같이한 게임')&&(await p.t()).includes('3게임 스트라이크 포커'));
    await p.tap('[data-a=view][data-v=join]');ok('참석 화면에 오늘 쓰는 도구',(await p.t()).includes('오늘 쓰는 도구'));
    // 프레임
    await p.tap('.dc [data-a=frame]');await p.tap('[data-a=fball].go');await p.tap('[data-a=fpin][data-v="9"]');await p.chk('frame1');await p.tap('[data-a=fball][data-v=sel]');ok('10번 핀 설명',(await p.t()).includes('10번 핀')&&(await p.t()).includes('왼쪽으로 9보드 옮겨 서요'),await p.t());ok('두 번째 공에는 남은 핀만',await p.locator('[data-a=fpin]:not([disabled])').count()===1);await p.chk('frame2');await p.tap('[data-a=fball].go');
    await p.tap('[data-a=cancel]');ok('닫고 다시 열어도 이어짐',await p.locator('.dc').count()===1);await p.reload();await p.waitForSelector('#splash',{state:'detached'});await p.home();await p.tap('.dc [data-a=frame]');0;ok('새로 열어도 이어짐',(await p.t()).includes('3프레임 1번째 공')&&(await p.locator('.fs_ em').first().innerText())==='20',await p.t());
    await p.tap('[data-a=fundo]');ok('되돌리기',(await p.t()).includes('2프레임 2번째 공'));await p.tap('[data-a=fball].go');for(let i=0;i<10;i++)await p.tap('[data-a=fball].go');ok('끝까지',(await p.t()).includes('280점으로 끝났어요')&&(await p.t()).includes('성공'),await p.t());await p.chk('frame_end');
    await p.tap('[data-a=fsave]');ok('저장하면 기록',(await p.t()).includes('최고 280')&&(await p.t()).includes('100%'),await p.t());await p.chk('log');await p.tap('[data-a=cancel]');await p.tap('nav button[data-v=me], nav button[data-v=rank], nav button:last-child');ok('내 기록에 프레임 기록',(await p.t()).includes('프레임 기록\n1게임'),await p.t());
    // 라인 노트
    await p.tap('nav button[data-v=home]');await p.tap('.dc [data-a=lane]');await p.fill('#f-s','50');await p.tap('[data-a=lsave]');ok('보드 범위',(await p.locator('#toast').innerText()).includes('1에서 39'));await p.fill('#f-s','22');await p.fill('#f-a','11');await p.fill('#f-b','시험 공');await p.fill('#f-t','뒤가 <i>꺾여요');await p.tap('[data-a=lsave]');ok('노트 올림',(await p.t()).includes('시험 공, 22보드에 서서, 11보드 보기')&&(await p.t()).includes('뒤가 <i>꺾여요'),await p.t());await p.chk('lane');
    await p.tap('[data-a=cancel]');ok('노트 수',(await p.t()).includes('라인 노트 1'));await p.me('m4');await p.tap('.dc [data-a=lane]');ok('남의 노트는 못 지움',await p.locator('[data-a=ldel]').count()===0&&(await p.t()).includes('김하늘'));
    await p.close()}
  {const p=await open(b,280,600);await p.tap('nav button[data-v=game]');ok('280 넘침 없음',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
  await b.close();s.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0)})().catch(e=>{console.log('중단',e.message.slice(0,900));process.exit(1)});
