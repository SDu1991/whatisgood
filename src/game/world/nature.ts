/** Расстановка природы: лес, вырубки, луга, камыш, валуны, пшеница, трава под ногами. */
import * as T from 'three';
import { leafM, Plant, stillM, uHero } from '../core/foliage';
import { Lod, type LodOptions } from '../core/lod';
import { mul, ns, rr, sg } from '../core/math';
import { paint } from '../core/paint';
import { pace } from '../core/pace';
import { coarse, sc } from '../core/render';
import { GB, M4, V3 } from '../core/shapes';
import { BARK, CELL } from '../core/textures';
import { SAINTS } from '../data';
import { RT } from '../state';
import { mapT } from './ground';
import { FLW } from './kit';
import {
  bare,
  CHAPEL,
  circ,
  FAIR,
  FLAT,
  GRAVES,
  GROT,
  HALF,
  hAt,
  inCh,
  inField,
  LIM,
  obb,
  PITS,
  roadD,
  STAGE_X,
  woods,
  YARD,
} from './layout';
import { TRG, type TreeKind } from './trees';
import { BUSH, clump, fallen, fern, logs, mushrooms, reeds, rockM, ROCKS, snag, stump, twigs } from './undergrowth';

export { TRG };
/** Свой ряд случайных чисел: лес всегда стоит на тех же местах, что бы ни строили вокруг. */
const R0 = mul(714),
  r0 = (a: number, b: number) => a + R0() * (b - a);
const far = (x: number, z: number, a: number, b: number, r: number) => Math.hypot(x - a, z - b) > r;
/** Где лес уже рубили: [x, z, радиус]. */
export const CUTS = [
  [-97, 72, 11],
  [-148, -74, 13],
  [-212, 34, 15],
  [-246, -128, 14],
  [262, 168, 14],
  [-128, 206, 14],
  [-292, 168, 15],
];
const inCut = (x: number, z: number, e = 0) => CUTS.some((c) => !far(x, z, c[0], c[1], c[2] + e));
/** Свободно ли место: не дорога, не деревня, не святыня. */
const okT = (x: number, z: number, road = 2.4) => {
  const h = hAt(x, z);
  if (h < 0.15 || Math.abs(x) > LIM + 14 || Math.abs(z) > LIM + 14 || roadD(x, z) < road) return false;
  for (const f of FLAT) if (!far(x, z, f[0], f[1], f[2] - 3)) return false;
  if (
    !far(x, z, 0, -72, 37) ||
    !far(x, z, GROT[0], GROT[1], 8) ||
    (z < -168 && z > -232 && Math.abs(x) < 16) ||
    (z < -190 && z > -215 && Math.abs(x) < 30)
  )
    return false;
  if (x > YARD[0] - 3 && x < YARD[2] + 3 && z > YARD[1] - 2 && z < YARD[3] + 3) return false;
  if (inField(x, z, 3) || !far(x, z, FAIR[0], FAIR[1], 70) || !far(x, z, CHAPEL[0], CHAPEL[1], 13)) return false;
  for (const s of SAINTS) if (!far(x, z, s.x, s.z, 7.5)) return false;
  if (Math.abs(x - GRAVES.x) < GRAVES.w + 2.5 && Math.abs(z - GRAVES.z) < GRAVES.d + 2.5) return false;
  // здесь теперь стоит придорожный крест
  if (!far(x, z, 120, 316, 7.5)) return false;
  for (const d of DRY) if (!far(x, z, d[0], d[1], 4)) return false;
  return (
    far(x, z, -118, 62, 10) &&
    far(x, z, -44, 30, 16) &&
    far(x, z, -100, -58, 7) &&
    far(x, z, -104, 36, 5) &&
    far(x, z, -70, -22, 4) &&
    far(x, z, 36, -36, 5)
  );
};
/** Сухие деревья, которые можно рубить. */
export const DRY: number[][] = [];
while (DRY.length < 22) {
  const x = r0(-200, -60),
    z = r0(-95, 120);
  if (
    roadD(x, z) > 3 &&
    roadD(x, z) < 20 &&
    hAt(x, z) > 0.2 &&
    DRY.every((d) => far(d[0], d[1], x, z, 9)) &&
    far(x, z, -118, 62, 12) &&
    far(x, z, -168, -34, 14) &&
    !SAINTS.some((s) => !far(x, z, s.x, s.z, 7))
  )
    DRY.push([x, z]);
}

