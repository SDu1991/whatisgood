/** Земля и вода. */
import * as T from 'three';
import { clamp, lerp, ns, PI, ss } from '../core/math';
import { pace } from '../core/pace';
import { paint } from '../core/paint';
import { cam, coarse, sc } from '../core/render';
import { normals, V3 } from '../core/shapes';
import { LAYER, surfaces } from '../core/textures';
import { CL, FAIR, FIELD, HALF, HAMLETS, hAt, HG, inField, N, roadD, woods, WY } from './layout';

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
        // мостовая: широкая дорога и улица от площади до костёла
        street = Math.abs(X) < 6 && Z < 0 && Z > -58,
        wide = (street || (X > 156 && X < 210 && Z < 6 && Z > -190)) as unknown as number,
        sq =
          Math.min(
            Math.hypot(X, Z) - 12,
            Math.hypot(X - 150, Z + 5) - 11,
            Math.max(Math.abs(X) - 9, Math.abs(Z + 48) - 7),
            ...HAMLETS.map((v) => Math.hypot(X - v.x, Z - v.z) - 6.5),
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
 vec4 lay(float l,vec2 p){vec4 a=texture(uSurf,vec3(p,l));${coarse ? 'return a;' : 'if(uLite>.5)return a;vec4 b=texture(uSurf,vec3(mat2(.8,.6,-.6,.8)*p*.37+.3,l));return mix(a,b,.42);'}}\n` +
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
/** Участок земли и его списки граней: вблизи каждая кочка, вдали реже. */
interface Tile {
  m: T.Mesh;
  levels: T.BufferGeometry[];
}
const tiles: Tile[] = [];
/** Шаг сетки вдали и расстояние, с которого разница меньше точки экрана. */
const SPARSE = [
  { s: 3, from: 95 },
  { s: 5, from: 190 },
];
/** Редкая сетка участка. По краю остаются все точки, поэтому между соседями нет щелей. */
function sparse(i0: number, j0: number, S: number, s: number) {
  const q: number[] = [],
    at = (i: number, j: number) => (j0 + j) * (N + 1) + i0 + i;
  for (let j = s; j < S - s; j += s)
    for (let i = s; i < S - s; i += s)
      q.push(at(i, j), at(i, j + s), at(i + s, j), at(i + s, j), at(i, j + s), at(i + s, j + s));
  // каёмка: частый край сшивается с редкой серединой
  const sides: ((u: number, d: number) => number)[] = [
    (u, d) => at(u, d),
    (u, d) => at(S - d, u),
    (u, d) => at(S - u, S - d),
    (u, d) => at(d, S - u),
  ];
  for (const f of sides) {
    let a = 0,
      b = s;
    while (a < S || b < S - s)
      if (b >= S - s || (a < S && a + 0.5 < b + s / 2)) q.push(f(a, 0), f(b, s), f(++a, 0));
      else q.push(f(a, 0), f(b, s), f((b += s), s));
  }
  return q;
}
/** Подробность земли по расстоянию до камеры. */
export function groundTick() {
  const k = Math.max(0.4, pace.reach),
    c = cam.position;
  for (const t of tiles) {
    const b = t.levels[0].boundingSphere!,
      d = Math.hypot(b.center.x - c.x, b.center.z - c.z) - b.radius;
    let want = 0;
    SPARSE.forEach((o, i) => {
      if (d > o.from * k - (t.m.geometry === t.levels[i + 1] ? 4 : 0)) want = i + 1;
    });
    t.m.geometry = t.levels[want];
  }
}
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
      const levels = [g];
      for (const { s } of SPARSE) {
        const e = new T.BufferGeometry();
        for (const k in g.attributes) e.setAttribute(k, g.attributes[k]);
        e.setIndex(sparse(I_, J, S, s));
        e.boundingSphere = g.boundingSphere;
        levels.push(e);
      }
      const m = new T.Mesh(g, gm);
      tiles.push({ m, levels });
      m.receiveShadow = true;
      m.userData.land = true;
      // земля после всего, что на ней стоит: закрытые места видеокарта пропускает
      m.renderOrder = 2;
      sc.add(m);
    }
}
/** Глубина под водой: у берега вода прозрачная, к середине темнеет. */
const depths = (n: number, f: (i: number, j: number) => number) => {
  const d = new Uint8Array(n * n);
  for (let k = 0; k < d.length; k++) d[k] = clamp(f(k % n, Math.floor(k / n)) / 4, 0, 1) * 255;
  const t = new T.DataTexture(d, n, n, T.RedFormat);
  t.minFilter = t.magFilter = T.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
};
const valley = depths(N + 1, (i, j) => WY - HG[j * (N + 1) + i]);
const uDeep: T.IUniform<T.DataTexture> = { value: valley };
/** Сколько метров накрывает карта глубин. */
const uSpan: T.IUniform<number> = { value: HALF * 2 };
/** Вода долины или вода сцены: там своё дно. В сценах мелко, поэтому глубина для цвета больше настоящей. */
export function flood(x: number, level = WY, floor?: (x: number, z: number) => number) {
  water.position.set(x, level, 0);
  if (uDeep.value !== valley) uDeep.value.dispose();
  uDeep.value = floor
    ? depths(192, (i, j) => 2.4 * (level - floor((i / 192 - 0.5) * 180, (j / 192 - 0.5) * 180)))
    : valley;
  uSpan.value = floor ? 180 : HALF * 2;
}
const wet = (uDeep: T.IUniform<T.DataTexture>, uSpan: T.IUniform<number>) =>
  paint({
    vertexColors: false,
    color: 0x17383a,
    transparent: true,
    roughness: 0.12,
    rim: 0,
    em: 0.25,
    short: false,
    key: 'water',
    uniforms: { uDeep, uSpan },
    patch: (s) => {
      s.vertexShader =
        'varying vec3 vP;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
      s.fragmentShader =
        `varying vec3 vP;uniform sampler2D uDeep;uniform float uSpan;float deep,foam;vec3 wn;
 float wh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 // волна и её наклон: z высота, xy наклон
 vec3 wv(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=wh(i),b=wh(i+vec2(1,0)),c=wh(i+vec2(0,1)),e=wh(i+1.);
 return vec3(d*vec2(mix(b-a,e-c,u.y),mix(c-a,e-b,u.x)),mix(mix(a,b,u.x),mix(c,e,u.x),u.y));}\n` +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
 deep=texture2D(uDeep,vP.xz/uSpan+.5).r*4.;
 {vec2 p=vP.xz;float far=length(vViewPosition),near=smoothstep(70.,12.,far);
 vec3 a=wv(p*.55+vec2(uT*.22,uT*.5)),b=wv(mat2(.8,.6,-.6,.8)*p*1.25+vec2(-uT*.55,uT*.35)),c=wv(mat2(.28,.96,-.96,.28)*p*3.1+vec2(uT*.9,-uT*.6));
 vec2 t=a.xy*.1+mat2(.8,-.6,.6,.8)*b.xy*.085+mat2(.28,-.96,.96,.28)*c.xy*.07*near;
 wn=normalize(vec3(-t.x,1.,-t.y)*vec3(mix(.35,1.,smoothstep(160.,20.,far)),1.,mix(.35,1.,smoothstep(160.,20.,far))));
 float lap=deep+(a.z-.5)*.16+(c.z-.5)*.1;foam=smoothstep(.13,.02,abs(lap-.1-.06*sin(uT*.9+a.z*6.)))*smoothstep(.25,.6,c.z+b.z*.5)*.55;}
 diffuseColor.rgb=mix(vec3(.16,.27,.22),vec3(.012,.07,.085),smoothstep(.1,2.6,deep));
 diffuseColor.a=clamp(1.-exp(-deep*1.15),0.,1.)*.93;`,
          )
          .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(wn,0.)).xyz);')
          .replace(
            '#include <opaque_fragment>',
            `{vec3 v=normalize(vViewPosition),w=inverseTransformDirection(reflect(-v,normal),viewMatrix);
 float fr=.02+.98*pow(1.-saturate(dot(normal,v)),5.);
 // отражение неба: у горизонта дымка, выше синева
 vec3 sky=mix(fogColor*1.05,fogColor*vec3(.36,.58,.86),smoothstep(.02,.75,max(w.y,0.)));
 outgoingLight=mix(outgoingLight,sky,fr*.85);diffuseColor.a=max(diffuseColor.a,fr*.8*smoothstep(.0,.25,deep));
 outgoingLight=mix(outgoingLight,fogColor*1.02,foam);diffuseColor.a=max(diffuseColor.a,foam);}
 #include <opaque_fragment>`,
          );
    },
  });
const waterM = wet(uDeep, uSpan);
/** Колодцы, купели и фонтаны: глубина везде одна. */
export const pondM = wet({ value: depths(1, () => 1.7) }, { value: 1e6 });
export const water = new T.Mesh(new T.PlaneGeometry(HALF * 2, HALF * 2, 2, 2).rotateX(-PI / 2), waterM);
water.position.y = WY;
water.receiveShadow = true;
sc.add(water);
