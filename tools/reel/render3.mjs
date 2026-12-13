import {openChrome} from './cdp.mjs';import fs from 'node:fs';
const [prof,outDir,from,to]=process.argv.slice(2);
const c=await openChrome('http://127.0.0.1:8790/index.html',{prof,w:540,h:960,dsf:2});
for(let k=0;k<80;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
await c.ev(`document.getElementById('play').click();`);await new Promise(r=>setTimeout(r,400));
await c.ev(`for(let k=0;k<4;k++)R3.render();`);
const total=await c.ev(fs.readFileSync('director3.js','utf8'));
const a=+(from||0),b=Math.min(total,+(to||total));console.log("total",total);
const t0=Date.now();
for(let n=0;n<b;n++){const d=await c.ev(n<a?`DIR.frame(${n},true)`:`DIR.frame(${n})`);if(n>=a)fs.writeFileSync(`${outDir}/f${String(n).padStart(4,'0')}.jpg`,Buffer.from(d,'base64'));if(n%60===0)console.log(n,((Date.now()-t0)/1000).toFixed(0)+'s');}
console.log("bad",await c.ev("DIR.bad||0"));c.close();process.exit(0);
