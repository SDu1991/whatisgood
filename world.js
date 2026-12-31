'use strict';
/* ================= МИР: рельеф, дома, деревья, люди ================= */
const T=THREE,$=i=>document.getElementById(i),PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
function mul(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R0=mul(714),rr=(a,b)=>a+Math.random()*(b-a),r0=(a,b)=>a+R0()*(b-a);
const h2=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
function ns(x,y){const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return lerp(lerp(h2(a,b),h2(a+1,b),u),lerp(h2(a,b+1),h2(a+1,b+1),u),v)}
const HALF=260,LIM=236,WY=-1;
const ROADS=[ // [полуширина, точки]
 [2.6,[[0,0],[0,-30],[0,-56]]],[2.6,[[0,0],[40,2],[80,0],[110,0],[150,-5]]],[2.4,[[0,0],[4,40],[-4,75],[-10,108],[0,122]]],
 [2.2,[[0,0],[-40,4],[-80,-8],[-125,-20],[-166,-30]]],[1.6,[[-80,-8],[-100,30],[-118,60]]],[1.6,[[44,2],[60,-22]]],[1.4,[[60,2],[66,14]]],
 [1.05,[[0,-54],[14,-55],[26,-90],[12,-122],[-19,-146],[9,-172],[0,-200],[0,-222]]],[5.2,[[150,-5],[170,-45],[186,-92],[190,-150]]]];
function roadD(x,z){let m=99;for(const[w,p]of ROADS)for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1),d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)-w;if(d<m)m=d}return m}
const FLAT=[[0,0,34],[150,-5,34],[-8,106,24],[62,34,34],[60,-22,16],[-168,-34,14],[190,-145,20]];
const riverX=z=>95+Math.sin(z*.02)*10,CH=[0,-72];
const zoneOf=(x,z)=>z<-108&&Math.abs(x)<90?'Гора':Math.hypot(x,z+72)<38?'Храм Доброго Пастыря':Math.hypot(x,z)<42?'Липовка':Math.hypot(x-150,z+5)<44?'Заречье':Math.hypot(x+8,z-108)<30?'Рыбачье':Math.hypot(x-5,z-172)<54?'Озеро':x>142&&z<-40?'Широкая дорога':x<-58?'Тёмный лес':x>36&&x<92?'Поля':'Луга';
function hRaw(x,z){let k=1;for(const f of FLAT)k*=ss(f[2],f[2]+26,Math.hypot(x-f[0],z-f[1]));
 let h=.5+(ns(x*.013+3,z*.013)*9+ns(x*.05,z*.05+9)*2.2-2.6)*k;h=Math.max(h,.35);
 const m=ss(-98,-200,z)*ss(105,60,Math.abs(x));
 h=lerp(h,5,ss(46,27,Math.hypot(x-CH[0],z-CH[1])));
 if(m>0){const p=Math.max(0,roadD(x,z));h+=m*40*ss(-98,-200,z)+Math.min(1,p/11)*m*(6+ns(x*.07,z*.07)*17)}
 if(z<-176&&Math.abs(x)<30)h=lerp(h,44,ss(-176,-191,z)*ss(16,8,Math.abs(x)));
 h+=ss(214,258,Math.max(Math.abs(x),Math.abs(z)))*16*(1-m);
 const rv=Math.abs(x-riverX(z)),dr=z>-112?ss(17,5,rv):ss(17,5,rv)*ss(-150,-112,z);h=lerp(h,-3.4,dr);
 h=lerp(h,-5,ss(56,38,Math.hypot(x-5,z-174)));return h}
const N=208,CL=2.5,HG=new Float32Array((N+1)*(N+1));
for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)HG[j*(N+1)+i]=hRaw(i*CL-HALF,j*CL-HALF);
function hAt(x,z){let u=clamp((x+HALF)/CL,0,N-.001),v=clamp((z+HALF)/CL,0,N-.001);const i=u|0,j=v|0;u-=i;v-=j;const a=j*(N+1)+i,b=a+N+1;
 return u+v<1?HG[a]+(HG[a+1]-HG[a])*u+(HG[b]-HG[a])*v:HG[b+1]+(HG[b]-HG[b+1])*(1-u)+(HG[a+1]-HG[b+1])*(1-v)}
// помосты: мост и причал
const DECK=[[95,0,17,2.6,.75],[0,132,1.6,13,.35]];
const deckAt=(x,z)=>{for(const d of DECK)if(Math.abs(x-d[0])<d[2]&&Math.abs(z-d[1])<d[3])return d[4];return -99};
const inNave=(x,z)=>Math.abs(x)<8.5&&z>-88.8&&z<-55.2;
const gy=(x,z)=>Math.max(hAt(x,z),deckAt(x,z),inNave(x,z)?5.14:-99);

/* ---------- сцена ---------- */
const cv=$('c'),coarse=matchMedia('(pointer:coarse)').matches;
const ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.12;
let PR=Math.min(devicePixelRatio||1,coarse?1.5:1.75);ren.setPixelRatio(PR);
const sc=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.15,700);
sc.fog=new T.Fog(0xcfe3ea,60,290);
const hemi=new T.HemisphereLight(0xdcebff,0x8a8050,1.5),sun=new T.DirectionalLight(0xffe6b8,2.8);
sun.castShadow=true;sun.shadow.mapSize.set(coarse?1024:2048,coarse?1024:2048);Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:10,far:260});sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;
const glow=new T.PointLight(0xffd98a,0,26,1.3);sc.add(hemi,sun,sun.target,glow);
const uT={value:0},mat=new T.MeshLambertMaterial({vertexColors:true}),matW=new T.MeshLambertMaterial({vertexColors:true}),matL=new T.MeshBasicMaterial({vertexColors:true});
matW.onBeforeCompile=s=>{s.uniforms.uT=uT;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 float sw=max(0.,position.y-.1)*.045;vec3 wo=instanceMatrix[3].xyz;transformed.x+=sin(uT*1.5+wo.x*.3+position.y*.5)*min(sw,.16);transformed.z+=cos(uT*1.1+wo.z*.3)*min(sw,.12);
 #endif`)};
const C=h=>new T.Color(h),_o=new T.Vector3(1,1,1);
const M4=(x,y,z,rx=0,ry=0,rz=0,s)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),s===undefined?_o:typeof s==='number'?new T.Vector3(s,s,s):s);
class GB{constructor(){this.p=[];this.c=[];this.m=null}
 at(x,y,z,ry=0,s=1){this.m=M4(x,y,z,0,ry,0,s);return this}
 add(g,m,col,j=.07){g=g.index?g.toNonIndexed():g;if(m)g.applyMatrix4(m);if(this.m)g.applyMatrix4(this.m);const a=g.attributes.position.array,c=C(col);
  for(let i=0;i<a.length;i+=9){const f=1+(R0()-.5)*2*j;for(let k=0;k<3;k++){this.p.push(a[i+k*3],a[i+k*3+1],a[i+k*3+2]);this.c.push(c.r*f,c.g*f,c.b*f)}}return this}
 box(w,h,d,x,y,z,col,rx=0,ry=0,rz=0,j){return this.add(new T.BoxGeometry(w,h,d),M4(x,y,z,rx,ry,rz),col,j)}
 cyl(a,b,h,x,y,z,col,n=8,rx=0,ry=0,rz=0,j){return this.add(new T.CylinderGeometry(a,b,h,n),M4(x,y,z,rx,ry,rz),col,j)}
 ball(r,x,y,z,col,s=1,d=1,j){return this.add(new T.IcosahedronGeometry(r,d),M4(x,y,z,0,0,0,s),col,j)}
 prism(w,h,l,x,y,z,col,ry=0,j){const a=w/2,b=l/2,v=[-a,0,b,a,0,b,0,h,b,a,0,-b,-a,0,-b,0,h,-b,a,0,b,a,0,-b,0,h,-b,a,0,b,0,h,-b,0,h,b,-a,0,-b,-a,0,b,0,h,b,-a,0,-b,0,h,b,0,h,-b,-a,0,-b,a,0,-b,a,0,b,-a,0,-b,a,0,b,-a,0,b];
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));return this.add(g,M4(x,y,z,0,ry,0),col,j)}
 cross(s,x,y,z,col=0xf3c14b,ry=0){this.box(s*.14,s,s*.14,x,y+s/2,z,col,0,ry,0,.02);return this.box(s*.62,s*.14,s*.14,x,y+s*.66,z,col,0,ry,0,.02)}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.computeVertexNormals();g.computeBoundingSphere();return g}
 mesh(sh=true,m=mat){const q=new T.Mesh(this.geo(),m);q.castShadow=q.receiveShadow=sh;return q}}

