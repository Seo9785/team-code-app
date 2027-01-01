// 2026-12-27에 더한 기능 점검: 승급 계산, 게임별 평균, 에버보다 잘 친 사람, 팀 배정 글 복사, 지도에서 볼링장 찾기, 새로 생긴 기능 안내, 대회 나갈래요.
// 화면에 적힌 숫자는 미리보기 저장소의 점수로 따로 셈해서 견준다. 사용: node tests/more.js [그림 폴더]
const{chromium}=require('playwright'),fs=require('fs'),O=process.argv[2];let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g).slice(0,600))};
const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname+'/preview.html'))}).listen(8186);
const NEWS='2027-01-01.4',K='teamcode-preview-12';
const open=async(b,w,h,at,o={})=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:O?2:1,hasTouch:true,isMobile:true,timezoneId:'Asia/Seoul',permissions:['clipboard-read','clipboard-write']}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
  await p.clock.setFixedTime(new Date(at+'+09:00'));await p.addInitScript(([news,fresh,NEWS])=>{for(let i=1;i<13;i++){if('m'+i!==fresh)localStorage.setItem('tc-guide-m'+i,'1');if(!news&&!localStorage.getItem('tc-news-set'))localStorage.setItem('tc-news-m'+i,NEWS)}localStorage.setItem('tc-news-set','1')},[!!o.news,o.fresh||'',NEWS]);
  await p.goto('http://localhost:8186/');await p.waitForSelector('#splash',{state:'detached'});
  p.tap=async x=>{await p.click(x);await p.waitForTimeout(300)};p.me=async m=>{await p.selectOption('#who',m);await p.waitForTimeout(300)};p.tx=x=>p.evaluate(x=>[...document.querySelectorAll(x)].map(o=>o.innerText.replace(/\n+/g,'|')),x);
  p.ov=()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);p.top=async()=>{await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(80)};p.shot=async n=>{if(O){await p.waitForTimeout(450);await p.screenshot({path:`${O}/more_${w}_${n}.png`,fullPage:true})}};
  p.box=x=>p.evaluate(x=>[...document.querySelectorAll(x)].map(o=>{const r=o.getBoundingClientRect();return[Math.round(r.width),Math.round(r.height)]}),x);
  p.data=async()=>JSON.parse(await p.evaluate(K=>localStorage.getItem(K),K));return p};
