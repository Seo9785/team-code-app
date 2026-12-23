/* 티어: 에버 구간에 따라 정한다. 뱃지는 직접 그린 그림이다 */
const TIER=[[0,'아이언','#a49c94'],[130,'브론즈','#e0965f'],[145,'실버','#cbd6e2'],[160,'골드','#f5c451'],[170,'에메랄드','#43d694'],[180,'다이아','#7cc4ff'],[190,'마스터','#c68bff'],[200,'그랜드마스터','#ff6a5e'],[215,'챌린저','#ffe08a']];
/* 다이아까지는 셋으로 나눈다. 숫자가 작을수록 높다. 마스터부터는 나누지 않는다 */
const STEP=TIER.flatMap((t,i)=>i>5?[[t[0],i,0]]:[[0,110,120],[130,135,140],[145,150,155],[160,163,167],[170,173,177],[180,183,187]][i].map((lo,k)=>[lo,i,3-k])),tierName=(i,d)=>TIER[i][1]+(d?' '+d:'');
/* 금속 다섯 톤(밝은 쪽부터), 가운데 보석 세 톤, 날개 톤 */
const TONE=[
  {m:['#cfc8c0','#9b938b','#6d655e','#453f3a','#26221f'],g:['#6b645d','#453f3a','#26221f']},
  {m:['#ffd3a8','#dd9258','#a8602f','#6d3a1a','#3a1d0c'],g:['#9a5228','#5f3014','#341807']},
  {m:['#ffffff','#cdd8e4','#91a0b0','#5b6877','#2f3945'],g:['#7a8da1','#46566a','#232e3b']},
  {m:['#fff6cf','#ffd763','#d69a24','#8f5d0e','#4a2e05'],g:['#c2791a','#7c4308','#3f2003']},
  {m:['#e2fff1','#63e8ab','#1fa56c','#0d6a46','#053624'],g:['#25c988','#0c7a52','#043a28']},
  {m:['#f2fbff','#96d6ff','#3f92e0','#1f58a6','#0d2b5c'],g:['#4fb0ff','#1c5fc0','#0b2a66']},
  {m:['#f8ebff','#d3a2ff','#9352e0','#5b279e','#2c0f55'],g:['#b065ff','#6322b8','#2c0a60']},
  {m:['#ffe6df','#ff8472','#dc3535','#8c1519','#45070b'],g:['#ff5a4a','#a5141c','#4b0509']},
  {m:['#fffbe3','#ffe07a','#e2a62c','#96620f','#4c2f05'],g:['#4b9bff','#1746b8','#081c5e'],w:['#e8f4ff','#7fbcff','#2f74e6','#173f9e','#0a1f57']}];