/* ---------- столкновения ---------- */
const COL=[],GRID=new Map(),gk=(x,z)=>(Math.floor(x/8)+99)*999+Math.floor(z/8)+99;
function reg(c,r){COL.push(c);for(let i=Math.floor((c.x-r)/8);i<=Math.floor((c.x+r)/8);i++)for(let j=Math.floor((c.z-r)/8);j<=Math.floor((c.z+r)/8);j++){const k=(i+99)*999+j+99;(GRID.get(k)||GRID.set(k,[]).get(k)).push(c)}return c}
const circ=(x,z,r)=>reg({x,z,r},r+1),obb=(x,z,w,d,a=0,h=5)=>reg({x,z,w:w/2,d:d/2,c:Math.cos(a),s:Math.sin(a),h},Math.hypot(w,d)/2+1);
const loc=(c,x,z)=>{const dx=x-c.x,dz=z-c.z;return[dx*c.c-dz*c.s,dx*c.s+dz*c.c]};
function push(p,r){const L=GRID.get(gk(p.x,p.z));if(L)for(const c of L){if(c.off)continue;
 if(c.r){const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),m=c.r+r;if(d<m&&d>1e-4){p.x=c.x+dx/d*m;p.z=c.z+dz/d*m}}
 else{let[u,v]=loc(c,p.x,p.z);const a=c.w+r-Math.abs(u),b=c.d+r-Math.abs(v);if(a>0&&b>0){if(a<b)u+=Math.sign(u||1)*a;else v+=Math.sign(v||1)*b;p.x=c.x+u*c.c+v*c.s;p.z=c.z-u*c.s+v*c.c}}}}
function solid(x,y,z){const L=GRID.get(gk(x,z));if(L)for(const c of L)if(!c.r&&!c.thin){const[u,v]=loc(c,x,z);if(Math.abs(u)<c.w+.3&&Math.abs(v)<c.d+.3&&y<gy(c.x,c.z)+c.h)return true}return false}

/* ---------- земля, вода, небо ---------- */
const MS=1040,mapC=document.createElement('canvas');mapC.width=mapC.height=MS;
{const x=mapC.getContext('2d'),im=x.createImageData(MS,MS),d=im.data;
 for(let j=0;j<MS;j++)for(let i=0;i<MS;i++){const X=(i+.5)/2-HALF,Z=(j+.5)/2-HALF,k=(j*MS+i)*4,h=hAt(X,Z),n=.84+ns(X*.1,Z*.1)*.24+h2(i,j)*.08;
  let c=[124,158,66];const fo=ss(-52,-72,X+ns(X*.04,Z*.04)*18)*(Z>-150?1:0);c=c.map((v,q)=>lerp(v,[74,104,50][q],fo));
  const mt=ss(12,26,h)*(Z<-90?1:0);c=c.map((v,q)=>lerp(v,[150,146,138][q],mt));if(Z<-196&&Math.abs(X)<18&&h>40)c=[150,186,84];
  if(X>44&&X<84&&Z>14&&Z<62){const f=ss(0,2,Math.min(X-44,84-X,Z-14,62-Z)+ns(X*.4,Z*.4)*1.5-.7);c=c.map((v,q)=>lerp(v,[176,138,72][q]*(.93+.07*Math.sin(Z*2.6)),f))}
  c=c.map(v=>v*n);const p=roadD(X,Z)+(ns(X*.45,Z*.45)-.5)*1.5,sq=Math.min(Math.hypot(X,Z)-12,Math.hypot(X-150,Z+5)-11)+(ns(X*.3,Z*.3)-.5)*4,t=1-ss(-.4,.9,Math.min(p,sq));
  if(t>0){const e=.92+h2(i,j+7)*.13,g=X>140&&Z<-35?[226,190,112]:[196,164,112];c=c.map((v,q)=>lerp(v,g[q]*e,t))}
  if(h<.1&&(Z>-150)){const q=ss(.1,-1.6,h);c=c.map((v,w)=>lerp(v,lerp([206,184,130][w],[70,104,98][w],ss(-.9,-2.2,h)),Math.min(1,q*2.2)))}
  d[k]=c[0];d[k+1]=c[1];d[k+2]=c[2];d[k+3]=255}x.putImageData(im,0,0)}
{const g=new T.BufferGeometry(),p=new Float32Array((N+1)*(N+1)*3),u=new Float32Array((N+1)*(N+1)*2),ix=[];
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const k=j*(N+1)+i;p.set([i*CL-HALF,HG[k],j*CL-HALF],k*3);u.set([i/N,1-j/N],k*2);if(i<N&&j<N)ix.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2)}
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
 const tx=new T.CanvasTexture(mapC);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;const m=new T.Mesh(g,new T.MeshLambertMaterial({map:tx}));m.receiveShadow=true;sc.add(m)}
const water=new T.Mesh(new T.PlaneGeometry(520,520,60,60).rotateX(-PI/2),new T.MeshPhongMaterial({color:0x3f8fa8,transparent:true,opacity:.8,shininess:120,specular:0xfff2cc}));
water.material.onBeforeCompile=s=>{s.uniforms.uT=uT;s.vertexShader='uniform float uT;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
 s.fragmentShader='uniform float uT;varying vec3 vP;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat w=sin(vP.x*.9+uT)+sin(vP.z*1.3-uT*1.2+sin(vP.x*.5)*2.);diffuseColor.rgb+=smoothstep(1.55,1.95,w)*.28;')};
