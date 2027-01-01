/** Декорации сцен. Координаты местные: ноль в середине сцены. */
import * as T from 'three';
import { lerp, mul, ns, PI, sg, ss } from '../core/math';
import { matB, matTree, winM } from '../core/solid';
import { C, earthy, paint } from '../core/paint';
import { clouds, flames } from '../core/flame';
import { leafM, uHero } from '../core/foliage';
import { cam } from '../core/render';
import { ease, hides, look, shapeOf, type Shape } from '../core/veil';
import { GB, KIND, LEAF, M4, V3 } from '../core/shapes';
import { circ, hAt, obb, STAGE_X as SX } from '../world/layout';
import { earth, pondM } from '../world/ground';
import { dryRockM, rockM, ROCKS } from '../world/undergrowth';
import { TRG, uSown } from '../world/nature';
import { barrel, bed, casement, hut, steeple } from '../world/house';
import { fence, house } from '../world/villages';
import { roundWall, sheet, shingles, stall, tablecloth, wayside, well, wood, type Goods } from '../world/yard';
import { FLW, PANE } from '../world/kit';

export interface Ground {
  c: number;
  /** Вторая краска для мягких пятен. */
  c2?: number;
  /** Дороги: [ширина, точки]. */
  roads?: [number, number[][]][];
  rc?: number;
  /** Высота рельефа внутри сцены. */
  h?: (x: number, z: number) => number;
  /** Своя краска в точке или ничего. */
  tint?: (x: number, z: number) => number | null;
  /** Уровень воды. */
  water?: number;
  /** Какие деревья стоят вокруг. */
  far?: Tree[];
  /** Холмы за краем: высота. */
  hills?: number;
  grass?: boolean;
}
export type Tree = 'broad' | 'lime' | 'fir' | 'apple' | 'dry' | 'palm' | 'cypress' | 'olive';

const segD = (x: number, z: number, p: number[][]) => {
  let m = 1e9;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b] = [p[i], p[i + 1]];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  }
  return m;
};
/** Расстояние до края дороги, внутри дороги меньше нуля. */
export const roadDist = (g: Ground, x: number, z: number) =>
  Math.min(99, ...(g.roads ?? []).map(([w, p]) => segD(x, z, p) - w));
/** Земля сцены: внутри по рисунку, за краем поднимаются мягкие холмы. */
export function floorOf(g: Ground, [x0, z0, x1, z1]: number[]) {
  const up = g.hills ?? 9;
  return (x: number, z: number) => {
    const out = Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0));
    const wave = 0.65 + 0.35 * Math.sin(x * 0.07 + 1) * Math.cos(z * 0.06);
    return (g.h?.(x, z) ?? 0) + ss(3, 46, out) * up * wave;
  };
}
const uLand: T.IUniform<T.DataTexture | null> = { value: null };
const sown = earth(
  'vec4 ld=texture2D(uLand,vLand);ld.rgb=pow(ld.rgb,vec3(2.2));diffuseColor.rgb=ld.rgb;w.x=ld.a;',
  { uLand },
  'uniform sampler2D uLand;varying vec2 vLand;varying float vSoil;',
  'vSoil',
);
const groundM = paint({
  vertexColors: false,
  roughness: 0.95,
  rim: 0,
  em: 0.25,
  key: 'sown',
  ...sown,
  patch: (s) => {
    sown.patch(s);
    s.vertexShader =
      'attribute float soil;attribute vec2 land;varying vec2 vLand;varying float vSoil;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSoil=soil;vLand=land;');
  },
});
const hsl = { h: 0, s: 0, l: 0 };
/** Цвет сцены в тонах настоящей земли: трава темнее, песок глуше, снег почти белый. */
const natural = (c: T.Color) => {
  c.getHSL(hsl, T.SRGBColorSpace);
  const snow = hsl.l > 0.84 && c.b > c.r * 0.96;
  const green = !snow && hsl.h > 0.17 && hsl.h < 0.45;
  if (green) c.setHSL(Math.max(0.215, hsl.h), Math.min(0.38, hsl.s), hsl.l * 0.5, T.SRGBColorSpace);
  else if (!snow) c.setHSL(hsl.h, hsl.s * 0.4, hsl.l * 0.7, T.SRGBColorSpace);
  else c.multiplyScalar(0.86);
  return [green ? 0 : 1, snow ? 0.2 : 1];
};
export function groundMesh(g: Ground, area: number[], f: (x: number, z: number) => number) {
  const N = 190;
  const cx = (area[0] + area[2]) / 2;
  const cz = (area[1] + area[3]) / 2;
  const hx = (area[2] - area[0]) / 2 + 125;
  const hz = (area[3] - area[1]) / 2 + 125;
  const pos = new Float32Array((N + 1) ** 2 * 3);
  const soil = new Float32Array((N + 1) ** 2);
  const at = new Float32Array((N + 1) ** 2 * 2);
  const ix: number[] = [];
  // клетки мельче в середине, крупнее у горизонта
  const warp = (u: number) => u * (0.42 + 0.58 * u * u);
  const A = C(g.c);
  const A2 = C(g.c2 ?? g.c);
  const road = C(g.rc ?? 0xe8d2aa);
  const way = natural(road);
  // трава светлее на траве и суше на песке
  uSown.value.copy(A);
  if (natural(uSown.value)[0]) uSown.value.lerp(C(0x7c8a4c), A.b > A.r ? 0 : 0.5);
  const snow = natural(C(g.c))[1] < 1;
  // краски земли и дороги в текстуре: края троп остаются плавными
  const M = 512;
  const px = new Uint8Array(M * M * 4);
  const c = C(0);
  for (let j = 0; j < M; j++)
    for (let i = 0; i < M; i++) {
      const x = cx + warp(((i + 0.5) / M) * 2 - 1) * hx;
      const z = cz + warp(((j + 0.5) / M) * 2 - 1) * hz;
      c.copy(A).lerp(A2, 0.5 + 0.5 * Math.sin(x * 0.19 + Math.sin(z * 0.13) * 2));
      const t = g.tint?.(x, z);
      if (t !== null && t !== undefined) c.set(t);
      const fine = ns(x * 0.9, z * 0.9);
      const [bare] = natural(c);
      let soiled = bare;
      c.multiplyScalar(0.9 + 0.2 * ns(x * 0.12 + 5, z * 0.12));
      if (g.roads) {
        const w = 1 - ss(-0.5, 0.7, roadDist(g, x, z) + (fine - 0.5) * 1.3);
        c.lerp(road, w);
        soiled += (way[0] - soiled) * w;
      }
      c.convertLinearToSRGB();
      px.set([c.r * 255, c.g * 255, c.b * 255, soiled * 255], (j * M + i) * 4);
    }
  const map = new T.DataTexture(px, M, M, T.RGBAFormat);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  uLand.value?.dispose();
  uLand.value = map;
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const k = j * (N + 1) + i;
      const x = cx + warp((i / N) * 2 - 1) * hx;
      const z = cz + warp((j / N) * 2 - 1) * hz;
      pos.set([x + SX, f(x, z), z], k * 3);
      at.set([i / N, j / N], k * 2);
      soil[k] = snow ? 0.2 : 1;
      if (i < N && j < N) ix.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('soil', new T.BufferAttribute(soil, 1));
  geo.setAttribute('land', new T.BufferAttribute(at, 2));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  const m = new T.Mesh(geo, groundM);
  m.receiveShadow = true;
  m.frustumCulled = false;
  m.renderOrder = 2;
  return m;
}

