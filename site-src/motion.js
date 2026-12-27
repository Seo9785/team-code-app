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
