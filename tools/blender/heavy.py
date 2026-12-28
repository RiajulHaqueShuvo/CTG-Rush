import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import busparts as B
import random
GL='#1d2a38';BK='#17181a';HL='#fff6d8';TL='#e01410';CH='#c4c9ce';GY='#3a3d41';WD='#6b4a33'
def flatw(h):return lambda y,z:h
def lights(hw,fz,bz,hy,ty,lw=0.3,lh=0.18):
    for s in(-1,1):
        box(lw+0.06,lh+0.06,0.06,BK,s*(hw-lw/2-0.1),hy,fz,None,0.02);box(lw,lh,0.05,HL,s*(hw-lw/2-0.1),hy,fz-0.03,None,0,1,False);box(0.1,0.07,0.05,'#ff9a1c',s*(hw-0.1),hy-lh/2-0.09,fz-0.01,None,0,1,False)
        box(0.13,0.34,0.05,TL,s*(hw-0.14),ty,bz+0.02,None,0,1,False);box(0.13,0.1,0.055,'#ff9a1c',s*(hw-0.14),ty-0.24,bz+0.02,None,0,1,False)
def bus(out,dd=False):
    reset();hw=1.23;H=3.05 if not dd else 4.15;L=5.05 if not dd else 5.35;r=0.48;ax=(-3.1,2.7);p='P' if not dd else '#c4161c'
    shell([(-L,0.42),(-L-0.03,1.2),(-L+0.22,H-0.25),(-L+0.5,H),(L-0.25,H),(L,H-0.3),(L,0.42)],flatw(hw),p,0.13,ax,r*1.15,0.2,0.18)
    for a in ax:
        tube((-hw*0.8,r,a),(hw*0.8,r,a),r*1.12,r*1.12,BK,14)
        for s in(-1,1):B.bigwheel(s*(hw-0.16),a,r,0.3)
        B.archlip(hw,a,r)
    rnd=random.Random(5 if dd else 3);rows=[(1.55,2.4)] if not dd else [(1.45,2.15),(2.75,3.5)]
    for y0,y1 in rows:
        n=8;a=-L+0.75;b=L-0.45;w=(b-a)/n
        for s in(-1,1):
            for k in range(n):B.window(s,hw,a+k*w+0.05,a+(k+1)*w-0.05,y0,y1,rnd,None if dd else ('#b9503f' if k%2 else '#c9bfa2'))
        P=[(-1.0,y0+0.02,L+0.008),(1.0,y0+0.02,L+0.008),(0.95,y1,L+0.008),(-0.95,y1,L+0.008)];poly(P[::-1],GL)
    zf=lambda y:-L-0.03+max(0,(y-1.2)/(H-0.25-1.2))*0.25-0.012
    for q,(y0,y1) in enumerate([(1.4,2.45)] if not dd else [(1.35,2.2),(2.75,3.55)]):B.screen(lambda y:zf(y)+0.004,(y0,y1),1.05,q==0)
    B.small(hw,L,H,ax,r);B.seams(hw,[-L+1.9,-1.2,0.4,1.6,L-0.9],0.55,1.4 if not dd else 1.3,'P70' if not dd else '#8e1015')
    for s in(-1,1):
        box(0.014,0.2,2*L-0.5,'P55' if not dd else '#f2d44a',s*(hw+0.003),1.2,0.05);box(0.014,0.07,2*L-0.5,'#f3f1e8',s*(hw+0.005),1.0,0.05);box(0.02,1.55,0.02,BK,s*(hw+0.004),1.25,-L+0.62)
        tube((s*hw,2.35 if not dd else 2.2,-L+0.15),(s*(hw+0.22),2.3 if not dd else 2.15,-L-0.15),0.02,0.02,BK,5);box(0.18,0.34,0.07,BK,s*(hw+0.22),2.05 if not dd else 1.9,-L-0.16,None,0.03)
    box(2*hw-0.1,0.28,0.18,'#d9dbdc',0,0.55,-L-0.06,None,0.05,2);box(1.4,0.26,0.05,BK,0,0.98,-L-0.03)
    for k in range(3):box(1.35,0.02,0.05,CH,0,0.9+k*0.07,-L-0.05)
    box(2*hw-0.1,0.25,0.14,GY,0,0.55,L+0.03,None,0.04)
    lights(hw,-L-0.05,L,0.98,1.05)
    if not dd:# luggage rail + ladder + destination board
        for s in(-1,1):
            tube((s*0.95,H+0.22,-2.5),(s*0.95,H+0.22,4.2),0.025,0.025,CH,5)
            for z in(-2.5,-0.8,0.9,2.6,4.2):tube((s*0.95,H-0.02,z),(s*0.95,H+0.22,z),0.02,0.02,CH,5)
        for z in(-2.5,4.2):tube((-0.95,H+0.22,z),(0.95,H+0.22,z),0.025,0.025,CH,5)
        for x in(0.55,0.95):tube((x,0.7,L+0.06),(x,H+0.2,L+0.06),0.02,0.02,CH,5)
        for k in range(7):tube((0.55,0.9+k*0.32,L+0.06),(0.95,0.9+k*0.32,L+0.06),0.014,0.014,CH,4)
        box(1.7,0.3,0.05,'#f6d312',0,2.72,-L+0.2,(-0.13,0,0))
        for k in range(3):box(0.6,0.16,0.9,GY,-0.2,H+0.09,-1.2+k*1.7,None,0.05)
    export('v-brtc' if dd else 'v-bus',out,dist=1.6)
