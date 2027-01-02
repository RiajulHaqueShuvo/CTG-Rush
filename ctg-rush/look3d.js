// CTG Rush — the look: sunlight haze, worn roads, water, sky, the Blender models and the walking people.
// Loaded before render3d.js. Shaders and models come from our own CNG Run game. Distances in the shaders are metres (1 m = 14 units).
'use strict';
const LK={ok:false};
(function(){
if(typeof THREE==='undefined')return;
const GX_HQ=!/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent); // phones get the lighter shaders
const SUNV='vec3(-0.4796,0.8222,0.3083)',GX_NT=(()=>{const n=128,d=new Uint8Array(n*n*4);let q=77;for(let i=0;i<n*n;i++){q=(q*1664525+1013904223)>>>0;d[i*4]=d[i*4+1]=d[i*4+2]=q/16777216|0;d[i*4+3]=255;}const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;})(),GXU={gxCam:{value:new THREE.Vector3()},gxTex:{value:GX_NT},gxNight:{value:0},gxTop:{value:new THREE.Color('#3f87d6')},gxT:{value:0},gxWet:{value:0}};
{const C=THREE.ShaderChunk;
C.fog_pars_vertex='#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFv;\n#endif';C.fog_vertex='#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFv=mvPosition.xyz/14.0;\n#endif';
C.fog_pars_fragment=`#ifdef USE_FOG
uniform vec3 fogColor;varying float vFogDepth;varying vec3 vFv;uniform float fogNear;uniform float fogFar;
#endif
vec3 gxGrade(vec3 c){c=max(c,vec3(0.0));c=c*(1.0+c*0.18)/(1.0+c*c*0.16);float l=dot(c,vec3(0.3,0.59,0.11));c=mix(vec3(l),c,0.98);vec3 q=clamp(c,0.0,1.0);q=mix(q,q*q*(3.0-2.0*q),0.3);float t=dot(q,vec3(0.3,0.59,0.11));return q+mix(vec3(-0.012,0.0,0.022),vec3(0.018,0.007,-0.02),smoothstep(0.15,0.75,t))*(1.0-t)*step(0.004,t);}`;
C.fog_fragment=`#ifdef USE_FOG
{float gd=length(vFv)*14.0;vec3 gdir=normalize(vFv+vec3(0.0,0.0,0.00001));float gs=pow(max(dot(gdir,normalize((viewMatrix*vec4(-0.72,0.18,0.46,0.0)).xyz)),0.0),5.0);
float gf=1.0-exp(-pow(gd/(fogFar*0.7),1.7));gf=max(gf,smoothstep(fogFar*0.72,fogFar,gd));
float gl=dot(fogColor,vec3(0.33));gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+vec3(0.2,0.13,0.03)*gs*gl,gf);gl_FragColor.rgb=gxGrade(gl_FragColor.rgb);}
#endif`;}
const GX_FN=`uniform vec3 gxCam;uniform sampler2D gxTex;uniform float gxNight;uniform vec3 gxTop;uniform float gxT;uniform float gxWet;
float gxH(vec2 p){p=fract(p*vec2(0.1031,0.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float gxN(vec2 p){return texture2D(gxTex,p*0.0078125).r;}
vec3 gxW(){return(vec4(vFv,0.0)*viewMatrix).xyz+gxCam;}
vec3 gxSky(vec3 r){float h=r.y;vec3 s=h>0.0?mix(fogColor,gxTop,sqrt(h)):fogColor*mix(0.8,0.3,min(1.0,-h*6.0));return s;}
vec3 gxStr(vec3 r){vec3 s=gxSky(r);float a=atan(r.x,r.z)*5.0+dot(gxCam.xz,vec2(0.05,0.04)),c=floor(a),h=0.14+0.34*gxH(vec2(c,3.0));float b=(1.0-smoothstep(h-0.03,h+0.03,r.y))*smoothstep(-0.02,0.02,r.y);vec3 w=fogColor*mix(vec3(0.34,0.31,0.28),vec3(0.62,0.55,0.46),gxH(vec2(c,8.0)));w*=0.75+0.35*step(0.45,fract(r.y*16.0));return mix(s,w,b*0.85);}
vec3 gxDir(vec3 v){return normalize((vec4(v,0.0)*viewMatrix).xyz);}
`;
// kind: car (paint + glass), wall (windows + grime), road, pave, sea, ground, plain
const GX_K={
car:`{vec3 V=normalize(vFv),N=normalize(normal),R=gxDir(reflect(V,N));float fr=pow(1.0-abs(dot(V,N)),4.0);vec3 a=diffuseColor.rgb;float lu=dot(a,vec3(0.33));
  float gls=step(a.r*1.12,a.b)*(1.0-smoothstep(0.32,0.5,lu))*step(0.03,lu);float k=mix(0.05+0.42*fr,0.34+0.6*fr,gls)*smoothstep(0.02,0.1,lu);
  float lit=smoothstep(0.0,0.05,dot(reflectedLight.directDiffuse,vec3(1.0)));gl_FragColor.rgb=mix(gl_FragColor.rgb,gxSky(R)*(0.55+0.45*lit),k);gl_FragColor.rgb+=vec3(1.0,0.93,0.8)*pow(max(dot(R,SUNV),0.0),90.0)*(0.35+gls)*lit*smoothstep(0.02,0.1,lu);
  if(a.r>0.985&&a.g>0.93&&a.b<0.88&&a.b>0.8)gl_FragColor.rgb=mix(gl_FragColor.rgb,a*1.3,0.35+0.65*gxNight);if(a.r>0.86&&a.g<0.09&&a.b<0.09)gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.0,0.12,0.06),0.3+0.7*gxNight);}`,
wall:`{vec3 W=gxW();float up=W.y;float n=gxN(vec2(W.x+W.z,up*0.35)*0.9)*0.6+gxN(vec2(W.x-W.z,up)*4.0)*0.4;gl_FragColor.rgb*=0.86+0.24*n;gl_FragColor.rgb*=mix(0.72,1.0,smoothstep(0.0,3.2,up));
  #ifdef USE_EMISSIVEMAP
  float g=texture2D(emissiveMap,GXUV).r;if(g>0.3){vec3 V=normalize(vFv),R=gxDir(reflect(V,normalize(normal)));vec3 cl=floor(W*0.55);float fr=0.25+0.6*pow(1.0-abs(dot(V,normal)),2.0);gl_FragColor.rgb=mix(gl_FragColor.rgb,gxSky(normalize(R+vec3(0.0,0.25,0.0)))*(0.55+0.45*gxH(cl.xz+cl.y*7.0)),fr*0.75*g);}
  #endif
  }`,
road:`{vec3 W=gxW();float a=gxN(W.xz*0.13),b=gxN(W.xz*0.9),f=gxN(W.xz*27.0)*0.65+gxN(W.xz*11.0)*0.35;float near=1.0-smoothstep(12.0,45.0,length(vFv));gl_FragColor.rgb*=(0.8+0.3*a+0.12*b)*(1.0+(f-0.5)*0.3*near);
  float crk=smoothstep(0.011,0.002,abs(gxN(W.xz*0.45+7.0)+0.10*(gxN(W.xz*2.6)-0.5)-0.5))*smoothstep(0.5,0.8,gxN(W.xz*0.06+3.0))*(1.0-smoothstep(18.0,50.0,length(vFv)));gl_FragColor.rgb*=1.0-0.34*crk;
  vec3 V=normalize(vFv);float gz=pow(1.0-abs(gxDir(V).y),6.0);vec3 R=gxDir(V);R.y=abs(R.y)+(b-0.5)*0.05;float oil=smoothstep(0.68,0.76,gxN(W.xz*0.33+17.0));gl_FragColor.rgb*=1.0-0.3*oil;float dst=smoothstep(0.52,0.72,gxN(W.xz*0.09+23.0));gl_FragColor.rgb*=mix(vec3(1.0),vec3(1.16,1.07,0.93),dst*(1.0-gxWet));float wet=gxWet*(0.25+0.75*smoothstep(0.35,0.62,a));
  gl_FragColor.rgb=mix(gl_FragColor.rgb,gxSky(R),gz*(0.10+0.55*wet)+0.14*wet);}`,
pave:`{vec3 W=gxW();gl_FragColor.rgb*=0.74+0.3*gxN(W.xz*0.55)+0.16*gxN(W.xz*3.7);}`,
sea:`{vec3 W=gxW();vec2 p=W.xz;float d=length(vFv),nr=1.0-smoothstep(40.0,260.0,d);
  float a=gxN(p*0.22+gxT*vec2(0.35,0.2)),b=gxN(p*0.6-gxT*vec2(0.3,0.45)),c=gxN(p*1.9+gxT*0.7);vec3 N=normalize(vec3((a-0.5)*0.5+(b-0.5)*0.34*nr+(c-0.5)*0.24*nr,1.0,(b-0.5)*0.42+(a-0.5)*0.3+(c-0.5)*0.2*nr));
  vec3 V=gxDir(vFv),R=reflect(V,N);R.y=abs(R.y);float fr=0.05+0.95*pow(1.0-max(dot(-V,N),0.0),4.0);float lm=dot(fogColor,vec3(0.36));vec3 deep=mix(vec3(0.09,0.2,0.2),vec3(0.2,0.31,0.25),a)*lm;
  gl_FragColor.rgb=mix(deep,gxSky(R),min(fr,0.85));gl_FragColor.rgb+=vec3(1.0,0.9,0.7)*pow(max(dot(R,normalize(vec3(-0.72,0.42,0.46))),0.0),120.0)*1.1*lm;}`,
ground:`{vec3 W=gxW();float a=gxN(W.xz*0.05),b=gxN(W.xz*0.7);float l=dot(gl_FragColor.rgb,vec3(0.3,0.59,0.11));gl_FragColor.rgb=mix(vec3(l)*vec3(1.04,1.02,0.72),gl_FragColor.rgb,0.5);gl_FragColor.rgb*=mix(vec3(0.7,0.84,0.56),vec3(1.06,0.97,0.82),smoothstep(0.35,0.7,a))*(0.76+0.4*b);}`,
plain:`{vec3 W=gxW();vec3 a=diffuseColor.rgb;if(a.g>a.r*1.25&&a.g>a.b*1.4&&W.y<1.2&&gxDir(normal).y>0.6){float n=gxN(W.xz*2.1),m=gxN(W.xz*13.0+W.y*5.0);gl_FragColor.rgb*=mix(vec3(0.75,0.8,0.7),vec3(1.12,1.0,0.8),n)*(0.55+0.8*m);}else gl_FragColor.rgb*=0.9+0.16*gxN(vec2(W.x+W.z*0.7,W.y+W.z*0.3)*1.4);}`,
leaf:`{vec3 W=gxW();float n=clamp((gxN(W.xy*4.0)+gxN(W.zy*4.0+7.0)+gxN(W.xz*4.0+3.0)-1.5)*0.6+0.5,0.0,1.0),m=clamp((gxN(W.xy*13.0)+gxN(W.zy*13.0+5.0)+gxN(W.xz*13.0+9.0)-1.5)*0.65+0.5,0.0,1.0);vec3 N=normalize(normal),V=normalize(vFv);float ed=abs(dot(N,V));if(ed<0.75&&n*0.45+m*0.55>ed*0.95+0.2)discard;gl_FragColor.rgb*=(0.35+0.6*n+0.65*m)*(0.62+0.3*gxDir(N).y+0.25*ed);
  gl_FragColor.rgb+=diffuseColor.rgb*vec3(0.5,0.55,0.1)*pow(max(dot(gxDir(V),normalize(vec3(-0.72,0.3,0.46))),0.0),3.0)*0.6;}`};
GX_K.wall=GX_K.wall.replace('{vec3 W=gxW();','{vec3 W=gxW();float sd=1.0-smoothstep(0.0,0.12,dot(reflectedLight.directDiffuse,vec3(0.33)));gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*vec3(1.16,1.24,1.4),sd*0.8*(1.0-gxNight));');
GX_K.none='';
GX_K.kerb=`{vec3 W=gxW();float a=gxN(vec2(W.x+W.z,W.y*2.0)*1.3),b=gxN(W.xz*5.0+W.y*7.0),c=gxN(W.xz*0.21);float ch=smoothstep(0.6,0.7,a*0.6+b*0.4);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(0.33))*1.1+0.05)*vec3(1.0,0.96,0.88),ch*0.8);gl_FragColor.rgb*=(0.78+0.38*b)*(0.84+0.3*c)*mix(0.6,1.0,smoothstep(0.02,0.13,W.y));}`;
GX_K.pave=`{vec3 W=gxW();float a=gxN(W.xz*0.55),b=gxN(W.xz*3.7),c=gxN(W.xz*0.17+5.0);gl_FragColor.rgb*=0.62+0.34*a+0.24*b;float br=smoothstep(0.6,0.66,c*0.75+a*0.25);gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*vec3(0.8,0.63,0.5)*(0.75+0.5*b),br);float st=smoothstep(0.7,0.76,gxN(W.xz*1.7+31.0));gl_FragColor.rgb*=1.0-0.4*st;}`;
const G_ROAD=GX_K.road,G_PAVE=GX_K.pave.replace('vec3(0.8,0.63,0.5)*(0.75+0.5*b),br)','vec3(0.9,0.83,0.75)*(0.85+0.3*b),br*0.3)').replace('0.62+0.34*a+0.24*b','0.55+0.28*a+0.2*b');
// ---- higher quality light (2026-12-26): relief from the sun, street seen in the paint, film colours. Still no extra drawing pass ----
{const HQ=GX_HQ;GXU.gxHQ={value:HQ?1:0};
const rel=(p,sc,k)=>`{vec2 q=${p}*${sc.toFixed(2)};float n0=gxN(q);vec2 g=vec2(gxN(q+vec2(0.55,0.0))-n0,gxN(q+vec2(0.0,0.55))-n0);gl_FragColor.rgb*=1.0+clamp(dot(g,vec2(0.84,-0.54))*${k.toFixed(2)},-0.4,0.45)*nr*(0.35+0.65*sl);}`;
const pre='float sl=smoothstep(0.02,0.25,dot(reflectedLight.directDiffuse,vec3(0.33))),nr=1.0-smoothstep(10.0,38.0,length(vFv));';
if(HQ){GX_K.road=GX_K.road.replace('{vec3 W=gxW();','{vec3 W=gxW();'+pre+rel('W.xz',34,0.42)+rel('W.xz',15,0.2));
GX_K.pave=GX_K.pave.replace('{vec3 W=gxW();','{vec3 W=gxW();'+pre+rel('W.xz',7,0.22)+rel('W.xz',30,0.25));
GX_K.kerb=GX_K.kerb.replace('{vec3 W=gxW();','{vec3 W=gxW();'+pre+rel('vec2(W.x+W.z,W.y*1.7+W.x*0.4)',6,0.7));
GX_K.wall=GX_K.wall.replace('{vec3 W=gxW();','{vec3 W=gxW();'+pre+rel('vec2(W.x+W.z,W.y)',3.4,0.5));
// what a car body sees: sky, a row of buildings, the street
GX_K.car=GX_K.car.split('gxSky(R)').join('gxStr(R)');}}
function gx(m,kind){const old=m.onBeforeCompile,has=Object.prototype.hasOwnProperty.call(m,'onBeforeCompile');m.onBeforeCompile=function(q,r){if(has)old.call(this,q,r);Object.assign(q.uniforms,GXU);
  q.fragmentShader=q.fragmentShader.replace('#include <fog_pars_fragment>','#include <fog_pars_fragment>\n#ifdef USE_FOG\n'+GX_FN+'\n#endif\n').replace('#include <fog_fragment>','#ifdef USE_FOG\n'+GX_K[kind].replace('SUNV',SUNV).replace('GXUV','vEmissiveMapUv').split('vEmissiveMapUv').join(q.fragmentShader.includes('vEmissiveMapUv')?'vEmissiveMapUv':'vUv')+'\n#endif\n#include <fog_fragment>');};
  m.customProgramCacheKey=()=>'gx'+kind+(has?m.uuid:'');return m;}
// the baked ground picture: asphalt, paving and grass each get their own worn look (class picture tCls comes from addGroundDetail)
GX_K.gmap='{float gc=texture2D(tCls,vUv).r*255.0/60.0;if(gc>0.5&&gc<1.5)'+G_ROAD+'else if(gc>1.5&&gc<2.5)'+G_PAVE+'else if(gc>2.5)'+GX_K.ground+'else{vec3 W=gxW();gl_FragColor.rgb*=0.84+0.3*gxN(W.xz*0.5);}}';
GX_K.shrub=GX_K.leaf.replace(/\*4\.0/g,'*11.0').replace(/\*13\.0/g,'*31.0').replace('ed<0.75','ed<0.9');
LK.gx=gx;LK.U=GXU;LK.HQ=GX_HQ;

// ---------- models made in Blender (models.js): metres, facing -z. Here they become game units facing +x ----------
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer;};
const KD={},KG={},c3=new THREE.Color();
function raw(nm){if(KD[nm])return KD[nm];const d=window.KM&&KM[nm];if(!d)return null;
  const q=new Int16Array(b64(d.p)),n=new Int8Array(b64(d.n)),P=new Float32Array(q.length),N=new Float32Array(q.length);
  for(let i=0;i<q.length;i++){P[i]=q[i]/32767*d.s[i%3];N[i]=n[i]/127;}
  const r=KD[nm]={P,N,ci:new Uint8Array(b64(d.c)),k:new Uint8Array(b64(d.k)),a:d.a?new Uint8Array(b64(d.a)):null,I:new Uint16Array(b64(d.i)),pal:d.pal.map(h=>new THREE.Color(h)),s:d.s,wh:d.wh};
  d.p=d.n=d.i=d.c=d.k=d.a='';return r;} // the packed text is not needed twice
