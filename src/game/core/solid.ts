/** Материал построек: штукатурка с отбитыми местами, кладка, кирпич, солома, железо, дерево с волокном. */
import * as T from 'three';
import { FADE } from './foliage';
import { matL, paint, type PaintOptions } from './paint';
import { LAYER, surfaces } from './textures';

const HEAD = 'attribute vec3 mk;varying vec3 vMk;';
/** Насколько темно: окна горят ночью, днём в них отражается небо. */
export const uDusk = { value: 0 };
const solid = (key: string, o: PaintOptions = {}) =>
  paint({
    roughness: 0.82,
    rim: 0.22,
    em: 0.35,
    key,
    ...o,
    side: T.DoubleSide,
    uniforms: { uSurf: { value: surfaces } },
    patch: (s) => {
      s.vertexShader =
        HEAD +
        'varying vec3 vWP,vWN;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvWP=position;if(vWP.x>1000.)vWP.x-=2000.;vWN=normal;vMk=mk;',
        );
      s.fragmentShader =
        `precision highp sampler2DArray;uniform sampler2DArray uSurf;varying vec3 vWP,vWN,vMk;float sh=0.,rgh=.82,met=0.;
 float is(float k){return 1.-step(.5,abs(vMk.z-k));}
 vec4 S(vec2 p,float l){return texture(uSurf,vec3(p,l));}\n` +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
 {vec3 c=diffuseColor.rgb;vec2 q=vMk.xy;float dist=length(vViewPosition),f=smoothstep(110.,14.,dist);
 if(vMk.z<.5){vec3 an=abs(normalize(vWN));float l=dot(c,vec3(.3333));
 float rg=c.r/max(c.g,.01),gb=c.g/max(c.b,.01),sat=(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))/max(.01,max(c.r,max(c.g,c.b)));
 float wood=smoothstep(1.3,1.5,rg)*smoothstep(2.9,2.4,rg)*smoothstep(1.5,1.8,gb)*smoothstep(4.2,3.4,gb)*smoothstep(.62,.5,l);
 float st=(1.-wood)*smoothstep(.34,.22,sat)*smoothstep(.72,.6,l);
 vec2 p=an.y>.65?vWP.xz:an.x>an.z?vWP.zy:vWP.xy,r=an.y>.65?vWP.zx:p;
 vec4 t=S(p*.3,${LAYER.plaster}.);
 if(wood>.01)t=mix(t,S(r*vec2(.62,.3),${LAYER.wood}.)*vec4(1.12,1.12,1.12,1.),wood);
 if(st>.01)t=mix(t,S(p*.5,${LAYER.rock}.)*.35+S(p*.21+.4,${LAYER.rock}.)*.7,st*.75);
 diffuseColor.rgb*=mix(vec3(1.),t.rgb*2.02,mix(.5,1.,f));sh=t.a*mix(.018,.045,max(wood,st));
 }else if(is(1.)+is(12.)>.5){
  // штукатурка: у земли грязь, местами отвалилась до кирпича
  vec4 a=S(q*.31,${LAYER.plaster}.),b=S(q*.083+.37,${LAYER.plaster}.),k=S(q*.19+.1,${LAYER.rock}.);
  float n=b.a*.65+a.a*.35,low=smoothstep(1.9,.5,q.y),gone=is(1.)*smoothstep(.0,.045,n-.605+low*.05);
  vec3 w=c*(.5+a.r*.95)*(.84+b.r*.32)*mix(vec3(1.),vec3(.96,.9,.8),smoothstep(.35,.6,b.a)*.5);
  w*=mix(vec3(1.),vec3(.62,.55,.46),smoothstep(1.5,.35,q.y+a.a*.9)*.7);
  w*=1.-smoothstep(.16,.02,k.a)*.2;
  vec4 br=S(q,${LAYER.brick}.);
  float rim=gone*(1.-smoothstep(.045,.085,n-.605+low*.05));
  diffuseColor.rgb=mix(w,br.rgb*vec3(1.02,.96,.9)*.9,gone)*(1.-rim*.35);
  sh=mix(a.a*.02+.022,br.a*.014,gone);rgh=.93;
 }else if(is(2.)>.5){
  vec4 a=S(q*vec2(.5,.5),${LAYER.masonry}.),b=S(q*.13,${LAYER.plaster}.),r=S(q*.9,${LAYER.rock}.);
  diffuseColor.rgb=c*a.rgb*2.1*(.72+r.r*.62)*(.8+b.r*.4);
  // мох в швах у земли
  float ms=smoothstep(.55,.2,a.a)*smoothstep(1.1,.1,q.y)*smoothstep(.45,.6,b.a+.1);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.15,.04),ms*.7);
  sh=a.a*.05+r.a*.012;rgh=.9;
 }else if(is(3.)>.5){vec4 a=S(q,${LAYER.brick}.),b=S(q*.17,${LAYER.plaster}.);diffuseColor.rgb=c*a.rgb*2.*(.7+b.r*.6);sh=a.a*.016;rgh=.92;
 }else if(is(4.)>.5){vec4 a=S(q*vec2(.55,.42),${LAYER.thatch}.),b=S(q*.11,${LAYER.plaster}.);
  diffuseColor.rgb=c*a.rgb*2.5*(.6+b.r*.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.17,.05),smoothstep(.52,.68,b.a)*.55);sh=a.a*.05;rgh=.97;
 }else if(is(5.)>.5){vec4 a=S(q*1.7,${LAYER.rock}.);diffuseColor.rgb*=.6+a.r*.9;rgh=.42+a.a*.3;met=.75;sh=a.a*.002;
 }else if(is(7.)>.5){vec4 a=S(q*vec2(1.05,.34),${LAYER.wood}.),b=S(q*vec2(3.1,.5)+.3,${LAYER.wood}.),d=S(q*.2,${LAYER.plaster}.);
  diffuseColor.rgb*=(.25+a.r*1.25+(b.r-.45)*.9)*(.72+d.r*.56);sh=a.a*.03+b.a*.012;rgh=.84;
 }else if(is(8.)>.5){vec4 a=S(vWP.xz*.9,${LAYER.rock}.),b=S(vWP.xz*.16,${LAYER.plaster}.);
  diffuseColor.rgb*=(.55+a.r*.8)*(.7+b.r*.6);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.18,.07),smoothstep(.55,.72,b.a)*.5*(.5+a.a));sh=a.a*.01;rgh=.8;
 }else if(is(10.)>.5){vec4 a=S(q*.55,${LAYER.rock}.),b=S(q*.21,${LAYER.plaster}.);
  diffuseColor.rgb*=(.5+a.r*1.05)*(.72+b.r*.56);sh=a.a*.014+b.a*.012;rgh=.9;
 }else if(is(11.)>.5){vec4 a=S(q*.4,${LAYER.plaster}.);vec2 w=sin(q*900.);diffuseColor.rgb*=(.78+a.r*.46)*(1.+.07*w.x*w.y*f);sh=a.a*.006;rgh=.95;
 }else if(is(9.)>.5){vec4 b=S(vWP.xz*1.3+vWP.y,${LAYER.plaster}.);diffuseColor.rgb*=.55+b.r*.9;rgh=.6;}
 }`,
          )
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rgh;')
          .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met;')
          .replace(
            '#include <normal_fragment_begin>',
            `#include <normal_fragment_begin>
 {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
 float fd=dot(sx,r1);vec3 gd=sign(fd)*(dFdx(sh)*r1+dFdy(sh)*r2);normal=normalize(abs(fd)*normal-gd*smoothstep(30.,5.,length(vViewPosition)));}`,
          );
      o.patch?.(s);
    },
  });
export const matB = solid('solid2');
/** То же для пальм, кипарисов и олив: умеют становиться прозрачными. */
export const matTree = solid('solidTree', {
  alphaToCoverage: true,
  patch: (s) => {
    s.vertexShader =
      FADE.head + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + FADE.vertex);
    s.fragmentShader =
      'varying vec3 vFd;\n' +
      s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>' + FADE.ghost);
  },
});
/** Стекло (KIND.glass) днём тёмное и отражает небо, ночью светится. */
const glazed = () => {
  const m = new T.MeshBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = glaze;
  return m;
};
const glaze = (s: T.WebGLProgramParametersWithUniforms) => {
  s.uniforms.uDusk = uDusk;
  s.vertexShader =
    HEAD +
    'varying vec3 vWN,vWV;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvMk=mk;vWN=normal;vWV=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;',
    );
  s.fragmentShader =
    'varying vec3 vMk,vWN,vWV;uniform float uDusk;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
 if(vMk.z>5.5&&vMk.z<6.5){vec3 v=normalize(vWV),r=reflect(v,normalize(vWN+vec3(sin(vMk.x*9.+vMk.y*5.),cos(vMk.y*11.),sin(vMk.x*7.))*.02));
 float fr=.16+.84*pow(1.-abs(dot(v,normalize(vWN))),4.);
 vec3 sky=mix(vec3(.1,.12,.07),vec3(.52,.66,.84),smoothstep(-.05,.12,r.y+sin(r.x*14.+r.z*9.)*.03));
 vec3 day=mix(vec3(.018,.02,.022),sky,fr*.75);
 float warm=.75+.25*sin(vMk.x*3.1)*sin(vMk.y*2.3);
 diffuseColor.rgb=mix(day,diffuseColor.rgb*warm,uDusk);}`,
    );
};
/** Окна домов и огни. */
export const winM = glazed();
/** Витражи и свечи костёла. */
export const hallM = glazed();
hallM.color = matL.color;
