// separate timing of game logic (update) and 3D drawing (R3.render), median of 5 runs of 30 frames
import {openChrome} from './cdp.mjs';
const [prof,w,h]=process.argv.slice(2);
const c=await openChrome((process.env.URL||'http://127.0.0.1:8765/ctg-rush/index.html'),{prof,w:+(w||1280),h:+(h||720),port:9343});
for(let k=0;k<160;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
await c.ev(`document.getElementById('play').click();`);await new Promise(r=>setTimeout(r,2000));
console.log(await c.ev(`(()=>{const med=a=>a.sort((x,y)=>x-y)[a.length>>1];const out={};
 const run=(q)=>{R3.setGraphics(q);SETTINGS.time="night";gameMin=1320;for(let k=0;k<10;k++){update();R3.render();}const U=[],Rr=[];
  for(let r=0;r<5;r++){let t=performance.now();for(let k=0;k<30;k++)update();U.push((performance.now()-t)/30);t=performance.now();for(let k=0;k<30;k++)R3.render();R3.renderer.getContext().finish();Rr.push((performance.now()-t)/30);}
  return {upd:+med(U).toFixed(2),ren:+med(Rr).toFixed(2),tris:R3.renderer.info.render.triangles,calls:R3.renderer.info.render.calls};};
 out.high=run('high');out.low=run('low');out.veh=vehicles.length;return JSON.stringify(out);})()`));c.close();process.exit(0);
