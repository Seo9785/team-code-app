/* 진짜 저장소 연결. 화면 코드가 쓰는 on/set/update/del 모양을 그대로 지킨다 */
const remote=({url,key,lib,api=url+'/rest/v1'})=>{
  const sb=lib.createClient(url,key,{auth:{storageKey:'teamcode-login'}});
  const KO={no_ball:'도감에서 빠진 공이에요. 도감을 다시 열어 주세요.',balls_full:'도감이 가득 찼어요.',ledger_auto:'저절로 적힌 줄은 고칠 수 없어요. 입금 확인을 바꾸거나 줄을 지워 주세요.',play_full:'한 일정에 게임은 30개까지 만들 수 있어요.',play_closed:'이미 마감했거나 끝난 게임이에요.',hand_full:'카드는 일곱 장까지 모아요.',wait_card:'방금 카드를 받았어요. 다음 공을 던진 뒤에 눌러 주세요.',late_guess:'이미 점수가 적힌 게임이라 맞힐 수 없어요.',log_full:'프레임 기록은 1,000게임까지 남길 수 있어요. 옛 기록을 지워 주세요.',note_full:'라인 노트는 200개까지 올릴 수 있어요. 옛 노트를 지워 주세요.',idea_full:'아직 확인하지 않은 의견이 20개예요. 운영진이 확인하면 더 보낼 수 있어요.',say_full:'한 일정에 한마디는 100개까지 남길 수 있어요.',closed:'이미 지난 일정이라 바꿀 수 없어요.',go_full:'나갈 대회는 60개까지 표시할 수 있어요.',gear_full:'공은 50개까지예요. 안 쓰는 공을 지워 주세요.',surf_full:'표면 관리는 공마다 200개까지 적을 수 있어요. 옛 기록을 지워 주세요.',ledger_full:'장부는 3,000줄까지 적을 수 있어요. 옛 줄을 지워 주세요.',one_card:'한 프레임에는 팀마다 카드 한 장만 쓸 수 있어요.',last_op:'운영진은 한 명 이상 있어야 해요.',not_member:'운영진 승인이 끝나야 쓸 수 있어요.',forbidden:'운영진만 할 수 있어요.',side_closed:'참가가 마감됐어요. 만든 사람에게 말해 주세요.',side_paid:'이미 참여가 끝났어요. 빠지려면 운영진에게 말해 주세요.',not_player:'점수판에 있는 사람만 참가할 수 있어요.',bad:'지금은 바꿀 수 없어요. 화면을 새로 열고 다시 해 주세요.',members_n_key:'같은 이름의 회원이 있어요. 구분되게 적어 주세요.',
    pin:'비밀번호는 생년월일이나 111111, 123456처럼 맞히기 쉬운 숫자로 만들 수 없어요.',input:'이름과 숫자 6자리를 확인해 주세요.',wrong:'이름이나 비밀번호가 맞지 않아요.',many:'지금 가입하는 사람이 많아요. 15분 뒤에 다시 해 주세요.',full:'오늘은 가입한 사람이 너무 많아요. 내일 다시 해 주세요.',taken:'이미 가입한 이름이에요. 본인이면 로그인하고, 비밀번호를 잊었으면 운영진에게 말해 주세요. 이름만 같은 분은 이름 뒤에 글자를 하나 붙여 주세요.',slow:'여러 번 틀렸어요. 15분 뒤에 다시 해 주세요.',phone:'핸드폰 번호를 01012345678처럼 적어 주세요.',birth:'생년월일을 확인해 주세요.',invite:'초대 링크의 기한이 지났거나 맞지 않아요. 운영진에게 새 초대 링크를 받아 주세요.',guest_link:'초대 링크가 끝났거나 바뀌었어요. 새 링크를 받아 주세요.',guest_name:'같은 이름의 게스트가 있어요. 이름 뒤에 숫자를 붙여 주세요.',guest_input:'이름과 에버를 확인해 주세요.',guest_full:'게스트가 너무 많아요. 운영진에게 말해 주세요.',guest_gone:'초대가 끝났어요. 새 링크를 받아 주세요.',server:'잠시 연결이 안 돼요. 조금 뒤에 다시 해 주세요.'};
  const fail=m=>{const k=Object.keys(KO).find(k=>m===k||k==='members_n_key'&&String(m).includes(k)),e=new Error(m||'network');if(k){e.ko=KO[k];e.final=true}else if(/permission denied|row-level security/.test(m||'')){e.ko=KO.forbidden;e.final=true}return e};
  const go=async(q,n)=>{const r=await q;if(r.error)throw fail(r.error.message);if(n&&!r.data?.length)throw fail('forbidden');return r.data};
  const rpc=(f,a)=>go(sb.rpc(f,a)),nul=v=>v===''||v===undefined?null:v,cb={};
  const D={members:{},info:{},wait:{},events:{},bills:{},club:{},meets:[],mgo:null,plays:null,log:null,lane:null,gear:null,bag:null,ledger:null};let me=null,chan,decks={};
  const by=(a,f)=>Object.fromEntries(a.map(x=>[x.id,f(x)])),tell=(...k)=>k.forEach(c=>cb[c]?.(D[c]));
  // 한 번에 1,000줄까지만 오니 나눠 받는다
  const rows=async f=>{const o=[];for(let i=0;;i+=1000){const a=await go(f(i,i+999));o.push(...a);if(a.length<1000)return o}};
  const uses=async m=>{const o={};for(const x of await rows((a,b)=>sb.from('game_balls').select('event_id,g,gear_id').eq('member_id',m).order('event_id').order('g').range(a,b)))(o[x.event_id]??={})['g'+x.g]=x.gear_id;return o};
  const load={
    async members(){const[a,bd]=await Promise.all([go(sb.from('members').select('id,uid,n,a,w,h,op,status,tint,face,prior,joined,created_at')),rpc('bdays').catch(()=>[])]),f=m=>({...(bd?.includes(m.id)?{bd:1}:{}),n:m.n,a:m.a==null?'':+m.a,w:m.w,h:m.h==null?'':+m.h,op:m.op,on:!!m.uid,tint:m.tint||'',face:m.face||'',...(m.prior?{prior:m.prior}:{}),...(m.joined&&m.uid?{joined:m.joined,fresh:Math.abs(Date.parse(m.joined)-Date.parse(m.created_at))<6e4}:{})});
      D.members=by(a.filter(m=>m.status==='ok'),f);D.wait=by(a.filter(m=>m.status==='wait'),f);tell('members','wait')},
    async info(){D.info=by((await go(sb.from('member_info').select('*'))).map(x=>({...x,id:x.member_id})),x=>({phone:x.phone,birth:x.birth||'',...(x.quiet?{quiet:true}:{}),...(x.nomeet?{nomeet:true}:{})}));tell('info')},
    // 대회 일정. 표가 아직 없거나 못 읽으면 비워 두고, 화면은 앱에 적어 둔 일정을 쓴다
    async meets(){D.meets=await go(sb.from('meets').select('id,host,day,title,venues,pre_day,pre_time,open_day,open_time,close_day,close_time,live,note').order('day')).catch(()=>[]);tell('meets')},
    // 대회에 나가려는 회원. 대회마다 표시한 차례로 묶는다. 표가 아직 없거나 못 읽으면 null 로 두고, 화면은 이 기능을 숨긴다
    async mgo(){D.mgo=await go(sb.from('meet_go').select('meet_id,member_id').order('at',{ascending:false}).limit(1000)).then(a=>{const o={};for(const x of a.reverse())(o[x.meet_id]??=[]).push(x.member_id);return o}).catch(()=>null);tell('mgo')},
    // 같이하는 게임, 내 프레임 기록, 라인 노트. 표를 못 읽으면 null 로 두고 화면은 이 기능을 숨긴다
    async plays(){const t=x=>+new Date(x.at);D.plays=await Promise.all([go(sb.from('plays').select('id,event_id,kind,st,data,at').order('at',{ascending:false}).limit(300)),go(sb.from('play_own').select('play_id,v'))]).then(([a,o])=>{const w=Object.fromEntries(o.map(x=>[x.play_id,x.v]));return by(a,x=>({e:x.event_id,k:x.kind,st:x.st,d:x.data,at:t(x),...(x.id in w?{own:w[x.id]}:{})}))}).catch(()=>D.plays);tell('plays')},
    async log(){D.log=await go(sb.from('my_games').select('id,day,place,r,score,at').order('at',{ascending:false}).limit(1000)).then(a=>by(a,x=>({d:x.day,p:x.place,r:x.r,s:x.score,at:+new Date(x.at)}))).catch(()=>D.log);tell('log')},
    async lane(){D.lane=await go(sb.from('lane_notes').select('id,member_id,place,ball,stand,aim,body,day,at').order('at',{ascending:false}).limit(500)).then(a=>by(a,x=>({by:x.member_id,p:x.place,b:x.ball,s:x.stand,a:x.aim,t:x.body,d:x.day,at:+new Date(x.at)}))).catch(()=>D.lane);tell('lane')},
    // 내 공과 운영진 장부. 표를 못 읽으면 null 로 두고 화면은 이 기능을 숨긴다. 장부는 운영진에게만 줄이 온다
    async gear(){D.gear=await rows((a,b)=>sb.from('gear').select('*').order('at').order('id').range(a,b)).then(a=>by(a,x=>({by:x.member_id,...(x.ball?{b:x.ball}:{}),n:x.n,lb:x.lb,t:x.note||'',main:!!x.main,at:+new Date(x.at),...(x.off?{off:true}:{}),...(x.lay?{lay:x.lay.map(Number)}:{}),...(x.pic?{pic:x.pic}:{})}))).catch(()=>D.gear);tell('gear')},
    // 볼백: 내가 게임마다 쓴 공, 구매일, 표면 이력. 구매일과 표면 이력은 DB가 본인 것만 준다. 표를 못 읽으면 null 로 두고 화면은 쓴 공과 기록을 숨긴다
    async bag(){const th=await go(sb.from('my_throw').select('*')).then(a=>(x=>x?{left:x.lefty,nt:!!x.nothumb,...x.style&&{st:x.style},...Object.fromEntries([['x','px'],['y','py'],...['span','kmh','rpm','rot','tilt','yrs','lb'].map(k=>[k,k])].filter(k=>x[k[1]]!=null).map(k=>[k[0],+x[k[1]]]))}:null)(a[0])).catch(()=>D.bag?.thr||null);D.bag=await Promise.all([uses(me.id),go(sb.from('gear_own').select('gear_id,buy')),rows((a,b)=>sb.from('gear_surf').select('id,gear_id,day,kind,grit,at').order('id').range(a,b))]).then(([u,o,s])=>({thr:th,use:{[me.id]:u},buy:Object.fromEntries(o.map(x=>[x.gear_id,x.buy])),surf:by(s,x=>({g:x.gear_id,d:x.day,k:x.kind,r:x.grit,at:+new Date(x.at)}))})).catch(()=>D.bag);tell('bag')},
    async ledger(){D.ledger=await go(sb.from('ledger').select('id,day,io,t,amt,by,at,src,who').order('day',{ascending:false}).limit(3000)).then(a=>by(a,x=>({d:x.day,io:x.io,t:x.t,amt:+x.amt,by:x.by,at:+new Date(x.at),...(x.src?{src:x.src,who:x.who||{}}:{})}))).catch(()=>D.ledger);tell('ledger')},
    async events(){const[a,d]=await Promise.all([go(sb.from('events').select('id,data')),go(sb.from('decks').select('*').order('idx'))]);decks={};
      for(const c of d)((decks[c.event_id]??={})[c.team]??=[]).push({c:c.c,st:c.st,...(c.st?{g:c.g,fr:c.fr,to:c.target||''}:{}),i:c.idx});
      D.events=by(a,x=>{const e=x.data;if(!e.card)return e;const k=decks[x.id];return{...e,card:{...e.card,...(k?{deck:Array.from({length:e.teams||0},(_,t)=>k[t]||[])}:{deck:[]})}}});tell('events')},
    async bills(){const[a,p]=await Promise.all([go(sb.from('bills').select('*')),go(sb.from('bill_people').select('*'))]);
      D.bills=by(a,b=>({t:b.t,amt:b.amt,due:b.due||'',at:+new Date(b.created_at),p:Object.fromEntries(p.filter(x=>x.bill_id===b.id).map(x=>[x.member_id,x.st]))}));tell('bills')},
    async club(){D.club=by(await go(sb.from('club').select('*')),({bank,no,who,notice,th})=>({bank,no,who,notice,th}));tell('club')}};
  const seq={},T={};
  // 겹쳐 부르면 마지막 요청 뒤에 한 번만 더 읽는다
  const pull=k=>{const q=seq[k]??={};if(q.run)return q.next??=q.run.catch(()=>{}).then(()=>{q.next=null;return pull(k)});return q.run=load[k]().finally(()=>q.run=null)};
  const soon=k=>{clearTimeout(T[k]);T[k]=setTimeout(()=>pull(k).catch(()=>{}),150)},all=()=>Promise.all(Object.keys(load).map(pull));
  const done=async(k,r)=>{await pull(k).catch(()=>soon(k));return r};
  const mem=v=>({n:v.n,a:nul(v.a),w:!!v.w,h:nul(v.h),op:!!v.op});
  const side=async(e,s,v)=>{const act=(a,who=null,val=null)=>rpc('side_act',{e,s,act:a,who,val});if(v.off)return rpc('side_off',{e,s});if(!v.act)return rpc('side_add',{e,s,p:v});if('hc'in v)return rpc('side_hc',{e,s,h:v.hc});
    if(v.p){const[i,x]=Object.entries(v.p)[0];return act(!x?'leave':v.fee?'fee':'join',i)}if(v.win&&v.open==null){const[k,i]=Object.entries(v.win)[0];return act('win',i,k)}return act(v.open?'reopen':'start')};
  const ev={
    async deck(id,k){const was=D.events[id]?.card?.deck||[],same=k.deck.every((d,t)=>was[t]&&d.length===was[t].length&&d.every((c,i)=>c.c===was[t][i].c));
      if(!was.length||!same)return rpc('card_deal',{e:id});
      for(const[t,d]of k.deck.entries())for(const[i,c]of d.entries()){const o=was[t][i];if(c.st===o.st)continue;const n=o.i??i;
        if(c.st==='in')await rpc('card_use',{e:id,i:n,g:c.g,fr:c.fr,target:nul(c.to)});else if(c.st==='out')await rpc('card_show',{e:id,t,i:n});else await rpc('card_back',{e:id,i:n})}},
    async update(id,p){const{rsvp,sides,paid,card,pay,...o}=p;
      if(pay)for(const[i,v]of Object.entries(pay)){const w=D.events[id]?.pay?.[i];await(i!==me.id||v==='ok'||w==='ok'?rpc('event_save',{e:id,p:{pay:{[i]:v}}}):rpc('pay_sent',{e:id,v:v==='sent'}))}
      if(rsvp)await rpc('event_save',{e:id,p:{rsvp:Object.fromEntries(Object.entries(rsvp).filter(x=>x[1]==='yes'))},rep:['rsvp']}); // 참석자는 운영진이나 벙을 만든 사람이 통째로 바꿔 넣는다
      if(sides)for(const s in sides)await side(id,s,sides[s]);
      if(paid)for(const k in paid){const[a,b]=k.split('_');await rpc('paid_set',{e:id,a,b,amt:paid[k]})}
      if(card?.deck)await ev.deck(id,card);
      const x=D.events[id];if(o.players&&!D.members[me.id]?.op&&!(x?.kind==='벙'&&x.by===me.id)){await rpc('score_set',{e:id,s:Object.fromEntries(Object.entries(o.players).map(([i,p])=>[i,p.s||{}]))});delete o.players}
      if(o.ac&&!D.members[me.id]?.op&&!(x?.kind==='벙'&&x.by===me.id)){for(const[g,v]of Object.entries(o.ac[me.id]||{}))await rpc('cover_set',{e:id,g:+g.slice(1),v:!!v});delete o.ac}
      if(Object.keys(o).length)await rpc('event_save',{e:id,p:o})},
    async set(id,v){if(!D.events[id]){const{by,at,rsvp,...p}=v;return rpc('event_save',{e:id,p})}
      const{games,teams,hw,players,plan,rsvp}=v;await rpc('event_save',{e:id,p:{games,teams,hw,players,...(plan?{plan}:{}),...(rsvp?{rsvp}:{})},rep:['players',...(rsvp?['rsvp']:[]),...(v.card?[]:['card'])]})}};
  /* 사진: 파일 주소는 7일짜리로 받아 이 폰에 적어 두고, 6일이 지나면 새로 받는다 */
  const BK=sb.storage?.from('photos'),UK='tc-photo';let U={};try{U=JSON.parse(localStorage.getItem(UK)||'{}')}catch(e){}
  const keepU=()=>{const n=Date.now();U=Object.fromEntries(Object.entries(U).filter(x=>x[1][1]>n).slice(-3000));try{localStorage.setItem(UK,JSON.stringify(U))}catch(e){}};
  const fileUp=async(p,b)=>{for(let i=0;;i++){const r=await BK.upload(p,b,{contentType:'image/jpeg',cacheControl:'31536000'});if(!r.error||/exist|Duplicate/i.test(r.error.message))return;if(i>1)throw fail(r.error.message);await new Promise(y=>setTimeout(y,800*(i+1)))}};
  /* 볼도감: 한 번에 1,000줄까지만 오니 나눠 받는다. 사진은 회원만 보는 보관함(balls)에 있고, 주소는 다른 사진과 같은 방식으로 이 폰에 적어 둔다 */
  const GB=sb.storage?.from('gear'),gp=v=>me.id+'/'+v+'.jpg';
  const BB=sb.storage?.from('balls'),bk=p=>'balls/'+p,balls={async list(){const o=[];for(let i=0;;i+=1000){const a=await go(sb.from('balls').select('id,br,en,ko,al,cv,cover,core,sym,fin,yr,sp,src,url,pic,cpic,ord').order('id').range(i,i+999));o.push(...a);if(a.length<1000)return o}},
    peek:p=>U[bk(p)]?.[1]>Date.now()?U[bk(p)][0]:'',
    some:I=>go(sb.from('balls').select('id,br,en,ko,al,cv,cover,core,sym,fin,yr,sp,src,url,pic,cpic,ord').in('id',I)),
    async urls(L){const need=L.filter(p=>!balls.peek(p));for(let i=0;i<need.length;i+=100){const r=await BB.createSignedUrls(need.slice(i,i+100).map(p=>p+'.webp'),604800);if(r.error)throw fail(r.error.message);for(const x of r.data)if(x.signedUrl)U[bk(x.path.replace(/\.webp$/,''))]=[x.signedUrl,Date.now()+6*864e5]}if(need.length)keepU();return Object.fromEntries(L.map(p=>[p,balls.peek(p)]))},
    async put(p,b){const r=await BB.upload(p+'.webp',b,{contentType:b.type||'image/webp',cacheControl:'31536000'});if(r.error)throw fail(r.error.message)},
    save:(id,p)=>rpc('ball_save',{id,p}),del:id=>rpc('ball_del',{id})};
  const photo={peek:p=>U[p]?.[1]>Date.now()?U[p][0]:'',drop(p){delete U[p]},
    async urls(L){const need=L.filter(p=>!photo.peek(p));for(let i=0;i<need.length;i+=100){const r=await BK.createSignedUrls(need.slice(i,i+100),604800);if(r.error)throw fail(r.error.message);for(const x of r.data)if(x.signedUrl)U[x.path]=[x.signedUrl,Date.now()+6*864e5]}if(need.length)keepU();return Object.fromEntries(L.map(p=>[p,photo.peek(p)]))},
    async blob(p){const r=await BK.download(p);if(r.error)throw fail(r.error.message);return r.data},
    async face(m,b,s){const old=D.members[m]?.face,p=v=>[`face/${m}/${v}.jpg`,`face/${m}/${v}_s.jpg`];let v=null;if(b){v=crypto.randomUUID();const[x,y]=p(v);await Promise.all([fileUp(x,b),fileUp(y,s)])}
      await rpc('face_set',{v,...(m===me.id?{}:{who:m})});if(old)await BK.remove(p(old)).catch(()=>{});return done('members')}};
  const say={on(f){say.f=f},list:e=>go(sb.from('says').select('id,p:photo_id,by,t:body,at').eq('event_id',e).order('at')),
    async add(e,p,t){const r=await sb.from('says').insert({event_id:e,photo_id:p||null,by:me.id,...(t?{body:t}:{})});if(r.error&&!(r.error.code==='23505'&&!t))throw fail(r.error.message)},
    del:id=>go(sb.from('says').delete().eq('id',id).select('id'),1)};
  const store={
    on(c,f){cb[c]=f;f(D[c])},
    async set(c,id,v){
      if(c==='events')await ev.set(id,v);
      else if(c==='members')await(D.members[id]||D.wait[id]?go(sb.from('members').update(mem(v)).eq('id',id).select('id'),1):go(sb.from('members').insert(mem(v))));
      else if(c==='info'){await go(sb.from('member_info').upsert({member_id:id,phone:v.phone,birth:nul(v.birth),...(v.quiet===undefined?{}:{quiet:!!v.quiet})}));soon('members')} // 생일을 알릴지 바꾸면 오늘 생일 목록도 바뀐다
      else if(c==='club')await go(sb.from('club').update(v).eq('id','main').select('id'),1);
      else{const b=/^[0-9a-f-]{36}$/.test(id)?id:crypto.randomUUID(),r=await sb.from('bills').insert({id:b,t:v.t,amt:v.amt,due:nul(v.due)}),had=r.error?.code==='23505';if(r.error&&!had)throw fail(r.error.message);// 같은 번호가 이미 있으면 답을 못 받아 다시 누른 저장이다
        try{await go(sb.from('bill_people').upsert(Object.keys(v.p).map(m=>({bill_id:b,member_id:m})),{onConflict:'bill_id,member_id',ignoreDuplicates:true}))}catch(e){if(!had)await sb.from('bills').delete().eq('id',b);throw e}}
      return done(c)},
    async update(c,id,v){
      if(c==='events')await ev.update(id,v);
      else if(c==='members')await(Object.keys(v).join()==='a'&&id===me.id?rpc('avg_set',{v:nul(v.a)}):go(sb.from('members').update(v).eq('id',id).select('id'),1));
      else if(c==='bills')for(const m in v.p){const n=v.p[m],o=D.bills[id]?.p[m];
        if(n==='ok'||o==='ok')await go(sb.from('bill_people').update({st:n}).eq('bill_id',id).eq('member_id',m).select('st'),1);else await rpc('bill_sent',{b:id,v:n==='sent'})}
      if(D.ledger&&(c==='bills'||c==='events'&&v.pay))pull('ledger').catch(()=>{}); // 입금 확인을 바꾸면 DB가 장부를 고친다 (db/028)
      return done(c)},
    async del(c,id){if(c==='events')await rpc('event_del',{e:id});else await go(sb.from(c).delete().eq('id',id).select('id'),1);return done(c)},
    approve:async id=>{await go(sb.from('members').update({status:'ok',prior:null}).eq('id',id).select('id'),1);return done('members')},
    // 명단에 있던 사람이면 이번 신청(로그인)만 지우고 기록은 남긴다
    deny:async id=>{const p=D.wait[id]?.prior;await call({do:'reset',id});await go(p?sb.from('members').update({status:'ok',prior:null}).eq('id',id).select('id'):sb.from('members').delete().eq('id',id).select('id'),1);return done('members')},
    /* 내보내기: 로그인을 지운다. 가입하면서 생긴 이름이면 이름도 지우고, 명단에 있던 이름이면 기록과 함께 남긴다 */
    kick:async id=>{const m=D.members[id];await call({do:'reset',id});if(m?.fresh)await go(sb.from('members').delete().eq('id',id).select('id'),1);return done('members')},
    ever:async(e,v)=>{await rpc('event_ever',{e,v});return done('events')},link:(e,fresh)=>rpc('guest_link',{e,fresh:!!fresh}),invite:fresh=>call({do:'invlink',fresh:!!fresh}),unguest:async(e,g)=>{await rpc('guest_del',{e,g});return done('events')},
    /* 벙은 회원이 스스로 참석을 누른다. 정기전은 서버가 받지 않는다 */
    rsvp:async(e,v)=>{await rpc('rsvp',{e,v:v?'yes':''});return done('events')},
    mute:async v=>{await rpc('meet_mute',{off:!!v});return done('info')},mgo:async(id,v,t)=>{await rpc('meet_go_set',{mid:id,yes:!!v,...(v&&t?{title:String(t).slice(0,80)}:{})});return done('mgo')},
    gear:{add:async(id,x)=>{await rpc('gear_save',{id,n:x.n,lb:x.lb||null,note:x.t||'',main:!!x.main});return done('gear')},from:async(id,ball,lb,main)=>{await rpc('gear_from',{id,ball,lb,main:!!main});return done('gear')},del:async id=>{const p=D.gear?.[id]?.pic;await go(sb.from('gear').delete().eq('id',id).select('id'),1);if(p)await GB.remove([gp(p)]).catch(()=>{});done('bag');return done('gear')},
      edit:async(id,p)=>{await rpc('gear_edit',{id,p});if('buy'in p)await done('bag');return done('gear')},surf:async(id,gear,x)=>{await rpc('gear_surf_add',{id,gear,day:x.d,kind:x.k,grit:x.r||null});return done('bag')},unsurf:async id=>{await go(sb.from('gear_surf').delete().eq('id',id).select('id'),1);return done('bag')},
      throw:async p=>{await rpc('my_throw_save',{p});return done('bag')},use:async(e,b)=>{await rpc('game_ball_set',{e,b});return done('bag')},uses,
      /* 내 공 사진: 보관함 gear 의 <회원>/<번호>.jpg. 새로 올린 뒤에 옛 파일을 지운다 */
      peek:p=>U['gear/'+p]?.[1]>Date.now()?U['gear/'+p][0]:'',drop(p){delete U['gear/'+p]},
      async urls(L){const need=L.filter(p=>!store.gear.peek(p));if(need.length){const r=await GB.createSignedUrls(need.map(p=>p+'.jpg'),604800);if(r.error)throw fail(r.error.message);for(const x of r.data)if(x.signedUrl)U['gear/'+x.path.replace(/\.jpg$/,'')]=[x.signedUrl,Date.now()+6*864e5];keepU()}return Object.fromEntries(L.map(p=>[p,store.gear.peek(p)]))},
      async photo(id,b,old){let v=null;if(b){v=crypto.randomUUID();const r=await GB.upload(gp(v),b,{contentType:'image/jpeg',cacheControl:'31536000'});if(r.error)throw fail(r.error.message)}try{await rpc('gear_edit',{id,p:{pic:v}})}catch(e){if(v)GB.remove([gp(v)]).catch(()=>{});throw e}if(old)await GB.remove([gp(old)]).catch(()=>{});return done('gear')}},
    balls,
    ledger:{add:async(id,x)=>{await rpc('ledger_save',{id,day:x.d,io:x.io,t:x.t,amt:x.amt});return done('ledger')},del:async id=>{await go(sb.from('ledger').delete().eq('id',id).select('id'),1);return done('ledger')}},
    play:{add:async(e,id,kind,o)=>{await rpc('play_new',{e,id,kind,o});return done('plays')},act:async(id,act,who,v)=>{await rpc('play_act',{id,act,who,v});return done('plays')}},
    log:{add:async(id,g)=>{await rpc('my_game_save',{id,day:g.d,place:g.p,r:g.r,score:g.s});return done('log')},del:async id=>{await go(sb.from('my_games').delete().eq('id',id).select('id'),1);return done('log')}},
    lane:{add:async(id,x)=>{await rpc('lane_save',{id,place:x.p,ball:x.b,stand:x.s,aim:x.a,body:x.t});return done('lane')},del:async id=>{await go(sb.from('lane_notes').delete().eq('id',id).select('id'),1);return done('lane')}},
    push:{key:()=>rpc('push_key'),api:{url,key},save:async(s,old=null)=>{const k=s.toJSON(),b={ep:k.endpoint,k:k.keys.p256dh,a:k.keys.auth},r=await sb.rpc('push_save',{...b,old});if(r.error?.code==='PGRST202'){/* DB 029 를 넣기 전 */await rpc('push_save',b);if(old&&old!==b.ep)await rpc('push_off',{ep:old});return}if(r.error)throw fail(r.error.message);return r.data},off:ep=>rpc('push_off',{ep})},
    photo,say,ideas:{list:()=>go(sb.from('ideas').select('id,by,t:body,done,at').order('at',{ascending:false}).limit(200)),add:t=>go(sb.from('ideas').insert({by:me.id,body:t})),
      done:(id,v)=>go(sb.from('ideas').update({done:v}).eq('id',id).select('id'),1),del:id=>go(sb.from('ideas').delete().eq('id',id).select('id'),1)},refresh:all};
  // 게스트: 로그인 없이 초대받은 일정 하나만 읽는다. 실시간 대신 잠깐씩 다시 읽는다
  async function guest(k,onGone){let last='',v;const G={members:{},info:{},wait:{},events:{},bills:{},club:{}},cb={};
    const read=async()=>{v=await rpc('guest_view',{k});const s=JSON.stringify(v);if(s===last)return;last=s;const me=v.data.guests?.[v.me]||v.data.players?.[v.me]||{};
      G.members={...Object.fromEntries(Object.entries(v.names).map(([i,n])=>[i,{n,a:v.avg[i]||'',tint:v.tint.includes(n)?'purple':''}])),[v.me]:{n:me.n||'게스트',a:me.a||'',w:!!me.w,h:'',op:false,guest:true}};G.events={[v.id]:v.data.card?{...v.data,card:{...v.data.card,deck:[]}}:v.data};for(const c of['members','events'])cb[c]?.(G[c])};
    await read();const again=()=>read().catch(e=>{if(e.message==='guest_gone')onGone()});setInterval(()=>{if(!document.hidden)again()},10000);
    return{me:v.me,id:v.id,on(c,f){cb[c]=f;f(G[c]||{})},refresh:again,leave:()=>rpc('guest_leave',{k}),
      async update(c,id,p){for(const s in p.sides||{}){const[i,x]=Object.entries(p.sides[s].p||{})[0]||[];if(i!==v.me)throw fail('forbidden');await rpc('guest_side',{k,s,act:x?'join':'leave'})}await read()},async set(){throw fail('forbidden')},async del(){throw fail('forbidden')}}}
  const call=async b=>{let r,j;try{r=await fetch(url+'/functions/v1/club-login',{method:'POST',headers:{'content-type':'application/json',apikey:key,...(b.do==='reset'||b.do==='invlink'?{authorization:'Bearer '+(await sb.auth.getSession()).data.session?.access_token}:{})},body:JSON.stringify(b)});j=await r.json()}catch(e){throw fail('server')}if(j.error)throw fail(j.error);return j};
  const enter=async b=>{const s=await call(b),r=await sb.auth.setSession(s);if(r.error)throw fail('server');return who()};
  async function who(){const s=(await sb.auth.getSession()).data.session;if(!s)return me=null;
    const a=await go(sb.from('members').select('id,n,op,status').eq('uid',s.user.id));me=a[0]||null;if(!me)await sb.auth.signOut({scope:'local'});return me}
  async function open(){await all();chan?.unsubscribe();
    const map={members:'members',member_info:'info',events:'events',decks:'events',bills:'bills',bill_people:'bills',club:'club',meets:'meets',meet_go:'mgo',plays:'plays',lane_notes:'lane',gear:'gear',ledger:'ledger'};
    chan=sb.channel('club');for(const t in map)chan.on('postgres_changes',{event:'*',schema:'public',table:t},()=>{soon(map[t]);if(t==='member_info')soon('members')});chan.on('postgres_changes',{event:'*',schema:'public',table:'says'},x=>say.f?.(x.new?.event_id));
    let up=0;chan.subscribe(s=>{if(s==='SUBSCRIBED'){if(up++)all().catch(()=>{})}});return store}
  return{store,who,open,sb,login:(name,pin)=>enter({do:'login',name,pin}),join:(name,pin,o={})=>enter({do:'join',name,pin,...o}),invite:inv=>call({do:'invite',inv}).then(j=>!!j.ok),peek:tok=>rpc('guest_peek',{tok}),gjoin:(tok,n,a,w)=>rpc('guest_join',{tok,n,a:nul(a),w}),guest,reset:id=>call({do:'reset',id}).then(()=>done('members')),async logout(){chan?.unsubscribe();me=null;try{localStorage.removeItem(UK)}catch(e){}await sb.auth.signOut({scope:'local'})}};
};
if(typeof module!=='undefined')module.exports=remote;
