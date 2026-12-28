// 입금 확인을 누르면 장부에 저절로 적히는지 점검 (미리보기). 걷는 돈과 정기전 참가비, 취소와 되돌리기, 다른 날, 직접 적은 줄과 겹칠 때.
// 장부 값은 미리보기 저장소에서 읽어 화면과 견준다. 사용: node tests/lgauto.js [그림 폴더]
const{chromium}=require('playwright'),fs=require('fs'),O=process.argv[2];let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g).slice(0,700))};
const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname+'/preview.html'))}).listen(8198);
const K='teamcode-preview-12',TODAY='2026-12-27',NEXT='2026-12-28',won=n=>n.toLocaleString('en-US')+'원';
(async()=>{const b=await chromium.launch();
  for(const[w,h,rm,cl]of[[390,844,0,1],[320,568,1,0]]){console.log(`--- ${w}x${h}${rm?' 동작 줄이기':''}${cl?'':' 자동 복사가 안 되는 폰'}`);
    const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:O?2:1,hasTouch:true,isMobile:true,timezoneId:'Asia/Seoul',locale:'ko-KR',reducedMotion:rm?'reduce':'no-preference',...(cl?{permissions:['clipboard-read','clipboard-write']}:{})}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
    await p.clock.setFixedTime(new Date(TODAY+'T12:00:00+09:00'));
    await p.addInitScript(()=>{if(localStorage.getItem('t-set'))return;localStorage.setItem('t-set','1');for(let i=1;i<13;i++){localStorage.setItem('tc-guide-m'+i,'1');localStorage.setItem('tc-news-m'+i,'2099-01-01')}});
    await p.goto('http://localhost:8198/');await p.waitForSelector('#splash',{state:'detached'});
    const tap=async x=>{await p.click(x);await p.waitForTimeout(320)},me=async m=>{await p.selectOption('#who',m);await p.waitForTimeout(300)},nav=v=>tap(`nav button[data-v=${v}]`),toast=()=>p.locator('#toast span').first().innerText(),tx=x=>p.locator(x).first().innerText().then(t=>t.replace(/\n+/g,'|')),all=x=>p.evaluate(x=>[...document.querySelectorAll(x)].map(o=>o.innerText.replace(/\n+/g,'|')),x);
    const data=()=>p.evaluate(K=>JSON.parse(localStorage.getItem(K)),K),ov=()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),shot=async n=>{if(O){await p.waitForTimeout(350);await p.screenshot({path:`${O}/lgauto_${w}_${n}.png`,fullPage:true})}};
    const copied=async()=>{await p.waitForTimeout(250);return cl?p.evaluate(()=>navigator.clipboard.readText()):p.locator('#out').inputValue()};
    const auto=async src=>Object.entries((await data()).ledger||{}).filter(x=>x[1].src===src).map(([id,x])=>({id,...x})).sort((a,b)=>a.d.localeCompare(b.d)),bal=D=>Object.values(D.ledger).reduce((a,x)=>a+(x.io==='in'?x.amt:-x.amt),0);
    const bok=m=>tap(`#v details[data-id=b1] [data-a=ok][data-v="b1|${m}"]`),openB=async()=>{if(!await p.locator('#v details[data-id=b1][open]').count())await tap('#v details[data-id=b1] summary')};

    // 1. 걷는 돈: 입금 확인을 누르면 오늘 날짜로 한 줄, 한 사람 더 누르면 같은 줄이 커진다
    await me('m1');await nav('bill');await openB();await bok('m7');await bok('m7'); // 미리보기 저장소는 처음 적을 때 폰에 저장되므로, 한 번 확인했다 취소한 뒤에 읽는다
    let D=await data();const B0=bal(D),N0=Object.keys(D.ledger).length;
    ok('확인했다 취소하면 예시 장부 그대로 (저절로 적힌 줄 없음)',N0===6&&B0===403000&&!Object.values(D.ledger).some(x=>x.src),[N0,B0]);
    await openB();await bok('m7');let A=await auto('b:b1'),t=await toast();
    ok('확인하면 장부에 들어온 돈으로 한 줄',A.length===1&&A[0].t==='이달 회비'&&A[0].io==='in'&&A[0].amt===20000&&A[0].d===TODAY&&A[0].by==='m1'&&JSON.stringify(A[0].who)==='{"m7":20000}',A);
    ok('알림: 장부에도 적었다고 알려 줌',t.endsWith('입금을 확인했어요. 장부에도 적었어요.'),t);
    ok('회비 탭의 장부 카드도 바로 늘어남',(await tx('#v .lgc')).startsWith(`남은 돈 ${won(B0+20000)}|`),await tx('#v .lgc'));
    await bok('m8');A=await auto('b:b1');ok('한 사람 더 확인하면 같은 줄이 커짐',A.length===1&&A[0].amt===40000&&JSON.stringify(Object.keys(A[0].who).sort())==='["m7","m8"]'&&Object.keys((await data()).ledger).length===N0+1,A);

    // 2. 장부 화면: 자동 표시, 몇 명인지, 누르면 누가 냈는지
    await tap('#v [data-a=ledger]');let R=await all('#v .ldg .man'),H=await all('#v .hd');
    ok('장부: 맨 위에 자동 줄, 남은 돈과 달 합계가 맞음',R[0]==='이달 회비 자동|12월 27일 · 입금 확인 2명|+40,000원'&&(await tx('#lgb'))===won(B0+40000)&&H[1]===`2026년 12월|+${won(200000)} / -${won(179000)}`&&R.length===7,[R[0],await tx('#lgb'),H[1]]);
    ok('겹치는 줄이 없으면 안내가 없음',!await p.locator('#v .dup').count());ok('장부 화면이 옆으로 안 넘침',await ov()<=0,await ov());await shot('ledger');
    ok('아래 설명이 바뀜',(await tx('#v')).includes('입금 확인을 누른 회비와 참가비는 저절로 적히고, 확인을 취소하면 빠져요.')&&!(await tx('#v')).includes('직접 적어 주세요'));
    {await tap('#v [data-a=lgcopy]');const g=await copied();ok('정산 글에 몇 명인지 같이 나옴',g.includes('- 12월 27일 이달 회비 (2명) 40,000원')&&g.includes(`지금 남은 돈 ${won(B0+40000)}`),g)}
    await p.locator('#v [data-a=lgedit]',{hasText:'이달 회비'}).click();await p.waitForTimeout(320);t=await tx('#v');
    ok('자동 줄을 누르면 고치는 칸 없이 누가 냈는지 보임',(await tx('#v h2'))==='저절로 적힌 줄'&&!await p.locator('#f-amt,#f-t,[data-a=lgsave]').count()&&t.includes('이달 회비|+40,000원|12월 27일에 입금 확인한 2명')&&(await tx('#lgw')).replace(/\s+/g,' ')===`${D.members.m7.n}, ${D.members.m8.n}`,[t,await tx('#lgw')]);
    ok('지우기와 닫기가 있고, 지워도 입금 확인은 그대로라고 알림',await p.locator('#v [data-a=lgdel]').count()===1&&t.includes('지워도 입금 확인은 그대로예요.')&&t.endsWith('닫기'),t);ok('보는 화면이 옆으로 안 넘침',await ov()<=0,await ov());await shot('auto_line');
    await tap('#v [data-a=cancel]');ok('닫으면 장부로 돌아옴',(await tx('#v .hd'))==='장부|운영진만 봐요');await tap('#v [data-a=cancel]');

    // 3. 확인 취소와 되돌리기
    await openB();await bok('m7');A=await auto('b:b1');t=await toast();ok('확인을 취소하면 그 사람 몫만 빠짐',A.length===1&&A[0].amt===20000&&JSON.stringify(A[0].who)==='{"m8":20000}'&&t.endsWith('확인을 취소했어요.')&&(await data()).bills.b1.p.m7==='',[A,t]);
    await tap('#toast button');A=await auto('b:b1');ok('되돌리기를 누르면 다시 들어감',A.length===1&&A[0].amt===40000&&(await data()).bills.b1.p.m7==='ok',A);
    await bok('m7');await bok('m8');A=await auto('b:b1');D=await data();ok('모두 취소하면 줄이 없어지고 남은 돈도 처음으로',A.length===0&&Object.keys(D.ledger).length===N0&&bal(D)===B0&&(await tx('#v .lgc')).startsWith(`남은 돈 ${won(B0)}|`),[A,bal(D)]);

    // 4. 다른 날에 확인하면 줄이 따로 생기고, 취소하면 그 사람이 든 줄에서 빠진다
    await bok('m7');await p.clock.setFixedTime(new Date(NEXT+'T12:00:00+09:00'));await bok('m8');await bok('m9');A=await auto('b:b1');
    ok('날마다 한 줄',A.length===2&&A[0].d===TODAY&&A[0].amt===20000&&A[1].d===NEXT&&A[1].amt===40000&&JSON.stringify(Object.keys(A[1].who).sort())==='["m8","m9"]',A);
    await bok('m7');A=await auto('b:b1');ok('어제 확인한 사람을 취소하면 어제 줄이 없어짐',A.length===1&&A[0].d===NEXT&&A[0].amt===40000,A);
    await bok('m8');await bok('m9');await p.clock.setFixedTime(new Date(TODAY+'T12:00:00+09:00'));ok('다 취소하면 처음으로',(await auto('b:b1')).length===0&&bal(await data())===B0);

    // 5. 정기전 참가비: 일정 이름과 날짜로 적히고, 직접 적은 비슷한 줄이 있으면 겹치는지 봐 달라고 알림
    await nav('home');await p.evaluate(()=>scrollTo(0,0));await nav('game');await tap('#v [data-a=open][data-v=e1]');
    if(!await p.locator('#v details[data-pay=e1][open]').count())await tap('#v details[data-pay=e1] summary');
    await tap('#v details[data-pay=e1] [data-a=eok][data-v="e1|m3"]');A=await auto('e:e1');t=await toast();
    ok('참가비 확인: 일정 이름과 날짜로 한 줄',A.length===1&&A[0].t==='다음 정기전 참가비 1/5'&&A[0].amt===20000&&A[0].d===TODAY&&JSON.stringify(A[0].who)==='{"m3":20000}',A);
    ok('이 달에 직접 적은 참가비 줄이 있으면 겹치는지 봐 달라고 알림',t.endsWith("입금을 확인했어요. 장부에 직접 적은 '정기전 참가비'와 겹치는지 봐 주세요."),t);
    await tap('#v details[data-pay=e1] [data-a=eok][data-v="e1|m4"]');A=await auto('e:e1');ok('한 사람 더: 같은 줄 40,000원',A.length===1&&A[0].amt===40000,A);
    await tap('#v details[data-pay=e1] [data-a=eok][data-v="e1|m4"]');A=await auto('e:e1');ok('참가비 확인 취소: 20,000원으로',A.length===1&&A[0].amt===20000&&!('m4' in A[0].who),A);

    // 6. 직접 적을 때: 저절로 적힌 돈과 이름이 겹치면 한 번 더 묻는다
    await nav('bill');await tap('#v [data-a=ledger]');ok('금액이 다른 줄끼리는 겹침 안내가 없음',!await p.locator('#v .dup').count(),await all('#v .dup'));
    await tap('#v [data-a=lgnew][data-v=in]');ok('들어온 돈 적기: 저절로 적힌다는 안내와, 저절로 안 적히는 이름이 먼저',(await tx('#lgn'))==='입금 확인을 누른 회비와 참가비는 저절로 적혀요. 여기에는 그 밖에 들어온 돈만 적어 주세요.'&&(await all('#v .chips button')).join()==='이월금,후원,회비,참가비',[await all('#v .chips button')]);
    ok('적는 화면이 옆으로 안 넘침',await ov()<=0,await ov());await shot('new_in');
    await tap('#v [data-a=lgt][data-v="참가비"]');await p.fill('#f-amt','20000');const n1=Object.keys((await data()).ledger).length;await tap('#v [data-a=lgsave]');t=await toast();
    ok('겹치는 이름이면 저장하지 않고 한 번 더 물음',Object.keys((await data()).ledger).length===n1&&t==="입금 확인으로 '다음 정기전 참가비 1/5' 20,000원이 이미 적혀 있어요. 다른 돈이면 한 번 더 눌러 주세요."&&(await tx('#v [data-a=lgsave]'))==='한 번 더 누르면 저장돼요',[t,await tx('#v [data-a=lgsave]')]);
    await tap('#v [data-a=lgsave]');D=await data();ok('한 번 더 누르면 저장됨',Object.keys(D.ledger).length===n1+1&&Object.values(D.ledger).some(x=>x.t==='참가비'&&!x.src&&x.amt===20000)&&(await tx('#v .hd'))==='장부|운영진만 봐요');
    t=await p.locator('#v .dup').count()?await tx('#v .dup'):'';ok('이름이 겹치고 금액이 같으면 장부에 안내가 나옴',t==="직접 적은 '참가비'와 저절로 적힌 '다음 정기전 참가비 1/5'가 같은 돈이면 하나를 지워 주세요."&&await p.locator('#v .dup').count()===1,t);ok('안내가 있어도 옆으로 안 넘침',await ov()<=0,await ov());await shot('dup');
    await tap('#v [data-a=lgnew][data-v=out]');ok('나간 돈 적기에는 안내가 없음',!await p.locator('#lgn').count());await tap('#v [data-a=cancel]');
    await tap('#v [data-a=lgnew][data-v=in]');await tap('#v [data-a=lgt][data-v="후원"]');await p.fill('#f-amt','50000');await tap('#v [data-a=lgsave]');ok('겹치지 않는 이름은 바로 저장',Object.values((await data()).ledger).some(x=>x.t==='후원'&&x.amt===50000)&&(await toast()).includes('장부에 적었어요.'),await toast());

    // 7. 자동 줄 지우기: 장부에서만 지워지고 입금 확인은 그대로, 그 뒤에 취소해도 탈이 없다
    await p.locator('#v [data-a=lgedit]',{hasText:'다음 정기전 참가비'}).click();await p.waitForTimeout(320);await tap('#v [data-a=lgdel]');ok('지우기는 확인 창으로 묻고, 입금 확인은 남는다고 알림',(await tx('#sure .k')).includes('1명의 입금 확인')&&(await auto('e:e1')).length===1);
    await tap('#sure .yn button:last-child');D=await data();ok('지워지고 장부로 돌아옴, 입금 확인은 그대로',(await auto('e:e1')).length===0&&D.events.e1.pay.m3==='ok'&&(await tx('#v .hd'))==='장부|운영진만 봐요'&&!await p.locator('#v .dup').count(),[D.events.e1.pay]);
    await tap('#v [data-a=cancel]');await nav('game');if(!await p.locator('#v details[data-pay=e1]').count())await tap('#v [data-a=open][data-v=e1]');if(!await p.locator('#v details[data-pay=e1][open]').count())await tap('#v details[data-pay=e1] summary');
    const b7=bal(await data());await tap('#v details[data-pay=e1] [data-a=eok][data-v="e1|m3"]');D=await data();ok('줄을 지운 뒤 확인을 취소해도 장부는 그대로',(D.events.e1.pay.m3||'')===''&&bal(D)===b7&&(await auto('e:e1')).length===0,[D.events.e1.pay,bal(D),b7]);

    // 8. 회원이 송금 완료를 눌러도 장부에는 안 적힌다. 회원에게는 장부가 안 보인다
    await me('m9');await nav('bill');const n8=Object.keys((await data()).ledger).length;if(await p.locator('#v [data-a=sent]').count()){await tap('#v [data-a=sent]');ok('회원의 송금 완료는 장부에 안 적힘',Object.keys((await data()).ledger).length===n8&&(await data()).bills.b1.p.m9==='sent')}else ok('회원 화면에 송금 완료 버튼이 있음',false,await tx('#v'));
    ok('회원에게는 장부가 안 보임',!await p.locator('#v [data-a=ledger]').count()&&!(await tx('#v')).includes('장부'));
    await c.close()}
  await b.close();s.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0)})();
