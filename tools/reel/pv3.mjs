import {openChrome} from './cdp.mjs';import fs from 'node:fs';
const [prof,outDir,list,extra]=process.argv.slice(2);
const c=await openChrome('http://127.0.0.1:8790/index.html',{prof,port:9362,w:540,h:960,dsf:2});
for(let k=0;k<120;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
await c.ev(`document.getElementById('play').click();`);await new Promise(r=>setTimeout(r,600));
await c.ev(fs.readFileSync('director3.js','utf8'));
if(extra)console.log(await c.ev(extra));
const want=list.split(',').map(Number);let last=-1;
for(const n of want){ // step through frames in between quickly (sim only), render wanted ones
  const d=await c.ev(`(()=>{for(let m=${last}+1;m<${n};m++)DIR.frame(m,true);return DIR.frame(${n});})()`);last=n;
  fs.writeFileSync(`${outDir}/q${String(n).padStart(4,'0')}.jpg`,Buffer.from(d,'base64'));}
if(process.env.POST)console.log(await c.ev(process.env.POST));
const ims=want.map(n=>`${outDir}/q${String(n).padStart(4,'0')}.jpg`);fs.writeFileSync(`${outDir}/list.txt`,ims.join('\n'));
c.close();process.exit(0);
