/** Небо: рассеянный свет, солнце, плывущие облака, звёзды. */
import * as T from 'three';
import { uLite } from '../core/pace';
import { uSkyA, uSkyB, uT } from '../core/paint';
import { coarse, sc } from '../core/render';
import { V3 } from '../core/shapes';

export const skyU = {
  a: uSkyA,
  b: uSkyB,
  s: { value: V3(0, 1, 0) },
  n: { value: 0 },
  /** Сколько облаков и насколько они тёмные. */
  cov: { value: 0.45 },
  dark: { value: 0 },
  uT,
  uLite,
};
export const sky = new T.Mesh(
  new T.SphereGeometry(1100, 48, 32),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyU,
    vertexShader:
      'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n // за всем миром, как бы близко он ни кончался\n gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader: `varying vec3 v;uniform vec3 a,b,s;uniform float n,cov,dark,uT,uLite;
 float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
 float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
 float fb(vec2 p){float r=0.,k=.5;for(int i=0;i<${coarse ? 4 : 6};i++){if(i>2&&uLite>.5)break;r+=ns(p)*k;p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;k*=.5;}return r;}
 void main(){vec3 d=normalize(v);float y=max(d.y,0.),k=1.-exp(-y*3.4);vec3 c=mix(b,a,k);float q=max(dot(d,s),0.),day=1.-n;
 c+=vec3(1.,.72,.42)*(pow(q,14.)*.3+pow(q,90.)*.5)*day;c+=vec3(1.,.9,.72)*smoothstep(.9993,.9997,q)*14.*day*(1.-dark*.8);
 if(d.y>.015){vec2 p=d.xz/(d.y+.14)*1.25+uT*vec2(.006,.0025);float w=fb(p*.9+4.),f=fb(p*1.7+w*1.6),e=smoothstep(1.-cov,1.-cov+.3,f*.62+w*.62);
  float l=clamp((f-fb(p*1.7+w*1.6+s.xz*.28))*2.6+.55,0.,1.);
  vec3 lit=mix(vec3(1.,.97,.93),vec3(1.,.76,.55),smoothstep(.45,.0,s.y))*(.95+pow(q,10.)*.9),sh=mix(a*.62+b*.34,vec3(.42,.45,.52),dark);
  vec3 cc=mix(sh,lit,l*(1.-dark*.6))*mix(1.,.16,n);c=mix(c,cc,e*.92*smoothstep(.015,.2,d.y));
  vec3 g=floor(d*330.);if(h(g)>.9986)c+=n*(1.-e)*.8*h(g+2.);}
 // ниже горизонта та же дымка
 c=mix(c,b,smoothstep(.0,-.06,d.y));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  }),
);
// рисуем после мира: облака считаем только там, где небо видно
sky.renderOrder = 5;
sky.frustumCulled = false;
sc.add(sky);
