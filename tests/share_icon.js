// 초대 공유 창 아이콘: 크롬이 보내는 주소에 우리 아이콘을 붙여 두는지 크롬의 아이콘 기록(Favicons)에서 본다. 사용: node tests/share_icon.js
const {chromium}=require('playwright'),{execFileSync}=require('child_process'),http=require('http'),fs=require('fs'),os=require('os'),path=require('path');
const D=path.join(__dirname,'../docs'),T={html:'text/html',js:'text/javascript',png:'image/png',webmanifest:'application/manifest+json',webp:'image/webp',jpg:'image/jpeg'};let bad=0;
const ok=(n,c,x='')=>{console.log(c?'ok  ':'FAIL',n,c?'':x);if(!c)bad++};
(async()=>{const png=fs.readFileSync(D+'/icons/badge.png'),s=http.createServer((q,r)=>{const u=q.url.split('?')[0];
    if(u==='/brainmap/'){r.setHeader('content-type','text/html');return r.end('<link rel="icon" href="/brainmap/i.png"><title>다른 앱</title>')}if(u==='/brainmap/i.png'){r.setHeader('content-type','image/png');return r.end(png)}
    let f=path.join(D,u.replace('/team-code-app/','/'));if(f.endsWith('/'))f+='index.html';if(!u.startsWith('/team-code-app/')||!fs.existsSync(f)){r.statusCode=404;return r.end()}r.setHeader('content-type',T[f.split('.').pop()]||'text/plain');r.end(fs.readFileSync(f))}).listen(0);
  const B=`http://127.0.0.1:${s.address().port}`,d=fs.mkdtempSync(os.tmpdir()+'/fav'),c=await chromium.launchPersistentContext(d,{channel:'chromium',headless:true,userAgent:'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'}),p=await c.newPage();
  await p.goto(B+'/brainmap/');await p.waitForTimeout(1500);await p.goto(B+'/team-code-app/');await p.waitForTimeout(2500);
  /* 앱 안쪽 함수라 밖에서 부를 수 없어 올릴 파일에서 그대로 꺼내 쓴다 */
  const fn=fs.readFileSync(D+'/app.js','utf8').match(/async function ownIcon[\s\S]*?(?=\nasync function giveImg)/)[0];await p.evaluate('0;'+fn+';window.ownIcon=ownIcon;0');
  const J=B+'/team-code-app/start/?j=TEST',G=B+'/team-code-app/#guest=TEST',o=p.url(),st=await p.evaluate(()=>JSON.stringify(history.state)),n=await p.evaluate(()=>history.length);
  for(const u of[J,G]){await p.evaluate(u=>ownIcon(u),u);ok('보던 주소로 돌아옴',p.url()===o,p.url())}
  ok('뒤로 가기 기록은 그대로',await p.evaluate(()=>JSON.stringify(history.state))===st&&await p.evaluate(()=>history.length)===n);
  await p.evaluate(()=>Object.defineProperty(navigator,'userAgent',{value:'iPhone',configurable:true}));const t=Date.now();await p.evaluate(u=>ownIcon(u),J+'2');ok('아이폰에서는 기다리지 않음',Date.now()-t<200);
  await p.waitForTimeout(800);await c.close();s.close();
  const R=JSON.parse(execFileSync('python3',['-c','import sqlite3,json,sys;print(json.dumps(sqlite3.connect(sys.argv[1]).execute("select page_url,url from icon_mapping join favicons on icon_id=favicons.id").fetchall()))',d+'/Default/Favicons']));
  ok('다른 앱 아이콘도 기록에 있는 상태',R.some(r=>r[0]===B+'/brainmap/'),JSON.stringify(R));for(const[n,u]of[['회원 초대',J],['게스트 초대',G]]){const x=R.filter(r=>r[0]===u);ok(n+' 주소에 우리 아이콘',x.length>0&&x.every(r=>r[1].endsWith('/team-code-app/icons/icon3-192.png')),JSON.stringify(R))}
  fs.rmSync(d,{recursive:true,force:true});process.exit(bad?1:0)})();
