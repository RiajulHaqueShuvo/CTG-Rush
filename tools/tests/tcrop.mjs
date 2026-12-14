import {openChrome} from './cdp.mjs';import fs from 'node:fs';
const [prof,tag,x0,y0,x1,y1,extra]=process.argv.slice(2);
const c=await openChrome('http://127.0.0.1:8765/ctg-rush/index.html',{prof,w:900,h:600,port:9344});
for(let k=0;k<80;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
const d=await c.ev(`(()=>{const cv=R3.groundTex.image,s=cv.width/(MW*T);const o=document.createElement('canvas');o.width=(${x1}-${x0})*T*s;o.height=(${y1}-${y0})*T*s;
 const g=o.getContext('2d');g.drawImage(cv,${x0}*T*s,${y0}*T*s,o.width,o.height,0,0,o.width,o.height);return o.toDataURL('image/png');})()`);
fs.writeFileSync(`t_${tag}.png`,Buffer.from(d.split(',')[1],'base64'));
if(extra)console.log(await c.ev(extra));c.close();process.exit(0);
