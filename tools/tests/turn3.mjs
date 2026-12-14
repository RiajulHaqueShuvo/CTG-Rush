import {openChrome} from './cdp.mjs';
const [prof]=process.argv.slice(2);
const c=await openChrome('http://127.0.0.1:8765/ctg-rush/index.html',{prof,w:900,h:600,port:9357});
for(let k=0;k<120;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
await c.ev(`document.getElementById('play').click();`);await new Promise(r=>setTimeout(r,1500));
console.log(await c.ev(`(()=>{const out=[];
 for(const N of [[13,10],[12,9],[11,12]])for(const type of ['car','bus','truck'])for(const [lbl,key,lane] of [['left','KeyA',-0.5],['right','KeyD',-0.5]]){
  const p=nodePos(...N);const v=makeVehicle(type,p.x-6*T,p.y+T*lane,0);vehicles.push(v);v.ai='player';player.car=v;let maxRun=0,run=0,turnStart=null,hits=new Set();const startA=0;
  for(let f=0;f<500;f++){for(const o of vehicles)if(o!==v&&o.ai!=='parked'){o.x=-9e3;o.y=-9e3;}
    for(const k in keys)keys[k]=false;keys.KeyW=Math.abs(v.speed)<2.6;
    const lead=key==='KeyA'?(type==='car'?0.6:1.6):(type==='car'?-0.2:0.4); // start turning a bit before the centre (later for right turns)
    if(v.x>p.x-lead*T||turnStart!==null){if(turnStart===null)turnStart=f;if(Math.abs(wrapA(v.a-startA))<Math.PI/2-0.05)keys[key]=true;}
    const ox=v.x,oy=v.y,oh=v.hp;update();if(v.hp<oh)hits.add('dmg');
    if(Math.hypot(v.x-ox,v.y-oy)<0.3){run++;maxRun=Math.max(maxRun,run);if(run===30){const cs=circlesOf(v);for(const [cx,cy,r] of cs){for(let ty=Math.floor((cy-r)/T);ty<=Math.floor((cy+r)/T);ty++)for(let tx=Math.floor((cx-r)/T);tx<=Math.floor((cx+r)/T);tx++){if(SOLID[tileAt(tx,ty)])hits.add('tile'+tileAt(tx,ty));const l=R3.obst&&R3.obst.get(ty*MW+tx);if(l)for(const b of l){const nx=clamp(cx,b.x0,b.x1),ny=clamp(cy,b.y0,b.y1);if(Math.hypot(cx-nx,cy-ny)<r)hits.add('prop'+((b.x1-b.x0)|0)+'x'+((b.y1-b.y0)|0));}}}}}else run=0;}
  out.push(N+' '+type+' '+lbl+': heading '+(wrapA(v.a)*57.3|0)+' at '+((v.x-p.x)/T).toFixed(1)+','+((v.y-p.y)/T).toFixed(1)+' longest stop '+maxRun+' '+[...hits].join(' '));
  player.car=null;vehicles.splice(vehicles.indexOf(v),1);}
 return out.join('\\n');})()`));c.close();process.exit(0);
