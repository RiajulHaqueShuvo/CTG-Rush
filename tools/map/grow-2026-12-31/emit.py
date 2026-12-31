import json,math
N=json.load(open('rail4.json'));s=open('orig-map-data.js',encoding='utf-8').read();head=s[:s.index('{')];tail=s[s.rindex('}')+1:];D=json.loads(s[s.index('{'):s.rindex('}')+1])
r=lambda v:round(v,1)
ends={}
for a,b,v in N['E']:ends.setdefault(a,v[0]);ends.setdefault(b,v[-1])
for k,p in ends.items():
    if k not in D['nodes']:D['nodes'][k]=[r(p[0]),r(p[1])]
for a,b,v in N['E']:v=[D['nodes'][a]]+v[1:-1]+[D['nodes'][b]];D['edges'].append([a,b,[r(c) for p in v for c in p]])
M=N['R']['main'];C=N['R']['cu']
j=max(i for i,p in enumerate(C) if min(math.hypot(p[0]-q[0],p[1]-q[1]) for q in M)<7)
D['rails']=[['main',[r(c) for p in M for c in p]],['cu',[r(c) for p in [min(M,key=lambda q:math.hypot(q[0]-C[j][0],q[1]-C[j][1]))]+C[j+3:] for c in p]]]
print('junction',C[j],j,len(C),{k:D['nodes'][k] for k in ends})
out=head+json.dumps(D,separators=(',',':'))+tail
open('C:/Users/shuvo/OneDrive/Desktop/Business/CTG-Game/cng-run/map-data.js','w',encoding='utf-8',newline='\n').write(out);print(len(s),'->',len(out))
