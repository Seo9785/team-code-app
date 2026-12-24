// node render.js <fps> <출력폴더> [장면 이름,...] [간격초: 그 간격으로만 찍기]
const{chromium}=require('playwright'),fs=require('fs');const FPS=+process.argv[2],OUT=process.argv[3],W=(process.argv[4]||'').split(',').filter(Boolean),EV=+process.argv[5]||0,B=60/152,SUB=require('./sub.json')[process.env.SC?'op':'mem'],SC=require(process.env.SC||'./scenes.js').map(s=>({...s,sub:SUB[s.n]})),NAVY=!!process.env.SC,srv=require('./srv.js')(+process.env.PORT||8152),U='http://localhost:'+(process.env.PORT||8152);
fs.mkdirSync(OUT,{recursive:true});const STUB=()=>{if(window===top)return;try{Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{}}})}catch(e){}try{navigator.canShare=()=>true;navigator.share=async d=>{top.__shared=URL.createObjectURL(d.files[0])}}catch(e){}for(let i=1;i<13;i++)try{localStorage.setItem('tc-guide-m'+i,'1')}catch(e){}
let now=Date.parse('2026-12-24T10:00:00+09:00');const n0=now,RD=Date;let q=[],id=1;class FD extends RD{constructor(...a){a.length?super(...a):super(now)}static now(){return now}}window.Date=FD;performance.now=()=>now-n0;window.setTimeout=(f,ms,...a)=>{q.push({id:++id,t:now+(+ms||0),f,a});return id};window.setInterval=(f,ms,...a)=>{q.push({id:++id,t:now+ms,f,a,e:ms});return id};window.clearTimeout=window.clearInterval=i=>{q=q.filter(x=>x.id!==i)};window.requestAnimationFrame=f=>setTimeout(()=>f(now-n0),16);window.cancelAnimationFrame=clearTimeout;
window.__tick=d=>{const e=now+d;for(;;){q.sort((a,b)=>a.t-b.t);const x=q[0];if(!x||x.t>e)break;now=Math.max(now,x.t);if(x.e)x.t+=x.e;else q.shift();try{typeof x.f==='function'&&x.f(...x.a)}catch(r){console.log('TERR',r.message)}}now=e}};
const K='teamcode-preview-12';
(async()=>{const b=await chromium.launch(),jobs=SC.map((s,i)=>({...s,i})).filter(s=>!W.length||W.includes(s.n));
 // 긴 장면은 나누지 않고, 장면마다 한 쪽씩 네 개가 같이 찍는다
 jobs.sort((a,b)=>(b.b[1]-b.b[0])-(a.b[1]-a.b[0]));const one=async()=>{for(let s;s=jobs.shift();)try{await scene(s)}catch(e){console.log('X',s.n,e.message.slice(0,400));process.exitCode=1}};
 async function scene(s){const c=await b.newContext({viewport:{width:1080,height:1920},userAgent:'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36',timezoneId:'Asia/Seoul',locale:'ko-KR',serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',s.n,e.message));p.on('console',m=>/TERR/.test(m.text())&&console.log(s.n,m.text()));p.setDefaultTimeout(15000);await p.addInitScript(STUB);if(NAVY)await p.addInitScript(()=>{window.NAVY=1});
  await p.goto(U+'/comp.html');await p.evaluate(()=>document.fonts.load('80px Jua','가나다라마바사'));const d0=s.b[0]*B,LEN=(s.b[1]-s.b[0])*B;
  const f0=Math.round(d0*FPS),f1=Math.round(s.b[1]*B*FPS);
  // 장면 도중에 화면을 통째로 바꿀 때(swap)도 같은 방법으로 연다
  let f;const load=async(u=s.url)=>{await p.evaluate(u=>new Promise(r=>{const f=document.getElementById('f');f.onload=r;f.src=u}),u+'?'+Math.random());return p.frames().find(f=>f.url().includes(u))},tk=async n=>{for(let i=0;i<n;i++){await f.evaluate(()=>{__tick(100);document.getAnimations().forEach(a=>{try{a.finish()}catch(e){}})});}};
  if(s.url){f=await load();
   if(s.url==='/pv'){await tk(30);
    if(s.edit)await f.evaluate(([K,m])=>{const d=JSON.parse(localStorage.getItem(K))||null;if(!d)throw Error('저장소 없음')},[K,s.edit]).catch(async()=>{await f.evaluate(()=>{const s=document.querySelector('#who');s.value='m2';s.dispatchEvent(new Event('change',{bubbles:true}));});});
    const ck=async x=>{await f.locator(x).first().evaluate(e=>e.click());for(let i=0;i<4;i++){await p.waitForTimeout(40);await tk(5)}};
    const who=async v=>{await f.evaluate(v=>{const s=document.querySelector('#who');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))},v);await tk(3)},tab=async v=>{await f.evaluate(v=>document.querySelector(`nav [data-v=${v}]`).click(),v);await tk(8)};
    if(s.edit){ // 저장소에 한 번 쓰게 한 다음 고친다
     await who('m1');await tab('game');await ck('#v [data-a=open][data-v=e2]');await ck('#v [data-a=rsvp]');
     if(s.edit==='side'){await tab('game');await ck('#v [data-a=open][data-v=e1]');await ck('#v [data-a=rsvp]');await ck('#v [data-a=setup]');await ck('#v [data-a=start]');await ck('#tabs [data-v=side]');await ck('#v [data-a=snew]');await ck('#v [data-a=ssave]')}
     await f.evaluate(([K,m])=>{const d=JSON.parse(localStorage.getItem(K)),e=d.events.e3;if(m==='score'){e.players.m1.s.g3='';e.players.m3.s.g3='';}if(m==='gap')d.events.e1.rsvp={m11:'yes',m10:'yes',m6:'yes',m4:'yes'};if(m==='br'){for(const i in e.players)e.players[i].s.g2='';delete e.sides.x1;delete e.sides.x5}localStorage.setItem(K,JSON.stringify(d));localStorage.removeItem('tc-cheer')},[K,s.edit]);f=await load();await tk(30)}
    await who(s.me);await tab(s.tab);if(s.open)await ck(`#v [data-a=open][data-v=${s.open}]`);if(s.view)await ck(`#tabs [data-a=view][data-v=${s.view}]`);for(const x of s.pre||[])x.startsWith('who:')?await who(x.slice(4)):await ck(x);
    if(s.n==='br')await f.evaluate(K=>{window.__fin=()=>{const G={m3:225,m1:193,m2:172},p={};for(const i of['m1','m2','m3','m4','m5','m6','m7','m8'])p[i]={s:{g2:String(G[i]||160)}};window.__st.update('events','e3',{players:p})}},K);
    await tk(60);if(s.preScroll)await f.evaluate(([x,o])=>scrollTo(0,document.querySelector(x).getBoundingClientRect().top+scrollY-o),s.preScroll)}
   await p.waitForTimeout(150)}
  await p.evaluate(([s,g])=>init(s,g),[s,d0]);await p.waitForTimeout(100);let nx=0;
  for(let k=f0;k<f1;k++){const t=(k-f0)/FPS;const a=await p.evaluate(([t,d])=>step(t,d),[t,1/FPS]);if(a&&a.swap){const w=a.swap;f=await load(w.url);await tk(30);await f.evaluate(v=>{const s=document.querySelector('#who');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))},w.me);await tk(3);await f.evaluate(v=>document.querySelector(`nav [data-v=${v}]`).click(),w.tab);await tk(30);await p.waitForTimeout(150)}else if(a)await p.waitForTimeout(80);if(EV&&t<nx)continue;nx+=EV;await p.screenshot({path:`${OUT}/${EV?s.i+'_'+s.n+'_'+t.toFixed(1).padStart(4,'0'):String(k).padStart(5,'0')}.jpg`,type:'jpeg',quality:EV?70:93})}
  await c.close()}
 await Promise.all([one(),one(),one(),one()]);await b.close();srv.close()})()
