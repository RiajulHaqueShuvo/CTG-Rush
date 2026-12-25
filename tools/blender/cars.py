import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
GL='#1d2a38';BK='#17181a';HL='#fff6d8';TL='#e01410';CH='#c4c9ce';GY='#3a3d41'
def lerpP(P,y):# z of a slanted line at height y
    (z0,y0),(z1,y1)=P;return z0+(z1-z0)*(y-y0)/(y1-y0)
def car(name,out,W,body,cab,belt,roof,tum,axles,r,o={}):
    """ body: side outline of the lower body (z,y); cab: 4 corners of the glass house: front-bottom, front-top, rear-top, rear-bottom """
    hw=W/2;fz=min(p[0] for p in body);bz=max(p[0] for p in body);L=bz-fz
    def bw(y,z):# narrower at the nose, tail, sill and shoulder
        e=max(0,(abs(z-(fz+bz)/2)/(L/2)-0.72)/0.28);k=1-0.13*e*e if not o.get('boxy') else 1-0.03*e*e
        return hw*k*(1-0.045*max(0,(belt-0.28-y)/0.3)*(0 if o.get('boxy') else 1))*(0.965 if y>belt-0.03 else 1)
    pc=o.get('paint','P');shell(body,bw,pc,0.1 if not o.get('boxy') else 0.075,axles,r*1.17,0.22,0.2)
    for a in axles:tube((-hw*0.8,r*1.05,a),(hw*0.8,r*1.05,a),r*1.16,r*1.16,BK,14)
    A,B,C,D=cab;cw=lambda y,z=0:hw*(0.9-(y-belt)/(roof-belt)*tum)
    shell([A,B,C,D],lambda y,z:cw(y),pc,0.07,(),0.3,0.12,0.1)
    # glass panels a little outside the painted shell
    ins=0.055;y0=belt+0.055;y1=roof-0.085
    f0=lerpP((A,B),y0)+0.09;f1=lerpP((A,B),y1)+0.11;b0=lerpP((D,C),y0)-0.09;b1=lerpP((D,C),y1)-0.11
    cuts=o.get('posts',[0.1]);xs=[None]+cuts+[None]
    for s in(-1,1):
        for i in range(len(xs)-1):
            l,q=xs[i],xs[i+1];z0a=f0 if l is None else l+0.035;z1a=f1 if l is None else l+0.035;z0b=b0 if q is None else q-0.035;z1b=b1 if q is None else q-0.035
            P=[(s*(cw(y0)+0.006),y0,z0a),(s*(cw(y0)+0.006),y0,z0b),(s*(cw(y1)+0.006),y1,z1b),(s*(cw(y1)+0.006),y1,z1a)]
            if z1b-z1a<0.05:P=[P[0],P[1],(s*(cw(y1)+0.006),y1,(z1a+z1b)/2)]
            poly(P if s<0 else P[::-1],GL)
        # door gaps, handles, sill, mirror
        for q in o.get('doors',[f0+0.02]+cuts):box(0.012,belt-0.42,0.014,'P35',s*(bw(0.6,q)+0.001),(belt+0.3)/2+0.03,q,None,0)
        for q in o.get('handles',[c-0.2 for c in cuts]):box(0.025,0.03,0.15,CH if o.get('chrome',1) else BK,s*(bw(belt-0.12,q)+0.005),belt-0.13,q)
        box(0.05,0.09,axles[1]-axles[0]-2.4*r,BK,s*(bw(0.25,0)-0.015),0.27,(axles[0]+axles[1])/2)
        box(0.17,0.12,0.09,pc,s*(hw+0.05),belt+0.1,f0-0.02,None,0.025);box(0.13,0.085,0.012,'#8fa3b5',s*(hw+0.05),belt+0.1,f0+0.03)
    for (a,b,d) in((A,B,-1),(D,C,1)):
        ya,yb=belt+0.05,roof-0.07;za,zb=lerpP((a,b),ya)+d*0.012,lerpP((a,b),yb)+d*0.012;wa,wb=cw(ya)-0.07,cw(yb)-0.07
        P=[(-wa,ya,za),(wa,ya,za),(wb,yb,zb),(-wb,yb,zb)];
        if d>0 and o.get('noback'):continue
        poly(P if d<0 else P[::-1],GL)
        if d<0:
            for s in(0.1,-0.45):tube((s,ya+0.01,za-0.012),(s+0.38,ya+0.07,za-0.005+0.03),0.008,0.006,BK,4)
    # nose and tail
    hy=o.get('hy',0.66);fw=bw(hy,fz);gy=o.get('gy',hy-0.02)
    box(fw*1.05,o.get('gh',0.15),0.05,BK,0,gy,fz+0.012);
    for k in range(3):box(fw*1.0,0.014,0.03,CH,0,gy-0.05+k*0.05,fz-0.012)
    box(fw*1.86,0.15,0.12,o.get('bump','P90'),0,0.4,fz+0.0,None,0.04,2);box(fw*1.2,0.07,0.05,BK,0,0.36,fz-0.05);box(fw*1.86,0.16,0.12,o.get('bump','P90'),0,0.42,bz,None,0.04,2)
    for s in(-1,1):
        box(0.3,0.13,0.1,GY,s*(fw-0.17),hy,fz+0.045,(0,-s*0.25,0),0.02);box(0.24,0.085,0.05,HL,s*(fw-0.17),hy,fz-0.012,(0,-s*0.25,0),0,1,False);box(0.07,0.05,0.05,'#ff9a1c',s*(fw-0.05),hy-0.1,fz+0.03,None,0,1,False)
        tw,th,ty=o.get('tail',(0.26,0.13,hy+0.1));box(tw,th,0.07,TL,s*(bw(ty,bz)-tw/2-0.02),ty,bz+0.0,(0,s*0.15,0),0.015,1,False);box(tw*0.35,th*0.4,0.075,'#f3efe4',s*(bw(ty,bz)-tw/2-0.02),ty-th*0.2,bz+0.004,None,0,1,False)
    box(0.5,0.13,0.015,'#f2f2ee',0,0.52 if not o.get('ply') else o['ply'],bz+0.045 if not o.get('ply') else bz+0.012);box(0.46,0.11,0.015,'#f2f2ee',0,0.42,fz-0.07)
    for a in axles:
        for s in(-1,1):wheel(s*(hw-0.115),a,r,0.21,o.get('rim','#b9bec4'),14,o.get('sp',5))
