import soundfile as sf,numpy as np
w,r=sf.read('a.wav');m=w.mean(1);c=int(59.67*r);n=int(.5*r);base=int(12.47*r)
ref=m[c-n:c+n];b=max(range(base-1500,base+1500,3),key=lambda g:float(np.dot(ref,m[c+g-n:c+g+n])));g=b
cc=np.corrcoef(ref,m[c+g-n:c+g+n])[0,1];print('간격',g/r,'파형 닮음',round(cc,3),'BPM',32*60/(g/r))
# 잇는 곳은 소리가 작은 순간 (박자 직전)
e=np.convolve(abs(m),np.ones(1300)/1300,'same');p=c-r//2+int(np.argmin(e[c-r//2:c+r//2]+e[c+g-r//2:c+g+r//2]));f=int(.03*r);k=np.linspace(0,1,f)[:,None]
o=np.concatenate([w[:p+g],w[p+g:p+g+f]*np.sqrt(1-k)+w[p:p+f]*np.sqrt(k),w[p+f:]]);print('이은 곳',(p+g)/r,'길이',len(o)/r)
sf.write('long.wav',o,r)