/* ---------- деревья ---------- */
const OWN: Record<'palm' | 'cypress' | 'olive', () => T.BufferGeometry> = {
  palm() {
    const b = new GB(true);
    const R = mul(5);
    const stem = [
      [0, -0.3, 0],
      [0.22, 1.6, 0],
      [0.24, 3.4, 0.1],
      [0.5, 4.95, 0.1],
    ];
    b.as(KIND.wood, () => {
      b.tube(stem, 0.24, 0.13, 0x7a6750, { n: 12 });
      // обрубки старых черешков по кругу
      const way = new T.CatmullRomCurve3(stem.map(([x, y, z]) => V3(x, y, z)));
      for (let k = 0; k < 110; k++) {
        const t = 0.04 + (k / 110) * 0.95;
        const p = way.getPoint(t);
        const a = k * 2.4;
        const r = lerp(0.24, 0.13, t);
        b.box(
          0.11,
          0.13,
          0.05,
          p.x + Math.sin(a) * r,
          p.y,
          p.z + Math.cos(a) * r,
          C(0x8a7358).multiplyScalar(0.6 + R() * 0.6),
          0.45,
          a,
          0,
          0.1,
          0.01,
        );
      }
    });
    b.as(KIND.leaf, () => {
      for (let k = 0; k < 20; k++) {
        const a = k * 2.4;
        const old = k / 20;
        const up = lerp(1.5, -0.25, old);
        const len = 2.1 + R() * 0.5;
        const at = (t: number) =>
          V3(
            0.5 + Math.sin(a) * t * len * (1 - 0.25 * up * 0.5),
            4.95 + up * t - t * t * (1.1 + old * 0.9),
            0.1 + Math.cos(a) * t * len * (1 - 0.25 * up * 0.5),
          );
        const c = C(0x56752f).lerp(C(0x9a8a48), old > 0.8 ? 0.7 : old * 0.3);
        b.tube(
          [0, 0.35, 0.7, 1].map((t) => at(t).toArray()),
          0.022,
          0.006,
          c,
          { n: 5, m: 8 },
        );
        for (let i = 2; i < 26; i++) {
          const t = i / 26;
          const p = at(t);
          const l = 0.62 * Math.sin(Math.PI * (0.18 + t * 0.78));
          for (const s of sg)
            b.put(
              LEAF,
              M4(p.x, p.y, p.z, 0.3 + t * 0.5, a + s * (1.15 - t * 0.55), s * 0.3, V3(0.055, 0.05, l)),
              c.clone().multiplyScalar(0.7 + R() * 0.6),
              -1,
            );
        }
      }
    });
    for (let k = 0; k < 40; k++)
      b.ball(
        0.035,
        0.5 + Math.cos(k * 2.4) * (0.1 + (k % 5) * 0.035),
        4.72 - (k % 8) * 0.045,
        0.1 + Math.sin(k * 2.4) * (0.1 + (k % 5) * 0.035),
        0x8a4a22,
        V3(0.8, 1.3, 0.8),
        1,
        -1,
      );
    return b.geo();
  },
  cypress() {
    const b = new GB(true);
    const R = mul(8);
    b.as(KIND.wood, () =>
      b.tube(
        [
          [0, -0.3, 0],
          [0.02, 1, 0],
          [0, 3, 0],
        ],
        0.17,
        0.06,
        0x6a5644,
        { n: 10 },
      ),
    );
    const shape = (y: number) =>
      y < 1.9 ? lerp(0.25, 0.66, (y - 0.5) / 1.4) : 0.66 * Math.pow(Math.max(0, 1 - (y - 1.9) / 4.6), 0.75);
    b.as(KIND.leaf, () => {
      // плотная тёмная середина и прижатые вверх веточки
      b.lathe(
        [
          [0.1, 0.55],
          [0.46, 1.5],
          [0.48, 2.4],
          [0.3, 4.4],
          [0, 6.2],
        ],
        0,
        0,
        0,
        0x1f2f1c,
        { n: 14, k: 2 },
      );
      for (let k = 0; k < 2600; k++) {
        const y = 0.55 + Math.pow(R(), 1.2) * 5.7;
        const a = R() * 7;
        const r = shape(y) * (0.72 + 0.28 * R()) * (1 + 0.12 * Math.sin(a * 5 + y * 2));
        b.put(
          LEAF,
          M4(
            Math.sin(a) * r,
            y,
            Math.cos(a) * r,
            -1.15 - R() * 0.35,
            a + (R() - 0.5) * 0.9,
            0,
            V3(0.085, 0.06, 0.34 + R() * 0.2),
          ),
          C(0x3c5a30).multiplyScalar((0.45 + R() * 0.7) * (0.7 + (r / 0.66) * 0.4)),
          -1,
        );
      }
    });
    return b.geo();
  },
  olive() {
    const b = new GB(true);
    const R = mul(12);
    const ends: number[][] = [];
    b.as(KIND.wood, () => {
      for (const o of [0, 0.09, -0.1])
        b.tube(
          [
            [o * 1.8, -0.3, o],
            [0.16 + o, 0.5, -o * 1.5],
            [-0.05 + o, 1.05, 0.05 + o],
            [-0.02, 1.5, 0.08],
          ],
          0.2,
          0.13,
          0x75695a,
          { n: 9 },
        );
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4;
        const l = 0.75 + (k % 3) * 0.25;
        const e = [Math.cos(a) * l, 2.1 + (k % 4) * 0.28, Math.sin(a) * l];
        b.tube(
          [[0, 1.25 + (k % 3) * 0.1, 0.05], [e[0] * 0.5, 1.75 + (k % 4) * 0.1, e[2] * 0.5], e],
          0.075,
          0.022,
          0x75695a,
          { n: 7, m: 6 },
        );
        ends.push(e);
      }
    });
    b.as(KIND.leaf, () => {
      for (const [x, y, z] of ends)
        for (let k = 0; k < 400; k++) {
          const a = R() * 7;
          const e = R() * 2 - 1;
          const r = 0.72 * Math.cbrt(R());
          const q = Math.sqrt(1 - e * e);
          // изнанка листа серебристая
          b.put(
            LEAF,
            M4(
              x * 1.15 + Math.cos(a) * q * r,
              y + 0.15 + e * r * 0.75,
              z * 1.15 + Math.sin(a) * q * r,
              R() * 2 - 1,
              R() * 7,
              R() - 0.5,
              V3(0.06, 0.05, 0.2),
            ),
            C(R() < 0.35 ? 0xa3b08e : 0x6c8052).multiplyScalar((0.6 + R() * 0.6) * (0.8 + e * 0.25)),
            -1,
          );
        }
    });
    return b.geo();
  },
};
const cache = new Map<string, T.BufferGeometry>();
const treeGeo = (k: Tree, q: number) => {
  const key = k + q;
  let g = cache.get(key);
  if (!g) {
    g = k in OWN ? OWN[k as 'palm']() : TRG[k as 'broad'](q);
    cache.set(key, g);
  }
  return g;
};

