import json,sys,math,heapq,collections
sys.stdout.reconfigure(encoding='utf-8')
R=json.load(open('roads.json',encoding='utf-8'))['elements'];P=json.load(open('pois.json',encoding='utf-8'))['elements']
LA0,LO0=22.374,91.800;KX=111320*math.cos(math.radians(22.346));KZ=110900
xy=lambda la,lo:((lo-LO0)*KX,(LA0-la)*KZ)
FLY={377615237,1075273671,1075273672,1075383726,532877130,532877132,653913946,653913947,653913949,653913951,1320233255,1328822504,1328822506,1353155839,1353155840,1353155841,1353155842,1375593344,1381035258,1486307111}
W={'trunk':1,'primary':1,'secondary':1,'tertiary':1.3,'unclassified':4,'residential':6,'living_street':9}
G=collections.defaultdict(list);pos={}
for w in R:
    if w['id'] in FLY:continue
    t=w['tags'];k=W[t['highway'].replace('_link','')]*(1.2 if 'link' in t['highway'] else 1);nm=t.get('name:en') or t.get('name') or ''
    one=t.get('oneway')=='yes' or t.get('junction') in('roundabout','circular')
    for n,g in zip(w['nodes'],w['geometry']):pos[n]=xy(g['lat'],g['lon'])
    for a,b in zip(w['nodes'],w['nodes'][1:]):
        d=math.dist(pos[a],pos[b]);G[a].append((b,d*k,nm));
        if not one:G[b].append((a,d*k,nm))
def path(A,B,ra=45):
    S=[(n,math.dist(p,A)) for n,p in pos.items() if math.dist(p,A)<ra];T={n:math.dist(p,B) for n,p in pos.items() if math.dist(p,B)<ra}
    D={};pr={};H=[(d*2,n) for n,d in S]
    for d,n in H:D[n]=d
    heapq.heapify(H);best=(1e18,None);done=set()
    while H:
        d,n=heapq.heappop(H)
        if n in done:continue
        done.add(n)
        if d>=best[0]:break
        if n in T and d+T[n]*2<best[0]:best=(d+T[n]*2,n)
        for m,w,nm in G[n]:
            if d+w<D.get(m,1e18):D[m]=d+w;pr[m]=(n,nm,w);heapq.heappush(H,(d+w,m))
    n=best[1]
    if n is None:return None,{}
    L=[pos[n]];N=collections.Counter()
    while n in pr:
        q,nm,w=pr[n];N[nm]+=w;n=q;L.append(pos[n])
    return L[::-1],N
def res(L,n):
    c=[0]
    for a,b in zip(L,L[1:]):c.append(c[-1]+math.dist(a,b))
    o=[];j=0
    for i in range(n+1):
        s=c[-1]*i/n
        while j<len(L)-2 and c[j+1]<s:j+=1
        f=(s-c[j])/((c[j+1]-c[j]) or 1);o.append((L[j][0]+(L[j+1][0]-L[j][0])*f,L[j][1]+(L[j+1][1]-L[j][1])*f))
    return o,c[-1]
q=lambda x,y:(x*2.5,y*2.5)
ND={'bayezid':q(695,165),'gate2':q(945,338),'muradpur':q(1310,219),'prabartak':q(1175,583),'medical':q(1312,462),'golpahar':q(1052,673),'gec':q(890,660),'khulshi':q(300,541),
 'wasa':q(907,1015),'mehedi':q(1030,1077),'kazir':q(1054,1170),'stadium':q(951,1204),'lalkhan':q(798,1180),'tiger':q(650,1418),'station':q(918,1646),'dewanhat':q(558,1571),'kadam':q(832,1736),
 'pahartali':q(240,1418),'choumuhani':q(520,1831),'access':q(160,2027),'agrabad':q(508,2063),'barik':q(498,2418),'majhir':q(905,1856)}
ED=[('bayezid','gate2'),('gate2','muradpur'),('gate2','prabartak'),('prabartak','medical'),('prabartak','golpahar'),('golpahar','gec'),('gate2','gec'),('khulshi','gec'),('gec','wasa'),('golpahar','mehedi'),('wasa','mehedi'),('mehedi','kazir'),
 ('kazir','stadium'),('stadium','lalkhan'),('wasa','lalkhan'),('lalkhan','tiger'),('stadium','station'),('tiger','station'),('tiger','dewanhat'),('dewanhat','kadam'),('kadam','station'),('pahartali','dewanhat'),('dewanhat','choumuhani'),
 ('choumuhani','kadam'),('choumuhani','access'),('choumuhani','agrabad'),('access','agrabad'),('agrabad','barik'),('kadam','majhir'),('majhir','barik')]
out={'nodes':ND,'edges':[]};tot=0
for a,b in ED:
    p1,n1=path(ND[a],ND[b]);p2,n2=path(ND[b],ND[a])
    L1=res(p1,10)[1] if p1 else 1e9;L2=res(p2,10)[1] if p2 else 1e9;L=min(L1,L2);n=max(4,round(L/8));dev=0
    if p1 and p2:
        A=res(p1,n)[0];B=res(p2[::-1],n)[0]
        # symmetric average: match each point of the shorter with nearest on the other
        S,O=(A,res(p2[::-1],n*6)[0]) if L1<=L2 else (B,res(p1,n*6)[0]);M=[]
        for s in S:
            o=min(O,key=lambda z:math.dist(z,s));d=math.dist(o,s);dev=max(dev,d);M.append(((s[0]+o[0])/2,(s[1]+o[1])/2) if d<45 else s)
    else:M=res(p1 or p2[::-1],n)[0]
    # pin the ends, blend over 30 m, then smooth
    e0=(ND[a][0]-M[0][0],ND[a][1]-M[0][1]);e1=(ND[b][0]-M[-1][0],ND[b][1]-M[-1][1]);K=min(6,len(M)//3)
    M=[(x+e0[0]*max(0,1-i/K)+e1[0]*max(0,1-(len(M)-1-i)/K),z+e0[1]*max(0,1-i/K)+e1[1]*max(0,1-(len(M)-1-i)/K)) for i,(x,z) in enumerate(M)]
    for _ in range(10):M=[M[0]]+[((M[i-1][0]+2*M[i][0]+M[i+1][0])/4,(M[i-1][1]+2*M[i][1]+M[i+1][1])/4) for i in range(1,len(M)-1)]+[M[-1]]
    ln=res(M,4)[1];tot+=ln;print(a,b,'L',round(L1),round(L2),'->',round(ln),'straight',round(math.dist(ND[a],ND[b])),'dev',round(dev),'end',round(math.hypot(*e0)),round(math.hypot(*e1)),(n1+n2).most_common(3))
    out['edges'].append({'a':a,'b':b,'p':M})
print('total',tot);json.dump(out,open('net.json','w'))
from PIL import Image,ImageDraw
im=Image.open('map.png');d=ImageDraw.Draw(im)
for e in out['edges']:d.line([(x*.4,z*.4) for x,z in e['p']],fill='black',width=3)
for k,(x,z) in ND.items():d.ellipse([x*.4-7,z*.4-7,x*.4+7,z*.4+7],outline='black',width=3);d.text((x*.4+9,z*.4),k,fill='black')
im.save('net.png')
