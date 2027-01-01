/** Подлесок и луг: папоротники, кусты, цветы, пни, срубленные стволы, валуны. */
import * as T from 'three';
import { FADE, Plant } from '../core/foliage';
import { mul, ns, PI } from '../core/math';
import { paint } from '../core/paint';
import { GB, normals, V3 } from '../core/shapes';
import { BARK, CELL, LAYER, surfaces } from '../core/textures';

type P3 = [number, number, number];
const around = (a: number, y = 0.5) => V3(Math.cos(a), y, Math.sin(a));
export const fern = (q: number) => {
  const b = new Plant(),
    R = mul(3),
    n = q ? 9 : 5;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 2 * PI + R() * 0.5,
      l = 0.85 + R() * 0.45,
      c = 0.8 + R() * 0.4;
    b.card(V3(0, 0.02, 0), around(a, 1.05 + R() * 0.7), l * 0.5, l, CELL.fern, {
      seg: q ? 4 : 1,
      droop: q ? 0.62 : 0.3,
      k: c,
    });
  }
  return b.geo();
};
const shrub =
  (
    seed: number,
    cell: number,
    n: number,
    size: number,
    h: number,
    w: number,
    extra?: (b: Plant, R: () => number, q: number) => void,
  ) =>
  (q: number) => {
    const b = new Plant(),
      R = mul(seed),
      heart = [0, h * 0.4, 0, Math.max(w, h * 0.7)];
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9 + R(),
        e = around(a, 0);
      if (q)
        b.limb(
          [
            [e.x * 0.06, -0.1, e.z * 0.06],
            [e.x * w * 0.3, h * 0.42, e.z * w * 0.3],
            [e.x * w * 0.62, h * 0.8, e.z * w * 0.62],
          ],
          [0.035, 0.024, 0.008],
          { n: 4, bark: BARK.oak, ao: [0.6, 0.6] },
        );
    }
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        t = (i + 0.5) / n,
        up = 1 - t,
        r = Math.sqrt(t) * w * 0.72,
        s = size * (0.8 + R() * 0.4),
        d = V3(Math.cos(a) * (1 - up * 0.7), 0.35 + up * 1.1, Math.sin(a) * (1 - up * 0.7)).normalize();
      b.card(V3(Math.cos(a) * r, h * (0.1 + up * 0.52), Math.sin(a) * r).addScaledVector(d, -s * 0.2), d, s, s, cell, {
        roll: R() * 6.3,
        heart,
        k: 0.85 + R() * 0.3,
        seg: q ? 2 : 1,
        droop: 0.1,
      });
    }
    extra?.(b, R, q);
    return b.geo();
  };
const dots = (n: number, h: number, w: number, r: number, cols: number[]) => (b: Plant, R: () => number, q: number) => {
  for (let k = 0; k < (q ? n : n >> 1); k++) {
    const a = k * 2.4,
      u = R(),
      e = w * 0.86 * Math.sqrt(1 - u * u * 0.7);
    b.bead(
      Math.cos(a) * e,
      h * (0.3 + u * 0.72),
      Math.sin(a) * e,
      r * (q ? 1 : 1.3),
      r * (q ? 0.9 : 1.2),
      cols[k % cols.length],
      q ? 6 : 4,
    );
  }
};
export const BUSH = {
  hazel: shrub(5, CELL.bush, 62, 0.95, 1.75, 1.15),
  rose: shrub(6, CELL.bush, 46, 0.72, 1.15, 0.95, dots(30, 1.1, 0.95, 0.065, [0xf2c8d2, 0xe58ba2, 0xf7e9ea])),
  berry: shrub(7, CELL.birch, 44, 0.62, 0.95, 0.85, dots(44, 0.9, 0.85, 0.035, [0xb3202a, 0x8f1a2c, 0xd2483a])),
  juniper: shrub(8, CELL.fir, 46, 0.8, 1.5, 0.7),
  bilberry: shrub(9, CELL.birch, 34, 0.36, 0.42, 0.6, dots(20, 0.4, 0.55, 0.022, [0x39446e, 0x2c3558])),
};
export const clump =
  (cell: number, n: number, h: number, w: number, sub = -1, r = 0.16, tint = 1) =>
  (q: number) => {
    const b = new Plant(),
      R = mul(cell * 7 + sub + 20),
      m = q ? n : Math.max(2, n >> 1);
    for (let k = 0; k < m; k++) {
      const a = (k / m) * PI + R() * 0.4,
        e = h * (0.8 + R() * 0.4);
      b.card(
        V3((R() - 0.5) * r * 2, -0.03, (R() - 0.5) * r * 2),
        V3((R() - 0.5) * 0.3, 1, (R() - 0.5) * 0.3),
        w * (0.85 + R() * 0.3),
        e,
        cell,
        { sub, roll: a, flat: 1, k: tint * (0.85 + R() * 0.3), seg: q ? 2 : 1, droop: 0.04 },
      );
    }
    return b.geo();
  };
