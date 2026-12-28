# 읽어 줄 말을 목소리로 만들고(voice_*.wav) 자막 시간(sub.json)을 적는다. python3 voice.py [목소리]  (pip install supertonic)
# 일부만 고칠 때: KEEP=mem=<고치기 전 scenes.js>,op=<고치기 전 scenes_op.js> python3 voice.py F2
#  글이 그대로인 장면은 지금 있는 voice_*.wav 에서 새 자리로 옮기고, 글이 바뀐 장면과 REDO=장면,장면 만 새로 읽는다. KEEP 에 없는 쪽은 건드리지 않는다
import json,subprocess,sys,re,numpy as np
from supertonic import TTS
V=sys.argv[1] if len(sys.argv)>1 else 'F2';BT=60/152;SR=44100;t=TTS(auto_download=True);sty=t.get_voice_style(V)
X=dict(mem=dict(
 hook=['정기전 날마다 톡방이 바빴죠?','이제 안 물어봐도 돼요.'],
 join=['운영진이 보낸 초대 링크를 눌러요.','이름과 비밀번호, 연락처를 적고','가입하기를 누르면 바로 쓸 수 있어요.'],
 att=['정기전 참석은 소모임에서 눌러요.','운영진이 넣어 주면 팀과 참가비가 나와요.','토스로 보내고 송금 완료를 눌러요.'],
 bung=['번개 모임은 앱에서 바로 참석해요.','참석하기만 누르면 돼요.'],
 push=['참석자로 들어가면 참가비 알림이 와요.','팀이 나와도 폰으로 알려 줘요.'],
 team=['게임 번호를 누르면','우리 팀과 레인이 나와요.'],
 score=['내 점수는 내가 직접 적어요.','팀 순위와 개인 순위가 바로 바뀌어요.'],
 side=['개인 사이드는 참여하기를 누르고,','참가비는 운영진에게 현금으로 주세요.'],
 br=['토너먼트는 티어 차이만큼만 핸디를 받아요.','상금도 앱이 계산해요.'],
 how=['규칙이 헷갈리면 설명 버튼을 누르세요.','게임마다 하는 법이 바로 나와요.'],
 say=['잘 친 날에는 응원을 눌러 주세요.','한마디도 남길 수 있어요.'],
 rank=['지금 우리 클럽 일등은 누구일까요?','에버도, 하이게임도 순위가 다 나와요.'],
 up=['에버가 낮아도 괜찮아요.','지난달보다 많이 오르면 상승 랭킹 일등이에요.'],
 sea=['석 달마다 시즌 MVP도 뽑아요.','소정의 상품이 있을지도 몰라요.','아직 협의 중이에요.'],
 tier=['에버가 오르면 티어 뱃지도 바뀌어요.','챌린저까지 같이 올라가 봐요!'],
 badge=['업적 뱃지도 모을 수 있어요.','200 클럽부터 퍼펙트까지 여덟 가지예요!'],
 end=['처음이면 초대 링크로 들어와 주세요.','이제 레인에서 만나요!']),
op=dict(
 hook=['명단에 입금에 팀 짜기까지 바쁘셨죠?','이제 운영진님들도 볼링 치세요.'],
 inv=['새 회원에게는 초대 링크를 보내 주세요.','옆에 있으면 QR 코드를 보여 주면 돼요.','일주일 뒤에는 저절로 막혀요.'],
 newm=['새 회원은 승인 없이 바로 써요.','모르는 사람은 내보내 주세요.'],
 new=['정기전은 날짜만 적으면 돼요.','나머지는 지난번처럼 채우고 저장해요.'],
 att=['정기전 참석은 소모임에서 받고,','앱에는 참석자만 골라 넣어 주세요.'],
 pay=['통장에 돈이 들어왔으면','입금 확인을 눌러 주세요.'],
 setup=['볼링장에서 받은 레인만 적고','점수판을 열어요.','팀은 티어가 골고루 섞이게 앱이 짜요.'],
 score=['저마다 점수를 적으면 순위까지 나와요.','결과 이미지로 공유하기를 누르면','단톡방에 사진 한 장으로 가요.'],
 gap=['팀 차이가 크면 빨간 경고가 떠요.','팀 핸디를 채우고 저장해 주세요.'],
 side=['사이드는 현금을 받은 뒤에','참여 완료를 눌러 주세요.'],
 mini=['미니게임은 게임 열기에서 골라요.','규칙은 설명 버튼으로 바로 볼 수 있어요.'],
 bill=['회비를 안 낸 사람에게 보낼 안내글도','앱이 써 줘요.'],
 lg=['클럽 돈은 장부에서 봐요.','입금 확인을 누르면 저절로 적혀요.'],
 xls=['지난 점수와 회비는','엑셀 파일로 한 번에 받을 수 있어요.'],
 end=['이제 운영진님들도 볼링만 치세요!']))