/* ---------- деревья ---------- */
const treeP: Partial<Record<TreeKind, number[][]>> = {},
  put = (k: TreeKind, x: number, z: number, s = 0) => (treeP[k] ??= []).push([x, z, s]);
const STUMPS: number[][] = [],
  SNAGS: number[][] = [],
  FALLEN: number[][] = [],
  LOGS: number[][] = [];
{
  const G = coarse ? 6.2 : 4.9;
  for (let a = -HALF; a < HALF; a += G)
    for (let b = -HALF; b < HALF; b += G) {
      const x = a + R0() * G * 0.86,
        z = b + R0() * G * 0.86,
        dice = R0(),
        pick = R0();
      const w = woods(x, z),
        hill = z < -100 && Math.abs(x) < 110,
        p = hill
          ? z < -260
            ? 0
            : 0.13
          : w > 0.4
            ? // светлый лес: между стволами видно и легко пройти
              0.2 + w * 0.2
            : 0.022 + (ns(x * 0.03 + 50, z * 0.03) > 0.68 ? 0.16 : 0);
      if (dice > p || !okT(x, z)) continue;
      if (inCut(x, z)) {
        if (pick < 0.62) STUMPS.push([x, z]);
        else if (pick < 0.72) put('young', x, z);
        continue;
      }
      const mix = ns(x * 0.017 + 60, z * 0.017 + 9);
      if (hill) put('fir', x, z);
      else if (w > 0.4) {
        if (pick > 0.985) SNAGS.push([x, z]);
        else if (pick > 0.955) STUMPS.push([x, z]);
        else if (pick > 0.935) FALLEN.push([x, z]);
        else if (pick > 0.87) put('young', x, z);
        else if (mix < 0.44) put(pick < 0.56 ? 'fir' : pick < 0.72 ? 'pine' : 'broad', x, z);
        else if (mix < 0.6) put(pick < 0.3 ? 'fir' : pick < 0.58 ? 'broad' : pick < 0.66 ? 'oak' : 'birch', x, z);
        else put(pick < 0.52 ? 'birch' : pick < 0.7 ? 'pine' : 'broad', x, z);
      } else
        put(pick < 0.3 ? 'broad' : pick < 0.5 ? 'lime' : pick < 0.74 ? 'birch' : pick < 0.86 ? 'oak' : 'young', x, z);
    }
  for (const [x, z, r] of CUTS) {
    LOGS.push([x + r * 0.3, z - r * 0.2], [x - r * 0.45, z + r * 0.35]);
    FALLEN.push([x - r * 0.1, z - r * 0.55]);
  }
}
for (const [x, z] of [
  [-9, -9],
  [10, -10],
  [-10, 9],
  [140, -2],
  [-16, -46],
  [16, -42],
  [-34, 10],
  [34, -8],
  [-34, -20],
  [14, 36],
  [-24, 39],
])
  put('lime', x, z, 0.78);