/** Камыш с бурыми початками. */
export const reeds = (q: number) => {
  const b = new Plant(),
    R = mul(12);
  for (let k = 0; k < (q ? 6 : 3); k++)
    b.card(
      V3((R() - 0.5) * 0.6, -0.5, (R() - 0.5) * 0.6),
      V3((R() - 0.5) * 0.2, 1, (R() - 0.5) * 0.2),
      1.25,
      2.3 + R() * 0.5,
      CELL.grass,
      { roll: R() * 3, flat: 1, k: 0.9 },
    );
  for (let k = 0; k < 7; k++) {
    const x = (R() - 0.5) * 0.9,
      z = (R() - 0.5) * 0.9,
      h = 1.5 + R() * 0.7;
    b.limb(
      [
        [x, -0.5, z],
        [x + 0.04, h, z],
      ],
      [0.014, 0.01],
      { n: 3, bark: BARK.dead },
    );
    b.bead(x + 0.045, h + 0.1, z, 0.045, 0.17, 0x6b4426, q ? 7 : 4);
  }
  return b.geo();
};
/** Гриб: шляпка, ножка, белые точки. */
function shroom(b: Plant, x: number, y: number, z: number, s: number, c: number, spots: boolean, q: number) {
  b.bead(x, y + 0.05 * s, z, 0.045 * s, 0.11 * s, 0xeee6d2, q ? 7 : 4);
  b.bead(x, y + 0.13 * s, z, 0.13 * s, 0.085 * s, c, q ? 10 : 5, 0.56);
  if (spots && q)
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4,
        r = 0.035 + k * 0.012;
      b.bead(
        x + Math.cos(a) * r * s,
        y + (0.212 - r * r * 4.4) * s,
        z + Math.sin(a) * r * s,
        0.014 * s,
        0.009 * s,
        0xfaf5e8,
        4,
      );
    }
}
export const mushrooms = (q: number) => {
  const b = new Plant(),
    R = mul(15);
  for (let k = 0; k < 6; k++) shroom(b, (R() - 0.5) * 0.8, 0, (R() - 0.5) * 0.8, 0.7 + R() * 0.9, 0xb8281e, true, q);
  return b.geo();
};
/** Пень: спил с кольцами, корни, мох и грибы сбоку. */
export const stump = (q: number) => {
  const b = new Plant(),
    R = mul(51);
  b.limb(
    [
      [0, -0.4, 0],
      [0, 0.02, 0],
      [0.01, 0.25, 0],
      [0.03, 0.62, 0.01],
    ],
    [0.46, 0.44, 0.4, 0.38],
    { n: q ? 16 : 7, flare: q ? [0.7, 6] : undefined, cut: true },
  );
  if (q) {
    b.roots(0.42, 7, R, BARK.oak, 0.95);
    for (let k = 0; k < 5; k++)
      shroom(b, Math.cos(k * 0.4) * 0.5, 0.12 + (k % 3) * 0.13, Math.sin(k * 0.4) * 0.5, 0.7, 0xc98b4a, false, q);
    // щепки вокруг
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9 + 1,
        r = 0.9 + R() * 0.5;
      b.limb(
        [
          [Math.cos(a) * r, 0.03, Math.sin(a) * r],
          [Math.cos(a) * r + 0.16, 0.05, Math.sin(a) * r + R() * 0.16],
        ],
        [0.035, 0.02],
        { n: 4, bark: BARK.dead, tint: 1.3 },
      );
    }
  }
  return b.geo();
};
/** Сломанный пень со щепой наверху. */
export const snag = (q: number) => {
  const b = new Plant(),
    R = mul(52);
  b.limb(
    [
      [0, -0.4, 0],
      [0, 0.1, 0],
      [0.04, 0.8, 0],
      [0.09, 1.7, 0.03],
    ],
    [0.42, 0.4, 0.34, 0.3],
    { n: q ? 14 : 6, bark: BARK.dead, flare: q ? [0.7, 5] : undefined },
  );
  for (let k = 0; k < (q ? 11 : 4); k++) {
    const a = k * 2.4,
      r = 0.05 + R() * 0.2,
      x = 0.09 + Math.cos(a) * r,
      z = 0.03 + Math.sin(a) * r;
    b.limb(
      [
        [x, 1.45, z],
        [x * 1.05, 1.9 + R() * 0.5, z * 1.05],
      ],
      [0.085, 0.01],
      { n: 4, bark: BARK.dead, tint: 1.15 },
    );
  }
  if (q) b.roots(0.4, 6, R, BARK.dead, 0.95);
  return b.geo();
};
/** Поваленный ствол с вывернутым корнем, мхом и обломками сучьев. Лежит вдоль x. */
export const fallen = (q: number) => {
  const b = new Plant(),
    R = mul(53),
    n = q ? 12 : 6;
  b.limb(
    [
      [-3.6, 0.5, 0],
      [-2.9, 0.42, 0.02],
      [-1, 0.36, 0.1],
      [1.4, 0.3, -0.06],
      [3.7, 0.22, 0.12],
    ],
    [0.56, 0.4, 0.36, 0.31, 0.24],
    { n, cut: true },
  );
  for (let k = 0; k < (q ? 12 : 5); k++) {
    const a = (k / 12) * 2 * PI,
      l = 0.8 + R() * 0.8;
    b.limb(
      [
        [-3.5, 0.5, 0],
        [-3.75, 0.5 + Math.sin(a) * l * 0.6, Math.cos(a) * l * 0.6],
        [-3.7 - R() * 0.5, 0.5 + Math.sin(a) * l, Math.cos(a) * l],
      ],
      [0.17, 0.1, 0.02],
      { n: q ? 5 : 3 },
    );
  }
  for (let k = 0; k < (q ? 7 : 3); k++) {
    const x = -1.5 + k * 0.72,
      s = k % 2 ? 1 : -1,
      l = 0.6 + R() * 1.1;
    b.limb(
      [
        [x, 0.42, s * 0.2],
        [x + l * 0.5, 0.62 + R() * 0.4, s * (0.2 + l * 0.7)],
        [x + l * 0.9, 0.6 + R() * 0.5, s * (0.2 + l)],
      ],
      [0.085, 0.05, 0.012],
      { n: q ? 5 : 3, bark: BARK.dead },
    );
  }
  if (q)
    for (let k = 0; k < 8; k++)
      shroom(b, -2 + k * 0.5, 0.52 + Math.sin(k) * 0.05, 0.24 * (k % 2 ? 1 : -1), 0.5, 0xd9a35a, false, q);
  return b.geo();
};
/** Чурбаки и бревно, которые забыли вывезти. */
export const logs = (q: number) => {
  const b = new Plant(),
    R = mul(54),
    n = q ? 14 : 6;
  const log = (x: number, y: number, z: number, l: number, r: number, a: number) => {
    const X = Math.cos(a) * l * 0.5,
      Z = Math.sin(a) * l * 0.5,
      A: P3 = [x - X, y, z - Z],
      B: P3 = [x + X, y, z + Z];
    b.limb([A, [x, y + 0.01, z], B], [r, r * 1.02, r * 0.97], { n, cut: true });
    b.disc(V3(...A), V3(-X, 0, -Z).normalize(), r, n);
  };
  // штабель
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 4 - j; k++)
      log(R() * 0.16, 0.24 + j * 0.43, (k - (3 - j) / 2) * 0.52, 3 + R() * 0.3, 0.25 + R() * 0.03, 0);
  // чурбаки рядом
  log(2.5, 0.22, 0.9, 0.55, 0.22, 1.1);
  log(2.3, 0.2, -0.8, 0.5, 0.2, 0.3);
  b.limb(
    [
      [-2.4, -0.1, 0.9],
      [-2.4, 0.5, 0.9],
    ],
    [0.28, 0.27],
    { n, cut: true },
  );
  return b.geo();
};
/** Сухие ветки на земле. */
export const twigs = (q: number) => {
  const b = new Plant(),
    R = mul(55);
  for (let k = 0; k < (q ? 8 : 3); k++) {
    const a = R() * 6.3,
      x = (R() - 0.5) * 1.2,
      z = (R() - 0.5) * 1.2,
      l = 0.6 + R() * 0.9,
      X = Math.cos(a) * l,
      Z = Math.sin(a) * l;
    b.limb(
      [
        [x, 0.03, z],
        [x + X * 0.5, 0.09, z + Z * 0.5],
        [x + X, 0.04, z + Z],
      ],
      [0.035, 0.026, 0.008],
      { n: 4, bark: BARK.dead },
    );
    if (q)
      b.limb(
        [
          [x + X * 0.45, 0.08, z + Z * 0.45],
          [x + X * 0.7 + Z * 0.25, 0.12, z + Z * 0.7 - X * 0.25],
        ],
        [0.018, 0.005],
        { n: 3, bark: BARK.dead },
      );
  }
  return b.geo();
};

