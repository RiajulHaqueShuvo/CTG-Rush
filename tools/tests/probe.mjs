import {openChrome} from './cdp.mjs';
const [prof,js]=process.argv.slice(2);
const c=await openChrome('http://127.0.0.1:8765/ctg-rush/index.html',{prof,w:900,h:600,port:9339});
for(let k=0;k<80;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
console.log(await c.ev(js));c.close();process.exit(0);
