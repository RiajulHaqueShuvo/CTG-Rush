# Present-day cars for CTG Rush (own designs, no real brands). One smooth body skin from cross sections, not stacked boxes.
# blender -b -P modern.py -- <out folder>
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
GL='#18222d';BK='#15171a';HL='#fff6d8';TL='#e01410';CH='#c4c9ce';GY='#3a3d41';DK='#24272b'
def ip(T,z):# smooth table lookup: [(z,value)...]
    if z<=T[0][0]:return T[0][1]
    for (a,u),(b,v) in zip(T,T[1:]):
        if z<=b:
            t=(z-a)/(b-a);t=t*t*(3-2*t);return u+(v-u)*t
    return T[-1][1]
def skin(c):
    """ c: hw, zs, low (underside), sill, hood (body line), half (width table 0..1), cabin (cowl z, header z, rear roof z, rear base z), roof, top (glass half width at the roof) """
    hw=c['hw'];zs=c['zs'];cz,hz,rz,bz=c['cabin'];roof=c['roof'];n=len(zs);S=[]
    for z in zs:
        w=hw*ip(c['half'],z);lo=ip(c['low'],z);bl=ip(c['hood'],z);up=0
        if cz<z<bz:up=min(1,(z-cz)/(hz-cz)) if z<hz else min(1,max(0,(bz-z)/(bz-rz))) if z>rz else 1
        rf=ip(roof,z);h=bl+(rf-bl)*up;k=c.get('in',0.07)
        gx=w-k;gt=(w-k)-(c['tum'])*up
        mid=lo+(bl-lo)*0.45;cr=bl-(bl-lo)*0.2
        P=[(0,lo),(w*0.8,lo),(w*0.95,lo+0.05),(w*0.995,lo+0.2),(w,mid),(w*0.992,cr),(w*0.975,bl-0.045),(gx,bl+0.008)]
        if up>0.001:P+=[(gx-0.012,bl+0.03),(gt+0.012,h-0.1*up),(gt-0.008,h-0.055*up),(gt-0.07,h-0.014),(gt*0.55,h+0.012),(0,h+0.02)]
        else:P+=[(gx-0.03,bl+0.018),(w*0.8,bl+0.034),(w*0.72,bl+0.042),(w*0.6,bl+0.048),(w*0.35,bl+0.056),(0,bl+0.06)]
        S.append(P)
    m=len(S[0]);bm=bmesh.new();L=[[None]*m for _ in S];R=[[None]*m for _ in S]
    for i,z in enumerate(zs):
        bow=c.get('bow',0.16)
        for j,(x,y) in enumerate(S[i]):
            zz=z
            if i==0:zz+=bow*(x/hw)**2*1.3+c.get('rake',0.0)*(y-S[i][0][1])
            elif i==1:zz+=bow*0.7*(x/hw)**2
            if i==n-1:zz-=c.get('bowr',0.09)*(x/hw)**2*1.2+c.get('raker',0.0)*(y-S[i][0][1])
            if cz<z<bz and hz>z and j>=8:pass
            L[i][j]=bm.verts.new(V(-x,y,zz));R[i][j]=L[i][j] if x==0 else bm.verts.new(V(x,y,zz))
    cols=['P',GL,BK,GY,HL,TL,'P55',CH,'P88'];ci={q:k for k,q in enumerate(cols)}
    def col(i,j):
        a,b=zs[i],zs[i+1];mz=(a+b)/2
        if j==0:return BK
        if j==1:return BK
        if j==2:return c.get('clad','P55')
        if 8<=j<=9-0 and cz<mz<bz:
            if j==8:# side glass
                if mz<hz:return GL
                if mz>rz:return GL if c.get('quarter',1) else 'P'
                return ('P' if c.get('blank') else BK) if b-a<0.12 else ('P' if any(u<mz<v for u,v in c.get('blank',[])) else GL)
            return 'P'
        if j>=10 and (cz<mz<hz or (rz<mz<bz and not c.get('noback'))):return GL if j>=11 else 'P'
        return 'P'
    for M,f in((L,0),(R,1)):
        for i in range(n-1):
            for j in range(m-1):
                q=[M[i][j],M[i+1][j],M[i+1][j+1],M[i][j+1]];q=list(dict.fromkeys(q))
                if len(q)>2:
                    F=bm.faces.new(q if f else q[::-1]);F.material_index=ci.get(col(i,j),0);F.smooth=True
    for i in(0,n-1):# nose and tail closed by strips
        for j in range(m-1):
            q=list(dict.fromkeys([L[i][j],L[i][j+1],R[i][j+1],R[i][j]]))
            if len(q)>2:
                F=bm.faces.new(q);F.material_index=ci[BK] if j<2 else 0;F.smooth=True
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if bm.calc_volume(signed=True)<0:bmesh.ops.reverse_faces(bm,faces=bm.faces)# the cut for the wheels needs the outside to face out
    cr=bm.edges.layers.float.new('crease_edge')
    for i in range(n):
        for M in(L,R):
            for j in(5,7,8,9):
                if i<n-1:
                    e=bm.edges.get((M[i][j],M[i+1][j]))
                    if e:e[cr]=0.55 if j!=5 else 0.35
    for i in(0,n-1):
        for M in(L,R):
            for j in range(m-1):
                e=bm.edges.get((M[i][j],M[i][j+1]))
                if e:e[cr]=0.35
    me=bpy.data.meshes.new('skin');bm.to_mesh(me);bm.free();o=bpy.data.objects.new('skin',me);bpy.context.scene.collection.objects.link(o)
    for q in cols:
        mt=bpy.data.materials.get(q) or bpy.data.materials.new(q);me.materials.append(mt)
    s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=c.get('sub',1);s.subdivision_type='CATMULL_CLARK'
    for az in c['axles']:# wheel arches
        b=bmesh.new();bmesh.ops.create_cone(b,cap_ends=True,segments=18 if LITE[0]>0.9 else 10,radius1=c['r']*1.19,radius2=c['r']*1.19,depth=6)
        for v in b.verts:v.co=Vector((v.co.z,v.co.x,v.co.y))+V(0,c['r']*0.98,az)
        bmesh.ops.recalc_face_normals(b,faces=b.faces);mc=bpy.data.meshes.new('c');b.to_mesh(mc);b.free();mc.materials.append(bpy.data.materials.get(BK));co=bpy.data.objects.new('c',mc);bpy.context.scene.collection.objects.link(co)
        m2=o.modifiers.new('x','BOOLEAN');m2.operation='DIFFERENCE';m2.object=co;m2.solver='FLOAT';m2.material_mode='TRANSFER';co.hide_render=True
    PARTS.append([o,'*',True,True]);return o