LK.has=nm=>!!(KD[nm]||(window.KM&&KM[nm]));
LK.size=nm=>{const d=raw(nm);return d?d.s:null;};
// list of parts {nm, col, s:[along,up,across] units per metre, at:[x,y,z] units, dark} -> one geometry
function build(parts){let nv=0,ni=0;const R=parts.map(p=>raw(p.nm)).map(d=>{nv+=d.ci.length;ni+=d.I.length;return d;});
  const P=new Float32Array(nv*3),N=new Int8Array(nv*3),C=new Uint8Array(nv*3),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let v=0,o=0;
  parts.forEach((p,j)=>{const d=R[j],[sx,sy,sz]=p.s,[ax,ay,az]=p.at||[0,0,0],pc=p.col?new THREE.Color(p.col):null,dk=p.dark||0,n=d.ci.length;
    for(let i=0;i<n;i++){const a=i*3,b=(v+i)*3;P[b]=-d.P[a+2]*sx+ax;P[b+1]=d.P[a+1]*sy+ay;P[b+2]=d.P[a]*sz+az;
      let nx=-d.N[a+2]/sx,ny=d.N[a+1]/sy,nz=d.N[a]/sz;const l=127/(Math.hypot(nx,ny,nz)||1);N[b]=nx*l;N[b+1]=ny*l;N[b+2]=nz*l;
      let c=d.pal[d.ci[i]],r=c.r,g=c.g,bl=c.b;if(pc&&d.k[i]){const f=d.k[i]/100;r=Math.min(1,pc.r*f);g=Math.min(1,pc.g*f);bl=Math.min(1,pc.b*f);}
      const sh=d.a?d.a[i]/255:1;r*=sh;g*=sh;bl*=sh;if(dk){const l2=(r+g+bl)/3;r=0.05+l2*0.16;g=0.045+l2*0.14;bl=0.04+l2*0.12;}
      C[b]=r*255;C[b+1]=g*255;C[b+2]=bl*255;}
    for(let i=0;i<d.I.length;i++)I[o+i]=d.I[i]+v;v+=n;o+=d.I.length;});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3,true));g.setAttribute('color',new THREE.BufferAttribute(C,3,true));
  g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();return g;}
