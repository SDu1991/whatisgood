/** Декорации сцен. Координаты местные: ноль в середине сцены. */
import * as T from 'three';
import { lerp, mul, PI, sg, ss } from '../core/math';
import { matB, matTree, winM } from '../core/solid';
import { C, earthy, paint } from '../core/paint';
import { leafM, uHero } from '../core/foliage';
import { cam } from '../core/render';
import { ease, hides, look, shapeOf, type Shape } from '../core/veil';
import { GB, KIND, LEAF, M4, V3 } from '../core/shapes';
import { circ, hAt, obb, STAGE_X as SX } from '../world/layout';
import { earth } from '../world/ground';
import { TRG, uSown } from '../world/nature';
import { barrel, bed, casement, hut, steeple } from '../world/house';
import { fence, house } from '../world/villages';
import { roundWall, sheet, shingles, stall, tablecloth, well, wood, type Goods } from '../world/yard';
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
const sown = earth('w.x=vSoil.x;', {}, 'varying vec2 vSoil;', 'vSoil.y');
const groundM = paint({
  roughness: 0.95,
  rim: 0,
  em: 0.25,
  key: 'sown',
  ...sown,
  patch: (s) => {
    sown.patch(s);
    s.vertexShader =
      'attribute vec2 soil;varying vec2 vSoil;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSoil=soil;');
  },
});
const hsl = { h: 0, s: 0, l: 0 };
/** Цвет сцены в тонах настоящей земли: трава темнее, песок глуше, снег почти белый. */
const natural = (c: T.Color) => {
  c.getHSL(hsl, T.SRGBColorSpace);
  const snow = hsl.l > 0.84 && c.b > c.r * 0.96;
  const green = !snow && hsl.h > 0.17 && hsl.h < 0.45;
  if (green) c.setHSL(Math.max(0.215, hsl.h), Math.min(0.38, hsl.s), hsl.l * 0.5, T.SRGBColorSpace);
  else if (!snow) c.setHSL(hsl.h, hsl.s * 0.6, hsl.l * 0.74, T.SRGBColorSpace);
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
  const col = new Float32Array((N + 1) ** 2 * 3);
  const soil = new Float32Array((N + 1) ** 2 * 2);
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
  const c = C(0);
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const k = j * (N + 1) + i;
      const x = cx + warp((i / N) * 2 - 1) * hx;
      const z = cz + warp((j / N) * 2 - 1) * hz;
      pos.set([x + SX, f(x, z), z], k * 3);
      c.copy(A).lerp(A2, 0.5 + 0.5 * Math.sin(x * 0.19 + Math.sin(z * 0.13) * 2));
      const t = g.tint?.(x, z);
      if (t !== null && t !== undefined) c.set(t);
      const kind = natural(c);
      if (g.roads) {
        const w = 1 - ss(-0.5, 0.7, roadDist(g, x, z) + Math.sin(x * 1.3 + z) * 0.2);
        c.lerp(road, w);
        for (const q of [0, 1]) kind[q] += (way[q] - kind[q]) * w;
      }
      col.set([c.r, c.g, c.b], k * 3);
      soil.set(kind, k * 2);
      if (i < N && j < N) ix.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  geo.setAttribute('soil', new T.BufferAttribute(soil, 2));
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

/** Набор, которым собирают одну сцену. */
export class Kit {
  b = new GB(true);
  /** Светящееся: окна, огонь. */
  lit = new GB(false, PANE);
  trees: [Tree, number, number, number, number][] = [];
  rnd = mul(7);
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
    this.at(x, z, x + z);
    const col = earthy(c, 0.5, 0.72);
    this.b.as(KIND.cut, (b) => {
      b.blob(0.9 * s, 0, 0.3 * s, 0, col, { s: V3(1.2, 0.8, 1), a: 0.34, f: 1.9, d: 5, j: -1 });
      b.blob(0.5 * s, 0.9 * s, 0.15 * s, 0.3 * s, col, { s: V3(1.1, 0.8, 1), a: 0.34, f: 2.2, d: 4, j: -1 });
      b.blob(0.22 * s, -0.95 * s, 0.08 * s, 0.5 * s, col, { a: 0.3, d: 3, j: -1 });
    });
    this.done();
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
    const stone = earthy(c, 0.5, 0.86);
    const edge = stone.clone().multiplyScalar(0.92);
    b.as(KIND.stone, () => {
      b.box(1.5, h + 1, l, 0, h / 2 - 0.5, 0, stone, 0, 0, 0, 0.02, 0.05);
      b.box(1.9, 1.5, l + 0.1, 0, 0, 0, edge, 0, 0, 0, 0.02, 0.1);
      const m = Math.round(l / 1.5);
      for (let k = 0; k < m; k++)
        for (const s of sg)
          b.box(0.42, 0.85, l / m / 1.7, s * 0.56, h + 0.45, -l / 2 + ((k + 0.5) * l) / m, stone, 0, 0, 0, 0.03, 0.04);
    });
    b.as(KIND.cut, () => {
      const m = Math.round(l / 1.5);
      b.box(1.75, 0.14, l, 0, h + 0.02, 0, edge, 0, 0, 0, 0.03, 0.03);
      for (let k = 0; k < m; k++)
        for (const s of sg)
          b.box(0.52, 0.1, l / m / 1.55, s * 0.56, h + 0.9, -l / 2 + ((k + 0.5) * l) / m, edge, 0, 0, 0, 0.04, 0.03);
    });
    this.done();
    this.wall(x, z, 1.6, l, a, h);
  }
  tower(x: number, z: number, h = 6.5, c = 0xe3d3b8, roof = 0xd9775c) {
    const b = this.at(x, z);
    const stone = earthy(c, 0.5, 0.86);
    roundWall(b, 1.95, 1.7, h + 1, stone, -1, 36);
    b.as(KIND.cut, () => {
      b.torus(1.74, 0.11, 0, h * 0.5, 0, stone, PI / 2);
      b.cyl(2, 1.78, 0.35, 0, h - 0.1, 0, stone, 32);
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
    tablecloth(b, 1.52, l + 0.02, 1.03, earthy(cloth, 0.7, 0.92), 0.24);
    for (const s of sg) {
      b.box(1, 0.95, 0.2, 0, 0.48, s * l * 0.38, 0xa8784e, 0, 0, 0, 0.03, 0.08);
      b.box(0.5, 0.13, l - 0.2, s * 1.25, 0.5, 0, 0xc0905f, 0, 0, 0, 0.03, 0.06);
      for (const q of sg) b.cyl(0.07, 0.08, 0.46, s * 1.25, 0.24, q * l * 0.4, 0xa8784e);
      for (let k = 0; k < Math.round(l / 1.1); k++) {
        const q = -l / 2 + 0.65 + k * 1.1;
        b.cyl(0.21, 0.15, 0.05, s * 0.48, 1.09, q, 0x9fc8e8, 20);
        b.cyl(0.07, 0.06, 0.15, s * 0.42, 1.14, q + 0.36, 0xe09a78);
      }
    }
    for (let k = 0; k < 3; k++) b.ball(0.16, 0, 1.13, -l * 0.28 + k * l * 0.28, 0xf0bd72, V3(1, 0.7, 1.35), 3);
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
    const b = this.at(x, z);
    well(b, 1, null, x + z);
    this.done();
    this.round(x, z, 1.1);
  }
  fire(x: number, z: number) {
    const b = this.at(x, z);
    for (let k = 0; k < 8; k++)
      b.blob(0.2, Math.cos(k * 0.785) * 0.62, 0.08, Math.sin(k * 0.785) * 0.62, 0xbdb5aa, { d: 3 });
    for (let k = 0; k < 4; k++) b.cyl(0.07, 0.08, 0.95, 0, 0.17, 0, 0xa8784e, 0, PI / 2 - 0.25, k * 0.8);
    for (const [r, y, c] of [
      [0.3, 0.32, 0xff9a5e],
      [0.22, 0.55, 0xffb45e],
      [0.13, 0.82, 0xffe08a],
    ])
      this.lit.ball(r, 0, y, 0, c, V3(1, 1.5, 1), 4, 0);
    this.done();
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
    const cloth = earthy(c, 0.6, 0.66);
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
    b.box(3.6, 0.25, 2.4, 0, 0.12, 0, 0xe3dacb, 0, 0, 0, 0.02, 0.1);
    b.box(2.2, 1, 0.95, 0, 0.75, 0, 0xcac1b4, 0, 0, 0, 0.02, 0.1);
    b.box(2.4, 0.1, 1.15, 0, 1.28, 0, 0xfffaf0, 0, 0, 0, 0.01, 0.05);
    b.cross(0.9, 0, 1.32, -0.2, 0xffd25a);
    for (const s of sg) {
      b.cyl(0.07, 0.08, 0.4, s * 0.8, 1.52, 0, 0xfffaf0);
      this.lit.ball(0.07, s * 0.8, 1.82, 0, 0xffd98a, V3(0.8, 1.6, 0.8), 3, 0);
    }
    this.done();
    this.wall(x, z, 2.6, 1.3, ry, 1);
  }
  bed(x: number, z: number, ry = 0, c = 0x9fc8e8) {
    const b = this.at(x, z, ry);
    bed(b, c);
    this.done();
    this.wall(x, z, 1.1, 2.1, ry, 0.6);
  }
  barrel(x: number, z: number, s = 1) {
    barrel(this.at(x, z), 1.18 * s);
    this.done();
    this.round(x, z, 0.45 * s);
  }
  column(x: number, z: number, h = 4, c = 0xf3e9da) {
    const b = this.at(x, z);
    b.box(1.1, 0.3, 1.1, 0, 0.15, 0, c, 0, 0, 0, 0.02, 0.08);
    b.lathe(
      [
        [0.42, 0],
        [0.38, h * 0.4],
        [0.33, h],
      ],
      0,
      0.3,
      0,
      c,
      { n: 24, fold: [12, 0.03], all: 1 },
    );
    b.box(1, 0.3, 1, 0, h + 0.4, 0, c, 0, 0, 0, 0.02, 0.1);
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
    const b = this.at(x, z, ry);
    b.cyl(0.5, 0.65, 0.5, 0, 0.2, 0, 0xcac1b4);
    b.cross(h, 0, 0.4, 0, 0xb98a5c);
    this.done();
    this.round(x, z, 0.6);
  }
  /** Вода: фонтан, купель, озерцо. */
  pool(x: number, z: number, r: number) {
    const b = this.at(x, z);
    b.torus(r, 0.25, 0, 0.1, 0, 0xcac1b4, PI / 2);
    b.cyl(r, r, 0.1, 0, 0.12, 0, 0x8fd4dc, 40);
    this.done();
    this.round(x, z, r);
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
