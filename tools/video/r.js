// node r.js <몇 번째> <몇 개로 나눔> | node r.js still
const{chromium}=require('playwright'),fs=require('fs');const F=30,[,,k,n]=process.argv,still=k==='still',P=8160+(still?9:+k);
const s=require('http').createServer((q,r)=>{const f='/home/user/vid'+q.url;r.setHeader('content-type',f.endsWith('html')?'text/html':'image/png');r.end(fs.readFileSync(f))}).listen(P);
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto(`http://localhost:${P}/v.html`,{waitUntil:'networkidle'});await p.evaluate(()=>window.ready);const D=await p.evaluate(()=>window.DUR);
if(still){for(const t of await p.evaluate(()=>S.map(s=>s.s+s.d-.98))){await p.evaluate(t=>seek(t),t);await p.waitForTimeout(150);await p.screenshot({path:`st/${String(Math.round(t*100)).padStart(5,'0')}.jpg`,type:'jpeg',quality:80})}console.log(D)}
else{const N=Math.round(D*F),[a,z]=n==="r"?process.argv.slice(4).map(Number):[Math.floor(N*k/n),Math.floor(N*(+k+1)/n)];if(+k===0){await p.evaluate(()=>{for(let t=0;t<DUR;t+=.5)seek(t)})}for(let i=a;i<z;i++){await p.evaluate(t=>{seek(t);return new Promise(r=>requestAnimationFrame(()=>r()))},i/F);await p.screenshot({path:`fr2/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:93})}}
await b.close();s.close()})();
