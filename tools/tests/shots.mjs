import {openChrome} from './cdp.mjs';import fs from 'node:fs';
const [prof,tag,which]=process.argv.slice(2);
const c=await openChrome('http://127.0.0.1:8765/ctg-rush/index.html',{prof,w:1280,h:720,port:9353});
for(let k=0;k<120;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
await c.ev(`window._errs=[];window.addEventListener('error',e=>_errs.push(e.message+' '+(e.filename||'').split('/').pop()+':'+e.lineno));document.getElementById('play').click();`);await new Promise(r=>setTimeout(r,2000));
await c.ev(`(()=>{weather.rain=0;weather.target=0;weather.next=1e9;R3.setGraphics('high');gameMin=600;
 const orig=R3.renderer.render.bind(R3.renderer);R3.renderer.render=(s,cam)=>{const f=window._camFix;if(f){cam.position.set(...f.pos);cam.up.set(0,1,0);cam.lookAt(...f.look);cam.updateMatrixWorld();}orig(s,cam);};return 1;})()`);
const fixed={
 para:`(()=>{player.x=96*T;player.y=50*T;return {p:[96*T,330,50*T],l:[102*T,0,42*T]};})()`,
 hpara:`(()=>{player.x=88*T;player.y=26*T;return {p:[86*T,300,30*T],l:[92*T,0,22*T]};})()`,
 bridge:`(()=>{const b=BRIDGES[2],cx=(b.X0+b.X1)/2,cz=(b.y0+b.y1+1)/2*T;player.x=cx;player.y=cz+9*T;
   const bt=makeVehicle('boat',cx+20,cz+1.2*T,-Math.PI/2);bt.ai='parked';vehicles.push(bt);const c1=makeVehicle('car',cx-70,b.y0*T+T*0.5,0);c1.ai='parked';vehicles.push(c1);const c2=makeVehicle('bus',b.X0+60,(b.y1+0.5)*T,Math.PI);c2.ai='parked';vehicles.push(c2);
   return {p:[cx-260,40,cz+330],l:[cx,30,cz]};})()`,
 bridge2:`(()=>{const b=BRIDGES[0],cx=(b.X0+b.X1)/2,cz=(b.y0+b.y1+1)/2*T;player.x=cx;player.y=cz+8*T;return {p:[b.X0-200,140,cz+240],l:[cx,30,cz]};})()`,
 air:`(()=>{gameMin=10*60;player.x=97*T;player.y=160*T;return {p:[90*T,900,186*T],l:[78*T,0,160*T]};})()`,
 bside:`(()=>{const b=BRIDGES[1],cx=(b.S0+b.S1)/2;player.x=cx;player.y=(b.y1+14)*T;const bt=makeVehicle('boat',(b.x0+5)*T,(b.y1+2.5)*T,-Math.PI/2);bt.ai='parked';vehicles.push(bt);const c1=makeVehicle('bus',b.S0+3*T,(b.y1+0.5)*T,0);c1.ai='parked';vehicles.push(c1);return {p:[cx,70,(b.y1+16)*T],l:[cx,40,b.y0*T]};})()`,
 agra:`(()=>{player.x=142*T;player.y=122*T;return {p:[128*T,520,142*T],l:[146*T,0,118*T]};})()`,
 port:`(()=>{player.x=104*T;player.y=190*T;return {p:[92*T,560,212*T],l:[112*T,0,188*T]};})()`,
 fly:`(()=>{gameMin=10*60;player.x=50*T;player.y=50*T;for(const m of R3.scene.children)if(m.material&&m.material.transparent&&m.geometry&&m.geometry.type==="CylinderGeometry")m.visible=false;for(let k=0;k<4;k++){const v=makeVehicle(k%2?'bus':'car',(k<2?46.5:47.5)*T,(14+k*6)*T,k<2?-Math.PI/2:Math.PI/2);v.ai='parked';v.fly=true;vehicles.push(v);}jobs.length=0;return {p:[47*T,330,58*T],l:[47*T,70,36*T]};})()`,
 gate:`(()=>{gameMin=10*60;train.pos=40*T;train.speed=1;train.stopT=0;for(let k=0;k<5;k++)update();train.pos=40*T;player.x=56*T;player.y=24*T;return {p:[56*T,120,26*T],l:[47*T,10,21*T]};})()`,
 sholo:`(()=>{gameMin=17*60;const s=STATIONS[2];player.x=s.x+60;player.y=(RAIL_ROW+3.2)*T;for(let k=0;k<200;k++)update();return {p:[s.x-3*T,95,(RAIL_ROW+6)*T],l:[s.x+T,20,(RAIL_ROW+1.5)*T]};})()`,
 night:`(()=>{SETTINGS.time='night';gameMin=22*60;player.x=36.5*T;player.y=27*T;for(let k=0;k<30;k++)update();return {p:[33*T,70,31*T],l:[38*T,10,26*T]};})()`,
 mob:`(()=>{SETTINGS.time='auto';overlay=null;player.hp=100;gameMin=11*60;player.x=55*T;player.y=36.5*T;startMob(player.x,player.y,'test');for(let k=0;k<70;k++)update();return {p:[player.x-90,70,player.y+110],l:[player.x,10,player.y]};})()`,
 jump:`(()=>{SETTINGS.time='auto';overlay=null;MOB.on=false;for(let i=peds.length-1;i>=0;i--)if(peds[i].mob)peds.splice(i,1);player.hp=100;gameMin=11*60;player.x=58*T;player.y=36.6*T;keys.Space=true;for(let k=0;k<8;k++)update();keys.Space=false;return {p:[player.x-60,40,player.y+70],l:[player.x,15,player.y]};})()`,
 swim:`(()=>{SETTINGS.time='auto';overlay=null;player.hp=100;gameMin=11*60;player.x=62.6*T;player.y=24*T;keys.KeyD=true;for(let k=0;k<30;k++)update();keys.KeyD=false;for(let k=0;k<2;k++)update();return {p:[player.x-70,40,player.y+50],l:[player.x,0,player.y]};})()`,
 bldg:`(()=>{gameMin=10*60;player.x=34*T;player.y=19*T;return {p:[28*T,160,24*T],l:[40*T,40,16*T]};})()`,
 heli:`(()=>{gameMin=10*60;const p=HELIPADS[1]||HELIPADS[0];player.x=p.x;player.y=p.y+3*T;return {p:[p.x-200,260,p.y+260],l:[p.x,0,p.y]};})()`,
 army:`(()=>{player.x=118*T;player.y=27*T;return {p:[117*T,520,33*T],l:[117*T,0,16*T]};})()`,
 garm:`(()=>{gameMin=8*60;player.x=137*T;player.y=47*T;return {p:[137*T,330,52*T],l:[137*T,40,36*T]};})()`,
 east:`(()=>{player.x=150*T;player.y=50*T;return {p:[148*T,300,58*T],l:[150*T,0,46*T]};})()`,
 bostee:`(()=>{gameMin=10*60;player.x=205*T;player.y=36.5*T;return {p:[202*T,150,44*T],l:[206*T,20,33*T]};})()`,
 colony:`(()=>{gameMin=10*60;const n=NODES.find(([i,j])=>i>=15&&j%1);const p=nodePos(n[0],n[1]);player.x=p.x;player.y=p.y;return {p:[p.x-60,70,p.y+150],l:[p.x+200,20,p.y-60]};})()`,
 dense_air:`(()=>{gameMin=10*60;player.x=170*T;player.y=45*T;return {p:[165*T,700,62*T],l:[172*T,0,42*T]};})()`,
 police:`(()=>{player.x=52*T;player.y=47*T;return {p:[47*T,150,48.6*T],l:[52*T,40,42*T]};})()`,
 cop:`(()=>{const [i,j]=[...COPS][2].split(',').map(Number),p=nodePos(i,j);player.x=p.x+150;player.y=p.y+60;return {p:[p.x+90,48,p.y+70],l:[p.x,18,p.y]};})()`,
};
const drive=['car','bus','bike','cng','truck','plane','ondeck'];
const list=which?which.split(','):[...Object.keys(fixed),...drive];
for(const n of list){
 if(fixed[n]){await c.ev(`(()=>{const v=${fixed[n]};window._camFix={pos:v.p,look:v.l};player.car=null;R3.camMode=0;msgs.length=0;for(let k=0;k<40;k++){update();}for(let k=0;k<4;k++)R3.render();render();return 1;})()`);}
 else if(n==='ondeck')await c.ev(`(()=>{window._camFix=null;msgs.length=0;const b=BRIDGES[2];const v=makeVehicle('car',b.X0-3*T,(b.y1+0.5)*T,0);vehicles.push(v);v.ai='player';player.car=v;R3.camMode=0;for(let k=0;k<60;k++){keys.KeyW=true;update();R3.render();}keys.KeyW=false;render();return 1;})()`);
 else await c.ev(`(()=>{window._camFix=null;msgs.length=0;const p=nodePos(4,2);const v=makeVehicle('${n}',p.x-7*T,p.y+T*0.5,0);vehicles.push(v);v.ai='player';player.car=v;R3.camMode=3;
   for(let k=0;k<30;k++){keys.KeyW=k<26;keys.KeyD=k>=22;update();R3.render();}keys.KeyW=false;keys.KeyD=false;render();return 1;})()`);
 const r=await c.send('Page.captureScreenshot',{format:'jpeg',quality:80});fs.writeFileSync(`s_${tag}_${n}.jpg`,Buffer.from(r.result.data,'base64'));
 await c.ev(`(()=>{if(player.car){const v=player.car;player.car=null;vehicles.splice(vehicles.indexOf(v),1);}return 1;})()`);}
console.log(await c.ev(`JSON.stringify({e:_errs})`));c.close();process.exit(0);
