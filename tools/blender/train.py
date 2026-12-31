# Diesel engine and passenger coach for the railway of CNG Run (own design in the colours of a Bangladeshi intercity train). Writes train.json
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import busparts as B,random
from heavy import flatw,GL,BK,HL,TL,CH,GY
GN='#0f7a4a';RD='#c4271b';CR='#efe7cf';RF='#8d9498'
def bogie(z,n=2,w=0.72):
    for s in(-1,1):
        box(0.14,0.3,n*1.1+0.5,GY,s*(w+0.12),0.52,z,None,0.04)
        for k in range(n):
            q=z+(k-(n-1)/2)*1.35;tube((s*(w-0.06),0.44,q),(s*(w+0.06),0.44,q),0.44,0.44,'#5a5f63',16);tube((s*(w+0.05),0.44,q),(s*(w+0.22),0.44,q),0.13,0.13,BK,8);box(0.1,0.22,0.24,BK,s*(w+0.16),0.62,q,None,0.02)
def coach(out):
    reset();rnd=random.Random(4);hw=1.38;L=8.6
    shell([(-L,1.0),(-L,3.45),(-L+0.25,3.75),(L-0.25,3.75),(L,3.45),(L,1.0)],flatw(hw),CR,0.1,(),0.3,0.2,0.2)
    for s in(-1,1):
        box(0.02,0.95,2*L-0.3,GN,s*(hw+0.005),1.5,0);box(0.025,0.09,2*L-0.3,RD,s*(hw+0.007),2.02,0);box(0.02,0.3,2*L-0.3,GN,s*(hw+0.005),3.2,0)
        n=11;a=-L+1.6;w=(2*L-3.2)/n
        for k in range(n):B.window(s,hw,a+k*w+0.2,a+(k+1)*w-0.2,2.14,2.92,rnd,'#c9bfa2' if k%3 else None)
        for z in(-L+0.8,L-0.8):box(0.03,2.1,0.75,'#0b5b37',s*(hw+0.008),2.05,z,None,0.02);box(0.035,0.5,0.4,GL,s*(hw+0.012),2.55,z);box(0.05,1.0,0.03,CH,s*(hw+0.05),1.9,z+0.46);box(0.4,0.05,0.7,GY,s*(hw+0.02),0.92,z)
    for z in(-6,-3,0,3,6):box(0.7,0.14,0.9,RF,0,3.8,z,None,0.05,2)
    box(2.3,0.2,2*L-1,BK,0,0.92,0);box(1.7,0.45,2.6,GY,0,0.62,0,None,0.05)
    for z in(-6.1,6.1):bogie(z)
    for s in(-1,1):box(0.9,2.0,0.2,BK,0,2.05,s*(L+0.12),None,0.03);tube((0,0.95,s*(L-0.1)),(0,0.95,s*(L+0.35)),0.09,0.09,BK,8)
    export('v-coach',out,dist=1.6)
def loco(out):
    reset();hw=1.36;L=8.2
    box(2.8,0.35,2*L,BK,0,1.02,0,None,0.05);shell([(-L+0.25,1.15),(-L+0.2,2.35),(-L+1.5,2.6),(-L+1.75,3.75),(-L+4.4,3.85),(-L+4.4,1.15)],flatw(hw),RD,0.1,(),0.3,0.2,0.2)
    shell([(-L+4.35,1.15),(-L+4.35,3.5),(L-0.4,3.5),(L-0.25,3.1),(L-0.25,1.15)],flatw(1.12),GN,0.1,(),0.3,0.2,0.2)
    zf=lambda y:-L+1.5+(y-2.6)/1.15*0.25-0.12
    for s in(-1,1):poly([(s*0.62-0.5,2.78,zf(2.78)),(s*0.62+0.5,2.78,zf(2.78)),(s*0.62+0.48,3.45,zf(3.45)),(s*0.62-0.48,3.45,zf(3.45))],GL)
    for s in(-1,1):
        x=s*(hw+0.01)
        for a,b in((-L+2.0,-L+2.9),(-L+3.1,-L+4.1)):P=[(x,2.7,a),(x,2.7,b),(x,3.4,b),(x,3.4,a)];poly(P if s<0 else P[::-1],GL)
        box(0.02,0.35,4.0,CR,s*(hw+0.004),1.75,-L+2.4);box(0.02,0.35,11.7,CR,s*1.125,1.75,2.05);box(0.02,0.1,11.7,RD,s*1.127,2.05,2.05)
        for k in range(13):box(0.03,1.05,0.5,'#0b5e39',s*1.13,2.75,-L+5.2+k*0.86);
        for k in range(5):box(0.035,0.7,0.05,BK,s*1.14,2.8,-L+5.2+k*2.4)
        for z in range(-3,8,2):tube((s*1.36,1.2,z),(s*1.36,2.15,z),0.02,0.02,CR,5)
        tube((s*1.36,2.15,-3.4),(s*1.36,2.15,7.6),0.022,0.022,CR,5)
        tube((s*0.8,1.75,-L+0.12),(s*0.8,1.75,-L+0.26),0.14,0.14,HL,12,True,False);box(0.18,0.12,0.05,TL,s*0.9,1.4,-L+0.12,None,0,1,False);tube((s*0.8,1.75,L-0.26),(s*0.8,1.75,L-0.12),0.12,0.12,TL,10,True,False)
    tube((0,3.05-0.35,-L+1.2),(0,3.05-0.35,-L+1.4),0.17,0.17,HL,12,True,False)
    for k in range(7):box(2.5,0.09,0.12,'#f2c230' if k%2 else BK,0,0.62+k*0.06,-L-0.02+0.0)
    box(2.7,0.5,0.25,'#f2c230',0,0.6,-L+0.05,None,0.05);box(1.0,0.22,1.6,GY,0,3.6,1.5,None,0.05);box(1.0,0.22,1.6,GY,0,3.6,4.6,None,0.05);tube((0,3.5,-1.6),(0,3.95,-1.6),0.2,0.16,BK,10);box(1.8,0.5,3.4,GY,0,0.62,0,None,0.06)
    for z in(-5.2,5.2):bogie(z,3)
    for s in(-1,1):tube((0,0.95,s*(L-0.1)),(0,0.95,s*(L+0.35)),0.09,0.09,BK,8)
    export('v-loco',out,dist=1.6)
if __name__=='__main__':
    O={};T=sys.argv[-1];loco(O);shot(T+'/t_l.png',(8,4,-14),(0,1.8,0),GN);coach(O);shot(T+'/t_c.png',(8,4,-14),(0,1.8,0),GN);json.dump(O,open(T+'/train.json','w'))
