// 운영진 메뉴의 초대 QR 점검 (미리보기 화면): 보기와 닫기, 화면에 뜬 QR과 QR 사진이 실제로 읽히는지, 좁은 폰, 다른 화면으로 가면 닫힘, 회원에게는 안 보임.
// 사용: node tests/qr_ui.js [그림 폴더]   진짜 초대 링크가 들어가는 흐름은 tests/invite.js 가 연습용 DB로 본다.
const{chromium}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path'),{has,read}=require('./qr_read.js'),O=process.argv[2];let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g).slice(0,600))};
const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname+'/preview.html'))}).listen(8187),T=fs.mkdtempSync(path.join(os.tmpdir(),'qrui-'));
const EX='Team CODE 초대 QR 예시예요. 진짜 앱에서는 가입 링크가 들어가요.';
const open=async(b,w,h,o={})=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:O?2:1,hasTouch:true,isMobile:true,timezoneId:'Asia/Seoul',acceptDownloads:true,reducedMotion:o.still?'reduce':'no-preference'}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
  await p.addInitScript(()=>{for(let i=1;i<13;i++){localStorage.setItem('tc-guide-m'+i,'1');localStorage.setItem('tc-news-m'+i,'2026-12-27b')}});
  await p.goto('http://localhost:8187/');await p.waitForSelector('#splash',{state:'detached'});
  p.tap=async x=>{await p.click(x);await p.waitForTimeout(o.still?250:700)};p.me=async m=>{await p.selectOption('#who',m);await p.waitForTimeout(300)};p.menu=async()=>{await p.click('nav [data-v=club], header [data-v=club]');await p.waitForTimeout(300)};
  p.ov=()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);p.shot=async n=>{if(O){await p.waitForTimeout(300);await p.screenshot({path:`${O}/qr_${w}_${n}.png`})}};return p};