export interface Crown {
  /** Прозрачность деревьев одного вида. */
  lv: T.InstancedBufferAttribute;
  i: number;
  x: number;
  y: number;
  z: number;
  s: number;
  g: number;
  shape: Shape;
}
/** Дерево, которое заслонило героя, становится прозрачным. */
export function openView(list: Crown[], dt: number) {
  look(cam.position, uHero.value);
  for (const c of list) {
    const g = ease(c.g, hides(c.shape, c.x, c.y, c.z, c.s), dt);
    if (g === c.g) continue;
    c.g = g;
    c.lv.setZ(c.i, 1 + g);
    c.lv.needsUpdate = true;
  }
}

const rockGeo: Partial<Record<'boulder' | 'slab' | 'tall', T.BufferGeometry>> = {};
/** Колонна высотой h вместе с базой и капителью. */
export function column(b: GB, h: number, c: T.Color) {
  const dark = c.clone().multiplyScalar(0.9);
  b.box(1.0, 0.16, 1.0, 0, 0.08, 0, dark, 0, 0, 0, 0.02, 0.02);
  b.lathe(
    [
      [0.47, 0.16],
      [0.5, 0.22],
      [0.47, 0.3],
      [0.41, 0.34],
      [0.44, 0.4],
      [0.38, 0.46],
    ],
    0,
    0,
    0,
    c,
    { n: 40, k: 3 },
  );
  b.lathe(
    [
      [0.37, 0.44],
      [0.365, 0.3 + h * 0.35],
      [0.31, h + 0.02],
    ],
    0,
    0,
    0,
    c,
    { n: 120, k: 6, fold: [20, 0.035], all: 1 },
  );
  b.lathe(
    [
      [0.31, h],
      [0.345, h + 0.04],
      [0.32, h + 0.1],
      [0.34, h + 0.16],
      [0.46, h + 0.3],
      [0.44, h + 0.33],
    ],
    0,
    0,
    0,
    c,
    { n: 40, k: 3 },
  );
  b.box(1.0, 0.2, 1.0, 0, h + 0.43, 0, dark, 0, 0, 0, 0.02, 0.025);
}