def split_skin():# the exporter wants one colour per object: cut the finished skin by material
    dg=bpy.context.evaluated_depsgraph_get()
    for P in list(PARTS):
        if P[1]!='*':continue
        PARTS.remove(P);o=P[0];e=o.evaluated_get(dg);me=bpy.data.meshes.new_from_object(e);mats=[q.name for q in me.materials]
        o2=bpy.data.objects.new('s',me);bpy.context.scene.collection.objects.link(o2);o.hide_render=True
        PARTS.append([o2,mats,True,True])
_export=export
def export2(name,out,**k):# same as lib.export but a part may carry several colours
    split_skin();import lib
    dg=None;new=[]
    for P in PARTS:
        if isinstance(P[1],list):
            o,mats,sm,ao=P;me=o.data;by={}
            # normals of the whole skin are kept: the colour patches must not show a seam
            for c in set(mats):
                b=bmesh.new();b.from_mesh(me);idx=[i for i,q in enumerate(mats) if q==c];bmesh.ops.delete(b,geom=[f for f in b.faces if f.material_index not in idx],context='FACES')
                if not len(b.faces):b.free();continue
                m3=bpy.data.meshes.new('p');b.to_mesh(m3);b.free();q=bpy.data.objects.new('p',m3);bpy.context.scene.collection.objects.link(q);new.append([q,c,sm,ao])
            o.hide_render=True
        else:new.append(P)
    PARTS[:]=new;_export(name,out,share=True,**k)
