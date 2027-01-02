// CTG Rush — street details for the 3D view (all original designs):
// painted curbs, road dividers with plants, road marks, electric poles with tangled wires, an elevated metro line,
// walking people in lungi / saree / shirt / burqa, rickshaw / bus / truck art, turning wheels,
// tea stalls, fruit carts, shop signs, bunting, banners, billboards, bus stops, balconies with drying clothes.
'use strict';
(function(){
if(typeof THREE==='undefined')return;
const V3=THREE.Vector3;
const L=()=>R3.lib; // shared helpers from render3d.js
const H=(a,b,c)=>hash(a,b,c);
function canvasTex(w,h,draw,repeat){const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);const t=new THREE.CanvasTexture(cv);
  if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=4;return t;}
const BN_FONT='"Nirmala UI","Noto Sans Bengali","Vrinda",sans-serif';

// ---------- quads with their own UVs (for textured strips, signs, panels) ----------
function quadsGeometry(quads){ // quad: {p:[a,b,c,d], uv:[[u,v]x4], n:[x,y,z], col?}
  const pos=[],nor=[],uvs=[],idx=[];let n=0;
  for(const q of quads){for(let k=0;k<4;k++){const p=q.p[k];pos.push(p[0],p[1],p[2]);nor.push(q.n[0],q.n[1],q.n[2]);uvs.push(q.uv[k][0],q.uv[k][1]);}
    idx.push(n,n+1,n+2,n,n+2,n+3);n+=4;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(idx);g.computeBoundingSphere();return g;
}
// vertical quad from (x0,z0) to (x1,z1), y from y0 to y1, facing normal n; uv window [u0,v0,u1,v1]
function wallQuad(x0,z0,x1,z1,y0,y1,n,uvw){const [u0,v0,u1,v1]=uvw||[0,0,1,1];
  return{p:[[x0,y0,z0],[x1,y0,z1],[x1,y1,z1],[x0,y1,z0]],uv:[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],n};}
const sideLike=t=>t===SIDE||t===MARKET;
const roadLike=t=>t===ROAD||t===BRIDGE||t===DROAD||t===RAIL;
const isMajorX=x=>Object.keys(ROAD_NAMES.v).some(k=>x>=+k-1&&x<=+k+2);
const isMajorY=y=>Object.keys(ROAD_NAMES.h).some(k=>y>=+k-1&&y<=+k+2);

// ---------- textures (all drawn in code) ----------
function stripeTex(){return canvasTex(64,16,(g)=>{for(let k=0;k<4;k++){g.fillStyle=k%2?'#151515':'#f2c200';g.fillRect(k*16,0,16,16);}},true);}
function brickTex(){ // brick wall with windows: 4 bays x 4 floors
  return canvasTex(128,128,(g)=>{g.fillStyle='#a5482f';g.fillRect(0,0,128,128);
    for(let y=0;y<128;y+=5){g.fillStyle='rgba(230,210,190,.55)';g.fillRect(0,y,128,1);const off=(y/5)%2?0:6;for(let x=off;x<128;x+=12)g.fillRect(x,y,1,5);}
    for(let fx=0;fx<4;fx++)for(let fy=0;fy<4;fy++){const x=fx*32+8,y=fy*32+6;g.fillStyle='#efe6d8';g.fillRect(x-2,y-2,20,22);g.fillStyle='#55697a';g.fillRect(x,y,16,17);
      g.fillStyle='rgba(255,255,255,.3)';g.fillRect(x,y,16,3);g.fillStyle='#efe6d8';g.fillRect(x+7,y,2,17);g.fillStyle='#8a8a8a';g.fillRect(x-3,y+18,22,2);}},true);}
function wheelTex(){return canvasTex(64,64,(g)=>{g.fillStyle='#161616';g.beginPath();g.arc(32,32,32,0,7);g.fill();g.fillStyle='#9a9a9a';g.beginPath();g.arc(32,32,15,0,7);g.fill();
  g.strokeStyle='#5a5a5a';g.lineWidth=4;for(let k=0;k<5;k++){const a=k*1.2566;g.beginPath();g.moveTo(32,32);g.lineTo(32+Math.cos(a)*15,32+Math.sin(a)*15);g.stroke();}
  g.fillStyle='#333';g.beginPath();g.arc(32,32,5,0,7);g.fill();});}
function spokeTex(){return canvasTex(64,64,(g)=>{g.fillStyle='#111';g.beginPath();g.arc(32,32,31,0,7);g.fill();g.fillStyle='rgba(0,0,0,0)';g.clearRect(0,0,0,0);
  g.fillStyle='#d9d9d9';g.beginPath();g.arc(32,32,27,0,7);g.fill();g.globalCompositeOperation='destination-out';g.beginPath();g.arc(32,32,25,0,7);g.fill();g.globalCompositeOperation='source-over';
  g.strokeStyle='#cfcfcf';g.lineWidth=1.5;for(let k=0;k<16;k++){const a=k*Math.PI/8;g.beginPath();g.moveTo(32,32);g.lineTo(32+Math.cos(a)*26,32+Math.sin(a)*26);g.stroke();}
  g.fillStyle='#e74c3c';g.beginPath();g.arc(32,32,5,0,7);g.fill();});}
// rickshaw back panel: original folk-art style — border of dots, a boat on a river under the sun, flowers, city name
function rickshawArtTex(){return canvasTex(256,192,(g,w,h)=>{
  g.fillStyle='#1d3d9b';g.fillRect(0,0,w,h);
  const C=['#ff3b3b','#ffd23f','#2ecc71','#ff7aa8','#ffffff','#ff9f1a'];
  for(let x=6;x<w;x+=14){g.fillStyle=C[(x/14|0)%6];g.beginPath();g.arc(x,7,5,0,7);g.fill();g.beginPath();g.arc(x,h-7,5,0,7);g.fill();}
  for(let y=20;y<h-14;y+=14){g.fillStyle=C[(y/14|0)%6];g.beginPath();g.arc(7,y,5,0,7);g.fill();g.beginPath();g.arc(w-7,y,5,0,7);g.fill();}
  const sky=g.createLinearGradient(0,18,0,120);sky.addColorStop(0,'#ffb347');sky.addColorStop(1,'#ff5e62');g.fillStyle=sky;g.fillRect(18,18,w-36,100);
  g.fillStyle='#fff3a0';g.beginPath();g.arc(w/2,70,22,0,7);g.fill();
  g.fillStyle='#1e7bd8';g.fillRect(18,110,w-36,34);g.fillStyle='rgba(255,255,255,.5)';for(let k=0;k<6;k++)g.fillRect(30+k*36,122+(k%2)*8,20,2);
  g.fillStyle='#5b2c0f';g.beginPath();g.moveTo(90,112);g.lineTo(170,112);g.lineTo(158,126);g.lineTo(102,126);g.closePath();g.fill();
  g.fillStyle='#fff';g.beginPath();g.moveTo(128,62);g.lineTo(128,110);g.lineTo(156,106);g.closePath();g.fill();g.fillStyle='#5b2c0f';g.fillRect(126,60,3,52);
  for(const [x,y,c] of[[38,40,'#ff3b3b'],[218,40,'#ffd23f'],[40,94,'#ff7aa8'],[216,94,'#2ecc71']]){g.fillStyle=c;for(let p=0;p<6;p++){const a=p*1.047;g.beginPath();g.arc(x+Math.cos(a)*8,y+Math.sin(a)*8,6,0,7);g.fill();}g.fillStyle='#fff';g.beginPath();g.arc(x,y,5,0,7);g.fill();}
  g.fillStyle='#ffd23f';g.font=`bold 26px ${BN_FONT}`;g.textAlign='center';g.fillText('চট্টগ্রাম',w/2,h-20);});}
// bus side art: colour bands, flowers, route name
function busArtTex(){return canvasTex(512,64,(g,w,h)=>{
  const bands=['#e74c3c','#f1c40f','#27ae60','#2980b9','#8e44ad'];bands.forEach((c,k)=>{g.fillStyle=c;g.fillRect(0,k*5,w,5);});
  g.fillStyle='#fdf2d6';g.fillRect(0,25,w,39);
  for(let x=14;x<w;x+=46){g.fillStyle=bands[(x/46|0)%5];for(let p=0;p<5;p++){const a=p*1.2566;g.beginPath();g.arc(x+Math.cos(a)*6,48+Math.sin(a)*6,5,0,7);g.fill();}g.fillStyle='#fff';g.beginPath();g.arc(x,48,3,0,7);g.fill();}
  g.fillStyle='#c0392b';g.font=`bold 22px ${BN_FONT}`;g.textAlign='center';g.fillText('আগ্রাবাদ ⇄ বহদ্দারহাট',w/2,49);});}
// truck side art: painted wooden body with a hill-and-river scene
function truckArtTex(){return canvasTex(256,96,(g,w,h)=>{
  g.fillStyle='#7a3e12';g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.18)';for(let x=0;x<w;x+=16)g.fillRect(x,0,2,h);
  const C=['#ff3b3b','#ffd23f','#2ecc71','#3498db'];for(let x=0;x<w;x+=10){g.fillStyle=C[(x/10|0)%4];g.fillRect(x,0,8,6);g.fillRect(x,h-6,8,6);}
  g.fillStyle='#8fd3f0';g.fillRect(40,14,176,64);g.fillStyle='#2e7d32';g.beginPath();g.moveTo(40,64);g.lineTo(90,30);g.lineTo(130,58);g.lineTo(170,26);g.lineTo(216,64);g.closePath();g.fill();
  g.fillStyle='#1e7bd8';g.fillRect(40,64,176,14);g.fillStyle='#ffd23f';g.beginPath();g.arc(190,30,9,0,7);g.fill();
  g.fillStyle='#ffd23f';g.font=`bold 15px ${BN_FONT}`;g.textAlign='center';g.fillText('আল্লাহ ভরসা',w/2,h-12);});}
const SHOPS=[['চা-নাস্তা','#c0392b'],['মুদি দোকান','#1e8449'],['ফার্মেসী','#117a65'],['মোবাইল সার্ভিসিং','#1f3a93'],['সেলুন','#7d3c98'],['হোটেল ও রেস্টুরেন্ট','#a04000'],
  ['কাপড়ের দোকান','#b03a2e'],['ইলেকট্রনিক্স','#2471a3'],['বেকারি','#ca6f1e'],['কম্পিউটার','#283747'],['স্বর্ণালয়','#9a7d0a'],['ডেকোরেটর','#943126'],['লাইব্রেরি','#1e8449'],['ফটোকপি','#5d6d7e'],['মিষ্টি ঘর','#c0392b'],['টেইলার্স','#6c3483']];
function signAtlas(){return canvasTex(512,512,(g)=>{SHOPS.forEach(([t,c],k)=>{const x=(k%2)*256,y=(k>>1)*64;g.fillStyle=c;g.fillRect(x,y,256,64);
  g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x,y,256,6);g.fillStyle='#ffe066';g.fillRect(x+6,y+8,10,48);g.fillRect(x+240,y+8,10,48);
  g.fillStyle='#fff';g.font=`bold 30px ${BN_FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x+128,y+34);});});}
// ground-floor shop fronts: shutters, grocery, sweets, clothes, pharmacy, mobile shop, hardware, tea — drawn in code
function shopfrontTex(lit){return canvasTex(1024,128,(g,w,h)=>{
  const S=128;
  for(let k=0;k<8;k++){const x=k*S;const kind=[0,1,2,3,4,5,0,6][k];
    // pillars between shops
    g.fillStyle=lit?'#000':'#8d8478';g.fillRect(x,0,8,h);g.fillRect(x+S-8,0,8,h);
    if(kind===0){ // rolling shutter (closed)
      g.fillStyle=lit?'#000':'#9aa0a4';g.fillRect(x+8,0,S-16,h);if(!lit){for(let y=0;y<h;y+=5){g.fillStyle='rgba(0,0,0,.22)';g.fillRect(x+8,y,S-16,1.5);}
        g.fillStyle='rgba(120,70,40,.25)';g.fillRect(x+8,h-20,S-16,20);g.fillStyle='#555';g.fillRect(x+S/2-8,h-14,16,4);}
      continue;}
    // open shop: dark inside, half-raised shutter at the top
    g.fillStyle=lit?'#3a2c12':'#2a2420';g.fillRect(x+8,0,S-16,h);
    const sh=lit?'#000':'#9aa0a4';g.fillStyle=sh;g.fillRect(x+8,0,S-16,22);if(!lit)for(let y=0;y<22;y+=5){g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+8,y,S-16,1.5);}
    const L_=(c)=>lit?c:c;const shelf=(y)=>{g.fillStyle=lit?'#6b5020':'#6b4a2a';g.fillRect(x+12,y,S-24,3);};
    if(kind===1){ // grocery: shelves of packets, hanging snack strips, sacks of rice at the front
      for(const y of[40,64,88]){shelf(y);for(let i=0;i<12;i++){g.fillStyle=['#e74c3c','#f1c40f','#27ae60','#3498db','#e67e22','#ecf0f1'][(i+y)%6];g.fillRect(x+14+i*8.5,y-14,6,14);}}
      for(let i=0;i<5;i++){g.fillStyle=['#ff7043','#ffd54f','#4fc3f7','#81c784','#f06292'][i];g.fillRect(x+16+i*20,22,8,16);}
      for(let i=0;i<3;i++){g.fillStyle='#d7c7a3';g.beginPath();g.ellipse(x+28+i*34,h-10,14,12,0,0,7);g.fill();g.fillStyle='#f4efe2';g.fillRect(x+18+i*34,h-22,20,4);}}
    if(kind===2){ // sweets: glass counter with trays
      g.fillStyle=lit?'#fff3c4':'#cfe3ea';g.fillRect(x+12,h-46,S-24,40);g.fillStyle='#d9c6a0';g.fillRect(x+12,h-8,S-24,8);
      for(let i=0;i<8;i++){g.fillStyle=['#ffffff','#f7d27a','#c0392b','#f5b7b1'][i%4];g.beginPath();g.arc(x+22+(i%4)*24,h-34+Math.floor(i/4)*16,6,0,7);g.fill();}
      for(let i=0;i<4;i++){g.fillStyle='#e0c080';g.fillRect(x+16+i*26,34,18,24);}}
    if(kind===3){ // clothes: hanging shirts and saris
      for(let i=0;i<7;i++){const c=['#e74c3c','#8e44ad','#f39c12','#16a085','#e84393','#2980b9','#ecf0f1'][i];g.fillStyle=c;g.fillRect(x+14+i*15,28,12,40+((i*7)%3)*14);
        g.fillStyle='rgba(0,0,0,.2)';g.fillRect(x+14+i*15,28,12,3);}
      g.fillStyle='#6b4a2a';g.fillRect(x+12,26,S-24,3);g.fillStyle='#b9a27c';g.fillRect(x+16,h-22,S-32,22);}
    if(kind===4){ // pharmacy: bright glass front, white shelves, green plus sign
      g.fillStyle=lit?'#e9fff4':'#dfeee8';g.fillRect(x+10,22,S-20,h-22);for(const y of[46,70,94]){g.fillStyle='#b0bec5';g.fillRect(x+14,y,S-28,2);for(let i=0;i<14;i++){g.fillStyle=['#ffffff','#81c784','#64b5f6','#ffb74d'][(i+y)%4];g.fillRect(x+16+i*7,y-10,5,10);}}
      g.fillStyle='#1e8449';g.fillRect(x+S/2-4,26,8,22);g.fillRect(x+S/2-11,33,22,8);}
    if(kind===5){ // mobile phone shop: bright counter, posters
      g.fillStyle=lit?'#ddeeff':'#3c4a5a';g.fillRect(x+10,22,S-20,h-22);for(let i=0;i<4;i++){g.fillStyle=['#e53935','#1e88e5','#43a047','#fdd835'][i];g.fillRect(x+16+i*26,30,20,30);g.fillStyle='#fff';g.fillRect(x+21+i*26,36,10,18);}
      g.fillStyle='#eceff1';g.fillRect(x+12,h-34,S-24,30);for(let i=0;i<8;i++){g.fillStyle='#263238';g.fillRect(x+16+i*12,h-30,8,14);}}
    if(kind===6){ // tea stall inside a shop: kettle, glasses, biscuit jars
      shelf(56);for(let i=0;i<6;i++){g.fillStyle='rgba(230,200,140,.9)';g.fillRect(x+16+i*16,40,10,16);g.fillStyle='#c0392b';g.fillRect(x+16+i*16,38,10,3);}
      g.fillStyle='#7a5230';g.fillRect(x+12,h-30,S-24,30);g.fillStyle='#bdbdbd';g.beginPath();g.arc(x+36,h-38,10,0,7);g.fill();for(let i=0;i<5;i++){g.fillStyle='#fff';g.fillRect(x+60+i*9,h-40,6,9);}}
    if(lit){g.fillStyle='rgba(255,214,140,.25)';g.fillRect(x+8,22,S-16,h-22);}
  }});}
const ADS=[['সাগর চা','এক কাপেই চাঙ্গা!','#1e8449','#ffd23f'],['বন্দর মোবাইল','সবার হাতে নেটওয়ার্ক','#c0392b','#ffffff'],['লাল সবুজ বিস্কুট','মচমচে মজা','#f39c12','#7b241c'],['পরিচ্ছন্ন চট্টগ্রাম','ময়লা ফেলুন নির্দিষ্ট স্থানে','#1f618d','#ffffff']];
function adAtlas(){return canvasTex(512,512,(g)=>{ADS.forEach(([a,b,c,f],k)=>{const y=k*128;g.fillStyle=c;g.fillRect(0,y,512,128);g.fillStyle='rgba(255,255,255,.12)';g.beginPath();g.arc(430,y+64,90,0,7);g.fill();
  g.fillStyle=f;g.textAlign='left';g.font=`bold 54px ${BN_FONT}`;g.fillText(a,28,y+66);g.font=`26px ${BN_FONT}`;g.fillText(b,30,y+106);});});}
const BANNERS=['শুভ নববর্ষ','ট্রাফিক আইন মেনে চলুন','পরিচ্ছন্ন চট্টগ্রাম গড়ি','হেলমেট পরুন, নিরাপদে চলুন'];
function bannerAtlas(){return canvasTex(512,256,(g)=>{BANNERS.forEach((t,k)=>{const y=k*64,c=['#ffffff','#fff3cd','#e8f8f5','#fdedec'][k];g.fillStyle=c;g.fillRect(0,y,512,64);
  g.fillStyle=['#c0392b','#1f3a93','#1e8449','#a04000'][k];g.fillRect(0,y,512,6);g.fillRect(0,y+58,512,6);g.font=`bold 32px ${BN_FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,256,y+33);});});}

