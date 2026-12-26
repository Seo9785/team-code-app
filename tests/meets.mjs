// 주최 측 홈페이지에서 읽은 것을 일정표에 맞추는 부분 점검. 사용: node --no-warnings --experimental-strip-types tests/meets.mjs [퍼펙트코리아 목록.html]
import{at,jinRows,brRows,pkParse,pkRows}from'../functions/meets/parse.ts';import fs from'node:fs';
let bad=0;const ok=(n,v,g)=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(g))},eq=(n,a,b)=>ok(n,JSON.stringify(a)===JSON.stringify(b),a);
const M=[{id:'j2027-01-24',host:'j',day:'2027-01-24',title:'제84회 고객감사 페스티벌'},{id:'j2027-04-27',host:'j',day:'2027-04-27',title:'제5회 시니어 아마추어 챔피언십'},
  {id:'b2027-02-21',host:'b',day:'2027-02-21',title:'제24회 브런스윅 챌린지컵 1차 지역예선'},{id:'b2027-04-18',host:'b',day:'2027-04-18',title:'제24회 브런스윅 챌린지컵 2차 지역예선'},
  {id:'p2027-02-14',host:'p',day:'2027-02-14',title:'퍼펙트코리아 투어 1차'},{id:'p2027-04-11',host:'p',day:'2027-04-11',title:'퍼펙트코리아 투어 2차'},{id:'p2027-04-25',host:'p',day:'2027-04-25',title:'레드클래식·골드클래식'},
  {id:'p2027-07-04',host:'p',day:'2027-07-04',title:'에보나이트·트랙컵'},{id:'p2027-11-07',host:'p',day:'2027-11-07',title:'레드클래식·골드클래식'},{id:'p2027-12-12',host:'p',day:'2027-12-12',title:'2027 챔피언십'}];
eq('시각 읽기',[at('2027-01-12 13:00'),at('2027-01-12 13:00:00'),at('2026-11-16 00:00:00'),at(' ~ '),at(null)],[['2027-01-12','13:00'],['2027-01-12','13:00'],['2026-11-16',null],null,null]);
// 진승: 홈페이지의 대회 목록이 주는 모양 그대로
const J=[{ct_id:1275,ct_title:'제84회 진승인터내셔널 고객감사 페스티벌',ct_start_date:'2027-01-24',ct_app_start_time:'2027-01-12 13:00',ct_app_end_time:'2027-01-12 17:00'},
  {ct_id:1276,ct_title:'[테스트] 접수 시험',ct_start_date:'2027-04-27',ct_app_start_time:'2027-04-01 10:00',ct_app_end_time:'2027-04-01 11:00'},
  {ct_id:1277,ct_title:'2027 스톰컵 프로암 이벤트',ct_start_date:'2027-03-06',ct_app_start_time:'2027-02-20 14:00',ct_app_end_time:'2027-02-23 14:00'}];
eq('진승: 날짜가 같은 대회만, 시험 글과 일정표에 없는 대회는 버림',jinRows(M,J,'2027-01-10 09:00'),[{id:'j2027-01-24',open_day:'2027-01-12',open_time:'13:00',close_day:'2027-01-12',close_time:'17:00',live:false},{id:'j2027-04-27',live:false}]);
ok('진승: 접수 시간 안이면 접수 중',jinRows(M,J,'2027-01-12 13:00')[0].live&&jinRows(M,J,'2027-01-12 17:00')[0].live&&!jinRows(M,J,'2027-01-12 12:59')[0].live&&!jinRows(M,J,'2027-01-12 17:01')[0].live);
eq('진승: 같은 날 대회가 둘이면 이름이 비슷한 것',jinRows(M,[{ct_id:1280,ct_title:'고맙수다 이벤트',ct_start_date:'2027-04-27',ct_app_start_time:'2027-04-10 14:00'},{ct_id:1281,ct_title:'제5회 진승인터내셔널 시니어 아마추어 볼링 챔피언십',ct_start_date:'2027-04-27',ct_app_start_time:'2027-04-13 13:00',ct_app_end_time:'2027-04-13 17:00'}],'2027-04-01 09:00')[1],{id:'j2027-04-27',open_day:'2027-04-13',open_time:'13:00',close_day:'2027-04-13',close_time:'17:00',live:false});
eq('진승: 접수 시각이 없으면 건드리지 않음',jinRows(M,[{ct_id:1275,ct_title:'페스티벌',ct_start_date:'2027-01-24'}],'2027-01-10 09:00')[0],{id:'j2027-01-24',live:false});
// 브런스윅: 볼링장마다 한 줄
const B=[{contestId:240,contestName:'2027 제24회 브런스윅 챌린지컵 1차대회_수원 킹핀',contestDate:'2027-02-21',receiveStatus:'open',isReceiveOpen:true},{contestId:241,contestName:'…_영등포 정석',contestDate:'2027-02-21',isReceiveOpen:false},{contestId:239,contestName:'2026 연말결승',contestDate:'2026-12-12',isReceiveOpen:false}];
eq('브런스윅: 한 곳이라도 접수 중이면 접수 중',brRows(M,B),[{id:'b2027-02-21',live:true},{id:'b2027-04-18',live:false}]);
// 퍼펙트코리아: 접수 목록 표 (홈페이지의 줄 모양 그대로, 내용은 지어낸 예시)
const tr=(n,b,t,p,a,o)=>`<tr class="pointer" onclick="fnViewDetail(${n})">\n\t<td>\n\t\t${n}</td>\n\t<td class="text-left">\n\t\t<span class="badge sm gray radius">${b}</span>\n\t\t\t<span style="vertical-align:middle">${t}</span>\n\t</td>\n\t<td>${p}</td>\n\t<td>${a}</td>\n\t<td>${o}</td>\n</tr>`;
const H=`<table><thead><tr><th class="">번호</th><th scope="col">대회명</th><th class="">대회장소</th><th class="">선접수일정</th><th class="">접수일정</th></tr></thead><tbody>${[
  tr(160,'접수중','2027 퍼펙트코리아 투어 2월 용인','용인 엑스핀볼링장','2027-01-11 12:00:00 ~ 2027-01-22 14:00:00','2027-01-26 12:00:00 ~ 2027-02-01 14:00:00'),
  tr(159,'접수중','2027 퍼펙트코리아 투어 2월 화성','화성 마인드 볼링센터','2027-01-11 12:00:00 ~ 2027-01-22 14:00:00','2027-01-25 12:00:00 ~ 2027-02-01 14:00:00'),
  tr(158,'접수마감','제4회 퍼펙트코리아 레드 클래식','수원 킹핀볼링장',' ~ ','2027-04-12 13:00:00 ~ 2027-04-16 15:00:00'),
  tr(157,'접수마감','2027 퍼펙트코리아 투어 4월 동탄','동탄 빅볼볼링장','2027-03-15 12:00:00 ~ 2027-03-26 14:00:00','2027-03-29 12:00:00 ~ 2027-04-05 14:00:00'),
  tr(156,'접수마감','2027 퍼펙트코리아 투어 챔피언십','동탄 빅볼볼링장','2027-11-15 00:00:00 ~ 2027-11-15 00:00:00','2027-11-15 00:00:00 ~ 2027-11-15 00:00:00'),
  tr(155,'접수마감','제2회 퍼펙트코리아 주니어 투어','동탄 청학볼링장',' ~ ','2027-06-24 12:00:00 ~ 2027-06-30 14:00:00'),
  tr(154,'접수마감','아듀 2026 퍼펙트코리아 투어','동탄 빅볼볼링장','2026-11-30 12:00:00 ~ 2026-12-09 14:00:00','2026-12-10 12:00:00 ~ 2026-12-11 13:00:00')].join('')}</tbody></table>`;
