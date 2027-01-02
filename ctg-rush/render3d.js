// CTG Rush — 3D view (Three.js r149, low-poly).
// Draws the same game world in 3D. The game itself still runs on its 2D map:
//   game x -> 3D X,  game y -> 3D Z,  altitude -> 3D Y.  1 unit = 1 game pixel (a road tile is 48).
// Everything is built from simple boxes merged into a few big meshes so it runs on built-in laptop graphics.
'use strict';
const R3={ready:false,zoom:1,camMode:0,quality:2};
let use3D=false;
(function(){
if(typeof THREE==='undefined')return;
const V3=THREE.Vector3;
const colCache=new Map();
function col(c){let k=colCache.get(c);if(!k){k=new THREE.Color();try{k.setStyle(String(c).replace(/rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)/,'rgb($1,$2,$3)'));}catch(e){k.set(0x888888);}colCache.set(c,k);}return k;}

// ---------- merged-box geometry builder (one draw call for many boxes) ----------
// box: {x0,x1,y0,y1,z0,z1,c:'#hex', roof:'#hex'(optional), uv:true for building windows}
function boxesGeometry(boxes,withUV){
  const pos=[],nor=[],cols=[],uvs=[],idx=[];let n=0;
  const face=(a,b,c,d,nx,ny,nz,color,uvq)=>{
    const P=[a,b,c,d];P.forEach((p,i)=>{const cc=Array.isArray(color)?color[i]:color;pos.push(p[0],p[1],p[2]);nor.push(nx,ny,nz);cols.push(cc.r,cc.g,cc.b);});
    if(withUV)for(const u of uvq)uvs.push(u[0],u[1]);
    // pick the winding that faces outward
    const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];
    if(cx*nx+cy*ny+cz*nz>=0)idx.push(n,n+1,n+2,n,n+2,n+3);else idx.push(n,n+2,n+1,n,n+3,n+2);n+=4;
  };
  const ROOFUV=[[0.01,0.5],[0.01,0.5],[0.01,0.5],[0.01,0.5]];
  for(const b of boxes){
    const {x0,x1,y0,y1,z0,z1}=b;const c=col(b.c),rc=b.roof?col(b.roof):c;
    const sx=v=>v/160,sy=v=>v/(4*FLOOR);const ao=y0<=0.6?(y1-y0<=40?0.58:0.8):1,cb=ao<1?c.clone().multiplyScalar(ao):c;
    const side=(len)=>[[0,sy(y0)],[sx(len),sy(y0)],[sx(len),sy(y1)],[0,sy(y1)]];
    face([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],1,0,0,[cb,cb,c,c],b.uv?side(z1-z0):ROOFUV);
    face([x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],-1,0,0,[cb,cb,c,c],b.uv?side(z1-z0):ROOFUV);
    face([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],0,0,1,[cb,cb,c,c],b.uv?side(x1-x0):ROOFUV);
    face([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],0,0,-1,[cb,cb,c,c],b.uv?side(x1-x0):ROOFUV);
    face([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],0,1,0,rc,ROOFUV);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));if(withUV)g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  g.setIndex(idx);g.computeBoundingSphere();return g;
}
// a box centred on (x,z) along the vehicle: length l (x), width w (z), height h, bottom at y
const B=(l,h,w,x,y,z,c)=>({x0:x-l/2,x1:x+l/2,y0:y,y1:y+h,z0:z-w/2,z1:z+w/2,c});

// ---------- textures ----------
// ---- building walls: 4 facade styles drawn in code; each texture = 4 bays x 4 floors (128 x 104 world units) ----
// 0 plaster flats with iron window grills and sunshades, 1 red brick, 2 glass office tower, 3 old stained plaster
function facadeTextures(){
  const N=256,C=64; // pixels, cell size (one window bay of one floor)
  const rnd=(a,b,c)=>hash(a,b,c);
  const mk=(style,lit)=>{const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d');
    // wall
    if(lit){g.fillStyle='#000';g.fillRect(0,0,N,N);}
    else if(style===1){g.fillStyle='#a04a30';g.fillRect(0,0,N,N);for(let y=0;y<N;y+=6){g.fillStyle='rgba(225,205,185,.5)';g.fillRect(0,y,N,1);const o=(y/6)%2?0:7;for(let x=o;x<N;x+=14)g.fillRect(x,y,1,6);}
      for(let k=0;k<500;k++){g.fillStyle=`rgba(${rnd(k,1,7)<.5?60:150},${30},${20},.12)`;g.fillRect(rnd(k,2,7)*N,rnd(k,3,7)*N,13,5);}}
    else if(style===2){const gr=g.createLinearGradient(0,0,N,N);gr.addColorStop(0,'#5d86a8');gr.addColorStop(.5,'#9cc3dc');gr.addColorStop(1,'#456f92');g.fillStyle=gr;g.fillRect(0,0,N,N);}
    else{g.fillStyle='#f3f1ec';g.fillRect(0,0,N,N);for(let k=0;k<900;k++){g.fillStyle=`rgba(0,0,0,${rnd(k,4,7)*0.05})`;g.fillRect(rnd(k,5,7)*N,rnd(k,6,7)*N,2,2);}}
    for(let fy=0;fy<4;fy++)for(let fx=0;fx<4;fx++){const x=fx*C,y=fy*C,h=rnd(fx+style*9,fy,77),on=rnd(fx,fy+style*5,78)<0.42;
      if(style===2){ // glass curtain wall: panels, mullions, dark spandrel at each floor
        if(lit){for(const hx of[0,1])if(rnd(fx*2+hx,fy,79)<0.38){g.fillStyle=rnd(fx+hx,fy,80)<.5?'#cfdcf0':'#f0dfb8';g.fillRect(x+3+hx*C/2,y+4,C/2-6,C-22);}continue;}
        g.fillStyle='rgba(255,255,255,'+(0.08+h*0.18)+')';g.fillRect(x,y,C,C-14);
        g.fillStyle='#24323f';g.fillRect(x,y+C-14,C,14);g.fillStyle='#c9d3dc';g.fillRect(x,y,2,C);g.fillRect(x+C/2-1,y,2,C-14);g.fillRect(x,y+C-15,C,2);
        g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.moveTo(x+6,y+C-16);g.lineTo(x+22,y+2);g.lineTo(x+30,y+2);g.lineTo(x+14,y+C-16);g.fill();continue;}
      const kind=h<0.72?'win':h<0.86?'small':'ac'; // window / bathroom window / blank wall with an AC unit
      const wx=x+16,wy=y+12,ww=32,wh=34;
      if(lit){if(kind==='win'&&on){g.fillStyle=rnd(fx,fy,81)<.25?'#a8c8ff':'#ffd98a';g.fillRect(wx,wy,ww,wh);
          g.fillStyle='#000';for(let k=1;k<6;k++)g.fillRect(wx+k*ww/6,wy,1.5,wh);g.fillRect(wx,wy+wh/2,ww,2);}
        else if(kind==='small'&&on){g.fillStyle='#ffe9b0';g.fillRect(x+24,y+14,16,12);}continue;}
      if(style===0||style===3){g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x,y+C-5,C,2);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x,y+C-3,C,3);} // floor slab line
      if(kind==='ac'){g.fillStyle='#e6e6e6';g.fillRect(x+18,y+26,28,18);g.strokeStyle='#888';g.lineWidth=1;g.beginPath();g.arc(x+38,y+35,6,0,7);g.stroke();
        g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+18,y+44,28,2);if(style!==1){g.fillStyle='rgba(70,60,50,.15)';g.fillRect(x+30,y+46,3,18);}continue;}
      if(kind==='small'){g.fillStyle='#3b4650';g.fillRect(x+24,y+14,16,12);g.fillStyle='#9aa4ad';for(let k=0;k<4;k++)g.fillRect(x+24,y+15+k*3,16,1);
        g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+22,y+12,20,2);continue;}
      // window: frame, glass with a curtain, iron grill, concrete sunshade
      g.fillStyle=style===1?'#efe8dc':'#d9d4c8';g.fillRect(wx-3,wy-3,ww+6,wh+6);
      g.fillStyle='#3e4d5a';g.fillRect(wx,wy,ww,wh);
      const cur=['#c9a27e','#e8d9b5','#b4c9d6','#d9a5a5','#a8c3a0','#e6e6e6'][Math.floor(rnd(fx,fy+style,82)*6)];
      g.fillStyle=cur;g.fillRect(wx+1,wy+1,ww*(0.3+rnd(fx,fy,83)*0.4),wh-2);
      g.fillStyle='rgba(255,255,255,.18)';g.fillRect(wx,wy,ww,5);
      g.fillStyle=style===3?'#2f5f46':'#2a2a2a';for(let k=0;k<=6;k++)g.fillRect(wx+k*ww/6-0.75,wy,1.5,wh);g.fillRect(wx,wy+wh/2-1,ww,2);g.fillRect(wx,wy+2,ww,1.5);g.fillRect(wx,wy+wh-3,ww,1.5);
      g.fillStyle=style===1?'#c9c3b8':'#bdbab3';g.fillRect(wx-7,wy-8,ww+14,5);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(wx-7,wy-3,ww+14,3); // sunshade + its shadow
      if(style!==1){g.fillStyle=`rgba(80,70,55,${style===3?0.28:0.1})`;g.fillRect(wx-6,wy-3,2,wh+12);g.fillRect(wx+ww+4,wy-3,2,wh*0.7);} // rain streaks
    }
    if(!lit&&style===1){for(let fy=0;fy<4;fy++){g.fillStyle='#cfc8bc';g.fillRect(0,fy*C+C-6,N,6);}}
    if(!lit&&style===3){for(let k=0;k<26;k++){const x=rnd(k,9,7)*N,y=rnd(k,10,7)*N;const gr=g.createLinearGradient(0,y,0,y+60);gr.addColorStop(0,'rgba(70,75,55,.35)');gr.addColorStop(1,'rgba(70,75,55,0)');
      g.fillStyle=gr;g.fillRect(x,y,6+rnd(k,11,7)*10,60);}
      for(let k=0;k<10;k++){g.fillStyle='rgba(150,140,125,.5)';g.fillRect(rnd(k,12,7)*N,rnd(k,13,7)*N,14,9);}}
    g.fillStyle=lit?'#000':'#f3f1ec';g.fillRect(0,N/2-3,4,6); // the pixel used for plain boxes
    const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;};
  return [0,1,2,3].map(s=>[mk(s,false),mk(s,true)]);
}
function facadeStyle(g,h){
  const id=g.id,c=g.c;
  if(c===16||c===17||id===P_TERM)return 2;
  if(c===13||id===P_CAMPUS)return 1;
  if(PK(id)>=3)return 0;
  const r=hash(id,6,93);
  if(h>=FLOOR*7&&r<0.45)return 2;
  return r<0.2?1:r<0.36?3:0;
}
function glowTexture(){const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d');const gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.35,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(cv);}

function waterNormals(){ // tileable ripple normal map
  const n=128,cv=document.createElement('canvas');cv.width=cv.height=n;const g=cv.getContext('2d');const img=g.createImageData(n,n);const P=Math.PI*2/n;
  const H=(x,y)=>Math.sin(P*2*x)+0.8*Math.sin(P*(3*y+x))+0.6*Math.sin(P*(5*x+2*y))+0.4*Math.sin(P*(7*y-3*x));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=H(x+1,y)-H(x-1,y),dy=H(x,y+1)-H(x,y-1);let nx=-dx,ny=-dy,nz=2.2;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
    const i=(y*n+x)*4;img.data[i]=(nx*0.5+0.5)*255;img.data[i+1]=(ny*0.5+0.5)*255;img.data[i+2]=(nz*0.5+0.5)*255;img.data[i+3]=255;}
  g.putImageData(img,0,0);const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
function cloudTexture(){const cv=document.createElement('canvas');cv.width=256;cv.height=128;const g=cv.getContext('2d');
  for(let k=0;k<14;k++){const x=40+hash(k,5,100)*176,y=50+hash(k,6,101)*40,r=26+hash(k,7,102)*34;const gr=g.createRadialGradient(x,y,0,x,y,r);
    gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);}
  return new THREE.CanvasTexture(cv);}
// ---------- ground: bake the whole 2D map (roads, markings, runway, beach…) into one texture ----------
function bakeGround(){
  // 36 px per tile, but never bigger than the GPU allows (phones: at most 4096 px wide, to save memory on the bigger map)
  const mob=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent),mt=Math.min((R3.renderer&&R3.renderer.capabilities.maxTextureSize)||4096,mob?3072:5440);
  const s=Math.min(0.75,mt/(MW*T),mt/(MH*T),Math.sqrt((mob?9.4e6:29.6e6)/(MW*T*MH*T))), // the square map: cap the total pixels (memory), about 29 px per tile on PC
   W=Math.floor(MW*T*s),H=Math.floor(MH*T*s);
  const oldW=cvs.width,oldH=cvs.height,oc={x:cam.x,y:cam.y,z:cam.z},ovw=VW,ovh=VH;
  cvs.width=W;cvs.height=H;ctx.setTransform(s,0,0,s,0,0);bake3D=true;
  VW=W;VH=H;cam.x=MW*T/2;cam.y=MH*T/2;cam.z=0.001; // makes every place count as "on screen" while baking
  const all=()=>true;
  drawTiles(0,0,MW-1,MH-1);bake3D=false;
  try{drawPlaces(all,0,0,MW-1,MH-1);}catch(e){}
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){if(tileAt(x,y)!==BLD)continue;
    for(const [dx,dy] of[[1,0],[-1,0],[0,1],[0,-1]]){const t=tileAt(x+dx,y+dy);if(t===BLD||t===WATER)continue;
      const ex=(dx===1?x+1:dx===-1?x:x)*T,ey=(dy===1?y+1:dy===-1?y:y)*T,L=16;
      const gr=dx?ctx.createLinearGradient(ex,0,ex+dx*L,0):ctx.createLinearGradient(0,ey,0,ey+dy*L);gr.addColorStop(0,'rgba(0,0,0,0.38)');gr.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gr;
      if(dx)ctx.fillRect(dx>0?ex:ex-L,y*T,L,T);else ctx.fillRect(x*T,dy>0?ey:ey-L,T,L);}}
  const g=document.createElement('canvas');g.width=W;g.height=H;g.getContext('2d').drawImage(cvs,0,0);
  VW=ovw;VH=ovh;cam.x=oc.x;cam.y=oc.y;cam.z=oc.z;cvs.width=oldW;cvs.height=oldH;resize();
  const tex=new THREE.CanvasTexture(g);tex.anisotropy=Math.min(8,R3.renderer.capabilities.getMaxAnisotropy());
  if(LK.ok){tex.type=THREE.UnsignedShort5551Type;tex.onUpdate=()=>{tex.onUpdate=null;g.width=g.height=1;};} // 16 bit colour (the worn-road shader hides the steps) and the canvas copy is dropped once it is on the graphics card
  return tex;
}

// ---------- city: buildings, trees, props, lamps ----------
// real-world scale, measured from the player: a person is 24 units tall = 1.7 m, so 1 m = 14 units (U)
const U=14,FLOOR=42; // one storey = 3 m
function buildingHeight(pid,c,tiles){
  if(pid===P_HOSP)return FLOOR*5;if(pid===P_TERM)return FLOOR*2;if(pid===P_TOWER)return FLOOR*7;if(pid===P_STAD)return 8*U;
  if(pid===P_CIRCUIT)return FLOOR*2;if(pid===P_MAZAR)return FLOOR*2;if(pid===P_CAMPUS)return FLOOR*3;if(pid===P_BARRACK)return FLOOR*1.5;
  if(pid===P_HANGAR)return FLOOR*3.2;if(pid===P_FIRE)return FLOOR*2;if(pid===P_POLICE)return FLOOR*3;
  if(pid===P_GARM_A||pid===P_GARM_B)return FLOOR*5;if(pid===P_GARM_W)return FLOOR*2.4;if(pid===P_GARM_O)return FLOOR*4;if(pid===P_GARM_C)return FLOOR*2;
  if(pid===P_ARMY_B1||pid===P_ARMY_B2||pid===P_ARMY_B3)return FLOOR*3;if(pid===P_MESS)return FLOOR*2;if(pid===P_AMOSQ)return FLOOR*1.6;if(pid===P_MOTOR)return FLOOR*1.6;if(pid===P_AHQ)return FLOOR*3;if(pid===P_HANGAR2)return FLOOR*3.2;
  if(pid===P_AHANGAR)return FLOOR*4;if(pid===P_ARFF)return FLOOR*2;if(pid===P_CARGO)return FLOOR*2.2;if(PK(pid)>=4)return FLOOR*1.1;
  if(c===16||c===17)return FLOOR*(10+Math.floor(hash(pid,3,90)*8));
  return FLOOR*(2+Math.floor(hash(pid,4,91)*6));
}
function wallOf(color,st){const W_=col('#ffffff');return st===1?col('#f6efe9').clone().lerp(col(color),0.12).getStyle():st===2?W_.clone().lerp(col(color),0.18).getStyle():
  st===3?col(color).clone().lerp(W_,0.25).multiplyScalar(0.92).getStyle():col(color).clone().lerp(W_,0.38).getStyle();}
// most one-tile houses in the normal blocks are really two narrow buildings side by side, each with its own height and colour
function bLots(g,h){const x0=g.x0*T+3,x1=(g.x1+1)*T-3,z0=g.y0*T+3,z1=(g.y1+1)*T-3,color=ROOF[g.c]||'#c9b79c';
  if(PK(g.id)>=2||g.n!==1||hash(g.id,6,95)>0.35)return[{x0,x1,z0,z1,h,hid:g.id,color}];  // most lots are one proper building now (narrow slivers looked unreal)
  h=Math.min(h,FLOOR*3);const f=0.4+hash(g.id,8,97)*0.2,h2=FLOOR*(2+Math.floor(hash(g.id,9,98)*2)),c2=ROOF[(g.c+1+Math.floor(hash(g.id,10,99)*(NROOF-1)))%NROOF]||color,hid=g.id+70000;
  if(hash(g.id,7,96)<0.5){const m=x0+(x1-x0)*f;return[{x0,x1:m-0.6,z0,z1,h,hid:g.id,color},{x0:m+0.6,x1,z0,z1,h:h2,hid,color:c2}];}
  const m=z0+(z1-z0)*f;return[{x0,x1,z0,z1:m-0.6,h,hid:g.id,color},{x0,x1,z0:m+0.6,z1,h:h2,hid,color:c2}];}
