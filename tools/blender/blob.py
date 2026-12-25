import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils import noise
# soft shade for the models that came from other people (CNG, rickshaw, Kenney trucks): python blob.py -- kcars.js outdir names...
if __name__=='__main__':
    i=sys.argv.index('--');src,T=sys.argv[i+1:i+3];names=sys.argv[i+3:];s=open(src,encoding='utf-8').read();import re,array
    out={}
    for nm in names:
        j=s.index('"'+nm+'":{')+len(nm)+3;d=json.JSONDecoder().raw_decode(s[j:])[0]
        def dec(t,k):a=array.array(t);a.frombytes(base64.b64decode(d[k]));return a
        p,n,ix=dec('h','p'),dec('b','n'),dec('H','i');S=d['s'];P=[Vector((p[q]/32767*S[0],-p[q+2]/32767*S[2],p[q+1]/32767*S[1])) for q in range(0,len(p),3)];N=[Vector((n[q],-n[q+2],n[q+1])).normalized() for q in range(0,len(n),3)]
        sc=S[1]/1.6;F=[list(ix[q:q+3]) for q in range(0,len(ix),3)];b=len(P);g=9*sc;V2=P+[Vector((-g,-g,0)),Vector((g,-g,0)),Vector((g,g,0)),Vector((-g,g,0))];bvh=BVHTree.FromPolygons(V2,F+[[b,b+1,b+2],[b,b+2,b+3]])
        dirs=[]
        for k in range(32):u=(k+.5)/32;a=k*2.399963;r=math.sqrt(u);dirs.append(Vector((r*math.cos(a),r*math.sin(a),math.sqrt(1-u))))
        A=[];D=0.8*sc
        for q,nn in zip(P,N):
            if nn.length<0.5:A.append(255);continue
            m=nn.to_track_quat('Z','Y').to_matrix();h=0
            for e in dirs:
                w=m@e;t=bvh.ray_cast(q+nn*0.02*sc+w*0.01*sc,w,D)
                if t[0] is not None:h+=1-0.55*(t[3]/D)
            A.append(int(255*max(0.25,1-0.7*h/32)))
        out[nm]=base64.b64encode(bytes(A)).decode();print('AO',nm,len(A),sum(A)//len(A))
    json.dump(out,open(T+'/ao.json','w'))