def cabt(p,hw,fz,h=2.55):# rounded Tata-like cab
    shell([(fz,0.62),(fz-0.02,1.45),(fz+0.12,1.62),(fz+0.38,h-0.12),(fz+0.62,h),(fz+2.0,h),(fz+2.05,0.62)],flatw(hw),p,0.1,(fz+1.02,),0.56,0.2,0.2)
    a=lambda y:fz+0.12+(y-1.62)/(h-0.12-1.62)*0.26-0.014;poly([(-hw+0.14,1.68,a(1.68)),(hw-0.14,1.68,a(1.68)),(hw-0.2,h-0.18,a(h-0.18)),(-hw+0.2,h-0.18,a(h-0.18))],GL);box(0.035,0.8,0.03,BK,0,2.03,a(2.03))
    for s in(-1,1):
        x=s*(hw+0.008);P=[(x,1.68,fz+0.42),(x,1.68,fz+1.6),(x,h-0.2,fz+1.6),(x,h-0.2,fz+0.62)];poly(P if s<0 else P[::-1],GL);box(0.012,1.5,0.02,BK,s*(hw+0.002),1.6,fz+1.7);box(0.03,0.04,0.2,CH,s*(hw+0.01),1.45,fz+1.45)
        tube((s*hw,2.2,fz+0.35),(s*(hw+0.24),2.2,fz+0.15),0.02,0.02,BK,5);box(0.17,0.42,0.06,BK,s*(hw+0.24),2.05,fz+0.13,None,0.03)
    box(1.5,0.5,0.06,BK,0,1.18,fz-0.02,None,0.03)
    for k in range(5):box(1.42,0.03,0.06,CH,0,0.99+k*0.095,fz-0.04)
    box(2*hw+0.02,0.26,0.2,'#e8e6df',0,0.66,fz-0.06,None,0.05,2)