// 화면과 따로 하는 셈
const good=v=>v!==''&&v!=null&&+v>=0&&+v<=300,inEv=e=>e.kind==='정기전'||e.kind==='벙'&&e.ever==='ok',r1=v=>Math.round(v*10)/10,f1=v=>v.toFixed(1);
const games=(e,id)=>{const p=e.players?.[id];if(!p||p.guest)return[];return Array.from({length:e.games},(_,g)=>p.s?.['g'+g]).map((x,g)=>[g,x]).filter(x=>good(x[1])).map(([g,x])=>[g,+x])};
const tot=(D,id,before)=>{let sum=0,c=0;for(const e of Object.values(D.events)){if(!e.players||!inEv(e)||before&&!(e.date<before))continue;for(const[,x]of games(e,id)){sum+=x;c++}}return{sum,c}};
(async()=>{const b=await chromium.launch();
  for(const[w,h]of[[390,844],[320,568]]){console.log(`--- ${w}x${h} 운영진, 2026-12-26`);
    const p=await open(b,w,h,'2026-12-26T10:00:00',{news:1,fresh:'m7'});
    // 새로 생긴 기능
    {ok('처음에는 한 줄이라 참석하기를 안 가림',/^새로 생긴 기능 2가지\|보기$/.test((await p.tx('.news'))[0]||'')&&await p.evaluate(()=>{const n=document.querySelector('.news').getBoundingClientRect();return n.height<=64&&[...document.querySelectorAll('#sw button')].every(b=>{const r=b.getBoundingClientRect();return!r.height||r.bottom<=n.top||r.top>=n.bottom})}),await p.tx('.news'));await p.tap('.nwb');await p.waitForTimeout(400);const t=(await p.tx('.news'))[0]||'',y=await p.evaluate(()=>[document.querySelector('#sw').getBoundingClientRect().bottom,document.querySelector('.news').getBoundingClientRect().top]);
      ok('홈에 새로 생긴 기능 안내: 새 판은 설명까지, 앞 판은 이름만',/^새로 생긴 기능\|내 투구\|[^|]+\|(도감과 잇기\|[^|]+\|)?앞서/.test(t)&&t.includes('|앞서 생긴 것: 레이아웃 시뮬레이터, 마이볼백, 볼도감, 올커버 버튼, 게임 설명, 벙 참석하기, 내 기록 카드, 내 공, 대회 전날 알림, 장부와 한 번에 안내, 초대 QR, 같이하는 게임, 프레임 적기, 라인 노트, 승급 계산과 게임별 평균, 대회 나갈래요|')&&!t.includes('던질 때마다')&&/\|확인했어요$/.test(t),t);ok('열면 바로 보이는 자리에 뜸',await p.evaluate(()=>{const r=document.querySelector('.news').getBoundingClientRect(),n=document.querySelector('nav').getBoundingClientRect();return r.top>=0&&r.bottom<=n.top}),y);
      const bx=(await p.box('.news button'))[0];ok('확인 버튼이 누르기 충분한 크기',bx[0]>=44&&bx[1]>=44,bx);ok('홈 옆으로 넘침 없음',await p.ov()<=0);await p.shot('news');
      await p.tap('.news button');ok('확인하면 사라짐',!(await p.locator('.news').count())&&await p.evaluate(()=>localStorage.getItem('tc-news-m1'))===NEWS);
      await p.reload();await p.waitForSelector('#splash',{state:'detached'});ok('다시 열어도 안 나옴',!(await p.locator('.news').count()));
      await p.me('m2');ok('다른 회원은 자기 폰에서 따로 확인',await p.locator('.news').count()===1);
      await p.me('m7');await p.waitForTimeout(400);ok('처음 온 회원은 사용 설명이 먼저라 안내를 건너뜀',!(await p.locator('.news').count())&&await p.evaluate(()=>localStorage.getItem('tc-news-m7'))===NEWS,await p.evaluate(()=>localStorage.getItem('tc-news-m7')));
      await p.keyboard.press('Escape');await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('dialog[open]')?.close());await p.me('m1')}
    // 저장소 내용을 읽으려고 한 번 적게 한다 (대회 표시를 켰다 끔)
    await p.tap('nav button[data-v=game]');await p.tap('[data-a=meets]');await p.locator('main .mt [data-a=mgo]').first().click();await p.waitForTimeout(300);await p.locator('main .mt [data-a=mgo]').first().click();await p.waitForTimeout(300);await p.top();await p.tap('[data-a=cancel]');
    const D=await p.data(),N=Object.values(D.events).filter(e=>e.kind==='정기전'&&e.date>='2026-12-26').sort((x,y)=>x.date.localeCompare(y.date))[0],n=+N?.games||+N?.plan?.games||4;
    // 승급 계산
    let up=0,down=0,far=0;
    for(const m of['m1','m2','m3','m5','m8']){await p.me(m);await p.tap('nav button[data-v=rank]');await p.waitForTimeout(m==='m1'?1100:0);const t=(await p.tx('.upc'))[0]||'',rng=(await p.tx('.tc .man .soft'))[0]||'',{sum,c}=tot(D,m),at=P=>r1((sum+P)/(c+n));
      const lim=rng.match(/^에버 ([\d.]+)부터 ([\d.]+)까지$/),lo=lim&&+lim[1],hi=lim&&r1(+lim[2]+.1),ever=+(await p.tx('.tc .big'))[0].replace(/[^\d.]/g,'');
      ok(`${m} 승급 계산 카드와 에버 (${f1(r1(sum/c))})`,/^승급 계산\|/.test(t)&&lim&&ever===r1(sum/c),[t,rng,ever,sum,c]);
      const a=t.match(/다음 정기전 (\d)게임 합계가 (\d+)점\(평균 ([\d.]+)\) 이상이면 (.+?)(으로|로) 올라가요\./),z=t.match(/합계가 (\d+)점\(평균 ([\d.]+)\) 이하면 (.+?)(으로|로) 내려가요\./),g=t.match(/평균 (\d+)점으로 (\d+)게임을 치면 (.+?)(으로|로) 올라가요\./);
      if(a){up++;const P=+a[2];ok(`${m} 올라가는 합계 ${P}점이 꼭 맞는 가장 낮은 점수`,+a[1]===n&&at(P)>=hi&&at(P-1)<hi&&a[3]===f1(Math.ceil(P/n*10)/10)&&P/n<=sum/c+40.05,[P,at(P),at(P-1),hi,a[3]])}
      if(g){far++;const pc=+g[1],G=+g[2],av=k=>r1((sum+pc*k)/(c+k));ok(`${m} 멀면 평균 ${pc}점으로 ${G}게임`,!a&&pc===Math.min(300,Math.ceil(hi)+10)&&av(G)>=hi&&av(G-1)<hi,[pc,G,av(G),av(G-1),hi])}
      ok(`${m} 올라가는 길은 한 가지만`,!!a!==!!g,t);
      if(z){down++;const P=+z[1];ok(`${m} 내려가는 합계 ${P}점이 꼭 맞는 가장 높은 점수`,at(P)<lo&&at(P+1)>=lo&&z[2]===f1(Math.floor(P/n*10)/10),[P,at(P),at(P+1),lo,z[2]])}
      ok(`${m} 조사`,[a,z,g].filter(Boolean).every(x=>(/3$|[넘언]$/.test(x.at(-2))?'으로':'로')===x.at(-1)),t)}
    ok('올라가는 합계, 먼 길, 내려가는 합계를 모두 봄',up>=3&&far>=1&&down>=3,[up,far,down]);await p.shot('me');
    ok('기록 화면 옆으로 넘침 없음',await p.ov()<=0);
    // 게임별 평균
    for(const m of['m1','m2','m8']){await p.me(m);await p.tap('nav button[data-v=rank]');const E=Object.values(D.events).filter(e=>e.players&&inEv(e)&&games(e,m).length),G=[];for(const e of E)for(const[g,x]of games(e,m))(G[g]??=[]).push(x);
      const A=G.map((v,g)=>({g,a:v.reduce((p,q)=>p+q,0)/v.length})),hiG=A.reduce((p,q)=>q.a>p.a?q:p),loG=A.reduce((p,q)=>q.a<p.a?q:p),all=E.flatMap(e=>games(e,m).map(x=>x[1])),mean=all.reduce((p,q)=>p+q,0)/all.length,sd=Math.sqrt(all.reduce((p,q)=>p+(q-mean)**2,0)/all.length),d=Math.round(hiG.a)-Math.round(loG.a);
      const cells=await p.tx('.gav>div'),top=await p.tx('.gav>.top'),say=(await p.tx('.gav+.soft'))[0]||'';
      ok(`${m} 게임별 평균 ${A.map(x=>Math.round(x.a)).join(' ')}`,cells.join(',')===A.map(x=>`${x.g+1}게임|${Math.round(x.a)}`).join(',')&&(d>=5?top.join()===`${hiG.g+1}게임|${Math.round(hiG.a)}`:!top.length),[cells,top]);
      ok(`${m} 강한 게임과 오르내림 글`,say.startsWith(d<5?'어느 게임이든 고르게 쳐요.':`${hiG.g+1}게임에 가장 강하고, ${loG.g+1}게임이 그보다 ${d}점 낮아요.`)&&say.includes(`보통 ${Math.round(sd)}점쯤 오르내려서 ${sd<15?'꾸준한 편이에요':sd<25?'보통이에요':'기복이 있는 편이에요'}.`),[say,sd])}
    {await p.me('m1');await p.tap('nav button[data-v=rank]');const bx=await p.evaluate(()=>{const o=document.querySelector('.gav'),r=o.getBoundingClientRect();return[...o.children].every(c=>{const q=c.getBoundingClientRect();return q.left>=r.left-1&&q.right<=r.right+1&&c.scrollWidth<=c.clientWidth+1})});ok('게임별 칸이 카드 안에 들어감',bx)}
    // 남의 기록에는 승급 계산이 없고 게임별 평균은 있음
    {await p.tap('[data-a=rv][data-v=rank]');const other=await p.locator('#v [data-a=who]:not([data-v=m1])').first().getAttribute('data-v');await p.tap(`#v [data-a=who][data-v=${other}]`);
      ok('다른 사람 기록에는 승급 계산이 없음',!(await p.locator('.upc').count())&&await p.locator('.tc').count()===1,await p.tx('.upc'));ok('다른 사람 기록에도 게임별 평균',await p.locator('.gav').count()===1)}
    // 에버보다 잘 친 사람
    {await p.me('m1');await p.tap('nav button[data-v=game]');const past=Object.entries(D.events).filter(([,e])=>e.kind==='정기전'&&e.date<'2026-12-26'&&e.players).sort((x,y)=>y[1].date.localeCompare(x[1].date));
      for(const[id,e]of past.slice(0,2)){await p.top();await p.tap(`#v [data-a=open][data-v=${id}]`);await p.tap('#tabs [data-v=result]');
        const W=Object.entries(e.players).filter(([i,q])=>!q.guest&&D.members[i]).map(([i])=>{const g=games(e,i),b=tot(D,i,e.date),was=b.c?b.sum/b.c:+D.members[i].a||0,now=g.length?g.reduce((p,q)=>p+q[1],0)/g.length:0;return{n:D.members[i].n,was,now,up:g.length&&was?(Math.round(now*10)-Math.round(was*10))/10:0}}).filter(x=>x.up>0).sort((x,y)=>y.up-x.up).slice(0,3);
        const rows=await p.tx('.bt .man'),hd=(await p.tx('main h2')).some(x=>x.startsWith('에버보다 잘 친 사람'));
        const exp=W.map(x=>`${x.n}|에버 ${f1(r1(x.was))}, 이날 평균 ${f1(r1(x.now))}|+${f1(x.up)}`);
        ok(`${e.title||e.date} 에버보다 잘 친 사람 ${W.length}명`,W.length?hd&&rows.length===W.length&&rows.every((r,i)=>r.replace(/\s*\|\s*/g,'|')===exp[i]||W.filter(x=>x.up===W[i].up).some(x=>r.startsWith(x.n+'|'))&&r.endsWith('+'+f1(W[i].up))):!hd&&!rows.length,[rows,exp]);
        if(id===past[0][0]){const y=await p.evaluate(()=>{const h=[...document.querySelectorAll('main h2')].find(o=>o.textContent.startsWith('에버보다')),b=document.querySelector('[data-a=rimg]');return[h.getBoundingClientRect().top,b.getBoundingClientRect().top]});ok('하이게임 아래, 공유 버튼 위',y[0]<y[1],y);ok('순위 화면 옆으로 넘침 없음',await p.ov()<=0);await p.shot('result')}
        await p.top();await p.tap('#bk')}}
    // 팀 배정 글 복사, 지도
    {const[id,e]=Object.entries(D.events).find(([,e])=>e===N);await p.top();await p.tap(`#v [data-a=open][data-v=${id}]`);
      const a=await p.evaluate(()=>{const o=document.querySelector('a.abtn');return o&&{h:o.href,t:o.target,r:o.rel,x:o.textContent,hh:Math.round(o.getBoundingClientRect().height),w:Math.round(o.getBoundingClientRect().width)}});
      ok('지도에서 볼링장 찾기',a&&a.h==='https://map.naver.com/p/search/'+encodeURIComponent(e.place)&&a.t==='_blank'&&/noopener/.test(a.r)&&a.x==='지도에서 볼링장 찾기'&&a.hh>=44&&a.w>=200,a);
      ok('팀 배정 글 복사 버튼 (운영진)',await p.locator('[data-a=tcopy]').count()===1&&(await p.box('[data-a=tcopy]'))[0][1]>=44);
      await p.tap('[data-a=tcopy]');const said=await p.locator('[data-a=tcopy]').innerText(),t=await p.evaluate(()=>navigator.clipboard.readText()),P=await p.evaluate(()=>[...document.querySelectorAll('.tb2 .mem b')].map(o=>o.textContent)),L=t.split('\n');
      ok('복사한 글 첫머리에 일정 이름과 날짜, 장소',L[0]===`${e.title||e.kind} 팀 배정`&&L[1].includes('2027년 1월 4일')&&L[1].includes(e.place),L.slice(0,3));
      const blocks=t.split('\n\n').filter(x=>/^\d게임\n/.test(x));ok('게임마다 팀과 레인, 참석자가 한 번씩',P.length>=4&&blocks.length===n&&blocks.every(x=>{const names=x.split('\n').slice(1).flatMap(l=>l.split(': ')[1].split(', '));return/^(\d)게임\nA팀 \(\d+번 레인\): /.test(x)&&names.length===P.length&&P.every(n=>names.filter(y=>y===n).length===1)}),[blocks.length,n,P.length,blocks[0]]);
      ok('점수판을 열기 전이면 바뀔 수 있다고 적음',t.endsWith('참석이 바뀌면 팀도 바뀔 수 있어요.'),L.at(-1));ok('버튼 글이 복사했어요로 바뀜',said==='복사했어요',said);
      await p.evaluate(()=>{navigator.clipboard.writeText=()=>Promise.reject(new Error('no'))});await p.tap('[data-a=tcopy]');const o=await p.evaluate(()=>{const o=document.querySelector('#out');return o&&!o.hidden&&o.value});ok('복사가 막힌 폰에서는 글 상자를 보여 줌',o===t,String(o).slice(0,80));
      ok('일정 화면 옆으로 넘침 없음',await p.ov()<=0);await p.shot('join');
      await p.me('m4');await p.waitForTimeout(200);ok('회원에게는 팀 배정 글 복사가 없고 지도는 있음',!(await p.locator('[data-a=tcopy]').count())&&await p.locator('a.abtn').count()===1);await p.me('m1');
      await p.top();await p.tap('#bk');const old=Object.entries(D.events).filter(([,e])=>e.date<'2026-12-26'&&e.place)[0];if(old){await p.tap(`#v [data-a=open][data-v=${old[0]}]`);await p.tap('#tabs [data-v=join]').catch(()=>{});ok('지난 일정에는 지도와 팀 배정 글 복사가 없음',!(await p.locator('a.abtn').count())&&!(await p.locator('[data-a=tcopy]').count()));await p.top();await p.tap('#bk')}}
    // 대회 나갈래요
    {await p.top();const e0=(await p.tx('[data-a=meets]'))[0];ok('일정 탭에 내가 나갈 대회 수',/\|내가 나갈 대회 1개\|보기$/.test(e0),e0);await p.tap('[data-a=meets]');
      const st=()=>p.evaluate(()=>[...document.querySelectorAll('main .mt')].map(o=>{const b=o.querySelector('[data-a=mgo]');return{t:o.querySelector('b').textContent,g:o.querySelector('.mg')?.textContent||'',b:b?b.textContent:'',on:!!b?.classList.contains('on'),pr:b?.getAttribute('aria-pressed')||'',al:b?.getAttribute('aria-label')||'',a:!!o.querySelector('a.go2')}}));
      let L=await st();ok('앞으로 열릴 대회 68개마다 나갈래요',L.length===68&&L.every(x=>x.b)&&L.filter(x=>x.on).length===1,[L.length,L.filter(x=>!x.b).length]);
      ok('예시: 두 대회에 나가는 회원이 보임',L.filter(x=>x.g).map(x=>x.g).join('/')==='나가는 회원 2명: 이도윤, 정민재/나가는 회원 3명: 박서준, 김하늘, 윤아름'&&L.find(x=>x.on).b==='나가요'&&L.find(x=>x.on).pr==='true',L.filter(x=>x.g));
      ok('안내 글: 신청이 되는 것은 아님',(await p.locator('#v').innerText()).includes('나갈래요를 누르면 같이 나가는 회원끼리 서로 보이고, 전날 저녁에 폰 알림으로 한 번 알려 드려요. 신청이 되는 것은 아니에요.'));
      {const q=await p.evaluate(()=>[...document.querySelectorAll('main .mt .ab>*')].map(o=>{const r=o.getBoundingClientRect();return[Math.round(r.width),Math.round(r.height),o.scrollWidth>o.clientWidth+1]}));ok('신청과 나갈래요가 누르기 충분하고 글이 안 잘림',q.length===68+64&&q.every(x=>x[0]>=44&&x[1]>=44&&!x[2]),q.filter(x=>x[0]<44||x[1]<44||x[2]).slice(0,4))}
      ok('대회 화면 옆으로 넘침 없음',await p.ov()<=0,await p.ov());
      const c0=(await p.tx('.mgc'))[0];ok('내가 나갈 대회 카드',/^내가 나갈 대회 1개\|다음은 1월 10일 \(일\) 맥스 드림 투어 선발전 \(안산 바나나\)\|모아 보기$/.test(c0),c0);
      await p.locator('main .mt [data-a=mgo]').first().click();await p.waitForTimeout(350);L=await st();const to=await p.locator('#toast').innerText();
      ok('누르면 나가요로 바뀌고 내 이름이 보임',L[0].on&&L[0].b==='나가요'&&L[0].pr==='true'&&L[0].g==='나가는 회원 1명: 김하늘'&&L[0].al===L[0].t+' 나가요, 누르면 표시를 지워요',L[0]);ok('신청은 따로라고 알림',to.includes('나갈 대회로 표시했어요. 신청은 신청 버튼으로 따로 해 주세요.'),to);
      ok('내가 나갈 대회 2개로',/^내가 나갈 대회 2개\|다음은 1월 3일 \(일\) 맥스 드림 투어 선발전 \(화성 마인드\)\|/.test((await p.tx('.mgc'))[0]),await p.tx('.mgc'));await p.shot('go');
      await p.tap('.mgc button');L=await st();ok('모아 보기: 내가 나갈 대회만',L.length===2&&L.every(x=>x.on)&&(await p.tx('.mgc button'))[0]==='전체 보기'&&!(await p.tx('main h2')).includes('지난 대회'),L.map(x=>x.t));
      await p.tap('.seg.k-h button:nth-child(2)');ok('모아 보기에서 주최를 고르면 그 주최 것만, 없으면 없다고',!(await st()).length&&(await p.locator('.empty').innerText())==='이 주최의 대회 중에는 나가기로 한 대회가 없어요.');await p.tap('.seg.k-h button:nth-child(6)');ok('MK를 고르면 두 대회',(await st()).length===2);await p.tap('.seg.k-h button:nth-child(1)');
      await p.locator('main .mt [data-a=mgo]').first().click();await p.waitForTimeout(350);L=await st();ok('모아 보기에서 지우면 목록에서 빠짐',L.length===1&&(await p.locator('#toast').innerText()).includes('나갈 대회 표시를 지웠어요.'),L.map(x=>x.t));
      await p.locator('main .mt [data-a=mgo]').first().click();await p.waitForTimeout(350);L=await st();ok('나갈 대회가 없어지면 전체 목록으로 돌아옴',L.length===68&&!(await p.locator('.mgc').count())&&L.filter(x=>x.on).length===0&&L.filter(x=>x.g).map(x=>x.g).join('/')==='나가는 회원 2명: 이도윤, 정민재/나가는 회원 2명: 박서준, 윤아름',[L.length,L.filter(x=>x.g)]);
      await p.me('m4');await p.tap('nav button[data-v=game]');await p.tap('[data-a=meets]');L=await st();ok('다른 회원에게도 같은 이름이 보이고 자기 표시는 없음',L.filter(x=>x.g).length===2&&!L.some(x=>x.on)&&!(await p.locator('.mgc').count()));await p.top();await p.tap('[data-a=cancel]');await p.me('m1')}
    await p.context().close()}
  // 날이 지나면: 홈 알림, 지난 대회
  {console.log('--- 360x780 운영진, 2027-01-05 (나갈 대회 닷새 전)');const p=await open(b,360,780,'2026-12-26T10:00:00');await p.tap('nav button[data-v=game]');await p.tap('[data-a=meets]');await p.locator('main .mt [data-a=mgo]').first().click();await p.waitForTimeout(300);
    ok('2026-12-26 홈에는 나갈 대회 알림이 없음 (8일 넘게 남음)',await(async()=>{await p.top();await p.tap('[data-a=cancel]');await p.tap('nav button[data-v=home]');return!(await p.locator('.gos').count())})());
    await p.clock.setFixedTime(new Date('2027-01-05T10:00:00+09:00'));await p.reload();await p.waitForSelector('#splash',{state:'detached'});
    const g=(await p.tx('.gos'))[0]||'';ok('일주일 안으로 다가오면 홈에 한 줄',/^나갈 대회 D-5\|1월 10일 \(일\) 맥스 드림 투어 선발전 \(안산 바나나\)\|같이 나가는 회원 2명\|보기$/.test(g),g);
    const y=await p.evaluate(()=>[(document.querySelector('#sw')||[...document.querySelectorAll('#v .card')].find(o=>o.textContent.includes('잡힌 일정이 없어요'))).getBoundingClientRect().bottom,document.querySelector('.gos').getBoundingClientRect().top]);ok('일정 카드(없으면 일정이 없다는 카드) 아래에 있음',y[0]>0&&y[1]>y[0],y);ok('홈 옆으로 넘침 없음',await p.ov()<=0);await p.shot('gos');
    await p.tap('.gos');const L=await p.evaluate(()=>[...document.querySelectorAll('main .mt')].map(o=>({t:o.querySelector('b').textContent,g:o.querySelector('.mg')?.textContent||'',b:!!o.querySelector('[data-a=mgo]')})));
    ok('누르면 내가 나갈 대회만 모아서 열림',L.length===1&&L[0].t==='맥스 드림 투어 선발전 (안산 바나나)'&&(await p.tx('.mgc button'))[0]==='전체 보기',L);
    await p.tap('.mgc button');const A=await p.evaluate(()=>[...document.querySelectorAll('main .mt')].map(o=>({t:o.querySelector('b').textContent,g:o.querySelector('.mg')?.textContent||'',b:!!o.querySelector('[data-a=mgo]'),a:!!o.querySelector('a')})));
    const old=A.filter(x=>!x.b);ok('지난 대회에는 나갈래요가 없고 나간 회원으로 적음',old.length===1&&old.every(x=>!x.a)&&old[0].g==='나간 회원 1명: 김하늘'&&A.filter(x=>x.b).length===67&&A.find(x=>x.t==='REV-X CUP').g==='나가는 회원 2명: 이도윤, 정민재',old);
    await p.clock.setFixedTime(new Date('2027-01-11T10:00:00+09:00'));await p.reload();await p.waitForSelector('#splash',{state:'detached'});ok('대회가 지나면 홈 알림이 사라짐',!(await p.locator('.gos').count()));await p.context().close()}
  await b.close();s.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0)})();