const R1 = mul(808);
const iM = (
  f: (q: number) => T.BufferGeometry,
  L: number[][],
  m: T.Material,
  sc0 = [0.8, 1.3],
  col = 0.35,
  o?: LodOptions,
  sink = 0.05,
) => {
  const q = new Lod(o?.tree ? [f(2), f(1), f(0)] : [f(1), f(0)], L.length, m, o);
  L.forEach(([x, z, fix], i) => {
    const s = fix || sc0[0] + R1() * (sc0[1] - sc0[0]);
    q.setMatrixAt(i, M4(x, hAt(x, z) - sink * s, z, 0, R1() * 6.3, 0, s));
    if (col) circ(x, z, col * s);
  });
  q.settle(m === stillM);
  return q;
};
const TREES: LodOptions = {
  R: coarse ? 18 : 28,
  R2: coarse ? 42 : 64,
  max: coarse ? 170 : 280,
  tree: true,
  join: true,
};
const SIZE: Record<string, [number[], number]> = {
  broad: [[0.85, 1.4], 0.5],
  oak: [[0.85, 1.25], 0.85],
  lime: [[0.8, 1.2], 0.4],
  birch: [[0.8, 1.35], 0.3],
  young: [[0.7, 1.3], 0],
  fir: [[0.6, 1.45], 0.42],
  pine: [[0.9, 1.4], 0.4],
};
for (const k in treeP) iM(TRG[k as TreeKind], treeP[k as TreeKind]!, leafM, ...SIZE[k], TREES);
export const APPL = [
  [-42, 26],
  [-37, 31],
  [-44, 33],
  [-39, 37],
];
iM(TRG.apple, APPL, leafM, [0.9, 1.05], 0.35, TREES);
export const dryM = iM(TRG.dry, DRY, leafM, [1, 1.01], 0.4, { ...TREES, join: false });
/** Пни на месте срубленных сухих деревьев. */
export const dryStumpM = iM(stump, DRY, stillM, [0.8, 0.81], 0);
iM(stump, STUMPS, stillM, [0.7, 1.25], 0.42, { join: true });
iM(snag, SNAGS, stillM, [0.8, 1.3], 0.4, { join: true });
/** Лежачее: препятствие повторяет длину ствола. */
const lying = (f: (q: number) => T.BufferGeometry, L: number[][], l: number, d: number, sx = 0) => {
  const q = new Lod([f(1), f(0)], L.length, stillM, { max: 190, join: true });
  L.forEach(([x, z], i) => {
    const a = R1() * 6.3,
      c = Math.cos(a),
      s = Math.sin(a),
      e = 2.6,
      k = 0.85 + R1() * 0.3,
      h1 = hAt(x + c * e, z - s * e),
      h0 = hAt(x - c * e, z + s * e);
    q.setMatrixAt(i, M4(x, (h0 + h1) / 2 - 0.06, z, 0, a, Math.atan2(h1 - h0, e * 2), k));
    obb(x + c * sx, z - s * sx, l * k, d * k, a, 0.9);
  });
  q.settle(true);
};
lying(fallen, FALLEN, 7.6, 0.9);
lying(logs, LOGS, 3.6, 2.1);

/* ---------- кусты, камни, берег ---------- */
const scatter = (n: number, tries: number, ok: (x: number, z: number) => boolean, road = 2.2) => {
  const L: number[][] = [];
  for (let k = 0; k < tries && L.length < n; k++) {
    const x = r0(-LIM, LIM),
      z = r0(-LIM, LIM);
    if (ok(x, z) && okT(x, z, road)) L.push([x, z]);
  }
  return L;
};
const some = coarse ? 0.5 : 1,
  low = (x: number, z: number) => z > -100 || Math.abs(x) > 112,
  edge = (x: number, z: number) => {
    const w = woods(x, z);
    return w > 0.08 && w < 0.95;
  },
  SHRUB: LodOptions = { R: coarse ? 16 : 26, max: coarse ? 90 : 170, join: true };
