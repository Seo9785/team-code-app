// 벙 참석하기 점검 (미리보기): 회원이 스스로 참석하기와 참석 취소를 누르고, 정기전에는 버튼이 없고, 만든 사람과 운영진은 대신 넣고 뺄 수 있다.
// 사용: node tests/bung.js [그림 폴더]
const{chromium}=require('playwright'),fs=require('fs'),O=process.argv[2];let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g).slice(0,500))};
const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname+'/preview.html'))}).listen(8189);
const K='teamcode-preview-12';
(async()=>{const b=await chromium.launch();
  for(const[w,h,rm]of[[390,844,0],[320,568,1]]){console.log(`--- ${w}x${h}${rm?' 동작 줄이기':''}`);
    const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:O?2:1,hasTouch:true,isMobile:true,timezoneId:'Asia/Seoul',reducedMotion:rm?'reduce':'no-preference'}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
    await p.addInitScript(()=>{for(let i=1;i<13;i++){localStorage.setItem('tc-guide-m'+i,'1');localStorage.setItem('tc-news-m'+i,'2026-12-27c')}});
    await p.goto('http://localhost:8189/');await p.waitForSelector('#splash',{state:'detached'});
    const tap=async x=>{await p.click(x);await p.waitForTimeout(350)},me=async m=>{await p.selectOption('#who',m);await p.waitForTimeout(300)},home=async()=>{if(await p.locator('#v [data-a=cancel]').count())await tap('#v [data-a=cancel]');await tap('nav button[data-v=home]')};
    const ev=id=>p.evaluate(([K,id])=>JSON.parse(localStorage.getItem(K)||'{}').events?.[id],[K,id]),rs=async id=>Object.entries((await ev(id))?.rsvp||{}).filter(x=>x[1]==='yes').map(x=>x[0]).sort().join(','),toast=()=>p.locator('#toast').innerText();
    const foot=id=>p.evaluate(id=>{const a=[...document.querySelectorAll('#sw article')].find(a=>a.querySelector(`.ht[data-v="${id}"]`));return a?a.querySelector('.foot').innerText.replace(/\n+/g,'|'):null},id);
    const ov=()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    // 회원(최지우 m4): 홈의 벙 카드에 참석하기, 정기전 카드에는 없음
    await me('m4');await home();
    ok('회원 홈: 벙 카드에 참석하기 버튼',await p.locator('#sw [data-a=bung][data-e=e2]').count()===1&&(await foot('e2'))==='3명 참석|참석하기',await foot('e2'));
    ok('회원 홈: 정기전 카드에는 참석하기가 없고 소모임 안내 그대로',!await p.locator('#sw [data-a=bung][data-e=e1]').count()&&/참석 명단에 있어요|참석은 소모임에서 눌러요/.test(await foot('e1')),await foot('e1'));
    {const r=await p.locator('#sw [data-a=bung][data-e=e2]').boundingBox();ok('참석하기 버튼이 누르기 충분한 크기',r.width>=44&&r.height>=44,r)}
    if(O)await p.screenshot({path:`${O}/bung_${w}_home.png`});
    await p.locator('#sw [data-a=bung][data-e=e2]').scrollIntoViewIfNeeded();await tap('#sw [data-a=bung][data-e=e2]');
    ok('누르면 참석자 명단에 들어감',(await rs('e2'))==='m3,m4,m5,m7'&&(await toast()).includes('참석자 명단에 들어갔어요.'),[await rs('e2'),await toast()]);
    ok('홈 카드가 참석 명단에 있어요로 바뀌고 4명',(await foot('e2'))==='4명 참석|참석 명단에 있어요'&&!await p.locator('#sw [data-a=bung][data-e=e2]').count(),await foot('e2'));
    // 일정의 참석 화면: 참석 취소는 두 번 눌러야 됨
    await tap('#sw .ht[data-v=e2]');let t=await p.locator('#v').innerText();
    ok('참석 화면: 참석하기로 했어요와 참석 취소',t.includes('참석하기로 했어요')&&t.includes('못 오게 되면 참석 취소를 눌러 주세요.')&&(await p.locator('#v [data-a=bung]').innerText())==='참석 취소'&&!t.includes('에게 참석을 알려 주세요'),t.slice(0,200));
    ok('참석 화면: 회원에게는 참석자 고르기가 없음',!await p.locator('#v [data-a=att]').count()&&!await p.locator('#v [data-a=setup]').count());
    ok('참석자 목록에 내 이름',(await p.locator('#v details').first().innerText()).includes('4명'),await p.locator('#v details').first().innerText());
    if(O)await p.screenshot({path:`${O}/bung_${w}_in.png`});
    await tap('#v [data-a=bung]');ok('참석 취소를 한 번 누르면 다시 묻고 그대로',(await p.locator('#v [data-a=bung]').innerText())==='한 번 더 누르면 취소돼요'&&(await rs('e2'))==='m3,m4,m5,m7',[await p.locator('#v [data-a=bung]').innerText(),await rs('e2')]);
    await tap('#v [data-a=bung]');t=await p.locator('#v').innerText();
    ok('한 번 더 누르면 내 이름만 빠짐',(await rs('e2'))==='m3,m5,m7'&&(await toast()).includes('참석을 취소했어요.')&&t.includes('이날 올 수 있나요?')&&(await p.locator('#v [data-a=bung]').innerText())==='참석하기',[await rs('e2'),t.slice(0,120)]);
    ok('참석하기 버튼 크기와 옆으로 넘침 없음',await p.evaluate(()=>{const r=document.querySelector('#v [data-a=bung]').getBoundingClientRect();return r.width>=44&&r.height>=44})&&await ov()<=0,await ov());
    if(O)await p.screenshot({path:`${O}/bung_${w}_ask.png`});
    await tap('#v [data-a=bung]');ok('참석 화면에서도 참석하기를 누르면 들어감',(await rs('e2'))==='m3,m4,m5,m7'&&(await p.locator('#v').innerText()).includes('참석하기로 했어요'),await rs('e2'));
    // 정기전의 참석 화면은 그대로
    await home();await tap('#sw .ht[data-v=e1]');t=await p.locator('#v').innerText();
    ok('정기전 참석 화면에는 참석하기가 없음',!await p.locator('#v [data-a=bung]').count()&&/참석 명단에 있어요|참석은 소모임에서 눌러 주세요/.test(t),t.slice(0,160));
    // 벙을 만든 사람(박서준 m3): 내 참석 카드와 참석자 고르기
    await home();await me('m3');await tap('#sw .ht[data-v=e2]');t=await p.locator('#v').innerText();
    ok('만든 사람: 내 참석 카드와 참석자 고르기가 함께',t.includes('참석하기로 했어요')&&t.includes('참석자가 4명 모였어요')&&t.includes('회원이 참석하기를 누르면 여기에 저절로 들어와요.')&&await p.locator('#v [data-a=att]').count()===1&&await p.locator('#v [data-a=bung]').count()===1,t.slice(0,300));
    if(O)await p.screenshot({path:`${O}/bung_${w}_host.png`,fullPage:true});
    // 참석자 고르기: 만든 사람이 대신 넣고 뺀다 (고르는 사이에 들어온 참석은 bung_db.js 에서 본다)
    await tap('#v [data-a=att]');ok('참석자 고르기에 지금 참석자 4명',(await p.locator('#v').innerText()).includes('참석자 4명'),(await p.locator('#v').innerText()).slice(0,120));
    await tap('#v [data-a=pick][data-v=m6]');await tap('#v [data-a=pick][data-v=m5]');await tap('#v [data-a=attsave]');
    ok('만든 사람이 한 명 넣고 한 명 빼면 그 둘만 바뀜',(await rs('e2'))==='m3,m4,m6,m7',await rs('e2'));
    // 운영진(김하늘 m1): 남이 만든 벙에도 참석하기
    await home();await me('m1');ok('운영진 홈: 아직 안 누른 벙에는 참석하기',await p.locator('#sw [data-a=bung][data-e=e2]').count()===1,await foot('e2'));
    await tap('#sw .ht[data-v=e2]');t=await p.locator('#v').innerText();ok('운영진: 참석하기와 참석자 고르기가 함께',t.includes('이날 올 수 있나요?')&&await p.locator('#v [data-a=att]').count()===1&&await p.locator('#v .go[data-a=bung]').count()===1,t.slice(0,200));
    await tap('#v [data-a=bung]');ok('운영진도 눌러서 들어감',(await rs('e2'))==='m1,m3,m4,m6,m7',await rs('e2'));
    // 점수판을 연 뒤에 누른 회원에게는 팀에 들어가는 방법을 알려 줌
    await tap('#v [data-a=setup]');await tap('#v [data-a=start]');await p.waitForTimeout(500);ok('점수판을 엶',!!(await ev('e2')).players,Object.keys((await ev('e2')).players||{}));
    await home();await me('m8');await tap('#sw .ht[data-v=e2]');await tap('#tabs [data-v=join], #v [data-a=view][data-v=join]').catch(()=>{});
    if(await p.locator('#v [data-a=bung]').count()){await tap('#v [data-a=bung]');t=await p.locator('#v').innerText();ok('점수판을 연 뒤에 누르면 명단에 들어가고 안내가 나옴',(await rs('e2')).includes('m8')&&t.includes('점수판이 이미 열려 있어요.')&&t.includes('참석자를 맞추면 팀에 들어가요.'),t.slice(0,200))}
    else ok('점수판을 연 뒤에도 참석 화면에 참석하기가 있음',false,(await p.locator('#v').innerText()).slice(0,200));
    await home();await me('m3');await tap('#sw .ht[data-v=e2]');await tap('#tabs [data-v=join], #v [data-a=view][data-v=join]').catch(()=>{});t=await p.locator('#v').innerText();
    ok('만든 사람에게 참석자가 바뀌었다는 안내',t.includes('점수판을 연 뒤에 참석자가 바뀌었어요'),t.slice(0,300));
    // 지난 벙에는 버튼이 없음
    await p.evaluate(K=>{const d=JSON.parse(localStorage.getItem(K));d.events.e2.date='2020-01-01';localStorage.setItem(K,JSON.stringify(d))},K);await p.reload();await p.waitForSelector('#splash',{state:'detached'});await me('m4');
    ok('지난 벙은 홈 카드에 없음',!await p.locator('#sw .ht[data-v=e2]').count());
    await tap('nav button[data-v=game]');const row=p.locator('#v [data-a=open][data-v=e2]');if(await row.count()){await row.first().click();await p.waitForTimeout(350);ok('지난 벙의 참석 화면에는 참석하기가 없음',!await p.locator('#v [data-a=bung]').count())}else ok('지난 벙을 일정 탭에서 엶',false);
    await c.close()}
  await b.close();s.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0)})();
