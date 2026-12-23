// 예시 앱(/pv)과 진짜 앱 화면(/app/, 로그인만 흉내)을 한 주소에서 열어 준다
const http=require('http'),fs=require('fs'),path=require('path'),R=path.join(__dirname,'../..'),b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const pv=()=>{let h=fs.readFileSync(R+'/tests/preview.html','utf8');const r=(a,b)=>{if(!h.includes(a))throw Error('없음 '+a);h=h.replace(a,b)};
r("title:'다음 정기전',fee:20000,pay:{m2:'ok',m3:'sent'},date:d(9)","title:'연말 정기전',fee:20000,pay:{m2:'ok',m3:'sent'},date:d(5)");r("memo:'4게임, 끝나고 뒤풀이가 있어요.'","memo:'4게임이에요. 산타 모자 환영!'");r("title:'주말 번개',date:d(3)","title:'송년 번개',date:d(2)");r("title:'지난 정기전'","title:'12월 정기전'");r("title:'지지난 정기전'","title:'11월 정기전'");r("title:'가을 정기전'","title:'10월 정기전'");r("다음 정기전은 4게임이에요. 끝나고 뒤풀이도 있으니 참석 여부를 꼭 눌러 주세요.","올해 마지막 정기전이에요! 4게임 치고 뒤풀이까지. 참석 버튼 꼭 눌러 주세요.");
r('store=st||localStore(seed())','window.__st=store=st||localStore(seed())');return h.replace('</head>','<style>#pv{display:none!important}::-webkit-scrollbar{display:none}</style></head>')};
const T={js:'text/javascript',html:'text/html',png:'image/png',svg:'image/svg+xml',webmanifest:'application/manifest+json'};
module.exports=port=>http.createServer((q,r)=>{const u=new URL(q.url,'http://x'),j=(s,o)=>{r.writeHead(s,{'content-type':'application/json'});r.end(JSON.stringify(o))};
if(u.pathname==='/pv'){r.setHeader('content-type','text/html');return r.end(pv())}
if(u.pathname==='/functions/v1/club-login'){const id='00000000-0000-0000-0000-000000000009';return j(200,{access_token:b64({alg:'HS256',typ:'JWT'})+'.'+b64({role:'authenticated',aud:'authenticated',sub:id,exp:4e9})+'.x',refresh_token:id})}
if(u.pathname==='/auth/v1/user')return j(200,{id:'00000000-0000-0000-0000-000000000009',aud:'authenticated',role:'authenticated',email:'x'});
if(u.pathname.startsWith('/rest/')){const one=/object/.test(q.headers.accept||''),m={id:'m9',n:'강태오',a:0,status:'wait',op:false,h:'',w:false,uid:'00000000-0000-0000-0000-000000000009'};return j(200,u.pathname.includes('members')||u.pathname.includes('/rpc/me')?(one?m:[m]):[])}
if(u.pathname==='/app/app.js'){r.setHeader('content-type',T.js);return r.end('window.__fk=()=>{let j=0;const w=ms=>new Promise(f=>setTimeout(f,ms));return{who:async()=>j?{id:"m9",n:j,status:"wait"}:null,join:async(...a)=>{await w(700);j="강태오"},signup:async()=>{await w(700);j="강태오"},logout:async()=>{j=0},login:async()=>w(300)}};\n'+fs.readFileSync(R+'/docs/app.js','utf8').replace('LIVE.app??=remote({...LIVE,lib:window.supabase})','LIVE.app??=window.__fk()'))}
if(u.pathname==='/app/config.js'){r.setHeader('content-type',T.js);return r.end(`window.CLUB={url:location.origin,key:'k'};`)}
const f=u.pathname.startsWith('/app/')?path.join(R,'docs',u.pathname.slice(5)||'index.html'):path.join(__dirname,u.pathname);
if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.setHeader('content-type',T[f.split('.').pop()]||'application/octet-stream');r.end(fs.readFileSync(f))}).listen(port);