LK.build=build;
LK.prop=(nm,col,k=14)=>{const key=nm+(col||'')+k;return KG[key]||(KG[key]=build([{nm,col,s:[k,k,k]}]));};

// ---------- which model each vehicle uses ----------
const LEN={car:0,police:0,ambulance:0,bus:0,truck:0,cng:0};
function modelOf(v){if(v._mdl&&v._mdlT===v.type)return v._mdl;const h=hash(Math.round(v.x)+(v.id||0),Math.round(v.y),417);let m=null;
  switch(v.type){case'car':m=h<0.5?'v-sedan':h<0.72?'v-suv':h<0.88?'v-micro':'v-pickup';break;case'police':m='v-police';break;case'ambulance':m='v-amb';break;case'cng':m='cng-lo';break;
    case'bus':m=v.color!=='#f4b400'&&h<0.3?'v-brtc':'v-bus';break;case'truck':m=v.color==='#1e5aa8'||v.color==='#e8e8e8'?'v-covan':v.color==='#4b5320'?'v-truck':h<0.6?'v-truck':'v-covan';break;
    case'firetruck':m='a-fire';break;case'bike':m='a-moto';break;case'rickshaw':m='rick';break;case'boat':case'plane':case'tank':case'heli':case'jet':m='a-'+v.type;}
  if(!m||!LK.has(m))return null;v._mdl=m;v._mdlT=v.type;return m;}
