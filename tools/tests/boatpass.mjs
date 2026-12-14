import {openChrome} from './cdp.mjs';
const [prof]=process.argv.slice(2);
const c=await openChrome('http://127.0.0.1:8765/ctg-rush/index.html',{prof,w:900,h:600,port:9354});
for(let k=0;k<120;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
await c.ev(`window._errs=[];window.addEventListener('error',e=>_errs.push(e.message));document.getElementById('play').click();`);await new Promise(r=>setTimeout(r,1500));
console.log(await c.ev(`(()=>{const out=[];
 // drive a boat along the river from north to south under every main-river bridge
 for(const b of BRIDGES){let cx=(b.X0+b.X1)/2,best=-1;for(let x=b.x0+1;x<b.x1;x++){const h=Math.min(deckAt(b,x*T),deckAt(b,(x+1)*T));if(h>best&&tileAt(x,b.y0-2)===WATER){best=h;cx=(x+.5)*T;}} /* boats steer for the high part of the span */const v=makeVehicle('boat',cx,(b.y0-3)*T,Math.PI/2);vehicles.push(v);v.ai='player';player.car=v;let minY=1e9,maxY=-1e9;
   for(let f=0;f<240;f++){for(const k in keys)keys[k]=false;keys.KeyW=true;update();minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y);}
   out.push('bridge '+b.x0+'-'+b.x1+' rows '+b.y0+'-'+b.y1+': boat went from row '+(b.y0-3)+' to row '+(v.y/T).toFixed(1)+(v.y>(b.y1+1)*T?' PASSED':' blocked'));
   player.car=null;vehicles.splice(vehicles.indexOf(v),1);}
 // car across bridge 2
 const b=BRIDGES[2];const v=makeVehicle('car',b.X0-3*T,(b.y1+0.5)*T,0);vehicles.push(v);v.ai='player';player.car=v;for(const o of vehicles)if(o.ai==='traffic'){o.x=-9e3;o.y=-9e3;}
 let mx=0;for(let f=0;f<400;f++){for(const k in keys)keys[k]=false;keys.KeyW=Math.abs(v.speed)<3;update();mx=Math.max(mx,deckY(v.x,v.y));}
 out.push('car crossed: x '+((v.x-b.X1)/T).toFixed(1)+' tiles past the east end, max deck '+mx.toFixed(0)+' hp '+v.hp.toFixed(0));
 return out.join('\\n')+' errs:'+_errs.join(';');})()`));c.close();process.exit(0);
