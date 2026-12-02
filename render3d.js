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
    const P=[a,b,c,d];for(const p of P){pos.push(p[0],p[1],p[2]);nor.push(nx,ny,nz);cols.push(color.r,color.g,color.b);}
    if(withUV)for(const u of uvq)uvs.push(u[0],u[1]);
    // pick the winding that faces outward
    const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];
    if(cx*nx+cy*ny+cz*nz>=0)idx.push(n,n+1,n+2,n,n+2,n+3);else idx.push(n,n+2,n+1,n,n+3,n+2);n+=4;
  };
  const ROOFUV=[[0.01,0.5],[0.01,0.5],[0.01,0.5],[0.01,0.5]];
  for(const b of boxes){
    const {x0,x1,y0,y1,z0,z1}=b;const c=col(b.c),rc=b.roof?col(b.roof):c;
    const sx=v=>v/96,sy=v=>v/52;
    const side=(len)=>[[0,sy(y0)],[sx(len),sy(y0)],[sx(len),sy(y1)],[0,sy(y1)]];
    face([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],1,0,0,c,b.uv?side(z1-z0):ROOFUV);
    face([x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],-1,0,0,c,b.uv?side(z1-z0):ROOFUV);
    face([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],0,0,1,c,b.uv?side(x1-x0):ROOFUV);
    face([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],0,0,-1,c,b.uv?side(x1-x0):ROOFUV);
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
function windowTextures(){
  const mk=lit=>{const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d');
    g.fillStyle=lit?'#000':'#fff';g.fillRect(0,0,128,128);
    for(let fx=0;fx<4;fx++)for(let fy=0;fy<4;fy++){const on=lit?((fx*7+fy*3+fx*fy)%5<2):true;
      g.fillStyle=lit?(on?'#ffd27a':'#000'):'#6f8290';g.fillRect(fx*32+9,fy*32+7,14,16);if(!lit){g.fillStyle='rgba(255,255,255,.35)';g.fillRect(fx*32+9,fy*32+7,14,3);}}
    const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;return t;};
  return[mk(false),mk(true)];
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
  const s=0.75,W=MW*T*s,H=MH*T*s; // 36 px per tile
  const oldW=cvs.width,oldH=cvs.height,oc={x:cam.x,y:cam.y,z:cam.z},ovw=VW,ovh=VH;
  cvs.width=W;cvs.height=H;ctx.setTransform(s,0,0,s,0,0);
  VW=W;VH=H;cam.x=MW*T/2;cam.y=MH*T/2;cam.z=0.001; // makes every place count as "on screen" while baking
  const all=()=>true;
  drawTiles(0,0,MW-1,MH-1);
  try{drawPlaces(all,0,0,MW-1,MH-1);}catch(e){}
  const g=document.createElement('canvas');g.width=W;g.height=H;g.getContext('2d').drawImage(cvs,0,0);
  VW=ovw;VH=ovh;cam.x=oc.x;cam.y=oc.y;cam.z=oc.z;cvs.width=oldW;cvs.height=oldH;resize();
  const tex=new THREE.CanvasTexture(g);tex.anisotropy=Math.min(8,R3.renderer.capabilities.getMaxAnisotropy());
  return tex;
}

// ---------- city: buildings, trees, props, lamps ----------
const FLOOR=13;
function buildingHeight(pid,c,tiles){
  if(pid===P_HOSP)return FLOOR*5;if(pid===P_TERM)return FLOOR*2;if(pid===P_TOWER)return FLOOR*7;if(pid===P_STAD)return 20;
  if(pid===P_CIRCUIT)return FLOOR*2;if(pid===P_MAZAR)return FLOOR*2;if(pid===P_CAMPUS)return FLOOR*3;if(pid===P_BARRACK)return FLOOR*1.5;
  if(pid===P_HANGAR)return FLOOR*2.5;if(pid===P_FIRE)return FLOOR*2;if(pid>=10000)return FLOOR*1.1;
  if(c===16||c===17)return FLOOR*(10+Math.floor(hash(pid,3,90)*8));
  return FLOOR*(2+Math.floor(hash(pid,4,91)*6));
}
function buildCity(scene){
  // group building tiles by building id
  const groups=new Map();
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const i=y*MW+x;if(map[i]!==BLD)continue;const id=part[i]||(20000+i);
    let g=groups.get(id);if(!g){g={id,x0:x,x1:x,y0:y,y1:y,n:0,c:colr[i],tiles:[]};groups.set(id,g);}
    g.x0=Math.min(g.x0,x);g.x1=Math.max(g.x1,x);g.y0=Math.min(g.y0,y);g.y1=Math.max(g.y1,y);g.n++;g.tiles.push([x,y]);}
  const boxes=[];R3.bparts=[];
  for(const g of groups.values()){
    const h=buildingHeight(g.id,g.c,g.n);const color=ROOF[g.c]||'#c9b79c';const roof=col(color).clone().multiplyScalar(1.12).getStyle();
    const rect=(g.x1-g.x0+1)*(g.y1-g.y0+1)===g.n;
    const start=boxes.length;
    if(rect){const x0=g.x0*T+3,x1=(g.x1+1)*T-3,z0=g.y0*T+3,z1=(g.y1+1)*T-3;
      boxes.push({x0,x1,z0,z1,y0:0,y1:h,c:color,roof,uv:true});
      const dark=col(color).clone().multiplyScalar(0.72).getStyle(),rim=col(color).clone().multiplyScalar(0.9).getStyle();
      if(g.id<10000&&h>FLOOR*1.5){
        boxes.push({x0:x0-1,x1:x1+1,z0:z0-1,z1:z1+1,y0:0,y1:9,c:dark});                              // shop fronts
        boxes.push({x0,x1,z0,z1:z0+2.5,y0:h,y1:h+3.5,c:rim},{x0,x1,z0:z1-2.5,z1,y0:h,y1:h+3.5,c:rim},  // roof edge
                   {x0,x1:x0+2.5,z0,z1,y0:h,y1:h+3.5,c:rim},{x0:x1-2.5,x1,z0,z1,y0:h,y1:h+3.5,c:rim});
        const cx=(x0+x1)/2,cz=(z0+z1)/2,hh=hash(g.id,5,92);
        if(hh<0.75){boxes.push({x0:cx-6,x1:cx+6,z0:cz-6,z1:cz+6,y0:h,y1:h+4,c:'#666'},{x0:cx-5,x1:cx+5,z0:cz-5,z1:cz+5,y0:h+4,y1:h+13,c:'#1d1d1d'});} // water tank
        if(hh>0.3){const ax=x0+(x1-x0)*0.25,az=z0+(z1-z0)*0.7;boxes.push({x0:ax-5,x1:ax+5,z0:az-4,z1:az+4,y0:h,y1:h+6,c:'#b0b0b0'});}       // AC unit
        if(hh>0.6){const ax=x0+(x1-x0)*0.75,az=z0+(z1-z0)*0.3;boxes.push({x0:ax-4,x1:ax+4,z0:az-3,z1:az+3,y0:h,y1:h+5,c:'#9a9a9a'});}
      }}
    else for(const [x,y] of g.tiles)boxes.push({x0:x*T+1,x1:(x+1)*T-1,z0:y*T+1,z1:(y+1)*T-1,y0:0,y1:h,c:color,roof,uv:true});
    R3.bparts.push({id:g.id,tile:g.tiles[0],start,count:boxes.length-start,burnt:false});
  }
  R3.bboxes=boxes;
  const [wt,we]=windowTextures();
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,map:wt,emissiveMap:we,emissive:new THREE.Color(0xffd27a),emissiveIntensity:0});
  const geo=boxesGeometry(boxes,true);const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  R3.bmesh=mesh;R3.bmat=mat;
  // roof details: hospital cross, mazar dome, stadium is open in the middle (tiles)
  const extra=[];
  extra.push(B(60,3,18,52*T,buildingHeight(P_HOSP),12*T,'#e53935'),B(18,3,60,52*T,buildingHeight(P_HOSP),12*T,'#e53935'));
  const dome=new THREE.Mesh(new THREE.SphereGeometry(40,12,8,0,Math.PI*2,0,Math.PI/2),new THREE.MeshLambertMaterial({color:0x1e8449}));dome.position.set(82*T,FLOOR*2,42*T);dome.castShadow=true;scene.add(dome);
  // props: port containers, market stalls, bridge rails, kiosks
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const t=map[y*MW+x],px=x*T,pz=y*T;
    if(t===CONT)extra.push({x0:px+2,x1:px+T-2,z0:pz+6,z1:pz+T-6,y0:0,y1:22,c:CONTC[colr[y*MW+x]]});
    else if(t===STALL)extra.push({x0:px+3,x1:px+T-3,z0:pz+3,z1:pz+T-3,y0:0,y1:12,c:STALLC[colr[y*MW+x]],roof:STALLC[colr[y*MW+x]]});
    else if(t===BRIDGE){const v=isRoadLine(x,RL_X)&&!isRoadLine(y,RL_Y);
      if(v){if(x%10===6)extra.push({x0:px,x1:px+5,z0:pz,z1:pz+T,y0:0,y1:7,c:'#c9c9c9'});else extra.push({x0:px+T-5,x1:px+T,z0:pz,z1:pz+T,y0:0,y1:7,c:'#c9c9c9'});}
      else{if(y%10===6)extra.push({x0:px,x1:px+T,z0:pz,z1:pz+5,y0:0,y1:7,c:'#c9c9c9'});else extra.push({x0:px,x1:px+T,z0:pz+T-5,z1:pz+T,y0:0,y1:7,c:'#c9c9c9'});}}
  }
  const kiosk=(p,c1,c2)=>{extra.push(B(52,22,36,p.x,0,p.y,c1));extra.push(B(60,4,44,p.x,22,p.y,c2));};
  for(const f of FUEL)kiosk(f,'#eeeeee','#c62828');for(const m of MECH)kiosk(m,'#37474f','#ffd23f');kiosk(MODSHOP,'#6a1b9a','#ffd23f');
  if(FISH_MKT)kiosk({x:FISH_MKT.sx,y:FISH_MKT.sy},'#ffffff','#1565c0');
  for(const h of HOUSES){extra.push(B(40,26,40,h.x,0,h.y-40,'#e0c2a2'));extra.push(B(46,6,46,h.x,26,h.y-40,'#a9432c'));}
  // street lamps (poles here, glowing heads separately)
  R3.lamps=[];for(const [i,j] of NODES){const p=nodePos(i,j);for(const [ox,oy] of[[-1.15,-1.15],[1.15,1.15]]){const x=p.x+ox*T,z=p.y+oy*T;R3.lamps.push([x,z]);extra.push(B(3,40,3,x,0,z,'#555'));}}
  const pm=new THREE.Mesh(boxesGeometry(extra,false),new THREE.MeshLambertMaterial({vertexColors:true}));pm.castShadow=true;pm.receiveShadow=true;scene.add(pm);
  // lamp heads + night glow
  const heads=R3.lamps.map(([x,z])=>B(8,4,8,x,40,z,'#ffffff'));
  R3.lampMat=new THREE.MeshBasicMaterial({color:0x777766});scene.add(new THREE.Mesh(boxesGeometry(heads,false),R3.lampMat));
  const gp=new Float32Array(R3.lamps.length*3);R3.lamps.forEach(([x,z],k)=>{gp[k*3]=x;gp[k*3+1]=42;gp[k*3+2]=z;});
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(gp,3));
  R3.glowMat=new THREE.PointsMaterial({size:110,map:glowTexture(),color:0xffc070,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
  scene.add(new THREE.Points(gg,R3.glowMat));
  // trees: two instanced meshes (trunks, leaves)
  const treeTiles=[];for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(map[y*MW+x]===TREE)treeTiles.push([x,y]);
  const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(2.5,3.5,16,5).translate(0,8,0),new THREE.MeshLambertMaterial({color:0x6d4c2a}),treeTiles.length);
  const leaf=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(17,0).translate(0,26,0),new THREE.MeshLambertMaterial({color:0xffffff}),treeTiles.length);
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new V3(),ps=new V3(),tc=new THREE.Color();
  treeTiles.forEach(([x,y],k)=>{const h=hash(x,y,12),s=0.8+h*0.6;ps.set((x+.5)*T+(h-.5)*12,0,(y+.5)*T+(hash(x,y,13)-.5)*12);q.setFromAxisAngle(new V3(0,1,0),h*6);sc.set(s,s*(0.9+h*0.4),s);m4.compose(ps,q,sc);
    trunk.setMatrixAt(k,m4);leaf.setMatrixAt(k,m4);tc.set(h<.33?0x2e6b2a:h<.66?0x3a7d32:0x2a6230);leaf.setColorAt(k,tc);});
  trunk.castShadow=leaf.castShadow=true;leaf.receiveShadow=true;scene.add(trunk);scene.add(leaf);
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
  const sm=new THREE.Mesh(sg,new THREE.MeshLambertMaterial({map:R3.groundTex}));sm.receiveShadow=true;scene.add(sm);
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
      if(rider)out.push(B(7,11,7,-2,10,0,rider),B(6,6,6,-1,21,0,c));return out;}
    case 'rickshaw':{const out=[B(6,8,3,-L/2+5,0,W/2-1,dark),B(6,8,3,-L/2+5,0,-W/2+1,dark),B(7,8,3,L/2-3,0,0,dark),B(L-14,3,3,4,6,0,'#555'),
      B(14,8,W,-L/2+7,6,0,c),B(14,12,W,-L/2+5,14,0,v.wreck?c:'#e74c3c'),B(4,6,W-2,-L/2+12,12,0,'#7d3c98')];
      if(rider)out.push(B(7,11,7,6,9,0,rider),B(5,5,5,6,20,0,'#3b2a1e'));return out;}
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
R3.lib={B,boxesGeometry,get buildingHeight(){return buildingHeight;},FLOOR};
function vehicleObject(v){
  const rider=(v.type==='bike'||v.type==='rickshaw')&&!v.wreck&&(v.ai!=='parked'||v===player.car)?(v===player.car?(player.shirt||'#ff7a1a'):v.rider):null;
  const key=v.type+'|'+v.color+'|'+(v.wreck?1:0)+'|'+(rider||'');
  if(v._k3===key&&v._o3)return v._o3;
  let geo=geoCache.get(key);if(!geo){geo=boxesGeometry(vehicleBoxes(v,rider),false);geoCache.set(key,geo);}
  let o=v._o3;
  if(!o){o=new THREE.Group();const m=new THREE.Mesh(geo,R3.vmat);m.castShadow=true;o.add(m);o.userData.body=m;
    if(v.type==='police'){const a=new THREE.Mesh(R3.unit,R3.flashA),b=new THREE.Mesh(R3.unit,R3.flashB);a.scale.set(5,3,7);b.scale.set(5,3,7);a.position.set(-2,21,4);b.position.set(-2,21,-4);o.add(a,b);o.userData.bar=[a,b];}
    if(v.type==='heli'){const r=new THREE.Mesh(R3.unit,R3.rotorMat);r.scale.set(64,1,3);r.position.y=17;const r2=r.clone();r2.rotation.y=Math.PI/2;const rot=new THREE.Group();rot.add(r,r2);rot.position.x=2;o.add(rot);o.userData.rotor=rot;}
    if(!FLYERS.has(v.type)&&v.type!=='boat'&&v.type!=='rickshaw'&&v.type!=='tank'){const cone=new THREE.Mesh(R3.beamGeo,R3.beamMat);cone.position.set(v.w/2,7,0);cone.scale.set(1,1,1);o.add(cone);o.userData.beam=cone;}
    if(R3.decorateVehicle)try{R3.decorateVehicle(v,o);}catch(e){console.warn(e);}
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

// ---------- init ----------
R3.init=function(){
  const canvas=document.getElementById('g');
  const r=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  r.setPixelRatio(1);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;R3.renderer=r;
  const scene=new THREE.Scene();R3.scene=scene;scene.fog=new THREE.Fog(0x9fd3f0,1100,3200);
  R3.cam=new THREE.PerspectiveCamera(55,1,4,7000);
  R3.hemi=new THREE.HemisphereLight(0xe8f4ff,0x6b5a3a,0.75);scene.add(R3.hemi);
  const sun=new THREE.DirectionalLight(0xfff1d6,0.8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-650,right:650,top:650,bottom:-650,near:10,far:3000});sun.shadow.bias=-0.0006;scene.add(sun,sun.target);R3.sun=sun;
  R3.unit=new THREE.BoxGeometry(1,1,1);
  R3.vmat=new THREE.MeshLambertMaterial({vertexColors:true});
  R3.flashA=new THREE.MeshBasicMaterial({color:0xff2d2d});R3.flashB=new THREE.MeshBasicMaterial({color:0x2d6bff});
  R3.rotorMat=new THREE.MeshBasicMaterial({color:0x222222,transparent:true,opacity:0.55});
  R3.beamGeo=new THREE.ConeGeometry(30,130,12,1,true).rotateZ(Math.PI/2).translate(65,0,0);
  R3.beamMat=new THREE.MeshBasicMaterial({color:0xfff2c0,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  // ground
  const tex=bakeGround();R3.groundTex=tex;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(MW*T,MH*T).rotateX(-Math.PI/2).translate(MW*T/2,0,MH*T/2),new THREE.MeshLambertMaterial({map:tex}));
  ground.receiveShadow=true;scene.add(ground);
  // water: shiny, moving surface over every sea, river and lake tile
  R3.waterTex=waterNormals();
  R3.waterMat=new THREE.MeshPhongMaterial({color:0x1f5f86,specular:0x9fd0ee,shininess:80,normalMap:R3.waterTex,normalScale:new THREE.Vector2(0.7,0.7),transparent:true,opacity:0.9});
  {const wp=[],wu=[],wn=[],wi=[];let n=0;const WY=0.6;
    for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const t=map[y*MW+x];if(t!==WATER&&t!==TUNNEL)continue;const x0=x*T,x1=x0+T,z0=y*T,z1=z0+T;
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
  R3.sky=new THREE.Mesh(new THREE.SphereGeometry(5200,24,12),R3.skyMat);R3.sky.renderOrder=-2;scene.add(R3.sky);
  const glow=glowTexture();
  R3.sunSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xfff2c0,fog:false,depthWrite:false,transparent:true}));R3.sunSpr.scale.set(900,900,1);scene.add(R3.sunSpr);
  R3.moonSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xdfe8ff,fog:false,depthWrite:false,transparent:true}));R3.moonSpr.scale.set(380,380,1);scene.add(R3.moonSpr);
  const cloudTex=cloudTexture();R3.clouds=[];
  for(let k=0;k<16;k++){const c=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,fog:false,depthWrite:false,transparent:true,opacity:0.85}));
    c.position.set(hash(k,1,96)*MW*T*1.4-MW*T*0.2,1500+hash(k,2,97)*500,hash(k,3,98)*MH*T*1.4-MH*T*0.2);const s=900+hash(k,4,99)*900;c.scale.set(s,s*0.42,1);scene.add(c);R3.clouds.push(c);}
  // flood water planes
  R3.floods=FLOOD.map(z=>{const m=new THREE.Mesh(new THREE.PlaneGeometry((z.x1-z.x0+1)*T,(z.y1-z.y0+1)*T).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:0x46738c,transparent:true,opacity:0,depthWrite:false}));
    m.position.set((z.x0+z.x1+1)/2*T,2,(z.y0+z.y1+1)/2*T);scene.add(m);return m;});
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
    bx.push(B(CAR_LEN-10,4,22,0,0,0,'#222'));const m=new THREE.Mesh(boxesGeometry(bx,false),R3.vmat);m.castShadow=true;scene.add(m);R3.train.push(m);}
  // particles, shells
  R3.pMax=900;R3.pPos=new Float32Array(R3.pMax*3);R3.pCol=new Float32Array(R3.pMax*3);
  const pgeo=new THREE.BufferGeometry();pgeo.setAttribute('position',new THREE.BufferAttribute(R3.pPos,3));pgeo.setAttribute('color',new THREE.BufferAttribute(R3.pCol,3));
  R3.pGeo=pgeo;const pts=new THREE.Points(pgeo,new THREE.PointsMaterial({size:20,map:glowTexture(),vertexColors:true,transparent:true,opacity:0.75,depthWrite:false}));pts.frustumCulled=false;scene.add(pts);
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
  R3.arrow=new THREE.Mesh(new THREE.ConeGeometry(9,24,4).rotateZ(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x4dff88}));scene.add(R3.arrow);
  R3.lastT=performance.now();R3.fps=60;R3.qTimer=-300; // ignore the one-time shader setup when judging speed
  R3.resize();R3.ready=true;
};
R3.resize=function(){if(!R3.renderer)return;const s=R3.quality>=2?1:R3.quality===1?0.8:0.65;R3.renderer.setSize(Math.max(1,Math.round(VW*s)),Math.max(1,Math.round(VH*s)),false);
  const c=R3.renderer.domElement;c.style.width=VW+'px';c.style.height=VH+'px';R3.cam.aspect=VW/Math.max(1,VH);R3.cam.updateProjectionMatrix();};