// ---------- solid props: boxes the player cannot drive or walk through ----------
const OB=new Map();R3.obst=OB;
function ob(x0,z0,x1,z1){const b={x0,y0:z0,x1,y1:z1};for(let ty=Math.floor(z0/T);ty<=Math.floor(z1/T);ty++)for(let tx=Math.floor(x0/T);tx<=Math.floor(x1/T);tx++){const k=ty*MW+tx;let l=OB.get(k);if(!l)OB.set(k,l=[]);l.push(b);}}
const obc=(x,z,w,d)=>ob(x-w/2,z-d/2,x+w/2,z+d/2);
// roofs the camera must stay above (stall canopies, bus shelters, shop awnings): footprint + height of the top
const CB=new Map();R3.camBlk=CB;
function cbk(x0,z0,x1,z1,top){const b={x0,z0,x1,z1,top};for(let ty=Math.floor(z0/T);ty<=Math.floor(z1/T);ty++)for(let tx=Math.floor(x0/T);tx<=Math.floor(x1/T);tx++){const k=ty*MW+tx;let l=CB.get(k);if(!l)CB.set(k,l=[]);l.push(b);}}

// ---------- 1. roads: decals painted onto the ground texture ----------
function paintRoadDecals(){
  const cv=R3.groundTex.image,g=cv.getContext('2d'),s=cv.width/(MW*T);
  g.save();g.scale(s,s);
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){if(tileAt(x,y)!==ROAD)continue;const px=x*T,py=y*T,h=H(x,y,200);
    const vr=isRoadLine(x,RL_X),hr=isRoadLine(y,RL_Y);
    if(h<0.06){g.fillStyle='#2b2c31';g.beginPath();g.arc(px+14+h*200,py+20,7,0,7);g.fill();g.strokeStyle='#55565b';g.lineWidth=1.5;g.stroke();g.fillStyle='#46474c';for(let k=-4;k<=4;k+=2)g.fillRect(px+14+h*200+k,py+15,1,10);}       // manhole
    else if(h<0.16){g.strokeStyle='rgba(20,20,22,.55)';g.lineWidth=1.2;g.beginPath();let cx=px+8+H(x,y,201)*30,cy=py+6;g.moveTo(cx,cy);for(let k=0;k<5;k++){cx+=(H(x+k,y,202)-.5)*14;cy+=7;g.lineTo(cx,cy);}g.stroke();} // crack
    else if(h<0.22){g.fillStyle='rgba(30,30,34,.35)';g.fillRect(px+6+H(x,y,203)*14,py+8+H(x,y,204)*12,16+H(x,y,205)*10,12);}                                                       // patch
    // lane arrows two tiles before each crossing (left-hand traffic)
    if(vr&&!hr){const nearS=isRoadLine(y+2,RL_Y)&&!isRoadLine(y+1,RL_Y),nearN=isRoadLine(y-2,RL_Y)&&!isRoadLine(y-1,RL_Y);
      if(nearS&&x%10===7)arrow(g,px+T/2,py+T/2,Math.PI/2);if(nearN&&x%10===6)arrow(g,px+T/2,py+T/2,-Math.PI/2);}
    if(hr&&!vr){const nearE=isRoadLine(x+2,RL_X)&&!isRoadLine(x+1,RL_X),nearW=isRoadLine(x-2,RL_X)&&!isRoadLine(x-1,RL_X);
      if(nearE&&y%10===6)arrow(g,px+T/2,py+T/2,0);if(nearW&&y%10===7)arrow(g,px+T/2,py+T/2,Math.PI);}
  }
  g.restore();R3.groundTex.needsUpdate=true;
  function arrow(g,x,y,a){g.save();g.translate(x,y);g.rotate(a);g.fillStyle='rgba(245,245,245,.8)';g.fillRect(-14,-2,16,4);g.beginPath();g.moveTo(2,-7);g.lineTo(14,0);g.lineTo(2,7);g.closePath();g.fill();g.restore();}
}

// ---------- 1b. curbs, dividers, poles + wires, metro viaduct, street furniture ----------
function buildRoads(scene){
  const {B,boxesGeometry}=L();
  // painted yellow/black curbs along the main roads
  const curbQ=[];const CH=3.2;
  const curb=(x0,z0,x1,z1,n)=>{const len=Math.hypot(x1-x0,z1-z0)/16;const ox=n[0]*1.2,oz=n[2]*1.2;
    curbQ.push(wallQuad(x0+ox,z0+oz,x1+ox,z1+oz,0,CH,n,[0,0,len,1]));
    curbQ.push({p:[[x0,CH,z0],[x1,CH,z1],[x1+ox,CH,z1+oz],[x0+ox,CH,z0+oz]],uv:[[0,0],[len,0],[len,0.1],[0,0.1]],n:[0,1,0]});};
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){if(!sideLike(tileAt(x,y)))continue;const x0=x*T,x1=x0+T,z0=y*T,z1=z0+T;
    if(roadLike(tileAt(x,y-1))&&isMajorY(y-1))curb(x1,z0,x0,z0,[0,0,-1]);
    if(roadLike(tileAt(x,y+1))&&isMajorY(y+1))curb(x0,z1,x1,z1,[0,0,1]);
    if(roadLike(tileAt(x-1,y))&&isMajorX(x-1))curb(x0,z0,x0,z1,[-1,0,0]);
    if(roadLike(tileAt(x+1,y))&&isMajorX(x+1))curb(x1,z1,x1,z0,[1,0,0]);}
  const stripe=stripeTex();R3.stripeMat=new THREE.MeshLambertMaterial({map:stripe,side:THREE.DoubleSide});
  scene.add(new THREE.Mesh(quadsGeometry(curbQ),R3.stripeMat));
  // road dividers with shrubs on the main roads (gaps at crossings)
  const divQ=[],divBoxes=[],shrubs=[];
  const crossNear=(t)=>isRoadLine(t-1,99)||isRoadLine(t,99)||isRoadLine(t+1,99);
  // a side street (inner colony road, lane) joins here: leave a gap so turning traffic doesn't drive through the divider
  const joinH=(x,Y)=>{for(let d=-1;d<=1;d++)for(const r of[Y-2,Y-1,Y+2,Y+3])if(tileAt(x+d,r)===ROAD&&(tileAt(x+d-3,r)!==ROAD||tileAt(x+d+3,r)!==ROAD))return true;return false;};
  const joinV=(X,y)=>{for(let d=-1;d<=1;d++)for(const c of[X-2,X-1,X+2,X+3])if(tileAt(c,y+d)===ROAD&&(tileAt(c,y+d-3)!==ROAD||tileAt(c,y+d+3)!==ROAD))return true;return false;};
  for(const k in ROAD_NAMES.h){const Y=+k,cz=(Y+1)*T;for(let x=0;x<MW;x++){if(!(tileAt(x,Y)===ROAD&&tileAt(x,Y+1)===ROAD)||isRoadLine(x,RL_X)||isRoadLine(x-1,RL_X)||isRoadLine(x+1,RL_X)||joinH(x,Y))continue;
    const x0=x*T,x1=x0+T;divBoxes.push({x0,x1,z0:cz-3.5,z1:cz+3.5,y0:0,y1:4,c:'#bdb6a5',roof:'#5f8f3c'});ob(x0,cz-3.5,x1,cz+3.5);
    divQ.push(wallQuad(x0,cz-3.6,x1,cz-3.6,0,4,[0,0,-1],[0,0,3,1]),wallQuad(x1,cz+3.6,x0,cz+3.6,0,4,[0,0,1],[0,0,3,1]));
    if(H(x,Y,210)<0.7)shrubs.push([x0+T/2+(H(x,Y,211)-.5)*16,cz]);}}
  for(const k in ROAD_NAMES.v){const X=+k,cx=(X+1)*T;for(let y=0;y<MH;y++){if(!(tileAt(X,y)===ROAD&&tileAt(X+1,y)===ROAD)||isRoadLine(y,RL_Y)||isRoadLine(y-1,RL_Y)||isRoadLine(y+1,RL_Y)||joinV(X,y))continue;
    const z0=y*T,z1=z0+T;divBoxes.push({x0:cx-3.5,x1:cx+3.5,z0,z1,y0:0,y1:4,c:'#bdb6a5',roof:'#5f8f3c'});ob(cx-3.5,z0,cx+3.5,z1);
    divQ.push(wallQuad(cx-3.6,z1,cx-3.6,z0,0,4,[-1,0,0],[0,0,3,1]),wallQuad(cx+3.6,z0,cx+3.6,z1,0,4,[1,0,0],[0,0,3,1]));
    if(H(X,y,212)<0.7)shrubs.push([cx,z0+T/2+(H(X,y,213)-.5)*16]);}}
  const dm=new THREE.Mesh(boxesGeometry(divBoxes,false),new THREE.MeshLambertMaterial({vertexColors:true}));dm.receiveShadow=true;scene.add(dm);
  scene.add(new THREE.Mesh(quadsGeometry(divQ),R3.stripeMat));
  const q=new THREE.Quaternion(),ps=new V3(),sc=new V3(),SM=[],SC=[];
  shrubs.forEach(([x,z],k)=>{const h=H(k,3,214);ps.set(x,0,z);sc.set(0.8+h*0.6,0.7+h*0.5,0.8+h*0.6);q.setFromAxisAngle(new V3(0,1,0),h*6);SM.push(new THREE.Matrix4().compose(ps,q,sc));
    SC.push(new THREE.Color(LK.ok?(h<0.13?0xc2568f:h<0.24?0xc9a03a:h<0.65?0x58803a:0x466f30):h<0.15?0xe84393:h<0.3?0xf1c40f:h<0.65?0x3a8a34:0x2e7d32));});
  if(SM.length)L().chunkInst(scene,LK.ok?LK.clump([[0,9,0,5.6],[5,7.5,1.5,4.2],[-4.6,7.2,-1.2,4.4]],1):new THREE.IcosahedronGeometry(6,0).translate(0,8,0),LK.ok?LK.shrubMat:new THREE.MeshLambertMaterial({color:0xffffff}),SM,{colors:SC,name:'shrubs'});

  // electric poles on the footpath edge, with sagging, tangled cables between them
  const poles=[],pb=[];
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){if(!sideLike(tileAt(x,y))||southBank(x+.5,y+.5)&&H(x,y,215)<0.6)continue;
    const dirs=[[0,-1],[0,1],[-1,0],[1,0]];for(const [dx,dy] of dirs){if(!roadLike(tileAt(x+dx,y+dy)))continue;
      const along=dx===0?x:y;if(along%3!==0)continue;const px=(x+.5)*T+dx*17,pz=(y+.5)*T+dy*17;poles.push({x:px,z:pz,o:dx===0?'h':'v',dx,dy});break;}}
  const PH=112; // 8 m electric poles
  for(const p of poles){pb.push(B(3,PH,3,p.x,0,p.z,'#8d8d8d'));obc(p.x,p.z,4,4);const along=p.o==='h';pb.push(along?B(24,2,2,p.x,PH-6,p.z,'#6d6d6d'):B(2,2,24,p.x,PH-6,p.z,'#6d6d6d'));
    if(((p.o==='h'?p.x:p.z)/T|0)%6<3){const hx=p.x+p.dx*20,hz=p.z+p.dy*20;pb.push(B(p.dx?20:2,1.8,p.dy?20:2,p.x+p.dx*10,PH-34,p.z+p.dy*10,'#5d6468'));R3.tubes.push({x0:hx-(p.dx?5:2.5),x1:hx+(p.dx?5:2.5),z0:hz-(p.dy?5:2.5),z1:hz+(p.dy?5:2.5),y0:PH-36.5,y1:PH-34.5,c:'#fff3c4'});(R3.lampPts=R3.lampPts||[]).push([hx,PH-37,hz]);} // street lamp on the pole
    pb.push(B(5,4,5,p.x,PH-14,p.z,'#1b1b1b'));if(H(p.x|0,p.z|0,216)<0.12)pb.push(B(8,10,7,p.x+(along?0:6),PH-30,p.z+(along?6:0),'#5f6a6a'));} // cable knots, transformers
  const pm=new THREE.Mesh(boxesGeometry(pb,false),new THREE.MeshLambertMaterial({vertexColors:true}));pm.castShadow=true;scene.add(pm);
  // connect neighbouring poles on the same side of a street, plus some spans across the street
  const wires=[];const seg=(a,b,sag,dy0)=>{const N=8;let px=a.x,py=a.y,pz=a.z;for(let k=1;k<=N;k++){const t=k/N;const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t-sag*4*t*(1-t)+dy0;
    wires.push(px,py,pz,x,y,z);px=x;py=y;pz=z;}};
  const key=p=>Math.round(p.x/8)+','+Math.round(p.z/8);const grid=new Map();for(const p of poles){const k=Math.floor(p.x/200)+','+Math.floor(p.z/200);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p);}
  const near=p=>{const out=[];const gx=Math.floor(p.x/200),gz=Math.floor(p.z/200);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=grid.get((gx+a)+','+(gz+b));if(l)out.push(...l);}return out;};
  for(const p of poles){for(const o of near(p)){if(o===p||o.x<p.x||(o.x===p.x&&o.z<=p.z))continue;const dx=Math.abs(o.x-p.x),dz=Math.abs(o.z-p.z);
      const same=(p.o==='h'&&dz<6&&dx>40&&dx<3.4*T)||(p.o==='v'&&dx<6&&dz>40&&dz<3.4*T);
      const across=(p.o==='h'&&o.o==='h'&&dx<10&&dz>60&&dz<3.2*T&&H(p.x|0,p.z|0,217)<0.45)||(p.o==='v'&&o.o==='v'&&dz<10&&dx>60&&dx<3.2*T&&H(p.x|0,p.z|0,218)<0.45);
      if(!same&&!across)continue;const n=across?2:3+Math.floor(H(p.x|0,o.z|0,219)*3);
      for(let c=0;c<n;c++){const a={x:p.x+(c-1)*1.5,y:PH-6-c*2.2,z:p.z},b={x:o.x+(c-1)*1.5,y:PH-6-c*2.2,z:o.z};seg(a,b,6+c*3+H(c,p.x|0,220)*8,0);}}}
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wires,3));
  R3.wireMat=new THREE.LineBasicMaterial({color:0x141414});scene.add(new THREE.LineSegments(wg,R3.wireMat));
  R3.poles=poles;

  buildFlyover(scene);
}