def sedan(out):
    reset();car('v-sedan',out,1.78,[(-2.14,0.26),(-2.26,0.45),(-2.2,0.68),(-1.95,0.81),(-1.0,0.95),(1.5,0.99),(2.1,0.99),(2.22,0.8),(2.2,0.42),(2.1,0.28)],[(-1.12,0.9),(-0.28,1.45),(0.8,1.46),(1.78,0.93)],0.93,1.45,0.17,(-1.32,1.3),0.32,{'posts':[0.22],'tail':(0.34,0.14,0.8),'hy':0.65});export('v-sedan',out)
def suv(out):
    reset();car('v-suv',out,1.86,[(-2.12,0.34),(-2.26,0.55),(-2.22,0.88),(-2.02,1.02),(-1.05,1.06),(2.12,1.08),(2.24,0.85),(2.2,0.48),(2.12,0.36)],[(-1.08,1.05),(-0.5,1.68),(1.75,1.7),(2.08,1.07)],1.08,1.72,0.13,(-1.35,1.32),0.38,{'posts':[0.2,1.15],'tail':(0.16,0.34,0.98),'hy':0.84,'gh':0.22,'bump':'#2c2f33'})
    for s in(-1,1):box(0.05,0.05,1.9,CH,s*0.68,1.77,0.6,None,0.015)
    export('v-suv',out)