water.position.y=WY;sc.add(water);
const skyU={a:{value:C(0x4f9bd9)},b:{value:C(0xfbe9c6)},s:{value:new T.Vector3(0,1,0)},n:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(600,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:skyU,vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform vec3 a,b,s;uniform float n;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
 void main(){vec3 d=normalize(v);float k=pow(clamp(d.y*1.5+.06,0.,1.),.62);vec3 c=mix(b,a,k);float q=max(dot(d,s),0.);c+=vec3(1.,.82,.5)*(pow(q,900.)*2.+pow(q,9.)*.24)*(1.-n);
 vec3 g=floor(d*330.);if(d.y>0.&&h(g)>.9988)c+=n*.75;gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}));sc.add(sky);
const clouds=[];{for(let i=0;i<9;i++){const b=new GB();for(let k=0;k<6;k++)b.ball(r0(5,10),k*8-20,r0(-1,3),r0(-5,5),0xffffff,new T.Vector3(1,.55,1),1,.02);const m=new T.Mesh(b.geo(),new T.MeshLambertMaterial({vertexColors:true,emissive:0x8899aa,emissiveIntensity:.45,fog:false}));m.position.set(r0(-300,300),r0(95,140),r0(-300,300));sc.add(m);clouds.push(m)}}

/* ---------- постройки ---------- */
const B=new GB(),W=new GB(),UPP=new GB(),GL=new GB(); // дома, окна, верх храма, витражи
function house(x,z,ry,o={}){const w=o.w||7,d=o.d||6,h=o.h||3.1,y=hAt(x,z),wall=o.c||0xf6ead2,roof=o.r||0xb9543a;
 B.at(x,y,z,ry);B.box(w+.3,.9,d+.3,0,.1,0,0x9c9486);B.box(w,h,d,0,h/2+.4,0,wall,0,0,0,.03);B.prism(d,2.5,w,0,h+.4,0,wall,PI/2,.03);
 const a=Math.atan2(2.5,d/2),L=Math.hypot(2.5,d/2)+.7;for(const s of[-1,1])for(let k=0;k<5;k++)B.box(w+1.1,.16,L/5+.06,0,h+3.05-(k+.5)*L/5*Math.sin(a)+.02*k,s*((k+.5)*L/5*Math.cos(a)),k%2?roof:C(roof).multiplyScalar(.9),s*a,0,0,.06);
 for(const s of[-1,1])for(const q of[-1,1])B.box(.22,h,.22,s*w/2,h/2+.4,q*d/2,0x7a5232);
 B.box(1.25,2.15,.14,0,1.45,d/2+.04,0x6b4226);B.box(1.6,.22,.5,0,2.65,d/2+.2,0x8a5f3b);B.box(1.7,.25,.9,0,.45,d/2+.5,0xaaa294);B.box(.8,1.6,.8,w*.28,h+2.5,-d*.12,0x8f7a6a);
 W.m=B.m;for(const s of[-1,1]){W.box(1,1,.1,s*w*.32,1.95,d/2+.05,0xffd98c,0,0,0,.02);B.box(1.25,.13,.3,s*w*.32,1.38,d/2+.1,0x8a5f3b);B.box(.12,1.1,.14,s*w*.32-.6,1.95,d/2+.07,o.s||0x3f7f86);B.box(.12,1.1,.14,s*w*.32+.6,1.95,d/2+.07,o.s||0x3f7f86);for(let k=-2;k<3;k++)B.ball(.13,s*w*.32+k*.22,1.52,d/2+.22,[0xe04f5f,0xf3c14b,0xf5f0ff][(k+2)%3],1,0)}
 B.m=W.m=null;obb(x,z,w+.4,d+.4,ry,h+3)}
const Hs=[[-22,20,2.4,{r:0x3f7f86,s:0xb8324a}],[-27,-8,1.4,{}],[20,-20,-.5,{r:0x8a5a86,w:6}],[25,17,-2.2,{r:0xb9543a}],[-17,-25,.6,{w:6,d:5,r:0x8f8a56}],[3,27,PI,{w:8,r:0xc27a33}],
 [166,-24,-.5,{w:12,d:8,h:4.2,r:0x7d2f43,c:0xfff6e6}],[136,14,2.2,{r:0x4f6d8f}],[168,12,-2,{r:0x6f8f4f,w:6}],[130,-18,.8,{r:0xb9543a}],[148,20,PI,{r:0x8a5a86}],
 [-26,100,1.4,{r:0x4f7fa0,w:6,d:5,c:0xe8efe9}],[12,100,-1.2,{r:0x4f7fa0,w:6,d:5,c:0xe8efe9}],[-8,93,.1,{r:0x3f7f86,w:6,d:5,c:0xf3e9d8}],[-172,-40,.5,{w:4.6,d:4.4,h:2.5,r:0x6f7a45,c:0xb08a5e}]];
