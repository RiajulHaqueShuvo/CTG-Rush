// Reel director: runs inside the game page. Each shot sets the scene, then every video frame steps the game twice and renders.
(()=>{
const D=window.DIR={};
const W=1080,H=1920;const out=document.createElement('canvas');out.width=W;out.height=H;const g=out.getContext('2d');
const BN="'Nirmala UI','Vrinda',sans-serif",EN="'Segoe UI Black','Segoe UI',sans-serif";
weather.rain=0;weather.target=0;weather.next=1e9;weather.flood=0;
R3.setGraphics('high');R3.renderer.setPixelRatio(2);if(R3.resize)R3.resize();R3.zoom=1;R3.camMode=0;
const ease=t=>t<0?0:t>1?1:1-Math.pow(1-t,3);
function mkTraffic(type,i,j,ti,tj,t,lane,cruise,color){const v=makeVehicle(type,0,0,0);v.ai='traffic';v.fi=i;v.fj=j;v.ti=ti;v.tj=tj;v.t=t;v.lane=lane;v.cruise=cruise||v.max*0.6;v.keep=true;if(color)v.color=color;
  const p=trafficTarget(v);v.x=p.x;v.y=p.y;v.a=p.a;vehicles.push(v);return v;}
let TG=null;function follow(v){TG=v;bustT=0;player.car=v;player.x=v.x;player.y=v.y;camInit=false;}
function clearAround(){for(let k=vehicles.length-1;k>=0;k--){const v=vehicles[k];if(v.ai==='police'||v.ai==='traffic'&&v.keep)vehicles.splice(k,1);}wanted=0;bustT=0;if(typeof clearPolice==='function')clearPolice();}
function sim(n){for(let k=0;k<n;k++){if(TG&&player.car!==TG){player.car=TG;}if(TG&&TG.ai!=='traffic'&&TG.ai!=='player')TG.ai=TG.type==='heli'?'player':'traffic';update();if(TG){player.car=TG;player.x=TG.x;player.y=TG.y;bustT=0;}}}
// ---------- text helpers ----------
function pill(text,font,size,x,y,{bg='rgba(16,10,30,.78)',fg='#fff',a=1,pad=26,stroke=null}={}){
  g.save();g.globalAlpha=a;g.font=`900 ${size}px ${font}`;const w=g.measureText(text).width;
  g.fillStyle=bg;g.beginPath();g.roundRect(x-w/2-pad,y-size*0.95,w+pad*2,size*1.45,size*0.4);g.fill();
  if(stroke){g.strokeStyle=stroke;g.lineWidth=4;g.stroke();}
  g.fillStyle=fg;g.textAlign='center';g.textBaseline='alphabetic';g.fillText(text,x,y+size*0.2);g.restore();}
function big(text,font,size,x,y,{fg='#ffe066',a=1,sc=1,outline='#1a0d24'}={}){
  g.save();g.globalAlpha=a;g.translate(x,y);g.scale(sc,sc);g.font=`900 ${size}px ${font}`;g.textAlign='center';g.lineJoin='round';
  g.lineWidth=size*0.16;g.strokeStyle=outline;g.strokeText(text,0,0);
  const gr=g.createLinearGradient(0,-size,0,0);gr.addColorStop(0,'#fff3a0');gr.addColorStop(1,fg);g.fillStyle=gr;g.fillText(text,0,0);g.restore();}
function star(cx,cy,r,fill){g.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,rr=k%2?r*0.45:r;g.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}g.closePath();g.fillStyle=fill;g.fill();g.lineWidth=5;g.strokeStyle='#1a0d24';g.stroke();}
function vignette(){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(0,0,0,.35)');gr.addColorStop(0.18,'rgba(0,0,0,0)');gr.addColorStop(0.8,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.4)');g.fillStyle=gr;g.fillRect(0,0,W,H);}
// ---------- shots ----------
function badge(text,x,y,a){g.save();g.globalAlpha=a;g.font=`900 38px ${EN}`;const w=g.measureText(text).width;g.translate(x,y);g.rotate(-0.08);
  g.fillStyle='#ff3b5c';g.beginPath();g.roundRect(-w/2-18,-36,w+36,52,12);g.fill();g.fillStyle='#fff';g.textAlign='center';g.fillText(text,0,4);g.restore();}
