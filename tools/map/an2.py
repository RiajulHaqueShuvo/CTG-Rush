import json,sys,math
sys.stdout.reconfigure(encoding='utf-8')
from PIL import Image,ImageDraw
R=json.load(open('roads.json',encoding='utf-8'))['elements'];P=json.load(open('pois.json',encoding='utf-8'))['elements']
S=.4;LA0,LO0=22.374,91.800
X=lambda lo:(lo-LO0)*111320*math.cos(math.radians(22.346));Z=lambda la:(LA0-la)*110900
W,H=int(X(91.832)*S),int(Z(22.318)*S)
im=Image.new('RGB',(W,H),'white');d=ImageDraw.Draw(im)
C={'trunk':('red',4),'primary':('orange',4),'secondary':('blue',3),'tertiary':('green',2)}
for w in R:
    h=w['tags']['highway'].split('_')[0];c,k=C.get(h,('#cccccc',1))
    if w['tags'].get('bridge'):c='magenta' if k>1 else c
    d.line([(X(g['lon'])*S,Z(g['lat'])*S) for g in w['geometry']],fill=c,width=k)
im.save('map.png');print(W,H)
print([ (p['tags'].get('name:en') or p['tags'].get('name'),round(X(p.get('lon') or p['center']['lon'])),round(Z(p.get('lat') or p['center']['lat']))) for p in P if p['tags'].get('place') or p['tags'].get('railway')=='station' or p['tags'].get('amenity')=='hospital' or p['tags'].get('leisure')=='stadium'])
