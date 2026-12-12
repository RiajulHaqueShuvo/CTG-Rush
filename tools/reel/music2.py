# Original upbeat track for the reel: 120 BPM, dhol-style drums, bass, and a lead tune in a raga-like scale.
import numpy as np, wave
SR=44100;BPM=120;beat=60/BPM;import sys
CUTS=[float(x) for x in sys.argv[1].split(',')];END=CUTS[-1];DUR=float(sys.argv[2])+0.3
N=int(SR*DUR);mix=np.zeros((N,2))
rng=np.random.default_rng(7)
def add(sig,t,pan=0.0,vol=1.0):
    i=int(t*SR);j=min(N,i+len(sig));
    if i>=N:return
    s=sig[:j-i]*vol;mix[i:j,0]+=s*(1-pan)/1.0;mix[i:j,1]+=s*(1+pan)/1.0
def env(n,a=0.005,d=0.2):
    t=np.arange(n)/SR;e=np.minimum(1,t/a)*np.exp(-t/d);return e
def kick():
    n=int(0.35*SR);t=np.arange(n)/SR;f=50+90*np.exp(-t*30);ph=2*np.pi*np.cumsum(f)/SR;return np.sin(ph)*env(n,0.002,0.18)*1.0
def dhol_hi():
    n=int(0.18*SR);t=np.arange(n)/SR;return (np.sin(2*np.pi*310*t)*0.6+rng.normal(0,1,n)*0.25)*env(n,0.001,0.05)
def dhol_lo():
    n=int(0.3*SR);t=np.arange(n)/SR;f=95+40*np.exp(-t*25);return np.sin(2*np.pi*np.cumsum(f)/SR)*env(n,0.002,0.14)*0.8
def clap():
    n=int(0.25*SR);x=rng.normal(0,1,n);e=np.zeros(n)
    for o in(0,0.01,0.02):k=int(o*SR);e[k:]+=env(n-k,0.001,0.06 if o<0.02 else 0.12)
    # crude band-pass by differencing
    x=np.diff(np.concatenate([[0],x]));return x*e*0.35
def hat(open_=False):
    n=int((0.18 if open_ else 0.05)*SR);x=rng.normal(0,1,n);x=np.diff(np.concatenate([[0],x]));return x*env(n,0.001,0.06 if open_ else 0.015)*0.18
def note(freq,dur,kind='lead',vol=1.0):
    n=int(dur*SR);t=np.arange(n)/SR
    if kind=='bass':s=np.sign(np.sin(2*np.pi*freq*t))*0.35+np.sin(2*np.pi*freq*t)*0.6;e=env(n,0.004,dur*0.7)
    elif kind=='pluck':s=sum(np.sin(2*np.pi*freq*h*t)/h for h in(1,2,3,4));e=env(n,0.002,0.12)
    else:
        vib=1+0.006*np.sin(2*np.pi*5.5*t)*np.minimum(1,t/0.15)
        ph=2*np.pi*np.cumsum(freq*vib)/SR;s=np.sin(ph)+0.35*np.sin(2*ph)+0.15*np.sin(3*ph);e=np.minimum(1,t/0.01)*np.minimum(1,(dur-t)/0.04).clip(0)*np.exp(-t/1.2)
    return s*e*vol
A4=440;mid=lambda m:A4*2**((m-69)/12)
# scale: C Db E F G Ab B (a bright "bhairav"-like colour), root D for energy
root=62;SC=[0,1,4,5,7,8,11,12,13,16]
def sc(k):o,r=divmod(k,7);return root+12*o+[0,1,4,5,7,8,11][r]
bars=int(DUR/(4*beat))+1
for b in range(bars):
    t0=b*4*beat;intro=b<1;outro=False
    for q in range(4):
        tq=t0+q*beat
        if not intro or q>=2:add(kick(),tq,0,0.9)
        if q in(1,3):add(clap(),tq,0.1,0.8 if not intro else 0.4)
        for e8 in range(2):add(hat(open_=(e8==1 and q==3)),tq+e8*beat/2,0.35,0.9)
        # dhol pattern: ta-dhin-dhin-ta
        if not intro:
            add(dhol_lo(),tq+beat*0.75,-0.3,0.6);add(dhol_hi(),tq+beat*0.5,-0.25,0.5)
            if q%2==1:add(dhol_hi(),tq+beat*0.25,-0.2,0.4)
    # bass: root/fifth groove, changes every 2 bars
    prog=[0,0,5,4][(b//2)%4] if b>=1 else 0
    for k,(off,st) in enumerate([(0,0),(0.75,0),(1.5,7),(2,0),(2.75,12),(3.5,7)]):
        add(note(mid(root-24+[0,0,5,7][[0,0,5,4].index(prog) if prog in(0,5,4) else 0]+st),beat*0.45,'bass'),t0+off*beat,0,0.55 if b>=1 else 0.3)
# lead melody (original), 2-bar phrases in eighths; None = rest
phr=[[0,2,3,4,None,3,2,1, 0,None,0,4,5,4,3,None],
     [4,5,6,7,None,6,5,4, 3,4,3,2,1,None,0,None],
     [7,None,7,6,5,6,4,None, 3,4,5,4,3,2,0,None],
     [0,1,2,3,4,5,6,7, 8,None,7,None,4,None,7,None]]
for b in range(1,bars-0,2):
    p=phr[((b-1)//2)%4];t0=b*4*beat
    for k,d in enumerate(p):
        if d is None:continue
        ln=beat/2*(2 if k+1<len(p) and p[k+1] is None else 1)*0.95
        add(note(mid(sc(d)+12),ln,'lead',0.22),t0+k*beat/2,-0.15)
        add(note(mid(sc(d)),ln,'pluck',0.10),t0+k*beat/2,0.3)
# riser into the end card, and a final hit
n=int(1.5*SR);t=np.arange(n)/SR;add(rng.normal(0,1,n)*(t/1.5)**2*0.12,END-1.5,0,1)
add(kick(),END,0,1.2);add(clap(),END,0,1.0)
for c in CUTS[:-1]:
    m=int(0.35*SR);tt=np.arange(m)/SR;w=rng.normal(0,1,m);w=np.convolve(w,np.ones(8)/8,'same');add(w*np.sin(np.pi*tt/0.35)**2*0.10,c-0.2,0,1)
# master: soft clip, fade out
mix=np.tanh(mix*0.9);fade=np.ones(N);fl=int(1.2*SR);fade[-fl:]=np.linspace(1,0,fl);mix*=fade[:,None]
mix/=np.abs(mix).max()*1.08
pcm=(mix*32767).astype(np.int16)
with wave.open('music2.wav','wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(pcm.tobytes())
print('ok',DUR)
