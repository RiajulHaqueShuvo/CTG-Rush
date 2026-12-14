import {openChrome} from './cdp.mjs';
const [prof,w,h]=process.argv.slice(2);
const c=await openChrome('http://127.0.0.1:8765/ctg-rush/index.html',{prof,w:+(w||1280),h:+(h||720),port:9342});
const t0=Date.now();
for(let k=0;k<120;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
const load=Date.now()-t0;
await c.ev(`window._errs=[];window.addEventListener('error',e=>_errs.push(e.message));document.getElementById('play').click();`);await new Promise(r=>setTimeout(r,2000));
console.log(await c.ev(`(()=>{const out={load:${load}};const m=(s,gm)=>{R3.setGraphics(s);gameMin=gm;for(let k=0;k<5;k++){update();R3.render();}const t=performance.now();for(let k=0;k<40;k++){update();R3.render();}return +((performance.now()-t)/40).toFixed(1);};
out.blds=R3.bparts.length;let tri=0;R3.bmeshes.forEach(m=>tri+=m.geometry.index?m.geometry.index.count/3:m.geometry.attributes.position.count/3);out.bldTris=tri|0;
out.high=m('high',600);out.low=m('low',600);out.high2=m('high',600);out.tris=R3.renderer.info.render.triangles;out.calls=R3.renderer.info.render.calls;
try{const v=vehicles.find(q=>q.type==='car');v.ai='player';player.car=v;for(let k=0;k<1200;k++){keys.KeyW=true;keys.KeyA=k%150<25;update();if(k%3===0){R3.render();render();}}keys.KeyW=keys.KeyA=false;use3D=false;for(let k=0;k<20;k++){update();render();}use3D=true;}catch(e){_errs.push('THROW '+e.message);}
out.errs=_errs;return JSON.stringify(out);})()`));c.close();process.exit(0);
