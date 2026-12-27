// QR 무늬 만들기(site-src/qr.js) 점검: 판 고르기, 고정 무늬, 형식 정보, 그리고 다른 프로그램(zbarimg)이 실제로 읽는지.
// 사용: node tests/qr.js   (zbarimg 가 없으면 읽기 점검은 건너뛰고 그렇다고 적는다)
const QR=require('../site-src/qr.js'),fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process');
let pass=0,fail=0;const ok=(t,c,x)=>{if(c)pass++;else{fail++;console.log('FAIL',t,x===undefined?'':JSON.stringify(x))}};
const ROOM=[0,14,26,42,62,84,106,122,152,180,213]; // 오류 복구 M, 바이트 방식으로 판마다 들어가는 바이트 수 (규격 표)
let seed=7;const rnd=()=>(seed=seed*1103515245+12345&0x7fffffff)/0x7fffffff,CH='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._~:/?#[]@!$&()*+,;=%',str=n=>Array.from({length:n},()=>CH[Math.floor(rnd()*CH.length)]).join('');
const KNOWN='d60028c7ca5ca0ba988b299200e2f42b8738a5f56825e1486761b1573079262b';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'qr-'));let zbar=true;try{execFileSync('zbarimg',['--version'],{stdio:'pipe'})}catch(e){zbar=false}
const pgm=(q,px=5,quiet=4)=>{const s=(q.n+quiet*2)*px,b=Buffer.alloc(s*s,255);for(let y=0;y<q.n;y++)for(let x=0;x<q.n;x++)if(q.m[y][x])for(let i=0;i<px;i++)b.fill(0,((y+quiet)*px+i)*s+(x+quiet)*px,((y+quiet)*px+i)*s+(x+quiet+1)*px);return Buffer.concat([Buffer.from(`P5\n${s} ${s}\n255\n`),b])};
let seq=0;const read=q=>{const f=path.join(dir,`q${seq++}.pgm`);fs.writeFileSync(f,pgm(q));try{return execFileSync('zbarimg',['-q','--raw','-Sdisable','-Sqrcode.enable',f],{stdio:['ignore','pipe','ignore']}).toString().replace(/\n$/,'')}catch(e){return null}finally{fs.unlinkSync(f)}};
const FIND=['1111111','1000001','1011101','1011101','1011101','1000001','1111111'];
const shape=(q,t)=>{const{n,m}=q,at=(x,y)=>m[y][x];
  ok(t+' 크기',n===17+4*q.v&&m.length===n&&m.every(r=>r.length===n),n);
  for(const[x0,y0]of[[0,0],[n-7,0],[0,n-7]])ok(t+' 위치 찾기 무늬',FIND.every((r,j)=>[...r].every((c,i)=>at(x0+i,y0+j)===+c)),[x0,y0]);
  // 위치 찾기 무늬 둘레는 흰 띠
  ok(t+' 흰 띠',[...Array(8).keys()].every(i=>!at(7,i)&&!at(i,7)&&!at(n-8,i)&&!at(n-1-i,7)&&!at(7,n-1-i)&&!at(i,n-8)));
  ok(t+' 박자 무늬',[...Array(n-16).keys()].every(i=>at(8+i,6)===+((i+8)%2===0)&&at(6,8+i)===+((i+8)%2===0)));ok(t+' 늘 검은 칸',at(8,n-8)===1);
  // 형식 정보 두 벌이 같고, BCH 가 맞고, 오류 복구 M(00)과 가림 무늬 번호가 적혀 있다
  const A=[],B=[];for(let i=0;i<=5;i++)A[i]=at(8,i);A[6]=at(8,7);A[7]=at(8,8);A[8]=at(7,8);for(let i=9;i<15;i++)A[i]=at(14-i,8);for(let i=0;i<8;i++)B[i]=at(n-1-i,8);for(let i=8;i<15;i++)B[i]=at(8,n-15+i);
  const val=A.reduce((s,b,i)=>s|b<<i,0)^0x5412;let r=val>>>10;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);
  ok(t+' 형식 정보',A.join('')===B.join('')&&(r&0x3ff)===(val&0x3ff)&&val>>>13===0&&(val>>>10&7)===q.mask,[A.join(''),B.join(''),val.toString(2)]);
  if(q.v>=7){let b=0;for(let i=0;i<18;i++)b|=at(n-11+i%3,Math.floor(i/3))<<i;let s=b>>>12;for(let i=0;i<12;i++)s=(s<<1)^((s>>>11)*0x1f25);ok(t+' 판 정보',b>>>12===q.v&&(s&0xfff)===(b&0xfff)&&[...Array(18).keys()].every(i=>at(Math.floor(i/3),n-11+i%3)===(b>>>i&1)),b.toString(2))}
  const dark=m.reduce((s,r)=>s+r.reduce((a,b)=>a+b,0),0)/n/n;ok(t+' 검은 칸 비율이 한쪽으로 쏠리지 않음',dark>.3&&dark<.7,dark)};