// ---------- CDA Avenue flyover: a 2-lane road deck with ramps at both ends, the metro line on top (pillars stand in the median) ----------
function buildFlyover(scene){
  const {B,boxesGeometry}=L();const VX=FLY.x,VY0=FLY.z0,VY1=FLY.z1,DH=150,hw=FLY.hw,E=hw+4; // deck edge
  const P=[],C=[],col=(c)=>new THREE.Color(c);
  const quad=(a,b,c,d,cc)=>{const k=col(cc);for(const v of[a,b,c,a,c,d]){P.push(...v);C.push(k.r,k.g,k.b);}};
  const step=T/4,N=Math.ceil((VY1-VY0)/step);
  for(let k=0;k<N;k++){const z0=VY0+k*step,z1=Math.min(VY1,z0+step),h0=flyH(VX,z0),h1=flyH(VX,z1),b0=h0<40?0:h0-9,b1=h1<40?0:h1-9,lo=h0<40;
    const tp=(x,h,z)=>[x,h,z];
    quad(tp(VX-E,h0+0.2,z0),tp(VX+E,h0+0.2,z0),tp(VX+E,h1+0.2,z1),tp(VX-E,h1+0.2,z1),'#3b3b3d');                          // asphalt
    for(const sx of[-1,1]){const xi=VX+sx*(hw-4),xo=VX+sx*E,xm=VX+sx*4.5;
      quad(tp(xi-0.8,h0+0.5,z0),tp(xi+0.8,h0+0.5,z0),tp(xi+0.8,h1+0.5,z1),tp(xi-0.8,h1+0.5,z1),'#e8e8e8');                  // edge line
      quad(tp(xo,b0,z0),tp(xo,h0+8,z0),tp(xo,h1+8,z1),tp(xo,b1,z1),lo?'#b9b2a3':'#c9c4b8');                                // outer wall / girder face
      quad(tp(xo-sx*2,h0,z0),tp(xo-sx*2,h0+8,z0),tp(xo-sx*2,h1+8,z1),tp(xo-sx*2,h1,z1),'#d8d3c6');                         // parapet inside
      quad(tp(xo,h0+8,z0),tp(xo-sx*2,h0+8,z0),tp(xo-sx*2,h1+8,z1),tp(xo,h1+8,z1),'#e5e0d3');                               // parapet top
      quad(tp(xm,h0,z0),tp(xm,h0+5,z0),tp(xm,h1+5,z1),tp(xm,h1,z1),'#cfcabd');}                                           // median barrier sides
    quad(tp(VX-4.5,h0+5,z0),tp(VX+4.5,h0+5,z0),tp(VX+4.5,h1+5,z1),tp(VX-4.5,h1+5,z1),'#e2ddd0');                          // median top
    if(!lo)quad(tp(VX-E,b0,z0),tp(VX-E,b0,z1),tp(VX+E,b1,z1),tp(VX+E,b0,z0),'#a9a396');                                    // underside
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();
  const dm=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));dm.castShadow=true;dm.receiveShadow=true;dm.name='flyover';scene.add(dm);
  // pillars in the median carry the road deck and, higher up, the metro beam; none on the crossings or the railway
  const vb=[];FLY.pillars=[];
  vb.push(B(44,8,VY1-VY0+4*T,VX,DH,(VY0+VY1)/2,'#c9c4b8'),B(3,10,VY1-VY0+4*T,VX-21,DH+8,(VY0+VY1)/2,'#b0aa9c'),B(3,10,VY1-VY0+4*T,VX+21,DH+8,(VY0+VY1)/2,'#b0aa9c'));
  for(let z=VY0-T;z<VY1+2*T;z+=3*T){const zr=Math.floor(z/T);if(Math.abs(z/T-RAIL_ROW-0.5)<1.2||isRoadLine(zr,RL_Y)||isRoadLine(zr-1,RL_Y)||isRoadLine(zr+1,RL_Y)||tileAt(FLY.x/T-1|0,zr)!==ROAD)continue;
    const h=flyH(VX,z);vb.push(B(8,DH,8,VX,0,z,'#bdb8ad'),B(52,10,16,VX,DH-10,z,'#aaa496'));FLY.pillars.push(z);
    if(h>=40){vb.push(B(14,h-9,14,VX,0,z,'#b5b0a4'),B(2*E,7,14,VX,h-16,z,'#a9a396'));obc(VX,z,16,16);}}
  // painted pillars, rickshaw-art style
  if(typeof LK!=='undefined'&&LK.ok){const t=canvasTex(512,256,g=>{for(let c=0;c<4;c++){const X=c*128;g.save();g.translate(X,0);g.beginPath();g.rect(0,0,128,256);g.clip();
      const gr=g.createLinearGradient(0,0,0,256);[['#f6a623','#c0392b'],['#1f7a8c','#0b3954'],['#f4d35e','#2a7f4f'],['#8e3b8a','#2b1a4f']][c].forEach((q,i)=>gr.addColorStop(i,q));g.fillStyle=gr;g.fillRect(0,0,128,256);
      if(c===0){g.fillStyle='#ffe9a8';g.beginPath();g.arc(64,86,30,0,7);g.fill();g.fillStyle='#14505c';g.fillRect(0,170,128,86);g.strokeStyle='rgba(255,233,168,.6)';g.lineWidth=3;for(let k=0;k<5;k++){g.beginPath();g.moveTo(34-k*4,182+k*14);g.lineTo(94+k*4,182+k*14);g.stroke();}
        g.fillStyle='#3b1d10';g.beginPath();g.moveTo(12,160);g.quadraticCurveTo(64,200,118,156);g.quadraticCurveTo(64,182,12,160);g.fill();g.fillStyle='#fff3e0';g.beginPath();g.moveTo(62,80);g.lineTo(62,166);g.lineTo(104,150);g.fill();}
      const fl=(x,y,r,a,b)=>{g.fillStyle=a;for(let k=0;k<8;k++){const q=k*Math.PI/4;g.beginPath();g.ellipse(x+Math.cos(q)*r*.6,y+Math.sin(q)*r*.6,r*.5,r*.26,q,0,7);g.fill();}g.fillStyle=b;g.beginPath();g.arc(x,y,r*.28,0,7);g.fill();};
      if(c===1){for(let k=0;k<3;k++){const y=70+k*56,d=k%2?-1:1;g.save();g.translate(64,y);g.scale(d,1);g.fillStyle=['#ff9f1c','#e8f1f2','#e84855'][k];g.beginPath();g.ellipse(0,0,36,16,0,0,7);g.fill();g.beginPath();g.moveTo(-30,0);g.lineTo(-54,-16);g.lineTo(-54,16);g.fill();g.fillStyle='#111';g.beginPath();g.arc(22,-4,3.5,0,7);g.fill();g.restore();}}
      if(c===2){g.strokeStyle='#1b5e36';g.lineWidth=5;g.beginPath();g.moveTo(64,250);g.quadraticCurveTo(40,170,64,80);g.moveTo(58,190);g.quadraticCurveTo(90,170,98,140);g.stroke();fl(64,72,40,'#d62839','#ffd166');fl(98,138,26,'#f72585','#fff');fl(34,168,24,'#ff7b00','#fff');}
      if(c===3){for(let k=0;k<9;k++){const a=-Math.PI+k*Math.PI/8;g.save();g.translate(64,170);g.rotate(a+Math.PI/2);g.fillStyle='#17a398';g.beginPath();g.ellipse(0,-70,13,44,0,0,7);g.fill();g.fillStyle='#ffd23f';g.beginPath();g.arc(0,-96,9,0,7);g.fill();g.fillStyle='#1b2a8a';g.beginPath();g.arc(0,-96,5,0,7);g.fill();g.restore();}g.fillStyle='#1b4fa0';g.beginPath();g.ellipse(64,190,15,36,0,0,7);g.fill();g.beginPath();g.arc(64,146,11,0,7);g.fill();}
      g.strokeStyle='#ffe066';g.lineWidth=7;g.strokeRect(5,5,118,246);g.restore();}}),P=[],N=[],U_=[],I=[];let q=0;FLY.big=[];
    for(const z of FLY.pillars){const h=flyH(VX,z);if(h<40)continue;FLY.big.push(z);const y0=5,y1=Math.min(h-18,37);for(const [nx,nz] of[[1,0],[-1,0],[0,1],[0,-1]]){const b=P.length/3,u=(q++%4)/4,rx=nz,rz=-nx;
        for(const [s_,y] of[[-1,y0],[1,y0],[1,y1],[-1,y1]]){P.push(VX+nx*7.15+rx*6.6*s_,y,z+nz*7.15+rz*6.6*s_);N.push(nx,0,nz);U_.push(u+(s_>0?0.25:0),y===y0?0:1);}I.push(b,b+1,b+2,b,b+2,b+3);}}
    if(P.length){const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g2.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g2.setAttribute('uv',new THREE.Float32BufferAttribute(U_,2));g2.setIndex(I);const pm=new THREE.Mesh(g2,new THREE.MeshLambertMaterial({map:t}));pm.receiveShadow=true;scene.add(pm);}
    R3.pillarAt=(x,z)=>Math.abs(x-VX)<14&&FLY.big.some(p=>Math.abs(p-z)<14);}
  // two metro stations (platform + roof); their legs stand on the footpaths, clear of the road
  for(const sz of[98.5*T,120.5*T]){vb.push(B(236,4,4*T,VX,DH+66,sz,'#d35400'),B(228,10,4*T,VX,DH,sz,'#e5e0d3'));
    for(const sx of[-1,1])for(const dz of[-0.3*T,0.9*T]){const lx=VX+sx*108,lz=sz+dz;if(tileAtP(lx,lz)===ROAD)continue;vb.push(B(8,DH,8,lx,0,lz,'#bdb8ad'));obc(lx,lz,8,8);}}
  // street lamps on the flyover parapets
  for(let z=VY0+T;z<VY1;z+=2*T){const h=flyH(VX,z);for(const sx of[-1,1]){const x=VX+sx*(E-1);vb.push(B(1.6,34,1.6,x,h+8,z,'#7f8c8d'),B(10,1.4,2.4,x-sx*5,h+41,z,'#7f8c8d'),B(4,1.4,3,x-sx*9,h+40,z,'#fff6d5'));(R3.flyLamps=R3.flyLamps||[]).push([x-sx*9,h+39,z]);}}
  const vm=new THREE.Mesh(boxesGeometry(vb,false),new THREE.MeshLambertMaterial({vertexColors:true}));vm.castShadow=true;vm.receiveShadow=true;scene.add(vm);
  // little metro train running on top
  const mt=new THREE.Group();for(let k=0;k<3;k++){const m=new THREE.Mesh(boxesGeometry([B(40,50,150,0,0,0,'#eceff1'),B(41,14,144,0,24,0,'#22303a'),B(41,4,150,0,10,0,'#c0392b')],false),new THREE.MeshLambertMaterial({vertexColors:true}));m.position.z=(k-1)*154;m.castShadow=true;mt.add(m);}
  mt.position.set(VX,DH+8,VY0+260);scene.add(mt);R3.metro={g:mt,z:VY0+260,dir:1,y0:VY0+240,y1:VY1-240,wait:0};
}

// ---------- 1d. barricades: orange plastic road barriers where a road runs into open water ----------
function barricadeGeo(){const {B,boxesGeometry}=L();const O='#ff7a1a',K='#1c1c1c',W_=22,H_=11,b=[];
  b.push(B(W_,1.4,1.4,0,H_-1.4,0,O),B(W_,1.4,1.4,0,2.2,0,O),B(1.6,H_-1,1.6,-W_/2+0.8,1,0,O),B(1.6,H_-1,1.6,W_/2-0.8,1,0,O)); // frame
  for(let k=0;k<7;k++)b.push(B(0.9,4.6,1.1,-W_/2+3.2+k*2.6,3.6,0,O));                                                    // slats
  for(let k=0;k<6;k++)b.push(B((W_-4)/6,2,1.5,-W_/2+2+(k+0.5)*(W_-4)/6,8.2,0,k%2?'#f4f4f4':'#d62828'));                // red & white strip
  for(const x of[-W_/2+3.5,W_/2-3.5])b.push(B(2.4,3,1.8,x,0,0,K),B(2,1,6,x,0,0,K));                                     // black feet
  return boxesGeometry(b,false);}
function buildBarricades(scene){
  const spots=[];
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)for(const [dx,dy] of[[1,0],[-1,0],[0,1],[0,-1]]){if(!roadEndsAtWater(x,y,dx,dy))continue;
    const ex=(x+.5+dx*0.5)*T-dx*7,ez=(y+.5+dy*0.5)*T-dy*7,a=dx?Math.PI/2:0;                  // 7 units back from the edge, across the road
    for(const o of[-12,12])spots.push([ex+(dx?0:o),ez+(dx?o:0),a+(H(x,y,260+o)-.5)*0.12]);
    ob(Math.min(ex,ex)-(dx?3:T/2),ez-(dx?T/2:3),ex+(dx?3:T/2),ez+(dx?T/2:3));}                  // you can't drive through
  R3.barricades=spots.length;if(!spots.length)return;
  const sc_=new THREE.Matrix4().makeScale(1.3,1.3,1.3),BM=spots.map(([x,z,a])=>new THREE.Matrix4().makeRotationY(a).multiply(sc_).setPosition(x,0,z));
  L().chunkInst(scene,barricadeGeo(),new THREE.MeshLambertMaterial({vertexColors:true}),BM,{name:'barricades'});
}

// ---------- 1e. boundary walls: army base (concrete wall + barbed wire) and airport (security fence) ----------
function buildWalls3(scene){
  const {boxesGeometry}=L();const solid=[],fence=[];
  for(const w of WALLS){const {x,y,dx,dy,army}=w;const o=3; // just inside the edge
    let x0,x1,z0,z1;if(dx){const ex=dx>0?(x+1)*T-o:x*T+o;x0=ex-2;x1=ex+2;z0=y*T;z1=(y+1)*T;}else{const ez=dy>0?(y+1)*T-o:y*T+o;z0=ez-2;z1=ez+2;x0=x*T;x1=(x+1)*T;}
    ob(x0,z0,x1,z1);
    if(w.garm){solid.push({x0,x1,z0,z1,y0:0,y1:30,c:'#b5643c'},{x0:x0-0.8,x1:x1+0.8,z0:z0-0.8,z1:z1+0.8,y0:30,y1:32,c:'#d9d2c2'}); // brick boundary wall with a white coping
      const px=dx?(x0+x1)/2:x*T,pz=dx?y*T:(z0+z1)/2;solid.push({x0:px-2.4,x1:px+2.4,z0:pz-2.4,z1:pz+2.4,y0:0,y1:33,c:'#a4553a'});}
    else if(army){solid.push({x0,x1,z0,z1,y0:0,y1:34,c:'#cfc8b6'},{x0:x0-0.8,x1:x1+0.8,z0:z0-0.8,z1:z1+0.8,y0:34,y1:36,c:'#8d8778'},{x0:x0-0.4,x1:x1+0.4,z0:z0-0.4,z1:z1+0.4,y0:0,y1:2.5,c:'#7d776a'});
      const px=dx?(x0+x1)/2:x*T,pz=dx?y*T:(z0+z1)/2;solid.push({x0:px-2.6,x1:px+2.6,z0:pz-2.6,z1:pz+2.6,y0:0,y1:37,c:'#bdb6a3'});
      for(let k=0;k<3;k++)solid.push(dx?{x0:(x0+x1)/2-0.3,x1:(x0+x1)/2+0.3,z0,z1,y0:38+k*2,y1:38.5+k*2,c:'#4a4a4a'}:{x0,x1,z0:(z0+z1)/2-0.3,z1:(z0+z1)/2+0.3,y0:38+k*2,y1:38.5+k*2,c:'#4a4a4a'}); // barbed wire
      for(const t_ of[0.25,0.75]){const qx=dx?(x0+x1)/2:x0+(x1-x0)*t_,qz=dx?z0+(z1-z0)*t_:(z0+z1)/2;solid.push({x0:qx-0.4,x1:qx+0.4,z0:qz-0.4,z1:qz+0.4,y0:36,y1:44,c:'#4a4a4a'});}}
    else{solid.push({x0:x0+1,x1:x1-1,z0:z0+1,z1:z1-1,y0:0,y1:6,c:'#b9b4a8'});if(dx){x0+=1.6;x1-=1.6;}else{z0+=1.6;z1-=1.6;}
      fence.push({x0,x1,z0,z1,y0:6,y1:34,c:'#ffffff'});
      for(const t_ of[0,0.5]){const qx=dx?(x0+x1)/2:x0+(x1-x0)*t_,qz=dx?z0+(z1-z0)*t_:(z0+z1)/2;solid.push({x0:qx-0.8,x1:qx+0.8,z0:qz-0.8,z1:qz+0.8,y0:0,y1:36,c:'#6d7378'});}
      solid.push({x0,x1,z0,z1,y0:34,y1:35,c:'#6d7378'});}}
  R3.walls=WALLS.length;if(!WALLS.length)return;
  const m=new THREE.Mesh(boxesGeometry(solid,false),new THREE.MeshLambertMaterial({vertexColors:true}));m.castShadow=true;m.receiveShadow=true;scene.add(m);
  if(fence.length){const fm=new THREE.Mesh(boxesGeometry(fence,false),new THREE.MeshLambertMaterial({color:0x8e979c,transparent:true,opacity:0.38,depthWrite:false}));scene.add(fm);}
}

// ---------- 1b1. raised bridges: deck with lanes, railings, lamp posts and concrete piers standing in the river ----------
function buildBridges3(scene){
  if(typeof BRIDGES==='undefined'||!BRIDGES.length)return;const {paintGeo,mergeGeos}=L();const deck=[],grey=[];const dp=[],du=[],dn=[],di=[];let n=0;
  const quad=(a,b,c,d,nx,ny,nz,ua,ub,va,vb)=>{for(const p of[a,b,c,d]){dp.push(...p);dn.push(nx,ny,nz);}du.push(ua,va,ub,va,ub,vb,ua,vb);di.push(n,n+1,n+2,n,n+2,n+3);n+=4;};
  const box=(x0,y0,z0,x1,y1,z1,c)=>grey.push(paintGeo(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),c));
  const seg=(xa,ya,xb,yb,z,w,h,c)=>{const L_=Math.hypot(xb-xa,yb-ya);grey.push(paintGeo(new THREE.BoxGeometry(L_,h,w).rotateZ(Math.atan2(yb-ya,xb-xa)).translate((xa+xb)/2,(ya+yb)/2+h/2,z),c));};
  for(const b of BRIDGES){const Z0=b.y0*T,Z1=(b.y1+1)*T,lanes=b.y1-b.y0+1,S=Math.max(8,Math.ceil((b.S1-b.S0)/12)),dx=(b.S1-b.S0)/S;
    for(let k=0;k<S;k++){const xa=b.S0+k*dx,xb=xa+dx,ya=deckAt(b,xa),yb=deckAt(b,xb),ua=(xa-b.S0)/T,ub=(xb-b.S0)/T,land=xa+dx/2<b.X0||xa+dx/2>b.X1,TH=land?Math.max(ya,yb)+1:6; // on land the sides go down to the ground (an embankment wall)
      const ny=dx/Math.hypot(dx,yb-ya),nx=-(yb-ya)/Math.hypot(dx,yb-ya);
      quad([xa,ya+0.3,Z1],[xb,yb+0.3,Z1],[xb,yb+0.3,Z0],[xa,ya+0.3,Z0],nx,ny,0,ua,ub,0,1);                                 // road surface
      quad([xa,ya-TH,Z0],[xb,yb-TH,Z0],[xb,yb-TH,Z1],[xa,ya-TH,Z1],0,-1,0,ua,ub,0.02,0.03);                                 // underside
      for(const [z,s] of[[Z0,-1],[Z1,1]]){const za=z+s*0.01;quad(s>0?[xa,ya-TH,za]:[xb,yb-TH,za],s>0?[xb,yb-TH,za]:[xa,ya-TH,za],s>0?[xb,yb+0.3,za]:[xa,ya+0.3,za],s>0?[xa,ya+0.3,za]:[xb,yb+0.3,za],0,0,s,0,0.1,0.02,0.03);}
      // railings: a low concrete kerb and a steel rail on posts, along both outer edges
      for(const [z,s] of[[Z0+1.5,1],[Z1-1.5,-1]]){seg(xa,ya,xb,yb,z,3,2.5,'#bdbab2');seg(xa,ya+14,xb,yb+14,z,1.4,1.4,'#d8dde0');seg(xa,ya+8,xb,yb+8,z,0.8,0.8,'#aeb4b8');}
      if(k%2===0)for(const z of[Z0+1.5,Z1-1.5])box(xa-0.6,ya,z-0.6,xa+0.6,ya+15,z+0.6,'#aeb4b8');}
    // piers: pairs of round columns under the deck wherever it is high enough, standing in the water
    for(let x=b.X0+T*0.8;x<b.X1-T*0.5;x+=2.4*T){const h=deckAt(b,x)-6;if(h<12)continue;
      for(const z of[Z0+T*0.55,Z1-T*0.55])grey.push(paintGeo(new THREE.CylinderGeometry(3.4,3.8,h+12,10).translate(x,(h-12)/2,z),'#9c9a93'));
      box(x-4,h-4,Z0+3,x+4,h,Z1-3,'#8f8d86');}
    // lamp posts on the railing every few tiles
    for(let x=b.S0+T;x<b.S1-T*0.5;x+=3*T){const y=deckAt(b,x),z=(Math.round((x-b.S0)/(3*T))%2)?Z0+1.5:Z1-1.5,s=z<(Z0+Z1)/2?1:-1;
      box(x-0.8,y,z-0.8,x+0.8,y+70,z+0.8,'#6d7378');box(x-1,y+68,z,x+1,y+70,z+s*14,'#6d7378');box(x-2.2,y+65.6,z+s*12,x+2.2,y+68,z+s*16,'#fff4c4');}
    b.lanes=lanes;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(dp,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(dn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(du,2));g.setIndex(di);
  const tex=canvasTex(128,256,(c,w,h)=>{c.fillStyle='#45464d';c.fillRect(0,0,w,h);c.fillStyle='rgba(0,0,0,.18)';for(let k=0;k<160;k++)c.fillRect(Math.random()*w,Math.random()*h,2,2);
    c.fillStyle='#9d9b94';c.fillRect(0,0,w,10);c.fillRect(0,h-10,w,10);                       // the side strips on the deck
    c.fillStyle='rgba(255,220,120,.8)';c.fillRect(8,h/2-2,56,4);                               // centre line (dashed along the bridge)
    c.fillStyle='rgba(255,255,255,.6)';c.fillRect(8,h/4-1.5,40,3);c.fillRect(8,h*3/4-1.5,40,3);},true);
  // the V coordinate goes across the deck once per bridge: lane lines sit at 1/4, 1/2, 3/4 of its width
  const dm=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:tex,side:THREE.DoubleSide}));dm.receiveShadow=true;dm.castShadow=true;scene.add(dm);
  const gm=new THREE.Mesh(mergeGeos(grey),new THREE.MeshLambertMaterial({vertexColors:true}));gm.castShadow=true;gm.receiveShadow=true;scene.add(gm);
  R3.bridges3=BRIDGES.length;
}

