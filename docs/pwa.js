/* 앱 설치 안내와 오프라인 껍데기 */
(()=>{
  const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1,talk=/KAKAOTALK/i.test(ua),inapp=talk||/NAVER\(|Instagram|FBAN|FBAV|Line\//i.test(ua);
  const on=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;let ask=null;
  /* 회원 초대 링크: 주소의 ?j= 에 든 값을 이 폰에 적어 둔다. 가입 화면과, 같은 브라우저로 깐 앱(안드로이드)이 읽는다.
     카톡의 인터넷 앱에서 열기는 주소의 # 뒤를 떼고 넘기므로 # 가 아니라 ? 뒤에 둔다 */
  const JK='tc-join',START=/\/start\/(index\.html)?$/.test(location.pathname),jget=()=>{try{return localStorage.getItem(JK)||''}catch(e){return''}};
  {const u=new URL(location.href),t=u.searchParams.get('j')||u.hash.match(/^#join=([0-9a-f]{32})$/)?.[1]||'';
    if(/^[0-9a-f]{32}$/.test(t)){try{localStorage.setItem(JK,t)}catch(e){}
      // 앱 화면에서는 주소에서 지운다. 설치 안내 화면과 앱 안 브라우저에서는 다른 브라우저로 넘길 때 필요해서 그대로 둔다
      if(!START&&!inapp){u.searchParams.delete('j');if(u.hash.startsWith('#join='))u.hash='';history.replaceState(history.state,'',u.pathname+u.search+u.hash)}}}
  window.joinTok=jget;
  /* 다른 브라우저로 넘길 주소. 초대 값이 있으면 붙여서 넘긴다 */
  const outUrl=window.outUrl=()=>{const u=new URL(location.href.split('#')[0]),t=jget();if(t)u.searchParams.set('j',t);return u.href};
  const was=()=>{try{return!!localStorage.getItem('tc-was')||Object.keys(localStorage).some(k=>k.startsWith('tc-guide-'))}catch(e){return true}};
  // 아이폰은 버튼 하나로 깔 수 있는 기능이 없어서(Apple이 막아 둠) 누를 곳을 그림으로 보여 준다
  const ic=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`,DOT=ic('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'),UP=ic('<path d="M12 15V3m-4 4 4-4 4 4M7 10H5v11h14V10h-2"/>'),PLUS=ic('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8m-4-4h8"/>'),OK=ic('<path d="m5 12.500 4.500 4.500L19 7.500"/>');
  const IOS=['아이폰에 앱 설치하기',[[UP,'공유 버튼을 눌러요','안 보이면 주소창 옆 점 세 개나 줄 세 개 버튼을 먼저 누르고 공유를 눌러요.'],[PLUS,'홈 화면에 추가를 눌러요','목록을 아래로 내리면 있어요. 안 보이면 더 보기를 눌러요.'],[OK,'오른쪽 위 추가를 눌러요','홈 화면에 생긴 Team CODE를 열고 로그인하면 끝이에요. 아직 가입 전이면 초대 링크를 연 화면에서 먼저 가입해 주세요.']]];
  const AND=['앱 설치하기',[[DOT,'브라우저 메뉴를 눌러요','Chrome은 오른쪽 위 점 세 개, 삼성 인터넷은 오른쪽 아래 줄 세 개예요.'],[PLUS,'홈 화면에 추가나 앱 설치를 눌러요','현재 페이지 추가 안에 있을 때도 있어요.'],[OK,'설치를 눌러요','홈 화면에 생긴 Team CODE를 열고 가입하거나 로그인하면 끝이에요.']]];
  const steps=([t,L])=>{const d=document.createElement('dialog');d.className='ins';d.setAttribute('aria-label',t);d.innerHTML=`<h2>${t}</h2><ol>${L.map(([i,a,b],n)=>`<li>${i}<span><b>${n+1}. ${a}</b><span class="soft">${b}</span></span></li>`).join('')}</ol><button type="button" class="go wide">알겠어요</button>`;d.onclick=e=>{if(e.target===d||e.target.closest('.go'))d.close()};d.onclose=()=>d.remove();document.body.append(d);d.showModal()};
  const later=()=>{try{return sessionStorage.getItem('tc-later')}catch(e){}};
  window.installCard=home=>{if(on()||home&&later())return'';let h;
    /* 아이폰은 홈 화면에 깐 앱이 브라우저에서 받은 초대 값을 읽지 못한다(저장 공간이 따로다). 그래서 초대 링크로 처음 온 아이폰에는 가입부터 하라고 알린다 */
    if(ios&&!talk&&!home&&jget()&&!was())return`<div class="card" id="inst" data-first="1"><b class="ct">아이폰은 먼저 가입해 주세요</b><span class="soft">아이폰은 홈 화면에 깐 앱이 초대 링크를 읽지 못해요. 이 화면에서 가입한 다음 앱을 깔고, 깐 앱에서는 같은 이름과 비밀번호로 로그인해 주세요.</span>${START?'<a class="b go" href="./">가입하러 가기</a>':''}</div>`;
    if(talk)h='<span class="soft">카카오톡 안에서는 앱을 깔 수 없어요. 아래 버튼을 눌러 인터넷 앱에서 열어 주세요.</span><button type="button" class="go wide" data-pwa="out">인터넷 앱에서 열기</button>';
    else if(inapp)h='<span class="soft">이 화면에서는 앱을 깔 수 없어요. 오른쪽 위 메뉴에서 다른 브라우저로 열기를 눌러 주세요.</span>';
    else h='<span class="soft">홈 화면에서 바로 열 수 있어요.</span><button type="button" class="go wide" data-pwa="add">앱 설치하기</button>';
    return`<div class="card" id="inst"><b class="ct">먼저 폰에 앱을 깔아 주세요</b>${h}${home?'<button type="button" class="wide" data-pwa="later">나중에 하기</button>':''}</div>`.replace('id="inst"',`id="inst" ${home?'data-home="1"':''}`)};
  const redo=()=>{const o=document.getElementById('inst');if(o)o.outerHTML=window.installCard(o.dataset.home)};
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;redo()});addEventListener('appinstalled',()=>{ask=null;const o=document.getElementById('inst');if(o)o.innerHTML='<b class="ct">앱을 깔았어요</b><span class="soft">홈 화면에서 Team CODE를 열고 가입하거나 로그인해 주세요.</span>'});
  document.addEventListener('click',async e=>{const b=e.target.closest('[data-pwa]');if(!b)return;if(b.dataset.pwa==='out')location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(outUrl());
    else if(b.dataset.pwa==='later'){try{sessionStorage.setItem('tc-later','1')}catch(e){}document.getElementById('inst')?.remove()}
    else if(ios)steps(IOS);else{if(!ask){b.disabled=true;b.textContent='준비하는 중';for(let i=0;i<15&&!ask;i++)await new Promise(r=>setTimeout(r,200));b.disabled=false;b.textContent='앱 설치하기'}
      if(!ask)return steps(AND);const a=ask;ask=null;try{await a.prompt();await a.userChoice}catch(e){steps(AND)}}});
  let reg;if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>reg=r).catch(()=>{}));
  /* 자동 업데이트: 앱을 켤 때, 다시 돌아왔을 때, 켜 둔 동안 10분마다 새 버전이 있는지 보고, 쓰는 중이 아닐 때 스스로 다시 연다 */
  const VER=document.documentElement.dataset.ver;if(!VER)return;let want='',seen=0,touch=0;
  const past=()=>{try{return JSON.parse(sessionStorage.getItem('tc-up')||'{}')}catch(e){return{}}};
  const go=now=>{if(!want||!window.idle?.()||!now&&!document.hidden&&Date.now()-touch<8000)return;const p=past();if(p.v===want&&Date.now()-p.t<120000)return;
    try{sessionStorage.setItem('tc-up',JSON.stringify({v:want,t:Date.now()}))}catch(e){return}window.keep?.();want='';location.reload();return true};
  const look=async now=>{now=now===true;if(document.hidden||!now&&Date.now()-seen<20000)return;seen=Date.now();try{const r=await fetch('sw.js',{cache:'no-store'}),v=r.ok&&(await r.text()).match(/tc-([0-9a-f]{10})/)?.[1];if(v&&v!==VER){want=v;reg?.update().catch(()=>{});return go(now)}else if(v)want=''}catch(e){seen=0}};
  window.fresh=()=>look(true);
  for(const t of['pointerdown','keydown','scroll'])addEventListener(t,()=>touch=Date.now(),{passive:true,capture:true});
  document.addEventListener('visibilitychange',()=>document.hidden?go():look());addEventListener('online',look);addEventListener('pageshow',look);setInterval(()=>look(),600000);setInterval(()=>go(),4000);
})();
