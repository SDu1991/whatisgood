/** Краски: матовая основа, собственное свечение цвета и светлый ободок по краю формы. */
import * as T from 'three';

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
  /** Дополнительная правка шейдера. */
  patch?: (s: Shader) => void;
  key?: string;
  uniforms?: Record<string, T.IUniform>;
}
/** Воздух: даль синеет, у солнца теплеет, в низинах стоит дымка. */
export const uMist = { value: 0.2 };
const HAZE = `
#ifdef USE_FOG
 {vec3 vd=-vViewPosition;float fd=length(vd);vec3 wd=vd*mat3(viewMatrix);float y=cameraPosition.y+wd.y;
 float f=smoothstep(fogNear,fogFar,fd);f=max(f,1.-exp(-fd*fd*3.2/(fogFar*fogFar)));
 f=max(f,uMist*exp(-max(0.,y-.5)*.16)*(1.-exp(-fd*.018)));
 float sg=pow(saturate(dot(wd/max(fd,.001),uSun)),8.);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+uSunC*sg*.1,f);}
#endif`;
export function paint({ wind, em = 1, rim = 1, patch, key = '', uniforms, ...p }: PaintOptions = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, ...p });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT, uEm, uRim, uSun, uSunC, uMist }, uniforms);
    if (wind) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', WIND);
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader;
    s.fragmentShader =
      'uniform float uT,uEm,uRim,uMist;uniform vec3 uSun,uSunC;\n' +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
 {float fr=1.-saturate(dot(normal,normalize(vViewPosition)));
 totalEmissiveRadiance+=diffuseColor.rgb*uEm*${em.toFixed(2)}+mix(diffuseColor.rgb,vec3(1.),.45)*fr*fr*fr*uRim*${rim.toFixed(2)};}`,
      );
    patch?.(s);
    s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', HAZE);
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
