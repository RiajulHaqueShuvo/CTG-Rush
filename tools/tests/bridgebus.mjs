// drive a bus and a truck (the player's) over every bridge in both directions: tilt, sudden tilt changes, speed, damage
import {openChrome} from './cdp.mjs';
const [prof]=process.argv.slice(2);
const c=await openChrome(process.env.URL||'http://127.0.0.1:8765/ctg-rush/index.html',{prof,w:900,h:600,port:9347});
for(let k=0;k<160;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
await c.ev(`document.getElementById('play').click();`);await new Promise(r=>setTimeout(r,1500));
console.log(await c.ev(`(()=>{const out=[];
 for(const b of BRIDGES)for(const type of['bus','truck'])for(const dir of[1,-1]){
  for(let i=vehicles.length-1;i>=0;i--)if(vehicles[i].ai==='traffic')vehicles.splice(i,1);
  const ly=(dir>0?b.y1+0.5:b.y0+0.5)*T,x0=dir>0?b.S0-3*T:b.S1+3*T,x1=dir>0?b.S1+3*T:b.S0-3*T;
  const v=makeVehicle(type,x0,ly,dir>0?0:Math.PI);vehicles.push(v);v.ai='player';player.car=v;const hp0=v.hp;
  let maxP=0,maxDP=0,prevP=null,minV=99,maxY=0,ok=false,f=0,stop=0;
  for(;f<1500;f++){for(const k in keys)keys[k]=false;keys.KeyW=true;const e=wrapA(Math.atan2(ly-v.y,(dir>0?60:-60))-v.a);if(e>0.02)keys.KeyD=true;else if(e<-0.02)keys.KeyA=true;
   for(let i=vehicles.length-1;i>=0;i--)if(vehicles[i].ai==='traffic')vehicles.splice(i,1);
   update();const [y,p]=deckPose(v);maxY=Math.max(maxY,y);const pd=Math.abs(p)*57.3;maxP=Math.max(maxP,pd);if(prevP!==null)maxDP=Math.max(maxDP,Math.abs(p-prevP)*57.3);prevP=p;
   if(f>60&&Math.abs(v.x-x0)>2*T)minV=Math.min(minV,Math.abs(v.speed));if(f>60&&Math.abs(v.speed)<0.3)stop++;
   if((x1-v.x)*dir<0){ok=true;break;}}
  for(const k in keys)keys[k]=false;
  out.push([b.x0+'-'+b.x1+'r'+b.y0,type,dir>0?'E':'W',ok?'PASS':'FAIL',f,'tilt'+maxP.toFixed(1),'jerk'+maxDP.toFixed(2),'minv'+minV.toFixed(1),'stop'+stop,'dmg'+(hp0-v.hp).toFixed(0),'top'+maxY.toFixed(0),'ramp'+b.aw+'/'+b.ae]);
  player.car=null;vehicles.splice(vehicles.indexOf(v),1);}
 return out.map(r=>r.join(' ')).join('\\n');})()`));c.close();process.exit(0);