// ---------- 1b0. dense paras: two small homes on every tile (tin-shed bostee, colony houses, houses round a pond) ----------
// Built from plain quads (no hidden faces), merged per 20x20-tile chunk so the camera only draws the chunks it can see.
function buildDense3(scene){
  const F=L().FLOOR,CH=20,chunks=new Map(),c3=new THREE.Color();
  const walk=(x,y)=>{const t=tileAt(x,y);return t===SIDE||t===ROAD||t===DROAD||t===PARK||t===GRASS||t===MARKET;};
  const WALL_B=['#9ea7ad','#b08d57','#a0522d','#4f7fa8','#6b8f5e','#c48a8a','#8d8f86','#b9a27a'],ROOF_B=['#8a4b2a','#a0623d','#8f9aa3','#2f6db5','#b3b8bb','#7d8a91'];
  const WALL_C=['#e8d8b0','#cfe3d0','#f2c6b4','#c9d7ea','#f0e3a0','#e5c3d9','#f4f1ea','#d9c2a5','#bfe0dd','#f3b9a0'];
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const i=y*MW+x;if(map[i]!==BLD||PK(part[i])!==5)continue;
    const key=((x/CH)|0)+','+((y/CH)|0);let C=chunks.get(key);if(!C)chunks.set(key,C={p:[],n:[],c:[]});
    let ucx=0,ucy=0,ucz=0; // centre of the home being built: every quad is turned to face away from it (so only front faces are needed)
    const q=(a,b,c,d,col,shade=1)=>{
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
      const mx=(a[0]+c[0])/2-ucx,my=(a[1]+c[1])/2-ucy,mz=(a[2]+c[2])/2-ucz;if(nx*mx+ny*my+nz*mz<0){nx=-nx;ny=-ny;nz=-nz;const t_=b;b=d;d=t_;}
      c3.set(col);for(const v of[a,b,c,a,c,d]){C.p.push(v[0],v[1],v[2]);C.n.push(nx,ny,nz);const ao=v[1]<1?0.72*shade:shade;C.c.push(c3.r*ao,c3.g*ao,c3.b*ao);}};
    // which side faces the lane: the door goes there, and the tile is split into two homes side by side along that frontage
    let fx=0,fz=1;if(walk(x,y+1)){fx=0;fz=1;}else if(walk(x,y-1)){fx=0;fz=-1;}else if(walk(x+1,y)){fx=1;fz=0;}else if(walk(x-1,y)){fx=-1;fz=0;}
    const k=DENSE[i],hT=hash(x,y,86);
    // colony / pond-side houses: ONE proper building per tile (two flats per floor), 2-4 storeys, with balconies, window sunshades,
    // floor bands, a plinth, roof parapet, stair room and water tank. Sheds in the bostee stay two per tile.
    if(k===2||(k===3&&hT>=0.5)){const h=hash(x,y,82),h2=hash(x,y,83),nf=2+Math.floor(hash(x,y,87)*3),hw=nf*F;
      let x0,x1,z0,z1;x0=x*T+1.6;x1=(x+1)*T-1.6;z0=y*T+1.6;z1=(y+1)*T-1.6;ucx=(x0+x1)/2;ucz=(z0+z1)/2;ucy=hw*0.45;
      const wc=WALL_C[h*WALL_C.length|0],dk=col_(wc,0.72),bd=col_(wc,0.9),rl=['#f4f4f4','#6d6d6d','#c0392b','#2e7d32'][h2*4|0];
      const P=(u,v,yv)=>{if(fz){const xx=x0+(x1-x0)*u,zz=fz>0?z0+(z1-z0)*v:z1-(z1-z0)*v;return[xx,yv,zz];}
        const zz=z0+(z1-z0)*(fx>0?1-u:u),xx=fx>0?x0+(x1-x0)*v:x1-(x1-x0)*v;return[xx,yv,zz];};
      const Q=(a_,b_,c_,d_,col,sh)=>q(a_,b_,c_,d_,col,sh);
      const BX=(u0,u1,v0,v1,y0,y1,col,faces)=>{const sx=ucx,sy=ucy,sz=ucz,c=P((u0+u1)/2,(v0+v1)/2,(y0+y1)/2);ucx=c[0];ucy=c[1];ucz=c[2];
        if(faces.includes('f'))Q(P(u0,v1,y0),P(u1,v1,y0),P(u1,v1,y1),P(u0,v1,y1),col,1);
        if(faces.includes('t'))Q(P(u0,v0,y1),P(u0,v1,y1),P(u1,v1,y1),P(u1,v0,y1),col,1.05);
        if(faces.includes('b'))Q(P(u0,v0,y0),P(u1,v0,y0),P(u1,v1,y0),P(u0,v1,y0),col,0.6);
        if(faces.includes('s')){Q(P(u0,v0,y0),P(u0,v1,y0),P(u0,v1,y1),P(u0,v0,y1),col,0.85);Q(P(u1,v1,y0),P(u1,v0,y0),P(u1,v0,y1),P(u1,v1,y1),col,0.85);}
        ucx=sx;ucy=sy;ucz=sz;};
      // walls and roof
      Q(P(0,1,0),P(1,1,0),P(1,1,hw),P(0,1,hw),wc,1);Q(P(1,0,0),P(0,0,0),P(0,0,hw),P(1,0,hw),wc,0.8);
      Q(P(0,0,0),P(0,1,0),P(0,1,hw),P(0,0,hw),wc,0.9);Q(P(1,1,0),P(1,0,0),P(1,0,hw),P(1,1,hw),wc,0.9);
      Q(P(0,0,hw),P(0,1,hw),P(1,1,hw),P(1,0,hw),col_(wc,0.86),1);
      BX(-0.01,1.01,0.99,1.02,0,4,dk,'fts');                                                            // plinth
      for(const [u0,u1,v0,v1] of[[0,1,0.97,1],[0,1,0,0.03],[0,0.03,0,1],[0.97,1,0,1]])BX(u0,u1,v0,v1,hw,hw+6,bd,'fts'); // roof parapet
      // ground floor: door in the middle, a shop shutter or a window beside it
      Q(P(0.42,1.025,0),P(0.58,1.025,0),P(0.58,1.025,27),P(0.42,1.025,27),['#5a3d2b','#2e6b4f','#6d4c41','#37474f'][h2*4|0],1);
      BX(0.39,0.61,1,1.12,28,29.5,dk,'ft');                                                            // canopy over the door
      if(h<0.35)Q(P(0.08,1.025,0),P(0.36,1.025,0),P(0.36,1.025,26),P(0.08,1.025,26),'#8e9499',1);       // shop shutter
      else Q(P(0.12,1.025,13),P(0.32,1.025,13),P(0.32,1.025,28),P(0.12,1.025,28),'#30404a',1);
      Q(P(0.7,1.025,13),P(0.88,1.025,13),P(0.88,1.025,28),P(0.7,1.025,28),'#30404a',1);
      // upper floors: band, two windows with sunshades, a balcony with a railing in the middle
      for(let f=1;f<nf;f++){const y0=f*F;BX(-0.005,1.005,0.995,1.015,y0-1,y0+0.6,bd,'f');
        for(const [u0,u1] of[[0.1,0.3],[0.7,0.9]]){Q(P(u0,1.025,y0+12),P(u1,1.025,y0+12),P(u1,1.025,y0+30),P(u0,1.025,y0+30),'#2d3b44',1);BX(u0-0.03,u1+0.03,1,1.09,y0+31,y0+32.4,dk,'ft');}
        BX(0.36,0.64,1,1.14,y0,y0+1.6,bd,'ftb');BX(0.36,0.64,1.13,1.14,y0+1.6,y0+11,rl,'fs');
        BX(0.36,0.37,1.0,1.14,y0+1.6,y0+11,rl,'s');BX(0.63,0.64,1.0,1.14,y0+1.6,y0+11,rl,'s');
        Q(P(0.42,1.025,y0+1.6),P(0.58,1.025,y0+1.6),P(0.58,1.025,y0+26),P(0.42,1.025,y0+26),'#4e342e',1);   // balcony door
        if(h2>0.5){Q(P(-0.015,0.3,y0+14),P(-0.015,0.6,y0+14),P(-0.015,0.6,y0+28),P(-0.015,0.3,y0+28),'#2d3b44',1);}} // side window
      // roof: stair room and a water tank
      BX(0.06,0.34,0.08,0.42,hw,hw+F*0.75,bd,'fts');
      if(h2<0.7){const tc=h2<0.3?'#1d1d1d':'#2c6fbf';BX(0.62,0.86,0.12,0.36,hw+6,hw+20,tc,'fts');BX(0.64,0.84,0.14,0.34,hw,hw+6,'#777','fs');}
      continue;}
    for(let s_=0;s_<2;s_++){const h=hash(x*2+s_,y,82),h2=hash(x*2+s_,y,83);
      // local frame: a = along the frontage, f = towards the lane
      let x0,x1,z0,z1;if(fz){x0=x*T+s_*T/2+0.8;x1=x*T+(s_+1)*T/2-0.8;z0=y*T+1.5;z1=(y+1)*T-1.5;}else{z0=y*T+s_*T/2+0.8;z1=y*T+(s_+1)*T/2-0.8;x0=x*T+1.5;x1=(x+1)*T-1.5;}
      const shed=k===1||(k===3&&h2<0.5);ucx=(x0+x1)/2;ucz=(z0+z1)/2;
      const hw=shed?30+h*5:(k===2&&h2<0.55?F*2:F)+(k===2?0:-6),hf=shed?hw+5:hw,hb=hw; // shed: roof slopes down to the back
      const wc=shed?WALL_B[h*WALL_B.length|0]:WALL_C[h*WALL_C.length|0];ucy=hb*0.45;
      // corners: front edge is the side facing the lane
      const P=(u,v,yv)=>{ // u: 0..1 along frontage, v: 0 back .. 1 front
        if(fz){const xx=x0+(x1-x0)*u,zz=fz>0?z0+(z1-z0)*v:z1-(z1-z0)*v;return[xx,yv,zz];}
        const zz=z0+(z1-z0)*(fx>0?1-u:u),xx=fx>0?x0+(x1-x0)*v:x1-(x1-x0)*v;return[xx,yv,zz];};
      const flip=(fz<0||fx<0)?1:0; // keep quads facing outwards whatever the orientation
      const Q=(a,b,c,d,col,sh)=>{const sw=(fz>0||fx<0)?0:1;if(sw)q(d,c,b,a,col,sh);else q(a,b,c,d,col,sh);};
      // walls: front, back, two sides (side tops follow the roof slope)
      Q(P(0,1,0),P(1,1,0),P(1,1,hf),P(0,1,hf),wc,1);Q(P(1,0,0),P(0,0,0),P(0,0,hb),P(1,0,hb),wc,0.8);
      Q(P(0,0,0),P(0,1,0),P(0,1,hf),P(0,0,hb),wc,0.9);Q(P(1,1,0),P(1,0,0),P(1,0,hb),P(1,1,hf),wc,0.9);
      if(shed){const rc=ROOF_B[h2*ROOF_B.length|0],o=0.08;   // tin roof with a little overhang, and its front edge
        Q(P(-o,-o,hb+0.6),P(-o,1+o*2,hf+1.2),P(1+o,1+o*2,hf+1.2),P(1+o,-o,hb+0.6),rc,1);
        Q(P(-o,1+o*2,hf),P(1+o,1+o*2,hf),P(1+o,1+o*2,hf+1.2),P(-o,1+o*2,hf+1.2),rc,0.7);
        Q(P(0.3,1.02,0),P(0.7,1.02,0),P(0.7,1.02,24),P(0.3,1.02,24),h<0.5?'#3b2a20':'#2f5f8a',1);           // door
        if(h2>0.6)Q(P(0.1,1.02,15),P(0.25,1.02,15),P(0.25,1.02,21),P(0.1,1.02,21),'#1d2226',1);      // small window
      }else{const rc=col_(wc,0.86);
        Q(P(0,0,hw),P(0,1,hw),P(1,1,hw),P(1,0,hw),rc,1);                                               // flat roof
        Q(P(0,1,hw),P(1,1,hw),P(1,1,hw+5),P(0,1,hw+5),col_(wc,0.95),1);                                 // parapet front
        Q(P(0.32,1.02,0),P(0.68,1.02,0),P(0.68,1.02,27),P(0.32,1.02,27),['#5a3d2b','#2e6b4f','#6d4c41','#37474f'][h2*4|0],1); // door
        Q(P(0.25,1.25,29),P(0.75,1.25,29),P(0.75,1.02,29),P(0.25,1.02,29),col_(wc,0.75),1);              // sunshade over the door
        for(let f=0;f*F<hw-8;f++)if(f>0||h<0.5)Q(P(f?0.3:0.72,1.02,f*F+15),P(f?0.7:0.92,1.02,f*F+15),P(f?0.7:0.92,1.02,f*F+30),P(f?0.3:0.72,1.02,f*F+30),'#30404a',1); // windows
        if(h2<0.4){const tc=h2<0.2?'#1d1d1d':'#2c6fbf';Q(P(0.25,0.2,hw),P(0.25,0.55,hw),P(0.25,0.55,hw+12),P(0.25,0.2,hw+12),tc,0.8);Q(P(0.75,0.55,hw),P(0.75,0.2,hw),P(0.75,0.2,hw+12),P(0.75,0.55,hw+12),tc,0.8);
          Q(P(0.25,0.55,hw),P(0.75,0.55,hw),P(0.75,0.55,hw+12),P(0.25,0.55,hw+12),tc,1);Q(P(0.25,0.2,hw+12),P(0.25,0.55,hw+12),P(0.75,0.55,hw+12),P(0.75,0.2,hw+12),tc,1);} // water tank
      }
    }
  }
  const mat=new THREE.MeshLambertMaterial({vertexColors:true});let n=0;
  for(const C of chunks.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(C.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(C.n,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(C.c,3));g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;m.name='dense';scene.add(m);n+=C.p.length/9;}
  R3.denseTris=n;
}

