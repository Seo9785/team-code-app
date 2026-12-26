// 로그인 함수의 가입 처리를 가짜 저장소로 돌려 본다. node --no-warnings --experimental-strip-types tests/join.mjs
import fs from 'fs';import os from 'os';import path from 'path';
let M=[],info=[],users=0,tries={},H,INV='0123456789abcdef0123456789abcdef',TOK,gone=[],asked=[];const OPR={id:'op0',uid:'opu',n:'운영자',status:'ok',op:true}; // INV 는 서버만 아는 서명 재료, TOK 은 운영진이 받아 링크에 넣는 값
const ok=(n,v,g='')=>{if(!v)process.exitCode=1;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g))};
const q=t=>{const f=[];let act='get',v,cnt,one;const run=()=>{const T=t==='members'?[OPR,...M]:info,h=T.filter(x=>f.every(p=>p(x)));if(act==='ins'){v={id:'n'+M.length,uid:null,...v};M.push(v);return{data:v}}if(act==='up')h.forEach(x=>Object.assign(x,v));if(act==='ups')info.push(v);return cnt?{count:h.length}:{data:one?h[0]??null:h}};
  const o={select:(_,x)=>(cnt=x?.count,o),eq:(k,x)=>(f.push(r=>r[k]===x),o),is:(k,x)=>(f.push(r=>(r[k]??null)===x),o),not:(k,_,x)=>(f.push(r=>(r[k]??null)!==x),o),gt:(k,x)=>(f.push(r=>(r[k]??'')>x),o),maybeSingle:()=>(one=1,o),single:()=>o,insert:x=>(act='ins',v=x,o),update:x=>(act='up',v=x,o),upsert:x=>(act='ups',v=x,o),delete:()=>o,then:(a,b)=>Promise.resolve(run()).then(a,b)};return o};
globalThis.createClient=(u,k,o)=>({from:q,rpc:async(f,a)=>f==='svc_setting'?{data:a.k_==='invite'?INV:'x'}:f==='invite_link'?(asked.push(o?.global?.headers?.Authorization),INV=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join(''),{data:INV}):{data:(tries[a.k_]=(tries[a.k_]||0)+1)<=a.max_},
  auth:{getUser:async t=>({data:{user:t==='op'?{id:'opu'}:t==='mem'?{id:'memu'}:null}}),admin:{createUser:async()=>({data:{user:{id:'u'+ ++users}}}),deleteUser:async id=>(gone.push(id),{})},signInWithPassword:async()=>({data:{session:{access_token:'t',refresh_token:'r'}}})}});
