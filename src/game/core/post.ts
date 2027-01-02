/** Кадр после рисования: затенение в углах, лучи солнца, сияние ярких мест, плёночная кривая. */
import * as T from 'three';
import { pace } from './pace';
import { uSun, uSunC } from './paint';
import { cam, FILM, quality, ren, sc } from './render';

const quad = new T.Mesh(new T.PlaneGeometry(2, 2));
quad.frustumCulled = false;
const qs = new T.Scene();
qs.add(quad);
const qc = new T.Camera();
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (fragmentShader: string, uniforms: Record<string, T.IUniform>) =>
  new T.ShaderMaterial({
    vertexShader: VS,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
const half = (o: T.RenderTargetOptions = {}) =>
  new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o });
const draw = (m: T.ShaderMaterial, to: T.WebGLRenderTarget | null) => {
  quad.material = m;
  ren.setRenderTarget(to);
  ren.render(qs, qc);
};

const main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
const ao = half({ type: T.UnsignedByteType }),
  ao2 = half({ type: T.UnsignedByteType }),
  rays = half(),
  mips = [0, 1, 2, 3, 4].map(() => half());
const inv = { value: new T.Matrix4() },
  proj = { value: new T.Matrix4() },
  px = { value: new T.Vector2() },
  dt = { value: main.depthTexture };
const DEPTH =
  'uniform sampler2D tD;uniform mat4 uInv;vec3 pos(vec2 u){vec4 p=uInv*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);return p.xyz/p.w;}';