// ---------- 1b1b. airport, cantonment and garments details (all made in code) ----------
function buildFacilities3(scene){
  const {paintGeo,mergeGeos,FLOOR}=L(),P=[],F=FLOOR;const g=(geo,c)=>P.push(paintGeo(geo,c));
  const box=(x0,y0,z0,x1,y1,z1,c,solid)=>{g(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),c);if(solid)ob(x0,z0,x1,z1);};
  const cyl=(x,z,r,h,c,y0=0,seg=12)=>g(new THREE.CylinderGeometry(r,r,h,seg).translate(x,y0+h/2,z),c);
  const sign=(txt,sub,x,y,z,w,rotY,bg,fg)=>{const tex=canvasTex(1024,180,(c,W_,H_)=>{c.fillStyle=bg;c.fillRect(0,0,W_,H_);c.fillStyle=fg;c.textAlign='center';
      c.font='900 70px Segoe UI, sans-serif';c.fillText(txt,W_/2,sub?84:112);if(sub){c.font='700 46px '+BN_FONT;c.fillText(sub,W_/2,150);}});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*180/1024),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.y=rotY;scene.add(m);};
  // ===== AIRPORT =====
  {const tx=(TERM.x0)*T,tz0=TERM.y0*T,tz1=(TERM.y1+1)*T,th=F*2;
    for(let k=0;k<3;k++){const z=(TERM.y0+0.9+k*3.5)*T;box(tx-1.6*T,th*0.45,z-7,tx,th*0.45+16,z+7,'#cfd4d8');box(tx-1.6*T-6,0,z-8,tx-1.6*T+2,th*0.45+18,z+8,'#9aa3a8'); // jet bridge + its head
      cyl(tx-1.2*T,z,2.2,th*0.45,'#7d868c');}
    sign('SHAH AMANAT INTERNATIONAL AIRPORT','শাহ আমানত আন্তর্জাতিক বিমানবন্দর',(TERM.x1+1)*T+1.5,th+24,(tz0+tz1)/2,(TERM.y1-TERM.y0+1)*T*0.95,Math.PI/2,'#0d3b66','#ffffff');
    box((TERM.x1+1)*T,th*0.55,tz0+10,(TERM.x1+1)*T+44,th*0.55+3,tz1-10,'#e9e9e6');                                        // drop-off canopy
    for(let z=tz0+20;z<tz1-10;z+=48)cyl((TERM.x1+1)*T+40,z,1.4,th*0.55,'#bfc5c9');
    // domestic terminal on the new land: sign, canopy and one jet bridge
    {const x0=TERM2.x0*T,x1=(TERM2.x1+1)*T,z1=(TERM2.y1+1)*T,zc=(TERM2.y0+TERM2.y1+1)/2*T;sign('DOMESTIC TERMINAL','অভ্যন্তরীণ টার্মিনাল',(x0+x1)/2,th+20,z1+1.5,(x1-x0)*0.9,0,'#0d3b66','#ffffff');
      box(x0+10,th*0.55,z1,x1-10,th*0.55+3,z1+40,'#e9e9e6');box(x0-1.6*T,th*0.45,zc-7,x0,th*0.45+16,zc+7,'#cfd4d8');cyl(x0-1.2*T,zc,2.2,th*0.45,'#7d868c');}
    // control tower: glass cab, roof, antenna; radar on a mast beside it
    const cx=(TOWER.x+.5)*T,cz=(TOWER.y+.5)*T,ch=F*7;g(new THREE.CylinderGeometry(19,15,14,10).translate(cx,ch+7,cz),'#2b5d7a');g(new THREE.CylinderGeometry(22,22,3,10).translate(cx,ch+15.5,cz),'#e8e8e8');
    cyl(cx,cz,0.7,40,'#d0d0d0',ch+17);box(cx-0.4,ch+52,cz-0.4,cx+0.4,ch+57,cz+0.4,'#e53935');
    cyl(cx+T*1.6,cz,1.2,80,'#9aa0a6');g(new THREE.BoxGeometry(4,9,22).rotateZ(-0.35).translate(cx+T*1.6+1,84,cz),'#e8e8e8');
    // runway edge lights, approach lights and a windsock
    const [ax,ay]=RWY.a,[bx,by]=RWY.b,len=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/len,uy=(by-ay)/len,w=RWY.w*T/2+6;
    for(let k=0;k<=len;k+=0.9)for(const s_ of[-1,1]){const px=(ax+ux*k)*T-uy*w*s_,pz=(ay+uy*k)*T+ux*w*s_;box(px-1,0,pz-1,px+1,2.4,pz+1,k<1.5||k>len-1.5?'#ff5252':'#fff3b0');}
    for(let k=1;k<=6;k++){const px=(ax-ux*k*0.8)*T,pz=(ay-uy*k*0.8)*T;cyl(px,pz,0.5,6,'#777');box(px-12*Math.abs(uy)-1,6,pz-12*Math.abs(ux)-1,px+12*Math.abs(uy)+1,7.5,pz+12*Math.abs(ux)+1,'#ffffff');}
    const wx=(ax+ux*len*0.5)*T+uy*(w+40),wz=(ay+uy*len*0.5)*T-ux*(w+40);cyl(wx,wz,0.6,50,'#bbb');g(new THREE.ConeGeometry(4,22,8,1,true).rotateZ(Math.PI/2).translate(wx+11,48,wz),'#ff7a1a');
    // fuel farm, baggage carts, ground power units
    for(const [fx,fz] of[[93.4,164.4],[93.4,166.2]])g(new THREE.CylinderGeometry(20,20,30,14).translate(fx*T,15,fz*T),'#eceff1'),ob(fx*T-20,fz*T-20,fx*T+20,fz*T+20);
    for(let k=0;k<6;k++){const bx_=(TERM.x0-3.6)*T+k*16,bz=(TERM.y1+1.6)*T;box(bx_,2,bz-4,bx_+12,7,bz+4,k%3===0?'#f4b400':'#6d7378');}
  }
  // ===== CANTONMENT =====
  {const A=ARMY;
    for(const [x,z] of[[A.x0+.6,A.y0+.6],[A.x1+.4,A.y0+.6],[A.x0+.6,A.y1+.4],[A.x1+.4,A.y1+.4]]){const px=x*T,pz=z*T;              // watchtowers in the corners
      for(const [a,b] of[[-6,-6],[6,-6],[-6,6],[6,6]])box(px+a-0.8,0,pz+b-0.8,px+a+0.8,60,pz+b+0.8,'#6b5d45');box(px-9,60,pz-9,px+9,62,pz+9,'#5d5140');
      box(px-9,62,pz-9,px+9,72,pz-8,'#6b6b4f');box(px-9,62,pz+8,px+9,72,pz+9,'#6b6b4f');box(px-10,74,pz-10,px+10,77,pz+10,'#4b5320');ob(px-7,pz-7,px+7,pz+7);}
    // flag pole + saluting dais at the parade ground
    cyl(104.9*T,17*T,0.8,110,'#d0d0d0');const fl=canvasTex(120,72,(c,w,h)=>{c.fillStyle='#006a4e';c.fillRect(0,0,w,h);c.fillStyle='#f42a41';c.beginPath();c.arc(w*0.45,h/2,h*0.3,0,7);c.fill();});
    const flag=new THREE.Mesh(new THREE.PlaneGeometry(34,20),new THREE.MeshLambertMaterial({map:fl,side:THREE.DoubleSide}));flag.position.set(104.9*T+17.5,98,17*T);scene.add(flag);
    box(103*T,0,22.75*T,107*T,8,23.6*T,'#c9bfa8',true);box(103*T,30,22.7*T,107*T,32,23.7*T,'#7a6f5a');for(const x of[103.1,106.9])cyl(x*T,23.2*T,1.2,30,'#d8d0bd');
    // firing range: earth berm at the end, target boards, firing shelter
    box(136*T,0,17*T,137*T,40,25*T,'#7a6648',true);for(let k=0;k<6;k++){const z=(17.7+k*1.33)*T;cyl(135.4*T,z,0.6,14,'#5d4a32');box(135.2*T,14,z-8,135.4*T+2,30,z+8,'#f2f2f2');cyl(135.4*T+2.2,z,4,0.4,'#d32f2f',22,10);}
    box(130.6*T,40,17*T,132*T,42,25*T,'#4b5320');for(const z of[17.2,20.9,24.8])cyl(131.9*T,z*T,1,40,'#5d5140');
    // mosque dome + minaret, water tower near HQ, guard booths at the gates
    g(new THREE.SphereGeometry(30,12,8,0,Math.PI*2,0,Math.PI/2).translate(105.95*T+24,F*1.6,24.95*T+24),'#e8e4d8');cyl(105*T+8,24*T+8,4,F*3,'#eeeae0');g(new THREE.ConeGeometry(5,14,8).translate(105*T+8,F*3+7,24*T+8),'#1e8449');
    for(const [x,z] of[[126.6,22]]){for(const [a,b] of[[-8,-8],[8,-8],[-8,8],[8,8]])box(x*T+a-1,0,z*T+b-1,x*T+a+1,70,z*T+b+1,'#7d868c');cyl(x*T,z*T,16,24,'#9aa3a8',70);}
    for(const w of WALLS)if(w.army&&!w.garm){} // (gates have no wall; booths are added where a road enters)
    for(let x=A.x0;x<=A.x1;x++)if(isRoadLine(x,RL_X)&&!isRoadLine(x-1,RL_X)&&DRIVE_OK(tileAt(x,A.y1+1))){const px=x*T-20,pz=(A.y1+1)*T-14;box(px-10,0,pz-10,px+10,40,pz+10,'#c9bfa8',true);box(px-12,40,pz-12,px+12,43,pz+12,'#4b5320');
      for(let k=0;k<6;k++)box(px+12+k*12,18,pz+6,px+24+k*12,21,pz+8,k%2?'#ffffff':'#d32f2f');}
    sign('CHATTOGRAM CANTONMENT','চট্টগ্রাম সেনানিবাস',106.5*T,46,(A.y1+1)*T+1,200,0,'#4b5320','#f5e6b8');
  }
  // ===== GARMENTS =====
  {const G=GARM;
    sign('BORNOAYAN GARMENTS LTD.','বর্ণায়ন গার্মেন্টস লিমিটেড',136*T,F*5+30,29*T-0.5,11*T,0,'#0d3b66','#ffffff');
    box(131*T,F*5,29*T-1,141*T,F*5+12,29*T,'#0b2b4a');for(const x of[131.5,140.5])box(x*T-1,F*5,29*T-1,x*T+1,F*5+30,29*T+1,'#333');
    for(const [x,z] of[[131,30],[139,36]])cyl(x*T,z*T,14,20,'#2e6db4',F*5);                                                     // water tanks on the roofs
    for(let k=0;k<8;k++)box((130.4+k*1.4)*T,F*5,32.6*T,(130.4+k*1.4)*T+14,F*5+8,32.6*T+10,'#cfd4d8');                          // AC units
    box(128.3*T,0,38.4*T,129.6*T,26,40.4*T,'#8d8d84',true);box(128.2*T,26,38.3*T,129.7*T,28,40.5*T,'#555');                    // generator room
    box(146*T-20,0,36*T-14,146*T-4,30,36*T+14,'#e8e2d0',true);box(146*T-22,30,36*T-16,146*T-2,33,36*T+16,'#a4553a');            // security booth at the east gate
  }
  const m=new THREE.Mesh(mergeGeos(P),new THREE.MeshLambertMaterial({vertexColors:true}));m.castShadow=true;m.receiveShadow=true;scene.add(m);
}

// ---------- 1b2. Kotwali Thana: blue sign board over the door, a flag pole and a gate with a boom barrier ----------
function buildPoliceStation(scene){
  if(typeof P_POLICE==='undefined')return;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(let i=0;i<MW*MH;i++)if(part[i]===P_POLICE){const x=i%MW,y=i/MW|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  if(x0>x1)return;const {boxesGeometry}=L(),F=L().FLOOR,fz=(y1+1)*T,cx=(x0+x1+1)/2*T,bx=[];
  const tex=canvasTex(1024,160,(g,w,h)=>{g.fillStyle='#123a8c';g.fillRect(0,0,w,h);g.strokeStyle='#ffd54f';g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);
    g.fillStyle='#fff';g.textAlign='center';g.font='700 62px '+BN_FONT;g.fillText('কোতোয়ালী থানা',w/2,72);g.font='900 44px Segoe UI, sans-serif';g.fillText('KOTWALI POLICE STATION',w/2,132);});
  const sw=(x1-x0+1)*T*0.8,sign=new THREE.Mesh(new THREE.PlaneGeometry(sw,sw*160/1024),new THREE.MeshBasicMaterial({map:tex}));
  sign.position.set(cx,F*1.05,fz+1.2);scene.add(sign);
  bx.push({x0:cx-sw/2-1,x1:cx+sw/2+1,z0:fz,z1:fz+1,y0:F*1.05-sw*80/1024-1,y1:F*1.05+sw*80/1024+1,c:'#0b2457'});
  bx.push({x0:cx-30,x1:cx+30,z0:fz,z1:fz+14,y0:F*0.9,y1:F*0.9+2,c:'#d8d2c4'});                       // porch roof over the door
  for(const s of[-1,1])bx.push({x0:cx+s*28-1.5,x1:cx+s*28+1.5,z0:fz+11,z1:fz+14,y0:0,y1:F*0.9,c:'#efe9dc'});
  // flag pole in the yard with the national flag
  const px=(x1+1)*T+T*0.5,pz=(y1+1)*T+T*0.5;bx.push({x0:px-0.7,x1:px+0.7,z0:pz-0.7,z1:pz+0.7,y0:0,y1:8*14,c:'#d0d0d0'},{x0:px-4,x1:px+4,z0:pz-4,z1:pz+4,y0:0,y1:3,c:'#bdb6a3'});
  const fl=canvasTex(120,72,(g,w,h)=>{g.fillStyle='#006a4e';g.fillRect(0,0,w,h);g.fillStyle='#f42a41';g.beginPath();g.arc(w*0.45,h/2,h*0.3,0,7);g.fill();});
  const flag=new THREE.Mesh(new THREE.PlaneGeometry(30,18),new THREE.MeshLambertMaterial({map:fl,side:THREE.DoubleSide}));flag.position.set(px+15.5,8*14-11,pz);scene.add(flag);R3.policeFlag=flag;
  // gate posts and a raised red/white boom at the yard entrance (south side, onto the road)
  const gz=(y1+3)*T-1;for(const s of[-1,1])bx.push({x0:cx+s*40-3,x1:cx+s*40+3,z0:gz-3,z1:gz+3,y0:0,y1:30,c:'#a4473a'});
  for(let k=0;k<6;k++)bx.push({x0:cx-41,x1:cx-39,z0:gz-1,z1:gz+1,y0:30+k*8,y1:38+k*8,c:k%2?'#ffffff':'#d32f2f'}); // boom barrier, raised
  const m=new THREE.Mesh(boxesGeometry(bx,false),new THREE.MeshLambertMaterial({vertexColors:true}));m.castShadow=true;scene.add(m);
}

// ---------- 1b3. traffic police stands: a round white/red stand with a big umbrella in the middle of the crossing ----------
function buildCopStands(scene){
  if(typeof COPS==='undefined'||!COPS.size)return;const parts=[],{paintGeo,mergeGeos}=L();
  // a small round podium (about 0.9 m across) so buses and trucks in their lanes pass it; the umbrella sits above bus-roof height
  for(const key of COPS){const [i,j]=key.split(',').map(Number),p=nodePos(i,j);ob(p.x-3,p.y-3,p.x+3,p.y+3);
    parts.push(paintGeo(new THREE.CylinderGeometry(5.4,6,3,14).translate(p.x,1.5,p.y),'#c0392b'),paintGeo(new THREE.CylinderGeometry(5.6,5.8,1.4,14).translate(p.x,3.6,p.y),'#f2efe6'),
      paintGeo(new THREE.CylinderGeometry(0.5,0.5,56,5).translate(p.x-3.5,30,p.y-3.5),'#9a9a9a'),
      paintGeo(new THREE.ConeGeometry(14,6,10,1,true).translate(p.x-3.5,61,p.y-3.5),'#1e5aa8'),paintGeo(new THREE.ConeGeometry(14.4,1.2,10,1,true).translate(p.x-3.5,57.8,p.y-3.5),'#ffffff'));}
  const m=new THREE.Mesh(mergeGeos(parts),new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));m.castShadow=true;m.receiveShadow=true;scene.add(m);
}

// ---------- 1c. traffic signals: a pole on each corner, the light faces the cars that stop there ----------
function buildSignals(scene){
  const {B,boxesGeometry}=L();const body=[],lamps={h:{r:[],y:[],g:[]},v:{r:[],y:[],g:[]}};const PH=70; // 5 m signal poles
  for(const key of SIGNALS){const [i,j]=key.split(',').map(Number),p=nodePos(i,j),hx=crossHalf('h',i,j),hz=crossHalf('v',i,j);
    // [corner x, corner z, which lights, arm direction x/z, light faces]
    const corners=[[-1,-1,'h',[0,1],[-1,0]],[1,1,'h',[0,-1],[1,0]],[1,-1,'v',[-1,0],[0,-1]],[-1,1,'v',[1,0],[0,1]]];
    for(const [sx,sz,ax,arm,face] of corners){const cx=p.x+sx*(hx+10),cz=p.y+sz*(hz+10);
      body.push(B(2.6,PH,2.6,cx,0,cz,'#2f3337'),B(4,3,4,cx,0,cz,'#555'));obc(cx,cz,5,5);
      const reach=(arm[0]?hx:hz)*0.55,ex=cx+arm[0]*reach,ez=cz+arm[1]*reach;
      body.push(arm[0]?B(reach+2,1.6,1.6,(cx+ex)/2,PH-3,cz,'#2f3337'):B(1.6,1.6,reach+2,cx,PH-3,(cz+ez)/2,'#2f3337'));
      // the head hangs from the end of the arm; a small second head sits low on the pole
      for(const [hx_,hz_,hy,sc] of[[ex,ez,PH-17,1],[cx,cz,30,0.75]]){
        const w=face[0]?3.4*sc:5.6*sc,d=face[0]?5.6*sc:3.4*sc;body.push({x0:hx_-w/2,x1:hx_+w/2,z0:hz_-d/2,z1:hz_+d/2,y0:hy,y1:hy+15*sc,c:'#1b1d20'});
        const fx=hx_+face[0]*(w/2+0.3),fz=hz_+face[1]*(d/2+0.3);
        ['r','y','g'].forEach((c,k)=>{const y=hy+(11.5-k*4.4)*sc,r=1.6*sc;
          lamps[ax][c].push(face[0]?{x0:fx-0.3,x1:fx+0.3,z0:fz-r,z1:fz+r,y0:y-r,y1:y+r,c:'#ffffff'}:{x0:fx-r,x1:fx+r,z0:fz-0.3,z1:fz+0.3,y0:y-r,y1:y+r,c:'#ffffff'});
          // little visor over each light
          {const vx=fx+face[0]*0.9,vz=fz+face[1]*0.9;body.push(face[0]?{x0:vx-0.9,x1:vx+0.9,z0:fz-r-0.3,z1:fz+r+0.3,y0:y+r,y1:y+r+0.5,c:'#111'}:{x0:fx-r-0.3,x1:fx+r+0.3,z0:vz-0.9,z1:vz+0.9,y0:y+r,y1:y+r+0.5,c:'#111'});}});
      }}}
  if(!body.length)return;
  const bm=new THREE.Mesh(boxesGeometry(body,false),new THREE.MeshLambertMaterial({vertexColors:true}));bm.castShadow=true;scene.add(bm);
  R3.sig={};const COL={r:0xff3b30,y:0xffc300,g:0x2ee66b};
  for(const ax of['h','v']){R3.sig[ax]={};for(const c of['r','y','g']){const m=new THREE.MeshBasicMaterial({color:COL[c]});R3.sig[ax][c]=m;scene.add(new THREE.Mesh(boxesGeometry(lamps[ax][c],false),m));}}
}
function updateSignals(){
  if(!R3.sig)return;const DIM={r:0x3a1010,y:0x3a3010,g:0x103a1a},ON={r:0xff3b30,y:0xffc300,g:0x2ee66b};
  for(const ax of['h','v']){const st=sigState(ax);for(const c of['r','y','g'])R3.sig[ax][c].color.setHex(st===c?ON[c]:DIM[c]);}
}

