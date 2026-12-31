/** Небо и облака. */
import * as T from 'three';
import { r0 } from '../core/math';
import { C } from '../core/paint';
import { sc } from '../core/render';
import { GB, V3 } from '../core/shapes';

export const skyU = {
  a: { value: C(0x4f9bd9) },
  b: { value: C(0xfbe9c6) },
  s: { value: V3(0, 1, 0) },
  n: { value: 0 },
};
export const sky = new T.Mesh(
  new T.SphereGeometry(600, 48, 32),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyU,
    vertexShader:
      'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform vec3 a,b,s;uniform float n;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
 void main(){vec3 d=normalize(v);float k=pow(clamp(d.y*1.35+.04,0.,1.),.7);vec3 c=mix(b,a,k);float q=max(dot(d,s),0.);c+=vec3(1.,.86,.6)*(smoothstep(.9985,.9992,q)*.6+pow(q,220.)*.35+pow(q,8.)*.16)*(1.-n);
 vec3 g=floor(d*330.);if(d.y>0.&&h(g)>.9988)c+=n*.75;gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  }),
);
sc.add(sky);
export const cloudM = new T.MeshLambertMaterial({
    vertexColors: true,
    emissive: 0xe6eefc,
    emissiveIntensity: 0.5,
    fog: false,
  }),
  clouds: T.Mesh[] = [];
for (let i = 0; i < 11; i++) {
  const b = new GB();
  for (let k = 0; k < 9; k++) {
    const t = (k / 8) * 2 - 1;
    b.blob(r0(6, 8) * (1.15 - Math.abs(t) * 0.65), t * 24, r0(-1, 1) + (1 - t * t) * 3.5, r0(-5, 5), 0xffffff, {
      s: V3(1.15, 0.72, 1),
      d: 5,
      a: 0.1,
      j: 0,
      cc: [0, -6, 0, 0.25],
    });
  }
  const m = new T.Mesh(b.geo(), cloudM);
  m.position.set(r0(-300, 300), r0(95, 140), r0(-300, 300));
  sc.add(m);
  clouds.push(m);
}
