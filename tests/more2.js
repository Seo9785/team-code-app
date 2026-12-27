// 2026-12-27 더한 다섯 가지 점검 (미리보기): 내 공, 내 기록 카드 사진, 안 낸 돈 한 번에 안내, 장부, 대회 전날 알림 안내, 새로 생긴 기능.
// 화면의 돈과 글은 미리보기 저장소 값으로 따로 셈해서 견준다. 사용: node tests/more2.js [그림 폴더]
const{chromium}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path'),O=process.argv[2];let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g).slice(0,700))};
const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname+'/preview.html'))}).listen(8192);
const K='teamcode-preview-12',TODAY='2026-12-27',won=n=>n.toLocaleString('en-US')+'원',md=d=>`${+d.slice(5,7)}월 ${+d.slice(8)}일`,T=fs.mkdtempSync(path.join(os.tmpdir(),'more2-'));
(async()=>{const b=await chromium.launch();
  for(const[w,h,rm,cl]of[[390,844,0,1],[320,568,1,0]]){console.log(`--- ${w}x${h}${rm?' 동작 줄이기':''}${cl?'':' 자동 복사가 안 되는 폰'}`);
    const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:O?2:1,hasTouch:true,isMobile:true,timezoneId:'Asia/Seoul',reducedMotion:rm?'reduce':'no-preference',acceptDownloads:true,...(cl?{permissions:['clipboard-read','clipboard-write']}:{})}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
    await p.clock.setFixedTime(new Date(TODAY+'T12:00:00+09:00'));
    await p.addInitScript(()=>{if(localStorage.getItem('t-set'))return;localStorage.setItem('t-set','1');for(let i=1;i<13;i++){localStorage.setItem('tc-guide-m'+i,'1');localStorage.setItem('tc-news-m'+i,i===2||i===4?'2026-12-27b':'2026-12-27c')}});
    await p.goto('http://localhost:8192/');await p.waitForSelector('#splash',{state:'detached'});
    const tap=async x=>{await p.click(x);await p.waitForTimeout(320)},me=async m=>{await p.selectOption('#who',m);await p.waitForTimeout(300)},nav=v=>tap(`nav button[data-v=${v}]`),toast=()=>p.locator('#toast').innerText(),tx=x=>p.locator(x).first().innerText().then(t=>t.replace(/\n+/g,'|')),all=x=>p.evaluate(x=>[...document.querySelectorAll(x)].map(o=>o.innerText.replace(/\n+/g,'|')),x);
    const data=()=>p.evaluate(K=>JSON.parse(localStorage.getItem(K)),K),ov=()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),shot=async n=>{if(O){await p.waitForTimeout(350);await p.screenshot({path:`${O}/more2_${w}_${n}.png`,fullPage:true})}};
    const copied=async()=>{await p.waitForTimeout(250);return cl?p.evaluate(()=>navigator.clipboard.readText()):p.locator('#out').inputValue()},mine=async()=>{await nav('rank');await tap('#tabs [data-a=rv][data-v=me]')},gear=async m=>Object.entries((await data()).gear).filter(x=>x[1].by===m).map(([id,x])=>({id,...x}));

    // 1. 내 공 (회원 박서준 m3)
    await me('m3');await mine();
    ok('내 공: 머리글과 예시 한 개',(await tx('#gear'))==='내 공|1 / 8개'&&(await tx('#v .gl'))==='검정 우레탄 주력|15파운드 · 짧은 패턴|고치기',[await tx('#gear'),await tx('#v .gl')]);
    await tap('#v [data-a=gnew]');ok('공 적기: 이미 공이 있으면 주력은 아니에요로 시작',(await tx('#v .k-main .on'))==='아니에요'&&(await tx('#v .k-lb .on'))==='모름'&&(await tx('#v h2'))==='공 적기');ok('공 적기 화면이 옆으로 안 넘침',await ov()<=0,await ov());await shot('gear_new');
    await tap('#v [data-a=gsave]');ok('이름 없이 저장하면 알리고 그대로',(await toast()).includes('공 이름을 적어 주세요.')&&await p.locator('#f-n').count()===1,await toast());
    const X='<img src=x onerror=alert(1)>';await p.fill('#f-n',X);await tap('#v [data-a=set][data-k=lb][data-v="14"]');await p.fill('#f-t','김하늘');await tap('#v [data-a=set][data-k=main][data-v="1"]');await tap('#v [data-a=gsave]');
    let G=await gear('m3'),N=G.find(x=>x.n===X);
    ok('저장: 내 이름으로 적히고 주력은 하나만',G.length===2&&N&&N.lb===14&&N.t==='김하늘'&&N.main===true&&G.find(x=>x.id==='g3').main===false&&(await toast()).includes('공을 적었어요.'),[G,await toast()]);
    ok('화면: 주력이 맨 위, 2 / 8개',(await tx('#gear'))==='내 공|2 / 8개'&&(await tx('#v .gl')).startsWith(X+' 주력|14파운드 · 김하늘|고치기|검정 우레탄|15파운드 · 짧은 패턴|고치기'),await tx('#v .gl'));
    ok('공 이름과 메모는 글자 그대로 (그림이나 이름 뱃지가 안 붙음)',await p.evaluate(()=>!document.querySelector('.gl img')&&[...document.querySelectorAll('.gl .raw')].every(o=>!o.querySelector('svg,img,.tb'))));await shot('gear');
    await p.locator('#v [data-a=gedit]').first().click();await p.waitForTimeout(320);ok('고치기: 적어 둔 값이 들어 있음',(await tx('#v h2'))==='공 고치기'&&await p.inputValue('#f-n')===X&&(await tx('#v .k-lb .on'))==='14'&&(await tx('#v .k-main .on'))==='주력으로 써요');
    await p.fill('#f-n','새 공');await tap('#v [data-a=gsave]');G=await gear('m3');ok('고치면 같은 줄이 바뀜',G.length===2&&G.find(x=>x.id===N.id)?.n==='새 공'&&(await toast()).includes('공을 고쳤어요.'),[G,await toast()]);
    await p.locator('#v [data-a=gedit]').first().click();await p.waitForTimeout(320);await tap('#v [data-a=gdel]');ok('지우기는 한 번 더 물음',(await tx('#v [data-a=gdel]'))==='한 번 더 누르면 지워져요'&&(await gear('m3')).length===2);
    await tap('#v [data-a=gdel]');G=await gear('m3');ok('두 번째에 지워짐',G.length===1&&G[0].id==='g3'&&(await tx('#gear'))==='내 공|1 / 8개',G);
    for(let i=1;i<8;i++){await tap('#v [data-a=gnew]');await p.fill('#f-n','공'+i);await tap('#v [data-a=gsave]')}
    ok('여덟 개가 되면 공 적기 버튼이 없음',(await gear('m3')).length===8&&(await tx('#gear'))==='내 공|8 / 8개'&&!await p.locator('#v [data-a=gnew]').count(),await tx('#gear'));ok('내 기록 화면이 옆으로 안 넘침',await ov()<=0,await ov());

    // 2. 내 기록 카드 사진 (본인만)
    {const B=p.locator('#v [data-a=meimg]'),r=await B.boundingBox();ok('내 기록에 카드 사진 버튼',await B.count()===1&&(await B.innerText())==='내 기록 카드 사진으로 보내기'&&r.height>=44,r);await p.waitForTimeout(700);
      const[d]=await Promise.all([p.waitForEvent('download'),B.click()]),f=path.join(T,`c${w}.png`);await d.saveAs(f);const z=fs.readFileSync(f);if(O)fs.copyFileSync(f,`${O}/more2_${w}_card.png`);
      ok('사진 파일: PNG 1080x1350',d.suggestedFilename()===`TeamCODE_record_${TODAY}.png`&&z.slice(1,4).toString()==='PNG'&&z.readUInt32BE(16)===1080&&z.readUInt32BE(20)===1350&&z.length>30000,[d.suggestedFilename(),z.length]);
      const px=await p.evaluate(async b64=>{const im=await createImageBitmap(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'image/png'})),c=new OffscreenCanvas(im.width,im.height),g=c.getContext('2d');g.drawImage(im,0,0);
        const row=(y,x0,x1)=>{const d=g.getImageData(x0,y,x1-x0,1).data;let gold=0,ink=0,runs=0,on=0;for(let i=0;i<d.length;i+=4){const bg=Math.abs(d[i]-12)<8&&Math.abs(d[i+1]-13)<8&&Math.abs(d[i+2]-16)<8;if(!bg&&!on)runs++;on=!bg;if(d[i]>225&&d[i+1]>170&&d[i+1]<215&&d[i+2]<120)gold++;if(d[i]>230&&d[i+1]>230&&d[i+2]>225)ink++}return{gold,ink,runs}};
        return{bg:[...g.getImageData(8,8,1,1).data].slice(0,3).join(),name:row(262,72,700).ink,ever:row(560,72,700).ink,bars:row(1168,72,1008)}},z.toString('base64'));
      ok('사진 내용: 바탕색, 이름, 에버 숫자, 최근 8게임 막대와 최고 점수 금색',px.bg==='12,13,16'&&px.name>40&&px.ever>100&&px.bars.runs===8&&px.bars.gold>60,px)}
    await me('m1');await nav('rank');await tap('#tabs [data-a=rv][data-v=rank]');await p.locator('#v [data-a=who]',{hasText:'박서준'}).first().click();await p.waitForTimeout(350);
    ok('다른 회원이 보면 쓰는 공만 보이고 고치기와 카드 사진 버튼은 없음 (주력이던 공을 지워서 주력 표시는 없음)',(await tx('#gear'))==='쓰는 공|8개'&&(await tx('#v .gl')).startsWith('검정 우레탄|15파운드 · 짧은 패턴|공1|공2')&&!await p.locator('#v [data-a=gedit],#v [data-a=gnew],#v [data-a=meimg]').count(),[await tx('#gear'),await tx('#v .gl')]);await shot('gear_other');
    await tap('#v [data-a=who][data-v=""]');await p.locator('#v [data-a=who]',{hasText:'최지우'}).first().click();await p.waitForTimeout(350);ok('공을 안 적은 회원은 쓰는 공 칸이 없음',!await p.locator('#gear').count()&&(await tx('#v')).includes('최지우'));await tap('#v [data-a=who][data-v=""]');

    // 3. 안 낸 돈 한 번에 안내 (운영진 김하늘 m1)
    let D=await data();const from=new Date(Date.parse(TODAY+'T12:00:00+09:00')-60*864e5).toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
    const owe=D=>{const o={},add=(i,t,a)=>{if(D.members[i])(o[i]??=[]).push([t,a])};for(const e of Object.values(D.events).filter(e=>e.kind==='정기전'&&e.fee>0&&e.date>=from).sort((a,b)=>a.date.localeCompare(b.date)))for(const i in e.rsvp||{})if(e.rsvp[i]==='yes'&&!e.pay?.[i])add(i,`${e.title||e.kind} 참가비 ${md(e.date)}`,e.fee);
      for(const x of Object.values(D.bills).sort((a,b)=>(a.at||0)-(b.at||0)))for(const i in x.p)if(!x.p[i])add(i,x.t,x.amt);return Object.entries(o).map(([i,L])=>({n:D.members[i].n,L,sum:L.reduce((a,x)=>a+x[1],0)})).sort((a,b)=>b.sum-a.sum||a.n.localeCompare(b.n,'ko'))};
    let A=owe(D),sum=A.reduce((a,x)=>a+x.sum,0);await nav('bill');let t=await tx('#v .owe');
    ok('아직 안 들어온 돈: 저장소로 셈한 합계와 사람 수',A.length===10&&sum===200000&&t.startsWith(`아직 안 들어온 돈 ${won(sum)}|${A.length}명: `)&&t.endsWith('|한 번에 안내 글 복사')&&t.includes('보냈다고 한 사람은 뺐어요.'),[A.length,sum,t]);await shot('bill');
    await tap('#v [data-a=oweall]');t=await copied();const ac=D.club.main,want=`[Team CODE] 아직 확인되지 않은 돈 안내\n\n${A.map(x=>x.L.length>1?`${x.n} ${won(x.sum)}\n${x.L.map(y=>`- ${y[0]} ${won(y[1])}`).join('\n')}`:`${x.n} ${won(x.sum)} (${x.L[0][0]})`).join('\n')}\n\n${ac.bank} ${ac.no} ${ac.who}\n보내신 분은 앱의 회비 탭에서 송금 완료를 눌러 주세요.`;
    ok(cl?'안내 글이 복사됨 (사람마다 한 줄, 계좌, 송금 완료 안내)':'자동 복사가 안 되면 아래 칸에 글이 나옴',t===want&&t.includes('오세훈 20,000원 (다음 정기전 참가비 1월 5일)')&&!t.includes('윤아름'),[t,want]);
    ok('회비 화면이 옆으로 안 넘침',await ov()<=0,await ov());
    await me('m4');await nav('bill');ok('회원에게는 안 낸 돈 모음과 장부가 안 보임',!await p.locator('#v .owe,#v [data-a=ledger],#v [data-a=oweall]').count()&&!(await tx('#v')).includes('장부'),await tx('#v'));

    // 4. 장부 (운영진만)
    await me('m1');await nav('bill');const lg=D=>Object.entries(D.ledger).map(([id,x])=>({id,...x})).sort((a,b)=>b.d.localeCompare(a.d)||b.at-a.at),tot=L=>L.reduce((o,x)=>{o[x.io]+=x.amt;return o},{in:0,out:0});
    let L=lg(D),S=tot(L),M=tot(L.filter(x=>x.d.startsWith(TODAY.slice(0,7)))),bal=S.in-S.out;
    ok('장부 카드: 남은 돈과 이번 달',bal===403000&&(await tx('#v .lgc'))===`남은 돈 ${won(bal)}|이번 달 들어온 돈 ${won(M.in)}, 나간 돈 ${won(M.out)}|보기`,await tx('#v .lgc'));
    await tap('#v [data-a=ledger]');let H=await all('#v .hd'),R=await all('#v .ldg .man');
    ok('장부: 남은 돈, 달마다 합계, 새 날짜가 위',(await tx('#lgb'))===won(bal)&&H.join('/')===`장부|운영진만 봐요/2026년 12월|+${won(160000)} / -${won(179000)}/2026년 11월|+${won(590000)} / -${won(168000)}`&&R.length===6&&R[0]==='시상 상품|12월 25일 · 김하늘|-35,000원'&&R[5]==='이월금|11월 12일 · 김하늘|+350,000원',[await tx('#lgb'),H,R]);
    ok('장부 화면이 옆으로 안 넘침',await ov()<=0,await ov());await shot('ledger');
    await tap('#v [data-a=lgnew][data-v=out]');ok('나간 돈 적기: 나간 돈이 골라져 있고 자주 쓰는 이름',(await tx('#v h2'))==='장부에 적기'&&(await tx('#v .k-io .on'))==='나간 돈'&&(await all('#v .chips button')).join()==='레인비,시상 상품,간식,용품'&&await p.inputValue('#f-d')===TODAY,[await all('#v .chips button'),await p.inputValue('#f-d')]);
    await tap('#v [data-a=lgsave]');ok('이름 없이 저장하면 알림',(await toast()).includes('무슨 돈인지 적어 주세요.'),await toast());
    await tap('#v [data-a=lgt][data-v="레인비"]');ok('이름을 누르면 칸에 들어감',await p.inputValue('#f-t')==='레인비');await tap('#v [data-a=lgsave]');ok('금액 없이 저장하면 알림',(await toast()).includes('금액을 적어 주세요.')&&await p.locator('#f-amt').count()===1,await toast());
    ok('적는 화면이 옆으로 안 넘침',await ov()<=0,await ov());await shot('ledger_new');
    await p.fill('#f-amt','150000');await tap('#v [data-a=lgsave]');D=await data();L=lg(D);
    ok('저장: 오늘 날짜, 적은 사람, 남은 돈이 줄어듦',L.length===7&&L[0].t==='레인비'&&L[0].io==='out'&&L[0].amt===150000&&L[0].d===TODAY&&L[0].by==='m1'&&(await toast()).includes('장부에 적었어요.')&&(await tx('#lgb'))===won(bal-150000)&&(await all('#v .ldg .man'))[0]==='레인비|12월 27일 · 김하늘|-150,000원',[L[0],await toast(),await tx('#lgb')]);
    await tap('#v [data-a=lgnew][data-v=in]');ok('들어온 돈 적기: 이름이 바뀜',(await tx('#v .k-io .on'))==='들어온 돈'&&(await all('#v .chips button')).join()==='이월금,후원,회비,참가비');
    await p.fill('#f-t','1월 회비');for(let i=0;i<3;i++)await tap('#v [data-a=step][data-k=amt]:not([disabled]):last-of-type');await tap('#v [data-a=lgsave]');D=await data();L=lg(D);let Z=L.find(x=>x.t==='1월 회비');
    ok('늘리기 버튼으로 3,000원을 적어 저장',Z&&Z.io==='in'&&Z.amt===3000&&(await tx('#lgb'))===won(bal-150000+3000),[Z,await tx('#lgb')]);
    await p.locator('#v [data-a=lgedit]',{hasText:'1월 회비'}).click();await p.waitForTimeout(320);ok('줄을 누르면 적어 둔 값으로 고치기',(await tx('#v h2'))==='장부 고치기'&&await p.inputValue('#f-t')==='1월 회비'&&await p.inputValue('#f-amt')==='3000'&&(await tx('#v .k-io .on'))==='들어온 돈');
    await p.fill('#f-amt','5000');await tap('#v [data-a=lgsave]');D=await data();L=lg(D);ok('고치면 같은 줄이 바뀜',L.length===8&&L.find(x=>x.id===Z.id).amt===5000&&(await toast()).includes('장부를 고쳤어요.')&&(await tx('#lgb'))===won(bal-150000+5000),[L.length,await toast()]);
    await p.locator('#v [data-a=lgedit]',{hasText:'1월 회비'}).click();await p.waitForTimeout(320);await tap('#v [data-a=lgdel]');ok('지우기는 한 번 더 물음',(await tx('#v [data-a=lgdel]'))==='한 번 더 누르면 지워져요'&&lg(await data()).length===8);
    await tap('#v [data-a=lgdel]');D=await data();L=lg(D);ok('두 번째에 지워지고 장부로 돌아옴',L.length===7&&!L.some(x=>x.id===Z.id)&&(await tx('#lgb'))===won(bal-150000),[L.length]);
    {const m=L[0].d.slice(0,7),B=L.filter(x=>x.d.startsWith(m)).sort((a,b)=>a.d.localeCompare(b.d)||a.at-b.at),s2=tot(B),al=tot(L),part=(io,n)=>{const C=B.filter(x=>x.io===io);return C.length?`\n${n} ${won(s2[io])}\n${C.map(x=>`- ${md(x.d)} ${x.t} ${won(x.amt)}`).join('\n')}\n`:''},want=`[Team CODE] 2026년 12월 정산\n${part('in','들어온 돈')}${part('out','나간 돈')}\n12월 합계 ${s2.in-s2.out<0?'-':'+'}${won(Math.abs(s2.in-s2.out))}\n지금 남은 돈 ${won(al.in-al.out)}`;
      ok('정산 글 버튼 이름',(await tx('#v [data-a=lgcopy]'))==='12월 정산 글 복사');await tap('#v [data-a=lgcopy]');const got=await copied();ok('정산 글: 그 달에 들어온 돈과 나간 돈, 합계, 남은 돈',got===want&&got.includes('12월 합계 -169,000원\n지금 남은 돈 253,000원'),[got,want])}
    await tap('#v [data-a=cancel]');ok('닫으면 회비 탭, 카드의 남은 돈이 바뀌어 있음',(await tx('#v .lgc')).startsWith(`남은 돈 ${won(bal-150000)}|`),await tx('#v .lgc'));
    await me('m2');await nav('bill');ok('다른 운영진에게도 장부가 보임',await p.locator('#v [data-a=ledger]').count()===1);

    // 5. 대회 전날 알림 안내와 자주 묻는 것
    await nav('game');await tap('#v [data-a=meets]');ok('대회 일정 안내 글에 전날 알림',(await tx('#v')).includes('나갈래요를 누르면 같이 나가는 회원끼리 서로 보이고, 전날 저녁에 폰 알림으로 한 번 알려 드려요. 신청이 되는 것은 아니에요.'));
    await tap('#v [data-a=cancel]').catch(()=>{});await mine();await tap('header [data-a=guide]');await tap('#guide [data-u=faq]');await p.waitForTimeout(500);t=await p.locator('#guide').evaluate(o=>o.textContent);
    ok('자주 묻는 것 (운영진): 기록 카드, 내 공, 장부, 전날 알림',['내 기록 카드는 어디서 만들어요?','내 공은 누가 봐요?','장부는 누가 봐요?','전날 저녁 7시쯤 폰 알림으로 한 번 알려 드려요.'].every(x=>t.includes(x)),t.slice(-900));await tap('#guide [data-u=done]');

    // 6. 새로 생긴 기능: 지난 판을 확인한 사람에게는 새 판만
    await nav('home');t=await tx('#v .news');ok('운영진: 새 판 여섯 가지만 (지난 판 소식은 다시 안 나옴)',/^새로 생긴 기능\|벙 참석하기\|.+\|내 기록 카드\|.+\|내 공\|.+\|대회 전날 알림\|.+\|장부와 한 번에 안내\|.+\|초대 QR\|.+\|확인했어요$/.test(t)&&!t.includes('같이하는 게임')&&!t.includes('앞서 생긴 것'),t);
    await me('m4');await nav('home');t=await tx('#v .news');ok('회원: 운영진용 소식(장부, 초대 QR)은 빼고 네 가지',/^새로 생긴 기능\|벙 참석하기\|.+\|내 기록 카드\|.+\|내 공\|.+\|대회 전날 알림\|.+\|확인했어요$/.test(t)&&!t.includes('장부')&&!t.includes('초대 QR'),t);await shot('news');ok('홈이 옆으로 안 넘침',await ov()<=0,await ov());
    await tap('#v .news button');ok('확인하면 사라지고 다시 안 나옴',!await p.locator('#v .news').count()&&await p.evaluate(()=>localStorage.getItem('tc-news-m4'))==='2026-12-27c');
    await mine();await tap('header [data-a=guide]');await tap('#guide [data-u=faq]');await p.waitForTimeout(500);t=await p.locator('#guide').evaluate(o=>o.textContent);ok('자주 묻는 것 (회원): 장부 얘기는 없음',t.includes('내 공은 누가 봐요?')&&!t.includes('장부는 누가 봐요?'));await tap('#guide [data-u=done]');

    // 7. 모두 냈으면 안 낸 돈 모음이 없음
    await p.evaluate(K=>{const d=JSON.parse(localStorage.getItem(K));for(const b of Object.values(d.bills))for(const i in b.p)b.p[i]='ok';for(const e of Object.values(d.events))if(e.fee)for(const i in e.rsvp||{})(e.pay??={})[i]='ok';localStorage.setItem(K,JSON.stringify(d));sessionStorage.clear()},K);
    await p.reload();await p.waitForSelector('#splash',{state:'detached'});await me('m1');await nav('bill');ok('모두 냈으면 안 낸 돈 모음이 없고 장부는 그대로',!await p.locator('#v .owe').count()&&await p.locator('#v [data-a=ledger]').count()===1,await tx('#v'));
    await c.close()}
  await b.close();s.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0)})();
