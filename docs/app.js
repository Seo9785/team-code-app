{
const $=i=>document.getElementById(i),V=$('v');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const day=(d=new Date())=>{return[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')};
const kday=s=>{const[y,m,d]=String(s).split('-').map(Number);return y?`${y}년 ${m}월 ${d}일 (${'일월화수목금토'[new Date(y,m-1,d).getDay()]})`:'날짜 없음'};
const merge=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?merge(o[k]||{},b[k]):b[k];return o};
const good=v=>v!==''&&v!=null&&+v>=0&&+v<=300,DEF=12;


const LIVE=window.CLUB;let D={...(LIVE?{wait:{},meets:[]}:{}),members:{},info:{},events:{},bills:{},club:{},mgo:null,plays:null,log:null,lane:null,gear:null,bag:null,ledger:null},M={},E={},pend={},busy={},store=null,dirty=false;
let S={tab:'home',eid:'',view:'join',f:null,sort:'avg',year:'all',me:'m1'};
const won=n=>Number(n||0).toLocaleString('ko-KR')+'원',op=()=>!!M[S.me]?.op,host=e=>op()||!!e&&e.kind!=='정기전'&&e.by===S.me,nm=id=>M[id]?.n||E[S.eid]?.guests?.[id]?.n||'지운 회원',acct=()=>D.club.main||{};
let tt,did=0;
/* 성공은 체크, 틀린 곳은 흔들기, 저장이 길어지면 버튼에 도는 표시 */
const CK='<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.500l5.500 5.500L20 7" pathLength="1"/></svg>';
let tapEl=null;const shake=o=>o&&mv(o,[0,-9,8,-6,5,-2,0].map(x=>({transform:`translateX(${x}px)`})),380,{easing:'ease-out'});
const no=(t,k)=>{const o=k&&($('f-'+k)||$(k));toast(t);if(o){o.classList.add('bx');o.focus()}shake(o||tapEl)};
let told=0;const toast=(t,un,ok=!!un,ms)=>{told++;$('toast').innerHTML=(ok?CK:'')+'<span></span>';$('toast').querySelector('span').textContent=t;if(un){const b=document.createElement('button');b.textContent='되돌리기';b.onclick=()=>{$('toast').hidden=true;un()};$('toast').append(b)}$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,ms||(un?8000:ok?2200:4000))};
let stT=0;const status=t=>{const o=$('st'),w=o.textContent,k=t==='저장됨',sh=k&&(w==='저장 중'||w==='저장 안 됨'||w==='보관 중'||o.classList.contains('ok'));o.textContent=t;clearTimeout(stT);o.classList.toggle('ok',sh);o.classList.toggle('vh',k&&!sh);if(sh)stT=setTimeout(()=>{o.classList.remove('ok');o.classList.add('vh')},2500)};
async function write(fn,msg){const end=morph(tapEl);status('저장 중');try{await fn();status('저장됨');did++;await end?.(1);return true}catch(e){await end?.();status('저장 안 됨');toast(e?.ko||msg||'저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.');return false}}
const timers={};
/* 못 보낸 점수는 이 폰에 적어 둔다. 인터넷이 끊긴 채 앱을 닫아도 남아 있고, 다시 이어지면 저절로 보낸다.
   base 는 칸마다 서버에 있을 수 있는 값(고치기 전 값과 우리가 보내 본 값)이다. 다시 열었을 때 서버 값이 이 가운데 없으면 그사이 다른 사람이 고친 것이라 건드리지 않는다 */
const OUT='tc-out',OUTMAX=7*864e5;let RAW={},base={},outT=0,back=0,kept=false,lostN=0,tries=0;
const outAll=()=>Object.keys({...busy,...pend}).reduce((o,i)=>(o[i]=merge(busy[i]||{},pend[i]||{}),o),{});
const cells=(p,f)=>{for(const i in p?.players||{})for(const g in p.players[i]?.s||{})f(i,g,String(p.players[i].s[g]??''))};
const outOn=()=>LIVE&&!document.body.classList.contains('gst'); // 게스트는 점수를 적지 않는다
const outSave=()=>{if(!outOn())return;const p=outAll(),k=OUT+'-'+S.me;try{if(Object.keys(p).length){outT=outT||Date.now();localStorage.setItem(k,JSON.stringify({t:outT,p,b:base}))}else{outT=0;localStorage.removeItem(k)}}catch(e){}};
/* 회원마다 따로 적어 둔다. 한 폰을 두 회원이 번갈아 써도 서로의 것을 지우지 않고, 7일이 지난 것만 버린다 */
const outLoad=()=>{if(!outOn())return;try{for(const k of Object.keys(localStorage)){if(!k.startsWith(OUT+'-'))continue;let o=null;try{o=JSON.parse(localStorage.getItem(k))}catch(e){}
    if(!o||!o.p||typeof o.p!=='object'||!(Date.now()-o.t<OUTMAX))localStorage.removeItem(k);else if(k===OUT+'-'+S.me){pend=o.p;base=o.b||{};outT=o.t;back=1}}}catch(e){}};
/* 다시 열었을 때: 지워진 일정이나 빠진 사람의 것, 이미 들어가 있는 값, 그사이 다른 사람이 고친 칸은 보내지 않는다 */
const outFit=x=>{let n=0;back=0;for(const id in pend){const e=x[id],p=pend[id];if(!e){delete pend[id];delete base[id];continue}
    for(const i in p.players||{}){const q=p.players[i],s=q.s;if(!e.players?.[i]){delete p.players[i];continue}
      for(const g in s||{}){const sv=String(e.players[i].s?.[g]??''),b=base[id]?.[i]?.[g];if(sv===String(s[g]??''))delete s[g];else if(b&&!b.includes(sv)){delete s[g];lostN++}else n++}
      if(s&&!Object.keys(s).length)delete q.s;if(!Object.keys(q).length)delete p.players[i]}
    if(p.players&&!Object.keys(p.players).length)delete p.players;if(!Object.keys(p).length){delete pend[id];delete base[id]}}
  kept=Object.keys(pend).length>0;outSave();return n};
const outDone=()=>{if(!kept||Object.keys(outAll()).length)return;kept=false;tries=0;toast(lostN?`보관해 둔 점수를 보냈어요. 그사이 다른 사람이 고친 ${lostN}칸은 그대로 뒀어요.`:'보관해 둔 점수를 모두 보냈어요.',0,1,lostN?6000:0);lostN=0};
function queue(id,patch,wait=400){cells(patch,(i,g)=>{const b=(base[id]??={})[i]??={};b[g]??=[String(RAW[id]?.players?.[i]?.s?.[g]??'')]});pend[id]=merge(pend[id]||{},patch);outSave();status('저장 중');clearTimeout(timers[id]);timers[id]=setTimeout(()=>flush(id),wait)}
async function flush(id){
  if(busy[id]||!pend[id]||!store)return;
  const p=busy[id]=pend[id];delete pend[id];clearTimeout(timers[id]);
  cells(p,(i,g,v)=>{const b=base[id]?.[i]?.[g];if(b&&!b.includes(v)){b.push(v);if(b.length>8)b.splice(1,1)}});outSave(); // 답을 못 받아도 서버에는 들어갔을 수 있다
  try{await store.update('events',id,p);delete busy[id];if(RAW[id])RAW[id]=merge(RAW[id],p);
    cells(p,(i,g,v)=>{const b=base[id]?.[i];if(b)pend[id]?.players?.[i]?.s?.[g]===undefined?delete b[g]:b[g]=[v]});if(!pend[id])delete base[id];outSave();
    if(!pend[id]){status(Object.keys(outAll()).length?'보관 중':'저장됨');outDone()}}
  catch(e){delete busy[id];if(!E[id]||e?.final){delete pend[id];delete base[id];outSave();if(e?.final){status('저장 안 됨');toast(e.ko);store.refresh?.().catch(()=>{})}outDone();return}
    pend[id]=merge(p,pend[id]||{});outSave();status('보관 중');if(!kept){kept=true;toast('점수를 폰에 보관했어요. 인터넷이 연결되면 저절로 보내요.')}
    timers[id]=setTimeout(()=>flush(id),Math.min(60000,5000*2**Math.min(tries++,4)));return}
  if(pend[id])flush(id);
}
/* 다시 이어졌거나 앱으로 돌아왔을 때 보관해 둔 것을 바로 보낸다 */
const outGo=()=>{tries=0;Object.keys(pend).forEach(i=>flush(i))};

addEventListener('visibilitychange',()=>{if(document.hidden)Object.keys(pend).forEach(flush);else{store?.refresh?.().catch(()=>{});outGo()}});
/* 회원 정보와 게스트 */
const gst=()=>!!M[S.me]?.guest,gs=e=>Object.entries(e.guests||{}).map(([id,g])=>({id,...g})),INV=location.hash.match(/^#guest=([0-9a-f]{32})$/)?.[1];
const iso=v=>{const m=String(v||'').match(/^(\d{4})(\d\d)(\d\d)$/),s=m?`${m[1]}-${m[2]}-${m[3]}`:'';if(!s||m[1]<1920||s>day())return'';const d=new Date(+m[1],m[2]-1,+m[3]);return d.getMonth()+1===+m[2]&&d.getDate()===+m[3]?s:''};
const age=b=>{const[y,m,d]=b.split('-').map(Number),[Y,N,T]=day().split('-').map(Number);return Y-y-(N<m||N===m&&T<d?1:0)},born=i=>i?.birth?`${i.birth.slice(0,4)}년생 만 ${age(i.birth)}세`:'';
const tel=p=>p?p.replace(/^(\d{3})(\d{3,4})(\d{4})$/,'$1-$2-$3'):'',telOk=v=>/^01\d{8,9}$/.test(v);
/* 생일: 다른 회원은 서버가 알려 준 오늘 생일인 사람만 안다. 내 생일은 내 정보로 안다. 2월 29일생은 윤년이 아니면 28일에 축하한다 */
const bdDay=b=>{if(!b)return false;const t=day().slice(5),k=b.slice(5),y=+day().slice(0,4);return k===t||k==='02-29'&&t==='02-28'&&!(y%4===0&&(y%100!==0||y%400===0))};
const bdL=()=>gst()?[]:Object.keys(M).filter(i=>!M[i].guest&&(i===S.me?bdDay(D.info[i]?.birth):LIVE?!!M[i].bd:!D.info[i]?.quiet&&bdDay(D.info[i]?.birth)));
const CAKE='<svg class="cake" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8c1.1 1.4 1.7 2.3 1.7 3.200a1.700 1.700 0 0 1-3.400 0c0-.9.6-1.800 1.700-3.200zM11 8h2v3h4.500a2.500 2.500 0 0 1 2.500 2.500v1.300c-.9.100-1.500.6-2.100 1.100-.6.500-1.100.9-1.900.9s-1.300-.4-1.900-.9c-.7-.6-1.400-1.200-2.600-1.200s-1.900.6-2.600 1.200c-.6.5-1.100.9-1.900.9s-1.300-.4-1.900-.9c-.6-.5-1.200-1-2.100-1.100v-1.300a2.500 2.500 0 0 1 2.500-2.500H11zM4 16.900c.300.100.6.400.900.600.7.600 1.600 1.300 3.100 1.300s2.400-.7 3.100-1.300c.5-.4.800-.7 1.400-.7s.9.300 1.400.7c.7.600 1.600 1.300 3.100 1.300s2.400-.7 3.100-1.300c.3-.2.600-.5.900-.6v3.300a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/></svg>';
function bdCard(){const L=bdL(),me=L.includes(S.me),o=L.filter(i=>i!==S.me).map(nm).sort((a,b)=>a.localeCompare(b,'ko')).join(', ');if(!L.length)return'';
  return`<div class="card bday">${CAKE}<span><b class="ct">${me?`${esc(nm(S.me))} 님, 생일 축하해요`:`오늘은 ${esc(o)} 님 생일이에요`}</b><span class="soft">${me?`${o?`오늘은 ${esc(o)} 님도 생일이에요. `:''}Team CODE가 함께 축하해요. 오늘도 스트라이크 많이 치세요.${D.info[S.me]?.quiet?' 내 생일은 다른 회원에게 알리지 않았어요.':''}`:'만나면 축하해 주세요.'}</span></span></div>`}
/* 이름 꾸미기: 화면에 나온 글자에서 회원과 게스트 이름을 찾아 옆에 뱃지를 붙인다. 큰 뱃지가 이미 있는 줄에는 겹쳐 붙이지 않는다 */
let NM={k:'',o:{},R:null};
function names(){const k=JSON.stringify([M,Object.values(E).map(e=>[e.guests,e.players])]);if(NM.k===k)return NM;const o={},R=Object.fromEntries(gst()?[]:stats('').map(q=>[q.id,q.avg]));
  for(const e of Object.values(E))for(const p of[...gs(e).map(g=>({...g,guest:true})),...pl(e)])if(p.n&&!(o[p.n]&&!o[p.n].g))o[p.n]=p.guest?{g:1}:{a:+p.a||0};
  for(const[id,m]of Object.entries(M))if(m.n)o[m.n]=m.guest?{g:1}:{a:R[id]||+m.a||0,tint:m.tint};
  const L=Object.keys(o).sort((x,y)=>y.length-x.length);return NM={k,o,R:L.length?new RegExp('(^|[^가-힣A-Za-z0-9])('+L.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?=님|에게|[^가-힣A-Za-z0-9]|$)'):null}}
function deco(root,bare){const{o,R}=names();if(!R||!root)return;const w=document.createTreeWalker(root,4),T=[];while(w.nextNode()){const t=w.currentNode;if(R.test(t.data)&&!t.parentNode.closest('.dn,.nx,.face,.note,.raw,textarea,option,script,svg'))T.push(t)}
  for(const t of T){const f=document.createDocumentFragment(),big=bare||t.parentNode.closest('.man,.sb,.mem>span')?.querySelector('.bd:not(.mi)'),x=t.data.split(R);
    for(let i=0;i<x.length;i+=3){if(x[i])f.append(x[i]);if(i+2>=x.length)break;if(x[i+1])f.append(x[i+1]);const n=x[i+2],m=o[n],s=document.createElement('span');s.className='nx'+(m.tint?' vip':'');s.textContent=n;if(!big&&(m.g||m.a))s.insertAdjacentHTML('beforeend',(m.g?guestSvg():badgeSvg(tier(m.a).i,0)).replace('"bd"','"bd mi"'));f.append(s)}
    t.replaceWith(f)}}
/* 계산 */
const pl=e=>Object.entries(e.players||{}).map(([id,p])=>({id,...p})).sort((a,b)=>(a.o||0)-(b.o||0));
const calc=(e,p)=>{const v=[];for(let g=0;g<e.games;g++){const x=p.s?.['g'+g];if(good(x))v.push(+x)}const raw=v.reduce((a,b)=>a+b,0),h=(p.h||0)*v.length;return{raw,h,t:raw+h,c:v.length,v}};
const rank=(a,k='t')=>{a.sort((x,y)=>y[k]-x[k]);a.forEach(x=>x.r=1+a.filter(y=>y[k]>x[k]).length);return a};
/* 200±는 친 점수에서 게임마다 200을 뺀 값, AVG는 친 게임의 평균. 둘 다 핸디는 뺀다. 아직 안 쳤으면 자리만 둬서 적는 동안 줄이 밀리지 않는다 */
/* 점수 칸 아래의 올커버. 점수를 고칠 수 있는 사람에게는 버튼, 다른 사람에게는 표시가 있을 때만 보인다 */
const acOn=(e,i,g)=>!!e.ac?.[i]?.['g'+g],acB=(e,p,g)=>{const o=acOn(e,p.id,g),k=`id="a-${esc(p.id)}-${g}"`;return canS(e,p)?`<button type="button" ${k} class="acb ${o?'on':''}" data-a="ac" data-v="${esc(p.id)}|${g}" aria-pressed="${o}" aria-label="${esc(p.n)} ${g+1}게임 올커버">올커버</button>`:`<span ${k} class="acb on" ${o?'':'hidden'}>올커버</span>`};
const pm200=x=>{if(!x.c)return'&nbsp;';const d=x.raw-200*x.c;return`<span><i>200±</i> <b class="${d>0?'gold':''}">${d>0?'+':d<0?'−':''}${Math.abs(d)}</b></span> <span>AVG <b>${(x.raw/x.c).toFixed(1)}</b></span>`};
const persons=e=>rank(pl(e).map(p=>({...p,...calc(e,p)})));
function teams(e){
  if(!e.teams||isRot(e))return[];
  const a=Array.from({length:e.teams},(_,t)=>{const m=pl(e).filter(p=>p.team===t).map(p=>calc(e,p));return{team:t,k:m.length,sum:m.reduce((x,y)=>x+y.t,0)}}).filter(t=>t.k);
  const same=a.every(t=>t.k===a[0].k);a.forEach(t=>{t.same=same;t.b=bonus(e,t.team);t.th=thOf(e,0,t.team)*Array.from({length:e.games},(_,g)=>pl(e).some(p=>p.team===t.team&&good(p.s?.['g'+g]))).filter(Boolean).length;t.t=(same?t.sum+t.th:Math.round((t.sum+t.th)/t.k*10)/10)+t.b});return rank(a);
}
const TN=t=>'ABCDEF'[t]+'팀';
const inP=(e,from)=>typeof from==='function'?from(String(e.date)):String(e.date).startsWith(from);
/* 에버에 들어가는 일정: 정기전과, 운영진이 승인한 벙 */
const inEv=e=>e.kind==='정기전'||e.kind==='벙'&&e.ever==='ok',bungQ=()=>op()?Object.entries(E).filter(([,e])=>e.kind==='벙'&&!e.ever&&e.players&&e.date<=day()&&(([c,t])=>t&&c===t)(cnt(e))).sort((a,b)=>b[1].date.localeCompare(a[1].date)):[];
function stats(from){ // 날짜 앞부분('2026', '2026-12', '')이 맞는 에버 점수만 모은다
  const o={};
  for(const e of Object.values(E)){if(!e.players||!inEv(e)||!inP(e,from))continue;
    for(const p of pl(e)){if(p.guest)continue;const c=calc(e,p);if(!c.c)continue;
      const x=o[p.id]??={id:p.id,n:M[p.id]?.n||p.n,sum:0,c:0,hi:0,ac:0,pf:0};x.sum+=c.raw;x.c+=c.c;x.hi=Math.max(x.hi,...c.v);x.ac+=Object.values(e.ac?.[p.id]||{}).filter(Boolean).length;x.pf+=c.v.filter(v=>v===300).length}}
  return Object.values(o).map(x=>({...x,avg:Math.round(x.sum/x.c*10)/10}));
}
const season=()=>stats(S.year==='all'?'':S.year);
const real=id=>gst()?0:stats('').find(q=>q.id===id)?.avg||0;
const prevM=m=>{const[y,k]=m.split('-').map(Number);return k>1?`${y}-${String(k-1).padStart(2,'0')}`:`${y-1}-12`};
const months=()=>[...new Set(Object.values(E).filter(e=>e.players&&inEv(e)&&pl(e).some(p=>calc(e,p).c)).map(e=>String(e.date).slice(0,7)))].sort().reverse();
const mname=m=>`${m.slice(0,4)}년 ${+m.slice(5)}월`;
function rise(m){const a=stats(m),b=Object.fromEntries(stats(prevM(m)).map(x=>[x.id,x.avg]));return rank(a.filter(x=>x.id in b).map(x=>({...x,was:b[x.id],up:Math.round((x.avg-b[x.id])*10)/10})).filter(x=>x.up>0),'up')}
function attend(from){ // 지난 일정만. 점수판이 있으면 실제로 친 사람, 없으면 참석자로 넣은 사람
  const o={};
  for(const e of Object.values(E)){if(e.date>day()||!inP(e,from))continue;
    const L=e.players?pl(e).filter(p=>!p.guest).map(p=>[p.id,p.n]):Object.entries(e.rsvp||{}).filter(x=>x[1]==='yes').map(x=>[x[0],M[x[0]]?.n]);
    for(const[id,n]of L){if(!n)continue;const x=o[id]??={id,n:M[id]?.n||n,reg:0,bung:0,ev:0};x[e.kind==='벙'?'bung':'reg']++;x.ev++}}
  return rank(Object.values(o),'ev');
}
/* 시즌 결산: 석 달마다 정기전 점수로 저절로 만든다. MVP는 그 분기 게임을 절반 넘게 친 사람 가운데 에버 1위 */
const qOf=d=>`${d.slice(0,4)}-${Math.ceil(+d.slice(5,7)/3)}`,qName=q=>`${q.slice(0,4)}년 ${q.slice(5)}분기`,qMon=q=>`${q.slice(5)*3-2}월부터 ${q.slice(5)*3}월까지`,qPrev=q=>{const[y,n]=q.split('-').map(Number);return n>1?`${y}-${n-1}`:`${y-1}-4`};
const quarters=()=>[...new Set(Object.values(E).filter(e=>e.players&&e.kind==='정기전'&&e.date<=day()&&pl(e).some(p=>!p.guest&&calc(e,p).c)).map(e=>qOf(e.date)))].sort().reverse();
function recap(q){
  const inQ=d=>qOf(d)===q&&d<=day(),A=stats(inQ),max=Math.max(0,...A.map(x=>x.c)),was=Object.fromEntries(stats(d=>qOf(d)===qPrev(q)).map(x=>[x.id,x.avg])),W={};
  for(const e of Object.values(E))if(e.kind==='정기전'&&e.players&&inQ(e.date))for(const p of pl(e))if(!p.guest)W[p.id]=(W[p.id]||0)+duel(e,p.id)[1];
  const top=(L,k)=>rank(L.filter(x=>x[k]>0),k).filter(x=>x.r===1),N=attend(d=>inQ(d));
  return{q,done:q<qOf(day()),n:Object.values(E).filter(e=>e.kind==='정기전'&&e.players&&inQ(e.date)&&pl(e).some(p=>calc(e,p).c)).length,A,
    mvp:top(A.filter(x=>x.c>=max/2).map(x=>({...x})),'avg'),up:top(A.filter(x=>x.id in was).map(x=>({...x,was:was[x.id],up:Math.round((x.avg-was[x.id])*10)/10})),'up'),hi:top(A.map(x=>({...x})),'hi'),win:top(A.map(x=>({...x,win:W[x.id]||0})),'win'),ev:top(N,'ev'),ac:top(A.map(x=>({...x})),'ac')}}
const AWARDS=[['up','성장왕',x=>`지난 분기 ${one(x.was)}에서 ${one(x.avg)}`,x=>'+'+one(x.up)],['hi','하이게임',()=>'한 게임 최고 점수',x=>x.hi],['win','승리 요정',()=>'팀전에서 1등한 횟수',x=>x.win+'번'],['ev','개근왕',x=>`정기전 ${x.reg}회, 벙 ${x.bung}회`,x=>x.ev+'회'],['ac','올커버왕',()=>'오픈 없이 친 게임',x=>x.ac+'회']];
const hc=(m,h)=>m.h===''||m.h==null?(m.w?h:0):+m.h;
/* 팀 짜기: 티어가 팀마다 고루 섞이고, 팀 평균이 비슷하고, 게임마다 새 사람과 만나게 맞바꾼다.
   같은 참석자면 어느 폰에서나 같은 결과가 나오도록 정해진 난수를 쓴다 */
const rng=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(),16777619);return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const PLAN={games:4,teams:'auto',rot:true,lanes:[]},planOf=e=>({...PLAN,...(e.kind!=='정기전'?{teams:0}:{}),...(e.plan||{})});
const autoT=n=>n<4?0:Math.min(6,Math.max(2,Math.round(n/4))),teamN=(p,n)=>p.teams==='auto'?autoT(n):n>=p.teams*1?+p.teams:0;
function draft(list,T,G,seed,keep=[]){ // 게임마다 {회원 id: 팀 번호}
  const P=[...list].map(p=>({id:p.id,w:(p.a||150)+(p.h||0),k:tier(p.a||150).i})).sort((x,y)=>y.w-x.w||(x.id<y.id?-1:1)),n=P.length,R=rng(seed+P.map(p=>p.id).join()),met={},pk=(x,y)=>x<y?x*99+y:y*99+x,out=[];
  const count=v=>{for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(v[i]===v[j])met[pk(i,j)]=(met[pk(i,j)]||0)+1};
  for(let g=0;g<G;g++){let v;
    if(keep[g]){v=P.map(p=>keep[g][p.id]);v.forEach((t,i)=>{if(t==null){const c=Array.from({length:T},(_,k)=>v.filter(x=>x===k).length);v[i]=c.indexOf(Math.min(...c))}})}
    else{
      let best,bc=1/0;const snake=P.map((_,i)=>{const q=i/T|0,c=i%T;return q%2?T-1-c:c});for(let k=0;k<6;k++){v=[...snake];if(g||k)for(let i=n;i>1;){const j=R()*i--|0;[v[i],v[j]]=[v[j],v[i]]}
      const cost=()=>{const s=Array(T).fill(0),c=Array(T).fill(0),k={};let o=0;for(let i=0;i<n;i++){s[v[i]]+=P[i].w;c[v[i]]++;const q=P[i].k;(k[q]??=Array(T).fill(0))[v[i]]++;for(let j=i+1;g&&j<n;j++)if(v[i]===v[j])o+=5*(met[pk(i,j)]||0)**2}
        const m=s.map((x,i)=>x/(c[i]||1));for(const q in k){const u=k[q].reduce((x,y)=>x+y,0)/T;for(const x of k[q])o+=6*(x-u)**2}const q=Math.max(...m)-Math.min(...m);return o+q+q*q*.12+Math.max(0,q-TGAP+.5)*300};
      let c=cost();for(let z=0;z<n*60;z++){const i=R()*n|0,j=R()*n|0;if(v[i]===v[j])continue;[v[i],v[j]]=[v[j],v[i]];const x=cost();if(x<=c)c=x;else[v[i],v[j]]=[v[j],v[i]]}if(c<bc){bc=c;best=[...v]}}v=best}
    count(v);out.push(Object.fromEntries(P.map((p,i)=>[p.id,v[i]])))}
  return out}
/* 정기전 팀전에는 핸디를 저절로 붙이지 않는다. 팀 차이가 크면 알리고, 운영진이 팀 핸디(게임마다 팀 점수에 더하는 점수)를 넣는다 */
const hw=e=>e.kind==='정기전'?0:e.hw??DEF,TGAP=5,thk=(e,g)=>isRot(e)?'g'+g:'a',thOf=(e,g,t)=>+e.plan?.th?.[thk(e,g)]?.[t]||0;
function gaps(e,L,g){ // 팀마다 1인 평균 에버와, 가장 강한 팀을 따라잡는 데 필요한 팀 핸디
  const a=Array.from({length:L.T},(_,t)=>{const m=L.P.filter(p=>L.at(p,g)===t);return{t,k:m.length,av:m.reduce((s,p)=>s+(p.a||150)+(p.h||0),0)/(m.length||1),th:L.fix?thOf(e,g,t):0}}).filter(x=>x.k),top=[...a].sort((x,y)=>y.av-x.av)[0];
  for(const x of a){x.top=top;x.d=top.av-x.av-x.th/x.k;x.bad=x.d>=TGAP;x.need=Math.max(0,Math.round((top.av-x.av)*x.k/5)*5)}return a}
const isRot=e=>!!e.teams&&pl(e).some(p=>p.t),tm=(p,g)=>p.t?p.t['g'+g]:p.team;
/* 점수: 회원은 정기전과 벙에서 그날과 다음 날까지 자기 점수만 적는다. 운영진은 모두, 벙을 만든 사람은 자기 벙 점수를 적는다 (db/027과 같은 규칙) */
const ownDay=e=>e.date<=day()&&e.date>=day(new Date(Date.now()-864e5)),ownOn=e=>!gst()&&!!S.me&&!!e.players?.[S.me];
const canS=(e,p)=>host(e)||ownOn(e)&&p.id===S.me&&ownDay(e);
const byWho=e=>e.kind==='벙'?'벙을 만든 사람과 운영진':'운영진';
const scNote=e=>gst()?`점수는 회원이 저마다 적어요. 게스트 점수는 ${byWho(e)}이 적어요.`:!ownOn(e)?`이 점수판에 내 이름이 없어요. 쳤다면 ${byWho(e)}에게 넣어 달라고 말해 주세요.`:e.date>day()?'내 점수는 그날부터 적을 수 있어요.':ownDay(e)?`<b>내 점수를 적어 주세요.</b> 다른 사람 점수는 ${byWho(e)}만 고칠 수 있어요.`:`지난 점수는 ${byWho(e)}만 고칠 수 있어요.`;
const roMsg=(e,p)=>gst()||!ownOn(e)||p.id===S.me?scNote(e).replace(/<\/?b>/g,''):p.guest?`게스트 점수는 ${byWho(e)}이 적어요.`:`${p.n} 님 점수는 본인과 ${byWho(e)}만 적을 수 있어요.`;
/* 운영진이 아니면 내 팀과 내 줄을 맨 위에 둔다 */
const meTop=(e,L)=>host(e)?L:[...L].sort((a,b)=>(b.id===S.me)-(a.id===S.me)),teamTop=(e,g)=>{const L=Array.from({length:e.teams},(_,t)=>t),m=e.players[S.me];return host(e)||!m?L:L.sort((a,b)=>(b===tm(m,g))-(a===tm(m,g)))};
const mvBox=e=>`<details id="mvt" style="margin-top:16px"><summary>팀 옮기기</summary><p class="soft" style="margin:0 0 8px">사람을 다른 팀으로 옮겨요. 이미 적은 점수는 그 사람을 따라가요.</p>${pl(e).map(p=>`<div class="row" style="padding:4px 0"><label for="m-${esc(p.id)}" style="font-size:16px;color:var(--ink)">${esc(p.n)}</label><select id="m-${esc(p.id)}" data-t="${esc(p.id)}" style="width:110px">${Array.from({length:e.teams},(_,t)=>`<option value="${t}" ${p.team===t?'selected':''}>${TN(t)}</option>`).join('')}</select></div>`).join('')}</details>`;
const lanes=(p,T,t,g)=>{const L=p.lanes||[],n=L.length;if(!n||!T)return'';const s=(t+g)%T;return(n>=T?L.slice(Math.floor(s*n/T),Math.floor((s+1)*n/T)):[L[Math.floor(s*n/T)]]).map(esc).join(', ')};
const laneTxt=s=>{const o=[];for(const x of String(s).split(/[\s,.·/]+/)){const m=x.match(/^(\d{1,3})\s*[-~]\s*(\d{1,3})$/);if(m){for(let i=+m[1];i<=+m[2]&&o.length<40;i++)o.push(i)}else if(/^\d{1,3}$/.test(x))o.push(+x)}return[...new Set(o)]};
const memo={};
function lineup(e,id){ // 점수판이 있으면 정해진 팀, 없으면 지금 참석자로 바로 짠 팀
  const p=planOf(e);if(e.players)return{fix:true,p,T:e.teams,G:e.games,rot:isRot(e),P:pl(e),at:(q,g)=>tm(q,g)};
  const P=yes(e).map(i=>({id:i,n:nm(i),a:avg(i),h:hc(M[i],hw(e))})).concat(gs(e).map(g=>({id:g.id,n:g.n,a:+g.a||0,h:g.w?+hw(e)||0:0,guest:true}))),T=teamN(p,P.length);if(!T)return{p,T:0,G:p.games,P};
  const k=id+JSON.stringify([p.rot,p.games,T,P]),d=memo[id]?.k===k?memo[id].d:(memo[id]={k,d:draft(P,T,p.rot?p.games:1,id)}).d;
  return{p,T,G:p.games,rot:p.rot,P,at:(q,g)=>d[p.rot?g:0][q.id]}}
function gteams(e,g){ // 게임마다 팀이 바뀌는 날, 한 게임의 팀 순위
  const a=Array.from({length:e.teams},(_,t)=>{const m=pl(e).filter(p=>tm(p,g)===t),v=m.filter(p=>good(p.s?.['g'+g]));return{team:t,m,k:v.length,sum:v.reduce((x,p)=>x+ +p.s['g'+g]+(p.h||0),0)}}).filter(t=>t.m.length);
  const same=a.every(t=>t.m.length===a[0].m.length);a.forEach(t=>{t.same=same;t.b=0;t.th=t.k?thOf(e,g,t.team):0;t.t=same?t.sum+t.th:t.k?Math.round((t.sum/t.k+t.th/t.m.length)*10)/10:0});const L=rank(a);L.done=a.every(t=>t.k===t.m.length);return L}
function duel(e,id){ // 팀전 몇 번 가운데 몇 번 1등
  const p=e.players?.[id];if(!p||!e.teams)return[0,0];
  if(isRot(e)){let n=0,w=0;for(let g=0;g<e.games;g++){const L=gteams(e,g);if(!L.done)continue;n++;if(L.find(t=>t.team===tm(p,g))?.r===1)w++}return[n,w]}
  const[c,t]=cnt(e);return c===t?[1,+(teams(e).find(t=>t.team===p.team)?.r===1)]:[0,0]}


/* 카드전: 이름, 종류, 효과 (진행자 룰시트와 같은 내용) */
const C={반대손:['a','첫 투구를 반대손으로 던져요.'],스탠스:['a','첫 투구를 우리가 정한 보드 번호에서 던져요.'],'스텝 금지':['a','첫 투구를 스텝 없이 제자리에서 던져요.'],하우스볼:['a','그 프레임을 우리가 고른 하우스볼로 던져요.'],'투구 방해':['a','첫 투구 때 말, 소리, 몸짓으로만 방해해요.'],방패:['d','우리 팀에 온 공격을 모두 무효로 해요.'],반사:['d','우리 팀에 온 공격을 공격한 팀에 되돌려요.'],교체:['d','받은 공격을 우리 팀 다른 선수가 대신 받아요.'],'9핀 인정':['d','첫 투구에서 처음 나온 9핀 하나를 스트라이크로 쳐요.'],리와인드:['d','우리 팀 1명이 투구 하나를 다시 던져요.']};
const shuffle=a=>{for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const myTeam=e=>e.players?.[S.me]?.team;
const bonus=(e,t)=>e.card?Object.values(e.tp?.[t]||{}).filter(x=>x==='O').length*(e.card.bonus??50):0;
/* 사이드. 바리: 각자 같은 돈을 걸고 등수대로 나눈다. 동점이면 겹친 등수의 몫을 합쳐 똑같이 나눈다.
   핀: 두 사람씩 점수 차이만큼, 1핀에 정한 금액을 진 사람이 준다 */
const DIV={w1:['1몰',[100]],w2:['1등 70%, 2등 30%',[70,30]],w3:['1등 50%, 2등 30%, 3등 20%',[50,30,20]],cu:['등수별 금액 정하기',[]]};
/* 개인 사이드와 토너먼트: 참가 인원에 따라 상금을 1등에서 3등까지 나눈다 */
const AUTO=n=>n<5?DIV.w1:n<8?DIV.w2:DIV.w3,inn=s=>Object.keys(s.p||{}).filter(i=>s.p[i]&&(!s.t||s.fee?.[i])); // 참가비를 낸 사람만 참가자로 친다
/* 돈을 이미 건 사람. 대진표가 시작된 토너먼트는 빠지면 상대가 올라가므로 묶어 두지 않는다 */
const tied=(e,i)=>Object.values(e.sides||{}).some(s=>s&&!s.off&&(s.t?s.fee?.[i]&&!(s.t==='br'&&s.draw):s.p?.[i]));
const prize=(s,n)=>{const q=s.d==='auto'?(s.t==='br'&&n>7?DIV.w2:AUTO(n))[1]:DIV[s.d][1],pot=s.amt*n,v=q.map(x=>Math.floor(pot*x/100/1000)*1000);v[0]+=pot-v.reduce((x,y)=>x+y,0);return v}; // 1,000원 단위로 나누고 남는 돈은 1등이 받는다
const prizeTx=(s,n)=>n<2?'':prize(s,n).map((v,i)=>v?`${i+1}등 ${won(v)}`:'').filter(Boolean).join(', ');
const need2=n=>Math.ceil(Math.log2(Math.max(2,n)));
/* 점수 방식: 'all' 총핀, 숫자는 그 게임 하나, {n} 은 1게임부터 n게임까지 게임마다 따로 (금액은 한 게임 몫) */
const isEach=g=>g==='each'||!!g?.n,gN=s=>isEach(s.g)?Math.min(6,+s.g.n||1):1,pay1=s=>s.amt*gN(s),parts=s=>isEach(s.g)?Array.from({length:gN(s)},(_,g)=>({...s,g})):[s];
/* 티어 핸디는 함께 겨루는 사람 가운데 가장 높은 티어가 0이고, 나머지는 표의 차이만큼 받는다. 에버가 없으면 0 */
/* 핸디: false 없음, true 팀전과 같은 기본 핸디, 배열은 만들 때의 티어 핸디 표(아이언부터 9칸 + 같은 티어 남자와 겨루는 여자 몫). 모두 게임당 점수 */
const TH=[55,45,35,25,20,15,10,5,0,7],isTh=s=>Array.isArray(s.hc),hname=s=>isTh(s)?'티어 핸디':s.hc?'기본 핸디':'핸디 없이',th0=()=>TH.map((v,i)=>num((acct().th||TH)[i]??v)||0);
const lady=(e,i)=>!!(e.players[i]?.w??M[i]?.w),big=(e,i)=>{const a=+e.players[i]?.a||0;return a?tier(a).i:-1};
const plus=(e,s,i,vs)=>{const p=e.players[i];if(!s.hc||!p)return 0;if(!isTh(s))return p.h||0;const t=big(e,i);if(t<0)return 0;const base=Math.min(...[i,...vs].map(j=>big(e,j)).filter(x=>x>=0).map(x=>+s.hc[x]||0));return(+s.hc[t]||0)-base+(lady(e,i)&&vs.some(j=>j!==i&&e.players[j]&&!lady(e,j)&&big(e,j)===t)?+s.hc[9]||0:0)};
/* 토너먼트 대진: 뽑은 번호 차례로 붙이고, 자리가 남으면 한 명씩 고르게 부전승을 준다. 한 라운드에 한 게임 */
function bracket(e,s){
  const D=s.draw,R=need2(D.length),M=2**(R-1),b=2**R-D.length,rounds=[];let k=0,cur=[];
  for(let i=0;i<M;i++){const bye=Math.floor((i+1)*b/M)>Math.floor(i*b/M);cur.push(bye?[D[k++],null]:[D[k++],D[k++]])}
  const at=(i,g,y)=>{const p=e.players?.[i],x=p?.s?.['g'+g];return!p?-1:good(x)?+x+plus(e,s,i,y?[y]:[]):null};
  for(let q=0;q<R;q++){const g=s.g+q;
    const L=cur.map(([x,y],i)=>{const bye=q===0&&y===null,m={x,y,bye,k:q+'-'+i,g,ha:x&&y?plus(e,s,x,[y]):0,hb:x&&y?plus(e,s,y,[x]):0,a:x?at(x,g,y):null,b:y?at(y,g,x):null,w:null};
      if(bye)m.w=x;else if(x&&y&&m.a!==null&&m.b!==null){if(m.a===m.b){const w=s.win?.[m.k];m.w=w===x||w===y?w:null;m.tie=true}else m.w=m.a>m.b?x:y}m.l=m.w&&!bye?(m.w===x?y:x):null;return m});
    rounds.push(L);cur=Array.from({length:L.length/2},(_,i)=>[L[2*i].w,L[2*i+1].w])}
  const f=rounds[R-1][0];return{rounds,R,no:Object.fromEntries(D.map((i,j)=>[i,j+1])),first:f.w,second:f.w?f.l:null}}
const isPin=s=>s.d==='pin',stake=s=>isPin(s)?(s.amt%100?`핀 ${won(s.amt)}`:`핀 ${s.amt/100}백`):s.amt%1000?won(s.amt):s.amt/1000+'바리',gname=g=>g==='all'?'총핀':isEach(g)?'게임당':(+g+1||1)+'게임';
const split_=s=>s.d==='cu'?s.a.map((x,i)=>x?`${i+1}등 ${won(x)}`:'').filter(Boolean).join(', '):DIV[s.d||'w1'][0]+(s.d==='w1'?' (1등이 모두)':'');
function sideOf(e,s){ // go: [주는 사람, 받는 사람, 금액, 핀 차이]
  const I=inn(s).filter(i=>e.players?.[i]),L=I.map(i=>{const p=e.players[i],c=calc(e,p),x=p.s?.['g'+s.g],h=plus(e,s,i,I)*(s.g==='all'?e.games:1);return{id:i,n:p.n,h,hc:!!s.hc,t:s.g==='all'?(c.c===e.games?c.raw+h:null):(good(x)?+x+h:null)}});
  if(L.length<2||L.some(x=>x.t===null))return null;
  if(!L.some(x=>x.h))L.forEach(x=>x.hc=false); // 핸디 받는 사람이 없으면 점수만 보인다
  rank(L);const net={},go=[];
  if(s.t){const v=prize(s,L.length),pot=s.amt*L.length;let rest=pot;L.forEach(x=>{const k=L.filter(y=>y.r===x.r).length,m=v.slice(x.r-1,x.r-1+k).reduce((x,y)=>x+y,0);x.get=k>1?Math.floor(m/k/1000)*1000:m;rest-=x.get});if(rest&&L[1].r>1){L[0].get+=rest;rest=0}return{L,net,go,pot,rest}}
  if(isPin(s)){L.forEach(x=>net[x.id]=0);L.forEach((x,i)=>L.slice(i+1).forEach(y=>{const d=x.t-y.t;if(d){go.push([y.id,x.id,d*s.amt,d]);net[x.id]+=d*s.amt;net[y.id]-=d*s.amt}}));return{L,net,go}}
  const pot=s.amt*L.length,q=s.d==='cu'?s.a:prize({...s,d:s.d||'w1'},L.length),all=q.reduce((x,y)=>x+y,0);let left=pot;
  L.forEach(x=>{const k=L.filter(y=>y.r===x.r).length;x.get=Math.floor(pot*q.slice(x.r-1,x.r-1+k).reduce((x,y)=>x+y,0)/all/k/10)*10;left-=x.get});
  L[0].get+=left;L.forEach(x=>net[x.id]=x.get-s.amt);
  const A=L.filter(x=>net[x.id]>0).map(x=>[x.id,net[x.id]]),B=L.filter(x=>net[x.id]<0).map(x=>[x.id,-net[x.id]]).reverse();
  for(let i=0,j=0;i<A.length&&j<B.length;){const m=Math.min(A[i][1],B[j][1]);go.push([B[j][0],A[i][0],m]);if(!(A[i][1]-=m))i++;if(!(B[j][1]-=m))j++}
  return{L,pot,net,go};
}
function settle(e){ // 같은 두 사람 사이의 돈만 서로 뺀다
  const o={};Object.values(e.sides||{}).forEach(s=>{if(!s||s.off||s.t)return;parts(s).forEach(q=>sideOf(e,q)?.go.forEach(([a,b,m])=>{const f=a<b;o[f?a+'|'+b:b+'|'+a]=(o[f?a+'|'+b:b+'|'+a]||0)+(f?m:-m)}))});
  return Object.entries(o).filter(x=>x[1]).map(([k,m])=>{const[a,b]=k.split('|');return m>0?[a,b,m]:[b,a,-m]}).sort((x,y)=>nmP(e,x[0]).localeCompare(nmP(e,y[0]),'ko')||y[2]-x[2]);
}
/* 정산할 두 사람마다 [주는 사람, 받는 사람, 줄 돈, 이미 준 돈]. 점수를 고쳐서 금액이 바뀌어도 이미 준 돈을 잊지 않는다 */
function owe(e){const P=e.paid||{},T=settle(e).map(([a,b,m])=>[a,b,m,(+P[a+'_'+b]||0)-(+P[b+'_'+a]||0)]);
  for(const k in P){const[a,b]=k.split('_'),was=(+P[k]||0)-(+P[b+'_'+a]||0);if(was>0&&!T.some(t=>t[0]===a&&t[1]===b||t[0]===b&&t[1]===a))T.push([a,b,0,was])}return T}
const boss=(e,s)=>op()||e.kind!=='정기전'&&s.by===S.me;
function brView(e,s,id){
  const B=bracket(e,s),me=S.me,hc=s.hc&&B.rounds.flat().some(m=>m.ha||m.hb),RN=q=>B.R-q===1?'결승':B.R-q===2?'준결승':`${2**(B.R-q)}강`;
  const row=(m,i,v,h)=>i?`<div class="${m.w===i?'w':m.w?'l':''} ${i===me?'me':''}"><i>${B.no[i]}</i><b>${esc(nmP(e,i))}</b><span>${m.bye?'':v===-1?'빠짐':v??''}</span>${hc&&m.x&&m.y&&!m.bye&&v!==-1?`<small>${v==null?`핸디 ${h?'+'+h:0}`:`본점수 ${v-h} <em>핸디 ${h?'+'+h:0}</em>`}</small>`:''}</div>`:`<div class="q"><i></i><b>${m.bye?'부전승':'대기'}</b><span></span></div>`;
  return`<div class="br ${hc?'h':''}" tabindex="0" role="group" aria-label="토너먼트 표">${B.rounds.map((L,q)=>`<div class="rd"><p>${RN(q)}<span>${s.g+q+1}게임</span></p><div class="ms">${L.map(m=>`<div class="m ${m.w?'done':''} ${S.drawn===id&&q===0?'pop':''}" data-m="${esc(id)}|${m.k}|${esc(m.w||'')}" style="--i:${+m.k.split('-')[1]}">${row(m,m.x,m.a,m.ha)}${row(m,m.y,m.b,m.hb)}</div>`).join('')}</div></div>`).join('')}</div>${B.rounds.flat().filter(m=>m.tie&&!m.w).map(m=>`<div class="tie"><p><b>${m.g+1}게임 ${esc(nmP(e,m.x))}, ${esc(nmP(e,m.y))} 동점</b> <span class="soft">${boss(e,s)?'한 프레임을 더 쳐서 이긴 사람을 눌러 주세요.':'승부가 나면 만든 사람이나 운영진이 눌러 줘요.'}</span></p>${boss(e,s)?`<div class="yn">${[m.x,m.y].map(i=>`<button data-a="bwin" data-v="${esc(id)}|${m.k}|${esc(i)}">${esc(nmP(e,i))} 승</button>`).join('')}</div>`:''}</div>`).join('')}`}
/* 친 점수, 핸디, 더한 점수를 나눠 보여 준다. 핸디 없는 게임은 점수만 */
const hTx=x=>x.hc?`<span class="hs"><span>본점수 <b>${x.t-x.h}</b></span><span>핸디 <b>${x.h?'+'+x.h:0}</b></span><span>합계 <b class="t">${x.t}</b></span></span>`:`<span class="soft">${x.t}점</span>`;
/* 총핀 현황: 점수가 다 들어오기 전에 지금 순위를 보여 준다. 먼저 적은 사람이 앞서 보이지 않게, 참가자가 모두 적은 게임까지만 더해서 견준다.
   정산(settle)은 그대로 모든 점수가 들어온 뒤에만 한다 */
function nowView(e,s,id){
  if(s.g!=='all')return'';const I=inn(s).filter(i=>e.players?.[i]),sc=(i,g)=>e.players[i].s?.['g'+g],has=(i,g)=>good(sc(i,g)),Gs=Array.from({length:e.games},(_,g)=>g);
  if(I.length<2||!I.some(i=>Gs.some(g=>has(i,g))))return'';
  let n=0;while(n<e.games&&I.every(i=>has(i,n)))n++;
  const r=n?sideOf({...e,games:n},s):null,L=r?r.L:I.map(i=>({id:i,n:nmP(e,i)})),top=r?.L[0],me=r&&L.find(x=>x.id===S.me),up=me&&[...L].reverse().find(x=>x.t>me.t),dn=me&&L.find(x=>x.t<me.t),
    late=n<e.games?I.filter(i=>!has(i,n)):[],some=late.length<I.length,pin=isPin(s),gt=(i,g)=>`<span class="nx">${g+1}게임 ${+sc(i,g)}</span>`;
  const row=x=>{const w=!r?0:pin?r.net[x.id]:x.get||0,more=Gs.filter(g=>g>=n&&has(x.id,g));return`<div class="row sl nw ${x.id===S.me?'me':''}" data-nw="${esc(id)}|${esc(x.id)}"><span><b>${r?x.r+'등 ':''}${esc(x.n)}</b><span class="soft">${Gs.filter(g=>g<n).map(g=>gt(x.id,g)).join(', ')}${r&&x.hc?`, <span class="nx">핸디 ${x.h?'+'+x.h:0}</span>`:''}${more.length?`${n?' / ':''}${more.map(g=>gt(x.id,g)).join(', ')}${n?' (아직 안 더함)':''}`:n?'':'아직 점수가 없어요'}</span>${w?`<span class="soft">이대로 끝나면 <b class="${w<0?'bad':'gold'}">${pin&&w>0?'+':''}${won(w)}</b></span>`:''}</span>${r?`<span class="nt"><b class="${x.r===1?'gold':''}">${x.t}</b><span class="soft">${x.t<top.t?`1등과 ${top.t-x.t}핀`:''}</span></span>`:''}</div>`};
  return`<div class="pins nwb"><p><b>${n?n===e.games?'모든 게임을 더한 현황':`${n}게임까지 현황`:'1게임 치는 중'}</b></p>${me?`<p class="soft">지금 <b class="gold">${me.r}등</b>이에요. ${up?`바로 위 ${esc(up.n)}님과 ${up.t-me.t}핀 차이예요.`:L[1].r===1?'1등이 동점이에요.':dn?`${esc(dn.n)}님보다 ${me.t-dn.t}핀 앞서요.`:''}</p>`:''}${L.map(row).join('')}
  ${late.length?`<p class="soft" style="margin-top:8px">${some?`${n+1}게임 점수를 기다리는 사람: ${late.map(i=>esc(nmP(e,i))).join(', ')}. 모두 적으면 ${n?`${n+1}게임까지 더해요.`:'순위가 나와요.'}`:`${n+1}게임 점수가 모두 들어오면 순위가 바뀌어요.`}</p>`:''}${s.open?'<p class="soft" style="margin-top:8px">아직 참가를 받고 있어서 참가자가 늘면 바뀌어요.</p>':''}</div>`}
/* 순위가 바뀌면 그 줄만 옛 자리에서 새 자리로 미끄러진다 */
let nwAt={};
function nwMove(quiet){const now={};V.querySelectorAll('[data-nw]').forEach(o=>{const k=o.dataset.nw,b=o.closest('.nwb'),y=o.offsetTop-b.offsetTop;now[k]=y;if(!quiet&&nwAt[k]!=null&&Math.abs(nwAt[k]-y)>20)mv(o,[{transform:`translateY(${nwAt[k]-y}px)`},{transform:'none'}],520)});nwAt=now}
function eachView(e,s,id){ // 게임마다 따로 매긴 등수와 받을 돈
  const got={},R=parts(s).map((q,g)=>{const r=sideOf(e,q);if(r)r.L.forEach(x=>{if(x.get)got[x.id]=(got[x.id]||0)+x.get});
    return`<div class="pins"><p><b>${g+1}게임</b></p>${r?[r.L.filter(x=>x.get||x.r===1),r.L.filter(x=>!x.get&&x.r>1)].map((Z,k)=>{const h=Z.map(x=>`<div class="row sl" ${x.r===1&&r.L[1].r>1?`data-cheer="${esc(id+'g'+g+x.id)}"`:''}><span><b>${x.r}등 ${esc(x.n)}</b> ${hTx(x)}</span><b class="gold">${x.get?won(x.get):''}</b></div>`).join('');return k&&Z.length?`<details class="fee"><summary>나머지 ${Z.length}명 점수</summary>${h}</details>`:h}).join('')+(r.rest?`<p class="soft">동점이라 ${won(r.rest)}이 남아요. 운영진이 정해 주세요.</p>`:''):'<p class="soft">점수를 기다리고 있어요.</p>'}</div>`});
  const T=Object.entries(got).sort((a,b)=>b[1]-a[1]);return R.join('')+(T.length?`<div class="pins"><p><b>지금까지 받을 돈</b></p>${T.map(([i,v])=>`<div class="row sl"><span>${esc(nmP(e,i))}</span><b class="gold">${won(v)}</b></div>`).join('')}</div>`:'')}
const thList=(e,s,I)=>{if(!isTh(s))return'';const br=s.t==='br',lo=Math.min(...I.map(i=>big(e,i)).filter(t=>t>=0).map(t=>+s.hc[t]||0));
  return`<details class="fee"><summary>티어 핸디 보기</summary>${br?'':I.length?I.map(i=>{const t=big(e,i),h=plus(e,s,i,I);return`<div class="row sl"><span><b>${esc(nmP(e,i))}</b> <span class="soft">${t<0?'에버 없음':TIER[t][1]}${t>=0&&(+s.hc[t]||0)===lo?', 기준':''}</span></span><b>${h?'+'+h:0}</b></div>`}).join(''):'<p class="soft">참가자가 정해지면 보여요.</p>'}<p class="soft" style="margin:8px 0">${br?'붙는 두 사람 가운데 높은 티어는 0점이고, 낮은 티어는 표의 차이만큼 받아요. 누가 몇 점을 받는지는 대진표에 나와요.':`참가한 사람 가운데 가장 높은 티어가 0점이고, 나머지는 표의 차이만큼 한 게임마다 받아요.${s.open?' 더 높은 티어가 들어오면 다시 계산돼요.':''}`} ${+s.hc[9]?(br?`같은 티어의 남자와 붙는 경기에서는 여자에게 ${+s.hc[9]}점을 더해요.`:`같은 티어의 남자가 있으면 여자에게 ${+s.hc[9]}점을 더해요.`):''}</p></details>`};
function entCard(e,s,id){ // 개인 사이드와 토너먼트. 참가비는 현금으로 받고, 받은 사람만 참가자로 넣는다
  const I=inn(s).filter(i=>e.players[i]),n=s.t==='br'&&s.draw?s.draw.length:I.length,W=Object.keys(s.p||{}).filter(i=>s.p[i]&&!s.fee?.[i]&&e.players[i]),b=boss(e,s),br=s.t==='br',me=S.me,can=!!e.players[me],who=e.kind==='정기전'?'운영진':nmP(e,s.by)+'님',ea=isEach(s.g),fee=pay1(s),B=br&&s.draw?bracket(e,s):null,r=!br&&!ea&&!s.open?sideOf(e,s):null,P=prize(s,Math.max(1,br&&s.draw?s.draw.length:n));
  const win=(l,i,v)=>`<div class="row sl"><span><b>${l} ${esc(nmP(e,i))}</b></span><b class="gold">${won(v)}</b></div>`,V=(t,i)=>`data-a="sact" data-v="${esc(id)}|${t}|${esc(i)}"`;
  const mine=!s.open||!can?'':I.includes(me)?'<p class="ok2"><b>참여 완료됐어요</b></p>':W.includes(me)?`<div class="ask"><b>참가비 ${won(fee)}을 ${esc(who)}에게 현금으로 주세요</b><span class="soft">${esc(who)}이 받고 참여 완료를 누르면 참가자로 들어가요.</span><button class="wide" ${V('leave',me)}>참여 취소</button></div>`:`<button class="${b?'':'go '}wide" ${V('join',me)}>참여하기</button>`;
  return`<div class="card"><div class="row"><h3>${esc(s.n)}</h3><span class="hb">${b?`<button class="bad qt" data-a="sdel" data-v="${esc(id)}">지우기</button>`:''}${howB(howKey(s))}</span></div><p class="soft">참가비 ${won(fee)}${ea?` (${gN(s)}게임, 게임마다 ${won(s.amt)})`:''}, ${br?`${s.g+1}게임부터`:gname(s.g)}, ${isTh(s)?`<span class="nobr">${hname(s)}${q_('th',id)}</span>`:hname(s)}</p>${hcBox(e,s,id)}${br&&s.open?'<p class="soft">번호를 뽑아 둘씩 겨루고, 이긴 사람만 다음 게임으로 올라가는 1대1 토너먼트예요.</p>':''}
  <p style="margin-top:8px"><b>${n}명</b> 참여, 모인 돈 <b>${won(fee*n)}</b></p>${n>1?`<p class="soft">${ea?'게임마다 ':''}${prizeTx(s,n)}</p>`:''}${mine}
  ${s.open&&!br?nowView(e,s,id):''}${s.open?b?`${W.filter(i=>i!==me).length||W.length?`<div class="pins"><p class="soft">참가비를 받았으면 참여 완료를 눌러 주세요.</p>${W.map(i=>`<div class="row" style="padding:4px 0"><b>${esc(nmP(e,i))}</b><button class="key" ${V('fee',i)}>참여 완료</button></div>`).join('')}</div>`:''}<details class="fee" ${S.fo===id?'open':''}><summary>직접 넣고 빼기</summary><div class="chips in">${pl(e).map(p=>`<button class="${I.includes(p.id)?'on':''}" aria-pressed="${I.includes(p.id)}" ${V(I.includes(p.id)?'leave':'fee',p.id)}>${esc(p.n)}</button>`).join('')}</div></details>${n>1?`<button class="wide ${W.length?'':'go'}" data-a="sstart" data-v="${esc(id)}">${br?`${n}명으로 번호 뽑기`:`${n}명으로 참가 마감하기`}</button>`:''}`:n?`<p class="soft" style="margin-top:8px">${I.map(i=>esc(nmP(e,i))).join(', ')}</p>`:''
  :`${ea?eachView(e,s,id):B?brView(e,s,id)+(B.first?champ(id+B.first,'우승',nmP(e,B.first),won(P[0]))+(P[1]&&B.second?`<div class="pins">${win('준우승',B.second,P[1])}</div>`:''):''):r?(r.L[1].r>1?champ(id+r.L[0].id,'1등',r.L[0].n,won(r.L[0].get),hTx(r.L[0])):'')+r.L.slice(r.L[1].r>1?1:0).map(x=>`<div class="row sl"><span><b>${x.r}등 ${esc(x.n)}</b> ${hTx(x)}</span><b class="${x.get?'gold':''}">${x.get?won(x.get):''}</b></div>`).join('')+(r.rest?`<p class="soft" style="margin-top:8px">동점이라 ${won(r.rest)}이 남아요. 운영진이 정해 주세요.</p>`:''):nowView(e,s,id)||`<p style="margin-top:8px">${I.map(i=>esc(nmP(e,i))).join(', ')}</p><p style="margin-top:8px"><b>점수가 다 들어오면 등수가 나와요</b></p>`}${thList(e,s,I)}${b?`<button class="wide" data-a="sact" data-v="${esc(id)}|reopen">${br?'참가부터 다시 하기':'참가 다시 받기'}</button>`:''}`}</div>`}
/* 만들거나 시작한 뒤에도 핸디를 바꾼다. 점수, 참가자, 대진표는 그대로다 */
const hcOf=s=>isTh(s)?'t':s.hc?'b':'n',hcBox=(e,s,id)=>boss(e,s)?`<details class="fee"><summary>핸디 바꾸기</summary><div class="seg k-hc">${[['n','없이'],...(s.hc===true||pl(e).some(p=>+p.h)?[['b','기본 핸디']]:[]),['t','티어 핸디']].map(([v,t])=>btn('shc',id+'|'+v,t,hcOf(s)===v)).join('')}</div><p class="soft" style="margin:8px 0">적은 점수는 그대로 두고 순위와 상금만 다시 계산해요.</p></details>`:'';
/* 핸디를 바꾸면 승패가 달라지는, 이미 끝난 대진 */
const flips=(e,s,hc)=>{if(s.t!=='br'||!s.draw)return[];const N=bracket(e,{...s,hc}).rounds.flat();return bracket(e,s).rounds.flat().filter(m=>m.w&&!m.bye).map(m=>[m,N.find(x=>x.k===m.k)]).filter(([m,n])=>n.x===m.x&&n.y===m.y&&n.w!==m.w)};
const nmP=(e,i)=>e.players?.[i]?.n||'빠진 사람';

/* 화면 조각 */
const btn=(a,v,t,on,x='')=>`<button data-a="${a}" data-v="${esc(v)}" class="${on?'on':''}" aria-pressed="${!!on}" ${x}>${t}</button>`;
const seg=(k,o)=>`<div class="seg k-${k}">${o.map(([v,t])=>btn('set',v,t,S.f[k]===v,`data-k="${k}"`)).join('')}</div>`;
const inp=(k,t,x='',v=S.f[k])=>`<label>${t}<input id="f-${k}" data-f="${k}" value="${esc(v)}" ${x}></label>`;
const sel=(k,t,o)=>`<label>${t}<select id="f-${k}" data-f="${k}">${o.map(([v,n])=>`<option value="${esc(v)}" ${String(S.f[k])===String(v)?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`;
/* 시간 고르기: 시계 창 대신 칸을 누르면 그 아래에 오전·오후, 시, 분이 펴지고 위아래로 밀어 고른다. 가운데 줄에 온 값이 바로 담긴다.
   미는 일은 브라우저의 스크롤(scroll-snap)에 맡긴다. 분은 5분씩이고, 예전에 7분처럼 적은 일정은 그 분도 함께 보여 준다 */
const TMH=48,tmP=v=>{const[h,m]=(/^\d\d:\d\d/.test(v)?v:'19:00').split(':').map(Number);return{p:h>11?1:0,h:h%12||12,m}},tmT=v=>{if(!v)return'시간 고르기';const t=tmP(v);return`${t.p?'오후':'오전'} ${t.h}:${String(t.m).padStart(2,'0')}`};
const tmC=(k,t,L,now)=>{const i=L.findIndex(x=>x[0]===now);return`<div class="wl" role="spinbutton" tabindex="0" data-w="${k}" aria-label="${t}" aria-valuemin="0" aria-valuemax="${L.length-1}" aria-valuenow="${i}" aria-valuetext="${L[i][1]}">${L.map(([v,x],j)=>`<div data-x="${v}" class="${j===i?'on':''}">${x}</div>`).join('')}</div>`};
const tmW=()=>{const t=tmP(S.f.time),M=[...new Set([...Array.from({length:12},(_,i)=>i*5),t.m])].sort((a,b)=>a-b);return`<div class="wls">${tmC('p','오전 오후',[[0,'오전'],[1,'오후']],t.p)}${tmC('h','시',Array.from({length:12},(_,i)=>[i+1,i+1+'시']),t.h)}${tmC('m','분',M.map(m=>[m,String(m).padStart(2,'0')+'분']),t.m)}</div><div class="yn"><button data-a="tmx">시간 비우기</button><button data-a="tmo">시간 접기</button></div>`};
const tmI=t=>`<div class="tmf"><span id="tml">${t}</span><button id="f-time" data-a="tmo" value="${esc(S.f.time)}" aria-labelledby="tml tmt" aria-expanded="${!!S.f.tw}" aria-controls="tmw"><span id="tmt">${tmT(S.f.time)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div>`,tmB=()=>`<div id="tmw" role="group" aria-label="시간 고르기" ${S.f.tw?'':'hidden'}>${S.f.tw?tmW():''}</div>`;
const tmPut=()=>{const b=$('f-time');if(b){b.value=S.f.time;$('tmt').textContent=tmT(S.f.time);b.setAttribute('aria-expanded',!!S.f.tw)}},tmAt=()=>document.querySelectorAll('#tmw .wl').forEach(w=>{w.scrollTop=w.getAttribute('aria-valuenow')*TMH});
document.addEventListener('scroll',e=>{const w=e.target;if(!w.dataset?.w||!S.f?.tw||!w.clientHeight)return;const i=Math.max(0,Math.min(w.children.length-1,Math.round(w.scrollTop/TMH)));if(i===+w.getAttribute('aria-valuenow'))return;
  w.querySelector('.on')?.classList.remove('on');const o=w.children[i];o.classList.add('on');w.setAttribute('aria-valuenow',i);w.setAttribute('aria-valuetext',o.textContent);
  const q=k=>+document.querySelector(`#tmw [data-w=${k}] .on`).dataset.x;S.f.time=String(q('h')%12+q('p')*12).padStart(2,'0')+':'+String(q('m')).padStart(2,'0');tmPut()},true);
document.addEventListener('click',e=>{const o=e.target.closest?.('.wl>div');if(o)o.parentNode.scrollTo({top:[...o.parentNode.children].indexOf(o)*TMH,behavior:still()?'auto':'smooth'})});
document.addEventListener('keydown',e=>{const w=e.target;if(!w.dataset?.w)return;const n=w.children.length-1,i=Math.round(w.scrollTop/TMH),j={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:n}[e.key];if(j==null)return;e.preventDefault();w.scrollTop=Math.max(0,Math.min(n,j))*TMH});
const stp=(k,t,by,lo,hi,suf='')=>{const v=S.f[k],b=(d,s,w)=>`<button data-a="step" data-k="${k}" data-v="${d*by}|${lo}|${hi}" aria-label="${t} ${w}" ${(d<0?+v<=lo:+v>=hi)?'disabled':''}>${s}</button>`;return`<div class="stp"><label for="f-${k}">${t}</label><div>${b(-1,'−','줄이기')}<input id="f-${k}" ${suf?'readonly tabindex="-1"':`data-f="${k}" ${by>9?MON:NUM}`} value="${esc(v)}${suf}" placeholder="0">${b(1,'+','늘리기')}</div></div>`};
const NUM='inputmode="numeric" maxlength="3" autocomplete="off"',MON='inputmode="numeric" maxlength="8" autocomplete="off"';
const save=(a,t)=>`<p style="margin:24px 0 8px"><button class="go" data-a="${a}">${t}</button></p><button data-a="cancel" style="width:100%">취소</button>`;
const INFO=()=>inp('phone','핸드폰 번호','inputmode="numeric" maxlength="13" autocomplete="tel" placeholder="01012345678"')+inp('birth','생년월일 8자리','inputmode="numeric" maxlength="8" autocomplete="off" placeholder="19900101"');
const infoBad=f=>f.phone&&!telOk(f.phone)?(no('핸드폰 번호를 확인해 주세요.','phone'),1):f.birth&&!iso(f.birth)?(no('생년월일을 19900101처럼 8자리로 적어 주세요.','birth'),1):0,infoOf=id=>({phone:D.info[id]?.phone||'',birth:(D.info[id]?.birth||'').replace(/-/g,'')});
const mlist=()=>Object.entries(M).map(([id,m])=>({id,...m})).sort((a,b)=>a.n.localeCompare(b.n,'ko'));
/* 벙 점수를 에버에 넣을지 운영진이 정하는 카드 */
function everCard(e){
  if(gst()||e.kind!=='벙'||!e.players||e.date>day()||!cnt(e)[0])return'';const n=pl(e).filter(p=>!p.guest&&calc(e,p).c).length;
  if(!op())return`<p class="soft" style="margin-top:16px">${e.ever==='ok'?'운영진이 승인해서 에버에 들어간 점수예요.':e.ever==='no'?'에버에는 들어가지 않는 점수예요.':'운영진이 승인하면 이 점수도 에버에 들어가요. 따로 말하지 않아도 운영진 화면에 승인할 벙으로 나와요.'}</p>`;
  return`<div class="card" style="margin-top:16px">${e.ever==='ok'?`<b class="ct">에버에 들어간 벙이에요</b><span class="soft">${n}명의 에버와 티어에 이 점수가 들어가 있어요.</span><button class="wide" data-a="ever" data-v="no">에버에서 빼기</button>`:e.ever==='no'?`<b class="ct">에버에 넣지 않은 벙이에요</b><button class="wide" data-a="ever" data-v="ok">에버에 넣기</button>`:`<b class="ct">이 벙 점수를 에버에 넣을까요?</b><span class="soft">넣으면 ${n}명의 에버와 티어가 바뀌어요. 핸디 없이 친 점수만 들어가요.</span><div class="yn" style="margin-top:12px"><button data-a="ever" data-v="no">넣지 않기</button><button data-a="ever" data-v="ok" class="key">에버에 넣기</button></div>`}</div>`}
const cnt=e=>{const p=pl(e);return[p.reduce((a,x)=>a+calc(e,x).c,0),p.length*(e.games||0)]};
/* 점수를 적는 중: 오늘 일정이고 점수가 하나라도 있는데 아직 다 안 들어온 때 */
const liveOn=e=>{if(!e.players||e.date!==day())return false;const[c,t]=cnt(e);return c>0&&c<t};
/* 끝난 일정: 날짜가 지났거나, 오늘 일정인데 점수가 다 들어온 때 */
const over=e=>{if(e.date!==day())return e.date<day();const[c,t]=e.players?cnt(e):[0,0];return t>0&&c===t},END='<span class="chip end">종료</span>';
/* 지금 볼 게임과 그 점수를 아직 안 적은 사람. 게임마다 팀이 바뀌면 보고 있는 게임, 아니면 덜 적힌 첫 게임 */
const late=e=>{const L=pl(e),m=g=>L.filter(p=>!good(p.s?.['g'+g]));let g=Math.min(S.g||0,e.games-1);if(!isRot(e)){g=0;while(g<e.games-1&&!m(g).length)g++}return{g,n:L.length,L:m(g)}};
const evs=()=>Object.entries(E).map(([id,e])=>({id,...e}));
const next=()=>evs().filter(e=>e.date>=day()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
const past=()=>evs().filter(e=>e.date<day()).sort((a,b)=>b.date.localeCompare(a.date));
const yes=e=>Object.entries(e.rsvp||{}).filter(x=>x[1]==='yes'&&M[x[0]]).map(x=>x[0]);
const when0=e=>`${kday(e.date)} ${e.time||''}${e.place?', '+e.place:''}`,when=e=>esc(when0(e));
const mine=()=>Object.entries(D.bills).filter(([,b])=>S.me in b.p&&b.p[S.me]!=='ok').map(([id,b])=>({id,...b}));
/* 토스 앱의 송금 화면을 은행, 계좌, 금액을 채워서 연다. 돈은 토스에서 본인이 확인하고 보낸다 */
const tossUrl=n=>'supertoss://send?bank='+encodeURIComponent(acct().bank)+'&accountNo='+String(acct().no).replace(/\D/g,'')+(n?'&amount='+n:'');
const phone=/Android|iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.maxTouchPoints>1;
function openToss(n){if(!acct().no)return;if(!phone)return toast('토스 송금은 폰에서만 열려요. 계좌를 복사해 주세요.');location.href=tossUrl(n);setTimeout(()=>{if(!document.hidden)toast('토스가 안 열리면 계좌를 복사해서 보내 주세요.')},2500)}
const feeOf=e=>e.kind==='정기전'?+e.fee||0:0,owes=e=>feeOf(e)&&e.rsvp?.[S.me]==='yes'&&e.pay?.[S.me]!=='ok';
const acLine=()=>`<p class="soft" style="margin-top:4px">${esc(acct().bank)} ${esc(acct().no)} ${esc(acct().who||'')}</p>`;
function payCard(e,id,home){
  const f=feeOf(e),st=e.pay?.[S.me];if(!f||e.rsvp?.[S.me]!=='yes'&&!st||home&&st==='ok')return'';const dt=home?`<p class="soft" style="margin-top:4px">${esc(kday(e.date).replace(day().slice(0,4)+'년 ',''))} ${esc(e.time||'')}</p>`:'';
  if(e.rsvp?.[S.me]!=='yes'&&e.date>=day())return`<div class="card"><div class="row"><b class="ct">참석자에서 빠졌어요</b><span class="n">${won(f)}</span></div><p class="soft" style="margin-top:4px">보낸 참가비는 운영진에게 말해 주세요.</p>${st==='sent'?`<button class="wide" data-a="epay" data-v="${esc(id)}">송금 완료 취소</button>`:''}</div>`;
  if(st==='ok')return`<div class="card"><div class="row"><b class="ct">참가비를 냈어요</b><span class="n">${won(f)}</span></div></div>`;
  if(st==='sent')return`<div class="card"><div class="row"><b class="ct">${home?esc(e.title||e.kind)+' ':''}송금 완료를 알렸어요</b><span class="n">${won(f)}</span></div>${dt}<p class="soft" style="margin-top:4px">운영진이 입금을 확인하면 회비 화면의 내가 낸 돈에 나와요.</p><button class="wide" data-a="epay" data-v="${esc(id)}">송금 완료 취소</button></div>`;
  if(!acct().no)return`<div class="card"><div class="row"><b class="ct">참가비를 내 주세요</b><span class="n">${won(f)}</span></div><p class="soft" style="margin-top:4px">운영진이 아직 계좌를 적지 않았어요.</p></div>`;
  const did=S.tossed===id;return`<div class="card"><div class="row"><b class="ct">${home?esc(e.title||e.kind)+' ':''}참가비를 보내 주세요</b><span class="n">${won(f)}</span></div>${dt}${acLine()}<button class="wide ${did?'':'go'}" data-a="toss" data-v="${f}|${esc(id)}">토스로 보내기</button><div class="yn" style="margin-top:8px"><button data-a="acct">계좌 복사</button><button class="${did?'go':'key'}" data-a="epay" data-v="${esc(id)}">송금 완료</button></div></div>`}
function payList(e,id){ // 운영진이 확인하는 목록
  const f=feeOf(e);if(!f||!op())return'';const I=mlist().filter(m=>e.rsvp?.[m.id]==='yes'||e.pay?.[m.id]),o={sent:0,ok:2},ok=I.filter(m=>e.pay?.[m.id]==='ok').length;if(!I.length)return'';const In=I.filter(m=>e.rsvp?.[m.id]==='yes'),okIn=In.filter(m=>e.pay?.[m.id]==='ok').length,out=I.length-In.length;
  return`<details class="card" data-pay="${esc(id)}" ${S.po===id?'open':''}><summary><b>참가비 확인</b> <span class="soft">참석자 ${In.length}명 중 ${okIn}명, ${won(ok*f)} 들어옴${out?`. 빠진 사람 ${out}명도 아래에 있어요`:''}</span><div class="bar"><i style="width:${In.length?okIn/In.length*100:0}%"></i></div></summary>${I.sort((x,y)=>(o[e.pay?.[x.id]]??1)-(o[e.pay?.[y.id]]??1)).map(m=>{const s=e.pay?.[m.id];return`<div class="row" style="padding:4px 0"><span>${esc(m.n)} <span class="soft">${e.rsvp?.[m.id]!=='yes'?'참석자에서 빠졌어요':s==='sent'?'보냈다고 했어요':s==='ok'?'':'아직'}</span></span>${btn('eok',id+'|'+m.id,s==='ok'?'확인됨 ✓':'입금 확인',s==='ok')}</div>`}).join('')}</details>`}
/* 참가비 카드(payCard)와 같은 모양, 같은 말: 토스로 보내기가 먼저, 보낸 뒤에 송금 완료 */
const billCard=b=>{const did=S.tossed==='b:'+b.id,sent=b.p[S.me]==='sent',due=b.due?`<p class="soft" style="margin-top:4px">${esc(kday(b.due))}까지</p>`:'',top=t=>`<div class="card"><div class="row"><b class="ct">${esc(b.t)}${t}</b><span class="n">${won(b.amt)}</span></div>`;
  if(sent)return`${top(' 송금 완료를 알렸어요')}<p class="soft" style="margin-top:4px">운영진이 입금을 확인하면 아래 내가 낸 돈에 나와요.</p><button class="wide" data-a="sent" data-v="${esc(b.id)}">송금 완료 취소</button></div>`;
  return`${top('')}${due}${acct().no?`${acLine()}<button class="wide ${did?'':'go'}" data-a="toss" data-v="${b.amt}|b:${esc(b.id)}">토스로 보내기</button>`:'<p class="soft" style="margin-top:4px">운영진이 아직 계좌를 적지 않았어요.</p>'}<div class="yn" style="margin-top:8px">${acct().no?'<button data-a="acct">계좌 복사</button>':''}<button class="${did?'go':'key'}" data-a="sent" data-v="${esc(b.id)}">송금 완료</button></div></div>`};
const md=d=>`${+d.slice(5,7)}월 ${+d.slice(8)}일`;
/* 화면마다 머리띠 탭(T), 요약 카드(Q), 내용(B)을 돌려준다 */
/* 티어: 에버 구간, 이름, 색, 어두운 색. 기준은 여기 한곳에만 둔다 */
/* 티어: 에버 구간에 따라 정한다. 뱃지는 직접 그린 그림이다 */
const TIER=[[0,'아이언','#a49c94'],[130,'브론즈','#e0965f'],[145,'실버','#cbd6e2'],[160,'골드','#f5c451'],[170,'에메랄드','#43d694'],[180,'다이아','#7cc4ff'],[190,'마스터','#c68bff'],[200,'그랜드마스터','#ff6a5e'],[215,'챌린저','#ffe08a']];
/* 다이아까지는 셋으로 나눈다. 숫자가 작을수록 높다. 마스터부터는 나누지 않는다 */
const STEP=TIER.flatMap((t,i)=>i>5?[[t[0],i,0]]:[[0,110,120],[130,135,140],[145,150,155],[160,163,167],[170,173,177],[180,183,187]][i].map((lo,k)=>[lo,i,3-k])),tierName=(i,d)=>TIER[i][1]+(d?' '+d:'');
/* 금속 다섯 톤(밝은 쪽부터), 가운데 보석 세 톤, 날개 톤 */
const TONE=[
  {m:['#cfc8c0','#9b938b','#6d655e','#453f3a','#26221f'],g:['#6b645d','#453f3a','#26221f']},
  {m:['#ffd3a8','#dd9258','#a8602f','#6d3a1a','#3a1d0c'],g:['#9a5228','#5f3014','#341807']},
  {m:['#ffffff','#cdd8e4','#91a0b0','#5b6877','#2f3945'],g:['#7a8da1','#46566a','#232e3b']},
  {m:['#fff6cf','#ffd763','#d69a24','#8f5d0e','#4a2e05'],g:['#c2791a','#7c4308','#3f2003']},
  {m:['#e2fff1','#63e8ab','#1fa56c','#0d6a46','#053624'],g:['#25c988','#0c7a52','#043a28']},
  {m:['#f2fbff','#96d6ff','#3f92e0','#1f58a6','#0d2b5c'],g:['#4fb0ff','#1c5fc0','#0b2a66']},
  {m:['#f8ebff','#d3a2ff','#9352e0','#5b279e','#2c0f55'],g:['#b065ff','#6322b8','#2c0a60']},
  {m:['#ffe6df','#ff8472','#dc3535','#8c1519','#45070b'],g:['#ff5a4a','#a5141c','#4b0509']},
  {m:['#fffbe3','#ffe07a','#e2a62c','#96620f','#4c2f05'],g:['#4b9bff','#1746b8','#081c5e'],w:['#e8f4ff','#7fbcff','#2f74e6','#173f9e','#0a1f57']}];
const badgeDefs=()=>{
  const N=n=>+n.toFixed(1),P=a=>a.map((p,i)=>(i?'L':'M')+N(p[0])+' '+N(p[1])).join('')+'z',mir=s=>`<g transform="matrix(-1 0 0 1 96 0)">${s}</g>`;
  const lin=(id,c,x='0',y='0',X='0',Y='1')=>`<linearGradient id="${id}" x1="${x}" y1="${y}" x2="${X}" y2="${Y}">${c.map((k,i)=>`<stop offset="${N(i/(c.length-1))}" stop-color="${k}"/>`).join('')}</linearGradient>`;
  // 깃털 한 장: 뿌리에서 각도 a로 뻗는 칼날. 위쪽 면은 밝고 아래쪽 면은 어둡다
  const blade=(rx,ry,a,L,w,i,k)=>{const c=Math.cos(a),s=-Math.sin(a),q=(d,o)=>[rx-d*c+o*s,ry+d*s+o*c],tip=q(L,-w*.55),A=q(0,-w*.5),B=q(L*.55,-w*.95),C=q(L*.6,w*.45),D=q(0,w*.55),M=q(0,0),M2=q(L*.55,-w*.15);
    return`<path d="${P([A,B,tip,M2,M])}" fill="url(#w${i}a)"/><path d="${P([M,M2,tip,C,D])}" fill="url(#w${i}b)"/><path d="${P([A,B,tip,C,D])}" fill="none" stroke="${k}" stroke-width="1" stroke-linejoin="round"/>`};
  const SH=[ // 방패: 바깥, 안쪽 테, 가운데
    ['M26 24h44v27c0 15-9 24-22 31-13-7-22-16-22-31z','M31 29h34v22c0 12-6.500 19-17 25-10.500-6-17-13-17-25z','M34 32h28v19c0 10-5 16-14 21.300C39 67 34 61 34 51z'],
    ['M24 25l24-8 24 8v26c0 16-10 25-24 33-14-8-24-17-24-33z','M29 29l19-6.400L67 29v22c0 13-7.500 20.500-19 27.300C36.500 71.500 29 64 29 51z','M32.500 32 48 26.600 63.500 32v19c0 11-5.800 17.600-15.500 23.600C38.300 68.600 32.500 62 32.500 51z'],
    ['M48 14l25 13v29L48 86 23 56V27z','M48 20l20 10.300v23.900L48 78.500 28 54.200V30.300z','M48 24.500l16.200 8.300v20L48 72.500 31.800 52.800v-20z'],
    ['M48 17l9 6 17-1-2 30c-1 14-11 22-24 33-13-11-23-19-24-33l-2-30 17 1z','M48 23l7.500 4.700 13-.6-1.600 24.500c-.8 11-8.900 17.400-18.900 26.200-10-8.800-18.100-15.200-18.900-26.200l-1.600-24.500 13 .6z','M48 27.300l6.500 3.900 10-.4-1.300 20.600c-.7 9-7 14.200-15.200 21.600-8.200-7.400-14.500-12.600-15.200-21.600l-1.300-20.600 10 .4z']];
  const shp=[0,0,1,1,2,2,3,3,3],WG=[[],[],[[.25,20,8]],[[.05,20,8],[.5,25,9]],[[-.05,20,8],[.38,26,9],[.8,23,8]],[[-.1,22,8],[.28,29,9],[.68,31,9]],[[-.2,21,8],[.14,29,9],[.48,34,10],[.84,33,9]],[[-.3,21,8],[.02,30,9],[.34,36,10],[.66,38,10],[.98,35,9]],[[-.42,20,8],[-.1,27,9],[.2,33,10],[.5,37,11],[.8,38,10],[1.080,34,9]]];
  const crown=(i,t)=>{const h=i-5,pts=i===6?[[33,23],[31,10],[40,15],[48,5],[56,15],[65,10],[63,23]]:i===7?[[31,23],[27,8],[37,13],[41,4],[48,1],[55,4],[59,13],[69,8],[65,23]]:[[30,23],[24,6],[35,12],[39,2],[48,9],[48,-3],[48,9],[57,2],[61,12],[72,6],[66,23]];
    const c=i===7?[[31,23],[27,8],[37,14],[42,3],[48,12],[54,3],[59,14],[69,8],[65,23]]:i===8?[[30,23],[23,7],[35,14],[39,2],[45,11],[48,-1],[51,11],[57,2],[61,14],[73,7],[66,23]]:pts,tips=c.filter((p,j)=>j%2===1);
    return`<path d="${P(c)}" fill="url(#m${i})" stroke="${t.m[4]}" stroke-width="1.200" stroke-linejoin="round"/><path d="M${c[0][0]+1} 18.500h${c.at(-1)[0]-c[0][0]-2}l-.6 4.500h-${c.at(-1)[0]-c[0][0]-3}z" fill="${t.m[3]}"/>${[-1,0,1].map(k=>`<path d="M${48+k*(8+h)} 18.200l2.300 2.500-2.300 2.500-2.300-2.500z" fill="${i===8?(k?'#7fbcff':'#ff6b6b'):'#fff'}"/>`).join('')}${tips.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="${i===8?2.200:1.700}" fill="${t.m[0]}" stroke="${t.m[3]}" stroke-width=".7"/>`).join('')}`};
  return TIER.map((_,i)=>{const t=TONE[i],w=t.w||t.m,s=SH[shp[i]];
    const defs=lin('m'+i,[t.m[0],t.m[1],t.m[2],t.m[1],t.m[3]],0,0,1,1)+lin('r'+i,[t.m[4],t.m[3],t.m[1]],0,0,1,1)+lin(`w${i}a`,[w[0],w[1],w[2]],0,0,1,.6)+lin(`w${i}b`,[w[2],w[3]],0,0,1,1)+`<radialGradient id="g${i}" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="${t.g[0]}"/><stop offset=".55" stop-color="${t.g[1]}"/><stop offset="1" stop-color="${t.g[2]}"/></radialGradient>`+(i>5?`<radialGradient id="h${i}"><stop offset="0" stop-color="${t.g[0]}" stop-opacity=".75"/><stop offset="1" stop-color="${t.g[0]}" stop-opacity="0"/></radialGradient>`:'')+`<clipPath id="c${i}"><path d="${s[2]}"/></clipPath>`;
    const wing=WG[i].slice().reverse().map(([a,L,W])=>blade(30,i<4?54:56,a,L,W,i,w[4])).join('');
    const halo=i>5?`<circle cx="48" cy="46" r="47" fill="url(#h${i})"/>`:'';
    const facet=`<g clip-path="url(#c${i})">${i>=4?`<path d="M48 20 24 34l24 14 24-14z" fill="#fff" opacity=".16"/><path d="M48 48v40L20 52V34z" fill="#fff" opacity=".07"/>`:'<path d="M48 10H10v80h38z" fill="#fff" opacity=".07"/>'}<path d="M48 48l30-16v60H48z" fill="#000" opacity=".2"/><path d="M20 12h56v18C62 41 40 43 24 38z" fill="#fff" opacity=".13"/></g>`;
    const pin=`<path d="M48 31.500c3.700 0 5.300 3 4.800 6.200-.5 3-1.900 4.600-1.500 7.600.6 4.600 4.500 6.300 4.500 12.600 0 3.300-1 6-2.300 8h-11c-1.300-2-2.300-4.700-2.300-8 0-6.300 3.900-8 4.500-12.600.4-3-1-4.600-1.500-7.600-.5-3.200 1.100-6.200 4.800-6.200z"`;
    const mark=`${pin} transform="translate(1.200 1.600)" fill="#000" opacity=".35"/>${pin} fill="#fff"/><path d="M50.500 32.200c2.300.9 2.700 3.300 2.300 5.500-.5 3-1.900 4.600-1.500 7.600.6 4.600 4.500 6.300 4.500 12.600 0 3.300-1 6-2.300 8h-4.700c1.800-4 2.300-8.500.7-13-1.300-3.700-2.300-6.300-.8-9.700 1.300-3 2.400-7 1.800-11z" fill="${t.m[2]}" opacity=".45"/><path d="M45 41.300h6l-.4 2.600h-5.200z" fill="${i===8?'#e5484d':t.m[2]}"/>`;
    const top=i===0?[[31,29],[65,29],[33,50],[63,50]].map(p=>`<circle cx="${p[0]-(p[0]<48?2.300:-2.300)}" cy="${p[1]-1.500}" r="1.500" fill="${t.m[0]}" stroke="${t.m[4]}" stroke-width=".6"/>`).join('')+`<path d="M66 24l-4 8 3 2-4 7" fill="none" stroke="${t.m[4]}" stroke-width="1.300"/>`
      :i===1?`<path d="M34 19h28l4 5-3 5H33l-3-5z" fill="url(#m1)" stroke="${t.m[4]}"/><path d="M48 20.500l3.500 3.500-3.500 3.500-3.500-3.500z" fill="${t.g[2]}"/>`
      :i===2?`<path d="M48 8l7 8 9 3-6 7H38l-6-7 9-3z" fill="url(#m2)" stroke="${t.m[4]}"/><path d="M48 14l4 5-4 5-4-5z" fill="${t.g[1]}"/>`
      :i===3?`<path d="M48 4l4.300 8.700 9.600 1.400-7 6.800 1.700 9.600L48 26l-8.600 4.500 1.700-9.600-7-6.800 9.600-1.400z" fill="url(#m3)" stroke="${t.m[4]}"/><path d="M48 4v22l-8.600 4.500 1.700-9.600-7-6.800 9.600-1.400z" fill="#fff" opacity=".28"/>`
      :i<6?`${i===5?`<path d="M35 23l-5-11 9 6zM61 23l5-11-9 6z" fill="url(#w5a)" stroke="${t.m[4]}" stroke-width=".8"/>`:''}<path d="M48 3l9 10-9 14-9-14z" fill="url(#g${i})" stroke="${t.m[0]}" stroke-width="1.600"/><path d="M48 3v24l-9-14z" fill="#fff" opacity=".35"/><path d="M48 3l9 10H39z" fill="#fff" opacity=".3"/>`:crown(i,t);
    const foot=i<3?'':`<path d="M48 ${i<4?76:78}l${i>5?6:5} 6-${i>5?6:5} ${i>5?9:7}-${i>5?6:5}-${i>5?9:7}z" fill="${i===8?'#7fbcff':t.m[1]}" stroke="${t.m[4]}" stroke-width="1"/><path d="M48 ${i<4?76:78}v${i>5?15:13}l-${i>5?6:5}-${i>5?9:7}z" fill="#fff" opacity=".35"/>`;
    return`<defs>${defs}</defs><symbol id="bd${i}" viewBox="0 -2 96 98" overflow="visible">${halo}${wing}${mir(wing)}<path d="${s[0]}" fill="url(#m${i})" stroke="${t.m[4]}" stroke-width="1.600" stroke-linejoin="round"/><path d="${s[1]}" fill="url(#r${i})"/><path d="${s[2]}" fill="url(#g${i})"/>${facet}${mark}${top}${foot}</symbol>`}).join('')};
const badgeSvg=(i,d)=>`<svg class="bd" viewBox="0 -2 96 98" aria-hidden="true"><use href="#bd${i}"/>${d?`<path d="M60 60h26v17c0 8-6 12-13 16-7-4-13-8-13-16z" fill="#0c0d10" stroke="${TONE[i].m[1]}" stroke-width="2.500" stroke-linejoin="round"/><text x="73" y="83.500" text-anchor="middle" font-size="23" font-weight="800" style="fill:${TONE[i].m[0]}">${d}</text>`:''}</svg>`;
/* 게스트: 티어 방패와 헷갈리지 않게 목에 거는 출입증 모양으로 그린다 */
const guestArt=()=>{const pin='M48 38c4.600 0 6.600 3.700 6 7.700-.6 3.700-2.300 5.700-1.800 9.400.7 5.700 5.500 7.700 5.500 14.500 0 1.500-.2 2.900-.5 4.200H38.800c-.3-1.300-.5-2.700-.5-4.200 0-6.800 4.800-8.800 5.500-14.500.5-3.700-1.200-5.700-1.800-9.400-.6-4 1.400-7.700 6-7.700z';
  return`<defs><linearGradient id="gs1" x2="1" y2="1"><stop offset="0" stop-color="#ffd1e8"/><stop offset=".5" stop-color="#ff7fbd"/><stop offset="1" stop-color="#b8326f"/></linearGradient><linearGradient id="gs2" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffe3f1"/></linearGradient></defs><symbol id="bdG" viewBox="0 -2 96 98" overflow="visible"><path d="M24-2h13l13 24h-9zM72-2H59L46 22h9z" fill="url(#gs1)" stroke="#5c1235" stroke-width="1.200" stroke-linejoin="round"/><rect x="39" y="17" width="18" height="10" rx="3" fill="#e9edf3" stroke="#5b6877" stroke-width="1.200"/><rect x="15" y="25" width="66" height="69" rx="10" fill="url(#gs1)" stroke="#5c1235" stroke-width="1.600"/><rect x="21" y="31" width="54" height="43" rx="5" fill="url(#gs2)"/><path d="${pin}" fill="#d9458c"/><path d="M42.500 52h11l-.7 3.600h-9.600z" fill="#fff"/><text x="48" y="88.500" text-anchor="middle" font-size="14" font-weight="800" letter-spacing=".6" style="fill:#fff">GUEST</text></symbol>`};
const guestSvg=()=>'<svg class="bd" viewBox="0 -2 96 98" aria-hidden="true"><use href="#bdG"/></svg>';
const badgeArt=()=>`<svg width="0" height="0" style="position:absolute" aria-hidden="true">${badgeDefs()}${guestArt()}</svg>`;

/* QR 무늬. 글자를 폰 안에서 QR로 바꾼다 (바이트 방식, 오류 복구 M, 1~10판, 213바이트까지).
   초대 링크가 바깥 서비스로 나가지 않도록 직접 그린다. 규격은 ISO/IEC 18004 */
const QR=(()=>{
  // 판마다 [블록 하나의 오류 복구 글자 수, 블록별 자료 글자 수]
  const EC=[0,[10,[16]],[16,[28]],[26,[44]],[18,[32,32]],[24,[43,43]],[16,[27,27,27,27]],[18,[31,31,31,31]],[22,[38,38,39,39]],[22,[36,36,36,37,37]],[26,[43,43,43,43,44]]];
  // 판마다 맞춤 무늬가 놓이는 자리
  const AL=[0,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
  const MK=[(x,y)=>(x+y)%2,(x,y)=>y%2,(x,y)=>x%3,(x,y)=>(x+y)%3,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2];
  const sum=a=>a.reduce((x,y)=>x+y,0);
  /* 리드 솔로몬: GF(256), 기약 다항식 0x11d */
  const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11d);z^=((y>>>i)&1)*x}return z};
  const rsDiv=n=>{const r=Array(n).fill(0);r[n-1]=1;let root=1;for(let i=0;i<n;i++){for(let j=0;j<n;j++){r[j]=mul(r[j],root);if(j+1<n)r[j]^=r[j+1]}root=mul(root,2)}return r};
  const rsRem=(d,g)=>{const r=g.map(()=>0);for(const b of d){const f=b^r.shift();r.push(0);g.forEach((c,i)=>{r[i]^=mul(c,f)})}return r};
  /* 들어갈 수 있는 가장 작은 판. 머리(방식 4비트 + 길이 8비트, 10판은 16비트)를 뺀 자리 */
  const room=v=>sum(EC[v][1])-(v<10?2:3);
  /* 글자 → {n: 한 변의 칸 수, v: 판, mask, m: 줄마다 0과 1}. 너무 길면 null. mask 를 주면 그 가림 무늬로 만든다(점검용) */
  function make(text,mask){
    const bytes=[...new TextEncoder().encode(String(text))];let v=1;while(v<=10&&bytes.length>room(v))v++;if(v>10)return null;
    const[ecn,BL]=EC[v],cap=sum(BL)*8,B=[],put=(x,len)=>{for(let i=len-1;i>=0;i--)B.push(x>>>i&1)};
    put(4,4);put(bytes.length,v<10?8:16);bytes.forEach(b=>put(b,8));put(0,Math.min(4,cap-B.length));while(B.length%8)B.push(0);
    for(let p=0xec;B.length<cap;p^=0xec^0x11)put(p,8);
    const cw=[];for(let i=0;i<B.length;i+=8){let x=0;for(let j=0;j<8;j++)x=x<<1|B[i+j];cw.push(x)}
    // 블록으로 나눠 오류 복구 글자를 붙이고, 블록을 번갈아 가며 한 줄로 편다
    const g=rsDiv(ecn);let k=0;const blocks=BL.map(z=>{const d=cw.slice(k,k+=z);return[d,rsRem(d,g)]}),out=[];
    for(let i=0;i<Math.max(...BL);i++)for(const[d]of blocks)if(i<d.length)out.push(d[i]);
    for(let i=0;i<ecn;i++)for(const[,e]of blocks)out.push(e[i]);
    const n=17+4*v,m=Array.from({length:n},()=>new Uint8Array(n)),fn=Array.from({length:n},()=>new Uint8Array(n)),set=(x,y,d)=>{m[y][x]=d?1:0;fn[y][x]=1};
    // 박자 무늬, 위치 찾기 무늬 셋, 맞춤 무늬
    for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
    for(const[cx,cy]of[[3,3],[n-4,3],[3,n-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=cx+dx,y=cy+dy,d=Math.max(Math.abs(dx),Math.abs(dy));if(x>=0&&x<n&&y>=0&&y<n)set(x,y,d!==2&&d!==4)}
    const a=AL[v],L=a.length;for(let i=0;i<L;i++)for(let j=0;j<L;j++){if(i===0&&j===0||i===0&&j===L-1||i===L-1&&j===0)continue;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(a[i]+dx,a[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}
    // 형식 정보 15비트 (오류 복구 M = 00, 가림 무늬 3비트, BCH 10비트)를 두 군데에 적는다
    const fmt=q=>{let r=q;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=(q<<10|r)^0x5412,bit=i=>b>>>i&1;
      for(let i=0;i<=5;i++)set(8,i,bit(i));set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));for(let i=9;i<15;i++)set(14-i,8,bit(i));
      for(let i=0;i<8;i++)set(n-1-i,8,bit(i));for(let i=8;i<15;i++)set(8,n-15+i,bit(i));set(8,n-8,1)};
    fmt(0);
    // 7판부터는 판 정보 18비트
    if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1f25);const b=v<<12|r;for(let i=0;i<18;i++){const c=b>>>i&1,p=n-11+i%3,q=Math.floor(i/3);set(p,q,c);set(q,p,c)}}
    // 오른쪽 아래부터 두 칸 폭으로 오르내리며 자료를 채운다
    let t=0;for(let right=n-1;right>=1;right-=2){if(right===6)right=5;for(let vert=0;vert<n;vert++)for(let j=0;j<2;j++){const x=right-j,y=((right+1)&2)===0?n-1-vert:vert;if(!fn[y][x]&&t<out.length*8){m[y][x]=out[t>>>3]>>>(7-(t&7))&1;t++}}}
    const flip=q=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!fn[y][x]&&MK[q](x,y)===0)m[y][x]^=1};
    // 벌점: 같은 색이 길게 이어짐, 2x2 덩어리, 위치 찾기 무늬와 닮은 줄, 검은 칸 비율
    const pen=()=>{let p=0,dark=0;
      for(let w=0;w<2;w++)for(let i=0;i<n;i++){let run=0,c=-1,s='';for(let j=0;j<n;j++){const d=w?m[j][i]:m[i][j];s+=d;if(d===c)run++;else{if(run>=5)p+=run-2;c=d;run=1}}if(run>=5)p+=run-2;
        for(let j=0;j+11<=n;j++){const z=s.substr(j,11);if(z==='10111010000'||z==='00001011101')p+=40}}
      for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){const c=m[y][x];if(c===m[y][x+1]&&c===m[y+1][x]&&c===m[y+1][x+1])p+=3}
      for(const r of m)for(const d of r)dark+=d;
      return p+(Math.ceil(Math.abs(dark*20-n*n*10)/(n*n))-1)*10};
    let best=mask;if(best==null){let low=Infinity;for(let q=0;q<8;q++){flip(q);fmt(q);const p=pen();if(p<low){low=p;best=q}flip(q)}}
    flip(best);fmt(best);return{n,v,mask:best,m};
  }
  /* 흰 바탕에 검은 칸. 둘레에 빈 칸 네 줄을 둬야 카메라가 읽는다 */
  const svg=(q,label,quiet=4)=>{const s=q.n+quiet*2;let d='';for(let y=0;y<q.n;y++)for(let x=0;x<q.n;x++){if(!q.m[y][x])continue;let w=1;while(x+w<q.n&&q.m[y][x+w])w++;d+=`M${x+quiet} ${y+quiet}h${w}v1h-${w}z`;x+=w-1}
    return`<svg class="qr" viewBox="0 0 ${s} ${s}" role="img" aria-label="${label}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${s}v${s}H0z"/><path fill="#000" d="${d}"/></svg>`};
  /* 그림판(canvas)의 (x0,y0)부터 한 칸을 px 크기로 그린다. 바탕은 부르는 쪽이 희게 칠한다 */
  const draw=(q,g,x0,y0,px)=>{g.fillStyle='#000';for(let y=0;y<q.n;y++)for(let x=0;x<q.n;x++)if(q.m[y][x])g.fillRect(x0+x*px,y0+y*px,px,px)};
  return{make,svg,draw};
})();

const tier=v=>{let j=STEP.length-1;while(j&&v<STEP[j][0])j--;const[lo,i,d]=STEP[j],x=STEP[j+1];return{i,d,n:tierName(i,d),c:TIER[i][2],lo,hi:x?.[0],nx:x&&tierName(x[1],x[2]),nc:x&&TIER[x[1]][2],gap:x?Math.round((x[0]-v)*10)/10:0,pct:x?Math.max(4,(v-lo)/(x[0]-lo)*100):100}};
const PIN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1c2.500 0 3.500 2 3.200 4-.3 2-1.200 3-.9 5 .4 3 2.700 4 2.700 8 0 2-.7 4-1.400 5H8.400C7.700 22 7 20 7 18c0-4 2.300-5 2.700-8 .3-2-.6-3-.9-5C8.500 3 9.500 1 12 1z"/></svg>';
const badge=(t,k='')=>`<span class="tb ${k}">${badgeSvg(t.i,t.d)}</span>`,face=n=>`<span class="face">${esc(String(n).slice(-2))}</span>`,pb=p=>p.guest?`<span class="tb">${guestSvg()}</span>`:ava(p.id,p.n,p.a);
const josa=t=>{const c=String(t).trim().slice(-1).charCodeAt(0)-44032;return c>=0&&c<11172&&c%28?'을':'를'};
const avg=id=>real(id)||+M[id]?.a||0,one=v=>Number(v).toFixed(1);
const bar=t=>`<div class="tbar" style="--t:${t.c}"><i style="width:${t.pct}%"></i></div>`;
const dday=d=>{const f=s=>{const[y,m,k]=s.split('-').map(Number);return Date.UTC(y,m-1,k)},n=Math.round((f(d)-f(day()))/864e5);return n?`D-${n}`:'오늘'};
const log=id=>evs().filter(e=>inEv(e)&&e.players?.[id]).map(e=>({e,...calc(e,e.players[id]),team:e.players[id].team})).filter(x=>x.c).sort((a,b)=>b.e.date.localeCompare(a.e.date));
const person=(x,sub,v)=>`<button class="card man" data-a="who" data-v="${esc(x.id)}"><span class="rk ${x.r===1?'gold':''}">${x.r}</span>${ava(x.id,x.n,avg(x.id))}<span><b>${esc(x.n)}</b><span class="soft">${sub}</span></span><span class="n">${v}</span></button>`;
const tname=v=>{const t=tier(v);return`<i class="tn" style="--t:${t.c}">${t.n}</i>`};
/* 벙은 회원이 스스로 참석을 누른다. 정기전 참석은 소모임에서 받고 운영진이 넣는다 */
const selfIn=e=>!!e&&e.kind==='벙'&&!gst()&&e.date>=day()&&!!store?.rsvp;
const evCard=(e,many)=>{const me=e.rsvp?.[S.me]==='yes',n=yes(e).length+gs(e).length;
  return`<article class="hero ${many?'':'solo'}"><button class="ht" data-a="open" data-v="${esc(e.id)}"><span><b>${esc(e.title||e.kind)}</b><span class="soft">${esc(md(e.date))} ${'일월화수목금토'[new Date(e.date+'T00:00').getDay()]}요일${e.place?' · '+esc(e.place):''}</span></span><span class="chip">${esc(e.kind)}</span></button>
  <div class="dd"><span class="big">${dday(e.date)}</span>${liveOn(e)?`<span class="st"><span class="live"><i></i>진행 중</span>${e.time?`<span class="soft">${esc(e.time)} 시작</span>`:''}</span>`:over(e)?`<span class="st">${END}${e.time?`<span class="soft">${esc(e.time)} 시작</span>`:''}</span>`:`<span class="st"><span class="soft">시작</span>${esc(e.time||'미정')}</span>`}</div>
  <div class="foot"><span class="soft"><b>${n}명</b> 참석</span>${selfIn(e)&&!me?`<div class="yn"><button data-a="bung" data-e="${esc(e.id)}" class="go">참석하기</button></div>`:host(e)&&!e.players?`<div class="yn"><button data-a="att" data-e="${esc(e.id)}" class="${n>1||e.kind==='벙'?'':'go'}">참석자 고르기</button></div>`:`<span class="fs ${me?'in':'soft'}">${me?CK+'참석 명단에 있어요':e.kind==='정기전'?'참석은 소모임에서 눌러요':'참석은 만든 사람에게 알려요'}</span>`}</div></article>`};
const tierCard=(id,big)=>{const v=avg(id),t=tier(v);if(!v)return`<div class="card"><b class="ct">아직 에버가 없어요</b><span class="soft">메뉴에서 내 에버를 한 번 적으면 티어가 나와요.</span></div>`;
  return big?`<div class="card tc" style="--t:${t.c}"><div class="man">${badge(t,'lg')}<span><b class="tt">${t.n}</b><span class="soft">${t.hi?t.lo?`에버 ${t.lo}부터 ${t.hi-.1}까지`:`에버 ${t.hi} 아래`:`에버 ${t.lo} 이상`}</span></span></div><div class="dd"><span class="big">${one(v)}<small>에버</small>${q_('ever')}</span>${t.nx?`<span class="soft"><i class="tn" style="--t:${t.nc}">${t.nx}</i>까지 <b>${one(t.gap)}</b></span>`:''}</div>${bar(t)}</div>`
  :`<button class="card tc" style="--t:${t.c}" data-a="tab" data-v="rank"><div class="man">${badge(t)}<span><b class="tt">${t.n}</b></span><span class="n">${one(v)}<small>에버</small></span></div>${bar(t)}${t.nx?`<span class="soft"><i class="tn" style="--t:${t.nc}">${t.nx}</i>까지 ${one(t.gap)}점 남았어요</span>`:''}</button>`};
/* 프로필 사진. 주소는 며칠짜리라서 store.photo 가 받아 오고, 화면에는 data-ph 자리에 채운다 */
const X={ready:()=>!!store?.photo&&!gst()};
const pic=(p,alt='',k='')=>{const u=store?.photo?.peek(p);return`<img data-ph="${esc(p)}" alt="${esc(alt)}" class="${k}" ${u?`src="${esc(u)}"`:''}>`};
async function fill(root=document){if(!X.ready())return;const I=[...root.querySelectorAll('img[data-ph]:not([src])')];if(!I.length)return;const U=await store.photo.urls([...new Set(I.map(o=>o.dataset.ph))]).catch(()=>({}));I.forEach(o=>{if(U[o.dataset.ph])o.src=U[o.dataset.ph]})}
document.addEventListener('error',e=>{const o=e.target,p=o.dataset?.ph;if(!p||o.dataset.re)return;o.dataset.re=1;store.photo.drop(p);o.removeAttribute('src');fill(o.parentNode)},true);
const fpath=(id,k='')=>`face/${id}/${M[id].face}${k}.jpg`;
/* 프로필 사진이 있으면 사진 귀퉁이에 티어 뱃지를 겹치고, 없으면 지금까지처럼 뱃지만 */
const ava=(id,n,a,b)=>M[id]?.face&&X.ready()?`<span class="tb ph">${pic(fpath(id,'_s'))}${a?badgeSvg(tier(a).i,tier(a).d):''}</span>`:b||(a?badge(tier(a)):face(n));
const canvas=(I,sx,sy,sw,sh,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(I,sx,sy,sw,sh,0,0,w,h);return c};
const jpg=(c,q)=>new Promise((y,n)=>c.toBlob(b=>{c.width=c.height=0;b?y(b):n(Error('x'))},'image/jpeg',q));
const load=f=>new Promise((y,n)=>{const o=new Image(),u=URL.createObjectURL(f);o.onload=()=>y(o);o.onerror=()=>{URL.revokeObjectURL(u);n(Error('x'))};o.src=u});
const choose=(many,cb)=>{document.getElementById('pickf')?.remove();const i=document.createElement('input');i.type='file';i.id='pickf';i.accept='image/*';i.multiple=many;i.hidden=true;i.onchange=()=>{const L=[...i.files];i.remove();if(L.length)cb(L)};document.body.append(i);i.click()};
const soft=()=>{if(!S.f&&!hold&&!document.querySelector('dialog[open]')&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||''))render();else dirty=true};
/* 응원과 한마디. 순위 화면에서 그날 일정에 붙는다 */
const Y={L:{},draft:{},on:()=>!!store?.say&&!gst(),of:(e,p)=>(Y.L[e]||[]).filter(x=>(x.p||'')===(p||''))};
async function hear(e){if(!Y.on())return;try{Y.L[e]=await store.say.list(e)}catch(x){Y.L[e]??=null}if(S.eid===e)soft()}
function says(e,p='',k='data-a'){if(!Y.on())return'';if(Y.L[e]===undefined){Y.L[e]=null;hear(e)}const L=Y.of(e,p),C=L.filter(x=>!x.t),T=L.filter(x=>x.t),me=C.some(x=>x.by===S.me),v=esc(e+'|'+p);
  return{C:C.length,T:T.length,cheer:`<button ${k}="cheer" data-v="${v}" aria-pressed="${me}" class="ch ${me?'on':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5-9.500-10.200C1.500 7 4 4 7 4c2.200 0 4 1.200 5 3 1-1.800 2.800-3 5-3 3 0 5.500 3 4.500 6.800C20 16 12 21 12 21z"/></svg>응원${C.length?' '+C.length:''}</button>`,
    who:C.length?`<p class="soft sw">${C.map(x=>esc(nm(x.by))).join(', ')}</p>`:'',
    list:T.length?`<div class="sl2">${T.map(x=>`<div><span><b>${esc(nm(x.by))}</b> ${esc(x.t)}</span>${x.by===S.me||op()?`<button ${k}="saydel" data-v="${esc(e+'|'+x.id)}" aria-label="한마디 지우기">지우기</button>`:''}</div>`).join('')}</div>`:'',
    add:`<div class="sa"><input data-say="${v}" maxlength="60" autocomplete="off" enterkeyhint="send" aria-label="한마디" placeholder="한마디 남기기" value="${esc(Y.draft[e+'|'+p]||'')}"><button ${k}="sayadd" data-v="${v}">남기기</button></div>`}}
const sayBox=e=>{const s=says(e);return s?`<h2>응원과 한마디</h2><div class="card">${s.cheer}${s.who}${s.list}${s.add}</div>`:''};
const cut=v=>[v.slice(0,v.indexOf('|')),v.slice(v.indexOf('|')+1)];
const sayAct={async cheer(v){const[e,p]=cut(v),m=Y.of(e,p).find(x=>!x.t&&x.by===S.me);if(await write(()=>m?store.say.del(m.id):store.say.add(e,p)))await hear(e)},
  async sayadd(v){const[e,p]=cut(v),t=(Y.draft[v]||'').trim().replace(/\s+/g,' ');if(!t){document.querySelector(`[data-say="${v}"]`)?.focus();return}if(await write(()=>store.say.add(e,p,t))){delete Y.draft[v];document.activeElement?.blur?.();await hear(e)}},
  async saydel(v,b){if(!twice(b,'sd'+v,'한 번 더'))return;const[e,i]=cut(v);if(await write(()=>store.say.del(i)))await hear(e)}};
document.addEventListener('input',e=>{const k=e.target.dataset?.say;if(k)Y.draft[k]=e.target.value});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.dataset?.say){e.preventDefault();e.target.nextElementSibling.click()}});
/* 의견. 회원은 보내고 자기 것만 보고, 운영진은 모두 보고 확인했다고 표시한다 */
const Q_={L:null,on:()=>!!store?.ideas&&!gst(),open:()=>op()?(Q_.L||[]).filter(x=>!x.done).length:0};
async function pullQ(){if(!Q_.on())return;try{Q_.L=await store.ideas.list()}catch(e){Q_.L??=[]}if(S.f?.k==='idea'){const o=$('ideas');if(o){o.innerHTML=ideaL();deco(o)}}else soft();badges()}
const ideaL=()=>{const L=[...(Q_.L||[])].sort((a,b)=>a.done-b.done);return L.length?`<h2>${op()?'받은 의견':'내가 보낸 의견'}</h2><div class="card id">${L.map(x=>`<div><p>${esc(x.t)}</p><div class="row"><span class="soft">${op()?esc(nm(x.by))+', ':''}${esc(md(day(new Date(x.at))))}${x.done?', <b class="gold">확인했어요</b>':''}</span><span class="ab">${op()?btn('idone',x.id,x.done?'다시 열기':'확인',false):''}${x.by===S.me||op()?btn('idel',x.id,'지우기',false):''}</span></div></div>`).join('')}</div>`:''};
/* 프로필 사진 크게 보기 */
function viewer(p){document.getElementById('see')?.remove();const d=document.createElement('dialog');d.id='see';d.setAttribute('aria-label','사진 크게 보기');document.body.append(d);
  d.innerHTML=`<div class="row"><span><b>${esc(p.n)}</b><span class="soft">프로필 사진</span></span><button data-u="x">닫기</button></div><div class="sv">${pic(p.s,'','s')}${pic(p.b,`${p.n}님의 프로필 사진`,'b')}</div><div class="yn"><button data-u="s">저장</button></div>`;deco(d);
  const I=d.querySelector('.b');I.onload=()=>I.classList.add('in');if(I.complete&&I.src)I.classList.add('in');fill(d);
  d.addEventListener('click',async v=>{const b=v.target.closest('[data-u]'),u=b?.dataset.u;if(u==='x')d.close();
    if(u==='s'){b.disabled=true;b.textContent='받는 중';try{const B=await store.photo.blob(p.b),f=new File([B],`TeamCODE_${p.id.slice(0,8)}.jpg`,{type:'image/jpeg'});await give(f);b.textContent='저장'}catch(x){b.textContent='다시 저장'}b.disabled=false}});
  d.onclose=()=>{d.remove();if(dirty&&!S.f)render()};d.showModal()}
/* 프로필 사진 자르기: 네모 안에서 끌어 옮기고 막대로 키운다 */
async function crop(f,op_){let I;try{I=await load(f)}catch(x){return toast('이 사진은 열 수 없어요. 다른 사진을 골라 주세요.')}
  const d=document.createElement('dialog');d.id='crop';d.setAttribute('aria-label',op_?'사진 맞추기':'프로필 사진 맞추기');d.innerHTML=`<b class="ct">${op_?.t||'얼굴이 가운데 오게 맞춰 주세요'}</b><span class="soft">사진을 끌어서 옮기고, 막대로 키워요.</span><div class="cs"></div><label>크기<input type="range" min="1" max="4" step="0.01" value="1"></label><div class="yn"><button data-u="x">취소</button><button data-u="o" class="go">이 사진으로 하기</button></div>`;document.body.append(d);
  const B=d.querySelector('.cs'),w=I.naturalWidth,h=I.naturalHeight;let z=1,cx=w/2,cy=h/2,q=null;B.append(I);d.showModal();
  const put=()=>{const m=Math.min(w,h)/z/2;cx=Math.min(w-m,Math.max(m,cx));cy=Math.min(h-m,Math.max(m,cy));const k=B.clientWidth/(m*2);I.style.cssText=`width:${w*k}px;height:${h*k}px;transform:translate(${(m-cx)*k}px,${(m-cy)*k}px)`};put();
  d.querySelector('input').oninput=e=>{z=+e.target.value;put()};B.onpointerdown=e=>{B.setPointerCapture(e.pointerId);q=[e.clientX,e.clientY]};B.onpointermove=e=>{if(!q)return;const k=Math.min(w,h)/z/B.clientWidth;cx-=(e.clientX-q[0])*k;cy-=(e.clientY-q[1])*k;q=[e.clientX,e.clientY];put()};B.onpointerup=B.onpointercancel=()=>q=null;
  d.onclose=()=>{URL.revokeObjectURL(I.src);d.remove()};
  d.onclick=async e=>{const b=e.target.closest('[data-u]');if(!b)return;if(b.dataset.u==='x')return d.close();b.disabled=true;b.textContent='올리는 중';const m=Math.min(w,h)/z,x=cx-m/2,y=cy-m/2,o=Math.min(1440,Math.round(m));if(op_){const ok=await write(()=>op_.go((n,q)=>{const z=Math.min(n,Math.round(m));return jpg(canvas(I,x,y,m,m,z,z),q)}));d.close();if(ok)op_.done();return}const ok=await write(async()=>store.photo.face(S.me,await jpg(canvas(I,x,y,m,m,o,o),.93),await jpg(canvas(I,x,y,m,m,288,288),.88)));d.close();if(ok){render();toast('프로필 사진을 바꿨어요.',0,1)}}}
/* 폰 알림. 이 폰에서 켰는지는 폰에 적고, 켜 둔 폰은 앱을 열 때마다 주소를 다시 알려 준다. 아이폰은 홈 화면에 깐 앱에서만 된다 */
/* 처음 가입하거나 로그인할 때 허용을 묻고, 허용된 폰은 회원이 되는 대로 저절로 켠다. 직접 끈 폰은 다시 켜지 않는다 */
const P={sup:false,on:false,can(){return LIVE&&'PushManager'in window&&'Notification'in window&&'serviceWorker'in navigator&&P.ask()},
  hey(){if(P.can())Promise.resolve(Notification.requestPermission()).then(r=>{if(r==='granted'&&store)P.init()}).catch(()=>{})},
  mark(v){try{localStorage.setItem('tc-push',v)}catch(e){}},ask(){try{return!localStorage.getItem('tc-push')&&Notification.permission==='default'}catch(e){return false}},
  /* 한 번 켠 알림이 이어지게 한다. 앱을 열 때와 다시 돌아올 때 폰의 알림 주소를 보고, 없어졌거나 바뀌었으면 조용히 다시 잇는다.
     인터넷이 끊겨 확인하지 못한 것은 꺼진 것으로 보지 않고 다시 해 본다. 허용이 풀린 것(lost)은 앱이 되돌릴 수 없어서 홈에서 알린다 */
  lost:false,t:0,ep(v){try{if(v===undefined)return localStorage.getItem('tc-ep')||'';v?localStorage.setItem('tc-ep',v):localStorage.removeItem('tc-ep')}catch(e){return''}},
  async init(){if(!LIVE||gst()||!store?.push||!('PushManager'in window&&'Notification'in window&&'serviceWorker'in navigator)||P.run)return;P.run=1;P.t=Date.now();const old=[P.sup,P.on,P.lost].join();let was='';try{was=localStorage.getItem('tc-push')}catch(e){}
    try{if(!await store.push.key())return;P.sup=true;const yes=Notification.permission==='granted';P.lost=was==='on'&&!yes;if(!yes)P.on=false;
      if((was==='on'||!was)&&yes){P.on=await P.sub(was==='on');if(P.on)P.mark('on')}}
    catch(e){P.t=0;if(was==='on'&&Notification.permission==='granted'){P.sup=true;P.on=!!await navigator.serviceWorker.getRegistration().then(r=>r?.pushManager.getSubscription()).catch(()=>null)}clearTimeout(P.tm);P.tm=setTimeout(P.init,60000)}
    finally{P.run=0;if(old!==[P.sup,P.on,P.lost].join()&&!S.f&&(S.tab==='home'||S.tab==='club')&&!V.contains(document.activeElement))render()}},
  back(){if(store&&!document.hidden&&Date.now()-P.t>600000)P.init()},
  async sub(auto){const r=await navigator.serviceWorker.ready,k=await store.push.key();if(!k)return false;const raw=Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),mk=()=>r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:raw});let s=await r.pushManager.getSubscription(),was=P.ep();
    if(s&&s.options.applicationServerKey&&String(new Uint8Array(s.options.applicationServerKey))!==String(raw)){await s.unsubscribe();s=null}
    s??=await mk();if(await store.push.save(s,auto?was:null)===true){was=s.endpoint;await s.unsubscribe();s=await mk();await store.push.save(s,auto?was:null)}P.ep(s.endpoint);
    /* 앱이 닫혀 있을 때 sw.js 가 스스로 이을 수 있게 적어 둔다 */
    try{await(await caches.open('push-keep')).put('./push-keep',new Response(JSON.stringify({ep:s.endpoint,vk:k,...store.push.api})))}catch(e){}r.periodicSync?.register('push',{minInterval:432e5}).catch(()=>{});return true},
  async turn(v){try{if(v){if(await Notification.requestPermission()!=='granted')return'no';P.on=await P.sub();if(P.on){P.mark('on');P.lost=false}return P.on?'ok':'bad'}
      P.on=P.lost=false;P.mark('off');P.ep('');await caches.delete('push-keep').catch(()=>{});const s=await(await navigator.serviceWorker.ready).pushManager.getSubscription();if(s){await store.push.off(s.endpoint).catch(()=>{});await s.unsubscribe()}return'ok'}catch(e){return'bad'}}};
document.addEventListener('visibilitychange',P.back);addEventListener('online',()=>{if(!P.t)P.init()});
/* 새로 생긴 기능: 앱이 저절로 바뀌니 무엇이 생겼는지 홈에서 한 번 알려 준다. 확인하면 다음 소식 때까지 안 나온다.
   처음 온 회원은 사용 설명이 먼저라서 건너뛴다. 소식을 바꾸면 첫 칸의 날짜도 바꾼다 */
/* 새로 생긴 기능: [들어온 판, 이름, 설명, 보여 줄 조건]. 새 판이 위에 오게 적는다. 폰마다 마지막으로 확인한 판보다 뒤에 들어온 것만 보여 준다. 소식을 더하면 맨 앞의 판 이름도 같이 올린다 */
const NEWS=['2027-01-02.1',[
  ['2027-01-02.1','진짜 코어 보기',"레이아웃 시뮬레이터에서 '공 속'을 누르면 그 공에 들어간 코어가 실제 모양으로 보여요. 그림을 못 구한 공은 예시라고 적어 두었어요.",()=>bagOn()],
  ['2027-01-01.4','내 투구','MY 탭의 내 기록에서 PAP, RPM, 구속을 한 번 적어요. 모든 공의 시뮬레이터에 저절로 쓰이고, 나만 봐요.',()=>bagOn()],
  ['2027-01-01.4','도감과 잇기','볼백에 손으로 적은 공은 도감과 잇기를 눌러요. 이름이 비슷한 공을 보여 주고, 고르면 라인업에 나와요.',()=>bagOn()&&dgOn()&&gearOf(S.me).some(x=>!x.b)],
  ['2027-01-01.3','레이아웃 시뮬레이터',"볼백에서 공을 누르고 레이아웃의 '그림으로 보기'를 눌러요. 지공 자리와 레인에서 굴러가는 모습을 미리 보고 공에 저장해요.",()=>bagOn()],
  ['2027-01-01.3','마이볼백','MY 탭의 내 기록에서 열어요. 가진 공을 한눈에 보고, 점수를 적을 때 쓴 공을 고르면 볼별 에버가 쌓여요.',()=>bagOn()],
  ['2027-01-01.3','볼도감','볼링공을 한글 이름으로 찾아 스펙을 보고 두 공을 견줘요. 고른 공은 내 볼백에 바로 넣어요.',()=>dgOn()],
  ['2026-12-30','올커버 버튼','오픈 프레임 없이 친 게임은 점수 화면에서 그 게임 점수 아래의 올커버를 눌러 표시해요.'],
  ['2026-12-28','게임 설명','일정의 게임 탭에서 설명을 누르면 총핀, 토너먼트, 미니게임의 규칙과 예를 바로 볼 수 있어요.'],
  ['2026-12-27c','벙 참석하기','벙은 홈의 벙 카드나 일정의 참석 화면에서 참석하기를 직접 눌러요. 못 오게 되면 참석 취소를 누르면 돼요.'],
  ['2026-12-27c','내 기록 카드','MY 탭의 내 기록에서 에버와 티어, 순위, 최근 점수를 사진 한 장으로 받아 카톡에 올릴 수 있어요.'],
  ['2026-12-27c','내 공','내 기록 아래쪽에 쓰는 공을 적어 두면 회원끼리 서로 볼 수 있어요.',()=>gearOn()],
  ['2026-12-27c','대회 전날 알림','대회 일정에서 나갈래요를 누른 대회는 전날 저녁에 폰으로 한 번 알려 드려요.',()=>goOn()],
  ['2026-12-27c','장부와 한 번에 안내','회비 탭에서 클럽 돈이 들어오고 나간 것을 적고, 안 낸 사람 안내 글을 한 번에 복사할 수 있어요. 입금 확인을 누른 돈은 장부에 저절로 적혀요. 운영진만 봐요.',()=>lgOn()],
  ['2026-12-27c','초대 QR','메뉴의 회원 초대 링크에서 QR을 띄워 옆에 있는 새 회원에게 보여 줄 수 있어요. 운영진만 봐요.',()=>op()],
  ['2026-12-27b','같이하는 게임','일정의 게임 탭, 미니게임에서 운영진만 열 수 있어요. 포커, 팀 빙고, 점수 맞히기, 비밀 미션, 짝꿍전, 보스전, 뽑기가 있고, 열기 전에는 회원에게 안 보여요.',()=>plOn()&&op()],
  ['2026-12-27b','프레임 적기','던질 때마다 남은 핀을 누르면 최고 가능 점수와 스페어 설 자리가 나오고, 자주 놓치는 핀을 알려 줘요. 치는 날 홈에서 눌러요.',()=>toolOn()],
  ['2026-12-27b','라인 노트','볼링장마다 쓴 공과 선 자리를 회원끼리 나눠요. 일정의 참석 화면에 있어요.',()=>toolOn()],
  ['2026-12-27b','승급 계산과 게임별 평균','MY 탭에서 다음 정기전에 몇 점을 치면 티어가 오르는지 볼 수 있어요.'],
  ['2026-12-27b','대회 나갈래요','대회 일정에서 나갈래요를 누르면 같이 나가는 회원이 서로 보여요.',()=>goOn()]]];
let nwo=false;const nkey=()=>'tc-news-'+S.me,newsCard=()=>{if(gst())return'';let v;try{v=localStorage.getItem(nkey())}catch(e){return''}if(v===NEWS[0])return'';const A=seen()?NEWS[1].filter(x=>(!v||x[0]>v)&&(!x[3]||x[3]())):[];if(!A.length){try{localStorage.setItem(nkey(),NEWS[0])}catch(e){}return''}
  /* 가장 새 판은 설명까지, 그 앞 판에서 못 본 것은 이름만 한 줄로 보여 준다 */
  const L=A.filter(x=>x[0]===A[0][0]),old=A.filter(x=>x[0]!==A[0][0]);
  if(!nwo)return`<button class="news nwb" data-a="newsop" aria-expanded="false"><span>새로 생긴 기능 ${L.length}가지</span><span class="nwo">보기</span></button>`;
  return`<div class="card news" role="region" aria-label="새로 생긴 기능"><b class="ct">새로 생긴 기능</b><div class="nws" tabindex="0">${newsL(L)}${old.length?`<span class="soft">앞서 생긴 것: ${old.map(x=>x[1]).join(', ')}</span>`:''}</div><button class="wide" data-a="newsok">확인했어요</button></div>`};
const newsL=L=>L.map(([,t,d])=>`<div class="nwi"><b>${t}</b><span class="soft">${d}</span></div>`).join('');
/* 홈 아래에 한 줄로 떠 있다가 누르면 펼쳐진다. 펼친 채로 두면 참석하기 버튼을 가려서 처음에는 줄여 둔다 (2027-01-01 점검). 확인할 때까지 남고, 다른 탭이나 적는 화면에서는 숨는다. 지난 것은 메뉴에서 다시 본다 */
let newsT='';const newsUp=()=>{if(S.tab!=='home'||S.f)nwo=false;let o=$('news');const h=S.tab==='home'&&!S.f&&store?newsCard():'';if(h===newsT&&o)return;newsT=h;if(!o){o=document.createElement('div');o.id='news';document.body.append(o)}o.innerHTML=h};
/* 같이하는 게임: 포커 카드, 뽑기, 미션은 서버가 뽑고, 점수로 겨루는 게임은 점수판을 읽어 저절로 셈한다. 표가 아직 없으면 화면이 이 기능을 숨긴다 */
const PK={
  poker:['스트라이크 포커','스트라이크는 카드 2장, 스페어는 1장. 모은 카드로 가장 좋은 다섯 장을 만든 사람이 이겨요.'],
  bingo:['팀 빙고','칸에 적힌 미션을 팀이 함께 해내요. 정한 줄을 먼저 채운 팀이 이겨요.'],
  guess:['내 점수 맞히기','치기 전에 내 점수를 몰래 적어요. 실제 점수와 가장 가까운 사람이 이겨서 실력과 상관없어요.'],
  mission:['비밀 미션','한 사람씩 다른 미션을 몰래 받아요. 들키지 않고 해내면 성공이고, 끝나면 모두 공개돼요.'],
  pair:['랜덤 짝꿍전','에버가 높은 사람과 낮은 사람을 섞어 짝을 지어요. 점수판 점수로 저절로 겨뤄요.'],
  boss:['보스전','모두 한편이에요. 쓰러뜨린 핀만큼 보스의 체력이 줄고, 마지막 게임까지 잡으면 이겨요.'],
  draw:['뽑기','커피 살 사람이나 먼저 칠 사람을 앱이 공평하게 뽑아요. 결과는 모두에게 보여요.']};
/* 게임마다 하나씩 있는 작은 그림. 고르기, 여는 화면, 열린 게임에서 같은 그림이 나온다 */
const GA={
  poker:'<rect x="9" y="11" width="19" height="27" rx="3.500" transform="rotate(-13 18 24)" fill="#f5c451"/><rect x="20" y="9" width="20" height="29" rx="3.500" transform="rotate(9 30 24)" fill="#f6f6f4"/><path d="M26 18l9 11M35.500 18.500l-10 10" stroke="#16171b" stroke-width="3.200" stroke-linecap="round"/>',
  bingo:[0,1,2,3,4,5,6,7,8].map(i=>`<rect x="${9+i%3*10.5}" y="${9+(i/3|0)*10.5}" width="9" height="9" rx="2.500" fill="${i%4?'#f6f6f4':'#f5c451'}" ${i%4?'opacity=".28"':''}/>`).join(''),
  guess:'<circle cx="24" cy="24" r="15" fill="#f6f6f4"/><circle cx="24" cy="24" r="10" fill="#e5484d"/><circle cx="24" cy="24" r="4.500" fill="#f6f6f4"/><path d="M24 24L38 10" stroke="#f5c451" stroke-width="3" stroke-linecap="round"/><path d="M35 7l1 5 5 1-4 4-5-1-1-5z" fill="#f5c451"/>',
  mission:'<rect x="8" y="13" width="32" height="23" rx="4" fill="#f6f6f4"/><path d="M9 16l15 12 15-12" fill="none" stroke="#16171b" stroke-width="2.600" stroke-linejoin="round"/><circle cx="24" cy="28" r="5.500" fill="#e5484d"/>',
  pair:'<circle cx="18" cy="24" r="10.500" fill="none" stroke="#f5c451" stroke-width="5"/><circle cx="30" cy="24" r="10.500" fill="none" stroke="#f6f6f4" stroke-width="5"/><path d="M20.500 13.800A10.500 10.500 0 0 1 28 21" fill="none" stroke="#f5c451" stroke-width="5"/>',
  boss:'',
  draw:'<rect x="11" y="8" width="6" height="22" rx="2" fill="#f6f6f4"/><rect x="21" y="5" width="6" height="25" rx="2" fill="#f5c451"/><rect x="31" y="8" width="6" height="22" rx="2" fill="#f6f6f4"/><rect x="21" y="5" width="6" height="7" rx="2" fill="#e5484d"/><path d="M8 24h32l-3 14a4 4 0 0 1-4 3H15a4 4 0 0 1-4-3z" fill="#8a6a22"/>'};
const gArt=k=>`<svg class="ga" viewBox="0 0 48 48" aria-hidden="true">${k==='boss'?`<g transform="translate(3 3) scale(.525)"><path d="${bossD(1)}" fill="#e5484d"/><path d="${bossEye(1)}" fill="#1a0a0a"/></g>`:GA[k]}</svg>`;
/* 번호는 저장소에 적히므로 순서를 바꾸지 않는다 */
const BI=['스트라이크','스페어','더블','터키','스플릿 스페어','10번 핀 스페어','7번 핀 스페어','첫 공에 7개','첫 공에 9개','한 사람이 세 프레임 연속 스페어 이상','둘이 같은 프레임에 스트라이크','팀 모두 같은 프레임에 스페어 이상','1프레임 스트라이크','10프레임 스트라이크','스페어 두 번 연속','스트라이크 다음에 스페어','팀 모두 하이파이브','상대 팀에 박수 보내기','브루클린 스트라이크','6개 이하 치고 스페어','5프레임 스트라이크','한 사람이 스트라이크 4개','150점 넘기','에버보다 10점 넘게 치기','팀 모두 100점 넘기','핀 세 개 넘게 남기고 스페어','5프레임까지 도랑 없이','마지막 공으로 스페어 이상'];
const MI=['세 사람과 하이파이브 하기','다른 팀 스트라이크에 가장 먼저 박수 치기','한 사람에게 "오늘 폼 좋은데요?"라는 말을 듣기','공 이름을 세 사람에게 물어보기','스트라이크를 치고 아무 반응 안 하기','스페어를 치고 만세 하기','다른 사람이 내 공을 칭찬하게 만들기','한 게임 동안 "아깝다"를 세 번 말하기','팀원에게 물이나 음료 건네기','다른 팀 사람과 셀카 찍기','누군가의 스트라이크를 정확히 예언하기','"핸디"라는 말을 누가 하게 만들기','던지기 전에 핀을 보고 고개 끄덕이기, 세 번','다른 사람의 하이게임이 몇 점인지 알아내기','팀원 모두의 이름을 부르며 응원하기','누군가 내 박수를 따라 치게 만들기','다른 레인 점수를 소리 내어 읽기','한 사람의 볼링 시작한 계기 듣기','엄지 척을 다섯 번 하기','누군가에게 볼링 팁 하나 배우기','스트라이크 친 사람에게 비결 물어보기','한 프레임 동안 말하지 않기','누가 나에게 하이파이브를 먼저 하게 만들기','"다음 정기전"이라는 말을 누가 하게 만들기'];
const BOSS={97:'핀 도깨비',100:'핀 장군',103:'핀 대왕'},BLV=[[97,'쉬움'],[100,'보통'],[103,'어려움']];
const plOn=()=>!gst()&&!!store?.play&&!!D.plays,playsOf=id=>Object.entries(D.plays||{}).filter(x=>x[1].e===id).map(([id,p])=>({id,...p})).sort((a,b)=>b.at-a.at);
const ownP=p=>p.own??p._own?.[S.me],pName=(e,i)=>esc(nmP(e,i)),scG=(e,i,g)=>{const x=e.players?.[i]?.s?.['g'+g];return good(x)?+x:null};
/* 다섯 장 패의 세기: [종류, 숫자들]. 숫자 0이 2, 12가 A 이고 무늬는 13장마다 바뀐다. 다섯 장이 안 되면 있는 카드로만 본다 */
const PN=['높은 카드','원 페어','투 페어','트리플','스트레이트','플러시','풀 하우스','포카드','스트레이트 플러시'],SU=['♠','♥','♦','♣'],RK=c=>c%13,RN_=c=>['2','3','4','5','6','7','8','9','10','J','Q','K','A'][RK(c)];
function hand5(H){const n={};H.forEach(c=>n[RK(c)]=(n[RK(c)]||0)+1);const G=Object.entries(n).map(([r,k])=>[k,+r]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]),r=G.map(x=>x[1]),five=H.length===5,fl=five&&H.every(c=>(c/13|0)===(H[0]/13|0)),q=[...r].sort((a,b)=>b-a);
  let st=five&&r.length===5&&q[0]-q[4]===4?q[0]:-1;if(five&&q.join()==='12,3,2,1,0')st=3;
  const k=G[0]?.[0]||0,k2=G[1]?.[0]||0;return fl&&st>=0?[8,st]:k===4?[7,...r]:k===3&&k2===2?[6,...r]:fl?[5,...q]:st>=0?[4,st]:k===3?[3,...r]:k===2&&k2===2?[2,...r]:k===2?[1,...r]:[0,...q]}
const cmpH=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]??-1)-(b[i]??-1);if(d)return d}return 0};
function best(H){if(H.length<=5)return{v:hand5(H),c:H};let o=null;const go_=(i,a)=>{if(a.length===5){const v=hand5(a);if(!o||cmpH(v,o.v)>0)o={v,c:a};return}if(H.length-i<5-a.length)return;go_(i+1,[...a,H[i]]);go_(i+1,a)};go_(0,[]);return o}
const pokerL=(e,p)=>{const L=Object.entries(p.d.hands||{}).map(([i,h])=>({i,H:h.flat()})).filter(x=>x.H.length&&e.players?.[x.i]).map(x=>({...x,...best(x.H)})).sort((a,b)=>cmpH(b.v,a.v));L.forEach(x=>x.r=1+L.filter(y=>cmpH(y.v,x.v)>0).length);return L};
const cardS=(c,on=1)=>`<i class="pk ${(c/13|0)%3?'rd_':''} ${on?'':'of'}">${RN_(c)}<small>${SU[c/13|0]}</small></i>`;
/* 맞히기: 차이가 작은 차례, 같으면 점수가 높은 사람이 앞선다 */
const guessL=(e,p)=>{const L=Object.entries(p.d.v||{}).filter(([i])=>e.players?.[i]).map(([i,v])=>({i,v,x:scG(e,i,p.d.g)})).map(o=>({...o,d:o.x===null?null:Math.abs(o.x-o.v)})).sort((a,b)=>(a.d??999)-(b.d??999)||(b.x??0)-(a.x??0));L.forEach(o=>o.r=o.d===null?0:1+L.filter(q=>q.d!==null&&(q.d<o.d||q.d===o.d&&q.x>o.x)).length);return{L,done:L.length>0&&L.every(o=>o.d!==null)}};
const pairL=(e,p)=>{const G=p.d.g==='all'?Array.from({length:e.games},(_,g)=>g):[p.d.g],P=p.d.p.map(I=>I.filter(i=>e.players?.[i])).filter(I=>I.length),same=P.every(I=>I.length===P[0].length);
  const L=P.map(I=>{const v=I.flatMap(i=>G.map(g=>{const x=scG(e,i,g);return x===null?null:x+(+e.players[i].h||0)})),c=v.filter(x=>x!==null),s=c.reduce((a,b)=>a+b,0);return{I,end:c.length===v.length,k:c.length,t:same?s:Math.round(s/I.length*10)/10}});rank(L);return{L,same,done:L.length>0&&L.every(x=>x.end)}};
const bossS=(e,p)=>{const P=pl(e),hp=Math.round(P.reduce((s,x)=>s+(+x.a||150),0)*e.games*p.d.lv/100),L=P.map(x=>{const c=calc(e,x);return{i:x.id,hit:c.raw,c:c.c,up:c.raw-(+x.a||150)*c.c}}),hit=L.reduce((s,x)=>s+x.hit,0),k=L.reduce((s,x)=>s+x.c,0),left=P.length*e.games-k;return{hp,hit,left,win:hp>0&&hit>=hp,end:left===0,top:L.filter(x=>x.c&&x.up>0).sort((a,b)=>b.up-a.up).slice(0,3)}};
/* 결과 한 줄. 아직 모르면 빈 글 */
function pWin(e,p){const J=I=>I.map(i=>nmP(e,i)).join(', ');
  if(p.k==='poker'&&p.st==='end'){const L=pokerL(e,p).filter(x=>x.r===1);return L.length?`${J(L.map(x=>x.i))}, ${PN[L[0].v[0]]}`:''}
  if(p.k==='bingo'){const w=Object.entries(p.d.win||{}).sort((a,b)=>a[1]-b[1])[0];return w?`${TN(+w[0])} 우승`:''}
  if(p.k==='guess'&&p.st!=='open'){const q=guessL(e,p),L=q.L.filter(x=>x.r===1);return q.done?`${J(L.map(x=>x.i))}, ${L[0].d?`${L[0].d}점 차이`:'딱 맞혔어요'}`:''}
  if(p.k==='mission'&&p.st==='end'){const L=Object.entries(p.d.ok||{}).filter(x=>x[1]==='ok'&&e.players?.[x[0]]);return L.length?`성공 ${J(L.map(x=>x[0]))}`:'성공한 사람이 없어요'}
  if(p.k==='pair'){const q=pairL(e,p);return q.done?`${q.L.filter(x=>x.r===1).map(x=>J(x.I)).join(' / ')} 우승`:''}
  if(p.k==='boss'){const q=bossS(e,p);return q.win?`${BOSS[p.d.lv]}${jong(BOSS[p.d.lv])?'을':'를'} 잡았어요`:q.end?`${BOSS[p.d.lv]}에게 졌어요`:''}
  return p.k==='draw'?`${p.d.t}: ${J(p.d.out)}`:''}
const jong=t=>(t.charCodeAt(t.length-1)-0xAC00)%28>0;
const pTitle=p=>(p.d.g>=0?`${p.d.g+1}게임 `:'')+PK[p.k][0];
const PV={
  poker(e,p,h){const L=pokerL(e,p),me=S.me,mine=L.find(x=>x.i===me),on=p.st==='open',n=mine?.H.length||0,b=(i,a,t,c='')=>`<button class="${c}" data-a="pact" data-v="${esc(p.id)}|${a}|${esc(i)}">${t}</button>`;
    const row=x=>`<div class="pr"><div class="row"><span><b>${x.r}등 ${pName(e,x.i)}</b> <span class="soft">${PN[x.v[0]]}, ${x.H.length}장</span></span></div><div class="pks">${x.H.map(c=>cardS(c,x.c.includes(c))).join('')}</div></div>`;
    return`${on&&e.players[me]?`<div class="ask"><b>${n?`내 카드 ${n}장, 지금은 ${PN[mine.v[0]]}`:'아직 카드가 없어요'}</b><div class="pks big_" data-pk="${esc(p.id)}|${n}" ${n?'':'hidden'}>${n?mine.H.map(c=>cardS(c,mine.c.includes(c))).join(''):''}</div>${n>=7?'<span class="soft">일곱 장을 다 모았어요. 이제 기다리면 돼요.</span>':`<div class="yn">${b(me,'strike','스트라이크 (2장)','go')}${p.d.sp?b(me,'spare','스페어 (1장)'):''}</div>`}</div>`:''}
    ${L.length?`<div class="pins">${L.filter(x=>!on||x.i!==me).map(row).join('')}</div>`:'<p class="soft" style="margin-top:8px">스트라이크를 치면 버튼을 눌러 카드를 받아요. 한 사람이 일곱 장까지 모아요.</p>'}
    ${h&&on?`<details class="fee" ${S.po2===p.id?'open':''}><summary>대신 눌러 주기, 잘못 받은 카드 빼기</summary>${pl(e).map(x=>`<div class="row pd"><b>${esc(x.n)}</b><span class="ab">${b(x.id,'strike','2장')}${p.d.sp?b(x.id,'spare','1장'):''}${b(x.id,'undo','빼기')}</span></div>`).join('')}</details>`:''}`},
  bingo(e,p,h){const g=p.d.g,mt=e.players[S.me]?tm(e.players[S.me],g):-1,T=Object.keys(p.d.b).map(Number).sort((a,b)=>(b===mt)-(a===mt)||a-b),W=p.d.win||{};
    const box=t=>{const M_=p.d.m?.[t]||[],can=p.st==='open'&&(h||t===mt);return`<div class="bg" data-bg="${esc(p.id)}-${t}" data-w="${W[t]?1:0}">${p.d.b[t].map((x,i)=>can?`<button data-a="pact" data-v="${esc(p.id)}|mark||${t}-${i}" class="${M_.includes(i)?'on':''}" aria-pressed="${M_.includes(i)}">${BI[x]||''}</button>`:`<div class="${M_.includes(i)?'on':''}">${BI[x]||''}</div>`).join('')}</div>`},hd=t=>`<b>${TN(t)}${t===mt?' (우리 팀)':''}</b><span class="${W[t]?'gold':'soft'}">${W[t]?`${W[t]}등으로 완성`:`${(p.d.m?.[t]||[]).length} / 9칸`}</span>`;
    return`<p class="soft">${p.d.lines}줄을 먼저 채운 팀이 이겨요. 해낸 칸을 눌러 주세요. 다시 누르면 지워져요.</p>${T.map(t=>t===mt||mt<0&&t===T[0]?`<div class="row" style="margin:12px 0 8px">${hd(t)}</div>${box(t)}`:`<details class="fee"><summary><span class="row" style="flex:1">${hd(t)}</span></summary>${box(t)}</details>`).join('')}`},
  guess(e,p,h){const g=p.d.g,me=S.me,own=ownP(p),In=Object.keys(p.d.in||{}),q=guessL(e,p),late=scG(e,me,g)!==null;
    if(p.st==='open')return`${e.players[me]&&!late?`<div class="ask"><b>${own!=null?`${own}점으로 적었어요`:`${g+1}게임에 몇 점을 칠까요?`}</b><span class="soft">핸디를 뺀 점수예요. 마감할 때까지 나만 보여요.</span><div class="gi"><input id="gsv" inputmode="numeric" maxlength="3" aria-label="맞힐 점수" data-gp="${esc(p.id)}" value="${esc(S.gv?.[p.id]??own??'')}"><button class="${own!=null?'':'go'}" data-a="pguess" data-v="${esc(p.id)}">${own!=null?'고치기':'적기'}</button></div></div>`:''}<p class="soft" style="margin-top:12px">${In.length}명이 적었어요${In.length?`: ${In.map(i=>pName(e,i)).join(', ')}`:''}</p>${h?`<button class="wide ${In.length>1?'go':''}" data-a="pact" data-v="${esc(p.id)}|lock">마감하고 모두 공개하기</button><p class="soft" style="margin-top:8px">${g+1}게임 첫 공을 던지기 전에 마감해 주세요.</p>`:`<p class="soft">운영진이 마감하면 모두 공개돼요.</p>`}`;
    return`<div class="pins">${q.L.map(x=>`<div class="row sl"><span><b>${x.r?x.r+'등 ':''}${pName(e,x.i)}</b> <span class="soft">${x.v}점이라고 했고 ${x.x===null?'아직 안 쳤어요':`${x.x}점을 쳤어요`}</span></span><b class="${x.r===1?'gold':''}">${x.d===null?'':x.d?x.d+'점 차이':'딱 맞힘'}</b></div>`).join('')}</div>`},
  mission(e,p,h){const own=ownP(p),me=S.me,ok=p.d.ok||{},sh=S.pm===p.id,b=(a,t)=>btn('pact',`${p.id}|say||${ok[me]===a?'':a}`,t,ok[me]===a);
    if(p.st==='end')return`<div class="pins">${Object.entries(p.d.v||{}).filter(x=>e.players[x[0]]).map(([i,v])=>`<div class="row sl"><span><b>${pName(e,i)}</b><span class="soft">${MI[v]||''}</span></span><b class="${ok[i]==='ok'?'gold':'soft'}">${ok[i]==='ok'?'성공':ok[i]==='x'?'들킴':'실패'}</b></div>`).join('')}</div>`;
    return`${own!=null?`<div class="ask"><b>${sh?esc(MI[own]||''):'내 비밀 미션이 있어요'}</b><span class="soft">${sh?'아무에게도 말하지 마세요. 누가 알아채고 맞히면 들킨 거예요.':'옆 사람이 못 보게 하고 눌러 주세요.'}</span><button class="wide" data-a="pmis" data-v="${esc(p.id)}">${sh?'가리기':'미션 보기'}</button><div class="yn">${b('ok','해냈어요')}${b('x','들켰어요')}</div></div>`:''}<p class="soft" style="margin-top:12px">${p.d.n}명 가운데 ${Object.values(ok).filter(x=>x==='ok').length}명이 해냈고 ${Object.values(ok).filter(x=>x==='x').length}명이 들켰어요. 게임을 끝내면 미션이 모두 공개돼요.</p>`},
  pair(e,p){const q=pairL(e,p);return`<p class="soft">${p.d.g==='all'?`${e.games}게임을 모두 더해요.`:`${p.d.g+1}게임 점수로 겨뤄요.`}${q.same?'':' 세 명인 짝이 있어서 1인 평균으로 견줘요.'}</p><div class="pins">${q.L.map(x=>`<div class="row sl"><span><b>${x.k?x.r+'등 ':''}${x.I.map(i=>pName(e,i)).join(', ')}</b><span class="soft">${x.k?x.end?'':'아직 치는 중이에요':'점수를 기다리고 있어요'}</span></span><b class="${x.k&&x.r===1?'gold':''}">${x.k?x.t:''}</b></div>`).join('')}</div>`},
  boss(e,p){const q=bossS(e,p),rest=Math.max(0,q.hp-q.hit),R_=q.hp?rest/q.hp:0;return`<div class="bo_" data-bo="${esc(p.id)}|${R_}">${bossSvg(R_)}<div><div class="row"><b>${q.win?'잡았어요!':`남은 체력 ${rest.toLocaleString()}`}</b><span class="soft">전체 ${q.hp.toLocaleString()}</span></div><div class="bar bs" role="img" aria-label="보스 체력 ${rest}"><i style="width:${R_*100}%"></i></div></div></div><p class="soft" style="margin-top:8px">${q.win?`모두 ${q.hit.toLocaleString()}핀을 쓰러뜨렸어요.`:q.end?`${rest.toLocaleString()}핀이 모자랐어요. 다음에 다시 도전해요.`:`지금까지 ${q.hit.toLocaleString()}핀. 남은 게임을 한 사람이 평균 ${Math.ceil(rest/q.left)}점으로 치면 잡아요.`}</p>${q.top.length?`<div class="pins"><p class="soft">에버보다 더 많이 깎은 사람</p>${q.top.map(x=>`<div class="row sl"><b>${pName(e,x.i)}</b><b class="gold">+${Math.round(x.up)}</b></div>`).join('')}</div>`:''}`},
  draw:(e,p)=>`<div class="wn_" data-dr="${esc(p.id)}|${p.at}">${p.d.out.map(i=>`<b>${pName(e,i)}</b>`).join('')}</div><p class="soft">${p.d.of}명 가운데 ${p.d.n}명을 뽑았어요.</p>`};
function playCard(e,p){const h=op(),w=pWin(e,p),T=p.k==='draw'?esc(p.d.t):p.k==='boss'?`보스전, ${BOSS[p.d.lv]}`:pTitle(p),end=p.st==='end',done=p.k==='poker'||p.k==='mission'||p.k==='guess'?p.st==='open':false;
  const top=w&&p.k!=='draw'&&p.k!=='boss'?`<p class="ok2"><b>${esc(w)}</b></p>`:'';
  const act=h?`${done&&p.k!=='guess'?`<button class="wide" data-a="pend_" data-v="${esc(p.id)}">${p.k==='mission'?'끝내고 미션 공개하기':'포커 끝내기'}</button>`:''}`:'',del=h?`<button class="bad qt" data-a="pdel" data-v="${esc(p.id)}">지우기</button>`:'',hb=`<span class="hb">${del}${howB(p.k)}</span>`;
  const old=p.k!=='draw'&&(end||p.k==='guess'&&w);return old?`<details class="card pc_" ${S.px===p.id?'open':''}><summary>${gArt(p.k)}<span><b>${T}</b><span class="soft">${esc(w)||'끝났어요'}</span></span></summary>${PV[p.k](e,p,h)}<div class="row"><span></span>${hb}</div></details>`:`<div class="card pc_"><div class="row">${p.k==='boss'?'':gArt(p.k)}<h3>${T}</h3>${hb}</div>${top}${PV[p.k](e,p,h)}${act}</div>`}
/* 게임은 운영진만 연다. 열기 전에는 회원 화면에 이 칸이 아예 없다 */
const playBox=e=>{if(!plOn())return'';const L=playsOf(S.eid);if(!L.length&&!op())return'';return`<h2 class="hd" data-pl><span>같이하는 게임</span>${op()&&!L.length?'<span class="soft">운영진만 보여요</span>':''}</h2>${op()?`<button class="${L.length?'key':'go'} wide" style="margin:0 0 12px" data-a="pnew">게임 열기</button>`:''}${L.map(p=>playCard(e,p)).join('')||'<p class="soft">포커, 빙고, 점수 맞히기처럼 다 같이 하는 게임이에요. 열기 전에는 회원에게 보이지 않고, 열면 치는 사람 모두의 폰에 나와요.</p>'}`};
const playRes=e=>{if(!plOn())return'';const L=playsOf(S.eid).map(p=>[p,pWin(e,p)]).filter(x=>x[1]&&x[0].k!=='draw').reverse();return L.length?`<h2>같이한 게임</h2><div class="list">${L.map(([p,w])=>`<div class="man"><span><b>${pTitle(p)}</b><span class="soft">${esc(w)}</span></span></div>`).join('')}</div>`:''};
/* 짝: 에버 차례로 위 절반과 아래 절반을 나눠 섞어 맺는다. 홀수면 마지막 짝이 세 명 */
const mkPair=e=>{const L=pl(e).sort((a,b)=>(+b.a||150)-(+a.a||150)).map(p=>p.id),h=L.length>>1,A_=shuffle(L.slice(0,h)),B_=shuffle(L.slice(h)),P=A_.map((x,i)=>[x,B_[i]]);if(L.length%2)P[P.length-1].push(B_[h]);return P};
const gFree=e=>{for(let g=0;g<e.games;g++)if(!pl(e).some(p=>good(p.s?.['g'+g])))return g;return e.games-1};
const fPlay=()=>{const f=S.f,e=E[S.eid],k=f.kind,gs_=t=>`<h2>${t}</h2>${seg('g',Array.from({length:e.games},(_,i)=>[i,i+1+'게임']))}`;
  if(!k)return`<h2 class="hd"><span>게임 고르기</span>${howB('minis','설명 모두 보기','lk')}</h2>${Object.entries(PK).map(([k,[n,d]])=>{const x=k==='bingo'&&!(e.teams>=2)?'팀을 나눈 날에 할 수 있어요.':k==='pair'&&pl(e).length<4?'네 명부터 할 수 있어요.':'';return`<button class="card line" data-a="pkind" data-v="${k}" ${x?'disabled':''}>${gArt(k)}<span><b class="ct">${n}</b><span class="soft">${x||d}</span></span></button>`}).join('')}<button data-a="cancel" class="wide">취소</button>`;
  return`<div class="gh">${gArt(k)}<span><h2>${PK[k][0]}</h2><span class="soft">${PK[k][1]}</span></span></div>${howB(k,'설명 보기','wide')}${{poker:()=>gs_('몇 번째 게임')+`<h2>스페어</h2>${seg('sp',[[1,'스페어도 1장'],[0,'스트라이크만']])}<p class="soft">스페어도 카드를 주면 스트라이크가 적은 사람도 함께 즐길 수 있어요.</p>`,bingo:()=>gs_('몇 번째 게임')+`<h2>몇 줄을 채우면 이길까요</h2>${seg('lines',[[1,'1줄'],[2,'2줄'],[3,'3줄']])}`,guess:()=>gs_('몇 번째 게임'),mission:()=>'<p class="soft" style="margin-top:12px">점수판에 있는 회원에게 한 장씩 가요. 게스트는 앱에서 미션을 볼 수 없어서 빠져요.</p>',
    pair:()=>`<h2>어느 점수로</h2>${seg('g',[['all','총핀'],...Array.from({length:e.games},(_,i)=>[i,i+1+'게임'])])}<h2 class="hd"><span>짝 ${f.p.length}팀</span><button class="lk" data-a="pmix">다시 섞기</button></h2><div class="list">${f.p.map(I=>`<div class="man"><span><b>${I.map(i=>pName(e,i)).join(', ')}</b><span class="soft">에버 합계 ${Math.round(I.reduce((s,i)=>s+(+e.players[i].a||150),0))}</span></span></div>`).join('')}</div>`,
    boss:()=>{const q=bossS(e,{d:{lv:f.lv}});return`<h2>난이도</h2>${seg('lv',BLV)}<p class="soft">${BOSS[f.lv]}의 체력은 ${q.hp.toLocaleString()}핀이에요. 모두가 에버의 ${f.lv}%를 치면 잡아요.</p>`},
    draw:()=>`<div style="margin-top:16px">${inp('t','무엇을 뽑나요','maxlength="30" placeholder="커피 살 사람"')}</div>${stp('n','뽑을 사람 수',1,1,Math.max(1,Object.keys(f.pick).length-1),'명')}<h2>뽑기에 넣을 사람 ${Object.keys(f.pick).length}명</h2><div class="chips">${pl(e).map(p=>btn('pick',p.id,esc(p.n),f.pick[p.id])).join('')}</div>`}[k]()}${save('psub',k==='draw'?'뽑기':'게임 열기')}`};

/* 프레임 기록: 던질 때마다 남은 핀을 적는다. 핀은 1번이 1, 2번이 2, 3번이 4 … 10번이 512 인 수의 합으로 둔다. 다 적기 전에는 폰에만 둔다 */
const ALL=1023,bitN=m=>{let n=0;for(;m;m&=m-1)n++;return n},pinsOf=m=>Array.from({length:10},(_,i)=>i+1).filter(i=>m>>i-1&1);
const frEnd=(f,i)=>i<9?f.length===2||f[0]===0:f.length===3||f.length===2&&f[0]!==0&&f[1]!==0,rackOf=(f,i)=>!f.length?ALL:i<9?f[0]:f[f.length-1]===0?ALL:f[f.length-1];
const frAt=R=>{for(let i=0;i<10;i++)if(!frEnd(R[i]||[],i))return i;return 10};
const rollsOf=R=>R.flatMap((f,i)=>f.map((m,j)=>bitN(rackOf(f.slice(0,j),i))-bitN(m)));
/* 프레임마다 더해 온 점수. 뒤에 던질 공이 더 필요하면 null */
function frSum(R){const b=rollsOf(R),o=[];let k=0,t=0,bad=false;for(let i=0;i<10;i++){const f=R[i]||[];if(!f.length||bad){o.push(null);bad=true;continue}
    const n=i===9?(frEnd(f,9)?f.length:99):f[0]===0?3:f.length<2?99:f[1]===0?3:2;if(b.length<k+n){o.push(null);bad=true}else{for(let j=0;j<n;j++)t+=b[k+j];o.push(t)}k+=f.length}return o}
/* 남은 공을 모두 스트라이크(지금 핀이 남았으면 스페어)로, 또는 9개 치고 스페어로 채웠을 때의 점수 */
function frFill(R,nine){const Q=Array.from({length:10},(_,i)=>[...(R[i]||[])]);for(let i=0;i<10;i++)while(!frEnd(Q[i],i))Q[i].push(rackOf(Q[i],i)===ALL&&nine?512:0);return frSum(Q)[9]}
const frMark=(f,i,j)=>{const r=rackOf(f.slice(0,j),i),n=bitN(r)-bitN(f[j]);return f[j]===0?(r===ALL&&(j===0||i===9)?'X':'/'):n?String(n):'-'};
/* 스플릿: 1번 핀이 넘어졌고, 남은 핀이 서로 이웃하지 않은 두 무리로 갈린 것 */
const NBR=[[1,2],[1,3],[1,5],[2,4],[2,5],[3,5],[3,6],[4,7],[4,8],[5,8],[5,9],[6,9],[6,10],[2,8],[3,9]];
const isSplit=m=>{if(m&1||bitN(m)<2)return false;const P=pinsOf(m),q=[P[0]],s=new Set(q);while(q.length){const x=q.pop();for(const[a,b]of NBR){const y=a===x?b:b===x?a:0;if(y&&m>>y-1&1&&!s.has(y)){s.add(y);q.push(y)}}}return s.size<P.length};
/* USBC 3-6-9: 남은 핀 가운데 번호가 가장 낮은 핀을 보고, 보는 곳은 그대로 두고 서는 자리만 옮긴다 */
const MV={1:0,5:0,2:3,8:3,4:6,7:9,3:-3,9:-3,6:-6,10:-9};
const aimTx=m=>{const k=pinsOf(m)[0],v=MV[k];return`<b>${pinsOf(m).join('-')}번 ${isSplit(m)?'스플릿':'핀'}</b><span class="soft">${k}번 핀을 보고, ${v?`스트라이크 때보다 ${v>0?'오른쪽':'왼쪽'}으로 ${Math.abs(v)}보드 옮겨 서요`:'스트라이크 때와 같은 자리에 서요'}. 보는 곳은 그대로예요.</span>`};
const PXY=[[3,3],[2.5,2],[3.5,2],[2,1],[3,1],[4,1],[1.5,0],[2.5,0],[3.5,0],[4.5,0]];
const deckV=(m,rack,sel,small)=>`<div class="dk ${small?'sm_':''}" ${small?'aria-hidden="true"':''}>${PXY.map(([x,y],i)=>{const on=rack>>i&1,st=sel>>i&1,s=`--x:${(x-1.5)/3};--y:${y/3}`;return small?`<i style="${s}" class="${m>>i&1?'on':''}"></i>`:`<button data-a="fpin" data-v="${i}" style="${s}" class="${st?'on':''}" aria-pressed="${!!st}" aria-label="${i+1}번 핀 ${st?'남음':'넘어짐'}" ${on?'':'disabled'}>${i+1}</button>`}).join('')}</div>`;
const frKey=()=>'tc-frame-'+S.me,frSave=()=>{try{const f=S.f;f.R.some(x=>x.length)?localStorage.setItem(frKey(),JSON.stringify({id:f.nid,R:f.R,place:f.place,day:f.day})):localStorage.removeItem(frKey())}catch(e){}},frLoad=()=>{try{const o=JSON.parse(localStorage.getItem(frKey()));return o&&Array.isArray(o.R)&&o.R.length===10&&o.R.some(x=>x.length)?o:null}catch(e){return null}};
const strip=R=>{const T=frSum(R),at=frAt(R);return`<div class="fs_" role="img" aria-label="프레임 점수">${R.map((f,i)=>`<div class="${i===at?'at':''} ${i===9?'t10':''}"><span>${i+1}</span><b>${f.map((_,j)=>frMark(f,i,j)).join(' ')||'&nbsp;'}</b><em>${T[i]??'&nbsp;'}</em></div>`).join('')}</div>`};
const fFrame=()=>{const f=S.f,R=f.R,i=frAt(R),T=frSum(R),now=Math.max(0,...T.map(x=>x??0)),end=i>9,cur=end?[]:R[i],rk=end?0:rackOf(cur,i),first=rk===ALL,best_=frFill(R),nine=frFill(R,1);
  return`<h2 class="hd"><span>프레임 적기</span><button class="lk" data-a="fnew">새로 시작</button></h2>${strip(R)}
  <div class="tri"><div><span>지금 점수</span><b>${now}</b></div><div><span>${end?'최종':'최고 가능'}</span><b>${best_}</b></div><div><span>${end?'클린 게임':'9개 스페어'}</span><b>${end?R.every((x,i)=>frClean(x,i))?'성공':'실패':nine}</b></div></div>
  ${end?`<div class="card" style="margin-top:12px"><b class="ct">${T[9]}점으로 끝났어요</b><span class="soft">저장하면 내 기록에 스페어 성공률이 쌓여요. 점수판과 에버에는 들어가지 않아요.</span><button class="go wide" data-a="fsave">내 기록에 저장</button></div>`
  :`<h2>${i+1}프레임 ${cur.length+1}번째 공</h2>${first?'':`<div class="card aim">${aimTx(rk)}</div>`}<p class="soft">던진 뒤에 <b>남아 있는 핀</b>을 눌러 주세요.</p>${deckV(0,rk,f.sel)}<div class="yn">${`<button class="go" data-a="fball" data-v="0">${first?'스트라이크':'스페어'}</button>`}<button data-a="fball" data-v="sel" ${f.sel?'':'disabled'}>${f.sel?`남은 핀 ${bitN(f.sel)}개로 적기`:'남은 핀 고르기'}</button></div>`}
  <div class="yn"><button data-a="fundo" ${R[0].length?'':'disabled'}>한 공 되돌리기</button><button data-a="cancel">닫기</button></div><p class="soft" style="margin:12px 0 0">닫아도 적던 것은 이 폰에 남아 있어요.</p>`};
const frClean=(f,i)=>i<9?f[f.length-1]===0:f.length===3&&(f[0]===0||f[1]===0)&&(f[2]===0||f[1]===0||f[0]!==0);
/* 쌓인 기록에서 스트라이크율과 핀마다의 스페어 성공률 */
function frStat(L){const o={n:L.length,sum:0,hi:0,st:0,sc:0,sp:0,sn:0,lp:0,ln:0,cl:0,m:{}};for(const g of L){o.sum+=g.s;o.hi=Math.max(o.hi,g.s);if(g.r.every((f,i)=>frClean(f,i)))o.cl++;
    g.r.forEach((f,i)=>f.forEach((m,j)=>{const r=rackOf(f.slice(0,j),i);if(r===ALL){o.sc++;if(!m)o.st++}else if(rackOf(f.slice(0,j-1),i)===ALL){const x=o.m[r]??=[0,0];x[1]++;if(!m)x[0]++;if(isSplit(r)){o.ln++;if(!m)o.lp++}else{o.sn++;if(!m)o.sp++}}}))}return o}
const pct=(a,b)=>b?Math.round(a/b*100)+'%':'없음',logL=()=>Object.entries(D.log||{}).map(([id,g])=>({id,...g})).sort((a,b)=>b.d.localeCompare(a.d)||b.at-a.at),toolOn=()=>!gst()&&!!store?.log&&!!D.log;
const fLog=()=>{const L=logL(),o=frStat(L),M_=Object.entries(o.m).map(([m,[a,n]])=>({m:+m,a,n})).filter(x=>x.n>1).sort((x,y)=>x.a/x.n-y.a/y.n||y.n-x.n).slice(0,5);
  return`<h2 class="hd"><span>프레임 기록</span><span class="soft">${L.length}게임</span></h2><button class="go" data-a="frame">${frLoad()?'적던 게임 이어서 적기':'새 게임 적기'}</button>${L.length?`<div class="tri" style="margin-top:12px"><div><span>스트라이크</span><b>${pct(o.st,o.sc)}</b></div><div><span>스페어</span><b>${pct(o.sp,o.sn)}</b></div><div><span>스플릿</span><b>${pct(o.lp,o.ln)}</b></div></div><p class="soft" style="margin:8px 0 0">평균 ${one(o.sum/o.n)}, 최고 ${o.hi}, 클린 게임 ${o.cl}번. 스페어에서 스플릿은 뺐어요.</p>
  ${M_.length?`<h2>연습하면 좋을 핀</h2><div class="list">${M_.map(x=>`<div class="man">${deckV(x.m,0,0,1)}<span><b>${pinsOf(x.m).join('-')}번</b><span class="soft">${x.n}번 가운데 ${x.a}번 처리</span></span><span class="n">${pct(x.a,x.n)}</span></div>`).join('')}</div><p class="soft" style="margin:8px 0 0">두 번 넘게 남은 핀 가운데 많이 놓친 차례예요.</p>`:''}
  <h2>적은 게임</h2>${L.slice(0,30).map(g=>`<div class="card"><div class="row"><span><b class="ct">${g.s}점</b><span class="soft">${md(g.d)}${g.p?' '+esc(g.p):''}</span></span><button class="bad qt" data-a="fdelg" data-v="${esc(g.id)}">지우기</button></div>${strip(g.r)}</div>`).join('')}`:'<p class="soft" style="margin-top:12px">공을 던질 때마다 남은 핀을 누르면 점수와 최고 가능 점수가 나오고, 자주 놓치는 핀을 알려 줘요. 나만 볼 수 있어요.</p>'}<button data-a="cancel" class="wide">닫기</button>`};
const logCard=()=>{if(!toolOn())return'';const L=logL(),o=frStat(L);return`<button class="card line" data-a="flog"><span><b class="ct">프레임 기록</b><span class="soft">${L.length?`${L.length}게임, 스트라이크 ${pct(o.st,o.sc)}, 스페어 ${pct(o.sp,o.sn)}`:'남은 핀을 적으면 스페어 성공률을 알려 줘요'}</span></span><span class="go2">${frLoad()?'이어 적기':'보기'}</span></button>`};
/* 라인 노트: 볼링장마다 어떤 공으로 어디에 서서 어디를 봤는지 회원끼리 나눈다 */
const pkey=s=>String(s||'').replace(/\s+/g,'').toLowerCase(),lanesAt=p=>Object.entries(D.lane||{}).map(([id,x])=>({id,...x})).filter(x=>!p||pkey(x.p)===pkey(p)).sort((a,b)=>b.d.localeCompare(a.d)||b.at-a.at);
const fLane=()=>{const f=S.f,L=lanesAt(f.at),P=[...new Set(lanesAt('').map(x=>x.p))];return`<h2>라인 노트</h2><p class="soft">어떤 공으로 어디에 서서 어디를 봤는지 남기면 다음에 온 회원이 바로 참고할 수 있어요. 회원 모두에게 보여요.</p>${!f.at&&P.length>1||f.all?`<div class="chips" style="margin-top:12px">${btn('lpick','','전체',!f.at)}${P.slice(0,12).map(p=>btn('lpick',p,esc(p),pkey(p)===pkey(f.at))).join('')}</div>`:''}
  <h2>${f.at?esc(f.at)+' ':''}노트 ${L.length}개</h2>${L.slice(0,40).map(x=>`<div class="card"><div class="row"><span><b>${esc(nm(x.by))}</b><span class="soft">${md(x.d)}${f.at?'':' '+esc(x.p)}</span></span>${x.by===S.me||op()?`<button class="bad qt" data-a="ldel" data-v="${esc(x.id)}">지우기</button>`:''}</div>${x.b||x.s||x.a?`<p style="margin-top:8px"><b>${[x.b?esc(x.b):'',x.s?`${x.s}보드에 서서`:'',x.a?`${x.a}보드 보기`:''].filter(Boolean).join(', ')}</b></p>`:''}${x.t?`<p class="note" style="margin-top:4px">${esc(x.t)}</p>`:''}</div>`).join('')||'<p class="soft">아직 노트가 없어요. 첫 노트를 남겨 보세요.</p>'}
  <h2>노트 남기기</h2>${inp('p','볼링장','maxlength="30"')}<div style="margin-top:12px">${inp('b','쓴 공','maxlength="30" placeholder="공 이름"')}</div><div class="two" style="margin-top:12px">${inp('s','선 자리 (보드)','inputmode="numeric" maxlength="2" placeholder="1~39"')}${inp('a','본 곳 (보드)','inputmode="numeric" maxlength="2" placeholder="1~39"')}</div><label>느낀 점<textarea id="f-t" data-f="t" maxlength="200" rows="3" placeholder="뒤쪽이 많이 꺾였어요">${esc(f.t)}</textarea></label>${save('lsave','노트 올리기')}`};
/* 오늘 치는 일정에서 바로 쓰는 것 */
const waitP=e=>e.players?.[S.me]?playsOf(e.id).filter(p=>p.st==='open'&&p.k==='guess'&&ownP(p)==null&&scG(e,S.me,p.d.g)===null):[];
const dayCard=(e,home)=>{if(!e||e.date!==day()||!toolOn()||!e.players?.[S.me]&&e.rsvp?.[S.me]!=='yes'&&!host(e))return'';const id=e.id||S.eid,L=e.players&&plOn()?playsOf(id).filter(p=>p.st==='open'&&!pWin(e,p)):[],w=waitP({...e,id}),pg=e.players&&plOn()&&(op()||playsOf(id).length>0),n=lanesAt(e.place).length;
  return`<div class="card dc"><b class="ct">${home?`오늘 ${esc(e.title||e.kind)}`:'오늘 쓰는 도구'}</b><span class="soft">${w.length?`${w[0].d.g+1}게임 점수 맞히기에 아직 안 적었어요.`:L.length?`${L.slice(0,2).map(pTitle).join(', ')} 하는 중이에요.`:'치면서 바로 쓸 수 있어요.'}</span><div class="yn">${pg?`<button data-a="popen" data-v="${esc(id)}" class="${w.length?'go':'key'}">게임</button>`:''}<button data-a="frame" data-v="${esc(e.place||'')}">프레임 적기</button>${e.place?`<button data-a="lane" data-v="${esc(e.place)}">라인 노트${n?' '+n:''}</button>`:''}</div></div>`};
/* 같이하는 게임이 화면 아래에 가려 있으면 그 자리까지 내려 준다 */
const toPlay=()=>{const o=V.querySelector('[data-pl]'),h=document.querySelector('header');if(!o)return;for(let i=0;i<2;i++)scrollBy(0,o.getBoundingClientRect().top-Math.max(0,h.getBoundingClientRect().bottom)-4)};
const pAct=async(id,act,who,v)=>{const r=await write(()=>store.play.act(id,act,who||null,v??null));render();return r};
const playAct={
  popen(v){S.tab='game';S.eid=v;S.view='mini';S.g=0;go();if(playsOf(v).length)toPlay()},pnew(){S.f={k:'play',nid:uid(),kind:''};go()},
  /* Shared element: 고른 게임의 그림이 여는 화면의 제목 자리로 옮겨 간다 */
  pkind(v,b){const r=b?.querySelector('.ga')?.getBoundingClientRect(),e=E[S.eid],f=S.f;f.kind=v;f.g=v==='pair'?'all':gFree(e);f.sp=1;f.lines=2;f.lv=100;f.t='';f.n=1;f.pick=Object.fromEntries(pl(e).map(p=>[p.id,1]));if(v==='pair')f.p=mkPair(e);fly=!!r&&!still();go();fly=false;shared(r,V.querySelector('.gh .ga'))},pmix(){S.f.p=mkPair(E[S.eid]);render()},
  async psub(){const f=S.f,k=f.kind,I=Object.keys(f.pick),n=+f.n||0;if(k==='draw'){if(!f.t.trim())return no('무엇을 뽑는지 적어 주세요.','t');if(n<1||n>=I.length)return toast('뽑기에 넣을 사람이 뽑을 사람보다 많아야 해요.')}
    const o={poker:{g:f.g,sp:f.sp},bingo:{g:f.g,lines:f.lines},guess:{g:f.g},mission:{},pair:{g:f.g,p:f.p},boss:{lv:f.lv},draw:{t:f.t?.trim(),n,from:I}}[k];
    if(await write(async()=>{await flush(S.eid);await store.play.add(S.eid,f.nid,k,o)})){S.f=null;S.view='mini';go();toPlay();if(k!=='draw'||still())toast(k==='draw'?'뽑았어요.':'게임을 열었어요. 이제 회원에게도 보여요.',0,1)}},
  async pact(v,b){const[id,act,who,x]=v.split('|'),e=E[S.eid];if(act==='lock'&&!twice(b,'lock'+id,'한 번 더 누르면 마감돼요'))return;S.po2=b?.closest('details.fee')&&['strike','spare','undo'].includes(act)?id:'';const n0=pokerL(e,{d:D.plays[id]?.d||{}}).find(q=>q.i===who)?.H.length||0;
    if(await pAct(id,act,who,x)&&(act==='strike'||act==='spare')){const q=pokerL(e,{d:D.plays[id].d}).find(q=>q.i===who);if(q)setTimeout(toast,still()?0:700+220*(q.H.length-n0),`${q.H.slice(n0).map(c=>SU[c/13|0]+RN_(c)).join(', ')} 카드를 받았어요. 지금 패는 ${PN[q.v[0]]}${jong(PN[q.v[0]])?'이에요':'예요'}.`,0,1)}},
  async pguess(v){const n=$('gsv').value.trim();if(!/^\d{1,3}$/.test(n)||+n>300)return no('0점에서 300점까지 적어 주세요.','gsv');if(await pAct(v,'guess','',n)){delete S.gv?.[v];toast('적었어요. 마감할 때까지 나만 볼 수 있어요.',0,1)}},
  pmis(v){S.pm=S.pm===v?'':v;render()},async pend_(v,b){if(twice(b,'pend'+v,'한 번 더 누르면 끝나요')){S.px=v;await pAct(v,'end')}},async pdel(v,b){if(twice(b,'pdel'+v,'한 번 더'))await pAct(v,'del')},
  frame(v){const o=frLoad();S.f={k:'frame',nid:o?.id||newId(),R:o?.R||Array.from({length:10},()=>[]),place:o?.place||v||'',day:o?.day||day(),sel:0,back:S.f?.k==='flog'?S.f:null};go()},
  fpin(v){S.f.sel^=1<<+v;render()},
  fball(v){const f=S.f,i=frAt(f.R);if(i>9)return;const m=v==='sel'?f.sel:0;f.R[i].push(m);f.sel=0;const j=frAt(f.R);if(j<10){const r=rackOf(f.R[j],j);if(r!==ALL)f.sel=0}frSave();render()},
  fundo(){const f=S.f;for(let i=9;i>=0;i--)if(f.R[i].length){f.R[i].pop();break}f.sel=0;frSave();render()},
  fnew(v,b){const f=S.f;if(f.R[0].length&&!twice(b,'fnew','한 번 더 누르면 지워져요'))return;f.R=Array.from({length:10},()=>[]);f.nid=newId();f.day=day();f.sel=0;frSave();render()},
  async fsave(){const f=S.f;if(frAt(f.R)<10)return;if(await write(()=>store.log.add(f.nid,{d:f.day,p:f.place,r:f.R,s:frSum(f.R)[9]}))){try{localStorage.removeItem(frKey())}catch(e){}S.f=f.back||{k:'flog'};go();toast('내 기록에 저장했어요.',0,1)}},
  flog(){S.f={k:'flog'};go()},async fdelg(v,b){if(twice(b,'fd'+v,'한 번 더')&&await write(()=>store.log.del(v)))render()},
  lane(v){S.f=keep({k:'lane',nid:newId(),at:v||'',all:!v,p:v||'',b:'',s:'',a:'',t:''},'at');go()},lpick(v){S.f.at=v;S.f.all=true;if(v)S.f.p=v;render()},
  async lsave(){const f=S.f,n=x=>x===''?null:+x,bad=x=>x!==''&&!(+x>=1&&+x<=39);if(!f.p.trim())return no('볼링장 이름을 적어 주세요.','p');for(const k of['s','a'])if(bad(f[k]))return no('보드는 1에서 39까지예요.',k);if(!f.b.trim()&&!f.s&&!f.a&&!f.t.trim())return no('공이나 자리, 느낀 점 가운데 하나는 적어 주세요.','b');
    if(await write(()=>store.lane.add(f.nid,{p:f.p.trim(),b:f.b.trim(),s:n(f.s),a:n(f.a),t:f.t.trim(),d:day(),by:S.me}))){const at=f.p.trim();drop();playAct.lane(at);S.f.all=f.all;render();toast('노트를 올렸어요.',0,1)}},
  async ldel(v,b){if(twice(b,'ld'+v,'한 번 더')&&await write(()=>store.lane.del(v)))render()}};
const newId=()=>crypto.randomUUID?.()||'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
/* 적는 사이 화면이 새로 그려져도 적던 숫자를 지킨다 */
document.addEventListener('input',e=>{if(e.target.id==='gsv')(S.gv??={})[e.target.dataset.gp]=e.target.value});
/* 미리보기 놀이 끝 */
/* 게임 설명: 카드나 만드는 화면의 설명 버튼을 누르면 그 자리에서 아래에서 올라오는 창으로 보여 준다. 적던 화면은 그대로 남는다.
   하나는 [이름, 한 줄 소개, [순서대로 읽을 규칙], 예] 이다. 규칙을 바꾸면 여기 글도 함께 바꾼다 */
const HCP=br=>br?`티어 핸디를 쓰면 붙는 두 사람 가운데 높은 티어가 0점이고, 낮은 티어는 표의 차이만큼 받아요.`:'티어 핸디를 쓰면 참가한 사람 가운데 가장 높은 티어가 0점이고, 나머지는 표의 차이만큼 한 게임마다 받아요.';
const PAY=bung=>`참여하기를 누르고 참가비를 ${bung?'만든 사람이나 운영진':'운영진'}에게 현금으로 주세요. 참여 완료가 떠야 참가자가 돼요.`;
const HS={ // 점수 방식
  all:['총핀','모든 게임의 점수를 더해서 겨뤄요.',['그날 치는 모든 게임을 더해 가장 높은 사람이 1등이에요.','치는 중에는 모두가 적은 게임까지 더한 지금 순위가 나와요.'],'150점, 160점, 170점을 치면 총핀은 480점이에요.'],
  each:['게임당','게임마다 따로 등수를 정해요.',['1게임에서 져도 2게임에서 다시 겨룰 수 있어요.','상금도 게임마다 따로 나눠요. 카드에 적힌 금액은 한 게임 몫이에요.'],'한 게임에 1,000원씩 4게임이면 모두 4,000원이고, 네 번 겨뤄요.'],
  one:['한 게임만','고른 게임 하나의 점수로만 겨뤄요.',['다른 게임을 못 쳐도 고른 게임만 잘 치면 돼요.'],'']};
const HW={
  fee:b=>['개인 사이드','참가비를 모아 점수가 높은 사람이 상금을 받아요.',[PAY(b),'상금은 4명까지 1등만, 5명부터 2등까지, 8명부터 3등까지 받아요. 만든 사람이 다르게 정할 수도 있어요.',HCP(),'동점이면 그 등수의 상금을 더해서 똑같이 나눠요.'],'2,000원씩 5명이면 10,000원이 모여요. 1등이 7,000원, 2등이 3,000원을 받아요.'],
  br:b=>['토너먼트','둘씩 겨뤄서 이긴 사람만 다음 게임으로 올라가요.',[PAY(b),'참가를 마감하면 앱이 번호를 뽑아 상대를 정해요. 인원에 따라 첫 경기를 쉬고 올라가는 사람이 있어요.','한 게임에 한 경기씩 해요. 점수가 높은 사람이 올라가고, 동점이면 한 프레임을 더 쳐요.',HCP(1),'상금은 4명까지 1등만, 5명부터 2등까지 받아요. 만든 사람이 다르게 정할 수도 있어요.'],'8명이면 8강, 준결승, 결승까지 세 게임이에요.'],
  pot:()=>['바리','모두 같은 돈을 걸고 등수대로 나눠 받아요.',['1바리는 1,000원이에요. 2바리면 한 사람이 2,000원을 걸어요.','1몰은 1등이 모두 받아요. 2등이나 3등까지 나누거나 등수마다 금액을 정할 수도 있어요.','동점이면 그 등수의 몫을 더해서 똑같이 나눠요.','점수가 다 들어오면 누가 누구에게 얼마를 주는지 정산표에 나와요.'],'5명이 2바리씩 걸고 1몰로 하면 1등이 10,000원을 받아요. 내가 건 2,000원을 빼면 8,000원을 따요.'],
  pin:()=>['핀 내기','두 사람씩 핀 차이만큼 진 사람이 이긴 사람에게 줘요.',['1백은 1핀에 100원, 2백은 1핀에 200원이에요.','참가한 사람 모두와 한 번씩 견줘요. 세 명이면 나는 두 사람과 따로 셈해요.','점수가 다 들어오면 누가 누구에게 얼마를 주는지 정산표에 나와요.'],'1백에서 12핀을 졌으면 그 사람에게 1,200원을 줘요.'],
  poker:()=>[PK.poker[0],'공을 잘 치면 카드를 받아 포커 패를 만들어요.',['스트라이크를 치면 버튼을 눌러 카드 2장을 받아요. 스페어도 주기로 했으면 1장을 받아요.','카드는 일곱 장까지 모아요. 그중 가장 좋은 다섯 장을 앱이 골라 줘요.','운영진이 포커를 끝냈을 때 패가 가장 센 사람이 이겨요.','센 패부터 '+[...PN].reverse().join(', ')+' 차례예요.'],'스트라이크 두 번이면 카드가 4장이에요. 같은 숫자가 두 장 있으면 원 페어예요.'],
  bingo:()=>[PK.bingo[0],'아홉 칸에 적힌 미션을 팀이 함께 해내요.',['팀마다 다른 빙고판을 받아요.','우리 팀 누구든 미션을 해내면 그 칸을 눌러요. 잘못 눌렀으면 다시 눌러 지워요.','가로, 세로, 대각선으로 정한 줄 수를 먼저 채운 팀이 이겨요.'],'2줄 빙고면 두 줄을 먼저 채운 팀이 우승이에요.'],
  guess:()=>[PK.guess[0],'내가 몇 점을 칠지 맞혀요. 실력과 상관없이 이길 수 있어요.',['그 게임의 첫 공을 던지기 전에 점수를 적어요. 핸디를 뺀 점수예요.','운영진이 마감할 때까지 적은 점수는 나만 보여요.','실제 점수와 차이가 가장 작은 사람이 이겨요. 차이가 같으면 점수가 높은 사람이 앞서요.'],'150점이라고 적고 153점을 치면 3점 차이예요.'],
  mission:()=>[PK.mission[0],'남몰래 미션을 해내요.',['회원마다 다른 미션을 한 장씩 받아요. 옆 사람이 못 볼 때 미션 보기를 누르세요.','들키지 않고 해냈으면 해냈어요, 누가 알아채고 맞히면 들켰어요를 눌러요.','운영진이 게임을 끝내면 모두의 미션이 공개돼요.'],'세 사람과 하이파이브 하기가 나오면 티 나지 않게 세 번 하면 돼요.'],
  pair:()=>[PK.pair[0],'둘씩 짝이 되어 점수를 더해 겨뤄요.',['앱이 에버가 높은 절반과 낮은 절반을 섞어 짝을 지어요.','짝의 점수와 핸디를 더해 가장 높은 짝이 이겨요. 점수판에 적은 점수로 저절로 셈해요.','사람 수가 홀수면 한 짝은 세 명이고, 1인 평균으로 견줘요.'],'나와 짝이 160점과 180점을 치면 우리 짝은 340점이에요.'],
  boss:()=>[PK.boss[0],'모두 한편이 되어 보스를 잡아요.',['우리가 쓰러뜨린 핀만큼 보스의 체력이 줄어요. 핸디는 빼고 셈해요.','보스의 체력은 치는 사람들의 에버를 더해서 정해요. 에버가 없으면 150점으로 봐요.','마지막 게임까지 체력을 0으로 만들면 모두 이겨요.'],'보통 난이도는 모두가 자기 에버만큼 치면 잡아요. 쉬움은 에버의 97%, 어려움은 103%예요.'],
  draw:()=>[PK.draw[0],'앱이 사람을 공평하게 뽑아요.',['무엇을 뽑는지, 몇 명을 뽑는지 운영진이 정해요.','뽑기를 누르면 바로 결과가 나오고 모두의 화면에 보여요.'],'커피 살 사람 1명처럼 써요.'],
  card:()=>['팀퍼펙트 카드전','카드로 상대 팀을 공격하고 우리 팀을 지켜요.',['팀마다 카드 5장을 받아요. 다른 팀에는 안 보여요.','게임을 시작하기 전에 몇 번째 게임, 몇 프레임에 쓸지 골라 진행자에게 몰래 제출해요. 공격 카드는 받을 사람도 골라요.','그 프레임이 시작될 때 진행자가 카드를 공개해요. 방어 카드를 먼저 처리해요.','팀퍼펙트에 성공하면 한 게임마다 50점을 더해요. 1~9프레임은 매 프레임 팀에서 한 명 이상, 10프레임은 한 명이 3연속으로 스트라이크를 치면 성공이에요.'],'']};
const howS=([t,d,L,x],h=1)=>`${h?`<h2>${t}</h2>`:''}<p class="soft">${d}</p><ol>${L.map(s=>`<li>${s}</li>`).join('')}</ol>${x?`<p class="hx"><b>예를 들면</b> ${x}</p>`:''}`;
const howCards=()=>`<h2>카드 열 가지</h2>${['a','d'].map(k=>`<h3>${k==='a'?'공격':'방어'}</h3>${Object.entries(C).filter(x=>x[1][0]===k).map(([n,v])=>`<p class="hc_"><b>${n}</b> <span class="soft">${v[1]}</span></p>`).join('')}`).join('')}`;
/* v: 게임 이름, 내기 종류|점수 방식, 또는 sides(사이드 모두)와 minis(미니게임 모두) */
function howOf(v){const e=E[S.eid],bung=!!e&&e.kind!=='정기전',[k,g]=v.split('|'),all=(t,L)=>`<h2>${t}</h2>${L.map(x=>`<details><summary>${x[0]}</summary>${howS(x,0)}</details>`).join('')}`;
  if(k==='sides')return all('사이드 설명',[...(bung?[HW.pot(),HW.pin(),HW.br(1)]:[HW.fee(),HW.br()]),HS.all,HS.each,HS.one]);
  if(k==='minis')return all('미니게임 설명',Object.keys(PK).map(x=>HW[x]()));
  return howS(HW[k](bung))+(k==='card'?howCards():'')+(g&&HS[g]&&k!=='br'?howS(HS[g]):'')}
const howKey=s=>(s.t==='br'?'br':s.t?'fee':isPin(s)?'pin':'pot')+'|'+(s.g==='all'?'all':isEach(s.g)?'each':'one'),howB=(v,t='설명',c='key hwb')=>`<button class="${c}" data-a="how" data-v="${v}">${t}</button>`;
function how(v){document.getElementById('how')?.remove();const d=document.createElement('dialog');d.id='how';d.setAttribute('aria-label','게임 설명');d.innerHTML=`<div class="hwc" tabindex="-1">${howOf(v)}</div><button type="button" class="go wide">닫기</button>`;
  const end=()=>{d.close();d.remove()};d.onclick=e=>{if(e.target===d||e.target.closest('.go'))end()};d.oncancel=()=>setTimeout(()=>d.remove());document.body.append(d);d.showModal();d.querySelector('.hwc').focus({preventScroll:true})}

/* 볼도감: 공을 찾고, 스펙을 보고, 둘을 견주고, 내 공에 넣는다. 목록은 처음 열 때 한 번 받는다. 표가 아직 없으면 화면이 이 기능을 숨긴다 */
const BW=[16,15,14,13,12],CVS=['솔리드','펄','하이브리드','우레탄','폴리'],BS={q:'',cv:'',br:'',sym:'',rg:'',open:0,n:30,lb:15,cmp:[],y:0},BL={on:0,L:null,m:{},g:{},t:{}};
const dgOn=()=>gearOn()&&!!store?.balls,f3=n=>n.toFixed(3),ball=id=>BL.m[id]||!BL.L&&BL.g[id]||undefined;
/* 소리가 비슷한 글자(ㅐ와 ㅔ, 된소리)를 같게 보고 찾는다 */
const bnorm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\s\-_.,'’/()]/g,'').replace(/ᅢ/g,'ᅦ').replace(/ᅤ/g,'ᅨ').replace(/[ᅫᅬ]/g,'ᅰ').replace(/ᄁ/g,'ᄀ').replace(/ᄄ/g,'ᄃ').replace(/ᄈ/g,'ᄇ').replace(/ᄊ/g,'ᄉ').replace(/ᄍ/g,'ᄌ').replace(/[ᆺᆻᆮᇀᆽᆾ]/g,'ᆮ');
const bset=L=>{BL.L=L;BL.m=Object.fromEntries(L.map(x=>[x.id,x]));for(const x of L)x._=bnorm([x.br,BAL[x.br]||'',x.en,x.ko,x.al].join('|'))};
const BAL={햄머:'해머 hammer',스톰:'storm',로또그립:'로토그립 roto grip','900글로벌':'구백글로벌 900 global',콜롬비아300:'컬럼비아 columbia',에보나이트:'ebonite',트랙:'track',브런스윅:'브런즈윅 brunswick',래디칼:'라디칼 radical',DV8:'디브이에잇',스웨그:'swag',로드필드:'lordfield',레인마스터즈:'레인마스터스 lane masters'};
/* 손으로 적은 이름과 비슷한 도감 공: 두 글자씩 겹치는 만큼 점수를 준다. 이름 앞의 브랜드는 뗀다 */
const bgram=s=>{const o=new Set();for(let i=0;i<s.length-1;i++)o.add(s.slice(i,i+2));return o};
const blike=(name,n=3)=>{let s=bnorm(name);for(const k in BAL)for(const w of[k,...BAL[k].split(' ')].map(bnorm))if(w.length>3&&s.startsWith(w)&&s.length>w.length+3)s=s.slice(w.length);const a=bgram(s);if(!a.size)return[];
  return(BL.L||[]).map(x=>{let m=0;for(const t of[x.ko,x.en,...String(x.al||'').split(',')]){const q=bnorm(t),b=bgram(q);if(!b.size)continue;let k=0;for(const g of a)if(b.has(g))k++;m=Math.max(m,2*k/(a.size+b.size)+(q===s?.5:q.length>5&&(s.includes(q)||q.includes(s))?.25:0))}return[m,x]}).filter(r=>r[0]>=.65).sort((p,q)=>q[0]-p[0]||q[1].ord-p[1].ord).slice(0,n).map(r=>r[1])};
async function pullB(f){if(!dgOn()||BL.on||BL.L&&!f)return;BL.on=1;BL.err=0;try{bset(await store.balls.list())}catch(e){BL.err=1}BL.on=0;if(['balls','ball','bcmp','badm','bagfix'].includes(S.f?.k)){const y=scrollY;render();scrollTo(0,y)}}
const bhas=x=>BW.some(w=>x.sp?.[w])||!!x.sp?.[0],bsp=(x,lb)=>x.sp?.[lb]||null,brep=x=>bsp(x,15)||bsp(x,14)||bsp(x,16)||bsp(x,0)||Object.values(x.sp||{})[0]||null;
const bsub=x=>[x.br,x.cv].filter(Boolean).join(' · '),bsy=x=>x.sym===true?'대칭':x.sym===false?'비대칭':'확인 중';
const orb=(p,k='')=>`<span class="orb ${k}" aria-hidden="true">${p?`<img data-bp="${esc(p)}" alt="" ${store.balls.peek(p)?`src="${esc(store.balls.peek(p))}"`:''}>`:BALLI}</span>`;
const BALLI='<svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="27" fill="#2b2e36"/><circle cx="24" cy="17" r="3" fill="#0c0d10"/><circle cx="33" cy="17" r="3" fill="#0c0d10"/><circle cx="29" cy="26" r="3.500" fill="#0c0d10"/></svg>';
/* 화면에 나온 사진만 주소를 받아 붙인다 */
async function bpics(o=V){const I=[...o.querySelectorAll('img[data-bp]:not([src])')];if(!I.length||!store?.balls)return;try{const u=await store.balls.urls([...new Set(I.map(i=>i.dataset.bp))]);for(const i of I)if(u[i.dataset.bp])i.src=u[i.dataset.bp];else if(i.parentNode)i.parentNode.innerHTML=BALLI}catch(e){}}
document.addEventListener('error',e=>{const i=e.target;if(i.dataset?.bp)i.parentNode.innerHTML=BALLI},true);
const BRG=[['','전체'],['lo','2.50 이하'],['mid','2.50~2.55'],['hi','2.55 초과']];
const bfind=()=>{const T=BS.q.trim().split(/\s+/).map(bnorm).filter(Boolean),all=bnorm(BS.q),R=x=>brep(x)?.[0];
  return(BL.L||[]).filter(x=>(!T.length||T.every(t=>x._.includes(t)))&&(!BS.cv||x.cv===BS.cv)&&(!BS.br||x.br===BS.br)&&(BS.sym===''||x.sym===!!+BS.sym)&&(!BS.rg||R(x)&&(BS.rg==='lo'?R(x)<=2.5:BS.rg==='mid'?R(x)>2.5&&R(x)<=2.55:R(x)>2.55)))
    .map(x=>[all&&(bnorm(x.ko).startsWith(all)||bnorm(x.en).startsWith(all))?0:1,x]).sort((a,b)=>a[0]-b[0]||b[1].ord-a[1].ord).map(x=>x[1])};
const bnf=()=>(BS.br?1:0)+(BS.sym!==''?1:0)+(BS.rg?1:0);
const brow=x=>{const s=brep(x),w=bsp(x,15)?0:Object.keys(x.sp||{}).find(k=>x.sp[k]===s);return`<button class="ball" data-a="dgball" data-v="${esc(x.id)}">${orb(x.pic)}<span><b class="raw">${esc(x.ko)}</b>${x.en&&x.en!==x.ko?`<span class="soft raw">${esc(x.en)}</span>`:''}<span class="soft raw">${esc(bsub(x))}${s&&w&&w!=='0'?` · ${w}파운드 숫자`:''}</span></span>${s?`<span class="num"><small>RG</small>${f3(s[0])}${s[1]!=null?`<small>DIFF ${f3(s[1])}</small>`:''}</span>`:'<span class="soft no">스펙 확인 중</span>'}</button>`};
const bres=()=>{if(!BL.L)return BL.err?'<div class="card"><b class="ct">도감을 불러오지 못했어요</b><span class="soft">인터넷 연결을 확인하고 다시 눌러 주세요.</span><button class="wide" data-a="dgagain">다시 불러오기</button></div>':'<div class="bsk" role="status" aria-label="도감을 불러오는 중">'+'<i></i>'.repeat(6)+'</div>';
  const L=bfind(),q=BS.q.trim();return`<h2 class="hd"><span>공 ${L.length.toLocaleString('en-US')}개</span><span class="soft">숫자는 15파운드 기준</span></h2>${L.slice(0,BS.n).map(brow).join('')||`<div class="card"><b class="ct">찾는 공이 도감에 없어요</b><span class="soft">${q?'이름을 남기면 운영진이 확인하고 넣어요.':'필터를 풀면 다른 공이 보여요.'}</span>${q?`<button class="wide go" data-a="dgask">"${esc(q.slice(0,30))}" 넣어 달라고 하기</button>${blink()?'':'<button class="wide" data-a="gnew">내 볼백에 직접 적기</button>'}`:''}${bnf()||BS.cv?'<button class="wide" data-a="dgclear">필터 모두 풀기</button>':''}</div>`}${L.length>BS.n?'<div id="bmore" class="bsk"><i></i></div>':''}`};
const bchip=(k,v,t)=>`<button data-a="dgset" data-k="${k}" data-v="${esc(v)}" aria-pressed="${BS[k]===v}" class="${BS[k]===v?'on':''}">${esc(t)}</button>`;
const bhead=(t,b)=>`<h2 class="hd bh"><span class="raw">${esc(t)}</span><button data-a="dgback">${b}</button></h2>`;
const w5=()=>`<div class="w5" role="group" aria-label="무게">${BW.map(w=>`<button data-a="dglb" data-v="${w}" aria-pressed="${BS.lb===w}" aria-label="${w}파운드" class="${BS.lb===w?'on':''}">${w}</button>`).join('')}</div>`;
const btray=()=>BS.cmp.length&&BL.L?`<div class="tray"><div><span class="raw">${BS.cmp.length<2?`${esc(ball(BS.cmp[0])?.ko)}, 하나 더 골라 주세요`:BS.cmp.map(i=>esc(ball(i)?.ko)).join(' : ')}</span><button class="x" data-a="dgreset">비우기</button>${BS.cmp.length>1?'<button data-a="dgsee">비교 보기</button>':''}</div></div>`:'';
/* 숫자 롤링: 무게를 바꾸면 자리마다 0~9 띠가 옮겨 간다 */
let blast={};const broll=(k,v)=>{const t=f3(v),p=blast[k]||t;blast[k]=t;return`<span class="v" role="text" aria-label="${t}" data-roll="${t}">${[...p].map(c=>c==='.'?'<i><em><s>.</s></em></i>':`<i><em style="transform:translateY(-${c*34}px)">${[...'0123456789'].map(n=>`<s>${n}</s>`).join('')}</em></i>`).join('')}</span>`};
const blink=()=>BG.link&&D.gear?.[BG.link];
const bspin=()=>{for(const o of V.querySelectorAll('[data-roll]'))requestAnimationFrame(()=>requestAnimationFrame(()=>[...o.children].forEach((d,i)=>{const c=o.dataset.roll[i];if(c!=='.')d.firstChild.style.transform=`translateY(-${c*34}px)`})))};
const BHT={rg:'공이 얼마나 빨리 구르기 시작하는지 보여 줘요. 낮으면 일찍, 높으면 늦게 굴러요.',df:'오일 자국이 얼마나 넓게 퍼질 수 있는지 보여 줘요. 높을수록 훅이 커지기 쉬워요.'};
const bbar=(k,n,v,lo,hi,a,b)=>`<div class="sp"><div class="row"><b>${n}<button class="bq" data-a="dghint" data-v="${k}" aria-expanded="${BS.hint===k}">${n} 설명</button></b>${broll(k,v)}</div>${BS.hint===k?`<div class="bhint">${BHT[k]}</div>`:''}<div class="scale"><i style="left:${Math.max(3,Math.min(97,(v-lo)/(hi-lo)*100))}%"></i></div><div class="ends2"><span>${a}</span><span>${b}</span></div></div>`;
const bdl=L=>`<dl>${L.filter(x=>x[1]).map(([n,v])=>`<div><dt>${n}</dt><dd class="raw">${v}</dd></div>`).join('')}</dl>`;
const dgF={
  balls(){const br=[...new Set((BL.L||[]).map(x=>x.br))].sort((a,b)=>a.localeCompare(b,'ko'));
    return bhead('볼도감','닫기')+(blink()?`<div class="tip raw" style="margin:0 0 12px">${esc(blink().n)}: 같은 공을 찾아 누르고 이 공과 잇기를 눌러 주세요.</div>`:'')+`<div class="find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/></svg><input id="bq" type="search" enterkeyhint="search" autocomplete="off" maxlength="40" aria-label="공 이름으로 찾기" placeholder="한글이나 영문 이름" value="${esc(BS.q)}"></div>
    <div class="filt" role="group" aria-label="커버스톡"><button data-a="dgopen" aria-expanded="${!!BS.open}" class="${bnf()?'on':''}">필터${bnf()?' '+bnf():''}</button>${[['','모든 커버'],...CVS.map(c=>[c,c])].map(c=>bchip('cv',...c)).join('')}</div>
    ${BS.open?`<div class="card panel"><h3>브랜드</h3><div class="chips">${bchip('br','','전체')}${br.map(b=>bchip('br',b,b)).join('')}</div><h3>코어 모양</h3><div class="chips">${bchip('sym','','전체')}${bchip('sym','1','대칭')}${bchip('sym','0','비대칭')}</div><h3>RG (낮을수록 빨리 굴러요)</h3><div class="chips">${BRG.map(r=>bchip('rg',...r)).join('')}</div>${bnf()?'<button class="wide" data-a="dgclear">필터 모두 풀기</button>':''}</div>`:''}
    ${op()&&BL.L?`<button class="card line" data-a="dgadm" style="margin-top:12px"><span><b class="ct">도감 채우기</b><span class="soft">운영진만 보여요</span></span><span class="go2">열기</span></button>`:''}<div id="bres">${bres()}</div>${btray()}`},
  ball(){const x=ball(S.f.id),bk={balls:'목록으로',bcmp:'비교로',bag:'볼백으로',bagball:'볼백으로',bagfix:'뒤로'}[S.f.back?.k]||'내 공으로';if(!x)return bhead('볼도감',bk)+(BL.L?'<div class="card"><b class="ct">도감에서 빠진 공이에요</b></div>':bres());
    const s=bsp(x,BS.lb),z=bsp(x,0),my=gearOf(S.me).find(g=>g.b===x.id),inC=BS.cmp.includes(x.id),bars=v=>bbar('rg','RG',v[0],2.46,2.7,'빨리 굴러요','늦게 굴러요')+(v[1]!=null?bbar('df','DIFF',v[1],0,.06,'훅이 작아요','훅이 커요'):'');
    return bhead('볼도감',bk)+`<div class="center">${orb(x.pic,'xl')}<h2 class="raw">${esc(x.ko)}</h2><span class="soft raw">${esc([x.en!==x.ko?x.en:'',bsub(x)].filter(Boolean).join(' · '))}</span></div>
    <div class="card spec">${w5()}<span class="soft" style="margin-top:8px">${s||!z?BS.lb+'파운드 기준':'자료에 무게가 안 적힌 숫자예요'}</span>${s||z?bars(s||z):`<p class="empty">${bhas(x)?'이 무게의 숫자는 확인 중이에요. 다른 무게를 눌러 보세요.':'RG와 DIFF를 확인하고 있어요. 내 공에는 지금 바로 넣을 수 있어요.'}</p>`}</div>
    <div class="card">${bdl([['코어',esc(x.core)],['코어 모양',bsy(x)],['비대칭 정도 (ASY)',(s||z)?.[2]?f3((s||z)[2]):''],['커버스톡',esc(x.cover||x.cv)],['공장 표면',esc(x.fin)],['한국 소개',x.yr?x.yr+'년':''],['자료와 사진',x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.src||'원문')}</a>`:esc(x.src||'운영진 입력')]])}</div>
    <div class="acts">${blink()?`<button class="go" data-a="bgjoin" data-v="${esc(x.id)}">이 공과 잇기</button>`:`<button class="${my?'':'go'}" data-a="dgadd" data-v="${esc(x.id)}">${my?'내 공에 있어요':`${BS.lb}파운드로 내 공에 추가`}</button>`}<button data-a="dgcmp" data-v="${esc(x.id)}" class="${inC?'on':''}" ${bhas(x)?'':'disabled'}>${inC?'비교에서 빼기':'비교하기'}</button></div>${op()?`<button class="wide" data-a="dgedit" data-v="${esc(x.id)}">도감 고치기 (운영진)</button>`:''}${btray()}`},
  bcmp(){const[a,b]=BS.cmp.map(ball);if(!a||!b)return bhead('공 비교','목록으로')+bres();const p=bsp(a,BS.lb),q=bsp(b,BS.lb),n=x=>`<b>${esc(x.ko)}</b>`,say=[];
    const nu=(t,i)=>`<div class="cmp nu"><span class="soft">${t}</span><div>${[p,q].map(v=>`<span>${v?.[i]!=null?f3(v[i]):'<small>확인 중</small>'}</span>`).join('')}</div></div>`,tx=(t,g)=>`<div class="cmp"><span class="soft">${t}</span><div><span>${esc(g(a)||'확인 중')}</span><span>${esc(g(b)||'확인 중')}</span></div></div>`;
    if(p&&q){const r=p[0]-q[0],d=p[1]!=null&&q[1]!=null?p[1]-q[1]:null;say.push(Math.abs(r)<.01?'구르기 시작하는 때는 비슷해요.':`${n(r<0?a:b)} 쪽이 더 일찍 구르기 시작해요.`);if(d!=null)say.push(Math.abs(d)<.005?'훅이 커질 수 있는 정도도 비슷해요.':`${n(d>0?a:b)} 쪽이 훅이 더 커지기 쉬워요.`)}
    return bhead('공 비교','목록으로')+`${w5()}<span class="soft" style="margin:8px 0 16px">두 공 모두 ${BS.lb}파운드 기준</span><div class="card"><div class="vs2">${[a,b].map(x=>`<div>${orb(x.pic,'md')}<b class="raw">${esc(x.ko)}</b><span class="soft">${esc(x.br)}</span></div>`).join('')}</div>${nu('RG',0)}${nu('DIFF',1)}${tx('코어 모양',bsy)}${tx('커버스톡',x=>x.cv||x.cover)}${tx('공장 표면',x=>x.fin)}</div>
    <div class="card"><b class="ct">숫자로 본 차이</b>${say.length?`<ul class="say raw">${say.map(t=>`<li>${t}</li>`).join('')}</ul><span class="soft" style="margin-top:12px">표면, 지공, 던지는 방식에 따라 실제 느낌은 달라요.</span>`:'<span class="soft">이 무게의 숫자가 둘 다 있어야 견줄 수 있어요. 다른 무게를 눌러 보세요.</span>'}</div><button class="wide" data-a="dgreset">다른 공 고르기</button>`},
  badm(){if(!BL.L)return bhead('도감 채우기','닫기')+bres();const L=BL.L,n=L.filter(bhas).length,M=L.filter(x=>!bhas(x)).sort((a,b)=>b.ord-a.ord),np=L.filter(x=>!x.pic).length;
    return bhead('도감 채우기','닫기')+`<div class="card"><b class="ct">공 ${L.length.toLocaleString('en-US')}개 중 ${n.toLocaleString('en-US')}개 스펙 입력</b><div class="bbar"><i style="width:${n/(L.length||1)*100}%"></i></div>${np?`<span class="soft" style="margin-top:8px">사진이 없는 공은 ${np}개예요.</span>`:''}</div><button class="go wide" data-a="dgedit" data-v="">새 공 넣기</button>
    <h2 class="hd"><span>스펙이 빈 공</span><span class="soft">${M.length}개</span></h2>${M.slice(0,40).map(x=>`<button class="ball" data-a="dgedit" data-v="${esc(x.id)}">${orb(x.pic)}<span><b class="raw">${esc(x.ko)}</b><span class="soft raw">${esc(bsub(x))}</span></span><span class="go2">채우기</span></button>`).join('')||'<p class="empty">모두 채웠어요.</p>'}${M.length>40?'<p class="soft">새로 나온 공부터 40개만 보여요. 다른 공은 도감에서 찾아 고칠 수 있어요.</p>':''}`},
  bedit(){const f=S.f,dec='inputmode="decimal" maxlength="5" autocomplete="off"';
    return bhead(f.id?'도감 고치기':'새 공 넣기','취소')+`<div class="center">${f.blob?`<span class="orb xl"><img src="${f.blob}" alt=""></span>`:orb(f.pic,'xl')}<button data-a="dgpic">${f.pic||f.blob?'사진 바꾸기':'사진 넣기'}</button></div>
    ${inp('br','브랜드','maxlength="20" placeholder="브런스윅"')}${inp('ko','한글 이름','maxlength="40" placeholder="에토스"')}${inp('en','영문 이름','maxlength="60" placeholder="Ethos"')}${inp('al','별명 (검색에 쓰여요)','maxlength="120" placeholder="거미"')}
    <h2>커버와 코어</h2>${seg('cv',[['','모름'],...CVS.map(c=>[c,c])])}${inp('cover','커버스톡 이름','maxlength="80"')}<h2>코어 모양</h2>${seg('sym',[['','모름'],['s','대칭'],['a','비대칭']])}${inp('core','코어 이름','maxlength="80"')}${inp('fin','공장 표면','maxlength="120" placeholder="4000 Abralon"')}${inp('yr','한국 소개 연도','inputmode="numeric" maxlength="4" placeholder="2026"')}
    <h2>무게별 숫자</h2><p class="soft">모르는 칸은 비워 두세요.</p><div class="wt"><span></span><span class="soft">RG</span><span class="soft">DIFF</span><span class="soft">ASY</span></div>${BW.map(w=>`<div class="wt"><b>${w}</b>${['r','d','a'].map((k,i)=>`<input id="f-${k}${w}" data-f="${k}${w}" ${dec} aria-label="${w}파운드 ${['RG','DIFF','ASY'][i]}" value="${esc(f[k+w])}">`).join('')}</div>`).join('')}${inp('url','출처 주소','maxlength="300" inputmode="url" placeholder="https://"')}<p style="margin:24px 0 8px"><button class="go wide" data-a="dgsave">도감에 저장</button></p>${f.id?`<button class="bad wide" data-a="dgdel" data-v="${esc(f.id)}">도감에서 지우기</button>`:''}`}};
const bjump=(f,y=0)=>{S.f=f;blast={};go();scrollTo(0,y)};
/* 내 투구에 적은 기본 볼 무게를 먼저 고른다 */
const myLb=()=>{const w=D.bag?.thr?.lb;if(BW.includes(w))BS.lb=w};
const dgAct={
  dogam(){if(!dgOn())return;myLb();BG.link='';BS.y=0;S.f={k:'balls',back:null};go();pullB()},dgagain(){BL.err=0;const p=pullB(1);render();return p},
  dgback(){const f=S.f;if(f.k==='ball'||f.k==='bcmp')return bjump(f.back||(f.k==='ball'?null:{k:'balls',back:null}),f.back?.k==='balls'?BS.y:f.k==='ball'?f.y||0:BS.y);bjump(f.back||null,f.y||0);if(!S.f)$(f.k==='thr'?'thr':'gear')?.scrollIntoView({block:'center'})},
  dgball(v,o){const f=S.f,y=scrollY;if(f?.k==='balls')BS.y=y;const g=o?.dataset.lb!=null?{lb:+o.dataset.lb}:gearOf(S.me).find(g=>g.b===v),x=ball(v);if(g?.lb&&BW.includes(g.lb))BS.lb=g.lb;else if(x&&!bsp(x,BS.lb)){const w=[15,14,16,13,12].find(w=>bsp(x,w));if(w)BS.lb=w}BS.hint='';bjump({k:'ball',id:v,back:f||null,y});pullB()},
  dgset(v,b){BS[b.dataset.k]=v;BS.n=30;const l=V.querySelector('.filt')?.scrollLeft;render();const o=V.querySelector('.filt');if(o)o.scrollLeft=l},dgopen(){BS.open=!BS.open;render()},dgclear(){BS.br=BS.sym=BS.rg=BS.cv='';BS.n=30;render()},
  dglb(v){BS.lb=+v;render()},dghint(v){BS.hint=BS.hint===v?'':v;render()},
  async dgask(){const q=BS.q.trim().slice(0,60);if(q&&await write(()=>store.ideas.add(`볼도감에 "${q}" 공을 넣어 주세요.`)))toast('운영진에게 남겼어요. 확인하면 도감에 넣어요.',0,1)},
  async dgadd(v){const x=ball(v),L=gearOf(S.me);if(!x)return;if(L.some(g=>g.b===v))return toast('이미 내 공에 있어요.');if(L.length>=GMAX)return no('내 공은 50개까지예요. 안 쓰는 공을 먼저 지워 주세요.');const id=newId();if(await write(()=>store.gear.from(id,v,BS.lb,!L.some(g=>!g.off),x.ko))){render();toast('내 공에 넣었어요.',()=>write(()=>store.gear.del(id)).then(()=>render()))}},
  dgcmp(v){if(BS.cmp.includes(v))BS.cmp=BS.cmp.filter(x=>x!==v);else if(BS.cmp.length>1)return no('두 개까지 비교할 수 있어요. 아래에서 비우고 다시 골라 주세요.');else BS.cmp.push(v);if(BS.cmp.length===2)return dgAct.dgsee();render()},
  dgsee(){if(S.f?.k==='balls')BS.y=scrollY;bjump({k:'bcmp',back:S.f?.k==='balls'?S.f:{k:'balls',back:null}})},dgreset(){const c=S.f?.k==='bcmp';BS.cmp=[];c?bjump({k:'balls',back:null},BS.y):render()},
  dgadm(){if(!op())return;BS.y=scrollY;bjump({k:'badm',back:S.f,y:BS.y})},
  dgedit(v){if(!op())return;const x=v?ball(v):{},f={k:'bedit',id:v||'',back:S.f,y:scrollY,pic:x.pic||'',blob:'',sym:x.sym===true?'s':x.sym===false?'a':'',cv:x.cv||'',src:x.src||''};for(const k of['br','ko','en','al','cover','core','fin','yr','url'])f[k]=x[k]??'';for(const w of BW)['r','d','a'].forEach((k,i)=>f[k+w]=x.sp?.[w]?.[i]!=null?f3(x.sp[w][i]):'');bjump(f)},
  dgpic(){choose(false,async([file])=>{try{const im=await createImageBitmap(file),n=Math.min(im.width,im.height),c=document.createElement('canvas');c.width=c.height=360;const g=c.getContext('2d');g.beginPath();g.arc(180,180,180,0,7);g.clip();g.drawImage(im,(im.width-n)/2,(im.height-n)/2,n,n,0,0,360,360);const b=await new Promise(r=>c.toBlob(r,'image/webp',.85));if(!b||b.size>1048576)throw 0;if(S.f?.k!=='bedit')return;S.f.file=b;S.f.blob=URL.createObjectURL(b);const y=scrollY;render();scrollTo(0,y)}catch(e){toast('이 사진은 열 수 없어요. 다른 사진을 골라 주세요.')}})},
  async dgsave(){const f=S.f,t=k=>String(f[k]??'').trim(),sp={};if(!t('br'))return no('브랜드를 적어 주세요.','br');if(!t('ko'))return no('한글 이름을 적어 주세요.','ko');if(t('yr')&&!(+t('yr')>=1960&&+t('yr')<=2100))return no('연도를 네 자리로 적어 주세요.','yr');
    for(const w of BW){const[r,d,a]=['r','d','a'].map(k=>t(k+w));if(!r&&!d&&!a)continue;if(!(+r>=2.4&&+r<=2.9))return no('RG는 2.4에서 2.9 사이로 적어 주세요.','r'+w);if(d&&!(+d>=0&&+d<=.09))return no('DIFF는 0에서 0.09 사이로 적어 주세요.','d'+w);if(a&&!(+a>=0&&+a<=.09))return no('ASY는 0에서 0.09 사이로 적어 주세요.','a'+w);sp[w]=[+r,d?+d:null,a?+a:null]}
    if(t('url')&&!/^https:\/\/\S+$/.test(t('url')))return no('출처 주소는 https:// 로 시작해야 해요.','url');const old=ball(f.id);if(old?.sp?.[0]&&!Object.keys(sp).length)sp[0]=old.sp[0];for(const w of[10,11])if(old?.sp?.[w])sp[w]=old.sp[w];
    const id=f.id||'n'+newId().replace(/[^a-z0-9]/g,'').slice(0,20),p={sp,sym:f.sym==='s'?true:f.sym==='a'?false:null,cv:f.cv,yr:+t('yr')||null,pic:f.pic,src:t('url')===(old?.url||'')?f.src:'운영진 입력'};for(const k of['br','ko','en','al','cover','core','fin','url'])p[k]=t(k);
    if(await write(async()=>{if(f.file){p.pic=id.slice(0,24)+Date.now().toString(36);await store.balls.put(p.pic,f.file)}await store.balls.save(id,p);bset(await store.balls.list())})){bjump(f.back,f.y);toast('도감에 저장했어요.',0,1)}},
  dgdel(v){const x=ball(v),f=S.f;if(!x)return;sure({t:'도감에서 이 공을 지울까요?',x:[`<b>${esc(x.ko)}</b> 스펙과 사진`],k:['회원이 내 공에 적은 것'],w:'지우면 되돌릴 수 없어요.',go:async()=>{if(await write(async()=>{await store.balls.del(v);bset(await store.balls.list())})){BS.cmp=BS.cmp.filter(i=>i!==v);bjump({k:'balls',back:null},BS.y)}}})}};
document.addEventListener('input',e=>{if(e.target.id!=='bq')return;BS.q=e.target.value;BS.n=30;const o=$('bres');if(o){o.innerHTML=bres();bdraw()}});
let bio;const bdraw=()=>{bpics();bio?.disconnect();const m=$('bmore');if(m){bio=new IntersectionObserver(E=>{if(!E.some(e=>e.isIntersecting)||!m.isConnected)return;const L=bfind(),n=BS.n;BS.n+=30;m.insertAdjacentHTML('beforebegin',L.slice(n,BS.n).map(brow).join(''));if(L.length<=BS.n){bio.disconnect();m.remove()}else{bio.unobserve(m);bio.observe(m)}bpics()},{rootMargin:'600px'});bio.observe(m)}};
const dgAfter=()=>{if(!dgOn())return;gpull();bdraw();bspin()};
/* 내 공에 넣은 도감 공은 사진과 스펙이 따라온다. 도감 전체를 받지 않고 화면에 보이는 공만 받는다 */
const gpic=b=>ball(b)?ball(b).pic:'';
const gearSpec=(b,lb)=>{const x=ball(b);if(!x)return BL.L||b in BL.g?'':BL.t[b]>1?'스펙을 불러오지 못했어요':'스펙을 불러오는 중이에요';const s=lb?bsp(x,lb)||bsp(x,0):brep(x);
  return`${esc([bsub(x),x.sym==null?'':bsy(x)].filter(Boolean).join(' · '))}<br>${s?`RG <b>${f3(s[0])}</b>${s[1]!=null?` · <span class="nobr">DIFF <b>${f3(s[1])}</b></span>`:''}`:bhas(x)?'이 무게의 숫자는 확인 중이에요':'RG와 DIFF는 확인 중이에요'}`};
/* 받은 것이 있으면 참. 화면은 부른 쪽이 고친다 */
async function gfetch(A){const I=[...new Set(A)].filter(b=>!BL.L&&!(b in BL.g)&&BL.t[b]!==1&&!(BL.t[b]>Date.now()));if(!I.length)return false;for(const b of I)BL.t[b]=1;
  try{const L=await store.balls.some(I);for(const b of I)BL.g[b]=L.find(x=>x.id===b)||null}catch(e){for(const b of I)BL.t[b]=Date.now()+15e3}return true}
async function gpull(){if(await gfetch([...V.querySelectorAll('[data-gb]')].map(o=>o.dataset.gb))&&V.querySelector('[data-gb]')){const y=scrollY;render();scrollTo(0,y)}}

/* 마이볼백: 내 공을 한눈에 보고, 레이아웃과 표면 이력과 구매일을 적고, 게임마다 쓴 공을 골라 볼별 에버를 본다.
   점수(events)는 건드리지 않는다. 쓴 공은 따로 둔 표(D.bag.use)에 일정과 게임 번호로만 잇는다. 표를 못 읽으면 D.bag 이 null 이고 쓴 공과 기록 칸만 숨긴다 */
const GMAX=50,BGC=[['솔리드','#3987e5'],['펄','#199e70'],['하이브리드','#c98500'],['우레탄','#9085e9'],['폴리','#d95926'],['커버 모름','#5b5f6b']],BG={sel:'',inn:1,off:0,hint:'',u:{},link:'',nw:'',pk:-1,w:0,seen:''};
const bagOn=()=>gearOn()&&!!D.bag,gearIn=id=>gearOf(id).filter(x=>!x.off),bagUse=id=>D.bag?.use?.[id]||BG.u[id]||{};
const gsp=x=>{const b=x.b&&ball(x.b);return b?(x.lb?bsp(b,x.lb)||bsp(b,0):null)||brep(b):null},gcv=x=>x.b&&ball(x.b)?.cv||'커버 모름';
const gmeta=x=>{const b=x.b&&ball(x.b);return[b?.br,b?.cv,x.lb?x.lb+'파운드':''].filter(Boolean).map(esc).join(' · ')};
/* 내 공 사진이 있으면 그것을, 없으면 도감 사진을 쓴다 */
const gorb=(x,k='')=>x.pic?`<span class="orb ${k}" aria-hidden="true"><img data-gp="${esc(x.by+'/'+x.pic)}" alt="" ${store.gear.peek(x.by+'/'+x.pic)?`src="${esc(store.gear.peek(x.by+'/'+x.pic))}"`:''}></span>`:orb(x.b&&store.balls?gpic(x.b):'',k);
async function gpics(o=V){const I=[...o.querySelectorAll('img[data-gp]:not([src])')];if(!I.length||!store?.gear?.urls)return;try{const u=await store.gear.urls([...new Set(I.map(i=>i.dataset.gp))]);for(const i of I)if(u[i.dataset.gp])i.src=u[i.dataset.gp];else if(i.parentNode)i.parentNode.innerHTML=BALLI}catch(e){}}
document.addEventListener('error',e=>{const i=e.target;if(i.dataset?.gp&&i.parentNode){store?.gear?.drop?.(i.dataset.gp);i.parentNode.innerHTML=BALLI}},true);
/* 공마다 친 게임. 에버와 하이게임은 정기전과 승인된 벙만, 표면을 손본 뒤 게임 수는 모든 점수로 센다 */
const bagPlay=(who,gid,all)=>{const u=bagUse(who),L=[];for(const i in u){const e=E[i],s=e?.players?.[who]?.s;if(!s||!all&&!inEv(e))continue;for(let g=0;g<e.games;g++)if(u[i]['g'+g]===gid&&good(s['g'+g]))L.push([e.date,g,+s['g'+g]])}return L.sort((a,b)=>a[0].localeCompare(b[0])||a[1]-b[1])};
const bagSt=x=>{const L=bagPlay(x.by,x.id).map(a=>a[2]);return{L,n:L.length,ev:L.length?L.reduce((a,b)=>a+b,0)/L.length:0,hi:Math.max(0,...L)}};
const surfOf=id=>Object.entries(D.bag?.surf||{}).filter(x=>x[1].g===id).map(([i,x])=>({id:i,...x})).sort((a,b)=>b.d.localeCompare(a.d)||b.at-a.at);
const bdt=d=>(d.slice(0,4)===day().slice(0,4)?'':d.slice(0,4)+'년 ')+md(d);
const LOCKI='<span class="lock"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zm2 0h6V8a3 3 0 0 0-6 0z"/></svg>나만 봐요</span>';
const BGH={map:'왼쪽 공일수록 일찍 구르고, 위쪽 공일수록 훅이 커지기 쉬워요. 가까운 공은 겹치지 않게 조금 벌려 놓았어요.',lay:'차례대로 드릴링 각도, 핀에서 PAP까지 거리(인치), VAL 각도예요. 지공사가 적어 준 숫자를 그대로 넣으면 돼요.'};
const bgq=(k,t)=>`<button class="bq" data-a="bghint" data-v="${k}" aria-expanded="${BG.hint===k}">${t} 설명</button>`,bgh=k=>BG.hint===k?`<div class="bhint">${BGH[k]}</div>`:'';
/* 라인업 지도: 가로는 RG, 세로는 DIFF. 겹치면 서로 밀어낸다 */
const bagMap=A=>{const w=BG.w=Math.min(728,innerWidth-32)-34,L0=A.filter(x=>gsp(x)?.[1]!=null).length,h=Math.max(290,116+36*Math.ceil(L0*1.4/Math.floor((w-64)/36))),L=A.map(x=>[x,gsp(x)]).filter(a=>a[1]&&a[1][1]!=null).map(([x,s])=>{const X=40+(s[0]-2.46)/.24*(w-80),Y=64+(1-s[1]/.062)*(h-136);return{x,a:X,b:Y}});if(!L.length)return'';
  const many=L.length>14,d0=many?36:54;for(let n=0;n<240;n++)for(let i=0;i<L.length;i++){for(let j=0;j<i;j++){const p=L[i],r=L[j];let dx=p.a-r.a,dy=p.b-r.b,d=Math.hypot(dx,dy);if(!d){dx=1+i%2;dy=1;d=Math.hypot(dx,dy)}if(d<d0){const m=(d0-d)/2;dx/=d;dy/=d;p.a+=dx*m;p.b+=dy*m;r.a-=dx*m;r.b-=dy*m}}for(const z of L){z.a=Math.max(32,Math.min(w-32,z.a));z.b=Math.max(58,Math.min(h-58,z.b))}}
  if(!L.some(z=>z.x.id===BG.sel))BG.sel=L[0].x.id;
  return`<div class="map ${many?'many':''} ${BG.inn&&!still()?'in':''}" style="height:${h}px"><i class="ax"></i><span style="left:12px;top:8px">훅이 커요</span><span style="left:12px;bottom:36px">훅이 작아요</span><span style="left:12px;bottom:8px">일찍 굴러요</span><span style="right:12px;bottom:8px">늦게 굴러요</span>${L.map(z=>`<button class="bmk ${BG.sel===z.x.id?'on':''}" data-a="bgsel" data-v="${esc(z.x.id)}" aria-label="${esc(z.x.n)}" aria-pressed="${BG.sel===z.x.id}" style="left:${z.a.toFixed(1)}px;top:${z.b.toFixed(1)}px;--dx:${(w/2-z.a).toFixed(1)}px;--dy:${(h/2-z.b).toFixed(1)}px">${gorb(z.x)}</button>`).join('')}</div><div id="bgpick">${bagPick()}</div>`};
const bagPick=()=>{const x=D.gear?.[BG.sel]&&{id:BG.sel,...D.gear[BG.sel]},s=x&&gsp(x);return s?`<div class="pick">${gorb(x,'mm')}<span><b class="raw">${esc(x.n)}</b><span class="soft">RG ${f3(s[0])} · DIFF ${f3(s[1])}</span></span><button data-a="bgball" data-v="${esc(x.id)}">보기</button></div>`:''};
const bagMix=A=>{if(A.length<3)return'';const C=BGC.map(([n,c])=>[n,c,A.filter(x=>gcv(x)===n).length]).filter(a=>a[2]);return`<div class="card"><b class="ct">커버스톡 구성</b><div class="mixb" aria-hidden="true">${C.map(a=>`<i style="flex:${a[2]};background:${a[1]}"></i>`).join('')}</div><div class="mixl">${C.map(a=>`<span><i style="background:${a[1]}"></i>${a[0]} <b>${Math.round(a[2]/A.length*100)}%</b><small>${a[2]}개</small></span>`).join('')}</div></div>`};
const bagRow=x=>{const s=bagSt(x);return`<button class="mbl" data-a="bgball" data-v="${esc(x.id)}" ${x.b?`data-gb="${esc(x.b)}"`:''}>${gorb(x)}<span><b class="raw">${esc(x.n)}${x.main?' <i class="tag">주력</i>':''}</b>${gmeta(x)?`<span class="soft raw">${gmeta(x)}</span>`:''}${x.t?`<span class="soft raw">${esc(x.t)}</span>`:''}</span>${bagOn()?`<span class="ev">${s.n?`<small>에버</small>${s.ev.toFixed(1)}<small>${s.n}게임</small>`:'<small>기록 없음</small>'}</span>`:''}</button>`};
/* MY 탭의 입구 카드 */
const gearCard=id=>{if(!gearOn())return'';const own=id===S.me,L=gearIn(id),all=gearOf(id);if(!own&&!L.length)return'';const m=L.find(x=>x.main);
  return`<h2 class="hd" id="gear"><span${own?'':' class="raw"'}>${own?'마이볼백':esc(nm(id))+'님의 볼백'}</span><span class="soft">${L.length}개</span></h2>${all.length?`<button class="card bagc" data-a="bag" data-v="${esc(id)}"><span class="line"><span><b class="ct raw">${m?'주력은 '+esc(m.n):own?'주력 공을 정해 보세요':'쓰는 공 '+L.length+'개'}</b><span class="soft">볼백을 열어 라인업과 볼별 에버를 봐요</span></span><span class="go2">열기</span></span>${L.length?`<span class="pile">${L.slice(0,5).map(x=>`<span ${x.b?`data-gb="${esc(x.b)}"`:''}>${gorb(x)}</span>`).join('')}${L.length>5?`<span class="orb more">+${L.length-5}</span>`:''}</span>`:''}</button>`:`<div class="card"><b class="ct">쓰는 공을 넣어 보세요</b><span class="soft">볼백에 공을 넣으면 라인업과 볼별 에버를 볼 수 있어요.</span><button class="wide go" data-a="bgadd">공 더하기</button></div>`}${own&&dgOn()?'<button class="card line" data-a="dogam"><span><b class="ct">볼도감</b><span class="soft">공을 찾아 스펙을 보고 내 공에 넣어요</span></span><span class="go2">열기</span></button>':''}`};
const bagF={
  bag(){const who=S.f.id,own=who===S.me,A=gearIn(who),all=gearOf(who),O=all.filter(x=>x.off),wait=A.some(x=>x.b&&!ball(x.b)&&!(x.b in BL.g)),m=wait?'':bagMap(A),un=A.filter(x=>!gsp(x)).length,fx=own&&dgOn()?A.filter(x=>!x.b).length:0;
    return bhead(own?'마이볼백':nm(who)+'님의 볼백','닫기')+(A.length?`<div class="card"><div class="hrow"><b>라인업 한눈에 보기${bgq('map','라인업')}</b><span class="soft">${A.length}개</span></div>${bgh('map')}${wait?'<div class="bsk"><i class="big"></i></div>':m||'<span class="soft">도감에서 고른 공은 여기에 그림으로 모여요.</span>'}${m&&un&&!fx?`<span class="soft" style="margin-top:8px">숫자를 모르는 공 ${un}개는 그림에서 빠졌어요.</span>`:''}${fx?`<div class="fxb"><span><b>${fx}개는 그림에서 빠졌어요</b><span class="soft">손으로 적어서 RG와 DIFF를 몰라요. 도감의 같은 공과 이으면 나와요.</span></span><button class="key" data-a="bagfix">도감과 잇기</button></div>`:''}</div>${wait?'':bagMix(A)}`:own?'<div class="card"><b class="ct">볼백이 비어 있어요</b><span class="soft">볼도감에서 공을 고르면 사진과 스펙이 함께 들어와요.</span></div>':'')+
    `<h2 class="hd"><span>${own?'내 공':'쓰는 공'}</span><span class="soft">${own?`보관한 공까지 ${all.length} / ${GMAX}개`:A.length+'개'}</span></h2>${A.map(bagRow).join('')}${own?`${all.length<GMAX?`<button class="wide go" data-a="bgadd">공 더하기</button>${dgOn()?'<button class="wide lkb" data-a="gnew">도감에 없는 공 직접 적기</button>':''}`:'<p class="soft">50개를 다 채웠어요. 안 쓰는 공을 지우면 더 넣을 수 있어요.</p>'}${O.length?`<button class="fold" data-a="bgoff" aria-expanded="${!!BG.off}"><span>보관한 공 ${O.length}개</span><span class="soft">${BG.off?'접기':'펼치기'}</span></button>${BG.off?`<div style="margin-top:8px">${O.map(bagRow).join('')}</div>`:''}`:''}`:''}`},
  /* 손으로 적은 공마다 이름이 비슷한 도감 공을 먼저 보여 주고, 같은 공인지는 본인이 고른다 */
  bagfix(){const L=gearOf(S.me).filter(x=>!x.b);return bhead('도감과 잇기','볼백으로')+(!L.length?'<div class="card"><b class="ct">모두 이었어요</b><span class="soft">라인업 그림에서 볼 수 있어요.</span></div>':`<p class="soft" style="margin:0 0 12px">같은 공을 누르면 사진과 RG, DIFF가 들어와요. 적어 둔 이름과 메모는 그대로예요.</p>${!BL.L?bres():L.map(x=>{const C=blike(x.n);return`<div class="card fx"><div class="line">${gorb(x,'mm')}<span style="flex:1;min-width:0"><b class="ct raw">${esc(x.n)}</b><span class="soft raw">${[x.lb?x.lb+'파운드':'',x.off?'보관 중':'',esc(x.t||'')].filter(Boolean).join(' · ')||'내가 적은 공'}</span></span></div>${C.length?C.map(b=>{const s=brep(b);return`<button class="fxo" data-a="bgfit" data-v="${esc(x.id)}|${esc(b.id)}">${orb(b.pic,'mm')}<span><b class="raw">${esc(b.ko)}</b><span class="soft raw">${esc(bsub(b))}${s?` · RG ${f3(s[0])}`:''}</span></span><span class="go2">이 공이에요</span></button>`}).join(''):'<span class="soft" style="margin-top:12px">이름이 비슷한 공을 못 찾았어요.</span>'}<button class="wide" data-a="bglink" data-v="${esc(x.id)}">${C.length?'여기 없어요, 직접 찾기':'도감에서 직접 찾기'}</button></div>`}).join('')}`)},
  bagball(){const y=D.gear?.[S.f.id];if(!y)return bhead('마이볼백','볼백으로')+'<div class="card"><b class="ct">지운 공이에요</b></div>';const x={id:S.f.id,...y},own=x.by===S.me,b=x.b&&ball(x.b),s=bagSt(x),z=gsp(x),R=s.L.slice(-6),mx=Math.max(...R,1),mn=Math.min(...R,300)-25,F_=surfOf(x.id),n=F_.length?bagPlay(x.by,x.id,1).filter(a=>a[0]>=F_[0].d).length:0,buy=D.bag?.buy?.[x.id];
    return bhead(own?'마이볼백':nm(x.by)+'님의 볼백','볼백으로')+`<div class="center" ${x.b?`data-gb="${esc(x.b)}"`:''}>${gorb(x,'xl')}<h2 class="raw">${esc(x.n)}${x.main?' <i class="tag">주력</i>':''}</h2><span class="soft raw">${[gmeta(x),b&&b.sym!=null?bsy(b):'',x.off?'보관 중':''].filter(Boolean).join(' · ')}</span>${z?`<span class="soft">RG <b class="ink">${f3(z[0])}</b>${z[1]!=null?` · DIFF <b class="ink">${f3(z[1])}</b>`:''}</span>`:''}${x.t?`<span class="soft raw">${esc(x.t)}</span>`:''}</div>
    ${own?`<div class="yn"><button data-a="bgpic">${x.pic?'사진 바꾸기':'내 공 사진 올리기'}</button>${x.pic?`<button data-a="bgnopic">${x.b?'도감 사진으로':'사진 빼기'}</button>`:x.b&&dgOn()?`<button data-a="dgball" data-v="${esc(x.b)}" data-lb="${x.lb||''}">도감에서 보기</button>`:''}</div>${x.pic&&x.b&&dgOn()?`<button class="wide" data-a="dgball" data-v="${esc(x.b)}" data-lb="${x.lb||''}">도감에서 보기</button>`:''}${!x.b&&dgOn()?'<div class="tip">손으로 적은 공이에요. 도감의 공과 이으면 사진과 스펙이 따라와요.</div><button class="wide" data-a="bglink">도감에서 찾아 잇기</button>':''}`:x.b&&dgOn()?`<button class="wide" data-a="dgball" data-v="${esc(x.b)}" data-lb="${x.lb||''}">도감에서 보기</button>`:''}
    ${bagOn()?`<div class="card" style="margin-top:16px">${s.n?`<div class="big3"><div><span class="soft">에버</span><b data-cu="${s.ev.toFixed(1)}">${s.ev.toFixed(1)}</b></div><div><span class="soft">하이게임</span><b>${s.hi}</b></div><div><span class="soft">친 게임</span><b>${s.n}</b></div></div><div class="mbars" role="img" aria-label="최근 ${R.length}게임 ${R.join(', ')}">${R.map(v=>`<div class="${v===Math.max(...R)?'hi':''}">${v}<i style="height:${Math.round((v-mn)/(mx-mn)*78)+6}px"></i></div>`).join('')}</div><span class="soft" style="margin-top:8px">최근 ${R.length}게임. 정기전과 승인된 벙만 세요.</span>`:`<b class="ct">아직 이 공으로 친 기록이 없어요</b><span class="soft">${own?'점수를 적을 때 이 공을 고르면 에버와 하이게임이 쌓여요.':'점수에 이 공을 골라 두면 여기에 나와요.'}</span>`}</div>`:'<div style="height:16px"></div>'}
    ${own||x.lay?`<div class="card"><div class="hrow"><b>레이아웃${bgq('lay','레이아웃')}</b>${own?`<button data-a="gedit" data-v="${esc(x.id)}">${x.lay?'고치기':'적기'}</button>`:''}</div>${bgh('lay')}${x.lay?`<div class="lay" role="text" aria-label="${x.lay.join(' 곱하기 ')}">${x.lay.map((v,i)=>i===1?simM.fr(v):v).join(' <s>x</s> ')}</div>`:'<span class="soft">아직 안 적었어요.</span>'}${own?`<button class="wide" data-a="sim" data-v="${esc(x.id)}" style="margin-top:12px">${x.lay?'그림으로 보기':'그림 보며 맞춰 보기'}</button>`:''}</div>`:''}
    ${own?`${bagOn()?`<div class="card"><div class="hrow"><b>표면 관리</b>${LOCKI}</div>${F_.length?`<div class="tip" style="margin:0 0 8px">${n?`마지막으로 손본 뒤 ${n}게임 쳤어요.`:'손본 뒤 아직 기록이 없어요.'}</div><ul class="tl">${F_.map(a=>`<li class="${BG.nw===a.id?'new':''}"><span><b>${a.k}${a.r?' '+a.r:''}</b><span class="soft">${bdt(a.d)}</span></span><button class="x" data-a="bgsdel" data-v="${esc(a.id)}" aria-label="${bdt(a.d)} ${a.k} 지우기">지우기</button></li>`).join('')}</ul>`:'<span class="soft">샌딩이나 폴리싱을 한 날과 숫자를 적어 두면 여기에 쌓여요.</span>'}<button class="wide" data-a="bgsurf">표면 관리 적기</button></div>
    <div class="card"><div class="hrow"><b>구매일</b>${LOCKI}</div><span>${buy?kday(buy).replace(/ \(.\)$/,''):'<span class="soft">아직 안 적었어요. 공 고치기에서 적을 수 있어요.</span>'}</span></div>`:''}<div class="yn"><button data-a="gedit" data-v="${esc(x.id)}">공 고치기</button><button data-a="bgarch">${x.off?'볼백으로 꺼내기':'보관하기'}</button></div>`:''}`},
  bsurf(){const f=S.f,ch=L=>`<div class="chips">${L.map(g=>btn('set',g,g||'없음',String(f.r)===String(g),'data-k="r"')).join('')}</div>`;return bhead('표면 관리 적기','취소')+`<div class="card frm"><span class="ttl">무엇을 했어요?</span>${seg('kd',[['샌딩','샌딩'],['폴리싱','폴리싱']])}<span class="ttl">${f.kd==='샌딩'?'마지막 패드 숫자 (grit)':'폴리싱 전에 쓴 패드가 있으면 골라요'}</span>${ch(f.kd==='샌딩'?[360,500,1000,1500,2000,3000,4000,5000]:['',1000,1500,2000,3000])}${inp('d','날짜',`type="date" min="1980-01-01" max="${day()}"`)}</div><button class="wide go" data-a="bgssave">저장</button>`},
  gear(){const f=S.f;return bhead(f.ed?'공 고치기':'공 적기','취소')+`${f.ed&&D.gear[f.nid]?`<div class="center">${gorb({...D.gear[f.nid]},'xl')}${f.b&&dgOn()?`<span class="soft raw">${gearSpec(f.b,f.lb)}</span>`:''}</div>`:''}<div class="card frm">${inp('n','공 이름','maxlength="30" placeholder="보라 리액티브"')}<span class="ttl">무게 (파운드)</span><div class="chips w5g">${['',8,9,10,11,12,13,14,15,16].map(w=>btn('set',w,w||'모름',String(f.lb)===String(w),'data-k="lb"')).join('')}</div>${inp('t','메모 (안 적어도 돼요)','maxlength="60" placeholder="오일 많은 날에 써요"')}${f.off?'':`<span class="ttl">주력 공</span>${seg('main',[['','아니에요'],[1,'주력으로 써요']])}`}<p class="soft">회원 모두가 볼 수 있어요. 주력 공은 하나만 둘 수 있어요.</p></div>
    ${bagOn()?`<div class="card frm"><b class="ct">레이아웃</b><span class="soft">모르면 비워 두세요.</span><div class="lay3">${inp('la','드릴링 각도','inputmode="decimal" maxlength="5" autocomplete="off" placeholder="45"')}${inp('lp','핀-PAP 거리','inputmode="decimal" maxlength="5" autocomplete="off" placeholder="4"')}${inp('lv','VAL 각도','inputmode="decimal" maxlength="5" autocomplete="off" placeholder="35"')}</div></div>
    <div class="card frm"><div class="hrow"><b>구매일</b>${LOCKI}</div><input type="date" id="f-buy" data-f="buy" aria-label="구매일" min="1980-01-01" max="${day()}" value="${esc(f.buy)}"></div>`:''}<button class="wide go" data-a="gsave">${f.ed?'공 저장':'볼백에 넣기'}</button>${f.ed?`<button class="bad wide" data-a="gdrop" data-v="${esc(f.nid)}">이 공 지우기</button>`:''}`}};
const bgOwn=()=>{const x=D.gear?.[S.f?.id];return x&&x.by===S.me?{id:S.f.id,...x}:null},bgRe=()=>{const y=scrollY;render();scrollTo(0,y)};
const bagAct={
  bag(v){if(!gearOn())return;BG.inn=1;BG.hint='';BG.off=0;BG.sel=gearIn(v)[0]?.id||'';bjump({k:'bag',id:v,back:S.f||null,y:scrollY});if(v!==S.me)return bagSee(v)},
  bgball(v){if(!D.gear?.[v])return;BG.hint='';BG.cu=1;bjump({k:'bagball',id:v,back:S.f,y:scrollY})},
  bghint(v){BG.hint=BG.hint===v?'':v;bgRe()},bgoff(){BG.off=!BG.off;bgRe()},
  bgsel(v){BG.sel=v;V.querySelectorAll('.bmk').forEach(o=>{const y=o.dataset.v===v;o.classList.toggle('on',y);o.setAttribute('aria-pressed',y)});const o=$('bgpick');if(o){o.innerHTML=bagPick();bpics(o);gpics(o)}},
  bgadd(){if(!dgOn())return bagAct.gnew();myLb();BG.link='';BS.y=0;bjump({k:'balls',back:S.f||null,y:scrollY});return pullB()},
  bagfix(){bjump({k:'bagfix',back:S.f,y:scrollY});return pullB()},
  async bgfit(v){const[g,b]=v.split('|'),x=D.gear?.[g];if(!x||x.by!==S.me||x.b||!ball(b))return;const put=ball=>write(()=>store.gear.edit(g,{ball})),f=S.f;if(!await put(b))return;BG.sel=g;BG.inn=1;gearOf(S.me).some(x=>!x.b)?bgRe():bjump(f.back?.k==='bag'?f.back:{k:'bag',id:S.me,back:null});toast('도감과 이었어요.',async()=>{if(await put(null))bgRe()},1)},
  bglink(v){const x=v?D.gear?.[v]?.by===S.me&&{id:v,...D.gear[v]}:bgOwn();if(!x)return;BG.link=x.id;BS.q=x.n;BS.n=30;BS.y=0;BS.cv=BS.br=BS.sym=BS.rg='';bjump({k:'balls',back:S.f,y:scrollY});if(BL.L&&!bfind().length){BS.q='';render()}return pullB()},
  async bgjoin(v){const id=BG.link,b=ball(v);if(!b||!D.gear?.[id])return;if(await write(()=>store.gear.edit(id,{ball:v}))){let fix=S.f;while(fix&&fix.k!=='bagfix')fix=fix.back;if(fix&&!gearOf(S.me).some(x=>!x.b))fix=fix.back;BG.link='';BS.q='';bjump(fix?fix:{k:'bagball',id,back:{k:'bag',id:S.me,back:null}});toast('도감과 이었어요. 사진과 스펙이 따라와요.',0,1)}},
  gnew(){if(!gearOn())return;if(gearOf(S.me).length>=GMAX)return no('공은 50개까지예요. 안 쓰는 공을 먼저 지워 주세요.');const q=S.f?.k==='balls'?BS.q.trim().slice(0,30):'';bjump({k:'gear',nid:newId(),n:q,lb:D.bag?.thr?.lb||'',t:'',main:gearIn(S.me).length?'':1,la:'',lp:'',lv:'',buy:'',back:S.f||null,y:scrollY})},
  gedit(v){const x=D.gear?.[v];if(!x||x.by!==S.me)return;const l=x.lay||['','',''];bjump({k:'gear',nid:v,ed:1,b:x.b||'',off:x.off,n:x.n,lb:x.lb||'',t:x.t||'',main:x.main?1:'',la:l[0],lp:l[1],lv:l[2],buy:D.bag?.buy?.[v]||'',back:S.f,y:scrollY})},
  async gsave(){const f=S.f,t=k=>String(f[k]??'').trim(),n=t('n'),l=[t('la'),t('lp'),t('lv')],k=l.filter(Boolean).length;if(!n)return no('공 이름을 적어 주세요.','n');
    if(k&&k<3)return no('레이아웃은 숫자 세 개를 모두 적어 주세요.',['la','lp','lv'][l.findIndex(z=>!z)]);if(k){const[a,b,c]=l.map(Number);if(!(a>=0&&a<=90))return no('드릴링 각도는 0에서 90 사이예요.','la');if(!(b>=0&&b<=6.75))return no('핀-PAP 거리는 0에서 6.75인치 사이예요.','lp');if(!(c>=0&&c<=90))return no('VAL 각도는 0에서 90 사이예요.','lv')}
    if(f.buy&&f.buy>day())return no('구매일은 오늘까지만 고를 수 있어요.','buy');
    const p={n,lb:+f.lb||null,t:t('t'),...(f.off?{}:{main:!!f.main})},q=bagOn()?{lay:k?l.map(Number):null,buy:f.buy||''}:{};
    if(await write(async()=>{if(!f.ed)await store.gear.add(f.nid,p);if(f.ed||k||f.buy)await store.gear.edit(f.nid,f.ed?{...p,...q}:q)})){const b=f.back;f.ed?bjump(b,f.y):bjump(b?.k==='bag'?b:{k:'bag',id:S.me,back:null});toast(f.ed?'공을 고쳤어요.':'볼백에 공을 넣었어요.',0,1)}},
  gdrop(v){const x=D.gear?.[v],f=S.f;if(!x)return;const n=bagPlay(S.me,v,1).length,s=surfOf(v).length;sure({t:'이 공을 지울까요?',b:'공 지우기',x:[`<b>${esc(x.n)}</b>`+(x.pic?'과 내가 올린 사진':''),n?`이 공으로 친 ${n}게임 표시와 볼별 에버`:'',s?`표면 관리 기록 ${s}개`:'',D.bag?.buy?.[v]?'구매일':''],k:['적은 점수와 내 에버'],w:x.off?'지우면 되돌릴 수 없어요.':'기록을 남기고 싶으면 지우지 말고 보관하기를 눌러 주세요.',go:async()=>{if(await write(()=>store.gear.del(v))){bjump({k:'bag',id:S.me,back:null});toast('공을 지웠어요.',0,1)}}})},
  async bgarch(){const x=bgOwn();if(!x)return;const f=S.f,o=x.off,put=(off,main)=>write(()=>store.gear.edit(x.id,off?{off}:{off,main}));if(!await put(!o,false))return;BG.inn=1;bjump(f.back?.k==='bag'?f.back:{k:'bag',id:S.me,back:null});toast(o?'볼백으로 꺼냈어요.':'보관했어요. 기록은 그대로 남아요.',async()=>{if(await put(!!o,x.main))render()})},
  bgsurf(){const x=bgOwn();if(x)bjump({k:'bsurf',gid:x.id,sid:newId(),kd:'샌딩',r:2000,d:day(),back:S.f,y:scrollY})},
  async bgssave(){const f=S.f;if(!f.d||f.d>day())return no('날짜를 오늘까지에서 골라 주세요.','d');if(f.kd==='샌딩'&&!f.r)return no('패드 숫자를 골라 주세요.');if(await write(()=>store.gear.surf(f.sid,f.gid,{d:f.d,k:f.kd,r:+f.r||null}))){BG.nw=f.sid;bjump(f.back,f.y);BG.nw='';toast('표면 관리를 적었어요.',0,1)}},
  async bgsdel(v){const x=D.bag?.surf?.[v];if(!x)return;if(await write(()=>store.gear.unsurf(v))){bgRe();toast('기록 하나를 지웠어요.',async()=>{if(await write(()=>store.gear.surf(v,x.g,x)))bgRe()})}},
  bgpic(){const x=bgOwn();if(!x)return;choose(false,([f])=>crop(f,{t:'공이 네모에 꽉 차게 맞춰 주세요',go:async cut=>{const b=await cut(900,.88);if(b.size>2097152)throw{ko:'사진이 너무 커요. 다른 사진을 골라 주세요.'};await store.gear.photo(x.id,b,x.pic)},done(){bgRe();toast('공 사진을 바꿨어요.',0,1)}}))},
  async bgnopic(){const x=bgOwn();if(x&&await write(()=>store.gear.photo(x.id,null,x.pic))){bgRe();toast(x.b?'도감 사진으로 되돌렸어요.':'사진을 뺐어요.',0,1)}},
  /* 점수 화면의 쓴 공. 점수를 적는 칸을 다시 그리지 않고 단추와 고르는 칸만 바꾼다 */
  gbpk(v){BG.pk=BG.pk===+v?-1:+v;gbDraw(1)},
  async gbuse(v){const i=BG.pk,id=S.eid,e=E[id],g0=S.me,was={...bagUse(g0)[id]},p={},o=was['g'+i]||'';if(i<0||!e)return;p['g'+i]=v;if(v)for(let j=i+1;j<e.games;j++){const w=was['g'+j]||'';if(!w||w===o)p['g'+j]=v}
    const put=u=>{D.bag={...D.bag,use:{...D.bag.use,[g0]:{...D.bag.use[g0],[id]:u}}}};put({...was,...p});BG.pk=-1;gbDraw(1);if(!await write(()=>store.gear.use(id,p),'쓴 공을 저장하지 못했어요. 인터넷 연결을 확인하고 다시 골라 주세요.')){put(was);gbDraw(1)}}};
/* 다른 회원이 쓴 공 기록은 볼백을 열 때만 받는다 */
async function bagSee(who){if(!bagOn()||D.bag.use[who])return;try{BG.u[who]=await store.gear.uses(who)}catch(e){return}if(['bag','bagball'].includes(S.f?.k))bgRe()}
/* 게임마다 쓴 공 단추: 내 줄에만 나온다. 볼백에 공이 없으면 나오지 않는다 */
const gbOn=(e,p)=>p.id===S.me&&!p.guest&&bagOn()&&(gearIn(S.me).length>0||!!bagUse(S.me)[S.eid]),gbIn=g=>{const id=bagUse(S.me)[S.eid]?.['g'+g],x=id&&D.gear[id];return x?gorb(x,'mm')+`<span class="raw">${esc(x.n)}</span>`:'<span class="plus" aria-hidden="true">+</span><span>쓴 공</span>'};
const gbLab=g=>{const x=D.gear[bagUse(S.me)[S.eid]?.['g'+g]];return`${g+1}게임에 쓴 공 ${x?x.n:'고르기'}`},gbB=(e,p,g,k='')=>gbOn(e,p)?`<button type="button" class="gbt ${k}" id="gb-${g}" data-a="gbpk" data-v="${g}">${gbIn(g)}</button>`:'',gbP=(e,p)=>gbOn(e,p)?'<div id="mpk"></div>':'';
function gbDraw(f){const B=V.querySelectorAll('.gbt');if(!B.length||S.f)return;const k=S.eid+'|'+BG.pk+'|'+JSON.stringify(bagUse(S.me)[S.eid]||{})+Object.keys(BL.g).length;if(!f&&BG.seen===k&&V.querySelector('.gbt[aria-expanded]'))return;BG.seen=k;
  for(const o of B){const g=+o.dataset.v,x=D.gear[bagUse(S.me)[S.eid]?.['g'+g]];o.innerHTML=gbIn(g);o.classList.toggle('set',!!x);o.setAttribute('aria-expanded',BG.pk===g);o.setAttribute('aria-label',gbLab(g))}
  const o=$('mpk'),i=BG.pk,now=bagUse(S.me)[S.eid]?.['g'+i],A=gearIn(S.me),cur=D.gear[now];if(!o)return;const L=cur?.off?[{id:now,...cur},...A]:A;
  o.innerHTML=i<0||!V.querySelector('#gb-'+i)?'':`<div class="mpk"><b>${i+1}게임에 쓴 공</b><div class="mpl">${L.map(x=>`<button class="o ${now===x.id?'on':''}" data-a="gbuse" data-v="${esc(x.id)}">${gorb(x,'mm')}<span><b class="raw">${esc(x.n)}</b><span class="soft raw">${[x.b?ball(x.b)?.cv:'',x.t].filter(Boolean).map(esc).join(' · ')}</span></span>${now===x.id?'<span class="tag">골랐어요</span>':''}</button>`).join('')}</div>${now?'<button class="wide" data-a="gbuse" data-v="">공 안 적기</button>':''}<span class="soft">고르면 뒤 게임에도 같은 공이 들어가요. 바꾸면 바꾼 게임부터 달라져요.</span></div>`;bpics(V);gpics(V)}
const bagAfter=()=>{if(!gearOn())return;if(S.eid+S.view!==BG.at){BG.at=S.eid+S.view;BG.pk=-1}gpics();
  if(V.querySelector('.gbt')){gbDraw(1);if(dgOn())gfetch(gearOf(S.me).map(x=>x.b).filter(Boolean)).then(n=>{if(n)gbDraw(1)})}
  const m=V.querySelector('.map');if(m&&BG.inn){BG.inn=0;[...m.querySelectorAll('.bmk')].forEach((o,i)=>o.style.transitionDelay=Math.min(i,12)*60+'ms');requestAnimationFrame(()=>requestAnimationFrame(()=>{m.classList.remove('in');setTimeout(()=>m.querySelectorAll('.bmk').forEach(o=>o.style.transitionDelay=''),1400)}))}
  const c=BG.cu&&V.querySelector('[data-cu]');if(c){BG.cu=0;if(!still()){const v=+c.dataset.cu,t0=performance.now(),k=t=>{const p=Math.min(1,Math.max(0,(t-t0)/600));c.textContent=(v*(1-(1-p)**3)).toFixed(1);if(p<1&&c.isConnected)requestAnimationFrame(k);else c.textContent=v.toFixed(1)};requestAnimationFrame(k)}}};
addEventListener('resize',()=>{if(S.f?.k==='bag'&&Math.min(728,innerWidth-32)-34!==BG.w)bgRe()});

/* 레이아웃 시뮬레이터와 내 투구. 공에 지공 자리를 그리고, 도감의 RG와 DIFF로 레인 위 움직임을 계산해 보여 준다. 저장은 공의 레이아웃(gear.lay) 칸에 한다.
   내 PAP와 투구 숫자는 MY 탭의 내 투구에서 한 번 적고, 본인만 읽는 표(my_throw)에 둔다. 비어 있는 칸은 예시 값(EX)으로 계산한다 */
const simM=(()=>{
/* 공 위의 자리 계산. 앞이 그립 중심, x 오른쪽, y 위. 길이는 공 겉면을 따라 잰 인치 (반 바퀴의 반이 6.75인치)
   듀얼 앵글: 드릴링 각도(핀에서 CG나 MB로 가는 줄과 PAP로 가는 줄 사이) x 핀에서 PAP 거리 x VAL 각도(PAP에서 핀으로 가는 줄과 VAL 사이) */
const GEO=(()=>{const A=i=>i/6.75*Math.PI/2,D=Math.PI/180,mix=(a,s,b,t)=>a.map((v,i)=>v*s+b[i]*t),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
const go=(p,t,a)=>mix(p,Math.cos(a),t,Math.sin(a)),at=(x,y)=>go([Math.sin(A(x)),0,Math.cos(A(x))],[0,1,0],A(y)),inch=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))))/(Math.PI/2)*6.75;
const tan=(a,b)=>nrm(mix(b,1,a,-dot(a,b)));/* a 에서 b 로 가는 방향 */
const ang=(p,a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(tan(p,a),tan(p,b)))))/D;
function layout({da,d,val,x,y,left,po,span,nt}){const M=[Math.sin(A(x)),0,Math.cos(A(x))],P=go(M,[0,1,0],A(y)),up=mix(M,-Math.sin(A(y)),[0,1,0],Math.cos(A(y))),e=[Math.cos(A(x)),0,-Math.sin(A(x))];
  const pin=go(P,mix(up,Math.cos(val*D),e,-Math.sin(val*D)),A(d)),t=tan(pin,P),b=mix(t,Math.cos(da*D),cross(pin,t),-Math.sin(da*D));
  const o={G:[0,0,1],P,up:go(P,up,A(2.6)),dn:go(P,up,-A(2.6)),pin,cg:go(pin,b,A(po)),mb:go(pin,b,Math.PI/2),f1:at(-.62,nt?0:span/2+.48),f2:at(.62,nt?0:span/2+.48),th:nt?null:at(0,-span/2-.53)};/* 엄지를 안 쓰면 두 손가락 구멍의 가운데가 그립 중심이다 */
  if(left)for(const k in o)if(o[k])o[k]=[-o[k][0],o[k][1],o[k][2]];return o}
return{A,at,go,tan,inch,ang,layout,cross,mix,dot,nrm}})();
/* 공의 무게 분포와 레인 위 움직임 계산. 단위는 m, kg, s (RG는 인치로 받는다)
   1) 도감의 RG, DIFF, ASY로 뚫기 전 공의 관성 텐서를 만들고 손가락 구멍 셋에서 빠진 무게를 뺀다
   2) 그 공을 내 PAP로 돌려 굴린다. 미끄럼 마찰과 강체 회전 방정식(Euler)을 0.001초마다 푼다
   3) 회전축이 공 위에서 옮겨 간 길이가 트랙 플레어다 */
const PHY=(()=>{const IN=.0254,R=4.297*IN,g=9.81,BD=41.5*IN/39,FT=.3048,D=Math.PI/180;
const mv=(M,v)=>[M[0]*v[0]+M[1]*v[1]+M[2]*v[2],M[3]*v[0]+M[4]*v[1]+M[5]*v[2],M[6]*v[0]+M[7]*v[1]+M[8]*v[2]],tv=(M,v)=>[M[0]*v[0]+M[3]*v[1]+M[6]*v[2],M[1]*v[0]+M[4]*v[1]+M[7]*v[2],M[2]*v[0]+M[5]*v[1]+M[8]*v[2]],X=GEO.cross,out=(M,a,k)=>{for(let i=0;i<3;i++)for(let j=0;j<3;j++)M[i*3+j]+=k*a[i]*a[j]},eye=(M,k)=>{M[0]+=k;M[4]+=k;M[8]+=k};
const inv=M=>{const[a,b,c,d,e,f,p,q,r]=M,t=a*(e*r-f*q)-b*(d*r-f*p)+c*(d*q-e*p);return[e*r-f*q,c*q-b*r,b*f-c*e,f*p-d*r,a*r-c*p,c*d-a*f,d*q-e*p,b*p-a*q,a*e-b*d].map(v=>v/t)};
/* 대칭 3x3 의 고윳값과 방향 (Jacobi) */
const eig=M=>{const A=[[M[0],M[1],M[2]],[M[3],M[4],M[5]],[M[6],M[7],M[8]]],V=[[1,0,0],[0,1,0],[0,0,1]];for(let n=0;n<30;n++)for(const[p,q]of[[0,1],[0,2],[1,2]]){if(Math.abs(A[p][q])<1e-16)continue;const t=.5*Math.atan2(2*A[p][q],A[q][q]-A[p][p]),c=Math.cos(t),s=Math.sin(t);for(let k=0;k<3;k++){const a=A[k][p],b=A[k][q];A[k][p]=c*a-s*b;A[k][q]=s*a+c*b}for(let k=0;k<3;k++){const a=A[p][k],b=A[q][k];A[p][k]=c*a-s*b;A[q][k]=s*a+c*b}for(let k=0;k<3;k++){const a=V[k][p],b=V[k][q];V[k][p]=c*a-s*b;V[k][q]=s*a+c*b}}return[0,1,2].map(i=>({v:A[i][i],a:[V[0][i],V[1][i],V[2][i]]})).sort((a,b)=>a.v-b.v)};
/* 구멍: 지름, 깊이(인치), 파낸 재료의 밀도(g/cc) */
const HOLE={fd:31/32,fz:2,td:1.0625,tz:2.5,rho:1.1};
function drill(o,{rg,diff,asy=0,lb=15},H=HOLE){const m=lb*.45359,a=o.pin,c=GEO.nrm(GEO.mix(o.mb,1,a,-GEO.dot(a,o.mb))),b=X(a,c),I=Array(9).fill(0),s=[0,0,0];let M=m;
  out(I,a,m*(rg*IN)**2);out(I,c,m*((rg+diff)*IN)**2);out(I,b,m*((rg+diff-asy)*IN)**2);
  if(H)for(const[u,d,z]of[[o.f1,H.fd,H.fz],[o.f2,H.fd,H.fz],[o.th,H.td,H.tz]]){if(!u)continue;const r=d/2*IN,h=z*IN,k=H.rho*1000*Math.PI*r*r*h,l=R-h/2,T=k*(r*r/4+h*h/12);eye(I,-(T+k*l*l));out(I,u,T+k*l*l-k*r*r/2);M-=k;for(let i=0;i<3;i++)s[i]-=k*l*u[i]}
  const q=s.map(v=>v/M);eye(I,-M*GEO.dot(q,q));out(I,q,M);const e=eig(I),G=e.map(x=>Math.sqrt(x.v/M)/IN);return{I,m:M,rg:G[0],diff:G[2]-G[0],asy:G[2]-G[1],low:e[0].a,high:e[2].a}}
/* 레인: oil 피트까지 오일. mu=[오일 위, 마른 곳]. 공개 자료의 0.04와 0.2 */
function roll(o,ball,{mps,rpm,rot,tilt,left},{oil=41,mu=[.04,.2],fk=1,loft=3}={}){const{I,m}=ball,J=inv(I),L=left?-1:1,w0=rpm*Math.PI/30,ct=Math.cos(tilt*D),ax=[-L*Math.cos(rot*D)*ct,-Math.sin(rot*D)*ct,Math.sin(tilt*D)],wd=left?ax.map(v=>-v):ax,pole=left?o.P.map(v=>-v):o.P;
  /* 공에 붙은 축 → 레인 축. 회전 벡터가 PAP를 지나게 놓는다 (왼손은 PAP가 회전 벡터의 반대쪽 끝) */
  const t=GEO.nrm(X(Math.abs(pole[2])>.9?[0,1,0]:[0,0,1],pole)),n=X(pole,t),T=GEO.nrm(X([0,0,1],wd)),N=X(wd,T),Q=Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)Q[i*3+j]=wd[i]*pole[j]+T[i]*t[j]+N[i]*n[j];
  let w=pole.map(v=>v*w0),x=0,y=loft*FT,vx=0,vy=mps,C=Q,fl=0,fo=0,roll=0,hook=0,tm=0,rate=0;const dt=.001,path=[[loft*FT/FT,0]],rot3=[Q],axis=[pole],con=[Math.PI/2+tilt*D],end=60*FT;let pa=pole;
  const f=(w,vx,vy,C,y)=>{const W=mv(C,w),ux=vx-R*W[1],uy=vy+R*W[0],u=Math.hypot(ux,uy),b=near(y/FT,oil-1,oil+1),k=b(mu)*(1+fk*(Math.min(1,rate/FL)-.5)),F=-k*m*g*Math.tanh(u/.05)/(u||1),fx=F*ux,fy=F*uy,tq=tv(C,[R*fy,-R*fx,0]),Iw=mv(I,w),z=X(w,Iw);return{dw:mv(J,[tq[0]-z[0],tq[1]-z[1],tq[2]-z[2]]),ax:fx/m,ay:fy/m,u}};
  while(y<end&&tm<5){const a=f(w,vx,vy,C,y),w1=w.map((v,i)=>v+a.dw[i]*dt/2),b=f(w1,vx+a.ax*dt/2,vy+a.ay*dt/2,C,y);w=w.map((v,i)=>v+b.dw[i]*dt);vx+=b.ax*dt;vy+=b.ay*dt;x+=vx*dt;y+=vy*dt;tm+=dt;
    /* 자세: C <- C * exp(w dt) */const s=Math.hypot(...w1),h=s*dt,e=w1.map(v=>v/s),c=Math.cos(h),q=Math.sin(h),d=1-c,E=[c+d*e[0]*e[0],d*e[0]*e[1]-q*e[2],d*e[0]*e[2]+q*e[1],d*e[0]*e[1]+q*e[2],c+d*e[1]*e[1],d*e[1]*e[2]-q*e[0],d*e[0]*e[2]-q*e[1],d*e[1]*e[2]+q*e[0],c+d*e[2]*e[2]];C=[0,3,6].flatMap(i=>[0,1,2].map(j=>C[i]*E[j]+C[i+1]*E[j+3]+C[i+2]*E[j+6]));
    const p=GEO.nrm(w),dd=Math.acos(Math.min(1,GEO.dot(p,pa)))*R/IN;pa=p;if(!roll){fl+=dd;if(y<oil*FT)fo+=dd;rate=dd/dt*(2*Math.PI/s)}if(!roll&&b.u<.06)roll=y/FT;
    const k=Math.round(tm/dt);if(k%40===0){path.push([y/FT,x/BD]);rot3.push(C);if(!roll){axis.push(p);con.push(Math.acos(-L*mv(C,p)[2]*L))}}}
  path.push([y/FT,x/BD]);rot3.push(C);return{path:path.map(p=>[p[0],-L*p[1]]),rot3,axis:left?axis.map(a=>a.map(v=>-v)):axis,con:left?con.map((c,i)=>i?Math.PI-c:c):con,flare:fl,oil:fo,dry:fl-fo,roll:roll||60,hook:-L*x/BD,angle:Math.atan2(-L*vx,vy)/D,t:tm,kmh:Math.hypot(vx,vy)*3.6}}
const FL=.8,near=(y,a,b)=>mu=>y<=a?mu[0]:y>=b?mu[1]:mu[0]+(mu[1]-mu[0])*(y-a)/(b-a);
return{drill,roll,HOLE,eig,R,BD}})();
/* 공 그리기: 겉면 무늬와 로고는 도감 사진에서, 구멍은 계산한 자리에서 안쪽까지 그린다. 화면 하나(WebGL)로 큰 공과 레인 위 공을 모두 그린다 */
const mkOrb=()=>{const c=document.createElement('canvas'),g=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});if(!g)return null;
const fs=`precision highp float;
uniform mat3 M;uniform vec3 f1,f2,th,cg,up,pin,mb,ka,kb,kc;uniform float R,gls,core,asy,tx,hc,top;uniform vec2 O,S;uniform sampler2D T,K,Q;
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 env(vec3 r){vec3 c=mix(vec3(.05,.05,.07),vec3(.20,.21,.26),smoothstep(-.3,1.,r.y));
 vec2 w=vec2(r.x+.35*r.y,r.z-.62*r.y)/max(r.y,.05);float a=step(.1,r.y)*smoothstep(.62,.50,abs(w.x))*smoothstep(.34,.26,abs(w.y));c+=vec3(1.,.98,.95)*a*(1.1+.5*w.y);
 c+=vec3(.5,.6,.9)*smoothstep(.72,.95,r.x)*smoothstep(-.5,.2,r.y)*.55;c+=vec3(.30,.24,.20)*smoothstep(-.5,-.95,r.y)*.35;return c;}
vec3 skin(vec3 p){vec3 q=p*1.7+vec3(3.1,1.7,5.2);float w=fb(q);float v=fb(q*vec3(1.,1.6,1.)+2.6*vec3(w,fb(q+4.),w));vec3 c=mix(ka,kb,smoothstep(.40,.52,v));c=mix(c,kc,smoothstep(.57,.68,v)*.7);
 float z=dot(p,cg);if(tx>.5&&z>0.){vec3 e=cross(up,cg);vec2 u=vec2(dot(p,e),dot(p,up));float d=length(u);vec3 t=texture2D(T,u*vec2(.5,-.5)*1.02+.5).rgb;c=mix(c,t,smoothstep(.66,.46,d));}return c;}
float hole(vec3 p,vec3 d,vec3 u,float r,float dep,float px,out vec3 col,out float bev){float a=dot(p,u);vec3 o=p-u*a;float l=length(o);bev=0.;col=vec3(0.);if(a<0.||l>r*1.35)return 0.;
 bev=smoothstep(r*1.16,r*1.04,l);vec3 e=d-u*dot(d,u);float A=dot(e,e),B=dot(o,e),C=dot(o,o)-r*r,t=A<1e-5?9.:(-B+sqrt(max(B*B-A*C,0.)))/A,f=-dot(d,u),tb=f>1e-4?(a-sqrt(1.-r*r)+dep)/f:9.;
 if(t<tb){vec3 w=o+e*t;float z=f*t;vec3 N=-normalize(w);vec3 vN=M*N;float li=.25+.75*max(0.,dot(vN,normalize(vec3(-.3,.8,.5))));col=mix(vec3(.34,.35,.40),vec3(.16,.16,.19),.3)*li*exp(-z*3.2);}else col=vec3(.012);
 return smoothstep(r+px,r-px,l);}
/* 진짜 코어: 그림(K)에서 읽은 높이별 왼쪽, 오른쪽 폭(Q)을 핀 축 둘레로 돌려 입체로 본다. 대칭 코어는 늘 앞모습이 보이고, 비대칭 코어는 그림의 오른쪽을 MB 쪽에 붙인다 */
vec3 cR,cF;float cw(vec3 q,float ff){float z=dot(q,pin);vec3 o=q-pin*z;float l=length(o),c=dot(o,cR)/max(l,1e-4);vec2 e=texture2D(Q,vec2(.5,.5-z/1.6)).rg*.8;float m=(e.x+e.y)*.5,w=m+.5*(e.y-e.x)*c;if(ff>.5)w=mix(m*.82,w,c*c);return l-(m<.012?-.05:w);}
vec4 coreAt(vec3 p,vec3 d,float nz,vec3 L){float ff=asy;cR=ff>.5?mb:normalize(cross(pin,-d)+1e-5);float T1=2.*nz,dt=T1/56.,t=0.,mn=9.,tm=0.,hit=0.;
 for(int i=0;i<56;i++){t+=dt;float f=cw(p+d*t,ff);if(f<mn){mn=f;tm=t;}if(f<0.){hit=1.;break;}}
 if(hit>.5){float a=t-dt,b=t;for(int i=0;i<6;i++){float m=(a+b)*.5;if(cw(p+d*m,ff)<0.)b=m;else a=m;}tm=b;}
 float cv=hit>.5?1.:smoothstep(2.4/R,0.,mn);if(mn>8.)cv=0.;vec3 q=p+d*tm;float z=dot(q,pin),u=dot(q,cR);vec3 k=pow(texture2D(K,vec2(.5+u/1.6,.5-z/1.6)).rgb,vec3(1.7));
 vec2 e=vec2(.022,0.);vec3 g=normalize(vec3(cw(q+e.xyy,ff)-cw(q-e.xyy,ff),cw(q+e.yxy,ff)-cw(q-e.yxy,ff),cw(q+e.yyx,ff)-cw(q-e.yyx,ff))+1e-5);vec3 N=normalize(M*g);float li=max(0.,dot(N,L));k=k*(.62+.62*li)+vec3(1.)*pow(max(0.,dot(reflect(vec3(0.,0.,-1.),N),L)),22.)*.16;return vec4(k,cv*(hit>.5?1.:.9));}
/* 핀: 코어 위에서 공 겉면까지 선 막대 */
vec4 rod(vec3 p,vec3 d,float nz,vec3 L){vec3 e=d-pin*dot(d,pin),o=p-pin*dot(p,pin);float r=.055,A=dot(e,e),B=dot(o,e),C=dot(o,o)-r*r,q=B*B-A*C;if(q<=0.||A<1e-5)return vec4(0.);float t=max(0.,(-B-sqrt(q))/A);vec3 w=p+d*t;float z=dot(w,pin);if(z<top||z>1.||t>2.*nz)return vec4(0.);vec3 N=normalize(M*(w-pin*z));return vec4(vec3(.86,.16,.24)*(.35+.85*max(0.,dot(N,L)))+vec3(1.)*pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),30.)*.3,smoothstep(0.,.0006,q));}
void main(){vec2 s=(gl_FragCoord.xy-O)/R;float d2=dot(s,s),px=1.3/R;vec2 sh=(s-vec2(0.,-1.02))/vec2(.72,.07);float S0=exp(-dot(sh,sh)*1.6)*.55;
 float cov=smoothstep(1.+px,1.-px,sqrt(d2));if(cov<=0.){gl_FragColor=vec4(0.,0.,0.,S0);return;}
 vec3 N=vec3(s,sqrt(max(0.,1.-d2)));vec3 p=N*M,d=vec3(0.,0.,-1.)*M;vec3 c1,c2,c3;float b1,b2,b3;
 float H1=hole(p,d,f1,.112,.42,px,c1,b1),H2=hole(p,d,f2,.112,.42,px,c2,b2),H3=hole(p,d,th,.124,.55,px,c3,b3);
 vec3 n2=normalize(N+(M*f1*b1+M*f2*b2+M*th*b3)*0.-(b1*normalize(M*(p-f1*dot(p,f1))+1e-5)+b2*normalize(M*(p-f2*dot(p,f2))+1e-5)+b3*normalize(M*(p-th*dot(p,th))+1e-5))*.55);
 vec3 L=normalize(vec3(-.35,.75,.62));float df=max(0.,dot(n2,L)),am=.5+.5*n2.y;vec3 al=skin(p);al=pow(al,vec3(1.7));
 vec3 c=al*(df*1.9+am*.55+.12);vec3 r=reflect(vec3(0.,0.,-1.),n2);float F=.05+.95*pow(1.-max(0.,N.z),4.5);c+=env(r)*(F*.9+.10*gls)*mix(.55,1.,gls);c+=vec3(1.)*pow(max(0.,dot(r,L)),mix(18.,90.,gls))*mix(.08,.35,gls);
 c=mix(c,c1,H1);c=mix(c,c2,H2);c=mix(c,c3,H3);c*=mix(.55,1.,smoothstep(-1.05,-.55,s.y));
 if(core>0.&&hc>.5){vec3 g=vec3(.07,.08,.11)+vec3(.35,.45,.7)*pow(1.-N.z,2.2);vec4 rd=rod(p,d,N.z,L),k=coreAt(p,d,N.z,L);g=mix(g,rd.rgb,rd.a);g=mix(g,k.rgb,k.a);g+=pow(max(0.,dot(r,L)),60.)*.35;float hh=max(b1,max(b2,b3));g=mix(g,vec3(.02),max(H1,max(H2,H3))*.45);g+=vec3(.3,.34,.42)*hh*(1.-max(H1,max(H2,H3)))*.5;c=mix(c,g,core);}
 else if(core>0.){vec3 a3=cross(pin,mb);vec3 rr=vec3(.62,.40-.10*asy,.40);vec3 o=vec3(dot(p,pin),dot(p,mb),dot(p,a3))/rr,e=vec3(dot(d,pin),dot(d,mb),dot(d,a3))/rr;float A=dot(e,e),B=dot(o,e),q=B*B-A*(dot(o,o)-1.);vec3 g=vec3(.07,.08,.11)+vec3(.35,.45,.7)*pow(1.-N.z,2.2);float sp=pow(max(0.,dot(r,L)),60.)*.5;
  if(q>0.){vec3 k=(o+e*((-B-sqrt(q))/A))/rr;vec3 kn=normalize(M*(pin*k.x+mb*k.y+a3*k.z));float band=smoothstep(.02,.0,abs(fract((o+e*((-B-sqrt(q))/A)).x*3.)-.5)-.46);vec3 kcx=mix(vec3(.95,.55,.16),vec3(1.,.78,.35),band);float kd=max(0.,dot(kn,L));vec3 cc=kcx*(kd*.95+.18)+vec3(1.)*pow(max(0.,dot(reflect(vec3(0.,0.,-1.),kn),L)),24.)*.45;g=mix(g,cc*.92,smoothstep(0.,.05,q));}
  g+=sp;float hh=max(b1,max(b2,b3));g=mix(g,vec3(.02),max(H1,max(H2,H3))*.45);g+=vec3(.3,.34,.42)*hh*(1.-max(H1,max(H2,H3)))*.5;c=mix(c,g,core);}
 c=pow(clamp(c,0.,1.),vec3(1./1.7));gl_FragColor=vec4(c*cov,max(cov,S0));}`;
const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(o));return o},P=g.createProgram();
g.attachShader(P,sh(g.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));g.attachShader(P,sh(g.FRAGMENT_SHADER,fs));g.linkProgram(P);g.useProgram(P);
g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const a=g.getAttribLocation(P,'p');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
const U=k=>U[k]||(U[k]=g.getUniformLocation(P,k)),mkT=i=>{const t=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);for(const[k,v]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,k,v);g.texImage2D(g.TEXTURE_2D,0,g.RGB,1,1,0,g.RGB,g.UNSIGNED_BYTE,new Uint8Array(3));return t};mkT(1);mkT(2);const tex=mkT(0);g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.uniform1i(U('K'),1);g.uniform1i(U('Q'),2);
const P0=[[.07,.08,.1],[.16,.18,.23],[.3,.33,.4]];let pal=P0,src='';
/* 사진 가운데에서 어두운 색, 보통 색, 밝은 색을 뽑아 공 뒤쪽 무늬에 쓴다 */
const load=url=>new Promise(ok=>{if(src===url)return ok();if(!url){src='';pal=P0;return ok()}const i=new Image();i.onload=()=>{const s=document.createElement('canvas');s.width=s.height=256;const x=s.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,256,256);g.bindTexture(g.TEXTURE_2D,tex);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,s);const d=x.getImageData(0,0,256,256).data,L=[];for(let a=0;a<256;a+=3)for(let b=0;b<256;b+=3){const r=Math.hypot(a-128,b-128);if(r>40&&r<88){const k=(b*256+a)*4;const c=[d[k]/255,d[k+1]/255,d[k+2]/255],hi=Math.max(...c),lo=Math.min(...c);if(hi<.3||(hi-lo)/hi>.28)L.push(c)}}if(L.length<60)for(let i=0;i<60;i++)L.push([d[(128*256+128-60-i)*4]/255,d[(128*256+128-60-i)*4+1]/255,d[(128*256+128-60-i)*4+2]/255]);L.sort((p,q)=>p[0]+p[1]+p[2]-q[0]-q[1]-q[2]);const m=(u,v)=>{const z=L.slice(L.length*u|0,L.length*v|0);return[0,1,2].map(j=>z.reduce((s,c)=>s+c[j],0)/z.length)};pal=[m(.02,.2),m(.35,.6),m(.8,.95)];src=url;ok()};i.onerror=()=>{src='';pal=P0;ok()};i.src=url});
/* 코어 그림(바탕이 비고, 핀이 위, 가운데가 공의 중심, 그림 반폭이 반지름의 0.8배)에서 높이별 폭을 재고, 빈 곳은 가까운 코어 색으로 채운다 */
let cOn=0,cTop=.6;const loadC=url=>new Promise(ok=>{cOn=0;if(!url)return ok();const i=new Image();i.onerror=()=>ok();i.onload=()=>{const n=256,s=document.createElement('canvas');s.width=s.height=n;const x=s.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,n,n);const I=x.getImageData(0,0,n,n),d=I.data,E=[];let a=-1,z=-1;for(let y=0;y<n;y++){let l=-1,r=-1;for(let u=0;u<n;u++)if(d[(y*n+u)*4+3]>110){if(l<0)l=u;r=u}E.push(l<0||r-l<3?null:[l,r]);if(E[y]){if(a<0)a=y;z=y}}if(a<0)return ok();
  const W=new Uint8Array(n*3),near1=y=>{for(let k=0;k<n;k++){if(E[y-k])return y-k;if(E[y+k])return y+k}},B=new Uint8ClampedArray(n*n*3);for(let y=0;y<n;y++){const e=E[y];if(e){const w=j=>{let t=0,c=0;for(let k=-3;k<4;k++){const q=E[y+k];if(q){const m=4-Math.abs(k);t+=m*(j?q[1]+1-n/2:n/2-q[0]);c+=m}}return Math.max(1.6,t/c)};W[y*3]=Math.min(255,w(0)*2);W[y*3+1]=Math.min(255,w(1)*2)}const Y=near1(y),[l,r]=E[Y],l1=Math.min(l+2,r),r1=Math.max(r-2,l);for(let u=0;u<n;u++){let v=Math.min(r1,Math.max(l1,u)),k=(Y*n+v)*4;for(let h=1;d[k+3]<200&&h<40;h++){const g1=v-h>=l1?(Y*n+v-h)*4:k,g2=v+h<=r1?(Y*n+v+h)*4:k;if(d[g1+3]>=200){k=g1;break}if(d[g2+3]>=200){k=g2;break}}for(let c=0;c<3;c++)B[(y*n+u)*3+c]=d[k+c]}}
  g.activeTexture(g.TEXTURE1);g.texImage2D(g.TEXTURE_2D,0,g.RGB,n,n,0,g.RGB,g.UNSIGNED_BYTE,new Uint8Array(B.buffer));g.activeTexture(g.TEXTURE2);g.texImage2D(g.TEXTURE_2D,0,g.RGB,1,n,0,g.RGB,g.UNSIGNED_BYTE,W);g.activeTexture(g.TEXTURE0);cTop=(.5-(a+1.5)/n)*1.6;cOn=1;ok()};i.src=url});
/* ctx 에 그린다. M 은 공 → 화면 방향 (세로 먼저) */
function paint(ctx,x,y,r,o,M,{gloss=.8,core=0,asy=1}={}){const k=ctx.getTransform().a,w=Math.ceil(r*2.5*k);if(c.width<w||c.height<w){c.width=c.height=w}g.viewport(0,0,c.width,c.height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
 g.uniformMatrix3fv(U('M'),false,M);const up=GEO.tan(o.cg,o.pin);for(const[n,v]of[['f1',o.f1],['f2',o.f2],['th',o.th||[0,0,0]],['cg',o.cg],['up',up],['pin',o.pin],['mb',GEO.tan(o.pin,o.mb)],['ka',pal[0]],['kb',pal[1]],['kc',pal[2]]])g.uniform3fv(U(n),v);g.uniform1f(U('R'),r*k);g.uniform1f(U('gls'),gloss);g.uniform1f(U('core'),core);g.uniform1f(U('asy'),asy);g.uniform1f(U('tx'),src?1:0);g.uniform1f(U('hc'),cOn);g.uniform1f(U('top'),cTop);g.uniform2f(U('O'),w/2,w/2);g.drawArrays(g.TRIANGLES,0,3);ctx.drawImage(c,0,c.height-w,w,w,x-w/2/k,y-w/2/k,w/k,w/k)}
return{load,loadC,paint,c}};
/* 처음 그릴 때 만든다. 폰이 그림 장치를 거두어 가면 다음에 다시 만들고, 안 되는 폰에서는 선 그림만 보여 준다 */
let orb,orbN=0;const ORB=()=>{if(orb===undefined)try{orb=orbN++<4?mkOrb():null;orb?.c.addEventListener('webglcontextlost',()=>{orb=undefined;texOf='';if(S.f?.k==='sim')setTimeout(after,300)})}catch(e){orb=null}return orb};
const T={id:'',l:[50,4,45],pap:{x:5,y:.5,left:0},po:3,span:4.5,yaw:null,pit:null,hint:'',mode:0,th:{kmh:27,rpm:300,rot:45,tilt:13},oil:40,nt:false,lb:0,go:0};
/* 지금 보는 공. sp 는 무게에 맞는 [RG, DIFF, ASY]. 둘 가운데 하나라도 모르면 움직임은 계산하지 않는다 */
const X=()=>{const g=D.gear?.[T.id];if(!g)return null;const gg={id:T.id,...g},b=g.b&&ball(g.b),s=gsp(gg),has=s&&s[0]!=null&&s[1]!=null,sym=b?.sym===true||!s?.[2]&&b?.sym!==false;return{id:T.id,g:gg,n:g.n,b:g.b,lb:g.lb,lay:g.lay,cv:b?.cv||'',gl:/펄/.test(b?.cv||'')?1:/우레탄/.test(b?.cv||'')?.2:.45,sym,noasy:!sym&&!s?.[2],sp:has?{rg:s[0],diff:s[1],asy:sym?0:s[2]||0}:null}};
const C={pin:'#ff5d73',pap:'#5cc8ff',cg:'#f5c451',mb:'#b69bff'},near=(n,a,b)=>Math.min(b,Math.max(a,n));
const fr=v=>{if(Math.abs(v*8-Math.round(v*8))>.01)return String(+(+v).toFixed(2));const s=v<0?'-':'',a=Math.abs(v),w=Math.floor(a),n=Math.round((a-w)*8),t={0:'',1:'1/8',2:'1/4',3:'3/8',4:'1/2',5:'5/8',6:'3/4',7:'7/8'}[n%8];return n===8?s+(w+1):t?s+(w?w+' ':'')+t:s+w},ltx=l=>`${l[0]} x ${fr(l[1])} x ${l[2]}`;
/* 공 그림: 겉면의 자리를 앞에서 본 모습으로 옮긴다. 끌면 돌아간다 ── */
const W=340,R=144,CX=170,CY=156;let cur=null;
const par=()=>({da:T.l[0],d:T.l[1],val:T.l[2],x:T.pap.x,y:T.pap.y,left:T.pap.left,po:T.po,span:T.span,nt:T.nt});
const view=p=>{const b=base(),y=T.yaw??b.yaw,t=T.pit??b.pit,x1=p[0]*Math.cos(y)-p[2]*Math.sin(y),z1=p[0]*Math.sin(y)+p[2]*Math.cos(y);return[x1,p[1]*Math.cos(t)-z1*Math.sin(t),p[1]*Math.sin(t)+z1*Math.cos(t)]},scr=q=>[CX+q[0]*R,CY-q[1]*R];
const run=L=>{let o='',pen=0;for(const p of L){const q=view(p);if(q[2]<.02){pen=0;continue}const[x,y]=scr(q);o+=(pen?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);pen=1}return o},arc=(a,b,n=24)=>{const g=Math.acos(near(GEO.dot(a,b),-1,1));if(g<1e-4)return[a];const t=GEO.tan(a,b);return Array.from({length:n+1},(_,i)=>GEO.go(a,t,g*i/n))},ring=(c,r,n=28)=>{const t=GEO.tan(c,Math.abs(c[1])>.9?[1,0,0]:[0,1,0]),u=GEO.cross(c,t);return Array.from({length:n+1},(_,i)=>GEO.go(c,GEO.mix(t,Math.cos(i/n*6.2832),u,Math.sin(i/n*6.2832)),GEO.A(r)))};
const wed=(p,a,b,r)=>{const ta=GEO.tan(p,a),tb=GEO.tan(p,b),w=Math.acos(near(GEO.dot(ta,tb),-1,1)),u=w<1e-3?ta:GEO.nrm(GEO.mix(tb,1,ta,-Math.cos(w)));return Array.from({length:17},(_,i)=>GEO.go(p,GEO.mix(ta,Math.cos(w*i/16),u,Math.sin(w*i/16)),GEO.A(r)))};
function ballSvg(o,small){const sym=X().sym,vis=p=>view(p)[2]>.06,hole=(c,r)=>{const L=ring(c,r);return vis(c)?`<path class="ho" d="${run(L)}"/>`:''},ln=(L,c,w=2,x='')=>`<path d="${run(L)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${x}/>`,dot=(p,c,r=7)=>{if(!vis(p))return'';const[x,y]=scr(view(p));return`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${c}" stroke="#101116" stroke-width="2"/>`};
  const used=[],lab=(p,t,c='')=>{if(!vis(p))return'';const[x,y]=scr(view(p)),w=t.length*9+4,T=[[x+13,y+5,'start'],[x-13,y+5,'end'],[x,y-14,'middle'],[x,y+24,'middle'],[x+13,y-9,'start'],[x-13,y-9,'end'],[x+13,y+20,'start'],[x-13,y+20,'end']].map(a=>({a,b:[a[2]==='start'?a[0]:a[2]==='end'?a[0]-w:a[0]-w/2,a[1]-13,w,17]}));const bad=b=>used.reduce((s,u)=>s+Math.max(0,Math.min(b[0]+b[2],u[0]+u[2])-Math.max(b[0],u[0]))*Math.max(0,Math.min(b[1]+b[3],u[1]+u[3])-Math.max(b[1],u[1])),0)+(b[0]<4||b[0]+b[2]>W-4?999:0);const z=T.reduce((m,k)=>bad(k.b)<bad(m.b)-1?k:m,T[0]);used.push(z.b);return`<rect x="${(z.b[0]-3).toFixed(1)}" y="${(z.b[1]-2).toFixed(1)}" width="${z.b[2]+6}" height="21" rx="7" fill="#0e0f14" fill-opacity=".74"/><text class="${c}" x="${(z.b[0]+z.b[2]/2).toFixed(1)}" y="${(z.b[1]+13).toFixed(1)}" text-anchor="middle">${t}</text>`};
  for(const p of[o.pin,o.P,o.cg,o.f1,o.f2,o.th,...(sym?[]:[o.mb])])if(p&&vis(p)){const[x,y]=scr(view(p));const r=p===o.f1||p===o.f2||p===o.th?16:9;used.push([x-r,y-r,2*r,2*r])}
  const val=[...arc(o.P,o.up).reverse(),...arc(o.P,o.dn).slice(1)],mid=Array.from({length:61},(_,i)=>GEO.at((i-30)/30*6.7,0));
  const md=T.mode,hs=`${hole(o.f1,.48)}${hole(o.f2,.48)}${o.th?hole(o.th,.53):''}`,bg=ORB()?'':`<defs><radialGradient id="bg0" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#4a4f5e"/><stop offset=".45" stop-color="#2a2d37"/><stop offset="1" stop-color="#14151b"/></radialGradient></defs><circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#bg0)"/>${hs}`;
  if(md===1){const A=res().r,n=Math.min(9,A.axis.length),ix=Array.from({length:n},(_,i)=>Math.round(i*(A.axis.length-1)/(n-1)));return bg+ix.map((k,i)=>ln(ring(A.axis[k],A.con[k]/(Math.PI/2)*6.75,90),'#ffe7a3',2.5,`stroke-opacity="${(.38+.5*i/(n-1)).toFixed(2)}"`)).join('')+ln(A.axis,C.pap,4)+dot(A.axis[0],C.pap,6)+(vis(A.axis[0])?lab(A.axis[0],'PAP'):'')}
  if(md===2)return bg+ln(arc(o.pin,o.mb),C.mb,2,'stroke-dasharray="3 5"')+ln(arc(o.pin,o.P),'#f6f6f4',2,'stroke-dasharray="3 5"')+dot(o.mb,C.mb)+dot(o.P,C.pap)+dot(o.pin,C.pin,8)+lab(o.pin,'핀')+lab(o.P,'PAP')+lab(o.mb,sym?'CG 쪽':'MB');
  return`${bg}
  ${ln(mid,'#ffffff',1,'stroke-opacity=".28" stroke-dasharray="2 5"')}${ln(val,'#5cc8ff',1.500,'stroke-dasharray="7 5"')}
  ${ln(arc(o.pin,sym?o.cg:o.mb),sym?C.cg:C.mb,2,sym?'':'stroke-opacity=".8"')}${ln(arc(o.pin,o.P),'#f6f6f4',2.500)}${T.l[0]>2?ln(wed(o.pin,o.P,o.mb,.75),C.cg,3):''}${T.l[2]>2?ln(wed(o.P,o.pin,o.up,.75),C.pap,3):''}
  ${sym?'':dot(o.mb,C.mb)}${dot(o.cg,C.cg,6)}${dot(o.P,C.pap)}${dot(o.pin,C.pin,8)}${lab(o.pin,'핀')}${lab(o.P,'PAP')}${lab(o.cg,'CG')}${sym?'':lab(o.mb,'MB')}${vis(o.up)?lab(o.up,'VAL','s'):''}`}
const say=o=>{const p=v=>{const x=Math.atan2(v[0],v[2])/(Math.PI/2)*6.75;return`그립 중심에서 ${x<0?'왼쪽':'오른쪽'} ${Math.abs(x).toFixed(1)}인치, ${v[1]<0?'아래':'위'} ${Math.abs(Math.asin(v[1])/(Math.PI/2)*6.75).toFixed(1)}인치`};return`핀은 ${p(o.pin)}. CG는 ${p(o.cg)}.`};
/* 숫자가 바뀌면 점들이 새 자리로 미끄러진다 */
const VM=()=>[...view([1,0,0]),...view([0,1,0]),...view([0,0,1])],bx=(c,w,h)=>{const k=Math.min(3,devicePixelRatio||1);if(c.width!==w*k){c.width=w*k;c.height=h*k}const x=c.getContext('2d');x.setTransform(k,0,0,k,0,0);x.clearRect(0,0,w,h);return x};
let core=0;function paintBall(o){const s=$('ly-ball'),c=$('ly-bcv');if(!s)return;s.innerHTML=ballSvg(o);if(ORB())ORB().paint(bx(c,W,328),CX,CY,R,o,VM(),{gloss:X().gl,core,asy:X().sym?0:1})}
let raf=0;function draw(now){const s=$('ly-ball');if(!s)return;const to=GEO.layout(par()),paint=paintBall;cancelAnimationFrame(raf);s.setAttribute('aria-label',`${ltx(T.l)} 그림. ${say(to)}`);if(now||still()||!cur){cur=to;return paint(to)}const from=cur,t0=performance.now();const f=t=>{const k=near((t-t0)/320,0,1),e=1-(1-k)**3,o={};for(const i in to)o[i]=to[i]&&GEO.nrm(GEO.mix(from[i],1-e,to[i],e));cur=o;paint(o);if(k<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
/* 예상 움직임: phys.js 가 계산한다. 비교할 레이아웃은 저장해 둔 것 */
const COVER={펄:[.034,.205],하이브리드:[.04,.2],솔리드:[.047,.192],우레탄:[.056,.15],폴리:[.03,.11]},memo=new Map();
function calc(l){const x=X(),k=JSON.stringify([x.id,x.sp,x.lb,l,T.pap,T.po,T.span,T.nt,T.lb,T.th,T.oil]);if(memo.has(k))return memo.get(k);const o=GEO.layout({...par(),da:l[0],d:l[1],val:l[2]}),d=PHY.drill(o,{...x.sp,lb:x.lb||T.lb||15}),r=PHY.roll(o,d,{mps:T.th.kmh/3.6,rpm:T.th.rpm,rot:T.th.rot,tilt:T.th.tilt,left:T.pap.left},{oil:T.oil,mu:COVER[x.cv]||COVER.하이브리드});const z={o,d,r};if(memo.size>60)memo.clear();memo.set(k,z);return z}
const res=()=>calc(T.l),saved=()=>{const l=X()?.lay;return l&&!eq(l,T.l)?l:null};
/* 겨냥: 비교 기준 레이아웃이 포켓(17.5보드)에 들어가게 서는 자리와 각도를 찾고, 새 레이아웃도 똑같이 던진다. 꺾이는 자리는 오일 길이 - 31 보드 */
const aim=r=>{const E=r.path.at(-1);let best=null;for(let k=0;k<1.4;k+=.01){const s=17.5+k*E[0]-E[1],m=Math.min(...r.path.map(p=>s-k*p[0]+p[1])),e=Math.abs(m-(T.oil-31));if(s<38&&(!best||e<best.e))best={s,k,e}}return best};
const LW=340,LH=392,CD=27,CF=1950,CHH=6.5,PY=92,FTB=3.4583/39;/* 카메라: 파울라인 27피트 뒤, 높이 6.5피트 */
const sy=(y,z=0)=>PY+CF*(CHH-z)/(y+CD)-CF*CHH/(60+CD),sx=(b,y)=>LW/2+(T.pap.left?-1:1)*(20-b)*FTB*CF/(y+CD),sc=y=>CF/(y+CD);
function laneBg(x){let g=x.createLinearGradient(0,0,0,LH);g.addColorStop(0,'#0b0b10');g.addColorStop(.2,'#15161d');g.addColorStop(1,'#0e0f14');x.fillStyle=g;x.fillRect(0,0,LW,LH);
  const q=(b1,b2,y1,y2)=>{x.beginPath();x.moveTo(sx(b1,y1),sy(y1));x.lineTo(sx(b2,y1),sy(y1));x.lineTo(sx(b2,y2),sy(y2));x.lineTo(sx(b1,y2),sy(y2));x.closePath()};
  for(const[a,b]of[[-9,0],[40,49]]){q(a,b,-6,63);g=x.createLinearGradient(sx(a,0),0,sx(b,0),0);g.addColorStop(0,'#08080b');g.addColorStop(.5,'#2a2c35');g.addColorStop(1,'#08080b');x.fillStyle=g;x.fill()}
  q(.5,39.5,-6,63);g=x.createLinearGradient(0,sy(63),0,LH);g.addColorStop(0,'#c79a62');g.addColorStop(.35,'#b98a52');g.addColorStop(1,'#d8ae76');x.fillStyle=g;x.fill();x.save();q(.5,39.5,-6,63);x.clip();
  for(let b=1;b<=39;b++){const t=Math.sin(b*12.9898)*43758.5453,f=t-Math.floor(t);q(b-.5,b+.5,-6,63);x.fillStyle=f>.5?`rgb(255 236 200/${((f-.5)*.16).toFixed(3)})`:`rgb(70 35 8/${((.5-f)*.26).toFixed(3)})`;x.fill()}
  for(const b of[5,10,15,20,25,30,35]){x.strokeStyle='rgb(50 28 8/.20)';x.lineWidth=.8;x.beginPath();x.moveTo(sx(b,-6),sy(-6));x.lineTo(sx(b,63),sy(63));x.stroke()}
  /* 오일: 끝으로 갈수록 옅어진다 */
  g=x.createLinearGradient(0,sy(T.oil),0,sy(0));g.addColorStop(0,'rgb(120 190 255/.10)');g.addColorStop(.25,'rgb(120 190 255/.24)');g.addColorStop(1,'rgb(150 205 255/.34)');q(2,38,0,T.oil);x.fillStyle=g;x.fill();
  g=x.createLinearGradient(sx(30,0),0,sx(10,0),0);g.addColorStop(0,'rgb(255 255 255/0)');g.addColorStop(.5,'rgb(255 255 255/.20)');g.addColorStop(1,'rgb(255 255 255/0)');q(30,10,-6,T.oil);x.fillStyle=g;x.fill();
  g=x.createLinearGradient(0,sy(63),0,sy(44));g.addColorStop(0,'rgb(255 250 235/.55)');g.addColorStop(1,'rgb(255 250 235/0)');q(1,39,44,63);x.fillStyle=g;x.fill();
  q(.5,39.5,-.16,.16);x.fillStyle='#17171c';x.fill();x.fillStyle='#5b3517';for(const[b,y]of[[20,15.9],[15,14.9],[25,14.9],[10,13.9],[30,13.9],[5,12.9],[35,12.9]]){const w=sc(y)*.035,u=sx(b,y);x.beginPath();x.moveTo(u,sy(y+1.3));x.lineTo(u+w,sy(y-.5));x.lineTo(u,sy(y-.1));x.lineTo(u-w,sy(y-.5));x.fill()}for(const b of[3,5,8,11,14,26,29,32,35,37]){x.beginPath();x.ellipse(sx(b,7),sy(7),2.2,1.1,0,0,7);x.fill()}x.restore();
  /* 핀 */
  g=x.createLinearGradient(0,40,0,sy(63));g.addColorStop(0,'rgb(255 245 225/.05)');g.addColorStop(1,'rgb(255 245 225/.16)');x.fillStyle=g;x.fillRect(sx(T.pap.left?-4:44,62),sy(63)-38,Math.abs(sx(44,62)-sx(-4,62)),38);
  const PP=[[1.0,0],[1.41,.05],[1.95,.15],[2.38,.3],[2.26,.39],[1.85,.48],[1.24,.575],[.9,.66],[.94,.725],[1.2,.84],[1.27,.9],[1.1,.96],[.6,.99],[0,1]],dk=Math.sqrt(3)/2;
  for(const[b,y]of[[-1.5,3],[-.5,3],[.5,3],[1.5,3],[-1,2],[0,2],[1,2],[-.5,1],[.5,1],[0,0]].map(p=>[20+p[0]*12/1.0641,60+p[1]*dk])){const u=sx(b,y),v=sy(y),k=sc(y),h=1.25*k,w=k/12;const shp=(dir,m)=>{x.beginPath();PP.forEach((p,i)=>x[i?'lineTo':'moveTo'](u+p[0]*w,v-dir*p[1]*h*m));[...PP].reverse().forEach(p=>x.lineTo(u-p[0]*w,v-dir*p[1]*h*m));x.closePath()};
    shp(-1,.55);x.fillStyle='rgb(255 255 255/.13)';x.fill();shp(1,1);g=x.createLinearGradient(u-2.3*w,0,u+2.3*w,0);g.addColorStop(0,'#a9a8b4');g.addColorStop(.35,'#ffffff');g.addColorStop(.7,'#efece6');g.addColorStop(1,'#8d8b99');x.fillStyle=g;x.fill();x.fillStyle='#d1263b';x.fillRect(u-.95*w,v-.70*h,1.9*w,h*.03);x.fillRect(u-.95*w,v-.64*h,1.9*w,h*.03)}
  x.font='600 12px SUIT,sans-serif';x.textAlign='left';x.fillStyle='#d6d8e0';const t=(y,s)=>{const u=sx(T.pap.left?0:40,y)-4,v=sy(y);x.fillStyle='#c9ccd6';x.textAlign='right';x.fillText(s,Math.min(u-(CF/(y+CD))*.55,LW),v+4)};t(T.oil,'오일 끝 '+T.oil+'피트');t(14,'애로우')}
const PHC={a:'#ffffff',b:'#ffc53d',c:'#ff6b4a'};
function pathOn(x,r,A,to,ref){const P=r.path.map(p=>[p[0],A.s-A.k*p[0]+p[1]]).filter(p=>p[0]<=to);if(P.length<2)return;x.lineCap=x.lineJoin='round';
  if(ref){x.setLineDash([5,6]);x.strokeStyle='#1f5fe0';x.lineWidth=2.8;x.beginPath();P.forEach((p,i)=>x[i?'lineTo':'moveTo'](sx(p[1],p[0]),sy(p[0])));x.stroke();x.setLineDash([]);return}
  for(const wd of[1,0])for(let i=1;i<P.length;i++){const y=P[i][0];x.strokeStyle=wd?'rgb(20 14 6/.45)':y<T.oil?PHC.a:y<r.roll?PHC.b:PHC.c;x.lineWidth=sc(y)*.085+(wd?2.5:0);x.beginPath();x.moveTo(sx(P[i-1][1],P[i-1][0]),sy(P[i-1][0]));x.lineTo(sx(P[i][1],y),sy(y));x.stroke()}}
const shot=()=>{const l=saved(),z=res(),b=l?calc(l):null;return{z,b,A:aim((b||z).r)}};
let lraf=0,bgc=null,bgk='';function lanePaint(i){const c=$('ly-lcv');if(!c||!X()?.sp)return;const x=bx(c,LW,LH),{z,b,A}=shot(),k=T.oil+'|'+T.pap.left+'|'+c.width;if(bgk!==k){bgc=document.createElement('canvas');laneBg(bx(bgc,LW,LH));bgk=k}x.drawImage(bgc,0,0,LW,LH);const r=z.r,n=r.path.length-1,j=Math.min(n,i??n),p=r.path[j],y=p[0];if(b)pathOn(x,b.r,A,99,1);pathOn(x,r,A,y+.01);
  const bd=A.s-A.k*y+p[1],rr=sc(y)*.354,u=sx(bd,y),v=sy(y,.354);if(ORB()){const C=r.rot3[j],m=T.pap.left?[1,1]:[1,1];/* 레인 축(x 오른쪽, y 핀 쪽, z 위) → 화면(x, 위, 앞) */const M=[];for(let q=0;q<3;q++)M.push(C[q],C[6+q],-C[3+q]);ORB().paint(x,u,v,rr,z.o,M,{gloss:X().gl})}else{x.fillStyle='#2b2f45';x.beginPath();x.arc(u,v,rr,0,7);x.fill()}}
/* 진짜 걸리는 시간 그대로 굴러간다 (0.04초마다 한 점) */
const trace=()=>{cancelAnimationFrame(lraf);if(still()||!$('ly-lcv'))return lanePaint();const t0=performance.now(),n=res().r.path.length-1,f=t=>{const i=Math.floor((t-t0)/40);if(!$('ly-lcv'))return;lanePaint(Math.max(0,Math.min(n,i)));if(i<n)lraf=requestAnimationFrame(f)};lraf=requestAnimationFrame(f)};
const num1=v=>(Math.round(v*10)/10).toFixed(1),dl=(v,u)=>{const r=Math.round(v*10)/10;return Math.abs(r)<.1?'같음':`${r>0?'+':'−'}${Math.abs(r).toFixed(1)}${u}`};
function verdict(){const{z,b}=shot(),f=z.r.flare;if(b){const h=z.r.hook-b.r.hook,g=f-b.r.flare,t=ltx(X().lay);return Math.abs(h)<.3&&Math.abs(g)<.2?`저장된 ${t}와 거의 똑같이 굴러요.`:`똑같이 던지면 저장된 ${t}보다 핀 앞에서 ${num1(Math.abs(h))}보드 ${h>0?'더 꺾여요':'덜 꺾여요'}. 공에 묻는 오일 줄은 ${num1(Math.abs(g))}인치 ${g>0?'더 넓게':'더 좁게'} 벌어져요.`}
  return f>=6?'오일 줄이 넓게 벌어져요. 깨끗한 면이 레인에 자주 닿아서 이 공의 훅을 많이 쓰는 배치예요.':f>=4.5?'오일 줄이 중간쯤 벌어져요. 훅도 중간쯤이에요.':'오일 줄이 좁게 벌어져요. 움직임이 잔잔한 배치예요.'}
/* 공이 닿는 줄이 구멍을 지나가는지 */
const cross=()=>{if(!X().sp)return'';const{o,r}=res(),g=k=>Math.min(...r.axis.map((a,i)=>Math.abs(Math.acos(near(GEO.dot(a,o[k]),-1,1))-r.con[i])*4.297));return o.th&&g('th')<.65?'엄지':Math.min(g('f1'),g('f2'))<.6?'손가락':''};
/* 화면 */
const H={da:'핀에서 본 각도예요. 핀과 PAP를 이은 줄, 핀과 MB(대칭 코어는 CG)를 이은 줄 사이예요.',d:'핀에서 내 PAP까지 공 겉면을 따라 잰 거리예요. 3 3/8인치 근처에서 트랙이 가장 넓게 벌어져요.',val:'PAP에서 본 각도예요. 핀으로 가는 줄과 PAP를 위아래로 지나는 줄(VAL) 사이예요.',pap:'공이 내 손을 떠날 때 도는 축의 끝점이에요. 사람마다 달라서 지공사가 재 줘요. 그립 중심에서 옆으로 몇 인치, 위나 아래로 몇 인치인지 적어요.',hk:'똑바로 미끄러졌을 때와 견줘 핀 앞에서 옆으로 옮겨 간 보드 수예요. 레인은 39보드예요.',mo:'이 공의 RG·DIFF에 지공 구멍을 뚫은 무게를 빼고, 레인 위에서 미끄러지고 도는 것을 0.001초마다 계산한 결과예요. 두 레이아웃의 차이를 보는 데 쓰세요. 레인과 표면 상태에 따라 실제 보드 수는 달라요.',fl:'굴러가는 동안 회전축이 옮겨 가면서 오일 줄이 벌어지는 너비예요. 트랙 플레어라고 불러요. 공에 묻은 오일 줄을 재서 견줄 수 있어요.',th:'볼링장 화면의 구속과 회전수를 넣으면 더 맞아요. 축 회전은 옆으로 도는 정도, 축 기울기는 축이 위로 들린 정도예요.',span:'중지와 약지 구멍에서 엄지 구멍까지의 길이예요. 홀을 그리는 데만 써요.',po:'핀에서 CG까지의 거리예요. 상자에 적힌 핀 거리(pin out)예요.'};
const EX={x:5,y:.5,span:4.5,kmh:27,rpm:300,rot:45,tilt:13},thr=()=>D.bag?.thr||{},useThr=()=>{const t={...EX,...thr()};T.pap={x:t.x,y:t.y,left:t.left?1:0};T.span=t.span;T.nt=!!t.nt;T.st=t.st;T.lb=t.lb||0;T.th={kmh:t.kmh,rpm:t.rpm,rot:t.rot,tilt:t.tilt}};
const LIM={da:[0,90,5],d:[.5,6.5,.125],val:[0,90,5],x:[.5,6.75,.125],y:[0,3,.125],span:[2.5,6,.125],po:[1,5,.25],kmh:[15,40,.5],rpm:[50,700,10],rot:[0,90,5],tilt:[0,45,1],yrs:[0,60,1]};
let ed=null;/* 열려 있는 내 투구 칸의 값 */const IX={da:0,d:1,val:2},getv=k=>ed?ed.v[k]:k in IX?T.l[IX[k]]:T[k],setv=(k,n)=>{if(ed)ed.v[k]=n;else if(k in IX)T.l[IX[k]]=n;else T[k]=n},pct=k=>((getv(k)-LIM[k][0])/(LIM[k][1]-LIM[k][0])*100).toFixed(1);
const q=(k,t)=>`<button class="bq" data-a="lyhint" data-v="${k}" aria-expanded="${T.hint===k}">${t} 설명</button>`,qh=k=>T.hint===k?`<div class="bhint">${H[k]}</div>`:'';
const stp=(k,t,v,u,c='')=>`<div class="stq"><span class="l">${c?`<i style="background:${c}"></i>`:''}${t}${q(k,t)}</span><button data-a="lyst" data-k="${k}" data-v="-1" aria-label="${t} 줄이기">−</button><span class="v" id="ly-n-${k}">${v}<small>${u}</small></span><button data-a="lyst" data-k="${k}" data-v="1" aria-label="${t} 늘리기">+</button><input type="range" class="sld" data-k="${k}" min="${LIM[k][0]}" max="${LIM[k][1]}" step="${LIM[k][2]}" value="${getv(k)}" style="--p:${pct(k)}%" aria-label="${t} 밀어서 바꾸기"></div>${qh(k)}`;
const PR=[['크게 꺾이게',[30,4,35],'오일 많을 때'],['중간',[50,4,45],'중간 오일'],['잔잔하게',[75,5,65],'오일 적을 때']];
const lyv=()=>`${T.l[0]}x${fr(T.l[1])}x${T.l[2]}`,papR=()=>{const on=thr().x!=null;return`<button class="papr" data-a="thr"><span>${on?'내 PAP':'PAP 예시 값'} <b>${papL(T.pap.x,T.pap.y)}</b><small>${on?'적용 중이에요':'내 PAP를 적으면 저절로 바뀌어요'}</small></span><span class="go2">${on?'고치기':'적기'}</span></button>`};
/* 공 속에 보이는 코어: 도감에 코어 그림이 있으면 그 모양, 없으면 예시 */
const cpic=x=>x?.b&&store.balls&&ball(x.b)?.cpic||'',corL=x=>{const c=cpic(x),n=x.b&&ball(x.b)?.core||'';return`<div class="cor">${c?`<span class="cth"><img data-bp="${esc(c)}" alt="" ${store.balls.peek(c)?`src="${esc(store.balls.peek(c))}"`:''}></span>`:''}<span><b>${c?`${esc(n.replace(/\s*(core|코어)$/i,'')||'이 공의')} 코어`:'예시 코어'}</b><small>${c?'이 공에 들어간 코어예요. 수입사 그림 한 장으로 만든 입체라 옆과 뒤는 짐작한 모양이에요.':'이 공의 코어 그림은 아직 못 구했어요. 모양은 예시예요.'}</small></span></div>`};
const eq=(a,b)=>!!a&&!!b&&a.every((v,i)=>v===b[i]);
/* 투구 스타일. 셋째 값이 1이면 엄지 구멍이 없다 */
const STL={stroker:['스트로커','엄지를 넣고 부드럽게 굴려요. 회전은 적은 편이에요.'],tweener:['트위너','스트로커와 크랭커의 중간이에요. 엄지를 넣어요.'],cranker:['크랭커','손목을 써서 회전을 많이 줘요. 엄지를 넣어요.'],brace:['아대','손목 보호대를 차고 던져요. 엄지를 넣어요.'],thumbless:['덤리스','한 손으로, 엄지를 넣지 않고 던져요.',1],twohand:['투핸드','두 손으로, 엄지를 넣지 않고 던져요.',1]},stK=t=>STL[t.st]?t.st:t.nt?'thumbless':null;
const stL=(l,t)=>(l?'왼손':'오른손')+(stK(t)?' · '+STL[stK(t)][0]:''),papL=(x,y)=>`${fr(x)}" × ${y?fr(Math.abs(y))+'" '+(y>0?'up':'down'):'0"'}`;
const sh3=(a,l,now)=>`<div class="seg3" role="group" aria-label="${a}">${l.map(([v,t,k])=>`<button data-a="${k}" data-v="${v}" aria-pressed="${now===v}" class="${now===v?'on':''}">${t}</button>`).join('')}</div>`,tile=(k,t,v,u,d)=>`<div class="lytl"><span class="soft">${t}${k?q(k,t):''}</span><b data-n="${k||t}">${v}<small>${u}</small></b>${d?`<em>${d}</em>`:''}</div>`;
const STY=[['부드럽게',220],['중간',300],['세게',400]];
function sim(){const x=X();if(!x)return bhead('레이아웃 시뮬레이터','공으로')+'<div class="card"><b class="ct">지운 공이에요</b></div>';const can=!!x.sp,{z,b}=can?shot():{},r=z?.r,D_=b&&b.r,nos=s=>s.replace(/<button class="bq".*?<\/button>/,''),sm=(t,a,c)=>`<div><span class="soft">${t}</span><s>${a.toFixed(3)}</s><b>${c.toFixed(3)}</b></div>`,same=eq(x.lay,T.l);
  return bhead('레이아웃 시뮬레이터','공으로')+`<div class="card" ${x.b?`data-gb="${esc(x.b)}"`:''}><div class="line" style="margin-bottom:12px">${gorb(x.g,'mm')}<span style="flex:1;min-width:0"><b class="ct raw">${esc(x.n)}</b><span class="soft">${can?`${x.sym?'대칭':'비대칭'} 코어 · <span class="nobr">RG ${x.sp.rg.toFixed(3)}</span> · <span class="nobr">DIFF ${x.sp.diff.toFixed(3)}</span>`:'RG와 DIFF를 몰라요'}</span></span></div>
  ${sh3('공에 보일 것',can?[[0,'지공 자리','lymode'],[1,'오일 줄','lymode'],[2,'공 속','lymode']]:[[0,'지공 자리','lymode'],[2,'공 속','lymode']],T.mode)}
  <div class="ls"><canvas id="ly-bcv" aria-hidden="true"></canvas><svg id="ly-ball" viewBox="0 0 ${W} 328" role="img"></svg>${T.yaw!=null?'<button class="rst" data-a="lyrst">처음 방향</button>':''}</div>${T.mode===2?corL(x):''}<span class="soft" style="margin-top:8px">${['공을 옆으로 밀면 돌아가요.'+(x.sym?'':' MB는 비대칭 코어의 무게가 쏠린 쪽이에요.'),'노란 줄은 던진 뒤 공에 묻는 오일 자리예요. 파란 줄은 PAP가 옮겨 간 길이에요.','빨간 막대가 핀이에요. 숫자를 바꾸면 코어가 눕는 방향이 바뀌어요.'][T.mode]}</span>
  <div id="ly-w">${warns()}</div></div>
  <div class="card">${papR()}<div class="lay" role="text" aria-label="${ltx(T.l).replaceAll(' x ',' 곱하기 ')}">${T.l.map((v,i)=>i===1?fr(v):v).join(' <s>x</s> ')}</div>${stp('da','드릴링 각도',T.l[0],'도',C.cg)}${stp('d','핀 거리',fr(T.l[1]),'인치')}${stp('val','VAL 각도',T.l[2],'도',C.pap)}
  <div class="typ"><input id="ly-tp" aria-label="레이아웃 한 번에 적기" placeholder="45x4x35" value="${lyv()}" autocomplete="off" maxlength="20" enterkeyhint="done"><button data-a="lytyp">넣기</button></div><span class="soft" style="margin-top:4px">${same?'이 공에 저장된 레이아웃이에요. ':''}지공사가 적어 준 그대로 적어도 돼요. 예: 45x4 1/2x35</span>
  <div class="chp">${PR.map((p,i)=>`<button data-a="lypre" data-v="${i}" class="${eq(p[1],T.l)?'on':''}">${p[0]}<small>${p[1].join('x')}</small></button>`).join('')}</div></div>
  ${!can?`<div class="card"><b class="ct">예상 움직임은 아직 못 보여 줘요</b><span class="soft">${x.b?'도감에 이 공의 RG와 DIFF가 아직 없어요. 지공 자리와 저장은 그대로 쓸 수 있어요.':'손으로 적은 공이라 RG와 DIFF를 몰라요. 공 화면에서 도감의 공과 이으면 움직임도 계산해요.'}</span></div>`:`<div class="card"><div class="hrow"><b>예상 움직임${q('mo','예상 움직임')}</b><button data-a="lyplay">던져 보기</button></div>${qh('mo')}<div class="lw"><canvas id="ly-lcv" role="img" aria-label="레인 위에서 공이 굴러가는 길"></canvas></div>
  <div class="lgd"><span><i style="background:${PHC.a}"></i>미끄러짐</span><span><i style="background:${PHC.b}"></i>꺾임</span><span><i style="background:${PHC.c}"></i>구름</span>${D_?'<span><i class="ds"></i>저장된 것</span>':''}</div>
  <div class="tip">${verdict()}</div>
  <div class="tls">${tile('fl','오일 줄 너비',num1(r.flare),'인치',D_&&dl(r.flare-D_.flare,''))}${tile('hk','꺾인 양',num1(r.hook),'보드',D_&&dl(r.hook-D_.hook,''))}${tile('','핀에 드는 각도',num1(r.angle),'도',D_&&dl(r.angle-D_.angle,''))}${tile('','구르기 시작',num1(Math.min(60,r.roll)),'피트',D_&&dl(r.roll-D_.roll,''))}</div>${qh('fl')}${qh('hk')}
  <div class="soft" style="margin:12px 0 8px">레인 오일 길이</div>${sh3('레인 오일 길이',[35,40,45].map(v=>[v,v+'피트','lyoil']),T.oil)}</div>`}
  <div class="card"><div class="hrow"><b>내 투구</b><button data-a="thr">${Object.keys(thr()).length?'고치기':'적기'}</button></div><span class="soft"><span id="ly-me">${meL()}</span>${exL()}</span></div>
  <div class="card"><div class="hrow"><b>${can?'지공 뒤 공의 숫자':'이 공의 핀 거리'}</b></div>${can?`<div class="pnm">${sm('RG',x.sp.rg,z.d.rg)}${sm('DIFF',x.sp.diff,z.d.diff)}${sm('ASY',x.sp.asy,z.d.asy)}</div><span class="soft">줄 그은 것이 도감 값, 아래가 ${T.nt?'손가락 구멍 둘을 뚫은 뒤예요. 구멍 깊이는 2인치로 잡았어요.':'구멍 셋을 뚫은 뒤예요. 구멍 깊이는 2인치와 2½인치로 잡았어요.'}</span>`:''}${stp('po','핀과 CG 거리',fr(T.po),'인치')}</div>
  <button class="go wide" data-a="lysave" ${same?'disabled style="opacity:.5"':''}>${same?'이 공에 저장되어 있어요':'이 공에 저장'}</button><p class="soft" style="margin-top:12px">${can?(x.cv?'커버별 마찰은 추정값이에요. ':'커버를 몰라 하이브리드로 계산했어요. ')+(x.noasy?'비대칭 값(ASY)이 도감에 없어 대칭으로 계산했어요. ':''):''}실제 지공은 지공사와 정하세요.</p>`}
const warns=()=>{const o=GEO.layout(par()),hit=[o.f1,o.f2,o.th].some((h,i)=>h&&GEO.inch(h,o.pin)<(i===2?.53:.48)+.15),cr=cross();return(hit?'<div class="lywarn">핀이 구멍 자리에 걸려요. 각도를 조금 바꿔 보거나 지공사와 상의하세요.</div>':'')+(cr?`<div class="lywarn">공이 구를 때 ${cr} 구멍을 밟을 수 있어요. 핀 거리나 VAL 각도를 바꿔 보세요.</div>`:'')};
const meL=()=>`${stL(T.pap.left,T)} · PAP ${papL(T.pap.x,T.pap.y)}<br>RPM ${T.th.rpm} · 구속 ${T.th.kmh}km/h · 로테이션 ${T.th.rot}도 · 틸트 ${T.th.tilt}도`;
const EXN=[['x','PAP'],['rpm','RPM'],['kmh','구속'],['rot','로테이션'],['tilt','틸트'],['span','스팬']],exL=()=>{const t=thr(),L=EXN.filter(([k])=>t[k]==null&&(k!=='span'||!t.nt)).map(a=>a[1]);return L.length?`<br><b class="ink">${L.length>4?'아직 예시 값이에요. 내 숫자를 적으면 더 맞아요.':L.join(', ')+'은(는) 예시 값이에요.'.replace('은(는)',/[가-힣]$/.test(L.at(-1))?((L.at(-1).charCodeAt(L.at(-1).length-1)-44032)%28?'은':'는'):'은')}</b>`:''};
let old={};const roll=()=>V.querySelectorAll('.lytl b').forEach(b=>{const k=b.dataset.n,n=b.firstChild,v=+n.data,p=old[k];old[k]=v;if(still()||p==null||p===v)return;const t0=performance.now(),f=t=>{const e=1-(1-near((t-t0)/350,0,1))**3;n.data=num1(p+(v-p)*e);if(e<1&&b.isConnected)requestAnimationFrame(f)};n.data=num1(p);requestAnimationFrame(f)});
const num=s=>{const m=s.trim().replace(/\s*(인치|도|"|°)\s*/g,'').match(/^(\d+(?:\.\d+)?)?(?:\s*(\d)\/(\d+))?$/);return m&&(m[1]||m[2])?(+m[1]||0)+(m[2]?m[2]/m[3]:0):NaN};
/* 공 속은 아래에서 올려다봐서 핀이 위로 서고 코어의 옆모습이 보인다 */
const VY=[.5,-.75,.3],VP=[.06,.05,-.5],base=()=>({yaw:(T.pap.left?-1:1)*VY[T.mode],pit:VP[T.mode]});let vraf=0;
const turn=(a,c0)=>{cancelAnimationFrame(vraf);const b=base(),c1=T.mode===2?1:0,t0=performance.now();if(still()){core=c1;return draw(1)}const f=t=>{const k=near((t-t0)/480,0,1),e=1-(1-k)**3;T.yaw=a.yaw+(b.yaw-a.yaw)*e;T.pit=a.pit+(b.pit-a.pit)*e;core=c0+(c1-c0)*e;if(k===1)T.yaw=T.pit=null;if($('ly-ball'))draw(1);if(k<1)vraf=requestAnimationFrame(f)};vraf=requestAnimationFrame(f)};
const step=(k,v)=>{const[lo,hi,s]=LIM[k],o=getv(k),n=near(Math.round((o+v*s)/s)*s,lo,hi);setv(k,n);return n!==o};
/* 누르고 있거나 미는 동안에는 화면을 새로 만들지 않고 바뀐 숫자와 그림만 고친다. 손을 떼면 한 번 새로 그린다 */
let lq=0;const live=()=>{if(lq)return;lq=requestAnimationFrame(()=>{lq=0;if(ed)return edLive();cancelAnimationFrame(lraf);const t=document.createElement('template');t.innerHTML=sim();for(const c of['.lay','.tip','.tls','.pnm','.chp','#ly-me','#ly-w'])V.querySelectorAll(c).forEach((e,i)=>{const n=t.content.querySelectorAll(c)[i];if(n)e.innerHTML=n.innerHTML});t.content.querySelectorAll('.stq .v').forEach(n=>{const e=$(n.id);if(e)e.innerHTML=n.innerHTML});V.querySelectorAll('.sld').forEach(e=>{const k=e.dataset.k;if(+e.value!==getv(k))e.value=getv(k);e.style.setProperty('--p',pct(k)+'%')});$('ly-tp').value=lyv();old={};draw(1);lanePaint();peek()})};
/* 공이 화면 밖에 있으면 바꾸는 동안만 작게 띄운다 */
let pt;const peek=()=>{const l=V.querySelector('.ls'),hd=document.querySelector('header').getBoundingClientRect().bottom;let e=$('ly-peek');if(!l||l.getBoundingClientRect().bottom>hd+170){if(e)e.hidden=true;return}if(!e){e=document.createElement('div');e.id='ly-peek';e.setAttribute('aria-hidden','true');e.innerHTML='<canvas></canvas><svg viewBox="0 0 340 328"></svg>';document.body.append(e)}e.hidden=false;e.classList.remove('out');e.style.top=Math.max(0,hd)+8+'px';const c=e.firstChild,x=bx(c,W,328);x.drawImage($('ly-bcv'),0,0,W,328);e.lastChild.innerHTML=ballSvg(cur);clearTimeout(pt);pt=setTimeout(()=>e.classList.add('out'),1200)};
const re=()=>{if(ed)return edDraw();const f=document.activeElement?.dataset,k=f&&f.a?`[data-a="${f.a}"]${f.k?`[data-k="${f.k}"]`:''}${f.v!=null?`[data-v="${f.v}"]`:''}`:f&&f.k?`.sld[data-k="${f.k}"]`:'',y=scrollY;render();scrollTo(0,y);if(k)V.querySelector(k)?.focus({preventScroll:true})};
const rng=k=>k==='da'||k==='val'?`${LIM[k][0]}도에서 ${LIM[k][1]}도까지 쓸 수 있어요.`:`${fr(LIM[k][0])}에서 ${fr(LIM[k][1])}인치까지 쓸 수 있어요.`;
/* 내 투구: 한 번 적어 두면 모든 공의 시뮬레이터가 쓴다. 줄을 누르면 아래에서 한 칸만 적는 창이 올라온다 */
const TR={st:{n:'투구 스타일',v:t=>t.left==null&&t.nt==null?'':stL(t.left,t),d:()=>({left:!!thr().left,st:stK(thr())}),b:v=>two('left',[[false,'오른손'],[true,'왼손']],v)+`<div class="chp sty" role="group" aria-label="투구 스타일">${Object.entries(STL).map(([k,[n]])=>`<button data-a="thrset" data-k="st" data-v="${k}" aria-pressed="${v.st===k}" class="${v.st===k?'on':''}">${n}</button>`).join('')}</div><p class="soft stx" aria-live="polite">${v.st?STL[v.st][1]:'내 투구와 가장 가까운 것을 골라 주세요.'}</p>`,s:v=>({left:v.left,st:v.st,nt:!!STL[v.st]?.[2]})},
  yrs:{n:'구력',v:t=>t.yrs==null?'':yrL(t.yrs),d:()=>({yrs:thr().yrs??1}),b:v=>edS('yrs','햇수',yrL(v.yrs),'')},
  rpm:{n:'RPM',v:t=>t.rpm==null?'':t.rpm+' rpm',d:()=>({rpm:thr().rpm??EX.rpm}),b:v=>edS('rpm','회전수',v.rpm,'rpm')+`<div class="chp">${STY.map(([n,r])=>`<button data-a="thrset" data-k="rpm" data-v="${r}" class="${v.rpm===r?'on':''}">${n}<small>${r}rpm</small></button>`).join('')}</div>`,p:'볼링장 화면이나 분석 앱에 나오는 1분 회전수예요.'},
  kmh:{n:'구속',v:t=>t.kmh==null?'':t.kmh+' km/h',d:()=>({kmh:thr().kmh??EX.kmh}),b:v=>edS('kmh','구속',v.kmh,'km/h'),p:'볼링장 화면에 나오는 공 빠르기예요.'},
  pap:{n:'PAP',v:t=>t.x==null?'':papL(t.x,t.y),d:()=>{const t=thr(),y=t.y??EX.y;return{x:t.x??EX.x,y:Math.abs(y),up:y>=0}},b:v=>`<div class="papn" id="pf-now">${papL(v.x,v.up?v.y:-v.y)}</div>${edS('x','수평',fr(v.x),'인치')}${two('up',[[true,'위 (up)'],[false,'아래 (down)']],v)}${edS('y','수직',fr(v.y),'인치')}`,p:()=>'그립 중심에서 잰 거리예요. '+(thr().nt?'엄지를 안 넣으면 두 손가락 구멍의 가운데가 그립 중심이에요.':'엄지 구멍과 손가락 구멍 사이의 가운데가 그립 중심이에요.'),s:v=>({x:v.x,y:v.up?v.y:-v.y}),c:{x:null,y:null}},
  rot:{n:'로테이션',v:t=>t.rot==null?'':t.rot+'도',d:()=>({rot:thr().rot??EX.rot}),b:v=>edS('rot','로테이션',v.rot,'도'),p:'공이 옆으로 도는 정도예요. 0도는 앞으로만, 90도는 옆으로만 도는 공이에요.'},
  tilt:{n:'틸트',v:t=>t.tilt==null?'':t.tilt+'도',d:()=>({tilt:thr().tilt??EX.tilt}),b:v=>edS('tilt','틸트',v.tilt,'도'),p:'회전축이 위로 들린 정도예요. 클수록 공이 오래 미끄러져요.'},
  span:{n:'스팬',v:t=>t.span==null?'':fr(t.span)+'인치',d:()=>({span:thr().span??EX.span}),b:v=>edS('span','스팬',fr(v.span),'인치'),p:'손가락 구멍에서 엄지 구멍까지의 길이예요. 구멍 자리를 그리는 데 써요.'},
  lb:{n:'기본 볼 무게',v:t=>t.lb==null?'':t.lb+'파운드',d:()=>({lb:thr().lb??15}),b:v=>`<div class="chp w4">${[16,15,14,13,12,11,10,9].map(w=>`<button data-a="thrset" data-k="lb" data-v="${w}" aria-pressed="${v.lb===w}" class="${v.lb===w?'on':''}">${w}</button>`).join('')}</div>`,p:'공을 볼백에 담을 때 이 무게가 먼저 골라져요.'}};
const yrL=n=>n?n+'년':'1년 안 됨',two=(k,L,v)=>`<div class="seg2" role="group">${L.map(([x,t])=>`<button data-a="thrset" data-k="${k}" data-v="${x}" aria-pressed="${v[k]===x}" class="${v[k]===x?'on':''}">${t}</button>`).join('')}</div>`,edS=(k,t,v,u)=>stp(k,t,v,u).replace(/<button class="bq".*?<\/button>/,'');
const thrOn=()=>bagOn()&&!!store.gear.throw,FIND=[['공에 붙일 얇은 테이프 조각을 준비해요.'],['평소처럼 던지고, 공이 돌 때 거의 안 움직이는 점을 찾아요. 그 점이 PAP예요. 느린 동영상으로 찍으면 찾기 쉬워요.'],['그 점에 테이프를 붙이고 다시 던져요. 테이프가 제자리에서 돌면 맞아요. 흔들리면 조금씩 옮겨요.'],['그립 중심에서 옆으로, 그다음 위나 아래로 잰 길이를 적어요. 지공사에게 부탁하면 바로 재 줘요.']];
function thrF(){const t=thr(),row=k=>{const r=TR[k],v=r.v(t);return`<button class="trw" data-a="thred" data-v="${k}"><b>${r.n}</b><span class="${v?'':'in'}">${v||'적기'}</span>${CHV}</button>`},grp=(h,L)=>`<h2>${h}</h2><div class="list trl">${L.map(row).join('')}</div>`;
  return bhead('내 투구',S.f.back?.k==='sim'?'시뮬레이터로':'닫기')+`<div class="card"><div class="hrow" style="min-height:0;margin-bottom:12px"><b>모든 공에 저절로 쓰여요</b>${LOCKI}</div>${tri(t)}</div>${grp('기본',['st','yrs'])}${grp('구질',['rpm','kmh','pap','rot','tilt'])}<button class="fold" data-a="thrfind" aria-expanded="${!!T.find}"><span>PAP 찾는 방법</span><span class="soft">${T.find?'접기':'보기'}</span></button>${T.find?`<div class="card" style="margin-top:8px"><ol class="fnd">${FIND.map(x=>`<li>${x}</li>`).join('')}</ol></div>`:''}${grp('공',t.nt?['lb']:['span','lb'])}<p class="soft" style="margin-top:12px">비워 둔 칸은 시뮬레이터에서 예시 값으로 계산해요.</p>`}
const CHV='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',tri=t=>`<span class="tr3">${[['RPM',t.rpm],['구속',t.kmh==null?null:t.kmh+'<small>km/h</small>'],['PAP',t.x==null?null:papL(t.x,t.y).replace(' × ',' ×<br>')]].map(([n,v])=>`<span><small>${n}</small><b>${v??'<i>–</i>'}</b></span>`).join('')}</span>`;
/* MY 탭의 입구 카드 */
const thrC=id=>{if(id!==S.me||!thrOn())return'';const t=thr(),has=Object.keys(t).length,s=[t.left==null?'':stL(t.left,t),t.yrs==null?'':'구력 '+yrL(t.yrs)].filter(Boolean).join(' · ');
  return`<h2 class="hd" id="thr"><span>내 투구</span>${LOCKI}</h2><button class="card thrc" data-a="thr"><span class="line"><span><b class="ct">${has?s:'내 PAP를 적어 보세요'}</b><span class="soft">${has?'모든 공의 시뮬레이터에 쓰여요':'한 번 적으면 모든 공의 시뮬레이터에 저절로 쓰여요'}</span></span><span class="go2">${has?'고치기':'적기'}</span></span>${has?tri(t):''}</button>`};
const edDraw=()=>{const d=$('pfs'),r=TR[ed.k];if(!d)return;const f=document.activeElement?.dataset||{},k=f.a?`[data-a="${f.a}"]${f.k?`[data-k="${f.k}"]`:''}${f.v!=null?`[data-v="${f.v}"]`:''}`:f.k?`.sld[data-k="${f.k}"]`:'';const p=typeof r.p==='function'?r.p():r.p;
  d.innerHTML=`<h2 id="pfsT">${r.n}</h2>${p?`<p class="soft">${p}</p>`:''}<div class="pfb">${r.b(ed.v)}</div><div class="yn">${ed.k==='st'?'<button data-a="thrx">닫기</button>':`<button data-a="thrno">${r.v(thr())?'비우기':'모르겠어요'}</button>`}<button class="go" data-a="thrsv">저장</button></div>`;if(k)d.querySelector(k)?.focus({preventScroll:true})};
const edLive=()=>{const d=$('pfs');if(!d)return;const t=document.createElement('template');t.innerHTML=TR[ed.k].b(ed.v);for(const c of['.stq .v','#pf-now'])d.querySelectorAll(c).forEach((e,i)=>{const n=t.content.querySelectorAll(c)[i];if(n)e.innerHTML=n.innerHTML});d.querySelectorAll('.sld').forEach(e=>{const k=e.dataset.k;if(+e.value!==getv(k))e.value=getv(k);e.style.setProperty('--p',pct(k)+'%')})};
const edEnd=()=>{ed=null;$('pfs')?.close()},edPut=async p=>{const t=thr(),was=Object.fromEntries(Object.keys(p).map(k=>[k,t[k]??null])),put=async x=>{if(!await write(()=>store.gear.throw(x)))return;edEnd();useThr();cur=null;S.f?.k==='thr'?re():bgRe();return 1};if(await put(p))toast('내 투구를 저장했어요.',()=>put(was),1)};
const thrA={thr(){if(!thrOn())return;T.find=0;bjump({k:'thr',back:S.f||null,y:scrollY})},thrfind(){T.find=!T.find;re()},
  thred(k){if(!TR[k])return;ed={k,v:TR[k].d()};$('pfs')?.remove();const d=document.createElement('dialog');d.id='pfs';d.setAttribute('aria-labelledby','pfsT');d.onclick=e=>{if(e.target===d)d.close()};d.onclose=()=>{endHold();ed=null;d.remove();V.querySelector(`[data-a=thred][data-v="${k}"]`)?.focus({preventScroll:true})};document.body.append(d);edDraw();d.showModal()},
  thrset(v,b){if(!ed)return;ed.v[b.dataset.k]=b.dataset.k==='st'?v:v==='true'?true:v==='false'?false:+v;edDraw()},thrx(){edEnd()},async thrno(){const r=TR[ed.k];if(!r.v(thr()))return edEnd();await edPut(r.c||{[ed.k]:null})},async thrsv(){await edPut(TR[ed.k].s?.(ed.v)||{...ed.v})}};
const act={
  sim(v){const g=D.gear?.[v];if(!g||g.by!==S.me)return;T.id=v;T.l=[...(g.lay||[50,4,45])];T.l[1]=Math.max(.5,T.l[1]);T.mode=core=0;T.yaw=T.pit=null;T.hint='';cur=null;old={};useThr();bjump({k:'sim',id:v,back:S.f,y:scrollY});T.go=1;skinOn()},
  lymode(v){v=+v;if(v===T.mode)return;const b=base(),a={yaw:T.yaw??b.yaw,pit:T.pit??b.pit};T.mode=v;T.yaw=T.pit=null;const c=core;re();turn(a,c)},
  lyplay(){trace();V.querySelector('.lw').scrollIntoView({block:'nearest',behavior:still()?'auto':'smooth'})},lyoil(v){T.oil=+v;re();trace()},lyhint(v){T.hint=T.hint===v?'':v;re()},lyrst(){T.yaw=T.pit=null;re()},
  lyst(v,b){const k=b.dataset.k;if(!step(k,+v))return ed?void 0:toast(rng(k));cancelAnimationFrame(lraf);re()},lypre(v){T.l=[...PR[v][1]];re();trace()},
  lytyp(){const t=$('ly-tp'),p=t.value.split(/\s*[x×X*]\s*/).map(num),bad=p.length!==3||p.some(isNaN)?'숫자 세 개를 45x4x35처럼 적어 주세요.':p[0]>90?'드릴링 각도는 0도에서 90도까지예요.':p[1]<.5||p[1]>6.5?'핀 거리는 1/2에서 6 1/2인치까지예요.':p[2]>90?'VAL 각도는 0도에서 90도까지예요.':'';if(bad){t.setAttribute('aria-invalid','true');return no(bad,'ly-tp')}
    T.l=[Math.round(p[0]*10)/10,Math.round(p[1]*1000)/1000,Math.round(p[2]*10)/10];document.activeElement?.blur?.();re();trace();V.querySelector('.ls').scrollIntoView({block:'center',behavior:still()?'auto':'smooth'})},
  async lysave(){const x=X(),o=x?.lay||null;if(!x)return;const put=l=>write(()=>store.gear.edit(x.id,{lay:l}));if(!await put([...T.l]))return;if(S.f?.k==='sim')re();toast('이 공에 저장했어요.',async()=>{if(await put(o))S.f?.k==='sim'?re():bgRe()})},
  ...thrA};
/* 공 색과 로고는 도감 사진에서 뽑는다. 사진은 로그인한 회원만 받는 보관함에서 온다 */
let texOf='';const picU=async p=>{const s=store.balls.peek(p)||(await store.balls.urls([p]))[p];return!s?'':/^(data|blob):/.test(s)?s:URL.createObjectURL(await(await fetch(s)).blob())};
const skinOn=async()=>{const G=ORB(),x=X();if(!G||!x)return;const p=x.b&&store.balls?gpic(x.b):'',k=x.id+p+'|'+cpic(x);if(texOf===k)return;texOf=k;let u='';try{u=p?await picU(p):''}catch(e){}
  if(texOf!==k)return;await G.load(u);if(/^blob:/.test(u)&&p&&store.balls.peek(p)!==u)URL.revokeObjectURL(u);const cp=cpic(x);let cu='';try{cu=cp?await picU(cp):''}catch(e){}if(texOf!==k)return;await G.loadC(cu);if(/^blob:/.test(cu)&&store.balls.peek(cp)!==cu)URL.revokeObjectURL(cu);if(S.f?.k==='sim'){draw(1);lanePaint()}};
/* 화면을 새로 만든 뒤 그림을 채운다 */
const after=()=>{if(S.f?.k!=='sim'||!X()){cancelAnimationFrame(lraf);$('ly-peek')?.remove();return}skinOn();draw();lanePaint();roll();bpics();if(T.go){T.go=0;trace()}};
document.fonts?.ready.then(()=>{bgk='';if(S.f?.k==='sim')lanePaint()});
let hold=null,held=0;const endHold=()=>{if(!hold)return;clearTimeout(hold.t);const on=hold.on;hold=null;if(on){held=performance.now();cancelAnimationFrame(lq);lq=0;re()}};
document.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-a=lyst]');if(!b||e.button)return;endHold();const k=b.dataset.k,v=+b.dataset.v,h=hold={on:0,n:0},go=()=>{if(hold!==h)return;h.on=1;if(!step(k,v))return;live();h.t=setTimeout(go,++h.n<8?110:55)};h.t=setTimeout(go,380)});
for(const k of['pointerup','pointercancel','blur'])addEventListener(k,endHold);
document.addEventListener('contextmenu',e=>{if(e.target.closest('[data-a=lyst],.sld'))e.preventDefault()});
/* 꾹 눌렀다 뗀 뒤에 오는 누름은 한 번 더 세지 않는다 */
document.addEventListener('click',e=>{if(held&&performance.now()-held<80&&e.detail){held=0;e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.id==='ly-tp')act.lytyp()});
document.addEventListener('focusin',e=>{if(e.target.id==='ly-tp')e.target.select()});
document.addEventListener('input',e=>{if(e.target.matches('.sld')){setv(e.target.dataset.k,+e.target.value);live()}});
document.addEventListener('change',e=>{if(e.target.matches('.sld')){cancelAnimationFrame(lq);lq=0;re()}});
let dr=null;document.addEventListener('pointerdown',e=>{if(e.target.closest('#ly-ball')){const b=base();dr={x:e.clientX,y:e.clientY,yaw:T.yaw??b.yaw,pit:T.pit??b.pit,m:0}}});
document.addEventListener('pointermove',e=>{if(!dr)return;const dx=e.clientX-dr.x,dy=e.clientY-dr.y;if(!dr.m&&Math.abs(dx)<6)return;const first=T.yaw==null;dr.m=1;T.yaw=dr.yaw-dx/150;if(e.pointerType==='mouse')T.pit=near(dr.pit+dy/150,-1.2,1.2);else T.pit=dr.pit;cur=GEO.layout(par());cancelAnimationFrame(vraf);paintBall(cur);if(first)V.querySelector('.ls').insertAdjacentHTML('beforeend','<button class="rst" data-a="lyrst">처음 방향</button>')});
for(const k of['pointerup','pointercancel'])document.addEventListener(k,()=>dr=null);
return{F:{sim,thr:thrF},act,after,fr,card:thrC,on:()=>thrOn()}})();

function vHome(){
  const n=next().slice(0,6),m=mine(),wb=Object.values(D.bills).reduce((a,b)=>a+Object.values(b.p).filter(x=>x==='sent').length,0),we=evs().filter(e=>Object.values(e.pay||{}).includes('sent')),wait=wb+we.reduce((a,e)=>a+Object.values(e.pay).filter(x=>x==='sent').length,0),m0=months()[0],ups=m0?rise(m0):[],note=acct().notice;
  return{T:'',Q:'',B:`${n.length?`<div class="swipe" id="sw">${n.map(e=>evCard(e,n.length>1)).join('')}</div>${n.length>1?`<div class="dots" aria-hidden="true">${n.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</div>`:''}`:`<div class="card"><b class="ct">잡힌 일정이 없어요</b><span class="soft">${op()?'정기전이나 벙을 만들고 참석자를 넣으면 팀이 바로 짜여요.':'정기전은 운영진이 만들어요. 벙은 누구나 만들 수 있어요.'}</span><button data-a="evnew" class="go wide">${op()?'일정 만들기':'벙 만들기'}</button></div>`}${LIVE&&window.installCard?.(1)||''}${bdCard()}${meetHot()}${next().map(e=>dayCard(e,1)).join('')}${goSoon()}
  ${P.sup&&!P.on&&(P.lost||P.ask())?`<div class="card"><b class="ct">${P.lost?'폰 알림이 꺼졌어요':'폰 알림을 켜 둘까요?'}</b><span class="soft">${P.lost?'폰에서 이 앱의 알림 허용이 풀렸어요. 다시 켜야 팀과 낼 돈 소식을 받을 수 있어요.':'팀이 나오거나 낼 돈이 생기면 앱이 닫혀 있어도 알려 드려요.'}</span><div class="yn"><button data-a="pushlater">나중에 하기</button><button data-a="pushon" class="go">알림 켜기</button></div></div>`:''}${(q=>q&&q===qPrev(qOf(day()))&&(new Date(day())-new Date(`${day().slice(0,4)}-${String(qOf(day()).slice(5)*3-2).padStart(2,'0')}-01`))<14*864e5?seaCard(q):'')(quarters().find(x=>x<qOf(day())))}
  ${D.info[S.me]?.phone&&D.info[S.me]?.birth?'':'<button class="card line" data-a="info"><span><b>내 정보를 적어 주세요</b><span class="soft">핸드폰 번호와 생년월일이에요</span></span><span class="go2">적기</span></button>'}
  ${next().filter(owes).map(e=>payCard(e,e.id,1)).join('')}${tierCard(S.me)}
  ${(L=>L.length?`<button class="card line" data-a="everopen" data-v="${esc(L[0][0])}"><span><b>에버에 넣을 벙 점수 ${L.length}개</b><span class="soft">${esc(L[0][1].title||'벙')} 점수를 승인할지 정해 주세요</span></span><span class="go2">확인하기</span></button>`:'')(bungQ())}
  ${op()&&wait?`<button class="card line" ${wb?'data-a="tab" data-v="bill"':`data-a="payopen" data-v="${esc(we[0]?.id)}"`}><span><b>입금 확인할 사람 ${wait}명</b><span class="soft">보냈다고 한 사람을 확인해 주세요</span></span><span class="go2">확인하기</span></button>`:''}
  ${m.map(billCard).join('')}
  ${gst()&&!note?'':`<h2 class="hd"><span>공지</span>${op()?`<button class="lk" data-a="nedit">${note?'고치기':'적기'}</button>`:''}</h2>${note?`<div class="card note">${esc(note)}</div>`:''}<img class="rule" src="icons/rules.webp" width="1080" height="1350" loading="lazy" alt="이 세 가지는 지켜요. 하면 안 되는 것: 1. 에버리지 조작, 2. 고의 저득점 및 패배, 3. 노쇼">`}
  ${ups.length?`<h2 class="hd"><span>${+m0.slice(5)}월에 에버가 오른 사람</span><button class="lk" data-a="ups">전체 보기</button></h2><div class="list">${ups.slice(0,3).map(x=>person(x,`${one(x.was)}에서 ${one(x.avg)}`,'+'+one(x.up))).join('')}</div>`:''}`};
}
/* 내 기록 */
/* 승급 계산: 에버는 지금까지 친 모든 게임의 평균이다. 다음 정기전 n게임의 합계가 몇 점이면 티어가 바뀌는지 미리 셈한다.
   평소보다 40점 넘게 쳐야 닿는 거리면, 기준보다 10점 높은 평균으로 몇 게임이 걸리는지 알려 준다. 내려가는 쪽도 평소보다 40점 넘게 못 쳐야 하는 경우면 적지 않는다.
   에버와 티어는 소수 첫째 자리로 반올림한 값으로 정해지므로 여기서도 그렇게 셈한다 */
const ro=s=>{const c=String(s).slice(-1),k=c.charCodeAt(0),j=k>=0xAC00&&k<=0xD7A3?(k-0xAC00)%28:'036'.includes(c)?1:0;return j&&j!==8?'으로':'로'};
const upCalc=id=>{const x=stats('').find(q=>q.id===id);if(!x)return'';const t=tier(x.avg),ne=next().find(e=>e.kind==='정기전'),n=ne&&(+ne.games||+planOf(ne).games)||4,at=P=>Math.round((x.sum+P)/(x.c+n)*10)/10,tn=(c,v)=>`<i class="tn" style="--t:${c}">${v}</i>`,L=[];
  if(t.nx){let P=Math.max(0,Math.ceil((t.hi-.05)*(x.c+n)-x.sum));while(at(P)<t.hi)P++;while(P&&at(P-1)>=t.hi)P--;
    if(P<=300*n&&P/n<=x.avg+40)L.push(`다음 정기전 ${n}게임 합계가 <b>${P}</b>점(평균 ${one(Math.ceil(P/n*10)/10)}) 이상이면 ${tn(t.nc,t.nx)}${ro(t.nx)} 올라가요.`);
    else{const pace=Math.min(300,Math.ceil(t.hi)+10);let G=1;while(G<999&&Math.round((x.sum+pace*G)/(x.c+G)*10)/10<t.hi)G++;if(G<999)L.push(`평균 <b>${pace}</b>점으로 ${G}게임을 치면 ${tn(t.nc,t.nx)}${ro(t.nx)} 올라가요.`)}}
  if(t.lo){const d=tier(t.lo-.1);let P=Math.floor((t.lo-.05)*(x.c+n)-x.sum);while(P>=0&&at(P)>=t.lo)P--;while(P<300*n&&at(P+1)<t.lo)P++;
    if(P>=0&&P/n>=x.avg-40)L.push(`${L.length&&/^다음/.test(L[0])?'합계가':`다음 정기전 ${n}게임 합계가`} <b>${P}</b>점(평균 ${one(Math.floor(P/n*10)/10)}) 이하면 ${tn(d.c,d.n)}${ro(d.n)} 내려가요.`)}
  return L.length?`<div class="card upc"><b class="ct">승급 계산</b>${L.map(l=>`<span class="soft">${l}</span>`).join('')}</div>`:''};
/* 게임별 평균: 몇 번째 게임에 강한지와 게임마다 점수가 얼마나 달라지는지. 에버에 들어가는 일정을 두 번 넘게 친 사람만, 두 번 넘게 친 게임 자리만 */
const styleCard=id=>{const L=log(id),G=[];for(const x of L){const q=x.e.players[id].s||{};for(let g=0;g<(+x.e.games||0);g++)if(good(q['g'+g]))(G[g]??=[]).push(+q['g'+g])}
  const A=G.map((v,g)=>v&&v.length>1?{g,a:v.reduce((p,q)=>p+q,0)/v.length}:null).filter(Boolean);if(L.length<2||A.length<2)return'';
  const hi=A.reduce((p,q)=>q.a>p.a?q:p),lo=A.reduce((p,q)=>q.a<p.a?q:p),all=L.flatMap(x=>x.v),m=all.reduce((p,q)=>p+q,0)/all.length,sd=Math.sqrt(all.reduce((p,q)=>p+(q-m)**2,0)/all.length),d=Math.round(hi.a)-Math.round(lo.a);
  return`<h2 class="hd"><span>게임별 평균</span><span class="soft">일정 ${L.length}번</span></h2><div class="card"><div class="gav" style="grid-template-columns:repeat(${A.length},minmax(0,1fr))">${A.map(q=>`<div class="${q===hi&&d>=5?'top':''}"><span>${q.g+1}게임</span><b>${Math.round(q.a)}</b></div>`).join('')}</div><span class="soft">${d<5?'어느 게임이든 고르게 쳐요.':`${hi.g+1}게임에 가장 강하고, ${lo.g+1}게임이 그보다 ${d}점 낮아요.`} 게임마다 점수는 보통 ${Math.round(sd)}점쯤 오르내려서 ${sd<15?'꾸준한 편이에요':sd<25?'보통이에요':'기복이 있는 편이에요'}.</span></div>`};
function awards(id){const L=log(id),a=attend('').find(x=>x.id===id),v=L.flatMap(x=>x.v),ac=stats('').find(x=>x.id===id)?.ac||0,win=L.reduce((n,x)=>n+duel(x.e,id)[1],0),up=months().some(m=>rise(m).some(x=>x.id===id));
  return[['첫 정기전',L.some(x=>x.e.kind==='정기전'),'정기전 점수가 처음 기록되면'],['200 클럽',v.some(x=>x>=200),'한 게임 200점 이상'],['올커버',ac>0,'오픈 프레임 없이 한 게임'],['팀전 우승',win>0,'우리 팀이 1등'],['에버 상승',up,'전달보다 에버가 오르면'],['개근 5회',(a?.ev||0)>=5,'정기전과 벙에 5번 참석'],['250 클럽',v.some(x=>x>=250),'한 게임 250점 이상'],['퍼펙트',v.includes(300),'300점']]}
/* 맞대결: 같은 일정에서 같은 게임을 친 점수끼리 견준다. 핸디 없이 친 점수 그대로, 새것부터 */
const vs=(a,b)=>evs().filter(e=>e.players?.[a]&&e.players?.[b]).sort((x,y)=>y.date.localeCompare(x.date)).flatMap(e=>{const L=[];for(let g=(+e.games||0)-1;g>=0;g--){const x=e.players[a].s?.['g'+g],y=e.players[b].s?.['g'+g];if(good(x)&&good(y))L.push({e,g,x:+x,y:+y})}return L});
const wl=L=>{const w=L.filter(q=>q.x>q.y).length,l=L.filter(q=>q.x<q.y).length;return{w,l,d:L.length-w-l}},wls=o=>`${o.w}승 ${o.l}패${o.d?` ${o.d}무`:''}`;
const vsCard=id=>{const L=vs(S.me,id);if(!L.length)return'<h2>나와 맞대결</h2><div class="card"><span class="soft">아직 같은 날 함께 친 게임이 없어요.</span></div>';const T=L.slice(0,10),o=wl(T);
  return`<h2 class="hd"><span>나와 맞대결</span><span class="soft">최근 ${T.length}게임</span></h2><div class="card"><p class="big">${wls(o)}</p><span class="soft">${o.w>o.l?'내가 앞서고 있어요':o.w<o.l?'내가 뒤지고 있어요':'팽팽해요'}. ${L.length>10?`지금까지 ${L.length}게임은 ${wls(wl(L))}예요. `:''}핸디 없이 친 점수로 견줘요.</span><div class="vs">${T.slice(0,5).map(q=>`<div><span class="soft">${esc(md(q.e.date))} ${q.g+1}게임</span><span><b class="${q.x>q.y?'w':''}">${q.x}</b> : <b class="${q.y>q.x?'w':''}">${q.y}</b></span></div>`).join('')}</div></div>`};
/* 내 공: 회원마다 50개까지 적고 회원끼리 본다. 표를 못 읽으면 이 기능을 숨긴다 */
const gearOn=()=>!gst()&&!!store?.gear&&!!D.gear,gearOf=id=>Object.entries(D.gear||{}).filter(x=>x[1].by===id).map(([i,x])=>({id:i,...x})).sort((a,b)=>!!b.main-!!a.main||a.at-b.at);
const gearSub=x=>[x.lb?x.lb+'파운드':'',x.t].filter(Boolean).map(esc).join(' · ');
/* 사진에 쓸 글자를 미리 받아 둔다. 누른 바로 그 순간에 그려야 공유 창이 열리기 때문이다 */
const warm=t=>{try{document.fonts.load('700 20px '+HF,t).catch(()=>{});document.fonts.load('500 20px '+BF,t).catch(()=>{})}catch(x){}},ME_TX='TEAM CODE 에버 하이게임 순위 참석 최근 게임 점선은 업적 클럽 앱 기준 까지 없음 위 년 월 일 정기전 점수가 쌓이면 여기에 그려져요 0123456789./';
/* 내 기록 카드: 에버, 티어, 순위, 최근 점수를 사진 한 장으로 그린다. 본인 것만 만든다 */
function meImg(){
  const id=S.me,v=avg(id),t=tier(v),L=log(id),G=L.flatMap(x=>x.v.slice().reverse()).slice(0,8).reverse(),hi=Math.max(0,...L.flatMap(x=>x.v)),yr=day().slice(0,4),pos=a=>{const x=a.find(x=>x.id===id);return x?x.r+'위':'없음'},aw=awards(id);
  const W=1080,H=1350,X=72,IW=W-X*2,C={bg:'#0c0d10',card:'#1b1c21',line:'#282a31',gold:'#f5c451',ink:'#f6f6f4',soft:'#a9acb5'},cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const font=(w,z,f=BF)=>{g.font=`${w} ${z}px ${f}`},cut=(q,w)=>{q=String(q);if(g.measureText(q).width<=w)return q;while(q.length>1&&g.measureText(q+'…').width>w)q=q.slice(0,-1);return q+'…'};
  const tx=(q,x,y,col,al='left',w)=>{g.fillStyle=col;g.textAlign=al;g.fillText(w?cut(q,w):String(q),x,y)},rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
  g.fillStyle=C.bg;g.fillRect(0,0,W,H);g.textBaseline='alphabetic';
  const LG=document.querySelector('#logo img');if(LG?.complete&&LG.naturalWidth)g.drawImage(LG,X,84,286,55);else{font(700,40,HF);tx('TEAM CODE',X,128,C.ink)}
  font(500,32);tx(kday(day()).replace(/ \(.\)$/,'')+' 기준',W-X,124,C.soft,'right');
  font(700,88,HF);tx(nm(id),X,292,C.ink,'left',IW);
  font(700,38,HF);const tw=g.measureText(t.n).width+56;rr(X,328,tw,68,34);g.strokeStyle=t.c;g.lineWidth=3;g.stroke();tx(t.n,X+28,375,t.c);if(t.nx){font(500,32);tx(`${t.nx}까지 ${one(t.gap)}`,X+tw+24,373,C.soft)}
  font(700,230,HF);const ev=one(v);tx(ev,X-6,640,C.ink);const ew=g.measureText(ev).width;font(700,48,HF);tx('에버',X+ew+18,640,C.gold);
  const T3=[['하이게임',hi||'없음'],['에버 순위',pos(rank(stats(yr),'avg'))],['참석 순위',pos(attend(yr))]],bw=(IW-36)/3;
  T3.forEach(([k,q],i)=>{const x=X+i*(bw+18);rr(x,700,bw,170,28);g.fillStyle=C.card;g.fill();g.strokeStyle=C.line;g.lineWidth=2;g.stroke();font(500,30);tx(k,x+bw/2,756,C.soft,'center');font(700,60,HF);tx(q,x+bw/2,834,C.ink,'center')});
  if(G.length){const top=996,bot=1176,best=Math.max(...G),lo=Math.max(0,Math.min(...G,v)-50),hiY=Math.max(...G,v),n=G.length,gap=18,w=Math.min(150,(IW-gap*(n-1))/n),yy=q=>bot-Math.max(.06,(q-lo)/(hiY-lo||1))*(bot-top);font(700,36,HF);tx(`최근 ${n}게임`,X,948,C.ink);font(500,30);tx(`점선은 에버 ${one(v)}`,W-X,948,C.soft,'right');
    G.forEach((q,i)=>{const x=X+i*(w+gap),y=yy(q);rr(x,y,w,bot-y,12);g.fillStyle=q===best?C.gold:C.line;g.fill();font(700,30,HF);tx(q,x+w/2,bot+42,q===best?C.gold:C.soft,'center')});
    g.setLineDash([10,10]);g.strokeStyle=C.soft;g.lineWidth=2;g.beginPath();g.moveTo(X,yy(v));g.lineTo(W-X,yy(v));g.stroke();g.setLineDash([])}
  else{font(500,34);tx('정기전 점수가 쌓이면 최근 점수가 여기에 그려져요',X,1090,C.soft,'left',IW)}
  g.fillStyle=C.line;g.fillRect(X,1262,IW,2);font(500,30);tx(`업적 ${aw.filter(x=>x[1]).length} / ${aw.length}`,X,1312,C.soft);tx('Team CODE 클럽 앱',W-X,1312,C.soft,'right');return cv}
const vsList=()=>{const A=mlist().filter(m=>m.id!==S.me).map(m=>({m,L:vs(S.me,m.id)})).filter(x=>x.L.length).sort((a,b)=>b.L.length-a.L.length);if(!A.length)return'';const row=({m,L})=>{const T=L.slice(0,10),v=avg(m.id);return`<button class="man" data-a="who" data-v="${esc(m.id)}">${ava(m.id,m.n,v)}<span><b>${esc(m.n)}</b><span class="soft">최근 ${T.length}게임</span></span><span class="n">${wls(wl(T))}</span></button>`};
  return`<h2>맞대결 전적</h2><div class="list">${A.slice(0,S.va?99:3).map(row).join('')}</div>${A.length>3?`<button class="wide" data-a="vsall">${S.va?'접기':`${A.length}명 모두 보기`}</button>`:''}`};
function vMe(id){
  const L=log(id),g=L.flatMap(x=>x.v.slice().reverse()).slice(0,8).reverse(),v=avg(id),mx=Math.max(...g,v),hi=Math.max(0,...L.flatMap(x=>x.v)),A=awards(id),yr=day().slice(0,4),pos=(a)=>{const x=a.find(x=>x.id===id);return x?x.r+'위':'없음'};
  const tr=L.slice(0,6).reverse().map(x=>({d:x.e.date,v:x.raw/x.c}));
  const[tn,win]=L.reduce((o,x)=>{const d=duel(x.e,id);return[o[0]+d[0],o[1]+d[1]]},[0,0]);
  return`${id!==S.me?`<div class="man who">${M[id]?.face&&X.ready()?`<button class="fb" data-a="fsee" data-v="${esc(id)}" aria-label="프로필 사진 크게 보기">${ava(id,nm(id),avg(id))}</button>`:pb({n:nm(id),a:avg(id)})}<b class="ct">${esc(nm(id))}</b><button data-a="who" data-v="">랭킹으로</button></div>`:''}${tierCard(id,1)}${id===S.me?upCalc(id)+'<button class="lk wide" data-a="tiers" style="margin:-4px 0 12px">티어 점수표 보기</button>':''}
  <div class="tri"><div><span>에버 순위</span><b>${pos(rank(stats(yr),'avg'))}</b></div><div><span>하이게임</span><b>${hi||'없음'}</b></div><div><span>참석 순위</span><b>${pos(attend(yr))}</b></div></div>
  ${id===S.me&&v?(warm(nm(id)+tier(v).n+ME_TX),'<button class="wide" data-a="meimg" style="margin:12px 0 var(--gap)">내 기록 카드 사진으로 보내기</button>'):''}
  ${L.length?`<h2 class="hd"><span>최근 ${g.length}게임</span><span class="soft">점선은 에버 ${one(v)}</span></h2><div class="card"><div class="bars" role="img" aria-label="최근 점수 ${g.join(', ')}" style="--p:${v/mx}">${g.map(x=>`<div class="${x===Math.max(...g)?'top':''}"><i style="height:${x/mx*100}%"></i></div>`).join('')}</div><div class="bl" aria-hidden="true">${g.map(x=>`<span class="${x===Math.max(...g)?'top':''}">${x}</span>`).join('')}</div></div>
  ${tr.length>1?`<h2 class="hd"><span>에버 흐름</span><span class="soft">일정마다 평균</span></h2><div class="card">${trend(tr)}</div>`:''}${styleCard(id)}
  <h2 class="hd"><span>점수 기록</span><span class="soft">${tn?`팀전 ${tn}번 중 1등 ${win}번`:''}</span></h2>${L.slice(0,5).map(x=>`<button class="card" data-a="open" data-v="${esc(x.e.id)}"><span class="row"><b>${esc(x.e.title||x.e.kind)}</b><span class="soft">${md(x.e.date)}</span></span><span class="row sc"><span>${x.v.map(y=>`<b class="${y===hi?'hi':''}">${y}</b>`).join('')}</span><span class="n">${x.raw}</span></span><span class="soft">평균 ${one(x.raw/x.c)}${x.h?`, 핸디 +${x.h}`:''}${x.v.includes(hi)?', 내 최고 점수':''}</span></button>`).join('')}`:'<div class="card"><b class="ct">아직 정기전 기록이 없어요</b><span class="soft">정기전 점수가 들어오면 그래프와 기록이 저절로 채워져요.</span></div>'}
  ${simM.card(id)}${gearCard(id)}${id===S.me?vsList():vsCard(id)}<button class="card line" data-a="awx" aria-expanded="${!!S.aw}" style="margin-top:24px"><span><b class="ct">업적 ${A.filter(x=>x[1]).length} / ${A.length}</b><span class="soft">${A.filter(x=>x[1]).map(x=>x[0]).join(', ')||'아직 달성한 업적이 없어요'}</span></span><span class="go2">${S.aw?'접기':'보기'}</span></button>${S.aw?`<div class="aw">${A.map(([n,ok,how])=>`<div class="${ok?'ok':''}">${PIN}<b>${n}</b><span>${ok?'달성':how}</span></div>`).join('')}</div>`:''}`;
}
function trend(a){const lo=Math.min(...a.map(x=>x.v))-6,hi=Math.max(...a.map(x=>x.v))+6,X=i=>24+i*(272/(a.length-1)),Y=v=>76-(v-lo)/(hi-lo)*52;
  return`<svg class="trend" viewBox="0 0 320 104" role="img" aria-label="${a.map(x=>`${md(x.d)} ${one(x.v)}`).join(', ')}"><polyline points="${a.map((x,i)=>X(i)+','+Y(x.v)).join(' ')}"/>${a.map((x,i)=>`<circle cx="${X(i)}" cy="${Y(x.v)}" r="4.500"/><text x="${X(i)}" y="${Y(x.v)-11}">${one(x.v)}</text><text class="d" x="${X(i)}" y="100">${+x.d.slice(5,7)}.${+x.d.slice(8)}</text>`).join('')}</svg>`}
/* 같은 종류의 지난 일정에서 자주 쓴 볼링장과 시간을 많이 쓴 순서로 셋까지 */
const recent=k=>{const o={};for(const e of Object.values(E).filter(e=>e.kind===k&&e.place&&e.time).sort((a,b)=>b.date.localeCompare(a.date))){const q=o[e.place+'|'+e.time]??={place:e.place,time:e.time,fee:+e.fee||'',c:0};q.c++}return Object.values(o).sort((a,b)=>b.c-a.c).slice(0,3)};
/* 대회 일정: 주최 측이 발표한 2027년 일정을 옮긴 것. [주최, 대회 날, 이름, 볼링장, 선접수, 접수, 그 밖]. 접수 칸이 비면 아직 발표 전이고, 짐작으로 채우지 않는다.
   그 밖: i 같은 주최가 같은 날 여는 대회를 가르는 글자, u 그 대회만의 신청 주소(빈 글이면 신청 버튼이 없다), end 마감, live 지금 접수 중, note 안내 글.
   진짜 앱에서는 DB의 표가 우선이다. 서버가 진승·브런스윅·퍼펙트코리아 홈페이지에서 읽은 접수 시각과 지금 접수 중인지가 거기에 들어온다.
   로드필드와 MK는 서버가 읽지 않아서 발표된 것을 여기에 적고, 접수처가 볼링장마다 다른 MK는 대회마다 주소를 따로 적는다 */
const HOSTS={j:['진승','https://bowlingkorea.com/tournament/apply'],b:['브런스윅','https://brunswickkorea.co.kr/contest/receive_contest.html'],p:['퍼펙트코리아','https://www.perfectkorea.com/championship/list.pk?mid=H7&mn=3&smn=7'],r:['로드필드','https://www.lordfield.com/board/%EB%8C%80%ED%9A%8C%EC%A0%91%EC%88%98/3001/'],m:['MK','']},MEETS_AT='2026-12-26';
const MEETS=[['j','2027-01-24','제84회 고객감사 페스티벌'],
  ['p','2027-02-14','퍼펙트코리아 투어 1차','화성 마인드, 용인 엑스핀, 동탄 청학, 천안 JK레인즈, 원주 볼링파크, 울산 문수'],
  ['b','2027-02-21','제24회 브런스윅 챌린지컵 1차 지역예선','하남 미사540, 인천 더스트라이크, 영등포 정석, 수원 킹핀, 김해 볼러스앨리, 화성 마인드','2027-01-27','2027-02-03'],
  ['j','2027-03-28','제85회 고객감사 페스티벌'],
  ['j','2027-04-10','제6회 아마추어 볼링 챔피언십 1차 예선'],
  ['p','2027-04-11','퍼펙트코리아 투어 2차','화성 마인드, 동탄 빅볼, 인천 더스트라이크, 하남 미사540, 충남 내포 원즈웨이, 군산 AMF'],
  ['j','2027-04-17','제6회 아마추어 볼링 챔피언십 1차 예선'],
  ['b','2027-04-18','제24회 브런스윅 챌린지컵 2차 지역예선','김포 피에스, 다산 룰루랄라, 용인 엑스핀, 영등포 정석, 광주 웰컴, 대구 에니원','2027-03-24','2027-03-31'],
  ['j','2027-04-24','제6회 아마추어 볼링 챔피언십 2차 및 최종 예선'],
  ['p','2027-04-25','레드클래식·골드클래식','수원 킹핀(레드), 동탄 청학(골드)'],
  ['j','2027-04-27','제5회 시니어 아마추어 챔피언십'],
  ['j','2027-05-23','제86회 고객감사 페스티벌'],
  ['j','2027-06-05','제6회 아마추어 볼링 챔피언십 본선'],
  ['p','2027-06-13','퍼펙트코리아 투어 3차','용인 엑스핀, 안산 더킹볼, 남양주 룰루랄라, 동탄 청학, 수원 브래그, 계룡 볼원'],
  ['b','2027-06-20','제24회 브런스윅 챌린지컵 3차 지역예선','인천 제이볼, 하남 미사540, 수원 킹핀, 인천 더스트라이크, 화성 마인드, 대전 JK레인즈','2027-05-26','2027-06-02'],
  ['p','2027-07-04','에보나이트·트랙컵','용인 엑스핀, 동탄 빅볼'],
  ['j','2027-07-25','제87회 고객감사 페스티벌'],
  ['p','2027-08-08','퍼펙트코리아 투어 4차','인천 이삭, 고양 우리, 수원 브래그, 남양주 퍼렉스, 대구 에니원(연경), 군산 AMF'],
  ['j','2027-08-21','제3회 아마추어 볼링 퀸스컵'],
  ['b','2027-08-22','제24회 브런스윅 챌린지컵 4차 지역예선','김포 피에스, 다산 룰루랄라, 용인 엑스핀, 인천 이삭, 광주 더원, 대구 에니원','2027-07-28','2027-08-04'],
  ['j','2027-09-26','제88회 고객감사 페스티벌'],
  ['p','2027-10-10','퍼펙트코리아 투어 5차','용인 엑스핀, 인천 이삭, 수원 킹핀, 춘천 챔프, 천안 JK레인즈, 광주 더원'],
  ['b','2027-10-17','제24회 브런스윅 챌린지컵 5차 지역예선','김포 피에스, 하남 미사540, 용인 엑스핀, 수원 킹핀, 인천 이삭, 광주 탑볼링장','2027-09-29','2027-10-06'],
  ['j','2027-10-26','제6회 시니어 아마추어 챔피언십'],
  ['p','2027-11-07','레드클래식·골드클래식','수원 브래그(레드), 동탄 청학(골드)'],
  ['j','2027-11-28','제89회 고객감사 페스티벌'],
  ['j','2027-12-04','제9회 고객감사 페스티벌 왕중왕전'],
  ['b','2027-12-11','제24회 브런스윅 챌린지컵 연말결승','화성 마인드 볼링센터'],
  ['p','2027-12-12','2027 챔피언십','용인 엑스핀'],
  ['r','2027-01-09','REV-X CUP','용인 엑스핀','','2026-12-16 10:00',{end:'2026-12-31 23:59'}],
  ['r','2027-02-13','REV-X CUP','용인 엑스핀'],
  ['r','2027-03-13','REV-X CUP','용인 엑스핀'],
  ['r','2027-05-08','REV-X CUP','용인 엑스핀'],
  ['r','2027-06-12','REV-X CUP','용인 엑스핀'],
  ['r','2027-07-10','REV-X CUP','용인 엑스핀'],
  ['r','2027-08-14','REV-X CUP','용인 엑스핀'],
  ['r','2027-09-11','REV-X CUP','용인 엑스핀'],
  ['r','2027-10-09','REV-X CUP','용인 엑스핀'],
  ['r','2027-11-13','REV-X CUP','용인 엑스핀'],
  ['r','2027-12-11','REV-X CUP','용인 엑스핀'],
  ['r','2027-01-10','챔피언십컵 2027','용인 볼토피아','','',{note:'접수 게시판에는 2026 챔피언쉽 컵 연말 결산 대회로 올라와 있어요'}],
  ['r','2027-02-28','챔피언십컵 2027','울산 메카'],
  ['r','2027-03-14','챔피언십컵 2027','용인 볼토피아, 광주 레드핀'],
  ['r','2027-03-20','챔피언십컵 2027','남양주 퍼렉스'],
  ['r','2027-03-21','챔피언십컵 2027','김포 PS'],
  ['r','2027-04-25','챔피언십컵 2027','울산 메카'],
  ['r','2027-05-09','챔피언십컵 2027','용인 볼토피아, 군산 AMF'],
  ['r','2027-05-30','챔피언십컵 2027','대구 에니원 세천'],
  ['r','2027-06-27','챔피언십컵 2027','울산 메카'],
  ['r','2027-07-11','챔피언십컵 2027','용인 볼토피아, 광주 레드핀'],
  ['r','2027-08-22','챔피언십컵 2027','울산 메카'],
  ['r','2027-08-29','챔피언십컵 2027','대구 에니원 연경'],
  ['r','2027-09-12','챔피언십컵 2027','용인 볼토피아'],
  ['r','2027-10-24','챔피언십컵 2027','울산 메카'],
  ['r','2027-11-14','챔피언십컵 2027','용인 볼토피아, 군산 AMF'],
  ['r','2027-12-26','챔피언십컵 2027','울산 메카'],
  ['r','2028-01-09','챔피언십컵 연말결산','용인 볼토피아'],
  ['m','2027-01-03','맥스 드림 투어 선발전 (화성 마인드)','','','2026-12-11',{u:'https://band.us/@mindbowlingcenter',note:'경기 14:00 시작'}],
  ['m','2027-01-10','맥스 드림 투어 선발전 (안산 바나나)','','','',{i:'a',live:1,u:'https://band.us/@bananabowl',note:'경기 09:30 시작'}],
  ['m','2027-01-10','맥스 드림 투어 선발전 (핀스트라이크 혁신점)','','','2026-12-16',{i:'b',u:'https://www.band.us/band/96493271',note:'경기 09:30 시작'}],
  ['m','2027-01-17','맥스 드림 투어 선발전 (군산 AMF)','','','2026-12-28 14:00',{i:'a',u:'https://band.us/@gunsanamfbowling',note:'경기 14:00 시작'}],
  ['m','2027-01-17','맥스 드림 투어 선발전 (울산 레드락)','','','2027-01-04 19:00',{i:'b',u:'',note:'경기 10:00 시작. 신청은 포스터의 네이버 폼(QR)으로 받아요'}],
  ['m','2027-01-17','맥스 드림 투어 선발전 (제주 탑)','','','2027-01-02',{i:'c',end:'2027-01-11',u:'',note:'경기 10:00 시작. 신청은 볼링장 네이버 밴드에서 받아요 (포스터 참고)'}],
  ['m','2027-01-23','맥스 드림 투어 선발전 (금촌 MK)','','','2027-01-02',{i:'a',u:'https://band.us/@geumchon',note:'경기 09:30 시작'}],
  ['m','2027-01-23','맥스 드림 투어 선발전 (서울 쌍문나이스락)','','','2027-01-02',{i:'b',end:'2027-01-18',u:'https://band.us/@ssangmunbowling812',note:'경기 09:30 시작'}],
  ['m','2027-01-24','맥스 드림 투어 선발전 (대구 대경)','','','2027-01-03 13:00',{u:'',note:'경기 09:30 시작. 신청은 네이버 밴드 대경볼링장에서 받아요'}],
  ['m','2027-01-16','HC컵 (1/16~1/17)','화성 마인드','','2027-01-06 14:00',{u:'https://www.mkmallkorea.com',note:'경기 09:00 시작'}],
  ['m','2027-12-04','맥스 드림 투어 THE FINAL (12/4~12/5)','화성 마인드','','',{u:''}]];
const mJoin=(d,t)=>d?d+(t?' '+t.slice(0,5):''):'',mDb=()=>Array.isArray(D.meets)&&D.meets.length>0;
const mOwn=MEETS.map(([h,d,t,v,pre,open,x={}])=>({id:h+d+(x.i||''),h,d,t,v:v||'',pre:pre||'',open:open||'',end:x.end||'',live:!!x.live,note:x.note||'',u:x.u??HOSTS[h][1]})),mUrl=Object.fromEntries(mOwn.map(m=>[m.id,m.u]));
/* DB에 있는 대회는 DB 것을 쓰고, 아직 DB에 없는 대회는 위에 적은 것을 쓴다. 신청 주소는 늘 위에 적은 것에서 찾는다 */
const meets=()=>{if(!mDb())return mOwn;const has=new Set(D.meets.map(m=>m.id));return D.meets.map(m=>({id:m.id,h:m.host,d:m.day,t:m.title,v:m.venues||'',pre:mJoin(m.pre_day,m.pre_time),open:mJoin(m.open_day,m.open_time),end:mJoin(m.close_day,m.close_time),live:!!m.live,note:m.note||'',u:mUrl[m.id]??HOSTS[m.host]?.[1]??''})).concat(mOwn.filter(m=>!has.has(m.id)))};
const mAt=s=>md(s.slice(0,10))+(s.length>10?' '+s.slice(11,16):''),mWd=d=>'일월화수목금토'[new Date(d+'T00:00').getDay()];
/* 접수 글, 강조할지, 오늘이 접수 시작 날인지. 지금 접수 중이거나 오늘이 접수 날이면 강조한다. 마감을 알면 지난 뒤에는 끝났다고 적는다 */
const nowS=()=>{const n=new Date();return day(n)+' '+[n.getHours(),n.getMinutes()].map(x=>String(x).padStart(2,'0')).join(':')};
const mSt=m=>{const t=day(),now=nowS(),L=[['선접수',m.pre],['접수',m.open]].filter(x=>x[1]),end=m.end?` · 마감 ${mAt(m.end)}`:'',td=L.some(x=>x[1].slice(0,10)===t);
  if(m.end&&now>(m.end.length>10?m.end:m.end+' 23:59'))return['접수가 끝났어요',false,false,true];if(m.live||!'jbp'.includes(m.h)&&m.end&&m.open&&(m.open.length>10?now>=m.open:t>m.open))return['지금 접수 중이에요'+end,true,td];
  return L.length?[L.map(([k,s])=>s.slice(0,10)===t?`오늘 ${s.length>10?s.slice(11,16)+' ':''}${k} 시작`:`${k} ${mAt(s)}`).join(' · ')+end,td,td]:['접수일은 아직 발표 전이에요',false,false]};
/* 대회에 나가려는 회원. 누가 같이 나가는지 서로 보려고 표시한다. 신청은 주최 측 페이지에서 따로 한다. 표를 못 읽으면(null) 이 기능을 숨긴다 */
const goOn=()=>!gst()&&!!store?.mgo&&!!D.mgo,goL=id=>(D.mgo?.[id]||[]).filter(i=>M[i]),goMe=id=>goL(id).includes(S.me);
const goMine=()=>{const t=day();return goOn()?meets().filter(m=>m.d>=t&&goMe(m.id)).sort((x,y)=>x.d.localeCompare(y.d)):[]};
const mLi=m=>{const[tx,hot,,over]=mSt(m),hn=HOSTS[m.h]?.[0]||'',hu=m.u,up=m.d>=day(),G=goOn()?goL(m.id):null,me=!!G&&G.includes(S.me),a=up&&hu?`<a class="go2" href="${esc(hu)}" target="_blank" rel="noopener" aria-label="${esc(m.t)} 신청 페이지 열기">신청</a>`:'';
  return`<div class="card line mt${hot&&up?' warn':''}"><span><b class="ct">${esc(m.t)}</b><span class="soft">${md(m.d)} (${mWd(m.d)})${up?' · '+dday(m.d):''} · ${hn}</span>${m.v?`<span class="soft">${esc(m.v)}</span>`:''}${up?`<span class="soft${hot?' hot':''}">${tx}</span>${m.note&&!over?`<span class="soft">${esc(m.note)}</span>`:''}`:''}${G?.length?`<span class="mg">${up?'나가는 회원':'나간 회원'} ${G.length}명: ${G.map(i=>esc(M[i].n)).join(', ')}</span>`:''}</span>${G&&up?`<span class="ab">${a}<button data-a="mgo" data-v="${esc(m.id)}" class="${me?'on':''}" aria-pressed="${me}" aria-label="${esc(m.t)} ${me?'나가요, 누르면 표시를 지워요':'나갈래요'}">${me?'나가요':'나갈래요'}</button></span>`:a}</div>`};
/* 홈에는 내가 나가기로 한 대회가 일주일 안으로 다가왔을 때만 한 줄로 알려 준다 */
const goSoon=()=>{const t=day(),L=goMine().filter(m=>(Date.parse(m.d)-Date.parse(t))/864e5<=7);if(!L.length)return'';const m=L[0],n=goL(m.id).length-1;
  return`<button class="card line gos" data-a="meets" data-v="my"><span><b class="ct">나갈 대회 ${dday(m.d)}</b><span class="soft">${md(m.d)} (${mWd(m.d)}) ${esc(m.t)}${L.length>1?` 외 ${L.length-1}개`:''}</span><span class="soft">${n>0?`같이 나가는 회원 ${n}명`:'아직 같이 나가는 회원이 없어요'}</span></span><span class="go2">보기</span></button>`};
/* 시각이 있으면 그 시각까지, 날짜만 있으면 그날까지 다음 접수로 본다 */
const mNext=()=>{const t=day(),now=nowS();return meets().filter(m=>m.d>=t).flatMap(m=>[['선접수',m.pre],['접수',m.open]].filter(x=>x[1]&&(x[1].length>10?x[1]>now:x[1]>=t)).map(([k,s])=>({m,k,s}))).sort((x,y)=>x.s.localeCompare(y.s))[0]};
/* 홈에는 접수가 시작되는 날에만 올린다. 접수 기간 내내 올리면 홈이 대회 카드로 찬다 */
const meetHot=()=>gst()?'':meets().filter(m=>m.d>=day()&&mSt(m)[2]).map(mLi).join('');
const meetEntry=()=>{const t=day(),U=meets().filter(m=>m.d>=t).sort((x,y)=>x.d.localeCompare(y.d)),q=mNext();return gst()||!U.length?'':`<h2>대회 일정</h2><button class="card line" data-a="meets"><span><b class="ct">앞으로 열릴 대회 ${U.length}개</b><span class="soft">다음 대회 ${md(U[0].d)} ${esc(U[0].t)}</span>${q?`<span class="soft">다음 접수 ${mAt(q.s)} ${esc(q.m.t)}${q.k==='선접수'?' 선접수':''}</span>`:''}${(n=>n?`<span class="soft">내가 나갈 대회 ${n}개</span>`:'')(goMine().length)}</span><span class="go2">보기</span></button>`};
const evLi=e=>{const[c,t]=cnt(e),w=t&&c===t?persons(e)[0]:null;return`<button class="card line" data-a="open" data-v="${esc(e.id)}"><span><b class="ct">${esc(e.title||e.kind)}</b><span class="soft">${esc(md(e.date))} ${esc(e.time||'')}${e.place?' · '+esc(e.place):''}</span><span class="soft">${w?'1등 '+esc(w.n):t&&c?`점수 ${t}칸 중 ${c}칸 입력`:`참석 ${yes(e).length+gs(e).length}명`}</span></span>${over(e)?`<span class="ends"><span class="chip">${esc(e.kind)}</span>${END}</span>`:`<span class="n">${dday(e.date)}</span>`}</button>`};
const kinds=()=>op()?['정기전','벙']:['벙'];
function vList(){const n=next(),p=past();return`${op()?'<h2 style="margin-top:4px">새 일정 만들기</h2>':''}<div class="seg mk" ${op()?'':'style="margin-top:4px"'}>${kinds().map(k=>`<button data-a="evnew" data-v="${k}">${op()?k:k+' 만들기'}</button>`).join('')}</div>${n.length?`<h2>다가오는 일정</h2>${n.map(evLi).join('')}`:`<p class="empty">다가오는 일정이 없어요. ${op()?'위에서 골라 만들 수 있어요.':'벙은 위에서 만들 수 있어요.'}</p>`}${meetEntry()}${p.length?`<h2>지난 일정</h2>${p.map(evLi).join('')}`:''}`}
const F={newsl:()=>bhead('업데이트 내용','닫기')+(L=>[...new Set(L.map(x=>x[0].slice(0,10)))].map(d=>`<h2 class="hd">${kday(d)}</h2><div class="card nwl">${newsL(L.filter(x=>x[0].startsWith(d)))}</div>`).join(''))(NEWS[1].filter(x=>!x[3]||x[3]())),...dgF,...bagF,...simM.F,
  ev:()=>`<h2>${S.f.id?'일정 고치기':op()?'새 일정':'새 벙'}</h2>${op()?seg('kind',kinds().map(k=>[k,k])):''}${!S.f.id&&recent(S.f.kind).length?`<h2>지난번처럼 채우기</h2><div class="rc">${recent(S.f.kind).map((x,i)=>{const on=S.f.place===x.place&&S.f.time===x.time;return btn('evp',i,`<b>${esc(x.place)}</b><span>${esc(x.time)}${x.fee?', 참가비 '+won(x.fee):''}</span>`,on)}).join('')}</div>`:''}<div class="two" style="margin-top:12px">${inp('title','이름',`maxlength="30" placeholder="${S.f.kind==='정기전'?'1월 정기전':'주말 벙'}"`)}${inp('place','장소','maxlength="30" placeholder="볼링장 이름"')}${inp('date','날짜','type="date" required')}${tmI('시간')}${tmB()}</div><div style="margin-top:12px">${inp('memo','안내할 말','maxlength="200" placeholder="뒤풀이 여부, 준비물"')}</div>${S.f.kind==='정기전'?`<div style="margin-top:12px">${stp('fee','참가비 (원)',1000,0,9e6)}</div><p class="soft" style="margin:8px 0 0">${acct().no?'참석자로 넣은 회원에게 이 금액을 토스로 보내 달라고 알려요. 비우면 송금은 묻지 않아요.':'송금 화면을 열려면 회비 화면에서 입금 계좌를 먼저 적어 주세요.'}</p>`:''}${S.f.id?'':`<p class="soft" style="margin:12px 0 0">${S.f.kind==='벙'?'벙은 회원끼리 여는 번개 모임이에요. 만든 사람이 참석자를 넣고 점수판을 열어요. ':''}게임 수와 팀은 점수판을 열 때 정해요.</p>`}${save('evsave',S.f.id?'일정 저장':S.f.kind+' 만들기')}${S.f.id?'<p style="margin-top:24px"><button class="bad" data-a="evdel" style="width:100%">이 일정 지우기</button></p>':''}`,
  setup:()=>{const f=S.f,n=Object.keys(f.pick).length+f.guests.length,T=f.teams==='auto'?autoT(n):f.teams;return`<h2>팀과 레인</h2><label>볼링장에서 받은 레인<input id="f-lanes" data-f="lanes" value="${esc(f.lanes)}" maxlength="60" placeholder="예: 5, 6, 7, 8 또는 5-8" autocomplete="off"></label><p class="soft" style="margin:8px 0 0">게임마다 레인도 돌아가며 바뀌어요. 아직 모르면 비워 두세요.</p>
  <h2>팀 방식</h2>${seg('rot',[[1,'게임마다 새 팀'],[0,'하루 같은 팀']])}<h2>팀 수</h2>${seg('teams',[['auto','자동'],[2,'2팀'],[3,'3팀'],[4,'4팀'],[5,'5팀'],[6,'6팀'],[0,'개인전']])}<p class="soft">${T?`지금은 ${n}명을 ${T}팀으로 나눠요. 티어가 고루 섞이고 팀 평균이 비슷해지게 짜요.`:'팀 없이 개인 점수로만 겨뤄요.'}</p>
  <h2>게임</h2><div class="card st2">${stp('games','게임 수',1,1,6,'게임')}${E[f.id].kind==='정기전'?'':stp('h','여자 핸디 (게임당)',1,0,60)}</div>
  ${f.board?`<h2>치는 사람 ${n}명</h2><div class="chips">${btn('all','',Object.keys(f.pick).length?'모두 빼기':'모두 넣기')}${mlist().map(m=>btn('pick',m.id,esc(m.n),f.pick[m.id])).join('')}${f.guests.map((g,i)=>btn('gdel',i,`게스트 ${esc(g.n)} 빼기`,1)).join('')}</div><h2>게스트 추가</h2><div class="two">${inp('gn','이름','maxlength="12"')}${inp('ga','에버',NUM)}</div><button data-a="gadd" class="wide">게스트 넣기</button>${save('start',E[f.id].players?'점수판 고치기':'팀 정하고 점수판 열기')}`:save('psave','저장하고 팀 보기')}`},
  att:()=>{const f=S.f,e=E[f.id],n=Object.keys(f.pick).filter(i=>M[i]).length;return`<h2>참석자 고르기</h2><p class="soft" style="margin:0 0 4px">${e.kind==='정기전'?'소모임에서 참석을 누른 회원을':'함께 치기로 한 회원을'} 골라 주세요. 고른 회원에게 ${feeOf(e)?'팀과 참가비가':'팀이'} 보여요.</p><h2>참석자 ${n}명</h2><div class="chips">${btn('all','',n?'모두 빼기':'모두 넣기')}${mlist().map(m=>btn('pick',m.id,esc(m.n),f.pick[m.id])).join('')}</div><p class="soft" style="margin:12px 0 0">게스트는 일정의 참석 화면에서 초대 링크로 넣어요.</p>${save('attsave','참석자 저장')}`},
  bill:()=>{const f=S.f,n=Object.keys(f.pick).length;return`<h2>걷을 돈 만들기</h2><div class="two">${inp('t','이름','maxlength="30" placeholder="1월 회비"')}${inp('due','언제까지','type="date"')}</div><h2>금액</h2>${seg('mode',[['each','1인 금액'],['sum','총액 나누기']])}<div style="margin-top:12px">${stp('amt',f.mode==='each'?'한 사람이 낼 돈 (원)':'총액 (원)',1000,0,9e7)}</div>${f.mode==='sum'&&n?`<p class="soft" id="per" style="margin-top:8px"></p>`:''}
  <h2>낼 사람 ${n}명</h2><div class="chips">${btn('all','',n?'모두 빼기':'모두 넣기')}${next().concat(past().slice(0,2)).filter(e=>yes(e).length).slice(0,4).map(e=>btn('from',e.id,`${esc(e.title||e.kind)} 참석자`)).join('')}</div><div class="chips" style="margin-top:8px">${mlist().map(m=>btn('pick',m.id,esc(m.n),f.pick[m.id])).join('')}</div>${save('bsave','만들기')}`},
  mem:()=>`<h2>${S.f.id?'회원 고치기':'회원 추가'}</h2><div class="two">${inp('n','이름','maxlength="12"')}${inp('a','처음 에버',NUM)}${inp('h','개인 핸디',NUM+' placeholder="비우면 없음"')}</div>${S.f.id?`<h2>연락처</h2><div class="two">${INFO()}</div>`:''}<h2>성별과 권한</h2><div class="seg tg">${btn('tog','w',S.f.w?'여자':'남자',S.f.w)}${btn('tog','op',S.f.op?'운영진':'일반 회원',S.f.op)}</div>${save('msave','회원 정보 저장')}${S.f.id&&M[S.f.id]?.face&&X.ready()?`<button data-a="fdel" data-v="${esc(S.f.id)}" class="wide">프로필 사진 지우기</button>`:''}${LIVE&&S.f.id&&M[S.f.id]?.on&&S.f.id!==S.me?`<button data-a="mreset" data-v="${esc(S.f.id)}" class="wide">비밀번호 잊은 회원 다시 가입시키기</button>`:''}${S.f.id?'<p style="margin-top:24px"><button class="bad" data-a="mdel" style="width:100%">회원 지우기</button></p>':''}`,
  info:()=>`<h2>내 정보</h2>${X.ready()?`<div class="card man fc">${ava(S.me,nm(S.me),avg(S.me))}<span><b class="ct">프로필 사진</b><span class="soft">원하는 사람만 넣어요. 회원만 볼 수 있어요.</span></span></div><div class="yn" style="margin:0 0 16px">${M[S.me].face?'<button data-a="fdel">사진 지우기</button>':''}<button data-a="fadd" class="key">${M[S.me].face?'사진 바꾸기':'사진 고르기'}</button></div>`:''}<p class="soft" style="margin-bottom:12px">전화번호와 생년월일은 운영진과 본인만 볼 수 있어요. 이름을 바꾸거나 탈퇴하려면 운영진에게 말해 주세요.</p><div class="two">${INFO()}</div><h2>생일 축하</h2><p class="soft" style="margin-bottom:12px">생일 날 아침에 회원들 폰과 홈에 누구 생일인지 알려요. 태어난 해와 나이는 보이지 않아요.</p><div class="seg">${btn('qt','','알리기',!S.f.quiet)}${btn('qt','1','알리지 않기',!!S.f.quiet)}</div>${save('isave','내 정보 저장')}`,
  list:()=>{const L=mlist().map(m=>({...m,i:D.info[m.id]})),k=L.filter(m=>!m.i?.phone||!m.i?.birth).length;return`<h2 class="hd"><span>회원 명단 ${L.length}명</span><button class="lk" data-a="madd">회원 추가</button></h2><p class="soft">연락처는 운영진만 볼 수 있어요. 나이는 생일이 지나면 저절로 바뀌어요.${k?` 아직 안 적은 사람이 ${k}명 있어요.`:''}</p><div class="list" style="margin-top:12px">${L.map(m=>`<div class="man">${pb({...m,a:avg(m.id)})}<span><b>${esc(m.n)}</b><span class="soft">${avg(m.id)?`${tname(avg(m.id))} ${one(avg(m.id))}`:'에버 없음'}${m.op?', 운영진':''}${LIVE&&!m.on?', 아직 가입 전':''}</span><span class="soft">${born(m.i)||'생년월일 없음'}</span><span class="soft">${tel(m.i?.phone)||'전화번호 없음'}</span></span><span class="ab">${m.i?.phone?`<a class="go2" href="tel:${esc(m.i.phone)}">전화</a>`:''}<button data-a="medit" data-v="${esc(m.id)}">고치기</button></span></div>`).join('')}</div><button class="go wide" data-a="lcopy" style="margin-top:16px">명단 복사</button><textarea id="out" readonly hidden rows="6" aria-label="복사할 명단"></textarea><button data-a="cancel" class="wide">닫기</button>`},
  meets:()=>{const t=day(),h=S.f.h,Mi=goMine(),my=!!S.f.my&&Mi.length>0,L=meets().filter(m=>(!h||m.h===h)&&(!my||goMe(m.id))).sort((x,y)=>x.d.localeCompare(y.d)),U=L.filter(m=>m.d>=t),Old=my?[]:L.filter(m=>m.d<t).reverse(),G={},off=!!D.info[S.me]?.nomeet;for(const m of U)(G[m.d.slice(0,7)]||(G[m.d.slice(0,7)]=[])).push(m);
    return`<h2 class="hd"><span>대회 일정</span></h2><p class="soft">주최 측이 발표한 일정을 옮겼어요 (${kday(MEETS_AT).replace(/ \(.\)$/,'')}에 확인). 날짜와 볼링장은 바뀔 수 있어요.${mDb()?' 접수 날짜와 시간은 주최 측 홈페이지에 올라오면 저절로 채워져요 (로드필드와 MK는 확인한 날까지 발표된 것만 있어요).':''} 신청을 누르면 주최 측이나 볼링장의 신청 페이지가 열리고, 신청은 거기서 해요.${goOn()?' 나갈래요를 누르면 같이 나가는 회원끼리 서로 보이고, 전날 저녁에 폰 알림으로 한 번 알려 드려요. 신청이 되는 것은 아니에요.':''}</p>${store.mute?`<div class="card man mm" style="margin-top:12px"><span><b class="ct">접수 시작 알림</b><span class="soft">${off?'지금은 꺼져 있어요':P.sup&&!P.on?'이 폰은 폰 알림이 꺼져 있어요. 메뉴에서 켜면 받을 수 있어요':'접수가 시작될 즈음 폰으로 한 번 알려 드려요'}</span></span><button data-a="mmute" data-v="${off?'':1}" class="${off?'go2':''}">${off?'켜기':'끄기'}</button></div>`:''}${Mi.length?`<div class="card man mgc"><span><b class="ct">내가 나갈 대회 ${Mi.length}개</b><span class="soft">다음은 ${md(Mi[0].d)} (${mWd(Mi[0].d)}) ${esc(Mi[0].t)}</span></span><button data-a="set" data-k="my" data-v="${my?0:1}" class="${my?'on':''}" aria-pressed="${my}">${my?'전체 보기':'모아 보기'}</button></div>`:''}<div class="seg k-h" style="margin-top:12px">${[['','전체'],...Object.entries(HOSTS).map(([k,v])=>[k,v[0]])].map(([v,n])=>btn('set',v,n,h===v,'data-k="h"')).join('')}</div>${Object.entries(G).map(([k,v])=>`<h2>${mname(k)}</h2>${v.map(mLi).join('')}`).join('')||`<p class="empty">${my?'이 주최의 대회 중에는 나가기로 한 대회가 없어요.':'앞으로 열릴 대회가 없어요.'}</p>`}${Old.length?`<h2>지난 대회</h2>${Old.map(mLi).join('')}`:''}<button data-a="cancel" class="wide">닫기</button>`},
  idea:()=>`${op()?`<div id="ideas">${ideaL()}</div>`:''}<h2>의견 보내기</h2><label>불편한 점이나 바라는 점<textarea id="f-t" data-f="t" maxlength="300" rows="4" placeholder="어느 화면에서 어떤 점이 불편했는지 적어 주세요">${esc(S.f.t)}</textarea></label><p class="soft" style="margin:8px 0 0">운영진만 볼 수 있어요.</p>${save('isend','보내기')}${op()?'':`<div id="ideas">${ideaL()}</div>`}`,
  ledger:()=>{const L=lgL(),T=lgSum(L),G={};for(const x of L)(G[x.d.slice(0,7)]??=[]).push(x);const K=Object.keys(G);
    return`<h2 class="hd"><span>장부</span><span class="soft">운영진만 봐요</span></h2><div class="card"><span class="soft">남은 돈</span><p class="big" id="lgb">${won(T.in-T.out)}</p><span class="soft">들어온 돈 ${won(T.in)}, 나간 돈 ${won(T.out)}</span></div><div class="two"><button class="go" data-a="lgnew" data-v="out">나간 돈 적기</button><button data-a="lgnew" data-v="in">들어온 돈 적기</button></div>
    ${K.length?K.slice(0,S.f.all?K.length:6).map(m=>{const s=lgSum(G[m]);return`<h2 class="hd"><span>${ym(m)}</span><span class="soft">+${won(s.in)} / -${won(s.out)}</span></h2><div class="list ldg">${G[m].map(x=>`<button class="man" data-a="lgedit" data-v="${esc(x.id)}" aria-label="${esc(x.t)} ${x.src?'보기':'고치기'}"><span><b class="raw">${esc(x.t)}${x.src?' <i class="tag">자동</i>':''}</b><span class="soft">${md(x.d)}${x.src?` · 입금 확인 ${lgN(x)}명`:M[x.by]?' · '+esc(M[x.by].n):''}</span></span><span class="n l${x.io}">${x.io==='in'?'+':'-'}${won(x.amt)}</span></button>`).join('')}</div>${lgHint(G[m])}`}).join('')+(K.length>6?`<button class="wide" data-a="tog" data-v="all">${S.f.all?'최근 여섯 달만 보기':`${K.length}달 모두 보기`}</button>`:'')+`<button class="wide" data-a="lgcopy">${ym(K[0]).replace(/^\d+년 /,'')} 정산 글 복사</button><textarea id="out" readonly hidden rows="6" aria-label="복사할 글"></textarea>`:'<p class="empty">아직 적은 것이 없어요. 지금 통장에 있는 돈을 들어온 돈으로 한 줄 적고 시작하면 남은 돈이 맞아요.</p>'}
    <p class="soft" style="margin-top:16px">회원에게는 안 보여요. 입금 확인을 누른 회비와 참가비는 저절로 적히고, 확인을 취소하면 빠져요. 직접 적은 줄은 누르면 고치거나 지울 수 있어요.</p><button data-a="cancel" class="wide">닫기</button>`},
  lgr:()=>{const f=S.f,Q=f.io==='in'?['이월금','후원','회비','참가비']:['레인비','시상 상품','간식','용품'];return`<h2>${f.ed?'장부 고치기':'장부에 적기'}</h2>${seg('io',[['out','나간 돈'],['in','들어온 돈']])}<div class="chips">${Q.map(x=>btn('lgt',x,x,f.t===x)).join('')}</div>${f.io==='in'&&!f.ed?'<p class="soft" id="lgn" style="margin-top:8px">입금 확인을 누른 회비와 참가비는 저절로 적혀요. 여기에는 그 밖에 들어온 돈만 적어 주세요.</p>':''}<div class="two" style="margin-top:12px">${inp('t','무슨 돈인지','maxlength="40" placeholder="'+(f.io==='in'?'1월 회비':'정기전 레인비')+'"')}${inp('d','날짜','type="date" min="2020-01-01" max="2099-12-31"')}</div>${stp('amt','금액 (원)',1000,0,1e8)}${save('lgsave',S.f.ed?'장부 저장':'장부에 적기')}${f.ed?`<button class="bad wide" data-a="lgdel" data-v="${esc(f.nid)}">이 줄 지우기</button>`:''}`},
  lga:()=>{const x=D.ledger?.[S.f.nid],W=Object.entries(x?.who||{}),one=new Set(W.map(w=>w[1])).size<2;
    return`<h2>저절로 적힌 줄</h2>${x?`<div class="card ldg"><div class="row"><b class="ct raw">${esc(x.t)}</b><span class="n lin">+${won(x.amt)}</span></div><p class="soft" style="margin-top:4px">${md(x.d)}에 입금 확인한 ${W.length}명</p><p id="lgw" style="margin-top:8px">${W.map(([i,a])=>esc(M[i]?.n||'나간 회원')+(one?'':' '+won(a))).join(', ')}</p></div><p class="soft">입금 확인을 누르면 여기에 더해지고, 확인을 취소하면 그 사람 몫이 빠져요. 그래서 금액은 여기서 고치지 않아요.</p><button class="bad wide" data-a="lgdel" data-v="${esc(S.f.nid)}">이 줄 지우기</button><p class="soft" style="margin-top:8px">지워도 입금 확인은 그대로예요. 직접 적은 줄과 같은 돈일 때 지워 주세요.</p>`:'<p class="empty">입금 확인이 취소되어 이 줄은 없어졌어요.</p>'}<button data-a="cancel" class="wide">닫기</button>`},
  acct:()=>`<h2>입금 계좌</h2><div class="two">${inp('bank','은행','maxlength="20"')}${inp('who','예금주','maxlength="20"')}</div><div style="margin-top:12px">${inp('no','계좌번호','maxlength="30" inputmode="numeric" data-raw="1"')}</div>${save('acsave','계좌 저장')}`,
  note:()=>`<h2>공지</h2><label>회원 모두의 홈에 보여요<textarea id="f-notice" data-f="notice" maxlength="300" rows="4">${esc(S.f.notice)}</textarea></label>${save('nsave','공지 올리기')}`,
  card:()=>{const e=E[S.eid],f=S.f,c=e.card.deck[f.t][f.i],k=C[c.c];return`<h2>${esc(c.c)} 카드 쓰기</h2><p>${k[1]}</p><h2>몇 번째 게임</h2>${seg('g',Array.from({length:e.games},(_,i)=>[i,i+1+'게임']))}<h2>프레임</h2>${seg('fr',[[3,'3프레임'],[6,'6프레임'],[10,'10프레임']])}${k[0]==='a'?`<div style="margin-top:16px">${sel('to','누구에게',[['','고르기'],...pl(e).filter(p=>p.team!==f.t).map(p=>[p.id,`${TN(p.team)} ${p.n}`])])}</div>`:''}${save('cuse','진행자에게 몰래 제출')}`},
  side:()=>{const e=E[S.eid],f=S.f,pin=f.m==='pin',ent=f.m==='fee'||f.m==='br',br=f.m==='br',bung=e.kind==='벙',amts=ent?[[1000,'1,000'],[2000,'2,000'],...(bung?[[3000,'3,000'],[5000,'5,000']]:[])]:pin?[1,2,3,4,5].map(n=>[n*100,n+'백']):[1,2,3,4,5].map(n=>[n*1000,n+'바리']);return`<h2 class="hd"><span>내기 방법</span>${howB(f.m+'|'+(+f.g>=0?'one':f.g),'설명 보기','lk')}</h2>${seg('m',bung?[['pot','바리'],['pin','핀 내기'],['br','토너먼트']]:[['fee','개인 사이드'],['br','토너먼트']])}<p class="soft">${br?'번호를 뽑아 둘씩 겨루고, 이긴 사람만 다음 게임으로 올라가요. 한 라운드에 한 게임이에요.':ent?'참가비를 현금으로 모아서 참가 인원에 따라 1등에서 3등까지 1,000원 단위로 나눠요. 남는 돈은 1등이 받아요.':pin?'두 사람씩 핀 차이만큼 진 사람이 이긴 사람에게 줘요.':'한 사람씩 같은 돈을 걸고 등수대로 나눠 받아요. 1바리는 1,000원이에요.'}</p>
    <h2>${ent?'참가비 (원)':pin?'1핀에 얼마':'한 사람이 거는 돈'}</h2><div class="seg five">${amts.map(([v,t])=>btn('set',v,t,+f.amt===v,'data-k="amt"')).join('')}</div>${stp('amt',ent?'다른 금액 (원)':pin?'1핀 금액 (원)':'한 사람 금액 (원)',pin?100:1000,0,pin?10000:9e6)}
    <h2>${br?'몇 게임부터 시작할까요':'어느 점수로'}</h2>${br?seg('g',Array.from({length:e.games},(_,i)=>[i,i+1+'게임'])):`<div class="seg k-w">${btn('sway','all','총핀',f.g==='all')}${pin?'':btn('sway','each','게임당',f.g==='each')}${btn('sway','one','한 게임만',+f.g>=0)}</div>${+f.g>=0?seg('g',Array.from({length:e.games},(_,i)=>[i,i+1+'게임'])):''}<p class="soft">${f.g==='all'?`${e.games}게임을 모두 더한 점수로 등수를 정해요.`:f.g==='each'?`${e.games}게임을 하나씩 따로 겨루고, 상금도 게임마다 따로 나눠요. 위 금액은 한 게임 몫이에요.`:'고른 게임 하나의 점수로 등수를 정해요.'}</p>`}
    <h2>핸디</h2>${seg('hc',[['n','없이'],...(pl(e).some(p=>+p.h)?[['b','기본 핸디']]:[]),['t','티어 핸디']])}<p class="soft">${f.hc==='t'?`참가한 사람 가운데 가장 높은 티어가 0점이고, 나머지는 아래 표의 차이만큼 받아요. ${gapEx()} 여자는 같은 티어의 남자와 겨룰 때만 ${th0()[9]}점을 더 받아요.`:f.hc==='b'?'팀전 점수판에 적힌 핸디를 그대로 써요.':'친 점수 그대로 비교해요.'}</p>${f.hc==='t'?`<div class="card thc">${th0().slice(0,9).map((v,i)=>`<span><i class="tn" style="--t:${TIER[i][2]}">${TIER[i][1]}</i><b>${v}</b></span>`).join('')}</div>${op()?'<button data-a="thc" class="wide">티어 핸디 표 고치기</button>':''}`:''}
    ${ent?`<h2>상금 나누기</h2>${seg('d',[['auto','인원에 맞게'],['w1','1등만'],['w2','2등까지'],...(br?[]:[['w3','3등까지']])])}<p class="soft">${br?'인원에 맞게를 고르면 4명까지는 1등만, 5명부터는 2등까지 받아요.':'인원에 맞게를 고르면 4명까지는 1등만, 7명까지는 2등까지, 8명부터는 3등까지 받아요.'}</p>`:pin?'':`<h2>나누는 방법</h2><div class="stack">${Object.entries(DIV).map(([k,v])=>btn('set',k,k==='w1'?'1몰 (1등이 모두)':v[0],f.d===k,'data-k="d"')).join('')}</div>${f.d==='cu'?`<div class="tri">${inp('a1','1등 (원)',MON)}${inp('a2','2등 (원)',MON)}${inp('a3','3등 (원)',MON)}</div>`:''}`}
    <h2>참가자</h2>${ent?'<p class="soft" style="margin:0 0 12px">참가비를 이미 받은 사람만 골라 주세요. 만들고 나면 회원이 직접 참여를 누를 수 있어요.</p>':''}<div class="chips">${pl(e).map(p=>btn('pick',p.id,esc(p.n),f.pick[p.id])).join('')}</div><p class="soft" id="per" style="margin-top:12px" role="status"></p>
    <div style="margin-top:12px">${inp('n','이름 (비우면 저절로 지어요)','maxlength="20"')}</div>${save('ssave','만들기')}`},
  tho:()=>{const e=E[S.eid],L=lineup(e,S.eid),f=S.f,g=L.rot?+f.g:0,G=gaps(e,L,g);return`<h2>팀 핸디</h2><p class="soft">게임마다 팀 점수에 더하는 점수예요. ${L.rot?'게임마다 팀이 달라서 게임별로 따로 넣어요.':'모든 게임에 똑같이 더해요.'}</p>${L.rot?`<div style="margin-top:12px">${seg('g',Array.from({length:L.G},(_,i)=>[i,i+1+'게임']))}</div>`:''}<div class="card st2" style="margin-top:12px">${G.map(x=>stp(`t${g}_${x.t}`,`${TN(x.t)} 평균 ${Math.round(x.av)}`,5,0,200)).join('')}</div>${G.some(x=>x.need)?`<p class="soft">차이를 메우려면 ${G.filter(x=>x.need).map(x=>`${TN(x.t)} ${x.need}점`).join(', ')}이 알맞아요.</p><button class="wide" data-a="thfill">${L.rot?'모든 게임을 ':''}추천 점수로 채우기</button>`:'<p class="soft">팀 평균이 비슷해서 핸디가 없어도 돼요.</p>'}${save('thosave','핸디 저장')}`},
  tiers:()=>`<h2>티어는 에버 몇 점부터예요?</h2><p>${tierHow()}</p><button data-a="cancel" class="wide">닫기</button>`,
  thc:()=>`<h2>티어 핸디 표</h2><p class="soft">함께 겨루는 가장 높은 티어가 0점이고, 나머지는 이 표의 차이만큼 한 게임마다 받아요. 새로 만드는 사이드와 토너먼트부터 적용되고, 이미 만든 것은 그대로예요.</p><div class="card st2" style="margin-top:12px">${TIER.map((t,i)=>stp('h'+i,t[1],5,0,100)).reverse().join('')}</div><h2>여자 핸디</h2><div class="card st2">${stp('h9','같은 티어 남자와 겨룰 때',1,0,50)}</div><button class="wide" data-a="thdef">처음 표로 되돌리기</button>${save('thsave','핸디 표 저장')}`,
  play:()=>fPlay(),frame:()=>fFrame(),flog:()=>fLog(),lane:()=>fLane(),
  cust:()=>`<h2>미니게임 만들기</h2>${inp('n','게임 이름','maxlength="20" placeholder="스페어 콘테스트"')}<div style="margin-top:12px">${inp('rule','규칙','maxlength="200"')}</div>${save('xsave','만들기')}`
};
/* 그날 에버보다 잘 친 사람: 그 일정 전까지의 에버(기록이 없으면 가입 때 적은 에버)와 그날 평균을 견준다. 게스트는 뺀다 */
const beat=e=>{const o={};for(const x of Object.values(E)){if(!x.players||!inEv(x)||!(x.date<e.date))continue;for(const p of pl(x)){if(p.guest)continue;const c=calc(x,p);if(c.c){const q=o[p.id]??=[0,0];q[0]+=c.raw;q[1]+=c.c}}}
  return rank(pl(e).filter(p=>!p.guest&&M[p.id]).map(p=>{const c=calc(e,p),was=o[p.id]?o[p.id][0]/o[p.id][1]:+M[p.id].a||0,now=c.c?c.raw/c.c:0;return{id:p.id,n:p.n,was,now,up:c.c&&was?(Math.round(now*10)-Math.round(was*10))/10:0}}).filter(x=>x.up>0),'up').slice(0,3)};
const beatBox=e=>{const L=beat(e);return L.length?`<h2 class="hd"><span>에버보다 잘 친 사람</span><span class="soft">그 전 에버와 비교</span></h2><div class="list bt">${L.map(x=>`<div class="man">${ava(x.id,x.n,avg(x.id))}<span><b>${esc(x.n)}</b><span class="soft">에버 ${one(x.was)}, 이날 평균 ${one(x.now)}</span></span><span class="n">+${one(x.up)}</span></div>`).join('')}</div>`:''};
const roster=e=>e.players?pl(e).map(p=>p.n):yes(e).map(nm).concat(gs(e).map(g=>g.n));
const tline=(e,t)=>`<div class="li ${t.r===1&&t.t?'first':''}"><span class="n r">${t.r}등</span><span><b>${TN(t.team)}</b><span class="soft">${pl(e).filter(p=>p.team===t.team).map(p=>esc(p.n)).join(', ')}${t.same?'':', 1인 평균'}${t.th?`, 팀 핸디 +${t.th}`:''}${t.b?`, 팀퍼펙트 +${t.b}`:''}</span></span><span class="n">${t.t}</span></div>`;
const det=x=>x.h?`${x.raw} + 핸디 ${x.h}`:'핸디 없음';
const need=e=>`<div class="card"><b class="ct">아직 점수판이 없어요</b><span class="soft">${host(e)?'점수판을 열면 점수와 사이드를 적을 수 있어요.':`${e.kind==='벙'?'벙을 만든 사람이나 운영진이':'운영진이'} 점수판을 열면 여기에 나와요.`}</span>${host(e)?'<button data-a="setup" class="go wide">점수판 열기</button>':''}</div>`;
const gseg=(e,n,W=[])=>`<div class="seg">${Array.from({length:n},(_,g)=>btn('g',g,`${g+1}게임${W[g]?'<i class="nb" aria-label="팀 차이 큼">!</i>':''}`,(S.g||0)===g)).join('')}</div>`;
const gapW=(e,L)=>host(e)&&L.T&&e.date>=day()?Array.from({length:L.rot?L.G:1},(_,g)=>gaps(e,L,g).some(x=>x.bad)):[];
function gapCard(e,L,g){ // 팀 차이가 크면 운영진에게 빨간 경고
  if(!gapW(e,L)[L.rot?g:0])return'';const B=gaps(e,L,g).filter(x=>x.bad);
  return`<div class="card red" role="alert"><b class="ct">${B.map(x=>TN(x.t)).join(', ')}에 핸디가 필요합니다</b>${B.map(x=>`<span class="soft">${TN(x.t)}은 ${TN(x.top.t)}보다 1인 평균 에버가 ${one(x.top.av-x.av)}점 낮아요. ${x.th?`지금 핸디 ${x.th}점으로는 모자라요. `:''}게임마다 ${x.need}점쯤 더하면 비슷해져요.</span>`).join('')}${L.fix?`<button class="wide" data-a="tho" data-v="${g}">팀 핸디 넣기</button>`:'<span class="soft">점수판을 열면 팀 핸디를 넣을 수 있어요.</span>'}</div>`}
const thChip=(e,g,t)=>thOf(e,g,t)?`<span class="chip">핸디 +${thOf(e,g,t)}</span>`:'';
/* 카톡에 붙일 팀 배정 글. 게임마다 팀이 바뀌는 날은 게임마다, 하루 같은 팀이면 팀마다 한 줄과 레인 */
const teamText=e=>{const L=lineup(e,S.eid);if(!L.T)return'';const any=L.p.lanes.length,who=(t,g)=>L.P.filter(p=>L.at(p,g)===t).sort((a,b)=>b.a-a.a).map(p=>p.n).join(', '),T=Array.from({length:L.T},(_,t)=>t),G=Array.from({length:L.G},(_,g)=>g);
  const b=L.rot?G.map(g=>`${g+1}게임\n`+T.map(t=>`${TN(t)}${any?` (${lanes(L.p,L.T,t,g)}번 레인)`:''}: ${who(t,g)}`).join('\n')).join('\n\n'):T.map(t=>`${TN(t)}: ${who(t,0)}`+(any?`\n레인 ${G.map(g=>`${g+1}게임 ${lanes(L.p,L.T,t,g)}번`).join(', ')}`:'')).join(any?'\n\n':'\n');
  return`${e.title||e.kind} 팀 배정\n${when0(e)}\n\n${b}${L.fix?'':'\n\n참석이 바뀌면 팀도 바뀔 수 있어요.'}`};
function vTeams(e){if(gst()&&!e.players)return'<h2>팀 배정</h2><p class="soft">운영진이 점수판을 열면 팀과 레인이 여기에 나와요.</p>';const L=lineup(e,S.eid);if(!L.T)return'';const g=Math.min(S.g||0,L.G-1),any=L.p.lanes.length;
  const box=t=>{const m=L.P.filter(p=>L.at(p,g)===t).sort((a,b)=>b.a-a.a),av=m.reduce((s,p)=>s+(p.a||150)+(p.h||0),0)/(m.length||1);return`<div class="card tb2 ${m.some(p=>p.id===S.me)?'mine':''}"><div class="row"><b class="ct">${TN(t)}</b><span class="soft">평균 ${Math.round(av)}</span>${L.fix?thChip(e,g,t):''}${any?`<span class="chip">${lanes(L.p,L.T,t,g)}번 레인</span>`:''}</div><div class="mem">${m.map(p=>{const k=tier(p.a||0);return`<span style="--t:${k.c}">${p.guest?guestSvg():p.a?badgeSvg(k.i,k.d):'<svg class="bd"></svg>'}<b>${esc(p.n)}</b><i class="tn">${p.a?k.n:'에버 없음'}</i></span>`}).join('')}</div></div>`};
  return`<h2 class="hd"><span>${L.fix?'팀 배정':'지금 참석자로 짠 팀'}</span>${host(e)?`<button class="lk" data-a="${L.fix?'setup':'plan'}">${any?'팀과 레인 고치기':'레인 적기'}</button>`:''}</h2><p class="soft" style="margin:0 0 12px">${L.fix?'':'참석이 바뀌면 팀도 저절로 다시 짜요. '}${L.rot?'게임마다 팀이 바뀌어요.':'하루 같은 팀으로 쳐요.'}${any?'':' 레인은 운영진이 볼링장에서 받아 적으면 나와요.'}</p>${L.rot||any?gseg(e,L.G,L.rot?gapW(e,L):[]):''}${gapCard(e,L,g)}${Array.from({length:L.T},(_,t)=>box(t)).join('')}${L.fix&&host(e)?`<button class="wide" data-a="tho" data-v="${g}">팀 핸디 넣기</button>`:''}${host(e)&&e.date>=day()?'<button class="wide" data-a="tcopy">카톡에 보낼 팀 배정 글 복사</button><textarea id="out" rows="7" readonly hidden aria-label="복사할 팀 배정 글"></textarea>':''}`}
const W={
  join(e){const y=yes(e),up=e.date>=day(),v=e.rsvp?.[S.me]==='yes',ids=e.players?pl(e).filter(p=>!p.guest).map(p=>p.id):[],Gs=gs(e),df=e.players&&up&&(y.some(i=>!ids.includes(i))||ids.some(i=>e.rsvp?.[i]!=='yes')||Gs.some(g=>!e.players[g.id])||pl(e).some(p=>p.id[0]==='q'&&!e.guests?.[p.id])),n=y.length+Gs.length,reg=e.kind==='정기전',who=reg?'운영진':M[e.by]?nm(e.by)+'님':'만든 사람';
    const fold=(t,L)=>`<details class="card" ><summary><span>${t}</span><b>${L.length}명</b></summary><p>${L.map(esc).join(', ')||'없어요.'}</p></details>`;
    /* 정기전 참석은 소모임에서 받고 운영진이 넣는다. 벙은 회원이 여기서 참석하기를 누르고, 만든 사람과 운영진은 대신 넣거나 뺄 수 있다 */
    const sj=selfIn(e)?`<div class="card bj"><b class="ct">${v?CK+'참석하기로 했어요':'이날 올 수 있나요?'}</b><span class="soft">${v?e.players&&!e.players[S.me]?`점수판이 이미 열려 있어요. ${host(e)?'아래에서 참석자를 맞추면':esc(who)+'이 참석자를 맞추면'} 팀에 들어가요.`:'못 오게 되면 참석 취소를 눌러 주세요.':'참석하기를 누르면 참석자 명단에 바로 들어가요.'}</span><button data-a="bung" data-e="${esc(S.eid)}" class="wide ${v?'':'go'}">${v?'참석 취소':'참석하기'}</button></div>`:'';
    const top=gst()?`<div class="card"><b class="ct">게스트로 참석해요</b><span class="soft">${esc(nm(S.me))}님, ${e.players?'팀과 점수는 위의 탭에서 볼 수 있어요.':`팀은 ${reg?'운영진이':'벙을 만든 사람이'} 점수판을 열면 위의 점수 탭에 나와요.`} 바뀐 내용은 저절로 들어와요.${feeOf(e)?` 참가비 ${won(feeOf(e))}은 운영진에게 내 주세요.`:''}</span>${up?'<button class="wide" data-a="gleave">참석 취소</button>':''}</div>`
      :!up?'':host(e)?sj+(e.players?df?'':`<div class="card"><b class="ct">참석자 ${n}명으로 점수판을 열었어요</b><span class="soft">늦게 오거나 빠진 사람이 있으면 여기서 고쳐요.</span><button data-a="setup" class="wide">참석자와 팀 고치기</button></div>`
        :sj?`<div class="card"><b class="ct">${n>1?`참석자가 ${n}명 모였어요`:'참석을 기다리고 있어요'}</b><span class="soft">회원이 참석하기를 누르면 여기에 저절로 들어와요. 대신 넣거나 뺄 때는 참석자 고르기를 눌러 주세요.</span><button data-a="att" data-e="${esc(S.eid)}" class="wide">참석자 고르기</button></div>`
        :`<div class="card"><b class="ct">${y.length>1?`참석자 ${n}명을 넣었어요`:'참석자를 넣어 주세요'}</b><span class="soft">${y.length>1?`${reg?'소모임 참석이':'올 사람이'} 바뀌면 여기서 다시 골라 주세요.${feeOf(e)?' 새로 넣은 회원에게 참가비 알림이 가요.':''}`:`${reg?'소모임에서 참석을 누른 회원을':'함께 치기로 한 회원을'} 골라 넣으면 팀이 바로 짜여요.${feeOf(e)?' 참가비 알림도 그 회원에게 가요.':''}${v?' 일정을 만든 나는 참석자로 먼저 들어가 있어요. 안 치면 참석자 고르기에서 빼 주세요.':''}`}</span><button data-a="att" data-e="${esc(S.eid)}" class="wide ${y.length>1?'':'go'}">참석자 고르기</button></div>`)
      :sj?sj:!v&&feeOf(e)&&e.pay?.[S.me]?'':`<div class="card"><b class="ct">${v?CK+'참석 명단에 있어요':reg?'참석은 소모임에서 눌러 주세요':`${esc(who)}에게 참석을 알려 주세요`}</b><span class="soft">${v?`못 오게 되면 ${reg?'소모임에서 취소하고 ':''}${esc(who)}에게 알려 주세요.`:`${esc(who)}이 참석자로 넣으면 ${feeOf(e)?'팀과 참가비가':'팀이'} 여기에 나와요.`}</span></div>`;
    return`${top}${payCard(e,S.eid)}${e.memo?`<div class="card note">${esc(e.memo)}</div>`:''}
    ${payList(e,S.eid)}${host(e)&&df?`<div class="card warn"><b class="ct">점수판을 연 뒤에 참석자가 바뀌었어요</b><span class="soft">바뀐 참석자로 맞추면 이미 적은 점수는 그대로 남아요.</span><button data-a="setup" data-v="sync" class="wide">참석자 맞추러 가기</button></div>`:''}
    ${host(e)&&!e.players?`<button class="${e.date>day()?'wide key':'go'}" data-a="setup">${n?`참석자 ${n}명으로 점수판 열기`:'점수판 열기'}</button>`:''}
    ${e.kind==='정기전'?'':dayCard(e)}${vTeams(e)}<h2>참석자</h2>${fold(up?'오기로 한 사람':'온 사람',y.map(nm).concat(Gs.map(g=>g.n)))}${host(e)&&up?`<div class="card"><b class="ct">게스트 초대</b><span class="soft">링크를 받은 사람은 가입하지 않고 이 일정의 팀, 점수, 순위, 사이드만 봐요. 링크 없이 이름만 넣으려면 ${e.players?'참석자와 팀 고치기':'점수판 열기'}의 게스트 추가에 적어 주세요.</span>${Gs.map(g=>`<div class="row" style="padding:8px 0"><span><b>${esc(g.n)}</b> <span class="soft">${g.a?'에버 '+esc(g.a):'에버 없음'}${g.w?', 여자':''}</span></span><button data-a="gout" data-v="${esc(g.id)}">빼기</button></div>`).join('')}<button class="wide key" data-a="invite">초대 링크 보내기</button><button class="wide" data-a="reinvite">링크 새로 만들기</button><input id="glink" readonly hidden aria-label="초대 링크" style="margin-top:8px"></div>`:''}${up&&e.place?`<a class="wide abtn" href="https://map.naver.com/p/search/${esc(encodeURIComponent(e.place))}" target="_blank" rel="noopener">지도에서 볼링장 찾기</a>`:''}${toolOn()&&e.place&&(e.date!==day()||e.kind==='정기전')?`<button class="wide" data-a="lane" data-v="${esc(e.place)}">이 볼링장 라인 노트${lanesAt(e.place).length?` ${lanesAt(e.place).length}개`:''}</button>`:''}${gst()||!up?'':'<button data-a="view" data-v="names" class="wide">볼링장 제출 명단 보기</button>'}`},
  names(e){const L=roster(e);return`<h2>볼링장 제출 명단 ${L.length}명</h2><p class="soft">참석자로 넣은 사람으로 저절로 만들어져요. 점수판을 열면 게스트도 들어가요.</p>${L.map((n,i)=>`<div class="li"><span class="n r">${i+1}</span><b>${esc(n)}</b></div>`).join('')||'<p class="empty">아직 참석자가 없어요.</p>'}<p style="margin-top:24px"><button class="go" data-a="ncopy">명단 복사</button></p><textarea id="out" readonly hidden aria-label="복사할 명단"></textarea>`},
  score(e){
    if(!e.players)return need(e);const ro=host(e)?'':'readonly';
    const row=p=>`<div class="p"><div class="row"><span><b>${esc(p.n)}</b> <span class="soft">${p.h?'핸디 +'+esc(p.h):''}</span></span><span class="tx"><span class="n" id="t-${esc(p.id)}"></span><span class="sx" id="x-${esc(p.id)}"></span></span></div><div class="g" style="grid-template-columns:repeat(${e.games>4?3:e.games},minmax(0,1fr))">${Array.from({length:e.games},(_,g)=>`<div><label>${g+1}게임<input id="s-${esc(p.id)}-${g}" data-p="${esc(p.id)}" data-g="${g}" ${NUM} ${canS(e,p)?'':'readonly placeholder="–"'} enterkeyhint="next" value="${esc(p.s?.['g'+g]??'')}"></label>${acB(e,p,g)}</div>`).join('')}</div></div>`;
    return(ro?`<p class="soft" style="margin-top:16px">${scNote(e)}</p>`:'')+(e.teams?Array.from({length:e.teams},(_,t)=>`<h2 class="row"><span>${TN(t)}</span><span id="T-${t}"></span></h2>`+pl(e).filter(p=>p.team===t).map(row).join('')).join(''):pl(e).map(row).join(''))+(e.teams&&op()&&!e.card?mvBox(e):'')},
  result(e){if(!e.players)return need(e);imgWarm(e);if(isRot(e))return resRot(e);const[c,t]=cnt(e),P=persons(e),hi=Math.max(0,...P.flatMap(p=>p.v));
    return(c<t?`<p class="soft" style="margin-top:16px">아직 ${t-c}칸이 비어 있어서 중간 순위예요.</p>`:'')+(e.teams?`<h2>팀 순위</h2>${teams(e).map(t=>tline(e,t)).join('')}<h2>팀 점수표</h2>${boardV(e,Array.from({length:e.games},(_,g)=>g))}`:'')+`<h2>개인 순위</h2><div class="list">${P.map(x=>pline(e,x,`${e.teams?TN(x.team)+', ':''}${det(x)}`)).join('')}</div>${hi?`<h2>하이게임 ${hi}</h2><p>${P.filter(p=>p.v.includes(hi)).map(p=>esc(p.n)).join(', ')}</p>`:''}${beatBox(e)}<p style="margin-top:24px"><button class="go" data-a="rimg">결과 이미지로 공유하기</button></p><p class="soft" style="margin-top:8px">공유 창에서 카카오톡을 고르면 결과가 사진 한 장으로 가요.</p>`},
  mini(e){
    if(!e.players)return need(e);const k=e.card,mt=myTeam(e),hst=host(e),G=Array.from({length:e.games},(_,g)=>g),mark=(a,v,g,on)=>hst?btn(a,v,`${g+1}G`,on,'style="padding:0 8px"'):`<span class="${on?'tag':'soft'}">${g+1}G</span>`;let b=`${playBox(e)}<h2>올커버와 퍼펙트</h2><p class="soft">올커버는 오픈 프레임 없이 끝낸 게임이에요. ${hst?'달성한 게임을 눌러 주세요. ':''}300점을 적으면 퍼펙트는 저절로 기록돼요.</p>${pl(e).map(p=>`<div class="row" style="padding:4px 0;flex-wrap:wrap"><span style="flex:1"><b>${esc(p.n)}</b> ${calc(e,p).v.includes(300)?'<span class="tag">퍼펙트</span>':''}</span>${G.map(g=>mark('ac',`${p.id}|${g}`,g,e.ac?.[p.id]?.['g'+g])).join('')}</div>`).join('')}${e.teams?`<h2>팀퍼펙트</h2><p class="soft">1~9프레임은 매 프레임 팀에서 한 명 이상 스트라이크, 10프레임은 한 명이 3연속 스트라이크를 치면 성공이에요.</p>${Array.from({length:e.teams},(_,t)=>`<div class="row" style="padding:4px 0;flex-wrap:wrap"><b style="flex:1">${TN(t)} ${bonus(e,t)?`<span class="soft">+${bonus(e,t)}점</span>`:''}</b>${G.map(g=>mark('perf',`${t}-${g}`,g,e.tp?.[t]?.['g'+g]==='O')).join('')}</div>`).join('')}`:''}<h2 class="hd"><span>팀퍼펙트 카드전</span>${howB('card','설명 보기','lk')}</h2>`;
    if(!k)b+=isRot(e)?'<p class="soft">하루 같은 팀으로 치는 날에 할 수 있어요. 카드는 팀마다 나눠 갖기 때문이에요.</p>':e.teams>=2&&e.teams<=4?`<p>팀마다 카드 5장을 받아 상대를 공격하고 우리 팀을 지키는 게임이에요. 게임마다 팀퍼펙트에 성공하면 50점을 더해요.</p>${hst?'<p style="margin-top:12px"><button class="go" data-a="deal">카드 섞어서 나누기</button></p>':'<p class="soft">운영진이 카드를 나누면 시작해요.</p>'}`:'<p class="soft">2팀에서 4팀으로 나눈 날에 할 수 있어요.</p>';
    else{
      const where=c=>`${c.g+1}게임 ${c.fr}프레임${c.to?', '+esc(e.players[c.to]?.n):''}`;
      if(mt!=null)b+=`<h3>우리 팀 카드 (${TN(mt)})</h3><p class="soft">다른 팀에는 보이지 않아요.</p><div class="pc">${k.deck[mt].map((c,i)=>`<button class="${C[c.c][0]} ${c.st?'u':''}" data-a="${c.st==='in'?'cback':c.st?'none':'card'}" data-v="${i}"><span class="n">${esc(c.c)}</span><small>${c.st?`${where(c)}<br>${c.st==='in'?'제출함, 누르면 되돌려요':'썼어요'}`:C[c.c][1]}</small></button>`).join('')}</div>`;
      const all=k.deck.flatMap((d,t)=>d.map((c,i)=>({...c,t,i}))).filter(c=>c.st).sort((a,b)=>a.g-b.g||a.fr-b.fr||(C[b.c][0]>C[a.c][0]?1:-1));
      const li=c=>`<div class="li w"><span><b>${where({...c,to:''})} ${TN(c.t)} ${esc(c.c)}</b><span class="soft">${c.to?`${TN(e.players[c.to]?.team)} ${esc(e.players[c.to]?.n)}에게`:C[c.c][1]}</span></span>${c.st==='in'?`<button data-a="show" data-v="${c.t}-${c.i}">공개</button>`:'<span class="soft">공개됨</span>'}</div>`;
      if(hst){const w=all.filter(c=>c.st==='in');b+=`<h2>진행자 화면</h2><p class="soft">그 프레임이 시작될 때 공개를 눌러 주세요. 방어 카드를 먼저 처리해요.</p>${w.map(li).join('')||'<p class="empty">제출된 카드가 없어요.</p>'}`}
      const o=all.filter(c=>c.st==='out');if(o.length)b+=`<h2>공개된 카드</h2>${o.map(li).join('')}`;
      if(hst)b+=`<p style="margin-top:12px"><button data-a="redeal" style="width:100%">카드전 처음부터 다시 하기</button></p>`;
    }
    const X=Object.entries(e.minis||{}).filter(x=>!x[1].off);
    b+=`<h2>직접 만든 게임</h2>${X.map(([id,x])=>{const L=rank(pl(e).map(p=>({...p,v:+x.pt?.[p.id]||0})),'v');return`<div class="card"><div class="row"><h3>${esc(x.n)}</h3>${hst?`<button class="bad" data-a="xdel" data-v="${esc(id)}">지우기</button>`:''}</div><p class="soft">${esc(x.rule)}</p>${L.map(p=>`<div class="row" style="padding:4px 0"><span>${p.v?p.r+'등 ':''}${esc(p.n)}</span>${hst?`<span class="row"><button data-a="pt" data-v="${esc(id)}|${esc(p.id)}|-1" aria-label="${esc(p.n)} 1점 빼기">−</button><span class="n" style="min-width:28px;text-align:center">${p.v}</span><button data-a="pt" data-v="${esc(id)}|${esc(p.id)}|1" aria-label="${esc(p.n)} 1점 더하기">+</button></span>`:`<span class="n">${p.v}</span>`}</div>`).join('')}</div>`}).join('')||'<p class="soft">이름과 규칙을 적고 사람마다 점수를 올릴 수 있어요.</p>'}${hst?'<p style="margin-top:12px"><button data-a="xnew" style="width:100%">미니게임 추가</button></p>':''}`;
    return b},
  side(e){
    if(!e.players)return need(e);const L=Object.entries(e.sides||{}).filter(x=>!x[1].off),T=owe(e);
    const res=(s,r)=>r.L.map(x=>`<div class="row sl"><span><b>${x.r}등 ${esc(x.n)}</b> ${hTx(x)}</span><b class="${isPin(s)&&r.net[x.id]<0?'bad':''}">${isPin(s)?(r.net[x.id]>0?'+':'')+won(r.net[x.id]):x.get?won(x.get)+' 받음':'0원'}</b></div>`).join('')+(isPin(s)?`<div class="pins">${r.go.map(([a,b,m,d])=>`<div class="row sl"><span>${esc(nmP(e,a))} → ${esc(nmP(e,b))} <span class="soft">${d}핀</span></span><span>${won(m)}</span></div>`).join('')||'<p class="soft">모두 같은 점수예요.</p>'}</div>`:'');
    return`<h2 class="hd"><span>사이드</span>${howB('sides','설명 보기','lk')}</h2><p class="soft">앱은 기록과 계산만 해요. 돈은 앱에서 오가지 않아요.${gst()?e.players[S.me]?' 게스트도 참여하기를 누르고 참가비를 현금으로 내면 함께할 수 있어요.':' 점수판에 이름이 올라가면 게스트도 참여할 수 있어요.':''}</p><div style="height:12px"></div>${L.length?'':`<div class="card"><b class="ct">아직 사이드가 없어요</b><span class="soft">${e.kind==='벙'?'바리, 핀 내기, 토너먼트 가운데 골라 만들어 주세요.':'운영진이 개인 사이드나 토너먼트를 만들면 여기서 참여를 눌러요.'}</span></div>`}${L.map(([id,s])=>{if(s.t)return entCard(e,s,id);const ea=isEach(s.g),r=ea?null:sideOf(e,s);return`<div class="card"><div class="row"><h3>${esc(s.n)}</h3><span class="hb">${host(e)||s.by===S.me?`<button class="bad qt" data-a="sdel" data-v="${esc(id)}">지우기</button>`:''}${howB(howKey(s))}</span></div><p class="soft">${gname(s.g)}, ${isPin(s)?`1핀에 ${won(s.amt)}`:`${ea?'게임마다 ':''}1인 ${won(s.amt)}`}, ${hname(s)}</p>${isPin(s)?'':`<p class="soft">${split_(s)}</p>`}${hcBox(e,s,id)}${r?`${r.pot?`<p style="margin-top:8px">모인 돈 <b>${won(r.pot)}</b></p>`:''}${res(s,r)}`:ea?eachView(e,s,id):nowView(e,s,id)||`<p>${Object.keys(s.p).map(i=>esc(nmP(e,i))).join(', ')}</p><p style="margin-top:8px"><b>점수가 다 들어오면 계산해요</b></p>`}${thList(e,s,inn(s).filter(i=>e.players[i]))}</div>`}).join('')}${op()||e.kind!=='정기전'&&!gst()?`<p style="margin-top:12px"><button class="${L.some(x=>x[1].open)?'':'go'}" style="width:100%" data-a="snew">사이드 만들기</button></p>`:''}${T.length?`<h2>정산표</h2><p class="soft">위의 사이드를 모두 더한 금액이에요.</p>${T.map(([a,b,m,was])=>{const k=a+'_'+b,d=m===was,[x,y]=!d&&m<was?[b,a]:[a,b];return`<div class="li w"><span><b>${esc(nmP(e,x))} → ${esc(nmP(e,y))}</b><span class="soft">${won(d?m:Math.abs(m-was))}${!d&&was?`. ${esc(nmP(e,was>0?a:b))}님이 이미 준 ${won(Math.abs(was))}까지 넣어 다시 계산했어요`:''}</span></span>${op()||!gst()&&(S.me===a||S.me===b)?btn('paid',k+'|'+m,d?'정산 끝 ✓':'정산 전',d):`<span class="soft">${d?'정산 끝':'정산 전'}</span>`}</div>`}).join('')}`:''}`}
};
const pline=(e,x,sub)=>`<div class="man ${x.r===1&&x.t?'first':''}"><span class="rk ${x.r===1?'gold':''}">${x.r}</span>${pb(x)}<span><b>${esc(x.n)}</b><span class="soft">${sub}</span></span><span class="n">${x.t}</span></div>`;
/* 팀 점수표: 팀마다 에버가 높은 순서로 적는다. 하루 같은 팀이면 모든 게임, 게임마다 팀이 바뀌면 고른 한 게임 */
function boardV(e,G){ // 팀마다 게임별 점수, 핸디, 합계를 보여 준다. 승패는 세지 않는다
  const all=G.length>1,T=Array.from({length:e.teams},(_,t)=>({t,m:pl(e).filter(p=>tm(p,G[0])===t).sort((a,b)=>(+b.a||0)-(+a.a||0))})).filter(x=>x.m.length);if(T.length<2)return'';
  const sc=(p,g)=>good(p.s?.['g'+g])?+p.s['g'+g]:null,tot=p=>G.reduce((x,g)=>x+(sc(p,g)===null?0:sc(p,g)+(+p.h||0)),0),R=G.map(g=>gteams(e,g)),F=all?teams(e):[],same=R.every(L=>L.every(t=>t.same)),hc=pl(e).some(p=>+p.h),cell=(v,c='')=>`<td${c}>${v==null?'<span class="soft" aria-label="아직 안 적음">–</span>':v}</td>`,su=' class="su"';
  return`${hc?`<p class="soft dn">팀 점수${all?'와 합계':''}에는 핸디를 더했어요.</p>`:''}${T.map(x=>{const av=x.m.reduce((q,p)=>q+(+p.a||0),0)/(x.m.filter(p=>+p.a).length||1),th=thOf(e,G[0],x.t),ln=all?'':lanes(planOf(e),e.teams,x.t,G[0]),f=F.find(y=>y.team===x.t);
    return`<div class="card dt"><div class="row"><span><b class="ct">${TN(x.t)}</b> <span class="soft">평균 ${Math.round(av)}</span></span>${ln?`<span class="chip">${ln}번 레인</span>`:''}</div><div class="ds"><table><thead><tr><th scope="col">이름</th>${hc?'<th scope="col">핸디</th>':''}${G.map(g=>`<th scope="col">${g+1}G</th>`).join('')}${all?'<th scope="col">합계</th>':''}</tr></thead><tbody>${x.m.map(p=>`<tr class="${p.id===S.me?'me':''}"><th scope="row">${esc(p.n)}<span class="soft">${+p.a?Math.round(+p.a):'에버 없음'}</span></th>${hc?`<td class="hc">${+p.h||0}</td>`:''}${G.map(g=>cell(sc(p,g))).join('')}${all?cell(tot(p)||null,su):''}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">팀${th?`<span class="soft">핸디 +${th}</span>`:!same?'<span class="soft">1인 평균</span>':''}</th>${hc?'<td></td>':''}${R.map(r=>{const v=r.find(y=>y.team===x.t);return cell(v?.k?v.t:null)}).join('')}${all?cell(f?.t||null,su):''}</tr></tfoot></table></div>${all&&f?.b?`<p class="soft">합계에 팀퍼펙트 ${f.b}점이 들어 있어요.</p>`:''}</div>`}).join('')}`}
function resRot(e){const P=persons(e),hi=Math.max(0,...P.flatMap(p=>p.v));
  const G=Math.min(S.g||0,e.games-1);return`<h2>팀 점수표</h2>${gseg(e,e.games)}${boardV(e,[G])}<h2>게임마다 1등 팀</h2>${Array.from({length:e.games},(_,g)=>{const L=gteams(e,g),w=L[0],any=L.some(t=>t.k);return`<div class="card line"><span><b class="ct">${g+1}게임 ${any?`${TN(w.team)}${L.done?' 1등':', 지금 1등'}`:'아직 안 쳤어요'}</b><span class="soft">${any?w.m.map(p=>esc(p.n)).join(', '):''}${any&&!w.same?', 1인 평균':''}${any&&w.th?`, 팀 핸디 +${w.th}`:''}</span></span><span class="n">${any?w.t:''}</span></div>`}).join('')}<h2>개인 순위</h2><div class="list">${P.map(x=>{const d=duel(e,x.id);return pline(e,x,`${det(x)}${d[1]?`, 팀 1등 ${d[1]}번`:''}`)}).join('')}</div>${hi?`<h2>하이게임 ${hi}</h2><p>${P.filter(p=>p.v.includes(hi)).map(p=>esc(p.n)).join(', ')}</p>`:''}${beatBox(e)}<p style="margin-top:24px"><button class="go" data-a="rimg">결과 이미지로 공유하기</button></p><p class="soft" style="margin-top:8px">공유 창에서 카카오톡을 고르면 결과가 사진 한 장으로 가요.</p>`}
/* 티어 핸디 표. 누구나 펼쳐 보고, 고치기는 운영진만 한다 */
const gapEx=()=>{const d=th0()[3]-th0()[5];return d>0?`예를 들어 골드와 다이아가 겨루면 골드만 ${d}점을 받아요.`:''};
const thMine=me=>{const e=E[S.eid],t=e?.players?.[S.me]?big(e,S.me):-1;if(me<0)return'가장 높은 티어와의 차이만큼 받아요';if(t<0)return`함께 겨루는 가장 높은 티어와의 차이만큼 받아요. ${TIER[me][1]}인 나는 표에서 ${th0()[me]}점이고, 여기서 가장 높은 티어의 점수를 빼요`;
  return`오늘 치는 사람이 모두 함께 겨루면 ${TIER[t][1]}인 나는 한 게임에 ${th0()[t]-Math.min(...pl(e).map(p=>big(e,p.id)).filter(x=>x>=0).map(x=>th0()[x]))}점을 받아요`};
const thBox=()=>{if(gst())return'';const me=avg(S.me)?tier(avg(S.me)).i:-1;return`<button class="card line" data-a="thx" aria-expanded="${!!S.th}"><span><b class="ct">티어 핸디 표</b><span class="soft">${thMine(me)}</span></span><span class="go2">${S.th?'접기':'보기'}</span></button>${S.th?`<div class="card thc">${th0().slice(0,9).map((v,i)=>`<span ${i===me?'class="me"':''}><i class="tn" style="--t:${TIER[i][2]}">${TIER[i][1]}</i><b>${v}</b></span>`).join('')}</div><p class="soft" style="margin:8px 0 12px">개인 사이드와 토너먼트에서 함께 겨루는 가장 높은 티어가 0점이고, 나머지는 표의 차이만큼 한 게임마다 받아요. ${gapEx()} 여자는 같은 티어의 남자와 겨룰 때 ${th0()[9]}점을 더 받아요. 이미 만든 게임은 만들 때의 표를 그대로 써요.</p>${op()?'<button data-a="thc" class="wide" style="margin:0 0 12px">티어 핸디 표 고치기</button>':''}`:''}`};
const pmQ=()=>`<p class="soft pmq">200±, AVG 뜻 ${q_('pm')}</p>`;
const PG='<div class="pg"><div class="row"><b id="pgt"></b><span class="soft" id="pgn"></span></div><div class="tbar" aria-hidden="true"><i id="pgb"></i></div><p class="soft raw" id="pgl" hidden></p></div>';
function vEvent(){
  const e=E[S.eid],T=[['join','참석'],['score','점수'],['result','순위'],['side',gst()?'사이드':'게임']].map(([v,t])=>btn('view',v,t+nb(v==='join'?sentIn(e):v==='side'?asks(e):0),S.view===v||v==='join'&&S.view==='names'||v==='side'&&S.view==='mini')).join('');
  const edit=host(e)?'<button data-a="evedit" class="wide">일정 고치기와 지우기</button>':'';
  if(S.view==='score'&&e.players){
    const ro=!host(e),fix=host(e)?'<button data-a="setup" class="wide">참석자와 팀 고치기</button>':'',card=p=>`<div class="card"><div class="row sb">${pb(p)}<span><b class="ct">${esc(p.n)}</b>${p.h?`<span class="soft">핸디 +${esc(p.h)}</span>`:''}</span><span class="tx"><span class="n" id="t-${esc(p.id)}"></span><span class="sx" id="x-${esc(p.id)}"></span></span></div><div class="g" style="grid-template-columns:repeat(${e.games>4?3:e.games},minmax(0,1fr))">${Array.from({length:e.games},(_,g)=>`<div><label>${g+1}게임<input id="s-${esc(p.id)}-${g}" data-p="${esc(p.id)}" data-g="${g}" ${NUM} ${canS(e,p)?'':'readonly placeholder="–"'} enterkeyhint="next" value="${esc(p.s?.['g'+g]??'')}"></label>${acB(e,p,g)}${gbB(e,p,g)}</div>`).join('')}</div>${gbP(e,p)}</div>`;
    if(isRot(e)){const g=Math.min(S.g||0,e.games-1),q=planOf(e),one=p=>`<div class="man sr">${pb(p)}<span><b class="ct">${esc(p.n)}</b><span class="soft">${p.h?`핸디 +${esc(p.h)}, `:''}합계 <b id="t-${esc(p.id)}"></b></span><span class="sx" id="x-${esc(p.id)}"></span></span><div class="g"><input id="s-${esc(p.id)}-${g}" data-p="${esc(p.id)}" data-g="${g}" ${NUM} ${canS(e,p)?'':'readonly placeholder="–"'} enterkeyhint="next" aria-label="${esc(p.n)} ${g+1}게임 점수" value="${esc(p.s?.['g'+g]??'')}">${acB(e,p,g)}</div></div>${gbOn(e,p)?gbB(e,p,g,'gbr')+gbP(e,p):''}`;
      return{T,Q:`<h2 id="q1"></h2><p class="big" id="q2"></p><div class="cells">${Array.from({length:e.teams},(_,t)=>`<div id="c-${t}"><span>${TN(t)}</span><b id="T-${t}"></b></div>`).join('')}</div>${PG}`,
      B:`${gseg(e,e.games,gapW(e,lineup(e,S.eid)))}${gapCard(e,lineup(e,S.eid),g)}${ro?`<p class="soft" style="margin:0 0 12px">${scNote(e)}</p>`:''}${pmQ()}${teamTop(e,g).map(t=>`<h2 class="hd"><span>${TN(t)}</span>${thChip(e,g,t)}${q.lanes.length?`<span class="chip">${lanes(q,e.teams,t,g)}번 레인</span>`:''}</h2><div class="list">${meTop(e,pl(e).filter(p=>tm(p,g)===t)).map(one).join('')}</div>`).join('')}${g+1<e.games?`<button data-a="g" data-v="${g+1}" class="go" style="margin-top:16px">${g+2}게임 팀 보기</button>`:'<button data-a="view" data-v="result" class="go" style="margin-top:16px">결과 보기</button>'}${fix}${edit}`}}
    return{T,Q:`<h2 id="q1"></h2><p class="big" id="q2"></p>${e.teams?`<div class="cells">${Array.from({length:e.teams},(_,t)=>`<div id="c-${t}"><span>${TN(t)}</span><b id="T-${t}"></b></div>`).join('')}</div>`:''}${PG}`,
    B:(ro?`<p class="soft" style="margin:0 0 12px">${scNote(e)}</p>`:'')+pmQ()+(e.teams?gapCard(e,lineup(e,S.eid),0)+teamTop(e,0).map(t=>`<h2 class="hd"><span>${TN(t)}</span>${thChip(e,0,t)}${planOf(e).lanes.length?`<span class="soft">레인 ${Array.from({length:e.games},(_,g)=>`${g+1}게임 ${lanes(planOf(e),e.teams,t,g)}`).join(' · ')}</span>`:''}</h2>${meTop(e,pl(e).filter(p=>p.team===t)).map(card).join('')}`).join('')+(op()&&!e.card?mvBox(e):''):meTop(e,pl(e)).map(card).join(''))+fix+edit}}
  return{T,Q:`<h2>${esc(kday(e.date).replace(day().slice(0,4)+"년 ",""))} ${esc(e.time||"")}</h2>${e.place?`<p class="soft">${esc(e.place)}</p>`:""}<span class="soft" id="prog"></span>`,B:(!gst()&&(S.view==='side'||S.view==='mini')?`<div class="seg">${btn('view','side','사이드와 토너먼트',S.view==='side')}${btn('view','mini','미니게임',S.view==='mini')}</div>${thBox()}`:'')+(S.view==='result'?everCard(e):'')+W[S.view](e)+(S.view==='result'&&e.players?playRes(e)+sayBox(S.eid):'')+edit};
}
const dues=()=>next().filter(owes);
/* 안 낸 돈 모으기 (운영진): 걷는 돈과 정기전 참가비에서 아직 보냈다고도 안 한 사람을 사람별로 묶는다. 참가비는 두 달 전 일정부터 본다 */
const oweAll=()=>{const o={},from=day(new Date(Date.now()-60*864e5)),add=(i,t,a)=>{if(M[i])(o[i]??=[]).push([t,a])};
  for(const e of evs().filter(e=>feeOf(e)&&e.date>=from).sort((a,b)=>a.date.localeCompare(b.date)))for(const i of yes(e))if(!e.pay?.[i])add(i,`${e.title||e.kind} 참가비 ${md(e.date)}`,feeOf(e));
  for(const[,b]of Object.entries(D.bills).sort((a,b)=>(a[1].at||0)-(b[1].at||0)))for(const i in b.p)if(!b.p[i])add(i,b.t,b.amt);
  return Object.entries(o).map(([id,L])=>({id,n:M[id].n,L,sum:L.reduce((a,x)=>a+x[1],0)})).sort((a,b)=>b.sum-a.sum||a.n.localeCompare(b.n,'ko'))};
const oweText=A=>{const a=acct(),ac=[a.bank,a.no,a.who].filter(Boolean).join(' ');return`[Team CODE] 아직 확인되지 않은 돈 안내\n\n${A.map(x=>x.L.length>1?`${x.n} ${won(x.sum)}\n${x.L.map(y=>`- ${y[0]} ${won(y[1])}`).join('\n')}`:`${x.n} ${won(x.sum)} (${x.L[0][0]})`).join('\n')}\n\n${ac?ac+'\n':''}보내신 분은 앱의 회비 탭에서 송금 완료를 눌러 주세요.`};
const oweCard=()=>{const A=oweAll();if(!A.length)return'';return`<div class="card owe"><b class="ct">아직 안 들어온 돈 ${won(A.reduce((a,x)=>a+x.sum,0))}</b><span class="soft">${A.length}명: ${A.slice(0,6).map(x=>esc(x.n)).join(', ')}${A.length>6?` 외 ${A.length-6}명`:''}. 걷는 돈과 정기전 참가비를 합쳤고, 보냈다고 한 사람은 뺐어요.</span><button class="wide" data-a="oweall">한 번에 안내 글 복사</button></div>`};
/* 장부 (운영진): 들어온 돈과 나간 돈을 적어 남은 돈을 본다. 표를 못 읽으면 이 기능을 숨긴다 */
const lgOn=()=>op()&&!gst()&&!!store?.ledger&&!!D.ledger,lgL=()=>Object.entries(D.ledger||{}).map(([id,x])=>({id,...x})).sort((a,b)=>b.d.localeCompare(a.d)||b.at-a.at),lgSum=L=>L.reduce((o,x)=>{o[x.io]+=x.amt;return o},{in:0,out:0}),ym=m=>`${+m.slice(0,4)}년 ${+m.slice(5,7)}월`;
/* 저절로 적힌 줄(src)과 직접 적은 줄이 같은 돈인지 가늠한다: 이름이 서로 들어 있거나, 같은 종류(회비·참가비)이면서 금액이 같을 때 */
const lgN=x=>Object.keys(x.who||{}).length,lgIn=(a,b)=>a.includes(b)||b.includes(a),lgKey=t=>/회비/.test(t)?1:/참가비/.test(t)?2:0,payT=e=>`${(String(e.title||'').trim()||e.kind||'일정').slice(0,26)} 참가비 ${+e.date.slice(5,7)}/${+e.date.slice(8,10)}`;
const lgHint=B=>{const A=B.filter(x=>x.src),tot={};for(const a of A)tot[a.src]=(tot[a.src]||0)+a.amt;for(const m of B)if(!m.src&&m.io==='in'){const a=A.find(a=>(lgIn(a.t,m.t)||lgKey(a.t)&&lgKey(a.t)===lgKey(m.t))&&(m.amt===a.amt||m.amt===tot[a.src]||a.t===m.t));if(a)return`<p class="soft dup" style="margin-top:8px">직접 적은 '${esc(m.t)}'와 저절로 적힌 '${esc(a.t)}'가 같은 돈이면 하나를 지워 주세요.</p>`}return''};
const lgSay=(t,amt)=>{if(!lgOn()||!(amt>0))return'';const m=lgL().find(x=>!x.src&&x.io==='in'&&x.d.slice(0,7)===day().slice(0,7)&&lgIn(x.t,t));return m?` 장부에 직접 적은 '${m.t}'와 겹치는지 봐 주세요.`:' 장부에도 적었어요.'};
const lgCard=()=>{if(!lgOn())return'';const L=lgL(),T=lgSum(L),s=lgSum(L.filter(x=>x.d.startsWith(day().slice(0,7))));return`<h2>장부 (운영진)</h2><button class="card line lgc" data-a="ledger"><span><b class="ct">${L.length?`남은 돈 ${won(T.in-T.out)}`:'클럽 돈 적어 두기'}</b><span class="soft">${L.length?`이번 달 들어온 돈 ${won(s.in)}, 나간 돈 ${won(s.out)}`:'들어온 돈과 나간 돈을 적으면 남은 돈이 저절로 셈돼요'}</span></span><span class="go2">보기</span></button>`};
const lgText=()=>{const L=lgL(),T=lgSum(L),m=L[0].d.slice(0,7),A=L.filter(x=>x.d.startsWith(m)).reverse(),s=lgSum(A),part=(io,t)=>{const B=A.filter(x=>x.io===io);return B.length?`\n${t} ${won(s[io])}\n${B.map(x=>`- ${md(x.d)} ${x.t}${x.src?` (${lgN(x)}명)`:''} ${won(x.amt)}`).join('\n')}\n`:''};
  return`[Team CODE] ${ym(m)} 정산\n${part('in','들어온 돈')}${part('out','나간 돈')}\n${ym(m).replace(/^\d+년 /,'')} 합계 ${s.in-s.out<0?'-':'+'}${won(Math.abs(s.in-s.out))}\n지금 남은 돈 ${won(T.in-T.out)}`};
function vBill(){
  const m=mine(),L=Object.entries(D.bills).sort((a,b)=>(b[1].at||0)-(a[1].at||0)),done=L.filter(([,b])=>b.p[S.me]==='ok'),doneE=evs().filter(e=>feeOf(e)&&e.pay?.[S.me]==='ok').sort((a,b)=>b.date.localeCompare(a.date));
  const fe=dues(),due=m.filter(b=>b.p[S.me]!=='sent'),sum=due.reduce((x,b)=>x+b.amt,0)+fe.filter(e=>e.pay?.[S.me]!=='sent').reduce((x,e)=>x+feeOf(e),0);return{T:'',Q:`<h2>${sum?'내가 낼 돈':m.length+fe.length?'운영진이 확인하고 있어요':'낼 돈이 없어요'}</h2>${sum?`<p class="big">${won(sum)}</p>`:`<p class="soft">${m.length+fe.length?'운영진이 입금을 확인하면 아래 내가 낸 돈에 나와요.':'새로 걷을 돈이 생기면 여기에 나와요.'}</p>`}`,B:`${fe.map(e=>payCard(e,e.id,1)).join('')}${m.map(billCard).join('')}${op()?`<h2>걷는 돈 (운영진)</h2><div class="two"><button class="go" data-a="bnew">걷을 돈 만들기</button><button data-a="acedit">입금 계좌</button></div>${oweCard()}${L.map(([id,b])=>{const P=Object.entries(b.p),ok=P.filter(x=>x[1]==='ok').length,o={sent:0,'':1,ok:2};return`<details class="card" data-id="${esc(id)}" ${S.bo===id?'open':''}><summary><b>${esc(b.t)}</b> <span class="soft">${P.length}명 중 ${ok}명, ${won(ok*b.amt)} 들어옴</span><div class="bar"><i style="width:${ok/P.length*100}%"></i></div></summary>${P.sort((x,y)=>o[x[1]]-o[y[1]]).map(([i,v])=>`<div class="row" style="padding:4px 0"><span>${esc(nm(i))} <span class="soft">${v==='sent'?'보냈다고 했어요':v?'':'아직'}</span></span>${btn('ok',id+'|'+i,v==='ok'?'확인됨 ✓':'입금 확인',v==='ok')}</div>`).join('')}<div class="two" style="margin-top:12px"><button data-a="remind" data-v="${esc(id)}">안 낸 사람 안내글 복사</button><button class="bad" data-a="bdel" data-v="${esc(id)}">지우기</button></div></details>`}).join('')}<textarea id="out" readonly hidden aria-label="복사할 글"></textarea>${lgCard()}`:''}${done.length+doneE.length?`<h2>내가 낸 돈</h2><div class="list">${doneE.map(e=>`<div class="man"><span><b>${esc(e.title||e.kind)} 참가비</b><span class="soft">${esc(md(e.date))}</span></span><span>${won(feeOf(e))}</span></div>`).join('')}${done.map(([,b])=>`<div class="man"><span><b>${esc(b.t)}</b></span><span>${won(b.amt)}</span></div>`).join('')}</div>`:''}`};
}
const line=(x,sub,v)=>`<div class="li ${x.r===1?'first':''}"><span class="n r">${x.r}등</span><span><b>${esc(x.n)}</b><span class="soft">${sub}</span></span><span class="n">${v}</span></div>`;
const upLine=x=>line(x,`${x.was} → ${x.avg}`,'+'+x.up);
const seaCard=q=>{const r=recap(q);return`<button class="card line sea" data-a="season" data-v="${q}"><span><b class="ct">${qName(q)} 결산</b><span class="soft">${r.done?(r.mvp.length?`MVP ${esc(r.mvp.map(x=>x.n).join(', '))}`:'결산이 나왔어요'):'지금까지의 중간 결과예요'}</span></span><span class="go2">보기</span></button>`};
function vSeason(){
  const Q=quarters(),q=Q.includes(S.sea)?S.sea:Q[0];if(!q)return`<div class="card"><b class="ct">아직 결산할 기록이 없어요</b><span class="soft">정기전 점수가 쌓이면 석 달마다 저절로 나와요.</span></div><button data-a="season" data-v="" class="wide">랭킹으로</button>`;
  const r=recap(q),me=r.A.find(x=>x.id===S.me),pos=me&&rank(r.A.map(x=>({...x})),'avg').find(x=>x.id===S.me).r,who=L=>L.slice(0,3).map(x=>esc(x.n)).join(', ')+(L.length>3?` 외 ${L.length-3}명`:'');
  return`<div class="man who"><b class="ct">시즌 결산</b><button data-a="season" data-v="">랭킹으로</button></div>${Q.length>1?`<div class="seg">${Q.slice(0,4).map(x=>btn('season',x,`${x.slice(2,4)}년 ${x.slice(5)}분기`,x===q)).join('')}</div>`:''}
  <p class="soft" style="margin:0 0 12px">${qMon(q)} 정기전 ${r.n}번의 기록이에요.${r.done?'':' 분기가 끝나면 확정돼요.'}</p>
  ${r.mvp.length?`<div class="champ">${CROWN}<span class="soft">${r.done?'':'지금 '}${q.slice(5)}분기 MVP</span><b data-kn>${who(r.mvp)}</b><span class="gold">에버 ${one(r.mvp[0].avg)}</span></div>`:''}
  <div class="list">${AWARDS.map(([k,t,f,v])=>{const L=r[k],x=L[0];return`<div class="man">${x?ava(x.id,x.n,avg(x.id)):face('?')}<span><b>${x?who(L):'아직 없어요'}</b><span class="soft">${t}${x?`, ${f(x)}`:k==='up'?', 지난 분기 기록이 있어야 나와요':''}</span></span>${x?`<span class="n">${v(x)}</span>`:''}</div>`}).join('')}</div>
  ${me?`<h2>나의 ${q.slice(5)}분기</h2><div class="tri"><div><span>에버</span><b>${one(me.avg)}</b></div><div><span>에버 순위</span><b>${pos}위</b></div><div><span>하이게임</span><b>${me.hi}</b></div></div>`:''}
  <button data-a="scopy" data-v="${q}" class="go wide" style="margin-top:16px">카톡에 보낼 글 복사</button><p class="soft" style="margin:12px 0 0">MVP는 이 분기 게임을 절반 이상 친 사람 가운데 에버가 가장 높은 사람이에요.</p><textarea id="out" rows="8" readonly hidden></textarea>`}
const seaText=q=>{const r=recap(q),N=L=>L.map(x=>x.n).join(', ');return[`[Team CODE] ${qName(q)} ${r.done?'결산':'중간 결산'}`,`정기전 ${r.n}번`,'',...(r.mvp.length?[`MVP ${N(r.mvp)} (에버 ${one(r.mvp[0].avg)})`]:[]),...AWARDS.filter(a=>r[a[0]].length).map(([k,t,,v])=>`${t} ${N(r[k])} (${v(r[k][0])})`)].join('\n')};
function vRank(){
  const k=S.sort,sg=btn('rv','me','내 기록',S.rv!=='rank')+btn('rv','rank','랭킹',S.rv==='rank');
  if(S.pid&&M[S.pid]&&S.rv==='rank')return{T:sg,Q:'',B:vMe(S.pid)};
  if(S.rv!=='rank')return{T:sg,Q:'',B:vMe(S.me)};
  if(S.sea)return{T:sg,Q:'',B:vSeason()};
  const ys=[...new Set(evs().filter(e=>e.date<=day()).map(e=>e.date.slice(0,4)))].sort().reverse(),ms=months(),yr=S.year==='all'?'':S.year,L=(a,f,g,m)=>a.length?`<div class="list">${a.map(x=>person(x,f(x),g(x))).join('')}</div>`:`<div class="card"><b class="ct">${m}</b><span class="soft">정기전 점수가 쌓이면 저절로 나와요.</span></div>`;let b;
  if(k==='up'){const m=ms.includes(S.month)?S.month:ms[0];b=m?`<label>어느 달<select id="mon">${ms.map(x=>`<option value="${esc(x)}" ${x===m?'selected':''}>${esc(mname(x))}</option>`).join('')}</select></label><p class="soft" style="margin:8px 0 12px">바로 전달보다 에버가 오른 사람이에요. 두 달 모두 친 사람만 비교해요.</p>${L(rise(m),x=>`${one(x.was)}에서 ${one(x.avg)}`,x=>'+'+one(x.up),'이달에는 오른 사람이 없어요')}`:L([],0,0,'아직 기록이 없어요')}
  else{b=`<div class="seg">${btn('year','all','전체',S.year==='all')}${ys.map(y=>btn('year',y,esc(y)+'년',S.year===y)).join('')}</div>`+(k==='ev'?L(attend(yr),x=>`정기전 ${x.reg}회, 벙 ${x.bung}회`,x=>x.ev+'회','지난 일정이 없어요'):'<p class="soft" style="margin:8px 0 12px">정기전이나 운영진이 승인한 벙에서 점수가 적힌 회원만 나와요.</p>'+L(rank(season(),k).filter(x=>k!=='ac'||x.ac),x=>k==='avg'?`${tname(x.avg)} ${x.c}게임`:`${x.c}게임, 에버 ${one(x.avg)}`,x=>k==='avg'?one(x.avg):x[k]+(k==='ac'?'회':''),'아직 기록이 없어요'))}
  const q0=quarters()[0];
  return{T:sg,Q:'',B:`${q0?seaCard(q0):''}<div class="seg five">${[['avg','에버'],['up','상승'],['ev','참석'],['hi','하이'],['ac','올커버']].map(([v,t])=>btn('sort',v,t,k===v)).join('')}</div>${b}`};
}
/* 사용 설명. 처음 들어오면 열리고, 메뉴에서 다시 볼 수 있다 */
const gkey=()=>'tc-guide-'+S.me,seen=()=>{try{return localStorage.getItem(gkey())}catch(e){return 1}},see=()=>{try{localStorage.setItem(gkey(),'1')}catch(e){}};
/* 티어 기준 점수. 자주 묻는 것과 MY 화면의 티어 점수표가 함께 쓴다 */
const tierHow=()=>`에버가 아래 점수 이상이면 그 티어예요. ${TIER[1][0]} 아래는 ${TIER[0][1]}이에요. ${TIER[5][1]}까지는 한 티어 안에서 3, 2, 1 차례로 올라가요.</p><div class="card thc">${TIER.slice(1).map(t=>`<span><i class="tn" style="--t:${t[2]}">${t[1]}</i><b>${t[0]}</b></span>`).join('')}</div><p>에버는 정기전과 운영진이 승인한 벙에서 친 점수의 평균이에요.`;
const guide=at=>{const f=(t,k='')=>`<span class="fk ${k}">${t}</span>`,ln=(a,b)=>`<div class="row fl"><span>${a}</span>${b}</div>`,bd=(i,d)=>badgeSvg(i,d);
  const L=[['참석은 소모임에서 눌러요','정기전 참석은 지금처럼 소모임에서 눌러 주세요. 운영진이 참석자를 앱에 넣으면 내 팀과 레인이 여기에 나와요.',`<b class="ct">12월 정기전</b><span class="big">D-3</span><span class="soft">참석 명단에 있어요</span>`],
    ['참가비는 토스로 보내요','참가비가 있는 정기전의 참석자로 들어가면 알림이 와요. 토스로 보내고 돌아와서 송금 완료를 누르면 운영진이 확인해요.',`<b class="ct">참가비 20,000원</b>${f('토스로 보내기')}${f('송금 완료','go')}`],
    ['팀은 앱이 나눠요','실력이 고르게 섞이도록 나누고, 게임마다 팀과 레인이 바뀌는 날도 있어요. 점수는 저마다 자기 것을 적고, 팀 합계와 1등은 바로 나와요.',`${ln('<b>1게임</b>','A팀, 5번 레인')}${ln('<b>2게임</b>','B팀, 6번 레인')}${ln('<b>3게임</b>','A팀, 6번 레인')}`],
    ['사이드와 토너먼트','일정의 게임 탭에서 참여를 누른 뒤, 참가비를 운영진에게 현금으로 주세요. 운영진이 참여 완료를 눌러야 참가자가 돼요. 상금은 앱이 계산해요.',`${f('참여하기')}<span class="soft">참가비를 현금으로 전달</span>${f('참여 완료','go')}`],
    ['내 티어를 올려 보세요','메뉴에서 내 에버를 한 번만 적어 주세요. 그다음부터는 정기전 점수로 저절로 바뀌고 티어도 따라 올라가요.',`<div class="bds">${bd(3,2)}${bd(5,1)}${bd(8)}</div>`],
    ['응원과 한마디를 남겨요','정기전이 끝나면 일정의 순위 화면에서 응원을 누르고 짧은 한마디도 남겨 보세요.',`${f('응원 5','go')}<span class="soft">오늘 마지막 게임 최고였어요</span>`],
    ...(op()?[['운영진이 할 일','정기전을 만들고, 소모임에서 참석을 누른 회원을 참석자로 넣어 주세요. 참가비 확인과 사이드 참여 완료도 앱에서 눌러요. 새 회원이 가입하면 알림이 오니 모르는 사람이면 메뉴에서 내보내 주세요.',`${ln('<b>정기전</b>',f('일정 만들기'))}${ln('<b>참석자</b>',f('참석자 고르기'))}${ln('<b>사이드</b>',f('참여 완료'))}`]]:[])];
  const qa=(q,a)=>`<details><summary>${q}</summary><p>${a}</p></details>`,who=gst()?'운영진':'단톡방에서 운영진';
  const FAQ=`<h2>자주 묻는 것</h2>${qa('티어는 에버 몇 점부터예요?',tierHow())}
    ${qa('랭킹에 내 이름이 안 보여요','랭킹에는 정기전이나 운영진이 승인한 벙에서 점수가 한 게임이라도 적힌 회원만 나와요. 메뉴에 직접 적은 에버만으로는 나오지 않아요.')}
    ${qa('점수는 누가 적어요?','정기전과 벙 모두 내 점수는 내가 적어요. 점수 화면 맨 위의 내 칸에 적으면 되고, 다음 날까지 고칠 수 있어요. 운영진은 모든 점수를 고칠 수 있고, 벙을 만든 사람도 자기 벙의 점수를 적을 수 있어요. 게스트 점수는 운영진이나 벙을 만든 사람이 적어요.')}
    ${gst()?'':qa('점수를 적다가 인터넷이 끊기면요?','적은 점수는 폰에 보관했다가 인터넷이 다시 연결되면 저절로 보내요. 앱을 닫아도 7일 동안 남아 있어요. 그사이 다른 사람이 같은 칸을 고쳤으면 그 점수를 그대로 둬요.')}
    ${qa('팀을 바꾸고 싶어요','팀은 실력이 고르게 섞이도록 앱이 나눠요. 꼭 바꿔야 하면 운영진에게 말해 주세요.')}
    ${qa('일정 안의 참석, 점수, 순위, 게임은 뭐예요?','누르면 그 화면으로 바뀌는 탭이에요. 정기전 참석 신청은 소모임에서 누르고, 운영진이 참석자를 앱에 넣어 줘요. 벙은 앱의 참석 화면에서 참석하기를 직접 눌러요.')}
    ${qa('핸디는 얼마나 받아요?','개인 사이드와 토너먼트에서는 함께 겨루는 사람 가운데 가장 높은 티어가 0점이고, 나머지는 티어 핸디 표의 차이만큼 한 게임마다 받아요. 표는 일정의 게임 화면에 있어요.')}
    ${qa('게임 규칙은 어디서 봐요?','일정의 게임 화면에서 카드마다 있는 설명을 누르면 돼요. 총핀, 토너먼트, 바리, 핀 내기와 열려 있는 미니게임의 규칙이 예와 함께 나와요.')}
    ${gst()?'':qa('생일 축하 알림은 누구에게 가요?','생일 날 아침 9시에 회원들 폰과 홈에 누구 생일인지 알려요. 생일인 사람에게는 축하 알림이 가요. 태어난 해와 나이는 운영진과 본인만 봐요. 알리고 싶지 않으면 메뉴의 내 정보에서 알리지 않기를 골라 주세요.')}
    ${gst()?'':qa('승급 계산은 어떻게 나와요?','에버는 지금까지 친 정기전과 승인된 벙의 모든 게임 평균이에요. 그래서 다음 정기전에서 칠 게임 수와 지금까지의 합계로, 몇 점을 치면 티어가 바뀌는지 미리 셈해요. MY 탭의 내 기록에서 볼 수 있어요.')}
    ${gst()?'':qa('대회에서 나갈래요를 누르면 신청이 돼요?','아니요. 나갈래요는 같이 나가는 회원을 서로 알려 주는 표시예요. 신청은 신청 버튼을 눌러 주최 측 페이지에서 따로 해 주세요. 한 번 더 누르면 표시가 지워져요. 나가기로 한 대회는 전날 저녁 7시쯤 폰 알림으로 한 번 알려 드려요.')}
    ${gst()?'':qa('내 기록 카드는 어디서 만들어요?','MY 탭의 내 기록에서 내 기록 카드 사진으로 보내기를 누르면 에버와 티어, 순위, 최근 점수가 사진 한 장으로 나와요. 내 기록으로만 만들 수 있어요.')}
    ${gearOn()?qa('내 공은 누가 봐요?','회원 모두가 볼백에서 공, 레이아웃, 볼별 에버를 봐요. 구매일과 표면 관리 기록은 본인만 봐요. 레이아웃 시뮬레이터에 적는 내 PAP와 투구 숫자도 나만 봐요. 보관한 공까지 50개를 넣을 수 있고, 고치거나 지우는 것은 본인만 할 수 있어요.'):''}
    ${bagOn()?qa('볼별 에버는 어떻게 나와요?','점수 화면에서 내 점수 아래의 쓴 공을 누르고 공을 고르면 돼요. 지난 일정에도 고를 수 있어요. 정기전과 승인된 벙의 점수로만 에버와 하이게임을 세고, 공을 골라도 점수와 내 에버는 바뀌지 않아요.'):''}
    ${dgOn()?qa('볼도감의 숫자는 어디서 왔어요?','한국 수입사 자료에서 옮겼어요. 공마다 아래쪽에 출처가 있어요. RG와 DIFF는 무게마다 달라서 무게를 눌러 보면 돼요. 확인하지 못한 숫자는 짐작하지 않고 확인 중이라고 적어요. 틀린 곳은 운영진이 고칠 수 있어요.'):''}
    ${lgOn()?qa('장부는 누가 봐요?','운영진만 봐요. 회비 탭 아래쪽의 장부에서 들어온 돈과 나간 돈을 적으면 남은 돈이 저절로 셈돼요. 입금 확인을 누른 회비와 참가비는 저절로 적히고, 확인을 취소하면 빠져요.'):''}
    ${gst()||!plOn()||!op()?'':qa('같이하는 게임은 어떻게 열어요?','일정의 게임 탭에서 미니게임을 누르면 나와요. 운영진만 열 수 있고, 열기 전에는 회원에게 안 보여요. 짝꿍전과 보스전은 점수판 점수로 저절로 셈하고, 포커와 빙고는 치면서 직접 눌러요. 돈은 오가지 않아요.')}
    ${qa('화면을 옆으로 밀어도 넘어가요?','네. 화면을 옆으로 밀면 옆 메뉴나 옆 탭으로 넘어가요. 점수 화면에서도 돼요. 적은 점수는 그대로 남아요. 글을 적는 화면에서는 넘어가지 않아요.')}
    ${qa('벙은 누가 만들어요?','회원 누구나 일정에서 벙 만들기를 눌러 만들 수 있어요. 만든 사람이 참석자를 넣고 점수판을 열어요. 벙 점수는 운영진이 승인하면 에버에 들어가요.')}
    ${qa('알림은 어디서 켜요?','메뉴의 폰 알림에서 켜요. 팀이 나오거나 낼 돈이 생기면 알려 드려요. 대회 접수가 시작될 때도 알려 드리는데, 이 알림만 끄려면 일정의 대회 일정 화면에서 꺼요. 아이폰은 홈 화면에 추가한 앱에서만 알림이 와요.')}
    ${qa('비밀번호를 잊었거나 이름을 바꾸고 싶어요',`${who}에게 말해 주세요. 운영진이 비밀번호를 지워 주고 초대 링크를 보내 주면, 같은 이름으로 다시 가입해서 기록을 그대로 이어 쓸 수 있어요. 이름 바꾸기와 탈퇴도 운영진이 해 줘요.`)}
    ${gst()?'':qa('새 회원은 어떻게 가입해요?','운영진이 보낸 초대 링크를 누르거나, 운영진 폰에 뜬 초대 QR을 카메라로 비춰 들어와서 가입해요. 링크 없이는 가입할 수 없고, 링크와 QR은 받은 날부터 7일 동안 쓸 수 있어요. 기한이 지났으면 운영진에게 새 링크를 받아 주세요. 아이폰은 링크를 연 화면에서 먼저 가입하고, 홈 화면에 깐 앱에서는 로그인만 해요.')}`;
  L.push(['자주 묻는 것','','',FAQ]);
  document.getElementById('guide')?.remove();const d=document.createElement('dialog'),n=L.length;d.id='guide';d.setAttribute('aria-label','사용 설명');let i=at==='faq'?n-1:0,lock=0,tm,w=0,usr=-1e4;const end=()=>{see();d.close();d.remove();if(P.sup&&!P.on)P.hey()};
  /* 모든 장을 옆으로 나란히 두고 손가락으로 밀어 넘긴다. 몇 장째인지와 점, 버튼은 제자리에 있고 장이 바뀔 때 글만 바뀐다 */
  d.innerHTML=`<div class="row"><span class="soft"><span aria-hidden="true"></span><span class="vh" aria-live="polite"></span></span><button type="button" data-u="skip" class="lk">건너뛰기</button></div><div class="gp">${L.map(([t,s,v,q])=>`<section class="gs">${q?`<div class="gq">${q}</div>`:`<div class="gv" aria-hidden="true"><span class="ex">예시 화면</span><div class="card">${v}</div></div><div class="gt"><h2>${t}</h2><p>${s}</p></div>`}</section>`).join('')}</div><div class="dots" aria-hidden="true">${L.map(()=>'<i></i>').join('')}</div><div class="two gb"><button type="button" data-u="prev">이전</button><button type="button" data-u="next" class="go">다음</button></div><button type="button" data-u="faq" class="lk wide">자주 묻는 것 보기</button>`;
  const B=d.querySelector('.gp'),G=[...B.children],q=s=>d.querySelector(s),x=j=>G[j].getBoundingClientRect().left-G[0].getBoundingClientRect().left;
  const put=()=>{const z=i===n-1,go=q('.gb .go'),[c,sr]=q('.row .soft').children;c.textContent=`${i+1} / ${n}`;sr.textContent=`${n}장 가운데 ${i+1}장. ${L[i][0]}. ${L[i][1]}`;q('[data-u=skip]').hidden=z;q('[data-u=prev]').hidden=!i;go.dataset.u=z?'done':'next';go.textContent=z?'시작하기':'다음';q('[data-u=faq]').style.visibility=z?'hidden':'';d.querySelectorAll('.dots i').forEach((o,j)=>o.classList.toggle('on',j===i));G.forEach((o,j)=>o.inert=j!==i)};
  const sync=()=>{if(!B.scrollWidth)return;const j=Math.max(0,Math.min(n-1,Math.round(B.scrollLeft/(B.scrollWidth/n))));if(j!==i){i=j;put()}};
  /* 버튼으로 넘길 때는 글부터 바꾸고 미끄러지는 동안에는 위치를 다시 읽지 않는다. 움직임 줄이기를 켠 폰은 바로 바뀐다 */
  const to=(j,jump)=>{i=j;put();if(Math.abs(B.scrollLeft-x(i))>1){lock=!jump;B.scrollTo({left:x(i),behavior:jump||still()?'auto':'smooth'})}};
  /* 손을 대지 않았는데 장과 장 사이에 멈춰 있으면 화면 크기가 바뀌며 밀린 것이다. 넘긴 것으로 읽지 않고 지금 장으로 되돌린다 */
  const act=()=>{usr=performance.now()},rest=()=>{lock=0;const j=Math.max(0,Math.min(n-1,Math.round(B.scrollLeft/(B.scrollWidth/n))));B.scrollWidth&&performance.now()-usr>1000&&Math.abs(B.scrollLeft-x(j))>8?to(i,1):sync()};
  ['touchstart','touchmove','touchend','touchcancel','wheel','keydown'].forEach(e=>B.addEventListener(e,act,{passive:true}));
  B.onscroll=()=>{clearTimeout(tm);tm=setTimeout(rest,150);if(!lock)sync()};
  d.onclick=e=>{const u=e.target.closest('[data-u]')?.dataset.u;if(!u)return;if(u==='next'||u==='prev'||u==='faq'){to(u==='faq'?n-1:i+(u==='next'?1:-1));q('.gb .go').focus({preventScroll:true})}else end()};d.oncancel=()=>{see();setTimeout(()=>d.remove())};
  document.body.append(d);d.showModal();if(at==='faq')q('.gq details')?.setAttribute('open','');to(i,1);q('.gb .go').focus({preventScroll:true});
  if(window.ResizeObserver)new ResizeObserver(()=>{if(B.clientWidth&&B.clientWidth!==w){w=B.clientWidth;to(i,1)}}).observe(B);
  /* 화면 크기가 잠깐 바뀌었다 돌아오면 넘긴 자리만 틀어져서 다른 장으로 읽힌다. 크기가 바뀔 때마다 지금 장의 자리로 되돌린다 */
  const fit=()=>{if(!d.isConnected)return removeEventListener('resize',fit);if(B.clientWidth){w=B.clientWidth;to(i,1)}};addEventListener('resize',fit)};
function vClub(){
  const c=stats('').find(x=>x.id===S.me),W_=Object.entries(D.wait||{}),NW=op()?mlist().filter(m=>m.joined&&!m.op&&m.id!==S.me&&Date.now()-Date.parse(m.joined)<7*864e5).sort((a,b)=>b.joined.localeCompare(a.joined)):[],
    ago=t=>{const n=Math.round((Date.parse(day())-Date.parse(day(new Date(t))))/864e5);return n<=0?'오늘':n===1?'어제':n+'일 전'};
  return`${tierCard(S.me)}${c?'<p class="soft" style="margin:0 0">정기전 점수와 운영진이 승인한 벙 점수가 들어오면 에버가 저절로 바뀌어요.</p>':`<div class="card"><label>내 에버<input id="myavg" ${NUM} value="${esc(M[S.me].a)}"></label><button data-a="myavg" class="go wide">내 에버 저장</button><span class="soft" style="margin-top:8px">처음 한 번만 적으면 돼요. 정기전 점수가 들어오면 그때부터 저절로 바뀌어요.</span></div>`}
  ${op()&&W_.length?`<h2>본인 확인을 기다리는 사람 ${W_.length}명</h2>${W_.map(([id,m])=>`<div class="card"><div class="man">${face(m.n)}<span><b class="ct">${esc(m.n)}</b>${D.info[id]&&!m.prior?`<span class="soft">${born(D.info[id])}${D.info[id].phone?', '+tel(D.info[id].phone):''}</span>`:''}</span></div>${m.prior?`<p class="${m.prior==='same'?'soft':'err'}" style="margin-top:8px">명단에 있던 이름이에요. ${m.prior==='same'?'적은 연락처도 명단과 같아요.':m.prior==='diff'?'적은 번호나 생년월일이 명단과 달라요. 본인인지 물어보고 승인해 주세요.':'명단에 연락처가 없어서 본인인지 물어보고 승인해 주세요.'}${m.op?' 승인하면 운영진 권한도 생겨요.':''}</p>`:'<p class="soft" style="margin-top:8px">운영진 확인을 기다리고 있어요. 모르는 사람이면 거절해 주세요.</p>'}<div class="yn"><button data-a="deny" data-v="${esc(id)}">거절</button><button class="go" data-a="approve" data-v="${esc(id)}">가입 승인</button></div></div>`).join('')}`:''}
  ${NW.length?`<h2>새로 가입한 회원 ${NW.length}명</h2><p class="soft" style="margin:0 0 12px">가입하면 승인 없이 바로 써요. 지난 7일 동안 가입한 회원이에요. 모르는 사람이면 내보내 주세요.</p>${NW.map(m=>`<div class="card man">${ava(m.id,m.n,avg(m.id))}<span><b class="ct">${esc(m.n)}</b><span class="soft">${ago(m.joined)} 가입${m.fresh?'':', 명단에 있던 이름'}</span></span><button data-a="kick" data-v="${esc(m.id)}">내보내기</button></div>`).join('')}`:''}
  ${P.sup?`<div class="card man" style="margin-top:16px"><span><b class="ct">폰 알림</b><span class="soft">${P.on?'팀, 낼 돈, 대회 접수를 알려 드려요':'지금은 꺼져 있어요'}</span></span><button data-a="${P.on?'pushoff':'pushon'}" class="${P.on?'':'go2'}">${P.on?'끄기':'켜기'}</button></div>`:LIVE&&!gst()&&!(matchMedia('(display-mode: standalone)').matches||navigator.standalone)?'<p class="soft" style="margin:16px 0 0">폰 알림은 앱을 홈 화면에 추가한 뒤 이 메뉴에서 켤 수 있어요.</p>':''}<button data-a="info" class="wide" style="margin-top:${P.sup?8:16}px">${X.ready()?"내 정보와 프로필 사진":"내 정보"}</button>${gst()||!simM.on()?'':'<button data-a="thr" class="wide" style="margin-top:8px">내 투구 (PAP, RPM, 구속)</button>'}${gst()?'':'<button data-a="newsl" class="wide" style="margin-top:8px">업데이트 내용</button>'}
  ${op()?`<button class="card line" data-a="list" style="margin-top:16px"><span><b class="ct">회원 ${Object.keys(M).length}명</b><span class="soft">명단 보기, 고치기, 회원 추가</span></span><span class="go2">보기</span></button><div class="card" id="minv"><b class="ct">회원 초대 링크</b><span class="soft">이 링크로 들어온 사람만 가입할 수 있어요. 새 회원에게 카톡으로 보내거나, 옆에 있으면 초대 QR을 보여 주세요. 링크와 QR은 보낸 날부터 7일 동안 쓸 수 있고, 그 뒤에는 저절로 막혀요. 이미 가입한 회원은 그대로 써요.</span><button class="wide key" data-a="minvite">초대 링크 보내기</button><button class="wide" data-a="mqr" aria-expanded="${!!qrv}">${qrv?'초대 QR 닫기':'초대 QR 보기'}</button>${qrv?qrBox():''}<button class="wide" data-a="mreinvite">보낸 링크 지금 모두 막기</button><input id="mlink" readonly hidden aria-label="회원 초대 링크" style="margin-top:8px"></div>`:`<h2>회원 ${Object.keys(M).length}명</h2><div class="list">${mlist().map(m=>{const v=avg(m.id);return`<button class="man" data-a="who" data-v="${esc(m.id)}">${ava(m.id,m.n,v)}<span><b>${esc(m.n)}</b><span class="soft">${v?tname(v):'에버 없음'}${m.op?' 운영진':''}${LIVE&&!m.on?' 아직 가입 전':''}</span></span><span class="n">${v?one(v):''}</span></button>`}).join('')}</div>`}
  ${op()?'<button data-a="xls" class="wide" style="margin-top:16px">점수와 회비 엑셀로 받기</button><p class="soft" style="margin:8px 0 0">연락처와 생년월일은 들어가지 않아요.</p>':''}
  ${LIVE?`<button data-a="logout" class="wide" style="margin-top:${op()?8:16}px">로그아웃</button>`:''}`;
}
/* 엑셀 파일. 압축하지 않은 묶음(zip) 안에 표 세 장을 글자 그대로 넣는다. 첫 줄은 고정하고 거르기를 켠다 */
function xlsx(T){const E_=new TextEncoder(),X_=t=>String(t).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',N='http://schemas.openxmlformats.org/',C=i=>String.fromCharCode(65+i),
    ct=[],F=[],add=(n,t)=>F.push([n,E_.encode(H+t)]);
  T.forEach(([n,R],i)=>{const W=R[0].map((_,c)=>Math.min(30,Math.max(...R.map(r=>[...String(r[c]??'')].reduce((a,x)=>a+(x>'~'?2:1),0)))+2)),ref=`A1:${C(R[0].length-1)}${R.length}`;ct.push(`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
    add(`xl/worksheets/sheet${i+1}.xml`,`<worksheet xmlns="${N}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${i?'':' tabSelected="1"'}><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${W.map((w,c)=>`<col min="${c+1}" max="${c+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${R.map((r,y)=>`<row r="${y+1}">${r.map((v,c)=>v===''||v==null?'':typeof v==='number'?`<c r="${C(c)}${y+1}"><v>${v}</v></c>`:`<c r="${C(c)}${y+1}" t="inlineStr"${y?'':' s="1"'}><is><t xml:space="preserve">${X_(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData><autoFilter ref="${ref}"/></worksheet>`)});
  add('xl/workbook.xml',`<workbook xmlns="${N}spreadsheetml/2006/main" xmlns:r="${N}officeDocument/2006/relationships"><sheets>${T.map(([n],i)=>`<sheet name="${X_(n)}" sheetId="${i+1}" r:id="r${i+1}"/>`).join('')}</sheets></workbook>`);
  add('xl/styles.xml',`<styleSheet xmlns="${N}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
  const rel=L=>`<Relationships xmlns="${N}package/2006/relationships">${L.map(([i,t,g])=>`<Relationship Id="${i}" Type="${N}officeDocument/2006/relationships/${t}" Target="${g}"/>`).join('')}</Relationships>`;
  add('xl/_rels/workbook.xml.rels',rel([...T.map((_,i)=>['r'+(i+1),'worksheet',`worksheets/sheet${i+1}.xml`]),['rs','styles','styles.xml']]));add('_rels/.rels',rel([['r1','officeDocument','xl/workbook.xml']]));
  add('[Content_Types].xml',`<Types xmlns="${N}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ct.join('')}</Types>`);
  F.unshift(F.pop());const crc=b=>{let c=-1;for(const x of b){c^=x;for(let k=0;k<8;k++)c=c>>>1^(c&1?0xedb88320:0)}return~c>>>0},out=[],cd=[];let at=0;
  const rec=(sig,L)=>{const b=new Uint8Array(L.reduce((a,x)=>a+x[0],4)),v=new DataView(b.buffer);v.setUint32(0,sig,true);let o=4;for(const[n,x]of L){n===4?v.setUint32(o,x,true):v.setUint16(o,x,true);o+=n}return b};
  for(const[n,b]of F){const nb=E_.encode(n),c=crc(b),h=[[2,20],[2,0x800],[2,0],[2,0],[2,0x5821],[4,c],[4,b.length],[4,b.length],[2,nb.length],[2,0]];out.push(rec(0x04034b50,h),nb,b);cd.push(rec(0x02014b50,[[2,20],...h,[2,0],[2,0],[2,0],[4,0],[4,at]]),nb);at+=30+nb.length+b.length}
  const cl=cd.reduce((a,b)=>a+b.length,0);return new Blob([...out,...cd,rec(0x06054b50,[[2,0],[2,0],[2,F.length],[2,F.length],[4,cl],[4,at],[2,0]])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
function sheets(){const A=evs().sort((a,b)=>b.date.localeCompare(a.date)),G=Math.max(3,...A.map(e=>+e.games||0)),st={ok:'확인됨',sent:'보냈다고 함'},s1=[['날짜','일정','종류','이름','구분','팀',...Array.from({length:G},(_,g)=>`${g+1}게임`),'핸디(게임당)','합계','평균']],s3=[['종류','이름','날짜/기한','회원','금액','상태']];
  for(const e of A)for(const p of pl(e)){const c=calc(e,p);if(!c.c)continue;s1.push([e.date,e.title||e.kind,e.kind,p.n,p.guest?'게스트':'회원',e.teams&&!isRot(e)&&p.team!=null?TN(p.team):'',...Array.from({length:G},(_,g)=>{const x=p.s?.['g'+g];return g<e.games&&good(x)?+x:''}),+p.h||0,c.t,Math.round(c.raw/c.c*10)/10])}
  for(const b of Object.values(D.bills).sort((a,b)=>(b.at||0)-(a.at||0)))for(const[i,v]of Object.entries(b.p))s3.push(['회비',b.t,b.due||'',nm(i),+b.amt||0,st[v]||'아직']);
  for(const e of A){const f=feeOf(e);if(f)for(const i of new Set([...yes(e),...Object.keys(e.pay||{})]))s3.push(['참가비',e.title||e.kind,e.date,nm(i),f,st[e.pay?.[i]]||'아직'])}
  const q=stats(''),at=attend('');return[['점수',s1],['회원',[['이름','권한','티어','에버','게임 수','하이게임','참석 횟수'],...mlist().map(m=>{const x=q.find(y=>y.id===m.id),v=avg(m.id);return[m.n,m.op?'운영진':'회원',v?tier(v).n:'',v?Math.round(v*10)/10:'',x?.c||0,x?.hi||'',at.find(y=>y.id===m.id)?.ev||0]})]],['회비',s3]]}
async function give(f){if(/iPhone|iPad|Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1&&navigator.canShare?.({files:[f]}))return navigator.share({files:[f]}).catch(()=>{});const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
async function giveXls(){if(!op())return;const b=xlsx(sheets());await give(new File([b],`TeamCODE_기록_${day()}.xlsx`,{type:b.type}));toast('엑셀 파일을 만들었어요. 다운로드에서 열어 보세요.',0,1)}
const sig=()=>S.eid&&E[S.eid]?JSON.stringify([S.eid,{...E[S.eid],players:0,ac:0},pl(E[S.eid]).map(p=>[p.id,p.n,p.h,p.team,p.t])]):'';
let last='';
/* 움직임. 화면이 바뀔 때, 누른 버튼, 새로 이긴 사람만 움직인다. 폰에서 동작 줄이기를 켜면 움직이지 않는다 */
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,mv=(o,k,t,x)=>{if(o?.animate&&!still())o.animate(k,{duration:t,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards',...x})};
let spot=null,tapped=null,wins={},swDir=0,swAt=-1;
const ORD={tab:['home','game','bill','rank','club'],view:['join','names','score','result','mini','side']};
const CROWN='<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M4 28 1 7l12 8L24 1l11 14 12-8-3 21z" fill="#f5c451"/><path d="M4 28h40v5H4z" fill="#c98f1f"/><circle cx="24" cy="21" r="3" fill="#fff"/></svg>';
const champ=(key,l,n,v,x='')=>`<div class="champ" data-cheer="${esc(key)}">${CROWN}<span class="soft">${l}</span><b>${esc(n)}</b>${v?`<span class="gold">${v}</span>`:''}${x}</div>`;
function confetti(){if(still())return;const o=document.createElement('div');o.className='cf';o.setAttribute('aria-hidden','true');document.body.append(o);const C=['#f5c451','#fff','#ffe08a','#7cc4ff','#ff8a75'];
  for(let i=0;i<70;i++){const p=document.createElement('i'),x=(i*61.8)%100,d=((i*37)%100-50)*2.4;p.style.cssText=`left:${x}%;background:${C[i%5]};${i%3?'':'border-radius:50%;'}`;o.append(p);mv(p,[{transform:'translate(0,-6vh) rotate(0)',opacity:1},{opacity:1,offset:.75},{transform:`translate(${d}px,${72+(i*13)%34}vh) rotate(${360+(i*53)%540}deg)`,opacity:0}],1700+(i*29)%900,{delay:(i*17)%450,easing:'cubic-bezier(.25,.5,.5,1)'})}
  setTimeout(()=>o.remove(),3200)}
function cheer(){const o=document.querySelector('[data-cheer]');if(!o)return;let L=[];try{L=JSON.parse(localStorage.getItem('tc-cheer')||'[]')}catch(e){}const N=[...document.querySelectorAll('[data-cheer]')].filter(x=>!L.includes(x.dataset.cheer));if(!N.length)return;
  try{localStorage.setItem('tc-cheer',JSON.stringify([...L,...N.map(x=>x.dataset.cheer)].slice(-200)))}catch(e){}
  N.forEach(x=>{mv(x,[{opacity:0,transform:'scale(.7)'},{transform:'scale(1.06)',offset:.65},{opacity:1,transform:'none'}],650,{delay:250});mv(x.querySelector('svg'),[{transform:'translateY(-40px) rotate(-18deg)',opacity:0},{transform:'none',opacity:1}],700,{delay:550,easing:'cubic-bezier(.3,1.6,.5,1)'})});confetti()}
/* 시작 화면: 로고가 나온 뒤 첫 화면이 준비되면 걷힌다. 누르면 기다리지 않는다. 늦어도 5초 뒤에는 걷힌다 */
const on1=()=>!!spot;
/* 새 버전을 받으려고 다시 열 때, 보던 화면을 그대로 이어서 연다. 다시 열어도 되는 때인지는 idle 이 정한다 */
const AT=(()=>{try{const a=JSON.parse(sessionStorage.getItem('tc-at')||'null');sessionStorage.removeItem('tc-at');return a&&Date.now()-a.t<60000?a:null}catch(e){return null}})();
window.idle=()=>!Object.values(Y.draft).some(x=>x.trim())&&(!$('myavg')||$('myavg').value===String(M[S.me]?.a??''))&&!S.f&&!hold&&!lock&&!Object.keys({...pend,...busy}).length&&!document.querySelector('dialog[open]')&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||'')&&![...V.querySelectorAll('form input')].some(x=>x.value);
window.keep=()=>{const{me,f,...s}=S;try{sessionStorage.setItem('tc-at',JSON.stringify({t:Date.now(),s:store?s:null,y:scrollY}))}catch(e){}};
const T0=Date.now()-(AT?5000:0);let up,opened=new Promise(r=>up=r),spMs=1750,spGo=0;
const reveal=()=>{const o=$('splash');if(!o||reveal.on)return;reveal.on=1;const go=()=>{if(reveal.out)return;reveal.out=1;o.classList.add('out');up();if(on1())ever();[...V.children].slice(0,10).forEach(x=>mv(x,[{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],340,{delay:80}));setTimeout(()=>o.remove(),450)};spGo?go():(reveal.go=go,setTimeout(go,Math.max(0,(still()?500:spMs)-(Date.now()-T0))))};
$('splash')?.addEventListener('click',()=>{spGo=1;reveal.go?.()});
setTimeout(()=>reveal(),2300);
/* 불러오는 동안 보이는 뼈대는 index.html 의 첫 화면을 그대로 쓴다 */
const skel=V.innerHTML;logoDots();
/* 알림 배지 */
const nb=n=>n?`<i class="nb" aria-label="알림 ${n}개">${n>99?'99+':n}</i>`:'';
const sentIn=e=>op()?Object.values(e.pay||{}).filter(x=>x==='sent').length:0;
const asks=e=>host(e)?Object.values(e.sides||{}).filter(s=>!s.off&&s.t&&s.open).reduce((n,s)=>n+Object.keys(s.p||{}).filter(i=>s.p[i]&&!s.fee?.[i]).length,0):0;
let bw={};
function badges(){
  const k='tc-new-'+S.me,ids=next().map(e=>e.id);let old=[];try{old=JSON.parse(localStorage.getItem(k)||'[]')}catch(e){}
  if(S.tab==='game'){old=ids;try{localStorage.setItem(k,JSON.stringify(ids))}catch(e){}}
  const N={game:evs().filter(e=>e.by!==S.me&&e.date>=day()&&!old.includes(e.id)).length+evs().reduce((n,e)=>n+sentIn(e)+(e.date>=day()?asks(e):0),0),bill:mine().filter(b=>b.p[S.me]!=='sent').length+dues().filter(e=>e.pay?.[S.me]!=='sent').length+(op()?Object.values(D.bills).reduce((n,b)=>n+Object.values(b.p).filter(x=>x==='sent').length,0):0),club:op()?Object.keys(D.wait||{}).length:0,idea:Q_.open()};
  for(const v in N)document.querySelectorAll(`nav [data-v=${v}],header .row [data-v=${v}]`).forEach(b=>{b.querySelector('.nb')?.remove();b.insertAdjacentHTML('beforeend',nb(N[v]));if(N[v]>(bw[v]||0))mv(b.querySelector('.nb'),[{transform:'scale(0)'},{transform:'scale(1.35)'},{transform:'none'}],420)});bw=N}
/* Rolling numbers: 바뀐 자리만 굴러간다. 글자 하나하나를 세로 띠로 만들고, 다 굴러가면 원래 글자로 되돌린다 */
function roll(o,a,b){
  a=String(a).padStart(b.length);const w=document.createElement('span'),up=parseFloat(a)<=parseFloat(b);w.className='rw';w.setAttribute('role','img');w.setAttribute('aria-label',b);
  if(o.firstChild)o.firstChild.replaceWith(b);else o.append(b);if(still())return;let n=0;
  [...b].forEach((c,i)=>{const x=+a[a.length-b.length+i]||0,y=+c;if(!/\d/.test(c)||x===y){w.append(c);return}
    const k=(up?y-x+10:x-y+10)%10,L=Array.from({length:k+1},(_,j)=>(x+(up?j:10-j))%10);if(!up)L.reverse();
    const d=document.createElement('span'),t=document.createElement('span'),far=`translateY(${-100*k/(k+1)}%)`;d.className='rl';d.innerHTML=`<span>${c}</span>`;t.innerHTML=L.map(q=>`<i>${q}</i>`).join('');d.append(t);w.append(d);n++;
    t.style.transform=up?far:'none';mv(t,[{transform:up?'none':far},{transform:up?far:'none'}],620,{delay:(b.length-1-i)*70,easing:'cubic-bezier(.2,.75,.2,1)'})});
  if(!n)return;o.firstChild.replaceWith(w);setTimeout(()=>{if(w.isConnected)w.replaceWith(b)},640+b.length*70)}
/* 내 에버는 앱을 켜고 처음 볼 때와 값이 바뀌었을 때만 굴러간다 */
let evers={};
function ever(){if(!reveal.out||S.f)return;const o=S.tab==='home'?V.querySelector('.tc>.man>.n'):S.tab==='rank'&&S.rv!=='rank'?V.querySelector('.tc .big'):null,t=o?.firstChild;if(t?.nodeType!==3)return;
  const k=S.tab+S.me,v=t.data;if(evers[k]!==v)roll(o,evers[k]??v.replace(/\d/g,'0'),v);evers[k]=v}
/* Morph: 저장이 되는 버튼은 동그란 스피너로 줄어들고 체크로 끝난다. 그동안 다른 소식이 와도 화면을 다시 그리지 않는다 */
let hold=0;const MO=new Set('evsave attsave psave start bsave acsave nsave msave isave ssave thsave thosave xsave psub fsave lsave myavg epay sent'.split(' ')),nap=t=>new Promise(r=>setTimeout(r,t));
function morph(b,any){if(!b?.isConnected||still()||!any&&(!MO.has(b.dataset.a)||b.textContent.includes('취소')))return;
  const h=b.offsetHeight/2,t0=Date.now(),full='inset(0 0 round 14px)',dot=`inset(0 calc(50% - ${h}px) round ${h}px)`;hold++;b.style.clipPath=dot;b.classList.add('mo','busy');mv(b,[{clipPath:full},{clipPath:dot}],260);
  return async ok=>{await nap(Math.max(0,320-(Date.now()-t0)));hold--;
    if(ok){b.classList.remove('busy');b.insertAdjacentHTML('beforeend',CK);mv(b.lastChild,[{transform:'scale(.4)'},{transform:'scale(1.2)',offset:.6},{transform:'none'}],320);mv(b.lastChild.querySelector('path'),[{strokeDashoffset:1},{strokeDashoffset:0}],260,{delay:60});hold++;await nap(420);hold--}
    else{b.classList.remove('busy','mo');b.style.clipPath='';mv(b,[{clipPath:dot},{clipPath:full}],240);if(dirty)incoming()}}}
/* Shared element: 목록의 작은 뱃지가 그 자리에서 커져 큰 뱃지가 되고, 돌아가면 다시 작아진다 */
let fly=false;
function shared(r,to){if(!r||!to||still())return;const R=to.getBoundingClientRect();if(!R.width||R.bottom<0||R.top>innerHeight)return;
  const c=to.cloneNode(true);c.classList.add('fly');c.setAttribute('aria-hidden','true');c.style.cssText=`left:${R.left}px;top:${R.top}px;width:${R.width}px;height:${R.height}px`;document.body.append(c);to.style.visibility='hidden';
  c.animate([{transform:`translate(${r.left-R.left}px,${r.top-R.top}px) scale(${r.width/R.width},${r.height/R.height})`},{transform:'none'}],{duration:440,easing:'cubic-bezier(.3,.9,.25,1)'}).onfinish=()=>{c.remove();to.style.visibility=''}}
/* Staggering: 일정, 랭킹, 회원 목록의 줄만 차례로 나온다 */
const rows=()=>S.f?[]:S.tab==='game'&&!S.eid?[...V.querySelectorAll('[data-a=open]')]:S.tab==='club'||S.tab==='rank'&&S.rv==='rank'&&!S.pid&&!S.sea?[...V.querySelectorAll('.list>*')]:[];
/* 세그먼트 컨트롤: 고른 표시가 옛 자리에서 새 자리로 미끄러진다 */
let thumbs={};
function segs(){const now={};document.querySelectorAll('#tabs:not([hidden]),#v .seg:not(.mk):not(.tg)').forEach(s=>{const f=s.querySelector('button'),b=s.querySelector('button.on');if(!b)return;const k=s.id+f.dataset.a+(f.dataset.k||'')+(s.id?f.dataset.v:''),r=now[k]={x:b.offsetLeft,y:b.offsetTop,w:b.offsetWidth},o=thumbs[k];if(o)s.dataset.keep=1;if(!o||still()||o.x===r.x&&o.y===r.y)return;
  const i=document.createElement('i');i.className='th';i.style.cssText=`left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${b.offsetHeight}px`;s.append(i);b.classList.add('sl');mv(b,[{color:'#a9acb5'},{color:'#16171b'}],240);i.animate([{transform:`translate(${o.x-r.x}px,${o.y-r.y}px)`,width:o.w+'px'},{transform:'none',width:r.w+'px'}],{duration:300,easing:'cubic-bezier(.3,1.2,.4,1)'}).onfinish=()=>{i.remove();b.classList.remove('sl')}});thumbs=now}
/* 한 화면에 하나씩만 쓰는 큰 움직임. 화면이 다시 그려져도 이어지도록 시작한 때를 적어 두고 그만큼 건너뛴다. 동작 줄이기를 켜면 모두 멈춘다 */
const moR={},moRun=(k,x={})=>{moR[k]={t:Date.now(),...x}},moAt=(k,ms)=>{const r=moR[k];if(!r)return-1;const t=Date.now()-r.t;if(t>=ms){delete moR[k];return-1}return t};
const mGo=(o,k,ms,at,x)=>{if(!o?.animate||still())return;const a=o.animate(k,{duration:ms,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both',...x});a.currentTime=at;a.onfinish=()=>o.isConnected&&!o.classList.contains('bk_')&&a.cancel();return a};
/* 시작 화면: 공이 레인을 굴러가 스트라이크, 핀이 조각나 흩어졌다가 그 조각이 팀 로고로 모인다 (파티클 → 글자). 누르면 바로 넘어간다 */
function logoDots(){
  const HIT=800,LOGO=2100,o=$('splash'),im=o?.querySelector('.sm img');if(!im||still()||AT)return;spMs=2700;
  const run=()=>{if(!im.naturalWidth||!o.isConnected)return;const R={width:im.offsetWidth,height:im.offsetHeight},W=o.clientWidth,H=o.clientHeight,q=Math.min(2,devicePixelRatio||1),x0=(W-R.width)/2,y0=(H-R.height)/2;if(!R.width)return;
    const s=document.createElement('canvas'),st=1.8,w=s.width=Math.round(R.width/st),h=s.height=Math.round(R.height/st),g=s.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,w,h);let D;try{D=g.getImageData(0,0,w,h).data}catch(e){return}
    const P=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(D[i+3]>110)P.push([x0+x*st,y0+y*st,`rgb(${D[i]},${D[i+1]},${D[i+2]})`])}if(P.length<100)return;
    const cv=document.createElement('canvas');cv.width=W*q;cv.height=H*q;cv.style.cssText='position:absolute;inset:0;width:100%;height:100%';const c=cv.getContext('2d');o.append(cv);o.classList.add('dots_');
    /* 레인은 1미터를 1로 놓고 원근으로 그린다. 핀은 6미터 앞, 로고가 나올 자리에 선다 */
    const U=Math.min(W*.6,270),F=U*6,by=H/2+U*.34,hz=by-U*1.25,pr=(x,y,z)=>[W/2+x*F/z,hz+(1.25-y)*F/z,F/z],lin=(...a)=>{const G=c.createLinearGradient(a[0],a[1],a[2],a[3]);a[4].forEach((k,i)=>G.addColorStop(a[5]?a[5][i]:i/(a[4].length-1),k));return G};
    const pins=[];for(let r=3;r>=0;r--)for(let k=0;k<=r;k++){const X=(k-r/2)*.305,Z=6+r*.264,p=pr(X,0,Z),d=Math.hypot(X-.05,r*.264);pins.push({x:p[0],y:p[1],s:p[2]*.52,t:HIT+d*150,dx:X})}
    const pin=new Path2D('M-.085 0C-.16-.12-.165-.3-.13-.42C-.09-.55-.06-.6-.06-.7C-.06-.76-.09-.8-.09-.87C-.09-.96-.05-1 0-1C.05-1 .09-.96 .09-.87C.09-.8 .06-.76 .06-.7C.06-.6 .09-.55 .13-.42C.165-.3 .16-.12 .085 0Z');
    const half=y=>y<.12?.1+y*.45:y<.42?.155:y<.6?.155-(y-.42)*.5:y<.76?.06:.085,rnd=(i,n)=>{const v=Math.sin(i*12.9898+n*78.233)*43758.5453;return v-Math.floor(v)};
    const A_=P.map((p,i)=>{const n=pins[(rnd(i,1)*10)|0],v=rnd(i,2),u=(rnd(i,3)*2-1)*half(v),big=i%7===0,a=rnd(i,5)*6.283,sp=(.35+rnd(i,6)*1.5)*U;
      return{x:n.x+u*n.s,y:n.y-v*n.s,t:n.t,vx:Math.cos(a)*sp*1.35+(u*3+n.dx*1.6)*U,vy:Math.sin(a)*sp-U*1.15,p,d:rnd(i,7)*230,c:v>.66&&v<.7||v>.73&&v<.77?'#d8343a':u>.05?'#b9b5ab':'#f6f2e8',z:big?3.5+rnd(i,8)*6:1.8,a,w:(rnd(i,9)-.5)*22,big}});
    /* 공: 점마다 빛을 계산하는 진짜 구. 무늬(검정과 금색 마블, 손가락 구멍, 반대쪽 흰 로고)는 팔면체로 펼쳐 한 번만 만들고, 매 장면 회전한 자리의 색을 일곱 번 섞어 도는 번짐을 낸다 (0.8초에 32라디안, 380RPM쯤) */
    const N=148,TX=192,tx=new Float32Array(TX*TX*3),nm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
    const HO=[[-.15,.3,1],[.15,.3,1],[0,-.72,.85]].map(nm),PN=nm([.12,.25,-1]);
    for(let j=0;j<TX;j++)for(let i=0;i<TX;i++){let x=(i+.5)/TX*2-1,y=(j+.5)/TX*2-1;const z=1-Math.abs(x)-Math.abs(y);if(z<0){const a=x;x=(1-Math.abs(y))*(a<0?-1:1);y=(1-Math.abs(a))*(y<0?-1:1)}const l=Math.hypot(x,y,z),X=x/l,Y=y/l,Z=z/l;
      let a=X*1.1+.7,b=Y*1.1,e=Z*1.1+.3;for(let k=1;k<4;k++){const f=k*1.7,m=.85/k,A=a+Math.sin(b*f+k)*m,B=b+Math.sin(e*f+k*2.1)*m,C=e+Math.sin(a*f+k*3.7)*m;a=A;b=B;e=C}
      const v=Math.sin(a*2.6+b*1.3),g=sm(.25,.95,v),hot=sm(.86,1,v),br=sm(-.7,.3,Math.sin(e*2.2-a));let r=13+34*br+165*g+45*hot,G=11+19*br+112*g+62*hot,B_=14+6*br+22*g+80*hot,d=X*PN[0]+Y*PN[1]+Z*PN[2];
      {const q=sm(.955,.985,d);r+=(250-r)*q;G+=(238-G)*q;B_+=(208-B_)*q}for(const h of HO){d=X*h[0]+Y*h[1]+Z*h[2];if(d>.985){const q=sm(.985,.9885,d);r=r*(1-q)+70*(1-q)*q*4;G=G*(1-q)+60*(1-q)*q*4;B_=B_*(1-q)+45*(1-q)*q*4}}
      const o=(j*TX+i)*3;tx[o]=r;tx[o+1]=G;tx[o+2]=B_}
    /* 변하지 않는 빛: 위쪽 조명, 천장 등 두 줄과 레인이 비치는 광택, 아래쪽 그늘 */
    const bc=document.createElement('canvas');bc.width=bc.height=N;const bx=bc.getContext('2d'),bi=bx.createImageData(N,N),px=[];
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+.5)/N*2-1,y=1-(j+.5)/N*2,rr=x*x+y*y,rad=Math.sqrt(rr);if(rad>=1)continue;const z=Math.sqrt(1-rr),dif=.2+1.05*Math.max(0,x*-.36+y*.72+z*.59)**1.15,rx=2*z*x,ry=2*z*y,rz=2*z*z-1,fr=.05+.6*(1-z)**4;
      const lamp=ry>.25?(sm(.13,.05,Math.abs(rx+.42))+.75*sm(.1,.04,Math.abs(rx-.2)))*sm(.25,.55,ry)*sm(.99,.9,ry):0,wood=ry<0?sm(0,-.5,ry)*(.55+.45*Math.max(0,-rz)):0,gl=Math.exp(-((x+.34)**2+(y-.46)**2)*60),ao=1-.62*sm(-.35,-1,y);
      px.push((j*N+i)*4,x,y,z,dif*ao,255*(lamp*(.34+fr)+gl*.55)+wood*(38+190*fr),250*(lamp*(.33+fr)+gl*.52)+wood*(23+120*fr),232*(lamp*(.3+fr)+gl*.46)+wood*(9+52*fr),255*Math.min(1,(1-rad)*N/2))}
    const L=new Float32Array(px),bd=bi.data;
    /* 지금 놓인 방향에 그사이 돈 만큼만 이어 붙여서, 축이 바뀌어도 공이 비틀리지 않고 구른다 */
    const rot=(n,a)=>{const c=Math.cos(a),s=Math.sin(a),t=1-c,[x,y,z]=n;return[t*x*x+c,t*x*y-s*z,t*x*z+s*y,t*x*y+s*z,t*y*y+c,t*y*z-s*x,t*x*z-s*y,t*y*z+s*x,t*z*z+c]},mul=(a,b)=>a.map((_,i)=>{const r=(i/3|0)*3,k=i%3;return a[r]*b[k]+a[r+1]*b[k+3]+a[r+2]*b[k+6]});
    let ori=rot([1,0,0],-1.2),was=0;
    const spin=(w,ph)=>{const n=[-Math.cos(ph),Math.sin(ph),0];ori=mul(ori,rot(n,was-w));was=w;const T=[0,1,2,3,4,5,6].map(k=>mul(ori,rot(n,k*.065)));
      for(let i=0;i<L.length;i+=9){const x=L[i+1],y=L[i+2],z=L[i+3];let r=0,g=0,b=0;for(let k=0;k<7;k++){const m=T[k];let X=m[0]*x+m[1]*y+m[2]*z,Y=m[3]*x+m[4]*y+m[5]*z;const Z=m[6]*x+m[7]*y+m[8]*z,l=Math.abs(X)+Math.abs(Y)+Math.abs(Z);X/=l;Y/=l;if(Z<0){const a=X;X=(1-Math.abs(Y))*(a<0?-1:1);Y=(1-Math.abs(a))*(Y<0?-1:1)}
          const o=(Math.min(TX-1,(Y+1)*TX/2|0)*TX+Math.min(TX-1,(X+1)*TX/2|0))*3;r+=tx[o];g+=tx[o+1];b+=tx[o+2]}
        const p=L[i],d=L[i+4]/7;bd[p]=r*d+L[i+5];bd[p+1]=g*d+L[i+6];bd[p+2]=b*d+L[i+7];bd[p+3]=L[i+8]}bx.putImageData(bi,0,0)};
    const ez=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,cl=t=>Math.max(0,Math.min(1,t));let t0;
    const f=now=>{t0??=now;const t=now-t0;if(!o.isConnected||t>LOGO+240)return cv.remove();c.setTransform(q,0,0,q,0,0);c.clearRect(0,0,W,H);
      const k=t-HIT,sh=k>0&&k<300?(1-k/300)*7:0,la=cl(t/140)*(1-cl((t-1220)/420));c.translate(Math.sin(t*.09)*sh,Math.cos(t*.13)*sh);
      if(la>0){c.globalAlpha=la;const a=pr(-.53,0,1),b=pr(.53,0,1),d=pr(.53,0,7.3),e=pr(-.53,0,7.3);
        const gu=[pr(-.78,0,1),pr(.78,0,1),pr(.78,0,7.3),pr(-.78,0,7.3)];c.fillStyle=lin(0,e[1],0,H,['#1a1712','#08080a']);c.beginPath();gu.forEach((v,i)=>i?c.lineTo(v[0],v[1]):c.moveTo(v[0],v[1]));c.fill();
        c.fillStyle=lin(0,e[1],0,H*1.05,['#e0ac62','#a97435','#3a2711'],[0,.35,1]);c.beginPath();[a,b,d,e].forEach((v,i)=>i?c.lineTo(v[0],v[1]):c.moveTo(v[0],v[1]));c.fill();
        c.strokeStyle='rgba(40,22,6,.28)';c.lineWidth=1;c.beginPath();for(let i=1;i<13;i++){const x=-.53+i*1.06/13,m=pr(x,0,1),n=pr(x,0,7.3);c.moveTo(m[0],m[1]);c.lineTo(n[0],n[1])}c.stroke();
        c.fillStyle='rgba(60,30,8,.75)';for(let i=-3;i<4;i++){const z=3.1-Math.abs(i)*.16,m=pr(i*.135,0,z+.2),n=pr(i*.135-.022,0,z),l=pr(i*.135+.022,0,z);c.beginPath();c.moveTo(m[0],m[1]);c.lineTo(n[0],n[1]);c.lineTo(l[0],l[1]);c.fill()}
        for(const p of pins)if(t<p.t){c.save();c.translate(p.x,p.y);c.scale(p.s,p.s);c.globalAlpha=la*.2;c.save();c.scale(1,-.55);c.fillStyle='#fff';c.fill(pin);c.restore();c.globalAlpha=la;c.fillStyle=lin(-.16,0,.16,0,['#d8d3c6','#fffdf6','#f0ebde','#8f8a80'],[0,.35,.65,1]);c.fill(pin);c.clip(pin);c.fillStyle='#d8343a';c.fillRect(-.2,-.7,.4,.035);c.fillRect(-.2,-.77,.4,.035);c.restore()}
      }
      /* 오른쪽에서 휘어 들어와 1번과 3번 사이로. 앞으로 구르되 축이 23도쯤 기울었다가 핀 앞에서 거의 선다 */
      const u=t/HIT;if(u<1.3&&la>0){const z=1.5+4.4*u,x=u<1?.05+.07*(1-u)+.24*Math.sin(Math.PI*u**1.3):.05-(u-1)*.3,m=pr(x,.14,z),n=pr(x,0,z),r=.14*m[2],v=la*(1-cl((u-1.05)/.25));spin(u*32,.4-.3*cl(u));
        c.globalAlpha=v*.2;c.save();c.translate(n[0],n[1]);c.scale(1,-.8);c.drawImage(bc,-r,-r*2,r*2,r*2);c.restore();
        const S=c.createRadialGradient(0,0,0,0,0,1);S.addColorStop(0,'rgba(10,5,0,.85)');S.addColorStop(.45,'rgba(10,5,0,.5)');S.addColorStop(1,'rgba(10,5,0,0)');c.globalAlpha=v;c.save();c.translate(n[0]+r*.08,n[1]);c.scale(r*1.15,r*.26);c.fillStyle=S;c.fillRect(-1,-1,2,2);c.restore();
        c.drawImage(bc,m[0]-r,m[1]-r,r*2,r*2)}
      if(k>0&&k<260){const e=k/260,r=U*(.15+.75*e),G=c.createRadialGradient(W/2,by-U*.2,0,W/2,by-U*.2,r);G.addColorStop(0,`rgba(255,244,205,${.9*(1-e)})`);G.addColorStop(1,'rgba(245,196,81,0)');c.globalAlpha=1;c.fillStyle=G;c.fillRect(0,0,W,H)}
      const al=t>LOGO?cl(1-(t-LOGO)/220):1;c.globalAlpha=al;
      for(const a of A_){if(t<a.t)continue;const s=(t-a.t)/1000,e=(1-Math.exp(-3.2*s))/3.2,k=ez(cl((t-1200-a.d)/620)),X=a.x+a.vx*e,Y=a.y+a.vy*e+U*1.5*s*s,x=X+(a.p[0]-X)*k,y=Y+(a.p[1]-Y)*k,z=a.z+(1.8-a.z)*k;c.fillStyle=k>.5?a.p[2]:a.c;
        if(a.big&&k<.9){const h=a.a+a.w*s*(1-k);c.beginPath();for(let j=0;j<3;j++)c.lineTo(x+Math.cos(h+j*2.2)*z,y+Math.sin(h+j*2.2)*z*(j==1?.55:1));c.fill()}else c.fillRect(x,y,z,z)}
      requestAnimationFrame(f)};requestAnimationFrame(f)};
  im.complete&&im.naturalWidth?run():im.addEventListener('load',()=>{if(Date.now()-T0<400)run()},{once:true})}
/* 보스: 남은 체력만큼 뾰족하고, 맞을수록 납작해지는 덩어리 하나 (블롭 → 모핑) */
const bossD=r=>{const n=18,P=Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2-Math.PI/2,k=(i%2?-1:1)*5.5*r,R=25+5*r+k;return[40+Math.cos(a)*R*(1+.28*(1-r)),40+22*(1-r)+Math.sin(a)*R*(.3+.7*r)]});
  return P.map((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n],c=P[(i+2)%n];return`${i?'':`M${p.map(x=>x.toFixed(1))}`}C${(p[0]+(b[0]-a[0])/6).toFixed(1)} ${(p[1]+(b[1]-a[1])/6).toFixed(1)} ${(b[0]-(c[0]-p[0])/6).toFixed(1)} ${(b[1]-(c[1]-p[1])/6).toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`}).join('')+'Z'};
const bossEye=r=>{const y=39+24*(1-r);return r>0?[29,51].map((x,i)=>{const s=i?-1:1;return`M${x-6*s} ${y-5*r}L${x+5*s} ${y}L${x-4*s} ${y+3}Z`}).join(''):[29,51].map(x=>`M${x-4} ${y-3}l8 6l-1 1.500l-8 -6zM${x+4} ${y-3}l-8 6l1 1.500l8 -6z`).join('')};
const bossSvg=r=>`<svg class="bo" viewBox="0 0 80 80" aria-hidden="true"><path d="${bossD(r)}" fill="#e5484d"/><path d="${bossEye(r)}" fill="#1a0a0a"/></svg>`;
const bossWas=id=>{try{return JSON.parse(localStorage.getItem('tc-boss')||'{}')[id]}catch(e){}},bossPut=(id,v)=>{try{const o=JSON.parse(localStorage.getItem('tc-boss')||'{}');o[id]=v;localStorage.setItem('tc-boss',JSON.stringify(Object.fromEntries(Object.entries(o).slice(-20))))}catch(e){}};
let pkN={},bgW={},drS=new Set();
function motion16(moved){
  if(still())return;
  /* 카드 → 3D 플립: 새로 받은 카드만 뒷면으로 날아와 뒤집힌다 */
  V.querySelectorAll('[data-pk]').forEach(o=>{const[id,n]=o.dataset.pk.split('|'),was=pkN[id];pkN[id]=+n;if(was!=null&&+n>was)moRun('pk'+id,{n:n-was});if(was!=null&&+n<was)delete moR['pk'+id];const m=moR['pk'+id]?.n,at=moAt('pk'+id,1300);if(at<0)return;
    [...o.children].slice(-m).forEach((c,i)=>{const b=document.createElement('i');b.className='bk_';c.append(b);c.classList.add('fl_');const a=mGo(c,[{transform:'perspective(500px) translate(0,150px) rotateY(180deg) rotate(-14deg) scale(.7)',opacity:0,easing:'cubic-bezier(.2,.8,.2,1)'},{transform:'perspective(500px) translate(0,-10px) rotateY(180deg) scale(1.35)',opacity:1,offset:.42},{transform:'perspective(500px) translate(0,-10px) rotateY(180deg) scale(1.35)',offset:.52,easing:'ease-in',opacity:1},{transform:'perspective(500px) translate(0,-8px) rotateY(90deg) scale(1.3)',offset:.7,easing:'ease-out',opacity:1},{transform:'perspective(500px) translate(0,0) rotateY(0deg) scale(1)',opacity:1}],950,at,{delay:i*220,easing:'linear'});mGo(b,[{opacity:1},{opacity:1,offset:.7},{opacity:0,offset:.7},{opacity:0}],950,at,{delay:i*220,easing:'linear'});if(a)a.onfinish=()=>{a.cancel();b.remove();c.classList.remove('fl_')}})});
  /* 카드 → 셔플: 방금 뽑은 것만. 뒷면 카드가 섞이고 뽑힌 사람의 카드가 나와 뒤집힌다 */
  V.querySelectorAll('[data-dr]').forEach(o=>{const[id,t]=o.dataset.dr.split('|');if(!drS.has(id)){drS.add(id);if(Date.now()-t<15000)moRun('dr'+id)}const at=moAt('dr'+id,3200);if(at<0)return;
    const L=[...o.children],R=o.getBoundingClientRect(),cx=R.width/2-37;
    const D=Array.from({length:7},(_,i)=>{const d=document.createElement('i');d.className='dk_';d.style.left=cx+'px';o.append(d);const s=i%2?1:-1,b=`translate(${(i-3)*1.5}px,${(3-i)*1.5}px)`,far=`translate(${s*62}px,${(i-3)*3}px) rotate(${s*9}deg)`;
      const a=mGo(d,[{transform:b,opacity:0},{transform:b,opacity:1,offset:.06},...[0,1,2].flatMap(k=>[{transform:far,offset:.17+k*.26,opacity:1},{transform:b,offset:.3+k*.26,opacity:1}]),{transform:b+' scale(.9)',opacity:0}],1700,at,{delay:i*22,easing:'linear'});if(a)a.onfinish=()=>d.remove();return d});
    L.forEach((c,i)=>{const r=c.getBoundingClientRect(),x=R.left+R.width/2-(r.left+r.width/2),y=R.top-r.top,b=document.createElement('i');b.className='bk_';c.append(b);c.classList.add('fl_');const back=`perspective(600px) translate(${x}px,${y}px) rotateY(180deg)`;
      const a=mGo(c,[{transform:back,opacity:0},{transform:back,opacity:1,offset:.08},{transform:'perspective(600px) translate(0,-8px) rotateY(180deg) scale(1.06)',offset:.45,easing:'ease-in',opacity:1},{transform:'perspective(600px) translate(0,-6px) rotateY(90deg) scale(1.06)',offset:.68,easing:'ease-out',opacity:1},{transform:'perspective(600px) translate(0,0) rotateY(0deg)',opacity:1}],1000,at,{delay:1560+i*160,easing:'linear'});mGo(b,[{opacity:1},{opacity:1,offset:.68},{opacity:0,offset:.68},{opacity:0}],1000,at,{delay:1560+i*160,easing:'linear'});if(a)a.onfinish=()=>{a.cancel();b.remove();c.classList.remove('fl_')}})});
  /* 그리드 → 웨이브: 줄을 다 채운 그 순간 마지막에 누른 칸에서 물결이 퍼진다 */
  V.querySelectorAll('[data-bg]').forEach(o=>{const k=o.dataset.bg,w=o.dataset.w==='1',was=bgW[k];bgW[k]=w;if(was===false&&w)moRun('bg'+k,{c:Math.max(0,[...o.children].findIndex(x=>x.dataset.v&&x.dataset.v===bgW.last))});if(!w)delete moR['bg'+k];const c=moR['bg'+k]?.c,at=moAt('bg'+k,1300);if(at<0)return;
    [...o.children].forEach((x,i)=>{const d=Math.hypot(i%3-c%3,(i/3|0)-(c/3|0));mGo(x,[{transform:'none',filter:'none'},{transform:'translateY(-12px) scale(1.07)',filter:'brightness(1.7)',offset:.4},{transform:'translateY(3px) scale(.98)',filter:'none',offset:.72},{transform:'none',filter:'none'}],560,at,{delay:80+d*150,easing:'ease-in-out'})})});
  /* 블롭 → 모핑: 지난번에 본 체력에서 지금 체력으로 */
  V.querySelectorAll('[data-bo]').forEach(o=>{const[id,v]=o.dataset.bo.split('|'),now=+v,was=bossWas(id);if(was!==now){bossPut(id,now);if(was>now)moRun('bo'+id,{a:was})}const a=moR['bo'+id]?.a,at=moAt('bo'+id,1100);if(at<0)return;
    const P=o.querySelectorAll('.bo path'),t0=Date.now()-at;const f=()=>{if(!o.isConnected)return;const t=Math.min(1,(Date.now()-t0-150)/850),k=t<=0?0:1+2.2*(t-1)**3+1.2*(t-1)**2,r=Math.max(0,Math.min(1.08,a+(now-a)*k));P[0].setAttribute('d',bossD(t<1?r:now));P[1].setAttribute('d',bossEye(t<1?Math.min(1,Math.max(r,.02)):now));if(t<1)requestAnimationFrame(f)};f();
    mGo(o.querySelector('.bs i'),[{width:a*100+'%'},{width:now*100+'%'}],850,at,{delay:150})});
  /* 라인 → 그려지기: 에버 흐름이 화면에 들어올 때 한 번 */
  if(moved)V.querySelectorAll('.trend').forEach(o=>{const l=o.querySelector('polyline'),n=l.getTotalLength(),C=[...o.querySelectorAll('circle,text:not(.d)')],xs=C.map(c=>+(c.getAttribute('cx')||c.getAttribute('x')));l.style.strokeDasharray=n;l.style.strokeDashoffset=n;C.forEach(c=>c.style.opacity=0);
    const io=new IntersectionObserver(E_=>{if(!E_.some(x=>x.isIntersecting))return;io.disconnect();l.style.strokeDashoffset='';C.forEach(c=>c.style.opacity='');const lo=Math.min(...xs),hi=Math.max(...xs)-lo||1;mGo(l,[{strokeDashoffset:n},{strokeDashoffset:0}],1000,0,{delay:120,easing:'cubic-bezier(.4,0,.3,1)'}).onfinish=()=>{l.style.strokeDasharray=''};C.forEach((c,i)=>mGo(c,[{opacity:0},{opacity:1}],220,0,{delay:120+(xs[i]-lo)/hi*800}))},{threshold:.7});io.observe(o)});
  /* 문장 → 키네틱: 시즌 결산을 열 때 MVP 이름이 한 글자씩 솟는다 */
  if(moved==='sea'||moved==='tab')V.querySelectorAll('[data-kn]').forEach(o=>{const t=o.textContent,w=document.createElement('span');w.className='kn_';w.setAttribute('role','img');w.setAttribute('aria-label',t);[...t].forEach((c,i)=>{const a=document.createElement('span'),b=document.createElement('span');a.append(b);b.textContent=c===' '?'\u00a0':c;w.append(a);mGo(b,[{transform:'translateY(110%) rotate(12deg)'},{transform:'none'}],620,0,{delay:320+i*Math.min(130,1000/t.length),easing:'cubic-bezier(.2,1.4,.4,1)'})});o.replaceChildren(w);setTimeout(()=>{if(w.isConnected)o.textContent=t},2300)})}

function motion(){
  const now={tab:S.tab,eid:S.tab==='game'?S.eid:'',view:S.view,g:S.g||0,f:S.f?.k||'',pid:S.pid||'',rv:S.rv||'',sea:S.sea||''},was=spot;spot=now;
  const moved=was&&Object.keys(now).find(k=>now[k]!==was[k])||(swDir?'sw':'');
  segs();ever();if(!was&&reveal.on)[...V.children].slice(0,10).forEach(x=>mv(x,[{opacity:0},{opacity:1}],300));
  if(moved){const ix=(k,v)=>ORD[k]?ORD[k].indexOf(v):0,d=swDir||(moved==='tab'||moved==='view'?Math.sign(ix(moved,now[moved])-ix(moved,was[moved]))||1:moved==='g'?Math.sign(now.g-was.g):now[moved]?1:-1);
    /* 고르는 줄만 밀어서 바꾼 것(sw)은 그 줄 아래만 옆에서 들어오고, 줄 세우기는 다시 하지 않는다 */
    const L=moved==='g'||moved==='sw'||fly?[]:rows().slice(0,12),O=[...($('sum').hidden||moved==='g'||moved==='sw'?[]:[$('sum')]),...[...V.children].slice(moved==='sw'?swAt+1:0)].filter(o=>!o.dataset.keep&&!L.includes(o)&&!(moved==='g'&&o.classList.contains('seg'))).slice(0,14);
    if(moved==='g')O.forEach(o=>mv(o,[{opacity:.4},{opacity:1}],220));
    else{O.forEach(o=>mv(o,[{opacity:0,transform:fly?'none':d?`translateX(${d*28}px)`:'translateY(14px)'},{opacity:1,transform:'none'}],260));L.forEach((o,i)=>mv(o,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],300,{delay:50+i*40}))}
    V.querySelectorAll('.tbar i,.bar i').forEach(o=>mv(o,[{width:0},{}],700,{delay:160}))}
  else if(tapped){const q=[...document.querySelectorAll('#v button,#tabs button')].find(b=>b.dataset.a===tapped.a&&b.dataset.v===tapped.v&&b.dataset.k===tapped.k);if(q){if(!MO.has(tapped.a))mv(q,[{transform:'scale(.92)'},{transform:'scale(1.05)'},{transform:'none'}],260);mv(q.querySelector('.ck path'),[{strokeDashoffset:1},{strokeDashoffset:0}],380,{delay:120})}}
  tapped=null;
  const seenW={};V.querySelectorAll('[data-m]').forEach(m=>{const[id,k,w]=m.dataset.m.split('|');(seenW[id]??={})[k]=w});
  for(const id in seenW){const old=wins[id];if(!old||moved||S.drawn===id){V.querySelectorAll(`.rd`).forEach(r=>{const q=[...r.parentNode.children].indexOf(r);if(S.drawn!==id||q)mv(r,[{opacity:0,transform:'translateX(-16px)'},{opacity:1,transform:'none'}],360,{delay:140+q*170})})}
    else for(const k in seenW[id])if(seenW[id][k]&&seenW[id][k]!==old[k]){const[q,i]=k.split('-').map(Number),at=x=>V.querySelector(`[data-m^="${CSS.escape(id)}|${x}|"]`);mv(at(k)?.querySelector('.w'),[{background:'#f5c451'},{background:'transparent'}],900);mv(at(`${q+1}-${i>>1}`)?.children[i%2],[{opacity:0,transform:'translateX(-60px)'},{opacity:1,transform:'none'}],520,{delay:260})}
    wins[id]=seenW[id]}
  nwMove(moved);motion16(moved||(was?'':'first'));cheer()}
document.addEventListener('click',e=>{const b=e.target.closest?.('button[data-a]');tapEl=b;tapped=b?{a:b.dataset.a,v:b.dataset.v,k:b.dataset.k}:null;bgW.last=b?.dataset.v},true);
/* 폰의 뒤로 가기. 화면이 한 단계 깊어질 때마다 기록을 남기고, 앱 안의 목록·취소·저장으로 돌아오면 그 기록을 도로 뺀다. 같은 화면 안의 탭은 단계로 세지 않는다 */
const HK=['tab','eid','view','g','pid','sea','rv'],fk=f=>f?f.k+(f.id||''):'',hkey=()=>[S.tab,S.eid,S.pid,S.sea?1:0,fk(S.f)].join('|');
function nav(){if(!store)return;const k=hkey(),h=history.state?.k!=null?history.state:null,n=Object.fromEntries(HK.map(x=>[x,S[x]??'']));if(nav.skip)return;
  if(!nav.on){nav.on=1;return history.replaceState({k,n,p:h&&h.p!==k?h.p:'',y:0},'')}
  if(h?.k===k){if(JSON.stringify(h.n)!==JSON.stringify(n))history.replaceState({...h,n},'');return}
  const url=gst()?location.href:'#'+S.tab,left=h&&/\|[^|]+$/.test(h.k)&&!S.f;
  if(!h)return history.replaceState({k,n,p:'',y:0},'',url);
  if(h.p===k&&h.p){nav.skip=k;return history.back()}
  if(left)return history.replaceState({k,n,p:h.p,y:0},'',url);
  history.replaceState({...h,y:nav.y||0},'');history.pushState({k,n,p:h.k,y:0},'',url)}
try{history.scrollRestoration='manual'}catch(e){}
addEventListener('popstate',e=>{const h=e.state;if(!store||h?.k==null)return;nav.skip='';if(h.k===hkey())return;document.getElementById('sure')?.remove();document.getElementById('pfs')?.close();const f=S.f;for(const x of HK)S[x]=h.n[x];S.f=f?.back&&h.k.endsWith('|'+fk(f.back))?f.back:null;if(S.eid&&!E[S.eid])S.eid='';$('toast').hidden=true;const k=hkey();if(k!==h.k)history.replaceState({...h,k},'');render();scrollTo(0,h.y||0)});
/* 일정 안에서는 내리는 만큼 로고 줄이 위로 밀려 나가고, 올리는 만큼 다시 내려온다 */
const HD=document.querySelector('header');let rh=0,ho=0,sy=0;
const fold=()=>{const y=Math.max(0,Math.min(scrollY,document.documentElement.scrollHeight-innerHeight));ho=rh?Math.min(rh,Math.max(0,ho+y-sy)):0;if(y<=0)ho=0;sy=y;HD.style.top=-ho+'px';HD.classList.toggle('slim',rh>0&&ho>=rh)};
const slim=on=>{rh=on?$('tabs').offsetTop-HD.querySelector('.row').offsetTop:0;fold()};
addEventListener('scroll',fold,{passive:true});addEventListener('resize',()=>slim(rh>0));
function render(){document.getElementById('word')?.end();
  nav.y=scrollY;
  dirty=false;if(S.eid&&!E[S.eid])S.eid='',S.f=null;
  let h=S.f?F[S.f.k]():S.tab==='home'?vHome():S.tab==='bill'?vBill():S.tab==='rank'?vRank():S.tab==='club'?vClub():S.eid?vEvent():vList();
  if(typeof h==='string')h={T:'',Q:'',B:h};
  $('tabs').innerHTML=h.T;$('tabs').hidden=!h.T;$('sum').innerHTML=h.Q;$('sum').hidden=!h.Q;V.innerHTML=h.B;
  const e=S.tab==='game'&&E[S.eid];$('bk').hidden=!e;$('logo').hidden=!!e;$('nm').hidden=!e;$('nm').textContent=e?e.title||e.kind:'';
  if($('who'))$('who').innerHTML=mlist().map(m=>`<option value="${esc(m.id)}" ${m.id===S.me?'selected':''}>${esc(m.n)}${m.op?' (운영진)':' (회원)'}</option>`).join('');
  document.querySelectorAll('nav button').forEach(b=>b.dataset.v===S.tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  slim(!!e&&!!h.T&&!S.f);last=sig();patch();per();const w=$('sw');if(w)w.onscroll=()=>{const i=Math.round(w.scrollLeft/(w.scrollWidth/w.children.length));document.querySelectorAll('.dots i').forEach((d,j)=>d.classList.toggle('on',i===j));S.sx=w.scrollLeft};if(w&&S.sx)w.scrollLeft=S.sx;badges();motion();tmAt();dgAfter();bagAfter();simM.after();newsUp();deco(V);deco($('sum'));deco($('nm'),1);fill();nav();
}
const cuA=f=>{const n=Object.keys(f.pick).length,pot=(+f.amt||0)*n,x=[f.a1,f.a2,f.a3].map(v=>+v||0),blank=f.a1===''||f.a1==null;if(blank)x[0]=pot-x[1]-x[2];return{n,pot,x,sum:x.reduce((a,b)=>a+b,0)}};
const per=()=>{const o=$('per');if(o&&S.f.k==='side'){const f=S.f,q=cuA(f);o.textContent=!+f.amt||q.n<2?'':f.m==='fee'||f.m==='br'?f.g==='each'?`${q.n}명이면 게임마다 ${won(q.pot)}이 모이고 ${prizeTx({t:f.m,d:f.d,amt:+f.amt},q.n)}이에요. 한 사람이 처음에 ${won(f.amt*E[S.eid].games)}을 내요.`:`${q.n}명이면 모인 돈은 ${won(q.pot)}이고 ${prizeTx({t:f.m,d:f.d,amt:+f.amt},q.n)}이에요.`:f.m==='pin'?`100핀 차이면 ${won(f.amt*100)}이에요.`:`${q.n}명이면 ${f.g==='each'?'게임마다 ':''}모인 돈은 ${won(q.pot)}이에요.`+(f.d!=='cu'?'':q.x[0]<0||q.sum>q.pot?` 등수별 금액이 ${won(Math.max(q.sum,q.x[1]+q.x[2])-q.pot)} 많아요.`:q.sum<q.pot?` ${won(q.pot-q.sum)}이 남아요.`:` ${q.x.map((v,i)=>v?`${i+1}등 ${won(v)}`:'').filter(Boolean).join(', ')}을 받아요.`)}else if(o){const n=Object.keys(S.f.pick).length;o.textContent=`한 사람 ${won(Math.ceil((+S.f.amt||0)/n/100)*100)} (100원 단위로 올림)`}};
function patch(){
  const e=E[S.eid];if(!e?.players||S.tab!=='game'||S.f)return;
  const[c,t]=cnt(e);if($('prog'))$('prog').textContent=c<t?`점수 ${t}칸 중 ${c}칸 입력`:'점수를 모두 적었어요';
  if(S.view!=='score')return;
  if($('pgt')){const q=late(e),k=q.n-q.L.length;$('pgt').textContent=q.L.length?`${q.g+1}게임 점수`:c===t?'점수를 모두 적었어요':`${q.g+1}게임 점수를 모두 적었어요`;$('pgn').textContent=`${q.n}명 중 ${k}명 입력`;$('pgb').style.width=k/q.n*100+'%';/* 줄 수가 바뀌면 적고 있던 칸이 밀리므로 늘 한 줄로 둔다 */const w=$('pgl');w.hidden=!host(e);w.innerHTML=!q.L.length?'빠진 사람이 없어요.':!k?'아직 아무도 안 적었어요.':`안 적은 사람: <b>${q.L.slice(0,3).map(p=>esc(p.n)).join(', ')}</b>${q.L.length>3?` 외 ${q.L.length-3}명`:''}`}
  pl(e).forEach(p=>{const x=calc(e,p),o=$('t-'+p.id);if(o)o.textContent=x.t;const z=$('x-'+p.id);if(z)z.innerHTML=pm200(x);for(let g=0;g<e.games;g++){const i=$(`s-${p.id}-${g}`),v=p.s?.['g'+g]??'';if(!i)continue;if(i!==document.activeElement&&i.value!==v)i.value=v;const w=v!==''&&!good(v);if(w&&i.getAttribute('aria-invalid')==='false')shake(i);i.setAttribute('aria-invalid',w);const a=$(`a-${p.id}-${g}`),y=acOn(e,p.id,g);if(a?.dataset.a){a.classList.toggle('on',y);a.setAttribute('aria-pressed',y)}else if(a)a.hidden=!y}});gbDraw();
  const ro_=isRot(e),gg=Math.min(S.g||0,e.games-1),Z=ro_?gteams(e,gg):teams(e),any=ro_?Z.some(t=>t.k):c,end=ro_?Z.done:c===t;Z.forEach(t=>{const o=$('T-'+t.team);if(o&&o.dataset.n!==String(t.t)){const f=o.dataset.n;o.dataset.n=t.t;if(f)roll(o,f,String(t.t));else o.textContent=t.t}});
  const w=Z[0]||persons(e)[0];if($('q1')&&w){$('q1').textContent=any?`${ro_?gg+1+'게임 ':''}${end?'':'지금 '}1등 ${Z[0]?TN(w.team):w.n}`:host(e)||V.querySelector('input[data-g]:not([readonly])')?'첫 점수를 적어 주세요':'아직 점수가 없어요';$('q2').textContent=w.t+'점'}
  const gk=`${S.eid}|${ro_?gg:'all'}|${Z[0]?.team}`;if($('q1')){if(end&&any&&Z[0]&&Z[1]?.r!==1){if(patch.live&&patch.live!==gk&&patch.at===`${S.eid}|${gg}`){mv($('sum'),[{transform:'scale(.96)'},{transform:'scale(1.03)'},{transform:'none'}],450);confetti()}patch.live=gk}else patch.live='-';patch.at=`${S.eid}|${gg}`}
  Z.forEach(t=>$('c-'+t.team)?.classList.toggle('on',!!any&&t.r===1));
  deco($('sum'));V.querySelectorAll('.now').forEach(x=>x.classList.remove('now'));[...V.querySelectorAll('input[data-g]:not([readonly])')].sort((a,b)=>a.dataset.g-b.dataset.g).find(x=>!x.value)?.classList.add('now');
}
function incoming(){
  const a=document.activeElement,typing=document.body.contains(a)&&a.id!=='who'&&/INPUT|SELECT|TEXTAREA/.test(a.tagName);
  if(S.tab==='game'&&S.eid&&!S.f&&S.view==='score'&&E[S.eid]&&sig()===last)return patch();
  typing||S.f&&S.f.k!=='meets'||hold?dirty=true:render(); // 대회 일정은 적는 칸이 없어서 열려 있어도 새 접수 시간을 바로 보여 준다
}
/* 화면에 띄운 초대 QR. 폰에 적어 두지 않고, 다른 화면으로 가면 닫는다 */
let qrv=null;
const go=()=>{qrv=null;$('toast').hidden=true;render();scrollTo(0,0)};
function text(e){
  const P=persons(e),[c,t]=cnt(e),hi=Math.max(0,...P.flatMap(p=>p.v));
  return[`[Team CODE] ${e.title||e.kind} ${c<t?'중간 순위':'결과'}`,kday(e.date)+(e.place?' '+e.place:''),...(isRot(e)?['','게임마다 1등 팀',...Array.from({length:e.games},(_,g)=>{const L=gteams(e,g);return L.some(t=>t.k)?`${g+1}게임 ${TN(L[0].team)} ${L[0].t}${L[0].th?` (팀 핸디 +${L[0].th})`:''} : ${L[0].m.map(p=>p.n).join(', ')}`:''}).filter(Boolean)]:e.teams?['','팀 순위',...teams(e).map(t=>`${t.r}등 ${TN(t.team)} ${t.t}${t.same?'':' (1인 평균)'}${t.th?` (팀 핸디 +${t.th})`:''}${t.b?` (팀퍼펙트 +${t.b})`:''} : ${pl(e).filter(p=>p.team===t.team).map(p=>p.n).join(', ')}`)]:[]),'','개인 순위',...P.map(x=>`${x.r}등 ${x.n} ${x.t}${x.h?` (${det(x)})`:''}`),...(hi?['',`하이게임 ${hi} ${P.filter(p=>p.v.includes(hi)).map(p=>p.n).join(', ')}`]:[])].join('\n');
}
/* 카톡에 보낼 결과 이미지. 버튼을 누른 그 순간에 공유 창을 띄워야 폰이 막지 않아서, 글꼴은 순위 화면을 그릴 때 미리 읽고 그림은 기다림 없이 만든다 */
const HF="'Wanted Sans Variable','SUIT Variable',system-ui,sans-serif",BF="'SUIT Variable','Wanted Sans Variable',system-ui,sans-serif";
function imgWarm(e){const t=text(e)+'게임마다 1등 팀 1인 평균';try{document.fonts.load('700 20px '+HF,t).catch(()=>{});document.fonts.load('500 20px '+BF,t).catch(()=>{})}catch(x){}}
function resultImg(e){
  const P=persons(e),[c,t]=cnt(e),hi=Math.max(0,...P.flatMap(p=>p.v)),W=1080,X=60,IW=W-X*2,C={bg:'#0c0d10',card:'#1b1c21',line:'#282a31',gold:'#f5c451',ink:'#f6f6f4',soft:'#a9acb5'};
  const cv=document.createElement('canvas');cv.width=W;cv.height=9000;const g=cv.getContext('2d');let y=0;
  const font=(w,z,f=BF)=>{g.font=`${w} ${z}px ${f}`},cut=(v,w)=>{v=String(v);if(g.measureText(v).width<=w)return v;while(v.length>1&&g.measureText(v+'…').width>w)v=v.slice(0,-1);return v+'…'};
  const tx=(v,x,b,col,al='left',w)=>{g.fillStyle=col;g.textAlign=al;g.fillText(w?cut(v,w):String(v),x,b)};
  const wrap=(v,w)=>{const L=[''];for(const x of String(v).split(' ')){const k=L[L.length-1],n=k?k+' '+x:x;if(k&&g.measureText(n).width>w)L.push(x);else L[L.length-1]=n}return L};
  const box=(x,b,w,h)=>{const r=30;g.beginPath();g.moveTo(x+r,b);g.arcTo(x+w,b,x+w,b+h,r);g.arcTo(x+w,b+h,x,b+h,r);g.arcTo(x,b+h,x,b,r);g.arcTo(x,b,x+w,b,r);g.closePath();g.fillStyle=C.card;g.fill();g.strokeStyle=C.line;g.lineWidth=2;g.stroke()};
  const rule=(x,b,w)=>{g.fillStyle=C.line;g.fillRect(x,b,w,2)},head=v=>{y+=84;font(700,40,HF);tx(v,X,y,C.ink);y+=30};
  g.fillStyle=C.bg;g.fillRect(0,0,W,cv.height);g.textBaseline='alphabetic';y=80;
  const LG=document.querySelector('#logo img');if(LG?.complete&&LG.naturalWidth){g.drawImage(LG,X,y,286,55);y+=55+34}else{font(700,34,HF);tx('TEAM CODE',X,y+40,C.ink);y+=89}
  font(700,68,HF);for(const l of wrap(`${e.title||e.kind} ${c<t?'중간 순위':'결과'}`,IW).slice(0,2)){y+=86;tx(l,X,y,C.ink,'left',IW)}
  font(500,34);for(const l of wrap(kday(e.date)+(e.place?' '+e.place:''),IW).slice(0,2)){y+=54;tx(l,X,y,C.soft,'left',IW)}
  if(c<t){y+=50;tx(`아직 ${t-c}칸이 비어 있어서 중간 순위예요.`,X,y,C.soft)}
  /* 팀: 왼쪽 표시(1등, 1게임), 팀 이름, 사람들, 오른쪽 합계 */
  const rows=L=>{const M_=L.map(r=>{font(500,30);return wrap(r.sub,IW-140-36-190)}),hs=M_.map(m=>78+m.length*42+26),h0=y;box(X,y,IW,hs.reduce((a,b)=>a+b,0));
    L.forEach((r,i)=>{if(i)rule(X+36,y,IW-72);font(700,32,HF);tx(r.tag,X+36,y+66,r.top?C.gold:C.soft);font(700,46,HF);tx(r.name,X+140,y+68,C.ink);font(700,58,HF);tx(r.t,X+IW-36,y+78,r.top?C.gold:C.ink,'right');font(500,30);M_[i].forEach((l,k)=>tx(l,X+140,y+78+42*(k+1)-8,C.soft));y+=hs[i]});return h0};
  if(isRot(e)){const L=Array.from({length:e.games},(_,k)=>{const G=gteams(e,k),w=G[0];return G.some(q=>q.k)?{tag:`${k+1}게임`,name:TN(w.team),t:w.t,top:1,sub:w.m.map(p=>p.n).join(', ')+(w.same?'':', 1인 평균')+(w.th?`, 팀 핸디 +${w.th}`:'')}:null}).filter(Boolean);if(L.length){head('게임마다 1등 팀');rows(L)}}
  else if(e.teams){const L=teams(e).map(q=>({tag:q.r+'등',name:TN(q.team),t:q.t,top:q.r===1&&q.t,sub:pl(e).filter(p=>p.team===q.team).map(p=>p.n).join(', ')+(q.same?'':', 1인 평균')+(q.th?`, 팀 핸디 +${q.th}`:'')+(q.b?`, 팀퍼펙트 +${q.b}`:'')}));if(L.length){head('팀 순위');rows(L)}}
  /* 개인: 여덟 명이 넘으면 두 줄로 나눠 폰 화면 한 장에 들어오게 한다 */
  if(P.length){head('개인 순위');const two=P.length>8,n=two?Math.ceil(P.length/2):P.length,cw=two?(IW-24)/2:IW,any=P.some(x=>x.h),rh=any?108:88,pad=two?28:36,z=two?[34,40,44,26,58,112]:[38,44,50,28,74,150];
    (two?[P.slice(0,n),P.slice(n)]:[P]).forEach((L,k)=>{const x=X+k*(cw+24);box(x,y,cw,n*rh+24);L.forEach((q,i)=>{const b=y+12+i*rh,top=q.r===1&&q.t;if(i)rule(x+pad,b,cw-pad*2);
      font(700,z[0],HF);tx(q.r,x+pad,b+(any?52:56),top?C.gold:C.soft);font(700,z[1],HF);tx(q.n,x+pad+z[4],b+(any?52:58),C.ink,'left',cw-pad*2-z[4]-z[5]);
      if(any){font(500,z[3]);tx(q.h?`${q.raw} + 핸디 ${q.h}`:'핸디 없음',x+pad+z[4],b+88,C.soft,'left',cw-pad*2-z[4]-z[5])}
      font(700,z[2],HF);tx(q.t,x+cw-pad,b+(any?66:60),top?C.gold:C.ink,'right')})});y+=n*rh+24}
  if(hi){y+=24;font(700,58,HF);const nx=X+36+158+g.measureText(hi).width+32;font(700,38,HF);const N=wrap(P.filter(p=>p.v.includes(hi)).map(p=>p.n).join(', '),X+IW-36-nx),h=118+(N.length-1)*50;box(X,y,IW,h);font(700,36,HF);tx('하이게임',X+36,y+74,C.soft);font(700,58,HF);tx(hi,X+36+158,y+79,C.gold);font(700,38,HF);N.forEach((l,k)=>tx(l,nx,y+74+50*k,C.ink,'left',X+IW-36-nx));y+=h}
  y+=80;const o=document.createElement('canvas');o.width=W;o.height=y;o.getContext('2d').drawImage(cv,0,0);return o}
const pngFile=(cv,name)=>{const b=atob(cv.toDataURL('image/png').split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new File([u],name,{type:'image/png'})};
/* 초대 링크를 받아 온다 (운영진만, 같은 날에는 같은 값). 못 받으면 null */
const invGet=async()=>{let t;if(!await write(async()=>{t=await store.invite()}))return null;return{u:new URL('start/?j='+t.inv,location.origin+location.pathname).href,til:new Date(t.until-1).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric'})+'까지 쓸 수 있어요.'}};
const qrBox=()=>`<div class="qrb" id="mqr">${(warm('Team CODE 클럽 앱 초대 폰 카메라로 비추면 가입 안내가 열려요 '+qrv.til),'')}${QR.svg(qrv.q,'회원 초대 QR')}<span class="soft">새 회원이 폰 카메라로 비추면 가입 안내가 열려요. ${esc(qrv.til)}</span><button class="wide" data-a="mqrimg">QR 사진으로 보내기</button></div>`;
/* 카톡으로 보내거나 뽑아서 붙일 수 있는 QR 사진. 흰 바탕에 검은 칸이라야 잘 읽힌다 */
function qrImg(o){const W=1080,q=o.q,px=Math.floor(840/(q.n+8)),z=px*(q.n+8),cv=document.createElement('canvas');cv.width=W;cv.height=z+430;const g=cv.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,W,cv.height);g.textAlign='center';g.fillStyle='#111';g.font=`800 72px ${HF}`;g.fillText('Team CODE',W/2,130);g.fillStyle='#444';g.font=`600 40px ${BF}`;g.fillText('클럽 앱 초대',W/2,196);
  QR.draw(q,g,(W-z)/2+px*4,240+px*4,px);g.fillStyle='#111';g.font=`700 42px ${BF}`;g.fillText('폰 카메라로 비추면 가입 안내가 열려요',W/2,z+310);g.fillStyle='#444';g.font=`500 36px ${BF}`;g.fillText(o.til,W/2,z+370);return cv}
/* 사진을 공유 창으로 보내고, 공유가 안 되는 기기에서는 내려받는다 */
/* 안드로이드 크롬의 공유 창은 보내는 주소로 아이콘을 찾는다. 처음 보는 주소면 같은 github.io 주소의 다른 앱 아이콘을 대신 쓴다 (2026-12-29 브레인맵 로고가 뜸).
   그래서 보내기 직전에 주소를 잠깐 바꿔 우리 아이콘을 그 주소에 붙여 두고 되돌린다. 아이콘 주소는 / 까지 다 적어야 바뀐 주소에서도 찾는다 */
async function ownIcon(u){const l=document.querySelector('link[rel=icon]');if(!l||!/Android/.test(navigator.userAgent))return;const o=location.href,h=l.href;
  try{history.replaceState(history.state,'',u);const n=l.cloneNode();n.href=h;l.replaceWith(n);await new Promise(r=>setTimeout(r,300))}catch(x){}finally{if(location.href===new URL(u,o).href)history.replaceState(history.state,'',o)}}
async function giveImg(f,t){if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(x){if(x.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);toast(t,0,1)}
let arm={};let evd=null; // 다 적지 못하고 나온 새 일정
/* 적다가 다른 화면으로 가도 적던 내용을 남긴다. 취소하거나 저장하면 비운다. 값은 '적은 것이 있는지' 보는 법, same 은 같은 자리에서 적던 것인지 */
const KEEP={idea:f=>f.t.trim(),bill:f=>f.t.trim()||f.due||f.amt||Object.keys(f.pick).length,lgr:f=>f.t.trim()||f.amt,cust:f=>f.n.trim()||f.rule.trim(),lane:f=>[f.b,f.s,f.a,f.t].some(x=>x.trim())},dr={};
const keep=(f,same)=>{const o=dr[f.k];if(o&&KEEP[f.k](o)&&(!same||o[same]===f[same])){o.back=f.back;return o}return dr[f.k]=f},drop=()=>{const k=S.f?.k;if(k&&dr[k]===S.f)delete dr[k]};
/* 정기전을 새로 만들 때 장소에 미리 적어 두는 볼링장. 저장하기 전에 고칠 수 있다 */
const HALL='코오롱 스포렉스',hallTo=(f,k)=>{if(k==='정기전'){if(!f.place)f.place=HALL}else if(f.place===HALL)f.place='';f.kind=k};
/* 확인 창: 되돌릴 수 없는 일에만 쓴다. 무엇이 없어지고 무엇이 남는지 보여 준 뒤에만 한다. o: {t 제목, x 없어지는 것, k 남는 것, w 덧붙일 말, b 버튼, soft 지우는 일이 아님, go} */
function sure(o){document.getElementById('sure')?.remove();const d=document.createElement('dialog'),li=(L,c,n)=>(L=(L||[]).filter(Boolean)).length?`<div class="sur ${c}"><b>${n}</b><ul>${L.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:'';d.id='sure';d.setAttribute('aria-labelledby','sureT');
  d.innerHTML=`<h2 id="sureT">${o.t}</h2>${li(o.x,'x',o.soft?'풀려요':'지워져요')}${li(o.k,'k','그대로 남아요')}${o.w?`<p class="soft">${o.w}</p>`:''}<div class="yn"><button type="button" autofocus>그대로 두기</button><button type="button" class="${o.soft?'go':'del'}">${o.b||'지우기'}</button></div>`;
  const end=()=>{d.close();d.remove()},[no_,yes_]=d.querySelectorAll('.yn button');no_.onclick=end;yes_.onclick=()=>{end();o.go()};d.onclick=e=>{if(e.target===d)end()};d.oncancel=()=>setTimeout(()=>d.remove());document.body.append(d);d.showModal()}
/* 낱말 설명: 물음표를 누르면 그 옆에 한두 줄만 뜬다. 게임 규칙처럼 긴 설명은 how() 를 쓴다 */
const WD={pm:()=>['200±와 AVG','200±는 한 게임 200점보다 얼마나 더 쳤는지예요. 두 게임에 410점이면 +10이에요. AVG는 오늘 친 게임의 평균이에요. 둘 다 핸디는 빼고 셈해요.'],
  ever:()=>['에버','정기전과 운영진이 승인한 벙에서 친 점수의 평균이에요. 새 점수가 들어오면 저절로 바뀌어요.'],
  th:v=>{const e=E[S.eid],s=e?.sides?.[v],I=s?inn(s).filter(i=>e.players[i]):[],n=s&&s.t!=='br'&&I.includes(S.me)?plus(e,s,S.me,I):null;return['티어 핸디',`티어가 낮은 사람에게 더해 주는 점수예요. ${s?.t==='br'?'붙는 두 사람':'참가한 사람'} 가운데 가장 높은 티어는 0점이에요.${n==null?'':` <b class="gold">나는 한 게임에 ${n?'+'+n:0}점</b>이에요.`}`]}};
const q_=(k,v='')=>`<button type="button" class="qm" data-a="word" data-v="${k}|${esc(v)}" aria-label="${WD[k](v)[0]} 설명" aria-expanded="false"><i aria-hidden="true">?</i></button>`;
function word(v,b){const o=document.getElementById('word'),same=o?.b===b;o?.end();if(same)return;const[k,x]=v.split('|'),[t,p]=WD[k](x),d=document.createElement('div'),R=b.getBoundingClientRect();d.id='word';d.b=b;d.setAttribute('role','status');d.innerHTML=`<b>${t}</b><p>${p}</p><i></i>`;document.body.append(d);b.setAttribute('aria-expanded','true');
  const W=d.offsetWidth,H=d.offsetHeight,cx=R.left+R.width/2,l=Math.max(12,Math.min(innerWidth-W-12,cx-W/2)),up=R.bottom+H+90>innerHeight;d.style.left=l+'px';d.style.top=(up?R.top+6-H:R.bottom-6)+scrollY+'px';d.className=up?'up':'';d.style.setProperty('--x',cx-l+'px');
  const out=e=>{if(!e.target.closest?.('#word')&&!b.contains(e.target))d.end()},key=e=>{if(e.key==='Escape')d.end()};d.end=()=>{d.remove();b.setAttribute('aria-expanded','false');removeEventListener('pointerdown',out,true);removeEventListener('keydown',key)};addEventListener('pointerdown',out,true);addEventListener('keydown',key)}
const twice=(b,k,t)=>{if(arm.k===k&&Date.now()-arm.t<4000){arm={};return true}arm={k,t:Date.now()};const o=b.textContent;b.textContent=t;setTimeout(()=>{if(b.isConnected)b.textContent=o},4000);return false};

const id0=i=>i;
const num=v=>v===''||v==null?'':Math.min(300,+v||0);
async function clip(t,b,o){try{await navigator.clipboard.writeText(t);const x=b.textContent;b.textContent='복사했어요';setTimeout(()=>{if(b.isConnected)b.textContent=x},2500)}catch(e){if(o&&$('out')){const q=$('out');q.hidden=false;q.value=t;q.focus();q.select()}toast(o?'자동 복사가 안 돼요. 아래 글을 길게 눌러 복사해 주세요.':'자동 복사가 안 돼요. 번호를 길게 눌러 복사해 주세요.')}}
const upd=(p,id=S.eid)=>write(async()=>{await flush(id);await store.update('events',id,p)});
const deck=f=>{const e=E[S.eid],k=structuredClone(e.card);f(k);return upd({card:k})};
const A={...playAct,...dgAct,...bagAct,...simM.act,word(v,b){word(v,b)},
  idea(){if(S.f?.k==='idea')return;S.f=keep({k:'idea',t:'',back:S.f||null});go();pullQ()},async isend(){const t=S.f.t.trim();if(!t)return no('의견을 적어 주세요.','t');if(await write(()=>store.ideas.add(t))){drop();S.f={k:'idea',t:'',back:S.f.back};go();toast('의견을 보냈어요. 고마워요.',0,1);await pullQ()}},async idone(v){const x=Q_.L.find(q=>q.id===v);if(await write(()=>store.ideas.done(v,!x.done)))await pullQ()},async idel(v,b){if(!twice(b,'id'+v,'한 번 더'))return;if(await write(()=>store.ideas.del(v)))await pullQ()},awx(){S.aw=!S.aw;render()},vsall(){S.va=!S.va;render()},xls(v,b){return giveXls(b)},guide(v){guide(v)},how(v){how(v)},thx(){S.th=!S.th;render()},
  none(){},tab(v){S.tab=v;S.pid='';S.sea='';if(v==='rank')S.rv='me';S.f=null;S.eid='';go()},
  open(v){S.tab='game';S.eid=v;S.view='join';S.g=0;go()},back(){S.eid='';go()},cancel(){if(S.f===evd)evd=null;drop();S.f=S.f?.back||null;go()},
  season(v){S.sea=v;S.pid='';S.rv='rank';S.tab='rank';go()},scopy(v,b){return clip(seaText(v),b,1)},
  tmo(){const f=S.f,w=$('tmw');f.tw=!f.tw;if(f.tw&&!f.time)f.time='19:00';w.innerHTML=f.tw?tmW():'';w.hidden=!f.tw;tmPut();if(f.tw){tmAt();w.scrollIntoView({block:'nearest',behavior:still()?'auto':'smooth'})}else $('f-time').focus({preventScroll:true})},
  tmx(){S.f.time='';S.f.tw=true;A.tmo()},
  ...sayAct,evp(v){Object.assign(S.f,(({place,time,fee})=>({place,time,fee}))(recent(S.f.kind)[v]));render()},
  fsee(id){viewer({id:M[id].face,n:nm(id),s:fpath(id,'_s'),b:fpath(id)})},
  fadd(){choose(false,L=>crop(L[0]))},
  async fdel(v,b){if(!twice(b,'fdel','한 번 더 누르면 지워져요'))return;if(await write(()=>store.photo.face(v||S.me,null))){render();toast('프로필 사진을 지웠어요.',0,1)}},
  async pushon(v,b){b.disabled=true;const r=await P.turn(true);b.disabled=false;render();toast(r==='ok'?'알림을 켰어요. 곧 확인 알림이 와요.':r==='no'?'알림이 막혀 있어요. 폰 설정의 앱 알림에서 Team CODE를 켜 주세요.':'알림을 켜지 못했어요. 잠시 뒤에 다시 눌러 주세요.',0,r==='ok')},
  async pushoff(){await P.turn(false);render();toast('이 폰의 알림을 껐어요.',0,1)},pushlater(){try{localStorage.setItem('tc-push','later')}catch(e){}P.lost=false;render()},
  rv(v){S.rv=v;S.pid='';S.sea='';go()},who(v,b){const was=S.pid,r=(v?b?.querySelector('.tb'):V.querySelector('.tc .tb.lg'))?.getBoundingClientRect();S.pid=v;S.tab='rank';S.rv='rank';fly=!!r;go();fly=false;shared(r,V.querySelector(v?'.tc .tb.lg':`.list [data-a=who][data-v="${CSS.escape(was)}"] .tb`))},ups(){S.tab='rank';S.sea='';S.rv='rank';S.sort='up';S.pid='';go()},nedit(){S.f={k:'note',notice:acct().notice||''};go()},async nsave(){if(await write(()=>store.set('club','main',{...acct(),notice:S.f.notice.trim()}))){S.f=null;go()}},view(v){S.view=v;render()},year(v){S.year=v;render()},sort(v){S.sort=v;render()},
  set(v,b){const k=b.dataset.k,f=S.f;if(f.k==='ev'&&!f.id&&k==='kind')hallTo(f,v);f[k]=/^\d+$/.test(v)?+v:v;if(k==='m'){if(v==='br'){if(!(+f.g>=0))f.g=0;if(f.d!=='auto')f.d='auto'}else{f.g='all';f.d=v==='fee'?'auto':'w1'}if(E[S.eid].kind==='벙')f.amt=''}render()},tog(v){S.f[v]=!S.f[v];render()},
  sway(v){S.f.g=v==='one'?0:v;render()},
  tho(v){const e=E[S.eid],L=lineup(e,S.eid);S.f={k:'tho',g:L.rot?+v:0};for(let g=0;g<(L.rot?L.G:1);g++)for(let t=0;t<L.T;t++)S.f[`t${g}_${t}`]=thOf(e,g,t);go()},
  thfill(){const e=E[S.eid],L=lineup(e,S.eid);for(let g=0;g<(L.rot?L.G:1);g++)for(const x of gaps(e,L,g))S.f[`t${g}_${x.t}`]=x.need;render()},
  async thosave(){const e=E[S.eid],L=lineup(e,S.eid),th={};for(let g=0;g<(L.rot?L.G:1);g++)th[thk(e,g)]=Object.fromEntries(Array.from({length:L.T},(_,t)=>[t,Math.min(200,Math.max(0,num(S.f[`t${g}_${t}`])||0))]));if(await write(()=>store.update('events',S.eid,{plan:{th}}))){S.f=null;go()}},
  tiers(){S.f={k:'tiers',back:S.f||null};go()},thc(){const t=th0();S.f={k:'thc',back:S.f,...Object.fromEntries(t.map((v,i)=>['h'+i,v]))};go()},thdef(){TH.forEach((v,i)=>S.f['h'+i]=v);render()},
  async thsave(){const f=S.f;if(await write(()=>store.set('club','main',{...acct(),th:TH.map((_,i)=>num(f['h'+i])||0)}))){S.f=f.back||null;go()}},
  step(v,b){const[d,lo,hi]=v.split('|').map(Number),k=b.dataset.k,foc=document.activeElement===b;S.f[k]=Math.min(hi,Math.max(lo,(+S.f[k]||0)+d));render();mv($('f-'+k),[{transform:`translateY(${d>0?12:-12}px)`,opacity:.1},{transform:'none',opacity:1}],200);if(foc)[...V.querySelectorAll('[data-a=step]')].find(x=>x.dataset.k===k&&x.dataset.v===v)?.focus({preventScroll:true})},
  pick(v){const p=S.f.pick;p[v]?delete p[v]:p[v]=1;render()},
  all(){S.f.pick=Object.keys(S.f.pick).length?{}:Object.fromEntries(Object.keys(M).map(i=>[i,1]));render()},
  from(v){S.f.pick=Object.fromEntries(yes(E[v]).map(i=>[i,1]));if(!S.f.t)S.f.t=(E[v].title||E[v].kind)+' 비용';render()},
  /* 참석자는 운영진이나 벙을 만든 사람이 통째로 골라 넣는다. 빠진 회원은 빈 값으로 보내 지운다 */
  att(v,b){const id=b?.dataset.e||S.eid,P=Object.fromEntries(yes(E[id]).map(i=>[i,1]));S.f={k:'att',id,pick:P,was:{...P}};go()},
  async attsave(){const f=S.f,r=E[f.id].rsvp||{},ids=new Set([...Object.keys(M),...Object.keys(r)]),on=i=>!!f.pick[i]!==!!f.was?.[i]?!!f.pick[i]:r[i]==='yes';if(await upd({rsvp:Object.fromEntries([...ids].map(i=>[i,on(i)&&M[i]?'yes':'']))},f.id)){S.f=null;S.tab='game';S.eid=f.id;S.view='join';S.g=0;go()}},
  /* 벙 참석하기와 참석 취소. 취소는 한 번 더 눌러야 된다 */
  async bung(v,b){const id=b?.dataset.e||S.eid,e=E[id];if(!selfIn(e))return;const on=e.rsvp?.[S.me]!=='yes';if(!on&&!twice(b,'bj'+id,'한 번 더 누르면 취소돼요'))return;if(await write(()=>store.rsvp(id,on))){render();toast(on?'참석자 명단에 들어갔어요.':'참석을 취소했어요.',0,1)}},
  toss(v){const[n,id]=v.split('|');if(id)S.tossed=id;render();openToss(+n)},payopen(v){A.open(v);S.po=v;render()},
  async epay(v,b,u){const was=E[v].pay?.[S.me]||'';if(await upd({pay:{[S.me]:was?'':'sent'}},v)){render();if(!u)toast(was?'송금 완료를 취소했어요.':'운영진에게 송금했다고 알렸어요.',()=>A.epay(v,0,1))}},
  async eok(v,q,u){const[id,i]=v.split('|'),o=E[id].pay?.[i]||'',n=u??(o==='ok'?'':'ok');S.po=id;if(await upd({pay:{[i]:n}},id)){render();if(u==null)toast(`${nm(i)} ${n?'입금을 확인했어요.'+lgSay(payT(E[id]),feeOf(E[id])):'확인을 취소했어요.'}`,()=>A.eok(v,0,o))}},
  evnew(v){if(evd&&(evd.title||evd.place&&evd.place!==HALL||evd.date||evd.memo)){S.f=evd;if(v)hallTo(evd,v);return go()}S.f=evd={k:'ev',nid:uid(),kind:v||(op()?'정기전':'벙'),title:'',place:'',date:'',time:'19:00',memo:'',fee:Object.values(E).filter(feeOf).sort((x,y)=>y.date.localeCompare(x.date))[0]?.fee||''};hallTo(evd,evd.kind);go()},
  async ever(v){const id=S.eid,o=E[id].ever;if(await write(()=>store.ever(id,v),'저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.')){toast(v==='ok'?'이 벙 점수를 에버에 넣었어요.':o==='ok'?'이 벙 점수를 에버에서 뺐어요.':'에버에 넣지 않기로 했어요.',0,v==='ok');render()}},
  everopen(v){S.tab='game';S.eid=v;S.view='result';S.g=0;go()},
  evedit(){const e=E[S.eid];S.f={k:'ev',id:S.eid,kind:e.kind,title:e.title||'',place:e.place||'',date:e.date,time:e.time||'',memo:e.memo||'',fee:e.fee||''};go()},
  async evsave(v,b){const f=S.f,id=f.id||f.nid,o=E[f.id],d={kind:f.kind,title:f.title.trim(),place:f.place.trim(),date:f.date||o?.date||'',time:f.time,memo:f.memo.trim(),fee:f.kind==='정기전'?+f.fee||0:0};if(!f.id&&!d.title&&!d.place)return no('어디서 하는지 장소를 적어 주세요.','place');if(!d.date)return no('날짜를 골라 주세요.','date');if(!f.id&&d.date<day()&&!twice(b,'past','지난 날짜예요. 한 번 더 누르면 저장돼요'))return;
    if(o&&Object.values(o.pay||{}).some(Boolean)&&(d.kind!==o.kind||d.fee!==feeOf(o)))return no('참가비를 보낸 사람이 있어서 종류와 금액은 바꿀 수 없어요.',d.kind===o.kind?'fee':'');if(await write(()=>E[id]?store.update('events',id,d):store.set('events',id,{...d,by:S.me,at:Date.now(),rsvp:{[S.me]:'yes'}}))){S.f=evd=null;S.tab='game';S.eid=id;S.view='join';go()}},
  evdel(){const id=S.f.id,e=E[id],[c]=e.players?cnt(e):[0],n=c?pl(e).filter(p=>calc(e,p).c).length:0,k=Object.values(e.pay||{}).filter(x=>x==='ok').length,a=yes(e).length+gs(e).length;
    sure({t:`${esc(e.title||e.kind)}${josa(e.title||e.kind)} 지울까요?`,x:[c?`${n}명이 친 점수 ${c}개`:'',a?`참석자 ${a}명 명단`:'',Object.values(e.sides||{}).filter(x=>!x.off).length?`사이드 ${Object.values(e.sides).filter(x=>!x.off).length}개의 결과`:'',k?`참가비 입금 확인 ${k}명`:'','이 일정의 사진과 한마디'],k:[k&&lgOn()&&lgL().some(q=>q.src==='e:'+id)?'장부에 이미 적힌 참가비':''],w:(c&&inEv(e)?`이 점수가 빠져서 ${n}명의 에버와 티어, 랭킹이 바뀔 수 있어요. `:'')+'지우면 되돌릴 수 없어요.',
      go:async()=>{clearTimeout(timers[id]);delete pend[id];if(await write(()=>store.del('events',id))){S.f=null;S.eid='';go()}}})},
  async psave(){const f=S.f;if(await write(()=>store.update('events',f.id,{hw:num(f.h)||0,plan:{games:f.games,teams:f.teams,rot:!!f.rot,lanes:laneTxt(f.lanes)}}))){S.f=null;S.view='join';go()}},
  plan(){A.setup();S.f.board=false;render()},g(v){S.g=+v;render()},
  setup(v){const e=E[S.eid],P=v==='sync'?pl(e).filter(p=>p.guest?p.id[0]!=='q'||e.guests?.[p.id]:yes(e).includes(p.id)).concat(gs(e).filter(g=>!e.players[g.id]).map(g=>({...g,guest:true}))).concat(yes(e).filter(i=>!e.players[i]).map(id=>({id}))).concat(pl(e).filter(p=>!(p.guest?p.id[0]!=='q'||e.guests?.[p.id]:yes(e).includes(p.id))&&tied(e,p.id))):pl(e),q=planOf(e);S.f={k:'setup',board:true,id:S.eid,h:hw(e),games:e.games||q.games,teams:e.players&&q.teams!=='auto'?e.teams:q.teams,rot:+(e.players?isRot(e)||!e.teams&&q.rot:q.rot),lanes:q.lanes.join(', '),pick:Object.fromEntries(P.length?P.filter(p=>!p.guest).map(p=>[p.id,1]):yes(e).map(i=>[i,1])),guests:P.filter(p=>p.guest).map(p=>({id:p.id,n:p.n,a:p.a,w:p.w})).concat(e.players?[]:gs(e)),gn:'',ga:''};go()},
  gadd(){const f=S.f;if(!f.gn.trim())return no('게스트 이름을 먼저 적어 주세요.','gn');f.guests.push({id:'g'+uid(),n:f.gn.trim(),a:num(f.ga)});f.gn=f.ga='';render()},gdel(v){S.f.guests.splice(v,1);render()},
  async start(){
    const f={...S.f},ev=E[f.id],old=ev.players?ev:null,h=num(f.h)||0,op=old?.players||{};
    // 이미 지운 회원도 옛 기록에서는 그대로 남긴다
    const list=[...Object.keys(f.pick).map(id=>{const m=M[id]||op[id];return{id,n:m.n,w:!!(M[id]||op[id]).w,a:old&&op[id]&&calc(old,op[id]).c?op[id].a:real(id)||+m.a||0,h:M[id]?hc(M[id],h):op[id].h||0}}),...f.guests.map(g=>({id:g.id,n:g.n,a:+g.a||0,h:g.w?h:0,w:!!g.w,guest:true}))];
    if(!list.length)return toast('참석자를 한 명 이상 골라 주세요.');
    const hit=!!old&&Object.values(op).some(p=>calc(old,p).c),W0=[],btn0=()=>document.querySelector('[data-a=start]');
    f.teams=f.teams==='auto'?hit&&!!isRot(old)===!!(f.rot&&old.teams)&&list.length>=old.teams?old.teams:autoT(list.length):f.teams;
    if(f.teams&&list.length<f.teams)return toast(`${f.teams}팀으로 나누려면 ${f.teams}명 이상이 필요해요.`);
    const least=old?Math.max(0,...Object.values(old.sides||{}).filter(s=>!s.off).map(s=>s.t==='br'?+s.g+need2((s.draw||inn(s)).length):isEach(s.g)?gN(s):s.g==='all'?0:+s.g+1)):0;
    if(old&&f.games<old.games&&least>f.games)return no(`사이드나 토너먼트에 ${least}게임이 필요해서 게임 수를 더 줄일 수 없어요.`);
    const stuck=Object.keys(op).filter(i=>!list.some(p=>p.id===i)&&tied(old,i));if(stuck.length)return toast(`${stuck.map(i=>op[i].n).join(', ')}님은 사이드에 돈을 걸어서 뺄 수 없어요. 게임 탭에서 먼저 사이드를 정리해 주세요.`);
    const lost=Object.keys(op).filter(i=>!list.some(p=>p.id===i)&&calc(old,op[i]).c);
    if(lost.length)W0.push('점수가 있는 사람이 빠져요');
    if(old&&f.games<old.games&&Object.values(op).some(p=>calc(old,p).c>calc({games:f.games},p).c))W0.push('줄인 게임의 점수가 빠져요');
    if(hit&&(f.teams!==old.teams||f.teams&&!!f.rot!==isRot(old)))W0.push('이미 친 게임의 팀도 바뀌어요');
    if(W0.length&&!twice(btn0(),W0.join(),W0.join('. ')+'. 한 번 더 누르면 저장돼요'))return;
    const oldRot=old&&isRot(old),same=old&&old.teams===f.teams&&!!oldRot===!!f.rot,G=f.rot?f.games:1;let D0=[];
    if(f.teams){const keep=Array.from({length:G},(_,g)=>same&&(!f.rot||Object.values(op).some(p=>good(p.s?.['g'+g])))&&g<(f.rot?old.games:1)?Object.fromEntries(Object.entries(op).map(([i,p])=>[i,tm(p,g)])):null);
      if(same&&!f.rot&&!Object.values(op).some(p=>calc(old,p).c)&&(Object.keys(op).length!==list.length||list.some(p=>!op[p.id])))keep[0]=null;D0=draft(list,f.teams,G,id0(f.id),keep)}
    list.sort((a,b)=>(f.teams?D0[0][a.id]-D0[0][b.id]:0)||b.a+b.h-a.a-a.h);
    const players={};list.forEach((p,o)=>players[p.id]={n:p.n,a:p.a,h:p.h,o,...(p.w?{w:true}:p.guest?{}:{w:false}),...(f.teams?f.rot?{t:Object.fromEntries(D0.map((d,g)=>['g'+g,d[p.id]]))}:{team:D0[0][p.id]}:{}),...(p.guest?{guest:true}:{}),s:op[p.id]?.s||{}});
    const id=f.id;clearTimeout(timers[id]);await flush(id);
    const th={};if(f.teams)for(let g=0;g<(f.rot?f.games:1);g++){const k=f.rot?'g'+g:'a',ok=old&&old.teams===f.teams&&!!oldRot===!!f.rot&&Object.keys(op).every(i=>!players[i]||tm(op[i],g)===tm(players[i],g));th[k]=Object.fromEntries(Array.from({length:f.teams},(_,t)=>[t,ok?thOf(old,g,t):0]))}
    const doc={...E[id],games:f.games,teams:f.teams,hw:h,players,rsvp:Object.fromEntries(Object.keys(f.pick).filter(i=>M[i]).map(i=>[i,'yes'])),plan:{games:f.games,teams:S.f.teams,rot:!!f.rot,lanes:laneTxt(f.lanes),th}};if(!f.teams||f.rot||!same)delete doc.card;
    if(await write(()=>store.set('events',id,doc))){S.f=null;S.view='score';S.g=0;go()}
  },

  rimg(){const e=E[S.eid];return giveImg(pngFile(resultImg(e),`TeamCODE_${e.date}.png`),'결과 이미지를 저장했어요. 카톡에서 사진으로 보내 주세요.')},acct(v,b){return clip(`${acct().bank} ${acct().no}`,b)},
  ncopy(v,b){const L=roster(E[S.eid]);return clip(L.map((n,i)=>`${i+1}. ${n}`).join('\n'),b,1)},tcopy(v,b){return clip(teamText(E[S.eid]),b,1)},newsl(){bjump({k:'newsl',back:S.f,y:scrollY})},newsop(){nwo=true;newsUp();document.querySelector('.news .nws')?.focus({preventScroll:true})},newsok(){nwo=false;try{localStorage.setItem(nkey(),NEWS[0])}catch(e){}render()},
  /* 회비 */
  bnew(){S.f=keep({k:'bill',nid:crypto.randomUUID?.()||uid(),t:'',due:'',mode:'each',amt:'',pick:{}});go()},
  async bsave(){const f=S.f,P=Object.keys(f.pick),a=+f.amt||0;if(!f.t.trim())return no('무슨 돈인지 이름을 적어 주세요.','t');if(!a)return no('금액을 적어 주세요.','amt');if(!P.length)return toast('낼 사람을 골라 주세요.');if(D.bills[f.nid])return A.made();if(await write(()=>store.set('bills',f.nid,{t:f.t.trim(),due:f.due,amt:f.mode==='each'?a:Math.ceil(a/P.length/100)*100,p:Object.fromEntries(P.map(i=>[i,''])),at:Date.now()}))){drop();S.f=null;go()}},
  async sent(v,b,u){if(await write(()=>store.update('bills',v,{p:{[S.me]:D.bills[v].p[S.me]==='sent'?'':'sent'}}))){render();if(!u)toast(D.bills[v].p[S.me]==='sent'?'운영진에게 송금했다고 알렸어요.':'송금 완료를 취소했어요.',()=>A.sent(v,0,1))}},
  async ok(v,q,u){const[b,i]=v.split('|'),o=D.bills[b].p[i],n=u??(o==='ok'?'':'ok');S.bo=b;if(await write(()=>store.update('bills',b,{p:{[i]:n}}))){render();if(u==null)toast(`${nm(i)} ${n?'입금을 확인했어요.'+lgSay(D.bills[b].t,D.bills[b].amt):'확인을 취소했어요.'}`,()=>A.ok(v,0,o==='sent'?'':o))}},
  remind(v,b){const x=D.bills[v],L=Object.entries(x.p).filter(p=>p[1]!=='ok').map(p=>nm(p[0]));if(!L.length)return toast('모두 냈어요.');return clip(`[Team CODE] ${x.t} 안내\n${won(x.amt)}${x.due?', '+kday(x.due)+'까지':''}\n${acct().bank||''} ${acct().no||''} ${acct().who||''}\n아직 확인되지 않은 분: ${L.join(', ')}`,b,1)},
  bdel(v){const x=D.bills[v],L=Object.values(x.p),k=L.filter(q=>q==='ok').length,s=L.filter(q=>q==='sent').length;sure({t:`${esc(x.t)}${josa(x.t)} 지울까요?`,x:[`낼 사람 ${L.length}명 명단 (${won(x.amt)}씩)`,k?`입금 확인한 ${k}명의 기록`:'',s?`송금했다고 누른 ${s}명의 기록`:''],k:[k&&lgOn()&&lgL().some(q=>q.src==='b:'+v)?'장부에 이미 적힌 돈':''],w:'지우면 누가 냈는지 다시 볼 수 없어요.',go:async()=>{if(await write(()=>store.del('bills',v)))render()}})},
  oweall(v,b){const L=oweAll();if(!L.length)return toast('모두 냈어요.');return clip(oweText(L),b,1)},
  ledger(){if(!lgOn())return;S.f={k:'ledger'};go()},lgnew(v){if(!lgOn())return;S.f=keep({k:'lgr',back:{k:'ledger'},nid:newId(),io:v==='in'?'in':'out',t:'',d:day(),amt:''},'io');go()},
  lgedit(v){const x=D.ledger?.[v];if(!x||!lgOn())return;const back={k:'ledger',all:S.f?.all};S.f=x.src?{k:'lga',back,nid:v}:{k:'lgr',back,nid:v,ed:1,io:x.io,t:x.t,d:x.d,amt:x.amt};go()},lgt(v){S.f.t=v;render()},
  async lgsave(v,b){const f=S.f,t=String(f.t).trim(),a=Math.round(+f.amt||0);if(!t)return no('무슨 돈인지 적어 주세요.','t');if(!/^\d{4}-\d\d-\d\d$/.test(f.d||'')||f.d<'2020-01-01'||f.d>'2099-12-31')return no('날짜를 골라 주세요.','d');if(!(a>0)||a>1e8)return no('금액을 적어 주세요.','amt');
    const u=!f.ed&&f.io==='in'&&lgL().find(x=>x.src&&x.d.slice(0,7)===f.d.slice(0,7)&&lgIn(x.t,t)); // 입금 확인으로 이미 적힌 돈을 또 적는지 한 번 묻는다
    if(u&&!twice(b,'lgdup'+f.nid,'한 번 더 누르면 저장돼요'))return toast(`입금 확인으로 '${u.t}' ${won(u.amt)}이 이미 적혀 있어요. 다른 돈이면 한 번 더 눌러 주세요.`);
    if(await write(()=>store.ledger.add(f.nid,{d:f.d,io:f.io,t,amt:a}))){drop();S.f=f.back||{k:'ledger'};go();toast(f.ed?'장부를 고쳤어요.':'장부에 적었어요.',0,1)}},
  lgdel(v){const x=D.ledger?.[v],k=S.f.back;if(!x)return;const T=lgSum(lgL()),n=T.in-T.out;sure({t:'장부에서 이 줄을 지울까요?',x:[`${md(x.d)} ${esc(x.t)} <b>${x.io==='in'?'+':'-'}${won(x.amt)}</b>`],k:[x.src?`${Object.keys(x.who||{}).length}명의 입금 확인`:''],w:`남은 돈이 ${won(n)}에서 <b class="gold">${won(x.io==='in'?n-x.amt:n+x.amt)}</b>으로 바뀌어요. 지우면 되돌릴 수 없어요.`,go:async()=>{if(await write(()=>store.ledger.del(v))){S.f=k||{k:'ledger'};go()}}})},lgcopy(v,b){return clip(lgText(),b,1)},
  meimg(){if(!avg(S.me))return;return giveImg(pngFile(meImg(),`TeamCODE_record_${day()}.png`),'기록 카드를 저장했어요. 카톡에 사진으로 올려 보세요.')},
  acedit(){S.f={k:'acct',bank:'',no:'',who:'',...acct()};go()},async acsave(){const{bank,no,who}=S.f;if(await write(()=>store.set('club','main',{...acct(),bank,no,who}))){S.f=null;go()}},
  /* 카드전 */
  async deal(){const e=E[S.eid],d=shuffle([...Object.keys(C),...Object.keys(C)]);if(await upd({card:{bonus:50,deck:Array.from({length:e.teams},(_,t)=>d.slice(t*5,t*5+5).map(c=>({c,st:''})))}}))render()},
  redeal(v,b){if(twice(b,'redeal','한 번 더 누르면 카드가 모두 새로 나뉘어요'))return A.deal()},
  card(v){S.f={k:'card',t:myTeam(E[S.eid]),i:+v,g:0,fr:3,to:''};go()},
  async cuse(){const f=S.f,e=E[S.eid],my=e.card.deck[f.t];if(C[my[f.i].c][0]==='a'&&!f.to)return no('누구에게 쓸지 골라 주세요.','to');if(my.some(c=>c.st&&c.g===f.g&&c.fr===f.fr))return toast('한 프레임에는 팀마다 카드 한 장만 쓸 수 있어요.');if(await deck(k=>k.deck[f.t][f.i]={c:my[f.i].c,st:'in',g:f.g,fr:f.fr,to:f.to})){S.f=null;render()}},
  async cback(v){const t=myTeam(E[S.eid]);if(await deck(k=>k.deck[t][v]={c:k.deck[t][v].c,st:''}))render()},
  async show(v){const[t,i]=v.split('-');if(await deck(k=>k.deck[t][i].st='out'))render()},
  async perf(v){const[t,g]=v.split('-');if(await upd({tp:{[t]:{['g'+g]:E[S.eid].tp?.[t]?.['g'+g]==='O'?'':'O'}}}))render()},
  async ac(v){const[p,g]=v.split('|'),e=E[S.eid],q=e.players[p],on=!acOn(e,p,g);if(on&&!good(q?.s?.['g'+g]))return toast(`${+g+1}게임 점수를 먼저 적어 주세요.`);if(await upd({ac:{[p]:{['g'+g]:on?1:0}}})){S.view==='score'?patch():render();toast(on?`${q.n}님 ${+g+1}게임을 올커버로 표시했어요.`:`${q.n}님 ${+g+1}게임 올커버를 지웠어요.`,0,1)}},
  xnew(){S.f=keep({k:'cust',n:'',rule:''});go()},async xsave(){const f=S.f;if(!f.n.trim())return no('게임 이름을 적어 주세요.','n');if(await upd({minis:{[uid()]:{n:f.n.trim(),rule:f.rule.trim(),pt:{}}}})){drop();S.f=null;render()}},
  async xdel(v,b){if(twice(b,v,'한 번 더')&&await upd({minis:{[v]:{off:true}}}))render()},
  async pt(v){const[g,p,d]=v.split('|');if(await upd({minis:{[g]:{pt:{[p]:Math.max(0,(+E[S.eid].minis[g].pt?.[p]||0)+ +d)}}}}))render()},
  /* 사이드 */
  snew(){const e=E[S.eid];const bung=e.kind==='벙';S.f={k:'side',nid:uid(),m:bung?'pot':'fee',n:'',amt:bung?'':1000,g:'all',hc:bung?'n':'t',d:bung?'w1':'auto',a1:'',a2:'',a3:'',pick:e.kind==='벙'?Object.fromEntries(pl(e).map(p=>[p.id,1])):{}};go()},
  async ssave(){const f=S.f,e=E[S.eid],hc=f.hc==='t'?th0():f.hc==='b',g=f.g==='each'?{n:e.games}:f.g,pin=f.m==='pin',q=cuA(f),amt=+f.amt;if(!amt)return no('금액을 적어 주세요.','amt');if(e.sides?.[f.nid])return A.made();
    if(f.m==='fee'||f.m==='br'){const br=f.m==='br';if(br&&q.n>1&&f.g+need2(q.n)>e.games)return toast(`${q.n}명이면 ${need2(q.n)}게임이 필요해요. 앞 게임부터 시작하거나 참가자를 줄여 주세요.`);
      if(await upd({sides:{[f.nid]:{t:f.m,open:true,n:f.n.trim()||(br?'토너먼트':`${gname(f.g)} 사이드`),amt,g,hc,d:f.d,p:f.pick,fee:{...f.pick},by:S.me}}})){S.f=null;go()}return}if(pin&&amt>10000)return no('1핀 금액은 10,000원까지 적을 수 있어요.','amt');
    const need=pin?2:Math.max(2,f.d==='cu'?q.x.reduce((m,v,i)=>v?i+1:m,0):DIV[f.d][1].length);if(q.n<need)return toast(`참가자를 ${need}명 이상 골라 주세요.`);
    if(!pin&&f.d==='cu'&&(q.x[0]<0||q.sum!==q.pot))return no(`등수별 금액을 더하면 모인 돈 ${won(q.pot)}과 같아야 해요.`,'a1');
    const s={amt,g,hc,d:pin?'pin':f.d,p:f.pick,by:S.me,...(!pin&&f.d==='cu'?{a:q.x}:{})};s.n=f.n.trim()||`${gname(s.g)} ${stake(s)}${s.d==='w1'?' 1몰':''}`;
    if(await upd({sides:{[f.nid]:s}})){S.f=null;go()}},made(){S.f=null;go();toast('이미 저장된 내용이에요. 목록에서 확인해 주세요.')},
  async sact(v,b){const[id,act,who]=v.split('|'),e=E[S.eid],s=e.sides[id];S.fo=b?.closest?.('details.fee')?id:'';
    if(await upd({sides:{[id]:{act:1,...(act==='join'?{p:{[who]:1}}:act==='leave'?{p:{[who]:0},fee:{[who]:0}}:act==='fee'?{p:{[who]:1},fee:{[who]:1}}:{open:true,draw:null,win:null})}}})){render();
      if(act==='join')toast(`참가비 ${won(pay1(s))}을 ${e.kind==='정기전'?'운영진':nmP(e,s.by)+'님'}에게 현금으로 주세요.`);if(act==='fee')toast(`${nmP(e,who)}님 참여를 완료했어요.`,()=>A.sact(`${id}|leave|${who}`))}},
  async sstart(v){const e=E[S.eid],s=e.sides[v],I=inn(s).filter(i=>e.players[i]);if(s.t==='br'&&s.g+need2(I.length)>e.games)return toast(`${I.length}명이면 ${need2(I.length)}게임이 필요한데 ${s.g+1}게임부터 ${e.games-s.g}게임만 남아요. 참가자를 ${2**(e.games-s.g)}명까지 줄여 주세요.`);
    if(await upd({sides:{[v]:{act:1,open:false,...(s.t==='br'?{draw:shuffle(I),win:{}}:{})}}})){S.drawn=v;render();S.drawn=''}},
  async bwin(v){const[id,k,who]=v.split('|');if(await upd({sides:{[id]:{act:1,win:{[k]:who}}}}))render()},
  async shc(v){const[id,k]=v.split('|'),e=E[S.eid],s=e.sides[id],old=s.hc,hc=k==='t'?th0():k==='b';if(hcOf(s)===k)return;
    const put=async h=>{if(await upd({sides:{[id]:{act:1,hc:h}}})){render();return true}},go_=async()=>{if(await put(hc))toast(`${hname({hc})}${k==='n'?' 겨루게':'로'} 바꿨어요.`,()=>put(old))},F=flips(e,s,hc);if(!F.length)return go_();
    sure({t:'핸디를 바꾸면 끝난 대진의 승패가 달라져요',b:'핸디 바꾸기',soft:1,k:['적은 점수','대진표의 번호와 자리'],w:F.map(([m,n])=>`${m.g+1}게임 ${esc(nmP(e,m.x))}, ${esc(nmP(e,m.y))}: ${esc(nmP(e,m.w))} 승에서 ${n.w?esc(nmP(e,n.w))+' 승':'동점'}으로 바뀌어요.`).join('<br>'),go:go_})},
  async sdel(v,b){if(twice(b,v,'한 번 더')&&await upd({sides:{[v]:{off:true}}}))render()},
  async paid(v){const[k,m]=v.split('|'),[a,b]=k.split('_'),r=b+'_'+a,P=E[S.eid].paid||{},was=(+P[k]||0)-(+P[r]||0);if(await upd({paid:{[k]:was===+m?0:+m,...(P[r]?{[r]:0}:{})}}))render()},
  /* 회원 */
  async myavg(){const a=num($('myavg').value);if(!a)return no('에버를 숫자로 적어 주세요.','myavg');if(await write(()=>store.update('members',S.me,{a}))){toast('내 에버를 저장했어요.',0,1);render()}},
  madd(){S.f={k:'mem',n:'',a:'',w:false,h:'',op:false,back:S.f?.k==='list'?S.f:null};go()},medit(v){S.f={k:'mem',id:v,h:'',...infoOf(v),...M[v],o:M[v],back:S.f?.k==='list'?S.f:null};go()},list(){S.f={k:'list'};go()},meets(v){if(gst())return;S.f={k:'meets',h:'',my:v==='my'?1:0};go()},async mgo(v,b){if(!goOn()||b.disabled)return;const on=!goMe(v);b.disabled=true;try{await store.mgo(v,on,meets().find(m=>m.id===v)?.t);render();toast(on?`나갈 대회로 표시했어요.${P.sup&&P.on?' 전날 저녁에 폰으로 알려 드려요.':''} 신청은 신청 버튼으로 따로 해 주세요.`:'나갈 대회 표시를 지웠어요.',0,1,on&&P.sup&&P.on?4500:0)}catch(e){b.disabled=false;toast(e?.ko||'바꾸지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.')}},async mmute(v){if(!!v===!!D.info[S.me]?.nomeet)return;try{await store.mute(!!v);if(S.f?.k==='meets')render();toast(v?'접수 시작 알림을 껐어요.':'접수 시작 알림을 켰어요.',0,1)}catch(e){toast(e?.ko||'바꾸지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.')}},info(){S.f={k:'info',...infoOf(S.me),quiet:!!D.info[S.me]?.quiet};go()},qt(v){S.f.quiet=!!v;render()},
  async isave(){const f=S.f;if(!f.phone)return no('핸드폰 번호를 적어 주세요.','phone');if(!f.birth)return no('생년월일을 적어 주세요.','birth');if(infoBad(f))return;if(await write(()=>store.set('info',S.me,{phone:f.phone,birth:iso(f.birth),quiet:!!f.quiet}))){S.f=null;go()}},
  lcopy(v,b){return clip(['이름\t생년월일\t나이\t전화번호',...mlist().map(m=>{const i=D.info[m.id];return[m.n,i?.birth||'',i?.birth?'만 '+age(i.birth):'',tel(i?.phone)].join('\t')})].join('\n'),b,1)},
  async invite(v,b,fresh){let t;if(!LIVE)return toast('진짜 앱에서 누르면 초대 링크가 만들어져요.');if(!await write(async()=>{t=await store.link(S.eid,fresh)}))return;const u=location.origin+location.pathname+'#guest='+t,e=E[S.eid];
    if(navigator.share&&phone)try{await ownIcon(u);return await navigator.share({title:'Team CODE',text:`[Team CODE] ${e.title||e.kind} 게스트 초대\n${when0(e)}`,url:u})}catch(x){if(x.name==='AbortError')return}
    try{await navigator.clipboard.writeText(u);toast('초대 링크를 복사했어요.',0,1)}catch(x){const o=$('glink');o.hidden=false;o.value=u;o.focus();o.select();toast('아래 링크를 길게 눌러 복사해 주세요.')}},
  reinvite(v,b){if(twice(b,'reinv','한 번 더 누르면 옛 링크가 끝나요'))return A.invite(v,b,true)},
  /* 회원 초대 링크: 설치 안내 화면 주소에 초대 값을 붙여 보낸다. 값은 서버가 만들고 운영진만 받는다. 7일 뒤 저절로 막힌다 */
  async minvite(){if(!LIVE)return toast('진짜 앱에서 누르면 초대 링크가 만들어져요.');const t=await invGet();if(!t)return;const{u,til}=t;
    if(navigator.share&&phone)try{await ownIcon(u);return await navigator.share({title:'Team CODE',text:'[Team CODE] 클럽 앱 초대\n이 링크로 들어와서 가입해 주세요. '+til,url:u})}catch(x){if(x.name==='AbortError')return}
    try{await navigator.clipboard.writeText(u);toast('초대 링크를 복사했어요. '+til,0,1,5000)}catch(x){const o=$('mlink');o.hidden=false;o.value=u;o.focus();o.select();toast('아래 링크를 길게 눌러 복사해 주세요. '+til)}},
  /* 초대 QR: 초대 링크와 같은 값을 폰 안에서 QR로 그린다. 한 번 더 누르면 닫는다 */
  async mqr(){if(qrv){qrv=null;return render()}const t=LIVE?await invGet():{u:'Team CODE 초대 QR 예시예요. 진짜 앱에서는 가입 링크가 들어가요.',til:'예시 QR이에요. 진짜 앱에서는 초대 링크가 들어가요.'};if(!t)return;
    const q=QR.make(t.u);if(!q)return toast('QR을 만들지 못했어요. 초대 링크 보내기를 써 주세요.');qrv={q,til:t.til};render();$('mqr')?.scrollIntoView({block:'center',behavior:still()?'auto':'smooth'})},
  mqrimg(){if(qrv)return giveImg(pngFile(qrImg(qrv),'TeamCODE_invite_QR.png'),'QR 사진을 저장했어요. 카톡에서 사진으로 보내 주세요.')},
  async mreinvite(v,b){if(!twice(b,'mreinv','한 번 더 누르면 모두 막혀요'))return;if(!LIVE)return toast('진짜 앱에서 누르면 보낸 링크가 막혀요.');if(await write(()=>store.invite(true))){if(qrv){qrv=null;render()}toast('지금까지 보낸 초대 링크와 QR을 모두 막았어요. 새로 초대할 때는 초대 링크 보내기나 초대 QR 보기를 눌러 주세요.',0,1,6000)}},
  async gout(v,b){if(twice(b,'gout'+v,'한 번 더')&&await write(()=>LIVE?store.unguest(S.eid,v):store.update('events',S.eid,{guests:{[v]:undefined}})))render()},
  async gleave(v,b){if(twice(b,'gleave','한 번 더 누르면 취소돼요')&&await write(()=>store.leave())){try{localStorage.removeItem('tc-guest');sessionStorage.setItem('tc-left','1')}catch(e){}location.hash='';location.reload()}},
  async msave(){const f=S.f,n=f.n.trim(),c=M[f.id],mv_=x=>({n:x.n.trim(),a:num(x.a),w:!!x.w,h:num(x.h),op:!!x.op}),nw=mv_(f);if(c&&f.o){const o=mv_(f.o),q=mv_(c);for(const k in nw)if(nw[k]===o[k])nw[k]=q[k]}/* 내가 고친 칸만 바꾼다 */if(!n)return no('이름을 적어 주세요.','n');if(mlist().some(m=>m.n===n&&m.id!==f.id))return no('같은 이름의 회원이 있어요. 구분되게 적어 주세요.','n');if(!f.op&&!mlist().some(m=>m.op&&m.id!==f.id))return toast('운영진은 한 명 이상 있어야 해요.');if(f.id&&infoBad(f))return;if(await write(async()=>{await store.set('members',f.id||uid(),{...nw,...(M[f.id]?.tint?{tint:M[f.id].tint}:{})});const o=infoOf(f.id);if(f.id&&(o.phone!==f.phone||o.birth!==f.birth))await store.set('info',f.id,{phone:f.phone,birth:iso(f.birth),...(D.info[f.id]?.quiet?{quiet:true}:{})})})){S.f=f.back||null;go()}},
  async approve(v){const n=D.wait[v].n;if(await write(()=>store.approve(v))){render();toast(n+'님이 이제 앱을 쓸 수 있어요.',0,1)}},async deny(v,b){if(twice(b,'deny'+v,'한 번 더 누르면 거절돼요')&&await write(()=>store.deny?store.deny(v):store.del('members',v)))render()},
  kick(v){const m=M[v],n=m?.n;if(!m)return;sure({t:`${esc(n)}님을 내보낼까요?`,b:'내보내기',soft:!m.fresh,x:m.fresh?['이름과 연락처','앱 로그인']:['앱 로그인'],k:m.fresh?[]:['명단에 있던 이름과 지난 기록'],w:'앱을 더 쓸 수 없게 돼요.',go:async()=>{if(await write(()=>store.kick?store.kick(v):store.del('members',v))){render();toast(n+'님을 내보냈어요.',0,1)}}})},
  mreset(v){sure({t:`${esc(M[v].n)}님을 다시 가입하게 할까요?`,b:'다시 가입시키기',soft:1,x:['지금 비밀번호와 로그인'],k:['점수, 에버, 티어','회비와 참가비 기록'],w:'다음에 초대 링크를 보내 주세요. 같은 이름으로 가입하면 기록이 그대로 이어져요.',go:()=>A.mreset2(v)})},async mreset2(v){if(await write(()=>LIVE.app.reset(v))){S.f=null;go();toast('초대 링크를 보내 주세요. 그 링크로 들어와 같은 이름과 새 비밀번호로 다시 가입하면 기록이 그대로 이어져요.',0,0,7000)}},async logout(v,b){if(!twice(b,'out','한 번 더 누르면 로그아웃돼요'))return;if(P.on||P.ep()){await P.turn(false);try{localStorage.removeItem('tc-push')}catch(e){}}await LIVE.app.logout();location.reload()},
  async mdel(v,b){const f=S.f;if(M[f.id].op&&!mlist().some(m=>m.op&&m.id!==f.id))return toast('운영진은 한 명 이상 있어야 해요.');if(f.id===S.me)return toast('지금 보고 있는 사람은 지울 수 없어요.');const c=log(f.id).reduce((x,y)=>x+y.c,0),B=Object.values(D.bills).filter(x=>f.id in x.p).length;sure({t:`${esc(M[f.id].n)}님을 회원에서 지울까요?`,x:['연락처와 앱 로그인',B?`걷은 돈 ${B}건의 납부 기록`:'','내 공, 프레임 기록, 라인 노트'],k:[c?`지난 일정에 적힌 점수 ${c}게임`:''],w:'다시 가입해도 예전 기록과 이어지지 않아요. 비밀번호를 잊은 회원이면 지우지 말고 다시 가입시키기를 눌러 주세요.',go:async()=>{if(await write(()=>store.del('members',f.id))){S.f=null;go()}}})}
};
let lock=false;
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||lock||!store)return;lock=true;const n=did,q=told,t=setTimeout(()=>{b.classList.add('busy');b.setAttribute('aria-busy','true')},180);
  try{await A[b.dataset.a](b.dataset.v,b)}finally{lock=false;clearTimeout(t);b.classList.remove('busy');b.removeAttribute('aria-busy')}
  const m=DONE[b.dataset.a];if(did>n&&m&&told===q)toast(typeof m==='string'?m:m(b),0,1)});
const DONE={evsave:'일정을 저장했어요.',psave:'팀과 레인을 저장했어요.',start:'점수판을 저장했어요.',bsave:'회원들에게 알렸어요.',acsave:'계좌를 저장했어요.',nsave:'공지를 올렸어요.',msave:'회원을 저장했어요.',isave:'내 정보를 저장했어요.',ssave:'사이드를 만들었어요.',thsave:'핸디 표를 저장했어요.',thosave:'팀 핸디를 저장했어요.',capsave:'팀장을 저장했어요.',xsave:'미니게임을 만들었어요.',cuse:'카드를 제출했어요.',attsave:'참석자를 저장했어요.'};
document.addEventListener('change',async e=>{
  if(e.target.id==='who'){S.me=e.target.value;S.f=null;render()}
  if(e.target.id==='mon'){S.month=e.target.value;render()}
});
document.body.insertAdjacentHTML('afterbegin',badgeArt());
document.addEventListener('input',e=>{
  const t=e.target,d=t.dataset;t.classList.remove('bx');if(t.inputMode==='numeric'&&!d.raw)t.value=t.value.replace(/\D/g,'');
  if(d.f){S.f[d.f]=t.value;per()}
  else if(d.p){auto=null;const p={players:{[d.p]:{s:{['g'+d.g]:t.value}}}};E[S.eid]=merge(E[S.eid],p);queue(S.eid,p);patch();if(+t.value>300)toast('한 게임 점수는 300점까지예요.');
    else if(t.value.length===3&&t.selectionStart===3&&!/^delete/.test(e.inputType||'')){const n=nextCell(t);if(n&&n.value===''){auto=n;n.focus()}}}
  else if(d.t){const e0=E[S.eid],p0=e0.players[d.t],open=()=>{render();if($('mvt'))$('mvt').open=true;$('m-'+d.t)?.focus()};
    if(pl(e0).filter(x=>x.team===p0.team).length<2){open();return toast('한 팀에 한 명은 남아 있어야 해요. 다른 사람을 먼저 이 팀으로 옮겨 주세요.')}
    const p={players:{[d.t]:{team:+t.value}}};E[S.eid]=merge(E[S.eid],p);queue(S.eid,p,0);open();toast(`${p0.n} 님을 ${TN(+t.value)}으로 옮겼어요.`,0,1)}
});
/* 점수 칸: 세 자리를 다 적으면 빈 다음 칸으로 넘어가고, 100점 넘던 점수를 두 자리로 줄이거나 지우면 되돌릴 수 있게 알린다 */
let ed=null,auto=null;const nextCell=t=>{const g=t.dataset.g,L=[...V.querySelectorAll(`input[data-g="${g}"]:not([readonly])`)];return L[L.indexOf(t)+1]||V.querySelector(`input[data-g="${+g+1}"]:not([readonly])`)};
function scEdit(){const x=ed;if(!x)return;const p=E[x.id]?.players?.[x.p],now=p?.s?.['g'+x.g]??'';if(!p||now===x.was)return;const was=x.was;x.was=now;
  if(good(was)&&+was>=100&&(now===''||+now<100))toast(`${p.n} ${+x.g+1}게임 ${was}점을 ${now===''?'지웠어요':now+'점으로 바꿨어요'}.`,()=>{const q={players:{[x.p]:{s:{['g'+x.g]:was}}}};E[x.id]=merge(E[x.id],q);queue(x.id,q);const i=$(`s-${x.p}-${x.g}`);if(i&&S.eid===x.id)i.value=was;x.was=was;patch()},false)}
document.addEventListener('focusin',e=>{const t=e.target;if(t.dataset?.p&&!t.readOnly)ed={id:S.eid,p:t.dataset.p,g:t.dataset.g,was:t.value}});
document.addEventListener('focusout',e=>{if(e.target.dataset?.p&&!e.target.readOnly)scEdit()});
document.addEventListener('beforeinput',e=>{const t=e.target;if(t.dataset?.p&&!t.readOnly&&e.data&&/\d/.test(e.data)&&t.value.length>=3&&t.selectionStart===t.selectionEnd)toast('한 칸에 세 자리까지 적을 수 있어요. 고치려면 먼저 지워 주세요.')});
document.addEventListener('click',e=>{const t=e.target.closest?.('input[data-p][readonly]'),ev=E[S.eid];if(t&&ev?.players?.[t.dataset.p])toast(roMsg(ev,{...ev.players[t.dataset.p],id:t.dataset.p}))});
document.addEventListener('keydown',e=>{const d=e.target.dataset;if(e.key!=='Enter'||e.isComposing)return;
  if(d.p){if(auto===e.target&&e.target.value===''){auto=null;return e.preventDefault()}const n=nextCell(e.target);n?n.focus():e.target.blur()}else if(d.f==='gn'||d.f==='ga')A.gadd()});
document.addEventListener('focusout',()=>setTimeout(()=>{if(dirty&&!S.f&&!hold&&!V.contains(document.activeElement))render()}));
/* 인터넷이 끊기면 맨 위에 띠로 알리고, 다시 이어지면 최신 기록을 받는다 */
{let was=false;const net=()=>{const off=navigator.onLine===false;document.body.classList.toggle('off',off);$('off').hidden=!off;if(was&&!off){store?.refresh?.().catch(()=>{});outGo()}was=off};addEventListener('online',net);addEventListener('offline',net);net()}
/* 참가비 알림을 눌러 들어왔을 때: 화면 아무 곳이나 한 번 누르면 토스가 열린다. 누르지 않고 저절로 열면 크롬이 토스로 갈지 묻는 창을 띄워서 쓰지 않는다 */
function goPay(id){if(location.hash.startsWith('#pay='))history.replaceState(history.state,'',location.pathname+location.search);const e=E[id];if(!e||!owes(e)||e.pay?.[S.me]||!acct().no)return;
  document.getElementById('paygo')?.remove();const d=document.createElement('dialog');d.id='paygo';d.className='ins';d.setAttribute('aria-label','참가비 보내기');d.innerHTML=`<h2>참가비를 보내 주세요</h2><p class="soft">${esc(e.title||e.kind)} 참석자로 들어갔어요.</p><p class="big">${won(feeOf(e))}</p>${acLine()}<button type="button" class="go wide" data-u="toss" style="margin-top:12px">토스로 보내기</button><div class="yn" style="margin-top:8px"><button type="button" data-u="copy">계좌 복사</button><button type="button" class="key" data-u="sent">송금 완료</button></div><button type="button" class="wide" data-u="later">나중에 보내기</button>`;
  d.onclick=v=>{const u=v.target.closest('[data-u]')?.dataset.u;if(u==='copy')return void A.acct(0,v.target.closest('button'));d.close();if(u==='later')return;if(u==='sent')return void A.epay(id);S.tossed=id;render();openToss(feeOf(e))};d.onclose=()=>d.remove();document.body.append(d);d.showModal();d.querySelector('.go').focus()}
/* 알림을 누르면 그 일정이나 화면을 연다. 적는 중이면 그대로 둔다 */
const jump=h=>{if(!store||S.f)return false;const m=h.match(/^(?:ev|pay|play)=([a-z0-9]{4,40})$/);if(m){E[m[1]]?h.startsWith('play')&&E[m[1]].players&&!gst()?A.popen(m[1]):A.open(m[1]):A.tab('game');if(h.startsWith('pay'))goPay(m[1])}else if((h==='meets'||h.startsWith('go='))&&!gst())A.meets();else if(h==='season'&&!gst())A.season(quarters().find(q=>q<qOf(day()))||quarters()[0]||'x');else if(['home','game','bill','club'].includes(h))A.tab(h);else return false;return true};
navigator.serviceWorker?.addEventListener?.('message',async e=>{if(typeof e.data?.go!=='string'||!store)return;await store.refresh?.().catch(()=>{});jump(e.data.go)});
addEventListener('hashchange',()=>{if(/^#(ev=|pay=|play=|season|meets|go=)/.test(location.hash))return void jump(location.hash.slice(1));if(/^#guest=[0-9a-f]{32}$/.test(location.hash)&&location.hash.slice(7)!==INV&&!(op()||D.info[S.me]))return location.reload();const h=location.hash.slice(1);if(['home','game','bill','rank','club'].includes(h)&&h!==S.tab)A.tab(h)});

/* 당겨서 새로고침: 맨 위에서 아래로 당기면 최신 기록과 새 버전을 함께 받는다. 적는 화면에서는 쓰지 않는다 */
{const o=document.createElement('div'),MAX=96,ON=64;o.id='ptr';o.hidden=true;o.setAttribute('aria-hidden','true');o.innerHTML='<i></i>';document.body.append(o);
  let y0=0,x0=0,on=0,d=0,run=false;const put=v=>{o.hidden=!v;o.style.transform=`translate(-50%,${v}px)`;o.classList.toggle('ok',v>=ON);o.firstChild.style.rotate=v*4+'deg'};
  const can=e=>!run&&e.touches.length===1&&scrollY<=0&&!S.f&&!hold&&!lock&&!document.querySelector('dialog[open]')&&!e.target.closest('input,select,textarea');
  const end=async go=>{const was=on;on=0;if(was!==2)return;if(!go||d<ON){d=0;return put(0)}
    run=true;put(ON);o.classList.add('run');status('불러오는 중');const t0=Date.now();document.activeElement?.blur?.();let ok=true;
    try{await Promise.all(Object.keys(pend).map(flush));if(navigator.onLine===false)throw 0;if(await window.fresh?.())return;const re=!store&&V.querySelector('[data-go=re]');if(re)re.click();else await store?.refresh?.()}catch(e){ok=false}
    await nap(Math.max(0,500-(Date.now()-t0)));run=false;d=0;o.classList.remove('run');put(0);status(Object.keys({...pend,...busy}).length?'보관 중':'저장됨');if(!ok)toast('인터넷 연결을 확인하고 다시 당겨 주세요.');else if(store)toast('최신 내용으로 바꿨어요.',0,1)};
  document.addEventListener('touchstart',e=>{if(on===2&&e.touches.length>1)return void end(false);on=can(e)?1:0;d=0;y0=e.touches[0].clientY;x0=e.touches[0].clientX},{passive:true});
  document.addEventListener('touchmove',e=>{if(!on)return;const y=e.touches[0].clientY-y0,x=Math.abs(e.touches[0].clientX-x0);if(on===1){if(Math.abs(y)<8&&x<8)return;if(y<=x||scrollY>0)return void(on=0);on=2}
    if(e.cancelable)e.preventDefault();d=Math.max(0,Math.min(MAX,(y-8)*.55));put(d)},{passive:false});
  document.addEventListener('touchend',()=>end(true));document.addEventListener('touchcancel',()=>end(false))}

/* 옆으로 밀어 넘기기: 화면을 옆으로 밀면 보이는 고르는 줄, 위쪽 탭, 아래 메뉴 차례로 옆 칸을 찾아 그 단추를 누른 것처럼 넘어간다.
   안쪽 묶음이 끝 칸이면 바깥 묶음의 옆 칸으로 간다. 글을 적는 화면, 일정 안이나 사람 화면의 바깥 메뉴, 옆으로 스크롤되는 곳에서는 쓰지 않는다.
   점수 화면은 거의 점수 칸이라 칸 위에서 밀어도 넘어간다. 숫자가 든 칸을 적고 있을 때 그 칸 안에서만 넘기지 않는다. 적은 점수는 한 글자마다 이미 담겨 있어서 넘어가도 남는다 */
const SWA=new Set(['g','view','sort','season']),swOff=()=>!!S.f&&S.f.k!=='meets';
function swTo(d){
  if(swOff())return null;
  const sib=b=>{let x=b;do x=d>0?x.nextElementSibling:x.previousElementSibling;while(x&&(x.tagName!=='BUTTON'||x.disabled));return x},top=HD.getBoundingClientRect().bottom;
  const seg=[...V.querySelectorAll('.seg:not(.mk):not(.tg)')].find(s=>{const b=s.querySelector('button');return b&&(SWA.has(b.dataset.a)||b.dataset.a==='set'&&b.dataset.k==='h'&&S.f?.k==='meets')});
  if(seg){const r=seg.getBoundingClientRect(),on=seg.querySelector('button.on'),t=on&&r.bottom>top&&r.top<innerHeight&&sib(on);if(t)return[t,[...V.children].indexOf(seg)]}
  if(S.f||S.pid||S.sea)return null;
  const T=$('tabs'),a=!T.hidden&&T.querySelector('button.on'),t=a&&sib(a);if(t)return[t,-1];
  if(S.eid)return null;
  const n=document.querySelector('nav button[aria-current]'),u=n&&n.offsetParent&&sib(n);return u?[u,-1]:null}
{let x0=0,y0=0,t0=0,on=0,dx=0,to=null,tm=0;
  const free=e=>{for(let o=e.target;o&&o!==document.body;o=o.parentElement){if(o.matches?.('input,select,textarea,[contenteditable]')&&!(o.matches('input[data-p]')&&(o.readOnly||!o.value||o!==document.activeElement)))return false;if(o.scrollWidth>o.clientWidth+1&&/auto|scroll/.test(getComputedStyle(o).overflowX))return false}return true};
  const can=e=>{const t=e.touches[0];return e.touches.length===1&&!!store&&!lock&&!hold&&!document.body.classList.contains('out')&&!document.querySelector('dialog[open]')&&!swOff()&&(e.target===document.body||e.target===document.documentElement||!!e.target.closest?.('#v,#sum,#tabs'))&&t.clientX>24&&t.clientX<innerWidth-24&&free(e)};
  const put=v=>{clearTimeout(tm);V.style.transition='none';V.style.transform=`translateX(${v}px)`},clear=()=>{clearTimeout(tm);V.style.transition=V.style.transform=''};
  const back=()=>{if(!V.style.transform)return;V.style.transition='transform .2s cubic-bezier(.2,.8,.2,1)';V.style.transform='translateX(0)';tm=setTimeout(clear,220)};
  document.addEventListener('touchstart',e=>{if(on===2)back();on=can(e)?1:0;dx=0;to=null;x0=e.touches[0].clientX;y0=e.touches[0].clientY;t0=e.timeStamp},{passive:true});
  document.addEventListener('touchmove',e=>{if(!on)return;if(e.touches.length>1){on=0;return back()}const x=e.touches[0].clientX-x0,y=e.touches[0].clientY-y0;
    if(on===1){if(Math.abs(x)<10&&Math.abs(y)<10)return;if(Math.abs(x)<Math.abs(y)*1.5)return void(on=0);on=2}
    if(e.cancelable)e.preventDefault();if(!to||x<0!==dx<0)to=[swTo(x<0?1:-1)];dx=x;
    /* 손가락을 따라 조금만 끌려온다. 넘어갈 곳이 없으면 훨씬 덜 끌려온다 */
    if(!still())put(Math.sign(x)*Math.min(to[0]?56:14,Math.abs(x)*(to[0]?.4:.12)))},{passive:false});
  const end=(e,ok)=>{const was=on;on=0;if(was!==2)return;const d=dx<0?1:-1,far=Math.abs(dx)>=64||Math.abs(dx)>=36&&Math.abs(dx)/Math.max(1,e.timeStamp-t0)>.5,t=ok&&far&&swTo(d);
    if(!t)return back();clear();const a=document.activeElement;if(a?.matches('input[data-p]'))a.blur();swDir=d;swAt=t[1];try{t[0].click()}finally{swDir=0;swAt=-1}};
  document.addEventListener('touchend',e=>end(e,true));document.addEventListener('touchcancel',e=>end(e,false))}

/* 로그인 */
async function gate(msg=''){
  document.body.classList.add('out');$('sum').hidden=true;V.innerHTML=skel;const R=LIVE.app??=remote({...LIVE,lib:window.supabase});let me;status('');
  const show=(h,q)=>{reveal();$('sum').hidden=true;V.innerHTML=(h.includes('<form')&&!h.includes('data-guest')||h.includes('id="wt"')||h.includes('id="fst"')?window.installCard?.()||'':'')+h;const f=V.querySelector('form');if(f)f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('.go'),t=b.textContent,x=$('er');x.textContent='';b.disabled=true;b.textContent='확인하는 중';const end=morph(b,1);if(!end)b.classList.add('busy');let done;try{const nx=await q(new FormData(f));await end?.(1);done=1;await nx?.()}catch(err){if(!done)await end?.();b.classList.remove('mo');b.style.clipPath='';x.textContent=err.ko||'인터넷 연결을 확인하고 다시 눌러 주세요.';b.disabled=false;b.classList.remove('busy');b.textContent=t;shake(f)}};V.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>b.dataset.go==='in'?signin():b.dataset.go==='up'?signup():b.dataset.go==='out'?R.logout().then(()=>gate()):b.dataset.go==='chk'?gate('아직 확인 전이에요. 운영진이 확인하면 들어갈 수 있어요.'):gate())};
  const pin=(l,ac)=>`<label>${l}<input name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" minlength="6" required autocomplete="${ac}" data-raw="1"></label>`,name='<label>이름<input name="name" maxlength="12" required autocomplete="username"></label>',sex='<label>성별<select name="w" required><option value="" disabled selected hidden>골라 주세요</option><option value="0">남자</option><option value="1">여자</option></select></label>',er=`<p class="err" id="er" role="alert">${esc(msg)}</p>`;
  const signin=()=>show(`<form class="card gate"><h2>로그인</h2>${name}${pin('비밀번호 숫자 6자리','current-password')}${er}<button class="go">로그인</button><button type="button" class="wide" data-go="up">처음이라면 가입하기</button></form><p class="soft" style="padding:0 4px">비밀번호를 잊었으면 단톡방에서 운영진에게 말해 주세요. 운영진이 비밀번호를 지워 주면, 운영진이 보내 주는 초대 링크로 들어와 같은 이름으로 다시 가입해서 기록을 그대로 이어 쓸 수 있어요.</p>`,async d=>{P.hey();await R.login(d.get('name').trim(),d.get('pin'));return()=>gate()});
  /* 가입은 초대 링크로 들어온 사람만 한다. 링크에 든 값은 pwa.js 가 이 폰에 적어 둔다. 아이폰의 깐 앱처럼 값을 못 받은 곳에서는 링크를 붙여 넣어도 된다 */
  const JK='tc-join',jt=()=>{try{return localStorage.getItem(JK)||''}catch(e){return''}},jdrop=()=>{try{localStorage.removeItem(JK)}catch(e){}},OLD='이 초대 링크는 기한이 지났거나 막혀서 더 이상 쓸 수 없어요. 운영진에게 새 초대 링크를 받아 주세요.';
  const needInv=(m='')=>show(`<form class="card gate" id="inv"><h2>초대 링크가 필요해요</h2><span class="soft">가입은 운영진이 보낸 초대 링크로 들어와야 할 수 있어요. 카톡에서 초대 링크를 눌러 주세요. 링크를 복사해 뒀으면 아래 칸에 붙여 넣어도 돼요.</span><label>초대 링크 붙여넣기<input name="link" required autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://" data-raw="1"></label><p class="err" id="er" role="alert">${esc(m)}</p><button class="go">이 링크로 가입하기</button><button type="button" class="wide" data-go="in">이미 가입했어요, 로그인</button></form>`,async d=>{const t=String(d.get('link')).match(/[?&#]j(?:oin)?=([0-9a-f]{32})(?![0-9a-f])/)?.[1];if(!t)throw{ko:'초대 링크가 아니에요. 운영진이 보낸 링크를 그대로 붙여 넣어 주세요.'};if(!await R.invite(t))throw{ko:OLD};try{localStorage.setItem(JK,t)}catch(e){}return()=>signup()});
  const signup=()=>{const tk=jt();if(!tk)return needInv();const gone=()=>{jdrop();needInv(OLD)};
    R.invite(tk).then(ok=>{if(!ok&&jt()===tk&&V.querySelector('form.gate [name=phone]'))gone()}).catch(()=>{}); // 링크가 바뀌었으면 다 적기 전에 알린다
    show(`<form class="card gate"><h2>가입하기</h2>${name.replace('이름<','실제 이름<')}${pin('새 비밀번호 숫자 6자리','new-password')}<label>핸드폰 번호<input name="phone" type="tel" inputmode="numeric" maxlength="17" required autocomplete="tel" placeholder="01012345678"></label><label>생년월일 8자리<input name="birth" inputmode="numeric" maxlength="8" required autocomplete="off" placeholder="19900101"></label>${sex}<p class="soft" style="margin-top:12px">비밀번호는 생일이나 123456처럼 맞히기 쉬운 숫자로는 만들 수 없어요. 핸드폰 번호와 생년월일은 회원 명단과 본인 확인에만 쓰고, 운영진과 본인만 볼 수 있어요. 생일 날에는 회원들에게 축하 알림이 가요. 태어난 해는 보이지 않고, 메뉴의 내 정보에서 끌 수 있어요.${P.can()?' 폰에서 알림을 허용할지 물으면 허용을 눌러 주세요. 팀과 낼 돈을 알려 드려요.':''}</p>${er}<button class="go">가입하기</button><button type="button" class="wide" data-go="in">이미 가입했어요</button></form><p class="soft" style="padding:0 4px">가입하면 바로 쓸 수 있어요. 클럽에 이름이 같은 회원이 있으면 이름 뒤에 글자를 하나 붙여 주세요.</p>`,async d=>{const ph=d.get('phone').replace(/\D/g,'').replace(/^82(?=1)/,'0'),bi=iso(d.get('birth'));if(!telOk(ph))throw{ko:'핸드폰 번호를 01012345678처럼 적어 주세요.'};if(!bi)throw{ko:'생년월일을 19900101처럼 8자리로 적어 주세요.'};P.hey();try{await R.join(d.get('name').trim(),d.get('pin'),{phone:ph,birth:bi,w:d.get('w')==='1',inv:tk})}catch(e){if(e?.message==='invite')setTimeout(gone);throw e}return()=>gate()})};
  /* 이 폰에서 처음 여는 사람에게는 가입과 로그인 가운데 하나를 먼저 고르게 한다 */
  const was=()=>{try{return localStorage.getItem('tc-was')||Object.keys(localStorage).some(k=>k.startsWith('tc-guide-'))}catch(e){return 1}},first=()=>show('<div class="card gate" id="fst"><h2>처음 오셨나요?</h2><span class="soft">Team CODE 회원이 팀, 점수, 랭킹, 회비를 보는 앱이에요.</span><button type="button" class="go wide" data-go="up" style="margin-top:16px">처음이에요, 가입하기</button><button type="button" class="wide" data-go="in">이미 가입했어요, 로그인</button></div>');
  const keptNote=()=>{try{return Object.keys(localStorage).some(k=>k.startsWith(OUT+'-'))?' 적어 둔 점수는 이 폰에 보관돼 있고, 연결되면 저절로 보내요.':''}catch(e){return''}};
  try{me=await R.who()}catch(e){return show(`<div class="card"><b class="ct">연결이 안 돼요</b><span class="soft">인터넷 연결을 확인하고 다시 눌러 주세요.${keptNote()}</span><button class="go wide" data-go="re">다시 연결하기</button></div>`)}
  if(!me){let g;try{g=JSON.parse(localStorage.getItem('tc-guest'))}catch(e){}
    const gone=()=>{try{localStorage.removeItem('tc-guest')}catch(e){}if(location.hash.startsWith('#guest='))history.replaceState(null,'',location.pathname);show('<div class="card"><b class="ct">게스트 초대가 끝났어요</b><span class="soft">다시 참여하려면 새 초대 링크를 받아 주세요.</span><button class="wide" data-go="in">회원 로그인</button></div>')};
    const enter=async k=>{const st=await R.guest(k,()=>location.reload());S.me=st.me;S.tab='game';S.eid=st.id;S.view='join';document.body.classList.remove('out');document.body.classList.add('gst');boot(null,st)};
    if(g&&(!INV||g.t===INV))try{return await enter(g.k)}catch(e){if(e.message==='guest_gone')return gone();return show('<div class="card"><b class="ct">연결이 안 돼요</b><span class="soft">인터넷 연결을 확인하고 다시 눌러 주세요.</span><button class="go wide" data-go="re">다시 연결하기</button></div>')}
    if(INV){let e;try{e=await R.peek(INV)}catch(x){return show(`<div class="card"><b class="ct">${esc(x.ko||'연결이 안 돼요')}</b><button class="go wide" data-go="re">다시 확인하기</button><button class="wide" data-go="in">회원 로그인</button></div>`)}
      return show(`<form class="card gate" data-guest="1"><h2>${esc(e.title||e.kind)}에 초대받았어요</h2><p class="soft">${when(e)}</p><label>이름<input name="n" maxlength="12" required autocomplete="off"></label><label>에버 (모르면 비워 두세요)<input name="a" inputmode="numeric" maxlength="3" autocomplete="off"></label>${sex}${er}<button class="go">게스트로 참석하기</button><button type="button" class="wide" data-go="in">회원 로그인</button></form>`,async d=>{const k=await R.gjoin(INV,d.get('n').trim(),d.get('a'),d.get('w')==='1');try{localStorage.setItem('tc-guest',JSON.stringify({k,t:INV}))}catch(x){}return()=>enter(k)})}
    let left;try{left=sessionStorage.getItem('tc-left');sessionStorage.removeItem('tc-left')}catch(e){}
    if(left)return show('<div class="card"><b class="ct">게스트 참석을 취소했어요</b><span class="soft">다시 참석하려면 받은 초대 링크를 한 번 더 눌러 주세요.</span><button class="wide" data-go="in">회원 로그인</button></div>');
    return msg||was()?signin():first()}
  try{localStorage.setItem('tc-was','1')}catch(e){}
  if(me.status!=='ok')return show(`<div class="card" id="wt"><b class="ct">${esc(me.n)}님, 운영진이 확인하고 있어요</b><span class="soft">명단에 같은 이름이 있어서, 본인인지 확인한 뒤에 쓸 수 있어요. 단톡방에서 운영진에게 가입했다고 알려 주세요. 확인됐다고 들으면 아래 버튼을 눌러 주세요.</span>${msg?`<p class="err" role="alert" style="margin-top:12px">${esc(msg)}</p>`:''}<button class="go wide" data-go="chk">확인됐는지 보기</button><button class="wide" data-go="out">다른 이름으로 로그인</button></div>`);
  try{const st=await R.open();S.me=me.id;document.body.classList.remove('out');boot(null,st)}catch(e){show(`<div class="card"><b class="ct">기록을 불러오지 못했어요</b><span class="soft">인터넷 연결을 확인하고 다시 눌러 주세요.${keptNote()}</span><button class="go wide" data-go="re">다시 불러오기</button></div>`)}
}
function boot(d,st){
  if(d?.S){Object.assign(S,d.S);pend=d.pend||{}}else{const h=location.hash.slice(1);if(['game','bill','rank','club'].includes(h))S.tab=h;const m=h.match(/^(?:ev|pay|play)=([a-z0-9]{4,40})$/);if(m){S.tab='game';S.eid=m[1];S.view=h.startsWith('play')?'mini':'join'}else if(h==='season'){S.tab='rank';S.rv='rank';S.sea='x'}}
  if(!d?.S&&!gst()&&!INV&&history.state?.k!=null)for(const x of HK)S[x]=history.state.n[x];
  if(AT?.s)Object.assign(S,AT.s,gst()?{eid:S.eid}:{});
  if(!ORD.tab.includes(S.tab))S.tab='home'; // 없어진 사진 탭을 보던 폰
  store=st;let on=0;if(LIVE&&st&&!d?.S)outLoad();let kn=0;store.say?.on?.(e=>{if(e)Y.L[e]!==undefined&&hear(e);else if(S.eid&&Y.L[S.eid])hear(S.eid)});
  for(const c in D)store.on(c,x=>{if(c==='events'){/* 이름을 토너먼트로 바꾸기 전에 만든 것 */for(const e of Object.values(x))for(const s of Object.values(e.sides||{}))if(s.n==='브리킷')s.n='토너먼트';RAW={...x};if(back)kn=outFit(x);for(const p of[busy,pend])for(const i in p)if(x[i])x[i]=merge(x[i],p[i]);E=x}if(c==='members')M=x;D[c]=x;if(on)incoming()});
  on=1;if(!M[S.me])S.me=mlist()[0].id;status('저장됨');render();Object.keys(pend).forEach(i=>queue(i,{}));if(AT){scrollTo(0,AT.y||0);toast('새 버전으로 바뀌었어요.',0,1)}
  if(kn)toast(`보관해 둔 점수 ${kn}칸을 보내고 있어요.`,0,1);else if(lostN){toast(`보관해 둔 점수는 그사이 다른 사람이 고쳐서 그대로 뒀어요 (${lostN}칸).`,0,0,6000);lostN=0}outDone();reveal();P.init();if(op())pullQ();{const m=!d?.S&&location.hash.match(/^#pay=([a-z0-9]{4,40})$/);if(m)goPay(m[1])}if(!d?.S&&!gst()&&!seen()&&!$('paygo'))opened.then(guide);
}
gate();
}
(async()=>{const s=document.querySelector('style[data-c]')||document.querySelector('style');if(!s||s.dataset.c==='702a526788')return;
  for(let i=0;i<5;i++){try{const r=await fetch('index.html?c=702a526788'+i,{cache:'no-store'}),n=r.ok&&new DOMParser().parseFromString(await r.text(),'text/html').querySelector('style[data-c="702a526788"]');if(n){s.textContent=n.textContent;s.dataset.c='702a526788';return}}catch(e){}await new Promise(r=>setTimeout(r,4000))}})();