LK.modelOf=modelOf;
const WD={'v-sedan':0.97,'v-suv':0.95,'v-pickup':1,'a-fire':0.98}; // width trim so mirrors stay inside the lane
// units per metre on each axis so the model fills the vehicle's own space (the game's collision size never changes)
function fit(v,m){const s=LK.size(m),k=v.w/(2*s[2]);
  if(m==='rick')return[9.2,9.2,9.2];if(m==='a-moto')return[14,14,14];if(m==='a-tank')return[14,14,14];
  return[k,Math.min(14.6,k),Math.min(14.6,k)*(WD[m]||1)];}
const PAL_CNG='#1f9d4a';
LK.vehicle=function(v,rider,mine,far){const m=modelOf(v);if(!m)return null;const hi=mine&&m==='cng-lo'&&GX_HQ&&LK.has('cng-hi')&&!v.wreck,nm=hi?'cng-hi':far&&LK.has(m+'-l')?m+'-l':m,s=fit(v,m);
  const col=v.type==='police'?'#1d3f8c':v.type==='ambulance'||v.type==='firetruck'||m==='v-brtc'||v.type==='plane'?null:v.type==='cng'?(v.color==='#1f8f3a'?PAL_CNG:v.color):v.color;
  const key=nm+(col||'')+(v.wreck?'W':'')+(rider||'')+v.w;let e=KG[key];if(e)return e;
  const parts=[{nm,col,s,dark:v.wreck}];
  if(!v.wreck&&rider&&v.type==='cng')parts.push({nm:'ride',col:rider,s:[13.4,13.4,13.4],at:[5,9.4,0]});
  e=KG[key]={geo:build(parts),wheels:LK.wheels(v,m,s)};return e;};