iM(
  BUSH.hazel,
  scatter(300 * some, 9000, (x, z) => low(x, z) && (edge(x, z) || R0() < 0.14)),
  leafM,
  [0.7, 1.5],
  0,
  SHRUB,
);
iM(
  BUSH.rose,
  scatter(180 * some, 7000, (x, z) => low(x, z) && woods(x, z) < 0.5 && (roadD(x, z) < 11 || R0() < 0.12)),
  leafM,
  [0.8, 1.4],
  0,
  SHRUB,
);
iM(
  BUSH.berry,
  scatter(130 * some, 5000, (x, z) => low(x, z) && woods(x, z) > 0.2),
  leafM,
  [0.7, 1.3],
  0,
  SHRUB,
);
iM(
  BUSH.juniper,
  scatter(150 * some, 5000, (x, z) => hAt(x, z) > 3),
  leafM,
  [0.6, 1.3],
  0,
  SHRUB,
);
iM(
  mushrooms,
  scatter(150, 3000, (x, z) => woods(x, z) > 0.5),
  stillM,
  [0.8, 1.6],
  0,
  { R: 24, max: 60 },
);
{
  // валуны: на склонах, у ям и в горах
  const slope = (x: number, z: number) => Math.hypot(hAt(x + 2, z) - hAt(x - 2, z), hAt(x, z + 2) - hAt(x, z - 2)) / 4,
    rim = (x: number, z: number) =>
      PITS.some((p) => !far(x, z, p[0], p[1], p[2] * 1.5) && far(x, z, p[0], p[1], p[2] * 0.9)),
    rocky = (x: number, z: number) =>
      z < -100 && Math.abs(x) < 118 ? R0() < 0.5 : slope(x, z) > 0.34 || rim(x, z) || R0() < 0.06,
    o: LodOptions = { R: coarse ? 24 : 40, max: 260 };
  iM(ROCKS.boulder, scatter(330, 9000, rocky), rockM, [0.45, 1.5], 1.1, o, 0.1);
  iM(ROCKS.slab, scatter(150, 7000, rocky), rockM, [0.5, 1.5], 1.5, o, 0.1);
  iM(ROCKS.tall, scatter(110, 7000, rocky), rockM, [0.5, 1.7], 1, o, 0.1);
  // камыш у воды
  const L: number[][] = [];
  for (let k = 0; k < 60000 && L.length < 460; k++) {
    const x = r0(-LIM, LIM),
      z = k % 3 ? r0(110, 236) : r0(-140, LIM),
      X = k % 3 ? r0(-50, 62) : k % 3 === 0 && k % 2 ? r0(70, 120) : x,
      h = hAt(X, z);
    if (h < -0.75 && h > -1.5 && roadD(X, z) > 5 && far(X, z, 0, 136, 9) && ns(X * 0.09, z * 0.09) > 0.42)
      L.push([X, z]);
  }
  iM(reeds, L, leafM, [0.7, 1.25], 0, { ...SHRUB, max: 150 }, 0);
}

/* ---------- пшеница ---------- */
export const WSET: number[][] = [];
for (let i = 0; i < 8; i++) for (let j = 0; j < 10; j++) WSET.push([-46 + i * 4.55, 44.9 + j * 4.3]);
export const wheatM = iM(
  (q) => {
    const b = new Plant(),
      R = mul(66),
      gold = new T.Color();
    for (let k = 0; k < (q ? 30 : 11); k++) {
      const x = (((k * 0.618) % 1) - 0.5) * 4.4,
        z = (R() - 0.5) * 4.1;
      gold.setRGB(1.75, 1.15, 0.9).multiplyScalar(0.85 + R() * 0.25);
      b.card(V3(x, -0.05, z), V3((R() - 0.5) * 0.3, 1, (R() - 0.5) * 0.3), q ? 1.3 : 2, 1.05 + R() * 0.25, CELL.grass, {
        roll: R() * 3.1,
        flat: 1,
        tint: gold,
      });
    }
    for (let k = 0; k < (q ? 130 : 26); k++) {
      const x = (R() - 0.5) * 4.5,
        z = (R() - 0.5) * 4.2,
        a = R() * 6.3,
        h = 1 + R() * 0.3,
        u = Math.cos(a) * 0.14,
        v = Math.sin(a) * 0.14;
      if (q)
        b.limb(
          [
            [x, 0, z],
            [x + u * 0.3, h * 0.7, z + v * 0.3],
            [x + u, h, z + v],
          ],
          [0.011, 0.009, 0.007],
          { n: 3, bark: BARK.birch, tint: 0.7 },
        );
      b.bead(x + u * 1.2, h + 0.06, z + v * 1.2, q ? 0.034 : 0.07, 0.12, k % 3 ? 0xe2b452 : 0xd09a3c, q ? 5 : 3);
    }
    return b.geo();
  },
  WSET,
  leafM,
  [1, 1.02],
  0,
  { R: coarse ? 16 : 26 },
);