def truck(out,box_van=False):
    reset();hw=1.12;fz=-3.85 if not box_van else -2.85;bz=3.75 if not box_van else 2.85;p='P'
    cabt(p,hw,fz,2.6 if not box_van else 2.3);box(1.5,0.24,bz-fz-1.2,BK,0,0.8,(fz+bz)/2+0.5)
    if box_van:
        z0=fz+2.12;solid([(z0,1.0),(z0,3.0),(bz,3.0),(bz,1.0)],flatw(1.15),'P',0.05,2)
        for s in(-1,1):
            for k in range(9):box(0.03,1.86,0.04,'P88',s*1.155,2.0,z0+0.2+k*(bz-z0-0.4)/8)
            box(0.02,0.3,bz-z0-0.3,'#f3f1e8',s*1.17,2.1,(z0+bz)/2)
        for x in(-0.55,0.55):box(1.0,1.8,0.03,'P92',x,2.0,bz+0.01,None,0.01);box(0.04,1.7,0.04,CH,x*0.2,2.0,bz+0.04)
        axl=(fz+1.02,1.75);r=0.42
    else:
        z0=fz+2.2;box(2.36,0.12,bz-z0,WD,0,1.04,(z0+bz)/2)
        cs=['#e0a313','#c62828','#1565c0','#2e7d32']
        for s in(-1,1):
            for k in range(3):box(0.07,0.34,bz-z0,['#e0a313','#c62828','#1a5fb4'][k],s*1.16,1.3+k*0.37,(z0+bz)/2)
            for k in range(6):
                z=z0+0.12+k*(bz-z0-0.24)/5;box(0.12,1.22,0.1,'#4e342e',s*1.2,1.62,z)
                if k<5:
                    for q in range(3):box(0.02,0.2,0.34,cs[(k+q)%4] if (k+q)%4!=q else '#fff3c4',s*1.205,1.3+q*0.37,z+(bz-z0-0.24)/10,(math.pi/4,0,0))
        box(2.36,1.22,0.09,'#c62828',0,1.64,z0+0.04);box(2.36,1.1,0.09,'#1a5fb4',0,1.6,bz)
        for k in range(5):box(0.3,0.3,0.03,cs[k%4] if k%4!=2 else '#fff3c4',-0.9+k*0.45,1.62,bz+0.05,(0,0,math.pi/4))
        solid([(fz+0.35,2.55),(fz+0.2,3.0),(fz+0.5,3.12),(fz+1.9,3.05),(fz+2.0,2.55)],flatw(1.1),'#f2c230',0.05,2);box(1.5,0.3,0.04,'#c62828',0,2.82,fz+0.22,(-0.32,0,0))
        random.seed(4)
        for a in range(4):# sacks
            for b in range(3):
                for h in range(2+(a%2)):box(0.7,0.34,1.1,['#e2d6b6','#d3c49c','#ebe3cb'][(a+b+h)%3],-0.72+b*0.72,1.28+h*0.33,z0+0.75+a*1.2,(0,random.uniform(-.06,.06),0),0.1,1)
        axl=(fz+1.02,1.7,2.72);r=0.48
    for a in axl:
        tube((-0.95,r,a),(0.95,r,a),0.09,0.09,BK,6)
        for s in(-1,1):wheel(s*(hw-0.13),a,r,0.3,'#c9502e' if not box_van else '#8f959b',14,6)
    for s in(-1,1):box(0.05,0.5,0.4,BK,s*1.0,0.62,axl[-1]+0.65)
    lights(hw,fz-0.05,bz,1.0,0.92,0.26,0.22);box(0.55,0.17,0.02,'#f2f2ee',0,0.66,fz-0.17);box(0.55,0.17,0.02,'#f2f2ee',0,0.86,bz+0.06)
    export('v-covan' if box_van else 'v-truck',out,dist=1.4)
def leguna(out):
    reset();hw=0.82;shell([(-2.05,0.4),(-2.08,0.95),(-1.95,1.06),(-1.62,1.84),(-1.45,1.92),(-0.62,1.92),(-0.6,0.4)],flatw(hw),'P',0.08,(-1.35,),0.4,0.2,0.16)
    a=lambda y:-1.95+(y-1.06)/0.78*0.33-0.012;poly([(-0.7,1.12,a(1.12)),(0.7,1.12,a(1.12)),(0.67,1.76,a(1.76)),(-0.67,1.76,a(1.76))],GL)
    for s in(-1,1):
        x=s*(hw+0.007);P=[(x,1.12,-1.75),(x,1.12,-0.8),(x,1.72,-0.8),(x,1.72,-1.5)];poly(P if s<0 else P[::-1],GL);box(0.17,0.13,0.07,BK,s*(hw+0.1),1.2,-1.72,None,0.02)
        box(0.05,0.55,2.6,'P',s*0.8,0.78,0.72,None,0.015);box(0.055,0.12,2.6,'#f2c230',s*0.803,0.92,0.72);box(0.38,0.1,2.45,'#7a2c22',s*0.55,1.02,0.72,None,0.03,2);box(0.05,0.36,2.45,'#7a2c22',s*0.76,1.28,0.72)
        for z in(-0.5,0.35,1.2,2.0):tube((s*0.8,1.0,z),(s*0.8,2.0,z),0.022,0.022,CH,6)
        tube((s*0.8,1.5,-0.5),(s*0.8,1.5,2.0),0.018,0.018,CH,5)
    solid([(-0.7,1.98),(-0.68,2.1),(2.1,2.1),(2.12,1.98)],lambda y,z:0.88 if y<2.05 else 0.8,'#efe8d8',0.03,2);box(1.6,0.09,2.7,BK,0,0.5,0.72);box(1.3,0.06,0.34,GY,0,0.44,2.2)
    box(1.1,0.2,0.05,BK,0,0.72,-2.08)
    for k in range(3):box(1.05,0.015,0.05,CH,0,0.66+k*0.05,-2.1)
    box(1.64,0.14,0.1,'#2c2f33',0,0.45,-2.08,None,0.03);lights(hw,-2.09,2.02,0.78,0.72,0.22,0.15);box(0.5,0.13,0.02,'#f2f2ee',0,0.45,-2.15)
    for z in(-1.35,1.3):
        tube((-0.6,0.33,z),(0.6,0.33,z),0.06,0.06,BK,6)
        for s in(-1,1):wheel(s*0.72,z,0.33,0.19,'#8f959b',12,5)
    export('v-leguna',out)
