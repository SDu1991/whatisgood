/** Живой огонь: языки пламени повёрнуты к камере и рисуются шейдером. */
import * as T from 'three';
import { uSunC, uT } from './paint';

const material = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneMinusSrcAlphaFactor,
  uniforms: { uT },
  vertexShader: `attribute vec4 spot;attribute float puff;uniform float uT;varying vec2 vU;varying float vS,vP;
 void main(){vU=uv*2.-1.;vS=fract(spot.x*.37+spot.z*.71+puff*.13)*20.;vP=puff;vec4 c=modelViewMatrix*vec4(spot.xyz,1.);float s=spot.w*length(modelMatrix[1].xyz);
 // язык стоит вертикально, клуб дыма и огня смотрит прямо в камеру
 vec3 up=puff>.5?vec3(0.,1.,0.):normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 rt=normalize(cross(up,vec3(0.,0.,1.)));
 c.xyz+=rt*vU.x*s*.62+up*(puff>.5?vU.y*.62:(vU.y+1.)*.5*1.55)*s;c.z+=s*.12;gl_Position=projectionMatrix*c;}`,
  fragmentShader: `uniform float uT;varying vec2 vU;varying float vS,vP;
 float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 void main(){float y=vU.y*.5+.5,a,heat;
 if(vP<.5){float q=n(vec2(vU.x*2.2+vS,y*2.1-uT*2.1+vS))*.65+n(vec2(vU.x*5.+vS,y*4.6-uT*3.7))*.35;
  float x=vU.x+(q-.5)*1.25*y,w=.52*pow(max(0.,1.-y),.72)*smoothstep(-.06,.2,y)+.02;float r=abs(x)/w;
  a=smoothstep(1.,.25,r+(q-.45)*.9*y)*smoothstep(1.,.8,y);heat=clamp(a*1.15-y*.55+.12*(1.-r),0.,1.);}
 else{float q=n(vU*2.1+vec2(vS,-uT*2.6))*.6+n(vU*4.7+vec2(vS,-uT*4.2))*.4,r=length(vU);a=smoothstep(.95,.2,r+(q-.5)*.9);heat=clamp(a*1.05-r*.5+(q-.5)*.5,0.,1.);}
 vec3 c=mix(vec3(.9,.13,.015),vec3(1.5,.55,.06),smoothstep(.08,.45,heat));c=mix(c,vec3(2.1,1.5,.62),smoothstep(.42,.9,heat));
 gl_FragColor=vec4(c*a,a*.72);}`,
});
/** Каждый язык: x, y основания, z, высота; пятое число 1 делает из него огненный клуб. */
export function flames(list: number[][]) {
  const g = new T.BufferGeometry();
  const spot: number[] = [];
  const puff: number[] = [];
  const uv: number[] = [];
  const ix: number[] = [];
  const box = new T.Box3();
  const v = new T.Vector3();
  list.forEach(([x, y, z, s, p = 0], i) => {
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      spot.push(x, y, z, s);
      puff.push(p);
      uv.push(a, b);
    }
    ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    box.expandByPoint(v.set(x - s, y - s, z - s)).expandByPoint(v.set(x + s, y + s * 1.6, z + s));
  });
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      spot.filter((_, i) => i % 4 < 3),
      3,
    ),
  );
  g.setAttribute('spot', new T.Float32BufferAttribute(spot, 4));
  g.setAttribute('puff', new T.Float32BufferAttribute(puff, 1));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.boundingSphere = box.getBoundingSphere(new T.Sphere());
  const m = new T.Mesh<T.BufferGeometry, T.ShaderMaterial>(g, material);
  m.renderOrder = 4;
  return m;
}

/** Облака: мягкие клубы, свет ложится сверху, снизу холодная тень. */
const vapour = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { uT, uSunC },
  vertexShader: `attribute vec4 spot;varying vec2 vU;varying float vS,vB;
 void main(){vU=uv*2.-1.;vS=fract(sin(dot(spot.xz,vec2(12.9898,78.233)))*43.5)*40.;vec4 w=modelMatrix*vec4(spot.xyz,1.);vec4 c=viewMatrix*w;
 vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),f=normalize(c.xyz),rt=normalize(cross(f,up));up=mix(up,cross(rt,f),.5);
 c.xyz+=(rt*vU.x*1.5+up*vU.y*.85)*spot.w;vB=vU.y*.85*spot.w+spot.y;gl_Position=projectionMatrix*c;}`,
  fragmentShader: `uniform float uT;uniform vec3 uSunC;varying vec2 vU;varying float vS,vB;
 float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 float fb(vec2 p){return n(p)*.5+n(p*2.1+7.)*.27+n(p*4.3+3.)*.15+n(p*8.7)*.08;}
 void main(){vec2 p=vU*1.7+vS+uT*.02;float q=fb(p),r=length(vU*vec2(1.,1.08)),d=smoothstep(.98,.34,r+(q-.5)*1.15);if(d<.01)discard;
 // соседняя точка ближе к свету темнее или светлее: получается объём
 float l=clamp(.5+(q-fb(p+vec2(.12,.3)))*2.6+vU.y*.42,0.,1.);
 vec3 c=mix(vec3(.3,.33,.5),vec3(1.,.97,.93),l)*(uSunC*.62+vec3(.2,.21,.3));
 gl_FragColor=vec4(c,d*.9*smoothstep(-.35,.9,vB));}`,
});
/** Каждое облако: x, y, z, размер. */
export function clouds(list: number[][]) {
  const m = flames(list);
  m.material = vapour;
  m.renderOrder = 3;
  return m;
}
