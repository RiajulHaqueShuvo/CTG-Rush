import {openChrome} from './cdp.mjs';
const [prof]=process.argv.slice(2);
const c=await openChrome(process.env.URL||'http://127.0.0.1:8765/ctg-rush/index.html',{prof,w:900,h:600,port:9351});
for(let k=0;k<120;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
await c.ev(`document.getElementById('play').click();`);await new Promise(r=>setTimeout(r,1500));
console.log(await c.ev(`(()=>{const all=new Set();for(const l of R3.obst.values())for(const b of l)all.add(b);const L=[...all];const res={};
 for(const typ of ['car','bus','cng']){let tried=0,through=0;const ex=[];
 for(let n=0;n<L.length&&tried<150;n+=Math.max(1,(L.length/400)|0)){const b=L[n];const cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;
  let best=null;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const sx=cx-dx*110,sy=cy-dy*110;let ok=true;for(let s=0;s<=110;s+=8){const t=tileAtP(cx-dx*s,cy-dy*s);if(SOLID[t]||t===WATER){ok=false;break;}}if(ok){for(let s=40;s<=110;s+=6){const q=propPush(cx-dx*s,cy-dy*s,14);if(q[0]||q[1]){ok=false;break;}}}if(ok){best=[sx,sy,Math.atan2(dy,dx)];break;}}
  if(!best)continue;tried++;
  for(const v of vehicles.slice())if(v.ai==='traffic'){const i=vehicles.indexOf(v);vehicles.splice(i,1);}
  if(player.car){const i=vehicles.indexOf(player.car);if(i>=0)vehicles.splice(i,1);player.car=null;}
  const v=makeVehicle(typ,best[0],best[1],best[2]);v.hp=1e9;vehicles.push(v);player.car=v;keys.KeyW=true;let inside=false;
  for(let f=0;f<90;f++){update();const c_=circlesOf(v)[0];if(v.x>b.x0+1&&v.x<b.x1-1&&v.y>b.y0+1&&v.y<b.y1-1)inside=true;}
  keys.KeyW=false;const far=Math.hypot(v.x-best[0],v.y-best[1]);if(inside||far>200){through++;if(ex.length<6)ex.push([Math.round(cx/T*10)/10,Math.round(cy/T*10)/10,Math.round(b.x1-b.x0),Math.round(b.y1-b.y0),Math.round(far)]);}}
 res[typ]={tried,through,ex};}
 return JSON.stringify(res);})()`));c.close();process.exit(0);
