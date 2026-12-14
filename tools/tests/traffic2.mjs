import {openChrome} from './cdp.mjs';
const [prof]=process.argv.slice(2);
const c=await openChrome('http://127.0.0.1:8765/ctg-rush/index.html',{prof,w:900,h:600,port:9350});
for(let k=0;k<120;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
await c.ev(`window._errs=[];window.addEventListener('error',e=>_errs.push(e.message));document.getElementById('play').click();`);await new Promise(r=>setTimeout(r,1500));
console.log(await c.ev(`(()=>{use3D=false;const tr=()=>vehicles.filter(v=>v.ai==='traffic');let sp=0,n=0,off=0,samples=0,spin=0,overlap=0;const pos=new Map();
 for(let f=0;f<3000;f++){const pa=new Map(tr().map(v=>[v,v.a]));update();if(f===1000)tr().forEach(v=>pos.set(v,[v.x,v.y]));
  if(f>1000&&f%5===0)for(const v of tr()){sp+=Math.abs(v.speed);n++;if(v.w<90)continue;samples++;
    // a long vehicle's corners off the road (on buildings) or spinning fast?
    const c_=Math.cos(v.a),s_=Math.sin(v.a);for(const [fx,fz] of [[.5,.5],[.5,-.5],[-.5,.5],[-.5,-.5]]){const x=v.x+c_*v.w*fx-s_*v.h*fz,y=v.y+s_*v.w*fx+c_*v.h*fz;const t=tileAtP(x,y);if(SOLID[t]){off++;break;}}
    if(pa.has(v)&&Math.abs(wrapA(v.a-pa.get(v)))>0.12)spin++;
    for(const o of tr())if(o!==v&&Math.hypot(o.x-v.x,o.y-v.y)<(v.w+o.w)/2-10){const dxo=o.x-v.x,dyo=o.y-v.y;const along=Math.abs(dxo*c_+dyo*s_),side=Math.abs(-dxo*s_+dyo*c_);if(along<(v.w+o.w)/2-8&&side<(v.h+o.h)/2-6)overlap++;}}}
 let moved=0,stuck=0;for(const [v,p] of pos){if(Math.hypot(v.x-p[0],v.y-p[1])>200)moved++;else stuck++;}
 return JSON.stringify({traffic:tr().length,avgSpeed:+(sp/n).toFixed(2),moved,stuck,longSamples:samples,longOnBuildings:off,longSpinning:spin,longOverlap:overlap,errs:_errs.slice(0,5)});})()`));c.close();process.exit(0);
