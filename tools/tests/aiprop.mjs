import {openChrome} from './cdp.mjs';
const [prof]=process.argv.slice(2);
const c=await openChrome(process.env.URL||'http://127.0.0.1:8765/ctg-rush/index.html',{prof,w:900,h:600,port:9352});
for(let k=0;k<120;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
await c.ev(`document.getElementById('play').click();`);await new Promise(r=>setTimeout(r,1500));
console.log(await c.ev(`(()=>{player.x=-5000;const kinds={};let n=0,hit=0,bld=0;const where={};
 const kind=b=>{const w=b.x1-b.x0,h=b.y1-b.y0;return Math.round(w)+'x'+Math.round(h);};
 for(let f=0;f<3000;f++){update();if(f%5)continue;for(const v of vehicles){if(v.ai!=='traffic')continue;n++;
   for(const [cx,cy,r] of circlesOf(v)){const rr=r*0.6;const l=R3.obst.get(Math.floor(cy/T)*MW+Math.floor(cx/T));let h=null;if(l)for(const b of l){if(cx+rr>b.x0&&cx-rr<b.x1&&cy+rr>b.y0&&cy-rr<b.y1){h=b;break;}}
     if(h){hit++;const k=kind(h);kinds[k]=(kinds[k]||0)+1;const wk=Math.floor(cx/T)+','+Math.floor(cy/T)+' '+k;where[wk]=(where[wk]||0)+1;break;}
     if(SOLID[tileAtP(cx,cy)]){bld++;const wk='B '+Math.floor(cx/T)+','+Math.floor(cy/T)+' '+tileAtP(cx,cy);where[wk]=(where[wk]||0)+1;break;}}}}
 return JSON.stringify({n,hit,bld,kinds,where:Object.entries(where).sort((a,b)=>b[1]-a[1]).slice(0,25)});})()`));c.close();process.exit(0);