// ---------- 2. people: walking, with arms and legs ----------
const STYLE=['shirt','lungi','saree','burqa','shirt','lungi','kurta'];
const SKIN=['#8d5a3b','#a26a45','#6f4a33','#b97d55','#7c4f33'];
const PANTS=['#1c2833','#2c3e50','#5d4037','#34495e','#4a4a4a','#7f6a4f'];
const LUNGI=['#1f618d','#117a65','#6c3483','#943126','#2e86c1','#1e8449'];
const SAREE=['#e74c3c','#f39c12','#c0392b','#8e44ad','#16a085','#e84393','#2980b9','#d4ac0d'];
let PP=null; // instanced parts
function buildPeople2(scene){
  if(typeof LK!=='undefined'&&LK.ok&&LK.initPeople(scene)){LKP=true;PP={N:200};return;}
  const N=200;const mat=()=>new THREE.MeshLambertMaterial({color:0xffffff});
  const mk=(geo,n2)=>{const m=new THREE.InstancedMesh(geo,mat(),N*(n2||1));m.userData.pair=!!n2;m.castShadow=true;m.frustumCulled=false;m.count=0;scene.add(m);return m;};
  // every part's geometry hangs from its joint (y=0 at hip / shoulder)
  // rounded body parts (capsules, a round head with eyes and nose, a cap of hair, a flared lungi/saree)
  const join=list=>{const ps=[],ns=[];for(let g of list){if(g.index)g=g.toNonIndexed();ps.push(...g.attributes.position.array);ns.push(...g.attributes.normal.array);}
    const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));m.setAttribute('normal',new THREE.Float32BufferAttribute(ns,3));return m;};
  const leg=join([new THREE.CapsuleGeometry(1.45,7,2,6).translate(0,-4.6,0),new THREE.BoxGeometry(4.2,1.6,2.6).translate(1.1,-9.4,0)]); // leg + shoe
  const arm=join([new THREE.CapsuleGeometry(1.15,6.2,2,6).translate(0,-4,0),new THREE.SphereGeometry(1.35,6,4).translate(0,-8.1,0)]); // arm + hand
  const torso=new THREE.CapsuleGeometry(3.4,3.2,3,8).scale(0.68,0.85,1).translate(0,4.4,0);           // chest + rounded shoulders
  const head=join([new THREE.SphereGeometry(2.55,10,7).scale(1,1.08,0.95).translate(0,2.7,0),new THREE.CylinderGeometry(1.1,1.2,1.4,6,1,true).translate(0,0.3,0), // head + neck
    new THREE.SphereGeometry(0.75,4,3).translate(2.35,2.5,0)]);                                         // nose
  const face=join([new THREE.SphereGeometry(0.42,4,3).translate(2.2,3.3,0.95),new THREE.SphereGeometry(0.42,4,3).translate(2.2,3.3,-0.95),
    new THREE.BoxGeometry(0.3,0.25,1.4).translate(2.35,1.65,0)]);                                        // eyes + mouth
  const hair=new THREE.SphereGeometry(2.8,10,4,0,Math.PI*2,0,Math.PI*0.55).rotateZ(0.6).scale(1.02,1,0.98).translate(-0.1,-1.3,0); // tilted back: forehead and eyes stay clear
  PP={N,
    leg:mk(leg,2),arm:mk(arm,2),torso:mk(torso),head:mk(head),face:mk(face),hair:mk(hair),
    skirt:mk(new THREE.CylinderGeometry(3.3,3.9,1,10,1,true).scale(0.8,1,1).translate(0,0.5,0)),
    drape:mk(new THREE.BoxGeometry(5,7,1.2).translate(0,3.5,0))};
  PP.skirt.material.side=THREE.DoubleSide;
}
function personLook(p){
  if(p._look)return p._look;const h=H((p.x|0)+(p.id||0),(p.y|0),230),k=Math.floor(h*STYLE.length);let st=p.style||STYLE[k];
  const skin=SKIN[Math.floor(H(k,(p.x|0),231)*SKIN.length)];const shirt=p.shirt||'#ecf0f1';
  const look={st,skin,top:shirt,legs:PANTS[Math.floor(h*97)%PANTS.length],hair:'#121212',skirt:null,skirtH:0,scale:0.92+H(p.y|0,k,232)*0.18};
  if(st==='lungi'){look.skirt=LUNGI[Math.floor(h*53)%LUNGI.length];look.skirtH=8.5;look.legs=skin;look.top=H(k,3,233)<0.4?'#f4f4f4':shirt;}
  if(st==='saree'){const c=SAREE[Math.floor(h*61)%SAREE.length];look.skirt=c;look.skirtH=10;look.top=c;look.drape=col_(c,0.75);look.legs=c;look.hair='#0b0b0b';}
  if(st==='burqa'){look.top='#151515';look.skirt='#151515';look.skirtH=10;look.legs='#151515';look.hair='#151515';look.armc='#151515';look.hood=true;}
  if(st==='kurta'){look.top=H(k,7,234)<0.5?'#f4f4f4':'#d5c4a1';look.skirt=look.top;look.skirtH=4;look.legs='#ecf0f1';look.cap=true;}
  p._look=look;return look;
}
function col_(c,f){const k=new THREE.Color(c);k.multiplyScalar(f);return '#'+k.getHexString();}
const M=new THREE.Matrix4(),Mb=new THREE.Matrix4(),Mj=new THREE.Matrix4(),Rz=new THREE.Matrix4(),Sc=new THREE.Matrix4(),C=new THREE.Color();
let LKP=false;
function drawPerson3(i,x,y,z,a,swing,look,down,sit,baseM,armA,side3){
  if(LKP){ // the modelled people: one body each, posed in the shader
    if(baseM)Mb.copy(baseM);else Mb.makeRotationY(-a).setPosition(x,y,z);
    if(down)Mb.multiply(Rz.makeTranslation(0,3,0)).multiply(Mj.makeRotationZ(Math.PI/2));
    const k=sit?(baseM?'ride':'sit'):look.st==='lungi'?'lungi':look.st==='saree'||look.st==='burqa'||(look.st==='w'&&look.skirt)?'woman':'man';
    const e=Mb.elements,cp=R3.cam.position,dx=e[12]-cp.x,dz=e[14]-cp.z;
    LK.person(Mb,look,k,sit?0:swing,armA,side3,dx*dx+dz*dz<220*220);return;}
  // base: position + facing (people face +x like the vehicles); riders use their vehicle's matrix
  if(baseM)Mb.copy(baseM);else Mb.makeRotationY(-a).setPosition(x,y,z);
  if(down){const lie=new THREE.Matrix4().makeRotationZ(Math.PI/2);Mb.multiply(new THREE.Matrix4().makeTranslation(0,3,0)).multiply(lie);}
  Mb.multiply(Sc.makeScale(look.scale,look.scale,look.scale));
  const hip=sit?6:10;
  const set=(m,mat,color,side)=>{const j=side===undefined?i:i*2+(side>0?1:0);PP[m].setMatrixAt(j,mat);PP[m].setColorAt(j,C.set(color));};
  for(const s of[-1,1]){Mj.copy(Mb).multiply(M.makeTranslation(0,hip,s*1.7)).multiply(Rz.makeRotationZ(sit?Math.PI/2:s*swing));set('leg',Mj.clone(),look.legs,s);}
  set('torso',Mj.copy(Mb).multiply(M.makeTranslation(0,hip,0)),look.top);
  for(const s of[-1,1]){Mj.copy(Mb).multiply(M.makeTranslation(0,hip+8,s*4.6)).multiply(Rz.makeRotationZ(armA!==undefined?armA+(s>0?0.5:-0.3)*Math.sin(frame*0.45+s):-s*swing*0.8));set('arm',Mj.clone(),look.armc||look.skin,s);}
  set('head',Mj.copy(Mb).multiply(M.makeTranslation(0,hip+8.6,0)),look.hood?'#151515':look.skin);
  set('face',Mj.clone(),look.hood?'#2a2a2a':'#1a120d');
  set('hair',Mj.copy(Mb).multiply(M.makeTranslation(look.hood?0.2:0,hip+12.6,0)).multiply(Sc.makeScale(1,look.hood?1.5:look.cap?0.8:1,1)),look.cap?'#f4f4f4':look.hair);
  if(look.skirt){Mj.copy(Mb).multiply(M.makeTranslation(0,hip-look.skirtH,0)).multiply(new THREE.Matrix4().makeScale(1,look.skirtH,1));set('skirt',Mj.clone(),look.skirt);}
  else set('skirt',Mj.makeScale(0,0,0),'#000');
  if(look.drape){Mj.copy(Mb).multiply(M.makeTranslation(-0.5,hip+1,0)).multiply(new THREE.Matrix4().makeRotationX(0.5));set('drape',Mj.clone(),look.drape);}
  else set('drape',Mj.makeScale(0,0,0),'#000');
}
function updatePeople2(){
  if(!PP)return;if(LKP)LK.beginPeople();let i=0;const me=player.car||player;const N=PP.N;
  const raise=(x,y)=>{const t=tileAtP(x,y);return t===SIDE||t===MARKET?2.2:t===BRIDGE?deckY(x,y):0;};
  for(const p of peds){if(i>=N-30)break;if(Math.abs(p.x-me.x)>1100||Math.abs(p.y-me.y)>1100)continue;
    const moving=!p.down&&!(p.stu&&!p.board&&Math.hypot(p.tx-p.x,p.ty-p.y)<=2);const sw=moving?Math.sin(p.walk||0)*0.65:0;drawPerson3(i++,p.x,raise(p.x,p.y)+(p.sit?2.5:0),p.y,p.a,p.beat?0.25:sw,personLook(p),p.down>0,!!p.sit,null,p.cup&&!moving?0.9+Math.sin(frame*0.03+(p.id||0))*0.25:p.beat?2.3:(p.mob?2.0+Math.sin(frame*0.3)*0.4:undefined));} // angry crowd: fists up, beating
  // traffic police: face the stopped road, both arms out along the road that may go, one hand waving the cars on
  if(typeof COPS!=='undefined')for(const key of COPS){if(i>=N-40)break;const [ci,cj]=key.split(',').map(Number),p=nodePos(ci,cj);if(Math.abs(p.x-me.x)>900||Math.abs(p.y-me.y)>900)continue;
    const hGo=sigState('h')==='g',flip=(Math.floor(frame/240)+ci+cj)%2?1:-1,a=hGo?flip*Math.PI/2:(flip>0?0:Math.PI);
    const lk=R3.copLook||(R3.copLook={st:'cop',skin:'#8d5a3b',top:'#f4f4f4',legs:'#1a2a4a',hair:'#111',cap:true,armc:'#f4f4f4',scale:1.02});
    const j=i++;drawPerson3(j,p.x,4.3,p.y,a,0,lk,false,false,null,undefined,1.45+Math.sin(frame*0.16)*0.25);if(LKP)continue;
    const sc=lk.scale,wave=Math.sin(frame*0.16)*0.45;
    for(const s of[-1,1]){const lift=s>0?Math.PI/2-0.05+wave:Math.PI/2-0.1;
      Mb.makeRotationY(-a).setPosition(p.x,4.3,p.y);Mb.multiply(Sc.makeScale(sc,sc,sc));
      Mj.copy(Mb).multiply(M.makeTranslation(0,18,s*4.6)).multiply(Rz.makeRotationX(-s*lift));PP.arm.setMatrixAt(j*2+(s>0?1:0),Mj.clone());}}
  // garments workers in the yard at shift change (morning and evening)
  if(typeof GARM!=='undefined'&&Math.abs(me.x-137*T)<1200&&Math.abs(me.y-37*T)<1000){const hr=gameMin/60,shift=(hr>7&&hr<9.5)||(hr>17&&hr<19.5);
    const W_=R3.garmW||(R3.garmW=Array.from({length:28},(_,k)=>({x:(129+H(k,1,300)*16)*T,y:(33.3+H(k,2,301)*1.4+(k%2)*5.6)*T,a:H(k,3,302)*6.3,
      look:{st:'w',skin:['#8d5a3b','#a8754f','#6f4630'][k%3],top:['#1e88e5','#e91e63','#43a047','#ffb300','#8e24aa','#f4f4f4'][k%6],legs:k%3?'#1c2833':'#5d4037',hair:'#111',scale:0.95+H(k,4,303)*0.1,
        skirt:k%3===0?['#e91e63','#8e24aa','#ff7043'][k%3]:null,skirtH:k%3===0?10:0,drape:k%3===0?'#ad1457':null}})));
    for(const w of W_){if(i>=N-40)break;if(!shift&&w.x>133*T)continue;drawPerson3(i++,w.x,0,w.y,w.a+Math.sin(frame*0.01+w.x)*0.3,0,w.look,false,false);}
    // workers walking through the yard all day (lanes between the sewing halls, the west strip and the gate path); far more at shift change
    const day=hr>6.5&&hr<21.5,walkN=shift?56:day?34:8;
    const LN=[[129.6,33.9,144.3,33.9],[129.6,40.6,144.3,40.6],[128.6,28.6,128.6,45.2],[142.5,28.6,142.5,34.2],[129.6,45.5,144.4,45.5],[129.6,34.6,144.3,34.6],[138.3,39.6,144.3,39.6]]; // yard lanes, clear of the parked staff buses (y 39.8) and vans (y 44.5)
    const WW=R3.garmWalk||(R3.garmWalk=Array.from({length:56},(_,k)=>{const l=LN[k%LN.length];return{l,ph:H(k,5,304)*4000,sp:0.55+H(k,6,305)*0.45,off:(H(k,7,306)-0.5)*14,
      look:{st:'w',skin:['#8d5a3b','#a8754f','#6f4630'][k%3],top:['#e91e63','#1e88e5','#ffb300','#43a047','#8e24aa','#00897b','#f4f4f4'][k%7],legs:k%4?'#1c2833':'#5d4037',hair:'#111',scale:0.93+H(k,8,307)*0.1,
        skirt:k%2===0?['#e91e63','#8e24aa','#ff7043','#26a69a'][k%4]:null,skirtH:k%2===0?10:0,drape:k%2===0?['#ad1457','#6a1b9a','#d84315','#00796b'][k%4]:null}};}));
    for(let k=0;k<walkN&&k<WW.length;k++){if(i>=N-40)break;const w=WW[k],[x0,y0,x1,y1]=w.l,L=Math.hypot(x1-x0,y1-y0)*T,s=(w.ph+frame*w.sp)%(2*L),back=s>L,u=(back?2*L-s:s)/L;
      const dx=(x1-x0)*T,dy=(y1-y0)*T,nx=-dy/L,ny=dx/L,x=x0*T+dx*u+nx*w.off,y=y0*T+dy*u+ny*w.off,a=Math.atan2(back?-dy:dy,back?-dx:dx);
      drawPerson3(i++,x,0,y,a,Math.sin((w.ph+frame*w.sp)*0.16)*0.7,w.look,false,false);}}
  // vendors at stalls
  for(const v of R3.vendors||[]){if(i>=N-1)break;if(Math.abs(v.x-me.x)>1000||Math.abs(v.y-me.y)>1000)continue;drawPerson3(i++,v.x,2.2,v.y,v.a,0,personLook(v),false,v.sit);}
  // riders on bikes and rickshaws: real people sitting on the seat (they lean and bump with the vehicle)
  for(const v of vehicles){if(i>=N-2)break;if(v.type!=='bike'&&v.type!=='rickshaw')continue;const o=v._o3;if(!o||!o.visible||v.wreck)continue;
    if(v.ai==='parked'&&v!==player.car)continue;if(Math.abs(v.x-me.x)>900||Math.abs(v.y-me.y)>900)continue;
    const mine=v===player.car;if(mine&&R3.driverView&&R3.driverView())continue; // in the driver's seat you don't see your own head
    let lk=mine?(R3.playerLook||(R3.playerLook={st:'shirt',skin:'#9a6644',legs:'#1c2833',hair:'#111',scale:1})):v._rlook;
    if(mine)lk.top=player.shirt||'#ff7a1a';
    if(!lk){const h=H(v.id||0,(v.color||'').length,240);lk=v._rlook={st:'shirt',skin:SKIN[Math.floor(h*SKIN.length)],top:v.rider||'#ecf0f1',legs:PANTS[Math.floor(h*31)%PANTS.length],hair:'#121212',scale:1,cap:v.type==='rickshaw'&&h<0.3};}
    o.updateMatrixWorld();const seat=LKP?(v.type==='bike'?[-3.4,10.8]:[6,12]):v.type==='bike'?[-2,6.5]:[6,7];
    drawPerson3(i++,0,0,0,0,v.type==='rickshaw'?Math.sin(frame*0.25*Math.min(1,Math.abs(v.speed||0)))*0.25:0,lk,false,true,Mj.copy(o.matrixWorld).multiply(M.makeTranslation(seat[0],seat[1],0)));}
  // you, on foot
  if(!player.car&&!player.train){const lk=R3.playerLook||(R3.playerLook={st:'shirt',skin:'#9a6644',legs:'#1c2833',hair:'#111',scale:1});lk.top=player.shirt||'#ff7a1a';
    const mv=keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight;
    if(player.swim)drawPerson3(i++,player.x,-17+Math.sin(frame*0.1)*0.8,player.y,player.a,Math.sin(frame*(mv?0.2:0.07))*0.9,lk,false,false); // swimming: only head and shoulders above the water
    else drawPerson3(i++,player.x,raise(player.x,player.y)+(player.jz||0),player.y,player.a,player.jz>0?0.55:mv?Math.sin(player.walk||0)*(keys.ShiftLeft||keys.ShiftRight?0.95:0.7):0,lk,false,false,null,player.jz>0?-2.6:undefined);}
  if(LKP){LK.endPeople();return;}
  for(const k in PP){if(k==='N')continue;const m=PP[k];m.count=m.userData.pair?i*2:i;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
}

// ---------- 3. vehicles: art panels and turning wheels ----------
let WH=null,WHS=null;
const WHEELS={ // [x factor of length, z factor of width (or abs), radius, thickness]
  car:[[.3,.5],[.3,-.5],[-.3,.5],[-.3,-.5]],police:[[.3,.5],[.3,-.5],[-.3,.5],[-.3,-.5]],ambulance:[[.3,.5],[.3,-.5],[-.3,.5],[-.3,-.5]],
  bus:[[.32,.5],[.32,-.5],[-.3,.5],[-.3,-.5]],truck:[[.32,.5],[.32,-.5],[-.3,.5],[-.3,-.5]],firetruck:[[.32,.5],[.32,-.5],[-.3,.5],[-.3,-.5]],
  cng:[[.33,0],[-.3,.5],[-.3,-.5]]};
function buildWheels(scene){
  const geo=new THREE.CylinderGeometry(4.6,4.6,3.4,12).rotateX(Math.PI/2);
  WH=new THREE.InstancedMesh(geo,[new THREE.MeshLambertMaterial({color:0x161616}),new THREE.MeshLambertMaterial({map:wheelTex()}),new THREE.MeshLambertMaterial({map:wheelTex()})],400);
  WH.frustumCulled=false;WH.castShadow=true;scene.add(WH);
  // thin spoked wheels for rickshaws and bikes
  WHS=new THREE.InstancedMesh(new THREE.CylinderGeometry(6,6,1,16).rotateX(Math.PI/2),[new THREE.MeshLambertMaterial({color:0x111111}),new THREE.MeshLambertMaterial({map:spokeTex(),transparent:true,alphaTest:0.3}),new THREE.MeshLambertMaterial({map:spokeTex(),transparent:true,alphaTest:0.3})],300);
  WHS.frustumCulled=false;scene.add(WHS);
}
function updateWheels(){
  if(!WH)return;let n=0,m=0;const me=player.car||player;
  for(const v of vehicles){const o=v._o3;if(!o||!o.visible||v.wreck||v.alt>0||v.sink>0)continue;if(Math.abs(v.x-me.x)>900||Math.abs(v.y-me.y)>900)continue;
    v._spin=(v._spin||0)+(v.ai==='traffic'?v.speed:v.speed)/5;
    const own=o.userData.model,spec=own?null:WHEELS[v.type];
    const dp=deckPose(v),dk=dp[0],pit=dp[1];const base=()=>{M.makeRotationY(-v.a).setPosition(v.x,dk,v.y);if(pit)M.multiply(Rz.makeRotationZ(pit));};
    if(own){const W=v._wh;if(W){if(v.type==='rickshaw'){for(const w of W){if(m>=296)break;base();M.multiply(Mj.makeTranslation(w[0],w[2],w[1])).multiply(Rz.makeRotationZ(-v._spin*0.7)).multiply(Sc.makeScale(w[2]/6,w[2]/6,1));WHS.setMatrixAt(m++,M);}}
        else for(const w of W){if(n>=396)break;base();M.multiply(Mj.makeTranslation(w[0],w[2],w[1])).multiply(Rz.makeRotationZ(-v._spin)).multiply(Sc.makeScale(w[2]/4.6,w[2]/4.6,w[3]/3.4));WH.setMatrixAt(n++,M);}}}
    else if(spec&&n<396){for(const [fx,fz] of spec){const z=fz===0?0:Math.sign(fz)*(v.h/2-1);base();const sy=(R3.VSC&&R3.VSC[v.type]||[1,1,1])[1];
        Mj.makeTranslation(v.w*fx,4.6*sy,z);M.multiply(Mj).multiply(Rz.makeRotationZ(-v._spin)).multiply(Sc.makeScale(sy,sy,1));WH.setMatrixAt(n++,M);}}
    else if((v.type==='rickshaw'||v.type==='bike')&&m<296){const pts=v.type==='bike'?[[v.w*0.38,0],[-v.w*0.38,0]]:[[-v.w/2+5,v.h/2-1],[-v.w/2+5,-v.h/2+1],[v.w/2-3,0]];
      for(const [px,pz] of pts){base();Mj.makeTranslation(px,6,pz);M.multiply(Mj).multiply(Rz.makeRotationZ(-v._spin*0.8));WHS.setMatrixAt(m++,M);}}}
  WH.count=n;WH.instanceMatrix.needsUpdate=true;WHS.count=m;WHS.instanceMatrix.needsUpdate=true;
}
let ART=null;
function decorateVehicle(v,o){
  if(!ART)ART={rick:new THREE.MeshLambertMaterial({map:rickshawArtTex()}),bus:new THREE.MeshLambertMaterial({map:busArtTex()}),truck:new THREE.MeshLambertMaterial({map:truckArtTex()}),
    hood:new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true})};
  const deco=new THREE.Group();const Lw=v.w,W=v.h;
  if(v.type==='rickshaw'){
    const back=new THREE.Mesh(new THREE.PlaneGeometry(W-1,12).rotateY(-Math.PI/2),ART.rick);back.position.set(-Lw/2-0.3,14,0);deco.add(back);
    // folding hood with a fringe of coloured tassels
    const hoodG=new THREE.CylinderGeometry(W/2,W/2,14,10,1,true,0,Math.PI).rotateZ(Math.PI/2).rotateX(Math.PI/2);
    const hood=new THREE.Mesh(hoodG,new THREE.MeshLambertMaterial({color:new THREE.Color(v.color),side:THREE.DoubleSide}));hood.position.set(-Lw/2+6,26,0);hood.rotation.y=Math.PI/2;deco.add(hood);
    const tas=[];const TC=['#ff3b3b','#ffd23f','#2ecc71','#3498db','#ff7aa8'];for(let k=0;k<7;k++)tas.push(L().B(1.4,3,1.4,-Lw/2+13,22,-W/2+1+k*(W-2)/6,TC[k%5]));
    deco.add(new THREE.Mesh(L().boxesGeometry(tas,false),R3.vmat));
  }
  if(v.type==='bus'){for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(Lw-10,7.5),ART.bus);p.position.set(-1,8.4,s*(W/2+0.06));if(s<0)p.rotation.y=Math.PI;deco.add(p);}}
  if(v.type==='truck'){for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(Lw-22,12),ART.truck);p.position.set(-9,14,s*(W/2+0.05));if(s<0)p.rotation.y=Math.PI;deco.add(p);}
    const back=new THREE.Mesh(new THREE.PlaneGeometry(W-2,12).rotateY(-Math.PI/2),ART.truck);back.position.set(-Lw/2+0.9,14,0);deco.add(back);}
  if(deco.children.length){o.add(deco);o.userData.deco=deco;}
}

