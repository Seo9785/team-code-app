// 초대 링크로 들어온 사람만 가입되는지 점검한다: 링크 없이 온 사람, 기한이 지난 링크, 막은 링크, 링크 붙여넣기, 운영진의 링크 보내기와 모두 막기, 설치 안내 화면.
// 사용: bash db/local_run.sh <postgrest> "node tests/invite.js"
const{start,sql,ok,bad,srv,INV,UNTIL,PORT}=require('./e2e_base.js'),{devices}=require('playwright');
const fill=async(p,o)=>{for(const[k,v]of Object.entries(o))await p.fill(`[name=${k}]`,v);await p.selectOption('[name=w]','0')},who=n=>sql(`select coalesce((select status||'/'||(uid is not null) from public.members where n='${n}'),'none')`);
const tok=p=>p.evaluate(()=>localStorage.getItem('tc-join')),{defaultBrowserType:_,...IPH}=devices['iPhone 15'],{defaultBrowserType:__,...GAL}=devices['Galaxy S9+'];
(async()=>{const{br,open}=await start(),T0=INV();ok('초대 값은 32자',/^[0-9a-f]{32}$/.test(T0));

  // 1. 초대 링크 없이 온 사람은 가입 화면 대신 안내를 본다. 로그인은 그대로 된다
  const N=await open({bare:true});ok('링크 없이 와도 첫 화면은 그대로',await N.locator('#fst [data-go=up]').count()===1);await N.click('[data-go=up]');await N.waitForSelector('#inv');
  ok('링크 없이 가입을 누르면 초대 링크 안내',(await N.tx()).includes('초대 링크가 필요해요')&&!await N.locator('[name=phone]').count(),await N.tx());await N.shot('inv_need');
  ok('옆으로 넘침 없음',await N.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0);
  await N.fill('[name=link]','안녕하세요');await N.click('form .go');await N.waitForFunction(()=>document.getElementById('er').textContent);ok('링크가 아닌 글은 안내',(await N.locator('#er').innerText()).includes('초대 링크가 아니에요'));
  await N.fill('[name=link]',`http://localhost:${PORT}/start/?j=${'f'.repeat(32)}`);await N.click('form .go');await N.waitForFunction(()=>document.getElementById('er').textContent.includes('더 이상'));ok('틀린 링크는 쓸 수 없다고 안내',!await tok(N));
  await N.fill('[name=link]',`[Team CODE] 클럽 앱 초대\n이 링크로 들어와서 가입해 주세요.\nhttp://localhost:${PORT}/start/?j=${T0}`);await N.click('form .go');await N.waitForSelector('[name=phone]');ok('맞는 링크를 붙여 넣으면 가입 화면',await tok(N)===T0);
  await fill(N,{name:'붙여넣기',pin:'482913',phone:'01000001111',birth:'19900101'});await N.click('form .go');await N.waitForSelector('nav button[aria-current]');ok('붙여 넣은 링크로 가입',who('붙여넣기')==='ok/true');
  {const L=await open({bare:true});await L.click('[data-go=in]');await L.fill('[name=name]','운영');await L.fill('[name=pin]','111111');await L.click('form .go');await L.waitForSelector('nav button[aria-current]');ok('이미 가입한 회원은 링크 없이 로그인',true);await L.context().close()}

  // 2. 초대 링크로 온 사람은 전처럼 가입한다. 주소에서 초대 값은 지운다
  const J=await open();ok('초대 값을 폰에 적고 주소에서는 지움',await tok(J)===T0&&!J.url().includes('j='),J.url());await J.click('[data-go=up]');await J.waitForSelector('[name=phone]');
  await fill(J,{name:'초대손님',pin:'482913',phone:'01000002222',birth:'19910202'});await J.click('form .go');await J.waitForSelector('nav button[aria-current]');ok('초대 링크로 가입하면 바로 들어감',who('초대손님')==='ok/true');
  await J.addLocatorHandler(J.locator('#guide'),()=>J.click('[data-u=skip]'));await J.tab('club');ok('회원에게는 초대 링크 카드가 없음',!await J.locator('#minv').count());
  {const H=await (async()=>{const c=await br.newContext(),p=await c.newPage();await p.goto(`http://localhost:${PORT}/#join=${T0}`);await p.waitForSelector('form,#fst');return p})();ok('# 뒤에 붙은 초대 값도 받음',await tok(H)===T0&&!H.url().includes('join='),H.url());await H.context().close()}

  // 3. 운영진: 초대 링크 보내기, 새로 만들기
  const A=await open({bare:true,ctx:{permissions:['clipboard-read','clipboard-write']}});await A.click('[data-go=in]');await A.fill('[name=name]','운영');await A.fill('[name=pin]','111111');await A.click('form .go');await A.waitForSelector('nav button[aria-current]');await A.addLocatorHandler(A.locator('#guide'),()=>A.click('[data-u=skip]'));
  await A.tab('club');const C=A.locator('#minv');ok('운영진 메뉴에 회원 초대 링크와 7일 기한 안내',(await C.innerText()).includes('이 링크로 들어온 사람만 가입할 수 있어요')&&(await C.innerText()).includes('보낸 날부터 7일 동안')&&(await C.innerText()).includes('저절로 막혀요'),await A.tx());await C.scrollIntoViewIfNeeded();await A.shot('inv_op');
  const clip=()=>A.evaluate(()=>navigator.clipboard.readText());await A.ck('minvite');await A.waitForTimeout(400);
  const day=new Date(UNTIL()-1).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric'}),toast=()=>A.locator('#toast').innerText();
  ok('초대 링크를 복사하고 언제까지 쓸 수 있는지 알림',await clip()===`http://localhost:${PORT}/start/?j=${T0}`&&(await toast()).includes('초대 링크를 복사했어요')&&(await toast()).includes(day+'까지 쓸 수 있어요')&&/^\d+월 \d+일$/.test(day),[await clip(),await toast(),day]);
  ok('막히는 날은 오늘부터 7일 뒤',Math.round((UNTIL()-864e5-new Date(new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Seoul'})+'T00:00:00+09:00'))/864e5)===7);
  await A.ck('mreinvite');ok('모두 막기는 한 번 더 물음',(await A.locator('[data-a=mreinvite]').innerText()).includes('한 번 더')&&INV()===T0);await A.ck('mreinvite');await A.waitForTimeout(500);const T1=INV();
  ok('보낸 링크를 모두 막음',T1!==T0&&/^[0-9a-f]{32}$/.test(T1)&&(await toast()).includes('모두 막았어요')&&await clip()===`http://localhost:${PORT}/start/?j=${T0}`,[T1,await clip(),await toast()]);
  await A.ck('minvite');await A.waitForTimeout(400);ok('막은 뒤 보내기를 누르면 새 링크',await clip()===`http://localhost:${PORT}/start/?j=${T1}`,await clip());
  {const b=await A.locator('[data-a=minvite]').boundingBox();ok('버튼이 누르기 충분한 크기',b.height>=44,b)}ok('운영진 화면 옆으로 넘침 없음',await A.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0);

  // 4. 막은 링크나 기한이 지난 링크로 온 사람은 가입할 수 없다. 이미 가입한 회원은 그대로 쓴다
  const O=await open({j:T0});await O.click('[data-go=up]');await O.waitForSelector('#inv');ok('막은 링크는 다 적기 전에 알림',(await O.locator('#er').innerText()).includes('더 이상 쓸 수 없어요')&&!await tok(O)&&!await O.locator('[name=phone]').count(),await O.tx());await O.shot('inv_old');
  {const sec=Math.floor(Date.now()/1000)*1000,X=await open({j:INV(sec-60000)});await X.click('[data-go=up]');await X.waitForSelector('#inv');ok('기한이 지난 링크는 가입 화면 대신 안내',(await X.locator('#er').innerText()).includes('기한이 지났거나 막혀서 더 이상 쓸 수 없어요')&&!await tok(X)&&!await X.locator('[name=phone]').count(),await X.tx());await X.context().close();
    const Y=await open({j:INV(sec+3600000)});await Y.click('[data-go=up]');await Y.waitForSelector('[name=phone]');await Y.waitForTimeout(400);ok('기한이 남은 링크는 가입 화면',await Y.locator('[name=phone]').count()===1&&!await Y.locator('#inv').count());await Y.context().close()}
  await J.reload();await J.waitForSelector('[data-a=logout]');ok('링크를 모두 막아도 가입한 회원은 그대로',(await J.tx()).includes('초대손님'));
  // 가입 화면을 열어 둔 사이 링크가 바뀌면, 가입을 누를 때 알린다
  const Q=await open();await Q.click('[data-go=up]');await Q.waitForSelector('[name=phone]');await Q.waitForTimeout(300);await fill(Q,{name:'늦은손님',pin:'482913',phone:'01000003333',birth:'19920303'});
  await A.ck('mreinvite');await A.ck('mreinvite');await A.waitForTimeout(500);const T2=INV();ok('한 번 더 모두 막음',T2!==T1);
  await Q.click('form .go');await Q.waitForSelector('#inv');ok('적는 사이 링크가 막히면 가입되지 않고 안내',who('늦은손님')==='none'&&(await Q.locator('#er').innerText()).includes('더 이상 쓸 수 없어요'),[who('늦은손님'),await Q.tx()]);
  ok('가입 수는 그대로',sql("select count(*) from public.members where n in ('붙여넣기','초대손님','늦은손님')")==='2');

  // 5. 비밀번호를 지운 회원은 초대 링크로 다시 가입한다
  await A.sync();await A.ck('list');await A.ck('medit',sql("select id from public.members where n='초대손님'"));
  if(await A.locator('[data-a=mreset]').count()){await A.ck('mreset');await A.ck('mreset');await A.waitForTimeout(600);ok('비밀번호를 지우면 로그인이 지워짐',who('초대손님')==='ok/false',who('초대손님'));ok('비밀번호를 지우면 초대 링크를 보내라고 알림',(await A.locator('#toast').innerText()).includes('초대 링크를 보내 주세요'),await A.locator('#toast').innerText());
    const B2=await open({j:T2});await B2.click('[data-go=up]');await B2.waitForSelector('[name=phone]');await fill(B2,{name:'초대손님',pin:'135790',phone:'01000002222',birth:'19910202'});await B2.click('form .go');await B2.waitForSelector('#wt,nav button[aria-current]');ok('새 링크로 같은 이름 다시 가입',who('초대손님').endsWith('/true'),who('초대손님'));/* 시험용 서버는 명단에 있던 이름을 늘 확인 대기로 둔다 */await B2.context().close()}
  else ok('회원 고치기에서 비밀번호 지우기 버튼을 찾음',false,await A.tx());

  // 6. 설치 안내 화면 (카톡으로 보내는 주소)
  const S0=await open({path:'start/',bare:true});await S0.waitForSelector('#slot .card');ok('링크 없이 온 설치 안내에는 초대 링크가 필요하다고 적음',(await S0.locator('#needinv').innerText()).includes('처음 가입은 초대 링크로 해요')&&!await tok(S0));await S0.shot('inv_start0');
  const S1=await open({path:'start/',j:T2,ctx:GAL});await S1.waitForSelector('#inst');ok('초대 링크로 온 설치 안내(갤럭시)는 전처럼 설치부터',!await S1.locator('#needinv').count()&&(await S1.locator('#inst').innerText()).includes('먼저 폰에 앱을 깔아 주세요')&&await tok(S1)===T2&&S1.url().includes('j='+T2),[await S1.locator('#inst').innerText(),S1.url()]);
  ok('깔고 나서 할 일에 초대 링크 안내',(await S1.locator('#s1').innerText()).includes('초대 링크로 들어왔으면'));
  await S1.goto(`http://localhost:${PORT}/`);await S1.waitForSelector('#fst');await S1.click('[data-go=up]');await S1.waitForSelector('[name=phone]');ok('같은 브라우저로 연 앱은 초대 값을 이어받음 (안드로이드에서 깐 앱)',await tok(S1)===T2);
  const S2=await open({path:'start/',j:T2,ctx:IPH});await S2.waitForSelector('#inst');const it=await S2.locator('#inst').innerText();
  ok('아이폰은 가입부터 하라고 안내',it.includes('아이폰은 먼저 가입해 주세요')&&await S2.locator('#inst a.go').getAttribute('href')==='./'&&(await S2.locator('#s1').innerText()).includes('가입하고 나서 앱 깔기'),it);await S2.shot('inv_start_iphone');
  ok('가입하러 가기 버튼이 잘 보임',await S2.locator('#inst a.go').evaluate(o=>getComputedStyle(o).backgroundColor)==='rgb(196, 38, 31)');ok('아이폰 안내 옆으로 넘침 없음',await S2.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0);
  await S2.click('#inst a.go');await S2.waitForSelector('#fst');ok('아이폰 가입 화면 위에도 같은 안내',(await S2.locator('#inst').innerText()).includes('아이폰은 먼저 가입해 주세요')&&!await S2.locator('#inst [data-pwa]').count());if(process.env.SHOT){await S2.waitForTimeout(2600);await S2.shot('inv_iphone_gate')}
  await S2.click('[data-go=up]');await S2.waitForSelector('[name=phone]');await fill(S2,{name:'아이폰',pin:'482913',phone:'01000004444',birth:'19930404'});await S2.click('form .go');await S2.waitForSelector('nav button[aria-current]');await S2.waitForTimeout(400);
  if(await S2.locator('#guide').count())await S2.click('[data-u=skip]');ok('아이폰 브라우저에서 가입하면 홈에 설치 안내',who('아이폰')==='ok/true'&&(await S2.locator('#inst').innerText()).includes('앱 설치하기'),await S2.tx());
  await S2.click('[data-pwa=add]');ok('아이폰 설치 그림 안내는 깐 앱에서 로그인하라고 적음',(await S2.locator('dialog.ins').innerText()).includes('로그인하면 끝이에요'),await S2.locator('dialog.ins').innerText());
  // 아이폰 홈 화면에 깐 앱은 저장 공간이 따로다: 초대 값 없이 열려도 로그인은 된다
  {const H=await open({bare:true,ctx:IPH});await H.click('[data-go=in]');await H.fill('[name=name]','아이폰');await H.fill('[name=pin]','482913');await H.click('form .go');await H.waitForSelector('nav button[aria-current]');ok('깐 앱(값 없음)에서는 같은 이름과 비밀번호로 로그인',true);await H.context().close()}
  // 카톡 안에서 연 화면: 인터넷 앱으로 넘길 주소에 초대 값이 그대로 있다
  const K=await open({path:'start/',j:T2,ctx:{...GAL,userAgent:GAL.userAgent+' KAKAOTALK 11'}});await K.waitForSelector('[data-pwa=out]');ok('카톡에서 인터넷 앱으로 넘길 주소에 초대 값',await K.evaluate(()=>window.outUrl())===`http://localhost:${PORT}/start/?j=${T2}`,await K.evaluate(()=>window.outUrl()));
  await K.goto(`http://localhost:${PORT}/?j=${T2}#x`);await K.waitForSelector('form,#fst');ok('카톡 안의 앱 화면에서도 넘길 주소에 초대 값',await K.evaluate(()=>window.outUrl())===`http://localhost:${PORT}/?j=${T2}`&&await K.locator('[data-pwa=out]').count()===1,await K.evaluate(()=>window.outUrl()));
  for(const p of[N,J,A,O,Q,S0,S1,S2,K])ok('화면 오류 없음',!p.er.length,p.er);
  await br.close();srv.close();console.log(bad()?`실패 ${bad()}`:'모두 통과');process.exit(bad()?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