function buildCity(scene){
  // group building tiles by building id
  const groups=new Map();
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const i=y*MW+x;if(map[i]!==BLD||PK(part[i])===5)continue;const id=part[i]||(2e6+i); // dense-para homes are built by buildDense3 (street3d.js)
    let g=groups.get(id);if(!g){g={id,x0:x,x1:x,y0:y,y1:y,n:0,c:colr[i],tiles:[]};groups.set(id,g);}
    g.x0=Math.min(g.x0,x);g.x1=Math.max(g.x1,x);g.y0=Math.min(g.y0,y);g.y1=Math.max(g.y1,y);g.n++;g.tiles.push([x,y]);}
  // buildings are merged per style AND per 20x20-tile chunk, so the camera skips chunks that are off screen or past the fog
  const bys=new Map(),CHK=20;R3.bparts=[];const W_=col('#ffffff');
  for(const g of groups.values()){
    const h=buildingHeight(g.id,g.c,g.n);const color=ROOF[g.c]||'#c9b79c';const roof=col(color).clone().multiplyScalar(1.12).getStyle();
    const st=facadeStyle(g,h),ck=st+':'+(((g.x0+g.x1)/2/CHK)|0)+','+(((g.y0+g.y1)/2/CHK)|0);let boxes=bys.get(ck);if(!boxes)bys.set(ck,boxes=[]);
    const wall=wallOf(color,st);
    const rect=(g.x1-g.x0+1)*(g.y1-g.y0+1)===g.n;
    const start=boxes.length;
    if(rect)for(const Lt of bLots(g,h)){const {x0,x1,z0,z1}=Lt,h=Lt.h,gid=Lt.hid,color=Lt.color,roof=col(color).clone().multiplyScalar(1.12).getStyle(),wall=wallOf(color,st),nar=(x1-x0)<34||(z1-z0)<34;
      boxes.push({x0,x1,z0,z1,y0:0,y1:h,c:wall,roof,uv:true});
      const dark=col(color).clone().multiplyScalar(0.62).getStyle(),rim=col(wall).clone().multiplyScalar(0.93).getStyle();
      if(PK(g.id)<=3&&h>FLOOR*1.5){
        boxes.push({x0:x0-1,x1:x1+1,z0:z0-1,z1:z1+1,y0:0,y1:2.5*U,c:dark});                              // ground-floor band
        boxes.push({x0:x0-1,x1:x1+1,z0:z0-1,z1:z1+1,y0:2.5*U,y1:2.5*U+2,c:rim});                           // ledge over the shops
        const ph=st===2?3:0.9*U; // roof wall about waist high
        boxes.push({x0,x1,z0,z1:z0+2.5,y0:h,y1:h+ph,c:rim},{x0,x1,z0:z1-2.5,z1,y0:h,y1:h+ph,c:rim},  // roof edge
                   {x0,x1:x0+2.5,z0,z1,y0:h,y1:h+ph,c:rim},{x0:x1-2.5,x1,z0,z1,y0:h,y1:h+ph,c:rim});
        // floor slabs showing on the outside, and corner pillars: breaks up the plain box
        const slab=col(wall).clone().multiplyScalar(st===1?1.06:0.9).getStyle(),pil=col(wall).clone().multiplyScalar(st===2?0.8:0.95).getStyle();
        if(st!==2)for(let f=2;f*FLOOR<h-6;f++)boxes.push({x0:x0-0.9,x1:x1+0.9,z0:z0-0.9,z1:z1+0.9,y0:f*FLOOR-1.2,y1:f*FLOOR+0.4,c:slab});
        for(const [px,pz] of[[x0,z0],[x1,z0],[x0,z1],[x1,z1]])boxes.push({x0:px-1.4,x1:px+1.4,z0:pz-1.4,z1:pz+1.4,y0:2.5*U+2,y1:h+(st===2?0:ph),c:pil});
        // balconies with railings and window sunshades (chajja) on the side that faces the street
        if(st!==2&&PK(g.id)<=1){const wk=t=>t===SIDE||t===ROAD||t===DROAD||t===MARKET;let fx=0,fz=0;
          if(wk(tileAt(g.x0,g.y1+1)))fz=1;else if(wk(tileAt(g.x0,g.y0-1)))fz=-1;else if(wk(tileAt(g.x1+1,g.y0)))fx=1;else if(wk(tileAt(g.x0-1,g.y0)))fx=-1;
          if(fx||fz){const rl=hash(gid,11,93)<0.5?'#f2f2f2':'#5f6368',sun=col(wall).clone().multiplyScalar(0.78).getStyle();
            for(let f=1;f*FLOOR<h-8;f++){const y=f*FLOOR;
              if(fz){const ez=fz>0?z1:z0,cx2=(x0+x1)/2,bw=Math.min(18,(x1-x0)*0.3),d=5*fz,zA=Math.min(ez,ez+d),zB=Math.max(ez,ez+d);
                boxes.push({x0:cx2-bw,x1:cx2+bw,z0:zA,z1:zB,y0:y,y1:y+1.6,c:slab},{x0:cx2-bw,x1:cx2+bw,z0:fz>0?zB-0.9:zA,z1:fz>0?zB:zA+0.9,y0:y+1.6,y1:y+10,c:rl},
                  {x0:x0+2,x1:cx2-bw-2,z0:Math.min(ez,ez+3*fz),z1:Math.max(ez,ez+3*fz),y0:y+31,y1:y+32.4,c:sun},{x0:cx2+bw+2,x1:x1-2,z0:Math.min(ez,ez+3*fz),z1:Math.max(ez,ez+3*fz),y0:y+31,y1:y+32.4,c:sun});}
              else{const ex=fx>0?x1:x0,cz2=(z0+z1)/2,bw=Math.min(18,(z1-z0)*0.3),d=5*fx,xA=Math.min(ex,ex+d),xB=Math.max(ex,ex+d);
                boxes.push({x0:xA,x1:xB,z0:cz2-bw,z1:cz2+bw,y0:y,y1:y+1.6,c:slab},{x0:fx>0?xB-0.9:xA,x1:fx>0?xB:xA+0.9,z0:cz2-bw,z1:cz2+bw,y0:y+1.6,y1:y+10,c:rl},
                  {x0:Math.min(ex,ex+3*fx),x1:Math.max(ex,ex+3*fx),z0:z0+2,z1:cz2-bw-2,y0:y+31,y1:y+32.4,c:sun},{x0:Math.min(ex,ex+3*fx),x1:Math.max(ex,ex+3*fx),z0:cz2+bw+2,z1:z1-2,y0:y+31,y1:y+32.4,c:sun});}}}}
        const cx=(x0+x1)/2,cz=(z0+z1)/2,hh=hash(gid,5,92);
        if(st===2){ // office tower: crown band, plant room, antenna
          boxes.push({x0:x0-1.5,x1:x1+1.5,z0:z0-1.5,z1:z1+1.5,y0:h-10,y1:h,c:'#cfd6dc'},{x0:cx-14,x1:cx+14,z0:cz-12,z1:cz+12,y0:h,y1:h+2.6*U,c:'#9aa4ad'},
            {x0:cx-1,x1:cx+1,z0:cz-1,z1:cz+1,y0:h+2.6*U,y1:h+(hh<0.5?7*U:4.5*U),c:'#d0d0d0'});
          if(hh>0.4)boxes.push({x0:cx-12,x1:cx+12,z0:cz-12,z1:cz+12,y0:h+2.6*U,y1:h+2.6*U+1,c:'#2e7d32'});
        } else {
          // stair room on the roof (with its door), water tanks, AC units, plant pots, a clothes line, a TV aerial
          const sx=x0+13,sz=z0+13;if(!nar)boxes.push({x0:sx-10,x1:sx+10,z0:sz-9,z1:sz+9,y0:h,y1:h+2.5*U,c:rim},{x0:sx-11,x1:sx+11,z0:sz-10,z1:sz+10,y0:h+2.5*U,y1:h+2.5*U+2,c:dark},
            {x0:sx-6,x1:sx+6,z0:sz+9,z1:sz+9.6,y0:h,y1:h+2.1*U,c:'#5a3d2b'});
          const tx=x1-12,tz=z1-12;
          if(hh<0.8)boxes.push({x0:tx-7,x1:tx+7,z0:tz-7,z1:tz+7,y0:h,y1:h+0.5*U,c:'#777'},{x0:tx-6,x1:tx+6,z0:tz-6,z1:tz+6,y0:h+0.5*U,y1:h+1.7*U,c:hh<0.4?'#1d1d1d':'#2c6fbf'},
            {x0:tx-4,x1:tx+4,z0:tz-4,z1:tz+4,y0:h+1.7*U,y1:h+1.7*U+2,c:'#333'});
          if(hh>0.3){const ax=x0+(x1-x0)*0.55,az=z0+(z1-z0)*0.25;boxes.push({x0:ax-6,x1:ax+6,z0:az-5,z1:az+5,y0:h,y1:h+0.7*U,c:'#b9b9b9'});}
          if(hh>0.25){for(let k=0;k<4;k++){const px=x0+30+k*10;if(px>x1-20)break;boxes.push({x0:px-2.5,x1:px+2.5,z0:z1-7,z1:z1-2.5,y0:h,y1:h+0.45*U,c:'#a0522d'},{x0:px-3.5,x1:px+3.5,z0:z1-8,z1:z1-1.5,y0:h+0.45*U,y1:h+0.9*U,c:k%2?'#2e7d32':'#43a047'});}}
          if(hh>0.5&&x1-x0>70){const lz=(z0+z1)/2+8,lx0=x0+36,lx1=x1-24;boxes.push({x0:lx0,x1:lx0+1,z0:lz,z1:lz+1,y0:h,y1:h+1.8*U,c:'#555'},{x0:lx1,x1:lx1+1,z0:lz,z1:lz+1,y0:h,y1:h+1.8*U,c:'#555'});
            const CL=['#e74c3c','#3498db','#f1c40f','#ffffff','#e84393'];for(let k=0;k<4;k++){const cx_=lx0+6+k*(lx1-lx0-10)/4;boxes.push({x0:cx_,x1:cx_+6,z0:lz,z1:lz+0.6,y0:h+0.9*U,y1:h+1.7*U,c:CL[(k+gid)%5]});}}
          if(hh<0.6&&!nar)boxes.push({x0:sx-0.5,x1:sx+0.5,z0:sz-0.5,z1:sz+0.5,y0:h+2.5*U,y1:h+4*U,c:'#888'},{x0:sx-8,x1:sx+8,z0:sz-0.4,z1:sz+0.4,y0:h+3.8*U,y1:h+3.8*U+1,c:'#888'});
        }
      }}
    else for(const [x,y] of g.tiles)boxes.push({x0:x*T+1,x1:(x+1)*T-1,z0:y*T+1,z1:(y+1)*T-1,y0:0,y1:h,c:wall,roof,uv:true});
    R3.bparts.push({id:g.id,tile:g.tiles[0],st,ck,start,count:boxes.length-start,burnt:false});
  }
  const tex=facadeTextures();R3.bmats=[];R3.bmeshes=[];R3.bchunks=new Map();
  for(let st=0;st<4;st++){const [wt,we]=tex[st];
    const mat=st===2?new THREE.MeshPhongMaterial({vertexColors:true,map:wt,emissiveMap:we,emissive:new THREE.Color(0xffffff),emissiveIntensity:0,shininess:90,specular:0x667788,envMap:R3.envMap||null,combine:THREE.MixOperation,reflectivity:0.5})
      :new THREE.MeshLambertMaterial({vertexColors:true,map:wt,emissiveMap:we,emissive:new THREE.Color(0xffffff),emissiveIntensity:0});
    if(st===0||st===3)addWallDetail(mat,'plaster',st===3?0.5:0.3);else if(st===1)addWallDetail(mat,'brick',0.55);
    gxm(mat,'wall');R3.bmats.push(mat);
    for(const [ck,boxes] of bys){if(+ck.split(':')[0]!==st||!boxes.length)continue;
      const mesh=new THREE.Mesh(boxesGeometry(boxes,true),mat);mesh.castShadow=true;mesh.receiveShadow=true;mesh.name='city';scene.add(mesh);R3.bmeshes.push(mesh);R3.bchunks.set(ck,mesh);}}
  R3.bmesh=R3.bmeshes[0];R3.bmat=R3.bmats[0];
  // roof details: hospital cross, mazar dome, stadium is open in the middle (tiles)
  const extra=[];
  extra.push(B(60,3,18,152*T,buildingHeight(P_HOSP),92*T,'#e53935'),B(18,3,60,152*T,buildingHeight(P_HOSP),92*T,'#e53935'));
  const dome=new THREE.Mesh(new THREE.SphereGeometry(40,12,8,0,Math.PI*2,0,Math.PI/2),new THREE.MeshLambertMaterial({color:0x1e8449}));dome.position.set(92*T,FLOOR*2,42*T);dome.castShadow=true;scene.add(dome);
  // props: port containers, market stalls, bridge rails, kiosks
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const t=map[y*MW+x],px=x*T,pz=y*T;
    if(t===CONT)extra.push({x0:px+2,x1:px+T-2,z0:pz+6,z1:pz+T-6,y0:0,y1:2.6*U,c:CONTC[colr[y*MW+x]]});
    else if(t===STALL)extra.push({x0:px+3,x1:px+T-3,z0:pz+3,z1:pz+T-3,y0:0,y1:2.4*U,c:STALLC[colr[y*MW+x]],roof:STALLC[colr[y*MW+x]]});
  }
  const kiosk=(p,c1,c2)=>{extra.push(B(52,3*U,36,p.x,0,p.y,c1));extra.push(B(60,5,44,p.x,3*U,p.y,c2));};
  for(const f of FUEL)kiosk(f,'#eeeeee','#c62828');for(const m of MECH)kiosk(m,'#37474f','#ffd23f');kiosk(MODSHOP,'#6a1b9a','#ffd23f');
  if(FISH_MKT)kiosk({x:FISH_MKT.sx,y:FISH_MKT.sy},'#ffffff','#1565c0');
  for(const h of HOUSES){extra.push(B(40,26,40,h.x,0,h.y-40,'#e0c2a2'));extra.push(B(46,6,46,h.x,26,h.y-40,'#a9432c'));}
  // street lamps (poles here, glowing heads separately)
  // placed on the footpath corner just past the road (wide main roads are twice as wide), never on the road or in water
  R3.lamps=[];for(const [i,j] of NODES){const p=nodePos(i,j),hx=crossHalf('h',i,j)+20,hz=crossHalf('v',i,j)+20;
    for(const [ox,oy] of[[-1,-1],[1,1]]){const x=p.x+ox*hx,z=p.y+oy*hz,t=tileAtP(x,z);if(t===ROAD||t===DROAD||t===BRIDGE||t===WATER||t===RAIL||t===BLD)continue;
      R3.lamps.push([x,z,-ox,-oy]);}}
  // 30% fewer billboards: those corners get a plain street lamp (pole + arm over the road + lamp head) instead
  R3.bbSpots=R3.lamps.filter(l=>hash(l[0]|0,l[1]|0,333)<0.7);
  for(const l of R3.lamps){if(R3.bbSpots.includes(l))continue;const [x,z,fx,fz]=l;extra.push(B(3,88,3,x,0,z,'#5d6468'),B(fx?16:2,2,fz?16:2,x+fx*8,86,z+fz*8,'#5d6468'),B(fx?7:4,2.2,fz?7:4,x+fx*15,84.5,z+fz*15,'#fff3c4'));}
  const pm=new THREE.Mesh(boxesGeometry(extra,false),new THREE.MeshLambertMaterial({vertexColors:true}));pm.castShadow=true;pm.receiveShadow=true;scene.add(pm);
  // billboards on the street corners (they also light the corner at night); posters come from ads/ads.json
  buildBillboards(scene);
  const gp=new Float32Array(R3.lamps.length*3);R3.lamps.forEach(([x,z],k)=>{gp[k*3]=x;gp[k*3+1]=BB.Y-4;gp[k*3+2]=z;});
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(gp,3));
  R3.glowMat=new THREE.PointsMaterial({size:110,map:glowTexture(),color:0xffc070,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
  scene.add(new THREE.Points(gg,R3.glowMat));
  // trees: two instanced meshes (trunks, leaves)
  const treeTiles=[];for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(map[y*MW+x]===TREE)treeTiles.push([x,y]);
  // trees are instanced per 20x20-tile chunk with a bounding sphere round the chunk, so only the chunks in view are drawn (also in the shadow pass)
  const tGeo=new THREE.CylinderGeometry(3.2,4.6,2.4*U,6,1,true).translate(0,1.2*U,0),lGeo=LK.ok?LK.clump([[0,4.5*U,0,1.75*U],[1.25*U,3.9*U,0.5*U,1.3*U],[-1.1*U,3.8*U,0.8*U,1.25*U],[0.1*U,3.7*U,-1.2*U,1.35*U],[-0.3*U,5.5*U,-0.2*U,1.1*U]],1):new THREE.IcosahedronGeometry(2.1*U,0).translate(0,4.2*U,0);
  const tMat=new THREE.MeshLambertMaterial({color:0x6d4c2a}),lMat=LK.ok?LK.leafMat:new THREE.MeshLambertMaterial({color:0xffffff});
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new V3(),ps=new V3(),tc=new THREE.Color();
  const lo=LK.ok?LK.clump([[0,4.5*U,0,1.85*U],[1.2*U,3.9*U,0.4*U,1.4*U],[-1.1*U,3.8*U,-0.1*U,1.4*U]],0):null;
  const tch=new Map();for(const t of treeTiles){const k=((t[0]/20)|0)+','+((t[1]/20)|0);let l=tch.get(k);if(!l)tch.set(k,l=[]);l.push(t);}
  for(const [k,list] of tch){const [cx,cy]=k.split(',').map(Number),sph=new THREE.Sphere(new V3((cx*20+10)*T,3*U,(cy*20+10)*T),15*T);
    const tg=tGeo.clone(),lg=lGeo.clone();tg.boundingSphere=sph;lg.boundingSphere=sph.clone();const l2=lo?lo.clone():null;if(l2)l2.boundingSphere=lg.boundingSphere;
    const trunk=new THREE.InstancedMesh(tg,tMat,list.length),leaf=new THREE.InstancedMesh(lg,lMat,list.length);
    list.forEach(([x,y],k2)=>{const h=hash(x,y,12),s=0.8+h*0.6;ps.set((x+.5)*T+(h-.5)*12,0,(y+.5)*T+(hash(x,y,13)-.5)*12);q.setFromAxisAngle(new V3(0,1,0),h*6);sc.set(s,s*(0.9+h*0.4),s);m4.compose(ps,q,sc);
      trunk.setMatrixAt(k2,m4);leaf.setMatrixAt(k2,m4);tc.set(LK.ok?(h<.25?0x4f7a33:h<.5?0x5d8a3a:h<.75?0x47702f:0x6b8f3f):h<.33?0x2e6b2a:h<.66?0x3a7d32:0x2a6230);leaf.setColorAt(k2,tc);});
    leaf.castShadow=true;leaf.receiveShadow=true;trunk.name=leaf.name='trees';if(l2){leaf.userData.hi=lg;leaf.userData.lo=l2;leaf.name='leaves';}trunk.frustumCulled=leaf.frustumCulled=true;scene.add(trunk);scene.add(leaf);}
  const palmTiles=[];for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(map[y*MW+x]===SAND&&hash(x,y,93)<0.16)palmTiles.push([x,y]);
  const pt=new THREE.InstancedMesh(new THREE.CylinderGeometry(1.6,2.6,40,5).translate(0,20,0),new THREE.MeshLambertMaterial({color:0x8a6a45}),palmTiles.length);
  const pc=new THREE.InstancedMesh(new THREE.ConeGeometry(20,9,7).translate(0,42,0),new THREE.MeshLambertMaterial({color:0x3f8f3a}),palmTiles.length);
  palmTiles.forEach(([x,y],k)=>{const h=hash(x,y,94);ps.set((x+.5)*T,0,(y+.5)*T);q.setFromEuler(new THREE.Euler((h-.5)*0.25,h*6,(hash(x,y,95)-.5)*0.25));sc.set(1,0.85+h*0.4,1);m4.compose(ps,q,sc);pt.setMatrixAt(k,m4);pc.setMatrixAt(k,m4);});
  pt.castShadow=pc.castShadow=true;scene.add(pt,pc);
  // raised footpaths: the ground picture mapped onto low boxes
  const side=[];for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const t=map[y*MW+x];if(t===SIDE||t===MARKET)side.push([x,y]);}
  const sp=[],su=[],sn=[],si=[];let vn=0;const WT=MW*T,HT=MH*T,SH=2.2;
  const quad=(a,b,c,d,n)=>{for(const p of[a,b,c,d]){sp.push(p[0],p[1],p[2]);sn.push(n[0],n[1],n[2]);su.push(p[0]/WT,1-p[2]/HT);}
    const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];const cr=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
    if(cr[0]*n[0]+cr[1]*n[1]+cr[2]*n[2]>=0)si.push(vn,vn+1,vn+2,vn,vn+2,vn+3);else si.push(vn,vn+2,vn+1,vn,vn+3,vn+2);vn+=4;};
  const isSide=(x,y)=>{const t=tileAt(x,y);return t===SIDE||t===MARKET;};
  for(const [x,y] of side){const x0=x*T,x1=x0+T,z0=y*T,z1=z0+T;
    quad([x0,SH,z0],[x1,SH,z0],[x1,SH,z1],[x0,SH,z1],[0,1,0]);
    if(!isSide(x,y-1))quad([x0,0,z0],[x1,0,z0],[x1,SH,z0],[x0,SH,z0],[0,0,-1]);
    if(!isSide(x,y+1))quad([x0,0,z1],[x1,0,z1],[x1,SH,z1],[x0,SH,z1],[0,0,1]);
    if(!isSide(x-1,y))quad([x0,0,z0],[x0,0,z1],[x0,SH,z1],[x0,SH,z0],[-1,0,0]);
    if(!isSide(x+1,y))quad([x1,0,z0],[x1,0,z1],[x1,SH,z1],[x1,SH,z0],[1,0,0]);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));sg.setAttribute('normal',new THREE.Float32BufferAttribute(sn,3));
  sg.setAttribute('uv',new THREE.Float32BufferAttribute(su,2));sg.setIndex(si);
  const smat=new THREE.MeshLambertMaterial({map:R3.groundTex});addGroundDetail(smat);gxm(smat,'gmap');const sm=new THREE.Mesh(sg,smat);sm.receiveShadow=true;scene.add(sm);
}

