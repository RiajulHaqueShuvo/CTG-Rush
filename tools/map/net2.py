import json,sys,math,re
sys.stdout.reconfigure(encoding='utf-8')
src=open('../net.py',encoding='utf-8').read()
src=src.replace("json.load(open('roads.json',encoding='utf-8'))['elements']","json.load(open('all.json',encoding='utf-8'))['elements']",1)
pre=src[:src.index("q=lambda x,y")]
exec(pre.split('\nFLY=')[0])
def lon(w):
    g=w['geometry'];return sum(math.dist(xy(a['lat'],a['lon']),xy(b['lat'],b['lon'])) for a,b in zip(g,g[1:]))
def isfly(w):
    t=w['tags'];n=(t.get('name:en') or t.get('name') or '')
    return bool(re.search('Elevat|Flyover|Expressway|ফ্লাইওভার|এক্সপ্রেস',n+t.get('name',''))) or (t.get('bridge') and lon(w)>220)
R=[w for w in R if not isfly(w)]
exec('FLY='+pre.split('\nFLY=')[1])
old=json.load(open('../net.json'));ND=dict(old['nodes'])
E=lambda px,py:(px/.3+2200,py/.3);S=lambda px,py:(px/.14-3700,py/.14+5600)
# strand: the point of the old Strand Road line where Sadarghat's road comes in
NEW={'panch':E(410,362),'bahaddar':E(667,203),'terminal':E(850,221),'muradpur':(3397,553),'chawk':E(497,525),'siraj':E(555,520),'goni':E(462,777),'jamal':E(388,865),'cheragi':E(379,1005),'ander':E(475,1057),'newmkt':E(345,1332),'kotwali':E(475,1345),'sadar':E(285,1605),
 'customs':S(543,153),'bandar':S(393,330),'epz':S(261,468),'kathgar':S(410,1030),'npat':S(478,1249),'nb':S(434,1311),'beach':S(412,1308),'naval':S(497,1387),'airport':S(770,1300)}
ND.update(NEW)
ED=[('gate2','muradpur'),('bahaddar','terminal'),('muradpur','bahaddar'),('medical','panch'),('muradpur','panch'),('panch','chawk'),('prabartak','chawk'),('chawk','siraj'),('bahaddar','siraj'),('siraj','ander'),('chawk','goni'),('goni','jamal'),('kazir','jamal'),('jamal','cheragi'),('cheragi','ander'),
 ('kazir','newmkt'),('station','newmkt'),('newmkt','kotwali'),('ander','kotwali'),('newmkt','sadar'),('sadar','barik'),('barik','customs'),('customs','bandar'),('bandar','epz'),('epz','kathgar'),('kathgar','beach'),('kathgar','npat'),('npat','nb'),('beach','naval'),('naval','airport')]
body=src[src.index("out={'nodes':ND"):src.index("print('total'")]
exec(body)

EG={(e['a'],e['b']):e['p'] for e in old['edges']};EG.update({(e['a'],e['b']):e['p'] for e in out['edges']})
A=EG.pop(('majhir','barik'));B=EG.pop(('sadar','barik'));i=next(i for i,p in enumerate(A) if all(min(math.dist(q,r) for r in B)<14 for q in A[i:]));J=A[i];j=min(range(len(B)),key=lambda j:math.dist(B[j],J));ND['strand']=J
print('strand',J,i,len(A));EG[('majhir','strand')]=A[:i+1];EG[('strand','barik')]=A[i:];b=B[:j];
EG[('sadar','strand')]=b[:-4]+[((b[-4][0]*(4-k)+J[0]*k)/4,(b[-4][1]*(4-k)+J[1]*k)/4) for k in range(5)]
q=EG.pop(('npat','nb'));bb=ND['beach'];EG[('npat','beach')]=q+[(q[-1][0]+(bb[0]-q[-1][0])*k/4,q[-1][1]+(bb[1]-q[-1][1])*k/4) for k in range(1,5)];ND.pop('nb')
BK=ND['barik'];sq=lambda p:(BK[0]+(p[0]-BK[0])*.4167,BK[1]+(p[1]-BK[1])*.4167)
SO={'customs','bandar','epz','kathgar','beach','naval','airport','npat'}
for k in SO:ND[k]=sq(ND[k])
for k in EG:
    if SO&set(k):EG[k]=[sq(p) for p in EG[k]]
out={'nodes':ND,'edges':[{'a':a,'b':b,'p':p} for (a,b),p in EG.items()]};print('edges',len(EG),'km',sum(res(p,9)[1] for p in EG.values())*.6/1000)
json.dump(out,open('new.json','w'))
L=[(k,res(p,max(4,int(res(p,9)[1]*.6/6)))[0]) for k,p in EG.items()]
for i,(k,p) in enumerate(L):
    for k2,q in L[i+1:]:
        c=[ (a,min(math.dist(a,b) for b in q)*.6) for a in p];com=[ND[n] for n in set(k)&set(k2)]
        n=sum(1 for a,d in c if d<24 and all(math.dist(a,m)*.6>50 for m in com))
        if n:print('NEAR',k,k2,n*6,'m')
sys.exit()
from PIL import Image,ImageDraw
for f,x0,z0,s in(('east.png',2200,0,.3),('south.png',-3700,5600,.14)):
    im=Image.open(f);d=ImageDraw.Draw(im)
    for e in out['edges']:d.line([((x-x0)*s,(z-z0)*s) for x,z in e['p']],fill='black',width=3)
    for e in old['edges']:d.line([((x-x0)*s,(z-z0)*s) for x,z in e['p']],fill='cyan',width=3)
    for k,(x,z) in ND.items():d.ellipse([(x-x0)*s-6,(z-z0)*s-6,(x-x0)*s+6,(z-z0)*s+6],outline='black',width=3);d.text(((x-x0)*s+9,(z-z0)*s-14),k,fill='black')
    im.save('n_'+f)
