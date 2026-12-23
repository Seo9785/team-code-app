import json,sys,os,urllib.request,urllib.error
U='https://qowqslcjtbfknkhqmjzb.supabase.co';K='sb_publishable_k53MqR4F6-N_TBHp1YCGmQ_yBl9FGCG'
CODE,OWNER=os.environ['CC'],os.environ['OC'];bad=0
def r(m,p,b=None,t=None,h={}):
    q=urllib.request.Request(U+p,method=m,data=None if b is None else json.dumps(b).encode(),headers={'apikey':K,'content-type':'application/json','Prefer':'return=representation',**({'Authorization':'Bearer '+t} if t else {}),**h})
    try:
        with urllib.request.urlopen(q,timeout=30) as x: s=x.status;d=x.read()
    except urllib.error.HTTPError as e: s=e.code;d=e.read()
    try:d=json.loads(d)
    except Exception:d=d.decode()
    return s,d
fn=lambda b,t=None:r('POST','/functions/v1/club-login',b,t)
rpc=lambda f,b,t:r('POST','/rest/v1/rpc/'+f,b,t)
def ck(l,ok,g=''):
    global bad
    if not ok:bad+=1
    print('PASS' if ok else 'FAIL',l,'' if ok else str(g)[:300])
s,d=fn({'do':'join','name':'점검일','pin':'111111','code':'WRONG'});ck('wrong code',s==401 and d['error']=='code',d)
s,d=fn({'do':'join','name':'점검일','pin':'111111','code':OWNER});ck('owner join',s==200 and 'access_token' in d,d);A=d['access_token']
s,d=fn({'do':'join','name':'점검이','pin':'222222','code':OWNER});ck('owner code once',s==401,d)
s,d=fn({'do':'join','name':'점검이','pin':'222222','code':CODE});ck('member join',s==200,d);B=d['access_token']
s,d=fn({'do':'join','name':'점검이','pin':'333333','code':CODE});ck('name taken',s==409,d)
s,d=r('GET','/rest/v1/members?select=*',t=B);ck('wait sees self',len(d)==1 and d[0]['status']=='wait',d);b=d[0]['id']
s,d=r('GET','/rest/v1/members?select=*',t=A);ck('op sees both',len(d)==2,d);a=[x['id'] for x in d if x['op']][0]
s,d=rpc('avg_set',{'v':190},B);ck('wait blocked',s>=400 and 'not_member' in str(d),d)
s,d=r('PATCH','/rest/v1/members?id=eq.'+b,{'status':'ok','op':True},B);ck('self approve blocked',s in(200,404) and not d,(s,d))
s,d=r('PATCH','/rest/v1/members?id=eq.'+b,{'status':'ok'},A);ck('approve',s==200 and len(d)==1,d)
s,d=rpc('avg_set',{'v':190},B);ck('avg',s in(200,204),d)
e='testevt1'
s,d=rpc('event_save',{'e':e,'p':{'kind':'정기전','date':'2099-01-01','games':3,'teams':2}},B);ck('member no 정기전',s>=400,d)
s,d=rpc('event_save',{'e':e,'p':{'kind':'정기전','date':'2099-01-01','games':3,'teams':2}},A);ck('op 정기전',s in(200,204),d)
s,d=rpc('rsvp',{'e':e,'v':'yes'},B);ck('rsvp',s in(200,204),d)
s,d=rpc('event_save',{'e':e,'p':{'players':{a:{'team':0,'s':{'g0':200}},b:{'team':1}}}},A);ck('scores',s in(200,204),d)
s,d=rpc('event_save',{'e':e,'p':{'players':{b:{'s':{'g0':300}}}}},B);ck('member scores blocked',s>=400,d)
s,d=r('PATCH','/rest/v1/events?id=eq.'+e,{'data':{}},B);ck('direct write blocked',s==403,d)
s,d=r('GET','/rest/v1/events?select=data',t=B);ck('stored',d[0]['data']['rsvp'].get(b)=='yes' and d[0]['data']['players'][a]['s']['g0']==200,d)
s,d=rpc('card_deal',{'e':e},A);ck('deal',s in(200,204),d)
s,d=r('GET','/rest/v1/decks?select=team',t=B);ck('own cards only',len(d)==5 and all(x['team']==1 for x in d),d)
s,d=r('POST','/rest/v1/bills',{'t':'점검','amt':1000},A);ck('bill',s==201,d);bl=d[0]['id']
s,d=r('POST','/rest/v1/bill_people',[{'bill_id':bl,'member_id':a},{'bill_id':bl,'member_id':b}],A);ck('bill people',s==201,d)
s,d=r('GET','/rest/v1/bill_people?select=member_id',t=B);ck('own bill only',[x['member_id'] for x in d]==[b],d)
s,d=rpc('bill_sent',{'b':bl,'v':True},B);ck('sent',s in(200,204),d)
s,d=r('GET','/rest/v1/events?select=*');ck('anon events',s==401,d)
for f in('svc_setting','svc_clear'):
    s,d=rpc(f,{'k_':'owner'},B);ck('member '+f,s>=400,d)
    s,d=rpc(f,{'k_':'owner'},None);ck('anon '+f,s>=400,d)
s,d=fn({'do':'login','name':'점검이','pin':'222222'});ck('login',s==200 and 'access_token' in d,d)
s,d=fn({'do':'reset','id':a},B);ck('member reset blocked',s==403,d)
s,d=fn({'do':'reset','id':b},A);ck('op reset',s==200,d)
s,d=fn({'do':'login','name':'점검이','pin':'222222'});ck('old login dead',s==401,d)
s,d=r('GET','/rest/v1/events?select=id',t=B);ck('old token sees nothing',d==[] or s>=400,d)
s,d=fn({'do':'join','name':'점검이','pin':'444444','code':CODE});ck('rejoin same member',s==200,d)
s,d=r('GET','/rest/v1/members?select=id,status,a',t=d['access_token']);ck('rejoin waits, keeps avg',d and d[0]['id']==b and d[0]['status']=='wait' and d[0]['a']==190,d)
c=[fn({'do':'login','name':'점검일','pin':'000000'})[0] for _ in range(8)];ck('lockout',c[0]==401 and c[-1]==429,c)
print('failures',bad)
