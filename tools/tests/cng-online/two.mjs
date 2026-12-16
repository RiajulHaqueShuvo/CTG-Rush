import {openChrome} from './cdp.mjs';import fs from 'fs';
const W=ms=>new Promise(r=>setTimeout(r,ms)),U='http://127.0.0.1:8799/cng-run/index.html';
const mk=async(n,w,h,port)=>{const c=await openChrome('about:blank',{prof:process.cwd()+'/prof_'+n+Date.now()%1e6,w,h,port});await c.send('Runtime.enable');return c;};
const load=async(c,u)=>{await c.send('Page.navigate',{url:u});for(let k=0;k<150;k++){await W(300);if(await c.ev("typeof state!=='undefined'&&state==='title'&&!document.getElementById('b-play').disabled").catch(()=>0))return;}throw'load';};
const shot=async(c,f)=>{const r=await c.send('Page.captureScreenshot',{format:'jpeg',quality:80});fs.writeFileSync('mo/'+f+'.jpg',Buffer.from(r.result.data,'base64'));};
const A=await mk('a',900,600,9371),B=await mk('b',390,780,9372);let fail=0;const ok=(n,v,x='')=>{if(!v)fail++;console.log(v?'ok  ':'FAIL',n,x);};
const click=(c,s)=>c.ev(`(()=>{const b=document.querySelector(${JSON.stringify(s)});if(!b)return 'none '+${JSON.stringify(s)};b.click();return 1})()`);
const ERR="window.ERRS=[];addEventListener('error',e=>ERRS.push(e.message));addEventListener('unhandledrejection',e=>ERRS.push('rej '+e.reason));";
try{
for(const c of[A,B]){await c.send('Page.addScriptToEvaluateOnNewDocument',{source:ERR});}
await load(A,U);ok('hidden without address',await A.ev("getComputedStyle(document.getElementById('b-online')).display==='none'&&getComputedStyle(document.getElementById('b-board')).display==='none'"));
for(const c of[A])await c.ev("localStorage.setItem('cngrun.db','http://127.0.0.1:8798')");await load(A,U);await shot(A,'n_title');
await click(A,'#b-online');await W(200);await click(A,'[data-n=make]');ok('name needed',await A.ev("!ROOM"));
await A.ev("document.getElementById('n-name').value='<b>Ri\"aj';0");await click(A,'[data-n=make]');await W(1200);const code=await A.ev('ROOM&&ROOM.ok&&ROOM.code');ok('room made',code,code+' name '+await A.ev('ME.name'));await shot(A,'n_room');
await load(B,U);await B.ev("localStorage.setItem('cngrun.db','http://127.0.0.1:8798')");await load(B,U+'?room='+code);await W(600);ok('invite opens',await B.ev("document.getElementById('n-code').value")===code);await shot(B,'n_join');
await B.ev("document.getElementById('n-name').value='Karim ভাই';0");await click(B,'[data-n=join]');for(let k=0;k<20&&!(await B.ev('FR.size'));k++)await W(300);ok('B in room',await B.ev('ROOM&&ROOM.ok&&FR.size'),await B.ev('FR.size'));ok('A sees B',await A.ev("FR.size===1&&[...FR.values()][0].n"),await A.ev("[...FR.values()].map(f=>f.n).join()"));
await click(A,'[data-n=close]');await click(B,'[data-n=close]');await A.ev('startDay();0');await W(1500);await B.ev('startDay();0');await W(1500);
const NO="EVT={k:'normal'};for(const f of FEATS){f.done=true;}if(state==='modal')closeModal();";await A.ev(NO+"state='drive';0");await B.ev(NO+"0");
await A.ev("putPlayer(EMAP[node('gec').id+'>'+node('wasa').id],150,1);0");await B.ev("putPlayer(EMAP[node('gec').id+'>'+node('wasa').id],130,1);0");await W(2500);await shot(A,'n_a1');await shot(B,'n_b1');
const gap=await B.ev("(()=>{const f=[...FR.values()][0];return [f.x,f.z,!!f.mesh&&f.mesh.visible]})()"),pa=await A.ev('[PL.x,PL.z]');ok('place is right',Math.hypot(gap[0]-pa[0],gap[1]-pa[1])<1&&gap[2],JSON.stringify([gap,pa]));
// A drives; B measures how smooth the friend moves
await A.ev("for(const o of[...AG])removeAgent(o);if(state==='modal')closeModal();keys.KeyW=true;0");const tr=await B.ev("new Promise(r=>{const L=[];const t0=performance.now();let lx=null;const f=[...FR.values()][0];const q=()=>{const n=performance.now();if(lx)L.push([n-lx[2],Math.hypot(f.x-lx[0],f.z-lx[1])]);lx=[f.x,f.z,n];if(n-t0<5000)requestAnimationFrame(q);else r(L)};q()})");await A.ev('keys.KeyW=false;0');
const sp=tr.filter(q=>q[0]>4).map(q=>q[1]/q[0]*1000);{const z=sp.slice(sp.length*0.5|0).sort((a,b)=>a-b);console.log('p10',z[z.length*0.1|0].toFixed(1),'median',z[z.length*0.5|0].toFixed(1),'p90',z[z.length*0.9|0].toFixed(1));}console.log('friend speed m/s: max',Math.max(...sp).toFixed(1),'frames',sp.length,'still after start',sp.slice(sp.length*0.5|0).filter(v=>v<0.5).length,'A v',await A.ev('PL.v'));
await A.ev('honk();0');await W(700);ok('horn seen',await B.ev("[...FR.values()][0].hn")===1);
await B.ev("if(state==='modal')closeModal();togglePause();0");await click(B,'[data-net=on]');await W(200);await shot(B,'n_pause');await click(B,'[data-n=go]');await W(300);ok('go to friend',(await B.ev("Math.hypot([...FR.values()][0].x-PL.x,[...FR.values()][0].z-PL.z)"))<25&&await B.ev("state")==='drive',JSON.stringify(await B.ev("[state,[...FR.values()].map(f=>[f.x,f.z,f.h,f.on]),PL.x,PL.z,busy(),!!trip,document.querySelector('.warn')&&document.querySelector('.warn').textContent]")));await W(1200);await shot(B,'n_b2');
await B.ev('toggleMap();0');await W(300);await shot(B,'n_map');await B.ev('toggleMap();0');
// connection drop
await fetch('http://127.0.0.1:8798/_sim?kill=1');await W(5000);await A.ev("putPlayer(EMAP[node('gec').id+'>'+node('wasa').id],190,0);0");await W(1500);const q2=await B.ev("[[...FR.values()][0].x,[...FR.values()][0].z]"),a2=await A.ev('[PL.x,PL.z]');ok('works again after a drop',Math.hypot(q2[0]-a2[0],q2[1]-a2[1])<2);
// scores
await A.ev("save.run=754;day.money=1250;day.t=0;endDay('quit');0");await W(800);await shot(A,'n_sum');await click(A,'#mbox [data-net=lb]');await W(900);ok('A on the board',(await A.ev("document.getElementById('lb').textContent")).includes('12:34'),await A.ev("document.getElementById('lb').textContent"));
await B.ev("save.run=95;blast(AG[0]||{type:'bus',mesh:{}, x:0,z:0});0").catch(e=>console.log('blast',String(e).slice(0,200)));await W(900);ok('run is 0 after a blast',await B.ev('save.run')===0,'record '+await B.ev('ME.t'));
await click(A,'[data-n=tabm]');await W(700);ok('money tab',(await A.ev("document.getElementById('lb').textContent")).includes('৳'));
await fetch('http://127.0.0.1:8798/scores/AAAAAAAAAAAAAAAA.json',{method:'PUT',body:JSON.stringify({n:'<img src=x onerror=ERRS.push(1)>',t:50,m:5,d:{'.sv':'timestamp'}})}).then(r=>ok('rules refuse a long name',r.status===401));
await fetch('http://127.0.0.1:8798/scores/AAAAAAAAAAAAAAAA.json',{method:'PUT',body:JSON.stringify({n:'<b>x</b>',t:5000,m:5,d:{'.sv':'timestamp'}})});await click(A,'[data-n=tabt]');await W(700);await shot(A,'n_board');ok('html in a name is harmless',await A.ev("!document.querySelector('#lb b b')&&!document.querySelector('#lb span b')"));
await fetch('http://127.0.0.1:8798/scores/AAAAAAAAAAAAAAAA.json',{method:'PUT',body:JSON.stringify({n:'x',t:10,m:5,d:{'.sv':'timestamp'}})}).then(r=>ok('rules refuse a lower score',r.status===401));
await fetch('http://127.0.0.1:8798/rooms.json').then(r=>ok('room list is closed',r.status===401));await fetch('http://127.0.0.1:8798/scores.json').then(r=>ok('whole board is closed',r.status===401));await fetch('http://127.0.0.1:8798/scores.json',{method:'DELETE'}).then(r=>ok('board cannot be erased',r.status===401));
const full=[];for(let i=0;i<5;i++)await fetch(`http://127.0.0.1:8798/rooms/${code}/ZZZZZZZZZ${'ABCDE'[i]}.json`,{method:'PUT',body:JSON.stringify({n:'Bot'+i,c:i,p:'0,0,0,0,0,0,0,0,5',t:{'.sv':'timestamp'}})});await B.ev('leaveRoom();0');await W(700);ok('A sees leave',await A.ev("![...FR.values()].some(f=>f.n.startsWith('Karim'))"));
await B.ev(`joinRoom('${code}',false)`);await W(800);ok('full room refused',await B.ev('!ROOM'),await B.ev("document.querySelector('.warn')&&document.querySelector('.warn').textContent"));await B.ev("joinRoom('QQQQQQ',false)");ok('wrong code refused',await B.ev('!ROOM'));
for(const [n,c] of[['A',A],['B',B]])ok('no errors '+n,(await c.ev('ERRS.length'))===0,JSON.stringify(await c.ev('ERRS.slice(0,4)')));
const s=await(await fetch('http://127.0.0.1:8798/_stat')).json();console.log('writes',s.w,'bytes out',s.out,'denied',[...new Set(s.deny)].slice(0,12).join(' | '));
}catch(e){fail++;console.log('CRASH',String(e.stack||e).slice(0,700));}
console.log('FAILS',fail);A.close();B.close();process.exit(0);
