// tiny Chrome DevTools client: start headless Chrome, open the game, run JS in it
import {spawn} from 'node:child_process';
export async function openChrome(url,{w=1080,h=1920,port=9333,prof,dsf=1}={}){
  const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
  const p=spawn(chrome,['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${prof}`,`--window-size=${w},${h}`,`--force-device-scale-factor=${dsf}`,'--hide-scrollbars','--mute-audio',
    '--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check','about:blank'],{stdio:'ignore'});
  let ver;for(let k=0;k<60;k++){try{ver=await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();break;}catch(e){await new Promise(r=>setTimeout(r,250));}}
  const t=await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent('about:blank')}`,{method:'PUT'})).json();
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const wait=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&wait.has(m.id)){wait.get(m.id)(m);wait.delete(m.id);}};
  const send=(method,params={})=>new Promise(r=>{const i=++id;wait.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});
  const ev=async(expr)=>{const m=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true});
    if(m.result&&m.result.exceptionDetails)throw new Error(JSON.stringify(m.result.exceptionDetails).slice(0,800));return m.result&&m.result.result&&m.result.result.value;};
  await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:dsf,mobile:false});
  await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});await send('Page.enable');if(url!=='about:blank')await send('Page.navigate',{url});
  return {ev,send,close(){try{ws.close();}catch(e){}p.kill();}};
}
