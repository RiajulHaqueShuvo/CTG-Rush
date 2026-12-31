import json,math,heapq,collections,sys
R="C:/Users/shuvo/OneDrive/Desktop/Business/CTG-Game/cng-run/map-data.js"
s=open('orig-map-data.js',encoding='utf-8').read();head=s[:s.index('{')];D=json.loads(s[s.index('{'):s.rindex('}')+1])
A=json.load(open('r1.json',encoding='utf-8'))['elements'];B=json.load(open('r2.json',encoding='utf-8'))['elements']
KX=math.cos(math.radians(22.36))*111320*.6;KZ=-110750*.6
road=[e for e in A+B if e['type']=='way' and e.get('tags',{}).get('highway') and 'geometry' in e];rail=[e for e in A if e['type']=='way' and e['tags'].get('railway')=='rail' and e['tags'].get('service') not in('yard','spur')]
# offset: old road points must lie on the same OSM roads
pts=[(p['lon']*KX,p['lat']*KZ) for e in road for p in e['geometry']]
old=[(v[i],v[i+1]) for a,b,v in D['edges'] if a in('oxygen','bayezid','gate2','muradpur','gec') and b in('oxygen','bayezid','gate2','muradpur','gec') for i in range(0,len(v),2)]
def seg(px,pz,a,b):
    dx,dz=b[0]-a[0],b[1]-a[1];l=dx*dx+dz*dz;t=0 if l==0 else max(0,min(1,((px-a[0])*dx+(pz-a[1])*dz)/l));return math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz)
segs=[]
for e in road:
    g=[(p['lon']*KX,p['lat']*KZ) for p in e['geometry']]
    if min(p['lat'] for p in e['geometry'])<22.40:segs+=list(zip(g,g[1:]))
ox,oz=1335-91.8210*KX,990-22.3590*KZ
def cost(ox,oz):
    t=0
    for x,z in old[::9]:
        q=min(seg(x-ox,z-oz,a,b) for a,b in segs if abs(a[0]+ox-x)<260 and abs(a[1]+oz-z)<260) if any(abs(a[0]+ox-x)<260 and abs(a[1]+oz-z)<260 for a,b in segs) else 200
        t+=min(q,60)
    return t
st=64;best=cost(ox,oz)
while st>1:
    im=False
    for dx,dz in((st,0),(-st,0),(0,st),(0,-st)):
        c=cost(ox+dx,oz+dz)
        if c<best:best=c;ox+=dx;oz+=dz;im=True;break
    if not im:st/=2
print('fit mean error',round(best/len(old[::9]),1),'m')
T=lambda la,lo:(lo*KX+ox,la*KZ+oz)
def warp(p):# outside the city the way is shorter than in reality, but keeps its shape
    x,z=p
    if x<0:
        if z<-105:z=-105+(z+105)*.3
        if x<-1546:x=-1546+(x+1546)*.35
    elif z<-1290:z=-1290+(z+1290)*.3;x=1330+(x-1330)*(.6 if x<1330 else 1)
    return(x,z)
G=collections.defaultdict(list)
def add(W):
    for e in W:
        g=[(p['lat'],p['lon']) for p in e['geometry']]
        for a,b in zip(g,g[1:]):
            d=math.hypot((a[0]-b[0])*KZ,(a[1]-b[1])*KX);G[a].append((b,d));G[b].append((a,d))
add(road);RG=collections.defaultdict(list)
for e in rail:
    g=[(p['lat'],p['lon']) for p in e['geometry']]
    for a,b in zip(g,g[1:]):d=math.hypot((a[0]-b[0])*KZ,(a[1]-b[1])*KX);RG[a].append((b,d));RG[b].append((a,d))
def near(la,lo,H=G):return min(H,key=lambda p:math.hypot((p[0]-la)*KZ,(p[1]-lo)*KX))
def path(a,b,H=G):
    Q=[(0,a)];dist={a:0};pv={}
    while Q:
        d,u=heapq.heappop(Q)
        if u==b:break
        if d>dist[u]:continue
        for v,w in H[u]:
            if d+w<dist.get(v,1e18):dist[v]=d+w;pv[v]=u;heapq.heappush(Q,(d+w,v))
    if b not in dist:return None
    o=[b]
    while o[-1]!=a:o.append(pv[o[-1]])
    return o[::-1]