// ---------- vehicle models (merged boxes, one mesh per vehicle) ----------
const geoCache=new Map();
function vehicleBoxes(v,rider){
  const L=v.w,W=v.h,c=v.wreck?'#2b2b2b':v.color,dark='#1d1d1d',glass='#22303a',wheel=(x,z)=>B(8,8,4,x,0,z,dark);
  const wheels4=()=>[wheel(L*0.3,W/2-1),wheel(L*0.3,-W/2+1),wheel(-L*0.3,W/2-1),wheel(-L*0.3,-W/2+1)];
  const head=[B(2,3,4,L/2,8,W/2-4,'#fff6c0'),B(2,3,4,L/2,8,-W/2+4,'#fff6c0')];
  switch(v.type){
    case 'cng':return[...[wheel(L*0.32,0),wheel(-L*0.3,W/2-1),wheel(-L*0.3,-W/2+1)],B(L*0.8,9,W,-L*0.05,4,0,c),B(L*0.85,3,W+1,-L*0.07,19,0,v.wreck?c:'#13612a'),
      B(L*0.12,7,W*0.8,L*0.3,12,0,glass),B(3,8,2,-L*0.4,12,W/2-1,c),B(3,8,2,-L*0.4,12,-W/2+1,c),B(2,3,3,L*0.42,9,0,'#fff6c0')];
    case 'bus':{const out=[...wheels4(),B(L,20,W,0,4,0,c),B(L*0.6,3,W*0.6,-4,24,0,'#9e9e9e'),B(6,12,1,L/2-10,5,W/2+0.3,glass),B(2,4,W,L/2+0.8,3,0,dark),B(L-6,6,W+0.5,-2,14,0,glass),B(4,10,W-2,L/2-1,10,0,glass),...head];
      if(!v.wreck)['#f1c40f','#e74c3c','#27ae60','#ecf0f1','#3498db'].forEach((cc,k)=>out.push(B(L/6,3,W+1,-L/2+L/12+k*L/5.5,6,0,cc)));return out;}
    case 'truck':return[...wheels4(),B(16,16,W,L/2-8,4,0,c),B(4,7,W-2,L/2-1,12,0,glass),B(L-18,18,W,-9,4,0,v.wreck?c:'#8b5a2b'),B(L-18,3,W+1,-9,14,0,v.wreck?c:'#f1c40f'),...head];
    case 'firetruck':return[...wheels4(),B(L,16,W,0,4,0,c),B(4,7,W-2,L/2-1,12,0,glass),B(L-20,2,4,-6,20,6,'#e0e0e0'),B(L-20,2,4,-6,20,-6,'#e0e0e0'),
      ...Array.from({length:6},(_,k)=>B(2,2,12,-L/2+14+k*7,20,0,'#e0e0e0')),B(L,2,W+1,0,6,0,'#f5c518'),...head];
    case 'bike':{const out=[B(L,6,3,0,2,0,dark),B(14,6,6,0,6,0,c),B(2,2,10,L/2-4,12,0,'#444'),B(2,3,3,L/2,8,0,'#fff6c0')];
      return out;} // the rider is drawn as a real person (street3d.js)
    case 'rickshaw':{const out=[B(6,8,3,-L/2+5,0,W/2-1,dark),B(6,8,3,-L/2+5,0,-W/2+1,dark),B(7,8,3,L/2-3,0,0,dark),B(L-14,3,3,4,6,0,'#555'),
      B(14,8,W,-L/2+7,6,0,c),B(14,12,W,-L/2+5,14,0,v.wreck?c:'#e74c3c'),B(4,6,W-2,-L/2+12,12,0,'#7d3c98')];
      return out;}
    case 'boat':return[B(L,7,W,0,0,0,c),B(L*0.3,2,W*0.6,L*0.38,4,0,c),B(L*0.6,3,W-3,-2,7,0,v.wreck?c:'#f4f4f4'),B(5,8,W*0.6,L*0.12,7,0,glass),B(5,9,4,-L/2-2,2,0,dark)];
    case 'tank':return[B(L,9,7,0,0,W/2-3.5,dark),B(L,9,7,0,0,-W/2+3.5,dark),B(L*0.85,8,W*0.62,0,5,0,c),B(20,8,18,-3,13,0,v.wreck?c:'#3f4f2a'),B(28,3.5,3.5,20,16,0,'#2a3520')];
    case 'plane':return[B(L,10,10,0,0,0,c),B(16,2,68,2,4,0,c),B(8,12,2,-L/2+4,8,0,c),B(7,2,26,-L/2+4,6,0,c),B(6,5,10.5,L/2-4,4,0,glass),B(L*0.8,2,10.5,0,5,0,'#006a4e')];
    case 'jet':return[B(L,7,8,0,0,0,c),B(20,2,52,-6,2,0,c),B(10,2,24,-L/2+5,2,0,c),B(8,10,2,-L/2+4,6,4,c),B(8,10,2,-L/2+4,6,-4,c),B(8,4,6,L/2-10,6,0,glass),B(6,3,3,-L/2-2,2,0,'#ff8a3d')];
    case 'heli':return[B(26,12,14,2,0,0,c),B(26,3,3,-24,6,0,c),B(4,10,2,-36,6,0,c),B(8,7,12,13,3,0,glass),B(30,2,2,0,-2,7,dark),B(30,2,2,0,-2,-7,dark),B(4,4,4,2,12,0,dark)];
    case 'tank_':return[];
    default:{ // car, police, ambulance
      const out=[...wheels4(),B(L,9,W,0,3,0,c),B(L*0.5,7,W*0.86,-L*0.06,12,0,c),B(L*0.42,4.5,W*0.9,-L*0.06,13.5,0,glass),B(2,3.5,W,L/2+0.6,3,0,dark),B(2,3.5,W,-L/2-0.6,3,0,dark),B(L*0.3,1,W*0.5,-L*0.06,19,0,col(c).clone().multiplyScalar(1.15).getStyle()),B(L*0.08,6,W*0.8,L*0.2,12.5,0,glass),B(L*0.06,6,W*0.8,-L*0.31,12.5,0,glass),...head,
        B(2,3,4,-L/2,8,W/2-4,'#c0392b'),B(2,3,4,-L/2,8,-W/2+4,'#c0392b')];
      if(v.type==='ambulance'&&!v.wreck)out.push(B(L,2,W+0.5,0,7,0,'#e53935'),B(12,1,4,-L*0.06,19,0,'#e53935'),B(4,1,12,-L*0.06,19,0,'#e53935'));
      if(v.type==='police'&&!v.wreck)out.push(B(L,2,W+0.5,0,7,0,'#1f3a93'));
      return out;}
  }
}
// ---- smoother vehicle bodies: a side profile pushed out to the vehicle's width, plus small parts ----
function paintGeo(g,color){let n=g.index?g.toNonIndexed():g;if(n!==g)g.dispose();if(n.attributes.uv)n.deleteAttribute('uv');
  const c=col(color),cnt=n.attributes.position.count,a=new Float32Array(cnt*3);for(let k=0;k<cnt;k++){a[k*3]=c.r;a[k*3+1]=c.g;a[k*3+2]=c.b;}
  n.setAttribute('color',new THREE.BufferAttribute(a,3));return n;}
function profGeo(pts,width,color,bev){bev=bev||0;const sh=new THREE.Shape();pts.forEach(([x,y],k)=>k?sh.lineTo(x,y):sh.moveTo(x,y));
  const d=Math.max(0.2,width-2*bev);
  const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev*0.8,bevelOffset:-bev*0.8,bevelSegments:2,curveSegments:3});
  g.translate(0,0,-d/2);return paintGeo(g,color);}
function mergeGeos(list){let n=0;
  for(const g of list)n+=g.attributes.position.count;
  const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);let o=0;
  for(const g of list){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);C.set(g.attributes.color.array,o*3);o+=g.attributes.position.count;}
  const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.BufferAttribute(P,3));m.setAttribute('normal',new THREE.BufferAttribute(N,3));m.setAttribute('color',new THREE.BufferAttribute(C,3));
  m.computeBoundingSphere();return m;}
const GLASS='#2b3d4f',TRIM='#202020',CHROME='#c8c8c8',LAMP='#fff6c0',TAIL='#d32f2f',PLATE='#f2f2f2',SKIN_='#8d5a3b';
function boxesFlat(b){const g=boxesGeometry(b,false);const n=g.toNonIndexed();g.dispose();return n;}
function vehicleGeometry(v,rider){
  const L=v.w,W=v.h,c=v.wreck?'#2b2b2b':v.color,wr=v.wreck;
  const sx=pts=>pts.map(([x,y])=>[x*L/40,y]);
  if(v.type==='car'||v.type==='police'){ // saloon
    const body=profGeo(sx([[-20,3.2],[19.2,3.2],[20.3,5],[20.3,8.2],[19.2,9.8],[16,10.8],[6,11.6],[-0.5,17.6],[-1.5,18.1],[-11.5,18.1],[-12.6,17.4],[-17,12.4],[-19.6,11.6],[-20.6,9.5],[-20.6,5],[-19.6,3.2]]),W-0.6,c,1.2);
    const glass=profGeo(sx([[7,11.3],[-0.1,17.45],[-12.9,17.45],[-17.5,12.2],[-16.8,11.4]]),W-0.15,wr?'#111':GLASS,0);
    const s=L/40,b=[B(1.6*s,5.6,W,-5.5*s,11.8,0,c),B(1.4*s,5.2,W,2.4*s,12,0,c),
      B(1.6,2.4,W-0.6,20.4*s,3.2,0,TRIM),B(1.6,2.4,W-0.6,-20.6*s,3.2,0,TRIM),B(0.6,2.2,W*0.42,20.7*s,5.8,0,'#151515'),
      B(0.4,1.6,5,21.2*s,3.8,0,PLATE),B(0.4,1.8,5.5,-21.4*s,6.2,0,PLATE),B(L*0.72,1.2,W-0.4,0,3.4,0,TRIM),
      B(0.35,6.2,W-0.4,4.5*s,4.8,0,'#1a1a1a'),B(0.35,6.2,W-0.4,-6.2*s,4.8,0,'#1a1a1a'),
      B(2.2*s,1.6,1.2,3.8*s,11.2,W/2+0.3,c),B(2.2*s,1.6,1.2,3.8*s,11.2,-W/2-0.3,c)];
    for(const z of[W/2-3.4,-W/2+3.4])b.push(B(0.8,2,4.4,20.5*s,6.8,z,wr?'#333':LAMP),B(0.8,2,4,-20.9*s,7.6,z,wr?'#333':TAIL));
    if(v.type==='police'&&!wr)b.push(B(L*0.86,1.6,W-0.3,-0.5,6.8,0,'#1f3a93'),B(8*s,1.6,W-0.3,-0.5,9,0,'#ffffff'));
    if(!wr)b.push(B(3,3.4,3.2,-3*s,11.6,W/4,SKIN_),B(3.2,1,3.4,-3*s,15,W/4,'#151515'));
    return mergeGeos([body,glass,boxesFlat(b)]);}
  if(v.type==='ambulance'){ // van
    const body=profGeo([[-L/2,3.2],[L/2-1,3.2],[L/2+0.4,5],[L/2+0.4,9],[L/2-1.5,11],[L/2-7,12],[L/2-11,19.5],[L/2-12.5,20.5],[-L/2+1,20.5],[-L/2,19]],W-0.6,c,1.2);
    const glass=profGeo([[L/2-6.6,11.9],[L/2-10.6,19.3],[L/2-16,19.3],[L/2-16,12]],W-0.15,wr?'#111':GLASS,0);
    const b=[B(1.6,2.4,W-0.6,L/2,3.2,0,TRIM),B(1.6,2.4,W-0.6,-L/2-0.2,3.2,0,TRIM),B(0.4,1.6,5,L/2+0.8,3.8,0,PLATE),B(0.4,5,W*0.5,-L/2-0.3,9,0,GLASS)];
    for(const z of[W/2-3.4,-W/2+3.4])b.push(B(0.8,2,4.4,L/2+0.2,6.8,z,LAMP),B(0.8,2.4,3,-L/2-0.4,8,z,TAIL));
    if(!wr)b.push(B(L*0.95,2,W-0.3,0,7.4,0,'#e53935'),B(12,0.8,4,-6,20.6,0,'#e53935'),B(4,0.8,12,-6,20.6,0,'#e53935'),B(3,1.6,8,L/2-14,20.6,0,'#1e88e5'));
    return mergeGeos([body,glass,boxesFlat(b)]);}
  if(v.type==='cng'){ // three-wheeler: rounded nose, canvas roof, grille doors
    const body=profGeo([[-L/2,3.2],[L*0.34,3.2],[L*0.47,4.2],[L/2+0.2,7],[L/2,11.5],[L*0.46,13],[L*0.38,13.2],[L*0.38,9.5],[-L/2,9.5]],W-0.6,c,1);
    const glass=profGeo([[L*0.465,13],[L*0.40,20.4],[L*0.37,20.4],[L*0.38,13.2]],W*0.78,wr?'#111':GLASS,0);
    const roofC=wr?'#222':'#0f4d22';
    const roof=profGeo([[-L/2-0.6,18.6],[L*0.42,18.6],[L*0.46,20.2],[L*0.41,22],[-L/2+1,22.6],[-L/2-0.8,21]],W+0.6,roofC,1.4);
    const b=[B(1.2,9.2,1.2,L*0.385,9.5,W/2-0.8,c),B(1.2,9.2,1.2,L*0.385,9.5,-W/2+0.8,c),B(1.6,9.2,1.6,-L/2+0.6,9.5,W/2-0.9,c),B(1.6,9.2,1.6,-L/2+0.6,9.5,-W/2+0.9,c),
      B(1,8.6,W-2,-L/2+0.2,10,0,roofC),B(6,2.6,W-3,-L*0.28,9.5,0,'#3b2a1e'),B(1.6,6,W-3,-L*0.42,11.5,0,'#3b2a1e'),B(4,1.8,6,L*0.16,9.5,0,'#222'),B(1,1,8,L*0.33,13.4,0,'#333'),
      B(1,2.8,3.4,L/2+0.3,7.8,0,wr?'#333':LAMP),B(0.6,1,1.4,L/2,11,4,'#ffb300'),B(0.6,1,1.4,L/2,11,-4,'#ffb300'),B(0.4,1.8,5,-L/2-0.4,5,0,PLATE),B(L*0.2,1.2,W-0.4,L*0.1,3.2,0,TRIM)];
    for(const zs of[1,-1]){const z=zs*(W/2-0.3);for(let x=-L/2+3;x<=-L*0.06;x+=2.2)b.push(B(0.45,8,0.45,x,10.2,z,'#2b2b2b'));
      b.push(B(L*0.42,0.6,0.6,-L*0.27,13.2,z,'#2b2b2b'),B(L*0.42,0.6,0.6,-L*0.27,17.6,z,'#2b2b2b'));}
    if(!wr)b.push(B(3.4,5.4,5.6,L*0.17,11.3,0,v.shirt||'#ecf0f1'),B(3.2,3.2,3.2,L*0.18,16.7,0,SKIN_),B(3.4,1,3.4,L*0.18,19.6,0,'#151515'));
    return mergeGeos([body,glass,roof,boxesFlat(b)]);}
  if(v.type==='bus'){
    const body=profGeo([[-L/2,4],[L/2,4],[L/2+0.5,5],[L/2+0.5,22],[L/2-1,24.4],[L/2-4,25],[-L/2+2,25],[-L/2,23.5],[-L/2-0.5,22],[-L/2-0.5,5]],W-0.6,c,1.4);
    const g=wr?'#111':GLASS,b=[B(L-16,6.4,W-0.1,-3,14.6,0,g),B(1,9.5,W-3.5,L/2+0.7,12.6,0,g),B(1,6,W-5,-L/2-0.8,15.2,0,g),
      B(1.6,3,W,L/2+0.8,3.8,0,TRIM),B(1.6,3,W,-L/2-0.8,3.8,0,TRIM),B(0.5,2.6,W*0.6,L/2+0.9,22.2,0,'#111'),B(0.4,1.8,6,L/2+1.1,5.2,0,PLATE),B(0.4,1.8,6,-L/2-1.1,8,0,PLATE),
      B(L*0.55,1.6,W*0.55,-4,25,0,'#9e9e9e'),B(1,4,1,L/2-0.5,17,W/2+1.4,TRIM),B(1,4,1,L/2-0.5,17,-W/2-1.4,TRIM),
      B(5,14,0.4,L/2-7,5.2,-W/2-0.05,'#33414d'),B(5,14,0.4,-L*0.18,5.2,-W/2-0.05,'#33414d'),B(L-2,1,W+0.05,0,13.2,0,wr?c:'#f5f5f5')];
    for(let x=-L/2+6;x<L/2-10;x+=9.5)b.push(B(1.2,6.4,W+0.05,x,14.6,0,c));
    for(const z of[W/2-3.6,-W/2+3.6])b.push(B(0.8,2.4,4,L/2+0.6,7,z,wr?'#333':LAMP),B(0.8,2.6,3,-L/2-0.8,9,z,TAIL));
    if(!wr)for(let k=0;k<6;k++)b.push(B(3,3,3,-L/2+12+k*9,15.4,(k%2?1:-1)*(W/2-5),[SKIN_,'#a26a45','#6f4a33'][k%3]));
    return mergeGeos([body,boxesFlat(b)]);}
  if(v.type==='truck'){
    const cx=L/2;const cab=profGeo([[cx-17,4],[cx,4],[cx+0.5,6],[cx+0.5,13],[cx-1,15],[cx-2.5,22],[cx-4,23.5],[cx-17,23.5]],W-0.6,c,1.2);
    const glass=profGeo([[cx-0.6,14.9],[cx-2.1,22.1],[cx-9,22.1],[cx-9,14.9]],W-2.4,wr?'#111':GLASS,0);
    const wood=wr?'#2b2b2b':'#8b5a2b',b=[B(6,5,W-0.1,cx-9,16.2,0,wr?'#111':GLASS),B(0.6,6,W*0.6,cx+0.7,6.5,0,'#151515'),
      B(0.7,0.6,W*0.6,cx+0.8,8,0,CHROME),B(0.7,0.6,W*0.6,cx+0.8,10,0,CHROME),B(2,3,W,cx+0.6,3.5,0,'#333'),B(0.4,1.8,6,cx+1.6,4.2,0,PLATE),
      B(L-4,2.5,W*0.7,-2,3,0,'#222'),B(L-20,1.5,W,-9,6,0,'#6b3e1a'),B(L-20,13,1.2,-9,7.5,W/2-0.6,wood),B(L-20,13,1.2,-9,7.5,-W/2+0.6,wood),
      B(1.2,13,W,-L/2+1.6,7.5,0,wood),B(1.2,16,W,cx-17.6,7.5,0,wood),B(L-24,7,W-3,-9,8,0,wr?'#222':'#2e6b3a'),B(0.4,1.8,6,-L/2+0.8,4,0,PLATE),
      B(1,4,1,cx-3,15,W/2+1.2,TRIM),B(1,4,1,cx-3,15,-W/2-1.2,TRIM)];
    if(!wr){b.push(B(6,4,W+1,cx-2,23.5,0,'#f1c40f'));['#e74c3c','#27ae60','#3498db'].forEach((cc,k)=>b.push(B(6.2,1,W+1.2,cx-2,24+k*1.2,0,cc)));}
    for(const z of[W/2-3.6,-W/2+3.6])b.push(B(0.8,2.4,4,cx+0.6,7,z,wr?'#333':LAMP),B(0.8,2.4,3,-L/2+0.6,7,z,TAIL));
    return mergeGeos([cab,glass,boxesFlat(b)]);}
  if(v.type==='firetruck'){
    const cx=L/2;const cab=profGeo([[cx-16,4],[cx,4],[cx+0.5,6],[cx+0.5,12],[cx-1,14],[cx-2.5,21],[cx-4,22],[cx-16,22]],W-0.6,c,1.2);
    const glass=profGeo([[cx-0.6,13.9],[cx-2.1,20.6],[cx-9,20.6],[cx-9,13.9]],W-2.4,wr?'#111':GLASS,0);
    const b=[B(L-16,16,W-0.6,-8,4,0,c),B(6,5,W-0.1,cx-9,15,0,wr?'#111':GLASS),B(L-20,2,4,-6,20,6,'#e0e0e0'),B(L-20,2,4,-6,20,-6,'#e0e0e0'),
      ...Array.from({length:6},(_,k)=>B(2,2,12,-L/2+14+k*7,20,0,'#e0e0e0')),B(L,1.6,W+0.1,0,7,0,'#f5c518'),B(2,3,W,cx+0.6,3.5,0,'#333'),
      B(4,1.6,W*0.6,cx-8,22,0,'#2d6bff')];
    for(let x=-L/2+6;x<cx-18;x+=8)b.push(B(0.4,10,W+0.1,x,7,0,'#9a1b1b'));
    for(const z of[W/2-3.6,-W/2+3.6])b.push(B(0.8,2.4,4,cx+0.6,7,z,LAMP),B(0.8,2.4,3,-L/2-0.2,7,z,TAIL));
    return mergeGeos([cab,glass,boxesFlat(b)]);}
  return boxesGeometry(vehicleBoxes(v,rider),false);
}
R3.lib={B,boxesGeometry,get buildingHeight(){return buildingHeight;},bLots,FLOOR,paintGeo,mergeGeos,chunkInst};
const VSC={car:[1.55,1.12,1.25],police:[1.55,1.12,1.25],ambulance:[1.66,1.5,1.35],cng:[1.16,1.06,1],bus:[2,1.72,1.46],truck:[1.7,1.65,1.42],firetruck:[1.8,1.85,1.46],
  boat:[2.2,1.6,2],plane:[2.5,2.5,2.6],jet:[3,2.8,2],heli:[2.6,2.4,2],tank:[1.96,1.6,1.6]};