// quality drops automatically if the frame rate is low (2 = full, 1 = no shadows + 80% res, 0 = 65% res)
function adaptQuality(){
  const now=performance.now(),dt=now-R3.lastT;R3.lastT=now;if(dt>0&&dt<500)R3.fps=R3.fps*0.95+(1000/dt)*0.05;
  if(++R3.qTimer<120)return;R3.qTimer=0;
  if(R3.fps<30&&R3.quality>0){R3.quality--;R3.upgradeOk=false;R3.renderer.shadowMap.enabled=R3.quality>=2;R3.resize();R3.scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});toast('3D quality lowered for smoother play','#9be7ff');}
  else if(R3.fps>57&&R3.quality<2&&R3.upgradeOk!==false){R3.quality++;R3.renderer.shadowMap.enabled=R3.quality>=2;R3.resize();}
}

// ---------- per-frame ----------
const tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion(),tmpP=new V3(),tmpS=new V3(),up=new V3(0,1,0),tmpC=new THREE.Color();
const ALT={plane:260,jet:280,heli:170};
function setPose(o,x,y,a,alt,type){o.position.set(x,(alt||0)*(ALT[type]||0),y);o.rotation.set(0,-a,0);}
let camYaw=0,camInit=false;
function updateCamera(){
  const me=player.car||player;const a=player.car?me.a:player.a;
  const flying=player.car&&player.car.alt>0;
  let dist=player.car?(['bus','truck','firetruck'].includes(me.type)?210:me.type==='bike'?130:160):110;
  if(flying)dist=me.type==='heli'?240:360;dist*=R3.zoom;
  const ty=(me.alt||0)*(ALT[me.type]||0);
  if(!camInit){camYaw=a;camInit=true;}
  const moving=player.car?Math.abs(me.speed)>0.4:true;
  if(moving&&!(player.car&&me.speed<-0.4))camYaw+=wrapA(a-camYaw)*(player.car?0.06:0.1);
  const c=R3.cam;
  if(R3.camMode===2){c.position.set(me.x,900*R3.zoom+ty,me.y+260*R3.zoom);c.lookAt(me.x,ty,me.y);return;}
  // don't let the camera end up inside a building behind you: pull it closer instead
  if(!flying){for(let k=24;k<dist;k+=12){if(tileAtP(me.x-Math.cos(camYaw)*k,me.y-Math.sin(camYaw)*k)===BLD){dist=Math.max(45,k-18);break;}}}
  const h=R3.camMode===1?dist*1.1:dist*0.42;
  const tx=me.x-Math.cos(camYaw)*dist,tz=me.y-Math.sin(camYaw)*dist;
  c.position.lerp(tmpP.set(tx,ty+h+14,tz),0.18);
  c.lookAt(me.x+Math.cos(camYaw)*40,ty+16,me.y+Math.sin(camYaw)*40);
}
function lighting(){
  const dk=darkness(),h=gameMin/60,rain=weather.rain;
  const dusk=(h>=17&&h<20)?Math.sin((h-17)/3*Math.PI):(h>=5&&h<7.5)?Math.sin((h-5)/2.5*Math.PI):0;
  const day=col('#9fd3f0'),night=col('#0b1230'),orange=col('#f0a060'),grey=col('#7b8a99');
  tmpC.copy(day).lerp(night,dk).lerp(orange,dusk*0.45*(1-dk)).lerp(grey,rain*0.5*(1-dk));
  R3.renderer.setClearColor(tmpC);
  {const topC=col('#3f86d6').clone().lerp(col('#03061a'),dk).lerp(col('#7a5ab0'),dusk*0.35*(1-dk)).lerp(col('#5d6b78'),rain*0.6*(1-dk));
    R3.skyMat.uniforms.top.value.copy(topC);R3.skyMat.uniforms.bottom.value.copy(tmpC);
    const cp=R3.cam.position;R3.sky.position.copy(cp);
    const sa=((gameMin/60-6)/12)*Math.PI;R3.sunSpr.position.set(cp.x+Math.cos(sa)*3600,cp.y+Math.sin(sa)*2600+200,cp.z-1800);R3.sunSpr.visible=dk<0.9&&Math.sin(sa)>-0.1;
    R3.sunSpr.material.color.set(dusk>0.3?0xffa860:0xfff2c0);R3.sunSpr.material.opacity=(1-rain*0.8);
    R3.moonSpr.position.set(cp.x-2600,cp.y+2000,cp.z-2200);R3.moonSpr.visible=dk>0.3;R3.moonSpr.material.opacity=dk*(1-rain*0.7);
    for(const c of R3.clouds){c.position.x+=0.35;if(c.position.x>MW*T*1.3)c.position.x=-MW*T*0.3;c.material.opacity=(0.85-dk*0.65)*(1+rain*0.3);c.material.color.copy(col('#ffffff')).lerp(col('#6b7785'),rain*0.7).lerp(col('#262c3a'),dk);}
    R3.waterTex.offset.x+=0.0009;R3.waterTex.offset.y+=0.0005;R3.waterMat.color.copy(col('#1f5f86')).lerp(col('#0a1a2e'),dk*0.8);R3.waterMat.specular.copy(col('#9fd0ee')).multiplyScalar(1-dk*0.7);}R3.scene.fog.color.copy(tmpC);R3.scene.fog.near=900-rain*400;R3.scene.fog.far=3200-rain*1400;
  R3.hemi.intensity=0.78-0.55*dk-0.2*rain;R3.sun.intensity=Math.max(0.08,0.85-0.75*dk-0.4*rain);
  R3.sun.color.set(dk>0.6?0x8fa4ff:dusk>0.3?0xffb070:0xfff1d6);
  R3.bmat.emissiveIntensity=0.9*dk;R3.glowMat.opacity=0.9*dk;R3.lampMat.color.setScalar(0.45+0.55*dk);
  R3.beamMat.opacity=0.13*dk;
  const on=(frame>>3)%2;R3.flashA.color.set(on?0xff2d2d:0x550000);R3.flashB.color.set(on?0x220044:0x2d6bff);
  for(let k=0;k<R3.floods.length;k++)R3.floods[k].material.opacity=0.65*weather.flood;
}
function updateVehicles(){
  const seen=new Set();const me=player.car||player;
  for(const v of vehicles){
    const far=Math.abs(v.x-me.x)>1500||Math.abs(v.y-me.y)>1500;
    if(far&&!(v.alt>0)){if(v._o3)v._o3.visible=false;seen.add(v);continue;}
    const o=vehicleObject(v);o.visible=true;seen.add(v);setPose(o,v.x,v.y,v.a,v.alt,v.type);
    if(o.userData.rotor)o.userData.rotor.rotation.y=(v.rotor||0)*2;
    if(o.userData.bar)o.userData.bar.forEach(m=>m.visible=!v.wreck&&(v.ai==='police'||v===player.car||v.ai==='roadblock'));
    if(o.userData.beam)o.userData.beam.visible=!v.wreck&&darkness()>0.2;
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
  for(let k=0;k<n;k++){const p=parts[k];const age=p.max-p.life;R3.pPos[k*3]=p.x;R3.pPos[k*3+1]=8+age*0.5;R3.pPos[k*3+2]=p.y;const c=col(p.c);R3.pCol[k*3]=c.r;R3.pCol[k*3+1]=c.g;R3.pCol[k*3+2]=c.b;}
  R3.pGeo.setDrawRange(0,n);R3.pGeo.attributes.position.needsUpdate=true;R3.pGeo.attributes.color.needsUpdate=true;
  // shells
  const sn=Math.min(shells.length,60);for(let k=0;k<sn;k++){const s=shells[k];tmpP.set(s.x,s.air?200:14,s.y);tmpS.set(1,1,1);tmpM.compose(tmpP,tmpQ.identity(),tmpS);R3.shells.setMatrixAt(k,tmpM);}
  R3.shells.count=sn;R3.shells.instanceMatrix.needsUpdate=true;
  // fires
  while(R3.firePool.length<fires.length){const g=new THREE.Group();R3.flameMats.forEach((m,i)=>{const c=new THREE.Mesh(R3.flameGeo,m);c.position.set((i-1)*10,0,(i%2)*8-4);g.add(c);});R3.scene.add(g);R3.firePool.push(g);}
  R3.firePool.forEach((g,k)=>{const f=fires[k];g.visible=!!f;if(!f)return;const top=FLOOR*4;g.position.set(f.cx,top*0.6,f.cy);const s=0.5+f.hp/100*1.2;
    g.children.forEach((c,i)=>{c.scale.set(s,s*(0.8+0.4*Math.abs(Math.sin(frame*0.25+i*2))),s);});});
  // burnt buildings turn black
  if(frame%90===0)for(const bp of R3.bparts){if(bp.burnt)continue;const [x,y]=bp.tile;if(colr[y*MW+x]===21){bp.burnt=true;
    const ca=R3.bmesh.geometry.attributes.color;const c=col('#3b3431');for(let b=bp.start;b<bp.start+bp.count;b++)for(let v=0;v<20;v++){ca.setXYZ(b*20+v,c.r,c.g,c.b);}ca.needsUpdate=true;}}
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
  if(tp){const ang=Math.atan2(tp.y-me.y,tp.x-me.x);R3.arrow.position.set(me.x,(me.alt||0)*(ALT[me.type]||0)+(player.car?48:38)+Math.sin(frame*0.12)*3,me.y);R3.arrow.rotation.set(0,-ang,0);R3.arrow.material.color.set(tp.col);R3.tp=tp;}
}
R3.render=function(){
  if(!R3.ready)return;adaptQuality();
  lighting();updateVehicles();updatePeople();
  if(R3.street){for(const m of[R3.pedBody,R3.pedHead,R3.pedLegs])m.count=0;R3.pGroup.visible=false;R3.updatePeople2();R3.updateStreet();}
  updateEffects();markers();updateCamera();
  const me=player.car||player;R3.sun.position.set(me.x+500,1100,me.y+350);R3.sun.target.position.set(me.x,0,me.y);R3.sun.target.updateMatrixWorld();
  R3.renderer.render(R3.scene,R3.cam);
};
// names and prices floating over the world, drawn on the 2D HUD canvas
const pv=new V3();
function screenOf(x,y,h){pv.set(x,h,y).project(R3.cam);if(pv.z>1||pv.z<-1)return null;return[(pv.x+1)/2*VW,(1-pv.y)/2*VH];}
function pill(x,y,h,txt,fg,bg,size){const s=screenOf(x,y,h);if(!s)return;const [a,b]=s;if(a<-100||a>VW+100||b<-40||b>VH+40)return;
  ctx.font=`bold ${size||12}px Segoe UI, sans-serif`;ctx.textAlign='center';const tw=ctx.measureText(txt).width+12;ctx.fillStyle=bg||'rgba(0,0,0,.65)';rr(a-tw/2,b-(size||12)-4,tw,(size||12)+8,5);ctx.fill();ctx.fillStyle=fg||'#fff';ctx.fillText(txt,a,b);}
R3.drawLabels=function(){
  if(!R3.ready)return;const me=player.car||player;const near=(o,d)=>Math.abs(o.x-me.x)<(d||900)&&Math.abs(o.y-me.y)<(d||900);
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
  if(R3.arrow.visible&&R3.tp){const d=Math.round(dist(me,R3.tp)/T*10);pill(me.x,me.y,(me.alt||0)*(ALT[me.type]||0)+(player.car?66:56),d>=1000?(d/1000).toFixed(1)+' km':d+' m',R3.tp.col,null,12);}
};
})();
