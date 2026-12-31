import json,math
N=json.load(open('new4.json'));s=open('orig-map-data.js',encoding='utf-8').read();head=s[:s.index('{')];D=json.loads(s[s.index('{'):s.rindex('}')+1])
CA={'bayezid-oxygen','muradpur-oxygen','boropul-pahartali','bayezid-gate2','gate2-muradpur','gate2-gec','gec-wasa','wasa-lalkhan','lalkhan-tiger','tiger-dewanhat','dewanhat-choumuhani','choumuhani-agrabad','agrabad-barik','akkhan-citygate','citygate-bhatiari','bhatiari-iiucg'}
E=[[a,b,[(v[i],v[i+1]) for i in range(0,len(v),2)]] for a,b,v in D['edges']]+[[a,b,[tuple(p) for p in v]] for a,b,v in N['E']]
HW={a+'-'+b:(10.8 if a+'-'+b in CA else 7.3) for a,b,_ in E}
SG=[(a+'-'+b,p,q) for a,b,v in E for p,q in zip(v,v[1:])];GR={}
for i,(k,p,q) in enumerate(SG):
    for x in range(int(min(p[0],q[0])//60)-1,int(max(p[0],q[0])//60)+2):
        for z in range(int(min(p[1],q[1])//60)-1,int(max(p[1],q[1])//60)+2):GR.setdefault((x,z),[]).append(i)
def res(q,step):
    c=[0]
    for a,b in zip(q,q[1:]):c.append(c[-1]+math.hypot(a[0]-b[0],a[1]-b[1]))
    n=max(2,round(c[-1]/step));o=[];j=0
    for i in range(n+1):
        t=c[-1]*i/n
        while j<len(c)-2 and c[j+1]<t:j+=1
        f=(t-c[j])/((c[j+1]-c[j]) or 1);o.append((q[j][0]+(q[j+1][0]-q[j][0])*f,q[j][1]+(q[j+1][1]-q[j][1])*f))
    return o
def sm(o,n):
    for _ in range(n):o=[o[0]]+[((a[0]+2*b[0]+d[0])/4,(a[1]+2*b[1]+d[1])/4) for a,b,d in zip(o,o[1:],o[2:])]+[o[-1]]
    return o
def near(p):# nearest point per road
    B={}
    for i in GR.get((int(p[0]//60),int(p[1]//60)),[]):
        k,a,b=SG[i];dx,dz=b[0]-a[0],b[1]-a[1];l=dx*dx+dz*dz
        if l<1e-6:continue
        t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/l));x,z=a[0]+dx*t,a[1]+dz*t;d=math.hypot(p[0]-x,p[1]-z)
        if k not in B or d<B[k][0]:L=math.sqrt(l);B[k]=(d,x,z,dx/L,dz/L)
    return B
def bump(q,cx,cz,dx,dz,r):return[(x+dx*math.exp(-((x-cx)**2+(z-cz)**2)/r/r),z+dz*math.exp(-((x-cx)**2+(z-cz)**2)/r/r)) for x,z in q]
R={k:[tuple(p) for p in v[0]] for k,v in N['R'].items()}
R['main']=bump(R['main'],-2081,-1114,95,20,170)
R['cu']=bump(R['cu'],445,810,-95,0,150);R['cu']=bump(R['cu'],1243,-1275,-70,30,140)
EV={a+'-'+b:v for a,b,v in E}
# the last part of the university line runs beside the road, on its inner side, like the real one
i0=min(range(len(R['cu'])),key=lambda i:math.hypot(R['cu'][i][0]-1225,R['cu'][i][1]+1420));road=EV['oxygen-bdigi'][20:]+EV['bdigi-cug'][1:]+EV['cug-cu'][1:]
par=[]
rd=res(sm(road,30),8)
for a,b in zip(rd,rd[1:]):
    dx,dz=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dz) or 1;par.append((a[0]+dz/l*24,a[1]-dx/l*24))# left of the driving direction = inner side
R['cu']=R['cu'][:i0-6]+par[:-6]
# the route search ran past the junction and came back: cut that loop, the branch then leaves the main line in a wide curve
q=res(R['cu'],8);best=None
for i in range(len(q)):
    for j in range(i+40,min(len(q),i+260)):
        if math.hypot(q[i][0]-q[j][0],q[i][1]-q[j][1])<14 and (best is None or j-i>best[1]-best[0]):best=(i,j)
print('loop',best and [q[best[0]],q[best[1]],(best[1]-best[0])*8]);i,j=best;c=q[:i-12]+q[j+14:];c=res(c,8);w=i-12
for _ in range(500):c=[p if not(w-22<n<w+30) else ((c[n-1][0]+2*p[0]+c[n+1][0])/4,(c[n-1][1]+2*p[1]+c[n+1][1])/4) for n,p in enumerate(c)]
R['cu']=c
for k in R:
    q=sm(res(R[k],8),10)
    for it in range(60):
        o=[];mv=0
        for i,p in enumerate(q):
            a,b=q[max(0,i-1)],q[min(len(q)-1,i+1)];l=math.hypot(b[0]-a[0],b[1]-a[1]) or 1;tx,tz=(b[0]-a[0])/l,(b[1]-a[1])/l;px=pz=0
            for rk,(d,x,z,ux,uz) in near(p).items():
                need=HW[rk]+4.5+4.5
                if d<need and abs(tx*ux+tz*uz)>0.8:
                    nx,nz=((p[0]-x)/d,(p[1]-z)/d) if d>1 else (-uz,ux);px+=nx*(need-d)*.5;pz+=nz*(need-d)*.5
            mv=max(mv,math.hypot(px,pz));o.append((p[0]+px,p[1]+pz) if 0<i<len(q)-1 else p)
        q=sm(o,2);q=res(q,8)
        if mv<.4:break
    R[k]=q
X=[]
for nm,q in R.items():
    bad=0
    for p in q:
        for rk,(d,x,z,ux,uz) in near(p).items():
            if d<HW[rk]+5:bad+=1
    c=0;S=0
    for a,b in zip(q,q[1:]):
        for rk,p,r in [SG[i] for i in set(GR.get((int(a[0]//60),int(a[1]//60)),[]))]:
            rx,rz=b[0]-a[0],b[1]-a[1];sx,sz=r[0]-p[0],r[1]-p[1];kk=rx*sz-rz*sx
            if abs(kk)<1e-9:continue
            t=((p[0]-a[0])*sz-(p[1]-a[1])*sx)/kk;u=((p[0]-a[0])*rz-(p[1]-a[1])*rx)/kk
            if 0<=t<1 and 0<=u<1:
                x,z=a[0]+rx*t,a[1]+rz*t;cs=abs((rx*sx+rz*sz)/math.hypot(rx,rz)/math.hypot(sx,sz));nd=min(math.hypot(x-w[0],z-w[1]) for a_,b_,v in E for w in(v[0],v[-1]));X.append((nm,rk,round(x),round(z),round(math.degrees(math.acos(min(1,cs)))),round(nd)))
    L=sum(math.hypot(a[0]-b[0],a[1]-b[1]) for a,b in zip(q,q[1:]));mt=max(abs(math.atan2((b[0]-a[0])*(d[1]-b[1])-(b[1]-a[1])*(d[0]-b[0]),(b[0]-a[0])*(d[0]-b[0])+(b[1]-a[1])*(d[1]-b[1]))) for a,b,d in zip(q,q[1:],q[2:]))
    print(nm,'len',round(L),'points close to a road',bad,'sharpest turn/8m',round(math.degrees(mt),1))
for x in X:print(x)
json.dump({'R':R,'E':[[a,b,v] for a,b,v in E[len(D['edges']):]]},open('rail4.json','w'))
from PIL import Image,ImageDraw
k=.16;I=Image.new('RGB',(1050,1030),'white');g=ImageDraw.Draw(I);m=lambda p:((p[0]+3000)*k,(p[1]+3100)*k)
for a,b,v in E:g.line([m(p) for p in v],fill='grey',width=3)
for nm,q in R.items():g.line([m(p) for p in q],fill='blue' if nm=='main' else 'red',width=1)
for x in X:g.ellipse([m((x[2],x[3]))[0]-5,m((x[2],x[3]))[1]-5,m((x[2],x[3]))[0]+5,m((x[2],x[3]))[1]+5],outline='green')
I.save('rail4.png')