def rimwheel(x,z,r,w,rim='#c9cdd2',sp=5):# low tyre, big alloy wheel
    L=LITE[0]<0.9;n=10 if L else 20;s=1 if x>0 else -1;P=[(-w/2,r*0.8),(-w/2+0.02,r*0.97),(-w*0.3,r),(w*0.3,r),(w/2-0.02,r*0.97),(w/2,r*0.8),(w/2-0.012,r*0.73)]
    if L:P=[(-w/2,r),(w/2,r),(w/2,r*0.73)]
    bm=bmesh.new();R=[]
    for u,q in P:R.append([bm.verts.new(V(x+s*u,r+math.cos(t*2*math.pi/n)*q,z+math.sin(t*2*math.pi/n)*q)) for t in range(n)])
    for A,B in zip(R,R[1:]):
        for i in range(n):bm.faces.new((A[i],A[(i+1)%n],B[(i+1)%n],B[i]))
    lib_obj(bm,'#17181a');tube((x+s*w*0.2,r,z),(x+s*w*0.3,r,z),r*0.73,r*0.73,'#22252a',n)
    if L:tube((x+s*w*0.3,r,z),(x+s*w*0.42,r,z),r*0.6,r*0.5,rim,7);return
    for k in range(sp):
        a=k*2*math.pi/sp
        for d in(-0.13,0.13):box(w*0.1,r*0.62,r*0.09,rim,x+s*w*0.4,r+math.cos(a+d)*r*0.4,z+math.sin(a+d)*r*0.4,(a+d*0.4,0,0))
    tube((x+s*w*0.36,r,z),(x+s*w*0.47,r,z),r*0.15,r*0.12,rim,8);tube((x+s*w*0.3,r,z),(x+s*w*0.46,r,z),r*0.74,r*0.7,rim,n,False)
from lib import _obj as lib_obj
def finish(c,o={}):
    hw=c['hw'];zs=c['zs'];f,b=zs[0],zs[-1];r=c['r'];L=LITE[0]<0.9;cz,hz,rz,bz=c['cabin']
    wf=hw*c['half'][0][1];wb=hw*c['half'][-1][1];hy=o['hy'];ty=o['ty'];bow=c.get('bow',0.16);rk=c.get('rake',0)
    nz=lambda x,y:f+bow*(x/hw)**2*1.25+rk*(y-ip(c['low'],f))# nose surface
    tz=lambda x,y:b-c.get('bowr',0.09)*(x/hw)**2*1.15-c.get('raker',0)*(y-ip(c['low'],b))
    for s in(-1,1):
        # slim LED head lamps that wrap round the corner, day light strip, fog lamp corner
        lw,lh=o.get('lamp',(0.42,0.11));x=s*(wf-lw/2-0.0);yaw=-s*math.atan(2*bow*1.25*x/hw/hw*s);zc=nz(x,hy)
        box(lw,lh,0.1,BK,x,hy,zc+0.02,(0,yaw,-s*0.07 if not L else 0),0 if L else 0.02)
        box(lw*0.8,lh*0.42,0.03,HL,x+s*0.02,hy+lh*0.1,zc-0.032,(0,yaw,-s*0.07),0,1,False)
        if not L:
            box(lw*0.86,0.016,0.03,'#ffffff',x+s*0.01,hy-lh*0.38,zc-0.034,(0,yaw,-s*0.07),0,1,False)
            box(0.24,0.1,0.06,BK,s*(wf-0.16),o.get('fy',0.42),nz(wf-0.16,0.42)+0.005,(0,yaw,0),0.015);tube((s*(wf-0.16),o.get('fy',0.42),nz(wf-0.16,0.42)-0.03),(s*(wf-0.16),o.get('fy',0.42),nz(wf-0.16,0.42)+0.0),0.035,0.035,HL,7,True,False)
        # tail lamps
        tw,th=o.get('tail',(0.4,0.11));x=s*(wb-tw/2);zc=tz(x,ty);ya=s*0.16;box(tw,th,0.08,TL,x,ty,zc-0.006,(0,ya,0),0 if L else 0.018,1,False)
        if not L:box(tw*0.8,th*0.2,0.03,'#ff8a7a',x,ty+th*0.12,zc+0.03,(0,ya,0),0,1,False);box(0.1,0.05,0.03,'#ff9a1c',x-s*tw*0.25,ty-th*0.25,zc+0.034,(0,ya,0),0,1,False)
        # mirror, handles, door gaps
        my=ip(c['hood'],cz)+0.12;box(0.19,0.13,0.11,'P',s*(hw+0.075),my,cz+0.42,(0,-s*0.2,0),0 if L else 0.035,2);box(0.1,0.03,0.05,BK,s*(hw-0.01),my-0.05,cz+0.42)
        if L:continue
        box(0.15,0.09,0.012,'#8fa3b5',s*(hw+0.075),my,cz+0.48)
        for q in o['doors']:
            y0,y1=ip(c['low'],q)+0.2,ip(c['hood'],q)-0.05;wq=hw*ip(c['half'],q);box(0.014,y1-y0,0.013,'P30',s*(wq-0.004),(y0+y1)/2,q)
        for q in o['handles']:
            wq=hw*ip(c['half'],q);box(0.03,0.028,0.19,o.get('hc','P80'),s*(wq-0.002),ip(c['hood'],q)-0.15,q,None,0.01)
    # grille, lower intake, plates, bumper skirt, shark fin
    gw,gh,gy=o['grille'];box(gw,gh,0.06,BK,0,gy,nz(gw*0.25,gy)+0.012,None,0 if L else 0.03,2)
    if not L:
        for k in range(o.get('bars',4)):box(gw*0.92,0.012,0.03,o.get('gc',CH),0,gy-gh/2+(k+0.5)*gh/o.get('bars',4),nz(gw*0.25,gy)-0.022)
        box(0.13,0.07,0.03,CH,0,o.get('by',gy+gh*0.1),nz(0,gy)-0.03,None,0.012)
        box(0.05,0.07,0.17,'P',0,ip(c['roof'],rz)+0.045,rz-0.12,(-0.25,0,0),0.015)
    iw,ih,iy=o['intake'];box(iw,ih,0.06,BK,0,iy,nz(iw*0.3,iy)+0.008,None,0 if L else 0.02)
    box(0.5,0.12,0.015,'#f2f2ee',0,o.get('py',0.5),nz(0.1,0.5)-0.035);box(0.5,0.12,0.02,'#f2f2ee',0,o.get('pyr',0.72),tz(0,o.get('pyr',0.72))+0.012)
    box(2*wb*0.7,0.13,0.07,BK,0,0.38 if not o.get('ry') else o['ry'],tz(wb*0.55,0.4)-0.012,None,0 if L else 0.03)
    if o.get('bar'):box(2*wb-0.5,0.035,0.05,TL,0,ty+0.01,tz(0.2,ty)-0.0,None,0,1,False)
    if not L:
        for a in c['axles']:
            for s in(-1,1):
                n=12
                for k in range(n):
                    t0,t1=[math.radians(-8+196*q/n) for q in(k,k+1)];R0=r*1.2;y0,y1=r*0.98+math.sin(t0)*R0,r*0.98+math.sin(t1)*R0
                    if min(y0,y1)<ip(c['low'],a)+0.02:continue
                    wx=hw*ip(c['half'],a)*0.985;poly([(s*wx,y0,a+math.cos(t0)*R0),(s*wx,y1,a+math.cos(t1)*R0),(s*(wx-0.16),y1,a+math.cos(t1)*R0*0.99),(s*(wx-0.16),y0,a+math.cos(t0)*R0*0.99)],BK)
    for a in c['axles']:
        tube((-hw*0.78,r,a),(hw*0.78,r,a),r*0.75,r*0.75,BK,10)
        for s in(-1,1):rimwheel(s*(hw-0.125),a,r,0.22,o.get('rim','#c9cdd2'),o.get('sp',5))
