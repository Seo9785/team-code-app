/* 앱 설치 안내와 오프라인 껍데기 */
(()=>{
  const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1,talk=/KAKAOTALK/i.test(ua),inapp=talk||/NAVER\(|Instagram|FBAN|FBAV|Line\//i.test(ua);
  const on=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;let ask=null;
  const li=a=>`<ol class="steps">${a.map(x=>`<li>${x}</li>`).join('')}</ol>`;
  window.installCard=()=>{if(on())return'';let h;
    if(talk)h='<span class="soft">카카오톡 안에서는 앱을 깔 수 없어요. 아래 버튼을 눌러 인터넷 앱에서 열어 주세요.</span><button type="button" class="go wide" data-pwa="out">인터넷 앱에서 열기</button>';
    else if(inapp)h='<span class="soft">이 화면에서는 앱을 깔 수 없어요. 오른쪽 위 메뉴에서 다른 브라우저로 열기를 눌러 주세요.</span>';
    else if(ios)h=li(['Safari 아래쪽이나 위쪽의 공유 버튼을 눌러요.','홈 화면에 추가를 눌러요.','홈 화면에 생긴 Team CODE를 열고 로그인해요.']);
    else if(ask)h='<span class="soft">한 번만 깔면 홈 화면에서 바로 열 수 있어요.</span><button type="button" class="go wide" data-pwa="add">앱 깔기</button>';
    else h=li(['Chrome이나 삼성 인터넷의 메뉴를 눌러요.','홈 화면에 추가나 앱 설치를 눌러요.','홈 화면에 생긴 Team CODE를 열고 로그인해요.']);
    return`<div class="card" id="inst"><b class="ct">먼저 폰에 앱을 깔아 주세요</b>${h}</div>`};
  const redo=()=>{const o=document.getElementById('inst');if(o)o.outerHTML=window.installCard()};
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;redo()});addEventListener('appinstalled',()=>{ask=null;const o=document.getElementById('inst');if(o)o.innerHTML='<b class="ct">앱을 깔았어요</b><span class="soft">홈 화면에서 Team CODE를 열고 로그인해 주세요.</span>'});
  document.addEventListener('click',async e=>{const b=e.target.closest('[data-pwa]');if(!b)return;if(b.dataset.pwa==='out')location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(location.href.split('#')[0]);else if(ask){const a=ask;ask=null;a.prompt();await a.userChoice;redo()}});
  if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