def hiace(out,amb=False):
    reset();car('m',out,1.78,[(-2.25,0.36),(-2.3,0.75),(-2.16,1.02),(-1.95,1.1),(2.26,1.1),(2.3,0.36)],[(-2.12,1.06),(-1.62,1.92),(2.2,1.96),(2.28,1.06)],1.08,1.95,0.1,(-1.42,1.35),0.34,{'boxy':1,'posts':[-0.62,0.5,1.45],'handles':[-0.75,0.6],'doors':[-0.62,0.5],'tail':(0.13,0.42,0.95),'hy':0.8,'gh':0.12,'ply':0.66,'paint':'#f4f4f1' if amb else 'P'})
    if amb:
        for s in(-1,1):box(0.012,0.12,4.3,'#c62828',s*0.898,0.98,0.05);box(0.012,0.36,0.12,'#c62828',s*0.9,0.7,0.2);box(0.012,0.12,0.36,'#c62828',s*0.9,0.7,0.2)
        box(1.1,0.07,0.3,'#d8dadc',0,1.99,-1.2);box(0.45,0.13,0.24,'#e01410',-0.3,2.06,-1.2,None,0.03,2,False);box(0.45,0.13,0.24,'#2f6bff',0.3,2.06,-1.2,None,0.03,2,False)
    export('v-amb' if amb else 'v-micro',out)
def pickup(out,police=False):
    reset();car('p',out,1.84,[(-2.47,0.36),(-2.52,0.82),(-2.4,0.98),(-1.35,1.07),(0.7,1.072),(2.49,1.066),(2.53,0.9),(2.5,0.37)],[(-1.38,1.04),(-0.8,1.72),(0.62,1.74),(0.78,1.04)],1.06,1.76,0.12,(-1.6,1.55),0.39,{'boxy':1,'posts':[-0.12],'tail':(0.14,0.32,0.9),'hy':0.84,'gh':0.2,'bump':'#2c2f33','paint':'#1c3f94' if police else 'P'})
    box(1.5,0.02,1.62,'#26282b',0,1.078,1.65)
    for s in(-1,1):box(0.08,0.1,1.7,'P85' if not police else '#17357f',s*0.84,1.12,1.65,None,0.02)
    if police:
        for s in(-1,1):
            box(0.012,0.2,3.2,'#f4f4f1',s*0.925,0.78,0);tube((s*0.8,1.1,0.9),(s*0.8,1.62,0.9),0.025,0.025,CH,6);tube((s*0.8,1.1,2.4),(s*0.8,1.45,2.4),0.025,0.025,CH,6);tube((s*0.8,1.62,0.9),(s*0.8,1.45,2.4),0.025,0.025,CH,6);box(0.3,0.1,1.4,'#3a3d41',s*0.5,1.32,1.65,None,0.02)
        box(1.15,0.06,0.3,'#d8dadc',0,1.79,-0.1);box(0.48,0.13,0.24,'#e01410',-0.31,1.86,-0.1,None,0.03,2,False);box(0.48,0.13,0.24,'#2f6bff',0.31,1.86,-0.1,None,0.03,2,False)
    export('v-police' if police else 'v-pickup',out)
if __name__=='__main__':
    O={};T=sys.argv[-1]
    for n,f,c in(('sedan',sedan,'#b71c1c'),('suv',suv,'#dcdcdc'),('micro',hiace,'#f0f0f0'),('amb',lambda o:hiace(o,True),'#fff'),('pickup',pickup,'#1565c0'),('police',lambda o:pickup(o,True),'#fff')):
        f(O);shot(T+'/c_'+n+'.png',(4.2,2.3,-5.2),(0,0.8,0),c if len(c)>4 else '#ffffff')
    shot(T+'/c_back.png',(4.2,2.3,5.2),(0,0.8,0),'#ffffff')
    json.dump(O,open(T+'/cars.json','w'))