// 0. 알려진 답: 판 1~10, 가림 무늬 0~7과 스스로 고른 무늬까지 무늬 전체의 지문이 그대로인지 본다.
// 이 지문은 2026-12-27에 아래 347개 무늬를 python-qrcode 8.3.1 의 결과(바이트 방식, 오류 복구 M)와 한 칸씩 견줘 모두 같고, 스스로 고른 판과 가림 무늬도 같고,
// 따로 짠 해독기로 블록마다 오류 0(신드롬 0)임을 본 뒤에 적었다.
// 다른 프로그램이 읽는 점검(4번)은 틀린 칸 몇 개를 오류 정정이 덮어 주므로, 한 칸도 틀리지 않았는지는 이 지문이 지킨다
{let s=20261227;const r=()=>(s=s*1103515245+12345&0x7fffffff)/0x7fffffff,st=n=>Array.from({length:n},()=>CH[Math.floor(r()*CH.length)]).join(''),h=require('crypto').createHash('sha256');
  for(let v=1;v<=10;v++)for(let k=0;k<8;k++)for(const n of[ROOM[v],ROOM[v]-1,ROOM[v-1]+1]){const q=QR.make(st(n),k);h.update(q.v+':'+q.mask+':'+q.m.map(x=>[...x].join('')).join('/')+'\n')}
  for(let n=0;n<=213;n+=2){const q=QR.make(st(n));h.update(q.v+':'+q.mask+':'+q.m.map(x=>[...x].join('')).join('/')+'\n')}
  const d=h.digest('hex');ok('알려진 답과 무늬가 한 칸도 다르지 않음',d===KNOWN,d)}

// 1. 판 고르기: 꽉 차는 길이는 그 판, 한 글자 넘으면 다음 판, 213바이트를 넘으면 못 만든다고 알린다
for(let v=1;v<=10;v++){const a=QR.make(str(ROOM[v]));ok(`${v}판에 꽉 차는 길이`,a&&a.v===v,a&&a.v);if(v<10){const b=QR.make(str(ROOM[v]+1));ok(`${v}판을 한 글자 넘으면 다음 판`,b&&b.v===v+1,b&&b.v)}}
ok('213바이트를 넘으면 null',QR.make(str(214))===null&&QR.make(str(1000))===null);ok('빈 글자도 만듦',QR.make('').v===1);
ok('한글은 바이트 수로 셈',QR.make('가'.repeat(28)).v===5&&QR.make('가'.repeat(29)).v===6,[QR.make('가'.repeat(28)).v,QR.make('가'.repeat(29)).v]);

// 2. 고정 무늬와 형식 정보: 판 1~10, 가림 무늬 0~7 모두
for(let v=1;v<=10;v++)for(let k=0;k<8;k++){const q=QR.make(str(ROOM[v]-(k%3)),k);ok(`${v}판 가림 ${k} 그대로 씀`,q.v===v&&q.mask===k);shape(q,`${v}판 가림 ${k}`)}
{const q=QR.make('https://example.com/start/?j='+'0123456789abcdef'.repeat(2));ok('가림 무늬는 스스로 고름',q.mask>=0&&q.mask<=7);ok('같은 글자는 늘 같은 무늬',JSON.stringify(QR.make('abc').m.map(r=>[...r]))===JSON.stringify(QR.make('abc').m.map(r=>[...r])))}

// 3. 그림: 둘레 빈 칸 네 줄, 검은 칸 수가 무늬와 같음
{const q=QR.make('Team CODE'),s=QR.svg(q,'시험'),d=s.match(/fill="#000" d="([^"]+)"/)[1],cells=[...d.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)];
  ok('그림 크기는 둘레 네 칸씩 더함',s.includes(`viewBox="0 0 ${q.n+8} ${q.n+8}"`)&&s.includes('aria-label="시험"')&&s.includes('fill="#fff"'));
  ok('그림의 검은 칸 수가 무늬와 같음',cells.reduce((a,c)=>a+ +c[3],0)===q.m.reduce((a,r)=>a+r.reduce((x,y)=>x+y,0),0));
  ok('검은 칸은 둘레 빈 칸 안쪽에만',cells.every(c=>+c[1]>=4&&+c[2]>=4&&+c[1]+ +c[3]<=q.n+4&&+c[2]<q.n+4));
  const g={n:0,fillRect(x,y,w,h){this.n++;this.ok=(this.ok??true)&&w===10&&h===10&&x>=40&&y>=40}};QR.draw(q,g,40,40,10);ok('그림판에도 같은 수의 칸',g.n===q.m.reduce((a,r)=>a+r.reduce((x,y)=>x+y,0),0)&&g.ok&&g.fillStyle==='#000')}

// 4. 다른 프로그램이 읽은 글자가 넣은 글자와 같다
if(zbar){
  for(let v=1;v<=10;v++)for(let k=0;k<8;k++){const t=str(ROOM[v]-(k%3)),q=QR.make(t,k);ok(`읽기 ${v}판 가림 ${k}`,read(q)===t,[t,read(q)])}
  for(let n=1;n<=213;n+=n<90?1:7){const t=str(n);ok(`읽기 길이 ${n}`,read(QR.make(t))===t,t)}
  for(const t of['https://seo9785.github.io/team-code-app/start/?j='+'0123456789abcdef'.repeat(2),'http://localhost:8123/start/?j='+'f'.repeat(32),'Team CODE 초대 QR 예시예요. 진짜 앱에서 누르면 가입 링크가 들어가요.','가나다 ABC 123 !?'])ok('읽기 '+t.slice(0,24),read(QR.make(t))===t,[t,read(QR.make(t))]);
}else console.log('zbarimg 가 없어 읽기 점검은 건너뜀');
fs.rmdirSync(dir);
console.log(`${pass} ok, failures ${fail}${zbar?'':' (읽기 점검 건너뜀)'}`);process.exit(fail?1:0);