Hs.forEach(h=>house(...h));
function fence(pts,c=0x9a7750){for(let i=0;i<pts.length-1;i++){const[a,b]=[pts[i],pts[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/2),an=Math.atan2(b[0]-a[0],b[1]-a[1]);
 for(let k=0;k<n;k++){const x=lerp(a[0],b[0],(k+.5)/n),z=lerp(a[1],b[1],(k+.5)/n),y=hAt(x,z);B.at(x,y,z,an);B.box(.14,1.2,.14,0,.55,-l/n/2,c);for(const q of[.45,.9])B.box(.07,.13,l/n,0,q,0,c);B.m=null}
 obb((a[0]+b[0])/2,(a[1]+b[1])/2,.3,l,an,1).thin=1}}
{// площадь Липовки
 const y=hAt(0,0);B.cyl(1.25,1.35,1,0,y+.5,0,0x9f988b,12);B.cyl(1,1,.06,0,y+1.02,0,0x2c5f74,12);for(const s of[-1,1])B.box(.16,2.4,.16,s*1.15,y+1.7,0,0x7a5232);B.prism(2.2,.9,3.1,0,y+2.8,0,0x3f7f86,PI/2);B.cyl(.12,.12,2.2,0,y+2.3,0,0x8a5f3b,8,0,0,PI/2);circ(0,0,1.5);
 const stall=(x,z,ry,c)=>{const y=hAt(x,z);B.at(x,y,z,ry);B.box(3.6,1,1.2,0,.55,0,0x9a6b40);for(const s of[-1,1])for(const q of[-.9,.9])B.box(.12,2.7,.12,s*1.75,1.35,q,0x7a5232);for(let k=0;k<6;k++)B.box(.64,.1,2.4,-1.6+k*.64,2.75-Math.abs(0)*.1,0,k%2?0xfbf8f1:c,.16);for(let k=0;k<7;k++)B.ball(.17,-1.4+k*.45,1.18,r0(-.3,.3),[0xd8432f,0xf3a52b,0x7fa64a,0xd9b36b][k%4],1,0);B.m=null;obb(x,z,3.8,1.4,ry,1)};
 stall(9,7,-.7,0xb8324a);stall(156,2,-1.2,0x24396b);
 fence([[-44,18],[-30,30],[-37,42],[-52,31],[-44,18]]);fence([[66,2.8],[78,3.5],[78,13],[66,13]]);
 // причал, мост, лодки
 const dk=(x,z,w,d,h,al)=>{const n=Math.ceil((al?w:d)*2/.62);for(let k=0;k<n;k++){const q=-(al?w:d)+(k+.5)*(al?w:d)*2/n;B.box(al?.55:w*2,.12,al?d*2:.55,x+(al?q:0),h-.06,z+(al?0:q),0xa67d50,0,0,0,.12)}for(let k=0;k<5;k++)for(const s of[-1,1]){const q=(k/4*2-1)*(al?w:d)*.96;B.cyl(.13,.15,al?6:5,x+(al?q:s*w),al?h-1.8:h-2,z+(al?s*d:q),0x6b4a2c,6)}if(al)for(const s of[-1,1]){B.box(w*2,.12,.12,x,h+1.1,z+s*d,0x7a5232);obb(x,z+s*(d+.1),w*2,.2,0,1).thin=1}};
 dk(95,0,17,2.6,.75,1);dk(0,132,1.6,13,.35,0);
 for(const[x,z,a]of[[4,131,.2],[-5,136,2.6],[14,142,1]]){B.at(x,WY+.2,z,a);B.box(1.2,.12,3.4,0,0,0,0x8a5f3b);for(const s of[-1,1])B.box(.12,.6,3.4,s*.65,.3,0,0xb8324a,0,0,-s*.2);B.box(1.2,.5,.12,0,.25,-1.7,0xb8324a);B.box(1,.5,.12,0,.25,1.7,0xb8324a);B.box(1.2,.08,.35,0,.35,0,0xd9b36b);B.m=null}
 for(let k=0;k<3;k++){B.box(.1,1.8,.1,4.5+k*2,hAt(6,115)+.9,115,0x7a5232);}for(let k=0;k<2;k++)for(let q=0;q<5;q++){B.box(2,.03,.03,5.5+k*2,hAt(6,115)+.6+q*.25,115,0xdfe6e0);B.box(.03,1.1,.03,4.7+k*2+q*.4,hAt(6,115)+1.1,115,0xdfe6e0)}
 // мельница
 const my=hAt(62,-28);B.cyl(2.1,3.2,7.5,62,my+3.75,-28,0xf6ead2,10);B.cyl(0,2.6,2.3,62,my+8.6,-28,0x7d2f43,10);B.box(1.3,2.2,.3,62,my+1.1,-25.1,0x6b4226);circ(62,-28,3.4);
 // телега и стог
 for(const[x,z]of[[46,-10],[-120,56]]){const y=hAt(x,z);B.box(2.2,.2,3.4,x,y+1,z,0x9a6b40);for(const s of[-1,1]){B.box(.1,.5,3.4,x+s*1.1,y+1.3,z,0x9a6b40);for(const q of[-1,1])B.cyl(.6,.6,.14,x+s*1.25,y+.6,z+q,0x6b4226,10,0,0,PI/2)}circ(x,z,1.8)}
 for(const[x,z]of[[53,-16],[90,30],[40,24]]){B.ball(1.7,x,hAt(x,z)+.9,z,0xe0b34e,new T.Vector3(1.1,1,1.1),1,.12);circ(x,z,1.6)}
 // стол в саду купца и скамьи
 const ty=hAt(156,-14);B.box(5.4,.16,1.8,156,ty+1,-14,0xfbf8f1);for(const s of[-1,1]){B.box(.2,1,1.4,156+s*2.2,ty+.5,-14,0x7a5232);B.box(5,.14,.5,156,ty+.55,-14+s*1.6,0x9a6b40)}obb(156,-14,5.4,1.8,0,1);
 // литейная
 const ky=hAt(141,10);B.box(1.6,1.1,1.6,141,ky+.55,10,0x77706a);B.box(.9,.4,.6,143.5,ky+.95,11,0x4a4f58);B.cyl(.3,.4,.8,143.5,ky+.4,11,0x7a5232,8);circ(141,10,1.3);circ(143.5,11,.6);
 // гончарный двор
 for(let k=0;k<9;k++){const x=17+k%3*.8,z=12+(k/3|0)*.8;B.cyl(.16,.24,.5,x,hAt(x,z)+.28,z,k%2?0xb9643c:0xd08a55,8)}
 // сад Матвея: яблони ставятся ниже
}
/* храм */
const FY=5.12,inCh=(x,z)=>Math.abs(x)<8.4&&z>-88.4&&z<-55.6;
{B.box(17,1.2,33.6,0,FY-.6,-72,0xb9b0a0,0,0,0,.02);for(let i=0;i<8;i++)for(let j=0;j<16;j++)B.box(1.98,.04,1.98,-7+i*2,FY+.01,-87+j*2,(i+j)%2?0xe9dfca:0xc9b491,0,0,0,.03);
 B.box(1.9,.03,24,0,FY+.05,-68,0xa32a43,0,0,0,.02);
 const wl=0xfbf5e6;for(const s of[-1,1]){B.box(.6,2.6,32.6,s*8.3,FY+1.3,-72,wl,0,0,0,.02);UPP.box(.6,5.4,32.6,s*8.3,FY+5.3,-72,wl,0,0,0,.02);obb(s*8.3,-72,.6,32.6,0,9);B.box(6.7,2.6,.6,s*4.95,FY+1.3,-56,wl,0,0,0,.02);UPP.box(6.7,5.4,.6,s*4.95,FY+5.3,-56,wl,0,0,0,.02);obb(s*4.95,-56,6.7,.6,0,9)
  for(let k=0;k<5;k++){const z=-60-k*6;B.box(.9,2.6,1,s*8.8,FY+1.3,z-3,0xe3d8c0);UPP.prism(1,1.6,.9,s*8.8,FY+2.6,z-3,0xe3d8c0,PI/2);
   const cs=[0x2f62c4,0xc22f4b,0xf3c14b,0x2f9a7a,0x7a4bb5];for(let a=0;a<3;a++)for(let b=0;b<6;b++){GL.box(.66,.5,.5,s*8.3,FY+3.3+b*.52,z-.5+(a-1)*.52,cs[(a*2+b*3+k)%5],0,0,0,.12)}}}
 UPP.box(3.2,3.4,.6,0,FY+6.3,-56,wl,0,0,0,.02);B.box(16,2.6,.6,0,FY+1.3,-88,wl,0,0,0,.02);UPP.box(16,5.4,.6,0,FY+5.3,-88,wl,0,0,0,.02);obb(0,-88,17,.6,0,9);
 UPP.prism(16.6,6.4,.5,0,FY+8,-56,wl,0,.02);UPP.prism(16.6,6.4,.5,0,FY+8,-88,wl,0,.02);
 const a=Math.atan2(6.4,8.6),L=11.2;for(const s of[-1,1])for(let k=0;k<8;k++)UPP.box(L/8+.08,.2,34.4,s*((k+.5)*L/8*Math.cos(a)),FY+14.5-(k+.5)*L/8*Math.sin(a),-72,k%2?0x3f6f8a:0x376380,0,0,-s*a,.05);
 for(let k=0;k<12;k++){const t=k/12*2*PI;GL.box(.55,.55,.4,Math.cos(t)*1.1,FY+10.2+Math.sin(t)*1.1,-55.9,[0x2f62c4,0xf3c14b,0xc22f4b][k%3],0,0,t)}GL.box(.9,.9,.4,0,FY+10.2,-55.9,0xfff1b0);
 // колокольня
 UPP.box(5,14,5,0,FY+11,-53.4,wl,0,0,0,.02);UPP.box(5.4,.4,5.4,0,FY+18,-53.4,0xd8c9a4);for(const s of[-1,1])for(const q of[-1,1])UPP.box(.8,3.4,.8,s*2,FY+19.8,-53.4+q*2,wl);UPP.box(5.4,.4,5.4,0,FY+21.6,-53.4,0xd8c9a4);UPP.cyl(0,3.9,8,0,FY+25.7,-53.4,0x376380,4,0,PI/4);UPP.cross(2.4,0,FY+29.4,-53.4);
 for(const s of[-1,1]){B.box(1.2,4,5,s*1.95,FY+2,-53.4,wl,0,0,0,.02);obb(s*1.95,-53.4,1.2,5,0,20)}
 UPP.cross(3,0,FY+8.2,-50.8);for(const s of[-1,1])GL.box(.5,2.2,.2,s*1.35,FY+13.6,-50.85,0x2f62c4,0,0,0,.12);GL.box(.6,2.8,.2,0,FY+13.8,-50.85,0xf3c14b,0,0,0,.12);UPP.box(3.4,.35,.5,0,FY+4.1,-50.8,0xd8c9a4);for(const s of[-1,1])UPP.box(.3,4,.4,s*1.5,FY+2,-50.8,0xd8c9a4);
 // алтарь
 B.box(9,.3,6,0,FY+.15,-84.6,0xd8c9a4);B.box(3.4,1.15,1.3,0,FY+.85,-84.6,0xfbf8f1,0,0,0,.01);B.box(3.8,.1,1.5,0,FY+1.46,-84.6,0xfbf8f1,0,0,0,.01);B.box(1,.9,.04,0,FY+.9,-83.93,0xf3c14b);obb(0,-84.6,3.8,1.6,0,1);
 for(const s of[-1,1]){B.cyl(.05,.09,.6,s*1.4,FY+1.8,-84.6,0xf3c14b,6);W.ball(.09,s*1.4,FY+2.2,-84.6,0xffe9a0,1,0)}
 B.box(.3,4.6,.24,0,FY+3.9,-87.5,0x6b4226);B.box(2.8,.3,.24,0,FY+5,-87.5,0x6b4226);B.ball(.2,0,FY+5.5,-87.25,0xe7c3a0,1,1);B.box(.34,1.5,.2,0,FY+4.5,-87.25,0xe7c3a0);for(const s of[-1,1]){B.box(1.15,.15,.15,s*.62,FY+5.12,-87.25,0xe7c3a0,0,0,s*.12)}B.box(.44,.4,.24,0,FY+4.15,-87.22,0xfbf8f1);B.box(.3,1.1,.2,0,FY+3.4,-87.25,0xe7c3a0);
 for(let k=0;k<6;k++)for(const s of[-1,1]){const z=-61-k*2.7;B.box(4,.14,.7,s*3.9,FY+.6,z,0x8a5f3b);B.box(4,.9,.12,s*3.9,FY+.95,z+.4,0x8a5f3b);for(const q of[-1,1])B.box(.12,1.2,.9,s*3.9+q*2,FY+.6,z+.05,0x6b4226);obb(s*3.9,z+.1,4,.8,0,1)}
 // исповедальня
 B.box(1.5,3,3.6,-7.1,FY+1.5,-80,0x6b4226);for(const q of[-1,1])B.box(.1,2.2,.9,-6.32,FY+1.3,-80+q*1.15,0x7d2f6a,0,0,0,.05);B.box(.1,2.3,1,-6.32,FY+1.3,-80,0x4a2c18);B.prism(3.8,.8,1.7,-7.1,FY+3,-80,0x8a5f3b,PI/2);B.cross(.8,-7.1,FY+3.7,-80);obb(-7.1,-80,1.5,3.6,0,3);
 // свечи, кружка для подаяний
 B.box(1.8,.9,.7,6.8,FY+.45,-59,0x77706a);for(let k=0;k<8;k++){B.cyl(.05,.05,.3,6.1+k%4*.45,FY+1.05,-59.2+(k/4|0)*.35,0xfbf8f1,6);W.ball(.06,6.1+k%4*.45,FY+1.26,-59.2+(k/4|0)*.35,0xffe9a0,1,0)}obb(6.8,-59,1.8,.7,0,1);
 B.box(.6,1.2,.5,-6.8,FY+.6,-58.6,0x8a5f3b);B.box(.3,.05,.1,-6.8,FY+1.22,-58.6,0x2b1d10);B.cross(.4,-6.8,FY+1.2,-58.8);circ(-6.8,-58.6,.5)}
/* статуи святых, грот, кладбище */
function statue(x,z,ry,robe,o={}){const y=o.y??hAt(x,z);B.at(x,y,z,ry);B.box(1.3,1,1.3,0,.5,0,0xb9b0a0);B.box(1.5,.16,1.5,0,1.05,0,0xd8c9a4);B.cyl(.2,.5,1.5,0,1.85,0,robe,8);B.ball(.24,0,2.8,0,0xf1cfae,1,1,.02);B.add(new T.TorusGeometry(.38,.035,6,18),M4(0,2.9,-.16),0xf3c14b,.02);
 for(const s of[-1,1])B.box(.14,.7,.16,s*.3,2.15,.18,robe,-.7,0,s*.35);if(o.v)B.cyl(.28,.4,1.1,0,2.35,-.08,o.v,8);if(!o.in){for(const s of[-1,1])for(const q of[-1,1])B.box(.12,3.5,.12,s*1,1.75,q*1,0x7a5232);B.prism(2.8,1,2.8,0,3.4,0,0x376380);B.cross(.7,0,4.3,1.3)}
 for(let k=0;k<8;k++)B.ball(.12,Math.cos(k*.8)*.95,.15,Math.sin(k*.8)*.95,[0xf5f0ff,0xe04f5f,0xf3c14b][k%3],1,0);B.m=null;circ(x,z,.9)}
{const st={nik:0xb8324a,fra:0x7a5a3c,isi:0x6f8f4f,chr:0x3f7f86,ant:0x6b4a32,jos:0x9a6b40,ter:0x5b3f30,mar:0x8c2f3c,mic:0xe8edf6},ry={nik:-1.2,fra:.2,isi:-1.6,chr:.2,ant:-.8,jos:-1,ter:-.6,mar:PI,mic:.6};for(const s of SAINTS)statue(s.x,s.z,ry[s.id],st[s.id],{in:s.id==='jos',y:s.id==='jos'?FY:undefined,v:s.id==='ter'?0x3a2a22:0})}
const GROT=[-27,-64];{const[x,z]=GROT,y=hAt(x,z);for(let k=0;k<13;k++){const t=k/12*PI;B.ball(1.1,x+Math.cos(t)*2.9,y+Math.sin(t)*3.3+.3,z-1.4+(k%2)*.3,0x9a958c,1,0,.12)}for(let k=0;k<8;k++)B.ball(1.3,x-3+k*.86,y+1.2+(k%3)*.8,z-2.7,0x8a857c,1,0,.12);
 B.box(1.2,.7,1.2,x,y+.35,z-1.2,0xb9b0a0);B.cyl(.2,.55,1.7,x,y+1.5,z-1.2,0xfbf8f1,10);B.box(.28,.9,.1,x,y+1.5,z-.82,0x5b9bd9);B.cyl(.3,.46,1.2,x,y+1.85,z-1.28,0xfbf8f1,10);B.ball(.24,x,y+2.6,z-1.16,0xf1cfae,1,1,.02);B.add(new T.TorusGeometry(.42,.035,6,18),M4(x,y+2.72,z-1.4),0xf3c14b,.02);
 for(let k=0;k<16;k++)B.ball(.14,x-2+k*.27,y+.15,z+.3+Math.sin(k)*.3,[0xe04f5f,0xf5f0ff,0xf3c14b,0x9f7fe0][k%4],1,0);obb(x,z-1.8,6.6,2.4,0,3);
 for(const s of[-1,1]){B.box(2,.12,.5,x+s*2.4,y+.5,z+2.6,0x9a6b40);B.box(1.6,.5,.3,x+s*2.4,y+.25,z+2.6,0x7a5232)}
 for(let k=0;k<8;k++){const gx=24+k%4*3,gz=-82-(k/4|0)*4,g=hAt(gx,gz);B.box(1.1,.4,2,gx,g+.1,gz,0x6f8f4f);B.cross(1.4,gx,g+.1,gz-1,0x9f988b)}
 // мамин дуб у площади: большая липа
}
/* узкие врата и широкие врата */
const NG=[0,-198],WG=[190,-146];
{const y=hAt(0,-198);for(const s of[-1,1]){for(let k=0;k<9;k++)B.ball(r0(3,4.8),s*(4.2+k*2.4),y+r0(0,4)+(k<2?3:2),-199+r0(-1,1),0x9d978c,1,0,.12);B.box(1.2,7,2.4,s*1.5,y+3.4,-198,0xa9a397,0,0,s*.03);obb(s*13.3,-198.6,24.6,3,0,9)}B.box(4.4,1.1,2.6,0,y+7.2,-198,0xb5afa3);B.cross(1.7,0,y+7.7,-198);
 GL.box(1.7,6.6,.1,0,y+3.4,-199.4,0xfff1b0,0,0,0,.02);
 const g=hAt(190,-146);for(const s of[-1,1]){B.cyl(1.5,1.8,11,190+s*8,g+5.5,-146,0xe9b43a,12);B.cyl(2.2,1.5,1,190+s*8,g+11.4,-146,0xffd55e,12);W.ball(1.1,190+s*8,g+12.8,-146,0xffb0d0,1,1);obb(190+s*20,-146,24,2,0,6);B.box(22,5,1.4,190+s*21,g+2.5,-146,0xd99a2b)}for(let k=0;k<17;k++){const t=k/16*PI;B.box(1.9,1.8,1.8,190+Math.cos(t)*8,g+12+Math.sin(t)*6,-146,k%2?0xb8324a:0xffd55e,0,0,t)}
 GL.box(14,13,.1,190,g+6.5,-150,0xff9ecf,0,0,0,.02);for(let k=0;k<12;k++)for(const s of[-1,1]){const t=k/12,x=lerp(152,190,Math.min(1,t*1.1))+s*8,z=lerp(-20,-140,t);if(k>1){const q=hAt(x,z);B.box(.14,3,.14,x,q+1.5,z,0x7d2f43);W.ball(.35,x,q+3.2,z,[0xffd98c,0xff9ecf][k%2],1,1)}}}
const bldg=B.mesh(),upper=UPP.mesh(),winM=new T.MeshBasicMaterial({vertexColors:true}),wins=W.mesh(false,winM),glass=GL.mesh(false,matL);sc.add(bldg,upper,wins,glass);
// крылья мельницы и колокол
const sails=new T.Group();{const b=new GB();for(let k=0;k<4;k++){const a=k*PI/2;b.box(.2,5.6,.12,Math.sin(a)*-2.9,Math.cos(a)*2.9,0,0x7a5232,0,0,a);b.box(1.2,4.4,.06,Math.sin(a)*-3.3+Math.cos(a)*.6,Math.cos(a)*3.3+Math.sin(a)*.6,.04,0xfbf8f1,0,0,a)}sails.add(b.mesh());sails.position.set(62,hAt(62,-28)+7.4,-25)}sc.add(sails);
const bell=new T.Group();{const b=new GB();b.cyl(.35,.95,1.5,0,-.9,0,0xd99a2b,12);b.cyl(.95,1.1,.2,0,-1.7,0,0xf3c14b,12);bell.add(b.mesh());bell.position.set(0,FY+21.2,-53.4)}sc.add(bell);

/* ---------- деревья, трава, пшеница ---------- */
const TRG={broad(){const b=new GB();b.cyl(.2,.36,3,0,1.5,0,0x7a5a3c,7);b.cyl(.08,.14,1.6,.5,2.9,0,0x7a5a3c,5,0,0,-.7);for(const[x,y,z,r,c]of[[0,4.7,0,1.9,0x5f9a3c],[1.2,3.9,.5,1.35,0x6fa845],[-1.1,4,-.5,1.45,0x558c37],[.2,5.9,-.3,1.25,0x86bb50],[-.3,3.9,1.1,1.2,0x74ad48]])b.ball(r,x,y,z,c,1,1,.1);return b.geo()},
 lime(){const b=new GB();b.cyl(.15,.26,3.6,0,1.8,0,0xeeeae0,7);for(let k=0;k<5;k++)b.box(.32,.08,.32,0,.6+k*.6,0,0x3a3835,0,k);for(const[x,y,z,r,c]of[[0,5,0,1.4,0x8fc255],[.6,4,.4,1.1,0x9acb5e],[-.6,4.2,-.3,1.1,0x7fb54a],[0,6.3,0,.95,0xa9d46a]])b.ball(r,x,y,z,c,new T.Vector3(1,1.15,1),1,.1);return b.geo()},
 fir(){const b=new GB();b.cyl(.18,.32,2,0,1,0,0x5f452f,7);for(let k=0;k<5;k++)b.cyl(.05,2.15-k*.37,2,0,2.2+k*1.25,0,[0x2f6a45,0x377a4c][k%2],9,0,k*.4,0,.12);return b.geo()},
 apple(){const b=new GB();b.cyl(.16,.28,2,0,1,0,0x7a5a3c,7);for(const[x,y,z,r]of[[0,3,0,1.5],[.9,2.6,.3,1],[-.8,2.7,-.4,1.1]])b.ball(r,x,y,z,0x5f9a3c,1,1,.12);for(let k=0;k<12;k++){const t=k*2.4;b.ball(.16,Math.cos(t)*1.4,2.2+k%4*.45,Math.sin(t)*1.4,0xd8432f,1,1)}return b.geo()},
 dry(){const b=new GB();b.cyl(.12,.3,4.2,0,2.1,0,0x8f7f6c,7);for(let k=0;k<5;k++)b.cyl(.04,.09,1.5,Math.cos(k*2.2)*.5,2.2+k*.42,Math.sin(k*2.2)*.5,0x8f7f6c,5,Math.sin(k*2.2)*.9,0,-Math.cos(k*2.2)*.9);return b.geo()}};
const treeP={broad:[],lime:[],fir:[]};
const okT=(x,z)=>{const h=hAt(x,z);if(h<.15||roadD(x,z)<2.4)return false;for(const f of FLAT)if(Math.hypot(x-f[0],z-f[1])<f[2]-3)return false;if(Math.hypot(x,z+72)<37||Math.hypot(x-GROT[0],z-GROT[1])<8||(z<-168&&Math.abs(x)<16)||(z<-190&&Math.abs(x)<30))return false;for(const s of SAINTS)if(Math.hypot(x-s.x,z-s.z)<5)return false;for(const d of DRY)if(Math.hypot(x-d[0],z-d[1])<4)return false;return Math.hypot(x+118,z-62)>10&&Math.hypot(x+44,z-30)>16&&Math.hypot(x+100,z+58)>7};
const DRY=[];while(DRY.length<16){const x=r0(-170,-60),z=r0(-85,95);if(roadD(x,z)>3&&roadD(x,z)<18&&hAt(x,z)>.2&&DRY.every(d=>Math.hypot(d[0]-x,d[1]-z)>9)&&Math.hypot(x+118,z-62)>12&&Math.hypot(x+88,z+34)>6&&Math.hypot(x+168,z+34)>14)DRY.push([x,z])}
for(let k=0;k<5200;k++){const x=r0(-228,228),z=r0(-190,228),f=x<-60&&z>-150,p=f?.36:.052+(ns(x*.03+50,z*.03)>.66?.16:0);if(R0()<p&&okT(x,z)){const t=z<-100?'fir':f?(R0()<.62?'fir':'broad'):R0()<.5?'broad':'lime',L=treeP[t];if(L.every(q=>Math.hypot(q[0]-x,q[1]-z)>3))L.push([x,z])}}
for(const[x,z]of[[-9,-9],[10,-10],[-10,9],[140,-2],[158,8],[-16,-46],[16,-42],[-14,-52],[-34,10],[34,-8],[-34,-20],[14,36],[-18,34]])treeP.lime.push([x,z]);
const iM=(g,L,m=matW,sh=true,sc0=[.8,1.3],col=.35)=>{const q=new T.InstancedMesh(g,m,L.length);L.forEach(([x,z],i)=>{const s=r0(...sc0);q.setMatrixAt(i,M4(x,hAt(x,z)-.05,z,0,r0(0,6.3),0,s));if(col)circ(x,z,col*s)});q.castShadow=q.receiveShadow=sh;q.computeBoundingSphere();sc.add(q);return q};
for(const t in treeP)iM(TRG[t](),treeP[t]);
const APPL=[[-42,26],[-37,31],[-44,33],[-39,37]];iM(TRG.apple(),APPL,matW,true,[.9,1.05]);const dryM=iM(TRG.dry(),DRY,mat,true,[1,1.01]);
{const g=new GB();g.ball(1,0,.4,0,0x9a958c,new T.Vector3(1.2,.8,1),0,.12);const L=[];while(L.length<150){const x=r0(-220,220),z=r0(-195,220);if(okT(x,z)&&(z<-100||R0()<.35))L.push([x,z])}iM(g.geo(),L,mat,true,[.4,1.5],.95)}
// пшеница: 80 участков
const WHEAT=[];for(let i=0;i<8;i++)for(let j=0;j<10;j++)WHEAT.push([47.5+i*4.6,17+j*4.7]);
const WSET=WHEAT.filter(p=>Math.hypot(p[0]-80,p[1]-40)>4);
const wheatM=(()=>{const b=new GB();for(let k=0;k<26;k++){const x=r0(-1.8,1.8),z=r0(-1.8,1.8),h=r0(.9,1.25);b.box(.05,h,.05,x,h/2,z,0xd9a840,r0(-.1,.1),r0(0,3),r0(-.1,.1));b.cyl(.02,.07,.42,x,h+.14,z,0xf0c55a,5,r0(-.2,.2),0,r0(-.2,.2))}return iM(b.geo(),WSET,matW,true,[1,1.02],0)})();
// трава и цветы переезжают вместе с героем
const TILE=56,tuft=(n,geo,m)=>{const q=new T.InstancedMesh(geo,m,n);q.frustumCulled=false;q.receiveShadow=true;const d=[];for(let i=0;i<n;i++)d.push([Math.random()*TILE,Math.random()*TILE,rr(.45,.95),rr(0,6),1e9,1e9]);sc.add(q);return{q,d}};
const gG=(()=>{const b=new GB();for(let k=0;k<6;k++){const a=k*1.05,g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.05,0,0,.05,0,0,0,.42+k%3*.12,.1],3));b.add(g,M4(Math.cos(a)*.12,0,Math.sin(a)*.12,0,a,0),[0x86b04a,0x74a040,0x9dc25a][k%3],.1)}return b.geo()})();
const gF=(()=>{const b=new GB();for(let k=0;k<3;k++){const x=k*.22-.2,z=k%2*.2;b.box(.025,.3,.025,x,.15,z,0x5f8a3a);b.ball(.075,x,.33,z,[0xf5f0ff,0xf3c14b,0xe0607a][k],new T.Vector3(1,.6,1),0,.05)}return b.geo()})();
const matG=matW.clone();matG.onBeforeCompile=matW.onBeforeCompile;matG.side=T.DoubleSide;
const GR=[tuft(coarse?1500:3000,gG,matG),tuft(coarse?130:260,gF,matG)],_m0=new T.Matrix4().makeScale(0,0,0);
function grassAt(px,pz){for(const{q,d}of GR){let ch=0;d.forEach((g,i)=>{const x=g[0]+Math.round((px-g[0])/TILE)*TILE,z=g[1]+Math.round((pz-g[1])/TILE)*TILE;if(x===g[4]&&z===g[5])return;g[4]=x;g[5]=z;ch=1;const h=hAt(x,z),bad=h<-.1||roadD(x,z)<.6||inCh(x,z)||Math.hypot(x,z)<13||Math.hypot(x-150,z+5)<12||(x>44&&x<84&&z>14&&z<62)||(h>18&&z<-90&&z>-199);q.setMatrixAt(i,bad?_m0:M4(x,h-.03,z,0,g[3],0,g[2]))});if(ch)q.instanceMatrix.needsUpdate=true}}