R3.VSC=VSC;
// a vehicle with a Blender model: one body mesh; the game still moves it exactly as before
function modelObject(v,md,key){let o=v._o3;const fly=FLYERS.has(v.type),water=v.type==='boat';
  if(!o){o=new THREE.Group();const m=new THREE.Mesh(md.geo,LK.vmat);m.castShadow=true;m.receiveShadow=false;o.add(m);o.userData.body=m;o.userData.model=true;const H=md.geo.boundingBox||(md.geo.computeBoundingBox(),md.geo.boundingBox),top=H.max.y;
    const fl={police:[1.5,27.1,4.9],ambulance:[13.4,30.2,5],firetruck:[47,43.2,6.5]}[v.type];
    if(fl){const a=new THREE.Mesh(R3.unit,R3.flashA),b=new THREE.Mesh(R3.unit,R3.flashB);a.scale.set(3.9,2.2,7.6);b.scale.set(3.9,2.2,7.6);a.position.set(fl[0],fl[1],-fl[2]);b.position.set(fl[0],fl[1],fl[2]);o.add(a,b);o.userData.bar=[a,b];}
    if(v.type==='heli'){const rot=new THREE.Group();for(let k=0;k<2;k++){const r=new THREE.Mesh(R3.unit,R3.rotorMat);r.scale.set(150,0.8,4.4);r.rotation.y=k*Math.PI/2;rot.add(r);}rot.position.set(2,43.6,0);o.add(rot);o.userData.rotor=rot;}
    const tall=v.type==='bus'||v.type==='truck'||v.type==='firetruck'?12:9;
    if(v.type!=='rickshaw'&&!fly&&!water&&v.type!=='tank'){const cone=new THREE.Mesh(R3.beamGeo,R3.beamMat);cone.position.set(v.w/2,tall,0);o.add(cone);o.userData.beam=cone;
      const hw=v.type==='bike'||v.type==='cng'?0.5:v.h*0.34,fx=v.w/2+1,gg=new THREE.BufferGeometry();
      gg.setAttribute('position',new THREE.Float32BufferAttribute([fx,tall,-hw,fx,tall,hw,-fx,tall,-hw,-fx,tall,hw],3));gg.setAttribute('color',new THREE.Float32BufferAttribute([1,0.92,0.7,1,0.92,0.7,1,0.12,0.08,1,0.12,0.08],3));gg.computeBoundingSphere();
      const pts=new THREE.Points(gg,R3.vglowMat);o.add(pts);o.userData.glow=pts;}
    const b=new THREE.Mesh(R3.blobGeo||(R3.blobGeo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),R3.blobMat);b.scale.set(v.w*1.2,1,v.h*1.5);b.position.y=0.6;b.renderOrder=-1;if(!fly&&!water){o.add(b);o.userData.blob=b;}
    R3.scene.add(o);v._o3=o;}
  o.userData.body.geometry=md.geo;v._wh=md.wheels;v._k3=key;return o;}
function vehicleObject(v){
  const rider=(v.type==='bike'||v.type==='rickshaw')&&!v.wreck&&(v.ai!=='parked'||v===player.car)?(v===player.car?(player.shirt||'#ff7a1a'):v.rider):null;
  const cp=R3.cam.position,dd=(v.x-cp.x)**2+(v.y-cp.z)**2,far=v!==player.car&&dd>(v._far?330*330:390*390);v._far=far;
  const key=v.type+'|'+v.color+'|'+(v.wreck?1:0)+'|'+(rider||'')+(far?'|f':'');
  if(v._k3===key&&v._o3)return v._o3;
  const md=typeof LK!=='undefined'&&LK.ok?LK.vehicle(v,rider?(v===player.car?rider:'#c9d3dc'):null,v===player.car,far):null;
  if(md)return modelObject(v,md,key);
  const S=VSC[v.type]||[1,1,1],mv=Object.assign({},v,{w:v.w/S[0],h:v.h/S[2]}); // model at its old size
  let geo=geoCache.get(key);if(!geo){geo=vehicleGeometry(mv,rider);geoCache.set(key,geo);}
  let o=v._o3;
  if(!o){o=new THREE.Group();const inner=new THREE.Group();inner.scale.set(S[0],S[1],S[2]);o.add(inner);o.userData.inner=inner;
    const m=new THREE.Mesh(geo,R3.vmat);m.castShadow=true;inner.add(m);o.userData.body=m;
    if(v.type==='police'){const a=new THREE.Mesh(R3.unit,R3.flashA),b=new THREE.Mesh(R3.unit,R3.flashB);a.scale.set(5,3,7);b.scale.set(5,3,7);a.position.set(-2,21,4);b.position.set(-2,21,-4);inner.add(a,b);o.userData.bar=[a,b];}
    if(v.type==='heli'){const r=new THREE.Mesh(R3.unit,R3.rotorMat);r.scale.set(64,1,3);r.position.y=17;const r2=r.clone();r2.rotation.y=Math.PI/2;const rot=new THREE.Group();rot.add(r,r2);rot.position.x=2;inner.add(rot);o.userData.rotor=rot;}
    if(!FLYERS.has(v.type)&&v.type!=='boat'&&v.type!=='rickshaw'&&v.type!=='tank'){const cone=new THREE.Mesh(R3.beamGeo,R3.beamMat);cone.position.set(v.w/2,7*S[1],0);cone.scale.set(1,1,1);o.add(cone);o.userData.beam=cone;}
    if(!FLYERS.has(v.type)&&v.type!=='boat'){const b=new THREE.Mesh(new THREE.PlaneGeometry(v.w*1.25,v.h*1.6).rotateX(-Math.PI/2),R3.blobMat);b.position.y=0.6;b.renderOrder=-1;o.add(b);o.userData.blob=b;}
    if(!FLYERS.has(v.type)&&v.type!=='boat'&&v.type!=='rickshaw'){const hw=v.h*0.32,fx=v.w/2+1.5,gg=new THREE.BufferGeometry();
      gg.setAttribute('position',new THREE.Float32BufferAttribute([fx,8*S[1],-hw,fx,8*S[1],hw,-fx,9*S[1],-hw,-fx,9*S[1],hw],3));gg.setAttribute('color',new THREE.Float32BufferAttribute([1,0.92,0.7,1,0.92,0.7,1,0.12,0.08,1,0.12,0.08],3));
      const pts=new THREE.Points(gg,R3.vglowMat);pts.frustumCulled=false;o.add(pts);}
    if(R3.decorateVehicle)try{R3.decorateVehicle(mv,inner);}catch(e){console.warn(e);}
    R3.scene.add(o);v._o3=o;}
  else o.userData.body.geometry=geo;
  v._k3=key;return o;
}

// ---------- people ----------
function buildPeople(scene){
  const n=160;R3.pedBody=new THREE.InstancedMesh(new THREE.BoxGeometry(7,11,8).translate(0,9.5,0),new THREE.MeshLambertMaterial({color:0xffffff}),n);
  R3.pedHead=new THREE.InstancedMesh(new THREE.BoxGeometry(5.5,5.5,5.5).translate(0,18,0),new THREE.MeshLambertMaterial({color:0x6b4a32}),n);
  R3.pedLegs=new THREE.InstancedMesh(new THREE.BoxGeometry(4,4,6).translate(0,2,0),new THREE.MeshLambertMaterial({color:0x2b2b2b}),n);
  for(const m of[R3.pedBody,R3.pedHead,R3.pedLegs]){m.castShadow=true;m.frustumCulled=false;scene.add(m);}
}

// a small sky "photo" (blue top, bright horizon, warm ground, sun spot) that shiny things reflect
function makeEnvMap(r){
  const sc=new THREE.Scene();
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'varying vec3 p;void main(){float y=p.y;vec3 top=vec3(0.30,0.55,0.88),hor=vec3(0.92,0.94,0.96),gnd=vec3(0.32,0.30,0.27);vec3 c=y>0.0?mix(hor,top,pow(y,0.6)):mix(hor,gnd,pow(-y,0.4));float s=max(0.0,dot(p,normalize(vec3(0.6,0.7,0.4))));c+=vec3(1.0,0.95,0.8)*pow(s,60.0)*3.0;gl_FragColor=vec4(c,1.0);}'});
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(100,32,16),m));
  const pm=new THREE.PMREMGenerator(r);const t=pm.fromScene(sc,0.02).texture;pm.dispose();return t;
}
// soft dark patch that sits under every vehicle (a cheap contact shadow, also when shadows are off)
function blobTexture(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const gr=g.createRadialGradient(32,32,4,32,32,32);gr.addColorStop(0,'rgba(0,0,0,0.75)');gr.addColorStop(0.55,'rgba(0,0,0,0.45)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
R3.useVehicleMat=function(q){R3.vmat=q===0?R3.vmatLo:R3.vmatHi;for(const v of vehicles)if(v._o3&&v._o3.userData.body&&!v._o3.userData.model)v._o3.userData.body.material=R3.vmat;};

// ---------- billboards: a pole, a framed board with a poster on both sides, a catwalk and three lamps ----------
const BB={W:92,H:41,Y:86}; // board size and the height of its bottom edge
function billboardGeo(){const {W,H,Y}=BB,G='#3a3d40',D='#26282b',S='#8a8f94',parts=[];
  parts.push(paintGeo(new THREE.CylinderGeometry(2.2,2.8,Y,10).translate(0,Y/2,0),G));            // round pole
  parts.push(paintGeo(new THREE.CylinderGeometry(4.5,5,1.6,10).translate(0,0.8,0),'#6b6f73'));     // footing
  const b=[B(W+2,H+2,3.2,0,Y-1,0,D),                                                                // frame behind the posters
    B(4,3,4,0,Y-4,0,G),B(W*0.7,1.6,2,0,Y-3,0,G),                                                     // head of the pole + cross beam
    B(W+6,0.8,9,0,Y-4.5,0,S)];                                                                       // catwalk
  for(let k=0;k<4;k++)b.push(B(W-4,0.6,3.6,0,Y-3.2+k*0.75,0,'#4a4e52'));                            // louvres under the board
  for(const x of[-W/2-2,-W/4,0,W/4,W/2+2])for(const s_ of[-1,1])b.push(B(0.6,2.6,0.6,x,Y-4.5,s_*4.3,S)); // catwalk railing posts
  for(const s_ of[-1,1])b.push(B(W+6,0.5,0.5,0,Y-2,s_*4.3,S));
  for(let y=3;y<Y-5;y+=3)b.push(B(0.4,0.4,3.2,2.9,y,0,'#9aa0a6'));                                  // ladder rungs
  b.push(B(0.4,Y-6,0.4,2.9,0,-1.4,'#9aa0a6'),B(0.4,Y-6,0.4,2.9,0,1.4,'#9aa0a6'));
  for(const x of[-W/3,0,W/3])for(const s_ of[-1,1])b.push(B(0.8,0.8,5,x,Y-4,s_*5.5,G),B(3.6,1.6,2.4,x,Y-3.6,s_*8,'#d9d9d9')); // lamp arms + lamps
  parts.push(boxesFlat(b));return mergeGeos(parts);}
function defaultPosters(){ // our own placeholder posters until real ones are added in ads/ads.json
  const mk=(bg,fg,big,small,tag)=>{const c=document.createElement('canvas');c.width=1024;c.height=460;const g=c.getContext('2d');
    const gr=g.createLinearGradient(0,0,1024,460);gr.addColorStop(0,bg[0]);gr.addColorStop(1,bg[1]);g.fillStyle=gr;g.fillRect(0,0,1024,460);
    g.fillStyle=fg;g.textAlign='center';g.font='bold 92px "Nirmala UI","Noto Sans Bengali",sans-serif';g.fillText(big,512,200);
    g.font='bold 46px "Nirmala UI","Noto Sans Bengali",sans-serif';g.fillText(small,512,290);
    if(tag){g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,370,1024,90);g.fillStyle='#fff';g.font='bold 40px sans-serif';g.fillText(tag,512,428);}
    return c;};
  return[mk(['#f39c12','#e74c3c'],'#ffffff','আপনার বিজ্ঞাপন এখানে','YOUR BRAND ON THIS BILLBOARD','ads@ctg-rush · advertise here'),
    mk(['#0b3d2e','#1e8449'],'#f1c40f','CTG RUSH','চট্টগ্রামের রাস্তায় নিজের গাড়ি চালাও','PLAY FREE IN YOUR BROWSER'),
    mk(['#1f3a93','#2e86c1'],'#ffffff','ধীরে চালান','জীবন বাঁচান · Drive slow, save lives','লাল বাতিতে থামুন'),
    mk(['#6c3483','#e84393'],'#ffffff','পতেঙ্গা সৈকত','Patenga Sea Beach · সূর্যাস্ত দেখুন','VISIT CHATTOGRAM')];
}
// Static instanced objects, split per 20x20-tile chunk. In this three.js version (r149) an InstancedMesh is never frustum-culled on its own,
// so all instances were drawn every frame (and again for shadows). Each chunk gets a bounding sphere so off-screen chunks are skipped.
function chunkInst(scene,geo,mat,mats,{cast=true,recv=false,colors=null,pad=4*T,name=''}={}){const by=new Map(),out=[],p=new V3();
  mats.forEach((m,k)=>{p.setFromMatrixPosition(m);const key=((p.x/T/20)|0)+','+((p.z/T/20)|0);let l=by.get(key);if(!l)by.set(key,l=[]);l.push(k);});
  for(const [key,idx] of by){const [cx,cy]=key.split(',').map(Number),g=new THREE.BufferGeometry();for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);g.setIndex(geo.index);g.boundingSphere=new THREE.Sphere(new V3((cx*20+10)*T,40,(cy*20+10)*T),14.2*T+pad);
    const im=new THREE.InstancedMesh(g,mat,idx.length);idx.forEach((k,j)=>{im.setMatrixAt(j,mats[k]);if(colors)im.setColorAt(j,colors[k]);});
    im.frustumCulled=true;im.castShadow=cast;im.receiveShadow=recv;im.name=name;scene.add(im);out.push(im);}
  return out;}
