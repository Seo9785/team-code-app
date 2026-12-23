// 팀 짜기 품질 점검: 티어 고루 섞임, 평균 차이, 같은 팀 반복, 같은 입력이면 같은 결과
const fs=require('fs');let a=fs.readFileSync('app5.js','utf8');const cutt=(s,t)=>{const i=a.indexOf(s);return a.slice(i,a.indexOf(t,i))};
eval(cutt('/* 티어: 에버','const PIN=').replace(/const /g,'var ')+cutt('const rng=','const isRot').replace(/const (rng|PLAN|planOf|autoT|teamN)/g,'var $1').replace('function draft','draft=function')+';'+cutt('const lanes=','const laneTxt').replace('const ','var '));
const real=[230,190,190,200,150,170,170,200,180,130,160,150,190,160,150,200].map((x,i)=>({id:'m'+i,a:x,h:[9,12].includes(i)?12:0}));
for(const n of[4,7,8,13,16,24,30]){const L=Array.from({length:n},(_,i)=>real[i]||{id:'m'+i,a:130+(i*37)%90,h:0}),T=autoT(n),t0=Date.now(),D=draft(L,T,4,'e1'),ms=Date.now()-t0,D2=draft([...L].reverse(),T,4,'e1');
let gap=0,tv=0,sz=0;const met={};for(const d of D){const m=Array.from({length:T},(_,t)=>L.filter(p=>d[p.id]===t));const av=m.map(x=>x.reduce((s,p)=>s+p.a+p.h,0)/x.length);gap=Math.max(gap,Math.max(...av)-Math.min(...av));sz=Math.max(sz,Math.max(...m.map(x=>x.length))-Math.min(...m.map(x=>x.length)));
for(const t of TIER){const c=m.map(x=>x.filter(p=>tier(p.a).n===t[1]).length);tv=Math.max(tv,Math.max(...c)-Math.min(...c))}for(const x of m)for(const p of x)for(const q of x)if(p.id<q.id)met[p.id+q.id]=(met[p.id+q.id]||0)+1}
console.log(`${n}명 ${T}팀: 평균차 최대 ${gap.toFixed(1)}, 티어 인원차 최대 ${tv}, 팀 인원차 ${sz}, 같은 짝 최대 ${Math.max(...Object.values(met))}/4, 결과 같음 ${JSON.stringify(D.map(d=>Object.entries(d).sort()))===JSON.stringify(D2.map(d=>Object.entries(d).sort()))}, ${ms}ms`)}
for(const[l,T]of[[[5,6,7,8],4],[[5,6,7,8],2],[[1,2],4],[[1,2,3],2]])console.log('레인',l.join(),T+'팀',Array.from({length:4},(_,g)=>Array.from({length:T},(_,t)=>lanes({lanes:l},T,t,g)).join(' | ')).join('   '))
