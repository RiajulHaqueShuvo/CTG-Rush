import {openChrome} from './cdp.mjs';
const [prof]=process.argv.slice(2);
const c=await openChrome('http://127.0.0.1:8765/ctg-rush/index.html',{prof,w:900,h:600,port:9354});
for(let k=0;k<120;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
await c.ev(`document.getElementById('play').click();`);await new Promise(r=>setTimeout(r,1500));
console.log(await c.ev(`(()=>{const o={};player.x=58*T;player.y=36.6*T;keys.Space=true;let mj=0;for(let k=0;k<40;k++){update();mj=Math.max(mj,player.jz||0);if(k===2)keys.Space=false;}o.jumpMax=Math.round(mj);
 player.stam=100;keys.ShiftLeft=true;keys.KeyD=true;const x0=player.x;for(let k=0;k<60;k++)update();o.run60=Math.round(player.x-x0);for(let k=0;k<400;k++)update();o.stamAfter=Math.round(player.stam);o.tired=!!player.tired;keys.ShiftLeft=false;keys.KeyD=false;
 // swim: find a water tile next to land
 let wx=0,wy=0;for(let x=60;x<80&&!wx;x++)if(map[40*MW+x]===WATER){wx=x;wy=40;}player.x=(wx+0.5)*T;player.y=(wy+0.5)*T;parts.length=0;keys.KeyD=true;for(let k=0;k<30;k++)update();keys.KeyD=false;
 o.swim=player.swim;o.drops=parts.filter(p=>p.drop).length;o.smoke=parts.filter(p=>!p.drop&&p.z===undefined).length;
 // train at Sholoshahar: students board
 const s=STATIONS[2];const before=peds.filter(p=>p.stu).length;train.pos=s.x;train.speed=0;train.stopT=290;player.x=s.x;player.y=(RAIL_ROW+3)*T;for(let k=0;k<240;k++)update();o.stuBefore=before;o.stuAfterTrain=peds.filter(p=>p.stu).length;
 train.stopT=0;train.pos=s.x-20*T;for(let k=0;k<1500;k++)update();o.stuLater=peds.filter(p=>p.stu).length;
 // mob from a CNG crash
 MOB.on=false;MOB.cd=0;for(let i=peds.length-1;i>=0;i--)if(peds[i].mob)peds.splice(i,1);overlay=null;player.hp=100;
 const me=makeVehicle('car',60*T,36.5*T,0);vehicles.push(me);player.car=me;const cng=makeVehicle('cng',60*T+40,36.5*T,Math.PI);cng.ai='parked';vehicles.push(cng);me.speed=5;keys.KeyW=true;for(let k=0;k<20;k++)update();keys.KeyW=false;
 o.mob=MOB.on;o.inCar=!!player.car;o.mobN=peds.filter(p=>p.mob).length;
 // background tab: sound suspended
 o.ac=typeof AC!=='undefined'&&AC?AC.state:'none';
 return JSON.stringify(o);})()`));c.close();process.exit(0);