# 어린아이 목소리: 느리게 읽힌 뒤 빨리 돌려 목과 울림을 작게 하고, 높이만 조금 더 올린다 (KID=0 이면 원래 목소리)
import os;KID=os.environ.get('KID','1')=='1';F,P=(1.17,1.12) if KID else (1,1)
SAY={'QR':'큐알','7일':'칠 일','MVP':'엠브이피','200 클럽':'이백 클럽','운영진님들':'운영진 님들'} # 글자와 다르게 읽을 말 (띄어 읽어야 ㄴ 소리가 또렷하다)
def say(x,sp):
    for a,b in SAY.items():x=x.replace(a,b)
    w=np.asarray(t.synthesize(x,sty,lang='ko',speed=sp/F,total_steps=12)[0]).ravel().astype(np.float32)
    if not KID:return w
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f'asetrate={SR*F},aresample={SR},rubberband=pitch={P}:formant=preserved:pitchq=quality','-f','f32le','-'],input=w.tobytes(),capture_output=True,check=True).stdout,np.float32)
# 둘로 나뉜 한 문장은 이어서 읽는다: 끝에 . ? ! 가 없으면 다음 자막과 한 숨에 읽고 글자 수로 시간을 나눈다
def trim(w):
    k=np.where(abs(w)>.012)[0];return w[max(0,k[0]-900):k[-1]+2600]
AT={('mem','score'):{1:4.1},('mem','att'):{1:2.3},('op','score'):{1:4.0},('op','setup'):{1:4.4},('op','inv'):{1:3.4}} # 화면이 바뀔 때까지 기다렸다 읽는 말
import soundfile as sf
beats=lambda f:json.loads(subprocess.check_output(['node','-e',f"console.log(JSON.stringify(require('{f}').map(s=>[s.n,s.b])))"]))
KEEP=dict(x.split('=',1) for x in os.environ.get('KEEP','').split(',') if x);REDO=os.environ.get('REDO','').split(',')
old_sub=json.load(open('sub.json')) if KEEP or os.environ.get('ONLY') else {};sub=dict(old_sub);rms=lambda w:float(np.sqrt((w[abs(w)>.02]**2).mean()))
for g,S in X.items():
    if g not in os.environ.get('ONLY','mem,op').split(','):continue
    if KEEP and g not in KEEP:continue
    sc=beats(f"./scenes{'_op' if g=='op' else ''}.js")
    out=np.zeros(int((sc[-1][1][1]*BT+1)*SR),np.float32);new=np.zeros_like(out);sub[g]={};kept=[]
    assert {n for n,_ in sc}==set(S),{n for n,_ in sc}^set(S)
    osc=dict(beats(os.path.abspath(KEEP[g]))) if KEEP else {};old=sf.read(f'voice_{g}.wav',dtype='float32')[0] if KEEP else None
    for n,(a,b) in sc:
        L=S[n];G=[];cur=[];was=old_sub.get(g,{}).get(n)
        if n in osc and n not in REDO and was and [x[2] for x in was]==L and (b-a>=osc[n][1]-osc[n][0] or was[-1][1]<(b-a)*BT): # 글이 그대로면 옛 목소리를 새 자리로
            oa,ob=[int(x*BT*SR) for x in osc[n]];i=int(a*BT*SR);seg=old[oa:min(ob,oa+int((b-a)*BT*SR))];out[i:i+len(seg)]+=seg;kept.append(seg);sub[g][n]=was;print(g,n,'그대로');continue
        for x in L:
            cur.append(x)
            if x[-1] in '.?!':G.append(cur);cur=[]
        room=(b-a)*BT-.45
        for sp in (1.0,1.06,1.12,1.2,1.28):
            W=[trim(say(' '.join(c),sp)) for c in G]
            d=sum(len(w) for w in W)/SR+.22*(len(W)-1)
            if d<=room:break
        gap=.22 if len(W)<2 else min(.6,.22+(room-d)/(len(W)-1)*.5);p=.2;R=[]
        if n=='hook':gap=(b-a)*BT-.15-p-d+.22 # 두 번째 말은 화면이 바뀔 때
        for k,(c,w) in enumerate(zip(G,W)):
            p=max(p,AT.get((g,n),{}).get(k,0))
            i=int((a*BT+p)*SR);new[i:i+len(w)]+=w[:len(new)-i];tot=sum(len(x) for x in c);q=p
            for x in c:
                e=q+len(w)/SR*len(x)/tot;R.append([round(q-.05,2),round(e,2),x]);q=e
            p+=len(w)/SR+gap
        R[-1][1]=round(R[-1][1]+.25,2);sub[g][n]=R;assert p-gap<(b-a)*BT,(n,p);print(g,n,'속도',sp,'말',round(d,2),'/ 장면',round((b-a)*BT,2),'넘침!' if d>room else '')
    if kept: # 새로 읽은 말의 크기를 남겨 둔 말에 맞춘다
        k=rms(np.concatenate(kept))/rms(new) if abs(new).max()>0 else 1;out+=new*k;assert abs(out).max()<1,abs(out).max();print(g,'새로 읽은 말 크기',round(k,3))
    else:out=new/abs(new).max()*.9
    sf.write(f'voice_{g}.wav',out,SR)
json.dump(sub,open('sub.json','w'),ensure_ascii=False,indent=0)
