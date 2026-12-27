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
if(typeof module!=='undefined')module.exports=QR;