LK.wheels=function(v,m,s){const d=raw(m);if(!d.wh||!d.wh.length)return null;return d.wh.map(w=>[-w[2]*s[0],w[0]*s[2],w[3]*s[1],Math.max(1.4,w[4]*s[2]*1.3)]);};
LK.vmat=gx(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.FrontSide}),'car');

// ---------- people: one instanced mesh per body, walking and arm movement done in the shader ----------
// iPose = (leg swing, both arms lifted forward, both arms lifted sideways)
const PK_={man:['man','man-l'],lungi:['lungi','lungi-l'],woman:['woman','woman-l'],sit:['sit','sit'],ride:['ride','ride']};
const PM=[];LK.people=PM;
function personGeo(nm,n){const d=raw(nm),g=new THREE.InstancedBufferGeometry(),vn=d.ci.length,C=new Uint8Array(vn*3),K=new Float32Array(vn);
  for(let i=0;i<vn;i++){const c=d.pal[d.ci[i]],sh=d.a?d.a[i]/255:1;C[i*3]=c.r*sh*255;C[i*3+1]=c.g*sh*255;C[i*3+2]=c.b*sh*255;K[i]=d.k[i]/100*sh;}
  g.setAttribute('position',new THREE.BufferAttribute(d.P,3));g.setAttribute('normal',new THREE.BufferAttribute(d.N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3,true));g.setAttribute('pk',new THREE.BufferAttribute(K,1));
  const ps=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);ps.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iPose',ps);g.setIndex(new THREE.BufferAttribute(d.I,1));return g;}
