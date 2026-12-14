import {openChrome} from './cdp.mjs';
const [prof]=process.argv.slice(2);
const c=await openChrome(process.env.URL||'http://127.0.0.1:8765/ctg-rush/index.html',{prof,w:900,h:600,port:9355});
for(let k=0;k<120;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
await c.ev(`document.getElementById('play').click();`);await new Promise(r=>setTimeout(r,1500));
console.log(await c.ev(`(()=>{const out={pairs:0,samples:0,forced:0,turn:0,node:0,straight:0,deep:0,types:{},spd:{}};player.x=60*T;player.y=30*T;
 const nearNode=v=>{for(let i=0;i<30;i++)for(let j=0;j<8;j++){const p=nodePos(i,j);if(Math.abs(p.x-v.x)<2.2*T&&Math.abs(p.y-v.y)<2.2*T)return true;}return false;};
 for(let f=0;f<6000;f++){update();if(f%3)continue;const tr=vehicles.filter(v=>v.ai==='traffic'&&!(v.alt>0)&&v.type!=='boat');out.samples+=tr.length;
  for(let i=0;i<tr.length;i++)for(let j=i+1;j<tr.length;j++){const a=tr[i],b=tr[j];if(Math.abs(a.x-b.x)>100||Math.abs(a.y-b.y)>100)continue;if(Math.abs(levelH(a)-levelH(b))>30)continue;
   let o=0;for(const [ax,ay,ar] of circlesOf(a))for(const [bx,by,br] of circlesOf(b))o=Math.max(o,ar+br-Math.hypot(bx-ax,by-ay));
   if(o>4){out.pairs++;if(o>10)out.deep++;if(a.block>200||b.block>200)out.forced++;else if(a.turn||b.turn)out.turn++;else if(nearNode(a)||nearNode(b))out.node++;else out.straight++;const k=[a.type,b.type].sort().join('-');out.types[k]=(out.types[k]||0)+1;}}
  if(f%1000===0)for(const v of tr){out.spd[v.type]=out.spd[v.type]||[];out.spd[v.type].push(+v.speed.toFixed(2));}}
 for(const k in out.spd){const a=out.spd[k];out.spd[k]=+(a.reduce((s,x)=>s+x,0)/a.length).toFixed(2);}
 return JSON.stringify(out);})()`));c.close();process.exit(0);