def sedan(out,nm='v-sedan'):
    reset();c=dict(hw=0.91,r=0.335,axles=(-1.38,1.36),zs=[-2.33,-2.26,-2.05,-1.72,-1.38,-1.02,-0.9,-0.55,-0.2,0.08,0.3,0.36,0.75,1.0,1.06,1.35,1.72,1.95,2.16,2.27,2.33],
        half=[(-2.33,0.8),(-2.05,0.93),(-1.5,0.985),(-0.5,1.0),(1.3,1.0),(1.9,0.965),(2.33,0.84)],low=[(-2.33,0.27),(-1.9,0.2),(1.9,0.22),(2.33,0.36)],hood=[(-2.33,0.66),(-2.05,0.78),(-1.5,0.88),(-0.9,0.965),(0.3,0.985),(1.5,1.03),(2.05,1.05),(2.33,1.0)],
        cabin=(-1.0,0.02,0.98,1.86),roof=[(-1.0,1.0),(0.0,1.43),(0.45,1.455),(0.98,1.42),(1.9,1.05)],tum=0.19,bow=0.2,bowr=0.1,rake=0.08)
    skin(c);finish(c,dict(hy=0.68,ty=0.87,lamp=(0.46,0.1),tail=(0.5,0.1),bar=1,grille=(0.95,0.2,0.58),intake=(1.25,0.1,0.34),doors=[-0.72,0.3,0.93],handles=[0.14,0.78],py=0.45,pyr=0.66));export2(nm,out)
