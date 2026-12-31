/** Краски: матовая основа, собственное свечение цвета и светлый ободок по краю формы. */
import * as T from 'three';

export const uT = { value: 0 };
export const uEm = { value: 0.24 };
export const uRim = { value: 0.3 };
const WIND = `#include <begin_vertex>
 #ifdef USE_INSTANCING
 float sw=max(0.,position.y-.1)*.045;vec3 wo=instanceMatrix[3].xyz;transformed.x+=sin(uT*1.5+wo.x*.3+position.y*.5)*min(sw,.16);transformed.z+=cos(uT*1.1+wo.z*.3)*min(sw,.12);
 #endif`;
type Shader = { vertexShader: string; fragmentShader: string };
interface PaintOptions extends T.MeshStandardMaterialParameters {
  /** Качать ветром. */
  wind?: boolean;
  /** Сила собственного свечения. */
  em?: number;
  /** Сила светлого ободка. */
  rim?: number;
  /** Дополнительная правка шейдера. */
  patch?: (s: Shader) => void;
  key?: string;
}
export function paint({ wind, em = 1, rim = 1, patch, key = '', ...p }: PaintOptions = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0, ...p });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT, uEm, uRim });
    if (wind) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', WIND);
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader;
    s.fragmentShader =
      'uniform float uT,uEm,uRim;\n' +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
 {float fr=1.-saturate(dot(normal,normalize(vViewPosition)));
 totalEmissiveRadiance+=diffuseColor.rgb*uEm*${em.toFixed(2)}+mix(diffuseColor.rgb,vec3(1.),.45)*fr*fr*fr*uRim*${rim.toFixed(2)};}`,
      );
    patch?.(s);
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
/** Смягчить краску: чуть меньше насыщенности, тёмное поднять к пастельному. */
export const soft = (h: Col) => {
  const c = C(h);
  c.getHSL(hs, T.SRGBColorSpace);
  const l = hs.l < 0.7 ? hs.l + (0.7 - hs.l) * 0.3 : hs.l;
  return c.setHSL(hs.h, Math.min(hs.s * 0.86, 0.78), l, T.SRGBColorSpace);
};