const P=pkParse(H);eq('퍼펙트: 표에서 줄 꺼내기',[P.length,P[0],P[2].pre],[7,{badge:'접수중',title:'2027 퍼펙트코리아 투어 2월 용인',place:'용인 엑스핀볼링장',pre:'2027-01-11 12:00:00 ~ 2027-01-22 14:00:00',open:'2027-01-26 12:00:00 ~ 2027-02-01 14:00:00'},'~']);
const R=Object.fromEntries(pkRows(M,P,'2027-01-20 10:00').map(r=>[r.id,r]));
eq('퍼펙트: 투어는 달과 날짜가 맞는 줄을 묶음',R['p2027-02-14'],{id:'p2027-02-14',pre_day:'2027-01-11',pre_time:'12:00',open_day:'2027-01-25',open_time:'12:00',close_day:'2027-02-01',close_time:'14:00',live:true,note:'볼링장마다 접수 시작이 달라요: 화성 마인드 1월 25일 12:00, 용인 엑스핀 1월 26일 12:00'});
eq('퍼펙트: 한 곳뿐이면 덧붙임 없음',R['p2027-04-11'],{id:'p2027-04-11',pre_day:'2027-03-15',pre_time:'12:00',open_day:'2027-03-29',open_time:'12:00',close_day:'2027-04-05',close_time:'14:00',live:false,note:''});
eq('퍼펙트: 클래식은 가까운 대회에만',[R['p2027-04-25'],R['p2027-11-07']],[{id:'p2027-04-25',open_day:'2027-04-12',open_time:'13:00',close_day:'2027-04-16',close_time:'15:00',live:false,note:''},{id:'p2027-11-07',live:false}]);
eq('퍼펙트: 자정으로 적힌 접수는 날짜만, 선접수와 같으면 한 번',R['p2027-12-12'],{id:'p2027-12-12',open_day:'2027-11-15',open_time:null,close_day:'2027-11-15',close_time:null,live:false,note:''});
eq('퍼펙트: 주니어, 아듀, 맞는 줄이 없는 대회는 건드리지 않음',R['p2027-07-04'],{id:'p2027-07-04',live:false});
ok('퍼펙트: 접수 기간이 지나면 접수 중이 아님',!pkRows(M,P.map(x=>({...x,badge:'접수마감'})),'2027-02-01 14:01')[0].live&&pkRows(M,P.map(x=>({...x,badge:''})),'2027-02-01 14:00')[0].live);
if(process.argv[2]){const L=pkParse(fs.readFileSync(process.argv[2],'utf8'));ok('받아 둔 진짜 목록에서 줄을 읽음',L.length>=10&&L.every(x=>x.title&&x.place&&/~/.test(x.open)),L.slice(0,2));console.log('   ',L.length,'줄,',JSON.stringify(L[0]));
  const m=[{id:'x',host:'p',day:'2026-10-11',title:'퍼펙트코리아 투어 5차'},{id:'y',host:'p',day:'2026-12-13',title:'2026 챔피언십'}];console.log('   ',JSON.stringify(pkRows(m,L,'2026-12-26 10:00')))}
console.log('failures',bad);process.exit(bad?1:0);