def suv(out,nm='v-suv'):
    reset();c=dict(hw=0.95,r=0.385,axles=(-1.4,1.38),clad='#24272b',zs=[-2.28,-2.2,-2.0,-1.7,-1.4,-1.12,-0.98,-0.65,-0.35,0.0,0.24,0.3,0.7,1.1,1.16,1.5,1.72,1.95,2.12,2.24,2.3],
        half=[(-2.28,0.86),(-2.0,0.95),(-1.5,0.99),(-0.5,1.0),(1.5,1.0),(2.0,0.97),(2.3,0.89)],low=[(-2.28,0.36),(-1.9,0.28),(1.9,0.28),(2.3,0.42)],hood=[(-2.28,0.9),(-2.0,0.99),(-1.5,1.05),(-0.98,1.1),(0.3,1.12),(1.5,1.16),(2.3,1.15)],
        cabin=(-1.08,-0.3,1.68,2.26),roof=[(-1.1,1.1),(-0.35,1.66),(0.3,1.715),(1.68,1.68),(2.3,1.2)],tum=0.16,bow=0.15,bowr=0.07,rake=0.03)
    skin(c);finish(c,dict(hy=0.86,ty=0.98,lamp=(0.44,0.1),tail=(0.4,0.13),bar=1,grille=(1.02,0.28,0.77),bars=5,intake=(1.3,0.13,0.45),doors=[-0.72,0.24,0.9],handles=[0.08,0.74],fy=0.56,py=0.6,pyr=0.82,ry=0.5,rim='#b6bbc1'))
    for s in(-1,1):box(0.035,0.06,1.25,CH,s*0.66,1.7,0.72,None,0.012)
    box(1.1,0.05,0.26,'P',0,1.655,1.78,(0.12,0,0),0.015);export2(nm,out)
VAN=dict(hw=0.94,r=0.345,axles=(-1.62,1.55),zs=[-2.55,-2.48,-2.3,-2.05,-1.72,-1.35,-1.05,-0.6,-0.54,0.0,0.55,0.61,1.1,1.6,1.66,2.1,2.4,2.52,2.56],half=[(-2.55,0.86),(-2.25,0.95),(-1.6,1.0),(2.3,1.0),(2.56,0.95)],low=[(-2.55,0.34),(-2.2,0.26),(2.2,0.26),(2.56,0.38)],
        hood=[(-2.55,0.86),(-2.3,0.98),(-2.0,1.08),(-1.5,1.12),(2.56,1.12)],cabin=(-2.14,-1.2,2.34,2.54),roof=[(-2.2,1.15),(-1.25,1.9),(-0.6,1.98),(2.3,1.98),(2.56,1.9)],tum=0.1,bow=0.15,bowr=0.04,rake=0.04)
def van(out,amb=False):
    reset();c=dict(VAN);nm='v-amb' if amb else 'v-micro'
    if amb:c['blank']=[(-0.5,0.55),(0.61,2.3)];c['roof']=[(-2.2,1.15),(-1.25,1.92),(-0.6,2.1),(2.3,2.12),(2.56,2.02)]
    skin(c);finish(c,dict(hy=0.87,ty=1.15,lamp=(0.4,0.14),tail=(0.11,0.52),grille=(0.9,0.13,0.84),bars=2,intake=(1.3,0.16,0.48),doors=[-1.16,-0.56,0.6],handles=[-0.72,-0.35],fy=0.58,py=0.64,pyr=0.72,ry=0.44))
    L=LITE[0]<0.9
    if amb:
        for s in(-1,1):
            for k in range(11):box(0.012,0.15,0.44,'#c62828' if k%2 else '#e8f23a',s*0.947,0.82,-2.0+k*0.44)
            box(0.014,0.5,0.16,'#c62828',s*0.9,1.52,1.1,(0,0,s*0.1));box(0.014,0.16,0.5,'#c62828',s*0.9,1.52,1.1,(0,0,s*0.1))
        box(1.3,0.1,0.26,'#d8dadc',0,2.04,-0.95,None,0.03);box(0.52,0.12,0.24,'#e01410',-0.36,2.14,-0.95,None,0 if L else 0.03,2,False);box(0.52,0.12,0.24,'#2f6bff',0.36,2.14,-0.95,None,0 if L else 0.03,2,False)
    else:
        for s in(-1,1):box(0.014,0.025,3.0,'P55',s*0.944,0.98,0.75)
    export2(nm,out)
