# University bus (green coach, own model after the owner's photos): python part of tools/blender, writes unibus.json
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import busparts as B,random
from heavy import flatw,GL,BK,HL,TL,CH,GY
G='#1e9a48';G2='#0f6b30';W='#f2f3ee';SV='#b9c2bd'
def band(L,hw,f,h,col,k,za,zb,n=40):# a curved stripe along both sides: f(z) middle height, h(z) half width
    for s in(-1,1):
        for i in range(n):
            a=za+(zb-za)*i/n;b=za+(zb-za)*(i+1)/n
            if any(abs((a+b)/2-q)<0.72 and f(a)-h(a)<1.1 for q in(-3.35,2.75)):continue# not over the wheel arches
            x=s*(hw+k);P=[(x,f(a)-h(a),a),(x,f(b)-h(b),b),(x,f(b)+h(b),b),(x,f(a)+h(a),a)];poly(P if s<0 else P[::-1],col)
def unibus(out):
    reset();hw=1.24;H=3.2;L=5.3;r=0.49;ax=(-3.35,2.75)
    shell([(-L,0.4),(-L-0.08,0.95),(-L-0.04,1.35),(-L+0.34,H-0.3),(-L+0.75,H),(L-0.3,H),(L,H-0.32),(L+0.03,1.3),(L,0.42)],flatw(hw),G,0.15,ax,r*1.16,0.2,0.24)
    for a in ax:
        tube((-hw*0.8,r,a),(hw*0.8,r,a),r*1.13,r*1.13,BK,14)
        for s in(-1,1):B.bigwheel(s*(hw-0.16),a,r,0.3,'#d3d7da')
        B.archlip(hw,a,r)
    u=lambda z:(z+L)/(2*L)
    f=lambda z:0.78+0.62*u(z)**1.6;band(L,hw,f,lambda z:0.05+0.13*u(z),W,0.004,-L+0.15,L-0.1);band(L,hw,lambda z:f(z)-0.13-0.13*u(z),lambda z:0.035+0.03*u(z),SV,0.005,-L+0.15,L-0.1);band(L,hw,lambda z:f(z)-0.3-0.2*u(z),lambda z:0.05+0.07*u(z),G2,0.004,-L+0.2,L-0.1)
    rnd=random.Random(8);y0,y1=1.72,2.72;a=-L+1.0;b=L-0.55;n=7;w=(b-a)/n
    for s in(-1,1):
        for k in range(n):B.window(s,hw,a+k*w+0.045,a+(k+1)*w-0.045,y0,y1,rnd,'#2f7d57' if k%2 else '#d9d3bd')
        x=s*(hw+0.012);P=[(x,1.45,-L+0.2),(x,1.45,-L+0.86),(x,2.6,-L+0.86),(x,2.6,-L+0.52)];poly(P if s<0 else P[::-1],'#24405e')
        tube((s*(hw-0.05),2.85,-L+0.4),(s*(hw+0.24),2.7,-L-0.18),0.028,0.028,BK,6);box(0.2,0.46,0.09,G,s*(hw+0.25),2.4,-L-0.2,None,0.04,2);box(0.15,0.38,0.02,'#8fa3b0',s*(hw+0.25),2.4,-L-0.15)
    box(0.02,2.1,0.03,BK,-(hw+0.006),1.4,-L+0.95);box(0.02,2.1,0.03,BK,-(hw+0.006),1.4,-L+0.2);box(0.03,0.3,0.03,CH,-(hw+0.02),1.3,-L+0.84)# door on the kerb side
    zf=lambda y:-L-0.04+max(0,(y-1.35))/(H-0.3-1.35)*0.38-0.015
    B.screen(zf,(1.36,2.72),1.1);B.small(hw,L,H,ax,r);B.seams(hw,[-2.3,-1.1,0.3,1.7,4.2],0.55,1.6,G2)
    box(2.2,0.07,0.05,BK,0,1.29,-L-0.05)
    # face: black mask with two lamps each side, chrome wings, badge ring, bumper
    box(1.15,0.2,0.05,BK,0,1.08,-L-0.08,None,0.05,2);box(1.0,0.02,0.05,CH,0,1.13,-L-0.095);box(1.0,0.02,0.05,CH,0,1.04,-L-0.095);tube((0,1.09,-L-0.12),(0,1.09,-L-0.08),0.12,0.12,CH,14);tube((0,1.09,-L-0.125),(0,1.09,-L-0.08),0.085,0.085,BK,12)
    for s in(-1,1):
        box(0.5,0.26,0.07,BK,s*0.9,0.93,-L-0.06,(0,0,s*0.22),0.05,2)
        for dx in(0.78,1.0):tube((s*dx,0.9+(dx-0.78)*0.22,-L-0.12),(s*dx,0.9+(dx-0.78)*0.22,-L-0.05),0.085,0.085,HL,12,True,False)
        box(0.42,0.045,0.05,W,s*0.86,1.12,-L-0.085,(0,0,s*0.24),0.015);box(0.3,0.08,0.05,'#ff9a1c',s*0.94,0.72,-L-0.05,None,0.02,1,False);tube((s*0.72,0.55,-L-0.1),(s*0.72,0.55,-L-0.04),0.07,0.07,HL,10,True,False)
        box(0.17,0.78,0.06,'#7d1210',s*(hw-0.16),1.45,L+0.035,None,0.05,2)
        for k in range(3):box(0.12,0.17,0.05,[TL,'#ff9a1c',TL][k],s*(hw-0.16),1.2+k*0.24,L+0.06,None,0.02,1,False)
    box(2.36,0.3,0.16,G,0,0.52,-L-0.04,None,0.07,2);box(1.1,0.16,0.04,BK,0,0.5,-L-0.125,None,0.02);box(2.4,0.3,0.14,G2,0,0.55,L+0.02,None,0.05,2);box(0.55,0.15,0.02,W,0,0.56,L+0.1);box(0.55,0.13,0.02,'#d9f2df',0,0.7,-L-0.13)
    P=[(-1.0,2.15,L+0.075),(1.0,2.15,L+0.075),(0.97,2.72,L+0.045),(-0.97,2.72,L+0.045)];poly(P[::-1],GL)
    for k in range(6):box(1.7,0.045,0.04,G2,0,1.05+k*0.09,L+0.04)
    box(1.5,0.16,1.9,'#e4e7e4',0,H+0.07,0.6,None,0.06,2);box(1.0,0.1,0.8,'#cfd4d1',0,H+0.04,-2.6,None,0.04)
    export('v-uni',out,dist=1.6)
if __name__=='__main__':
    O={};T=sys.argv[-1];unibus(O);shot(T+'/u_f.png',(8,3.4,-11),(0,1.6,0),G);shot(T+'/u_b.png',(-8,3.4,11),(0,1.6,0),G);json.dump(O,open(T+'/unibus.json','w'))