/* ---------- камни ---------- */
/** Камень: скальная фактура с трёх сторон, мох сверху, всё в мировых координатах. */
const rocky = (moss: number) =>
  paint({
    roughness: 0.9,
    rim: 0,
    em: 0.25,
    key: 'rock' + moss,
    uniforms: { uSurf: { value: surfaces } },
    patch: (s) => {
      s.vertexShader =
        FADE.head +
        'varying vec3 vWP,vWN;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
 vWP=position;vWN=normal;
 #ifdef USE_INSTANCING
 vWP=(instanceMatrix*vec4(position,1.)).xyz;vWN=mat3(instanceMatrix)*normal;
 #endif` + FADE.vertex,
        );
      s.fragmentShader =
        'precision highp sampler2DArray;uniform sampler2DArray uSurf;varying vec3 vWP,vWN,vFd;vec4 rk;float ms;\n' +
        s.fragmentShader
          .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + FADE.fragment)
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
 vec3 wn=normalize(vWN),bw=pow(abs(wn),vec3(4.));bw/=bw.x+bw.y+bw.z;vec3 rp=vWP*.42;
 rk=texture(uSurf,vec3(rp.zy,${LAYER.rock}.))*bw.x+texture(uSurf,vec3(rp.xz,${LAYER.rock}.))*bw.y+texture(uSurf,vec3(rp.xy,${LAYER.rock}.))*bw.z;
 vec4 gs=texture(uSurf,vec3(vWP.xz*.9,${LAYER.grass}.));
 ms=smoothstep(.5,.72,wn.y*.62+rk.a*.24+.3*sin(vWP.x*.9+2.)*sin(vWP.z*.8+1.))*${moss.toFixed(1)};
 diffuseColor.rgb*=rk.rgb*2.1;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.17,.06)*(.35+gs.a*1.7),ms);`,
          )
          .replace(
            '#include <normal_fragment_begin>',
            `#include <normal_fragment_begin>
 {float bh=mix(rk.a*.22,gs.a*.07,ms);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
 float fd=dot(sx,r1);vec3 gd=sign(fd)*(dFdx(bh)*r1+dFdy(bh)*r2);normal=normalize(abs(fd)*normal-gd*smoothstep(40.,8.,length(vViewPosition)));}`,
          );
    },
  });
export const rockM = rocky(1);
/** Камни пустыни и снега: без мха. */
export const dryRockM = rocky(0);
/** Угловатый валун: шар, срезанный плоскостями. */
function boulder(seed: number, d: number, sx: number, sy: number, sz: number, cuts = 15) {
  const R = mul(seed),
    g = new T.IcosahedronGeometry(1, d),
    a = g.attributes.position.array,
    map = new Map<string, number>(),
    p: number[] = [],
    ix: number[] = [],
    pl = Array.from({ length: cuts }, () => {
      const v = V3(R() - 0.5, R() - 0.5, R() - 0.5).normalize();
      return [v.x, v.y, v.z, 0.62 + R() * 0.3];
    });
  for (let i = 0; i < a.length; i += 3) {
    const k = a[i].toFixed(3) + a[i + 1].toFixed(3) + a[i + 2].toFixed(3);
    let v = map.get(k);
    if (v === undefined) {
      map.set(k, (v = p.length / 3));
      const q = V3(a[i], a[i + 1], a[i + 2]);
      for (const [X, Y, Z, D] of pl) {
        const e = q.x * X + q.y * Y + q.z * Z - D;
        if (e > 0) q.addScaledVector(V3(X, Y, Z), -e * 0.9);
      }
      const n = 1 + (ns(q.x * 3 + 9, q.y * 3 + q.z * 3) - 0.5) * 0.12;
      p.push(q.x * n * sx, q.y * n * sy, q.z * n * sz);
    }
    ix.push(v);
  }
  const P = new Float32Array(p);
  return { p: P, n: normals(P, ix), i: ix };
}
const stone = (L: number[][]) => (q: number) => {
  const b = new GB();
  L.forEach(([x, y, z, s, sx, sy, sz, c], i) => {
    b.at(x, y, z, i * 1.9, s);
    b.put(
      boulder(i * 13 + Math.round(s * 10), q ? (s > 0.6 ? 7 : 3) : s > 0.6 ? 2 : s > 0.25 ? 1 : 0, sx, sy, sz),
      null,
      c,
      0.06,
    );
  });
  b.m = null;
  return b.geo();
};
const G1 = 0x9a948a,
  G2 = 0xa8a196,
  G3 = 0x8c8880;
export const ROCKS = {
  boulder: stone([
    [0, 0.45, 0, 1, 1.25, 0.9, 1, G1],
    [1.15, 0.15, 0.6, 0.5, 1.1, 0.8, 1, G2],
    [-0.9, 0.08, 0.9, 0.3, 1, 0.8, 1.2, G3],
    [0.6, 0.05, -1, 0.24, 1.2, 0.7, 1, G2],
  ]),
  slab: stone([
    [0, 0.5, 0, 1.3, 1.5, 0.55, 0.9, G3],
    [0.5, 1.15, -0.1, 0.9, 1.3, 0.5, 0.9, G1],
    [-1.6, 0.15, 0.7, 0.55, 1, 0.7, 1.1, G2],
  ]),
  tall: stone([
    [0, 1.1, 0, 1.2, 0.75, 1.35, 0.7, G1],
    [0.95, 0.4, 0.3, 0.8, 0.8, 1, 0.8, G3],
    [-0.8, 0.2, -0.4, 0.55, 1, 0.8, 1, G2],
  ]),
  pebbles: stone(
    Array.from({ length: 9 }, (_, k) => [
      Math.cos(k * 2.4) * 0.28 * Math.sqrt(k),
      0.03,
      Math.sin(k * 2.4) * 0.28 * Math.sqrt(k),
      0.09 + (k % 4) * 0.045,
      1.2,
      0.7,
      1,
      [G1, G2, G3][k % 3],
    ]),
  ),
};
