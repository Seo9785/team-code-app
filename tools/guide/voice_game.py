# 게임 시연 영상 목소리. 말은 texts_game.json. python3 voice_game.py F2
# 일부만 고칠 때: KEEP=mem=<고치기 전 scenes.js>,op=<고치기 전 scenes_op.js> python3 voice.py F2
#  글이 그대로인 장면은 지금 있는 voice_*.wav 에서 새 자리로 옮기고, 글이 바뀐 장면과 REDO=장면,장면 만 새로 읽는다. KEEP 에 없는 쪽은 건드리지 않는다
import json,subprocess,sys,re,numpy as np
from supertonic import TTS
V=sys.argv[1] if len(sys.argv)>1 else 'F2';BT=60/152;SR=44100;t=TTS(auto_download=True);sty=t.get_voice_style(V)
X=dict(game=json.load(open('texts_game.json')))
# 어린아이 목소리: 느리게 읽힌 뒤 빨리 돌려 목과 울림을 작게 하고, 높이만 조금 더 올린다 (KID=0 이면 원래 목소리)
import os;KID=os.environ.get('KID','1')=='1';F,P=(1.17,1.12) if KID else (1,1)
SAY={'에버가':'에버가','바리':'바리','MVP':'엠브이피','200 클럽':'이백 클럽','운영진님들':'운영진 님들'} # 글자와 다르게 읽을 말 (띄어 읽어야 ㄴ 소리가 또렷하다)
def say(x,sp):
    for a,b in SAY.items():x=x.replace(a,b)
    w=np.asarray(t.synthesize(x,sty,lang='ko',speed=sp/F,total_steps=12)[0]).ravel().astype(np.float32)
    if not KID:return w
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f'asetrate={SR*F},aresample={SR},rubberband=pitch={P}:formant=preserved:pitchq=quality','-f','f32le','-'],input=w.tobytes(),capture_output=True,check=True).stdout,np.float32)
# 둘로 나뉜 한 문장은 이어서 읽는다: 끝에 . ? ! 가 없으면 다음 자막과 한 숨에 읽고 글자 수로 시간을 나눈다
def trim(w):
    k=np.where(abs(w)>.012)[0];return w[max(0,k[0]-900):k[-1]+2600]
AT={('game','guess'):{2:5.5},('game','mission'):{2:5.4},('game','boss'):{2:5.2},('game','draw'):{2:4.7},('game','card'):{1:2.5,2:5.4},('game','frame'):{1:3.6}} # 화면이 바뀔 때까지 기다렸다 읽는 말
import soundfile as sf
beats=lambda f:json.loads(subprocess.check_output(['node','-e',f"console.log(JSON.stringify(require('{f}').map(s=>[s.n,s.b])))"]))
KEEP=dict(x.split('=',1) for x in os.environ.get('KEEP','').split(',') if x);REDO=os.environ.get('REDO','').split(',')
old_sub=json.load(open('sub.json')) if KEEP else {};sub=dict(old_sub);rms=lambda w:float(np.sqrt((w[abs(w)>.02]**2).mean()))
for g,S in X.items():
    if KEEP and g not in KEEP:continue
    sc=beats('./scenes_game.js')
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
