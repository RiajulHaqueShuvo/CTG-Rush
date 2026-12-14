import {openChrome} from './cdp.mjs';
const [prof]=process.argv.slice(2);
const c=await openChrome(process.env.URL||'http://127.0.0.1:8765/ctg-rush/index.html',{prof,w:900,h:600,port:9353});
for(let k=0;k<120;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
await c.ev(`document.getElementById('play').click();`);await new Promise(r=>setTimeout(r,1500));
console.log(await c.ev(`(()=>{const out={};
 for(const [typ,x0,y0,a0] of [['car',(FLY.x/T-0.5)*T,(FLY.z1/T+2.5)*T,-Math.PI/2],['bus',(FLY.x/T+0.5)*T,(FLY.z0/T-2)*T,Math.PI/2],['truck',(FLY.x/T-0.5)*T,(FLY.z1/T+2.5)*T,-Math.PI/2]]){
  if(player.car){const i=vehicles.indexOf(player.car);if(i>=0)vehicles.splice(i,1);player.car=null;}
  const v=makeVehicle(typ,x0,y0,a0);v.hp=1e9;vehicles.push(v);player.car=v;keys.KeyW=true;let mx=0,log=[],maxTilt=0,minx=1e9,maxx=-1e9;
  for(let f=0;f<700;f++){update();const h=deckPose(v);mx=Math.max(mx,h[0]);maxTilt=Math.max(maxTilt,Math.abs(h[1])*57.3);if(v.fly){minx=Math.min(minx,v.x);maxx=Math.max(maxx,v.x);}if(f%70===0)log.push([Math.round(v.y/T*10)/10,Math.round(h[0]),v.fly?1:0,Math.round(v.speed*10)/10]);}
  keys.KeyW=false;out[typ]={maxH:Math.round(mx),maxTilt:+maxTilt.toFixed(1),xs:[minx/T,maxx/T].map(q=>+q.toFixed(2)),end:[+(v.x/T).toFixed(1),+(v.y/T).toFixed(1)],log};}
 if(player.car){const i=vehicles.indexOf(player.car);if(i>=0)vehicles.splice(i,1);player.car=null;}player.x=FLY.x+3*T;player.y=(FLY.z0+FLY.z1)/2;
 let fly=0,hs=[],tot=0;for(let f=0;f<1500;f++){update();if(f%10)continue;for(const v of vehicles)if(v.ai==='traffic'){tot++;if(v.fly){fly++;hs.push(Math.round(deckPose(v)[0]));}}}
 out.ai={tot,fly,maxH:Math.max(0,...hs),fl:vehicles.filter(v=>v.ai==="traffic"&&v.fi===FLY.col&&v.ti===FLY.col).map(v=>[v.lane,v.fj,v.tj,+(v.y/T).toFixed(1),+(v.x/T).toFixed(2),v.fly?1:0])};return JSON.stringify(out);})()`));c.close();process.exit(0);
