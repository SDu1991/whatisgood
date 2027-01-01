/** Краска построек: дерево с волокном, штукатурка с пятнами, камень с трещинами. Фактура лежит в мировых координатах. */
import { paint } from './paint';
import { LAYER, surfaces } from './textures';

export const matB = paint({
  roughness: 0.78,
  rim: 0.3,
  em: 0.4,
  key: 'solid',
  uniforms: { uSurf: { value: surfaces } },
  patch: (s) => {
    s.vertexShader =
      'varying vec3 vWP,vWN;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=position;vWN=normal;');
    s.fragmentShader =
      'precision highp sampler2DArray;uniform sampler2DArray uSurf;varying vec3 vWP,vWN;float sh;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 {vec3 c=diffuseColor.rgb,an=abs(normalize(vWN));float l=dot(c,vec3(.3333));
 float rg=c.r/max(c.g,.01),gb=c.g/max(c.b,.01),sat=(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))/max(.01,max(c.r,max(c.g,c.b)));
 float wood=smoothstep(1.3,1.5,rg)*smoothstep(2.9,2.4,rg)*smoothstep(1.5,1.8,gb)*smoothstep(4.2,3.4,gb)*smoothstep(.62,.5,l);
 float st=(1.-wood)*smoothstep(.34,.22,sat)*smoothstep(.72,.6,l);
 vec2 p=an.y>.65?vWP.xz:an.x>an.z?vWP.zy:vWP.xy,q=an.y>.65?vWP.zx:p;
 vec4 t=texture(uSurf,vec3(p*.3,${LAYER.plaster}.));
 if(wood>.01)t=mix(t,texture(uSurf,vec3(q*vec2(.62,.3),${LAYER.wood}.))*vec4(1.12,1.12,1.12,1.),wood);
 if(st>.01)t=mix(t,texture(uSurf,vec3(p*.5,${LAYER.rock}.))*.35+texture(uSurf,vec3(p*.21+.4,${LAYER.rock}.))*.7,st*.75);
 float f=smoothstep(90.,12.,length(vViewPosition));diffuseColor.rgb*=mix(vec3(1.),t.rgb*2.02,mix(.5,1.,f));sh=t.a*mix(.018,.045,max(wood,st));}`,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
 {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
 float fd=dot(sx,r1);vec3 gd=sign(fd)*(dFdx(sh)*r1+dFdy(sh)*r2);normal=normalize(abs(fd)*normal-gd*smoothstep(22.,4.,length(vViewPosition)));}`,
        );
  },
});
