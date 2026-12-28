import soundfile as sf,numpy as np
w,r=sf.read('a.wav');m=w.mean(1);H=441;N=2048
F=np.abs(np.array([np.fft.rfft(m[i:i+N]*np.hanning(N)) for i in range(0,len(m)-N,H)]))
L=np.log1p(20*F[:,2:400]);on=np.maximum(0,np.diff(L,axis=0)).sum(1);on-=np.convolve(on,np.ones(50)/50,'same')
e=[np.sqrt((m[i*r:(i+1)*r]**2).mean()) for i in range(len(m)//r)];print('초당 크기',' '.join(f'{x:.2f}' for x in e))
nz=np.where(abs(m)>.01)[0];print('소리 구간',nz[0]/r,nz[-1]/r)
ac=np.array([(on[:-k]*on[k:]).sum() for k in range(1,200)]);k=np.argsort(-ac[25:80])[:6]+26;print('BPM 후보',[round(6000/x,1) for x in k])
# 잇기: 앞뒤 1.2초가 가장 닮은 두 곳
Z=(L-L.mean(0))/(L.std(0)+1e-6);Z/=np.linalg.norm(Z,axis=1,keepdims=True)
best=[]
for lag in range(1000,1900):
    s=(Z[lag:]*Z[:-lag]).sum(1);c=np.convolve(s,np.ones(240)/240,'valid');c[:300]=-1;c[-900:]=-1
    i=int(c.argmax());best.append((c[i],lag/100,i/100+1.2))
best.sort(reverse=True)
for b in best[:12]:print([round(float(x),3) for x in b])
