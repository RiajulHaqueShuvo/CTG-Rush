// small copy of the Firebase Realtime Database web interface that runs the real rules file
import http from 'http';import fs from 'fs';
String.prototype.matches=function(r){return r.test(this);};
const RULES=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).rules,PORT=+process.argv[3]||8798;let DB={};const SS=new Set();let stat={w:0,r:0,deny:[],out:0};
const get=(o,p)=>p.reduce((a,k)=>a==null?null:a[k]??null,o);
const snap=v=>({val:()=>v,exists:()=>v!=null,isString:()=>typeof v==='string',isNumber:()=>typeof v==='number',child:k=>snap(v==null?null:v[k]??null),hasChildren:a=>v!=null&&typeof v==='object'&&(a?a.every(k=>v[k]!=null):Object.keys(v).length>0)});
const ev=(x,c)=>{if(typeof x==='boolean')return x;try{return!!new Function(...Object.keys(c),'return('+x+')')(...Object.values(c));}catch(e){return false;}};
const down=(r,k)=>{if(r[k]&&!k.startsWith('.'))return[r[k],{}];const w=Object.keys(r).find(q=>q[0]==='$');return w?[r[w],{[w]:k}]:[null,{}];};
function can(kind,path,nd,query,now){let r=RULES,c={now,query},d=DB,n=nd;for(let i=0;;i++){if(r&&r['.'+kind]!==undefined&&ev(r['.'+kind],{...c,data:snap(d),newData:snap(n)}))return true;if(i>=path.length||!r)return false;const [q,v]=down(r,path[i]);r=q;Object.assign(c,v);d=d==null?null:d[path[i]]??null;n=n==null?null:n[path[i]]??null;}}
function valid(r,d,n,c,at){if(n==null)return true;if(!r)return true;if(r['.validate']!==undefined&&!ev(r['.validate'],{...c,data:snap(d),newData:snap(n)})){stat.deny.push(at);return false;}if(typeof n==='object')for(const k in n){const [q,v]=down(r,k);if(!valid(q,d==null?null:d[k]??null,n[k],{...c,...v},at+'/'+k))return false;}return true;}
const sv=(v,now)=>v&&typeof v==='object'?(v['.sv']==='timestamp'?now:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,sv(x,now)]))):v;
const setAt=(o,p,v)=>{if(!p.length)return v;const c=o&&typeof o==='object'?{...o}:{};const x=setAt(c[p[0]],p.slice(1),v);if(x==null||(typeof x==='object'&&!Object.keys(x).length))delete c[p[0]];else c[p[0]]=x;return Object.keys(c).length?c:null;};
function tell(path,ev2,data){for(const s of SS){const L=s.path;if(L.every((k,i)=>path[i]===k)){const m=`event: ${ev2}\ndata: ${JSON.stringify({path:'/'+path.slice(L.length).join('/'),data})}\n\n`;stat.out+=m.length;s.res.write(m);}}}
http.createServer((q,r)=>{const u=new URL(q.url,'http://x');r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Access-Control-Allow-Methods','GET,PUT,PATCH,DELETE,POST');r.setHeader('Access-Control-Allow-Headers','content-type');r.setHeader('Cache-Control','no-cache');
 if(q.method==='OPTIONS'){r.end();return;}if(u.pathname==='/_stat'){r.end(JSON.stringify({...stat,db:DB}));return;}if(u.pathname==='/_sim'){u.searchParams.get('kill')&&SS.forEach(s=>s.res.end());r.end('ok');return;}
 const path=u.pathname.replace(/\.json$/,'').split('/').filter(Boolean),now=Date.now(),J=(c,o)=>{r.statusCode=c;r.setHeader('Content-Type','application/json');const t=JSON.stringify(o);stat.out+=t.length;r.end(t);};
 if(q.method==='GET'){stat.r++;const lim=+u.searchParams.get('limitToLast')||null,ob=u.searchParams.get('orderBy');if(!can('read',path,null,{limitToLast:lim},now)||(lim==null&&path[0]==='scores')){stat.deny.push('read '+u.pathname);return J(401,{error:'Permission denied'});}
  let v=get(DB,path);if((q.headers.accept||'').includes('event-stream')){r.setHeader('Content-Type','text/event-stream');const s={path,res:r};SS.add(s);q.on('close',()=>SS.delete(s));r.write(`event: put\ndata: ${JSON.stringify({path:'/',data:v})}\n\n`);return;}
  if(ob&&v){const k=JSON.parse(ob);v=Object.fromEntries(Object.entries(v).sort((a,b)=>(a[1][k]||0)-(b[1][k]||0)).slice(-lim));}return J(200,v);}
 let b='';q.on('data',d=>b+=d);q.on('end',()=>{stat.w++;let body=null;try{body=b?sv(JSON.parse(b),now):null;}catch(e){return J(400,{error:'bad json'});}const old=get(DB,path),nv=q.method==='DELETE'?null:q.method==='PATCH'?{...(old||{}),...body}:body,ND=setAt(DB,path,nv);
  if(!can('write',path,ND,{},now)||!valid(RULES,DB,ND==null?null:Object.fromEntries(Object.entries(ND).filter(([k])=>k===path[0]).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).filter(([a])=>a===path[1]).map(([a,x])=>[a,path[0]==='rooms'&&x?Object.fromEntries(Object.entries(x).filter(([g])=>g===path[2])):x]))])),{now},'')){stat.deny.push(q.method+' '+u.pathname);return J(401,{error:'Permission denied'});}
  DB=ND||{};tell(path,q.method==='PATCH'?'patch':'put',q.method==='PATCH'?body:nv);if(u.searchParams.get('print')==='silent'){r.statusCode=204;r.end();}else J(200,nv);});
}).listen(PORT,'127.0.0.1');