/* ---------- люди и звери ---------- */
const part=(f,x=0,y=0,z=0)=>{const b=new GB();f(b);const m=b.mesh();m.position.set(x,y,z);return m};
function person(o){const g=new T.Group(),sk=o.skin||0xf1cfae,cl=o.c||0x4f7fa0,c2=o.c2||0x6b4a32,hr=o.hair??0x6b4226,robe=o.robe;
 const body=part(b=>{b.cyl(.2,robe?.36:.29,robe?.95:.6,0,robe?.72:.9,0,cl,10);b.cyl(.3,.3,.08,0,.76,0,c2,10);if(o.apron)b.box(.34,.55,.06,0,.68,.27,0xfbf8f1);if(o.collar)b.box(.14,.08,.06,0,1.17,.18,0xfbf8f1);if(o.cross){b.cross(.22,0,.88,.25)}});
 const head=part(b=>{b.ball(.29,0,.27,0,sk,new T.Vector3(1,1.04,.98),2,.012);for(const s of[-1,1]){b.ball(.036,s*.105,.29,.27,0x1c1a22,1,1,0);b.ball(.05,s*.17,.2,.235,0xe89a86,new T.Vector3(1,.7,.4),1,0);b.ball(.06,s*.29,.26,0,sk,1,1,0)}b.ball(.045,0,.225,.295,C(sk).multiplyScalar(.93),1,1,0);b.box(.1,.018,.02,0,.135,.272,0x9c4a42,0,0,0,0);
  if(hr!==null&&!o.scarf){b.ball(.31,0,.34,-.05,hr,new T.Vector3(1,.92,.95),1,.08);if(o.long)b.ball(.24,0,.1,-.17,hr,new T.Vector3(1,1.3,.6),1,.08)}if(o.bald)b.ball(.27,0,.33,.02,sk,1,2,.01);
  if(o.beard){b.ball(.2,0,.07,.16,o.beard,new T.Vector3(1,.95,.6),1,.08)}if(o.scarf){b.ball(.325,0,.3,-.045,o.scarf,1,2,.03);b.prism(.3,.22,.1,0,-.06,.16,o.scarf)}
  if(o.hat){b.cyl(.46,.48,.05,0,.44,0,o.hat,14);b.cyl(.24,.29,.24,0,.57,0,o.hat,12)}if(o.cap){b.ball(.31,0,.42,-.01,o.cap,new T.Vector3(1.03,.6,1.03),1,.04);b.box(.3,.04,.2,0,.4,.3,o.cap)}},0,1.18,0);
 const arm=s=>part(b=>{b.cyl(.075,.09,.42,0,-.2,0,cl,7);b.ball(.08,0,-.46,0,sk,1,1,.02)},s*.29,1.13,0),leg=s=>part(b=>{b.cyl(.095,.08,.5,0,-.25,0,c2,7);b.box(.17,.12,.29,0,-.55,.05,0x3e2b1e)},s*.13,.62,0);
 const aL=arm(-1),aR=arm(1),lL=leg(-1),lR=leg(1);aL.rotation.z=-.12;aR.rotation.z=.12;if(robe){lL.scale.y=lR.scale.y=.6;lL.position.y=lR.position.y=.36}
 g.add(body,head,aL,aR,lL,lR);g.scale.setScalar(o.s||1);g.userData={body,head,aL,aR,lL,lR,ph:Math.random()*9};return g}
