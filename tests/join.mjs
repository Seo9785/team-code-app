// 로그인 함수의 가입 처리를 가짜 저장소로 돌려 본다. node --no-warnings --experimental-strip-types tests/join.mjs
import fs from 'fs';import os from 'os';import path from 'path';
let M=[],info=[],users=0,tries={},H,INV='0123456789abcdef0123456789abcdef';const ok=(n,v,g='')=>{if(!v)process.exitCode=1;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g))};
const q=t=>{const f=[];let act='get',v,cnt,one;const run=()=>{const T=t==='members'?M:info,h=T.filter(x=>f.every(p=>p(x)));if(act==='ins'){v={id:'n'+M.length,uid:null,...v};M.push(v);return{data:v}}if(act==='up')h.forEach(x=>Object.assign(x,v));if(act==='ups')info.push(v);return cnt?{count:h.length}:{data:one?h[0]??null:h}};
  const o={select:(_,x)=>(cnt=x?.count,o),eq:(k,x)=>(f.push(r=>r[k]===x),o),is:(k,x)=>(f.push(r=>(r[k]??null)===x),o),not:(k,_,x)=>(f.push(r=>(r[k]??null)!==x),o),gt:(k,x)=>(f.push(r=>(r[k]??'')>x),o),maybeSingle:()=>(one=1,o),single:()=>o,insert:x=>(act='ins',v=x,o),update:x=>(act='up',v=x,o),upsert:x=>(act='ups',v=x,o),delete:()=>o,then:(a,b)=>Promise.resolve(run()).then(a,b)};return o};
globalThis.createClient=()=>({from:q,rpc:async(f,a)=>f==='svc_setting'?{data:a.k_==='invite'?INV:'x'}:{data:(tries[a.k_]=(tries[a.k_]||0)+1)<=a.max_},auth:{admin:{createUser:async()=>({data:{user:{id:'u'+ ++users}}}),deleteUser:async()=>({})},signInWithPassword:async()=>({data:{session:{access_token:'t',refresh_token:'r'}}})}});
globalThis.Deno={env:{get:()=>'x'},serve:h=>H=h};
const f=path.join(fs.mkdtempSync(os.tmpdir()+'/j'),'i.ts');fs.writeFileSync(f,fs.readFileSync(new URL('../functions/club-login/index.ts',import.meta.url),'utf8').replace(/^import.*\n/,'const createClient=globalThis.createClient;\n'));await import(f);
const join=async(name,o={},ip='1')=>{const r=await H(new Request('http://x',{method:'POST',headers:{'x-forwarded-for':ip},body:JSON.stringify({do:'join',name,pin:'482913',phone:'01000001234',birth:'19900101'.replace(/(....)(..)/,'$1-$2-'),inv:INV,...o})}));return[r.status,await r.json()]};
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
// 초대 링크: 값이 없거나 틀리면 가입되지 않고, 운영진이 링크를 새로 만들면 옛 값도 막힌다
tries={};M=[];info=[];const ask=async(inv,ip='90')=>{const r=await H(new Request('http://x',{method:'POST',headers:{'x-forwarded-for':ip},body:JSON.stringify({do:'invite',inv})}));return[r.status,await r.json()]};
r=await join('초대없음',{inv:undefined},'90');ok('초대 값이 없으면 가입 안 됨',r[0]===403&&r[1].error==='invite'&&!row('초대없음'),r);
r=await join('초대틀림',{inv:'f'.repeat(32)},'90');ok('틀린 초대 값이면 가입 안 됨',r[0]===403&&r[1].error==='invite'&&!row('초대틀림')&&users===users,r);
r=await join('초대이상',{inv:{a:1}},'90');ok('모양이 다른 값도 막힘',r[1].error==='invite'&&!row('초대이상'),r);
was('있던이름');M.at(-1).uid='u';r=await join('있던이름',{inv:'f'.repeat(32)},'90');ok('초대 값이 틀리면 이름이 있는지도 알려 주지 않음',r[1].error==='invite',r);
ok('맞는 값인지 미리 물어봄',(await ask(INV))[1].ok===true&&(await ask('f'.repeat(32)))[1].ok===false&&(await ask())[1].ok===false);
r=await join('초대맞음',{},'90');ok('맞는 초대 값이면 가입',r[0]===200&&row('초대맞음').status==='ok',r);
{const old=INV;INV='abcdef0123456789abcdef0123456789';r=await join('옛링크',{inv:old},'91');ok('링크를 새로 만들면 옛 값은 막힘',r[1].error==='invite'&&!row('옛링크'),r);r=await join('새링크',{},'91');ok('새 값으로는 가입',r[0]===200&&!!row('새링크'),r)}
{const r=await H(new Request('http://x',{method:'POST',headers:{'x-forwarded-for':'92'},body:JSON.stringify({do:'login',name:'초대맞음',pin:'482913'})}));ok('로그인은 초대 값 없이 그대로',r.status===200,r.status)}
tries={};{let n=0;for(let i=0;i<35;i++)n+=(await ask('f'.repeat(32),'93'))[0]===200;ok('초대 값 묻기는 한 곳에서 15분에 30번까지',n===30,n)}