// ---------- 4. street life: stalls, carts, signs, bunting, banners, billboards, bus stops, bins ----------
function buildStreetLife(scene){
  const {B,boxesGeometry,buildingHeight,bLots}=L();const props=[];R3.vendors=[];
  const PM3={},put=(k,x,z,a)=>{if(typeof LK==='undefined'||!LK.ok||!LK.has(k.split(' ')[0]))return false;(PM3[k]=PM3[k]||[]).push(new THREE.Matrix4().makeRotationY(-a).setPosition(x,2.2,z));return true;};
  const used=new Set();const free=(x,y)=>!used.has(x+','+y);
  // tea stalls and fruit carts on footpaths next to roads, in the city
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){
    if(tileAt(x,y)!==SIDE||southBank(x+.5,y+.5)||!free(x,y))continue;const h=H(x,y,240);if(h>0.06)continue;
    let road=null;for(const [dx,dy] of[[0,-1],[0,1],[-1,0],[1,0]])if(roadLike(tileAt(x+dx,y+dy))){road=[dx,dy];break;}if(!road)continue;
    used.add(x+','+y);const cx=(x+.5)*T-road[0]*8,cz=(y+.5)*T-road[1]*8,face=Math.atan2(road[1],road[0]);
    if(h<0.035){ // tea stall
      obc(cx,cz,26,18);obc(cx+road[0]*16,cz+road[1]*16,road[0]?6:20,road[0]?20:6);cbk(cx-14,cz-10,cx+14,cz+10,32);if(!put(['p-tong #2f7278','p-tong #7d5a34'][(x+y)&1],cx,cz,face))props.push(B(22,12,14,cx,2.2,cz,'#7a5230'),B(24,2,16,cx,14,cz,'#5a3a20'),B(2,16,2,cx-11,14,cz-7,'#5a3a20'),B(2,16,2,cx+11,14,cz-7,'#5a3a20'),B(2,16,2,cx-11,14,cz+7,'#5a3a20'),B(2,16,2,cx+11,14,cz+7,'#5a3a20'),
        B(28,2,20,cx,30,cz,['#2e86c1','#c0392b','#1e8449'][Math.floor(h*300)%3]),B(4,4,4,cx-4,16,cz,'#c0c0c0'),B(2,3,2,cx+4,16,cz-3,'#ffffff'),B(2,3,2,cx+7,16,cz-3,'#ffffff'));
      props.push(road[0]?B(5,5,20,cx+road[0]*16,2.2,cz+road[1]*16,'#6d4c2a'):B(20,5,5,cx+road[0]*16,2.2,cz+road[1]*16,'#6d4c2a'));
      R3.vendors.push({x:cx-road[0]*4,y:cz-road[1]*4,a:face,style:'lungi',shirt:'#f4f4f4',id:x*7+y});
      R3.vendors.push({x:cx+road[0]*16,y:cz+road[1]*16,a:face+Math.PI,style:H(x,y,241)<0.5?'shirt':'kurta',shirt:'#5d6d7e',id:x+y*3,sit:true});
    } else { // fruit cart
      obc(cx,cz,26,16);cbk(cx-15,cz-9,cx+15,cz+9,22);const md=put(['p-fruit #a92a22','p-fruit #23588f'][(x+y)&1],cx,cz,face);if(!md)props.push(B(24,4,14,cx,8,cz,'#8b5a2b'),B(2,8,2,cx-10,0,cz-6,'#333'),B(2,8,2,cx+10,0,cz+6,'#333'),B(30,1.5,1.5,cx,10,cz-8,'#5a3a20'));
      const FR=['#ff9f1a','#f1c40f','#2ecc71','#e74c3c','#8e44ad'];if(!md)for(let k=0;k<6;k++)props.push(B(5,4,5,cx-8+(k%3)*8,12,cz-3+Math.floor(k/3)*6,FR[(k+x)%5]));
      R3.vendors.push({x:cx-road[0]*12,y:cz-road[1]*12,a:face,style:'lungi',shirt:'#c0392b',id:x*3+y*11});}}
  // flower pots by the walls, a motorbike parked here and there, transformers
  if(typeof LK!=='undefined'&&LK.ok)for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){if(tileAt(x,y)!==SIDE||!free(x,y))continue;const h=H(x,y,247);if(h>0.16)continue;
    let w=null;for(const [dx,dy] of[[0,-1],[0,1],[-1,0],[1,0]])if(tileAt(x+dx,y+dy)===BLD){w=[dx,dy];break;}if(!w)continue;const X=(x+.5)*T,Z=(y+.5)*T,f=Math.atan2(w[1],w[0]);
    if(h<0.1){for(const o of[-9,2,12])put(h<0.05?'p-pot #96543a':'p-pot #6b6f72',X+w[0]*16+w[1]*o,Z+w[1]*16+w[0]*o,f);}
    else{const c=['#8c2222','#1d3f78','#26282b'][(x+y)%3];put('a-moto-l '+c,X+w[0]*8,Z+w[1]*8,f+0.25);obc(X+w[0]*8,Z+w[1]*8,w[0]?24:10,w[0]?10:24);}}
  for(const k in PM3){const [m,c]=k.split(' ');L().chunkInst(scene,LK.prop(m,c),LK.propMat,PM3[k],{name:'props',cast:m!=='p-pot'});}
  // bus stop shelters and dustbins on the main roads
  for(const [i,j] of NODES){const p=nodePos(i,j);if(southBank(p.x/T,p.y/T))continue;const hv=H(i,j,242);
    if(hv<0.5){const x=p.x+1.8*T,z=p.y-1.35*T;if(sideLike(tileAtP(x,z))){obc(x,z-3,36,6);cbk(x-18,z-6,x+18,z+6,38);props.push(B(36,2,12,x,36,z,'#c0392b'),B(2,34,2,x-16,2.2,z-5,'#777'),B(2,34,2,x+16,2.2,z-5,'#777'),B(30,3,6,x,6,z-3,'#7a5230'),B(36,16,1,x,16,z-6,'#d8f0ff'));
      R3.vendors.push({x:x+6,y:z-1,a:Math.PI/2,style:'shirt',shirt:'#2980b9',id:i*13+j,sit:true});R3.busStops=(R3.busStops||[]).concat([{x,z}]);}}
    const bx=p.x-1.4*T,bz=p.y+1.45*T;if(sideLike(tileAtP(bx,bz)))obc(bx,bz,6,6),props.push(B(6,9,6,bx,2.2,bz,'#1e8449'),B(7,1.5,7,bx,11.2,bz,'#145a32'));}
  const pm=new THREE.Mesh(boxesGeometry(props,false),new THREE.MeshLambertMaterial({vertexColors:true}));pm.castShadow=true;pm.receiveShadow=true;scene.add(pm);

  // shop signs over ground floors that face a footpath; billboards on some tall roofs
  const groups=new Map();for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const i=y*MW+x;if(map[i]!==BLD||!part[i]||PK(part[i])>=3)continue;const id=part[i];
    let g=groups.get(id);if(!g){g={id,x0:x,x1:x,y0:y,y1:y,n:0,c:colr[i]};groups.set(id,g);}g.x0=Math.min(g.x0,x);g.x1=Math.max(g.x1,x);g.y0=Math.min(g.y0,y);g.y1=Math.max(g.y1,y);g.n++;}
  const signQ=[],adQ=[],balc=[],cloth=[],shopQ=[];const NS=SHOPS.length;const AW=['#1e88e5','#43a047','#e53935','#f9a825','#00897b','#6d4c41'];
  for(const g of groups.values()){if((g.x1-g.x0+1)*(g.y1-g.y0+1)!==g.n)continue;const lots=bLots(g,buildingHeight(g.id,g.c,g.n)),hgt=Math.min(...lots.map(l=>l.h));if(hgt<=FLOOR_*1.5)continue;
    const x0=g.x0*T+3,x1=(g.x1+1)*T-3,z0=g.y0*T+3,z1=(g.y1+1)*T-3;
    const sides=[];if(sideLike(tileAt(g.x0,g.y1+1)))sides.push('s');if(sideLike(tileAt(g.x0,g.y0-1)))sides.push('n');if(sideLike(tileAt(g.x1+1,g.y0)))sides.push('e');if(sideLike(tileAt(g.x0-1,g.y0)))sides.push('w');
    const SY0=FLOOR_*0.82,SY1=FLOOR_*0.98; // shop sign over the shutter
    for(const sd of sides){const len=(sd==='s'||sd==='n')?x1-x0:z1-z0;const sw=Math.min(len-8,80),k=Math.floor(H(g.id,sd.charCodeAt(0),243)*NS);
      const u0=(k%2)*0.5,v0=1-((k>>1)+1)/8,uvw=[u0,v0,u0+0.5,v0+0.125];const mid=(sd==='s'||sd==='n')?(x0+x1)/2:(z0+z1)/2;
      {const u0=H(g.id,sd.charCodeAt(0),251),ul=len/288,SH=32,o=1.15; // shop fronts 2.3 m
        if(sd==='s')shopQ.push(wallQuad(x0,z1+o,x1,z1+o,0,SH,[0,0,1],[u0,0,u0+ul,1]));
        if(sd==='n')shopQ.push(wallQuad(x1,z0-o,x0,z0-o,0,SH,[0,0,-1],[u0,0,u0+ul,1]));
        if(sd==='e')shopQ.push(wallQuad(x1+o,z1,x1+o,z0,0,SH,[1,0,0],[u0,0,u0+ul,1]));
        if(sd==='w')shopQ.push(wallQuad(x0-o,z0,x0-o,z1,0,SH,[-1,0,0],[u0,0,u0+ul,1]));
        // tin awnings over some shops
        for(let a=0;a<Math.floor(len/36);a++){if(H(g.id+a,sd.charCodeAt(0),252)<0.45)continue;const c=AW[Math.floor(H(g.id,a,253)*AW.length)],p0=a*36+3,p1=a*36+33,dep=9;
          if(sd==='s')cbk(x0+p0,z1+1,x0+p1,z1+1+dep,SH+1.5),balc.push({x0:x0+p0,x1:x0+p1,z0:z1+1,z1:z1+1+dep,y0:SH+0.5,y1:SH+1.5,c});
          if(sd==='n')cbk(x1-p1,z0-1-dep,x1-p0,z0-1,SH+1.5),balc.push({x0:x1-p1,x1:x1-p0,z0:z0-1-dep,z1:z0-1,y0:SH+0.5,y1:SH+1.5,c});
          if(sd==='e')cbk(x1+1,z0+p0,x1+1+dep,z0+p1,SH+1.5),balc.push({x0:x1+1,x1:x1+1+dep,z0:z0+p0,z1:z0+p1,y0:SH+0.5,y1:SH+1.5,c});
          if(sd==='w')cbk(x0-1-dep,z1-p1,x0-1,z1-p0,SH+1.5),balc.push({x0:x0-1-dep,x1:x0-1,z0:z1-p1,z1:z1-p0,y0:SH+0.5,y1:SH+1.5,c});}}
      if(sd==='s')signQ.push(wallQuad(mid-sw/2,z1+1.4,mid+sw/2,z1+1.4,SY0,SY1,[0,0,1],uvw));
      if(sd==='n')signQ.push(wallQuad(mid+sw/2,z0-1.4,mid-sw/2,z0-1.4,SY0,SY1,[0,0,-1],uvw));
      if(sd==='e')signQ.push(wallQuad(x1+1.4,mid+sw/2,x1+1.4,mid-sw/2,SY0,SY1,[1,0,0],uvw));
      if(sd==='w')signQ.push(wallQuad(x0-1.4,mid-sw/2,x0-1.4,mid+sw/2,SY0,SY1,[-1,0,0],uvw));
      // a tube light under the sign and a warm patch of light on the footpath in front of the shop (night)
      {const tl=sw*0.8,ty=SY0-2;R3.shopPts.push(sd==='s'?[mid,z1+18]:sd==='n'?[mid,z0-18]:sd==='e'?[x1+18,mid]:[x0-18,mid]);
        if(sd==='s'||sd==='n'){const ez=sd==='s'?z1+2.2:z0-2.2;R3.tubes.push({x0:mid-tl/2,x1:mid+tl/2,z0:ez-0.8,z1:ez+0.8,y0:ty-1.2,y1:ty,c:'#ffffff'});}
        else{const ex=sd==='e'?x1+2.2:x0-2.2;R3.tubes.push({x0:ex-0.8,x1:ex+0.8,z0:mid-tl/2,z1:mid+tl/2,y0:ty-1.2,y1:ty,c:'#ffffff'});}}
      // balconies with railings and clothes drying, on the floors above the shops
      for(let f=1;f*FLOOR_<hgt-4;f++){for(let b=0;b<Math.floor(len/32);b++){if(H(g.id*7+f,b,244)>0.4)continue;const along=sd==='s'?x0+16+b*32:sd==='n'?x1-16-b*32:sd==='e'?z0+16+b*32:z1-16-b*32;const yb=f*FLOOR_-1;
        const box=(cx,cz,w,d)=>({x0:cx-w/2,x1:cx+w/2,z0:cz-d/2,z1:cz+d/2});const out=8;let cx,cz,w,d;
        if(sd==='s'){cx=along;cz=z1+out/2;w=26;d=out;}else if(sd==='n'){cx=along;cz=z0-out/2;w=26;d=out;}else if(sd==='e'){cx=x1+out/2;cz=along;w=out;d=26;}else{cx=x0-out/2;cz=along;w=out;d=26;}
        const bb=box(cx,cz,w,d);balc.push({...bb,y0:yb,y1:yb+1.5,c:'#d6d0c4'});
        const rc='#3d3d3d';if(sd==='s'||sd==='n'){const ez=sd==='s'?bb.z1-0.5:bb.z0;balc.push({x0:bb.x0,x1:bb.x1,z0:ez,z1:ez+0.5,y0:yb+1.5,y1:yb+14,c:rc});}else{const ex=sd==='e'?bb.x1-0.5:bb.x0;balc.push({x0:ex,x1:ex+0.5,z0:bb.z0,z1:bb.z1,y0:yb+1.5,y1:yb+14,c:rc});}
        if(H(g.id+f,b,245)<0.5){const CL=['#e74c3c','#3498db','#f1c40f','#ffffff','#e84393','#2ecc71'];for(let c=0;c<3;c++){const cc=CL[(f+b+c)%6];
          if(sd==='s'||sd==='n'){const ez=sd==='s'?bb.z1-0.2:bb.z0-0.3;cloth.push({x0:bb.x0+3+c*7,x1:bb.x0+8+c*7,z0:ez,z1:ez+0.5,y0:yb+3,y1:yb+11,c:cc});}
          else{const ex=sd==='e'?bb.x1-0.2:bb.x0-0.3;cloth.push({x0:ex,x1:ex+0.5,z0:bb.z0+3+c*7,z1:bb.z0+8+c*7,y0:yb+3,y1:yb+11,c:cc});}}}}}}
    // rooftop billboard on some tall buildings
    if(lots.length===1&&hgt>FLOOR_*5&&H(g.id,9,246)<0.2){const k=Math.floor(H(g.id,10,247)*ADS.length);const uvw=[0,1-(k+1)/4,1,1-k/4];const cz=(z0+z1)/2,cx=(x0+x1)/2;
      adQ.push(wallQuad(cx-40,cz,cx+40,cz,hgt+14,hgt+44,[0,0,1],uvw),wallQuad(cx+40,cz-0.5,cx-40,cz-0.5,hgt+14,hgt+44,[0,0,-1],uvw));balc.push({x0:cx-38,x1:cx-36,z0:cz-1,z1:cz+1,y0:hgt,y1:hgt+14,c:'#555'},{x0:cx+36,x1:cx+38,z0:cz-1,z1:cz+1,y0:hgt,y1:hgt+14,c:'#555'});}}
  const shT=shopfrontTex(false),shL=shopfrontTex(true);shT.wrapS=shL.wrapS=THREE.RepeatWrapping;
  R3.shopMat=new THREE.MeshLambertMaterial({map:shT,emissiveMap:shL,emissive:0xffffff,emissiveIntensity:0});const shm=new THREE.Mesh(quadsGeometry(shopQ),R3.shopMat);shm.receiveShadow=true;scene.add(shm);
  const sTex=signAtlas();R3.signMat=new THREE.MeshLambertMaterial({map:sTex,emissiveMap:sTex,emissive:0xffffff,emissiveIntensity:0,side:THREE.DoubleSide});
  scene.add(new THREE.Mesh(quadsGeometry(signQ),R3.signMat));
  const aTex=adAtlas();R3.adMat=new THREE.MeshLambertMaterial({map:aTex,emissiveMap:aTex,emissive:0xffffff,emissiveIntensity:0});scene.add(new THREE.Mesh(quadsGeometry(adQ),R3.adMat));
  const bm=new THREE.Mesh(boxesGeometry(balc.concat(cloth),false),new THREE.MeshLambertMaterial({vertexColors:true}));bm.castShadow=true;scene.add(bm);

  // festival bunting (little triangle flags) and cloth banners strung across streets between poles
  const flagPos=[],flagCol=[],banQ=[];const FC=['#e74c3c','#f1c40f','#2ecc71','#3498db','#e84393','#ff9f1a','#ffffff'];
  const poles=R3.poles||[];let made=0;
  for(const p of poles){if(made>140)break;if(H(p.x|0,p.z|0,248)>0.12)continue;
    const o=poles.find(q=>q!==p&&((p.o==='h'&&q.o==='h'&&Math.abs(q.x-p.x)<10&&q.z>p.z+60&&q.z<p.z+3.2*T)||(p.o==='v'&&q.o==='v'&&Math.abs(q.z-p.z)<10&&q.x>p.x+60&&q.x<p.x+3.2*T)));if(!o)continue;made++;
    if(H(p.x|0,p.z|0,249)<0.35){ // banner
      const k=Math.floor(H(p.z|0,p.x|0,250)*BANNERS.length);const uvw=[0,1-(k+1)/4,1,1-k/4];const mx=(p.x+o.x)/2,mz=(p.z+o.z)/2;
      if(p.o==='h'){banQ.push(wallQuad(mx-0.3,mz-36,mx-0.3,mz+36,34,44,[-1,0,0],uvw),wallQuad(mx+0.3,mz+36,mx+0.3,mz-36,34,44,[1,0,0],uvw));}
      else{banQ.push(wallQuad(mx-36,mz+0.3,mx+36,mz+0.3,34,44,[0,0,1],uvw),wallQuad(mx+36,mz-0.3,mx-36,mz-0.3,34,44,[0,0,-1],uvw));}
      continue;}
    const N=16;for(let r=0;r<2;r++)for(let k=0;k<N;k++){const t0=k/N,t1=(k+0.7)/N,y0=46-r*6;
      const P=t=>[p.x+(o.x-p.x)*t,y0-9*4*t*(1-t),p.z+(o.z-p.z)*t];const a=P(t0),b=P(t1),m=P((t0+t1)/2);
      flagPos.push(...a,...b,m[0],m[1]-5,m[2]);const c=new THREE.Color(FC[(k+r)%FC.length]);for(let v=0;v<3;v++)flagCol.push(c.r,c.g,c.b);}}
  if(flagPos.length){const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(flagPos,3));fg.setAttribute('color',new THREE.Float32BufferAttribute(flagCol,3));fg.computeVertexNormals();
    scene.add(new THREE.Mesh(fg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));}
  if(banQ.length)scene.add(new THREE.Mesh(quadsGeometry(banQ),new THREE.MeshLambertMaterial({map:bannerAtlas(),side:THREE.DoubleSide})));
}
let FLOOR_=13;

