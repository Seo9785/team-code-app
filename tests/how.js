// 게임 설명 버튼 점검 (미리보기 저장소). 사용: node tests/how.js [그림 폴더]
const{chromium}=require('playwright'),fs=require('fs'),O=process.argv[2],K='teamcode-preview-12';let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g)?.slice(0,900))};
const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname+'/preview.html'))}).listen(8203);
(async()=>{const b=await chromium.launch();for(const[w,h]of[[390,844],[320,568],[280,653]]){console.log('---',w);
  const p=await(await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:O?2:1,hasTouch:true,isMobile:true,reducedMotion:'reduce'})).newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
  await p.addInitScript(()=>{for(let i=1;i<13;i++){localStorage.setItem('tc-guide-m'+i,'1');localStorage.setItem('tc-news-m'+i,'2026-12-28')}});
  await p.goto('http://localhost:8203/');await p.waitForSelector('#splash',{state:'detached'});
  const tap=async x=>{await p.locator(x).first().click();await p.waitForTimeout(200)},me=async m=>{await p.selectOption('#who',m);await p.waitForTimeout(250)},shot=async n=>{if(O)await p.screenshot({path:`${O}/how${w}_${n}.png`})},
    data=async()=>JSON.parse(await p.evaluate(K=>localStorage.getItem(K),K)),put=async f=>{const d=await data();f(d);await p.evaluate(([K,d])=>localStorage.setItem(K,d),[K,JSON.stringify(d)]);await p.reload();await p.waitForSelector('#splash',{state:'detached'})},
    fit=async n=>{const q=await p.evaluate(()=>({ov:document.documentElement.scrollWidth-innerWidth,hv:[...document.querySelectorAll('.hwb,.hd .lk')].filter(o=>o.offsetParent).map(o=>o.getBoundingClientRect()).filter(r=>r.height<44||r.width<44||r.right>innerWidth).length,cut:[...document.querySelectorAll('#v .card h3')].filter(o=>o.offsetParent&&o.getBoundingClientRect().width<70).map(o=>o.innerText)}));ok(n+': 넘침 없음, 버튼 44 이상',q.ov<=0&&!q.hv,q);if(q.cut.length)console.log('   좁은 제목',q.cut)},
    read=async(sel,n,has)=>{await tap(sel);const d=p.locator('#how');const t=await d.innerText(),q=await d.evaluate(o=>{const r=o.getBoundingClientRect(),g=o.querySelector('.go').getBoundingClientRect(),c=o.querySelector('.hwc');return{x:r.left>=0&&r.right<=innerWidth,b:g.bottom<=innerHeight&&g.height>=44,ov:c.scrollWidth-c.clientWidth,top:c.scrollTop}});ok(n,has.every(x=>t.includes(x))&&q.x&&q.b&&q.ov<=0&&!q.top,[t,q]);await shot(n.replace(/\W+/g,m=>/^[ :]+$/.test(m)?'_':m).replace(/[ :,]/g,''));await tap('#how .go');ok(n+' 닫힘',!await p.locator('#how').count());return t};
  // 정기전: 개인 사이드(총핀), 토너먼트, 바리와 핀 내기는 벙 모양으로
  await tap('nav button[data-v=game]');await tap('[data-a=meets]');await tap('main .mt [data-a=mgo]');
  const o={amt:1000,hc:false,p:{m1:1,m3:1},by:'m1'};
  await put(d=>{const e=d.events.e3;e.date=new Date(Date.now()+9*36e5).toISOString().slice(0,10);e.sides={s1:{...o,n:'총핀 사이드',t:'fee',g:'all',d:'auto',open:true,fee:{}},s2:{...o,n:'게임당 사이드',t:'fee',g:{n:4},d:'auto',open:true,fee:{}},s3:{...o,n:'우리 토너먼트',t:'br',g:0,d:'auto',open:true,fee:{}},s4:{...o,n:'바리 내기',g:0,d:'w1'},s5:{...o,n:'핀 내기',g:'all',d:'pin',amt:100}}});
  const open=async v=>{await tap('nav button[data-v=game]');await tap('#v [data-a=open][data-v=e3]');await tap('[data-a=view][data-v=side]');if(v==='mini')await tap('[data-a=view][data-v=mini]')};
  for(const m of['m1','m4']){await me(m);await open();await fit(m+' 사이드 화면');await shot('side_'+m);
    ok(m+' 카드마다 설명',await p.locator('#v .hwb').count()===5,await p.locator('#v .hwb').count());
    await read('[data-a=how][data-v="fee|all"]',m+' 총핀',['개인 사이드','총핀','모든 게임의 점수를 더해서','480점']);
    await read('[data-a=how][data-v="fee|each"]',m+' 게임당',['게임당','게임마다 따로 등수']);
    const t=await read('[data-a=how][data-v="br|one"]',m+' 토너먼트',['토너먼트','둘씩 겨뤄서','8강']);ok('토너먼트에는 점수 방식 설명이 안 붙음',!t.includes('한 게임만'));
    await read('[data-a=how][data-v="pot|one"]',m+' 바리',['1바리는 1,000원','한 게임만']);await read('[data-a=how][data-v="pin|all"]',m+' 핀 내기',['1핀에 100원','총핀']);
    await read('[data-a=how][data-v=sides]',m+' 사이드 모두',['개인 사이드','토너먼트','총핀','게임당','한 게임만']);
    await open('mini');await read('[data-a=how][data-v=card]',m+' 카드전',['팀퍼펙트 카드전','반대손','리와인드']);
    if(m==='m4')ok('열기 전 게임은 회원에게 안 보임',!await p.locator('[data-a=how]:not([data-v=card])').count()&&!/포커|보스전/.test(await p.innerText('#v')))}
  // 바깥을 눌러도, 뒤로 가기(Esc)로도 닫힌다. 사이드를 만들던 내용은 남는다
  await me('m1');await open();await tap('[data-a=snew]');await p.fill('#f-n','적던 이름').catch(()=>{});await read('[data-a=how][data-v="fee|all"]','만드는 화면',['개인 사이드','총핀']);ok('적던 이름이 남음',await p.inputValue('#f-n').catch(()=>'없음')==='적던 이름');
  await tap('[data-a=how]');await p.mouse.click(w/2,8);await p.waitForTimeout(150);ok('바깥을 누르면 닫힘',!await p.locator('#how').count());await tap('[data-a=how]');await p.keyboard.press('Escape');await p.waitForTimeout(200);ok('Esc 로 닫힘',!await p.locator('#how').count());await tap('#v [data-a=cancel]');
  // 같이하는 게임 일곱 가지
  await open('mini');await tap('[data-a=pnew]');await fit('게임 고르기');const all=await read('[data-a=how][data-v=minis]','게임 모두',['스트라이크 포커']);const T=await p.locator('#v .ga ~ span b, #v [data-a=pkind] b').allInnerTexts();ok('고르는 게임과 설명이 같은 일곱 가지',T.length===7&&T.every(x=>all.includes(x)),[T,all]);await tap('#v [data-a=cancel]');
  const W={poker:'스트레이트 플러시',bingo:'2줄 빙고',guess:'153점',mission:'하이파이브',pair:'340점',boss:'97%',draw:'커피'};
  for(const k in W){await tap('[data-a=pnew]');await tap(`[data-a=pkind][data-v=${k}]`);await read(`[data-a=how][data-v=${k}]`,'만들기 '+k,[W[k]]);if(k==='draw')await p.fill('#f-t','커피 살 사람');await tap('[data-a=psub]');await p.waitForTimeout(500)}
  for(const m of['m1','m4']){await me(m);await open('mini');await fit(m+' 열린 게임');if(m==='m4')for(const k in W)await read(`[data-a=how][data-v=${k}]`,'회원 '+k,[W[k]]);else if(O)await p.screenshot({path:`${O}/how${w}_games.png`,fullPage:true})}
  await p.context().close()}
console.log('failures',bad);await b.close();s.close();process.exit(bad?1:0)})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
