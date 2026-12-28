# Shared bus details: real-looking windows (frame, curtain, passengers, light streak), panel lines, arches, small parts
from lib import *
import random
FR='#0f1113';RB='#1b1d20'
def quadx(s,x,col,z0,y0,z1,y1,sh=0):# flat panel on the side; sh leans the top backwards
    P=[(x,y0,z0),(x,y0,z1),(x,y1,z1+sh),(x,y1,z0+sh)];return poly(P if s<0 else P[::-1],col)
def head(s,x,z,y,skin,shirt):# somebody sitting inside, seen through the glass
    quadx(s,x,shirt,z-0.17,y,z+0.17,y+0.22);P=[(x,y+0.24+0.13*math.sin(k*math.pi/4)+0.09,z+0.1*math.cos(k*math.pi/4)) for k in range(8)];poly(P if s>0 else P[::-1],skin)
def window(s,hw,z0,z1,y0,y1,rnd,curtain,glass='#26394c'):
    x=s*(hw+0.012);quadx(s,s*(hw+0.004),FR,z0-0.045,y0-0.05,z1+0.045,y1+0.05);quadx(s,x,glass,z0,y0,z1,y1)
    quadx(s,x+s*0.002,'#1a2836',z0,y0,z1,y0+(y1-y0)*0.42)# darker inside below
    if rnd.random()<0.72:
        for k in range(rnd.choice((1,1,2))):head(s,x+s*0.004,z0+(z1-z0)*(0.3+0.4*k),y0+0.02,rnd.choice(('#7d5134','#8f6240','#6a432b')),rnd.choice(('#5b6b86','#7a4b4b','#4f6e58','#8b8468')))
    if curtain:
        for a,b in((z0,z0+0.1),(z1-0.1,z1)):quadx(s,x+s*0.005,curtain,a,y0+(y1-y0)*0.25,b,y1)
    w=z1-z0;quadx(s,x+s*0.006,'#4d6b86',z0+w*0.34,y0+(y1-y0)*0.45,z0+w*0.44,y1,w*0.14);quadx(s,x+s*0.006,'#40596f',z0+w*0.52,y0+(y1-y0)*0.45,z0+w*0.55,y1,w*0.14)
    box(0.02,0.022,w,'#8d959c',s*(hw+0.016),y1-0.27,(z0+z1)/2)
def seams(hw,zs,y0,y1,col):
    for s in(-1,1):
        for z in zs:box(0.012,y1-y0,0.014,col,s*(hw+0.001),(y0+y1)/2,z)
def archlip(hw,z,r):
    for s in(-1,1):
        n=14
        for k in range(n):
            a=math.pi*k/n;b=math.pi*(k+1)/n;x=s*(hw+0.012);q=lambda t,R:(x,r*0.86+math.sin(t)*R,z+math.cos(t)*R);P=[q(a,r*1.17),q(a,r*1.29),q(b,r*1.29),q(b,r*1.17)];poly(P if s<0 else P[::-1],RB)
def bigwheel(x,z,r,w,rim='#aeb4b9'):
    wheel(x,z,r,w,rim,18,0);s=1 if x>0 else -1;tube((x+s*w*0.2,r,z),(x+s*w*0.36,r,z),r*0.6,r*0.46,rim,18);tube((x+s*w*0.34,r,z),(x+s*w*0.52,r,z),r*0.2,r*0.16,'#6f757a',10)
    for k in range(8):
        a=k*math.pi/4;tube((x+s*w*0.34,r+math.cos(a)*r*0.33,z+math.sin(a)*r*0.33),(x+s*w*0.41,r+math.cos(a)*r*0.33,z+math.sin(a)*r*0.33),0.022,0.022,'#4b5054',6);a+=0.39;box(0.012,r*0.12,r*0.12,FR,x+s*w*0.315,r+math.cos(a)*r*0.52,z+math.sin(a)*r*0.52,(a,0,0))
def small(hw,L,H,ax,r):
    for s in(-1,1):
        for z in ax:box(0.26,0.3,0.025,RB,s*(hw-0.18),0.36,z+r*1.32)
        for z in(-L+1.7,-L*0.3,L*0.25,L-0.7):box(0.02,0.05,0.11,'#ff9a1c',s*(hw+0.012),0.62,z,None,0,1,False)
        for a,b in((-L+0.35,ax[0]-r*1.3),(ax[0]+r*1.3,ax[1]-r*1.3),(ax[1]+r*1.3,L-0.3)):box(0.016,0.055,b-a,'#c9ced2',s*(hw+0.01),0.5,(a+b)/2)
    for z in(-L*0.45,L*0.55):box(0.7,0.07,0.7,'#dfe2e0',0,H+0.05,z,None,0.03,2)
    tube((-0.75,0.3,L-0.25),(-0.75,0.3,L+0.12),0.045,0.045,'#55595d',8)
def screen(zf,rows,wide,driver=True):# windscreen in one piece with a black border, driver, wipers and a light streak
    y0,y1=rows
    def pan(a,b,c,d,col,k):poly([(a,c,zf(c)-k),(b,c,zf(c)-k),(b,d,zf(d)-k),(a,d,zf(d)-k)],col)
    pan(-wide-0.05,wide+0.05,y0-0.05,y1+0.05,FR,0.0);n=3
    for i in range(n):c=y0+(y1-y0)*i/n;d=y0+(y1-y0)*(i+1)/n;pan(-wide,wide,c,d,('#1b2a38','#24374a','#2f475d')[i],0.008)
    if driver:
        x=0.55;pan(x-0.22,x+0.22,y0+0.02,y0+0.3,'#8fb3d9',0.012)
        P=[(x+0.12*math.cos(k*math.pi/4),y0+0.43+0.13*math.sin(k*math.pi/4),0) for k in range(8)];poly([(p[0],p[1],zf(p[1])-0.014) for p in P],'#7d5134')
        for q in range(10):
            a=q*math.pi/5;b=a+math.pi/5;tube((x+0.2*math.cos(a),y0+0.1+0.14*math.sin(a),zf(y0+0.1)-0.02),(x+0.2*math.cos(b),y0+0.1+0.14*math.sin(b),zf(y0+0.1)-0.02),0.012,0.012,FR,4)
    m=(y1-y0);P=[(-wide*0.75,y0+m*0.35),(-wide*0.5,y0+m*0.35),(-wide*0.2,y1),(-wide*0.45,y1)];poly([(a,b,zf(b)-0.016) for a,b in P],'#50708c')
    for x in(-0.55,0.35):tube((x,y0-0.03,zf(y0)-0.04),(x+0.55,y0+0.38,zf(y0+0.38)-0.03),0.011,0.011,FR,5)