function walkAnim(g,ph,k,carry){const u=g.userData,s=Math.sin(ph)*k;if(u.lL){u.lL.rotation.x=s*.75;u.lR.rotation.x=-s*.75;u.aL.rotation.x=carry?-1.3:-s*.65;u.aR.rotation.x=carry?-1.3:s*.65;u.body.position.y=u.head.position.y-1.18;u.head.position.y=1.18+Math.abs(Math.cos(ph))*.04*k}else if(u.legs)u.legs.forEach((l,i)=>l.rotation.x=(i%3?1:-1)*s*.6)}
function beast(o){const g=new T.Group(),l=o.l||1,h=o.h||.6,c=o.c,f=o.f||.32;
 g.add(part(b=>{b.ball(f,0,h+f*.6,0,c,new T.Vector3(1,1,l*1.6),1,o.wool?.02:.05);if(o.wool)for(let k=0;k<9;k++)b.ball(f*.55,Math.cos(k*2.4)*f*.7,h+f*.8+Math.sin(k*1.7)*f*.4,(k/8-.5)*f*2.4*l,c,1,1,.03);if(o.tail)b.cyl(.03,.09,o.tail,0,h+f*.6,-f*l*1.6-o.tail*.35,c,6,1.9)}));
 const hd=part(b=>{const q=f*.62,e=o.hc||c;b.ball(q,0,0,0,e,new T.Vector3(.85,.9,1.1),1,.03);b.ball(q*.62,0,-q*.2,q*1.1,o.mz||e,new T.Vector3(.9,.8,1.2),1,.02);for(const s of[-1,1]){b.ball(.04,s*q*.55,q*.25,q*.8,0x17131a,1,1,0);b.cyl(.01,q*.3,q*(o.ear||.8),s*q*.6,q*.9+(o.ear||.8)*q*.3,-q*.2,e,5,0,0,-s*(o.wool?1.5:.25));if(o.horn)b.cyl(.01,.05,.35,s*.09,q*1.3,-.05,0xd8cdb4,5,-.5)}},0,h+f*1.5,f*l*1.65);g.add(hd);
 if(o.neck)g.add(part(b=>b.cyl(f*.4,f*.55,f*1.7,0,0,0,c,7,.7),0,h+f*1.05,f*l*1.15));
 const legs=[];for(let i=0;i<4;i++){const m=part(b=>b.cyl(.06,.05,h,0,-h/2,0,o.lc||c,6),(i%2?1:-1)*f*.55,h+.05,(i<2?1:-1)*f*l*.95);g.add(m);legs.push(m)}g.userData={legs,head:hd};return g}
