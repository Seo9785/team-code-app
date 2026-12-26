# 게임 시연 영상 배경음악. 가락부터 직접 지은 곡. python3 music_game.py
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
CH={'C':(0,4,7),'F':(5,9,12),'G':(7,11,14),'Am':(9,12,16),'Dm':(2,5,9),'Em':(4,7,11)}
def back(ch,t,k,full=2): # 0 가볍게, 1 베이스와 박수, 2 모두
    for c in ch.split():
        r,a,b=CH[c]
        for q,u,d in((0,0,.45),(1,12,.3),(1.5,0,.3),(2.5,0,.3),(3,12,.3),(3.5,7 if r<5 else -5,.4)):add(t+q,3,36+k+r+u,d,100 if u!=12 else 84)
        if full!=1:
            for q in(.5,1.5,2.5,3.5):
                for n in(r,a,b):add(t+q,4,60+k+(n if n<10 else n-12),.28,56)
        if full==2:
            for n in(r,a,b):add(t,5,60+k+(n if n<10 else n-12),3.7,40)
        for i in range(8):add(t+i*.5,9,42 if i%2==0 else 46,.1,44 if i%2==0 else 52)
        for q in(1,3):add(t+q,9,39,.2,78 if full else 50)
        if full:
            for q in range(4):add(t+q,9,36,.2,96)
            for q in(1,3):add(t+q,9,38,.2,56)
        t+=4
    return t
A="G:.5 E:.5 G:.5 A:1 G:.5 E:1 C':.5 A:.5 C':.5 D':1 C':.5 A:1 A:.5 F:.5 A:.5 C':1 A:.5 F:1 B:.5 B:.5 D':1 B:1 -:1 G:.5 E:.5 G:.5 A:1 G:.5 E:1 C':.5 A:.5 C':.5 E':1 D':.5 C':1 D':.5 C':.5 A:1 B:.5 A:.5 G:1 C':1 G:.5 C':1.5 -:1"
B="A:1.5 C':1.5 A:1 B:1.5 D':1.5 B:1 G:1 B:.5 E':1.5 D':1 C':2 A:1 -:1 A:.5 A:.5 C':1 F':1 E':1 D':.5 D':.5 B:1 G:1 A:.5 B:.5 C':1 E':1 G':1 E':1 C':2 -:2"
Z="G:.5 G:.5 -:1 E:.5 G:.5 -:1 A:.5 A:.5 -:1 E:.5 A:.5 -:1 F:.5 F:.5 -:1 A:.5 C':.5 -:1 B:.5 B:.5 -:.5 D':1 -:1.5"
cA="C Am F G C Am Dm C";cB="F G Em Am F G C C"
mar=(0,12,92,.7);gui=(1,0,66,.6);piz=(2,12,78,.5);brs=(6,0,62,.8);ld=(7,12,50,.85);fl=(8,12,70,.9)
def part(t,k,m,c,L,full):mel(m,t,k,L);e=back(c,t,k,full);[add(e-1+i*.25,9,[38,38,45,41][i],.1,60+i*9) for i in range(4)] if full else 0;add(e,9,49,1,54) if full else 0;return e
t=part(0,0,"G:.5 G:.5 -:1 E':.5 C':.5 -:1 G:.5 G:.5 -:1 E':.5 C':.5 -:1 G:.5 G:.5 -:1 E':.5 C':.5 -:1 G:1 A:1 B:1 -:1","C C C G",[piz],0)
for k,m,c,L,f in((0,A,cA,[mar,piz],2),(0,B,cB,[mar,ld],2),(0,A,cA,[fl,piz],0),(0,Z+' '+Z,'C Am F G C Am F G',[mar],1),(0,B,cB,[brs,mar],2),(0,A,cA,[ld,piz],2),(0,B,cB,[fl,mar],0),(2,A,cA,[mar,brs,ld],2),(2,B,cB,[mar,brs,ld],2)):t=part(t,k,m,c,L,f)
mel("C':.5 C':.5 E':.5 G':1 E':.5 G':1",t,2,[mar,brs,ld]);back('G',t,2,2);t+=4
for n in(0,4,7,12):add(t,1,62+n,3.5,90);add(t,6,62+n,2.5,72);add(t,0,74+n,2,90)
add(t,3,38,3,104);add(t,9,49,2,88);add(t,9,36,1,104);print('beats',t+4)
def vl(n):
    o=[n&127];n>>=7
    while n:o.append(n&127|128);n>>=7
    return bytes(reversed(o))
P={0:12,1:25,2:45,3:36,4:28,5:50,6:61,7:80,8:73};V={0:100,1:92,2:88,3:104,4:70,5:62,6:66,7:60,8:88,9:92};PAN={0:80,1:58,2:40,3:64,4:30,5:96,6:64,7:64,8:72,9:64}
trk=b'\0\xff\x51\x03'+int(6e7/BPM).to_bytes(3,'big')
for c,p in P.items():trk+=bytes([0,0xC0|c,p])
for c,v in V.items():trk+=bytes([0,0xB0|c,7,v,0,0xB0|c,10,PAN[c],0,0xB0|c,91,52])
last=0
for a in sorted(ev,key=lambda x:(x[0],x[1])):
    trk+=vl(a[0]-last)+bytes([(0x90 if a[1] else 0x80)|a[2],a[3],a[4]]);last=a[0]
trk+=b'\0\xff\x2f\0'
open('bgmg.mid','wb').write(b'MThd'+struct.pack('>IHHH',6,0,1,T)+b'MTrk'+struct.pack('>I',len(trk))+trk)
subprocess.run(['fluidsynth','-ni','-g','0.6','-r','48000','-F','bgmg.wav','/usr/share/sounds/sf2/FluidR3_GM.sf2','bgmg.mid'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