function personMat(nm){const M=new THREE.MeshLambertMaterial({vertexColors:true}),walk=nm!=='sit'&&nm!=='ride';
  M.onBeforeCompile=q=>{q.vertexShader='attribute float pk;attribute vec3 iPose;\n'+q.vertexShader.replace('#include <color_vertex>','vColor=color;\n#ifdef USE_INSTANCING_COLOR\nif(pk>0.0)vColor=instanceColor*pk;\n#endif').replace('#include <begin_vertex>','#include <begin_vertex>\n'+(walk?`
  {float sg=position.x>0.0?1.0:-1.0,leg=clamp((0.86-position.y)*1.15,0.0,1.0),arm=step(0.2,abs(position.x))*step(0.74,position.y)*clamp((1.44-position.y)*6.0,0.0,1.0),d=1.42-position.y;
   float sw=iPose.x*sg;transformed.z+=sw*leg*${nm==='man'?'0.62':'0.34'};
   float f=(iPose.y-sw*0.7)*arm,s=iPose.z*arm;transformed.y=mix(transformed.y,1.42-d*cos(f)*cos(s),arm);transformed.z-=d*sin(f)*arm;transformed.x+=sg*d*sin(s)*arm;}`:''));};
  return gx(M,'plain');}
LK.initPeople=function(scene){if(!LK.has('man'))return false;for(const k in PK_)for(let f=0;f<2;f++){if(f&&PK_[k][0]===PK_[k][1])continue;const nm=PK_[k][f],n=f?220:60,g=personGeo(nm,n);
    const m=new THREE.InstancedMesh(g,personMat(k),n);m.setColorAt(0,c3.set('#ffffff'));m.instanceColor.setUsage(THREE.DynamicDrawUsage);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=true;m.count=0;m.name='people';scene.add(m);PM.push(m);m.userData.k=k;m.userData.far=f;PM[k+f]=m;}
  return true;};
LK.beginPeople=()=>{for(const m of PM)m.count=0;};
LK.endPeople=()=>{for(const m of PM){m.visible=m.count>0;if(!m.count)continue;const a=m.geometry.attributes.iPose;a.updateRange.count=m.count*3;a.needsUpdate=true;m.instanceMatrix.updateRange.count=m.count*16;m.instanceMatrix.needsUpdate=true;m.instanceColor.updateRange.count=m.count*3;m.instanceColor.needsUpdate=true;}};
const PR=new THREE.Matrix4().makeRotationY(-Math.PI/2),pm=new THREE.Matrix4(),ps=new THREE.Matrix4(); // models face -z, the game's people face +x
LK.person=function(mat,look,kind,swing,armF,armS,near){const two=PM[kind+'1'],m=(near&&GX_HQ)||!two?PM[kind+'0']:two;if(!m||m.count>=m.instanceMatrix.count)return;
  const i=m.count++,k=14*(look.scale||1);pm.copy(mat).multiply(PR).multiply(ps.makeScale(k,k,k));pm.toArray(m.instanceMatrix.array,i*16);
  c3.set(look.top);c3.toArray(m.instanceColor.array,i*3);const a=m.geometry.attributes.iPose.array;a[i*3]=swing||0;a[i*3+1]=armF||0;a[i*3+2]=armS||0;};

LK.propMat=gx(new THREE.MeshLambertMaterial({vertexColors:true}),'plain');

