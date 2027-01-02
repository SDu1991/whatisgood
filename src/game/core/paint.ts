/** Краски: матовая основа, собственное свечение цвета и светлый ободок по краю формы. */
import * as T from 'three';
import { uDots, uLite } from './pace';

export const uT = { value: 0 };
export const uEm = { value: 0.24 };
export const uRim = { value: 0.3 };
/** Солнце: направление в мире и цвет с силой. */
export const uSun = { value: new T.Vector3(0, 1, 0) };
export const uSunC = { value: new T.Color(1, 1, 1) };
const WIND = `#include <begin_vertex>
 #ifdef USE_INSTANCING
 float sw=max(0.,position.y-.1)*.045;vec3 wo=instanceMatrix[3].xyz;transformed.x+=sin(uT*1.5+wo.x*.3+position.y*.5)*min(sw,.16);transformed.z+=cos(uT*1.1+wo.z*.3)*min(sw,.12);
 #endif`;
type Shader = { vertexShader: string; fragmentShader: string; uniforms: Record<string, T.IUniform> };
export interface PaintOptions extends T.MeshStandardMaterialParameters {
  /** Качать ветром. */
  wind?: boolean;
  /** Сила собственного свечения. */
  em?: number;
  /** Сила светлого ободка. */
  rim?: number;
  /** Есть ли короткий путь и не зависит ли свет от стороны листа. */
  short?: boolean;
  soft?: boolean;
  /** Дополнительная правка шейдера. */
  patch?: (s: Shader) => void;
  key?: string;
  uniforms?: Record<string, T.IUniform>;
}
/** Воздух: даль синеет, у солнца теплеет, в низинах стоит дымка. */
export const uMist = { value: 0.2 };
/** Цвет неба над головой и у горизонта: дальние холмы понемногу светлеют до них. */
export const uSkyA = { value: new T.Color(0x4f9bd9) };
export const uSkyB = { value: new T.Color(0xfbe9c6) };
const HAZE = `
#ifdef USE_FOG
 {vec3 vd=-vViewPosition;float fd=length(vd);vec3 wd=vd*mat3(viewMatrix);float y=cameraPosition.y+wd.y;
 float f=smoothstep(fogNear,fogFar,fd);f=max(f,1.-exp(-fd*fd*3.2/(fogFar*fogFar)));
 f=max(f,uMist*exp(-max(0.,y-.5)*.16)*(1.-exp(-fd*.018)));
 float sg=pow(saturate(dot(wd/max(fd,.001),uSun)),8.);
 vec3 sk=mix(uSkyB,uSkyA,1.-exp(-max(wd.y/max(fd,.001),0.)*3.4));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor+uSunC*sg*.1,sk,min(.7,1.-exp(-max(0.,fd/fogFar-.55)*1.3))),f);}
#endif`;
/**
 * Короткий путь для слабых видеокарт: те же краски, солнце, тень, небо и дымка, но без бликов и мелкого рельефа.
 * Дальше по шейдеру точка уже не идёт. leaf: лист светится насквозь и с изнанки освещён так же.
 */
const SHORT = (em: string, leaf: boolean) => `
 if(uLite>.5){vec3 ln=normalize(vNormal);${!leaf ? '\n#ifdef DOUBLE_SIDED\nif(!gl_FrontFacing)ln=-ln;\n#endif\n' : ''}
 vec3 lc=hemisphereLights[0].skyColor*(.5+.5*dot(ln,hemisphereLights[0].direction))+hemisphereLights[0].groundColor*(.5-.5*dot(ln,hemisphereLights[0].direction));
 #ifdef USE_ENVMAP
 lc+=vec3(2.4,2.65,2.75)*envMapIntensity;
 #endif
 float ld=saturate(dot(ln,directionalLights[0].direction));
 #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
 if(ld>0.&&receiveShadow)ld*=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
 #endif
 lc+=directionalLights[0].color*ld;
 #if NUM_POINT_LIGHTS>0
 {vec3 lp=pointLights[0].position+vViewPosition;float pd=length(lp);lc+=pointLights[0].color*(saturate(dot(ln,lp/pd))*getDistanceAttenuation(pd,pointLights[0].distance,pointLights[0].decay));}
 #endif
 float lr=1.-saturate(dot(ln,normalize(vViewPosition)));
 vec3 ls=directionalLights[0].color*ld*.011;
 #ifdef USE_ENVMAP
 ls+=vec3(.76,.85,.9)*envMapIntensity*(.04+.22*lr*lr*lr*lr);
 #endif
 gl_FragColor=vec4(diffuseColor.rgb*(lc*.31831+uEm*${em}${leaf ? '+uSunC*.05' : ''})+ls+emissive,diffuseColor.a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 ${HAZE}
 return;}
#include <roughnessmap_fragment>`;
export function paint({
  short = true,
  soft: flat = false,
  wind,
  em = 1,
  rim = 1,
  patch,
  key = '',
  uniforms,
  ...p
}: PaintOptions = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, ...p });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT, uEm, uRim, uSun, uSunC, uMist, uSkyA, uSkyB, uLite, uDots }, uniforms);
    if (wind) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', WIND);
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader;
    s.fragmentShader =
      'uniform float uT,uEm,uRim,uMist;uniform vec3 uSun,uSunC,uSkyA,uSkyB;\n' +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
 {float fr=1.-saturate(dot(normal,normalize(vViewPosition)));
 totalEmissiveRadiance+=diffuseColor.rgb*uEm*${em.toFixed(2)}+mix(diffuseColor.rgb,vec3(1.),.45)*fr*fr*fr*uRim*${rim.toFixed(2)};}`,
      );
    if (short)
      s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', SHORT(em.toFixed(2), flat));
    patch?.(s);
    s.fragmentShader =
      '#ifndef LITE\n#define LITE\nuniform float uLite;\n#endif\nuniform float uDots;\n' +
      s.fragmentShader.replace('#include <fog_fragment>', HAZE);
  };
  m.customProgramCacheKey = () => [wind ? 1 : 0, em, rim, key].join();
  return m;
}
export const mat = paint();
export const matW = paint({ wind: true, roughness: 0.62 });
/** Без освещения: витражи и огни. */
export const matL = new T.MeshBasicMaterial({ vertexColors: true });

export type Col = number | string | T.Color;
export const C = (h: Col) => new T.Color(h);
const hs = { h: 0, s: 0, l: 0 };
/** Приглушить краску: меньше насыщенности и чуть темнее, как у настоящих материалов на свету. */
export const soft = (h: Col) => {
  const c = C(h);
  c.getHSL(hs, T.SRGBColorSpace);
  return c.setHSL(hs.h, Math.min(hs.s * 0.8, 0.7), hs.l * 0.93, T.SRGBColorSpace);
};

/** Краска настоящих материалов: тише и темнее, чем на палитре. */
export const earthy = (c: Col, s = 0.55, l = 0.62) => {
  const q = C(c);
  q.getHSL(hs, T.SRGBColorSpace);
  return q.setHSL(hs.h, Math.min(0.6, hs.s * (hs.l > 0.85 ? 0.45 : s)), hs.l * l, T.SRGBColorSpace);
};
