// 홈 일정 카드 점검 (미리보기): 카드 어디를 눌러도 그 일정으로 들어가고, 안쪽 버튼과 옆으로 넘기기는 그대로다.
// 사용: python3 build.py preview && node tests/card.js [그림 폴더]
const{chromium}=require('playwright'),fs=require('fs'),O=process.argv[2];let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g).slice(0,500))};
const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname+'/preview.html'))}).listen(8197);
(async()=>{const b=await chromium.launch();
  for(const[w,h,rm]of[[390,844,0],[320,568,1]]){console.log(`--- ${w}x${h}${rm?' 동작 줄이기':''}`);
    const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,timezoneId:'Asia/Seoul',reducedMotion:rm?'reduce':'no-preference'}),p=await c.newPage();p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
    await p.addInitScript(()=>{for(let i=1;i<13;i++){localStorage.setItem('tc-guide-m'+i,'1');localStorage.setItem('tc-news-m'+i,'2026-12-27b')}});
    await p.goto('http://localhost:8197/');await p.waitForSelector('#splash',{state:'detached'});await p.selectOption('#who','m4');await p.waitForTimeout(300);
    const cd=await c.newCDPSession(p),touch=(type,x,y)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    const home=async()=>{await p.click('nav button[data-v=home]');await p.waitForTimeout(350)},inside=()=>p.locator('#sw').count().then(n=>!n);
    const box=async(id,q)=>{await p.evaluate(id=>document.querySelector(`#sw .ht[data-v="${id}"]`).closest('article').scrollIntoView({block:'center',inline:'start',behavior:'instant'}),id);await p.waitForTimeout(250);
      return p.evaluate(([id,q])=>{const a=document.querySelector(`#sw .ht[data-v="${id}"]`).closest('article'),r=(q?a.querySelector(q):a).getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}},[id,q])};
    const ids=await p.$$eval('#sw .ht',l=>l.map(x=>x.dataset.v));ok('일정 카드가 여러 장',ids.length>1,ids);
    for(const id of ids){
      const at={이름:['.ht b',.5,.5],종류:['.ht .chip',.5,.5],디데이:['.big',.5,.5],시작시각:['.st',.5,.5],'n명 참석':['.foot>.soft',.5,.5],'가운데 빈 곳':['.dd',.5,.5],'왼쪽 아래 모서리':[null,.03,.96],'오른쪽 위 모서리':[null,.97,.04]};
      for(const[n,[q,fx,fy]]of Object.entries(at)){await home();const r=await box(id,q);await p.touchscreen.tap(r.x+r.w*fx,r.y+r.h*fy);await p.waitForTimeout(400);ok(`${id} ${n} 을 누르면 들어감`,await inside(),r)}
    }
    // 마우스로 눌렀다 떼기: 눌림 모양 때문에 놓치지 않는지, 눌린 카드만 살짝 줄어드는지
    await home();let r=await box(ids[0],'.dd');await p.mouse.move(r.x+r.w/2,r.y+r.h/2);await p.mouse.down();await p.waitForTimeout(250);
    ok('누르는 동안 카드가 반응',await p.evaluate(rm=>{const[a,b]=[...document.querySelectorAll('#sw article')].map(x=>getComputedStyle(x));return rm?a.transform==='none'&&a.borderColor!==b.borderColor:a.transform!=='none'},rm));
    if(O)await p.screenshot({path:`${O}/card_${w}_press.png`});await p.mouse.up();await p.waitForTimeout(400);ok('천천히 눌렀다 떼도 들어감',await inside());
    // 옆으로 밀면 카드만 넘어가고 들어가지 않음
    await home();r=await box(ids[0]);let y=r.y+r.h/2;await touch('touchStart',w*.75,y);for(let i=1;i<=10;i++){await touch('touchMove',w*.75-i*w*.055,y);await p.waitForTimeout(16)}await touch('touchEnd');await p.waitForTimeout(700);
    ok('옆으로 밀면 다음 카드로 넘어가고 들어가지 않음',!await inside()&&await p.locator('#sw').evaluate(e=>e.scrollLeft)>50);
    // 위로 밀면 화면만 움직임
    await home();r=await box(ids[0]);y=r.y+r.h/2;await touch('touchStart',w/2,y);for(let i=1;i<=8;i++){await touch('touchMove',w/2,y-i*12);await p.waitForTimeout(16)}await touch('touchEnd');await p.waitForTimeout(400);ok('위로 밀면 들어가지 않음',!await inside());
    // 안쪽 버튼은 제 일만 함
    await home();r=await box('e2','[data-a=bung]');await p.touchscreen.tap(r.x+3,r.y+3);await p.waitForTimeout(500);
    ok('참석하기 가장자리를 눌러도 참석만 되고 들어가지 않음',!await inside()&&!await p.locator('#sw [data-a=bung][data-e=e2]').count());
    await p.selectOption('#who','m1');await p.waitForTimeout(300);await home();
    const at=await p.evaluate(()=>document.querySelector('#sw [data-a=att]')?.dataset.e);if(at){r=await box(at,'[data-a=att]');await p.touchscreen.tap(r.x+r.w/2,r.y+r.h/2);await p.waitForTimeout(400);ok('참석자 고르기는 고르는 화면으로',await p.locator('#v [data-a=attsave]').count()===1);await p.click('#v [data-a=cancel]')}else ok('참석자 고르기 버튼 있음',false);
    // 키보드
    await home();await p.focus(`#sw .ht[data-v="${ids[0]}"]`);await p.keyboard.press('Enter');await p.waitForTimeout(400);ok('키보드로도 들어감',await inside());
    await c.close()}
  await b.close();s.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0)})();
