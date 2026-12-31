from lib4 import *
inv=lambda x,z:((z-oz)/KZ,(x-ox)/KX)
W=dict(akkhan=(22.3590,91.7820),citygate=(22.3740,91.7700),bhatiari=(22.4305,91.7480),lake=(22.4330,91.7600),iiucg=(22.4925,91.7160),iiuc=(22.4975,91.7205),bdigi=(22.4335,91.8195),cug=(22.4757,91.8140),cu=(22.4708,91.7945),cu2=(22.4695,91.7820))
P={k:near(*v) for k,v in W.items()}
uni=[e for e in road if (e['tags'].get('name:en') or e['tags'].get('name'))=='University Road 1'][0]['geometry'];ends=[(uni[0]['lat'],uni[0]['lon']),(uni[-1]['lat'],uni[-1]['lon'])];ends.sort(key=lambda q:-q[1]);P['cug'],P['cu']=ends
for k in('khulshi','pahartali','oxygen'):P[k]=near(*inv(*D['nodes'][k]))
def L(q):return sum(math.hypot(x[0]-y[0],x[1]-y[1]) for x,y in zip(q,q[1:]))
def simp(q,step=6):# even steps, light smoothing
    c=[0]
    for a,b in zip(q,q[1:]):c.append(c[-1]+math.hypot(a[0]-b[0],a[1]-b[1]))
    n=max(2,round(c[-1]/step));o=[];j=0
    for i in range(n+1):
        t=c[-1]*i/n
        while j<len(c)-2 and c[j+1]<t:j+=1
        f=(t-c[j])/((c[j+1]-c[j]) or 1);o.append((q[j][0]+(q[j+1][0]-q[j][0])*f,q[j][1]+(q[j+1][1]-q[j][1])*f))
    for _ in range(8):o=[o[0]]+[((a[0]+2*b[0]+d[0])/4,(a[1]+2*b[1]+d[1])/4) for a,b,d in zip(o,o[1:],o[2:])]+[o[-1]]
    return o
E4={}
for a,b in(('khulshi','akkhan'),('pahartali','akkhan'),('akkhan','citygate'),('citygate','bhatiari'),('bhatiari','lake'),('bhatiari','iiucg'),('iiucg','iiuc'),('oxygen','bdigi'),('bdigi','cug'),('cug','cu'),('cu','cu2')):
    p=path(P[a],P[b])
    if not p:print('NO',a,b);continue
    E4[a,b]=simp([warp(T(*u)) for u in p]);print(a,b,'m',round(L(E4[a,b])))
S=dict(ctg=(22.3340,91.8296),pah=(22.3542,91.7953),bhat=(22.4300,91.7488),kum=(22.4960,91.7180),shol=(22.3685,91.8265),cus=(22.4708,91.7949))
SP={k:near(*v,RG) for k,v in S.items()};RL={}
for nm,ks in(('main',('ctg','pah','bhat','kum')),('cu',('ctg','shol','cus'))):
    o=[];st=[]
    for a,b in zip(ks,ks[1:]):
        p=path(SP[a],SP[b],RG);assert p,(a,b);q=[warp(T(*u)) for u in p]
        if not st:st.append((ks[0],0))
        o+=q if not o else q[1:];st.append((b,L(o)))
    RL[nm]=(simp(o,8),st);print(nm,'rail m',round(L(o)),[(k,round(v)) for k,v in st])
def cross(a,b,c,d):
    r=(b[0]-a[0],b[1]-a[1]);s=(d[0]-c[0],d[1]-c[1]);k=r[0]*s[1]-r[1]*s[0]
    if abs(k)<1e-9:return None
    t=((c[0]-a[0])*s[1]-(c[1]-a[1])*s[0])/k;u=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/k
    return (a[0]+r[0]*t,a[1]+r[1]*t) if 0<=t<=1 and 0<=u<=1 else None
AE={(a,b):[(v[i],v[i+1]) for i in range(0,len(v),2)] for a,b,v in D['edges']};AE.update(E4)
for nm,(q,_) in RL.items():
    n=0
    for k,v in AE.items():
        for i,(a,b) in enumerate(zip(q,q[1:])):
            for c,d in zip(v,v[1:]):
                if abs(a[0]-c[0])<40 and abs(a[1]-c[1])<40:
                    x=cross(a,b,c,d)
                    if x:print('X',nm,k,[round(t) for t in x])
json.dump(dict(E=[[a,b,v] for (a,b),v in E4.items()],R={k:v for k,v in RL.items()}),open('new4.json','w'))
