# Helpers to build CNG Run models in Blender from numbers. Game axes: x right, y up, front = -z. Blender: (x, -z, y).
import bpy,bmesh,math,json,base64,os,random
from mathutils import Vector,Matrix,Euler
from mathutils.bvhtree import BVHTree
PARTS=[]
def reset():
    PARTS.clear();bpy.ops.wm.read_factory_settings(use_empty=True)
def V(x,y,z):return Vector((x,-z,y))
def _obj(bm,col,smooth=True,bev=0,seg=2,ao=True):
    if len(bm.faces)>1:bmesh.ops.recalc_face_normals(bm,faces=bm.faces)# a single panel keeps the side it was given
    me=bpy.data.meshes.new('m');bm.to_mesh(me);bm.free();o=bpy.data.objects.new('o',me);bpy.context.scene.collection.objects.link(o)
    if bev:
        m=o.modifiers.new('b','BEVEL');m.width=bev;m.segments=seg;m.limit_method='ANGLE';m.angle_limit=math.radians(32);m.use_clamp_overlap=True
    PARTS.append([o,col,smooth,ao]);return o
def rot(p,r):return Euler((r[0],-r[2],r[1])).to_matrix()@p if r else p
def box(w,h,l,col,x,y,z,r=None,bev=0,seg=1,ao=True):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:v.co=rot(Vector((v.co.x*w,v.co.y*l,v.co.z*h)),r)+V(x,y,z)
    return _obj(bm,col,True,bev,seg,ao)
def poly(pts,col,ao=True,side=0):# one flat panel from game points, always turned to face away from the middle of the vehicle
    n=Vector((0,0,0));c=sum((Vector(p) for p in pts),Vector((0,0,0)))/len(pts)
    for i in range(len(pts)):n+=Vector(pts[i]).cross(Vector(pts[(i+1)%len(pts)]))
    if (n.y*side<0) if side else (n.x*c.x+n.z*c.z<0):pts=pts[::-1]
    bm=bmesh.new();bm.faces.new([bm.verts.new(V(*p)) for p in pts]);o=_obj(bm,col,False,0,1,ao);return o
LITE=[1.0]# below 1: fewer sides on round parts (the light copies for phones)
def tube(a,b,r0,r1,col,n=8,cap=True,ao=True):
    n=max(4,round(n*LITE[0]))
    a,b=V(*a),V(*b);d=b-a;q=d.to_track_quat('Z','Y').to_matrix();bm=bmesh.new();R=[]
    for p,r in((a,r0),(b,r1)):R.append([bm.verts.new(p+q@Vector((math.cos(t*2*math.pi/n)*r,math.sin(t*2*math.pi/n)*r,0))) for t in range(n)])
    for i in range(n):bm.faces.new((R[0][i],R[0][(i+1)%n],R[1][(i+1)%n],R[1][i]))
    if cap:bm.faces.new(R[0][::-1]);bm.faces.new(R[1])
    return _obj(bm,col,True,0,1,ao)
def loft(rings,col,n=8,power=2.0,cap=True):# rings: (x,y,z,rx,rz) stacked upwards or along any path; super-ellipse in the x/z plane
    n=max(5,round(n*LITE[0]))
    bm=bmesh.new();R=[]
    for x,y,z,rx,rz in rings:
        L=[]
        for t in range(n):
            a=t*2*math.pi/n+math.pi/n;c,s=math.cos(a),math.sin(a);e=2/power;L.append(bm.verts.new(V(x+math.copysign(abs(c)**e,c)*rx,y,z+math.copysign(abs(s)**e,s)*rz)))
        R.append(L)
    for A,B in zip(R,R[1:]):
        for i in range(n):bm.faces.new((A[i],A[(i+1)%n],B[(i+1)%n],B[i]))
    if cap:bm.faces.new(R[0][::-1]);bm.faces.new(R[-1])
    return _obj(bm,col)
