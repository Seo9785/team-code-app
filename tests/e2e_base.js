// 진짜 앱(docs/)을 시험용 DB에 붙이는 공통 부분. e2e.js 와 photo.js 가 쓴다
const http=require('http'),fs=require('fs'),path=require('path'),cr=require('crypto'),{execFileSync}=require('child_process'),{chromium}=require('playwright');
const DOCS=path.join(__dirname,'../docs'),SEC='x'.repeat(40),PORT=8140+ +(process.env.N||0),b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const jwt=id=>{const h=b64({alg:'HS256',typ:'JWT'})+'.'+b64({role:'authenticated',aud:'authenticated',sub:id,exp:Math.floor(Date.now()/1e3)+3600});return h+'.'+cr.createHmac('sha256',SEC).update(h).digest('base64url')};
const sql=q=>execFileSync('psql',[process.env.CLUB_DB,'-At','-v','ON_ERROR_STOP=1','-c',q]).toString().trim().split('\n')[0],lit=s=>"'"+String(s).replace(/'/g,"''")+"'",pins={};
sql("delete from public.members where n='대기'");sql("update public.members set uid=null where not op");
// 초대 링크에 든 값. 진짜 함수처럼 앞 8자는 막히는 때(초), 뒤 24자는 서명이다. 서명 방법만 시험용이고, 운영진이 모두 막으면 재료가 바뀌어 옛 값은 틀린 값이 된다
const UNTIL=()=>(Math.floor((Date.now()+9*36e5)/864e5)+8)*864e5-9*36e5,INV=(until=UNTIL())=>{const exp=(until/1000).toString(16).padStart(8,'0');return exp+cr.createHash('sha256').update(sql("select v from private.settings where k='invite'")+exp).digest('hex').slice(0,24)};
const good=v=>/^[0-9a-f]{32}$/.test(String(v))&&INV(parseInt(v.slice(0,8),16)*1000)===v&&parseInt(v.slice(0,8),16)*1000>Date.now();
const login=(b,au)=>{if(b.do==='invite')return[200,{ok:good(b.inv)}];
  if(b.do==='invlink'){const me=au?.includes('.')?JSON.parse(Buffer.from(au.split('.')[1],'base64url')).sub:'';if(!/^[0-9a-f-]{36}$/.test(me)||sql(`select count(*) from public.members where uid='${me}' and op and status='ok'`)!=='1')return[403,{error:'forbidden'}];
    if(b.fresh)sql("update private.settings set v=replace(gen_random_uuid()::text,'-','') where k='invite'");return[200,{inv:INV(),until:UNTIL()}]}
  const[id,uid]=(sql(`select id||'|'||coalesce(uid::text,'') from public.members where n=${lit(b.name)}`)||'|').split('|');
  if(b.do==='login')return uid&&pins[uid]===b.pin?ses(uid):[401,{error:'wrong'}];
  if(b.do==='join'){if(!good(b.inv))return[403,{error:'invite'}];if(uid)return[409,{error:'taken'}];const u=cr.randomUUID();sql(`insert into auth.users(id) values('${u}')`);id?sql(`update public.members set uid='${u}',status='wait',prior='diff',joined=now() where id='${id}'`):sql(`insert into public.members(uid,n,status,joined) values('${u}',${lit(b.name)},'ok',now())`);pins[u]=b.pin;sql(`insert into public.member_info select id,${lit(b.phone)},${lit(b.birth)} from public.members where uid='${u}' on conflict(member_id) do update set phone=excluded.phone`);sql(`update public.members set w=${!!b.w} where uid='${u}'`);return ses(u)}
  if(b.do==='reset'){sql(`delete from auth.users where id=(select uid from public.members where id=${lit(b.id)})`);return[200,{ok:true}]}
  return[400,{error:'input'}]};
const ses=u=>[200,{access_token:jwt(u),refresh_token:u}];pins['00000000-0000-0000-0000-000000000001']='111111';
const T={js:'text/javascript',html:'text/html',png:'image/png',webmanifest:'application/manifest+json'};
let newV='';const FL={},JP=fs.readFileSync(__dirname+'/geo.jpg');const VER=fs.readFileSync(DOCS+'/index.html','utf8').match(/data-ver="(\w+)"/)[1];
const srv=http.createServer(async(q,r)=>{const u=new URL(q.url,'http://x'),B=[];for await(const c of q)B.push(c);const body=Buffer.concat(B),j=(s,o)=>{r.writeHead(s,{'content-type':'application/json'});r.end(JSON.stringify(o))};
  if(u.pathname.startsWith('/rest/v1/')){const h={...q.headers};delete h.host;delete h['content-length'];if(h.authorization==='Bearer k')delete h.authorization;const x=await fetch('http://127.0.0.1:'+(5480+ +(process.env.N||0))+''+q.url.slice(8),{method:q.method,headers:h,body:body.length?body:undefined});r.writeHead(x.status,{'content-type':x.headers.get('content-type')||'application/json'});return r.end(Buffer.from(await x.arrayBuffer()))}
  if(u.pathname==='/functions/v1/club-login')return j(...login(JSON.parse(body),q.headers.authorization));
  if(u.pathname==='/auth/v1/user'){const id=JSON.parse(Buffer.from(q.headers.authorization.split('.')[1],'base64url')).sub;return j(200,{id,aud:'authenticated',role:'authenticated',email:'x'})}
  if(u.pathname.startsWith('/storage/v1/object')){const sub=q.headers.authorization?.includes('.')&&JSON.parse(Buffer.from(q.headers.authorization.split('.')[1],'base64url')).sub,as=x=>sql(`begin;set local role authenticated;set local "request.jwt.claims"='{"sub":"${sub}"}';${x};commit`).split('\n'),P=decodeURIComponent(u.pathname.slice(18));
    if(q.method==='GET'){const f=P.replace(/^\/(sign|authenticated)?\/?photos\//,'').replace(/^photos\//,'');if(!FL[f])return j(400,{message:'none'});r.writeHead(200,{'content-type':'image/jpeg'});return r.end(FL[f])}
    try{if(P==='/sign/photos')return j(200,JSON.parse(body).paths.map(x=>({path:x,error:null,signedURL:`/object/sign/photos/${x}?token=t`})));
      if(q.method==='DELETE'){const L=JSON.parse(body).prefixes;as(`delete from storage.objects where name in (${L.map(lit)})`);for(const x of L)if(sql(`select count(*) from storage.objects where name=${lit(x)}`)==='0')delete FL[x];return j(200,[])}
      const f=P.replace('/photos/','');as(`insert into storage.objects(bucket_id,name) values('photos',${lit(f)})`);const i=body.indexOf(Buffer.from([0xff,0xd8,0xff]));FL[f]=body.subarray(i,body.lastIndexOf(Buffer.from([0xff,0xd9]))+2);return j(200,{Key:f,Id:'x'})}catch(e){return j(403,{message:'new row violates row-level security policy'})}}
  if(u.pathname.startsWith('/auth/v1/logout')){r.writeHead(204);return r.end()}
  if(u.pathname==='/config.js'){r.setHeader('content-type',T.js);return r.end(`window.CLUB={url:location.origin,key:'k'};`)}
  const f=path.join(DOCS,u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname);if(!f.startsWith(DOCS)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.setHeader('content-type',T[f.split('.').pop()]||'text/plain');const te=/(index\.html|sw\.js)$/.test(f)&&fs.readFileSync(f,'utf8').replace(/API=\{[^}]+\}/,`API={url:'http://localhost:${PORT}',key:'k'}`);r.end(te?newV?te.replaceAll(VER,newV):te:fs.readFileSync(f))}).listen(PORT);
let bad=0;const ok=(n,v,g='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':g)};
const start=async()=>{const br=await chromium.launch({channel:'chromium'}),OUT=process.env.SHOT;
  /* 초대 링크로 들어온 것처럼 연다. o.bare 면 초대 값 없이, o.j 면 그 값으로, o.ctx 는 폰 종류 같은 설정 */
  const open=async(o={})=>{const c=await br.newContext({reducedMotion:'reduce',timezoneId:'Asia/Seoul',viewport:{width:390,height:844},deviceScaleFactor:2,...o.ctx}),p=await c.newPage();p.setDefaultTimeout(6000);p.er=[];p.on('pageerror',e=>p.er.push(e.message));p.on('console',m=>/Content Security/.test(m.text())&&p.er.push(m.text()));await p.goto(`http://localhost:${PORT}/${o.path||''}${o.bare?'':'?j='+(o.j||INV())}`);if(!o.path)await p.waitForSelector('form,#fst');
    p.tx=()=>p.locator('#v').innerText();p.ck=async(a,v)=>{await p.click(`#v [data-a="${a}"]${v!=null?`[data-v="${v}"]`:''}, #tabs [data-a="${a}"]${v!=null?`[data-v="${v}"]`:''}`);await p.waitForTimeout(250)};p.tab=async v=>{await p.click(`nav [data-v=${v}], header [data-v=${v}]`);await p.waitForTimeout(150)};p.shot=async n=>{if(OUT){await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`${OUT}/e_${n}.png`})}};p.sync=async()=>{await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange',{bubbles:true})));await p.waitForTimeout(500)};return p};
  return{br,open}};
module.exports={start,sql,ok,pins,srv,lit,FL,JP,DOCS,fs,setNew:v=>newV=v,VER,PORT,INV,UNTIL,bad:()=>bad};