globalThis.Deno={env:{get:()=>'x'},serve:h=>H=h};
const f=path.join(fs.mkdtempSync(os.tmpdir()+'/j'),'i.ts');fs.writeFileSync(f,fs.readFileSync(new URL('../functions/club-login/index.ts',import.meta.url),'utf8').replace(/^import.*\n/,'const createClient=globalThis.createClient;\n'));await import(f);
const link=async(fresh,tok='op')=>{const r=await H(new Request('http://x',{method:'POST',headers:{authorization:'Bearer '+tok},body:JSON.stringify({do:'invlink',fresh})}));return[r.status,await r.json()]};TOK=(await link())[1].inv;
const join=async(name,o={},ip='1')=>{const r=await H(new Request('http://x',{method:'POST',headers:{'x-forwarded-for':ip},body:JSON.stringify({do:'join',name,pin:'482913',phone:'01000001234',birth:'19900101'.replace(/(....)(..)/,'$1-$2-'),inv:TOK,...o})}));return[r.status,await r.json()]};
const row=n=>M.find(x=>x.n===n),was=(n,o={},i)=>{M.push({id:'r'+M.length,uid:null,n,status:'ok',prior:null,op:false,...o});if(i)info.push({member_id:M[M.length-1].id,...i})};
let r=await join('하나',{op:true,status:'wait',code:'아무거나'});ok('가입하면 승인 없이 바로 씀',r[0]===200&&row('하나').status==='ok'&&!row('하나').op&&row('하나').prior===null&&row('하나').uid&&Date.now()-Date.parse(row('하나').joined)<5000,[r,M]);
ok('있는 이름',(await join('하나'))[1].error==='taken');ok('쉬운 번호',(await join('셋',{pin:'123456'}))[1].error==='pin');
was('옛둘');r=await join('옛둘',{w:true});ok('명단에 있고 연락처가 없던 이름은 바로',r[0]===200&&row('옛둘').status==='ok'&&row('옛둘').prior===null&&row('옛둘').w===true,row('옛둘'));
was('옛셋',{},{phone:'01000001234',birth:'1990-01-01'});r=await join('옛셋');ok('명단과 연락처가 같으면 바로',r[0]===200&&row('옛셋').status==='ok'&&row('옛셋').prior===null,row('옛셋'));
was('옛넷',{w:false},{phone:'01099998888',birth:'1990-01-01'});r=await join('옛넷',{w:true});ok('명단과 연락처가 다르면 운영진 확인',r[0]===200&&row('옛넷').status==='wait'&&row('옛넷').prior==='diff'&&row('옛넷').w===false&&row('옛넷').uid,row('옛넷'));ok('옛 연락처는 그대로',info.filter(x=>x.member_id===row('옛넷').id).at(-1).phone==='01099998888',info);
was('운영',{op:true},{phone:'01000001234',birth:'1990-01-01'});r=await join('운영');ok('운영진 이름은 연락처가 같아도 확인',r[0]===200&&row('운영').status==='wait'&&row('운영').prior==='same',row('운영'));
was('운영둘',{op:true});r=await join('운영둘');ok('연락처 없는 운영진 이름도 확인',row('운영둘').status==='wait'&&row('운영둘').prior==='none',row('운영둘'));
M=[];info=[];tries={};let n=0;for(let i=0;i<25;i++)n+=(await join('가'+i,{}, '2'))[0]===200;ok('한 곳에서 20명까지',n===20,n);
n=0;for(let i=0;i<30;i++)n+=(await join('나'+i,{},'9'+i))[0]===200;ok('모두 합쳐 15분에 40명까지',n===20&&(await join('끝',{},'77'))[1].error==='many',n);
tries={};M=Array.from({length:100},(_,i)=>({id:'d'+i,uid:'u',n:'다'+i,status:'ok',joined:new Date(Date.now()-3600e3).toISOString()}));r=await join('백하나',{},'80');ok('하루 100명이 넘으면 막힘',r[0]===429&&r[1].error==='full'&&!row('백하나'),r);
M.forEach(x=>x.joined=new Date(Date.now()-90000e3).toISOString());r=await join('백하나',{},'80');ok('하루가 지나면 다시 됨',r[0]===200&&row('백하나').status==='ok',r);
tries={};M=Array.from({length:40},(_,i)=>({id:'w'+i,uid:'u',n:'라'+i,status:'wait',prior:'diff'}));ok('확인을 기다리는 사람이 40명이면 막힘',(await join('더',{},'81'))[1].error==='many');
// 초대 링크: 값이 없거나 틀리면 가입되지 않는다. 값은 운영진만 받고, 7일 뒤 저절로 막히며, 운영진이 한꺼번에 막을 수도 있다
tries={};M=[];info=[];const ask=async(inv,ip='90')=>{const r=await H(new Request('http://x',{method:'POST',headers:{'x-forwarded-for':ip},body:JSON.stringify({do:'invite',inv})}));return[r.status,await r.json()]};
r=await join('초대없음',{inv:undefined},'90');ok('초대 값이 없으면 가입 안 됨',r[0]===403&&r[1].error==='invite'&&!row('초대없음'),r);
r=await join('초대틀림',{inv:'f'.repeat(32)},'90');ok('틀린 초대 값이면 가입 안 됨',r[0]===403&&r[1].error==='invite'&&!row('초대틀림'),r);
r=await join('초대이상',{inv:{a:1}},'90');ok('모양이 다른 값도 막힘',r[1].error==='invite'&&!row('초대이상'),r);
was('있던이름');M.at(-1).uid='u';r=await join('있던이름',{inv:'f'.repeat(32)},'90');ok('초대 값이 틀리면 이름이 있는지도 알려 주지 않음',r[1].error==='invite',r);
ok('맞는 값인지 미리 물어봄',(await ask(TOK))[1].ok===true&&(await ask('f'.repeat(32)))[1].ok===false&&(await ask())[1].ok===false);
r=await join('초대맞음',{},'90');ok('맞는 초대 값이면 가입',r[0]===200&&row('초대맞음').status==='ok',r);
{const L=await link(),k=new Date(L[1].until+9*36e5),left=L[1].until-Date.now();
  ok('초대 값은 운영진만 받음',L[0]===200&&/^[0-9a-f]{32}$/.test(L[1].inv)&&(await link(false,'mem'))[0]===403&&(await link(false,'mem'))[1].error==='forbidden'&&(await link(false,''))[0]===403,L);
  ok('막히는 때는 보낸 날부터 7일째 날 자정(한국 시간)',k.getUTCHours()+k.getUTCMinutes()+k.getUTCSeconds()===0&&left>7*864e5&&left<=8*864e5&&parseInt(L[1].inv.slice(0,8),16)*1000===L[1].until,L);
  ok('같은 날 만든 값은 같음',L[1].inv===TOK,[L,TOK]);
  r=await join('재료로',{inv:INV},'91');ok('서명 재료만으로는 가입 안 됨',r[1].error==='invite'&&!row('재료로'),r);
  ok('기한을 늘려 고친 값은 막힘',(await ask((parseInt(TOK.slice(0,8),16)+86400).toString(16).padStart(8,'0')+TOK.slice(8)))[1].ok===false);
  const now=Date.now;try{Date.now=()=>L[1].until-1000;ok('기한 바로 전까지는 쓸 수 있음',(await ask(TOK))[1].ok===true);
    Date.now=()=>L[1].until+1000;r=await join('지난링크',{},'91');ok('7일이 지나면 저절로 막힘',(await ask(TOK))[1].ok===false&&r[0]===403&&r[1].error==='invite'&&!row('지난링크'),r);
    const N=await link();ok('기한이 지난 뒤 받은 값은 새 값이고 다시 7일',N[1].inv!==TOK&&N[1].until>L[1].until&&(await ask(N[1].inv))[1].ok===true,N)}finally{Date.now=now}
  ok('시간을 되돌리면 그대로',(await ask(TOK))[1].ok===true)}
{const old=TOK,sec=INV,L=await link(true);ok('운영진이 모두 막으면 서명 재료가 바뀜 (운영진 이름으로 DB에 요청)',L[0]===200&&INV!==sec&&asked.length===1&&asked[0]==='Bearer op'&&L[1].inv!==old,[L,asked]);
  r=await join('옛링크',{inv:old},'91');ok('모두 막으면 그 전에 보낸 값은 막힘',r[1].error==='invite'&&!row('옛링크')&&(await ask(old))[1].ok===false,r);TOK=L[1].inv;r=await join('새링크',{},'91');ok('새 값으로는 가입',r[0]===200&&!!row('새링크'),r);
  ok('회원은 막지 못함',(await link(true,'mem'))[0]===403&&asked.length===1&&(await ask(TOK))[1].ok===true,asked)}
{const r=await H(new Request('http://x',{method:'POST',headers:{'x-forwarded-for':'92'},body:JSON.stringify({do:'login',name:'초대맞음',pin:'482913'})}));ok('로그인은 초대 값 없이 그대로',r.status===200,r.status)}
// 비밀번호 지우기는 전처럼 운영진만 한다
{was('지울사람');M.at(-1).uid='ux';const id=M.at(-1).id,rs=async(tok,i=id)=>(await H(new Request('http://x',{method:'POST',headers:{authorization:'Bearer '+tok},body:JSON.stringify({do:'reset',id:i})}))).status;
  ok('회원은 남의 비밀번호를 못 지움',await rs('mem')===403&&!gone.length,gone);ok('운영진도 자기 것은 못 지움',await rs('op','op0')===403&&!gone.length,gone);ok('운영진은 회원 비밀번호를 지움',await rs('op')===200&&gone.join()==='ux',gone)}
tries={};{let n=0;for(let i=0;i<35;i++)n+=(await ask('f'.repeat(32),'93'))[0]===200;ok('초대 값 묻기는 한 곳에서 15분에 30번까지',n===30,n)}