(async()=>{const b=await chromium.launch();if(!has)console.log('zbarimg 가 없어 QR 읽기 점검은 건너뜀');
  for(const[w,h]of[[390,844],[360,740],[320,568]]){const p=await open(b,w,h),t=`${w}폭 `;
    await p.me('m3');await p.menu();ok(t+'회원에게는 초대 카드와 QR 버튼이 없음',!await p.locator('#minv').count()&&!await p.locator('[data-a=mqr]').count());
    await p.me('m1');await p.menu();const B=p.locator('[data-a=mqr]');
    ok(t+'운영진 초대 카드에 QR 보기 버튼',await B.innerText()==='초대 QR 보기'&&await B.getAttribute('aria-expanded')==='false'&&!await p.locator('#mqr').count());
    ok(t+'카드 글에 QR 안내',(await p.locator('#minv').innerText()).includes('옆에 있으면 초대 QR을 보여 주세요')&&(await p.locator('#minv').innerText()).includes('링크와 QR은 보낸 날부터 7일 동안'));
    {const bb=await B.boundingBox();ok(t+'QR 보기 버튼이 누르기 충분한 크기',bb.height>=44&&bb.width>=200,bb)}
    await p.tap('[data-a=mqr]');const Q=p.locator('#mqr .qr');
    ok(t+'누르면 QR이 뜨고 버튼은 닫기로 바뀜',await Q.count()===1&&await B.innerText()==='초대 QR 닫기'&&await B.getAttribute('aria-expanded')==='true');
    ok(t+'읽어 주는 이름이 있음',await Q.getAttribute('role')==='img'&&await Q.getAttribute('aria-label')==='회원 초대 QR');
    const g=await p.evaluate(()=>{const r=document.querySelector('#mqr .qr').getBoundingClientRect(),c=document.querySelector('#minv').getBoundingClientRect(),n=document.querySelector('nav').getBoundingClientRect(),k=document.querySelector('[data-a=mqrimg]').getBoundingClientRect();return{w:r.width,h:r.height,in:r.left>=c.left&&r.right<=c.right,top:r.top,bottom:r.bottom,nav:n.top,head:document.querySelector('header').getBoundingClientRect().bottom,vh:innerHeight,kb:k.bottom,kh:k.height,vb:document.querySelector('#mqr .qr').getAttribute('viewBox')}});
    ok(t+'QR은 반듯한 네모이고 충분히 큼',Math.abs(g.w-g.h)<1&&g.w>=220&&g.in,g);ok(t+'QR이 화면 안에 다 보임 (위 머리띠와 아래 메뉴에 안 가림)',g.top>=g.head&&g.bottom<=g.nav,g);
    ok(t+'한 칸이 4px 이상',g.w/+g.vb.split(' ')[2]>=4,g);ok(t+'QR 사진 보내기 버튼 크기',g.kh>=44,g);ok(t+'옆으로 넘침 없음',await p.ov()<=0,await p.ov());
    ok(t+'둘레는 흰 바탕',await Q.evaluate(o=>o.querySelector('path').getAttribute('fill')==='#fff'&&getComputedStyle(o.querySelectorAll('path')[1]).fill==='rgb(0, 0, 0)'));
    ok(t+'안내 글',(await p.locator('#mqr .soft').innerText()).includes('폰 카메라로 비추면 가입 안내가 열려요')&&(await p.locator('#mqr .soft').innerText()).includes('예시 QR이에요'),await p.locator('#mqr').innerText());
    await p.shot('open');
    if(has){const f=path.join(T,`s${w}.png`);await Q.screenshot({path:f});ok(t+'화면에 뜬 QR을 다른 프로그램이 읽음',read(f)===EX,read(f));const f2=path.join(T,`p${w}.png`);await p.screenshot({path:f2});ok(t+'폰 화면 전체를 찍은 사진에서도 읽힘',read(f2)===EX,read(f2))}
    // QR 사진: 공유가 안 되는 기기에서는 내려받는다
    {const[d]=await Promise.all([p.waitForEvent('download'),p.click('[data-a=mqrimg]')]),f=path.join(T,`d${w}.png`);await d.saveAs(f);const z=fs.readFileSync(f);
      ok(t+'QR 사진 파일',d.suggestedFilename()==='TeamCODE_invite_QR.png'&&z.readUInt32BE(16)===1080&&z.readUInt32BE(20)>1100&&z.slice(1,4).toString()==='PNG',[d.suggestedFilename(),z.readUInt32BE(16),z.readUInt32BE(20)]);
      if(has)ok(t+'QR 사진을 다른 프로그램이 읽음',read(f)===EX,read(f));if(O&&w===390)fs.copyFileSync(f,`${O}/qr_image.png`);
      await p.waitForTimeout(300);ok(t+'사진을 저장했다고 알림',(await p.locator('#toast').innerText()).includes('QR 사진을 저장했어요'),await p.locator('#toast').innerText())}
    // 화면이 다시 그려져도 QR은 남고, 다른 화면에 다녀오면 닫힌다
    await p.evaluate(()=>window.dispatchEvent(new Event('resize')));await p.me('m1');ok(t+'같은 화면에서는 QR이 남음',await p.locator('#mqr .qr').count()===1);
    await p.click('nav [data-v=home]');await p.waitForTimeout(250);await p.menu();ok(t+'다른 화면에 다녀오면 QR이 닫힘',!await p.locator('#mqr').count()&&await p.locator('[data-a=mqr]').innerText()==='초대 QR 보기');
    await p.tap('[data-a=mqr]');ok(t+'다시 누르면 다시 뜸',await p.locator('#mqr .qr').count()===1);await p.tap('[data-a=mqr]');ok(t+'닫기를 누르면 닫힘',!await p.locator('#mqr').count()&&await p.locator('[data-a=mqr]').getAttribute('aria-expanded')==='false');
    await p.tap('[data-a=mqr]');await p.me('m3');await p.menu();ok(t+'사람을 바꾸면 회원 화면에 QR이 남지 않음',!await p.locator('#mqr').count()&&!await p.locator('.qr').count());
    await p.context().close()}
  // 동작 줄이기에서도 같게 뜬다
  {const p=await open(b,390,844,{still:true});await p.me('m2');await p.menu();await p.tap('[data-a=mqr]');const g=await p.evaluate(()=>{const r=document.querySelector('#mqr .qr').getBoundingClientRect();return{top:r.top,bottom:r.bottom,head:document.querySelector('header').getBoundingClientRect().bottom,nav:document.querySelector('nav').getBoundingClientRect().top}});
    ok('동작 줄이기에서도 QR이 화면 안에 뜸',g.top>=g.head&&g.bottom<=g.nav,g);ok('새 움직임을 넣지 않음',await p.evaluate(()=>document.querySelector('#mqr').getAnimations({subtree:true}).length)===0);await p.context().close()}
  await b.close();s.close();fs.rmSync(T,{recursive:true,force:true});console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0)})();