// ---------- 5. brick buildings ----------
R3.brickTexture=brickTex;

// ---------- hooks used by render3d.js ----------
R3.buildStreet=function(scene){
  R3.tubes=[];R3.lampPts=[];R3.shopPts=[];
  FLOOR_=L().FLOOR;paintRoadDecals();buildRoads(scene);buildBarricades(scene);buildWalls3(scene);buildBridges3(scene);buildFacilities3(scene);buildDense3(scene);buildPoliceStation(scene);buildSignals(scene);buildCopStands(scene);buildRailGates(scene);buildHelipads(scene);buildSholo3(scene);buildPeople2(scene);buildWheels(scene);buildStreetLife(scene);buildNightLights(scene);
};
// ---------- রেলগেট: level crossing booms on both sides of the railway, with flashing red lights ----------
function buildRailGates(scene){const {B,boxesGeometry}=L();R3.gates=[];const posts=[];
  const armGeo=(len)=>{const b=[];const n=Math.max(2,Math.round(len/12));for(let k=0;k<n;k++)b.push(B(len/n,3,2.4,(k+0.5)*len/n,0,0,k%2?'#f4f4f4':'#d62828'));return boxesGeometry(b,false);};
  const lamp=new THREE.MeshBasicMaterial({color:0x550000});R3.gateLamp=lamp;
  for(const [row,z] of[[RAIL_ROW-1,RAIL_ROW*T-14],[RAIL_ROW+1,(RAIL_ROW+1)*T+14]]){
    for(let x=0;x<MW;x++){if(tileAt(x,row)!==ROAD||tileAt(x-1,row)===ROAD)continue;let xb=x;while(tileAt(xb+1,row)===ROAD)xb++;
      const x0=x*T,x1=(xb+1)*T,len=x1-x0,two=len>2.5*T,ends=two?[[x0-5,1,len/2],[x1+5,-1,len/2]]:[[x0-5,1,len+4]];
      for(const [px,dir,l] of ends){posts.push(B(4,30,4,px,0,z,'#2d2d2d'),B(7,7,7,px,10,z,'#ffcc00'),B(10,1.6,1.6,px,34,z,'#f4f4f4'));
        const pv=new THREE.Group();pv.position.set(px,22,z);const arm=new THREE.Mesh(armGeo(l),new THREE.MeshLambertMaterial({vertexColors:true}));arm.castShadow=true;
        if(dir<0)arm.rotation.y=Math.PI;pv.add(arm);const lm=new THREE.Mesh(new THREE.SphereGeometry(2.2,8,6),lamp);lm.position.set(0,10,z<RAIL_CY_()?-3:3);pv.add(lm);
        scene.add(pv);R3.gates.push({pv,dir,x:px,a:1});}
      x=xb;}}
  if(posts.length){const m=new THREE.Mesh(boxesGeometry(posts,false),new THREE.MeshLambertMaterial({vertexColors:true}));m.castShadow=true;scene.add(m);}}
const RAIL_CY_=()=>(RAIL_ROW+0.5)*T;
// ---------- Sholoshahar Station (university shuttle): long platform shed, name boards, benches and a row of food carts ----------
function buildSholo3(scene){if(typeof SHOLO_CARTS==='undefined')return;const {B,boxesGeometry}=L(),b=[],s=STATIONS[2],PZ=(RAIL_ROW+1)*T,x0=s.x-4.6*T,x1=s.x+4.6*T;
  // platform shed: posts, a long tin roof sloping back, ridge beam
  for(let x=x0+8;x<=x1;x+=1.15*T){b.push(B(2.6,46,2.6,x,0,PZ+T*0.75,'#4f5b62'));obc(x,PZ+T*0.75,4,4);}
  b.push(B(x1-x0+10,2.2,T*1.15,(x0+x1)/2,46,PZ+T*0.55,'#b03a2e'),B(x1-x0+10,1.4,3,(x0+x1)/2,48,PZ+T*0.05,'#7b241c'));
  for(let k=0;k<6;k++){const x=x0+30+k*1.5*T;b.push(B(22,1.5,6,x,7,PZ+T*0.82,'#8d6e63'),B(1.5,7,1.5,x-9,0,PZ+T*0.82,'#5d4037'),B(1.5,7,1.5,x+9,0,PZ+T*0.82,'#5d4037'));} // benches
  // food carts: wooden cart on two wheels, a small sign board, umbrella; kettle on the tea cart
  const UM=['#e53935','#1e88e5','#fbc02d','#43a047','#8e24aa','#fb8c00','#00897b'];R3.sholoSigns=[];
  SHOLO_CARTS.forEach(([dx,name],k)=>{const x=s.x+dx*T,z=(RAIL_ROW+2.5)*T;b.push(B(22,9,12,x,6,z,'#a1887f'),B(24,1.4,14,x,15,z,'#6d4c41'),B(1.2,26,1.2,x,15,z,'#9e9e9e'),
      B(30,1.2,30,x,41,z,UM[k%UM.length]),B(20,3,20,x,42,z,UM[k%UM.length]),B(2,6,6,x-12,3,z,'#212121'),B(2,6,6,x+12,3,z,'#212121'));
    if(k===0)b.push(B(4,5,4,x-5,16.4,z,'#cfd8dc'),B(5,1,5,x+4,16.4,z,'#ffffff'));obc(x,z,24,14);
    R3.sholoSigns.push([x,z,name]);});
  const m=new THREE.Mesh(boxesGeometry(b,false),new THREE.MeshLambertMaterial({vertexColors:true}));m.castShadow=true;m.receiveShadow=true;scene.add(m);
  // name boards: station sign on the shed, a sign on each cart
  const board=(txt,sub,w,h,x,y,z,bg,fg)=>{const t=canvasTex(512,128,(g)=>{g.fillStyle=bg;g.fillRect(0,0,512,128);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font=`bold ${sub?54:70}px ${BN_FONT}`;g.fillText(txt,256,sub?46:66);if(sub){g.font=`bold 32px Segoe UI, sans-serif`;g.fillText(sub,256,100);}});
    const mm=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({map:t,side:THREE.DoubleSide,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0}));mm.position.set(x,y,z);scene.add(mm);(R3.nightSigns=R3.nightSigns||[]).push(mm.material);};
  board('ষোলশহর','SHOLOSHAHAR · CU SHUTTLE',110,26,s.x,60,PZ+T*0.05-2,'#f4f1e8','#1b4f2a');board('ষোলশহর','SHOLOSHAHAR · CU SHUTTLE',110,26,s.x,60,PZ+T*1.15+2,'#f4f1e8','#1b4f2a');
  for(const [x,z,name] of R3.sholoSigns)board(name,null,22,7,x,26,z+7.2,'#fff8e1','#b71c1c');}
// ---------- night lights: glowing lamp heads + shop tube lights, soft pools of light on the ground, and real lights near you ----------
function buildNightLights(scene){
  const pts=(R3.lampPts=R3.lampPts||[]);
  if(R3.lamps)for(const l of R3.lamps){const [x,z,fx,fz]=l;pts.push(R3.bbSpots&&R3.bbSpots.includes(l)?[x,BB_Y()-4,z]:[x+fx*15,84,z+fz*15]);}
  if(R3.flyLamps)for(const p of R3.flyLamps)pts.push(p);
  const tex=canvasTex(128,128,(g)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.45,'rgba(255,255,255,0.45)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);});
  const mk=(list,size,color,yOf)=>{if(!list.length)return null;const mat=new THREE.MeshBasicMaterial({map:tex,color,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2});
    const ms=list.map(p=>new THREE.Matrix4().makeTranslation(p[0],yOf(p),p.length>2?p[2]:p[1]));L().chunkInst(scene,new THREE.PlaneGeometry(size,size).rotateX(-Math.PI/2),mat,ms,{cast:false,name:'lightpool'});return mat;};
  R3.poolMat=mk(pts,150,0xffdca0,p=>(p[1]>Math.max(60,FLY.H-5)&&Math.abs(p[0]-FLY.x)<FLY.hw+12?flyH(p[0],p[2])+0.8:typeof tileAtP==='function'&&tileAtP(p[0],p[2])===SIDE?3:1.2));
  R3.shopPoolMat=mk(R3.shopPts||[],80,0xffc070,()=>3.2);
  if(R3.tubes&&R3.tubes.length){R3.tubeMat=new THREE.MeshBasicMaterial({vertexColors:true,color:0x9a9a9a});scene.add(new THREE.Mesh(L().boxesGeometry(R3.tubes,false),R3.tubeMat));}
  // four real point lights jump to the lamps nearest to you, so you, people and cars are lit under them
  R3.nl=[];for(let k=0;k<4;k++){const l=new THREE.PointLight(0xffd9a0,0,320,1.3);l.visible=false;scene.add(l);R3.nl.push(l);}
  const grid=new Map();for(const p of pts){const k=((p[0]/400)|0)+','+((p[2]/400)|0);let a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(p);}R3.lampGrid=grid;}
const BB_Y=()=>86;
function updateNightLights(dk){
  if(R3.poolMat)R3.poolMat.opacity=(LK.ok?0.3:0.55)*dk;if(R3.shopPoolMat)R3.shopPoolMat.opacity=(LK.ok?0.3:0.5)*dk;if(R3.tubeMat)R3.tubeMat.color.setScalar(0.6+0.4*dk);
  if(PP)for(const k in PP){if(k!=='N'&&PP[k].material&&PP[k].material.emissive)PP[k].material.emissive.setScalar(0.14*dk);} // people stay visible in the dark
  if(!R3.nl)return;const on=dk>0.3&&R3.quality!==0;
  if(on&&frame%12===0){const me=player.car||player,gx=(me.x/400)|0,gz=(me.y/400)|0,c=[];
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=R3.lampGrid.get((gx+a)+','+(gz+b));if(l)for(const p of l)c.push([(p[0]-me.x)**2+(p[2]-me.y)**2,p]);}
    c.sort((u,v)=>u[0]-v[0]);R3.nl.forEach((l,k)=>{const p=c[k]&&c[k][1];if(p){l.position.set(p[0],p[1]-2,p[2]);l.userData.ok=1;}else l.userData.ok=0;});}
  for(const l of R3.nl){const v=on&&!!l.userData.ok;if(l.visible!==v)l.visible=v;l.intensity=(LK.ok?0.95:1.6)*dk;}}
// ---------- helipads: concrete pad, yellow ring, big white H, edge lights and a windsock ----------
function buildHelipads(scene){if(typeof HELIPADS==='undefined'||!HELIPADS.length)return;const {paintGeo,mergeGeos}=L();
  const tex=canvasTex(256,256,(g)=>{g.fillStyle='#8d9196';g.beginPath();g.arc(128,128,127,0,7);g.fill();g.strokeStyle='#ffd400';g.lineWidth=12;g.beginPath();g.arc(128,128,96,0,7);g.stroke();
    g.strokeStyle='#ffffff';g.lineWidth=4;g.beginPath();g.arc(128,128,122,0,7);g.stroke();g.fillStyle='#ffffff';g.fillRect(84,70,22,116);g.fillRect(150,70,22,116);g.fillRect(84,117,88,22);});
  const mat=new THREE.MeshLambertMaterial({map:tex,transparent:true}),parts=[];
  for(const p of HELIPADS){const m=new THREE.Mesh(new THREE.CircleGeometry(62,40).rotateX(-Math.PI/2),mat);m.position.set(p.x,0.9,p.y);m.receiveShadow=true;scene.add(m);
    parts.push(paintGeo(new THREE.CylinderGeometry(64,66,0.8,40).translate(p.x,0.4,p.y),'#6d7176'));
    for(let k=0;k<12;k++){const a=k/12*Math.PI*2;parts.push(paintGeo(new THREE.CylinderGeometry(1.2,1.2,2.2,6).translate(p.x+Math.cos(a)*66,1.1,p.y+Math.sin(a)*66),k%2?'#2ecc71':'#f1c40f'));}
    parts.push(paintGeo(new THREE.CylinderGeometry(0.6,0.6,40,5).translate(p.x+78,20,p.y-40),'#bdbdbd'),paintGeo(new THREE.ConeGeometry(3.4,18,8,1,true).rotateZ(Math.PI/2).translate(p.x+87,38,p.y-40),'#ff7a1a'));}
  const m=new THREE.Mesh(mergeGeos(parts),new THREE.MeshLambertMaterial({vertexColors:true}));m.receiveShadow=true;scene.add(m);}
function updateRailGates(){if(!R3.gates)return;let any=false;
  for(const g of R3.gates){const down=railGateDown(g.x);if(down)any=true;g.a+=((down?0:1)-g.a)*0.04;g.pv.rotation.z=g.dir*g.a*1.45;}
  if(R3.gateLamp)R3.gateLamp.color.setHex(any&&(frame>>4)%2?0xff2a2a:0x550000);}
R3.updatePeople2=updatePeople2;
R3.decorateVehicle=decorateVehicle;
R3.updateStreet=function(){
  updateWheels();updateSignals();updateRailGates();
  const dk=darkness();updateNightLights(dk);if(R3.nightSigns)for(const m of R3.nightSigns)m.emissiveIntensity=0.7*dk;if(R3.signMat)R3.signMat.emissiveIntensity=0.55*dk;if(R3.shopMat)R3.shopMat.emissiveIntensity=0.85*dk;if(R3.adMat)R3.adMat.emissiveIntensity=0.7*dk;
  const mt=R3.metro;if(mt){if(mt.wait>0)mt.wait--;else{mt.z+=mt.dir*3.2;if(mt.z>mt.y1||mt.z<mt.y0){mt.dir*=-1;mt.wait=240;}}mt.g.position.z=mt.z;}
};
})();
