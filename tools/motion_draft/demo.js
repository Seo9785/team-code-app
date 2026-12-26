/* 시안에서만 쓰는 위쪽 버튼. 진짜 앱에는 들어가지 않는다 */
{const W=t=>new Promise(r=>setTimeout(r,t)),EV='e3',pid=k=>'demo'+k;let n=0,step=0,busy_=0;
const to=(x)=>{$('toast').hidden=true;spot&&=({...spot,tab:'-'});Object.assign(S,{f:null,eid:'',pid:'',sea:'',me:'m1'},x)};
const see=q=>{const o=V.querySelector(q);if(!o)return;const h=$('pv').offsetHeight+16,r=o.getBoundingClientRect();scrollTo({top:Math.max(0,scrollY+r.top-h-Math.max(0,(innerHeight-h-90-r.height)/2)),behavior:'instant'});return o};
const clear=async()=>{for(const id of Object.keys(D.plays))if(id.startsWith('demo'))await store.play.act(id,'del')};
const mini=()=>{to({tab:'game',eid:EV,view:'mini'});render()};
const mk=async(k,o)=>{await clear();const id=pid(k)+ ++n;await store.play.add(EV,id,k,o);return id};
const press=async(q,t)=>{const b=V.querySelector(q);if(!b)return;b.style.outline='3px solid #fff';await W(t||450);if(!b.isConnected)return;b.style.outline='';b.click()};
const L=[
['시작 로고','점이 볼링핀 열 개 모양으로 모였다가 TEAM CODE 글자가 돼요. 앱을 켤 때 한 번 나와요.',async()=>{to({tab:'home'});render();scrollTo(0,0);$('splash')?.remove();const o=document.createElement('div');o.innerHTML=SPL;const s=o.firstChild;document.body.prepend(s);await s.querySelector('img').decode?.().catch(()=>{});logoDots();await W(2000);s.classList.add('out');await W(450);s.remove()}],
['포커 카드','스트라이크를 누르면 새 카드가 뒷면으로 날아와 뒤집혀요. 버튼을 직접 더 눌러 보세요.',async()=>{mini();await mk('poker',{g:0,sp:1});mini();see('[data-pk]');see('.ask');await press('.ask .go',700)}],
['뽑기','이름 카드가 섞인 뒤 뽑힌 사람이 뒤집혀 나와요.',async()=>{await clear();mini();await mk('draw',{t:'커피 살 사람',n:2,from:Object.keys(E[EV].players)});mini();see('[data-dr]')}],
['팀 빙고','마지막 칸을 채워 줄이 완성되면 누른 칸에서 물결이 퍼져요.',async()=>{const id=await mk('bingo',{g:0,lines:1}),t=tm(E[EV].players.m1,0);await store.play.act(id,'mark',null,t+'-3');await store.play.act(id,'mark',null,t+'-4');mini();see('[data-bg]');await press(`[data-v$="||${t}-5"]`,800)}],
['보스전','점수가 들어온 만큼 보스가 납작해져요. 누를 때마다 한 게임씩 더 쳐요.',async()=>{const e0=E[EV],full=demoS??=structuredClone(e0.players),k=step%4+1;step++;const P=Object.fromEntries(Object.entries(full).map(([i,p])=>[i,{s:Object.fromEntries([0,1,2,3].map(g=>['g'+g,g<k?p.s['g'+g]:'']))}]));
  if(k===1){await clear();bossId=await mk('boss',{lv:100})}else if(!D.plays[bossId])bossId=await mk('boss',{lv:100});bossPut(bossId,k===1?1:bossLast);await store.update('events',EV,{players:P});const q=bossS(E[EV],D.plays[bossId]);bossLast=Math.max(0,q.hp-q.hit)/q.hp;mini();see('[data-bo]')}],
['에버 흐름','내 기록의 에버 그래프가 왼쪽부터 그려져요.',async()=>{to({tab:'rank',rv:'me'});render();see('.trend')}],
['시즌 결산','MVP 이름이 한 글자씩 솟아올라요.',async()=>{to({tab:'rank',rv:'rank',sea:quarters()[0]});render();scrollTo(0,0)}]];
let demoS=null,bossId='',bossLast=1;const SPL=window.SPL_;
const restore=async i=>{if(i!==4&&demoS){await store.update('events',EV,{players:Object.fromEntries(Object.entries(demoS).map(([i,p])=>[i,{s:{...p.s}}]))});demoS=null;step=0}};
$('mb').innerHTML=L.map((x,i)=>`<button data-mo="${i}">${x[0]}</button>`).join('');
$('mb').addEventListener('click',async e=>{const b=e.target.closest('[data-mo]');if(!b||busy_)return;busy_=1;const i=+b.dataset.mo;[...$('mb').children].forEach(x=>x.classList.toggle('on',x===b));b.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'});
  $('mt').textContent=still()?'이 폰은 동작 줄이기가 켜져 있어서 움직임 없이 결과만 보여요.':L[i][1];try{await restore(i);await L[i][2]()}catch(x){console.error(x);$('mt').textContent='장면을 열지 못했어요. 한 번 더 눌러 주세요.'}busy_=0});
}
