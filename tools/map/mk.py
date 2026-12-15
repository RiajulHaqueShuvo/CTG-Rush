import json,math,collections
N=json.load(open('net.json'));P=json.load(open('pois.json',encoding='utf-8'))['elements'];S=.6
LA0,LO0=22.374,91.800;KX=111320*math.cos(math.radians(22.346));KZ=110900
r=lambda v:round(v*S,1)
def kind(t):
    a=t.get('amenity','');s=t.get('shop','');u=t.get('tourism','')
    if a in('hospital','clinic'):return 'hospital'
    if a=='doctors':return 'clinic'
    if a in('pharmacy','bank','fuel','police'):return a
    if a in('school','college','university','kindergarten'):return 'school'
    if a=='place_of_worship':return {'muslim':'mosque','hindu':'temple'}.get(t.get('religion'))
    if a in('restaurant','fast_food','cafe'):return 'food'
    if u in('hotel','guest_house'):return 'hotel'
    if s in('mall','supermarket','department_store'):return 'mall'
PR=['hospital','fuel','police','mosque','temple','mall','hotel','school','bank','clinic','pharmacy','food']
L=[]
for p in P:
    k=kind(p['tags'])
    if not k:continue
    la=p.get('lat') or p['center']['lat'];lo=p.get('lon') or p['center']['lon'];x,z=(lo-LO0)*KX,(LA0-la)*KZ
    d=min(math.dist((x,z),q) for e in N['edges'] for q in e['p'])
    if d<75:L.append((PR.index(k),k,x,z))
L.sort();out=[]
for _,k,x,z in L:
    if any(q[0]==k and math.dist((x,z),q[1:])<70 for q in out):continue
    out.append((k,x,z))
print(len(L),len(out),collections.Counter(o[0] for o in out))
D={'nodes':{k:[r(x),r(z)] for k,(x,z) in N['nodes'].items()},'edges':[[e['a'],e['b'],[v for x,z in e['p'] for v in(r(x),r(z))]] for e in N['edges']],'pois':[[k,r(x),r(z)] for k,x,z in out]}
import os
o=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','cng-run-map');os.makedirs(o,exist_ok=True)
open(o+'/map-data.js','w',encoding='utf-8').write('// Road lines and place positions: (c) OpenStreetMap contributors, Open Database License (ODbL). https://www.openstreetmap.org/copyright\n// Simplified and scaled to 60% of real length. x = east, z = south, metres.\nconst MAPD='+json.dumps(D,separators=(',',':'))+';\n')
print(os.path.getsize(o+'/map-data.js'))