const BEAST={sheep:()=>beast({c:0xf8f4ea,wool:1,hc:0x4a4038,lc:0x4a4038,f:.36,h:.42}),goat:()=>beast({c:0xd9cdb8,horn:1,h:.6,f:.29,l:1.15}),wolf:()=>beast({c:0x7d8088,mz:0xb9bcc2,h:.62,f:.32,l:1.35,tail:.7,ear:1.1}),donkey:()=>{const g=beast({c:0x9a938e,mz:0xe8e2d8,h:.85,f:.42,l:1.2,ear:1.9,neck:1,tail:.6});g.add(part(b=>{b.box(.75,.1,.7,0,1.52,0,0xb8324a);b.box(.9,.4,.5,0,1.25,0,0x24396b)}));g.scale.setScalar(.95);return g},hare:()=>beast({c:0xa58b6c,h:.16,f:.2,ear:2.4}),
 hen:()=>{const g=new T.Group();g.add(part(b=>{b.ball(.2,0,.3,0,0xfbf5e6,new T.Vector3(.9,.9,1.2),1);b.ball(.11,0,.55,.18,0xfbf5e6,1,1);b.ball(.05,0,.66,.18,0xd8432f,1,0);b.cyl(0,.04,.12,0,.54,.32,0xf3a52b,5,PI/2);b.box(.2,.2,.06,0,.42,-.25,0xe3d8c0,-.5);for(const s of[-1,1])b.box(.03,.2,.03,s*.07,.1,0,0xf3a52b)}));return g},
 raven:()=>{const g=new T.Group();g.add(part(b=>{b.ball(.17,0,.3,0,0x1b1822,new T.Vector3(.8,.8,1.5),1);b.ball(.11,0,.47,.2,0x1b1822,1,1);b.cyl(0,.05,.2,0,.46,.38,0x3a3642,5,PI/2);for(const s of[-1,1]){b.ball(.022,s*.07,.5,.29,0xe04f5f,1,0,0);b.box(.02,.14,.02,s*.05,.12,0,0x3a3642)}b.box(.16,.03,.3,0,.3,-.32,0x1b1822)}));const w=[-1,1].map(s=>{const m=part(b=>b.box(.5,.03,.26,s*.25,0,0,0x231f2c),s*.08,.36,0);g.add(m);return m});g.userData={wings:w};return g}};