const aoM = pass(
  `varying vec2 v;uniform mat4 uProj;uniform vec2 uPx;${DEPTH}
 void main(){float d0=texture2D(tD,v).r;if(d0>.99999){gl_FragColor=vec4(1.);return;}
 vec3 p=pos(v);if(-p.z>110.){gl_FragColor=vec4(1.);return;}
 vec3 a=pos(v+vec2(uPx.x,0.))-p,b=p-pos(v-vec2(uPx.x,0.)),c=pos(v+vec2(0.,uPx.y))-p,d=p-pos(v-vec2(0.,uPx.y));
 vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float r0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,o=0.;
 for(int i=0;i<14;i++){float t=(float(i)+.5)/14.,rad=mix(.12,1.9,t*t)*(1.-.0*t),an=r0+float(i)*2.3999632;
  float sr=rad*uProj[1][1]*.5/-p.z;sr=min(sr,.16);
  vec2 u=v+vec2(cos(an)*uProj[0][0]/uProj[1][1],sin(an))*sr;vec3 q=pos(u)-p;float l=length(q);
  o+=max(0.,dot(q,n)/(l+.001)-.12)*smoothstep(2.6,.3,l);}
 o=clamp(1.-o/14.*1.9,0.,1.);gl_FragColor=vec4(mix(o,1.,smoothstep(60.,110.,-p.z)),clamp(-p.z/110.,0.,1.),0.,1.);}`,
  { tD: dt, uInv: inv, uProj: proj, uPx: px },
);
const blurM = pass(
  `varying vec2 v;uniform sampler2D tA;uniform vec2 uPx;
 void main(){vec4 c=texture2D(tA,v);float s=0.,w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec4 t=texture2D(tA,v+(vec2(float(i),float(j))+.5)*uPx);float k=exp(-abs(t.g-c.g)*260.);s+=t.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`,
  { tA: { value: ao.texture }, uPx: { value: new T.Vector2() } },
);
const downM = pass(
  `varying vec2 v;uniform sampler2D tA;uniform vec2 uPx;uniform float uCut;
 void main(){vec3 c=(texture2D(tA,v+uPx).rgb+texture2D(tA,v-uPx).rgb+texture2D(tA,v+vec2(uPx.x,-uPx.y)).rgb+texture2D(tA,v+vec2(-uPx.x,uPx.y)).rgb)*.25;
 if(uCut>0.){c=min(c,vec3(12.));float l=max(c.r,max(c.g,c.b));c*=max(0.,l-uCut)/max(l,.001);}gl_FragColor=vec4(c,1.);}`,
  { tA: { value: null }, uPx: { value: new T.Vector2() }, uCut: { value: 0 } },
);
const upM = pass(
  `varying vec2 v;uniform sampler2D tA;uniform vec2 uPx;
 void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)c+=texture2D(tA,v+vec2(float(i),float(j))*uPx).rgb*(i==0?2.:1.)*(j==0?2.:1.);gl_FragColor=vec4(c/16.*.85,1.);}`,
  { tA: { value: null }, uPx: { value: new T.Vector2() } },
);
upM.blending = T.AdditiveBlending;
upM.transparent = true;
const raysM = pass(
  `varying vec2 v;uniform sampler2D tD,tA;uniform vec2 uS;uniform float uK;
 void main(){float o=0.;vec2 d=(uS-v)/26.,u=v+d*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float w=1.;
 for(int i=0;i<26;i++){u+=d;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;o+=step(.99999,texture2D(tD,u).r)*w;w*=.955;}
 gl_FragColor=vec4(vec3(o/26.*uK*smoothstep(1.1,.0,distance(v,uS))),1.);}`,
  { tD: dt, tA: { value: null }, uS: { value: new T.Vector2() }, uK: { value: 0 } },
);
const lastM = pass(
  `varying vec2 v;uniform sampler2D tC,tA,tB,tR;uniform vec3 uSunC;uniform float uAo,uT,uBig,uGlow;uniform vec2 uPx;
 ${FILM}
 // плавное увеличение, когда мир нарисован мельче холста
 vec3 big(vec2 u){vec2 z=1./uPx,p=u*z,q=floor(p-.5)+.5,f=p-q,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),
  w=w1+w2,a=(q-1.)*uPx,b=(q+w2/w)*uPx,d=(q+2.)*uPx;
  vec3 c=texture2D(tC,vec2(b.x,a.y)).rgb*w.x*w0.y+texture2D(tC,vec2(a.x,b.y)).rgb*w0.x*w.y+texture2D(tC,b).rgb*w.x*w.y+texture2D(tC,vec2(d.x,b.y)).rgb*w3.x*w.y+texture2D(tC,vec2(b.x,d.y)).rgb*w.x*w3.y;
  return max(vec3(0.),c/(w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y));}
 void main(){vec3 c=uBig>.5?big(v):texture2D(tC,v).rgb;
 if(uBig>-.5){vec3 n=texture2D(tC,v+vec2(0.,uPx.y)).rgb+texture2D(tC,v-vec2(0.,uPx.y)).rgb+texture2D(tC,v+vec2(uPx.x,0.)).rgb+texture2D(tC,v-vec2(uPx.x,0.)).rgb;
 c=max(vec3(0.),c+clamp((c-n*.25)*.22,-.06*(c+.1),.06*(c+.1)));}
 // сквозь прозрачное дерево затенение листьев на героя не ложится
 if(uAo>0.){float a=mix(1.,texture2D(tA,v).r,uAo*smoothstep(.82,.95,texture2D(tC,v).a));c*=mix(vec3(a),vec3(1.),vec3(.06,.03,.0)*(1.-a));}else c*=.9;
 if(uGlow>0.)c+=texture2D(tB,v).rgb*uGlow+texture2D(tR,v).r*uSunC*.16;
 c=film(c);vec2 q=v-.5;c*=1.-dot(q,q)*.34;c+=(fract(sin(dot(v+fract(uT),vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  {
    tC: { value: main.texture },
    tA: { value: ao2.texture },
    tB: { value: mips[0].texture },
    tR: { value: rays.texture },
    uSunC,
    uAo: { value: 0.92 },
    uT: { value: 0 },
    uBig: { value: 0 },
    uGlow: { value: 0.1 },
    uPx: px,
  },
);
/** Куда рисуется мир. */
export const target = () => (quality.post ? main : null);
const size = new T.Vector2();
export function resizePost() {
  ren.getDrawingBufferSize(size);
  const w = Math.max(8, Math.round(size.x * pace.zoom));
  const h = Math.max(8, Math.round(size.y * pace.zoom));
  if (main.samples !== pace.msaa) {
    main.samples = pace.msaa;
    main.dispose();
  }
  if (main.width === w && main.height === h) return;
  main.setSize(w, h);
  px.value.set(1 / w, 1 / h);
  for (const t of [ao, ao2]) t.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
  rays.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
  mips.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
  blurM.uniforms.uPx.value.set(2 / w, 2 / h);
}
const sp = new T.Vector3();
let shone = true;
/** Сияние ярких мест. */
function bloom() {
  let from: T.WebGLRenderTarget = main;
  mips.forEach((t, i) => {
    downM.uniforms.tA.value = from.texture;
    downM.uniforms.uPx.value.set(0.5 / t.width, 0.5 / t.height);
    downM.uniforms.uCut.value = i ? 0 : 0.95;
    draw(downM, t);
    from = t;
  });
  ren.autoClear = false;
  for (let i = mips.length - 1; i > 0; i--) {
    upM.uniforms.tA.value = mips[i].texture;
    upM.uniforms.uPx.value.set(1 / mips[i].width, 1 / mips[i].height);
    draw(upM, mips[i - 1]);
  }
  ren.autoClear = true;
}
/** Нарисовать кадр. На слабых устройствах без дополнительных проходов. */
export function paintFrame(time: number) {
  if (!quality.post) {
    ren.setRenderTarget(null);
    ren.render(sc, cam);
    return;
  }
  resizePost();
  ren.setRenderTarget(main);
  ren.render(sc, cam);
  inv.value.copy(cam.projectionMatrixInverse);
  proj.value.copy(cam.projectionMatrix);
  lastM.uniforms.uAo.value = pace.ao ? 0.92 : 0;
  if (pace.ao) {
    draw(aoM, ao);
    draw(blurM, ao2);
  }
  // лучи видны, когда смотришь в сторону солнца
  sp.copy(uSun.value).multiplyScalar(500).add(cam.position).project(cam);
  const ahead = sp.z < 1 && uSun.value.y > 0.02;
  raysM.uniforms.uS.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5);
  const beam = ahead && pace.rays ? Math.max(0, 1.25 - Math.hypot(sp.x, sp.y) * 0.5) : 0;
  raysM.uniforms.uK.value = beam;
  // лучей не видно: достаточно один раз стереть прошлые
  if (beam || shone) draw(raysM, rays);
  shone = beam > 0;
  lastM.uniforms.uGlow.value = pace.bloom ? 0.1 : 0;
  if (pace.bloom) bloom();
  lastM.uniforms.uT.value = time;
  lastM.uniforms.uBig.value = pace.zoom < 0.999 ? 1 : pace.lite ? -1 : 0;
  draw(lastM, null);
}