def pickup(out,police=False):
    reset();c=dict(hw=0.95,r=0.4,axles=(-1.72,1.6),clad='#24272b',noback=0,zs=[-2.68,-2.6,-2.4,-2.05,-1.72,-1.4,-1.25,-0.95,-0.62,-0.3,-0.02,0.04,0.4,0.72,0.95,1.05,1.3,1.6,1.9,2.3,2.58,2.66],
        half=[(-2.68,0.88),(-2.4,0.96),(-1.8,1.0),(2.4,1.0),(2.66,0.97)],low=[(-2.68,0.42),(-2.3,0.34),(2.3,0.38),(2.66,0.5)],hood=[(-2.68,0.96),(-2.4,1.05),(-1.8,1.1),(-1.25,1.14),(0.9,1.16),(2.66,1.18)],
        cabin=(-1.34,-0.55,0.74,1.0),roof=[(-1.35,1.14),(-0.6,1.7),(0.0,1.765),(0.74,1.74),(1.0,1.6)],tum=0.15,bow=0.13,bowr=0.02,rake=0.02)
    skin(c);finish(c,dict(hy=0.93,ty=0.98,lamp=(0.4,0.13),tail=(0.14,0.34),grille=(1.0,0.3,0.84),bars=4,gc=GY if not police else CH,intake=(1.3,0.14,0.52),doors=[-1.02,0.01,0.96],handles=[-0.16,0.82],fy=0.62,py=0.66,pyr=0.72,ry=0.58,rim='#9ea4aa',sp=6))
    L=LITE[0]<0.9;box(1.56,0.04,1.5,'#1d1f22',0,1.235,1.82);box(1.9,0.06,0.03,'P75',0,1.0,2.67)
    for s in(-1,1):
        box(0.1,0.1,1.62,'P' if not police else 'P',s*0.87,1.25,1.82,None,0 if L else 0.03)
        if police:
            box(0.014,0.16,3.6,'#f4f4f1',s*0.953,0.86,0.1)
            if not L:
                tube((s*0.82,1.25,1.1),(s*0.82,1.85,1.1),0.025,0.025,CH,6);tube((s*0.82,1.25,2.5),(s*0.82,1.7,2.5),0.025,0.025,CH,6);tube((s*0.82,1.85,1.1),(s*0.82,1.7,2.5),0.025,0.025,CH,6)
            box(0.3,0.1,1.3,GY,s*0.45,1.45,1.8,None,0 if L else 0.02)
    box(1.66,0.1,0.08,'P' if not police else 'P',0,1.25,2.6,None,0 if L else 0.03)
    if police:
        box(1.3,0.06,0.3,'#26282b',0,1.8,-0.1);box(0.54,0.13,0.25,'#e01410',-0.36,1.88,-0.1,None,0 if L else 0.03,2,False);box(0.54,0.13,0.25,'#2f6bff',0.36,1.88,-0.1,None,0 if L else 0.03,2,False)
    elif not L:
        for s in(-1,1):tube((s*0.8,1.25,1.12),(s*0.66,1.72,1.02),0.03,0.03,BK,6)
        tube((-0.66,1.72,1.02),(0.66,1.72,1.02),0.03,0.03,BK,6)
    export2('v-police' if police else 'v-pickup',out)
def light(f,nm,O):# far copy: no smoothing step, few details
    T={};LITE[0]=0.5;import lib
    global skin;full=skin;skin=lambda c:full(dict(c,sub=0))
    try:f(T)
    finally:LITE[0]=1.0;skin=full
    O[nm+'-l']=T[nm]
if __name__=='__main__':
    O={};A=sys.argv[sys.argv.index('--')+1:];T=A[0];W=A[1].split(',') if len(A)>1 else None
    for n,f,c in(('sedan',sedan,'#9b1c1c'),('suv',suv,'#dcdcdc'),('micro',van,'#e9e9e9'),('amb',lambda o:van(o,True),'#f4f4f1'),('pickup',pickup,'#1f5fa8'),('police',lambda o:pickup(o,True),'#1c3f94')):
        if W and n not in W:continue
        f(O);shot(T+'/n_'+n+'.png',(4.4,2.1,-5.4),(0,0.75,0),c,620,380)
        cd=(-4.4,2.3,5.4);shot(T+'/n_'+n+'_b.png',cd,(0,0.75,0),c,620,380);light(f,'v-'+n,O)
    json.dump(O,open(T+'/modern%s.json'%('_'+A[1].replace(',','') if W else ''),'w'))
