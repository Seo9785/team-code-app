// 되돌릴 수 없는 일의 확인 창과 물음표 낱말 설명 점검 (미리보기). 사용: python3 build.py preview && node tests/sure.js [그림 폴더]
const{chromium}=require('playwright'),fs=require('fs'),O=process.argv[2];let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g).slice(0,600))};
const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname+'/preview.html'))}).listen(8241),K='teamcode-preview-12';
(async()=>{const b=await chromium.launch();
  await Promise.all([[390,844,0],[320,568,1]].map(async([w,h,rm])=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,timezoneId:'Asia/Seoul',locale:'ko-KR',reducedMotion:rm?'reduce':'no-preference'}),p=await c.newPage(),T=w+' ';p.setDefaultTimeout(6000);p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
    await p.addInitScript(()=>{for(let i=1;i<13;i++){localStorage.setItem('tc-guide-m'+i,'1');localStorage.setItem('tc-news-m'+i,'2099-01-01')}});
    await p.goto('http://localhost:8241/');await p.waitForSelector('#splash',{state:'detached'});await p.selectOption('#who','m1');
    const tap=async x=>{await p.locator(x).first().click();await p.waitForTimeout(350)},tx=x=>p.locator(x).first().innerText(),open=()=>p.locator('#sure[open]').count(),keep=()=>tap('#sure .yn button:first-child'),yes=()=>tap('#sure .yn button:last-child'),n=x=>p.locator(x).count();
    const fits=async t=>{const r=await p.evaluate(()=>{const d=document.getElementById('sure'),r=d.getBoundingClientRect(),y=d.querySelector('.yn').getBoundingClientRect();return[document.documentElement.scrollWidth-innerWidth,r.top,y.bottom-innerHeight,document.activeElement.textContent]});ok(T+t+' 창이 화면 안에 다 들어오고 그대로 두기에 초점',r[0]<=0&&r[1]>=0&&r[2]<=0&&r[3]==='그대로 두기',r);if(O)await p.screenshot({path:`${O}/sure_${w}_${t}.png`})};
    // 회비
    await tap('nav button[data-v=bill]');await tap('#v details[data-id=b1] summary');await tap('#v [data-a=bdel]');ok(T+'회비: 이름과 사람 수',(await tx('#sure')).includes('이달 회비를 지울까요?')&&(await tx('#sure')).includes('입금 확인한 4명의 기록'),await tx('#sure'));await fits('회비');
    await keep();ok(T+'그대로 두면 남음',!await open()&&await n('#v details[data-id=b1]')===1);await tap('#v [data-a=bdel]');await p.keyboard.press('Escape');await p.waitForTimeout(200);ok(T+'Esc 로 닫아도 남음',!await n('#sure')&&await n('#v details[data-id=b1]')===1);
    await tap('#v [data-a=bdel]');await p.mouse.click(w/2,8);await p.waitForTimeout(200);ok(T+'바깥을 눌러도 닫히기만 함',!await n('#sure')&&await n('#v details[data-id=b1]')===1);
    await tap('#v [data-a=bdel]');await yes();await p.waitForTimeout(500);ok(T+'지우기를 눌러야 지워짐',!await n('#v details[data-id=b1]'));
    // 일정
    await tap('nav button[data-v=game]');await tap('[data-a=open][data-v=e3]');await tap('[data-a=evedit]');await tap('[data-a=evdel]');ok(T+'일정: 점수 수와 에버가 바뀐다는 말',/8명이 친 점수 32개/.test(await tx('#sure'))&&(await tx('#sure')).includes('8명의 에버와 티어'),await tx('#sure'));await fits('일정');
    await p.goBack();await p.waitForTimeout(500);ok(T+'뒤로 가면 창도 닫힘',!await n('#sure'));await tap('nav button[data-v=game]');if(!await n('[data-a=open][data-v=e3]'))await tap('nav button[data-v=game]');ok(T+'뒤로 가도 일정은 그대로',await n('[data-a=open][data-v=e3]')===1);
    await tap('[data-a=open][data-v=e4]');await tap('[data-a=evedit]');await tap('[data-a=evdel]');await yes();await p.waitForTimeout(500);ok(T+'그 일정만 지워짐',!await n('[data-a=open][data-v=e4]')&&await n('[data-a=open][data-v=e3]')===1);
    // 점수가 없는 일정에는 점수 얘기가 없다
    await tap('[data-a=open][data-v=e2]');await tap('[data-a=evedit]');await tap('[data-a=evdel]');ok(T+'점수 없는 벙',!(await tx('#sure')).includes('점수')&&(await tx('#sure')).includes('참석자 3명 명단'),await tx('#sure'));await keep();
    // 회원
    await p.locator('header button',{hasText:'메뉴'}).click();await p.waitForTimeout(350);await tap('[data-a=kick][data-v=m9]');ok(T+'내보내기: 새 이름',(await tx('#sure .x')).includes('이름과 연락처'));await keep();ok(T+'그대로 두면 안 나감',await n('[data-a=kick][data-v=m9]')===1);
    await tap('#v [data-a=list]');await tap('[data-a=medit][data-v=m4]');await tap('[data-a=mdel]');ok(T+'회원 지우기: 남는 점수와 안 이어진다는 말',(await tx('#sure .k')).includes('지난 일정에 적힌 점수')&&(await tx('#sure')).includes('이어지지 않아요'),await tx('#sure'));await fits('회원');await yes();await p.waitForTimeout(500);ok(T+'회원이 지워짐',!await n('[data-a=medit][data-v=m4]'));
    // 물음표
    await tap('nav button[data-v=rank]');await p.evaluate(()=>scrollTo(0,0));const q=p.locator('.qm').first();await q.click();await p.waitForTimeout(300);const r=await p.evaluate(()=>{const r=document.getElementById('word').getBoundingClientRect(),z=document.querySelector('.qm').getBoundingClientRect();return[r.left,innerWidth-r.right,z.width,z.height,document.documentElement.scrollWidth-innerWidth]});
    ok(T+'에버 설명이 화면 안에 뜨고 누르는 자리는 48',(await tx('#word')).includes('친 점수의 평균')&&r[0]>=0&&r[1]>=0&&r[2]>=48&&r[3]>=48&&r[4]<=0,r);if(O)await p.screenshot({path:`${O}/word_${w}.png`});
    await q.click();ok(T+'다시 누르면 닫힘',!await n('#word')&&await q.getAttribute('aria-expanded')==='false');await q.click();await p.keyboard.press('Escape');ok(T+'Esc 로 닫힘',!await n('#word'));
    await q.click();await p.goBack();await p.waitForTimeout(400);ok(T+'뒤로 가면 설명도 사라짐',!await n('#word'));
    await p.selectOption('#who','m5');await tap('nav button[data-v=game]');if(!await n('[data-a=open][data-v=e3]'))await tap('nav button[data-v=game]');await tap('[data-a=open][data-v=e3]');await p.locator('#tabs button',{hasText:'게임'}).last().click();await p.waitForSelector('.cf',{state:'detached',timeout:9000}).catch(()=>{});await p.locator('.qm').first().evaluate(o=>o.scrollIntoView({block:'center'}));await p.waitForTimeout(200);await tap('.qm');
    ok(T+'티어 핸디 설명에 내 점수',/나는 한 게임에 \+?\d+점/.test(await tx('#word')),await n('#word')&&await tx('#word'));await c.close()}));
  await b.close();s.close();console.log(bad?`FAIL ${bad}`:'모두 통과');process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