// ---------- trees and bushes: clumps of leaves with gaps instead of one ball ----------
LK.shrubMat=gx(new THREE.MeshLambertMaterial({color:0xffffff}),'shrub');
LK.leafMat=gx(new THREE.MeshLambertMaterial({color:0xffffff}),'leaf');
LK.clump=function(list,det){const ps=[],ns=[];for(const [x,y,z,r,sy] of list){const g=new THREE.IcosahedronGeometry(1,det),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),q=1+0.14*Math.sin(a*5.1+x)*Math.sin(b*4.3+z)+0.1*Math.sin(c*7.7+a*3.0);ps.push(x+a*r*q,y+b*r*q*(sy||0.85),z+c*r*q);const l=Math.hypot(a,b/(sy||0.85),c);ns.push(a/l,b/(sy||0.85)/l,c/l);}}
  const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));m.setAttribute('normal',new THREE.Float32BufferAttribute(ns,3));m.computeBoundingSphere();return m;};

// ---------- sky ----------
LK.skyU={top:{value:new THREE.Color(0x3f87d6)},bottom:{value:new THREE.Color(0xcfe0ee)},gxT:GXU.gxT,gxTex:GXU.gxTex,sd:{value:new THREE.Vector3(-0.72,0.42,0.46).normalize()},nt:{value:0},ov:{value:0}};
LK.skyMat=new THREE.ShaderMaterial({uniforms:LK.skyU,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`uniform vec3 top;uniform vec3 bottom;uniform vec3 sd;uniform float gxT;uniform float nt;uniform float ov;uniform sampler2D gxTex;varying vec3 vP;
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return texture2D(gxTex,(i+f+0.5)*0.0078125).r;}
vec3 gd(vec3 c){c=c*(1.0+c*0.18)/(1.0+c*c*0.16);float l=dot(c,vec3(0.3,0.59,0.11));c=mix(vec3(l),c,0.98);vec3 q=clamp(c,0.0,1.0);q=mix(q,q*q*(3.0-2.0*q),0.3);float t=dot(q,vec3(0.3,0.59,0.11));return q+mix(vec3(-0.012,0.0,0.022),vec3(0.018,0.007,-0.02),smoothstep(0.15,0.75,t))*(1.0-t)*step(0.004,t);}
float h3(vec3 p){p=fract(p*0.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
void main(){vec3 d=normalize(vP);float h=clamp(d.y,0.0,1.0);vec3 bot=bottom,c=mix(bot,top,pow(h,0.5));float l=dot(bot,vec3(0.33)),day=(1.0-nt)*(1.0-ov),s=max(dot(d,sd),0.0);
 c+=vec3(0.2,0.13,0.03)*pow(max(dot(d,normalize(vec3(-0.72,0.18,0.46))),0.0),5.0)*l*(1.0-h*0.6);
 if(nt>0.2&&d.y>0.05){vec3 g=floor(d*170.0);float q=h3(g);vec3 o=fract(d*170.0)-0.5;c+=vec3(0.9,0.93,1.0)*step(0.992,q)*smoothstep(0.35,0.0,length(o))*(nt-0.2)*(1.0-ov)*smoothstep(0.05,0.25,d.y);}
 if(d.y>0.02){vec2 p=d.xz/(d.y+0.16)*1.5+gxT*0.006;float n=n2(p)*0.5+n2(p*2.1+3.1)*0.27+n2(p*4.3+1.7)*0.15+n2(p*9.0)*0.08;float a=smoothstep(0.5-ov*0.3,0.78-ov*0.2,n)*smoothstep(0.02,0.2,d.y);c=mix(c,mix(bot*0.86,min(bot*1.1+0.06*l,vec3(1.0)),smoothstep(0.5,0.85,n2(p*2.1+vec2(3.3,2.9))*0.4+n*0.7)),a*0.8*(1.0-nt*0.5));}
 c+=vec3(1.0,0.86,0.6)*(pow(s,900.0)*1.6+pow(s,40.0)*0.22)*day*smoothstep(-0.05,0.03,sd.y);gl_FragColor=vec4(gd(c),1.0);}`});
// every plain painted material in the finished city gets the same light, dirt and haze as the rest
const DONE=new WeakSet([LK.propMat,LK.vmat,LK.leafMat,LK.shrubMat]);
LK.mark=m=>{DONE.add(m);return m;};
LK.finish=function(scene){scene.traverse(o=>{const L=Array.isArray(o.material)?o.material:[o.material];for(const m of L){if(!m||DONE.has(m)||!m.isMeshLambertMaterial||m.fog===false||m.emissiveMap||m.transparent)continue;DONE.add(m);if(m.customProgramCacheKey().startsWith('gx'))continue;gx(m,'plain');}});
  scene.onBeforeRender=(a,b,cam)=>GXU.gxCam.value.setFromMatrixPosition(cam.matrixWorld).multiplyScalar(1/14);};