function buildBillboards(scene){
  const geo=billboardGeo(),list=R3.bbSpots||R3.lamps,mats=[];R3.adMats=mats;R3.billboards=[];
  const frames=[],posterMs=[];const M_=new THREE.Matrix4(),R_=new THREE.Matrix4();
  list.forEach(([x,z,fx,fz],k)=>{const a=Math.atan2(fx,fz);M_.makeRotationY(a).setPosition(x,0,z);frames.push(M_.clone());R3.billboards.push({x,z,a});
    if(R3.obst){const b={x0:x-3,y0:z-3,x1:x+3,y1:z+3},key=Math.floor(z/T)*MW+Math.floor(x/T);let l=R3.obst.get(key);if(!l)R3.obst.set(key,l=[]);l.push(b);}}); // you bump into the pole
  chunkInst(scene,geo,new THREE.MeshLambertMaterial({vertexColors:true}),frames,{name:'billboards'});
  // posters: one instanced mesh per poster picture, two faces per board
  const plane=new THREE.PlaneGeometry(BB.W-1,BB.H-1);
  const makeSet=(canvasOrNull)=>{const t=canvasOrNull?new THREE.CanvasTexture(canvasOrNull):new THREE.Texture();t.anisotropy=4;
    const m=new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0});mats.push(m);return m;};
  const place=(meshMats)=>{ // spread the posters over the boards
    if(R3.posterMeshes)for(const pm of R3.posterMeshes){scene.remove(pm);}
    R3.posterMeshes=[];const n=meshMats.length;
    meshMats.forEach((mat,pi)=>{const idx=frames.map((_,k)=>k).filter(k=>k%n===pi),ms=[];
      idx.forEach(k=>{for(const s_ of[1,-1])ms.push(frames[k].clone().multiply(new THREE.Matrix4().makeTranslation(0,BB.Y+BB.H/2,s_*1.7)).multiply(R_.makeRotationY(s_>0?0:Math.PI)));});
      R3.posterMeshes.push(...chunkInst(scene,plane,mat,ms,{cast:false,name:'posters'}));});};
  const dc=defaultPosters(),defaults=dc.map(c=>makeSet(c));place(defaults);
  // real posters: ads/ads.json -> {"posters":[{"image":"ads/my-poster.jpg","name":"Shop name"}]}
  fetch('ads/ads.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(cfg=>{const list=(cfg&&cfg.posters||[]).filter(p=>p&&p.image);if(!list.length)return;
    const loader=new THREE.TextureLoader();mats.length=0;const ms=list.map((p,pi)=>{const m=new THREE.MeshLambertMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:0});mats.push(m);
      const use=t=>{t.anisotropy=4;m.map=t;m.emissiveMap=t;m.needsUpdate=true;};
      loader.load(p.image,use,undefined,()=>{console.warn('poster not found: '+p.image);use(new THREE.CanvasTexture(dc[pi%dc.length]));});return m;}); // wrong file name: show a built-in poster
    place(ms);}).catch(()=>{});
}

// ---------- photo detail (Poly Haven CC0 photos, made grey): grain on roads, footpaths, grass and walls ----------
R3.detail={str:{value:1}};
function detailTex(name){const grey=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);grey.needsUpdate=true;const u={value:grey};
  new THREE.TextureLoader().load('tex/'+name+'.jpg',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(4,R3.renderer.capabilities.getMaxAnisotropy());u.value=t;},undefined,()=>{});return u;}
// which photo goes on each ground tile: 1 asphalt, 2 paving, 3 grass (one texel per tile)
function groundClassTex(){const d=new Uint8Array(MW*MH*4);
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const t=tileAt(x,y);const c=(t===ROAD||t===DROAD||t===BRIDGE||t===RAIL||t===ARMYT)?1:(t===SIDE||t===PORT||t===CONT||t===MARKET||t===STALL)?2:(t===GRASS||t===PARK||t===FIELD||t===TREE||t===AIRPORT)?3:0;
    const i=((MH-1-y)*MW+x)*4;d[i]=c*60;d[i+3]=255;}
  const tx=new THREE.DataTexture(d,MW,MH);tx.magFilter=tx.minFilter=THREE.NearestFilter;tx.needsUpdate=true;return tx;}
function addGroundDetail(mat){
  const U={tCls:{value:groundClassTex()},tA:detailTex('asphalt'),tP:detailTex('paving'),tG:detailTex('grass'),uStr:R3.detail.str};
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.fragmentShader='uniform sampler2D tCls,tA,tP,tG;uniform float uStr;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      { float c=texture2D(tCls,vUv).r*255.0/60.0; vec2 du=vUv*vec2(${MW/2}.0,${MH/2}.0); float d=0.5;
        if(c>0.5&&c<1.5)d=texture2D(tA,du).r; else if(c>1.5&&c<2.5)d=texture2D(tP,du*1.5).r; else if(c>2.5)d=texture2D(tG,du*0.8).r;
        diffuseColor.rgb*=mix(1.0,d*2.0,0.75*uStr); }`);};
  mat.customProgramCacheKey=()=>'grounddetail';
}
function addWallDetail(mat,name,amt){
  const U={tD:detailTex(name),uStr:R3.detail.str};
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.fragmentShader='uniform sampler2D tD;uniform float uStr;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      { float d=texture2D(tD,vUv*vec2(128.0/70.0,104.0/70.0)).r; diffuseColor.rgb*=mix(1.0,d*2.0,${amt.toFixed(2)}*uStr); }`);};
  mat.customProgramCacheKey=()=>'walldetail_'+name;
}

// the shared look from look3d.js (if it did not load, the material stays as it was)
const gxm=(m,k)=>{if(typeof LK!=='undefined'&&LK.ok){LK.gx(m,k);LK.mark(m);}return m;};

// ---------- init ----------
R3.init=function(){
  const canvas=document.getElementById('g');
  const r=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  r.setPixelRatio(1);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;R3.renderer=r;
  const scene=new THREE.Scene();R3.scene=scene;scene.fog=new THREE.Fog(0x9fd3f0,1100,3200);
  R3.cam=new THREE.PerspectiveCamera(62,1,3,8000);
  R3.hemi=new THREE.HemisphereLight(0xd6e6ff,0x6b6350,0.75);scene.add(R3.hemi);
  const sun=new THREE.DirectionalLight(0xfff1d6,0.8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-650,right:650,top:650,bottom:-650,near:10,far:3000});sun.shadow.bias=-0.0006;scene.add(sun,sun.target);R3.sun=sun;
  R3.unit=new THREE.BoxGeometry(1,1,1);
  R3.envMap=makeEnvMap(r);
  // vehicles: shiny paint and glass that reflect the sky (High/Medium); the cheaper old material on Low
  R3.vmatHi=new THREE.MeshStandardMaterial({vertexColors:true,metalness:0.15,roughness:0.45,envMap:R3.envMap,envMapIntensity:0.45});
  R3.vmatLo=new THREE.MeshPhongMaterial({vertexColors:true,shininess:60,specular:0x3a3a3a});R3.vmat=R3.vmatHi;
  R3.vglowMat=new THREE.PointsMaterial({size:30,map:glowTexture(),vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
  R3.blobTex=blobTexture();R3.blobMat=new THREE.MeshBasicMaterial({map:R3.blobTex,transparent:true,depthWrite:false,opacity:0.75,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  R3.flashA=new THREE.MeshBasicMaterial({color:0xff2d2d});R3.flashB=new THREE.MeshBasicMaterial({color:0x2d6bff});
  R3.rotorMat=new THREE.MeshBasicMaterial({color:0x222222,transparent:true,opacity:0.55});
  R3.beamGeo=new THREE.ConeGeometry(30,130,12,1,true).rotateZ(Math.PI/2).translate(65,0,0);
  R3.beamMat=new THREE.MeshBasicMaterial({color:0xfff2c0,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  // ground
  const tex=bakeGround();R3.groundTex=tex;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(MW*T,MH*T).rotateX(-Math.PI/2).translate(MW*T/2,0,MH*T/2),(()=>{const m=new THREE.MeshLambertMaterial({map:tex});addGroundDetail(m);return gxm(m,'gmap');})());
  ground.receiveShadow=true;scene.add(ground);
  // water: shiny, moving surface over every sea, river and lake tile
  R3.waterTex=waterNormals();
  R3.waterMat=new THREE.MeshPhongMaterial({envMap:R3.envMap,reflectivity:0.35,combine:THREE.MixOperation,color:0x1f5f86,specular:0x9fd0ee,shininess:80,normalMap:R3.waterTex,normalScale:new THREE.Vector2(0.7,0.7),transparent:true,opacity:0.9});
  if(typeof LK!=='undefined'&&LK.ok){R3.waterMat=gxm(new THREE.MeshLambertMaterial({color:0x1f5f86}),'sea');R3.waterMat.specular=new THREE.Color();}
  {const wp=[],wu=[],wn=[],wi=[];let n=0;const WY=0.6;
    for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const i=y*MW+x,t=map[i],x0=x*T,z0=y*T,sh=SHORE.get(i);
      if(sh){for(const p of sh.polys){const b=n;for(const [u,v] of p){wp.push(x0+u,WY,z0+v);wn.push(0,1,0);wu.push((x0+u)/240,(z0+v)/240);n++;}for(let k=1;k<p.length-1;k++)wi.push(b,b+k+1,b+k);}continue;} // curved bank
      if(t!==WATER&&t!==TUNNEL&&t!==BRIDGE)continue;const x1=x0+T,z1=z0+T;
      for(const [px,pz] of[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]){wp.push(px,WY,pz);wn.push(0,1,0);wu.push(px/240,pz/240);}wi.push(n,n+2,n+1,n,n+3,n+2);n+=4;}
    const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wp,3));wg.setAttribute('normal',new THREE.Float32BufferAttribute(wn,3));
    wg.setAttribute('uv',new THREE.Float32BufferAttribute(wu,2));wg.setIndex(wi);const wm=new THREE.Mesh(wg,R3.waterMat);wm.receiveShadow=true;scene.add(wm);}
  const seaGeo=new THREE.PlaneGeometry(40000,40000).rotateX(-Math.PI/2).translate(MW*T/2,-2,MH*T/2);
  {const uv=seaGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*166,uv.getY(i)*166);}
  const sea=new THREE.Mesh(seaGeo,R3.waterMat);scene.add(sea);
  // sky dome (gradient), sun, moon and drifting clouds
  R3.skyMat=new THREE.ShaderMaterial({uniforms:{top:{value:new THREE.Color(0x4a90d9)},bottom:{value:new THREE.Color(0x9fd3f0)}},
    vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 top;uniform vec3 bottom;varying vec3 vP;void main(){float h=clamp(vP.y*1.8+0.08,0.0,1.0);gl_FragColor=vec4(mix(bottom,top,h),1.0);}',
    side:THREE.BackSide,depthWrite:false,fog:false});
  const lk=typeof LK!=='undefined'&&LK.ok;if(lk)R3.skyMat=LK.skyMat;
  R3.sky=new THREE.Mesh(new THREE.SphereGeometry(5200,24,12),R3.skyMat);R3.sky.renderOrder=-2;scene.add(R3.sky);
  const glow=glowTexture();
  R3.sunSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xfff2c0,fog:false,depthWrite:false,transparent:true}));R3.sunSpr.scale.set(900,900,1);scene.add(R3.sunSpr);
  R3.moonSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xdfe8ff,fog:false,depthWrite:false,transparent:true}));R3.moonSpr.scale.set(380,380,1);scene.add(R3.moonSpr);
  const cloudTex=cloudTexture();R3.clouds=[];
  for(let k=0;k<(lk?0:16);k++){const c=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,fog:false,depthWrite:false,transparent:true,opacity:0.85}));
    c.position.set(hash(k,1,96)*MW*T*1.4-MW*T*0.2,1500+hash(k,2,97)*500,hash(k,3,98)*MH*T*1.4-MH*T*0.2);const s=900+hash(k,4,99)*900;c.scale.set(s,s*0.42,1);scene.add(c);R3.clouds.push(c);}
  // flood water planes
  R3.floods=FLOOD.map(z=>{const m=new THREE.Mesh(new THREE.PlaneGeometry((z.x1-z.x0+1)*T,(z.y1-z.y0+1)*T).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:0x46738c,transparent:true,opacity:0,depthWrite:false}));
    m.position.set((z.x0+z.x1+1)/2*T,2,(z.y0+z.y1+1)/2*T);scene.add(m);return m;}); // rises with the flood: knee-deep water covers the wheels
  buildCity(scene);buildPeople(scene);
  if(R3.buildStreet)try{R3.buildStreet(scene);R3.street=true;}catch(e){console.warn('street',e);}
  // player on foot
  const pg=new THREE.Group();R3.pBody=new THREE.Mesh(new THREE.BoxGeometry(8,12,9).translate(0,10,0),new THREE.MeshLambertMaterial({color:0xff7a1a}));
  const ph=new THREE.Mesh(new THREE.BoxGeometry(6,6,6).translate(0,19,0),new THREE.MeshLambertMaterial({color:0x3b2a1e}));
  const pl=new THREE.Mesh(new THREE.BoxGeometry(4,5,7).translate(0,2,0),new THREE.MeshLambertMaterial({color:0x2b2b2b}));
  pg.add(R3.pBody,ph,pl);for(const m of pg.children)m.castShadow=true;scene.add(pg);R3.pGroup=pg;
  // train
  R3.train=[];for(let k=0;k<N_CARS;k++){const loco=k===0;const bx=loco?[B(CAR_LEN,20,30,0,4,0,'#9c1f1f'),B(CAR_LEN-8,4,31,0,10,0,'#f1c40f'),B(10,8,26,CAR_LEN/2-6,16,0,'#22303a')]
    :[B(CAR_LEN,20,30,0,4,0,'#1f6f50'),B(CAR_LEN-6,6,31,0,14,0,'#d8f0ff'),B(CAR_LEN-6,2,31,0,8,0,'#f1c40f')];
    bx.push(B(CAR_LEN-10,4,22,0,0,0,'#222'));const mk=typeof LK!=='undefined'&&LK.ok&&LK.has('v-loco'),nm=loco?'v-loco':'v-coach',q=mk?CAR_LEN/(2*LK.size(nm)[2]):1;const m=new THREE.Mesh(mk?LK.build([{nm,s:[q,q,q]}]):boxesGeometry(bx,false),mk?LK.vmat:R3.vmat);m.castShadow=true;scene.add(m);R3.train.push(m);}
  // particles, shells
  R3.pMax=900;R3.pPos=new Float32Array(R3.pMax*3);R3.pCol=new Float32Array(R3.pMax*3);
  const pgeo=new THREE.BufferGeometry();pgeo.setAttribute('position',new THREE.BufferAttribute(R3.pPos,3));pgeo.setAttribute('color',new THREE.BufferAttribute(R3.pCol,3));
  R3.pGeo=pgeo;const pts=new THREE.Points(pgeo,new THREE.PointsMaterial({size:20,map:glowTexture(),vertexColors:true,transparent:true,opacity:0.75,depthWrite:false}));pts.frustumCulled=false;scene.add(pts);
  // water droplets (splashes): small bright points that fly up and fall back, separate from smoke
  R3.dPos=new Float32Array(R3.pMax*3);const dgeo=new THREE.BufferGeometry();dgeo.setAttribute('position',new THREE.BufferAttribute(R3.dPos,3));R3.dGeo=dgeo;
  const dp=new THREE.Points(dgeo,new THREE.PointsMaterial({size:4.5,map:glowTexture(),color:0xe8f6ff,transparent:true,opacity:0.95,depthWrite:false}));dp.frustumCulled=false;scene.add(dp);
  R3.shells=new THREE.InstancedMesh(new THREE.SphereGeometry(4,6,4),new THREE.MeshBasicMaterial({color:0xffcf40}),60);R3.shells.frustumCulled=false;scene.add(R3.shells);
  // fires (3 flame cones each)
  R3.flameGeo=new THREE.ConeGeometry(14,44,6).translate(0,22,0);
  R3.flameMats=[0xff4500,0xffb21f,0xfff3a0].map(c=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:0.85,blending:THREE.AdditiveBlending,depthWrite:false}));
  R3.firePool=[];
  // markers: light beams + ground rings, sky rings, targets, packets, arrow
  R3.beamPool=[];R3.ringGeo=new THREE.RingGeometry(0.82,1,32).rotateX(-Math.PI/2);R3.cylGeo=new THREE.CylinderGeometry(1,1,1,20,1,true).translate(0,0.5,0);
  R3.torusGeo=new THREE.TorusGeometry(1,0.07,8,40).rotateX(Math.PI/2);
  R3.packets=new THREE.InstancedMesh(new THREE.BoxGeometry(14,9,10).translate(0,6,0),new THREE.MeshLambertMaterial({color:0xc8a165,emissive:0x332200}),SHUTKI.length||1);R3.packets.frustumCulled=false;scene.add(R3.packets);
  R3.targetMeshes=[];
  // (the look is applied to everything at the end of init)
  R3.arrow=new THREE.Mesh(new THREE.ConeGeometry(LK.ok?2.6:4.5,LK.ok?8:13,4).rotateZ(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x4dff88}));scene.add(R3.arrow);
  R3.lastT=performance.now();R3.fps=60;R3.qTimer=-300; // ignore the one-time shader setup when judging speed
  if(LK.ok){LK.pack(scene);LK.split(scene);LK.finish(scene);LK.free(scene);}
  // a phone may take the graphics memory back while the game is in the background: save and open it again
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());canvas.addEventListener('webglcontextrestored',()=>{try{if(state==='play')saveGame(true);}catch(e){}location.reload();});
  R3.resize();R3.ready=true;
};
R3.resize=function(){if(!R3.renderer)return;const s=(R3.quality>=2?1:R3.quality===1?0.8:0.65)*(R3.rs||1);R3.renderer.setSize(Math.max(1,Math.round(VW*s)),Math.max(1,Math.round(VH*s)),false);
  const c=R3.renderer.domElement;c.style.width=VW+'px';c.style.height=VH+'px';R3.cam.aspect=VW/Math.max(1,VH);R3.cam.updateProjectionMatrix();};