/** Набор, которым собирают одну сцену. */
export class Kit {
  b = new GB(true);
  /** Светящееся: окна, огонь. */
  lit = new GB(false, PANE);
  trees: [Tree, number, number, number, number][] = [];
  rnd = mul(7);
  /** Камни: вид, место, размер, краска. */
  stones: ['boulder' | 'slab' | 'tall', number, number, number, number][] = [];
  burning: number[][] = [];
  misty: number[][] = [];
  ponds: number[][] = [];
  /** Зима: на крышах и колодцах снег. */
  readonly snow: boolean;
  /** Пески: камни без мха. */
  readonly dry: boolean;
  constructor(g: Ground) {
    const c = C(g.c).getHSL({ h: 0, s: 0, l: 0 }, T.SRGBColorSpace);
    this.snow = c.l > 0.84;
    this.dry = this.snow || c.h < 0.17;
  }
  at(x: number, z: number, ry = 0) {
    this.b.at(SX + x, hAt(SX + x, z), z, ry);
    this.lit.m = this.b.m;
    return this.b;
  }
  done() {
    this.b.m = this.lit.m = null;
  }
  wall(x: number, z: number, w: number, d: number, ry = 0, h = 5) {
    return obb(SX + x, z, w, d, ry, h);
  }
  round(x: number, z: number, r: number) {
    return circ(SX + x, z, r);
  }
  tree(k: Tree, x: number, z: number, s = 1) {
    this.trees.push([k, x, z, s, 1]);
    this.round(x, z, 0.45 * s);
  }
  bush(x: number, z: number, c = 0x9ccc7a, s = 1) {
    this.at(x, z).leaves(this.rnd, 0, 0.45 * s, 0, 0.8 * s, 520, 0.13 * Math.sqrt(s), earthy(c, 0.7, 0.42));
    this.done();
    this.round(x, z, 0.8 * s);
  }
  flowers(x: number, z: number, n = 9, r = 1.1) {
    for (let k = 0; k < n; k++) {
      const a = k * 2.4;
      const q = r * Math.sqrt((k + 0.5) / n);
      this.at(x + Math.cos(a) * q, z + Math.sin(a) * q);
      this.b.tube(
        [
          [0, 0, 0],
          [0.02, 0.28, 0],
        ],
        0.014,
        0.01,
        0x8cc46a,
        { n: 5, m: 1 },
      );
      this.b.flower(0, 0.28, 0, FLW[k % 4], 1.9);
    }
    this.done();
  }
  rock(x: number, z: number, s = 1, c = 0xc9bfb2) {
    const k = (['boulder', 'slab', 'tall'] as const)[this.stones.length % 3];
    this.stones.push([k, x, z, s * (k === 'tall' ? 0.85 : 1), c]);
    this.round(x, z, 0.95 * s);
  }
  house(x: number, z: number, ry: number, o: Parameters<typeof house>[3] = {}) {
    house(SX + x, z, ry, o, this.b, this.lit);
    const { w = 7, d = 6, h = 3.1 } = o;
    this.wall(x, z, w + 0.4, d + 0.4, ry, h + 3);
  }
  fence(pts: number[][], c?: number) {
    fence(
      pts.map(([x, z]) => [x + SX, z]),
      c,
      this.b,
    );
  }
  /** Южный дом с плоской крышей. */
  hut(x: number, z: number, ry: number, { w = 5.5, d = 5, h = 3.2, c = 0xfbeed6, door = 0xa8734c, dome = 0 } = {}) {
    hut(this.at(x, z, ry), this.lit, w, d, h, c, door, dome, x + z);
    this.done();
    this.wall(x, z, w + 0.2, d + 0.2, ry, h);
  }
  /** Городская стена с зубцами. */
  rampart(x0: number, z0: number, x1: number, z1: number, h = 4.6, c = 0xe3d3b8) {
    const l = Math.hypot(x1 - x0, z1 - z0);
    const a = Math.atan2(x1 - x0, z1 - z0);
    const x = (x0 + x1) / 2;
    const z = (z0 + z1) / 2;
    const b = this.at(x, z, a);
    const R = mul(Math.round(Math.abs(x * 7 + z * 3)) + 3);
    const stone = earthy(c, 0.42, 0.8);
    const edge = stone.clone().multiplyScalar(0.9);
    const m = Math.max(2, Math.round(l / 1.75));
    const step = l / m;
    b.as(KIND.stone, () => {
      b.box(1.5, h + 1, l, 0, h / 2 - 0.5, 0, stone, 0, 0, 0, 0.02, 0.03);
      // подошва стены расширяется книзу
      for (const s of sg) b.box(0.5, 2.2, l, s * 0.72, 0.1, 0, edge, 0, 0, s * 0.2, 0.02, 0.05);
      for (let k = 0; k < m; k++)
        for (const s of sg) {
          const q = -l / 2 + (k + 0.5) * step;
          // зубец с прорезью для стрелка
          for (const e of sg)
            b.box(0.44, 1.05, step * 0.25, s * 0.66, h + 0.56, q + e * step * 0.17, stone, 0, 0, 0, 0.03, 0.03);
          b.box(0.44, 0.35, step * 0.16, s * 0.66, h + 0.22, q, stone, 0, 0, 0, 0.03, 0.02);
          b.box(0.44, 0.3, step * 0.42, s * 0.66, h + 0.2, q + step / 2, stone, 0, 0, 0, 0.03, 0.03);
        }
    });
    b.as(KIND.cut, () => {
      for (const s of sg) {
        b.box(0.34, 0.16, l, s * 0.78, h + 0.01, 0, edge, 0, 0, 0, 0.03, 0.03);
        // каменные кронштейны под парапетом
        const n = Math.round(l / 0.62);
        for (let k = 0; k < n; k++) {
          const q = -l / 2 + ((k + 0.5) * l) / n;
          b.box(0.3, 0.2, 0.2, s * 0.84, h - 0.16, q, edge, 0, 0, 0, 0.05, 0.03);
          b.box(0.17, 0.17, 0.18, s * 0.8, h - 0.34, q, edge, 0, 0, 0, 0.05, 0.03);
        }
        // отдельные крупные камни выступают из кладки
        for (let k = 0; k < l * 2.4; k++)
          b.box(
            0.1,
            0.22 + R() * 0.16,
            0.3 + R() * 0.4,
            s * 0.72,
            0.9 + R() * (h - 1.7),
            (R() - 0.5) * (l - 0.6),
            stone.clone().multiplyScalar(0.72 + R() * 0.5),
            0,
            0,
            0,
            0.05,
            0.04,
          );
        for (let k = 0; k < m; k++)
          b.box(0.52, 0.12, step * 0.62, s * 0.66, h + 1.12, -l / 2 + (k + 0.5) * step, edge, 0, 0, 0, 0.04, 0.03);
      }
    });
    // бойницы
    for (let k = 1; k < m; k += 2)
      for (const s of sg) {
        const q = -l / 2 + (k + 0.5) * step;
        b.box(0.06, 1.05, 0.11, s * 0.755, h * 0.56, q, 0x14110e, 0, 0, 0, 0, 0);
        b.as(KIND.cut, () => {
          for (const e of sg) b.box(0.12, 1.2, 0.17, s * 0.74, h * 0.56, q + e * 0.15, edge, 0, 0, 0, 0.05, 0.03);
          b.box(0.14, 0.18, 0.56, s * 0.74, h * 0.56 + 0.66, q, edge, 0, 0, 0, 0.05, 0.03);
        });
      }
    this.done();
    this.wall(x, z, 1.6, l, a, h);
  }
  tower(x: number, z: number, h = 6.5, c = 0xe3d3b8, roof = 0xd9775c) {
    const b = this.at(x, z);
    const stone = earthy(c, 0.42, 0.8);
    roundWall(b, 2.05, 1.7, h + 1, stone, -1, 44);
    b.as(KIND.cut, () => {
      b.torus(1.78, 0.1, 0, h * 0.48, 0, stone, PI / 2);
      b.cyl(2.04, 2.04, 0.3, 0, h - 0.05, 0, stone, 40);
      for (let k = 0; k < 22; k++) {
        const a = (k / 22) * 2 * PI;
        b.box(0.24, 0.42, 0.34, Math.sin(a) * 1.84, h - 0.38, Math.cos(a) * 1.84, stone, 0, a, 0, 0.05, 0.05);
      }
    });
    shingles(
      b,
      [
        [2.25, 0],
        [1.6, 0.8],
        [0.9, 1.9],
        [0.25, 3],
        [0.04, 3.4],
      ],
      h + 0.1,
      roof,
      0.3,
    );
    b.as(KIND.iron, () => b.cyl(0.015, 0.03, 0.8, 0, h + 3.8, 0, 0x3d3b3a, 8));
    for (let k = 0; k < 4; k++) {
      const a = k * 1.57;
      const r = 1.78;
      const own = b.m!;
      b.m = this.lit.m = own.clone().multiply(M4(0, 0, 0, 0, a, 0));
      casement(b, this.lit, 0, h * 0.68, r, 0.42, 0.85);
      b.m = this.lit.m = own;
    }
    this.done();
    this.round(x, z, 1.9);
  }
  /** Арка ворот: проход вдоль оси z. */
  gate(x: number, z: number, c = 0xe3d3b8) {
    const b = this.at(x, z);
    const stone = earthy(c, 0.5, 0.86);
    const arch = stone.clone().multiplyScalar(1.05);
    b.as(KIND.stone, () => {
      for (const s of sg) b.box(1.3, 5.2, 1.9, s * 2.35, 2.4, 0, stone, 0, 0, 0, 0.02, 0.05);
      b.box(6, 1.5, 1.9, 0, 5.05, 0, stone, 0, 0, 0, 0.02, 0.05);
      // забутовка над сводом
      for (let k = 0; k < 10; k++) {
        const u = ((k + 0.5) / 10) * 2 - 1;
        const y = 3.35 + Math.sqrt(1 - u * u) * 1.15;
        b.box(0.36, 4.6 - y, 1.86, u * 1.75, (y + 4.6) / 2, 0, stone, 0, 0, 0, 0.02, 0);
      }
      for (const q of sg)
        for (let k = 0; k < 5; k++) b.box(0.7, 0.75, 0.42, -2.4 + k * 1.2, 6.15, q * 0.74, stone, 0, 0, 0, 0.03, 0.04);
    });
    b.as(KIND.cut, () => {
      for (let k = 0; k < 13; k++) {
        const a = (k / 12) * PI;
        b.box(
          0.5,
          0.44,
          2.04,
          Math.cos(a) * 1.9,
          3.35 + Math.sin(a) * 1.25,
          0,
          arch.clone().multiplyScalar(0.84 + (k % 3) * 0.09),
          0,
          0,
          Math.atan2(Math.sin(a) * 1.25, Math.cos(a) * 1.9),
          0.04,
          0.03,
        );
      }
      for (const s of sg) {
        for (let k = 0; k < 8; k++)
          b.box(
            k % 2 ? 0.3 : 0.5,
            0.41,
            2.02,
            s * (k % 2 ? 1.84 : 1.94),
            0.2 + k * 0.42,
            0,
            arch.clone().multiplyScalar(0.84 + (k % 3) * 0.09),
            0,
            0,
            0,
            0.04,
            0.03,
          );
        b.box(0.8, 0.16, 2.1, s * 2.0, 3.38, 0, arch, 0, 0, 0, 0.04, 0.03);
      }
      b.box(6.2, 0.16, 2.1, 0, 5.78, 0, arch, 0, 0, 0, 0.04, 0.03);
    });
    // распахнутые створки с железом
    for (const s of sg) {
      for (let k = 0; k < 5; k++) wood(b, 0.08, 3.3, 0.33, s * 1.62, 1.7, -1.15 - k * 0.34, 0x6b4e36);
      b.as(KIND.iron, () => {
        for (const y of [0.6, 1.7, 2.8]) b.box(0.1, 0.07, 1.7, s * 1.62, y, -1.85, 0x3d3b3a);
      });
    }
    this.done();
    for (const s of sg) this.wall(x + s * 2.3, z, 1.2, 1.9);
  }
  table(x: number, z: number, ry = 0, l = 4, cloth = 0xfffaf0) {
    const b = this.at(x, z, ry);
    for (let k = 0; k < 5; k++) wood(b, 0.3, 0.06, l, -0.6 + k * 0.3, 0.98, 0, 0x8a6c4c);
    tablecloth(b, 1.52, l + 0.02, 1.03, earthy(cloth, 0.45, 0.84), 0.24);
    for (const s of sg) {
      b.box(1, 0.95, 0.2, 0, 0.48, s * l * 0.38, 0xa8784e, 0, 0, 0, 0.03, 0.08);
      b.box(0.5, 0.13, l - 0.2, s * 1.25, 0.5, 0, 0xc0905f, 0, 0, 0, 0.03, 0.06);
      for (const q of sg) b.cyl(0.07, 0.08, 0.46, s * 1.25, 0.24, q * l * 0.4, 0xa8784e);
      for (let k = 0; k < Math.round(l / 1.1); k++) {
        const q = -l / 2 + 0.65 + k * 1.1;
        b.lathe(
          [
            [0.06, 0],
            [0.12, 0.01],
            [0.2, 0.05],
            [0.19, 0.055],
            [0, 0.03],
          ],
          s * 0.48,
          1.07,
          q,
          0x9a7a5c,
          { n: 24 },
        );
        b.lathe(
          [
            [0.05, 0],
            [0.065, 0.07],
            [0.055, 0.15],
            [0.048, 0.15],
            [0, 0.03],
          ],
          s * 0.42,
          1.07,
          q + 0.36,
          0x8a5f42,
          { n: 18 },
        );
      }
    }
    b.as(KIND.cloth, () => {
      for (let k = 0; k < 3; k++)
        b.blob(0.16, 0, 1.14, -l * 0.28 + k * l * 0.28, 0x9a6230, { s: V3(1, 0.62, 1.35), a: 0.06, j: -1 });
    });
    this.done();
    this.wall(x, z, 1.5, l, ry, 1);
  }
  /** Прилавок с навесом, открыт в сторону +z. */
  stall(x: number, z: number, ry: number, c = 0xe8697e, goods: Goods = 'fruit') {
    const b = this.at(x, z, ry);
    stall(b, c, goods, 3, x * 3 + z);
    this.done();
    this.wall(x, z, 3.2, 1.3, ry, 2.8);
  }
  well(x: number, z: number) {
    const b = this.at(x, z, x);
    well(b, 1, this.snow ? 0xf6faff : 0x8a5a44, x + z);
    this.done();
    this.round(x, z, 1.1);
  }
  cloud(x: number, z: number, s: number, y = 0) {
    this.misty.push([SX + x, hAt(SX + x, z) + y + s * 0.3, z, s]);
  }
  /** Огонь в сцене: местные координаты, высота от земли и размер. */
  flame(x: number, y: number, z: number, s: number) {
    this.burning.push([SX + x, hAt(SX + x, z) + y, z, s]);
  }
  fire(x: number, z: number) {
    const b = this.at(x, z);
    const R = mul(Math.round(Math.abs(x * 9 + z)) + 2);
    b.as(KIND.cut, () => {
      for (let k = 0; k < 11; k++) {
        const a = (k / 11) * 2 * PI + R() * 0.2;
        b.blob(
          0.15 + R() * 0.08,
          Math.cos(a) * 0.66,
          0.07,
          Math.sin(a) * 0.66,
          C(0x8a8278).multiplyScalar(0.6 + R() * 0.5),
          { d: 3, a: 0.3, s: V3(1.2, 0.8, 1), j: -1 },
        );
      }
    });
    b.cyl(0.58, 0.62, 0.03, 0, 0.02, 0, 0x1a1613, 24, 0, 0, 0, -1);
    b.as(KIND.wood, () => {
      for (let k = 0; k < 7; k++) {
        const a = k * 0.9;
        b.tube(
          [
            [Math.cos(a) * 0.56, 0.07, Math.sin(a) * 0.56],
            [Math.cos(a) * 0.1, 0.34 + (k % 3) * 0.04, Math.sin(a) * 0.1],
          ],
          0.065,
          0.05,
          C(k % 2 ? 0x2a211a : 0x4f3d2c),
          { n: 8, m: 4 },
        );
      }
    });
    for (let k = 0; k < 26; k++) {
      const a = R() * 7;
      const r = R() * 0.34;
      this.lit.blob(
        0.03 + R() * 0.03,
        Math.cos(a) * r,
        0.05 + R() * 0.08,
        Math.sin(a) * r,
        k % 2 ? 0xff5a18 : 0xff8a30,
        {
          d: 1,
          a: 0.3,
          j: -1,
        },
      );
    }
    this.done();
    for (const [dx, dz, s] of [
      [0, 0, 0.95],
      [0.17, 0.1, 0.66],
      [-0.16, 0.08, 0.72],
      [0.03, -0.17, 0.6],
    ])
      this.flame(x + dx, 0.1, z + dz, s);
    this.round(x, z, 0.75);
  }
  lamp(x: number, z: number, h = 2.6) {
    const b = this.at(x, z);
    wood(b, 0.11, h + 0.5, 0.11, 0, h / 2, 0, 0x5f4632);
    wood(b, 0.5, 0.08, 0.08, 0.16, h + 0.16, 0, 0x5f4632);
    b.as(KIND.iron, () => {
      b.cyl(0.004, 0.004, 0.12, 0.34, h + 0.08, 0, 0x3d3b3a, 5);
      b.cyl(0.02, 0.13, 0.11, 0.34, h, 0, 0x3d3b3a, 8);
      b.cyl(0.1, 0.085, 0.03, 0.34, h - 0.33, 0, 0x3d3b3a, 8);
      for (let k = 0; k < 4; k++)
        b.cyl(
          0.007,
          0.007,
          0.3,
          0.34 + Math.sin(k * 1.57 + 0.78) * 0.085,
          h - 0.18,
          Math.cos(k * 1.57 + 0.78) * 0.085,
          0x3d3b3a,
          5,
        );
    });
    this.lit.as(KIND.glass, (l) => l.cyl(0.07, 0.07, 0.26, 0.34, h - 0.18, 0, 0xffcf86, 10));
    this.done();
    this.round(x, z, 0.15);
  }
  tent(x: number, z: number, ry: number, c = 0xe8697e) {
    const b = this.at(x, z, ry);
    const cloth = earthy(c, 0.4, 0.56);
    b.as(KIND.cloth, () => {
      for (const s of sg)
        b.put(
          sheet(
            (u, v) => [
              s * v * 2 + s * 0.02,
              2.55 * (1 - v) + 0.02 - Math.sin(v * PI) * 0.14 - Math.sin(u * PI) * 0.1 * (1 - v),
              (u - 0.5) * 4.3 + Math.sin(v * 9) * 0.01,
            ],
            14,
            12,
          ),
          null,
          cloth,
          -1,
        );
      // задняя стенка и отвёрнутые полы входа
      b.put(
        sheet((u, v) => [(u - 0.5) * 4 * v, 2.5 * (1 - v), -2.1 + Math.sin(u * 20) * 0.02 * v], 16, 6),
        null,
        cloth.clone().multiplyScalar(0.85),
        -1,
      );
      for (const s of sg)
        b.put(
          sheet(
            (u, v) => [
              s * (v * 2 - u * v * 0.95),
              2.5 * (1 - v) + 0.01,
              2.1 + Math.sin(u * 9) * 0.05 * v + u * v * 0.25,
            ],
            12,
            8,
          ),
          null,
          cloth.clone().multiplyScalar(0.92),
          -1,
        );
    });
    b.box(2.6, 0.02, 3.9, 0, 0.03, -0.05, 0x3a2e24, 0, 0, 0, 0.05, 0);
    for (const s of sg) {
      b.as(KIND.wood, () => b.cyl(0.04, 0.05, 2.85, 0, 1.35, s * 2.12, 0x6b5038, 9));
      for (const q of [-1.9, 0, 1.9]) {
        b.tube(
          [
            [s * 1.95, 0.12, q],
            [s * 2.5, 0.02, q * 1.15],
          ],
          0.008,
          0.008,
          0xa88e62,
          { n: 4, m: 1 },
        );
        wood(b, 0.04, 0.24, 0.04, s * 2.5, 0.05, q * 1.15, 0x6b5038, 0, 0, s * 0.3);
      }
    }
    this.done();
    this.wall(x, z, 3.2, 4, ry, 2);
  }
  altar(x: number, z: number, ry = 0) {
    const b = this.at(x, z, ry);
    b.as(KIND.cut, () => {
      b.box(3.6, 0.25, 2.4, 0, 0.12, 0, 0xb5aa98, 0, 0, 0, 0.02, 0.04);
      b.box(2, 0.9, 0.85, 0, 0.7, 0, 0xc0b5a2, 0, 0, 0, 0.02, 0.04);
      for (const s of sg) b.cyl(0.1, 0.12, 0.86, s * 0.94, 0.7, 0.4, 0xcbc0ae, 16);
    });
    b.as(KIND.cloth, () => b.box(2.4, 0.07, 1.1, 0, 1.2, 0, 0xe6dfd0, 0, 0, 0, 0.01, 0.02));
    b.as(KIND.iron, () => b.cross(0.8, 0, 1.24, -0.2, 0xd0a040));
    for (const s of sg) {
      b.as(KIND.iron, () => b.cyl(0.05, 0.1, 0.16, s * 0.8, 1.3, 0, 0xd0a040, 14));
      b.cyl(0.03, 0.032, 0.34, s * 0.8, 1.54, 0, 0xe9dfc4, 12);
    }
    this.done();
    for (const s of sg) this.flame(x + Math.cos(ry) * s * 0.8, 1.69, z - Math.sin(ry) * s * 0.8, 0.13);
    this.wall(x, z, 2.6, 1.3, ry, 1);
  }
  bed(x: number, z: number, ry = 0, c = 0x9fc8e8) {
    const b = this.at(x, z, ry);
    bed(b, earthy(c, 0.55, 0.85));
    this.done();
    this.wall(x, z, 1.1, 2.1, ry, 0.6);
  }
  barrel(x: number, z: number, s = 1) {
    barrel(this.at(x, z), 1.18 * s);
    this.done();
    this.round(x, z, 0.45 * s);
  }
  /** Колонна: база, стержень с каннелюрами, капитель. */
  column(x: number, z: number, h = 4, c = 0xe9dfcd) {
    const b = this.at(x, z);
    b.as(KIND.cut, () => column(b, h, earthy(c, 0.4, 0.84)));
    this.done();
    this.round(x, z, 0.5);
  }
  throne(x: number, z: number, ry: number) {
    const b = this.at(x, z, ry);
    b.as(KIND.cloth, () => {
      b.box(4.4, 0.1, 3.4, 0, 0.26, 0, 0x8a2f38, 0, 0, 0, 0.02, 0.03);
      b.box(4.1, 0.01, 3.1, 0, 0.315, 0, 0x9c3a42, 0, 0, 0, 0, 0);
      b.box(0.98, 1.35, 0.1, 0, 1.75, -0.8, 0x8a2f38, 0, 0, 0, 0.02, 0.05);
      b.box(1.1, 0.14, 0.95, 0, 0.94, -0.28, 0x8a2f38, 0, 0, 0, 0.02, 0.06);
    });
    b.as(KIND.cut, () => b.box(4.7, 0.24, 3.7, 0, 0.1, 0, 0xb5a994, 0, 0, 0, 0.03, 0.04));
    const oak = 0x5a4130;
    wood(b, 1.3, 0.1, 1.1, 0, 0.83, -0.3, oak);
    for (const s of sg) {
      wood(b, 0.14, 2.35, 0.14, s * 0.62, 1.45, -0.88, oak);
      wood(b, 0.12, 0.95, 0.12, s * 0.62, 0.75, 0.18, oak);
      wood(b, 0.16, 0.09, 1.15, s * 0.62, 1.24, -0.32, oak);
      b.as(KIND.iron, () => {
        b.ball(0.085, s * 0.62, 2.7, -0.88, 0xd0a040, V3(1, 1.3, 1));
        b.ball(0.065, s * 0.62, 1.26, 0.3, 0xd0a040);
      });
    }
    for (const [y, h] of [
      [0.98, 0.14],
      [2.5, 0.2],
    ])
      wood(b, 1.15, h, 0.1, 0, y, -0.88, oak);
    b.as(KIND.wood, () => b.prism(1.3, 0.4, 0.12, 0, 2.6, -0.88, oak));
    b.as(KIND.iron, () => b.cross(0.34, 0, 2.94, -0.88, 0xd0a040));
    this.done();
    this.wall(x, z, 1.5, 1.4, ry, 1);
  }
  /** Небольшая церковь с крестом, дверь в сторону +z. */
  church(x: number, z: number, ry = 0, c = 0xfff6e6, roof = 0xd9775c) {
    this.house(x, z, ry, { w: 7.5, d: 9, h: 4.4, c, r: roof });
    const b = this.at(x, z, ry);
    steeple(b, this.lit, c, roof);
    this.done();
    this.wall(x, z, 7.9, 10.4, ry, 8);
  }
  /** Крест у дороги. */
  cross(x: number, z: number, h = 2.4, ry = 0) {
    wayside(this.at(x, z, ry), h);
    this.done();
    this.round(x, z, 0.7);
  }
  /** Вода: фонтан, купель, озерцо. */
  pool(x: number, z: number, r: number, fountain = false) {
    const b = this.at(x, z);
    const R = mul(31);
    const n = Math.max(12, Math.round(r * 7.5));
    b.as(KIND.cut, () => {
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 2 * PI;
        b.box(
          ((2 * PI * (r + 0.16)) / n) * 0.985,
          0.62,
          0.36,
          Math.sin(a) * (r + 0.13),
          0.1 + R() * 0.02,
          Math.cos(a) * (r + 0.13),
          C(0xb5a994).multiplyScalar(0.8 + R() * 0.32),
          0,
          a,
          0,
          0.05,
          0.04,
        );
      }
      if (!fountain) return;
      b.lathe(
        [
          [0.42, 0],
          [0.3, 0.14],
          [0.17, 0.3],
          [0.15, 0.95],
          [0.26, 1.08],
          [0.72, 1.24],
          [0.78, 1.32],
          [0.68, 1.3],
          [0, 1.18],
        ],
        0,
        0.05,
        0,
        0xc4b9a6,
        { n: 40, k: 3 },
      );
      b.lathe(
        [
          [0.1, 1.2],
          [0.07, 1.6],
          [0.13, 1.68],
          [0.05, 1.78],
          [0, 1.8],
        ],
        0,
        0.05,
        0,
        0xc4b9a6,
        { n: 20, k: 2 },
      );
    });
    this.done();
    this.ponds.push([x, 0.3, z, r]);
    if (fountain) this.ponds.push([x, 1.32, z, 0.72]);
    this.round(x, z, r + 0.2);
  }
  /** Далёкий лес вокруг сцены. */
  forest(kinds: Tree[], [x0, z0, x1, z1]: number[]) {
    const w = x1 - x0;
    const d = z1 - z0;
    for (let i = 0; i < 64; i++) {
      const u = this.rnd() * 2 * (w + d + 50);
      const out = 5 + this.rnd() * 32;
      const a = w + 24;
      const c = d + 24;
      const q = u % (2 * (a + c));
      const [x, z] =
        q < a
          ? [x0 - 12 + q, z0 - out]
          : q < a + c
            ? [x1 + out, z0 - 12 + q - a]
            : q < 2 * a + c
              ? [x1 + 12 - (q - a - c), z1 + out]
              : [x0 - out, z1 + 12 - (q - 2 * a - c)];
      if (hAt(SX + x, z) > -0.3) this.trees.push([kinds[i % kinds.length], x, z, lerp(0.8, 1.35, this.rnd()), 0]);
    }
  }
  /** Деревья рядом с героем: если закрывают вид, становятся прозрачными. */
  crowns: Crown[] = [];
  /** Собрать всё в одну группу. */
  group() {
    const g = new T.Group();
    if (this.b.q.length) g.add(this.b.mesh(true, matB));
    if (this.lit.q.length) g.add(this.lit.mesh(false, winM));
    for (const kind of ['boulder', 'slab', 'tall'] as const) {
      const list = this.stones.filter((q) => q[0] === kind);
      if (!list.length) continue;
      const from = (rockGeo[kind] ??= ROCKS[kind](1));
      const geo = new T.BufferGeometry();
      for (const n in from.attributes) geo.setAttribute(n, from.attributes[n]);
      geo.setIndex(from.index);
      // общий шейдер камней умеет растворяться вдали: здесь он всегда целый
      const lv = new Float32Array(list.length * 3);
      list.forEach((_, i) => (lv[i * 3 + 2] = 1));
      geo.setAttribute('lv', new T.InstancedBufferAttribute(lv, 3));
      const m = new T.InstancedMesh(geo, this.dry ? dryRockM : rockM, list.length);
      list.forEach(([, x, z, s, c], i) => {
        m.setMatrixAt(i, M4(SX + x, hAt(SX + x, z) - 0.12 * s, z, 0, x * 2.3 + z, 0, s));
        m.setColorAt(i, earthy(c, 0.5, 0.9).multiplyScalar(1.25));
      });
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      g.add(m);
    }
    if (this.burning.length) g.add(flames(this.burning));
    if (this.misty.length) g.add(clouds(this.misty));
    for (const [x, y, z, r] of this.ponds) {
      const m = new T.Mesh(new T.CircleGeometry(r, 40).rotateX(-PI / 2), pondM);
      m.position.set(SX + x, hAt(SX + x, z) + y, z);
      m.receiveShadow = true;
      g.add(m);
    }
    const sets = new Map<string, typeof this.trees>();
    for (const t of this.trees) sets.set(t[0] + t[4], [...(sets.get(t[0] + t[4]) ?? []), t]);
    for (const list of sets.values()) {
      const [k, , , , q] = list[0];
      const from = treeGeo(k, k in OWN || q ? 2 : 1);
      const geo = new T.BufferGeometry();
      for (const n in from.attributes) geo.setAttribute(n, from.attributes[n]);
      geo.setIndex(from.index);
      const lv = new T.InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
      geo.setAttribute('lv', lv);
      const m = new T.InstancedMesh(geo, k in OWN ? matTree : leafM, list.length);
      const shape = shapeOf(from);
      list.forEach(([, x, z, s], i) => {
        const y = hAt(SX + x, z) - 0.05;
        m.setMatrixAt(i, M4(SX + x, y, z, 0, x * 3 + z, 0, s));
        lv.setZ(i, 1);
        if (q) this.crowns.push({ lv, i, x: SX + x, y, z, s, g: 0, shape });
      });
      m.castShadow = !!q;
      m.receiveShadow = true;
      m.frustumCulled = false;
      m.renderOrder = 1;
      g.add(m);
    }
    return g;
  }
}