def ball(x,y,z,rx,ry,rz,col,u=8,v=6,ymin=-1):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=u,v_segments=v,radius=1)
    if ymin>-1:bmesh.ops.delete(bm,geom=[q for q in bm.verts if q.co.z<ymin],context='VERTS')
    for q in bm.verts:q.co=V(x+q.co.x*rx,y+q.co.z*ry,z-q.co.y*rz)
    return _obj(bm,col)
def solid(prof,halfw,col,bev=0.04,seg=2,arches=(),ar=0.36,arch_w=0.3):# prof: (z,y) outline; halfw: function(y,z) -> half width
    bm=bmesh.new();zs=[p for p in prof];n=len(zs);L=[bm.verts.new(V(-1,y,z)) for z,y in zs];Rr=[bm.verts.new(V(1,y,z)) for z,y in zs]
    for i in range(n):bm.faces.new((L[i],L[(i+1)%n],Rr[(i+1)%n],Rr[i]))
    bm.faces.new(L[::-1]);bm.faces.new(Rr)
    for v in bm.verts:v.co.x*=halfw(v.co.z,-v.co.y)
    if arches:bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
    o=_obj(bm,col,True,0,1)
    for az in arches:
        c=bmesh.new();bmesh.ops.create_cone(c,cap_ends=True,segments=18,radius1=ar,radius2=ar,depth=6)
        for v in c.verts:v.co=Vector((v.co.z,v.co.x,v.co.y))+V(0,ar*0.9,az)
        bmesh.ops.recalc_face_normals(c,faces=c.faces)
        me=bpy.data.meshes.new('c');c.to_mesh(me);c.free();co=bpy.data.objects.new('c',me);bpy.context.scene.collection.objects.link(co);m=o.modifiers.new('x','BOOLEAN');m.operation='DIFFERENCE';m.object=co;m.solver='EXACT';co.hide_render=True;o['cut']=1
    if bev:
        m=o.modifiers.new('b','BEVEL');m.width=bev;m.segments=seg;m.limit_method='ANGLE';m.angle_limit=math.radians(28);m.use_clamp_overlap=True
    return o
def smooth_line(P,cut=0.2,cutmax=0.16,times=2):# round the corners of a closed outline (corner cutting), long straight parts stay straight
    for _ in range(times):
        Q=[];n=len(P)
        for i in range(n):
            a,b=P[i],P[(i+1)%n];l=math.hypot(b[0]-a[0],b[1]-a[1]) or 1;t=min(cut,cutmax/l)
            Q+=[(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),(b[0]-(b[0]-a[0])*t,b[1]-(b[1]-a[1])*t)]
        P=Q;cutmax*=0.45
    R=[P[0]]
    for p in P[1:]:
        if math.hypot(p[0]-R[-1][0],p[1]-R[-1][1])>0.018:R.append(p)
    return R
def shell(prof,halfw,col,edge=0.09,arches=(),ar=0.36,cut=0.2,cutmax=0.16):# like solid, but with a rounded outline and soft round side edges
    P=smooth_line(prof,cut,cutmax);n=len(P);A=sum(P[i][0]*P[(i+1)%n][1]-P[(i+1)%n][0]*P[i][1] for i in range(n));sg=1 if A>0 else -1
    N=[]
    for i in range(n):
        a,b=P[i-1],P[(i+1)%n];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy) or 1;N.append((-dy/l*sg,dx/l*sg))
    bm=bmesh.new();R=[]
    for s in(-1,1):
        for u,d in(((1.0,1.0),(0.992,0.62),(0.97,0.28),(0.93,0.07),(0.86,0.0)) if s<0 else ((0.86,0.0),(0.93,0.07),(0.97,0.28),(0.992,0.62),(1.0,1.0))):
            R.append([bm.verts.new(V(s*u*halfw(p[1],p[0]),p[1]+q[1]*edge*d,p[0]+q[0]*edge*d)) for p,q in zip(P,N)])
    for k in range(len(R)-1):
        for i in range(n):bm.faces.new((R[k][i],R[k][(i+1)%n],R[k+1][(i+1)%n],R[k+1][i]))
    bm.faces.new(R[0][::-1]);bm.faces.new(R[-1])
    if arches:bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
    o=_obj(bm,col,True,0,1)
    for az in arches:
        c=bmesh.new();bmesh.ops.create_cone(c,cap_ends=True,segments=20,radius1=ar,radius2=ar,depth=6)
        for v in c.verts:v.co=Vector((v.co.z,v.co.x,v.co.y))+V(0,ar*0.9,az)
        bmesh.ops.recalc_face_normals(c,faces=c.faces)
        me=bpy.data.meshes.new('c');c.to_mesh(me);c.free();co=bpy.data.objects.new('c',me);bpy.context.scene.collection.objects.link(co);m=o.modifiers.new('x','BOOLEAN');m.operation='DIFFERENCE';m.object=co;m.solver='EXACT';co.hide_render=True
    return o
