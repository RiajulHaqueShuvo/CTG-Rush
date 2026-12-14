// catch errors thrown while the game loads (hook installed before any page script runs)
import {openChrome} from './cdp.mjs';
const [prof,w,h]=process.argv.slice(2);
const c=await openChrome('about:blank',{prof,w:+(w||900),h:+(h||600),port:9345});
await c.send('Page.enable');
await c.send('Page.addScriptToEvaluateOnNewDocument',{source:`window._le=[];const _cw=console.warn;console.warn=(...a)=>{_le.push('WARN '+a.map(x=>x&&x.stack?String(x.stack).slice(0,300):String(x)).join(' '));_cw(...a);};addEventListener('error',e=>_le.push(String(e.message)+' @'+(e.filename||'').split('/').pop()+':'+e.lineno));const _ce=console.error;console.error=(...a)=>{_le.push('console: '+a.map(String).join(' '));_ce(...a);};`});
await c.send('Page.navigate',{url:'http://127.0.0.1:8765/ctg-rush/index.html'});
for(let k=0;k<120;k++){if(await c.ev(`!!(window.R3&&R3.ready&&!document.getElementById('play').disabled)`).catch(()=>false))break;await new Promise(r=>setTimeout(r,250));}
console.log(await c.ev(`JSON.stringify({le:_le,kids:R3.scene.children.length,vendors:(R3.vendors||[]).length,signals:typeof SIGNALS!=='undefined'?SIGNALS.length:'?'})`));c.close();process.exit(0);
