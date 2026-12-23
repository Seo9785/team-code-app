// 설명 영상 만들기: cap.js(앱 화면 캡처) -> r.js 0 4 ... 3 4(장면 그리기) -> ffmpeg. 경로는 /home/user/vid 기준
const{chromium}=require('playwright'),fs=require('fs');const H=fs.readFileSync('/home/user/team-code-app/tests/preview.html');const s=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(H)}).listen(8128);
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:700},deviceScaleFactor:2.5,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile'}),p=await c.newPage();p.setDefaultTimeout(5000);await p.addInitScript(()=>{for(let i=1;i<13;i++)localStorage.setItem('tc-guide-m'+i,'1')});const meta={};
const w=n=>p.waitForTimeout(n||150),ck=async(a,v)=>{await p.click(`#v [data-a="${a}"]${v!=null?`[data-v="${v}"]`:''}, #tabs [data-a="${a}"]${v!=null?`[data-v="${v}"]`:''}`);await w()};
const who=async v=>{await p.evaluate(v=>{const s=document.querySelector('#who');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))},v);await w()},D=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('teamcode-preview-10')));
const css=()=>p.addStyleTag({content:'body>*:has(#who):not(main):not(#v){display:none!important}nav,#toast{display:none!important}'});
const snap=async(n,tap,anchor,off=16)=>{await p.evaluate(([a,off])=>{const e=typeof a==='string'?[...document.querySelectorAll(a)].pop():null;scrollTo(0,0);if(e){const y=e.getBoundingClientRect().top;scrollTo(0,Math.max(0,y-off))}},[anchor,off]);await w();const L=tap?p.locator(tap).last():null,bx=L?await L.boundingBox():null;meta[n]=bx;await p.screenshot({path:n+'.png'})};
const go=async()=>{await p.goto('http://localhost:8128/');await p.waitForSelector('nav');await p.evaluate(()=>document.fonts.ready);await css()},nav=async(v)=>{await p.evaluate(v=>document.querySelector(`nav [data-v=${v}]`).click(),v);await w()};
await go();await nav('game');await ck('open','e1');console.log(await p.evaluate(()=>[...document.body.children].map(e=>e.tagName+'#'+e.id+'.'+e.className+' '+getComputedStyle(e).display).join('\n')));
for(const m of['m1','m9']){await who(m);const r=p.locator('#v [data-a=rsvp]').first();if(await r.getAttribute('aria-pressed')!=='true')await r.click();await w()}
let N=Object.entries((await D()).events.e1.rsvp).filter(x=>x[1]==='yes').map(x=>x[0]);console.log('yes',N);
await who('m1');await ck('setup');await ck('start');await ck('view','side');await snap('a1','#v [data-a=snew]');
await ck('snew');await ck('set','1000');await snap('a2');
await ck('ssave');const sid=async()=>Object.entries((await D()).events.e1.sides).pop()[0];let id=await sid();N=Object.keys((await D()).events.e1.players);console.log('players',N);
for(const i of N.filter(x=>x!=='m9').slice(0,7)){const l=p.locator(`#v [data-a=sact][data-v="${id}|fee|${i}"]`);if(!await l.count())continue;if(!await l.isVisible())await p.locator('details.fee summary').last().click();await l.click();await w()}
await who('m9');await snap('a3',`#v [data-a=sact][data-v="${id}|join|m9"]`);await ck('sact',`${id}|join|m9`);await snap('a4');
await who('m1');await snap('a5',`#v [data-a=sact][data-v="${id}|fee|m9"]`);await ck('sact',`${id}|fee|m9`);await snap('a6','#v [data-a=sstart]');await ck('sstart',id);
const set=async(e,g)=>{await p.evaluate(([e,g])=>{const k='teamcode-preview-10',d=JSON.parse(localStorage.getItem(k)),P=d.events[e].players;Object.values(P).forEach((x,i)=>{x.s=x.s||{};for(let j=0;j<4;j++){if(j<g)x.s['g'+j]=String(165+(i*37+j*53+i*j*11)%72);else delete x.s['g'+j]}});localStorage.setItem(k,JSON.stringify(d))},[e,g]);await go();await nav('game');await ck('open','e1');await ck('view','side')};
await set('e1',4);await snap('a7',null,'#v .card:has(.li),#v .list');const all=await p.locator('#v').innerText();console.log(all);
await set('e1',0);await ck('snew');await ck('set','br');await ck('set','2000').catch(()=>console.log('no2000'));await snap('b1');await ck('ssave');id=await sid();
await p.locator('details.fee summary').last().click();await w();for(const i of N){const l=p.locator(`#v [data-a=sact][data-v="${id}|fee|${i}"]`);if(await l.count()){await l.click();await w()}}
await snap('b2',`#v [data-a=sstart][data-v="${id}"]`,'#v .card:has([data-a=sstart])');await ck('sstart',id);await w(1500);
await snap('b3',null,'#v .card:has(.br)');for(const g of[1,2,3]){await set('e1',g);await snap('b'+(3+g),null,'#v .card:has(.br)')}console.log((await p.locator('#v').innerText()).slice(-900));
fs.writeFileSync('meta.json',JSON.stringify(meta));console.log(meta);await b.close();s.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