def wheel(x,z,r,w,rim='#b9bec4',n=14,sp=5):
    n=max(n,18)
    s=1 if x>0 else -1;P=[(-w/2,r*0.86),(-w/2+w*0.14,r),(w/2-w*0.14,r),(w/2,r*0.86),(w/2,r*0.64)]
    bm=bmesh.new();R=[]
    for u,q in P:R.append([bm.verts.new(V(x+s*u,r+math.cos(t*2*math.pi/n)*q,z+math.sin(t*2*math.pi/n)*q)) for t in range(n)])
    for A,B in zip(R,R[1:]):
        for i in range(n):bm.faces.new((A[i],A[(i+1)%n],B[(i+1)%n],B[i]))
    _obj(bm,'#1b1b1d');tube((x+s*w*0.1,r,z),(x+s*w*0.24,r,z),r*0.65,r*0.65,'#2a2c2f',n);
    for k in range(sp):
        a=k*2*math.pi/sp;box(w*0.12,r*0.6,r*0.2,rim,x+s*w*0.34,r+math.cos(a)*r*0.33,z+math.sin(a)*r*0.33,(a,0,0))
    tube((x+s*w*0.3,r,z),(x+s*w*0.44,r,z),r*0.17,r*0.14,rim,8)
def hexc(h):return tuple(int(h[i:i+2],16) for i in(1,3,5))
def export(name,out,paint='P',ground=True,strength=0.75,rays=40,dist=1.1,flat=46,share=False):
    """ join, bake soft shade (ambient occlusion) per corner, write the game's compact format. paint = colour names that take the vehicle's paint ("P" or "P80" = 80 % bright) """
    dg=bpy.context.evaluated_depsgraph_get();tris=[];vs=[];fs=[]
    for o,col,sm,ao in PARTS:
        e=o.evaluated_get(dg);me=e.to_mesh();me.calc_loop_triangles();b=len(vs);co=[v.co.copy() for v in me.vertices];vs+=co
        fn=[p.normal.copy() for p in me.polygons];vf={}
        for p in me.polygons:
            for v in p.vertices:vf.setdefault(v,[]).append(p.index)
        cosA=math.cos(math.radians(flat+8))
        for t in me.loop_triangles:
            if t.area<1e-7:continue
            fs.append([b+i for i in t.vertices]);nn=[]
            for i in t.vertices:
                f0=fn[t.polygon_index]
                if sm:
                    s=Vector()
                    for q in vf[i]:
                        if fn[q].dot(f0)>cosA:s+=fn[q]*me.polygons[q].area
                    nn.append(s.normalized() if s.length>1e-9 else f0)
                else:nn.append(f0)
            tris.append(([co[i] for i in t.vertices],nn,col,ao))
        e.to_mesh_clear()
    if ground:
        b=len(vs);vs+=[Vector((-9,-9,0)),Vector((9,-9,0)),Vector((9,9,0)),Vector((-9,9,0))];fs+=[[b,b+1,b+2],[b,b+2,b+3]]
    bvh=BVHTree.FromPolygons(vs,fs);random.seed(1);dirs=[]
    for k in range(rays):
        u=(k+0.5)/rays;a=k*2.399963;r=math.sqrt(u);dirs.append(Vector((r*math.cos(a),r*math.sin(a),math.sqrt(1-u))))
    cache={}
    def ao_at(p,n):
        k=(round(p.x,3),round(p.y,3),round(p.z,3),round(n.x,1),round(n.y,1),round(n.z,1))
        if k in cache:return cache[k]
        q=n.to_track_quat('Z','Y').to_matrix();h=0
        for d in dirs:
            w=q@d;hit=bvh.ray_cast(p+n*0.012+w*0.004,w,dist)
            if hit[0] is not None:h+=1-0.55*(hit[3]/dist)
        cache[k]=v=max(0.0,1-strength*h/rays);return v
    SH={};pal=[];pi={};uv={};P=[];N=[];Cc=[];K=[];A=[];I=[]
    for co,nn,col,ao in tris:
        for p,n in zip(co,nn):
            # nudge towards the middle of the face, so corners that touch other parts do not go fully black
            mid=(co[0]+co[1]+co[2])/3;q=p.lerp(mid,0.06);a=ao_at(q,n) if ao else 1.0
            c,kk=(col,0) if col[0]=='#' else ('#cccccc',int(col[1:] or 100))
            if c not in pi:pi[c]=len(pal);pal.append(c)
            g=(p.x,p.z,-p.y);gn=(n.x,n.z,-n.y);key=(round(g[0],4),round(g[1],4),round(g[2],4),round(gn[0],2),round(gn[1],2),round(gn[2],2),pi[c],kk,0 if share else round(a*24))
            if key not in uv:uv[key]=len(P);P.append(g);N.append(gn);Cc.append(pi[c]);K.append(kk);A.append(int(a*255))
            elif share:SH.setdefault(uv[key],[A[uv[key]]]).append(int(a*255))
            I.append(uv[key])
    for i,q in SH.items():A[i]=int(sum(q)/len(q))# share=True: one soft shade per corner, half the file size
    assert len(P)<65536
    s=[max(abs(p[0]) for p in P) or 1,max(abs(p[1]) for p in P),max(abs(p[2]) for p in P)]
    import array
    b=lambda t,L:base64.b64encode(array.array(t,L).tobytes()).decode()
    out[name]=dict(s=[round(q,4) for q in s],p=b('h',[max(-32767,min(32767,round(p[j]/round(s[j],4)*32767))) for p in P for j in range(3)]),n=b('b',[round(max(-1,min(1,q))*127) for n in N for q in n]),c=b('B',Cc),k=b('B',K),a=b('B',A),pal=pal,body=0,i=b('H',I),wh=[])
    print('MODEL',name,'tris',len(I)//3,'verts',len(P),'size',[round(q,2) for q in s])
def shot(path,cam=(4.5,2.6,-5.5),at=(0,0.8,0),paint='#1f9d4a',w=700,h=420):
    """ quick workbench picture to check the shape """
    sc=bpy.context.scene;mats={}
    for o,col,sm,ao in PARTS:
        c=col if col[0]=='#' else paint;m=mats.get(c)
        if not m:m=mats[c]=bpy.data.materials.new(c);r=hexc(c);m.diffuse_color=[(q/255)**2.2 for q in r]+[1]
        o.data.materials.clear();o.data.materials.append(m)
    cd=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cd);sc.collection.objects.link(co);co.location=V(*cam);co.rotation_euler=(V(*at)-V(*cam)).to_track_quat('-Z','Y').to_euler();cd.lens=45;sc.camera=co
    sc.render.engine='BLENDER_WORKBENCH';sc.display.shading.light='STUDIO';sc.display.shading.color_type='MATERIAL';sc.display.shading.show_cavity=True;sc.display.shading.show_shadows=True;sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.filepath=path;sc.render.image_settings.file_format='PNG';bpy.ops.render.render(write_still=True)