function flash(f){if(f<5){g.fillStyle=`rgba(255,255,255,${0.55*(1-f/5)})`;g.fillRect(0,0,W,H);}}
function caption(f,en,bn,col,isNew){vignette();flash(f);const a=ease((f-3)/9),b=ease((f-11)/9);
  pill(en,EN,72,W/2,1560-(1-a)*40,{a,fg:col||'#ffe066'});if(bn)pill(bn,BN,60,W/2,1690-(1-b)*40,{a:b});if(isNew)badge('NEW!',W/2+300,1440,ease((f-8)/6));}
// ---------- cameras ----------
const setFov=(cam,f)=>{if(cam.fov!==f){cam.fov=f;cam.updateProjectionMatrix();}};

const orbit=(cx,cz,r0,r1,h0,h1,a0,a1,ty,fov)=>(f,n)=>cam=>{const t=f/n,a=a0+(a1-a0)*t,r=r0+(r1-r0)*t,h=h0+(h1-h0)*t;cam.position.set(cx+Math.cos(a)*r,h,cz+Math.sin(a)*r);cam.lookAt(cx,ty||0,cz);setFov(cam,fov||55);};
let cy=null;const cp=new THREE.Vector3();
const hOf=v=>{if(v._o3)return v._o3.position.y;try{return deckPose(v)[0]||0;}catch(e){return 0;}};
const chase=(dist,h,ahead,fov,side)=>(f,n)=>cam=>{const v=TG||player;const va=v.a||0;if(f===0||cy===null)cy=va;cy+=wrapA(va-cy)*0.08;const vh=TG?hOf(v):(v.jz||0);
  let d=dist;for(let k=30;k<=dist;k+=10){if(tileAtP(v.x-Math.cos(cy)*k,v.y-Math.sin(cy)*k)===BLD&&vh<40){d=Math.max(60,k-25);break;}}
  const sa=cy+(side||0);cp.set(v.x-Math.cos(sa)*d,vh+h*(0.55+0.45*d/dist),v.y-Math.sin(sa)*d);if(f===0)cam.position.copy(cp);else cam.position.lerp(cp,0.25);
  cam.lookAt(v.x+Math.cos(cy)*ahead,vh+14,v.y+Math.sin(cy)*ahead);setFov(cam,fov);};