// quality drops automatically if the frame rate is low (2 = full, 1 = no shadows + 80% res, 0 = 65% res)
R3.manualQ=null;R3.fogScale=1;
R3.setGraphics=function(mode){
  if(!R3.ready)return;const q=mode==='auto'?2:{low:0,medium:1,high:2}[mode];R3.manualQ=mode==='auto'?null:q;R3.upgradeOk=true;
  R3.quality=q;R3.renderer.shadowMap.enabled=q>=2;R3.useVehicleMat(q);R3.detail.str.value=q===0?0:1;R3.resize();R3.scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});
  R3.fogScale=q===0?0.55:q===1?0.8:1;R3.farCap=q===0?3000:q===1?5000:8000;R3.cam.far=R3.farCap;R3.cam.updateProjectionMatrix();R3.qTimer=-200;
};
function adaptQuality(){
  const now=performance.now(),dt=now-R3.lastT;R3.lastT=now;if(dt>0&&dt<500)R3.fps=R3.fps*0.95+(1000/dt)*0.05;
  if(++R3.qTimer<100)return;R3.qTimer=0;
  // sharpness first (1, 0.85, 0.72), then the quality level; both come back when there is room again
  const rs=R3.rs||1,low=R3.manualQ===null?0.72:0.85;
  if(R3.fps<42&&rs>low&&!R3.noRs){R3.rs=rs>0.9?0.85:0.72;R3.resize();R3.rsUp=(R3.rsUp||0)+1;return;}
  if(R3.fps>57&&rs<1&&(R3.rsUp||0)<3){R3.rs=rs<0.8?0.85:1;R3.resize();return;}
  if(R3.manualQ!==null)return;
  if(R3.fps<26&&R3.quality>0){R3.quality--;R3.upgradeOk=false;R3.renderer.shadowMap.enabled=R3.quality>=2;R3.useVehicleMat(R3.quality);R3.resize();R3.scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});toast('3D quality lowered for smoother play','#9be7ff');}
  else if(R3.fps>57&&rs>=1&&R3.quality<2&&R3.upgradeOk!==false){R3.quality++;R3.renderer.shadowMap.enabled=R3.quality>=2;R3.useVehicleMat(R3.quality);R3.resize();R3.scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});}
}

// ---------- per-frame ----------
const tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion(),tmpP=new V3(),tmpS=new V3(),up=new V3(0,1,0),tmpC=new THREE.Color();
const ALT={plane:520,jet:540,heli:330};
function setPose(o,x,y,a,alt,type){o.position.set(x,(alt||0)*(ALT[type]||0)+(type!=='boat'&&!(alt>0)?deckY(x,y):0),y);o.rotation.set(0,-a,0);} // on a bridge: ride on the raised deck
let camYaw=0,camInit=false,lookT=0;
R3.camYaw=()=>camYaw;R3.lookBy=d=>{camYaw+=d;lookT=90;};
// ---- driver's seat view (V key): eye where the driver sits, plus a simple dashboard for each kind of vehicle ----
// Bangladesh drives on the left, so cars, buses and trucks have the driver on the right (+z)
function driverEye(v){const L=v.w,W=v.h;switch(v.type){
  case 'bus':return[L/2-16,34,W/2-9,74];case 'truck':case 'firetruck':return[L/2-14,32,W/2-9,72];case 'ambulance':return[L*0.18,24,W*0.22,72];
  case 'cng':return[L*0.12,19,0,76];case 'bike':return[-3,21,0,78];case 'rickshaw':return[6,22,0,78];case 'boat':return[-L*0.15,19,0,74];
  case 'plane':return[L/2-26,21,0,72];case 'jet':return[L/2-34,17,0,74];case 'heli':return[L*0.22,19,4,76];case 'tank':return[-6,36,0,70];
  default:return[-L*0.06,16,W*0.22,74];}}
const OPEN_SEAT=new Set(['bike','rickshaw','boat','tank']); // open vehicles keep their own model in view
function cockpit(v){const L=v.w,W=v.h,[ex,ey,ez]=driverEye(v),b=[],parts=[],D='#262626',G='#3a3a3a',LIN='#d9d3c7',col=v.color||'#c0392b';
  const geo=(g,c)=>parts.push(paintGeo(g,c));
  // steering wheel: its own little group so it can turn with the steering. tilt = how far the wheel lies back from upright
  // (car ~25 deg, bus/truck ~60-65 deg: big, nearly flat wheels). The top of the rim leans AWAY from the driver, like in a real cab.
  let spin=null,needle=null;
  const wheel=(x,y,z,r,tilt,big)=>{const P_=[];const g2=(g,c)=>P_.push(paintGeo(g,c));
    g2(new THREE.TorusGeometry(r,r*(big?0.11:0.14),6,26).rotateY(Math.PI/2),'#151515');                                   // rim
    g2(new THREE.CylinderGeometry(r*(big?0.22:0.3),r*(big?0.22:0.3),1,10).rotateZ(Math.PI/2),big?'#2b2b2b':'#1c1c1c');   // hub / horn pad
    if(!big)g2(new THREE.BoxGeometry(0.2,0.5,0.9).translate(-0.6,0,0),'#9aa4ad');                                         // badge
    for(const q of(big?[0,2.094,4.189,1.047,3.141,5.236]:[Math.PI/2,Math.PI*7/6,Math.PI*11/6]))g2(new THREE.BoxGeometry(0.35,r*0.9,big?0.3:0.6).translate(0,r*0.5,0).rotateX(q),'#222');
    if(big)g2(new THREE.SphereGeometry(0.55,8,6).translate(0,0,-r*0.78),'#d8d8d8');                                       // spinner knob, common on buses and trucks
    const pv=new THREE.Group();pv.position.set(x,y,z);pv.rotation.z=-tilt;spin=new THREE.Group();pv.add(spin);
    spin.add(new THREE.Mesh(mergeGeos(P_),ckMat()));
    const col_=new THREE.Mesh(paintGeo(new THREE.CylinderGeometry(r*0.12,r*0.16,r*2.2,8).rotateZ(Math.PI/2).translate(r*1.1+0.4,0,0),'#1a1a1a'),ckMat());pv.add(col_); // steering column into the dash
    extra.push(pv);};
  // instrument cluster: a lit dial face (canvas texture) with a speedometer needle that follows the speed
  const cluster=(x,y,z,w,lean,round)=>{const h=w*0.42;const pl=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:dialTex(round)}));
    const pv=new THREE.Group();pv.position.set(x,y,z);pv.rotation.set(0,-Math.PI/2,0);pv.rotateX(-lean);pv.add(pl);
    const hood=new THREE.Mesh(paintGeo(new THREE.BoxGeometry(w+0.8,0.5,1.6).translate(0,h/2+0.25,0.6),'#0f0f0f'),ckMat());pv.add(hood);
    const nd=new THREE.Group();nd.position.set(round?0:-w*0.22,round?-h*0.05:-h*0.08,0.06);const nm=new THREE.Mesh(new THREE.PlaneGeometry(0.12,h*0.36).translate(0,h*0.16,0),new THREE.MeshBasicMaterial({color:0xff3b30}));nd.add(nm);pv.add(nd);
    needle=nd;extra.push(pv);};
  const extra=[];
  const bar=(x,y,w,noMirror)=>{geo(new THREE.CylinderGeometry(0.42,0.42,w,8).rotateX(Math.PI/2).translate(x,y,0),'#1d1d1d');
    for(const s of[-1,1])geo(new THREE.CylinderGeometry(0.75,0.75,2.6,8).rotateX(Math.PI/2).translate(x-0.3,y,s*(w/2-1.1)),'#0e0e0e');
    if(!noMirror)for(const s of[-1,1]){geo(new THREE.CylinderGeometry(0.12,0.12,3.4,4).rotateX(-s*0.6).translate(x+0.3,y+1.4,s*(w/2-1.4)),'#777');geo(new THREE.CylinderGeometry(0.62,0.62,0.25,10).rotateZ(Math.PI/2).translate(x+0.4,y+2.9,s*(w/2-0.4)),'#bfc9d0');}};
  const pillar=(x,y0,y1,z,lean,c,t)=>{const h=y1-y0;geo(new THREE.BoxGeometry(t||1.4,h/Math.cos(lean),t||1.4).rotateZ(lean).translate(x-Math.tan(lean)*h/2,(y0+y1)/2,z),c||D);};
  // a closed cab: hood or flat front, dashboard, slanted A-pillars, roof lining, door tops and a steering wheel in front of the driver
  const cab=o=>{const dx=o.dash,back=ex-o.back,len=dx-back;
    if(o.hood)b.push(B(L/2-dx,1,W-1,(L/2+dx)/2,o.hoodY-1,0,col));
    b.push(B(o.dashL,o.hoodY-(ey-o.low),W-1.5,dx-o.dashL/2,ey-o.low,0,D),B(o.dashL-1,0.5,W-2,dx-o.dashL/2-0.5,o.hoodY,0,G),
      B(2.6,1.4,5,dx-o.dashL+3,o.hoodY,ez,'#101010'),                                                     // gauge hood in front of the driver
      B(len+2,0.8,W,back+len/2,o.roofY,0,LIN));                                                              // roof lining
    for(const zs of[1,-1]){pillar(dx+1,o.hoodY,o.roofY,zs*(W/2-0.8),o.lean,o.pc);
      b.push(B(len,1.2,1,back+len/2,o.belt,zs*(W/2-0.5),D),B(len,o.belt-(ey-14),0.8,back+len/2,ey-14,zs*(W/2-0.4),'#454545'),
        B(1.6,o.roofY-o.belt,1.6,back+1,o.belt,zs*(W/2-0.8),D));}                                             // door tops, door panels, B-pillar
    b.push(B(0.6,1.3,3.4,dx-Math.tan(o.lean)*(o.roofY-o.hoodY)+0.5,o.roofY-2.2,0,'#1a1a1a'),B(0.2,1,3,dx-Math.tan(o.lean)*(o.roofY-o.hoodY)+0.2,o.roofY-2.05,0,'#9ab0bf')); // mirror
    wheel(ex+o.wd,ey-o.wy,ez,o.wr,o.tilt,o.big);
    // instrument cluster behind the wheel, AC vents, sun visors, wipers, outside mirrors, a hanging garland, centre console + gear stick
    cluster(dx-o.dashL-0.1,o.hoodY+(o.big?1.2:0.9),ez,o.big?5.2:4.2,o.big?0.5:0.3,false);
    for(const z of[-W*0.32,0,W*0.32])b.push(B(0.4,0.9,2.6,dx-o.dashL+0.4,o.hoodY-1.6,z,'#161616'));
    for(const s_ of[1,-1])b.push(B(3.6,0.4,W*0.36,dx-Math.tan(o.lean)*(o.roofY-o.hoodY)-1.6,o.roofY-0.9,s_*W*0.22,'#bdb6a8'));
    if(o.fringe){const fx=dx-Math.tan(o.lean)*(o.roofY-o.hoodY)-0.4,FC=['#e53935','#ffd54f','#43a047','#1e88e5','#ff6f00','#ec407a'];  // jhalor: coloured fringe along the top of the windscreen
      for(let k=0;k<26;k++){const z=-W/2+2+k*(W-4)/25;geo(new THREE.ConeGeometry(0.45,1.6,4).rotateX(Math.PI).translate(fx,o.roofY-2.2,z),FC[k%6]);}}
    if(o.hump)b.push(B(9,6,W*0.26,ex+6,ey-o.low+3,-W*0.12,'#5b5f63'),B(9.4,0.5,W*0.28,ex+6,ey-o.low+6,-W*0.12,'#3a3d40'),   // engine cover beside the driver
      B(0.7,0.7,11,ex+5,ey-o.low+8,ez-W*0.24,'#141414'),B(1.6,1.6,1.6,ex+5,ey-o.low+13.5,ez-W*0.24,'#111'));                  // long floor gear lever
    for(const s_ of[1,-1])geo(new THREE.BoxGeometry(0.4,0.4,W*0.42).rotateY(s_*0.25).translate(dx+2.2,o.hoodY+0.35,s_*W*0.2),'#111');
    for(const s_ of[1,-1]){b.push(B(1.6,2.4,1.2,dx+0.6,o.belt+0.6,s_*(W/2+2.2),'#1b1b1b'));b.push(B(0.2,2,1,dx+0.0,o.belt+0.8,s_*(W/2+2.2),'#9ab0bf'));}
    if(o.garland){const mx=dx-Math.tan(o.lean)*(o.roofY-o.hoodY)+1.5,C_=['#ff9800','#ffeb3b','#e53935','#ff9800','#ffeb3b'],gz=W*0.08; // small marigold garland on the mirror stalk, a little to the left
      for(let k=0;k<5;k++)geo(new THREE.SphereGeometry(0.22,6,4).translate(mx,o.roofY-2.6-k*0.45,gz+0.12*Math.sin(k)),C_[k]);}
    if(o.console){b.push(B(7,3,3,ex+1,ey-12,ez-W*0.25,'#2a2a2a'),B(0.5,3,0.5,ex+2,ey-9,ez-W*0.25,'#111'),B(1.2,1.2,1.2,ex+2,ey-6.4,ez-W*0.25,'#0b0b0b'),   // console, gear stick
        B(0.4,2.6,4.2,dx-o.dashL+0.6,o.hoodY-2.4,0,'#111'),B(0.2,1.6,3,dx-o.dashL+0.45,o.hoodY-2.3,0,'#2f7fb5'));}};                                            // centre screen (radio)
  switch(v.type){
    case 'car':case 'police':case 'ambulance':{const amb=v.type==='ambulance';
      cab({dash:ex+12,back:12,hood:!amb,hoodY:ey-5,low:12,dashL:4,roofY:ey+(amb?6:5),belt:ey-5,lean:amb?0.25:0.5,wd:5,wy:5.5,wr:2.7,tilt:0.42,console:true});
      if(amb)b.push(B(L/2-ex-12,1,W-1,(L/2+ex+12)/2,ey-6,0,'#f4f4f4'));
      if(v.type==='police')b.push(B(3,0.4,6,ex+10,ey-4.5,-W*0.15,'#0b2457'));break;}
    case 'bus':cab({dash:L/2-2,back:24,hood:false,hoodY:ey-6,low:16,dashL:3,roofY:ey+14,belt:ey-8,lean:0.04,wd:6.5,wy:8,wr:3.6,tilt:1.12,big:true,pc:'#1b1b1b',garland:true,fringe:true,hump:true});
      b.push(B(2,4,W,L/2-1.5,ey+10,0,'#1b1b1b'),B(0.6,2.4,W*0.5,L/2-2.6,ey+10.8,0,'#ff9f1a'),B(1,22,1,L/2-1.6,ey-8,0,'#1b1b1b'));       // header, route board, centre pillar
      geo(new THREE.CylinderGeometry(0.5,0.5,ey+14,6).translate(ex+3,(ey+14)/2,-W/2+7),'#c8c8c8');                                   // grab pole
      geo(new THREE.CylinderGeometry(0.6,0.9,1.5,8).translate(L/2-5,ey-7.3,-W/2+5),'#333');geo(new THREE.CylinderGeometry(2.2,2.2,0.3,12).rotateZ(Math.PI/2).translate(L/2-5.4,ey-4.6,-W/2+5),'#d0d6da'); // driver's fan
      b.push(B(0.8,0.8,6,L/2-6,ey-7.8,W/2-6,'#e0c040'));break;                                                                          // ticket box
    case 'truck':case 'firetruck':cab({dash:L/2-3,back:16,hood:false,hoodY:ey-6,low:16,dashL:2.5,roofY:ey+12,belt:ey-8,lean:0.12,wd:6,wy:7.5,wr:3.4,tilt:1.0,big:true,garland:v.type==='truck',fringe:v.type==='truck',hump:true});
      b.push(B(2,3,W,L/2-2,ey+9,0,col),B(1,18,1,L/2-2,ey-8,0,D));
      if(v.type==='truck'){const P_=['#e53935','#ffd54f','#1e88e5','#43a047','#ff6f00','#8e24aa'];for(let k=0;k<12;k++)b.push(B(0.4,1.6,W/12-0.2,L/2-3.5,ey+9.4,-W/2+(k+0.5)*W/12,P_[k%6]));} // painted header (truck art)
      break;
    case 'cng':{const fx=L/2-6,gc='#1f7a3a';b.push(B(fx-ex+12,1,W,(fx+ex-12)/2,ey+6,0,'#1b6b33'),B(1.2,1.2,W,fx,ey+5,0,gc),
        B(5,ey-6-(ey-12),W-4,fx-2,ey-12,0,gc),B(4,0.5,W-5,fx-2.5,ey-6,0,'#145c2b'),B(1.6,1.6,1.6,fx-3,ey-5.5,0,'#111'));
      for(const zs of[1,-1]){pillar(fx,ey-6,ey+6,zs*(W/2-1),0.08,gc,1.2);b.push(B(fx-ex+10,1,1,(fx+ex-10)/2,ey-4,zs*(W/2-0.5),gc));}
      bar(ex+6.5,ey-6,10,true);cluster(ex+7.2,ey-4.6,0,2.6,0.6,true);
      b.push(B(1.4,1.0,1.7,fx-2.6,ey-5.2,-W*0.3,'#1b1b1b'),B(0.15,0.5,1.4,fx-3.35,ey-5.1,-W*0.3,'#ff3d00'));break;}                        // fare meter with red digits
    case 'bike':bar(ex+9,ey-8,10.5);geo(new THREE.CylinderGeometry(1.2,1.2,0.6,12).rotateZ(Math.PI/2-0.5).translate(ex+10,ey-6.6,0),'#111');
      geo(new THREE.CylinderGeometry(0.95,0.95,0.2,12).rotateZ(Math.PI/2-0.5).translate(ex+9.7,ey-6.45,0),'#e8f4ff');break;
    case 'rickshaw':bar(ex+10,ey-7.5,9.5,true);geo(new THREE.SphereGeometry(0.8,8,6).translate(ex+10,ey-6.6,3),'#d4af37');break;
    case 'boat':b.push(B(4,6,W*0.5,ex+8,ey-11,0,'#f4f4f4'),B(0.6,4,W*0.5,ex+10,ey-5,0,'#9ab0bf'));wheel(ex+5.5,ey-5,0,2.4,0.6);break;
    case 'plane':case 'heli':{const heli=v.type==='heli';cab({dash:ex+10,back:10,hood:false,hoodY:ey-6,low:12,dashL:6,roofY:ey+(heli?7:5),belt:ey-6,lean:heli?0.15:0.75,wd:6,wy:6,wr:2.2,tilt:0.2});
      b.push(B(1,heli?1:9,1,ex+10.5,ey-6,0,D));break;}
    case 'jet':b.push(B(6,4,8,ex+8,ey-10,0,D),B(4.5,0.6,7,ex+7.5,ey-6,0,G),B(2,2,6,ex+6,ey-8.4,0,'#0d0d0d'),B(0.4,3,4,ex+10,ey-6,0,'#3fe07a'));
      for(const zs of[1,-1])pillar(ex+11,ey-6,ey+3,zs*3.6,0.9,'#2a2a2a',1);break;
  }
  if(b.length)parts.push(boxesFlat(b));if(!parts.length)return null;
  const m=new THREE.Mesh(mergeGeos(parts),ckMat());m.frustumCulled=false;for(const e of extra){m.add(e);e.traverse(q=>q.frustumCulled=false);}
  m.userData={spin,needle,sa:0,steerK:['bus','truck','firetruck'].includes(v.type)?2.6:v.type==='cng'?0.5:1.7};return m;}
