/* 설치 안내 화면: 앱 깔기 카드를 넣고, 초대 링크 없이 처음 온 사람에게는 초대 링크가 필요하다고 알린다 */
(()=>{const tok=window.joinTok?.()||'';let was=true;try{was=!!localStorage.getItem('tc-was')||Object.keys(localStorage).some(k=>k.startsWith('tc-guide-'))}catch(e){}
  const card=window.installCard?.()||'<div class="card"><b class="ct">앱이 깔려 있어요</b><a class="b go" href="./">앱 열기</a></div>';
  document.getElementById('slot').innerHTML=(!tok&&!was?'<div class="card" id="needinv"><b class="ct">처음 가입은 초대 링크로 해요</b><span class="soft">운영진이 보낸 초대 링크를 눌러 들어오면 가입할 수 있어요. 이미 가입한 회원은 앱을 열고 로그인만 하면 돼요.</span></div>':'')+card;
  const s=document.getElementById('s1');if(s&&document.querySelector('#inst[data-first]'))s.innerHTML='<b>가입하고 나서 앱 깔기</b>아이폰은 이 화면에서 먼저 가입하고, 깐 앱에서는 같은 이름과 비밀번호로 로그인해요.';
})();