/* ---------- то, что растёт под ногами и переезжает вместе с героем ---------- */
/** Цвет травы внутри сцены. */
export const uSown = { value: new T.Color(0.125, 0.2, 0.045) };
/** Травинки берут цвет у земли, поэтому луг не распадается на пятна. */
const bladeM = paint({
  side: T.DoubleSide,
  roughness: 1,
  rim: 0,
  em: 0.3,
  soft: true,
  key: 'blade',
  uniforms: { uMap: { value: mapT }, uHero, uSown },
  patch: (s) => {
    s.vertexShader =
      'uniform sampler2D uMap;uniform vec3 uHero,uSown;varying vec3 vG;varying float vH;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 {vec3 wo=instanceMatrix[3].xyz;vH=uv.y;
 vec2 mu=vec2(wo.x/${HALF * 2}.+.5,.5-wo.z/${HALF * 2}.);vG=wo.x>1000.?uSown:texture2D(uMap,mu).rgb;
 transformed*=1.-smoothstep(uv.x*.34,uv.x*.48,distance(wo.xz,uHero.xz));
 float g=sin(uT*1.3+wo.x*.16+wo.z*.11)+.5*sin(uT*3.1+wo.x*.7);transformed.x+=g*.07*uv.y*uv.y;transformed.z+=cos(uT*1.1+wo.z*.2)*.05*uv.y*uv.y;
 // трава расступается под ногами
 vec2 aw=wo.xz-uHero.xz;float ad=length(aw);transformed.y*=mix(.35,1.,smoothstep(.1,.9,ad));}`,
      );
    s.fragmentShader =
      'varying vec3 vG;varying float vH;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          'diffuseColor.rgb=mix(vG*.62,vG*vec3(1.45,1.4,1.1)+vec3(.035,.04,.0),vH*vH*.5+vH*.5)*vColor.rgb;',
        )
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
 {vec3 sd=normalize((viewMatrix*vec4(uSun,0.)).xyz);totalEmissiveRadiance+=diffuseColor.rgb*uSunC*pow(saturate(dot(normalize(vViewPosition),-sd)*.5+.5),4.)*.13*vH;}`,
        );
  },
});
/** Пучок травинок. tile кладём в uv.x: по нему трава сходит на нет у края. */
const blades = (n: number, spread: number, high: number, wide: number, tile: number) => {
  const p: number[] = [],
    nn: number[] = [],
    u: number[] = [],
    c: number[] = [],
    ix: number[] = [],
    R = mul(n * 31 + tile);
  for (let k = 0; k < n; k++) {
    const a = R() * 6.3,
      r = Math.sqrt(R()) * spread,
      o = R() * 6.3,
      h = high * (0.55 + R() * 0.75),
      b = h * (0.15 + R() * 0.55),
      X = Math.cos(a),
      Y = Math.sin(a),
      v = p.length / 3,
      shade = 0.82 + R() * 0.36,
      dry = R() < 0.12 ? 1 : 0;
    for (let i = 0; i <= 3; i++) {
      const t = i / 3,
        w = wide * (1 - t * t * 0.97);
      for (const s of i === 3 ? [0] : sg) {
        p.push(
          Math.cos(o) * r + X * b * t * t - Y * w * s,
          h * t * (1 - t * 0.12),
          Math.sin(o) * r + Y * b * t * t + X * w * s,
        );
        nn.push(X * 0.25, 1, Y * 0.25);
        u.push(tile, t);
        c.push(shade * (dry ? 1.5 : 1), shade * (dry ? 1.12 : 1), shade * (dry ? 0.9 : 1));
      }
    }
    ix.push(v, v + 1, v + 2, v + 1, v + 3, v + 2, v + 2, v + 3, v + 4, v + 3, v + 5, v + 4, v + 4, v + 5, v + 6);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  return g;
};
type Where = (x: number, z: number, w: number) => boolean;
/** Клетка ковра: переезжает целиком, и клетки за спиной не рисуются. */
interface Patch {
  q: T.InstancedMesh;
  d: number[][];
  /** Середина клетки внутри ковра и где она лежит сейчас. */
  cx: number;
  cz: number;
  x: number;
  z: number;
  /** Сколько здесь растёт. */
  n: number;
}
interface Carpet {
  cells: Patch[];
  tile: number;
  where: Where;
  /** Растёт и внутри историй. */
  stage: boolean;
  /** Дальше этого трава уже сошла на нет. */
  reach: number;
  half: number;
}
const carpet = (
  n: number,
  tile: number,
  geo: T.BufferGeometry,
  m: T.Material,
  size: number[],
  where: Where,
  stage = false,
  shadow = false,
): Carpet => {
  const blade = m === bladeM,
    K = blade ? 6 : n > 450 ? 3 : 2,
    side = tile / K,
    per = Math.round(n / (K * K)),
    cells: Patch[] = [];
  if (!blade) {
    // у края ковра растения растворяются, а не выскакивают
    const lv = new Float32Array(per * 3);
    for (let i = 0; i < per; i++) lv[i * 3 + 1] = tile * 0.42;
    geo.setAttribute('lv', new T.InstancedBufferAttribute(lv, 3));
  }
  for (let a = 0; a < K; a++)
    for (let b = 0; b < K; b++) {
      const q = new T.InstancedMesh(geo, m, per);
      q.receiveShadow = true;
      q.castShadow = shadow;
      q.visible = false;
      q.renderOrder = 1;
      q.boundingSphere = new T.Sphere();
      const d = Array.from({ length: per }, () => [
        (a + Math.random()) * side,
        (b + Math.random()) * side,
        rr(size[0], size[1]),
        rr(0, 6),
      ]);
      sc.add(q);
      cells.push({ q, d, cx: (a + 0.5) * side, cz: (b + 0.5) * side, x: 1e9, z: 1e9, n: 0 });
    }
  return { cells, tile, where, stage, reach: tile * (blade ? 0.48 : 0.47), half: side * 0.71 };
};
/** Пятна: каждый вид растёт своей семьёй. */
const patch =
  (k: number, a: number, f = 0.05) =>
  (x: number, z: number) =>
    ns(x * f + k * 17, z * f + k * 31) > a;
const k = coarse ? 0.4 : 1,
  lawn: Where = (x, z, w) => w < 0.55 || ns(x * 0.11, z * 0.11 + 4) > 0.56,
  open =
    (f: (x: number, z: number) => boolean): Where =>
    (x, z, w) =>
      w < 0.35 && roadD(x, z) > 1.2 && far(x, z, 0, 0, 30) && f(x, z),
  wood =
    (f: (x: number, z: number) => boolean): Where =>
    (x, z, w) =>
      w > 0.4 && f(x, z);
/** Цветы, которые остаются следом за светлым героем. */
export const gF = (() => {
  const b = new GB();
  for (let k = 0; k < 3; k++) {
    const x = k * 0.22 - 0.2,
      z = (k % 2) * 0.2;
    b.tube(
      [
        [x, 0, z],
        [x + 0.02, 0.16, z],
        [x, 0.32, z],
      ],
      0.012,
      0.01,
      0x9ccc7a,
      { n: 4, m: 2 },
    );
    b.flower(x, 0.32, z, FLW[(k + 1) % 4], 1.15);
  }
  return b.geo();
})();
export const GR: Carpet[] = [
  carpet(5200 * k, 32, blades(10, 0.25, 0.34, 0.017, 32), bladeM, [0.7, 1.35], lawn, true),
  carpet(5200 * k, 84, blades(7, 0.45, 0.42, 0.036, 84), bladeM, [0.8, 1.5], lawn, true),
  carpet(900 * k, 90, clump(CELL.grass, 4, 0.72, 0.62)(1), leafM, [0.6, 1.5], open(patch(1, 0.52)), false),
  carpet(300 * k, 90, clump(CELL.flowers, 3, 0.66, 0.6, 0)(1), leafM, [0.7, 1.2], open(patch(2, 0.6)), true),
  carpet(300 * k, 90, clump(CELL.flowers, 3, 0.62, 0.6, 1)(1), leafM, [0.7, 1.2], open(patch(3, 0.56)), true),
  carpet(340 * k, 90, clump(CELL.flowers, 3, 0.56, 0.6, 2)(1), leafM, [0.7, 1.2], open(patch(4, 0.5)), true),
  carpet(300 * k, 90, clump(CELL.flowers, 3, 0.95, 0.7, 3)(1), leafM, [0.7, 1.2], open(patch(5, 0.62)), false),
  carpet(380 * k, 80, fern(1), leafM, [0.6, 1.25], wood(patch(6, 0.5, 0.08))),
  carpet(200 * k, 80, BUSH.bilberry(0), leafM, [0.7, 1.4], wood(patch(7, 0.5, 0.09))),
  carpet(
    70 * k,
    80,
    twigs(1),
    stillM,
    [0.7, 1.4],
    wood(() => true),
  ),
  carpet(130 * k, 80, ROCKS.pebbles(0), rockM, [0.6, 2], (x, z, w) => w > 0.3 || roadD(x, z) < 2 || hAt(x, z) > 8),
];
export const NONE = new T.Matrix4().makeScale(0, 0, 0);
let scene: unknown = null;
export function grassAt(px: number, pz: number) {
  const stage = px > 1000,
    anew = scene !== RT.stage;
  scene = RT.stage;
  for (const { cells, tile, where, stage: both, reach, half } of GR)
    for (const c of cells) {
      if (stage && !both) {
        c.q.visible = false;
        continue;
      }
      const sx = Math.round((px - c.cx) / tile) * tile,
        sz = Math.round((pz - c.cz) / tile) * tile;
      if (anew || sx !== c.x || sz !== c.z) sow(c, sx, sz, where, stage);
      c.q.count = Math.ceil(c.n * pace.lawn);
      c.q.visible = c.n > 0 && Math.hypot(px - c.cx - sx, pz - c.cz - sz) < reach + half;
    }
}
/** Засеять клетку на новом месте. */
function sow(c: Patch, sx: number, sz: number, where: Where, stage: boolean) {
  const { q, d } = c;
  c.x = sx;
  c.z = sz;
  let n = 0,
    lo = 1e9,
    hi = -1e9;
  for (const e of d) {
    const x = e[0] + sx,
      z = e[1] + sz,
      h = hAt(x, z),
      ok = stage
        ? RT.stage?.grass?.(x - STAGE_X, z)
        : h > -0.75 &&
          roadD(x, z) > 0.35 &&
          !inCh(x, z) &&
          !bare(x, z) &&
          !(h > 26 && z < -90) &&
          where(x, z, woods(x, z));
    if (!ok) continue;
    lo = Math.min(lo, h);
    hi = Math.max(hi, h);
    q.setMatrixAt(n++, M4(x, h - 0.03, z, 0, e[3], 0, e[2]));
  }
  c.n = n;
  if (!n) return;
  q.instanceMatrix.needsUpdate = true;
  const r = Math.hypot(...[0, 1].map((k) => Math.max(...d.map((e) => Math.abs(e[k] - (k ? c.cz : c.cx))))));
  q.boundingSphere!.set(V3(c.cx + sx, (lo + hi) / 2, c.cz + sz), r + (hi - lo) / 2 + 1.5);
}