// big still meshes that cover the whole city are cut into 24x24-tile pieces, so the camera only draws the ones in view
LK.split=function(scene){const C=24*48,L=[];scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||o.children.length||o.parent!==scene)return;const g=o.geometry;if(!g.attributes.position||g.type!=='BufferGeometry')return;
    const n=(g.index?g.index.count:g.attributes.position.count)/3;if(n<2500)return;if(!g.boundingSphere)g.computeBoundingSphere();if(g.boundingSphere.radius>1700)L.push(o);});
  for(const o of L){o.updateMatrix();const g=o.geometry,P=g.attributes.position,I=g.index,n=(I?I.count:P.count)/3,by=new Map(),p=new THREE.Vector3();
    for(let t=0;t<n;t++){const i=I?I.getX(t*3):t*3;p.fromBufferAttribute(P,i).applyMatrix4(o.matrix);const k=Math.floor(p.x/C)*1000+Math.floor(p.z/C);let l=by.get(k);if(!l)by.set(k,l=[]);l.push(t);}
    for(const l of by.values()){const q=new THREE.BufferGeometry(),map=new Map(),ix=[],vs=[];
      for(const t of l)for(let e=0;e<3;e++){const i=I?I.getX(t*3+e):t*3+e;let j=map.get(i);if(j===undefined){j=vs.length;map.set(i,j);vs.push(i);}ix.push(j);}
      for(const nm in g.attributes){const a=g.attributes[nm],z=a.itemSize,A=new a.array.constructor(vs.length*z);for(let v=0;v<vs.length;v++)for(let e=0;e<z;e++)A[v*z+e]=a.array[vs[v]*z+e];q.setAttribute(nm,new THREE.BufferAttribute(A,z,a.normalized));}
      q.setIndex(ix);q.computeBoundingSphere();const m=new THREE.Mesh(q,o.material);m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow;m.renderOrder=o.renderOrder;m.name='part';o.add(m);}
    o.geometry=new THREE.BufferGeometry();o.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(0),3));o.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),0);}};
// colours and normals of the still city need one byte each, not four
const BIG=o=>o.isMesh&&!o.userData.dyn&&(['city','dense','props','billboards','barricades','part','posters','shrubs'].includes(o.name)||(o.geometry.boundingSphere&&o.geometry.boundingSphere.radius>1700));
LK.pack=function(scene){const S=new Map();scene.traverse(o=>{if(!o.isMesh||o.parent!==scene)return;const g=o.geometry;if(!g.boundingSphere&&g.attributes.position&&!o.isInstancedMesh)g.computeBoundingSphere();if(!BIG(o))return;
  for(const k of['normal','color']){const a=g.attributes[k];if(!a||!(a.array instanceof Float32Array)||a.usage!==THREE.StaticDrawUsage||a.isInstancedBufferAttribute)continue;let b=S.get(a);if(b===undefined){const n=a.array.length,f=k==='normal'?127:255,q=f===127?new Int8Array(n):new Uint8Array(n);let ok=true;
      for(let i=0;i<n;i++){const v=a.array[i]*f;if(f===255&&(v>256||v<0)){ok=false;break;}q[i]=f===255?Math.min(255,Math.round(v)):Math.round(v);}b=ok?new THREE.BufferAttribute(q,a.itemSize,true):null;S.set(a,b);}
    if(b)g.setAttribute(k,b);}});};
// once the shapes are on the graphics card the copy in normal memory is not needed
function drop(){this.array=null;}
LK.free=function(scene){scene.traverse(o=>{if(!BIG(o))return;const g=o.geometry;if(!g.boundingSphere)return;for(const k in g.attributes){const a=g.attributes[k];if(a.usage===THREE.StaticDrawUsage&&a.array.length>300)a.onUpload(drop);}if(g.index&&g.index.array.length>300)g.index.onUpload(drop);});};
// small things far away are not drawn; far trees use fewer leaves
const FAR={lightpool:1500,posters:2000,props:1500,billboards:2600,shrubs:1300,barricades:1700};let CL=null;
LK.cull=function(scene,cam,night,all){if(!CL||CL.n!==scene.children.length){CL=scene.children.filter(o=>FAR[o.name]||o.userData.lo);CL.n=scene.children.length;}
  const c=cam.position,q=LK.q===0?0.7:1;for(const o of CL){const s=o.geometry.boundingSphere;if(!s)continue;const d=Math.hypot(s.center.x-c.x,s.center.z-c.z);
    if(o.userData.lo){const far=d-500>(LK.q===0?300:900),g=far?o.userData.lo:o.userData.hi;if(o.geometry!==g)o.geometry=g;continue;}
    o.visible=(all||d-s.radius<FAR[o.name]*q)&&(o.name!=='lightpool'||night);}};
LK.ok=true;
})();
