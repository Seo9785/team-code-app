/* 레이아웃 시뮬레이터: 공에 지공 자리를 그리고, 도감의 RG와 DIFF로 레인 위 움직임을 계산해 보여 준다. 저장은 공의 레이아웃(gear.lay) 칸에 한다.
   내 PAP와 투구 숫자는 본인만 읽는 표(my_throw)에 둔다. 표가 없으면 예시 값으로 보여 준다 */
const simM=(()=>{
/* 공 위의 자리 계산. 앞이 그립 중심, x 오른쪽, y 위. 길이는 공 겉면을 따라 잰 인치 (반 바퀴의 반이 6.75인치)
   듀얼 앵글: 드릴링 각도(핀에서 CG나 MB로 가는 줄과 PAP로 가는 줄 사이) x 핀에서 PAP 거리 x VAL 각도(PAP에서 핀으로 가는 줄과 VAL 사이) */
const GEO=(()=>{const A=i=>i/6.75*Math.PI/2,D=Math.PI/180,mix=(a,s,b,t)=>a.map((v,i)=>v*s+b[i]*t),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
const go=(p,t,a)=>mix(p,Math.cos(a),t,Math.sin(a)),at=(x,y)=>go([Math.sin(A(x)),0,Math.cos(A(x))],[0,1,0],A(y)),inch=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))))/(Math.PI/2)*6.75;
const tan=(a,b)=>nrm(mix(b,1,a,-dot(a,b)));/* a 에서 b 로 가는 방향 */
const ang=(p,a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(tan(p,a),tan(p,b)))))/D;
function layout({da,d,val,x,y,left,po,span}){const M=[Math.sin(A(x)),0,Math.cos(A(x))],P=go(M,[0,1,0],A(y)),up=mix(M,-Math.sin(A(y)),[0,1,0],Math.cos(A(y))),e=[Math.cos(A(x)),0,-Math.sin(A(x))];
  const pin=go(P,mix(up,Math.cos(val*D),e,-Math.sin(val*D)),A(d)),t=tan(pin,P),b=mix(t,Math.cos(da*D),cross(pin,t),-Math.sin(da*D));
  const o={G:[0,0,1],P,up:go(P,up,A(2.6)),dn:go(P,up,-A(2.6)),pin,cg:go(pin,b,A(po)),mb:go(pin,b,Math.PI/2),f1:at(-.62,span/2+.48),f2:at(.62,span/2+.48),th:at(0,-span/2-.53)};
  if(left)for(const k in o)o[k]=[-o[k][0],o[k][1],o[k][2]];return o}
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
  if(H)for(const[u,d,z]of[[o.f1,H.fd,H.fz],[o.f2,H.fd,H.fz],[o.th,H.td,H.tz]]){const r=d/2*IN,h=z*IN,k=H.rho*1000*Math.PI*r*r*h,l=R-h/2,T=k*(r*r/4+h*h/12);eye(I,-(T+k*l*l));out(I,u,T+k*l*l-k*r*r/2);M-=k;for(let i=0;i<3;i++)s[i]-=k*l*u[i]}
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
uniform mat3 M;uniform vec3 f1,f2,th,cg,up,pin,mb,ka,kb,kc;uniform float R,gls,core,asy,tx;uniform vec2 O,S;uniform sampler2D T;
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
void main(){vec2 s=(gl_FragCoord.xy-O)/R;float d2=dot(s,s),px=1.3/R;vec2 sh=(s-vec2(0.,-1.02))/vec2(.72,.07);float S0=exp(-dot(sh,sh)*1.6)*.55;
 float cov=smoothstep(1.+px,1.-px,sqrt(d2));if(cov<=0.){gl_FragColor=vec4(0.,0.,0.,S0);return;}
 vec3 N=vec3(s,sqrt(max(0.,1.-d2)));vec3 p=N*M,d=vec3(0.,0.,-1.)*M;vec3 c1,c2,c3;float b1,b2,b3;
 float H1=hole(p,d,f1,.112,.42,px,c1,b1),H2=hole(p,d,f2,.112,.42,px,c2,b2),H3=hole(p,d,th,.124,.55,px,c3,b3);
 vec3 n2=normalize(N+(M*f1*b1+M*f2*b2+M*th*b3)*0.-(b1*normalize(M*(p-f1*dot(p,f1))+1e-5)+b2*normalize(M*(p-f2*dot(p,f2))+1e-5)+b3*normalize(M*(p-th*dot(p,th))+1e-5))*.55);
 vec3 L=normalize(vec3(-.35,.75,.62));float df=max(0.,dot(n2,L)),am=.5+.5*n2.y;vec3 al=skin(p);al=pow(al,vec3(1.7));
 vec3 c=al*(df*1.9+am*.55+.12);vec3 r=reflect(vec3(0.,0.,-1.),n2);float F=.05+.95*pow(1.-max(0.,N.z),4.5);c+=env(r)*(F*.9+.10*gls)*mix(.55,1.,gls);c+=vec3(1.)*pow(max(0.,dot(r,L)),mix(18.,90.,gls))*mix(.08,.35,gls);
 c=mix(c,c1,H1);c=mix(c,c2,H2);c=mix(c,c3,H3);c*=mix(.55,1.,smoothstep(-1.05,-.55,s.y));
 if(core>0.){vec3 a3=cross(pin,mb);vec3 rr=vec3(.62,.40-.10*asy,.40);vec3 o=vec3(dot(p,pin),dot(p,mb),dot(p,a3))/rr,e=vec3(dot(d,pin),dot(d,mb),dot(d,a3))/rr;float A=dot(e,e),B=dot(o,e),q=B*B-A*(dot(o,o)-1.);vec3 g=vec3(.07,.08,.11)+vec3(.35,.45,.7)*pow(1.-N.z,2.2);float sp=pow(max(0.,dot(r,L)),60.)*.5;
  if(q>0.){vec3 k=(o+e*((-B-sqrt(q))/A))/rr;vec3 kn=normalize(M*(pin*k.x+mb*k.y+a3*k.z));float band=smoothstep(.02,.0,abs(fract((o+e*((-B-sqrt(q))/A)).x*3.)-.5)-.46);vec3 kcx=mix(vec3(.95,.55,.16),vec3(1.,.78,.35),band);float kd=max(0.,dot(kn,L));vec3 cc=kcx*(kd*.95+.18)+vec3(1.)*pow(max(0.,dot(reflect(vec3(0.,0.,-1.),kn),L)),24.)*.45;g=mix(g,cc*.92,smoothstep(0.,.05,q));}
  g+=sp;float hh=max(b1,max(b2,b3));g=mix(g,vec3(.02),max(H1,max(H2,H3))*.45);g+=vec3(.3,.34,.42)*hh*(1.-max(H1,max(H2,H3)))*.5;c=mix(c,g,core);}
 c=pow(clamp(c,0.,1.),vec3(1./1.7));gl_FragColor=vec4(c*cov,max(cov,S0));}`;
const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(o));return o},P=g.createProgram();
g.attachShader(P,sh(g.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));g.attachShader(P,sh(g.FRAGMENT_SHADER,fs));g.linkProgram(P);g.useProgram(P);
g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const a=g.getAttribLocation(P,'p');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
const U=k=>U[k]||(U[k]=g.getUniformLocation(P,k)),tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);for(const[k,v]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,k,v);
const P0=[[.07,.08,.1],[.16,.18,.23],[.3,.33,.4]];let pal=P0,src='';
/* 사진 가운데에서 어두운 색, 보통 색, 밝은 색을 뽑아 공 뒤쪽 무늬에 쓴다 */
const load=url=>new Promise(ok=>{if(src===url)return ok();if(!url){src='';pal=P0;return ok()}const i=new Image();i.onload=()=>{const s=document.createElement('canvas');s.width=s.height=256;const x=s.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,256,256);g.bindTexture(g.TEXTURE_2D,tex);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,s);const d=x.getImageData(0,0,256,256).data,L=[];for(let a=0;a<256;a+=3)for(let b=0;b<256;b+=3){const r=Math.hypot(a-128,b-128);if(r>40&&r<88){const k=(b*256+a)*4;const c=[d[k]/255,d[k+1]/255,d[k+2]/255],hi=Math.max(...c),lo=Math.min(...c);if(hi<.3||(hi-lo)/hi>.28)L.push(c)}}if(L.length<60)for(let i=0;i<60;i++)L.push([d[(128*256+128-60-i)*4]/255,d[(128*256+128-60-i)*4+1]/255,d[(128*256+128-60-i)*4+2]/255]);L.sort((p,q)=>p[0]+p[1]+p[2]-q[0]-q[1]-q[2]);const m=(u,v)=>{const z=L.slice(L.length*u|0,L.length*v|0);return[0,1,2].map(j=>z.reduce((s,c)=>s+c[j],0)/z.length)};pal=[m(.02,.2),m(.35,.6),m(.8,.95)];src=url;ok()};i.onerror=()=>{src='';pal=P0;ok()};i.src=url});
/* ctx 에 그린다. M 은 공 → 화면 방향 (세로 먼저) */
function paint(ctx,x,y,r,o,M,{gloss=.8,core=0,asy=1}={}){const k=ctx.getTransform().a,w=Math.ceil(r*2.5*k);if(c.width<w||c.height<w){c.width=c.height=w}g.viewport(0,0,c.width,c.height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
 g.uniformMatrix3fv(U('M'),false,M);const up=GEO.tan(o.cg,o.pin);for(const[n,v]of[['f1',o.f1],['f2',o.f2],['th',o.th],['cg',o.cg],['up',up],['pin',o.pin],['mb',GEO.tan(o.pin,o.mb)],['ka',pal[0]],['kb',pal[1]],['kc',pal[2]]])g.uniform3fv(U(n),v);g.uniform1f(U('R'),r*k);g.uniform1f(U('gls'),gloss);g.uniform1f(U('core'),core);g.uniform1f(U('asy'),asy);g.uniform1f(U('tx'),src?1:0);g.uniform2f(U('O'),w/2,w/2);g.drawArrays(g.TRIANGLES,0,3);ctx.drawImage(c,0,c.height-w,w,w,x-w/2/k,y-w/2/k,w/k,w/k)}
return{load,paint,c}};
/* 처음 그릴 때 만든다. 폰이 그림 장치를 거두어 가면 다음에 다시 만들고, 안 되는 폰에서는 선 그림만 보여 준다 */
let orb,orbN=0;const ORB=()=>{if(orb===undefined)try{orb=orbN++<4?mkOrb():null;orb?.c.addEventListener('webglcontextlost',()=>{orb=undefined;texOf='';if(S.f?.k==='sim')setTimeout(after,300)})}catch(e){orb=null}return orb};
const T={id:'',l:[50,4,45],pap:{x:5,y:.5,left:0},po:3,span:4.5,yaw:null,pit:null,hint:'',open:0,mode:0,th:{kmh:27,rpm:300,rot:45,tilt:13},oil:40,saved:0,go:0};
/* 지금 보는 공. sp 는 무게에 맞는 [RG, DIFF, ASY]. 둘 가운데 하나라도 모르면 움직임은 계산하지 않는다 */
const X=()=>{const g=D.gear?.[T.id];if(!g)return null;const gg={id:T.id,...g},b=g.b&&ball(g.b),s=gsp(gg),has=s&&s[0]!=null&&s[1]!=null,sym=b?.sym===true||!s?.[2]&&b?.sym!==false;return{id:T.id,g:gg,n:g.n,b:g.b,lb:g.lb,lay:g.lay,cv:b?.cv||'',gl:/펄/.test(b?.cv||'')?1:/우레탄/.test(b?.cv||'')?.2:.45,sym,noasy:!sym&&!s?.[2],sp:has?{rg:s[0],diff:s[1],asy:sym?0:s[2]||0}:null}};
const C={pin:'#ff5d73',pap:'#5cc8ff',cg:'#f5c451',mb:'#b69bff'},near=(n,a,b)=>Math.min(b,Math.max(a,n));
const fr=v=>{if(Math.abs(v*8-Math.round(v*8))>.01)return String(+(+v).toFixed(2));const s=v<0?'-':'',a=Math.abs(v),w=Math.floor(a),n=Math.round((a-w)*8),t={0:'',1:'1/8',2:'1/4',3:'3/8',4:'1/2',5:'5/8',6:'3/4',7:'7/8'}[n%8];return n===8?s+(w+1):t?s+(w?w+' ':'')+t:s+w},ltx=l=>`${l[0]} x ${fr(l[1])} x ${l[2]}`;
/* 공 그림: 겉면의 자리를 앞에서 본 모습으로 옮긴다. 끌면 돌아간다 ── */
const W=340,R=144,CX=170,CY=156;let cur=null;
const par=()=>({da:T.l[0],d:T.l[1],val:T.l[2],x:T.pap.x,y:T.pap.y,left:T.pap.left,po:T.po,span:T.span});
const view=p=>{const b=base(),y=T.yaw??b.yaw,t=T.pit??b.pit,x1=p[0]*Math.cos(y)-p[2]*Math.sin(y),z1=p[0]*Math.sin(y)+p[2]*Math.cos(y);return[x1,p[1]*Math.cos(t)-z1*Math.sin(t),p[1]*Math.sin(t)+z1*Math.cos(t)]},scr=q=>[CX+q[0]*R,CY-q[1]*R];
const run=L=>{let o='',pen=0;for(const p of L){const q=view(p);if(q[2]<.02){pen=0;continue}const[x,y]=scr(q);o+=(pen?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);pen=1}return o},arc=(a,b,n=24)=>{const g=Math.acos(near(GEO.dot(a,b),-1,1));if(g<1e-4)return[a];const t=GEO.tan(a,b);return Array.from({length:n+1},(_,i)=>GEO.go(a,t,g*i/n))},ring=(c,r,n=28)=>{const t=GEO.tan(c,Math.abs(c[1])>.9?[1,0,0]:[0,1,0]),u=GEO.cross(c,t);return Array.from({length:n+1},(_,i)=>GEO.go(c,GEO.mix(t,Math.cos(i/n*6.2832),u,Math.sin(i/n*6.2832)),GEO.A(r)))};
const wed=(p,a,b,r)=>{const ta=GEO.tan(p,a),tb=GEO.tan(p,b),w=Math.acos(near(GEO.dot(ta,tb),-1,1)),u=w<1e-3?ta:GEO.nrm(GEO.mix(tb,1,ta,-Math.cos(w)));return Array.from({length:17},(_,i)=>GEO.go(p,GEO.mix(ta,Math.cos(w*i/16),u,Math.sin(w*i/16)),GEO.A(r)))};
function ballSvg(o,small){const sym=X().sym,vis=p=>view(p)[2]>.06,hole=(c,r)=>{const L=ring(c,r);return vis(c)?`<path class="ho" d="${run(L)}"/>`:''},ln=(L,c,w=2,x='')=>`<path d="${run(L)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${x}/>`,dot=(p,c,r=7)=>{if(!vis(p))return'';const[x,y]=scr(view(p));return`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${c}" stroke="#101116" stroke-width="2"/>`};
  const used=[],lab=(p,t,c='')=>{if(!vis(p))return'';const[x,y]=scr(view(p)),w=t.length*9+4,T=[[x+13,y+5,'start'],[x-13,y+5,'end'],[x,y-14,'middle'],[x,y+24,'middle'],[x+13,y-9,'start'],[x-13,y-9,'end'],[x+13,y+20,'start'],[x-13,y+20,'end']].map(a=>({a,b:[a[2]==='start'?a[0]:a[2]==='end'?a[0]-w:a[0]-w/2,a[1]-13,w,17]}));const bad=b=>used.reduce((s,u)=>s+Math.max(0,Math.min(b[0]+b[2],u[0]+u[2])-Math.max(b[0],u[0]))*Math.max(0,Math.min(b[1]+b[3],u[1]+u[3])-Math.max(b[1],u[1])),0)+(b[0]<4||b[0]+b[2]>W-4?999:0);const z=T.reduce((m,k)=>bad(k.b)<bad(m.b)-1?k:m,T[0]);used.push(z.b);return`<rect x="${(z.b[0]-3).toFixed(1)}" y="${(z.b[1]-2).toFixed(1)}" width="${z.b[2]+6}" height="21" rx="7" fill="#0e0f14" fill-opacity=".74"/><text class="${c}" x="${(z.b[0]+z.b[2]/2).toFixed(1)}" y="${(z.b[1]+13).toFixed(1)}" text-anchor="middle">${t}</text>`};
  for(const p of[o.pin,o.P,o.cg,o.f1,o.f2,o.th,...(sym?[]:[o.mb])])if(vis(p)){const[x,y]=scr(view(p));const r=p===o.f1||p===o.f2||p===o.th?16:9;used.push([x-r,y-r,2*r,2*r])}
  const val=[...arc(o.P,o.up).reverse(),...arc(o.P,o.dn).slice(1)],mid=Array.from({length:61},(_,i)=>GEO.at((i-30)/30*6.7,0));
  const md=T.mode,hs=`${hole(o.f1,.48)}${hole(o.f2,.48)}${hole(o.th,.53)}`,bg=ORB()?'':`<defs><radialGradient id="bg0" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#4a4f5e"/><stop offset=".45" stop-color="#2a2d37"/><stop offset="1" stop-color="#14151b"/></radialGradient></defs><circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#bg0)"/>${hs}`;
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
let raf=0;function draw(now){const s=$('ly-ball');if(!s)return;const to=GEO.layout(par()),paint=paintBall;cancelAnimationFrame(raf);s.setAttribute('aria-label',`${ltx(T.l)} 그림. ${say(to)}`);if(now||still()||!cur){cur=to;return paint(to)}const from=cur,t0=performance.now();const f=t=>{const k=near((t-t0)/320,0,1),e=1-(1-k)**3,o={};for(const i in to)o[i]=GEO.nrm(GEO.mix(from[i],1-e,to[i],e));cur=o;paint(o);if(k<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
/* 예상 움직임: phys.js 가 계산한다. 비교할 레이아웃은 저장해 둔 것 */
const COVER={펄:[.034,.205],하이브리드:[.04,.2],솔리드:[.047,.192],우레탄:[.056,.15],폴리:[.03,.11]},memo=new Map();
function calc(l){const x=X(),k=JSON.stringify([x.id,x.sp,x.lb,l,T.pap,T.po,T.span,T.th,T.oil]);if(memo.has(k))return memo.get(k);const o=GEO.layout({...par(),da:l[0],d:l[1],val:l[2]}),d=PHY.drill(o,{...x.sp,lb:x.lb||15}),r=PHY.roll(o,d,{mps:T.th.kmh/3.6,rpm:T.th.rpm,rot:T.th.rot,tilt:T.th.tilt,left:T.pap.left},{oil:T.oil,mu:COVER[x.cv]||COVER.하이브리드});const z={o,d,r};if(memo.size>60)memo.clear();memo.set(k,z);return z}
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
const cross=()=>{if(!X().sp)return'';const{o,r}=res(),g=k=>Math.min(...r.axis.map((a,i)=>Math.abs(Math.acos(near(GEO.dot(a,o[k]),-1,1))-r.con[i])*4.297));return g('th')<.65?'엄지':Math.min(g('f1'),g('f2'))<.6?'손가락':''};
/* 화면 */
const H={da:'핀에서 본 각도예요. 핀과 PAP를 이은 줄, 핀과 MB(대칭 코어는 CG)를 이은 줄 사이예요.',d:'핀에서 내 PAP까지 공 겉면을 따라 잰 거리예요. 3 3/8인치 근처에서 트랙이 가장 넓게 벌어져요.',val:'PAP에서 본 각도예요. 핀으로 가는 줄과 PAP를 위아래로 지나는 줄(VAL) 사이예요.',pap:'공이 내 손을 떠날 때 도는 축의 끝점이에요. 사람마다 달라서 지공사가 재 줘요. 그립 중심에서 옆으로 몇 인치, 위나 아래로 몇 인치인지 적어요.',hk:'똑바로 미끄러졌을 때와 견줘 핀 앞에서 옆으로 옮겨 간 보드 수예요. 레인은 39보드예요.',mo:'이 공의 RG·DIFF에 지공 구멍을 뚫은 무게를 빼고, 레인 위에서 미끄러지고 도는 것을 0.001초마다 계산한 결과예요. 두 레이아웃의 차이를 보는 데 쓰세요. 레인과 표면 상태에 따라 실제 보드 수는 달라요.',fl:'굴러가는 동안 회전축이 옮겨 가면서 오일 줄이 벌어지는 너비예요. 트랙 플레어라고 불러요. 공에 묻은 오일 줄을 재서 견줄 수 있어요.',th:'볼링장 화면의 구속과 회전수를 넣으면 더 맞아요. 축 회전은 옆으로 도는 정도, 축 기울기는 축이 위로 들린 정도예요.',span:'중지와 약지 구멍에서 엄지 구멍까지의 길이예요. 홀을 그리는 데만 써요.',po:'핀에서 CG까지의 거리예요. 상자에 적힌 핀 거리(pin out)예요.'};
const LIM={da:[0,90,5],d:[.5,6.5,.125],val:[0,90,5],x:[2,6.5,.125],y:[-3,3,.125],span:[2.5,6,.125],po:[1,5,.25],kmh:[20,35,1],rpm:[100,600,20],rot:[0,90,5],tilt:[0,30,1]};
let lk='';const IX={da:0,d:1,val:2},getv=k=>k in IX?T.l[IX[k]]:k in T.th?T.th[k]:k==='x'||k==='y'?T.pap[k]:T[k],setv=(k,n)=>{lk=k;if(k in IX)T.l[IX[k]]=n;else if(k in T.th)T.th[k]=n;else if(k==='x'||k==='y')T.pap[k]=n;else T[k]=n},pct=k=>((getv(k)-LIM[k][0])/(LIM[k][1]-LIM[k][0])*100).toFixed(1);
const q=(k,t)=>`<button class="bq" data-a="lyhint" data-v="${k}" aria-expanded="${T.hint===k}">${t} 설명</button>`,qh=k=>T.hint===k?`<div class="bhint">${H[k]}</div>`:'';
const stp=(k,t,v,u,c='')=>`<div class="stq"><span class="l">${c?`<i style="background:${c}"></i>`:''}${t}${q(k,t)}</span><button data-a="lyst" data-k="${k}" data-v="-1" aria-label="${t} 줄이기">−</button><span class="v" id="ly-n-${k}">${v}<small>${u}</small></span><button data-a="lyst" data-k="${k}" data-v="1" aria-label="${t} 늘리기">+</button><input type="range" class="sld" data-k="${k}" min="${LIM[k][0]}" max="${LIM[k][1]}" step="${LIM[k][2]}" value="${getv(k)}" style="--p:${pct(k)}%" aria-label="${t} 밀어서 바꾸기"></div>${qh(k)}`;
const PR=[['크게 꺾이게',[30,4,35],'오일 많을 때'],['중간',[50,4,45],'중간 오일'],['잔잔하게',[75,5,65],'오일 적을 때']];
const eq=(a,b)=>!!a&&!!b&&a.every((v,i)=>v===b[i]);
const pd=v=>`${v===0?'0':(v>0?'위 ':'아래 ')+fr(Math.abs(v))}`;
const sh3=(a,l,now)=>`<div class="seg3" role="group" aria-label="${a}">${l.map(([v,t,k])=>`<button data-a="${k}" data-v="${v}" aria-pressed="${now===v}" class="${now===v?'on':''}">${t}</button>`).join('')}</div>`,tile=(k,t,v,u,d)=>`<div class="lytl"><span class="soft">${t}${k?q(k,t):''}</span><b data-n="${k||t}">${v}<small>${u}</small></b>${d?`<em>${d}</em>`:''}</div>`;
const STY=[['부드럽게',{kmh:25,rpm:220,rot:35,tilt:15}],['중간',{kmh:27,rpm:300,rot:45,tilt:13}],['세게',{kmh:29,rpm:400,rot:55,tilt:12}]];
function sim(){const x=X();if(!x)return bhead('레이아웃 시뮬레이터','공으로')+'<div class="card"><b class="ct">지운 공이에요</b></div>';const can=!!x.sp,{z,b}=can?shot():{},r=z?.r,D_=b&&b.r,nos=s=>s.replace(/<button class="bq".*?<\/button>/,''),sm=(t,a,c)=>`<div><span class="soft">${t}</span><s>${a.toFixed(3)}</s><b>${c.toFixed(3)}</b></div>`,same=eq(x.lay,T.l);
  return bhead('레이아웃 시뮬레이터','공으로')+`<div class="card" ${x.b?`data-gb="${esc(x.b)}"`:''}><div class="line" style="margin-bottom:12px">${gorb(x.g,'mm')}<span style="flex:1;min-width:0"><b class="ct raw">${esc(x.n)}</b><span class="soft">${can?`${x.sym?'대칭':'비대칭'} 코어 · <span class="nobr">RG ${x.sp.rg.toFixed(3)}</span> · <span class="nobr">DIFF ${x.sp.diff.toFixed(3)}</span>`:'RG와 DIFF를 몰라요'}</span></span></div>
  ${sh3('공에 보일 것',can?[[0,'지공 자리','lymode'],[1,'오일 줄','lymode'],[2,'공 속','lymode']]:[[0,'지공 자리','lymode'],[2,'공 속','lymode']],T.mode)}
  <div class="ls"><canvas id="ly-bcv" aria-hidden="true"></canvas><svg id="ly-ball" viewBox="0 0 ${W} 328" role="img"></svg>${T.yaw!=null?'<button class="rst" data-a="lyrst">처음 방향</button>':''}</div><span class="soft" style="margin-top:8px">${['공을 옆으로 밀면 돌아가요.'+(x.sym?'':' MB는 비대칭 코어의 무게가 쏠린 쪽이에요.'),'노란 줄은 던진 뒤 공에 묻는 오일 자리예요. 파란 줄은 PAP가 옮겨 간 길이에요.','지공이 코어를 어느 쪽으로 눕히는지 보여 줘요. 코어 모양은 예시예요.'][T.mode]}</span>
  <div id="ly-w">${warns()}</div></div>
  <div class="card"><div class="lay" role="text" aria-label="${ltx(T.l).replaceAll(' x ',' 곱하기 ')}">${T.l.map((v,i)=>i===1?fr(v):v).join(' <s>x</s> ')}</div>${stp('da','드릴링 각도',T.l[0],'도',C.cg)}${stp('d','핀 거리',fr(T.l[1]),'인치')}${stp('val','VAL 각도',T.l[2],'도',C.pap)}
  <div class="typ"><input id="ly-tp" aria-label="레이아웃 한 번에 적기" placeholder="45x4x35" autocomplete="off" maxlength="20" enterkeyhint="done"><button data-a="lytyp">넣기</button></div><span class="soft" style="margin-top:4px">지공사가 적어 준 그대로 적어도 돼요. 예: 45x4 1/2x35</span>
  <div class="chp">${PR.map((p,i)=>`<button data-a="lypre" data-v="${i}" class="${eq(p[1],T.l)?'on':''}">${p[0]}<small>${p[1].join('x')}</small></button>`).join('')}</div></div>
  ${!can?`<div class="card"><b class="ct">예상 움직임은 아직 못 보여 줘요</b><span class="soft">${x.b?'도감에 이 공의 RG와 DIFF가 아직 없어요. 지공 자리와 저장은 그대로 쓸 수 있어요.':'손으로 적은 공이라 RG와 DIFF를 몰라요. 공 화면에서 도감의 공과 이으면 움직임도 계산해요.'}</span></div>`:`<div class="card"><div class="hrow"><b>예상 움직임${q('mo','예상 움직임')}</b><button data-a="lyplay">던져 보기</button></div>${qh('mo')}<div class="lw"><canvas id="ly-lcv" role="img" aria-label="레인 위에서 공이 굴러가는 길"></canvas></div>
  <div class="lgd"><span><i style="background:${PHC.a}"></i>미끄러짐</span><span><i style="background:${PHC.b}"></i>꺾임</span><span><i style="background:${PHC.c}"></i>구름</span>${D_?'<span><i class="ds"></i>저장된 것</span>':''}</div>
  <div class="tip">${verdict()}</div>
  <div class="tls">${tile('fl','오일 줄 너비',num1(r.flare),'인치',D_&&dl(r.flare-D_.flare,''))}${tile('hk','꺾인 양',num1(r.hook),'보드',D_&&dl(r.hook-D_.hook,''))}${tile('','핀에 드는 각도',num1(r.angle),'도',D_&&dl(r.angle-D_.angle,''))}${tile('','구르기 시작',num1(Math.min(60,r.roll)),'피트',D_&&dl(r.roll-D_.roll,''))}</div>${qh('fl')}${qh('hk')}
  <div class="soft" style="margin:12px 0 8px">레인 오일 길이</div>${sh3('레인 오일 길이',[35,40,45].map(v=>[v,v+'피트','lyoil']),T.oil)}</div>`}
  <div class="card"><div class="hrow"><b>내 투구${q('th','내 투구')}</b><button data-a="lyopn" aria-expanded="${!!T.open}">${T.open?'접기':'고치기'}</button></div>${qh('th')}<span class="soft">${T.saved?'':'<b class="ink">지금은 예시 값이에요. 내 숫자로 고치면 더 맞아요.</b><br>'}<span id="ly-me">${meL()}</span></span>
  ${T.open?`<div class="hrow" style="margin-top:12px"><b>PAP와 손${q('pap','PAP')}</b>${LOCKI}</div>${qh('pap')}${`<div class="seg2">${[[0,'오른손'],[1,'왼손']].map(([v,t])=>`<button data-a="lyhand" data-v="${v}" aria-pressed="${T.pap.left===v}" class="${T.pap.left===v?'on':''}">${t}</button>`).join('')}</div>`}${nos(stp('x','옆으로',fr(T.pap.x),'인치'))}${nos(stp('y','위, 아래로',pd(T.pap.y),''))}${stp('span','스팬',fr(T.span),'인치')}
  <div class="hrow" style="margin-top:24px"><b>구속과 회전</b></div><div class="chp" style="margin:0 0 12px">${STY.map((t,i)=>`<button data-a="lysty" data-v="${i}" class="${Object.keys(t[1]).every(k=>t[1][k]===T.th[k])?'on':''}">${t[0]}<small>${t[1].rpm}rpm</small></button>`).join('')}</div>${[['kmh','구속',T.th.kmh,'km/h'],['rpm','회전수',T.th.rpm,'rpm'],['rot','축 회전',T.th.rot,'도'],['tilt','축 기울기',T.th.tilt,'도']].map(a=>nos(stp(...a))).join('')}<button class="go wide" data-a="lyme" style="margin-top:12px">내 투구 저장</button>`:''}</div>
  <div class="card"><div class="hrow"><b>${can?'지공 뒤 공의 숫자':'이 공의 핀 거리'}</b></div>${can?`<div class="pnm">${sm('RG',x.sp.rg,z.d.rg)}${sm('DIFF',x.sp.diff,z.d.diff)}${sm('ASY',x.sp.asy,z.d.asy)}</div><span class="soft">줄 그은 것이 도감 값, 아래가 구멍 셋을 뚫은 뒤예요. 구멍 깊이는 2인치와 2½인치로 잡았어요.</span>`:''}${stp('po','핀과 CG 거리',fr(T.po),'인치')}</div>
  <button class="go wide" data-a="lysave" ${same?'disabled style="opacity:.5"':''}>${same?'이 공에 저장되어 있어요':'이 공에 저장'}</button><p class="soft" style="margin-top:12px">${can?(x.cv?'커버별 마찰은 추정값이에요. ':'커버를 몰라 하이브리드로 계산했어요. ')+(x.noasy?'비대칭 값(ASY)이 도감에 없어 대칭으로 계산했어요. ':''):''}실제 지공은 지공사와 정하세요.</p>`}
const warns=()=>{const o=GEO.layout(par()),hit=[o.f1,o.f2,o.th].some((h,i)=>GEO.inch(h,o.pin)<(i===2?.53:.48)+.15),cr=cross();return(hit?'<div class="lywarn">핀이 구멍 자리에 걸려요. 각도를 조금 바꿔 보거나 지공사와 상의하세요.</div>':'')+(cr?`<div class="lywarn">공이 구를 때 ${cr} 구멍을 밟을 수 있어요. 핀 거리나 VAL 각도를 바꿔 보세요.</div>`:'')};
const meL=()=>`구속 ${T.th.kmh}km/h · 회전 ${T.th.rpm}rpm · 축 회전 ${T.th.rot}도<br>${T.pap.left?'왼손':'오른손'} · PAP 옆으로 ${fr(T.pap.x)}인치${T.pap.y?', '+pd(T.pap.y)+'인치':''}`;
let old={};const roll=()=>V.querySelectorAll('.lytl b').forEach(b=>{const k=b.dataset.n,n=b.firstChild,v=+n.data,p=old[k];old[k]=v;if(still()||p==null||p===v)return;const t0=performance.now(),f=t=>{const e=1-(1-near((t-t0)/350,0,1))**3;n.data=num1(p+(v-p)*e);if(e<1&&b.isConnected)requestAnimationFrame(f)};n.data=num1(p);requestAnimationFrame(f)});
const num=s=>{const m=s.trim().replace(/\s*(인치|도|"|°)\s*/g,'').match(/^(\d+(?:\.\d+)?)?(?:\s*(\d)\/(\d+))?$/);return m&&(m[1]||m[2])?(+m[1]||0)+(m[2]?m[2]/m[3]:0):NaN};
const VY=[.5,-.75,.15],base=()=>({yaw:(T.pap.left?-1:1)*VY[T.mode],pit:T.mode===1?.05:.06});let vraf=0;
const turn=(a,c0)=>{cancelAnimationFrame(vraf);const b=base(),c1=T.mode===2?1:0,t0=performance.now();if(still()){core=c1;return draw(1)}const f=t=>{const k=near((t-t0)/480,0,1),e=1-(1-k)**3;T.yaw=a.yaw+(b.yaw-a.yaw)*e;T.pit=a.pit+(b.pit-a.pit)*e;core=c0+(c1-c0)*e;if(k===1)T.yaw=T.pit=null;if($('ly-ball'))draw(1);if(k<1)vraf=requestAnimationFrame(f)};vraf=requestAnimationFrame(f)};
const step=(k,v)=>{const[lo,hi,s]=LIM[k],o=getv(k),n=near(Math.round((o+v*s)/s)*s,lo,hi);setv(k,n);return n!==o};
/* 누르고 있거나 미는 동안에는 화면을 새로 만들지 않고 바뀐 숫자와 그림만 고친다. 손을 떼면 한 번 새로 그린다 */
let lq=0;const live=()=>{if(lq)return;lq=requestAnimationFrame(()=>{lq=0;cancelAnimationFrame(lraf);const t=document.createElement('template');t.innerHTML=sim();for(const c of['.lay','.tip','.tls','.pnm','.chp','#ly-me','#ly-w'])V.querySelectorAll(c).forEach((e,i)=>{const n=t.content.querySelectorAll(c)[i];if(n)e.innerHTML=n.innerHTML});t.content.querySelectorAll('.stq .v').forEach(n=>{const e=$(n.id);if(e)e.innerHTML=n.innerHTML});V.querySelectorAll('.sld').forEach(e=>{const k=e.dataset.k;if(+e.value!==getv(k))e.value=getv(k);e.style.setProperty('--p',pct(k)+'%')});old={};draw(1);lanePaint();peek()})};
/* 공이나 레인이 화면 밖에 있으면 바꾸는 동안만 작게 띄운다 */
let pt;const peek=()=>{const th=lk in T.th,l=V.querySelector(th?'.lw':'.ls'),hd=document.querySelector('header').getBoundingClientRect().bottom;let e=$('ly-peek');if(!l||l.getBoundingClientRect().bottom>hd+170){if(e)e.hidden=true;return}if(!e){e=document.createElement('div');e.id='ly-peek';e.setAttribute('aria-hidden','true');e.innerHTML='<canvas></canvas><svg viewBox="0 0 340 328"></svg>';document.body.append(e)}e.hidden=false;e.classList.remove('out');e.style.top=Math.max(0,hd)+8+'px';const c=e.firstChild,x=bx(c,W,328);if(th){const z=$('ly-lcv');x.drawImage(z,0,0,z.width,z.height*328/392,0,0,W,328)}else x.drawImage($('ly-bcv'),0,0,W,328);e.lastChild.innerHTML=th?'':ballSvg(cur);clearTimeout(pt);pt=setTimeout(()=>e.classList.add('out'),1200)};
const re=()=>{const f=document.activeElement?.dataset,k=f&&f.a?`[data-a="${f.a}"]${f.k?`[data-k="${f.k}"]`:''}${f.v!=null?`[data-v="${f.v}"]`:''}`:f&&f.k?`.sld[data-k="${f.k}"]`:'',y=scrollY;render();scrollTo(0,y);if(k)V.querySelector(k)?.focus({preventScroll:true})};
const rng=k=>k==='da'||k==='val'?`${LIM[k][0]}도에서 ${LIM[k][1]}도까지 쓸 수 있어요.`:k in T.th?`${LIM[k][0]}에서 ${LIM[k][1]}까지 쓸 수 있어요.`:k==='y'?`아래 ${fr(-LIM.y[0])}인치에서 위 ${fr(LIM.y[1])}인치까지 쓸 수 있어요.`:`${fr(LIM[k][0])}에서 ${fr(LIM[k][1])}인치까지 쓸 수 있어요.`;
const act={
  sim(v){const g=D.gear?.[v];if(!g||g.by!==S.me)return;const t=D.bag?.thr;T.id=v;T.l=[...(g.lay||[50,4,45])];T.l[1]=Math.max(.5,T.l[1]);T.mode=core=0;T.yaw=T.pit=null;T.hint='';T.open=0;T.saved=!!t;cur=null;old={};if(t){T.pap={x:t.x,y:t.y,left:t.left?1:0};T.span=t.span;T.th={kmh:t.kmh,rpm:t.rpm,rot:t.rot,tilt:t.tilt}}bjump({k:'sim',id:v,back:S.f,y:scrollY});T.go=1;skinOn()},
  lymode(v){v=+v;if(v===T.mode)return;const b=base(),a={yaw:T.yaw??b.yaw,pit:T.pit??b.pit};T.mode=v;T.yaw=T.pit=null;const c=core;re();turn(a,c)},
  lyplay(){trace();V.querySelector('.lw').scrollIntoView({block:'nearest',behavior:still()?'auto':'smooth'})},lyoil(v){T.oil=+v;re();trace()},lysty(v){T.th={...STY[v][1]};re()},lyhint(v){T.hint=T.hint===v?'':v;re()},lyopn(){T.open=!T.open;re()},lyrst(){T.yaw=T.pit=null;re()},
  lyst(v,b){const k=b.dataset.k;if(!step(k,+v))return toast(rng(k));cancelAnimationFrame(lraf);re()},lypre(v){T.l=[...PR[v][1]];re();trace()},lyhand(v){T.pap.left=+v;T.yaw=T.pit=null;re()},
  lytyp(){const t=$('ly-tp'),p=t.value.split(/\s*[x×X*]\s*/).map(num),bad=p.length!==3||p.some(isNaN)?'숫자 세 개를 45x4x35처럼 적어 주세요.':p[0]>90?'드릴링 각도는 0도에서 90도까지예요.':p[1]<.5||p[1]>6.5?'핀 거리는 1/2에서 6 1/2인치까지예요.':p[2]>90?'VAL 각도는 0도에서 90도까지예요.':'';if(bad){t.setAttribute('aria-invalid','true');return no(bad,'ly-tp')}
    T.l=[Math.round(p[0]*10)/10,Math.round(p[1]*1000)/1000,Math.round(p[2]*10)/10];document.activeElement?.blur?.();re();trace();V.querySelector('.ls').scrollIntoView({block:'center',behavior:still()?'auto':'smooth'})},
  async lysave(){const x=X(),o=x?.lay||null;if(!x)return;const put=l=>write(()=>store.gear.edit(x.id,{lay:l}));if(!await put([...T.l]))return;if(S.f?.k==='sim')re();toast('이 공에 저장했어요.',async()=>{if(await put(o))S.f?.k==='sim'?re():bgRe()})},
  async lyme(){if(!await write(()=>store.gear.throw({left:!!T.pap.left,x:T.pap.x,y:T.pap.y,span:T.span,...T.th})))return;T.saved=1;T.open=0;if(S.f?.k==='sim')re();toast('내 투구를 저장했어요. 다른 공에도 이 숫자를 써요.',0,1)}};
/* 공 색과 로고는 도감 사진에서 뽑는다. 사진은 로그인한 회원만 받는 보관함에서 온다 */
let texOf='';const skinOn=async()=>{const G=ORB(),x=X();if(!G||!x)return;const p=x.b&&store.balls?gpic(x.b):'',k=x.id+p;if(texOf===k)return;texOf=k;let u='';try{const s=p&&(store.balls.peek(p)||(await store.balls.urls([p]))[p]);if(s)u=/^(data|blob):/.test(s)?s:URL.createObjectURL(await(await fetch(s)).blob())}catch(e){}
  if(texOf!==k)return;await G.load(u);if(/^blob:/.test(u)&&p&&store.balls.peek(p)!==u)URL.revokeObjectURL(u);if(S.f?.k==='sim'){draw(1);lanePaint()}};
/* 화면을 새로 만든 뒤 그림을 채운다 */
const after=()=>{if(S.f?.k!=='sim'||!X()){cancelAnimationFrame(lraf);$('ly-peek')?.remove();return}skinOn();draw();lanePaint();roll();if(T.go){T.go=0;trace()}};
document.fonts?.ready.then(()=>{bgk='';if(S.f?.k==='sim')lanePaint()});
let hold=null,held=0;const endHold=()=>{if(!hold)return;clearTimeout(hold.t);const on=hold.on;hold=null;if(on){held=performance.now();cancelAnimationFrame(lq);lq=0;re()}};
document.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-a=lyst]');if(!b||e.button)return;endHold();const k=b.dataset.k,v=+b.dataset.v,h=hold={on:0,n:0},go=()=>{if(hold!==h)return;h.on=1;if(!step(k,v))return;live();h.t=setTimeout(go,++h.n<8?110:55)};h.t=setTimeout(go,380)});
for(const k of['pointerup','pointercancel','blur'])addEventListener(k,endHold);
document.addEventListener('contextmenu',e=>{if(e.target.closest('[data-a=lyst],.sld'))e.preventDefault()});
/* 꾹 눌렀다 뗀 뒤에 오는 누름은 한 번 더 세지 않는다 */
document.addEventListener('click',e=>{if(held&&performance.now()-held<80&&e.detail){held=0;e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.id==='ly-tp')act.lytyp()});
document.addEventListener('input',e=>{if(e.target.matches('.sld')){setv(e.target.dataset.k,+e.target.value);live()}});
document.addEventListener('change',e=>{if(e.target.matches('.sld')){cancelAnimationFrame(lq);lq=0;re()}});
let dr=null;document.addEventListener('pointerdown',e=>{if(e.target.closest('#ly-ball')){const b=base();dr={x:e.clientX,y:e.clientY,yaw:T.yaw??b.yaw,pit:T.pit??b.pit,m:0}}});
document.addEventListener('pointermove',e=>{if(!dr)return;const dx=e.clientX-dr.x,dy=e.clientY-dr.y;if(!dr.m&&Math.abs(dx)<6)return;const first=T.yaw==null;dr.m=1;T.yaw=dr.yaw-dx/150;if(e.pointerType==='mouse')T.pit=near(dr.pit+dy/150,-1.2,1.2);else T.pit=dr.pit;cur=GEO.layout(par());cancelAnimationFrame(vraf);paintBall(cur);if(first)V.querySelector('.ls').insertAdjacentHTML('beforeend','<button class="rst" data-a="lyrst">처음 방향</button>')});
for(const k of['pointerup','pointercancel'])document.addEventListener(k,()=>dr=null);
return{F:{sim},act,after,fr}})();