const badgeDefs=()=>{
  const N=n=>+n.toFixed(1),P=a=>a.map((p,i)=>(i?'L':'M')+N(p[0])+' '+N(p[1])).join('')+'z',mir=s=>`<g transform="matrix(-1 0 0 1 96 0)">${s}</g>`;
  const lin=(id,c,x='0',y='0',X='0',Y='1')=>`<linearGradient id="${id}" x1="${x}" y1="${y}" x2="${X}" y2="${Y}">${c.map((k,i)=>`<stop offset="${N(i/(c.length-1))}" stop-color="${k}"/>`).join('')}</linearGradient>`;
  // 깃털 한 장: 뿌리에서 각도 a로 뻗는 칼날. 위쪽 면은 밝고 아래쪽 면은 어둡다
  const blade=(rx,ry,a,L,w,i,k)=>{const c=Math.cos(a),s=-Math.sin(a),q=(d,o)=>[rx-d*c+o*s,ry+d*s+o*c],tip=q(L,-w*.55),A=q(0,-w*.5),B=q(L*.55,-w*.95),C=q(L*.6,w*.45),D=q(0,w*.55),M=q(0,0),M2=q(L*.55,-w*.15);
    return`<path d="${P([A,B,tip,M2,M])}" fill="url(#w${i}a)"/><path d="${P([M,M2,tip,C,D])}" fill="url(#w${i}b)"/><path d="${P([A,B,tip,C,D])}" fill="none" stroke="${k}" stroke-width="1" stroke-linejoin="round"/>`};
  const SH=[ // 방패: 바깥, 안쪽 테, 가운데
    ['M26 24h44v27c0 15-9 24-22 31-13-7-22-16-22-31z','M31 29h34v22c0 12-6.500 19-17 25-10.500-6-17-13-17-25z','M34 32h28v19c0 10-5 16-14 21.300C39 67 34 61 34 51z'],
    ['M24 25l24-8 24 8v26c0 16-10 25-24 33-14-8-24-17-24-33z','M29 29l19-6.400L67 29v22c0 13-7.500 20.500-19 27.300C36.500 71.500 29 64 29 51z','M32.500 32 48 26.600 63.500 32v19c0 11-5.800 17.600-15.500 23.600C38.300 68.600 32.500 62 32.500 51z'],
    ['M48 14l25 13v29L48 86 23 56V27z','M48 20l20 10.300v23.900L48 78.500 28 54.200V30.300z','M48 24.500l16.200 8.300v20L48 72.500 31.800 52.800v-20z'],
    ['M48 17l9 6 17-1-2 30c-1 14-11 22-24 33-13-11-23-19-24-33l-2-30 17 1z','M48 23l7.500 4.700 13-.6-1.600 24.500c-.8 11-8.900 17.400-18.900 26.200-10-8.800-18.100-15.200-18.900-26.200l-1.600-24.500 13 .6z','M48 27.300l6.500 3.900 10-.4-1.300 20.600c-.7 9-7 14.200-15.200 21.600-8.200-7.400-14.500-12.600-15.200-21.600l-1.300-20.600 10 .4z']];
  const shp=[0,0,1,1,2,2,3,3,3],WG=[[],[],[[.25,20,8]],[[.05,20,8],[.5,25,9]],[[-.05,20,8],[.38,26,9],[.8,23,8]],[[-.1,22,8],[.28,29,9],[.68,31,9]],[[-.2,21,8],[.14,29,9],[.48,34,10],[.84,33,9]],[[-.3,21,8],[.02,30,9],[.34,36,10],[.66,38,10],[.98,35,9]],[[-.42,20,8],[-.1,27,9],[.2,33,10],[.5,37,11],[.8,38,10],[1.080,34,9]]];
  const crown=(i,t)=>{const h=i-5,pts=i===6?[[33,23],[31,10],[40,15],[48,5],[56,15],[65,10],[63,23]]:i===7?[[31,23],[27,8],[37,13],[41,4],[48,1],[55,4],[59,13],[69,8],[65,23]]:[[30,23],[24,6],[35,12],[39,2],[48,9],[48,-3],[48,9],[57,2],[61,12],[72,6],[66,23]];
    const c=i===7?[[31,23],[27,8],[37,14],[42,3],[48,12],[54,3],[59,14],[69,8],[65,23]]:i===8?[[30,23],[23,7],[35,14],[39,2],[45,11],[48,-1],[51,11],[57,2],[61,14],[73,7],[66,23]]:pts,tips=c.filter((p,j)=>j%2===1);
    return`<path d="${P(c)}" fill="url(#m${i})" stroke="${t.m[4]}" stroke-width="1.200" stroke-linejoin="round"/><path d="M${c[0][0]+1} 18.500h${c.at(-1)[0]-c[0][0]-2}l-.6 4.500h-${c.at(-1)[0]-c[0][0]-3}z" fill="${t.m[3]}"/>${[-1,0,1].map(k=>`<path d="M${48+k*(8+h)} 18.200l2.300 2.500-2.300 2.500-2.300-2.500z" fill="${i===8?(k?'#7fbcff':'#ff6b6b'):'#fff'}"/>`).join('')}${tips.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="${i===8?2.200:1.700}" fill="${t.m[0]}" stroke="${t.m[3]}" stroke-width=".7"/>`).join('')}`};
  return TIER.map((_,i)=>{const t=TONE[i],w=t.w||t.m,s=SH[shp[i]];
    const defs=lin('m'+i,[t.m[0],t.m[1],t.m[2],t.m[1],t.m[3]],0,0,1,1)+lin('r'+i,[t.m[4],t.m[3],t.m[1]],0,0,1,1)+lin(`w${i}a`,[w[0],w[1],w[2]],0,0,1,.6)+lin(`w${i}b`,[w[2],w[3]],0,0,1,1)+`<radialGradient id="g${i}" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="${t.g[0]}"/><stop offset=".55" stop-color="${t.g[1]}"/><stop offset="1" stop-color="${t.g[2]}"/></radialGradient>`+(i>5?`<radialGradient id="h${i}"><stop offset="0" stop-color="${t.g[0]}" stop-opacity=".75"/><stop offset="1" stop-color="${t.g[0]}" stop-opacity="0"/></radialGradient>`:'')+`<clipPath id="c${i}"><path d="${s[2]}"/></clipPath>`;
    const wing=WG[i].slice().reverse().map(([a,L,W])=>blade(30,i<4?54:56,a,L,W,i,w[4])).join('');
    const halo=i>5?`<circle cx="48" cy="46" r="47" fill="url(#h${i})"/>`:'';
    const facet=`<g clip-path="url(#c${i})">${i>=4?`<path d="M48 20 24 34l24 14 24-14z" fill="#fff" opacity=".16"/><path d="M48 48v40L20 52V34z" fill="#fff" opacity=".07"/>`:'<path d="M48 10H10v80h38z" fill="#fff" opacity=".07"/>'}<path d="M48 48l30-16v60H48z" fill="#000" opacity=".2"/><path d="M20 12h56v18C62 41 40 43 24 38z" fill="#fff" opacity=".13"/></g>`;
    const pin=`<path d="M48 31.500c3.700 0 5.300 3 4.800 6.200-.5 3-1.900 4.600-1.500 7.600.6 4.600 4.500 6.300 4.500 12.600 0 3.300-1 6-2.300 8h-11c-1.300-2-2.300-4.700-2.300-8 0-6.300 3.900-8 4.500-12.600.4-3-1-4.600-1.500-7.600-.5-3.200 1.100-6.200 4.800-6.200z"`;
    const mark=`${pin} transform="translate(1.200 1.600)" fill="#000" opacity=".35"/>${pin} fill="#fff"/><path d="M50.500 32.200c2.300.9 2.700 3.300 2.300 5.500-.5 3-1.900 4.600-1.500 7.600.6 4.600 4.500 6.300 4.500 12.600 0 3.300-1 6-2.300 8h-4.700c1.800-4 2.300-8.500.7-13-1.300-3.700-2.300-6.300-.8-9.700 1.300-3 2.400-7 1.800-11z" fill="${t.m[2]}" opacity=".45"/><path d="M45 41.300h6l-.4 2.600h-5.200z" fill="${i===8?'#e5484d':t.m[2]}"/>`;
    const top=i===0?[[31,29],[65,29],[33,50],[63,50]].map(p=>`<circle cx="${p[0]-(p[0]<48?2.300:-2.300)}" cy="${p[1]-1.500}" r="1.500" fill="${t.m[0]}" stroke="${t.m[4]}" stroke-width=".6"/>`).join('')+`<path d="M66 24l-4 8 3 2-4 7" fill="none" stroke="${t.m[4]}" stroke-width="1.300"/>`
      :i===1?`<path d="M34 19h28l4 5-3 5H33l-3-5z" fill="url(#m1)" stroke="${t.m[4]}"/><path d="M48 20.500l3.500 3.500-3.500 3.500-3.500-3.500z" fill="${t.g[2]}"/>`
      :i===2?`<path d="M48 8l7 8 9 3-6 7H38l-6-7 9-3z" fill="url(#m2)" stroke="${t.m[4]}"/><path d="M48 14l4 5-4 5-4-5z" fill="${t.g[1]}"/>`
      :i===3?`<path d="M48 4l4.300 8.700 9.600 1.400-7 6.800 1.700 9.600L48 26l-8.600 4.500 1.700-9.600-7-6.800 9.600-1.400z" fill="url(#m3)" stroke="${t.m[4]}"/><path d="M48 4v22l-8.600 4.500 1.700-9.600-7-6.800 9.600-1.400z" fill="#fff" opacity=".28"/>`
      :i<6?`${i===5?`<path d="M35 23l-5-11 9 6zM61 23l5-11-9 6z" fill="url(#w5a)" stroke="${t.m[4]}" stroke-width=".8"/>`:''}<path d="M48 3l9 10-9 14-9-14z" fill="url(#g${i})" stroke="${t.m[0]}" stroke-width="1.600"/><path d="M48 3v24l-9-14z" fill="#fff" opacity=".35"/><path d="M48 3l9 10H39z" fill="#fff" opacity=".3"/>`:crown(i,t);
    const foot=i<3?'':`<path d="M48 ${i<4?76:78}l${i>5?6:5} 6-${i>5?6:5} ${i>5?9:7}-${i>5?6:5}-${i>5?9:7}z" fill="${i===8?'#7fbcff':t.m[1]}" stroke="${t.m[4]}" stroke-width="1"/><path d="M48 ${i<4?76:78}v${i>5?15:13}l-${i>5?6:5}-${i>5?9:7}z" fill="#fff" opacity=".35"/>`;
    return`<defs>${defs}</defs><symbol id="bd${i}" viewBox="0 -2 96 98" overflow="visible">${halo}${wing}${mir(wing)}<path d="${s[0]}" fill="url(#m${i})" stroke="${t.m[4]}" stroke-width="1.600" stroke-linejoin="round"/><path d="${s[1]}" fill="url(#r${i})"/><path d="${s[2]}" fill="url(#g${i})"/>${facet}${mark}${top}${foot}</symbol>`}).join('')};
const badgeSvg=(i,d)=>`<svg class="bd" viewBox="0 -2 96 98" aria-hidden="true"><use href="#bd${i}"/>${d?`<path d="M60 60h26v17c0 8-6 12-13 16-7-4-13-8-13-16z" fill="#0c0d10" stroke="${TONE[i].m[1]}" stroke-width="2.500" stroke-linejoin="round"/><text x="73" y="83.500" text-anchor="middle" font-size="23" font-weight="800" style="fill:${TONE[i].m[0]}">${d}</text>`:''}</svg>`;
const badgeArt=()=>`<svg width="0" height="0" style="position:absolute" aria-hidden="true">${badgeDefs()}</svg>`;
if(typeof module!=='undefined')module.exports={TIER,STEP,tierName,badgeSvg,badgeArt};