def tomtom(out):
    reset();shell([(-1.42,0.42),(-1.46,0.72),(-1.3,1.0),(-1.05,1.08),(-0.98,0.42)],lambda y,z:0.36+0.2*max(0,min(1,(z+1.46)/0.4)),'P',0.07,(),0.3,0.22,0.16)
    tube((-0.54,1.45,-0.98),(0.54,1.45,-0.98),0.016,0.016,CH,5);box(1.22,0.09,2.4,GY,0,0.42,0.22)
    solid([(-1.2,1.84),(-1.1,1.93),(1.42,1.93),(1.5,1.84)],lambda y,z:0.68 if y<1.9 else 0.58,'P',0.04,2);box(1.38,0.05,2.7,'#f2c230',0,1.825,0.15)
    for s in(-1,1):
        for z in(-0.96,0.1,1.38):tube((s*0.58,0.45,z),(s*0.6,1.84,z),0.02,0.02,CH,6)
        box(0.04,0.42,1.35,'P',s*0.62,0.72,0.72,None,0.015);box(0.045,0.08,1.35,'#f2c230',s*0.622,0.82,0.72)
        box(0.15,0.12,0.06,BK,s*0.7,1.3,-1.0,None,0.02);box(0.12,0.12,0.04,TL,s*0.5,0.78,1.47,None,0,1,False)
    for z in(0.12,1.15):box(1.12,0.12,0.42,'#7a2c22',0,0.8,z,None,0.04,2);box(1.12,0.42,0.07,'#7a2c22',0,1.08,z+0.23,None,0.03)
    box(1.24,0.55,0.05,'P',0,0.72,1.44,None,0.02);box(0.5,0.13,0.02,'#f2f2ee',0,0.62,1.475);tube((0,0.84,-1.47),(0,0.84,-1.4),0.1,0.1,HL,10,True,False);tube((-0.3,1.05,-0.85),(0.3,1.05,-0.85),0.018,0.018,BK,5);tube((0,0.4,-1.15),(0,1.05,-0.88),0.025,0.025,BK,6)
    wheel(0.001,-1.15,0.26,0.12,'#b9bec4',12,5)
    for s in(-1,1):wheel(s*0.52,0.95,0.26,0.13,'#b9bec4',12,5)
    export('v-tomtom',out)
if __name__=='__main__':
    O={};T=sys.argv[-1]
    for n,f,c,cam in(('bus',bus,'#1565c0',(9,4,-11)),('brtc',lambda o:bus(o,True),'#c00000',(9.5,4.5,-11.5)),('truck',truck,'#e0a313',(7.5,3.6,-8.5)),('covan',lambda o:truck(o,True),'#1565c0',(6,3.4,-7)),('leguna',leguna,'#00796b',(4,2.2,-4.6)),('tomtom',tomtom,'#1e88e5',(3,1.9,-3.4))):
        f(O);shot(T+'/h_'+n+'.png',cam,(0,1.2 if n in('leguna','tomtom') else 1.7,0),c)
    json.dump(O,open(T+'/heavy.json','w'))