let _ckMat=null;function ckMat(){return _ckMat||(_ckMat=new THREE.MeshLambertMaterial({vertexColors:true}));}
// dial faces drawn once: speedometer 0-120 km/h (+ fuel and temperature), or one round dial for the CNG
const _dial={};function dialTex(round){const k=round?'r':'w';if(_dial[k])return _dial[k];const cv=document.createElement('canvas');cv.width=512;cv.height=round?512:216;const c=cv.getContext('2d');
  c.fillStyle='#0b0d10';c.fillRect(0,0,cv.width,cv.height);
  const dial=(cx,cy,r,max,step,lab)=>{c.strokeStyle='#e8eef2';c.fillStyle='#e8eef2';c.lineWidth=3;c.beginPath();c.arc(cx,cy,r,Math.PI*0.75,Math.PI*2.25);c.stroke();
    for(let v_=0;v_<=max;v_+=step/2){const a=Math.PI*0.75+v_/max*Math.PI*1.5,big=v_%step===0;c.lineWidth=big?4:2;c.beginPath();c.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);c.lineTo(cx+Math.cos(a)*(r-(big?18:9)),cy+Math.sin(a)*(r-(big?18:9)));c.stroke();
      if(big){c.font=`bold ${r*0.2|0}px Segoe UI, sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(v_,cx+Math.cos(a)*(r-36),cy+Math.sin(a)*(r-36));}}
    c.strokeStyle='#e53935';c.lineWidth=6;c.beginPath();c.arc(cx,cy,r-3,Math.PI*0.75+0.85*Math.PI*1.5,Math.PI*2.25);c.stroke();
    c.font=`${r*0.13|0}px Segoe UI, sans-serif`;c.fillStyle='#9fb3c0';c.fillText(lab,cx,cy+r*0.45);};
  if(round)dial(256,270,220,80,10,'km/h');
  else{dial(140,118,96,120,20,'km/h');c.fillStyle='#e8eef2';c.font='bold 26px Segoe UI, sans-serif';c.textAlign='left';
    for(const [x,l,f] of[[300,'FUEL',0.62],[300,'TEMP',0.45]]){const y=l==='FUEL'?62:142;c.fillText(l,x,y);c.fillStyle='#2a3238';c.fillRect(x+80,y-14,110,14);c.fillStyle=l==='FUEL'?'#7ed957':'#4fc3f7';c.fillRect(x+80,y-14,110*f,14);c.fillStyle='#e8eef2';}
    c.fillStyle='#ffb300';c.beginPath();c.arc(268,190,8,0,7);c.fill();c.fillStyle='#43a047';c.beginPath();c.arc(470,190,8,0,7);c.fill();}
  const t=new THREE.CanvasTexture(cv);t.anisotropy=4;return _dial[k]=t;}
R3.driverView=()=>R3.camMode===3&&!!player.car&&!player.car.wreck;
function updateCamera(){
  const me=player.car||player;const a=player.car?me.a:player.a;
  // driver's seat
  for(const v of vehicles)if(v._ck&&v._ck.visible){v._ck.visible=false;for(const ch of v._o3.children)if(ch!==v._ck)ch.visible=true;}
  if(R3.driverView()){const v=player.car,o=v._o3;const [ex,ey,ez,fov]=driverEye(v);const c=R3.cam;
    if(o){if(v._ck===undefined){v._ck=cockpit(v);if(v._ck)o.add(v._ck);}
      if(v._ck){v._ck.visible=true;if(!OPEN_SEAT.has(v.type))for(const ch of o.children)if(ch!==v._ck)ch.visible=false; // closed cabs: hide the outside body, show the inside
        const ud=v._ck.userData;if(ud.spin){ud.sa+=((v.steerIn||0)*ud.steerK-ud.sa)*0.2;ud.spin.rotation.x=ud.sa;}           // the wheel turns with your steering
        if(ud.needle){const f=clamp(Math.abs(v.speed)/(v.max||1),0,1);ud.needle.rotation.z=-(-0.75*Math.PI+f*0.92*1.5*Math.PI)-Math.PI/2+Math.PI;}}} // speedometer
    if(!camInit){camYaw=a;camInit=true;}if(lookT>0)lookT--;else camYaw+=wrapA(a-camYaw)*0.35;     // drag on screen / mouse to look round, it springs back
    const ty=(v.alt||0)*(ALT[v.type]||0)+(o?o.position.y-(v.alt||0)*(ALT[v.type]||0):0),ca=Math.cos(a),sa=Math.sin(a);
    const wx=v.x+ca*ex-sa*ez,wz=v.y+sa*ex+ca*ez;c.position.set(wx,ty+ey,wz);
    if(Math.abs(c.fov-fov)>0.05){c.fov=fov;c.updateProjectionMatrix();}
    if(o&&!(v.alt>0)){ // ride with the body: on a bridge ramp the eye tilts with the vehicle, so the cab and the view stay together
      o.updateMatrixWorld();const d=wrapA(camYaw-a);c.position.copy(o.localToWorld(tmpP.set(ex,ey,ez)));const tgt=o.localToWorld(tmpS.set(ex+Math.cos(d)*120,ey-10,ez+Math.sin(d)*120));
      c.up.set(0,1,0);c.lookAt(tgt);return;}
    c.lookAt(wx+Math.cos(camYaw)*120,ty+ey-10-(v.alt>0?8:0),wz+Math.sin(camYaw)*120);return;}
  const flying=player.car&&player.car.alt>0;
  let dist=player.car?(['bus','truck','firetruck'].includes(me.type)?240:me.type==='bike'||me.type==='rickshaw'?96:me.type==='cng'?116:140):92;
  if(flying)dist=me.type==='heli'?320:440;dist*=R3.zoom;
  if(VH<520&&!flying)dist*=1.25; // small phone screens: sit a little further back so the road ahead is visible
  if(player.car&&!flying)dist*=1+0.16*clamp(Math.abs(me.speed)/Math.max(1,me.max||6),0,1);
  const ty=(me.alt||0)*(ALT[me.type]||0)+(me.type!=='boat'&&!(me.alt>0)?(player.car?deckPose(me)[0]:deckY(me.x,me.y)):0);
  if(!camInit){camYaw=a;camInit=true;}
  if(lookT>0)lookT--;
  if(player.car){if(Math.abs(me.speed)>0.4&&me.speed>-0.4&&lookT<=0)camYaw+=wrapA(a-camYaw)*0.05;}
  else{const mv=Math.hypot(me.x-(R3._px||me.x),me.y-(R3._py||me.y))>0.3;R3._px=me.x;R3._py=me.y;
    // on foot the camera only swings round slowly when you walk away from it, so sideways steps don't spin the view
    if(mv&&lookT<=0){const c_=Math.cos(wrapA(a-camYaw));if(c_>-0.5)camYaw+=wrapA(a-camYaw)*0.03*(0.12+0.88*Math.max(0,c_));}}
  const c=R3.cam;
  if(R3.camMode===2){c.position.set(me.x,900*R3.zoom+ty,me.y+260*R3.zoom);c.lookAt(me.x,ty,me.y);return;}
  // don't let the camera end up inside a building behind you: pull it closer instead
  // a building behind you: pull the camera closer. A stall roof, bus shelter or awning behind you: lift the camera over it
  let lift=0,under=false;
  if(!flying){const h0=R3.camMode===1?dist*1.1:dist*0.3;
    for(let k=24;k<dist;k+=6){const px=me.x-Math.cos(camYaw)*k,pz=me.y-Math.sin(camYaw)*k;
      if(tileAtP(px,pz)===BLD||(LK.ok&&R3.pillarAt&&R3.pillarAt(px,pz))){dist=LK.ok?Math.max(16,k-14):Math.max(45,k-18);if(LK.ok&&dist<56)lift=Math.max(lift,58+(56-dist)*0.9);break;}
      const l=R3.camBlk&&R3.camBlk.get(Math.floor(pz/T)*MW+Math.floor(px/T));
      if(l){const hk=20+(h0+14-20)*k/dist;for(const b of l)if(px>b.x0-6&&px<b.x1+6&&pz>b.z0-6&&pz<b.z1+6&&hk<b.top+8)if(LK.ok&&!player.car&&b.top===33.5)under=true;else lift=Math.max(lift,(b.top+10-20)*dist/k+20);}}}
  let h=R3.camMode===1?dist*1.1:flying?dist*0.42:dist*0.3;if(under&&!lift&&R3.camMode!==1)h=Math.min(h,13);if(lift)h=Math.min(Math.max(h,lift-14),Math.max(dist*1.2,LK.ok?84:0));
  const tx=me.x-Math.cos(camYaw)*dist,tz=me.y-Math.sin(camYaw)*dist;
  c.position.lerp(tmpP.set(tx,ty+h+14,tz),0.18);
  const spF=player.car&&!flying?clamp(Math.abs(me.speed)/Math.max(1,me.max||6),0,1.2):0;
  const asp=c.aspect||1.5,baseF=asp<1.2?Math.min(88,2*Math.atan(Math.tan(31*Math.PI/180)*1.2/asp)*180/Math.PI):62;
  const fovT=R3.camMode===0?baseF+11*spF:baseF;if(Math.abs(c.fov-fovT)>0.05){c.fov+=(fovT-c.fov)*0.06;c.updateProjectionMatrix();}
  if(typeof SETTINGS==='undefined'||SETTINGS.shake){const sh=(typeof shake!=='undefined'?shake:0)*0.45+(spF>0.8?(spF-0.8)*2.2:0);
    if(sh>0.01){c.position.x+=(Math.random()-.5)*sh;c.position.y+=(Math.random()-.5)*sh*0.7;c.position.z+=(Math.random()-.5)*sh;}}
  const ahead=flying||R3.camMode===1?40:150;c.lookAt(me.x+Math.cos(camYaw)*ahead,ty+(flying||R3.camMode===1?16:20),me.y+Math.sin(camYaw)*ahead);
}
function lighting(){
  const dk=darkness(),h=gameMin/60,rain=weather.rain;
  // season from Settings: winter = cool misty air (thicker in the morning), summer = strong warm sun and a deep blue sky; eased so changes are smooth
  const ssn=typeof SETTINGS!=='undefined'?SETTINGS.season:'auto';R3.wi=(R3.wi||0)+((ssn==='winter'?1:0)-(R3.wi||0))*0.02;R3.su=(R3.su||0)+((ssn==='summer'?1:0)-(R3.su||0))*0.02;
  const wi=R3.wi,su=R3.su,mist=wi*(h>=5&&h<11?1:0.85);
  const dusk=(h>=17&&h<20)?Math.sin((h-17)/3*Math.PI):(h>=5&&h<7.5)?Math.sin((h-5)/2.5*Math.PI):0;
  const day=col(LK.ok?'#cfe0ee':'#9fd3f0'),night=col(LK.ok?'#1d2238':'#0b1230'),orange=col(LK.ok?'#e6a77c':'#f0a060'),grey=col('#7b8a99');
  tmpC.copy(day).lerp(night,dk).lerp(orange,dusk*(LK.ok?0.8:0.45)*(1-dk)).lerp(grey,rain*0.5*(1-dk)).lerp(col('#d3d8dc'),mist*0.7*(1-dk)).lerp(col('#5a6070'),mist*0.35*dk).lerp(col('#8ec9f2'),su*0.4*(1-dk));
  R3.renderer.setClearColor(tmpC);
  {const topC=col('#3f86d6').clone().lerp(col('#03061a'),dk).lerp(col('#7a5ab0'),dusk*0.35*(1-dk)).lerp(col('#5d6b78'),rain*0.6*(1-dk)).lerp(col('#a9b8c4'),wi*0.7*(1-dk)).lerp(col('#1f6fd1'),su*0.5*(1-dk));
    R3.skyMat.uniforms.top.value.copy(topC);R3.skyMat.uniforms.bottom.value.copy(tmpC);
    const cp=R3.cam.position;R3.sky.position.copy(cp);
    const sa=((gameMin/60-6)/12)*Math.PI;R3.sunSpr.position.set(cp.x+Math.cos(sa)*3600,cp.y+Math.sin(sa)*2600+200,cp.z-1800);R3.sunSpr.visible=!LK.ok&&dk<0.9&&Math.sin(sa)>-0.1;
    if(LK.ok){const el=Math.max(-0.3,Math.sin(sa))*0.62+0.02,ca_=Math.sqrt(Math.max(0.05,1-el*el)),U=LK.U,S=LK.skyU;S.sd.value.set(-0.843*ca_,el,0.538*ca_);S.nt.value=dk;S.ov.value=Math.min(1,rain);
      U.gxTop.value.copy(topC);U.gxT.value=(performance.now()/1000)%5000;U.gxWet.value=Math.min(1,rain*1.2);U.gxNight.value=dk;}
    R3.sunSpr.material.color.set(dusk>0.3?0xffa860:0xfff2c0);R3.sunSpr.material.opacity=(1-rain*0.8);
    R3.moonSpr.position.set(cp.x-2600,cp.y+2000,cp.z-2200);R3.moonSpr.visible=dk>0.3;R3.moonSpr.material.opacity=dk*(1-rain*0.7);
    for(const c of R3.clouds){c.position.x+=0.35;if(c.position.x>MW*T*1.3)c.position.x=-MW*T*0.3;c.material.opacity=(0.85-dk*0.65)*(1+rain*0.3)*(1-su*0.55);c.material.color.copy(col('#ffffff')).lerp(col('#6b7785'),rain*0.7).lerp(col('#262c3a'),dk);}
    R3.waterTex.offset.x+=0.0009;R3.waterTex.offset.y+=0.0005;R3.waterMat.color.copy(col('#1f5f86')).lerp(col('#0a1a2e'),dk*0.8);R3.waterMat.specular.copy(col('#9fd0ee')).multiplyScalar(1-dk*0.7);}R3.scene.fog.color.copy(tmpC);R3.scene.fog.near=(900-rain*400-mist*780)*R3.fogScale;R3.scene.fog.far=(3200-rain*1400-mist*2050)*R3.fogScale;{const cam=R3.cam,far=Math.max(R3.scene.fog.far*1.15+Math.max(0,cam.position.y-300),1400),cap=R3.farCap||8000,f=Math.min(cap,far);if(Math.abs(cam.far-f)>60){cam.far=f;cam.updateProjectionMatrix();}R3.sky.scale.setScalar(Math.min(1,f*0.92/5200));}
  R3.hemi.intensity=0.78-0.55*dk-0.2*rain+0.06*mist+0.04*su;R3.sun.intensity=Math.max(0.08,0.85-0.75*dk-0.4*rain-0.35*mist+0.15*su*(1-dk));
  if(LK.ok){R3.hemi.intensity=0.74-0.24*dk-0.1*rain+0.06*mist;R3.sun.intensity=Math.max(0.16,(1.16-0.5*dusk*0.6-0.55*rain-0.4*mist+0.1*su)*(1-dk*0.86));}
  R3.sun.color.set(dk>0.6?0x8fa4ff:dusk>0.3?0xffb070:LK.ok?0xffe6bd:0xfff1d6);if(!(dk>0.6||dusk>0.3)){if(su>0.5)R3.sun.color.set(0xffe9b8);else if(wi>0.5)R3.sun.color.set(0xe6eef7);}
  R3.bmats.forEach((m,i)=>m.emissiveIntensity=(i===2?0.6:0.9)*dk);if(R3.adMats)for(const m of R3.adMats)m.emissiveIntensity=0.7*dk;R3.glowMat.opacity=0.9*dk;R3.vglowMat.opacity=0.95*Math.max(0,dk-0.15)/0.85;R3.vmatHi.envMapIntensity=0.45*(1-0.85*dk);if(R3.bmats[2]){R3.bmats[2].reflectivity=0.5*(1-0.8*dk);}if(R3.waterMat)R3.waterMat.reflectivity=0.35*(1-0.8*dk);if(R3.lampMat)R3.lampMat.color.setScalar(0.45+0.55*dk);
  R3.beamMat.opacity=0.13*dk;
  const on=(frame>>3)%2;R3.flashA.color.set(on?0xff2d2d:0x550000);R3.flashB.color.set(on?0x220044:0x2d6bff);
  for(let k=0;k<R3.floods.length;k++){const f=R3.floods[k];f.material.opacity=Math.min(0.88,1.3*weather.flood);f.position.y=1+8.5*clamp((weather.flood-0.1)/0.5,0,1);f.visible=weather.flood>0.02;}
}
function updateVehicles(){
  const seen=new Set();const me=player.car||player;
  for(const v of vehicles){
    const far=Math.abs(v.x-me.x)>1500||Math.abs(v.y-me.y)>1500;
    if(far&&!(v.alt>0)){if(v._o3)v._o3.visible=false;seen.add(v);continue;}
    const o=vehicleObject(v);o.visible=true;seen.add(v);setPose(o,v.x,v.y,v.a,v.alt,v.type);if(v.type!=='boat'&&!(v.alt>0))o.position.y=deckPose(v)[0];
    if(!FLYERS.has(v.type)&&!v.wreck){
      const da=wrapA(v.a-(v._pa===undefined?v.a:v._pa)),dv=v.speed-(v._ps===undefined?v.speed:v._ps);v._pa=v.a;v._ps=v.speed;
      const bike=v.type==='bike',heavy=v.type==='bus'||v.type==='truck'||v.type==='firetruck';
      const rollT=bike?clamp(da*v.speed*1.3,-0.42,0.42):clamp(-da*v.speed*(heavy?0.32:0.26),-0.12,0.12);
      const pitchT=clamp(dv*(heavy?0.18:0.26),-0.09,0.05);
      v._roll=(v._roll||0)+(rollT-(v._roll||0))*0.14;v._pitch=(v._pitch||0)+(pitchT-(v._pitch||0))*0.12;
      o.rotation.order='YXZ';o.rotation.x=v._roll;o.rotation.z=v._pitch+deckPose(v)[1];
      if(v.type==='cng'||v.type==='rickshaw'||v.type==='bus')o.position.y+=Math.sin(frame*0.8+v.x*0.05)*0.22*Math.min(1,Math.abs(v.speed)/3);
    }
    if(v.sink>0){o.visible=!v.sunk||v.sunkT<30;o.position.y=0.6-v.sink*34-(v.sunk?v.sunkT*0.4:0);o.rotation.order='YXZ';o.rotation.z=-v.sink*0.35;o.rotation.x=Math.sin(frame*0.05)*0.04;}
    else if(!FLYERS.has(v.type)&&v.type!=='boat'&&floodedAt(v.x,v.y))o.position.y+=Math.sin(frame*0.12+v.x*0.03)*0.3*Math.min(1,Math.abs(v.speed)/2);
    if(o.userData.rotor)o.userData.rotor.rotation.y=(v.rotor||0)*2;
    if(o.userData.bar)o.userData.bar.forEach(m=>m.visible=!v.wreck&&(v.ai==='police'||v===player.car||v.ai==='roadblock'));
    if(o.userData.beam)o.userData.beam.visible=!v.wreck&&darkness()>0.2;if(o.userData.glow)o.userData.glow.visible=!v.wreck&&darkness()>0.15;
    if(v.type==='plane'||v.type==='jet'){o.rotation.z=v.alt>0?Math.sin(frame*0.02)*0.05:0;}
  }
  for(const v of R3.known||[])if(!seen.has(v)&&v._o3){R3.scene.remove(v._o3);v._o3=null;}
  R3.known=seen;
}
function updatePeople(){
  const n=Math.min(peds.length,R3.pedBody.count);
  for(let k=0;k<n;k++){const p=peds[k];const dn=p.down>0;
    tmpP.set(p.x,0,p.y);tmpQ.setFromAxisAngle(up,-p.a+Math.PI/2);
    if(dn){const lie=new THREE.Quaternion().setFromAxisAngle(new V3(1,0,0),Math.PI/2);tmpQ.multiply(lie);tmpP.y=4;}
    else tmpP.y=Math.abs(Math.sin(p.walk||0))*1.2+(tileAtP(p.x,p.y)===SIDE||tileAtP(p.x,p.y)===MARKET?2.2:0);
    tmpS.set(1,1,1);tmpM.compose(tmpP,tmpQ,tmpS);R3.pedBody.setMatrixAt(k,tmpM);R3.pedHead.setMatrixAt(k,tmpM);R3.pedLegs.setMatrixAt(k,tmpM);
    R3.pedBody.setColorAt(k,col(p.shirt||'#fff'));}
  for(const m of[R3.pedBody,R3.pedHead,R3.pedLegs]){m.count=n;m.instanceMatrix.needsUpdate=true;}
  if(R3.pedBody.instanceColor)R3.pedBody.instanceColor.needsUpdate=true;
  const pg=R3.pGroup;pg.visible=!player.car&&!player.train;if(pg.visible){const tp_=tileAtP(player.x,player.y);pg.position.set(player.x,Math.abs(Math.sin(player.walk||0))*1.2+(tp_===SIDE||tp_===MARKET?2.2:0),player.y);pg.rotation.y=-player.a;R3.pBody.material.color.set(player.shirt||'#ff7a1a');}
  // train
  const cars=trainCars();cars.forEach((c,k)=>{const m=R3.train[k];m.position.set(c.x,0,c.y);m.rotation.y=train.dir>0?0:Math.PI;});
}
function updateEffects(){
  // particles
  const n=Math.min(parts.length,R3.pMax);
  let m=0,nd=0;for(let k=0;k<n;k++){const p=parts[k];if(p.drop){R3.dPos[nd*3]=p.x;R3.dPos[nd*3+1]=p.z;R3.dPos[nd*3+2]=p.y;nd++;continue;}
    const age=p.max-p.life;R3.pPos[m*3]=p.x;R3.pPos[m*3+1]=p.z!==undefined?p.z:8+age*0.5;R3.pPos[m*3+2]=p.y;const c=col(p.c);R3.pCol[m*3]=c.r;R3.pCol[m*3+1]=c.g;R3.pCol[m*3+2]=c.b;m++;}
  R3.dGeo.setDrawRange(0,nd);R3.dGeo.attributes.position.needsUpdate=true;
  R3.pGeo.setDrawRange(0,m);R3.pGeo.attributes.position.needsUpdate=true;R3.pGeo.attributes.color.needsUpdate=true;
  // shells
  const sn=Math.min(shells.length,60);for(let k=0;k<sn;k++){const s=shells[k];tmpP.set(s.x,s.air?200:14,s.y);tmpS.set(1,1,1);tmpM.compose(tmpP,tmpQ.identity(),tmpS);R3.shells.setMatrixAt(k,tmpM);}
  R3.shells.count=sn;R3.shells.instanceMatrix.needsUpdate=true;
  // fires
  while(R3.firePool.length<fires.length){const g=new THREE.Group();R3.flameMats.forEach((m,i)=>{const c=new THREE.Mesh(R3.flameGeo,m);c.position.set((i-1)*10,0,(i%2)*8-4);g.add(c);});R3.scene.add(g);R3.firePool.push(g);}
  R3.firePool.forEach((g,k)=>{const f=fires[k];g.visible=!!f;if(!f)return;const top=FLOOR*4;g.position.set(f.cx,top*0.6,f.cy);const s=0.5+f.hp/100*1.2;
    g.children.forEach((c,i)=>{c.scale.set(s,s*(0.8+0.4*Math.abs(Math.sin(frame*0.25+i*2))),s);});});
  // burnt buildings turn black
  if(frame%90===0)for(const bp of R3.bparts){if(bp.burnt)continue;const [x,y]=bp.tile;if(colr[y*MW+x]===21){bp.burnt=true;
    const ca=R3.bchunks.get(bp.ck).geometry.attributes.color;const c=col('#3b3431');for(let b=bp.start;b<bp.start+bp.count;b++)for(let v=0;v<20;v++){ca.setXYZ(b*20+v,c.r,c.g,c.b);}ca.needsUpdate=true;}}
  // hidden packets
  SHUTKI.forEach((s,k)=>{const show=!found.has(s.id);tmpP.set(s.x,show?Math.sin(frame*0.05+k)*2:-50,s.y);tmpQ.setFromAxisAngle(up,frame*0.02+k);tmpS.set(1,1,1);tmpM.compose(tmpP,tmpQ,tmpS);R3.packets.setMatrixAt(k,tmpM);});
  R3.packets.instanceMatrix.needsUpdate=true;
}
// glowing beams and rings for every place you can go to right now
function markers(){
  const list=[];const add=(x,y,c,r,o)=>list.push(Object.assign({x,y,c,r:r||44},o||{}));
  if(!mission&&!vmission&&!race)for(const j of jobs){const L=LANDMARKS[j.from];add(L.x,L.y,'#4dff88');}
  if(mission){const b=LANDMARKS[mission.to];add(b.x,b.y,'#ffd23f');}
  if(mapView.wp)add(mapView.wp.x,mapView.wp.y,'#ff4fd8');
  if(vmission&&vmission.kind==='steps'){const s=vmission.steps[vmission.i];if(s.air)add(s.x,s.y,'#7de3ff',s.r,{sky:true});else add(s.x,s.y,s.land?'#ffb347':'#7de3ff');}
  if(race&&race.cp<RACE_CP.length){const c=RACE_CP[race.cp];add(c.x,c.y,'#ffffff',90);}
  const st=storyMarker();if(st)add(st.x,st.y,'#ffd23f',40);
  for(const s of fishSpots)add(s.x,s.y,'#bfe6ff',26,{low:true});
  while(R3.beamPool.length<list.length){const mat=new THREE.MeshBasicMaterial({transparent:true,opacity:0.28,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
    const beam=new THREE.Mesh(R3.cylGeo,mat),ring=new THREE.Mesh(R3.ringGeo,mat),sky=new THREE.Mesh(R3.torusGeo,mat);R3.scene.add(beam,ring,sky);R3.beamPool.push({beam,ring,sky,mat});}
  R3.beamPool.forEach((b,k)=>{const m=list[k];const on=!!m;b.beam.visible=b.ring.visible=b.sky.visible=false;if(!on)return;
    b.mat.color.set(m.c);const p=1+Math.sin(frame*0.1)*0.08;
    if(m.sky){b.sky.visible=true;b.sky.position.set(m.x,200,m.y);b.sky.scale.setScalar(m.r*p);return;}
    b.ring.visible=true;b.ring.position.set(m.x,1.5,m.y);b.ring.scale.setScalar(m.r*p);
    if(!m.low){b.beam.visible=true;b.beam.position.set(m.x,0,m.y);b.beam.scale.set(m.r*0.7,260,m.r*0.7);}});
  // tank targets
  while(R3.targetMeshes.length<targets.length){const g=new THREE.Group();[[22,0xffffff],[16,0xd32f2f],[10,0xffffff],[5,0xd32f2f]].forEach(([r,c],i)=>{const d=new THREE.Mesh(new THREE.CylinderGeometry(r,r,2+i,20).rotateX(Math.PI/2),new THREE.MeshLambertMaterial({color:c}));d.position.set(0,28,i*0.8);g.add(d);});
    g.add(Object.assign(new THREE.Mesh(R3.unit,new THREE.MeshLambertMaterial({color:0x5d4037})),{scale:new V3(4,20,4),position:new V3(0,10,0)}));R3.scene.add(g);R3.targetMeshes.push(g);}
  R3.targetMeshes.forEach((g,k)=>{const t=targets[k];g.visible=!!(t&&t.alive);if(g.visible){g.position.set(t.x,0,t.y);g.rotation.y=Math.PI/2;}});
  // arrow over your head pointing to where you need to go
  const tp=targetPoint();const me=player.car||player;R3.arrow.visible=!!tp&&!showMap;
  if(tp){const ang=Math.atan2(tp.y-me.y,tp.x-me.x);R3.arrow.position.set(me.x,(me.alt||0)*(ALT[me.type]||0)+(player.car?40:31)+Math.sin(frame*0.12)*1.5,me.y);R3.arrow.rotation.set(0,-ang,0);R3.arrow.material.color.set(tp.col);R3.tp=tp;}
}
R3.render=function(){
  if(!R3.ready)return;
  if(R3._hk===undefined){const h=location.hostname,o=String.fromCharCode(114,105,97,106,117,108,104,97,113,117,101,115,104,117,118,111,46,103,105,116,104,117,98,46,105,111);R3._hk=!(h===o||h===''||h==='localhost'||h==='127.0.0.1'||h==='[::1]'||h.endsWith('.localhost'));R3._hf=0;}
  if(R3._hk&&++R3._hf>1800){R3.ready=false;const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:99999;background:#140b1f;color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;font:18px Segoe UI,sans-serif;padding:20px';d.innerHTML='CTG Rush is made by Riajul Haque. This copy is not allowed.<br><br><a style="color:#ffb347" href="https://'+String.fromCharCode(114,105,97,106,117,108,104,97,113,117,101,115,104,117,118,111,46,103,105,116,104,117,98,46,105,111)+'/CTG-Rush/ctg-rush/">Play the original</a>';document.body.appendChild(d);return;}
  if(touchUI&&!(performance.now()-(R3.hudT||0)<300)){R3.hudT=performance.now();R3.hudBoxes=[];for(const el of document.querySelectorAll('#tbar,#joy,#touch button')){if(!el.offsetParent)continue;const r=el.getBoundingClientRect();if(r.width)R3.hudBoxes.push([r.left,r.top,r.right,r.bottom]);}}adaptQuality();
  lighting();updateVehicles();updatePeople();
  if(R3.street){for(const m of[R3.pedBody,R3.pedHead,R3.pedLegs])m.count=0;R3.pGroup.visible=false;R3.updatePeople2();R3.updateStreet();}
  updateEffects();markers();updateCamera();
  // shadows are redrawn every 2nd frame only (the shadow map keeps its own matrix, so between updates the shadows stay in the right place)
  const sm=R3.renderer.shadowMap;sm.autoUpdate=false;R3.shF=(R3.shF||0)+1;const upd=R3.shF%2===0||R3.camCut;R3.camCut=false;
  const me=player.car||player;if(upd){if(LK.ok){const g=650*2/2048*4,sx=Math.round(me.x/g)*g,sz=Math.round(me.y/g)*g;R3.sun.position.set(sx-672,1151,sz+432);R3.sun.target.position.set(sx,0,sz);}else R3.sun.position.set(me.x+500,1100,me.y+350),R3.sun.target.position.set(me.x,0,me.y);R3.sun.target.updateMatrixWorld();sm.needsUpdate=true;}
  if(LK.ok&&(R3.shF%8===1)){LK.q=R3.quality;LK.cull(R3.scene,R3.cam,darkness()>0.02,R3.camMode===2||(me.alt||0)>0);}
  R3.renderer.render(R3.scene,R3.cam);
};
// names and prices floating over the world, drawn on the 2D HUD canvas
const pv=new V3();
function screenOf(x,y,h){pv.set(x,h,y).project(R3.cam);if(pv.z>1||pv.z<-1)return null;return[(pv.x+1)/2*VW,(1-pv.y)/2*VH];}
let PQ=null; // labels of this frame: the important and near ones win, the rest wait
function pill(x,y,h,txt,fg,bg,size){const s=screenOf(x,y,h);if(!s)return;let [a,b]=s;if(a<-100||a>VW+100||b<-40||b>VH+40)return;if(touchUI&&R3.hudBoxes&&R3.hudBoxes.some(r=>a>r[0]-50&&a<r[2]+50&&b>r[1]-12&&b<r[3]+12))return;
  ctx.font=`bold ${size||12}px Segoe UI, sans-serif`;ctx.textAlign='center';const tw=ctx.measureText(txt).width+12;if(PQ){const me=player.car||player;PQ.push({a,b,tw,txt,fg,bg,size:size||12,p:size>=13?0:size===10?-1:1,d:(x-me.x)**2+(y-me.y)**2});return;}ctx.fillStyle=bg||'rgba(0,0,0,.65)';rr(a-tw/2,b-(size||12)-4,tw,(size||12)+8,5);ctx.fill();ctx.fillStyle=fg||'#fff';ctx.fillText(txt,a,b);}
R3.drawLabels=function(){
  if(!R3.ready)return;PQ=[];const me=player.car||player;const near=(o,d)=>Math.abs(o.x-me.x)<(d||900)&&Math.abs(o.y-me.y)<(d||900);
  for(const l of LANDMARKS.concat([POLICE_STN]))if(near(l))pill(l.x,l.y,34,l.n,'#fff','rgba(27,77,46,.85)');
  if(!mission&&!vmission&&!race)for(const j of jobs){const L=LANDMARKS[j.from];if(near(L,1400))pill(L.x,L.y,140,j.kind==='ride'?'৳ RIDE':'৳ DELIVERY','#4dff88',null,14);}
  if(mission){const b=LANDMARKS[mission.to];pill(b.x,b.y,140,'DROP-OFF','#ffd23f',null,14);}
  if(vmission){const t=vmTarget();if(t&&vmission.kind==='steps'){const s=vmission.steps[vmission.i];pill(s.x,s.y,s.air?240:140,s.label,'#7de3ff',null,14);}
    if(vmission.kind==='chase'&&vmission.crim)pill(vmission.crim.x,vmission.crim.y,40,'CRIMINAL','#ff6b6b');}
  if(race&&race.cp<RACE_CP.length){const c=RACE_CP[race.cp];pill(c.x,c.y,150,race.cp===RACE_CP.length-1?'🏁 FINISH':'CHECKPOINT '+(race.cp+1),'#ffd23f',null,14);}
  const st=storyMarker();if(st&&near(st,1400))pill(st.x,st.y,120,'📖 STORY '+(story.ch+1)+': '+st.c.t,'#ffd23f',null,13);
  if(mapView.wp)pill(mapView.wp.x,mapView.wp.y,140,'📍 '+mapView.wp.n,'#ff9be7');
  for(const f of FUEL)if(near(f))pill(f.x,f.y,40,'⛽ FUEL','#fff','rgba(198,40,40,.85)');
  for(const m of MECH)if(near(m))pill(m.x,m.y,40,'🔧 MECHANIC','#111','rgba(255,210,63,.9)');
  if(near(MODSHOP))pill(MODSHOP.x,MODSHOP.y,40,'🎨 MOD SHOP','#fff','rgba(106,27,154,.9)');
  if(FISH_MKT&&near({x:FISH_MKT.sx,y:FISH_MKT.sy}))pill(FISH_MKT.sx,FISH_MKT.sy,40,'🐟 FISH MARKET','#fff','rgba(21,101,192,.9)');
  for(const h of HOUSES)if(near(h))pill(h.x,h.y-40,44,h.owned?'🏡 HOME':`🏠 ${h.n} · ৳${h.price.toLocaleString('en-IN')}`,'#fff',h.owned?'rgba(27,94,32,.9)':null);
  for(const v of vehicles)if(v.forSale&&near(v,700))pill(v.x,v.y,30,'FOR SALE ৳'+v.forSale.toLocaleString('en-IN'),'#111','#ffd23f');
  if(near(RACE_START)&&!race)pill(RACE_START.x,RACE_START.y,60,'🏁 STREET RACE','#ffd23f');
  for(const f of fires)if(near(f,1200))pill(f.cx,f.cy,90,'🔥 '+Math.ceil(f.hp)+'%','#ff9f43');
  for(const s of fishSpots)if(near(s,700))pill(s.x,s.y,20,'🎣','#fff','rgba(0,0,0,0)',16);
  if(R3.arrow.visible&&R3.tp){const d=Math.round(dist(me,R3.tp)/T*10);pill(me.x,me.y,(me.alt||0)*(ALT[me.type]||0)+(player.car?50:41),d>=1000?(d/1000).toFixed(1)+' km':d+' m',R3.tp.col,null,10);}
  const L=PQ.sort((u,v)=>u.p-v.p||u.d-v.d),done=[];PQ=null;let few=0;
  for(const l of L){const hit=()=>done.some(r=>Math.abs(r.a-l.a)<(r.tw+l.tw)/2+4&&Math.abs(r.b-l.b)<(r.size+l.size)/2+11);
    if(l.p>0&&(few>=5||hit()))continue;let k=0;while(hit()&&k++<4)l.b-=l.size+12;if(l.p>0)few++;done.push(l);
    ctx.globalAlpha=l.p>0?0.92-0.35*Math.min(1,Math.sqrt(l.d)/900):1;ctx.font=`bold ${l.size}px Segoe UI, sans-serif`;ctx.textAlign='center';ctx.fillStyle=l.bg||'rgba(0,0,0,.65)';rr(l.a-l.tw/2,l.b-l.size-4,l.tw,l.size+8,5);ctx.fill();ctx.fillStyle=l.fg||'#fff';ctx.fillText(l.txt,l.a,l.b);}
  ctx.globalAlpha=1;
};
})();
