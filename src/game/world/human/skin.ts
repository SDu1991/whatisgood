/** Материал человека: кожа, ткань, волосы, глаза и металл в одном шейдере. */
import * as T from 'three';
import { paint } from '../../core/paint';
import { LAYER, surfaces } from '../../core/textures';

const patch = (stone: boolean) => (s: { vertexShader: string; fragmentShader: string }) => {
  s.vertexShader =
    'attribute float kind;varying float vKind;varying vec2 vU;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind=kind;vU=uv;');
  s.fragmentShader =
    `precision highp sampler2DArray;uniform sampler2DArray uSurf;varying float vKind;varying vec2 vU;float hb=0.,hk=0.;
 float hit(float k){return 1.-step(.5,abs(vKind-k));}\n` +
    s.fragmentShader
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 {float d=length(vViewPosition),near=smoothstep(7.,1.5,d);
 if(hit(0.)>.5){
  // переплетение нитей видно вблизи, крупные пятна всегда
  vec2 q=vU*1500.;float w=max(fwidth(q.x),fwidth(q.y)),f=smoothstep(1.6,.5,w);
  float wv=mix(sin(q.x)*.5+.5,sin(q.y)*.5+.5,step(0.,sin(q.x*.5)*sin(q.y*.5)));
  float t=texture(uSurf,vec3(vU*2.3,${LAYER.plaster}.)).g;
  diffuseColor.rgb*=mix(1.,.8+.4*wv,f*.7)*(.62+t*.78);hb=wv*.0004*f+t*.0035;
 }else if(hit(1.)>.5){
  float t=texture(uSurf,vec3(vU*9.,${LAYER.plaster}.)).g,p=texture(uSurf,vec3(vU*26.,${LAYER.soil}.)).a;
  diffuseColor.rgb*=.86+t*.28;hb=p*.00035*near;
 }else if(hit(2.)>.5){
  float t=texture(uSurf,vec3(vU*3.,${LAYER.plaster}.)).g,p=texture(uSurf,vec3(vU*8.,${LAYER.rock}.)).a;
  diffuseColor.rgb*=.6+t*.5+p*.3;hb=p*.0016;
 }else if(hit(3.)>.5){
  float a=texture(uSurf,vec3(vU.x*11.,vU.y*.7,${LAYER.wood}.)).a,b=sin(vU.x*2600.)*.5+.5,f=smoothstep(2.2,.6,fwidth(vU.x*2600.));
  float g=mix(a,a*.6+b*.4,f);diffuseColor.rgb*=.5+g*1.05;hb=g*.0016;hk=g;
 }else if(hit(8.)>.5){
  // короткая шерсть: штрихи вдоль тела
  float a=texture(uSurf,vec3(vU.x*9.,vU.y*1.6,${LAYER.wood}.)).a,p=texture(uSurf,vec3(vU*vec2(7.,2.6),${LAYER.soil}.)).a;
  diffuseColor.rgb*=.62+a*.5+p*.3;hb=(a+p)*.0012;
 }else if(hit(9.)>.5){
  float p=texture(uSurf,vec3(vU*3.4,${LAYER.soil}.)).a,q=texture(uSurf,vec3(vU*9.,${LAYER.soil}.)).a;
  diffuseColor.rgb*=.55+p*.5+q*.3;hb=p*.007+q*.002;
 }else if(hit(10.)>.5){
  // чешуя: ряды внахлёст
  vec2 q=vU*vec2(1.,1.15);float rw=floor(q.y);q.x+=.5*mod(rw,2.);vec2 f=fract(q)-vec2(.5,.0);float e=1.-length(f*vec2(1.5,.95)),w=fwidth(q.x)+fwidth(q.y),k=smoothstep(.9,.25,w);
  float id=fract(sin(dot(floor(q),vec2(12.9,78.2)))*43758.5);
  diffuseColor.rgb*=mix(1.,(.58+.6*smoothstep(-.05,.35,e))*(.82+.36*id),k);hb=smoothstep(-.1,.5,e)*.012*k;
 }else if(hit(4.)>.5){
  float r=length(vU),an=atan(vU.y,vU.x);vec3 iris=diffuseColor.rgb*(.75+.5*sin(an*23.)*sin(an*9.+1.)+.5*smoothstep(.45,.9,r));
  vec3 c=mix(vec3(.79,.74,.7),vec3(.72,.5,.44),smoothstep(1.35,2.3,r)*.6);
  c=mix(iris,c,smoothstep(.93,1.03,r));c*=mix(1.,.28,smoothstep(.22,.0,abs(r-.96)));c=mix(vec3(.012),c,smoothstep(.36,.43,r));
  // тень от верхнего века
  diffuseColor.rgb=c*mix(1.,.5,smoothstep(.2,1.5,vU.y));
 }
 ${stone ? 'float g=dot(diffuseColor.rgb,vec3(.3,.5,.2)),p=texture(uSurf,vec3(vU*2.,' + LAYER.rock + '.)).a;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(g)*vec3(1.05,1.,.9)+.1,.34)*(.72+p*.5);hb=p*.004;' : ''}
 }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
 roughnessFactor=${stone ? '.78' : 'hit(0.)*.93+hit(1.)*.52+hit(2.)*.5+hit(3.)*(.56-hk*.16)+hit(4.)*.04+hit(5.)*.34+hit(6.)*.06+hit(7.)*.9+hit(8.)*.72+hit(9.)*.95+hit(10.)*.62'};`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
 metalnessFactor=${stone ? '0.' : 'hit(5.)*.85'};`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
 {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
 float fd=dot(sx,r1);vec3 gd=sign(fd)*(dFdx(hb)*r1+dFdy(hb)*r2);normal=normalize(abs(fd)*normal-gd*smoothstep(9.,2.,length(vViewPosition)));}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
 {vec3 sd=normalize((viewMatrix*vec4(uSun,0.)).xyz);float nl=dot(normal,sd),vw=saturate(dot(normal,normalize(vViewPosition)));
 // свет проходит сквозь кожу и делает край тени тёплым
 totalEmissiveRadiance+=hit(1.)*diffuseColor.rgb*vec3(1.,.28,.16)*uSunC*(exp(-pow((nl+.05)*3.2,2.))*.16+.03);
 totalEmissiveRadiance+=(hit(0.)*.2+(hit(8.)+hit(9.))*.34)*diffuseColor.rgb*uSunC*pow(1.-vw,3.);
 totalEmissiveRadiance+=hit(7.)*diffuseColor.rgb*vec3(3.4,2.2,1.);
 // блик на волосах тянется поперёк прядей
 vec3 hv=normalize(sd+normalize(vViewPosition));float an=dot(normal,hv);
 totalEmissiveRadiance+=hit(3.)*(diffuseColor.rgb*.9+.05)*uSunC*pow(saturate(an),26.)*(.25+hk)*.34*step(0.,nl+.2);}`,
      );
};
const make = (stone: boolean) =>
  paint({
    side: T.DoubleSide,
    rim: 0.35,
    em: 0.4,
    key: stone ? 'statue' : 'human',
    uniforms: { uSurf: { value: surfaces } },
    patch: patch(stone),
  });
export const humanM = make(false);
/** Раскрашенная статуя: те же ткани и лица, но из камня. */
export const statueM = make(true);