const drone=(ox,oh,oz,fov)=>(f,n)=>cam=>{const v=TG||player,vh=TG?hOf(v):0;cp.set(v.x+ox,vh+oh,v.y+oz);if(f===0)cam.position.copy(cp);else cam.position.lerp(cp,0.3);cam.lookAt(v.x,vh+8,v.y);setFov(cam,fov||55);};
const fixed=(p0,p1,l0,l1,fov)=>(f,n)=>cam=>{const t=ease(f/n*0.9+0.05);cam.position.set(p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t,p0[2]+(p1[2]-p0[2])*t);cam.lookAt(l0[0]+(l1[0]-l0[0])*t,l0[1]+(l1[1]-l0[1])*t,l0[2]+(l1[2]-l0[2])*t);setFov(cam,fov||55);};
function clearAhead(v){const c=Math.cos(v.a),sn=Math.sin(v.a);for(let q=vehicles.length-1;q>=0;q--){const o=vehicles[q];if(o===v||o.ai!=='traffic')continue;const rx=o.x-v.x,ry=o.y-v.y,f=rx*c+ry*sn,l=Math.abs(-rx*sn+ry*c);if(f>0&&f<5*T&&l<1.2*T)vehicles.splice(q,1);}}
function onFoot(x,y){R3.camMode=0;if(player.car){player.car=null;}TG=null;player.x=x;player.y=y;player.hp=100;player.stam=100;player.tired=false;camInit=false;}
function resetMob(){MOB.on=false;MOB.cd=0;for(let i=peds.length-1;i>=0;i--)if(peds[i].mob)peds.splice(i,1);}
function clearKeys(){for(const k in keys)keys[k]=false;R3.camMode=0;}
const S=STATIONS[2],GX=37*T,GY=(RAIL_ROW+0.5)*T;
D.shots=[
 // 1. title over the flyover and city
 {n:120,setup(){gameMin=6*60+40;SETTINGS.time='auto';clearAround();const v=mkTraffic('bus',4,1,4,2,40,1);follow(v);sim(20);},
  cam:orbit(50*T,32*T,760,520,1050,640,2.0,2.6,0,55),
  text(f){const t=ease((f-8)/16),s=ease((f-26)/12);vignette();
   big('CTG RUSH',EN,180,W/2,560,{a:t,sc:0.6+0.4*t});pill('চট্টগ্রামের রাস্তায় নিজের গল্প',BN,58,W/2,700,{a:s,fg:'#ffe066'});
   pill('An open-world Chattogram game',EN,42,W/2,1500,{a:ease((f-50)/12)});}},
  // rickshaw puller start
 {n:100,setup(){gameMin=8*60;SETTINGS.time='auto';clearAround();resetMob();frame=frame-(frame%SIG_C)+SIG_C;train.pos=STATIONS[2].x;train.speed=0;train.stopT=900;const v=mkTraffic('rickshaw',1,2,2,2,60,1,1.7,'#e84393');follow(v);
   for(const [t,ty,l] of[[180,'cng',0],[260,'rickshaw',1],[340,'car',0],[420,'rickshaw',1]])mkTraffic(ty,1,2,2,2,t,l);sim(30);},cam:drone(-130,200,100,56),
  text(f){caption(f,'Start as a Rickshaw Puller','রিকশা দিয়ে শুরু, হও শহরের রাজা','#ffe066');}},
 // 2. CNG ride through the city
 {n:90,setup(){gameMin=10*60;clearAround();frame=frame-(frame%SIG_C)+SIG_C;train.pos=STATIONS[2].x;train.speed=0;train.stopT=900;const v=mkTraffic('cng',3,3,4,3,40,1,3.4,'#1fa84a');follow(v);
   for(const [t,ty,l] of[[200,'bus',0],[330,'rickshaw',1],[120,'car',0],[430,'cng',0],[560,'bike',1]])mkTraffic(ty,3,3,4,3,t,l);sim(40);},frameHook(){clearAhead(TG);},cam:drone(-150,170,130,58),
  text(f){caption(f,'Drive the Port City','রিকশা · সিএনজি · বাস · ট্রাক');}},
 // 3. up the flyover
 {n:85,setup(){gameMin=9*60;clearAround();for(let k=vehicles.length-1;k>=0;k--){const o=vehicles[k];if(Math.abs(o.x-47*T)<2*T&&o.y>20*T&&o.y<52*T)vehicles.splice(k,1);}const v=makeVehicle('car',46.5*T,47.6*T,-Math.PI/2);v.color='#e63946';v.ai='player';v.keep=true;v.hp=1e9;v.speed=4;vehicles.push(v);follow(v);keys.KeyW=true;sim(24);},
  frameHook(){const me=TG;for(let q=vehicles.length-1;q>=0;q--){const o=vehicles[q];if(o!==me&&Math.abs(o.x-me.x)<1.2*T&&o.y<me.y+T&&o.y>me.y-8*T)vehicles.splice(q,1);}},end(){keys.KeyW=false;},cam:(f,n)=>f<34?drone(200,125,170,56)(f,n):chase(150,45,170,58,0)(f-34,n),
  text(f){caption(f,'Ride the Flyover','ফ্লাইওভারে ওঠো, নামো','#9be7ff',1);}},
 // 4. rail gate, train passing
 {n:110,setup(){gameMin=12*60;clearAround();train.dir=1;train.speed=4;train.stopT=0;train.next=1;train.pos=GX-30*T;
   for(let k=0;k<4;k++){mkTraffic(['cng','car','rickshaw','bus'][k],3,1,3,2,330+k*70,k%2);mkTraffic(['car','cng','bike','rickshaw'][k],3,2,3,1,330+k*70,k%2);}TG=null;player.car=null;player.x=GX-4*T;player.y=GY+5*T;sim(150);train.pos=GX-17*T;train.speed=4;},
  cam:fixed([GX+1.6*T,170,GY+7*T],[GX+1.4*T,140,GY+5.5*T],[GX-0.3*T,10,GY],[GX,10,GY],56),
  text(f){caption(f,'রেলগেট নামছে!','Wait for the train','#ff8f8f',1);}},
 // 5. Sholoshahar station
 {n:110,setup(){gameMin=16*60+50;clearAround();TG=null;player.car=null;player.x=S.x+5*T;player.y=(RAIL_ROW+5)*T;train.pos=S.x-40*T;train.stopT=0;train.speed=0;sim(120);},
  cam:orbit(S.x,(RAIL_ROW+2.4)*T,300,230,150,95,1.1,1.75,15,55),
  text(f){caption(f,'Sholoshahar Station','চা · ফুচকা · ঝালমুড়ি · আড্ডা','#ffe066',1);}},
 // 6. police chase
 {n:90,setup(){gameMin=13*60;clearAround();frame=frame-(frame%SIG_C)+SIG_C;const a0=nodePos(1,3),b0=nodePos(3,3);
   for(let k=vehicles.length-1;k>=0;k--){const o=vehicles[k];if(!o.keep&&Math.abs(o.y-a0.y)<140&&o.x>a0.x-300&&o.x<b0.x+300)vehicles.splice(k,1);}
   const v=makeVehicle('car',a0.x+60,a0.y-T*0.5,0);v.color='#d62828';v.ai='player';v.keep=true;v.hp=1e9;v.speed=6;vehicles.push(v);follow(v);keys.KeyW=true;
   for(const t of[0,1]){const p=makeVehicle('police',v.x-110-t*90,v.y-(t?T:0),0);p.ai='police';p.speed=6;p.keep=true;vehicles.push(p);}
   wanted=3;sim(10);},end(){keys.KeyW=false;},cam:drone(-120,360,80,56),
  text(f){vignette();flash(f);pill("Don't get caught!",EN,76,W/2,1560,{a:ease((f-3)/9),fg:'#ff8f8f'});const a=ease((f-12)/10);g.save();g.globalAlpha=a;for(let k=0;k<5;k++)star(W/2-200+k*100,1700,40,k<3?'#ffd23f':'rgba(255,255,255,.25)');g.restore();}},
 // 7. angry crowd, run!
 {n:95,setup(){gameMin=11*60;clearAround();resetMob();onFoot(55*T,36.5*T);player.a=0;startMob(player.x-60,player.y,'CNG crash');for(const p of peds)if(p.mob){p.x=player.x-50-Math.random()*60;p.y=player.y+(Math.random()-0.5)*50;p.sp=3.05+Math.random()*0.15;}
   sim(4);keys.KeyW=true;keys.ShiftLeft=true;},frameHook(){player.a=0;R3.lookBy(-R3.camYaw());},end(){clearKeys();resetMob();overlay=null;player.hp=100;},cam:(f,n)=>cam=>{const p=player;cam.position.set(p.x+140,130,p.y+50);cam.lookAt(p.x-40,10,p.y);setFov(cam,58);},
  text(f){caption(f,'CNG-তে ধাক্কা দিলে…','জনতা ধাওয়া করবে — দৌড়াও!','#ff8f8f',1);}},
  // speedboat on the Karnaphuli
 {n:100,setup(){gameMin=14*60;clearAround();const v=makeVehicle('boat',67.4*T,24*T,Math.PI/2+0.25);v.ai='player';v.keep=true;v.speed=5;v.hp=1e9;vehicles.push(v);follow(v);keys.KeyW=true;sim(4);},
  end(){clearKeys();},cam:drone(-170,120,-150,56),
  keepMsgs:0,text(f){caption(f,'Race on the Karnaphuli','কর্ণফুলীতে স্পিডবোট','#9be7ff');}},
 // 8. helicopter to the airport helipad
 {n:110,setup(){gameMin=15*60;clearAround();resetMob();const p=HELIPADS[0];const v=makeVehicle('heli',p.x+9*T,p.y-7*T,Math.atan2(7,-9));v.ai='player';v.alt=0.75;v.keep=true;v.speed=3.5;vehicles.push(v);follow(v);keys.KeyW=true;sim(4);},
  end(){clearKeys();},
  cam:(f,n)=>cam=>{const v=player.car||TG,yy=v.alt*330,t=f/n,a=v.a+Math.PI*0.8-t*0.6;cam.position.set(v.x+Math.cos(a)*260,yy+90,v.y+Math.sin(a)*260);cam.lookAt(v.x,yy-30,v.y);setFov(cam,58);},
  text(f){caption(f,'Fly · Land on Helipads','এয়ারপোর্ট · মেডিকেল · বন্দর','#9be7ff',1);}},
  // plane take-off
 {n:110,setup(){gameMin=10*60+30;clearAround();const d=RWY_DIR;const v=makeVehicle('plane',(RWY.a[0]+d[0]*2)*T,(RWY.a[1]+d[1]*2)*T,Math.atan2(d[1],d[0]));v.ai='player';v.keep=true;v.speed=4;v.hp=1e9;vehicles.push(v);follow(v);keys.KeyW=true;sim(2);},
  end(){clearKeys();},
  cam:(f,n)=>cam=>{const v=player.car||TG,yy=hOf(v),c=Math.cos(v.a),s=Math.sin(v.a);cp.set(v.x-c*240-s*170,yy+80,v.y-s*240+c*170);if(f===0)cam.position.copy(cp);else cam.position.lerp(cp,0.2);cam.lookAt(v.x+c*80,yy,v.y+s*80);setFov(cam,56);},
  msgs:1,text(f){caption(f,'Take off from Shah Amanat','এয়ারপোর্ট থেকে প্লেন ওড়াও','#9be7ff');}},
  // army tank firing
 {n:95,setup(){gameMin=12*60+20;clearAround();const v=makeVehicle('tank',103*T,19.5*T,-0.4);v.ai='player';v.keep=true;v.hp=1e9;vehicles.push(v);follow(v);sim(2);},
  frameHook(f){keys.KeyQ=(f%24)<3;keys.KeyA=f>20&&f<32;},end(){clearKeys();},cam:drone(-120,260,230,56),
  text(f){caption(f,'Army Base','ট্যাংক · হেলিকপ্টার · ফাইটার জেট','#7dff9b');}},
  // fire truck puts out a fire
 {n:100,setup(){gameMin=13*60+30;clearAround();fires.length=0;let fx=0,fy=0;
   for(let r=0;r<14&&!fx;r++)for(let y=24-r;y<=24+r&&!fx;y++)for(let x=40-r;x<=40+r&&!fx;x++){if(map[y*MW+x]===BLD&&map[(y+2)*MW+x]===ROAD&&map[(y+1)*MW+x]!==BLD){fx=x;fy=y;}}
   startFire(fx,fy,'test');const v=makeVehicle('firetruck',(fx+.5)*T,(fy+2.6)*T,-Math.PI/2);v.ai='player';v.keep=true;v.hp=1e9;vehicles.push(v);follow(v);D.fireAt=[fx,fy];sim(20);},
  frameHook(f){keys.KeyQ=f>12;},end(){clearKeys();},cam:(f,n)=>cam=>{const v=TG,fx=(D.fireAt[0]+.5)*T,fy=(D.fireAt[1]+.5)*T,mx=(v.x+fx)/2,my=(v.y+fy)/2;cam.position.set(mx+90-f*0.5,400,my+230);cam.lookAt(mx,20,my);setFov(cam,56);},
  text(f){caption(f,'Fire Service','Q চেপে আগুন নেভাও','#ff8f8f');}},
 // 9. jump & splash into the river
 {n:85,setup(){gameMin=11*60;SETTINGS.time='auto';clearAround();onFoot(60.9*T,24.3*T);player.a=0;keys.KeyW=true;keys.ShiftLeft=true;sim(2);},
  frameHook(f){player.a=player.swim?player.a:0;R3.lookBy(-R3.camYaw());if(f===24)keys.Space=true;if(f===27)keys.Space=false;if(player.swim){keys.ShiftLeft=false;D.sw=(D.sw||0)+1;if(D.sw>22)keys.KeyW=false;}else if(f<5)D.sw=0;},end(){clearKeys();},
  cam:(f,n)=>cam=>{const p=player;cam.position.set(p.x-60,90,p.y-140);cam.lookAt(p.x+20,5,p.y);setFov(cam,56);},
  text(f){caption(f,'Jump · Run · Swim','লাফ দাও, ঝাঁপ দাও!','#7dff9b',1);}},
 // 10. night city
 {n:110,setup(){SETTINGS.time='night';gameMin=21*60+30;clearAround();frame=frame-(frame%SIG_C)+SIG_C;const v=mkTraffic('bus',1,2,2,2,40,1,4.2);follow(v);
   for(const [t,ty,l] of[[180,'cng',1],[260,'car',0],[380,'rickshaw',1],[470,'cng',0]])mkTraffic(ty,1,2,2,2,t,l);sim(40);},cam:chase(170,75,200,60),
  text(f){caption(f,'রাতের চট্টগ্রাম','Street lamps · shop lights','#ffe066',1);}},
 // 11. end card
 {n:125,setup(){SETTINGS.time='auto';gameMin=17*60+40;clearAround();const v=mkTraffic('cng',4,3,4,4,60,1);follow(v);sim(20);},cam:orbit(47*T,32*T,520,760,300,560,0.6,1.05,40,55),
  text(f){g.fillStyle=`rgba(10,6,20,${0.5*ease(f/15)})`;g.fillRect(0,0,W,H);flash(f);
   big('CTG RUSH',EN,160,W/2,620,{a:ease((f-4)/12),sc:0.8+0.2*ease((f-4)/12)});
   pill('Play FREE in your browser',EN,60,W/2,800,{a:ease((f-14)/10),fg:'#7dff9b'});
   pill('No download · Phone & PC',EN,44,W/2,910,{a:ease((f-22)/10)});
   pill('riajulhaqueshuvo.github.io/CTG-Rush',EN,44,W/2,1240,{a:ease((f-30)/10),bg:'rgba(255,140,50,.92)',fg:'#1a0d24'});
   pill('Link in bio',EN,40,W/2,1350,{a:ease((f-38)/10)});}},
];
D.total=D.shots.reduce((s,x)=>s+x.n,0);
D.starts=[];{let s=0;for(const x of D.shots){D.starts.push(s);s+=x.n;}}
let cur=-1;
D.frame=function(n,skip){paused=true; // the page's own loop must not run extra updates between our frames

  let k=0,s=n;while(s>=D.shots[k].n){s-=D.shots[k].n;k++;}
  if(k!==cur){if(cur>=0&&D.shots[cur].end)D.shots[cur].end();cur=k;cy=null;msgs.length=0;D.shots[k].setup();}
  const sh=D.shots[k];if(sh.frameHook)sh.frameHook(s);
  sim(2);mission=null;if(typeof nextFireAt!=='undefined')nextFireAt=frame+1e6;if(!sh.msgs)msgs.length=0;else msgs.splice(0,Math.max(0,msgs.length-1));if(!TG){bustT=0;}
  R3.camHook=sh.cam?sh.cam(s,sh.n):null;
  if(skip){if(R3.camHook)R3.camHook(R3.cam);return '';}
  for(let q=vehicles.length-1;q>=0;q--){const o=vehicles[q];if(!isFinite(o.x)||!isFinite(o.y)||!isFinite(o.a)){vehicles.splice(q,1);D.bad=(D.bad||0)+1;}}
  jobs.length=0;paused=false;render();paused=true;
  g.drawImage(R3.renderer.domElement,0,0,W,H);g.drawImage(cvs,0,0,W,H);sh.text(s);
  return out.toDataURL('image/jpeg',0.9).slice(23);
};
return D.total;
})()
