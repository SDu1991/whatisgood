/** Земля и вода. */
import * as T from 'three';
import { lerp, ns, PI, ss } from '../core/math';
import { paint } from '../core/paint';
import { coarse, sc } from '../core/render';
import { normals, V3 } from '../core/shapes';
import { LAYER, surfaces } from '../core/textures';
import { CL, FAIR, FIELD, HALF, hAt, HG, inField, N, roadD, woods, WY } from './layout';

const MS = HALF * 4;
/** Карта земли: краски рельефа, миникарта и большая карта. */
export const mapC = document.createElement('canvas');
mapC.width = mapC.height = MS;
/** Из чего земля: r тропа, g лесная подстилка, b скала, a брусчатка. */
const splat = new Uint8Array(MS * MS * 4);
{
  const x = mapC.getContext('2d')!,
    im = x.createImageData(MS, MS),
    d = im.data,
    c = [0, 0, 0];
  const mx = (r: number, g: number, b: number, t: number) => {
    c[0] += (r - c[0]) * t;
    c[1] += (g - c[1]) * t;
    c[2] += (b - c[2]) * t;
  };
  for (let j = 0; j < MS; j++)
    for (let i = 0; i < MS; i++) {
      const X = (i + 0.5) / 2 - HALF,
        Z = (j + 0.5) / 2 - HALF,
        k = (j * MS + i) * 4,
        h = hAt(X, Z),
        sl = Math.hypot(hAt(X + 0.8, Z) - hAt(X - 0.8, Z), hAt(X, Z + 0.8) - hAt(X, Z - 0.8)) / 1.6,
        mid = ns(X * 0.1, Z * 0.1),
        fine = ns(X * 0.45, Z * 0.45),
        ml = ns(X * 0.022 + 9, Z * 0.022),
        dry = ns(X * 0.035 + 31, Z * 0.035 + 7);
      // луг: от сочной зелени в низинах до выгоревшей на буграх
      c[0] = lerp(80, 102, ml);
      c[1] = lerp(104, 120, ml);
      c[2] = lerp(50, 60, ml);
      mx(150, 142, 82, ss(0.5, 0.85, dry) * 0.5 + ss(0.08, 0.3, sl) * 0.16);
      const w = woods(X, Z) * ss(0.2, 0.62, fine * 0.5 + mid * 0.6);
      mx(80, 69, 50, w * 0.84);
      let rock = ss(0.62, 0.95, sl + (fine - 0.5) * 0.3);
      if (Z < -98) rock = Math.max(rock, ss(14, 26, h + mid * 6) * ss(-96, -116, Z) * ss(0.2, 0.5, sl + mid * 0.4));
      mx(128, 122, 112, rock);
      // снег на дальних вершинах
      if (Z < -230 && h > 74) mx(236, 240, 246, ss(74, 92, h + mid * 12) * ss(1.5, 0.8, sl));
      if (Z < -196 && Z > -232 && Math.abs(X) < 18 && h > 40 && h < 48) mx(116, 150, 62, 0.8);
      let soil = 0;
      if (inField(X, Z, 2)) {
        const e = Math.min(X - FIELD[0], FIELD[2] - X, Z - FIELD[1], FIELD[3] - Z);
        soil = ss(-1, 0.8, e + (fine - 0.5) * 1.6);
        const s = 0.9 + 0.16 * Math.sin(X * 2.8);
        mx(132 * s, 102 * s, 66 * s, soil);
      }
      const n = 0.88 + mid * 0.24;
      c[0] *= n;
      c[1] *= n;
      c[2] *= n;
      // дороги, площади, мостовая праздника
      const p = roadD(X, Z) + (fine - 0.5) * 1.1,
        wide = (X > 156 && X < 210 && Z < 6 && Z > -190) as unknown as number,
        sq =
          Math.min(
            Math.hypot(X, Z) - 12,
            Math.hypot(X - 150, Z + 5) - 11,
            Math.max(Math.abs(X) - 9, Math.abs(Z + 48) - 7),
          ) +
          (fine - 0.5) * 2.2,
        fair = Math.hypot(X - FAIR[0], Z - FAIR[1]) - 42 + (fine - 0.5) * 3,
        cob = 1 - ss(-0.7, 0.9, Math.min(sq, fair, wide ? p : 99)),
        path = (1 - ss(-0.7, 1, p)) * (1 - cob);
      mx(148, 124, 92, path);
      mx(142, 130, 114, cob);
      // кромка: земля вытоптана
      mx(120, 110, 70, (1 - ss(0.2, 2.6, Math.min(p, sq, fair))) * 0.45 * (1 - Math.max(path, cob)));
      let wet = 0;
      if (h < 0.15 && Z > -150) {
        wet = ss(0.15, -0.7, h);
        mx(178, 158, 118, wet);
        mx(54, 78, 66, ss(-1, -2.6, h));
      }
      d[k] = c[0];
      d[k + 1] = c[1];
      d[k + 2] = c[2];
      d[k + 3] = 255;
      splat[k] = Math.max(path, soil, wet) * 255;
      splat[k + 1] = w * (1 - Math.max(path, cob, rock)) * 255;
      splat[k + 2] = rock * (1 - Math.max(path, cob)) * 255;
      splat[k + 3] = cob * 255;
    }
  x.putImageData(im, 0, 0);
}
/** Та же карта как текстура: земля и трава берут из неё цвет. */
export const mapT = new T.CanvasTexture(mapC);
mapT.colorSpace = T.SRGBColorSpace;
mapT.anisotropy = 8;
const splatT = new T.DataTexture(splat, MS, MS, T.RGBAFormat);
splatT.minFilter = T.LinearMipmapLinearFilter;
splatT.magFilter = T.LinearFilter;
splatT.generateMipmaps = true;
splatT.needsUpdate = true;
/** Подробная фактура земли: трава, галька, листья, скала, брусчатка. weights: правило смеси слоёв, amount: насколько фактура заметна. */
export const earth = (weights: string, uniforms: Record<string, T.IUniform>, pars = '', amount = '1.') => ({
  uniforms: { uSurf: { value: surfaces }, ...uniforms },
  patch: (s: { vertexShader: string; fragmentShader: string }) => {
    s.vertexShader =
      'varying vec3 vWP;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>', // сцены историй стоят далеко за краем мира: вблизи нуля фактура точнее
        '#include <begin_vertex>\nvWP=position;if(vWP.x>1000.)vWP.x-=2000.;',
      );
    s.fragmentShader =
      `precision highp sampler2DArray;uniform sampler2DArray uSurf;varying vec3 vWP;float eh;${pars}
 vec4 lay(float l,vec2 p){vec4 a=texture(uSurf,vec3(p,l));${coarse ? 'return a;' : 'vec4 b=texture(uSurf,vec3(mat2(.8,.6,-.6,.8)*p*.37+.3,l));return mix(a,b,.42);'}}\n` +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
 {vec2 p=vWP.xz;vec4 w=vec4(0.);${weights}
 float g=max(0.,1.-w.x-w.y-w.z-w.w);vec4 c=vec4(0.);float sum=0.,e;vec4 t;
 // высота решает, что окажется сверху: травинки прорастают между камнями
 if(g>.01){t=lay(${LAYER.grass}.,p*.42);e=g*(.35+t.a);c+=t*e;sum+=e;}
 if(w.x>.01){t=lay(${LAYER.soil}.,p*.34);e=w.x*(.4+t.a);c+=t*e;sum+=e;}
 if(w.y>.01){t=lay(${LAYER.litter}.,p*.4);e=w.y*(.35+t.a);c+=t*e;sum+=e;}
 if(w.z>.01){vec3 q=abs(normalize(cross(dFdx(vWP),dFdy(vWP))));t=mix(lay(${LAYER.rock}.,p*.15),q.x>q.z?lay(${LAYER.rock}.,vWP.zy*.15):lay(${LAYER.rock}.,vWP.xy*.15),smoothstep(.8,.55,q.y));e=w.z*(.5+t.a);c+=t*e*vec4(1.15,1.15,1.15,1.6);sum+=e;}
 if(w.w>.01){t=texture(uSurf,vec3(p*.3,${LAYER.cobble}.));e=w.w*(.4+t.a);c+=t*e;sum+=e;}
 c/=max(sum,.001);float nd=length(vViewPosition),f=mix(.45,1.,smoothstep(120.,10.,nd))*${amount};
 diffuseColor.rgb*=mix(vec3(1.),c.rgb*2.15,f);eh=c.a*${amount};}`,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
 {float bh=eh*.085;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
 float fd=dot(sx,r1);vec3 gd=sign(fd)*(dFdx(bh)*r1+dFdy(bh)*r2);normal=normalize(abs(fd)*normal-gd*smoothstep(38.,6.,length(vViewPosition)));}`,
        );
  },
});
{
  const p = new Float32Array((N + 1) * (N + 1) * 3),
    u = new Float32Array((N + 1) * (N + 1) * 2),
    ix: number[] = [];
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const k = j * (N + 1) + i;
      p.set([i * CL - HALF, HG[k], j * CL - HALF], k * 3);
      u.set([i / N, 1 - j / N], k * 2);
      if (i < N && j < N) ix.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
    }
  const A = new T.BufferAttribute(p, 3),
    U = new T.BufferAttribute(u, 2),
    Q = new T.BufferAttribute(normals(p, ix), 3),
    S = 45;
  const gm = paint({
    vertexColors: false,
    map: mapT,
    roughness: 0.95,
    rim: 0,
    em: 0.25,
    key: 'ground',
    ...earth(`w=texture2D(uSplat,p/${HALF * 2}.+.5);`, { uSplat: { value: splatT } }, 'uniform sampler2D uSplat;'),
  });
  for (let J = 0; J < N; J += S)
    for (let I_ = 0; I_ < N; I_ += S) {
      const g = new T.BufferGeometry(),
        q: number[] = [];
      g.setAttribute('position', A);
      g.setAttribute('uv', U);
      g.setAttribute('normal', Q);
      let lo = 99,
        hi = -99;
      for (let j = J; j < J + S; j++)
        for (let i = I_; i < I_ + S; i++) {
          const k = j * (N + 1) + i;
          q.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
          lo = Math.min(lo, HG[k]);
          hi = Math.max(hi, HG[k]);
        }
      g.setIndex(q);
      const w = S * CL;
      g.boundingSphere = new T.Sphere(
        V3((I_ + S / 2) * CL - HALF, (lo + hi) / 2, (J + S / 2) * CL - HALF),
        Math.hypot(w * 0.71, (hi - lo) / 2) + 2,
      );
      const m = new T.Mesh(g, gm);
      m.receiveShadow = true;
      // земля после всего, что на ней стоит: закрытые места видеокарта пропускает
      m.renderOrder = 2;
      sc.add(m);
    }
}
const waterM = paint({
  vertexColors: false,
  color: 0x8fd4dc,
  transparent: true,
  opacity: 0.84,
  roughness: 0.16,
  rim: 0.8,
  em: 0.9,
  key: 'water',
  patch: (s) => {
    s.vertexShader =
      'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader =
      'varying vec3 vP;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nfloat w=sin(vP.x*.7+uT*.8+sin(vP.z*.6)*1.5)+sin(vP.z*1.1-uT+sin(vP.x*.5)*2.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,1.,1.),smoothstep(1.35,1.95,w)*.45);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(cos(vP.x*.9+uT+sin(vP.z*.7)*1.6)*.05,0.,cos(vP.z*1.2-uT*1.1+vP.x*.4)*.05,0.)).xyz);',
        );
  },
});
export const water = new T.Mesh(new T.PlaneGeometry(HALF * 2, HALF * 2, 2, 2).rotateX(-PI / 2), waterM);
water.position.y = WY;
water.receiveShadow = true;
sc.add(water);
