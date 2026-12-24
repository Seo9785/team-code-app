# 옛 캐럴(저작권 없음: Jingle Bells 1857, Deck the Halls 전래곡)을 직접 편곡. python3 music.py <초>
import struct,sys,subprocess,random
random.seed(7);BPM=152;T=480;ev=[]
def add(t,ch,n,d,v):ev.append((int(t*T),1,ch,n,v));ev.append((int((t+d)*T),0,ch,n,0))
N={'C':0,'D':2,'E':4,'F':5,'F#':6,'G':7,'A':9,'B':11}
def mel(s,t,k,parts):
    for tok in s.split():
        if tok=='|':continue
        n,d=tok.split(':');d=float(d)
        if n!='-':
            o=n.count("'")-n.count(',');p=60+k+N[n.replace("'",'').replace(',','')]+12*o
            sw=0
            if abs(t%1-.5)<.01:sw=.1
            for ch,up,v,l in parts:add(t+sw,ch,p+up,max(.12,d*l-sw),min(127,v+(10 if t%4<.01 else 0)+random.randint(-5,5)))
        t+=d
    return t
CH={'C':(0,4,7),'F':(5,9,12),'G':(7,11,14),'G7':(7,11,17),'D7':(2,6,12),'C7':(0,4,10),'Am':(9,12,16)}
def back(ch,t,k,full=1):
    for c in ch.split():
        r,a,b=CH[c]
        if '/' in c:pass
        add(t,3,36+k+r,.9,96);add(t+2,3,36+k+(r-5 if r>=5 else r+7),.9,88)
        for q in(1,3):
            for n in(r,a,b):add(t+q,4,60+k+(n if n<10 else n-12),.38,58)
            if full:
                for n in(r,a,b):add(t+q,5,60+k+(n if n<10 else n-12),.25,60)
        for i in range(8):add(t+i*.5+(.08 if i%2 else 0),9,83,.1,(74 if i%2==0 else 44) if full else 60-(i%2)*20)
        if full:
            add(t,9,36,.2,88);add(t+2,9,36,.2,80)
            for q in(1,3):add(t+q,9,38,.2,54);add(t+q,9,39,.2,30)
            for i in range(4):add(t+i+.58,9,42,.1,36)
        t+=4
    return t
JB1="E:1 E:1 E:2 E:1 E:1 E:2 E:1 G:1 C:1.5 D:.5 E:4 F:1 F:1 F:1.5 F:.5 F:1 E:1 E:1 E:.5 E:.5 E:1 D:1 D:1 E:1 D:2 G:2 "
JB2="E:1 E:1 E:2 E:1 E:1 E:2 E:1 G:1 C:1.5 D:.5 E:4 F:1 F:1 F:1.5 F:.5 F:1 E:1 E:1 E:.5 E:.5 G:1 G:1 F:1 D:1 C:4 "
A="G:1.5 F:.5 E:1 D:1 C:1 D:1 E:1 C:1 D:.5 E:.5 F:.5 D:.5 E:1.5 D:.5 C:1 B,:1 C:2 "
DK=A+A+"D:1.5 E:.5 F:1 D:1 E:1.5 F:.5 G:1 D:1 E:.5 F#:.5 G:1 A:.5 B:.5 C':1 B:1 A:1 G:2 G:1.5 F:.5 E:1 D:1 C:1 D:1 E:1 C:1 A:.5 A:.5 A:.5 A:.5 G:1.5 F:.5 E:1 D:1 C:2 "
cJ="C C C C7 F C D7 G C C C C7 F C G7 C"
bell=(0,24,96,.9);pno=(1,12,84,.8);piz=(2,12,80,.5);brs=(6,0,58,.8);ch=(7,12,46,.95)
t=0;back("C C",0,5,0);mel("G':1 E':1 C':1 G:1 A:.5 B:.5 C':1 G:2",0,5,[(0,12,80,.9)]);t=8
s=t;mel(JB1+JB2,s,5,[bell,pno,piz]);t=back(cJ,s,5)            # F장조
s=t;mel(DK,s,5,[pno,(8,12,72,.8),piz]);t=back("C C G C C C G C G C G7 G C C F C",s,5)
if 'long' in sys.argv:
    s=t;mel('F:1 F:1 F:1.5 F:.5 F:1 E:1 E:1 E:.5 E:.5 G:1 G:1 F:1 D:1 C:4 ',s,5,[bell,piz]);t=back('F C G7 C',s,5,0) # 회원용: 후렴 끝 4마디를 가볍게 한 번 더
    s=t;mel(JB1+'G:1 G:1 A:1 B:1 ',s,5,[bell,pno,piz]);t=back('C C C C7 F C D7 G G7',s,5) # 그리고 9마디 더
s=t;mel(JB2,s,7,[bell,pno,brs,ch]);t=back("C C C C7 F C G7 C",s,7)  # 한 음 올려 마무리
s=t;mel("E':1 E':1 G':1 G':1 C'':3",s,7,[bell,pno,brs]);back("C",s,7);
for n in(0,4,7,12):add(s+4,1,60+7+n,4,90);add(s+4,6,60+7+n,3,64)
add(s+4,3,43,4,100);add(s+4,9,49,2,84);add(s+4,9,36,1,100);print('bars',(s+8)/4,'sec',(s+4)*60/BPM)
def vl(n):
    o=[n&127];n>>=7
    while n:o.append(n&127|128);n>>=7
    return bytes(reversed(o))
P={0:9,1:0,2:45,3:32,4:24,5:45,6:61,7:48,8:71};V={0:100,1:92,2:88,3:104,4:70,5:62,6:66,7:60,8:88,9:92};PAN={0:80,1:58,2:40,3:64,4:30,5:96,6:64,7:64,8:72,9:64}
trk=b'\0\xff\x51\x03'+int(6e7/BPM).to_bytes(3,'big')
for c,p in P.items():trk+=bytes([0,0xC0|c,p])
for c,v in V.items():trk+=bytes([0,0xB0|c,7,v,0,0xB0|c,10,PAN[c],0,0xB0|c,91,52])
last=0
for a in sorted(ev,key=lambda x:(x[0],x[1])):
    trk+=vl(a[0]-last)+bytes([(0x90 if a[1] else 0x80)|a[2],a[3],a[4]]);last=a[0]
trk+=b'\0\xff\x2f\0'
open('bgm.mid','wb').write(b'MThd'+struct.pack('>IHHH',6,0,1,T)+b'MTrk'+struct.pack('>I',len(trk))+trk)
subprocess.run(['fluidsynth','-ni','-g','0.6','-r','48000','-F','bgm.wav','/usr/share/sounds/sf2/FluidR3_GM.sf2','bgm.mid'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
