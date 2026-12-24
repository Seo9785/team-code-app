// 로그인 함수의 가입 처리를 가짜 저장소로 돌려 본다. node --no-warnings --experimental-strip-types tests/join.mjs
import fs from 'fs';import os from 'os';import path from 'path';
let M=[],info=[],users=0,tries={},H;const ok=(n,v,g='')=>{if(!v)process.exitCode=1;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g))};
const q=t=>{const f=[];let act='get',v,cnt,one;const run=()=>{const T=t==='members'?M:info,h=T.filter(x=>f.every(p=>p(x)));if(act==='ins'){v={id:'n'+M.length,uid:null,...v};M.push(v);return{data:v}}if(act==='up')h.forEach(x=>Object.assign(x,v));if(act==='ups')info.push(v);return cnt?{count:h.length}:{data:one?h[0]??null:h}};
  const o={select:(_,x)=>(cnt=x?.count,o),eq:(k,x)=>(f.push(r=>r[k]===x),o),is:(k,x)=>(f.push(r=>(r[k]??null)===x),o),not:(k,_,x)=>(f.push(r=>(r[k]??null)!==x),o),maybeSingle:()=>(one=1,o),single:()=>o,insert:x=>(act='ins',v=x,o),update:x=>(act='up',v=x,o),upsert:x=>(act='ups',v=x,o),delete:()=>o,then:(a,b)=>Promise.resolve(run()).then(a,b)};return o};
globalThis.createClient=()=>({from:q,rpc:async(f,a)=>f==='svc_setting'?{data:'x'}:{data:(tries[a.k_]=(tries[a.k_]||0)+1)<=a.max_},auth:{admin:{createUser:async()=>({data:{user:{id:'u'+ ++users}}}),deleteUser:async()=>({})},signInWithPassword:async()=>({data:{session:{access_token:'t',refresh_token:'r'}}})}});
globalThis.Deno={env:{get:()=>'x'},serve:h=>H=h};
const f=path.join(fs.mkdtempSync(os.tmpdir()+'/j'),'i.ts');fs.writeFileSync(f,fs.readFileSync(new URL('../functions/club-login/index.ts',import.meta.url),'utf8').replace(/^import.*\n/,'const createClient=globalThis.createClient;\n'));await import(f);
const join=async(name,o={},ip='1')=>{const r=await H(new Request('http://x',{method:'POST',headers:{'x-forwarded-for':ip},body:JSON.stringify({do:'join',name,pin:'482913',phone:'01000001234',birth:'19900101'.replace(/(....)(..)/,'$1-$2-'),...o})}));return[r.status,await r.json()]};
let r=await join('하나');ok('코드 없이 신청',r[0]===200&&M[0].status==='wait'&&!M[0].op,[r,M]);r=await join('둘',{code:'아무거나',op:true,status:'ok'});ok('승인 전에는 대기',r[0]===200&&M[1].status==='wait'&&!M[1].op,[r,M]);
ok('있는 이름',(await join('하나'))[1].error==='taken');ok('쉬운 번호',(await join('셋',{pin:'123456'}))[1].error==='pin');
let n=0;for(let i=0;i<25;i++)n+=(await join('가'+i,{}, '2'))[0]===200;ok('한 곳에서 20명까지',n===20,n);
n=0;for(let i=0;i<30;i++)n+=(await join('나'+i,{},'9'+i))[0]===200;ok('모두 합쳐 막힘',n>0&&n<=20&&(await join('끝',{},'77'))[1].error==='many',n);tries={};ok('기다리는 사람이 40명이면 막힘',M.filter(x=>x.status==='wait').length===40&&(await join('더',{},'78'))[1].error==='many',M.length);
